const te = new TextEncoder();
const td = new TextDecoder();

export function toHex(bytes: ArrayBuffer | Uint8Array): string {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  return [...arr].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function utf8ToB64(s: string): string {
  const bytes = te.encode(s);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

export function b64ToUtf8(s: string): string {
  const clean = s.trim().replace(/-/g, '+').replace(/_/g, '/');
  const pad = clean.length % 4 ? '='.repeat(4 - (clean.length % 4)) : '';
  const bin = atob(clean + pad);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return td.decode(bytes);
}

export function utf8ToB64Url(s: string): string {
  return utf8ToB64(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function bytesToB64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function digestAll(input: string, secret = ''): Promise<{
  sha1: string;
  sha256: string;
  sha384: string;
  sha512: string;
  crc32: string;
  hmac256?: string;
  hmac512?: string;
}> {
  const data = te.encode(input);
  const [h1, h256, h384, h512] = await Promise.all([
    crypto.subtle.digest('SHA-1', data),
    crypto.subtle.digest('SHA-256', data),
    crypto.subtle.digest('SHA-384', data),
    crypto.subtle.digest('SHA-512', data),
  ]);
  const res: {
    sha1: string;
    sha256: string;
    sha384: string;
    sha512: string;
    crc32: string;
    hmac256?: string;
    hmac512?: string;
  } = {
    sha1: toHex(h1),
    sha256: toHex(h256),
    sha384: toHex(h384),
    sha512: toHex(h512),
    crc32: computeCrc32(data),
  };
  if (secret) {
    const k256 = await crypto.subtle.importKey('raw', te.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const k512 = await crypto.subtle.importKey('raw', te.encode(secret), { name: 'HMAC', hash: 'SHA-512' }, false, ['sign']);
    const [s256, s512] = await Promise.all([
      crypto.subtle.sign('HMAC', k256, data),
      crypto.subtle.sign('HMAC', k512, data),
    ]);
    res.hmac256 = toHex(s256);
    res.hmac512 = toHex(s512);
  }
  return res;
}

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[i] = c >>> 0;
  }
  return t;
})();

function computeCrc32(data: Uint8Array): string {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return ((c ^ 0xffffffff) >>> 0).toString(16).padStart(8, '0');
}

export interface JwtDecoded {
  header: Record<string, unknown>;
  payload: Record<string, unknown>;
  signature: string;
  signingInput: string;
  timeNotes: string[];
}

export function decodeJwt(token: string): JwtDecoded {
  const parts = token.trim().split('.');
  if (parts.length !== 3) throw new Error('JWT must have exactly 3 dot-separated segments.');
  const header = JSON.parse(b64ToUtf8(parts[0])) as Record<string, unknown>;
  const payload = JSON.parse(b64ToUtf8(parts[1])) as Record<string, unknown>;
  const nowSec = Math.floor(Date.now() / 1000);
  const timeNotes: string[] = [];
  if (typeof payload.iat === 'number') timeNotes.push(`iat: ${new Date(payload.iat * 1000).toISOString()}`);
  if (typeof payload.nbf === 'number') {
    const ok = nowSec >= payload.nbf;
    timeNotes.push(`nbf: ${new Date(payload.nbf * 1000).toISOString()} (${ok ? 'active' : 'not yet valid'})`);
  }
  if (typeof payload.exp === 'number') {
    const expired = nowSec >= payload.exp;
    timeNotes.push(`exp: ${new Date(payload.exp * 1000).toISOString()} (${expired ? 'EXPIRED' : 'valid'})`);
  }
  return {
    header,
    payload,
    signature: parts[2],
    signingInput: `${parts[0]}.${parts[1]}`,
    timeNotes,
  };
}

const HMAC_HASH: Record<string, string> = {
  HS256: 'SHA-256',
  HS384: 'SHA-384',
  HS512: 'SHA-512',
};

export async function signJwt(
  headerObj: Record<string, unknown>,
  payloadObj: Record<string, unknown>,
  secret: string,
  alg: 'HS256' | 'HS384' | 'HS512' = 'HS256',
): Promise<string> {
  const h = utf8ToB64Url(JSON.stringify({ ...headerObj, alg, typ: 'JWT' }));
  const p = utf8ToB64Url(JSON.stringify(payloadObj));
  const input = `${h}.${p}`;
  const key = await crypto.subtle.importKey('raw', te.encode(secret), { name: 'HMAC', hash: HMAC_HASH[alg] }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, te.encode(input));
  return `${input}.${bytesToB64Url(new Uint8Array(sig))}`;
}

export async function verifyJwt(token: string, secret: string): Promise<{ ok: boolean; alg: string; reason: string }> {
  const dec = decodeJwt(token);
  const alg = String(dec.header.alg || '');
  const hash = HMAC_HASH[alg];
  if (!hash) return { ok: false, alg, reason: `Algorithm "${alg}" requires asymmetric key verification (supported here: HS256/HS384/HS512).` };
  const key = await crypto.subtle.importKey('raw', te.encode(secret), { name: 'HMAC', hash }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, te.encode(dec.signingInput));
  const expected = bytesToB64Url(new Uint8Array(sig));
  return expected === dec.signature
    ? { ok: true, alg, reason: `Signature VALID (${alg})` }
    : { ok: false, alg, reason: `Signature INVALID (${alg} mismatch)` };
}

export function encodingMatrix(input: string): Array<[string, string]> {
  const bytes = te.encode(input);
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join(' ');
  const bin = [...bytes].slice(0, 64).map((b) => b.toString(2).padStart(8, '0')).join(' ') + (bytes.length > 64 ? ' …' : '');
  const html = input.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const unicode = [...input].map((ch) => {
    const cp = ch.codePointAt(0) ?? 0;
    return cp <= 127 ? ch : `\\u{${cp.toString(16).toUpperCase()}}`;
  }).join('');
  const rot13 = input.replace(/[A-Za-z]/g, (c) => {
    const base = c <= 'Z' ? 65 : 97;
    return String.fromCharCode(((c.charCodeAt(0) - base + 13) % 26) + base);
  });
  return [
    ['Base64 (UTF-8)', utf8ToB64(input)],
    ['Base64URL', utf8ToB64Url(input)],
    ['URL Encoded', encodeURIComponent(input)],
    ['Hex Bytes', hex],
    ['Binary (first 64 B)', bin],
    ['HTML Entities', html],
    ['Unicode Escape', unicode],
    ['ROT13', rot13],
  ];
}

export function genUuidV4(): string {
  return crypto.randomUUID();
}

export function genUuidV7(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  const ts = BigInt(Date.now());
  bytes[0] = Number((ts >> 40n) & 0xffn);
  bytes[1] = Number((ts >> 32n) & 0xffn);
  bytes[2] = Number((ts >> 24n) & 0xffn);
  bytes[3] = Number((ts >> 16n) & 0xffn);
  bytes[4] = Number((ts >> 8n) & 0xffn);
  bytes[5] = Number(ts & 0xffn);
  bytes[6] = (bytes[6] & 0x0f) | 0x70; // version 7
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // variant RFC 4122
  const h = toHex(bytes);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export function genUlid(): string {
  let t = Date.now();
  let timePart = '';
  for (let i = 0; i < 10; i++) {
    timePart = CROCKFORD[t % 32] + timePart;
    t = Math.floor(t / 32);
  }
  const rnd = new Uint8Array(16);
  crypto.getRandomValues(rnd);
  let randPart = '';
  for (let i = 0; i < 16; i++) randPart += CROCKFORD[rnd[i] % 32];
  return timePart + randPart;
}

const NANO_ALPHA = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_-';
export function genNanoId(len = 21): string {
  const rnd = new Uint8Array(len);
  crypto.getRandomValues(rnd);
  let out = '';
  for (let i = 0; i < len; i++) out += NANO_ALPHA[rnd[i] & 63];
  return out;
}

function matchCronField(expr: string, val: number, min: number, max: number): boolean {
  const parts = expr.split(',');
  for (const raw of parts) {
    const p = raw.trim();
    if (p === '*') return true;
    const stepSplit = p.split('/');
    const rangeStr = stepSplit[0];
    const step = stepSplit[1] ? parseInt(stepSplit[1], 10) : 1;
    if (!Number.isFinite(step) || step <= 0) return false;
    let lo = min;
    let hi = max;
    if (rangeStr !== '*') {
      const bounds = rangeStr.split('-');
      lo = parseInt(bounds[0], 10);
      hi = bounds.length > 1 ? parseInt(bounds[1], 10) : (stepSplit[1] ? max : lo);
    }
    if (val >= lo && val <= hi && (val - lo) % step === 0) return true;
  }
  return false;
}

export function nextCronRuns(cronExpr: string, count = 8): { runs: string[]; error?: string } {
  const fields = cronExpr.trim().split(/\s+/);
  if (fields.length !== 5) return { runs: [], error: 'Cron must have 5 fields: minute hour dom month dow' };
  const [fMin, fHr, fDom, fMon, fDow] = fields;
  const runs: string[] = [];
  const d = new Date();
  d.setSeconds(0, 0);
  d.setMinutes(d.getMinutes() + 1);
  const maxIter = 60 * 24 * 366 * 2;
  for (let i = 0; i < maxIter && runs.length < count; i++) {
    if (
      matchCronField(fMon, d.getMonth() + 1, 1, 12) &&
      matchCronField(fDom, d.getDate(), 1, 31) &&
      matchCronField(fDow, d.getDay(), 0, 6) &&
      matchCronField(fHr, d.getHours(), 0, 23) &&
      matchCronField(fMin, d.getMinutes(), 0, 59)
    ) {
      runs.push(d.toISOString().replace('T', ' ').slice(0, 16) + ' UTC');
    }
    d.setMinutes(d.getMinutes() + 1);
  }
  return runs.length ? { runs } : { runs: [], error: 'No matching runs found within 2 years.' };
}
