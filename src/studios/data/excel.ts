import { isFormula, SheetEvaluator } from './formula';
import { importSqliteFile, sanitizeSqlIdent } from './sqlite';
import type { Sheet, TextExportFormat } from './types';

function cellValToString(val: unknown): string {
  if (val === null || val === undefined) return '';
  if (val instanceof Date) return val.toISOString().slice(0, 10);
  if (typeof val === 'object') {
    const obj = val as Record<string, unknown>;
    if (typeof obj.formula === 'string') return `=${obj.formula}`;
    if (typeof obj.sharedFormula === 'string' && obj.result !== undefined) return cellValToString(obj.result);
    if (Array.isArray(obj.richText)) return obj.richText.map((r) => String((r as { text?: unknown }).text ?? '')).join('');
    if (typeof obj.text === 'string') return obj.text;
    if (obj.result !== undefined) return cellValToString(obj.result);
    if (obj.error !== undefined) return String(obj.error);
    return JSON.stringify(obj);
  }
  return String(val);
}

function flattenObject(obj: Record<string, unknown>, prefix = ''): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(obj || {})) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      Object.assign(out, flattenObject(v as Record<string, unknown>, key));
    } else if (Array.isArray(v)) {
      out[key] = JSON.stringify(v);
    } else {
      out[key] = v === null || v === undefined ? '' : String(v);
    }
  }
  return out;
}

export async function parseDelimitedText(text: string, fallbackName = 'Imported'): Promise<Sheet> {
  const Papa = (await import('papaparse')).default;
  const parsed = Papa.parse<string[]>(text.trim(), {
    skipEmptyLines: 'greedy',
    dynamicTyping: false,
  });
  const matrix = (parsed.data || []).map((r) => r.map((v) => String(v ?? '')));
  if (!matrix.length) {
    return { id: `sheet_${Date.now()}`, name: fallbackName, headers: ['col1'], rows: [] };
  }
  const maxCols = Math.max(1, ...matrix.map((r) => r.length));
  const headers = Array.from({ length: maxCols }, (_, i) => (matrix[0][i] || '').trim() || `col_${i + 1}`);
  const rows = matrix.slice(1).map((r) => Array.from({ length: maxCols }, (_, i) => r[i] ?? ''));
  return {
    id: `sheet_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: fallbackName,
    headers,
    rows,
  };
}

export function parseJsonText(text: string, fallbackName = 'JSON Data'): Sheet {
  const trimmed = text.trim();
  let items: unknown[] = [];
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    const parsed = JSON.parse(trimmed);
    items = Array.isArray(parsed) ? parsed : [parsed];
  } else {
    // NDJSON / JSONL
    items = trimmed
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => JSON.parse(l));
  }
  const flats = items.map((it) =>
    it && typeof it === 'object' && !Array.isArray(it)
      ? flattenObject(it as Record<string, unknown>)
      : { value: String(it ?? '') },
  );
  const headers = [...new Set(flats.flatMap((o) => Object.keys(o)))];
  if (!headers.length) headers.push('value');
  const rows = flats.map((o) => headers.map((h) => o[h] ?? ''));
  return {
    id: `sheet_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: fallbackName,
    headers,
    rows,
  };
}

export async function importXlsxBuffer(buffer: ArrayBuffer, fileName = 'Workbook'): Promise<Sheet[]> {
  const ExcelJSMod = await import('exceljs');
  const ExcelJS = (ExcelJSMod.default || ExcelJSMod) as typeof import('exceljs');
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer);
  const sheets: Sheet[] = [];
  wb.eachSheet((ws, idx) => {
    const allRows: string[][] = [];
    let maxCol = 0;
    ws.eachRow({ includeEmpty: false }, (row) => {
      const vals = Array.isArray(row.values) ? row.values.slice(1) : [];
      const rowArr = vals.map(cellValToString);
      if (rowArr.length > maxCol) maxCol = rowArr.length;
      allRows.push(rowArr);
    });
    if (!allRows.length) return;
    const width = Math.max(1, maxCol);
    const headers = Array.from({ length: width }, (_, i) => (allRows[0][i] || '').trim() || `col_${i + 1}`);
    const rows = allRows.slice(1).map((r) => Array.from({ length: width }, (_, i) => r[i] ?? ''));
    sheets.push({
      id: `sheet_xl_${Date.now()}_${idx}`,
      name: ws.name || `${fileName}_${idx}`,
      headers,
      rows,
    });
  });
  if (!sheets.length) throw new Error('Workbook contains no non-empty worksheets.');
  return sheets;
}

export async function importDataFile(file: File): Promise<Sheet[]> {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  const baseName = file.name.replace(/\.[^.]+$/, '').slice(0, 28) || 'Sheet';
  if (ext === 'xlsx') {
    const buf = await file.arrayBuffer();
    return importXlsxBuffer(buf, baseName);
  }
  if (ext === 'sqlite' || ext === 'db' || ext === 'sqlite3') {
    const buf = await file.arrayBuffer();
    return importSqliteFile(buf);
  }
  const text = await file.text();
  if (ext === 'json' || ext === 'ndjson' || ext === 'jsonl') {
    return [parseJsonText(text, baseName)];
  }
  return [await parseDelimitedText(text, baseName)];
}

export interface XlsxExportOptions {
  sheets: Sheet[];
  freezeHeader: boolean;
  autoFilter: boolean;
  preserveFormulas: boolean;
  styleHeader: boolean;
}

function maybeNumber(s: string): string | number | boolean {
  const trimmed = s.trim();
  if (!trimmed) return '';
  if (trimmed === 'true' || trimmed === 'TRUE') return true;
  if (trimmed === 'false' || trimmed === 'FALSE') return false;
  const cleaned = trimmed.replace(/,/g, '');
  if (/^-?\d+(\.\d+)?$/.test(cleaned) && !(cleaned.length > 1 && /^0\d/.test(cleaned))) {
    const n = Number(cleaned);
    if (Number.isFinite(n)) return n;
  }
  return s;
}

export async function exportXlsxBytes(opts: XlsxExportOptions): Promise<Uint8Array> {
  const ExcelJSMod = await import('exceljs');
  const ExcelJS = (ExcelJSMod.default || ExcelJSMod) as typeof import('exceljs');
  const wb = new ExcelJS.Workbook();
  wb.creator = 'iSmartUtilityKit Pro v5';
  wb.created = new Date();

  const usedNames = new Set<string>();
  const uniqueSheetName = (raw: string, idx: number): string => {
    const safe = (raw || `Sheet${idx + 1}`).replace(/[\\/?*[\]:]/g, '_').slice(0, 31) || `Sheet${idx + 1}`;
    let out = safe;
    let n = 2;
    while (usedNames.has(out.toLowerCase())) {
      out = `${safe.slice(0, 27)}_${n++}`;
    }
    usedNames.add(out.toLowerCase());
    return out;
  };

  opts.sheets.forEach((sheet, idx) => {
    const ws = wb.addWorksheet(uniqueSheetName(sheet.name, idx));
    const evaluator = new SheetEvaluator(sheet);
    const evalMatrix = evaluator.evalAll();

    if (opts.freezeHeader) {
      ws.views = [{ state: 'frozen', ySplit: 1 }];
    }

    const headerRow = ws.addRow(sheet.headers);
    if (opts.styleHeader) {
      headerRow.eachCell((cell) => {
        cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
        cell.alignment = { vertical: 'middle', horizontal: 'left' };
        cell.border = {
          bottom: { style: 'thin', color: { argb: 'FF0F172A' } },
          right: { style: 'thin', color: { argb: 'FF334155' } },
        };
      });
      headerRow.height = 24;
    }

    sheet.rows.forEach((rawRow, rIdx) => {
      const vals = sheet.headers.map((_, cIdx) => {
        const raw = rawRow[cIdx] ?? '';
        const evaluated = evalMatrix[rIdx]?.[cIdx] ?? '';
        if (opts.preserveFormulas && isFormula(raw)) {
          const res = maybeNumber(evaluated);
          return { formula: raw.slice(1), result: typeof res === 'string' && res.startsWith('#') ? undefined : res };
        }
        return maybeNumber(evaluated);
      });
      const r = ws.addRow(vals);
      if (opts.styleHeader && rIdx % 2 === 1) {
        r.eachCell({ includeEmpty: true }, (cell) => {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
        });
      }
    });

    if (opts.autoFilter && sheet.headers.length > 0) {
      ws.autoFilter = {
        from: { row: 1, column: 1 },
        to: { row: Math.max(1, sheet.rows.length + 1), column: sheet.headers.length },
      };
    }

    // Auto-fit column widths capped cleanly
    sheet.headers.forEach((h, cIdx) => {
      let maxLen = String(h).length;
      for (let r = 0; r < Math.min(200, evalMatrix.length); r++) {
        const len = String(evalMatrix[r]?.[cIdx] ?? '').length;
        if (len > maxLen) maxLen = len;
      }
      ws.getColumn(cIdx + 1).width = Math.max(10, Math.min(48, maxLen + 3));
    });
  });

  const buf = await wb.xlsx.writeBuffer();
  return new Uint8Array(buf as ArrayBuffer);
}

const csvEsc = (v: string): string => (/[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
const xmlEsc = (v: string): string =>
  v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const mdEsc = (v: string): string => v.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
const latexEsc = (v: string): string => v.replace(/([&%$#_{}])/g, '\\$1').replace(/~/g, '\\textasciitilde{}').replace(/\^/g, '\\textasciicircum{}');

export function formatTextExport(sheet: Sheet, format: TextExportFormat, evaluated = true): string {
  const matrix = evaluated ? new SheetEvaluator(sheet).evalAll() : sheet.rows;
  const hdr = sheet.headers;
  switch (format) {
    case 'csv':
      return [hdr.map(csvEsc).join(','), ...matrix.map((r) => hdr.map((_, i) => csvEsc(r[i] ?? '')).join(','))].join('\n');
    case 'tsv':
      return [hdr.map((h) => h.replace(/[\t\r\n]/g, ' ')).join('\t'), ...matrix.map((r) => hdr.map((_, i) => (r[i] ?? '').replace(/[\t\r\n]/g, ' ')).join('\t'))].join('\n');
    case 'json':
      return JSON.stringify(
        matrix.map((r) => Object.fromEntries(hdr.map((h, i) => [h, maybeNumber(r[i] ?? '')]))),
        null,
        2,
      );
    case 'json-keyed': {
      const keyed: Record<string, Record<string, string | number | boolean>> = {};
      matrix.forEach((r, idx) => {
        const key = (r[0] || '').trim() || `row_${idx + 1}`;
        keyed[key] = Object.fromEntries(hdr.map((h, i) => [h, maybeNumber(r[i] ?? '')]));
      });
      return JSON.stringify(keyed, null, 2);
    }
    case 'ndjson':
      return matrix
        .map((r) => JSON.stringify(Object.fromEntries(hdr.map((h, i) => [h, maybeNumber(r[i] ?? '')]))))
        .join('\n');
    case 'sql-insert': {
      const tbl = sanitizeSqlIdent(sheet.name, 'data_table');
      const cols = hdr.map((h, i) => `"${sanitizeSqlIdent(h, `col_${i + 1}`)}"`).join(', ');
      return matrix
        .map((r) => {
          const vals = hdr.map((_, i) => {
            const raw = r[i] ?? '';
            if (raw === '') return 'NULL';
            const parsed = maybeNumber(raw);
            if (typeof parsed === 'number') return String(parsed);
            if (typeof parsed === 'boolean') return parsed ? 'TRUE' : 'FALSE';
            return `'${String(raw).replace(/'/g, "''")}'`;
          });
          return `INSERT INTO "${tbl}" (${cols}) VALUES (${vals.join(', ')});`;
        })
        .join('\n');
    }
    case 'markdown': {
      const head = `| ${hdr.map(mdEsc).join(' | ')} |`;
      const sep = `| ${hdr.map(() => '---').join(' | ')} |`;
      const body = matrix.map((r) => `| ${hdr.map((_, i) => mdEsc(r[i] ?? '')).join(' | ')} |`);
      return [head, sep, ...body].join('\n');
    }
    case 'html': {
      const ths = hdr.map((h) => `<th>${xmlEsc(h)}</th>`).join('');
      const trs = matrix
        .map((r) => `    <tr>${hdr.map((_, i) => `<td>${xmlEsc(r[i] ?? '')}</td>`).join('')}</tr>`)
        .join('\n');
      return `<table border="1" cellspacing="0" cellpadding="6">\n  <thead>\n    <tr>${ths}</tr>\n  </thead>\n  <tbody>\n${trs}\n  </tbody>\n</table>`;
    }
    case 'xml': {
      const tag = sanitizeSqlIdent(sheet.name, 'record');
      const items = matrix.map((r) => {
        const fields = hdr
          .map((h, i) => `    <${sanitizeSqlIdent(h, `col_${i + 1}`)}>${xmlEsc(r[i] ?? '')}</${sanitizeSqlIdent(h, `col_${i + 1}`)}>`)
          .join('\n');
        return `  <${tag}>\n${fields}\n  </${tag}>`;
      });
      return `<?xml version="1.0" encoding="UTF-8"?>\n<dataset>\n${items.join('\n')}\n</dataset>`;
    }
    case 'yaml':
      return matrix
        .map((r) =>
          hdr
            .map((h, i) => {
              const v = r[i] ?? '';
              const safeVal = /[:#[\]{}&*!|>'"%@`\n]/.test(v) || v === '' ? JSON.stringify(v) : v;
              return `${i === 0 ? '- ' : '  '}${h}: ${safeVal}`;
            })
            .join('\n'),
        )
        .join('\n');
    case 'latex': {
      const spec = hdr.map(() => 'l').join(' | ');
      const header = hdr.map(latexEsc).join(' & ') + ' \\\\ \\hline';
      const rows = matrix.map((r) => hdr.map((_, i) => latexEsc(r[i] ?? '')).join(' & ') + ' \\\\');
      return `\\begin{tabular}{| ${spec} |}\n\\hline\n${header}\n${rows.join('\n')}\n\\hline\n\\end{tabular}`;
    }
  }
}
