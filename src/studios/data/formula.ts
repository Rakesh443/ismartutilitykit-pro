import type { Sheet } from './types';

export function colToLetter(index: number): string {
  let n = index;
  let out = '';
  while (n >= 0) {
    out = String.fromCharCode((n % 26) + 65) + out;
    n = Math.floor(n / 26) - 1;
  }
  return out;
}

export function letterToCol(letters: string): number {
  let n = 0;
  const s = letters.toUpperCase();
  for (let i = 0; i < s.length; i++) {
    const code = s.charCodeAt(i);
    if (code < 65 || code > 90) return -1;
    n = n * 26 + (code - 64);
  }
  return n - 1;
}

export function isFormula(raw: string): boolean {
  return typeof raw === 'string' && raw.length > 1 && raw.startsWith('=');
}

type Scalar = number | string | boolean;
type Value = Scalar | Value[];

type Token =
  | { type: 'num'; val: number }
  | { type: 'str'; val: string }
  | { type: 'ident'; val: string }
  | { type: 'op'; val: string }
  | { type: 'lp' }
  | { type: 'rp' }
  | { type: 'comma' }
  | { type: 'colon' }
  | { type: 'eof' };

function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < input.length) {
    const c = input[i];
    if (c === ' ' || c === '\t' || c === '\n' || c === '\r') {
      i++;
      continue;
    }
    if (c === '(') { tokens.push({ type: 'lp' }); i++; continue; }
    if (c === ')') { tokens.push({ type: 'rp' }); i++; continue; }
    if (c === ',') { tokens.push({ type: 'comma' }); i++; continue; }
    if (c === ':') { tokens.push({ type: 'colon' }); i++; continue; }
    if (c === '"') {
      let s = '';
      i++;
      while (i < input.length) {
        if (input[i] === '"') {
          if (input[i + 1] === '"') { s += '"'; i += 2; continue; }
          i++;
          break;
        }
        s += input[i++];
      }
      tokens.push({ type: 'str', val: s });
      continue;
    }
    const two = input.slice(i, i + 2);
    if (two === '<=' || two === '>=' || two === '<>' || two === '!=') {
      tokens.push({ type: 'op', val: two === '!=' ? '<>' : two });
      i += 2;
      continue;
    }
    if ('+-*/^&<>=%'.includes(c)) {
      tokens.push({ type: 'op', val: c });
      i++;
      continue;
    }
    if ((c >= '0' && c <= '9') || (c === '.' && input[i + 1] >= '0' && input[i + 1] <= '9')) {
      let numStr = '';
      while (i < input.length && /[0-9.]/.test(input[i])) numStr += input[i++];
      const n = Number(numStr);
      tokens.push({ type: 'num', val: Number.isFinite(n) ? n : NaN });
      continue;
    }
    if (/[A-Za-z_$]/.test(c)) {
      let id = '';
      while (i < input.length && /[A-Za-z0-9_.$]/.test(input[i])) id += input[i++];
      tokens.push({ type: 'ident', val: id });
      continue;
    }
    throw new Error('#ERR!');
  }
  tokens.push({ type: 'eof' });
  return tokens;
}

const CELL_RE = /^\$?([A-Za-z]+)\$?(\d+)$/;

function toNum(v: Scalar): number {
  if (typeof v === 'number') return v;
  if (typeof v === 'boolean') return v ? 1 : 0;
  const s = v.trim();
  if (!s) return 0;
  const cleaned = s.replace(/,/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : NaN;
}

function flattenArgs(args: Value[]): Scalar[] {
  const out: Scalar[] = [];
  for (const a of args) {
    if (Array.isArray(a)) out.push(...flattenArgs(a));
    else out.push(a);
  }
  return out;
}

function numericValues(args: Value[]): number[] {
  const out: number[] = [];
  for (const s of flattenArgs(args)) {
    if (typeof s === 'string' && (s === '' || s.startsWith('#'))) continue;
    const n = typeof s === 'number' ? s : Number(String(s).replace(/,/g, ''));
    if (Number.isFinite(n)) out.push(n);
  }
  return out;
}

function toBool(v: Value): boolean {
  const s = Array.isArray(v) ? (v[0] ?? '') : v;
  if (typeof s === 'boolean') return s;
  if (typeof s === 'number') return s !== 0;
  const low = String(s).trim().toLowerCase();
  return low !== '' && low !== 'false' && low !== '0';
}

function toStr(v: Value): string {
  const s = Array.isArray(v) ? (v[0] ?? '') : v;
  if (typeof s === 'boolean') return s ? 'TRUE' : 'FALSE';
  return String(s ?? '');
}

function isErrStr(v: unknown): v is string {
  return typeof v === 'string' && v.startsWith('#') && v.endsWith('!');
}

function median(nums: number[]): number {
  if (!nums.length) return 0;
  const sorted = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

export class SheetEvaluator {
  private readonly sheet: Sheet;
  private readonly cache = new Map<string, Scalar>();
  private readonly visiting = new Set<string>();

  constructor(sheet: Sheet) {
    this.sheet = sheet;
  }

  /** Evaluates rowIndex (0-based data row, where Excel row 1 is header row and row 2 is data row 0). */
  evalCell(rowIndex: number, colIndex: number): string {
    const val = this.getCellScalar(rowIndex, colIndex);
    if (typeof val === 'boolean') return val ? 'true' : 'false';
    if (typeof val === 'number') {
      if (!Number.isFinite(val)) return '#NUM!';
      return String(Math.round(val * 1e10) / 1e10);
    }
    return val;
  }

  /** Precomputes a full evaluated string matrix matching sheet.rows dimensions. */
  evalAll(): string[][] {
    return this.sheet.rows.map((row, r) => row.map((_, c) => this.evalCell(r, c)));
  }

  private getCellScalar(rowIndex: number, colIndex: number): Scalar {
    if (colIndex < 0 || colIndex >= this.sheet.headers.length) return '#REF!';
    if (rowIndex === -1) return this.sheet.headers[colIndex] ?? '';
    if (rowIndex < -1 || rowIndex >= this.sheet.rows.length) return '';

    const raw = this.sheet.rows[rowIndex]?.[colIndex] ?? '';
    if (!isFormula(raw)) return raw;

    const key = `${rowIndex}:${colIndex}`;
    const hit = this.cache.get(key);
    if (hit !== undefined) return hit;
    if (this.visiting.has(key)) return '#CIRC!';

    this.visiting.add(key);
    let result: Scalar;
    try {
      const val = this.evalExpression(raw.slice(1));
      const flat = flattenArgs([val]);
      result = flat[0] ?? '';
    } catch (err) {
      const msg = err instanceof Error ? err.message : '#ERR!';
      result = isErrStr(msg) ? msg : '#ERR!';
    } finally {
      this.visiting.delete(key);
    }
    this.cache.set(key, result);
    return result;
  }

  private getExcelRef(excelRow: number, colIndex: number): Scalar {
    // Row 1 maps to header row (-1), row 2 maps to data row 0
    return this.getCellScalar(excelRow - 2, colIndex);
  }

  private evalExpression(expr: string): Value {
    const tokens = tokenize(expr);
    let pos = 0;
    const peek = (): Token => tokens[pos] ?? { type: 'eof' };
    const next = (): Token => tokens[pos++] ?? { type: 'eof' };

    const scalar = (v: Value): Scalar => {
      if (Array.isArray(v)) return v.length > 0 ? scalar(v[0]) : '';
      return v;
    };

    const parseCmp = (): Value => {
      let left = parseConcat();
      while (peek().type === 'op' && ['=', '<>', '<', '<=', '>', '>='].includes((peek() as { type: 'op'; val: string }).val)) {
        const op = (next() as { type: 'op'; val: string }).val;
        const right = parseConcat();
        const l = scalar(left);
        const r = scalar(right);
        if (isErrStr(l)) return l;
        if (isErrStr(r)) return r;
        const ln = typeof l === 'number' ? l : Number(String(l).replace(/,/g, ''));
        const rn = typeof r === 'number' ? r : Number(String(r).replace(/,/g, ''));
        const bothNum = String(l).trim() !== '' && String(r).trim() !== '' && Number.isFinite(ln) && Number.isFinite(rn);
        const lv = bothNum ? ln : String(l).toLowerCase();
        const rv = bothNum ? rn : String(r).toLowerCase();
        if (op === '=') left = lv === rv;
        else if (op === '<>') left = lv !== rv;
        else if (op === '<') left = lv < rv;
        else if (op === '<=') left = lv <= rv;
        else if (op === '>') left = lv > rv;
        else left = lv >= rv;
      }
      return left;
    };

    const parseConcat = (): Value => {
      let left = parseAdd();
      while (peek().type === 'op' && (peek() as { type: 'op'; val: string }).val === '&') {
        next();
        const right = parseAdd();
        left = toStr(left) + toStr(right);
      }
      return left;
    };

    const parseAdd = (): Value => {
      let left = parseMul();
      while (peek().type === 'op' && ['+', '-'].includes((peek() as { type: 'op'; val: string }).val)) {
        const op = (next() as { type: 'op'; val: string }).val;
        const right = parseMul();
        const l = scalar(left);
        const r = scalar(right);
        if (isErrStr(l)) return l;
        if (isErrStr(r)) return r;
        const ln = toNum(l);
        const rn = toNum(r);
        if (!Number.isFinite(ln) || !Number.isFinite(rn)) return '#VALUE!';
        left = op === '+' ? ln + rn : ln - rn;
      }
      return left;
    };

    const parseMul = (): Value => {
      let left = parsePow();
      while (peek().type === 'op' && ['*', '/', '%'].includes((peek() as { type: 'op'; val: string }).val)) {
        const op = (next() as { type: 'op'; val: string }).val;
        const right = parsePow();
        const l = scalar(left);
        const r = scalar(right);
        if (isErrStr(l)) return l;
        if (isErrStr(r)) return r;
        const ln = toNum(l);
        const rn = toNum(r);
        if (!Number.isFinite(ln) || !Number.isFinite(rn)) return '#VALUE!';
        if (op === '*') left = ln * rn;
        else if (op === '/') left = rn === 0 ? '#DIV/0!' : ln / rn;
        else left = rn === 0 ? '#DIV/0!' : ln % rn;
      }
      return left;
    };

    const parsePow = (): Value => {
      let base = parseUnary();
      if (peek().type === 'op' && (peek() as { type: 'op'; val: string }).val === '^') {
        next();
        const exp = parsePow();
        const bn = toNum(scalar(base));
        const en = toNum(scalar(exp));
        if (!Number.isFinite(bn) || !Number.isFinite(en)) return '#VALUE!';
        base = Math.pow(bn, en);
      }
      return base;
    };

    const parseUnary = (): Value => {
      if (peek().type === 'op' && ['+', '-'].includes((peek() as { type: 'op'; val: string }).val)) {
        const op = (next() as { type: 'op'; val: string }).val;
        const v = scalar(parseUnary());
        if (isErrStr(v)) return v;
        const n = toNum(v);
        return Number.isFinite(n) ? (op === '-' ? -n : n) : '#VALUE!';
      }
      return parsePrimary();
    };

    const callFn = (name: string, args: Value[]): Value => {
      const fn = name.toUpperCase();
      switch (fn) {
        case 'SUM': return numericValues(args).reduce((a, b) => a + b, 0);
        case 'AVERAGE':
        case 'AVG': {
          const ns = numericValues(args);
          return ns.length ? ns.reduce((a, b) => a + b, 0) / ns.length : '#DIV/0!';
        }
        case 'MIN': {
          const ns = numericValues(args);
          return ns.length ? Math.min(...ns) : 0;
        }
        case 'MAX': {
          const ns = numericValues(args);
          return ns.length ? Math.max(...ns) : 0;
        }
        case 'MEDIAN': return median(numericValues(args));
        case 'COUNT': return numericValues(args).length;
        case 'COUNTA': return flattenArgs(args).filter((v) => String(v ?? '').trim() !== '').length;
        case 'UNIQUE_COUNT': return new Set(flattenArgs(args).map((v) => String(v ?? '').trim()).filter(Boolean)).size;
        case 'ABS': return Math.abs(toNum(scalar(args[0] ?? 0)));
        case 'SQRT': {
          const n = toNum(scalar(args[0] ?? 0));
          return n < 0 ? '#NUM!' : Math.sqrt(n);
        }
        case 'POW': return Math.pow(toNum(scalar(args[0] ?? 0)), toNum(scalar(args[1] ?? 1)));
        case 'FLOOR': return Math.floor(toNum(scalar(args[0] ?? 0)));
        case 'CEIL': return Math.ceil(toNum(scalar(args[0] ?? 0)));
        case 'ROUND': {
          const n = toNum(scalar(args[0] ?? 0));
          const d = Math.max(0, Math.min(12, Math.floor(toNum(scalar(args[1] ?? 0)))));
          const f = Math.pow(10, d);
          return Math.round(n * f) / f;
        }
        case 'IF': return toBool(args[0] ?? false) ? (args[1] ?? true) : (args[2] ?? false);
        case 'IFERROR': {
          const v = scalar(args[0] ?? '');
          return isErrStr(v) ? (args[1] ?? '') : v;
        }
        case 'AND': return flattenArgs(args).every((v) => toBool(v));
        case 'OR': return flattenArgs(args).some((v) => toBool(v));
        case 'NOT': return !toBool(args[0] ?? false);
        case 'UPPER': return toStr(args[0] ?? '').toUpperCase();
        case 'LOWER': return toStr(args[0] ?? '').toLowerCase();
        case 'TRIM': return toStr(args[0] ?? '').trim();
        case 'LEN': return toStr(args[0] ?? '').length;
        case 'CONCAT': return flattenArgs(args).map((v) => String(v ?? '')).join('');
        case 'LEFT': return toStr(args[0] ?? '').slice(0, Math.max(0, Math.floor(toNum(scalar(args[1] ?? 1)))));
        case 'RIGHT': {
          const s = toStr(args[0] ?? '');
          const n = Math.max(0, Math.floor(toNum(scalar(args[1] ?? 1))));
          return n === 0 ? '' : s.slice(-n);
        }
        case 'MID': {
          const s = toStr(args[0] ?? '');
          const start = Math.max(0, Math.floor(toNum(scalar(args[1] ?? 1))) - 1);
          const len = Math.max(0, Math.floor(toNum(scalar(args[2] ?? s.length))));
          return s.slice(start, start + len);
        }
        case 'SUBSTITUTE':
          return toStr(args[0] ?? '').split(toStr(args[1] ?? '')).join(toStr(args[2] ?? ''));
        case 'CONTAINS':
          return toStr(args[0] ?? '').toLowerCase().includes(toStr(args[1] ?? '').toLowerCase());
        default:
          return '#NAME?';
      }
    };

    const parsePrimary = (): Value => {
      const t = next();
      if (t.type === 'num') return t.val;
      if (t.type === 'str') return t.val;
      if (t.type === 'lp') {
        const inner = parseCmp();
        if (peek().type !== 'rp') throw new Error('#ERR!');
        next();
        return inner;
      }
      if (t.type === 'ident') {
        const upper = t.val.toUpperCase();
        if (upper === 'TRUE') return true;
        if (upper === 'FALSE') return false;
        // Function call
        if (peek().type === 'lp') {
          next();
          const args: Value[] = [];
          if (peek().type !== 'rp') {
            args.push(parseCmp());
            while (peek().type === 'comma') {
              next();
              args.push(parseCmp());
            }
          }
          if (peek().type !== 'rp') throw new Error('#ERR!');
          next();
          return callFn(t.val, args);
        }
        // Cell or Range reference
        const m1 = CELL_RE.exec(t.val);
        if (!m1) return '#NAME?';
        const c1 = letterToCol(m1[1]);
        const r1 = parseInt(m1[2], 10);
        if (c1 < 0 || r1 < 1) return '#REF!';
        if (peek().type === 'colon') {
          next();
          const t2 = next();
          if (t2.type !== 'ident') return '#REF!';
          const m2 = CELL_RE.exec(t2.val);
          if (!m2) return '#REF!';
          const c2 = letterToCol(m2[1]);
          const r2 = parseInt(m2[2], 10);
          if (c2 < 0 || r2 < 1) return '#REF!';
          const rLo = Math.min(r1, r2);
          const rHi = Math.min(Math.max(r1, r2), this.sheet.rows.length + 1);
          const cLo = Math.min(c1, c2);
          const cHi = Math.min(Math.max(c1, c2), this.sheet.headers.length - 1);
          const vals: Scalar[] = [];
          for (let rr = rLo; rr <= rHi; rr++) {
            for (let cc = cLo; cc <= cHi; cc++) {
              vals.push(this.getExcelRef(rr, cc));
            }
          }
          return vals;
        }
        return this.getExcelRef(r1, c1);
      }
      throw new Error('#ERR!');
    };

    const out = parseCmp();
    if (peek().type !== 'eof') throw new Error('#ERR!');
    return out;
  }
}
