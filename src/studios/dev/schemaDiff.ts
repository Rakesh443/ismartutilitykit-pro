import { sortJsonKeysDeep } from './formatter';

export interface DiffChange {
  value: string;
  added?: boolean;
  removed?: boolean;
}

export interface DiffResult {
  parts: DiffChange[];
  addedCount: number;
  removedCount: number;
  patch: string;
  semanticSummary?: string[];
}

export type DiffMode = 'lines' | 'words' | 'json';

function collectJsonDiff(a: unknown, b: unknown, path: string, out: string[]): void {
  if (a === b) return;
  if (typeof a !== typeof b || a === null || b === null || Array.isArray(a) !== Array.isArray(b)) {
    out.push(`~ ${path}: ${JSON.stringify(a)} → ${JSON.stringify(b)}`);
    return;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    const max = Math.max(a.length, b.length);
    for (let i = 0; i < max; i++) {
      if (i >= a.length) out.push(`+ ${path}[${i}]: ${JSON.stringify(b[i])}`);
      else if (i >= b.length) out.push(`- ${path}[${i}]: ${JSON.stringify(a[i])}`);
      else collectJsonDiff(a[i], b[i], `${path}[${i}]`, out);
    }
    return;
  }
  if (typeof a === 'object' && typeof b === 'object') {
    const ao = a as Record<string, unknown>;
    const bo = b as Record<string, unknown>;
    const keys = [...new Set([...Object.keys(ao), ...Object.keys(bo)])].sort();
    for (const k of keys) {
      const next = path === '$' ? `$.${k}` : `${path}.${k}`;
      if (!(k in ao)) out.push(`+ ${next}: ${JSON.stringify(bo[k])}`);
      else if (!(k in bo)) out.push(`- ${next}: ${JSON.stringify(ao[k])}`);
      else collectJsonDiff(ao[k], bo[k], next, out);
    }
    return;
  }
  out.push(`~ ${path}: ${JSON.stringify(a)} → ${JSON.stringify(b)}`);
}

export async function runDiff(left: string, right: string, mode: DiffMode): Promise<DiffResult> {
  const diffLib = await import('diff');
  let lText = left;
  let rText = right;
  let semanticSummary: string[] | undefined;

  if (mode === 'json') {
    const la = JSON.parse(left);
    const rb = JSON.parse(right);
    semanticSummary = [];
    collectJsonDiff(la, rb, '$', semanticSummary);
    lText = JSON.stringify(sortJsonKeysDeep(la), null, 2);
    rText = JSON.stringify(sortJsonKeysDeep(rb), null, 2);
  }

  const parts = mode === 'words'
    ? diffLib.diffWords(lText, rText)
    : diffLib.diffLines(lText, rText);

  let addedCount = 0;
  let removedCount = 0;
  for (const p of parts) {
    const units = mode === 'words'
      ? p.value.trim().split(/\s+/).filter(Boolean).length
      : p.value.split(/\r?\n/).filter((l, i, arr) => i < arr.length - 1 || l !== '').length;
    if (p.added) addedCount += units;
    if (p.removed) removedCount += units;
  }

  const patch = diffLib.createTwoFilesPatch('left', 'right', lText, rText, 'before', 'after');
  return { parts, addedCount, removedCount, patch, semanticSummary };
}

export interface SchemaValidationResult {
  valid: boolean;
  errors: Array<{ path: string; keyword: string; message: string; params: string }>;
  error?: string;
}

export async function validateJsonWithSchema(dataStr: string, schemaStr: string): Promise<SchemaValidationResult> {
  let data: unknown;
  let schema: Record<string, unknown>;
  try {
    data = JSON.parse(dataStr);
  } catch (err) {
    return { valid: false, errors: [], error: `Invalid JSON data: ${err instanceof Error ? err.message : String(err)}` };
  }
  try {
    schema = JSON.parse(schemaStr) as Record<string, unknown>;
  } catch (err) {
    return { valid: false, errors: [], error: `Invalid JSON Schema: ${err instanceof Error ? err.message : String(err)}` };
  }
  try {
    const AjvMod = await import('ajv');
    const AjvCtor = (AjvMod.default || AjvMod) as unknown as new (opts: Record<string, unknown>) => {
      compile: (s: Record<string, unknown>) => { (d: unknown): boolean; errors?: Array<{ instancePath?: string; keyword?: string; message?: string; params?: Record<string, unknown> }> | null };
    };
    const ajv = new AjvCtor({ allErrors: true, strict: false });
    const validate = ajv.compile(schema);
    const valid = validate(data);
    const errors = (validate.errors || []).map((e) => ({
      path: e.instancePath || '$',
      keyword: e.keyword || '',
      message: e.message || 'Validation error',
      params: JSON.stringify(e.params || {}),
    }));
    return { valid, errors };
  } catch (err) {
    return { valid: false, errors: [], error: err instanceof Error ? err.message : String(err) };
  }
}

export function inferJsonSchema(dataStr: string): string {
  const data = JSON.parse(dataStr);
  const infer = (val: unknown): Record<string, unknown> => {
    if (val === null) return { type: 'null' };
    if (Array.isArray(val)) {
      return val.length ? { type: 'array', items: infer(val[0]) } : { type: 'array' };
    }
    if (typeof val === 'object') {
      const entries = Object.entries(val as Record<string, unknown>);
      const properties: Record<string, unknown> = {};
      const required: string[] = [];
      for (const [k, v] of entries) {
        properties[k] = infer(v);
        if (v !== null && v !== undefined) required.push(k);
      }
      return { type: 'object', properties, required, additionalProperties: false };
    }
    if (typeof val === 'number') {
      return { type: Number.isInteger(val) ? 'integer' : 'number' };
    }
    if (typeof val === 'boolean') return { type: 'boolean' };
    const s = String(val);
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) return { type: 'string', pattern: '^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$' };
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' };
    return { type: 'string' };
  };
  return JSON.stringify(
    { $schema: 'https://json-schema.org/draft/2020-12/schema', ...infer(data) },
    null,
    2,
  );
}
