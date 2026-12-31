/* iSmartUtilityKit v3.4 — Suite Pro Pack (11 offline Tier 1/2 tools: SVG Optimizer, Glass/Neu/Brutal CSS, Font Inspector, Key Pair Gen, File Checksum, Marketing ROI, Age/Date Calc, Thread Splitter, Hashtag Formatter, Extract Audio from Video, Audio FX & Spectrogram) */
(() => {
  'use strict';
  const T = (window.PK_TOOLS = window.PK_TOOLS || {});

  // Pure-JS RFC 1321 MD5 for File Checksum Verifier (zero external dependencies)
  const MD5_S = [7,12,17,22,7,12,17,22,7,12,17,22,7,12,17,22,5,9,14,20,5,9,14,20,5,9,14,20,5,9,14,20,4,11,16,23,4,11,16,23,4,11,16,23,4,11,16,23,6,10,15,21,6,10,15,21,6,10,15,21,6,10,15,21];
  const MD5_K = new Uint32Array(64);
  for (let i = 0; i < 64; i++) MD5_K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) >>> 0;
  function md5Hex(bytes) {
    const len = bytes.length, padLen = ((56 - ((len + 1) % 64)) + 64) % 64;
    const buf = new Uint8Array(len + 1 + padLen + 8); buf.set(bytes); buf[len] = 0x80;
    const dv = new DataView(buf.buffer);
    dv.setUint32(buf.length - 8, (len * 8) >>> 0, true); dv.setUint32(buf.length - 4, Math.floor((len * 8) / 0x100000000) >>> 0, true);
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
        F = (F + A + MD5_K[i] + M[g]) >>> 0; A = D; D = C; C = B;
        const rot = MD5_S[i]; B = (B + (((F << rot) | (F >>> (32 - rot))) >>> 0)) >>> 0;
      }
      a0 = (a0 + A) >>> 0; b0 = (b0 + B) >>> 0; c0 = (c0 + C) >>> 0; d0 = (d0 + D) >>> 0;
    }
    const out = new Uint8Array(16), o = new DataView(out.buffer);
    o.setUint32(0, a0, true); o.setUint32(4, b0, true); o.setUint32(8, c0, true); o.setUint32(12, d0, true);
    return [...out].map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  const abToPem = (ab, label) => {
    const b64 = btoa(String.fromCharCode(...new Uint8Array(ab)));
    return `-----BEGIN ${label}-----\n${b64.match(/.{1,64}/g).join('\n')}\n-----END ${label}-----`;
  };
  function encodeWav16(audioBuf) {
    const numCh = Math.min(2, audioBuf.numberOfChannels), len = audioBuf.length, sr = audioBuf.sampleRate;
    const out = new ArrayBuffer(44 + len * numCh * 2), dv = new DataView(out);
    const wr = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
    wr(0, 'RIFF'); dv.setUint32(4, 36 + len * numCh * 2, true); wr(8, 'WAVE'); wr(12, 'fmt ');
    dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, numCh, true); dv.setUint32(24, sr, true);
    dv.setUint32(28, sr * numCh * 2, true); dv.setUint16(32, numCh * 2, true); dv.setUint16(34, 16, true);
    wr(36, 'data'); dv.setUint32(40, len * numCh * 2, true);
    const chs = Array.from({ length: numCh }, (_, c) => audioBuf.getChannelData(c));
    let pos = 44;
    for (let i = 0; i < len; i++) for (let c = 0; c < numCh; c++) {
      const v = Math.max(-1, Math.min(1, chs[c][i]));
      dv.setInt16(pos, v < 0 ? v * 0x8000 : v * 0x7FFF, true); pos += 2;
    }
    return new Blob([out], { type: 'audio/wav' });
  }

  // ==================== DESIGN 1: SVG OPTIMIZER & INSPECTOR ====================
  T['svg-optimizer'] = (box, ctx) => {
    const demo = `<?xml version="1.0" encoding="UTF-8"?>\n<!-- Created with Vector Tool -->\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120.0000 120.0000" width="120" height="120">\n  <metadata>Remove me</metadata>\n  <defs></defs>\n  <g>\n    <circle cx="60.0000" cy="60.0000" r="46.12345" fill="#3554f5" />\n    <path d="M 40.1234 62.5000 L 54.9999 76.2500 L 82.0012 45.7500" stroke="#ffffff" stroke-width="9" fill="none" stroke-linecap="round" />\n  </g>\n</svg>`;
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <label class="btn btn-sm btn-yellow" style="cursor:pointer">Upload SVG<input type="file" accept=".svg,image/svg+xml" id="soFile" class="sr-only"></label>
        <label class="small">Decimals <input type="number" class="input" id="soDec" min="0" max="4" value="1" style="width:54px"></label>
        <button type="button" class="btn btn-sm btn-dark" id="soDl">Download Optimized SVG</button>
        <button type="button" class="btn btn-sm" id="soCopy">Copy SVG</button>
        <span class="badge-pill badge-mint" id="soStat"></span>
      </div>
      <div class="studio-grid-2">
        <div class="field-group"><label>Input SVG</label><textarea class="textarea" id="soIn" rows="8">${ctx.esc(demo)}</textarea></div>
        <div class="field-group"><label>Optimized SVG</label><textarea class="textarea" id="soOut" rows="8" readonly></textarea></div>
      </div>
      <div class="preview-box" id="soPrev" style="min-height:140px"></div>
    </div>`;
    const q = (s) => box.querySelector(s);
    const run = () => {
      const raw = q('#soIn').value, dec = Math.max(0, Math.min(4, Number(q('#soDec').value) || 1));
      let s = raw.replace(/<\?xml[\s\S]*?\?>/gi, '').replace(/<!--[\s\S]*?-->/g, '').replace(/<metadata[\s\S]*?<\/metadata>/gi, '').replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<defs>\s*<\/defs>/gi, '').replace(/<title>[\s\S]*?<\/title>/gi, '');
      s = s.replace(/\s+on\w+="[^"]*"/gi, '').replace(/(\d+\.\d{2,})/g, (m) => Number(m).toFixed(dec).replace(/\.?0+$/, ''));
      s = s.replace(/>\s+</g, '><').replace(/\s{2,}/g, ' ').trim();
      q('#soOut').value = s;
      const pct = raw.length ? (((raw.length - s.length) / raw.length) * 100).toFixed(1) : '0';
      q('#soStat').textContent = `${raw.length} → ${s.length} B (${pct}% smaller)`;
      const doc = new DOMParser().parseFromString(s, 'image/svg+xml');
      const okSvg = doc.querySelector('svg');
      q('#soPrev').innerHTML = okSvg ? okSvg.outerHTML : '<span class="muted">Invalid SVG markup</span>';
    };
    q('#soIn').oninput = run; q('#soDec').oninput = run;
    q('#soFile').onchange = async (e) => { const f = e.target.files?.[0]; if (f) { q('#soIn').value = await f.text(); run(); } };
    q('#soCopy').onclick = () => { navigator.clipboard?.writeText(q('#soOut').value); ctx.toast('Copied SVG'); };
    q('#soDl').onclick = () => ctx.downloadText(q('#soOut').value, 'optimized.svg', 'image/svg+xml');
    run();
  };

  // ==================== DESIGN 2: GLASS / NEUMORPHISM / NEO-BRUTALISM CSS ====================
  T['css-surface-gen'] = (box, ctx) => {
    let style = 'glass';
    box.innerHTML = `<div class="studio-card">
      <div class="tabs" id="csTabs">
        <button type="button" class="tab-btn active" data-s="glass">Glassmorphism</button>
        <button type="button" class="tab-btn" data-s="neu">Neumorphism</button>
        <button type="button" class="tab-btn" data-s="brutal">Neo-Brutalism</button>
      </div>
      <div class="studio-grid-2">
        <div class="preview-box" id="csStage" style="min-height:220px;border-radius:12px"><div id="csCard" style="width:210px;height:126px;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:15px">Surface Card</div></div>
        <div class="field-group" style="gap:10px">
          <label class="small">Base Color <input type="color" id="csCol" value="#6366f1"></label>
          <label class="small">Blur / Offset <input type="range" id="csAmt" min="4" max="28" value="14" style="width:100%"></label>
          <label class="small">Radius <input type="range" id="csRad" min="0" max="32" value="16" style="width:100%"></label>
          <pre class="code-out mono" id="csCss" style="font-size:11.5px"></pre>
          <button type="button" class="btn btn-sm btn-yellow" id="csCopy">Copy CSS</button>
        </div>
      </div>
    </div>`;
    const q = (s) => box.querySelector(s);
    const render = () => {
      const col = q('#csCol').value, amt = Number(q('#csAmt').value) || 14, rad = Number(q('#csRad').value) || 16;
      const stage = q('#csStage'), card = q('#csCard'); let css = '';
      if (style === 'glass') {
        stage.style.background = `linear-gradient(135deg, ${col}, #ec4899)`; card.style.color = '#ffffff';
        css = `background: rgba(255, 255, 255, 0.22);\nbackdrop-filter: blur(${amt}px);\n-webkit-backdrop-filter: blur(${amt}px);\nborder-radius: ${rad}px;\nborder: 1px solid rgba(255, 255, 255, 0.38);`;
      } else if (style === 'neu') {
        stage.style.background = '#e8ecf2'; card.style.color = '#1e293b';
        css = `background: #e8ecf2;\nborder-radius: ${rad}px;\nbox-shadow: ${amt}px ${amt}px ${amt * 2}px #c6cad0, -${amt}px -${amt}px ${amt * 2}px #ffffff;`;
      } else {
        stage.style.background = '#fef9c3'; card.style.color = '#111111';
        css = `background: ${col};\nborder: 3px solid #111111;\nborder-radius: ${rad}px;\nbox-shadow: ${Math.round(amt * 0.5)}px ${Math.round(amt * 0.5)}px 0 #111111;`;
      }
      card.setAttribute('style', `width:210px;height:126px;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:15px;${css}`);
      q('#csCss').textContent = css;
    };
    box.querySelectorAll('#csTabs .tab-btn').forEach((b) => { b.onclick = () => { style = b.dataset.s; box.querySelectorAll('#csTabs .tab-btn').forEach((x) => x.classList.toggle('active', x === b)); render(); }; });
    ['#csCol', '#csAmt', '#csRad'].forEach((s) => { q(s).oninput = render; });
    q('#csCopy').onclick = () => { navigator.clipboard?.writeText(q('#csCss').textContent); ctx.toast('Copied CSS'); };
    render();
  };

  // ==================== DESIGN 3: LOCAL FONT INSPECTOR ====================
  T['font-inspector'] = (box, ctx) => {
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <label class="btn btn-sm btn-yellow" style="cursor:pointer">Load .ttf / .otf / .woff / .woff2<input type="file" accept=".ttf,.otf,.woff,.woff2" id="fiFile" class="sr-only"></label>
        <input class="input" id="fiText" value="The quick brown fox jumps over the lazy dog — 0123456789 ₹$€" style="max-width:420px">
      </div>
      <div class="status-bar"><span id="fiMeta">Drop a local font file or preview your system font stack below.</span></div>
      <div id="fiSpec" style="display:flex;flex-direction:column;gap:12px;padding:12px;border:1px solid var(--edge);border-radius:10px;background:var(--field)"></div>
    </div>`;
    let fontName = 'system-ui, sans-serif';
    const q = (s) => box.querySelector(s);
    const parseSfntMeta = (ab) => {
      try {
        const dv = new DataView(ab), numTables = dv.getUint16(4, false);
        let nameOff = 0;
        for (let i = 0; i < numTables; i++) {
          const base = 12 + i * 16;
          const tag = String.fromCharCode(dv.getUint8(base), dv.getUint8(base + 1), dv.getUint8(base + 2), dv.getUint8(base + 3));
          if (tag === 'name') { nameOff = dv.getUint32(base + 8, false); break; }
        }
        if (!nameOff) return {};
        const count = dv.getUint16(nameOff + 2, false), strOff = nameOff + dv.getUint16(nameOff + 4, false), out = {};
        const dec = new TextDecoder('utf-16be'), dec8 = new TextDecoder('utf-8');
        for (let i = 0; i < count; i++) {
          const r = nameOff + 6 + i * 12, pid = dv.getUint16(r, false), nid = dv.getUint16(r + 6, false), len = dv.getUint16(r + 8, false), off = dv.getUint16(r + 10, false);
          if ([0, 1, 2, 4, 5].includes(nid) && !out[nid]) {
            const bytes = new Uint8Array(ab, strOff + off, Math.min(len, ab.byteLength - strOff - off));
            out[nid] = (pid === 3 || pid === 0 ? dec.decode(bytes) : dec8.decode(bytes)).replace(/\0/g, '').trim();
          }
        }
        return out;
      } catch { return {}; }
    };
    const draw = () => {
      const t = ctx.esc(q('#fiText').value);
      q('#fiSpec').innerHTML = [12, 16, 22, 32, 44].map((sz) => `<div style="font-family:${fontName};font-size:${sz}px;line-height:1.25;border-bottom:1px dashed var(--edge);padding-bottom:6px"><span class="small muted mono" style="font-size:10px;margin-right:8px">${sz}px</span>${t}</div>`).join('');
    };
    q('#fiFile').onchange = async (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      const ab = await f.arrayBuffer();
      const meta = parseSfntMeta(ab);
      const ff = new FontFace('ISK_PreviewFont', ab); await ff.load(); document.fonts.add(ff);
      fontName = '"ISK_PreviewFont", system-ui, sans-serif';
      q('#fiMeta').textContent = `${meta[4] || meta[1] || f.name} · Style: ${meta[2] || 'Regular'} · ${meta[5] || ''} · ${ctx.fmtBytes(ab.byteLength)}`;
      draw();
    };
    q('#fiText').oninput = draw; draw();
  };

  // ==================== SECURITY 1: WEB CRYPTO KEY PAIR GENERATOR ====================
  T['keypair-generator'] = (box, ctx) => {
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <select class="select" id="kpAlg" style="width:auto">
          <option value="RSA-PSS-2048">RSA-PSS 2048-bit (Sign/Verify)</option>
          <option value="RSA-OAEP-2048">RSA-OAEP 2048-bit (Encrypt)</option>
          <option value="ECDSA-P256" selected>ECDSA P-256 (Fast Modern)</option>
          <option value="ECDSA-P384">ECDSA P-384</option>
        </select>
        <button type="button" class="btn btn-yellow" id="kpGen">Generate Key Pair</button>
        <button type="button" class="btn btn-sm" id="kpDlPub">Download Public .pem</button>
        <button type="button" class="btn btn-sm btn-dark" id="kpDlPriv">Download Private .pem</button>
      </div>
      <div class="studio-grid-2">
        <div class="field-group"><label>Public Key (SPKI PEM)</label><textarea class="textarea mono" id="kpPub" rows="8" readonly></textarea></div>
        <div class="field-group"><label>Private Key (PKCS#8 PEM — stays strictly in RAM)</label><textarea class="textarea mono" id="kpPriv" rows="8" readonly></textarea></div>
      </div>
      <div class="status-bar"><span id="kpStat">Generated via native Web Crypto API — zero network calls.</span></div>
    </div>`;
    const q = (s) => box.querySelector(s);
    const generate = async () => {
      const alg = q('#kpAlg').value; q('#kpStat').textContent = 'Generating…';
      let spec, usages;
      if (alg === 'ECDSA-P256') { spec = { name: 'ECDSA', namedCurve: 'P-256' }; usages = ['sign', 'verify']; }
      else if (alg === 'ECDSA-P384') { spec = { name: 'ECDSA', namedCurve: 'P-384' }; usages = ['sign', 'verify']; }
      else if (alg === 'RSA-PSS-2048') { spec = { name: 'RSA-PSS', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }; usages = ['sign', 'verify']; }
      else { spec = { name: 'RSA-OAEP', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }; usages = ['encrypt', 'decrypt']; }
      const pair = await crypto.subtle.generateKey(spec, true, usages);
      q('#kpPub').value = abToPem(await crypto.subtle.exportKey('spki', pair.publicKey), 'PUBLIC KEY');
      q('#kpPriv').value = abToPem(await crypto.subtle.exportKey('pkcs8', pair.privateKey), 'PRIVATE KEY');
      q('#kpStat').textContent = `✓ Generated ${alg} key pair locally in browser RAM.`;
    };
    q('#kpGen').onclick = generate;
    q('#kpDlPub').onclick = () => q('#kpPub').value && ctx.downloadText(q('#kpPub').value, 'public.pem', 'application/x-pem-file');
    q('#kpDlPriv').onclick = () => q('#kpPriv').value && ctx.downloadText(q('#kpPriv').value, 'private.pem', 'application/x-pem-file');
    generate();
  };

  // ==================== SECURITY 2: FILE HASH & CHECKSUM VERIFIER ====================
  T['file-checksum'] = (box, ctx) => {
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <label class="btn btn-sm btn-yellow" style="cursor:pointer">Choose File(s)<input type="file" multiple id="fcFile" class="sr-only"></label>
        <button type="button" class="btn btn-sm" id="fcDemo">Hash Sample Text</button>
        <input class="input mono" id="fcExp" placeholder="Paste expected MD5/SHA hash to verify…" style="max-width:340px">
      </div>
      <div class="status-bar"><span id="fcVer">Drop any file to compute MD5, SHA-1, SHA-256, SHA-384 &amp; SHA-512 locally.</span></div>
      <div id="fcList" class="ws-list"></div>
    </div>`;
    let hashes = [];
    const q = (s) => box.querySelector(s);
    const check = () => {
      const exp = q('#fcExp').value.trim().toLowerCase();
      if (!exp) { q('#fcVer').textContent = hashes.length ? `Computed checksums for ${hashes.length} file(s).` : 'Choose a file to inspect.'; return; }
      const hit = hashes.find((h) => Object.values(h.alg).some((v) => v === exp));
      q('#fcVer').innerHTML = hit ? `<strong style="color:var(--success)">✓ MATCHED ${ctx.esc(hit.name)}!</strong>` : `<strong style="color:var(--danger)">✕ No hash matched expected checksum.</strong>`;
    };
    const compute = async (name, bytes) => {
      const alg = {
        MD5: md5Hex(bytes),
        'SHA-1': toHex(await crypto.subtle.digest('SHA-1', bytes)),
        'SHA-256': toHex(await crypto.subtle.digest('SHA-256', bytes)),
        'SHA-512': toHex(await crypto.subtle.digest('SHA-512', bytes))
      };
      hashes.unshift({ name, size: bytes.length, alg });
      q('#fcList').innerHTML = hashes.map((h) => `<div class="studio-card" style="padding:10px;gap:6px"><strong>${ctx.esc(h.name)} <span class="small muted">(${ctx.fmtBytes(h.size)})</span></strong>${Object.entries(h.alg).map(([k, v]) => `<div class="small mono" style="overflow-wrap:anywhere"><strong>${k}:</strong> ${v}</div>`).join('')}</div>`).join('');
      check();
    };
    q('#fcFile').onchange = async (e) => { for (const f of [...(e.target.files || [])]) await compute(f.name, new Uint8Array(await f.arrayBuffer())); e.target.value = ''; };
    q('#fcDemo').onclick = () => compute('sample-verify.txt', new TextEncoder().encode('iSmartUtilityKit integrity check'));
    q('#fcExp').oninput = check;
    q('#fcDemo').click();
  };

  // ==================== BUSINESS: ROI / ROAS / CTR / CPM / CPC / COMMISSION / CAGR ====================
  T['marketing-roi-calc'] = (box) => {
    box.innerHTML = `<div class="studio-card">
      <div class="studio-grid-2">
        <div class="field-group"><label>Ad Spend / Cost (₹ / $)</label><input type="number" class="input" id="mrSpend" value="50000"></div>
        <div class="field-group"><label>Revenue Generated</label><input type="number" class="input" id="mrRev" value="185000"></div>
        <div class="field-group"><label>Impressions</label><input type="number" class="input" id="mrImp" value="250000"></div>
        <div class="field-group"><label>Clicks</label><input type="number" class="input" id="mrClk" value="6200"></div>
        <div class="field-group"><label>Conversions / Orders</label><input type="number" class="input" id="mrConv" value="145"></div>
        <div class="field-group"><label>Sales Commission % · Years (CAGR)</label><div style="display:flex;gap:6px"><input type="number" class="input" id="mrCom" value="8"><input type="number" class="input" id="mrYrs" min="0.1" step="0.5" value="2"></div></div>
      </div>
      <div class="quick-grid" id="mrOut"></div>
    </div>`;
    const q = (s) => box.querySelector(s);
    const run = () => {
      const spend = Math.max(0.01, Number(q('#mrSpend').value) || 0);
      const rev = Number(q('#mrRev').value) || 0, imp = Math.max(1, Number(q('#mrImp').value) || 0);
      const clk = Math.max(1, Number(q('#mrClk').value) || 0), conv = Math.max(1, Number(q('#mrConv').value) || 0);
      const com = Number(q('#mrCom').value) || 0, yrs = Math.max(0.1, Number(q('#mrYrs').value) || 1);
      const roi = ((rev - spend) / spend) * 100, roas = rev / spend, ctr = (clk / imp) * 100;
      const cpm = (spend / imp) * 1000, cpc = spend / clk, cpa = spend / conv;
      const cagr = rev > 0 ? (Math.pow(rev / spend, 1 / yrs) - 1) * 100 : 0;
      const cards = [['ROI', `${roi.toFixed(1)}%`], ['ROAS', `${roas.toFixed(2)}×`], ['CTR', `${ctr.toFixed(2)}%`], ['CPM', cpm.toFixed(2)], ['CPC', cpc.toFixed(2)], ['CPA / CAC', cpa.toFixed(2)], ['Commission', (rev * com / 100).toFixed(2)], ['CAGR', `${cagr.toFixed(1)}%`]];
      q('#mrOut').innerHTML = cards.map(([k, v]) => `<div class="card" style="padding:12px"><div class="small muted">${k}</div><strong class="mono" style="font-size:20px">${v}</strong></div>`).join('');
    };
    box.querySelectorAll('input').forEach((el) => { el.oninput = run; }); run();
  };

  // ==================== UTILITIES: AGE & DATE-DIFF CALCULATOR ====================
  T['age-date-calc'] = (box) => {
    const today = new Date().toISOString().slice(0, 10);
    box.innerHTML = `<div class="studio-card">
      <div class="studio-grid-2">
        <div class="field-group"><label>Start Date / Date of Birth</label><input type="date" class="input" id="adStart" value="1998-08-15"></div>
        <div class="field-group"><label>End Date / As of Date</label><input type="date" class="input" id="adEnd" value="${today}"></div>
      </div>
      <div class="quick-grid" id="adOut"></div>
      <div class="toolbar"><label class="small">Add/Subtract days from End Date <input type="number" class="input" id="adOff" value="30" style="width:90px"></label><span class="mono" id="adRes"></span></div>
    </div>`;
    const q = (s) => box.querySelector(s);
    const run = () => {
      let a = new Date(q('#adStart').value + 'T00:00:00'), b = new Date(q('#adEnd').value + 'T00:00:00');
      if (isNaN(a) || isNaN(b)) return;
      if (a > b) [a, b] = [b, a];
      let yrs = b.getFullYear() - a.getFullYear(), mos = b.getMonth() - a.getMonth(), days = b.getDate() - a.getDate();
      if (days < 0) { mos--; days += new Date(b.getFullYear(), b.getMonth(), 0).getDate(); }
      if (mos < 0) { yrs--; mos += 12; }
      const totalDays = Math.round((b - a) / 86400000);
      let bizDays = 0; for (let d = new Date(a); d < b; d.setDate(d.getDate() + 1)) { const wd = d.getDay(); if (wd !== 0 && wd !== 6) bizDays++; }
      q('#adOut').innerHTML = [['Exact Diff', `${yrs}y ${mos}m ${days}d`], ['Total Days', totalDays.toLocaleString()], ['Total Weeks', (totalDays / 7).toFixed(1)], ['Business Days', bizDays.toLocaleString()]].map(([k, v]) => `<div class="card" style="padding:12px"><div class="small muted">${k}</div><strong class="mono" style="font-size:19px">${v}</strong></div>`).join('');
      const tgt = new Date(q('#adEnd').value + 'T00:00:00'); tgt.setDate(tgt.getDate() + (Number(q('#adOff').value) || 0));
      q('#adRes').textContent = `→ ${tgt.toDateString()}`;
    };
    ['#adStart', '#adEnd', '#adOff'].forEach((s) => { q(s).oninput = run; }); run();
  };

  // ==================== SOCIAL 1: THREAD SPLITTER ====================
  T['thread-splitter'] = (box, ctx) => {
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <select class="select" id="tsLim" style="width:auto"><option value="280">X / Twitter (280 chars)</option><option value="300">Bluesky (300 chars)</option><option value="500">Threads / Mastodon (500 chars)</option></select>
        <label class="check-row small"><input type="checkbox" id="tsNum" checked>Add 1/N numbering</label>
      </div>
      <textarea class="textarea" id="tsIn" rows="6">Most web utilities upload your files to a remote server just to compress an image or merge two PDFs. Running those same workflows directly inside browser memory keeps private invoices, contracts, and screenshots on your device while delivering instant zero-latency results. With modern APIs like Canvas, Web Crypto, pdf-lib, pdf.js, and JSZip, a single static web app can replace dozens of bloated SaaS tools offline.</textarea>
      <div id="tsOut" class="ws-list"></div>
    </div>`;
    const q = (s) => box.querySelector(s);
    const run = () => {
      const lim = Number(q('#tsLim').value) || 280, numbered = q('#tsNum').checked, reserve = numbered ? 8 : 0;
      const words = q('#tsIn').value.trim().split(/\s+/).filter(Boolean), posts = []; let cur = '';
      words.forEach((w) => {
        const cand = cur ? `${cur} ${w}` : w;
        if (cand.length > lim - reserve && cur) { posts.push(cur); cur = w; } else cur = cand;
      });
      if (cur) posts.push(cur);
      q('#tsOut').innerHTML = posts.map((p, i) => {
        const full = numbered ? `${p} (${i + 1}/${posts.length})` : p;
        return `<div class="card" style="padding:12px;display:flex;justify-content:space-between;gap:10px;align-items:flex-start"><div style="font-size:13.5px;line-height:1.5">${ctx.esc(full)}<div class="small muted mono" style="margin-top:4px">${full.length} / ${lim}</div></div><button type="button" class="btn btn-sm" data-tp="${i}">Copy</button></div>`;
      }).join('');
      q('#tsOut').querySelectorAll('[data-tp]').forEach((b) => { b.onclick = () => { const i = Number(b.dataset.tp); navigator.clipboard?.writeText(numbered ? `${posts[i]} (${i + 1}/${posts.length})` : posts[i]); ctx.toast(`Copied post ${i + 1}`); }; });
    };
    ['#tsLim', '#tsNum', '#tsIn'].forEach((s) => { q(s).oninput = run; }); run();
  };

  // ==================== SOCIAL 2: HASHTAG FORMATTER ====================
  T['hashtag-formatter'] = (box, ctx) => {
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <select class="select" id="hfCase" style="width:auto"><option value="pascal">#PascalCase</option><option value="lower">#lowercase</option></select>
        <select class="select" id="hfLim" style="width:auto"><option value="30">Instagram (30)</option><option value="5">LinkedIn (5)</option><option value="3">X / YouTube (3)</option><option value="100">Unlimited</option></select>
        <button type="button" class="btn btn-sm btn-yellow" id="hfCopy">Copy Hashtags</button>
        <span class="badge-pill" id="hfStat"></span>
      </div>
      <textarea class="textarea" id="hfIn" rows="4">web development, offline tools, privacy first, pdf editor, javascript, web development, productivity tips</textarea>
      <pre class="code-out" id="hfOut"></pre>
    </div>`;
    const q = (s) => box.querySelector(s);
    const run = () => {
      const mode = q('#hfCase').value, lim = Number(q('#hfLim').value) || 30;
      const seen = new Set(), tags = [];
      q('#hfIn').value.split(/[,;\r\n]+/).map((s) => s.trim()).filter(Boolean).forEach((raw) => {
        const ws = raw.replace(/[#]+/g, '').replace(/[^a-zA-Z0-9\s]/g, '').trim().split(/\s+/).filter(Boolean);
        if (!ws.length) return;
        const t = '#' + (mode === 'pascal' ? ws.map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join('') : ws.join('').toLowerCase());
        const key = t.toLowerCase(); if (!seen.has(key) && tags.length < lim) { seen.add(key); tags.push(t); }
      });
      q('#hfOut').textContent = tags.join(' ');
      q('#hfStat').textContent = `${tags.length} unique tag(s)`;
    };
    ['#hfCase', '#hfLim', '#hfIn'].forEach((s) => { q(s).oninput = run; });
    q('#hfCopy').onclick = () => { navigator.clipboard?.writeText(q('#hfOut').textContent); ctx.toast('Copied hashtags'); };
    run();
  };

  // ==================== MEDIA 1: EXTRACT AUDIO FROM VIDEO -> WAV ====================
  T['video-extract-audio'] = (box, ctx) => {
    let audioBuf = null, fileName = 'extracted-audio';
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <label class="btn btn-sm btn-yellow" style="cursor:pointer">Choose Video / Audio<input type="file" accept="video/*,audio/*" id="vaFile" class="sr-only"></label>
        <button type="button" class="btn btn-sm" id="vaDemo">Generate Demo Clip Audio</button>
        <button type="button" class="btn btn-sm btn-dark" id="vaWav">Export 16-bit WAV</button>
      </div>
      <div class="status-bar"><span id="vaStat">Decodes audio track locally via Web Audio API into lossless 16-bit PCM WAV.</span></div>
      <canvas id="vaCv" width="800" height="120" style="width:100%;border:1px solid var(--edge);border-radius:8px;background:var(--field)"></canvas>
    </div>`;
    const q = (s) => box.querySelector(s);
    const drawWave = () => {
      const cv = q('#vaCv'), g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height);
      if (!audioBuf) return;
      const d = audioBuf.getChannelData(0), step = Math.ceil(d.length / cv.width);
      g.fillStyle = '#3554f5';
      for (let x = 0; x < cv.width; x++) {
        let mn = 1, mx = -1;
        for (let j = 0; j < step; j++) { const v = d[x * step + j] || 0; if (v < mn) mn = v; if (v > mx) mx = v; }
        g.fillRect(x, ((1 - mx) / 2) * cv.height, 1, Math.max(1, ((mx - mn) / 2) * cv.height));
      }
    };
    q('#vaFile').onchange = async (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      try {
        fileName = f.name.replace(/\.[^.]+$/, '');
        const ac = new (window.AudioContext || window.webkitAudioContext)();
        audioBuf = await ac.decodeAudioData(await f.arrayBuffer());
        q('#vaStat').textContent = `${f.name} · ${audioBuf.duration.toFixed(2)}s · ${audioBuf.sampleRate} Hz · ${audioBuf.numberOfChannels} ch`;
        drawWave(); ac.close?.();
      } catch (err) { ctx.toast('Could not decode audio: ' + err.message); }
    };
    q('#vaDemo').onclick = () => {
      const ac = new (window.AudioContext || window.webkitAudioContext)(), sr = ac.sampleRate, len = sr * 2;
      audioBuf = ac.createBuffer(1, len, sr); const d = audioBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.sin(2 * Math.PI * (330 + (i / len) * 220) * (i / sr)) * 0.4 * Math.sin(Math.PI * i / len);
      q('#vaStat').textContent = `Demo sweep · 2.00s · ${sr} Hz · mono`;
      fileName = 'demo-sweep'; drawWave(); ac.close?.();
    };
    q('#vaWav').onclick = () => audioBuf && ctx.downloadBlob(encodeWav16(audioBuf), `${fileName}.wav`);
    q('#vaDemo').click();
  };

  // ==================== MEDIA 2: AUDIO SPEED, VOLUME, FADE & SPECTROGRAM ====================
  T['audio-fx-studio'] = (box, ctx) => {
    let audioBuf = null, fileName = 'audio-fx';
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <label class="btn btn-sm btn-yellow" style="cursor:pointer">Choose Audio<input type="file" accept="audio/*" id="afFile" class="sr-only"></label>
        <button type="button" class="btn btn-sm" id="afDemo">Demo Tone</button>
        <label class="small">Speed <input type="range" id="afSpd" min="0.5" max="2" step="0.05" value="1" style="width:90px"> <span class="mono" id="afSpdV">1.00×</span></label>
        <label class="small">Gain (dB) <input type="range" id="afGain" min="-18" max="12" step="1" value="0" style="width:85px"> <span class="mono" id="afGainV">0dB</span></label>
        <label class="check-row small"><input type="checkbox" id="afFade" checked>Fade In/Out</label>
        <label class="check-row small"><input type="checkbox" id="afRev">Reverse</label>
        <button type="button" class="btn btn-sm btn-dark" id="afExp">Export FX WAV</button>
      </div>
      <div class="preview-box" style="padding:10px"><canvas id="afSpec" width="760" height="150" style="width:100%;border-radius:8px;background:#0f172a"></canvas><div class="small muted">Frequency spectrogram (low Hz at bottom → high Hz at top)</div></div>
    </div>`;
    const q = (s) => box.querySelector(s);
    const process = () => {
      if (!audioBuf) return null;
      const spd = Number(q('#afSpd').value) || 1, gain = Math.pow(10, (Number(q('#afGain').value) || 0) / 20);
      q('#afSpdV').textContent = `${spd.toFixed(2)}×`; q('#afGainV').textContent = `${q('#afGain').value}dB`;
      const rev = q('#afRev').checked, fade = q('#afFade').checked;
      const src = audioBuf.getChannelData(0), outLen = Math.max(128, Math.floor(src.length / spd));
      const ac = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, outLen, audioBuf.sampleRate);
      const out = ac.createBuffer(1, outLen, audioBuf.sampleRate), dst = out.getChannelData(0);
      const fSamples = Math.min(outLen / 4, Math.floor(audioBuf.sampleRate * 0.25));
      for (let i = 0; i < outLen; i++) {
        const sIdx = Math.min(src.length - 1, Math.floor((rev ? outLen - 1 - i : i) * spd));
        let v = src[sIdx] * gain;
        if (fade && i < fSamples) v *= i / fSamples;
        if (fade && i > outLen - fSamples) v *= (outLen - i) / fSamples;
        dst[i] = Math.max(-1, Math.min(1, v));
      }
      // Simple DFT magnitude spectrogram on 96 time slices × 32 freq bins
      const cv = q('#afSpec'), g = cv.getContext('2d'); g.fillStyle = '#0f172a'; g.fillRect(0, 0, cv.width, cv.height);
      const cols = 96, bins = 32, cw = cv.width / cols, ch = cv.height / bins, win = 64;
      for (let c = 0; c < cols; c++) {
        const off = Math.floor((c / cols) * Math.max(1, outLen - win));
        for (let k = 1; k <= bins; k++) {
          let re = 0, im = 0;
          for (let n = 0; n < win; n++) {
            const w = dst[off + n] || 0, ang = (2 * Math.PI * k * n) / win;
            re += w * Math.cos(ang); im -= w * Math.sin(ang);
          }
          const mag = Math.min(1, Math.hypot(re, im) / 14);
          g.fillStyle = `hsl(${240 - mag * 190}, 90%, ${12 + mag * 55}%)`;
          g.fillRect(c * cw, cv.height - k * ch, cw + 0.5, ch + 0.5);
        }
      }
      return out;
    };
    q('#afFile').onchange = async (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      fileName = f.name.replace(/\.[^.]+$/, '') + '-fx';
      const ac = new (window.AudioContext || window.webkitAudioContext)();
      audioBuf = await ac.decodeAudioData(await f.arrayBuffer()); ac.close?.(); process();
    };
    q('#afDemo').onclick = () => {
      const ac = new (window.AudioContext || window.webkitAudioContext)(), sr = ac.sampleRate, len = sr * 1.6;
      audioBuf = ac.createBuffer(1, len, sr); const d = audioBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = 0.45 * Math.sin(2 * Math.PI * (260 + 800 * (i / len)) * (i / sr));
      ac.close?.(); process();
    };
    ['#afSpd', '#afGain', '#afFade', '#afRev'].forEach((s) => { q(s).oninput = process; });
    q('#afExp').onclick = () => { const b = process(); b && ctx.downloadBlob(encodeWav16(b), `${fileName}.wav`); };
    q('#afDemo').click();
  };
})();
