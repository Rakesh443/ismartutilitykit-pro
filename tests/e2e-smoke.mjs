import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const root = process.cwd();
const distDir = path.join(root, 'dist');
const assetsDir = path.join(distDir, 'assets');

console.log('1) Verifying dist/ build outputs & bundle budget…');
assert.ok(fs.existsSync(path.join(distDir, 'index.html')), 'dist/index.html missing');
assert.ok(fs.existsSync(path.join(distDir, 'manifest.webmanifest')), 'dist/manifest.webmanifest missing');
assert.ok(fs.existsSync(path.join(distDir, 'sw.js')), 'dist/sw.js missing');
assert.ok(fs.existsSync(path.join(distDir, 'icon.svg')), 'dist/icon.svg missing');
assert.ok(fs.existsSync(path.join(distDir, 'vendor/qpdf.wasm')), 'dist/vendor/qpdf.wasm missing');
assert.ok(fs.existsSync(path.join(distDir, 'vendor/sql-wasm.wasm')), 'dist/vendor/sql-wasm.wasm missing');

const assets = fs.readdirSync(assetsDir);
const requiredPrefixes = [
  'index-',
  'photo-',
  'pdf-',
  'data-',
  'dev-',
  'audio-',
  'video-',
  'design-',
  'security-',
  'codec-qpdf-',
  'codec-sqljs-',
  'codec-exceljs-',
  'codec-lamejs-',
  'dev-prettier-',
  'dev-ajv-',
  'dev-yaml-',
  'dev-diff-',
  'video-ffmpeg-',
  'design-culori-',
  'sec-noble-',
];
for (const prefix of requiredPrefixes) {
  assert.ok(assets.some((f) => f.startsWith(prefix) && f.endsWith('.js')), `Missing lazy chunk starting with ${prefix}`);
}

const entryFile = assets.find((f) => f.startsWith('index-') && f.endsWith('.js'));
const entryBytes = fs.statSync(path.join(assetsDir, entryFile)).size;
assert.ok(entryBytes < 16 * 1024, `Entry chunk too large: ${entryBytes} bytes`);
console.log(`   ✓ All 8 v5 studios, 12 engine chunks & PWA files present (entry=${entryBytes} B)`);

console.log('2) Verifying manifest JSON validity…');
const manifest = JSON.parse(fs.readFileSync(path.join(distDir, 'manifest.webmanifest'), 'utf8'));
assert.equal(manifest.display, 'standalone');
assert.ok(Array.isArray(manifest.icons) && manifest.icons.length > 0);
console.log('   ✓ manifest.webmanifest valid');

console.log('3) Verifying SQLite WASM (sql.js) round-trip…');
const initSqlJs = require('sql.js');
const SQL = await initSqlJs({ wasmBinary: fs.readFileSync(path.join(distDir, 'vendor/sql-wasm.wasm')) });
const db = new SQL.Database();
db.run('CREATE TABLE Sales (Region TEXT, Revenue REAL);');
db.run("INSERT INTO Sales VALUES ('North', 120), ('South', 80), ('North', 30);");
const sqlRes = db.exec('WITH s AS (SELECT Region, SUM(Revenue) AS rev FROM Sales GROUP BY Region) SELECT Region, rev, RANK() OVER (ORDER BY rev DESC) AS rk FROM s ORDER BY rk;');
assert.deepEqual(sqlRes[0].values, [['North', 150, 1], ['South', 80, 2]]);
const exportedDb = db.export();
db.close();
const db2 = new SQL.Database(exportedDb);
assert.equal(db2.exec('SELECT COUNT(*) FROM Sales')[0].values[0][0], 3);
db2.close();
console.log(`   ✓ sql.js CTE + Window + binary export/reload OK (${exportedDb.byteLength} B)`);

console.log('4) Verifying ExcelJS styled .xlsx formula round-trip…');
const ExcelJS = require('exceljs');
const wb = new ExcelJS.Workbook();
const ws = wb.addWorksheet('Orders');
ws.addRow(['Item', 'Qty', 'Price', 'Total']);
ws.addRow(['Pro', 4, 250, { formula: 'B2*C2', result: 1000 }]);
const xlsxBuf = await wb.xlsx.writeBuffer();
const wb2 = new ExcelJS.Workbook();
await wb2.xlsx.load(xlsxBuf);
assert.equal(wb2.getWorksheet('Orders').getCell('D2').value.formula, 'B2*C2');
console.log(`   ✓ ExcelJS .xlsx formula round-trip OK (${xlsxBuf.byteLength} B)`);

console.log('5) Verifying Prettier v3, AJV 8, js-yaml & diff v10…');
const prettier = await import('prettier/standalone');
const babel = await import('prettier/plugins/babel');
const estree = await import('prettier/plugins/estree');
const formatted = await prettier.format('const a={x:1}', { parser: 'babel', plugins: [babel.default || babel, estree.default || estree] });
assert.equal(formatted.trim(), 'const a = { x: 1 };');

const Ajv = (await import('ajv')).default;
const validate = new Ajv({ allErrors: true, strict: false }).compile({ type: 'object', required: ['id'], properties: { id: { type: 'string' } } });
assert.equal(validate({ id: 'u1' }), true);
assert.equal(validate({}), false);

const yaml = await import('js-yaml');
assert.deepEqual(yaml.load(yaml.dump({ v: 5, ok: true })), { v: 5, ok: true });

const diff = await import('diff');
const diffParts = diff.diffLines('a\nb\n', 'a\nc\n');
assert.ok(diffParts.some((p) => p.added) && diffParts.some((p) => p.removed));
console.log('   ✓ Prettier, AJV, js-yaml & diff OK');

console.log('6) Verifying LAMEjs MP3 encoder…');
const { Mp3Encoder } = await import('@breezystack/lamejs');
const sr = 44100;
const pcm = new Int16Array(sr / 4);
for (let i = 0; i < pcm.length; i++) pcm[i] = Math.round(Math.sin((2 * Math.PI * 440 * i) / sr) * 14000);
const enc = new Mp3Encoder(1, sr, 128);
const mp3A = enc.encodeBuffer(pcm);
const mp3B = enc.flush();
assert.ok(mp3A.length + mp3B.length > 2000, 'MP3 output too short');
console.log(`   ✓ @breezystack/lamejs MP3 OK (${mp3A.length + mp3B.length} B)`);

console.log('7) Verifying culori v4 OKLCH/WCAG & @noble crypto…');
const culori = await import('culori');
const ok = culori.converter('oklch')(culori.parse('#3554f5'));
assert.equal(ok.mode, 'oklch');
assert.ok(culori.wcagContrast('#ffffff', '#3554f5') > 4.5);

const { argon2id } = await import('@noble/hashes/argon2.js');
const { blake3 } = await import('@noble/hashes/blake3.js');
const { sha3_256 } = await import('@noble/hashes/sha3.js');
const { xchacha20poly1305 } = await import('@noble/ciphers/chacha.js');
const { ed25519, x25519 } = await import('@noble/curves/ed25519.js');
const te = new TextEncoder();
const k = argon2id(te.encode('pw'), new Uint8Array(16).fill(9), { t: 2, m: 16384, p: 1, dkLen: 32 });
const n = new Uint8Array(24).fill(7);
const ct = xchacha20poly1305(k, n).encrypt(te.encode('ok-v5'));
assert.equal(new TextDecoder().decode(xchacha20poly1305(k, n).decrypt(ct)), 'ok-v5');
assert.equal(blake3(te.encode('test')).length, 32);
assert.equal(sha3_256(te.encode('test')).length, 32);
const sk = ed25519.utils.randomSecretKey();
assert.equal(ed25519.verify(ed25519.sign(te.encode('msg'), sk), te.encode('msg'), ed25519.getPublicKey(sk)), true);
const ap = x25519.utils.randomSecretKey();
const bp = x25519.utils.randomSecretKey();
assert.deepEqual(x25519.getSharedSecret(ap, x25519.getPublicKey(bp)), x25519.getSharedSecret(bp, x25519.getPublicKey(ap)));
console.log('   ✓ culori OKLCH/WCAG & @noble Argon2id/XChaCha20/BLAKE3/SHA3/Ed25519/X25519 OK');

console.log('8) Verifying QPDF WASM AES-256 lock/unlock round-trip…');
const createQpdf = (await import('@neslinesli93/qpdf-wasm')).default;
const runQ = async (inBytes, args) => {
  const q = await createQpdf({ wasmBinary: fs.readFileSync(path.join(distDir, 'vendor/qpdf.wasm')), noInitialRun: true, print: () => {}, printErr: () => {} });
  if (inBytes) q.FS.writeFile('/in.pdf', inBytes);
  let code = 0;
  try { code = q.callMain(args); } catch (e) { code = typeof e?.status === 'number' ? e.status : 1; }
  let out = null;
  try { out = new Uint8Array(q.FS.readFile('/out.pdf')); } catch { /* ignore */ }
  return { code, out };
};
const blank = await runQ(null, ['--empty', '/out.pdf']);
assert.equal(blank.code, 0);
const encPdf = await runQ(blank.out, ['--encrypt', 'u123', 'o456', '256', '--', '/in.pdf', '/out.pdf']);
assert.equal(encPdf.code, 0);
const badDec = await runQ(encPdf.out, ['--password=wrong', '--decrypt', '/in.pdf', '/out.pdf']);
assert.notEqual(badDec.code, 0);
const goodDec = await runQ(encPdf.out, ['--password=u123', '--decrypt', '/in.pdf', '/out.pdf']);
assert.equal(goodDec.code, 0);
console.log(`   ✓ QPDF WASM AES-256 round-trip OK (${encPdf.out.byteLength} B locked -> ${goodDec.out.byteLength} B unlocked)`);

console.log('\n✅ ALL 8 SMOKE SUITES PASSED');
