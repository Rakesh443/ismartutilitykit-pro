/* iSmartUtilityKit v3.2 — PDF Password Protect & Unlock (ISO 32000-1 Standard Security Handler /V 2 /R 3 RC4-128 + pdf.js fallback for AES-128/256) */
(() => {
  'use strict';
  const T = (window.PK_TOOLS = window.PK_TOOLS || {});

  // ISO 32000-1 32-byte password padding string
  const PAD = new Uint8Array([
    0x28, 0xBF, 0x4E, 0x5E, 0x4E, 0x75, 0x8A, 0x41,
    0x64, 0x00, 0x4E, 0x56, 0xFF, 0xFA, 0x01, 0x08,
    0x2E, 0x2E, 0x00, 0xB6, 0xD0, 0x68, 0x3E, 0x80,
    0x2F, 0x0C, 0xA9, 0xFE, 0x64, 0x53, 0x69, 0x7A
  ]);

  // Pure-JS RFC 1321 MD5 (zero dependencies, works offline in all browsers)
  const MD5_S = [
    7,12,17,22,7,12,17,22,7,12,17,22,7,12,17,22,
    5, 9,14,20,5, 9,14,20,5, 9,14,20,5, 9,14,20,
    4,11,16,23,4,11,16,23,4,11,16,23,4,11,16,23,
    6,10,15,21,6,10,15,21,6,10,15,21,6,10,15,21
  ];
  const MD5_K = new Uint32Array(64);
  for (let i = 0; i < 64; i++) MD5_K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) >>> 0;

  function md5(input) {
    const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
    const len = bytes.length;
    const bitLenLo = (len * 8) >>> 0;
    const bitLenHi = Math.floor((len * 8) / 0x100000000) >>> 0;
    const padLen = ((56 - ((len + 1) % 64)) + 64) % 64;
    const buf = new Uint8Array(len + 1 + padLen + 8);
    buf.set(bytes);
    buf[len] = 0x80;
    const dv = new DataView(buf.buffer);
    dv.setUint32(buf.length - 8, bitLenLo, true);
    dv.setUint32(buf.length - 4, bitLenHi, true);

    let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
    const M = new Uint32Array(16);
    for (let off = 0; off < buf.length; off += 64) {
      for (let j = 0; j < 16; j++) M[j] = dv.getUint32(off + j * 4, true);
      let A = a0, B = b0, C = c0, D = d0;
      for (let i = 0; i < 64; i++) {
        let F, g;
        if (i < 16) { F = (B & C) | ((~B) & D); g = i; }
        else if (i < 32) { F = (D & B) | ((~D) & C); g = (5 * i + 1) % 16; }
        else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; }
        else { F = C ^ (B | (~D)); g = (7 * i) % 16; }
        F = (F + A + MD5_K[i] + M[g]) >>> 0;
        A = D; D = C; C = B;
        const rot = MD5_S[i];
        B = (B + (((F << rot) | (F >>> (32 - rot))) >>> 0)) >>> 0;
      }
      a0 = (a0 + A) >>> 0; b0 = (b0 + B) >>> 0; c0 = (c0 + C) >>> 0; d0 = (d0 + D) >>> 0;
    }
    const out = new Uint8Array(16);
    const odv = new DataView(out.buffer);
    odv.setUint32(0, a0, true); odv.setUint32(4, b0, true);
    odv.setUint32(8, c0, true); odv.setUint32(12, d0, true);
    return out;
  }

  function rc4(key, data) {
    const s = new Uint8Array(256);
    for (let i = 0; i < 256; i++) s[i] = i;
    let j = 0;
    for (let i = 0; i < 256; i++) {
      j = (j + s[i] + key[i % key.length]) & 255;
      const tmp = s[i]; s[i] = s[j]; s[j] = tmp;
    }
    const out = new Uint8Array(data.length);
    let x = 0, y = 0;
    for (let k = 0; k < data.length; k++) {
      x = (x + 1) & 255;
      y = (y + s[x]) & 255;
      const tmp = s[x]; s[x] = s[y]; s[y] = tmp;
      out[k] = data[k] ^ s[(s[x] + s[y]) & 255];
    }
    return out;
  }

  const concat = (...arrs) => {
    const total = arrs.reduce((s, a) => s + a.length, 0);
    const out = new Uint8Array(total);
    let off = 0;
    for (const a of arrs) { out.set(a, off); off += a.length; }
    return out;
  };
  const toHex = (u8) => Array.from(u8, (b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  const fromHex = (hex) => {
    const clean = String(hex || '').replace(/\s+/g, '');
    const out = new Uint8Array(Math.floor(clean.length / 2));
    for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16) || 0;
    return out;
  };
  const equalPrefix = (a, b, n) => {
    if (a.length < n || b.length < n) return false;
    for (let i = 0; i < n; i++) if (a[i] !== b[i]) return false;
    return true;
  };

  // Encode password bytes as ISO Latin-1 (PDFDocEncoding subset) padded/truncated to 32 bytes
  function padPassword(pw) {
    const str = String(pw ?? '');
    const out = new Uint8Array(32);
    const n = Math.min(32, str.length);
    for (let i = 0; i < n; i++) out[i] = str.charCodeAt(i) & 0xff;
    if (n < 32) out.set(PAD.subarray(0, 32 - n), n);
    return out;
  }

  // ISO 32000-1 Algorithm 3 (Compute /O value for R=2 or R=3)
  function computeO(ownerPw, userPw, rev, keyLenBytes) {
    const oPad = padPassword(ownerPw || userPw);
    const uPad = padPassword(userPw);
    let hash = md5(oPad);
    if (rev >= 3) for (let i = 0; i < 50; i++) hash = md5(hash);
    const key = hash.subarray(0, keyLenBytes);
    let out = rc4(key, uPad);
    if (rev >= 3) {
      for (let i = 1; i <= 19; i++) {
        const ki = key.map((b) => b ^ i);
        out = rc4(ki, out);
      }
    }
    return out;
  }

  // ISO 32000-1 Algorithm 2 (Compute file encryption key)
  function computeFileKey(userPad, O, P, id0, rev, keyLenBytes) {
    const pBytes = new Uint8Array([P & 0xff, (P >>> 8) & 0xff, (P >>> 16) & 0xff, (P >>> 24) & 0xff]);
    let hash = md5(concat(userPad, O, pBytes, id0));
    if (rev >= 3) {
      for (let i = 0; i < 50; i++) hash = md5(hash.subarray(0, keyLenBytes));
    }
    return hash.subarray(0, keyLenBytes);
  }

  // ISO 32000-1 Algorithm 4 (R=2) / Algorithm 5 (R=3) (Compute /U value)
  function computeU(fileKey, id0, rev) {
    if (rev < 3) return rc4(fileKey, PAD);
    const h = md5(concat(PAD, id0));
    let out = rc4(fileKey, h);
    for (let i = 1; i <= 19; i++) {
      const ki = fileKey.map((b) => b ^ i);
      out = rc4(ki, out);
    }
    return concat(out, new Uint8Array(16));
  }

  // ISO 32000-1 Algorithm 1 (Derive per-object RC4 key)
  function deriveObjectKey(fileKey, objNum, genNum) {
    const ext = new Uint8Array(5);
    ext[0] = objNum & 0xff; ext[1] = (objNum >>> 8) & 0xff; ext[2] = (objNum >>> 16) & 0xff;
    ext[3] = genNum & 0xff; ext[4] = (genNum >>> 8) & 0xff;
    const h = md5(concat(fileKey, ext));
    return h.subarray(0, Math.min(16, fileKey.length + 5));
  }

  // Build signed 32-bit PDF /P permissions integer
  function buildPermInt(perms = {}) {
    let p = 0xFFFFF0C0; // bits 1-2=0, 7-8=1, 13-32=1
    if (perms.print !== false) p |= (1 << 2);        // bit 3
    if (perms.modify) p |= (1 << 3);                 // bit 4
    if (perms.copy !== false) p |= (1 << 4);         // bit 5
    if (perms.annotate) p |= (1 << 5);               // bit 6
    if (perms.fillForms !== false) p |= (1 << 8);    // bit 9
    if (perms.accessibility !== false) p |= (1 << 9);// bit 10
    if (perms.assemble) p |= (1 << 10);              // bit 11
    if (perms.printHq !== false) p |= (1 << 11);     // bit 12
    return p | 0; // signed 32-bit int
  }

  // Safely read raw bytes from pdf-lib PDFString / PDFHexString
  function getPdfStringBytes(obj, L) {
    if (obj instanceof L.PDFHexString) return fromHex(obj.asString());
    if (obj instanceof L.PDFString) {
      if (typeof obj.asBytes === 'function') return obj.asBytes();
      const raw = obj.asString();
      const out = [];
      for (let i = 0; i < raw.length; i++) {
        if (raw[i] === '\\' && i + 1 < raw.length) {
          const n = raw[++i];
          if (n === 'n') out.push(10);
          else if (n === 'r') out.push(13);
          else if (n === 't') out.push(9);
          else if (n === 'b') out.push(8);
          else if (n === 'f') out.push(12);
          else if (n >= '0' && n <= '7') {
            let oct = n;
            while (oct.length < 3 && i + 1 < raw.length && raw[i + 1] >= '0' && raw[i + 1] <= '7') oct += raw[++i];
            out.push(parseInt(oct, 8) & 0xff);
          } else out.push(n.charCodeAt(0) & 0xff);
        } else out.push(raw.charCodeAt(i) & 0xff);
      }
      return new Uint8Array(out);
    }
    return new Uint8Array(0);
  }

  // Recursively encrypt/decrypt strings & streams inside an indirect object (preserving dicts & stream filters)
  function transformObject(obj, objKey, L, skipRefs = new Set()) {
    const visit = (val) => {
      if (val instanceof L.PDFHexString || val instanceof L.PDFString) {
        const plain = getPdfStringBytes(val, L);
        return L.PDFHexString.of(toHex(rc4(objKey, plain)));
      }
      if (val instanceof L.PDFArray) {
        for (let i = 0; i < val.size(); i++) {
          const item = val.get(i);
          if (item instanceof L.PDFHexString || item instanceof L.PDFString) {
            val.set(i, visit(item));
          } else if (item instanceof L.PDFDict || item instanceof L.PDFArray) {
            visit(item);
          }
        }
        return val;
      }
      if (val instanceof L.PDFRawStream) {
        visit(val.dict);
        const typeVal = val.dict.get(L.PDFName.of('Type'));
        const isXref = typeVal && typeVal.toString() === '/XRef';
        if (!isXref) {
          const nextBytes = rc4(objKey, val.contents);
          val.contents = nextBytes;
          val.dict.set(L.PDFName.of('Length'), L.PDFNumber.of(nextBytes.length));
        }
        return val;
      }
      if (val instanceof L.PDFDict) {
        for (const [k, v] of val.entries()) {
          if (k.toString() === '/Encrypt' || k.toString() === '/ID') continue;
          if (v instanceof L.PDFHexString || v instanceof L.PDFString) {
            val.set(k, visit(v));
          } else if (v instanceof L.PDFDict || v instanceof L.PDFArray) {
            visit(v);
          }
        }
        return val;
      }
      return val;
    };
    return visit(obj);
  }

  // Encrypt any unencrypted PDF with real ISO 32000-1 RC4-128 (/V 2 /R 3)
  async function protectPdf(bytes, userPassword, ownerPassword, perms = {}) {
    const L = window.PDFLib;
    const rawDoc = await L.PDFDocument.load(bytes, { updateMetadata: false });
    // Flatten object streams first so every indirect object is individually addressable in classic xref
    const flatBytes = await rawDoc.save({ useObjectStreams: false, updateFieldAppearances: false });
    const doc = await L.PDFDocument.load(flatBytes, { updateMetadata: false });

    const uPw = String(userPassword || '');
    const oPw = String(ownerPassword || uPw || '');
    if (!uPw && !oPw) throw new Error('Enter at least a User Password or Owner Password.');

    const id0 = new Uint8Array(16);
    if (window.crypto?.getRandomValues) window.crypto.getRandomValues(id0);
    else for (let i = 0; i < 16; i++) id0[i] = Math.floor(Math.random() * 256);

    const rev = 3, keyLenBytes = 16;
    const P = buildPermInt(perms);
    const O = computeO(oPw, uPw, rev, keyLenBytes);
    const fileKey = computeFileKey(padPassword(uPw), O, P, id0, rev, keyLenBytes);
    const U = computeU(fileKey, id0, rev);

    // Transform all existing indirect objects before registering /Encrypt dict
    const objects = doc.context.enumerateIndirectObjects();
    for (const [ref, obj] of objects) {
      const objKey = deriveObjectKey(fileKey, ref.objectNumber, ref.generationNumber);
      transformObject(obj, objKey, L);
    }

    const encDict = doc.context.obj({
      Filter: L.PDFName.of('Standard'),
      V: L.PDFNumber.of(2),
      R: L.PDFNumber.of(3),
      Length: L.PDFNumber.of(128),
      P: L.PDFNumber.of(P),
      O: L.PDFHexString.of(toHex(O)),
      U: L.PDFHexString.of(toHex(U))
    });
    const encRef = doc.context.register(encDict);
    doc.context.trailerInfo.Encrypt = encRef;
    const idHex = toHex(id0);
    doc.context.trailerInfo.ID = doc.context.obj([L.PDFHexString.of(idHex), L.PDFHexString.of(idHex)]);

    const outBytes = await doc.save({ useObjectStreams: false, updateFieldAppearances: false });
    return outBytes;
  }

  // Try lossless structural decrypt for Standard RC4 (/V 1 or /V 2, R=2 or R=3)
  async function tryLosslessRc4Decrypt(bytes, password) {
    const L = window.PDFLib;
    let doc;
    try {
      doc = await L.PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
    } catch (e) {
      return { handled: false, reason: 'Could not parse PDF structure' };
    }
    const encRef = doc.context.trailerInfo?.Encrypt;
    if (!encRef) return { handled: true, alreadyUnlocked: true, bytes, pageCount: doc.getPageCount(), method: 'Already unlocked (no /Encrypt dictionary found)' };

    const encDict = doc.context.lookup(encRef);
    if (!(encDict instanceof L.PDFDict)) return { handled: false, reason: 'Unsupported Encrypt dictionary' };
    const filter = encDict.get(L.PDFName.of('Filter'))?.toString();
    const V = encDict.get(L.PDFName.of('V'))?.asNumber?.() ?? 0;
    const R = encDict.get(L.PDFName.of('R'))?.asNumber?.() ?? 0;
    if (filter !== '/Standard' || (V !== 1 && V !== 2) || (R !== 2 && R !== 3)) {
      return { handled: false, reason: `PDF uses /V ${V} /R ${R} (AES/modern encryption)` };
    }
    const lenBits = encDict.get(L.PDFName.of('Length'))?.asNumber?.() ?? (V === 1 ? 40 : 128);
    const keyLenBytes = Math.max(5, Math.min(16, Math.round(lenBits / 8)));
    const P = encDict.get(L.PDFName.of('P'))?.asNumber?.() ?? 0;
    const O = getPdfStringBytes(doc.context.lookup(encDict.get(L.PDFName.of('O'))), L);
    const U = getPdfStringBytes(doc.context.lookup(encDict.get(L.PDFName.of('U'))), L);
    const idArr = doc.context.lookup(doc.context.trailerInfo.ID);
    const id0 = (idArr instanceof L.PDFArray && idArr.size() > 0) ? getPdfStringBytes(doc.context.lookup(idArr.get(0)), L) : new Uint8Array(0);

    const verifyKey = (userPad) => {
      const fk = computeFileKey(userPad, O, P, id0, R, keyLenBytes);
      const uTest = computeU(fk, id0, R);
      const cmpLen = R >= 3 ? 16 : 32;
      return equalPrefix(uTest, U, cmpLen) ? fk : null;
    };

    // 1. Try as User password
    let fileKey = verifyKey(padPassword(password));
    let matchedAs = 'user';

    // 2. Try as Owner password (ISO 32000-1 Algorithm 7)
    if (!fileKey) {
      let oHash = md5(padPassword(password));
      if (R >= 3) for (let i = 0; i < 50; i++) oHash = md5(oHash);
      const oKey = oHash.subarray(0, keyLenBytes);
      let recoveredUser = O;
      if (R >= 3) {
        for (let i = 19; i >= 0; i--) {
          const ki = oKey.map((b) => b ^ i);
          recoveredUser = rc4(ki, recoveredUser);
        }
      } else {
        recoveredUser = rc4(oKey, O);
      }
      fileKey = verifyKey(recoveredUser);
      if (fileKey) matchedAs = 'owner';
    }

    if (!fileKey) return { handled: true, wrongPassword: true };

    // Decrypt every indirect object except the /Encrypt dictionary itself
    const encObjNum = encRef instanceof L.PDFRef ? encRef.objectNumber : -1;
    const objects = doc.context.enumerateIndirectObjects();
    for (const [ref, obj] of objects) {
      if (ref.objectNumber === encObjNum) continue;
      const objKey = deriveObjectKey(fileKey, ref.objectNumber, ref.generationNumber);
      transformObject(obj, objKey, L);
    }
    delete doc.context.trailerInfo.Encrypt;
    const outBytes = await doc.save({ useObjectStreams: false, updateFieldAppearances: false });
    return {
      handled: true,
      bytes: outBytes,
      pageCount: doc.getPageCount(),
      matchedAs,
      method: `Lossless structural decrypt (RC4-${keyLenBytes * 8}, matched ${matchedAs} password — vector text & layout preserved)`
    };
  }

  // Fallback unlock for AES-128 / AES-256 PDFs via vendored pdf.js + pdf-lib rebuild
  async function unlockViaPdfJsRender(bytes, password, scale = 2) {
    if (!window.pdfjsLib) {
      throw new Error('This PDF uses AES-128/256 encryption which requires pdf.js. Open the full offline bundle (ismartutilitykit-v3-full.html) to unlock it.');
    }
    const task = window.pdfjsLib.getDocument({ data: bytes.slice(0), password });
    let pdf;
    try { pdf = await task.promise; }
    catch (err) {
      if (err?.name === 'PasswordException') {
        if (err.code === 1) throw new Error('Password required — enter the PDF password to unlock.');
        throw new Error('Incorrect password — please double-check and try again.');
      }
      throw err;
    }
    const outDoc = await window.PDFLib.PDFDocument.create();
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const vpBase = page.getViewport({ scale: 1 });
      const vpHi = page.getViewport({ scale });
      const cv = document.createElement('canvas');
      cv.width = Math.round(vpHi.width); cv.height = Math.round(vpHi.height);
      await page.render({ canvasContext: cv.getContext('2d'), viewport: vpHi }).promise;
      const jpgBlob = await new Promise((r) => cv.toBlob(r, 'image/jpeg', 0.92));
      const img = await outDoc.embedJpg(new Uint8Array(await jpgBlob.arrayBuffer()));
      const np = outDoc.addPage([vpBase.width, vpBase.height]);
      np.drawImage(img, { x: 0, y: 0, width: vpBase.width, height: vpBase.height });
    }
    return {
      bytes: await outDoc.save(),
      pageCount: pdf.numPages,
      method: `Render-rebuild unlock via pdf.js (${scale}× crisp JPEG pages — AES/modern PDF decrypted)`
    };
  }

  window.ISK_PDF_CRYPTO = { md5, rc4, protectPdf, tryLosslessRc4Decrypt, unlockViaPdfJsRender };

  // ==================== TOOL 1: PROTECT PDF (PASSWORD & PERMISSIONS) ====================
  T['pdf-protect'] = (box, ctx) => {
    let fileBytes = null, fileName = 'document.pdf', pageCount = 0;
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar" style="justify-content:space-between">
        <div class="toolbar">
          <label class="btn btn-yellow" style="cursor:pointer">Choose PDF<input type="file" accept="application/pdf,.pdf" id="ppFile" class="sr-only"></label>
          <button type="button" class="btn btn-sm" id="ppSample">Use Demo PDF</button>
          <span class="small muted" id="ppFileInfo">No PDF loaded yet</span>
        </div>
        <a href="#/tool/pdf-unlock" class="btn btn-sm">Need to unlock a PDF? →</a>
      </div>
      <div class="studio-grid-2">
        <div class="field-group">
          <label>User Password (required to open the PDF)</label>
          <input type="password" class="input mono" id="ppUserPw" placeholder="e.g. OpenMe#2026" autocomplete="new-password">
        </div>
        <div class="field-group">
          <label>Owner Password (optional — controls permissions)</label>
          <input type="password" class="input mono" id="ppOwnerPw" placeholder="Leave blank to match User Password" autocomplete="new-password">
        </div>
      </div>
      <label class="check-row small"><input type="checkbox" id="ppShowPw">Show passwords</label>
      <div class="card" style="padding:12px;background:var(--surface-2);display:flex;flex-direction:column;gap:8px">
        <strong class="small">Document Permissions (ISO 32000-1 Standard RC4-128)</strong>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:6px">
          <label class="check-row small"><input type="checkbox" id="ppPermPrint" checked>Allow Printing</label>
          <label class="check-row small"><input type="checkbox" id="ppPermCopy" checked>Allow Copy / Extract Text</label>
          <label class="check-row small"><input type="checkbox" id="ppPermFill" checked>Allow Form Filling</label>
          <label class="check-row small"><input type="checkbox" id="ppPermAnnot">Allow Annotations</label>
          <label class="check-row small"><input type="checkbox" id="ppPermModify">Allow Modifying Pages</label>
          <label class="check-row small"><input type="checkbox" id="ppPermAssemble">Allow Rotate / Assemble</label>
        </div>
      </div>
      <div class="toolbar">
        <button type="button" class="btn btn-dark" id="ppGoBtn">🔒 Encrypt &amp; Download PDF</button>
        <button type="button" class="btn btn-sm" id="ppVerifyBtn" disabled>Send Protected PDF to Unlock Tester →</button>
      </div>
      <div class="status-bar"><span id="ppStatus">100% client-side ISO 32000-1 Standard Security (/V 2 /R 3, RC4-128). Zero uploads.</span></div>
      <div class="small muted">Note: Passwords and PDF bytes never leave this browser tab. RC4-128 is widely compatible across Adobe Acrobat, Chrome, Firefox, Edge, Preview &amp; mobile viewers.</div>
    </div>`;

    let lastProtectedBlob = null;
    const setFile = async (bytes, name) => {
      try {
        const d = await window.PDFLib.PDFDocument.load(bytes, { updateMetadata: false });
        fileBytes = bytes; fileName = name || 'document.pdf'; pageCount = d.getPageCount();
        box.querySelector('#ppFileInfo').textContent = `${fileName} · ${pageCount} page(s) · ${ctx.fmtBytes(bytes.byteLength)}`;
        box.querySelector('#ppStatus').textContent = 'Ready to encrypt locally.';
      } catch (e) {
        ctx.toast('Could not load PDF: ' + e.message);
      }
    };
    box.querySelector('#ppFile').onchange = async (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      await setFile(new Uint8Array(await f.arrayBuffer()), f.name);
    };
    box.querySelector('#ppSample').onclick = async () => {
      const d = await window.PDFLib.PDFDocument.create();
      const p = d.addPage([595, 842]);
      p.drawText('iSmartUtilityKit Confidential Demo PDF', { x: 52, y: 760, size: 22 });
      p.drawText('This sample document can be encrypted and unlocked 100% offline.', { x: 52, y: 720, size: 12 });
      p.drawText('Verify: wrong passwords are rejected; the right password opens cleanly.', { x: 52, y: 696, size: 12 });
      await setFile(await d.save(), 'demo-confidential.pdf');
    };
    box.querySelector('#ppShowPw').onchange = (e) => {
      const t = e.target.checked ? 'text' : 'password';
      box.querySelector('#ppUserPw').type = t; box.querySelector('#ppOwnerPw').type = t;
    };
    box.querySelector('#ppGoBtn').onclick = async () => {
      if (!fileBytes) return ctx.toast('Load a PDF or click Use Demo PDF first');
      const uPw = box.querySelector('#ppUserPw').value;
      const oPw = box.querySelector('#ppOwnerPw').value;
      if (!uPw && !oPw) return ctx.toast('Enter at least a User or Owner password');
      const btn = box.querySelector('#ppGoBtn'); btn.disabled = true; btn.textContent = 'Encrypting…';
      try {
        const encBytes = await protectPdf(fileBytes, uPw, oPw, {
          print: box.querySelector('#ppPermPrint').checked,
          printHq: box.querySelector('#ppPermPrint').checked,
          copy: box.querySelector('#ppPermCopy').checked,
          accessibility: box.querySelector('#ppPermCopy').checked,
          fillForms: box.querySelector('#ppPermFill').checked,
          annotate: box.querySelector('#ppPermAnnot').checked,
          modify: box.querySelector('#ppPermModify').checked,
          assemble: box.querySelector('#ppPermAssemble').checked
        });
        const outName = fileName.replace(/\.pdf$/i, '') + '-protected.pdf';
        lastProtectedBlob = new Blob([encBytes], { type: 'application/pdf' });
        ctx.downloadBlob(lastProtectedBlob, outName);
        box.querySelector('#ppVerifyBtn').disabled = false;
        box.querySelector('#ppStatus').textContent = `✓ Encrypted ${outName} (${ctx.fmtBytes(encBytes.byteLength)}) with RC4-128 (/V 2 /R 3).`;
      } catch (e) {
        box.querySelector('#ppStatus').textContent = 'Encryption failed: ' + e.message;
        ctx.toast('Encryption failed: ' + e.message);
      } finally { btn.disabled = false; btn.textContent = '🔒 Encrypt & Download PDF'; }
    };
    box.querySelector('#ppVerifyBtn').onclick = () => {
      if (!lastProtectedBlob) return;
      ctx.sendTo('pdf-unlock', { pdfBytes: lastProtectedBlob, fileName: fileName.replace(/\.pdf$/i, '') + '-protected.pdf' }, 'Loaded encrypted PDF in Unlock PDF');
    };
    if (ctx.handoff?.pdfBytes) {
      Promise.resolve(ctx.handoff.pdfBytes.arrayBuffer ? ctx.handoff.pdfBytes.arrayBuffer() : ctx.handoff.pdfBytes)
        .then((ab) => setFile(new Uint8Array(ab), ctx.handoff.fileName || 'edited.pdf'));
    } else if (ctx.droppedFile) {
      ctx.droppedFile.arrayBuffer().then((ab) => setFile(new Uint8Array(ab), ctx.droppedFile.name));
    }
  };

  // ==================== TOOL 2: UNLOCK PDF (PASSWORD REMOVER) ====================
  T['pdf-unlock'] = (box, ctx) => {
    let fileBytes = null, fileName = 'locked.pdf';
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar" style="justify-content:space-between">
        <div class="toolbar">
          <label class="btn btn-yellow" style="cursor:pointer">Choose Locked PDF<input type="file" accept="application/pdf,.pdf" id="puFile" class="sr-only"></label>
          <span class="small muted" id="puFileInfo">No PDF loaded yet</span>
        </div>
        <a href="#/tool/pdf-protect" class="btn btn-sm">Protect a PDF? →</a>
      </div>
      <div class="studio-grid-2">
        <div class="field-group">
          <label>PDF Password (User or Owner password)</label>
          <input type="password" class="input mono" id="puPw" placeholder="Enter the authorized password" autocomplete="off">
        </div>
        <div class="field-group">
          <label>AES Fallback Render Quality (only for AES-128/256 PDFs)</label>
          <select class="select" id="puScale">
            <option value="1.5">1.5× Standard (smaller file)</option>
            <option value="2" selected>2× Sharp (recommended)</option>
            <option value="3">3× Print HD (larger file)</option>
          </select>
        </div>
      </div>
      <label class="check-row small"><input type="checkbox" id="puShowPw">Show password</label>
      <div class="toolbar">
        <button type="button" class="btn btn-dark" id="puGoBtn">🔓 Unlock &amp; Save PDF</button>
      </div>
      <div class="status-bar"><span id="puStatus">Removes password protection using your authorized password. Lossless RC4 decrypt preserves vector text; AES-128/256 falls back to high-DPI pdf.js rebuild.</span></div>
      <div class="small muted">Honest limit: this tool only unlocks PDFs when you supply the valid password (or owner password to lift print/copy restrictions). It never cracks or bypasses unknown passwords.</div>
    </div>`;

    const setFile = (bytes, name) => {
      fileBytes = bytes; fileName = name || 'locked.pdf';
      box.querySelector('#puFileInfo').textContent = `${fileName} · ${ctx.fmtBytes(bytes.byteLength)}`;
      box.querySelector('#puStatus').textContent = 'Enter password and click Unlock & Save PDF.';
    };
    box.querySelector('#puFile').onchange = async (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      setFile(new Uint8Array(await f.arrayBuffer()), f.name);
    };
    box.querySelector('#puShowPw').onchange = (e) => {
      box.querySelector('#puPw').type = e.target.checked ? 'text' : 'password';
    };
    box.querySelector('#puGoBtn').onclick = async () => {
      if (!fileBytes) return ctx.toast('Choose a PDF file first');
      const pw = box.querySelector('#puPw').value;
      const scale = Number(box.querySelector('#puScale').value) || 2;
      const btn = box.querySelector('#puGoBtn'); btn.disabled = true; btn.textContent = 'Unlocking…';
      try {
        const res = await tryLosslessRc4Decrypt(fileBytes, pw);
        if (res.handled && res.wrongPassword) {
          throw new Error('Incorrect password — please double-check and try again.');
        }
        let outBytes, method, pageCount;
        if (res.handled) {
          outBytes = res.bytes; method = res.method; pageCount = res.pageCount;
        } else {
          const fb = await unlockViaPdfJsRender(fileBytes, pw, scale);
          outBytes = fb.bytes; method = fb.method; pageCount = fb.pageCount;
        }
        const outName = fileName.replace(/(-protected)?\.pdf$/i, '') + '-unlocked.pdf';
        ctx.downloadBlob(new Blob([outBytes], { type: 'application/pdf' }), outName);
        box.querySelector('#puStatus').textContent = `✓ Unlocked ${outName} (${pageCount} page(s), ${ctx.fmtBytes(outBytes.byteLength)}) — ${method}`;
      } catch (e) {
        box.querySelector('#puStatus').textContent = '✕ ' + e.message;
        ctx.toast(e.message);
      } finally { btn.disabled = false; btn.textContent = '🔓 Unlock & Save PDF'; }
    };

    if (ctx.handoff?.pdfBytes) {
      Promise.resolve(ctx.handoff.pdfBytes.arrayBuffer ? ctx.handoff.pdfBytes.arrayBuffer() : ctx.handoff.pdfBytes)
        .then((ab) => setFile(new Uint8Array(ab), ctx.handoff.fileName || 'protected.pdf'));
    } else if (ctx.droppedFile) {
      ctx.droppedFile.arrayBuffer().then((ab) => setFile(new Uint8Array(ab), ctx.droppedFile.name));
    }
  };
})();
