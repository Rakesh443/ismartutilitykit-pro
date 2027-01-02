import { xchacha20poly1305 } from '@noble/ciphers/chacha.js';
import { ed25519, x25519 } from '@noble/curves/ed25519.js';
import { argon2id } from '@noble/hashes/argon2.js';
import { blake3 } from '@noble/hashes/blake3.js';
import { sha256, sha512 } from '@noble/hashes/sha2.js';
import { sha3_256, sha3_512 } from '@noble/hashes/sha3.js';

const te = new TextEncoder();
const td = new TextDecoder();

export const bytesToHex = (b: Uint8Array): string => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
export const hexToBytes = (h: string): Uint8Array => {
  const clean = h.trim().replace(/^0x/i, '').replace(/\s+/g, '');
  if (clean.length % 2 !== 0 || !/^[0-9a-fA-F]*$/.test(clean)) throw new Error('Invalid hex string');
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  return out;
};
export const bytesToB64 = (b: Uint8Array): string => {
  let s = '';
  for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
  return btoa(s);
};
export const b64ToBytes = (s: string): Uint8Array => {
  const bin = atob(s.trim());
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
};

// --- Modern Authenticated Encryption ---
export function encryptXChaChaArgon2(plaintext: string, passphrase: string): string {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const nonce = crypto.getRandomValues(new Uint8Array(24));
  const key = argon2id(te.encode(passphrase), salt, { t: 2, m: 16384, p: 1, dkLen: 32 });
  const ct = xchacha20poly1305(key, nonce).encrypt(te.encode(plaintext));
  return JSON.stringify(
    {
      alg: 'XChaCha20-Poly1305',
      kdf: 'Argon2id(t=2,m=16MiB,p=1)',
      salt: bytesToB64(salt),
      nonce: bytesToB64(nonce),
      ct: bytesToB64(ct),
    },
    null,
    2,
  );
}

export function decryptXChaChaArgon2(envelopeJson: string, passphrase: string): string {
  const env = JSON.parse(envelopeJson) as { salt: string; nonce: string; ct: string };
  const salt = b64ToBytes(env.salt);
  const nonce = b64ToBytes(env.nonce);
  const ct = b64ToBytes(env.ct);
  const key = argon2id(te.encode(passphrase), salt, { t: 2, m: 16384, p: 1, dkLen: 32 });
  const pt = xchacha20poly1305(key, nonce).decrypt(ct);
  return td.decode(pt);
}

export async function encryptAesGcm(plaintext: string, passphrase: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const mat = await crypto.subtle.importKey('raw', te.encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 200000, hash: 'SHA-256' },
    mat,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt'],
  );
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, te.encode(plaintext)));
  return JSON.stringify(
    {
      alg: 'AES-256-GCM',
      kdf: 'PBKDF2-SHA256-200k',
      salt: bytesToB64(salt),
      iv: bytesToB64(iv),
      ct: bytesToB64(ct),
    },
    null,
    2,
  );
}

export async function decryptAesGcm(envelopeJson: string, passphrase: string): Promise<string> {
  const env = JSON.parse(envelopeJson) as { salt: string; iv: string; ct: string; kdf?: string };
  const salt = new Uint8Array(b64ToBytes(env.salt));
  const iv = new Uint8Array(b64ToBytes(env.iv));
  const ct = new Uint8Array(b64ToBytes(env.ct));
  const iters = env.kdf?.includes('120k') ? 120000 : 200000;
  const mat = await crypto.subtle.importKey('raw', te.encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: iters, hash: 'SHA-256' },
    mat,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt'],
  );
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct);
  return td.decode(pt);
}

// --- Ed25519 & X25519 ---
export function genEd25519Pair(): { privHex: string; pubHex: string } {
  const priv = ed25519.utils.randomSecretKey();
  const pub = ed25519.getPublicKey(priv);
  return { privHex: bytesToHex(priv), pubHex: bytesToHex(pub) };
}

export function signEd25519(message: string, privHex: string): string {
  const sig = ed25519.sign(te.encode(message), hexToBytes(privHex));
  return bytesToHex(sig);
}

export function verifyEd25519(message: string, sigHex: string, pubHex: string): boolean {
  return ed25519.verify(hexToBytes(sigHex), te.encode(message), hexToBytes(pubHex));
}

export function deriveX25519SharedDemo(): { alicePub: string; bobPub: string; sharedMatch: boolean; sharedHex: string } {
  const aPriv = x25519.utils.randomSecretKey();
  const bPriv = x25519.utils.randomSecretKey();
  const aPub = x25519.getPublicKey(aPriv);
  const bPub = x25519.getPublicKey(bPriv);
  const sA = bytesToHex(x25519.getSharedSecret(aPriv, bPub));
  const sB = bytesToHex(x25519.getSharedSecret(bPriv, aPub));
  return { alicePub: bytesToHex(aPub), bobPub: bytesToHex(bPub), sharedMatch: sA === sB, sharedHex: sA };
}

// --- Multi-Algorithm Modern Hashing ---
export function hashBytesAll(bytes: Uint8Array): Array<[string, string]> {
  return [
    ['BLAKE3 (256-bit)', bytesToHex(blake3(bytes))],
    ['SHA-256', bytesToHex(sha256(bytes))],
    ['SHA-512', bytesToHex(sha512(bytes))],
    ['SHA3-256', bytesToHex(sha3_256(bytes))],
    ['SHA3-512', bytesToHex(sha3_512(bytes))],
  ];
}

// --- Password & Entropy ---
const WORDS = [
  'amber', 'anchor', 'atlas', 'birch', 'breeze', 'canyon', 'cedar', 'cobalt',
  'comet', 'coral', 'crest', 'drift', 'ember', 'falcon', 'fjord', 'forest',
  'frost', 'glacier', 'granite', 'harbor', 'horizon', 'ivory', 'jade', 'lantern',
  'lotus', 'marble', 'meadow', 'monsoon', 'nebula', 'onyx', 'orchid', 'pebble',
  'phoenix', 'quartz', 'raven', 'ridge', 'saffron', 'shadow', 'signal', 'silver',
  'solstice', 'spruce', 'summit', 'timber', 'tundra', 'vector', 'velvet', 'zenith',
];

export function genPassword(len: number, upper: boolean, digits: boolean, symbols: boolean): string {
  let pool = 'abcdefghijklmnopqrstuvwxyz';
  if (upper) pool += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  if (digits) pool += '0123456789';
  if (symbols) pool += '!@#$%^&*()-_=+[]{}';
  const rnd = crypto.getRandomValues(new Uint32Array(len));
  return [...rnd].map((v) => pool[v % pool.length]).join('');
}

export function genPassphrase(wordsCount = 5): string {
  const rnd = crypto.getRandomValues(new Uint32Array(wordsCount));
  return [...rnd].map((v) => WORDS[v % WORDS.length]).join('-');
}

export function estimatePasswordEntropy(pw: string): { bits: number; label: string; crackTime: string } {
  let pool = 0;
  if (/[a-z]/.test(pw)) pool += 26;
  if (/[A-Z]/.test(pw)) pool += 26;
  if (/[0-9]/.test(pw)) pool += 10;
  if (/[^A-Za-z0-9]/.test(pw)) pool += 33;
  const bits = pool > 0 ? Math.round(pw.length * Math.log2(pool) * 10) / 10 : 0;
  const label = bits >= 90 ? 'Very Strong' : bits >= 65 ? 'Strong' : bits >= 45 ? 'Moderate' : 'Weak';
  const guessesPerSec = 1e10; // fast GPU cluster
  const secs = Math.pow(2, Math.max(0, bits - 1)) / guessesPerSec;
  const crackTime = secs < 1 ? '< 1 second'
    : secs < 60 ? `${Math.round(secs)} sec`
    : secs < 3600 ? `${Math.round(secs / 60)} min`
    : secs < 86400 ? `${Math.round(secs / 3600)} hr`
    : secs < 31536000 ? `${Math.round(secs / 86400)} days`
    : secs < 3.15e13 ? `${(secs / 31536000).toExponential(1)} years`
    : 'centuries+';
  return { bits, label, crackTime };
}

// --- Secret / PII Redactor ---
export function redactSecretsAndPii(input: string): { redacted: string; findings: Array<{ kind: string; count: number }> } {
  const rules: Array<[string, RegExp, string]> = [
    ['JWT Token', /\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g, '[REDACTED_JWT]'],
    ['AWS Access Key', /\bAKIA[0-9A-Z]{16}\b/g, '[REDACTED_AWS_KEY]'],
    ['OpenAI / API Key', /\bsk-[A-Za-z0-9_-]{16,}\b/g, '[REDACTED_API_KEY]'],
    ['GitHub Token', /\bgh[pousr]_[A-Za-z0-9]{20,}\b/g, '[REDACTED_GH_TOKEN]'],
    ['Email', /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, '[REDACTED_EMAIL]'],
    ['IPv4', /\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g, '[REDACTED_IP]'],
    ['PAN (IN)', /\b[A-Z]{5}[0-9]{4}[A-Z]\b/g, '[REDACTED_PAN]'],
    ['Phone / Card', /\b(?:\+?\d{1,3}[\s-]?)?(?:\d[\s-]?){9,15}\d\b/g, '[REDACTED_NUMBER]'],
  ];
  let redacted = input;
  const findings: Array<{ kind: string; count: number }> = [];
  for (const [kind, re, token] of rules) {
    const matches = redacted.match(re);
    if (matches?.length) {
      findings.push({ kind, count: matches.length });
      redacted = redacted.replace(re, token);
    }
  }
  return { redacted, findings };
}

// --- Magic Byte & File Entropy Inspector ---
const MAGIC_SIGS: Array<{ name: string; bytes: number[]; offset?: number }> = [
  { name: 'PDF Document', bytes: [0x25, 0x50, 0x44, 0x46] },
  { name: 'PNG Image', bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
  { name: 'JPEG Image', bytes: [0xff, 0xd8, 0xff] },
  { name: 'GIF Image', bytes: [0x47, 0x49, 0x46, 0x38] },
  { name: 'ZIP / DOCX / XLSX / JAR Archive', bytes: [0x50, 0x4b, 0x03, 0x04] },
  { name: '7-Zip Archive (.7z)', bytes: [0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c] },
  { name: 'RAR v5 Archive (.rar)', bytes: [0x52, 0x61, 0x72, 0x21, 0x1a, 0x07] },
  { name: 'GZIP Archive (.gz)', bytes: [0x1f, 0x8b] },
  { name: 'XZ Archive (.xz)', bytes: [0xfd, 0x37, 0x7a, 0x58, 0x5a, 0x00] },
  { name: 'WebAssembly Binary (.wasm)', bytes: [0x00, 0x61, 0x73, 0x6d] },
  { name: 'SQLite 3 Database', bytes: [0x53, 0x51, 0x4c, 0x69, 0x74, 0x65, 0x20, 0x66] },
  { name: 'ELF Linux Binary', bytes: [0x7f, 0x45, 0x4c, 0x46] },
  { name: 'PE / Windows EXE/DLL', bytes: [0x4d, 0x5a] },
  { name: 'MP3 (ID3 Tag)', bytes: [0x49, 0x44, 0x33] },
  { name: 'FLAC Audio', bytes: [0x66, 0x4c, 0x61, 0x43] },
  { name: 'OGG Container', bytes: [0x4f, 0x67, 0x67, 0x53] },
  { name: 'Matroska / WebM', bytes: [0x1a, 0x45, 0xdf, 0xa3] },
  { name: 'RIFF (WAV / AVI / WebP)', bytes: [0x52, 0x49, 0x46, 0x46] },
  { name: 'Photoshop PSD', bytes: [0x38, 0x42, 0x50, 0x53] },
  { name: 'TIFF (LE)', bytes: [0x49, 0x49, 0x2a, 0x00] },
  { name: 'TIFF (BE)', bytes: [0x4d, 0x4d, 0x00, 0x2a] },
];

export function detectMagicSignature(bytes: Uint8Array): string {
  for (const sig of MAGIC_SIGS) {
    const off = sig.offset ?? 0;
    if (bytes.length >= off + sig.bytes.length && sig.bytes.every((v, i) => bytes[off + i] === v)) {
      return sig.name;
    }
  }
  return 'Unknown / Plain Text or Custom Binary';
}

export function shannonEntropy(bytes: Uint8Array): number {
  if (!bytes.length) return 0;
  const freq = new Uint32Array(256);
  const lim = Math.min(bytes.length, 262144);
  for (let i = 0; i < lim; i++) freq[bytes[i]]++;
  let ent = 0;
  for (let i = 0; i < 256; i++) {
    if (!freq[i]) continue;
    const p = freq[i] / lim;
    ent -= p * Math.log2(p);
  }
  return Math.round(ent * 1000) / 1000;
}

export function formatHexDump(bytes: Uint8Array, maxBytes = 256): string {
  const lim = Math.min(bytes.length, maxBytes);
  const lines: string[] = [];
  for (let i = 0; i < lim; i += 16) {
    const chunk = bytes.subarray(i, Math.min(lim, i + 16));
    const hex = [...chunk].map((b) => b.toString(16).padStart(2, '0')).join(' ').padEnd(47, ' ');
    const ascii = [...chunk].map((b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : '.')).join('');
    lines.push(`${i.toString(16).padStart(6, '0')}  ${hex}  ${ascii}`);
  }
  return lines.join('\n');
}
