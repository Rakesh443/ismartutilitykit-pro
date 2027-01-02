import type { Database, SqlJsStatic } from 'sql.js';
import { SheetEvaluator } from './formula';
import type { Sheet, SqlQueryResult } from './types';

let sqlStaticPromise: Promise<SqlJsStatic> | null = null;
let activeDb: Database | null = null;

export function sanitizeSqlIdent(name: string, fallback = 'col'): string {
  const cleaned = String(name || '')
    .trim()
    .replace(/[^A-Za-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (!cleaned) return fallback;
  return /^[0-9]/.test(cleaned) ? `t_${cleaned}` : cleaned;
}

function quoteIdent(ident: string): string {
  return `"${String(ident).replace(/"/g, '""')}"`;
}

async function loadSqlJs(): Promise<SqlJsStatic> {
  if (!sqlStaticPromise) {
    sqlStaticPromise = import('sql.js').then(async (mod) => {
      const factory = (mod.default || mod) as unknown as (cfg: { locateFile: (f: string) => string }) => Promise<SqlJsStatic>;
      return factory({
        locateFile: () => './vendor/sql-wasm.wasm',
      });
    }).catch((err) => {
      sqlStaticPromise = null;
      throw err;
    });
  }
  return sqlStaticPromise;
}

function inferSqliteColType(values: string[]): 'INTEGER' | 'REAL' | 'TEXT' {
  let seen = 0;
  let allInt = true;
  for (const raw of values) {
    const s = String(raw ?? '').trim();
    if (!s || s.startsWith('#')) continue;
    const cleaned = s.replace(/,/g, '');
    if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return 'TEXT';
    if (cleaned.length > 1 && /^0\d/.test(cleaned)) return 'TEXT'; // zip / ID with leading zero
    seen++;
    if (cleaned.includes('.')) allInt = false;
  }
  if (seen === 0) return 'TEXT';
  return allInt ? 'INTEGER' : 'REAL';
}

function dedupeIdents(names: string[], fallbackPrefix: string): string[] {
  const seen = new Map<string, number>();
  return names.map((n, i) => {
    const base = sanitizeSqlIdent(n, `${fallbackPrefix}_${i + 1}`);
    const key = base.toLowerCase();
    const count = seen.get(key) ?? 0;
    seen.set(key, count + 1);
    return count === 0 ? base : `${base}_${count + 1}`;
  });
}

export async function syncWorkbookToSqlite(sheets: Sheet[]): Promise<Database> {
  const SQL = await loadSqlJs();
  if (activeDb) {
    try { activeDb.close(); } catch { /* ignore */ }
  }
  const db = new SQL.Database();
  const tableNames = dedupeIdents(sheets.map((s) => s.name), 'Sheet');

  sheets.forEach((sheet, sIdx) => {
    const tblName = tableNames[sIdx];
    const colNames = dedupeIdents(sheet.headers, 'col');
    const evaluator = new SheetEvaluator(sheet);
    const evalMatrix = evaluator.evalAll();
    const colTypes = colNames.map((_, c) => inferSqliteColType(evalMatrix.map((r) => r[c] ?? '')));

    const colsDef = colNames.map((cn, c) => `${quoteIdent(cn)} ${colTypes[c]}`).join(', ');
    db.run(`DROP TABLE IF EXISTS ${quoteIdent(tblName)}`);
    db.run(`CREATE TABLE ${quoteIdent(tblName)} (${colsDef})`);

    if (evalMatrix.length > 0 && colNames.length > 0) {
      const placeholders = colNames.map(() => '?').join(', ');
      const stmt = db.prepare(`INSERT INTO ${quoteIdent(tblName)} (${colNames.map(quoteIdent).join(', ')}) VALUES (${placeholders})`);
      db.run('BEGIN TRANSACTION');
      try {
        for (const row of evalMatrix) {
          const params = colNames.map((_, c) => {
            const val = row[c] ?? '';
            if (val === '') return null;
            if (colTypes[c] === 'INTEGER' || colTypes[c] === 'REAL') {
              const n = Number(String(val).replace(/,/g, ''));
              return Number.isFinite(n) ? n : val;
            }
            return val;
          });
          stmt.run(params);
        }
        db.run('COMMIT');
      } catch (err) {
        db.run('ROLLBACK');
        throw err;
      } finally {
        stmt.free();
      }
    }
  });

  activeDb = db;
  return db;
}

export function inspectSqliteSchema(db: Database): SqlQueryResult['tables'] {
  const out: SqlQueryResult['tables'] = [];
  const res = db.exec(`SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name`);
  const names = (res[0]?.values ?? []).map((r) => String(r[0]));
  for (const name of names) {
    const info = db.exec(`PRAGMA table_info(${quoteIdent(name)})`);
    const columns = (info[0]?.values ?? []).map((r) => ({
      name: String(r[1]),
      type: String(r[2] || 'TEXT'),
    }));
    const cntRes = db.exec(`SELECT COUNT(*) FROM ${quoteIdent(name)}`);
    const rowCount = Number(cntRes[0]?.values?.[0]?.[0] ?? 0);
    out.push({ name, rowCount, columns });
  }
  return out;
}

export async function runSqlQuery(sheets: Sheet[], sql: string): Promise<SqlQueryResult> {
  const t0 = performance.now();
  try {
    const db = await syncWorkbookToSqlite(sheets);
    const trimmed = sql.trim();
    if (!trimmed) {
      return {
        columns: [],
        rows: [],
        rowCount: 0,
        elapsedMs: 0,
        isMutation: false,
        tables: inspectSqliteSchema(db),
      };
    }
    const results = db.exec(trimmed);
    const elapsedMs = Math.round((performance.now() - t0) * 10) / 10;
    const tables = inspectSqliteSchema(db);
    if (!results.length) {
      return {
        columns: [],
        rows: [],
        rowCount: db.getRowsModified(),
        elapsedMs,
        isMutation: true,
        tables,
      };
    }
    const last = results[results.length - 1];
    const rows = last.values.map((r) => r.map((v) => (v === null || v === undefined ? '' : String(v))));
    return {
      columns: last.columns,
      rows,
      rowCount: rows.length,
      elapsedMs,
      isMutation: false,
      tables,
    };
  } catch (err) {
    const elapsedMs = Math.round((performance.now() - t0) * 10) / 10;
    return {
      columns: [],
      rows: [],
      rowCount: 0,
      elapsedMs,
      isMutation: false,
      tables: [],
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export async function exportWorkbookAsSqlite(sheets: Sheet[]): Promise<Uint8Array> {
  const db = await syncWorkbookToSqlite(sheets);
  return db.export();
}

export async function importSqliteFile(buffer: ArrayBuffer): Promise<Sheet[]> {
  const SQL = await loadSqlJs();
  const db = new SQL.Database(new Uint8Array(buffer));
  try {
    const tables = inspectSqliteSchema(db);
    if (!tables.length) throw new Error('No user tables found in SQLite database.');
    const sheets: Sheet[] = [];
    for (let i = 0; i < tables.length; i++) {
      const t = tables[i];
      const q = db.exec(`SELECT * FROM ${quoteIdent(t.name)} LIMIT 50000`);
      const headers = q[0]?.columns ?? t.columns.map((c) => c.name);
      const rows = (q[0]?.values ?? []).map((r) => r.map((v) => (v === null || v === undefined ? '' : String(v))));
      sheets.push({
        id: `sheet_sql_${Date.now()}_${i}`,
        name: t.name,
        headers: headers.length ? headers : ['col1'],
        rows,
      });
    }
    return sheets;
  } finally {
    db.close();
  }
}

export function buildSampleSqlQueries(sheets: Sheet[]): Array<{ label: string; sql: string }> {
  const primary = sanitizeSqlIdent(sheets[0]?.name || 'Sheet1', 'Sheet1');
  const h = sheets[0]?.headers || [];
  const colNames = dedupeIdents(h, 'col');
  const c0 = quoteIdent(colNames[0] || 'col_1');
  const c2 = quoteIdent(colNames[2] || colNames[0] || 'col_1');
  const evalRows = sheets[0]?.rows?.length ? new SheetEvaluator(sheets[0]).evalAll() : [];
  let numColIdx = -1;
  if (evalRows.length) {
    for (let i = colNames.length - 1; i >= 0; i--) {
      if (/id$/i.test(h[i] || '')) continue;
      if (evalRows.some((r) => r[i] !== '' && !String(r[i]).startsWith('#') && Number.isFinite(Number(String(r[i]).replace(/,/g, ''))))) {
        numColIdx = i;
        break;
      }
    }
  }
  const metricCol = numColIdx >= 0 ? quoteIdent(colNames[numColIdx]) : c0;
  const samples: Array<{ label: string; sql: string }> = [
    { label: 'Select All', sql: `SELECT * FROM ${quoteIdent(primary)} LIMIT 100;` },
    { label: 'Group & Sum', sql: `SELECT ${c2}, COUNT(*) AS rows, ROUND(SUM(${metricCol}), 2) AS total\nFROM ${quoteIdent(primary)}\nGROUP BY ${c2}\nORDER BY total DESC;` },
    { label: 'Window Rank', sql: `SELECT ${c0}, ${c2}, ${metricCol},\n  RANK() OVER (PARTITION BY ${c2} ORDER BY ${metricCol} DESC) AS rk\nFROM ${quoteIdent(primary)};` },
    { label: 'CTE Summary', sql: `WITH base AS (\n  SELECT *, ${metricCol} AS metric\n  FROM ${quoteIdent(primary)}\n)\nSELECT COUNT(*) AS n, ROUND(AVG(metric), 2) AS avg_val, MIN(metric) AS min_val, MAX(metric) AS max_val\nFROM base;` },
  ];
  if (sheets.length >= 2) {
    const second = sanitizeSqlIdent(sheets[1].name, 'Sheet2');
    const secondCols = dedupeIdents(sheets[1].headers, 'col');
    const common = colNames.find((cn) => secondCols.some((sc) => sc.toLowerCase() === cn.toLowerCase()));
    if (common) {
      samples.push({
        label: 'Cross-Sheet JOIN',
        sql: `SELECT a.*, b.*\nFROM ${quoteIdent(primary)} a\nLEFT JOIN ${quoteIdent(second)} b\n  ON a.${quoteIdent(common)} = b.${quoteIdent(common)};`,
      });
    }
  }
  return samples;
}
