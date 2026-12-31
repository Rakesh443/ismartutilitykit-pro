/* iSmartUtilityKit v3.4 — Image Pro Pack (6 offline tools: Device Mockup, Screenshot Stitch, Image Splitter/Tiles, Document Deskew, White BG Remover, Photo Filters & Privacy Redact) */
(() => {
  'use strict';
  const T = (window.PK_TOOLS = window.PK_TOOLS || {});

  function makeDemoShot(w = 900, h = 560, label = 'iSmartUtilityKit Dashboard') {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, w, h); bg.addColorStop(0, '#eef2ff'); bg.addColorStop(1, '#f8fafc');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1e293b'; g.fillRect(0, 0, w, 58);
    g.fillStyle = '#f8fafc'; g.font = 'bold 20px system-ui, sans-serif'; g.fillText(label, 28, 36);
    ['#3554f5', '#10b981', '#f59e0b'].forEach((col, i) => {
      g.fillStyle = '#fff'; g.beginPath(); g.roundRect(28 + i * 286, 88, 266, 150, 14); g.fill();
      g.fillStyle = col; g.fillRect(48 + i * 286, 108, 48, 8);
      g.fillStyle = '#0f172a'; g.font = 'bold 28px system-ui, sans-serif'; g.fillText(['150', '0 ms', '100%'][i], 48 + i * 286, 165);
      g.fillStyle = '#64748b'; g.font = '14px system-ui, sans-serif'; g.fillText(['Offline Tools', 'Server Latency', 'Local Privacy'][i], 48 + i * 286, 198);
    });
    g.fillStyle = '#fff'; g.beginPath(); g.roundRect(28, 266, w - 56, h - 294, 14); g.fill();
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? '#a9b5ef' : '#3554f5';
      const bh = 80 + ((i * 53) % 150);
      g.beginPath(); g.roundRect(72 + i * 94, h - 56 - bh, 56, bh, 8); g.fill();
    }
    return c;
  }

  // ==================== 1. DEVICE & BROWSER MOCKUP ====================
  T['device-mockup'] = (box, ctx) => {
    let img = null;
    const GRADS = [
      ['#6366f1', '#ec4899'], ['#0f172a', '#334155'], ['#fef08a', '#fda4af'],
      ['#6ee7b7', '#3b82f6'], ['#fde68a', '#f59e0b'], ['#f5f5f4', '#d6d3d1']
    ];
    let gi = 0;
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <label class="btn btn-sm btn-yellow" style="cursor:pointer">Upload Screenshot<input type="file" accept="image/*" id="dmFile" class="sr-only"></label>
        <select class="select" id="dmFrame" style="width:auto">
          <option value="macos">macOS Browser Window</option>
          <option value="windows">Windows Browser Window</option>
          <option value="laptop">Laptop Frame</option>
          <option value="phone">Smartphone Frame</option>
          <option value="tablet">Tablet Frame</option>
        </select>
        <input class="input" id="dmUrl" value="ismartutilitykit.local" placeholder="Window URL / Caption" style="max-width:190px">
        <label class="small">Padding <input type="range" id="dmPad" min="20" max="120" value="60" style="width:80px"></label>
        <div style="display:flex;gap:4px">${GRADS.map(([a, b], i) => `<button type="button" class="qr-preset-dot" data-g="${i}" style="background:linear-gradient(135deg,${a},${b})"></button>`).join('')}</div>
        <button type="button" class="btn btn-sm btn-dark" id="dmPng">Export PNG</button>
      </div>
      <div class="preview-box" style="overflow:auto"><canvas id="dmCv" style="max-width:100%;border-radius:10px"></canvas></div>
    </div>`;
    const q = (s) => box.querySelector(s);
    const draw = () => {
      if (!img) return;
      const frame = q('#dmFrame').value, pad = Number(q('#dmPad').value) || 60, [c1, c2] = GRADS[gi];
      const sw = frame === 'phone' ? 320 : frame === 'tablet' ? 620 : 840;
      const sh = frame === 'phone' ? 620 : frame === 'tablet' ? 460 : Math.round((img.height / Math.max(1, img.width)) * sw);
      const chromeH = frame === 'macos' || frame === 'windows' ? 38 : 0;
      const bezel = frame === 'phone' || frame === 'tablet' ? 18 : frame === 'laptop' ? 24 : 0;
      const baseH = frame === 'laptop' ? 26 : 0;
      const cv = q('#dmCv');
      cv.width = sw + bezel * 2 + pad * 2 + (frame === 'laptop' ? 90 : 0);
      cv.height = sh + chromeH + bezel * 2 + baseH + pad * 2;
      const g = cv.getContext('2d');
      const bg = g.createLinearGradient(0, 0, cv.width, cv.height); bg.addColorStop(0, c1); bg.addColorStop(1, c2);
      g.fillStyle = bg; g.fillRect(0, 0, cv.width, cv.height);
      const fx = Math.round((cv.width - (sw + bezel * 2)) / 2), fy = pad;
      g.save(); g.shadowColor = 'rgba(0,0,0,0.32)'; g.shadowBlur = 38; g.shadowOffsetY = 20;
      if (frame === 'macos' || frame === 'windows') {
        g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(fx, fy, sw, sh + chromeH, 14); g.fill(); g.restore();
        g.save(); g.beginPath(); g.roundRect(fx, fy, sw, sh + chromeH, 14); g.clip();
        g.fillStyle = frame === 'macos' ? '#f1f5f9' : '#e2e8f0'; g.fillRect(fx, fy, sw, chromeH);
        if (frame === 'macos') {
          ['#ef4444', '#f59e0b', '#22c55e'].forEach((dc, i) => { g.fillStyle = dc; g.beginPath(); g.arc(fx + 20 + i * 20, fy + 19, 6, 0, Math.PI * 2); g.fill(); });
        } else {
          g.fillStyle = '#64748b'; g.font = '13px system-ui'; g.fillText('—   ▢   ×', fx + sw - 74, fy + 24);
        }
        g.fillStyle = '#fff'; g.beginPath(); g.roundRect(fx + (frame === 'macos' ? 110 : 18), fy + 7, sw - 220, 24, 6); g.fill();
        g.fillStyle = '#475569'; g.font = '12px ui-monospace, monospace'; g.textAlign = 'center';
        g.fillText(q('#dmUrl').value || '', fx + sw / 2 - (frame === 'windows' ? 20 : 0), fy + 23); g.textAlign = 'left';
        g.drawImage(img, fx, fy + chromeH, sw, sh); g.restore();
      } else {
        g.fillStyle = '#111827'; g.beginPath(); g.roundRect(fx, fy, sw + bezel * 2, sh + bezel * 2, frame === 'phone' ? 38 : frame === 'tablet' ? 26 : 16); g.fill(); g.restore();
        if (frame === 'phone') { g.fillStyle = '#030712'; g.beginPath(); g.roundRect(fx + (sw + bezel * 2) / 2 - 48, fy + 24, 96, 18, 9); g.fill(); }
        g.save(); g.beginPath(); g.roundRect(fx + bezel, fy + bezel, sw, sh, frame === 'phone' ? 26 : frame === 'tablet' ? 14 : 6); g.clip();
        g.fillStyle = '#fff'; g.fillRect(fx + bezel, fy + bezel, sw, sh);
        const sc = Math.max(sw / img.width, sh / img.height);
        const dw = img.width * sc, dh = img.height * sc;
        g.drawImage(img, fx + bezel + (sw - dw) / 2, fy + bezel + (sh - dh) / 2, dw, dh); g.restore();
        if (frame === 'laptop') {
          g.fillStyle = '#cbd5e1'; g.beginPath(); g.roundRect(fx - 45, fy + sh + bezel * 2, sw + bezel * 2 + 90, 22, [4, 4, 14, 14]); g.fill();
          g.fillStyle = '#94a3b8'; g.fillRect(cv.width / 2 - 48, fy + sh + bezel * 2, 96, 6);
        }
      }
    };
    q('#dmFile').onchange = (e) => { const f = e.target.files?.[0]; if (!f) return; const im = new Image(); im.onload = () => { img = im; draw(); }; im.src = URL.createObjectURL(f); };
    ['#dmFrame', '#dmUrl', '#dmPad'].forEach((s) => { q(s).oninput = draw; });
    box.querySelectorAll('[data-g]').forEach((b) => { b.onclick = () => { gi = Number(b.dataset.g); draw(); }; });
    q('#dmPng').onclick = () => q('#dmCv').toBlob((b) => b && ctx.downloadBlob(b, `mockup-${q('#dmFrame').value}.png`));
    img = makeDemoShot(); draw();
  };

  // ==================== 2. STITCH SCREENSHOTS ====================
  T['screenshot-stitch'] = (box, ctx) => {
    let items = [];
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <label class="btn btn-sm btn-yellow" style="cursor:pointer">+ Add Images<input type="file" accept="image/*" multiple id="ssFile" class="sr-only"></label>
        <button type="button" class="btn btn-sm" id="ssDemo">Load 2 Demo Shots</button>
        <select class="select" id="ssDir" style="width:auto"><option value="v">Stack Vertically</option><option value="h">Side-by-Side</option></select>
        <label class="small">Gap <input type="number" class="input" id="ssGap" min="0" max="80" value="12" style="width:60px"></label>
        <label class="small">BG <input type="color" id="ssBg" value="#f1f5f9"></label>
        <button type="button" class="btn btn-sm" id="ssClr">Clear</button>
        <button type="button" class="btn btn-sm btn-dark" id="ssExp">Export PNG</button>
      </div>
      <div class="toolbar" id="ssList"></div>
      <div class="preview-box" style="overflow:auto"><canvas id="ssCv" style="max-width:100%"></canvas></div>
    </div>`;
    const q = (s) => box.querySelector(s);
    const draw = () => {
      q('#ssList').innerHTML = items.map((it, i) => `<span class="badge-pill">${ctx.esc(it.name)} <button type="button" class="api-x-btn" data-mv="${i}">↑</button><button type="button" class="api-x-btn" data-rm="${i}">×</button></span>`).join('');
      q('#ssList').querySelectorAll('[data-rm]').forEach((b) => { b.onclick = () => { items.splice(Number(b.dataset.rm), 1); draw(); }; });
      q('#ssList').querySelectorAll('[data-mv]').forEach((b) => { b.onclick = () => { const i = Number(b.dataset.mv); if (i > 0) { [items[i - 1], items[i]] = [items[i], items[i - 1]]; draw(); } }; });
      const cv = q('#ssCv'); if (!items.length) { cv.width = 300; cv.height = 100; return; }
      const dir = q('#ssDir').value, gap = Math.max(0, Number(q('#ssGap').value) || 0);
      if (dir === 'v') {
        const w = Math.max(...items.map((x) => x.im.width));
        const scaled = items.map((x) => ({ im: x.im, w, h: Math.round(x.im.height * (w / x.im.width)) }));
        cv.width = w; cv.height = scaled.reduce((s, x) => s + x.h, 0) + gap * (items.length - 1);
        const g = cv.getContext('2d'); g.fillStyle = q('#ssBg').value; g.fillRect(0, 0, cv.width, cv.height);
        let y = 0; scaled.forEach((x) => { g.drawImage(x.im, 0, y, x.w, x.h); y += x.h + gap; });
      } else {
        const h = Math.max(...items.map((x) => x.im.height));
        const scaled = items.map((x) => ({ im: x.im, w: Math.round(x.im.width * (h / x.im.height)), h }));
        cv.width = scaled.reduce((s, x) => s + x.w, 0) + gap * (items.length - 1); cv.height = h;
        const g = cv.getContext('2d'); g.fillStyle = q('#ssBg').value; g.fillRect(0, 0, cv.width, cv.height);
        let x0 = 0; scaled.forEach((x) => { g.drawImage(x.im, x0, 0, x.w, x.h); x0 += x.w + gap; });
      }
    };
    q('#ssFile').onchange = async (e) => {
      for (const f of [...(e.target.files || [])]) {
        await new Promise((res) => { const im = new Image(); im.onload = () => { items.push({ name: f.name, im }); res(); }; im.src = URL.createObjectURL(f); });
      }
      draw(); e.target.value = '';
    };
    q('#ssDemo').onclick = () => { items = [{ name: 'Shot 1', im: makeDemoShot(720, 400, 'Step 1 · Capture') }, { name: 'Shot 2', im: makeDemoShot(720, 400, 'Step 2 · Export') }]; draw(); };
    q('#ssClr').onclick = () => { items = []; draw(); };
    ['#ssDir', '#ssGap', '#ssBg'].forEach((s) => { q(s).oninput = draw; });
    q('#ssExp').onclick = () => q('#ssCv').toBlob((b) => b && ctx.downloadBlob(b, 'stitched-screenshots.png'));
    q('#ssDemo').click();
  };

  // ==================== 3. SPLIT IMAGE INTO GRID / TILES ====================
  T['image-splitter'] = (box, ctx) => {
    let img = null;
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <label class="btn btn-sm btn-yellow" style="cursor:pointer">Choose Image<input type="file" accept="image/*" id="spFile" class="sr-only"></label>
        <label class="small">Cols <input type="number" class="input" id="spCols" min="1" max="8" value="3" style="width:58px"></label>
        <label class="small">Rows <input type="number" class="input" id="spRows" min="1" max="8" value="1" style="width:58px"></label>
        <button type="button" class="btn btn-sm" data-preset="2,1">Half H</button>
        <button type="button" class="btn btn-sm" data-preset="1,2">Half V</button>
        <button type="button" class="btn btn-sm" data-preset="3,3">IG 3×3</button>
        <button type="button" class="btn btn-sm btn-dark" id="spZip">Download Tiles (.zip)</button>
      </div>
      <div class="preview-box"><canvas id="spCv" style="max-width:100%"></canvas></div>
    </div>`;
    const q = (s) => box.querySelector(s);
    const draw = () => {
      if (!img) return;
      const cv = q('#spCv'); cv.width = img.width; cv.height = img.height;
      const g = cv.getContext('2d'); g.drawImage(img, 0, 0);
      const cols = Math.max(1, Number(q('#spCols').value) || 1), rows = Math.max(1, Number(q('#spRows').value) || 1);
      g.strokeStyle = '#ef4444'; g.lineWidth = Math.max(2, img.width / 260); g.setLineDash([10, 6]);
      for (let c = 1; c < cols; c++) { g.beginPath(); g.moveTo((img.width * c) / cols, 0); g.lineTo((img.width * c) / cols, img.height); g.stroke(); }
      for (let r = 1; r < rows; r++) { g.beginPath(); g.moveTo(0, (img.height * r) / rows); g.lineTo(img.width, (img.height * r) / rows); g.stroke(); }
    };
    q('#spFile').onchange = (e) => { const f = e.target.files?.[0]; if (!f) return; const im = new Image(); im.onload = () => { img = im; draw(); }; im.src = URL.createObjectURL(f); };
    q('#spCols').oninput = draw; q('#spRows').oninput = draw;
    box.querySelectorAll('[data-preset]').forEach((b) => { b.onclick = () => { const [c, r] = b.dataset.preset.split(','); q('#spCols').value = c; q('#spRows').value = r; draw(); }; });
    q('#spZip').onclick = async () => {
      if (!img || !window.JSZip) return;
      const cols = Math.max(1, Number(q('#spCols').value) || 1), rows = Math.max(1, Number(q('#spRows').value) || 1);
      const zip = new window.JSZip(), tw = img.width / cols, th = img.height / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const tc = document.createElement('canvas'); tc.width = Math.round(tw); tc.height = Math.round(th);
          tc.getContext('2d').drawImage(img, c * tw, r * th, tw, th, 0, 0, tc.width, tc.height);
          const bl = await new Promise((res) => tc.toBlob(res, 'image/png'));
          zip.file(`tile-r${r + 1}-c${c + 1}.png`, bl);
        }
      }
      ctx.downloadBlob(await zip.generateAsync({ type: 'blob' }), `tiles-${cols}x${rows}.zip`);
    };
    img = makeDemoShot(900, 600, 'Tile Split Demo'); draw();
  };

  // ==================== 4. DOCUMENT DESKEW ====================
  T['document-deskew'] = (box, ctx) => {
    let img = null;
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <label class="btn btn-sm btn-yellow" style="cursor:pointer">Upload Scan<input type="file" accept="image/*" id="dkFile" class="sr-only"></label>
        <button type="button" class="btn btn-sm" id="dkAuto">Auto-Detect Skew</button>
        <label class="small">Angle <input type="range" id="dkAng" min="-15" max="15" step="0.2" value="0" style="width:130px"> <span class="mono" id="dkVal">0.0°</span></label>
        <label class="check-row small"><input type="checkbox" id="dkBw">Enhance Scan (B&amp;W)</label>
        <label class="check-row small"><input type="checkbox" id="dkGrid" checked>Show Guide Grid</label>
        <button type="button" class="btn btn-sm btn-dark" id="dkSave">Export PNG</button>
      </div>
      <div class="preview-box"><canvas id="dkCv" style="max-width:100%"></canvas></div>
    </div>`;
    const q = (s) => box.querySelector(s);
    const makeSkewDemo = () => {
      const c = document.createElement('canvas'); c.width = 760; c.height = 500;
      const g = c.getContext('2d'); g.fillStyle = '#f2ede4'; g.fillRect(0, 0, c.width, c.height);
      g.translate(380, 250); g.rotate(4.6 * Math.PI / 180);
      g.fillStyle = '#1e293b'; g.font = 'bold 24px Georgia, serif'; g.fillText('Scanned Invoice Copy', -220, -130);
      for (let i = 0; i < 8; i++) { g.fillStyle = '#334155'; g.fillRect(-220, -90 + i * 32, i % 3 === 0 ? 440 : 380, 8); }
      const im = new Image(); im.onload = () => { img = im; draw(); }; im.src = c.toDataURL('image/png');
    };
    const draw = () => {
      if (!img) return;
      const ang = Number(q('#dkAng').value) || 0; q('#dkVal').textContent = `${ang.toFixed(1)}°`;
      const cv = q('#dkCv'); cv.width = img.width; cv.height = img.height;
      const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
      g.save(); g.translate(cv.width / 2, cv.height / 2); g.rotate(ang * Math.PI / 180); g.drawImage(img, -cv.width / 2, -cv.height / 2); g.restore();
      if (q('#dkBw').checked) {
        const id = g.getImageData(0, 0, cv.width, cv.height);
        for (let i = 0; i < id.data.length; i += 4) { const l = 0.299 * id.data[i] + 0.587 * id.data[i + 1] + 0.114 * id.data[i + 2]; const v = l > 175 ? 255 : Math.max(0, (l - 40) * 1.4); id.data[i] = id.data[i + 1] = id.data[i + 2] = v; }
        g.putImageData(id, 0, 0);
      }
      if (q('#dkGrid').checked) {
        g.strokeStyle = 'rgba(53,84,245,0.28)'; g.lineWidth = 1;
        for (let y = 40; y < cv.height; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(cv.width, y); g.stroke(); }
      }
    };
    q('#dkAuto').onclick = () => {
      if (!img) return;
      const sc = Math.min(1, 320 / Math.max(img.width, img.height));
      const tw = Math.round(img.width * sc), th = Math.round(img.height * sc);
      const c = document.createElement('canvas'); c.width = tw; c.height = th;
      const g = c.getContext('2d');
      let bestAng = 0, bestVar = -1;
      for (let a = -12; a <= 12; a += 0.5) {
        g.fillStyle = '#fff'; g.fillRect(0, 0, tw, th);
        g.save(); g.translate(tw / 2, th / 2); g.rotate(a * Math.PI / 180); g.drawImage(img, -tw / 2, -th / 2, tw, th); g.restore();
        const data = g.getImageData(0, 0, tw, th).data, rowSums = new Float64Array(th);
        for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) { const i = (y * tw + x) * 4; if (data[i] + data[i + 1] + data[i + 2] < 480) rowSums[y]++; }
        let mean = 0; for (let y = 0; y < th; y++) mean += rowSums[y]; mean /= th;
        let v = 0; for (let y = 0; y < th; y++) v += (rowSums[y] - mean) ** 2;
        if (v > bestVar) { bestVar = v; bestAng = a; }
      }
      q('#dkAng').value = String(bestAng); draw(); ctx.toast(`Auto-detected deskew angle: ${bestAng.toFixed(1)}°`);
    };
    q('#dkFile').onchange = (e) => { const f = e.target.files?.[0]; if (!f) return; const im = new Image(); im.onload = () => { img = im; draw(); }; im.src = URL.createObjectURL(f); };
    ['#dkAng', '#dkBw', '#dkGrid'].forEach((s) => { q(s).oninput = draw; });
    q('#dkSave').onclick = () => { const prev = q('#dkGrid').checked; q('#dkGrid').checked = false; draw(); q('#dkCv').toBlob((b) => { if (b) ctx.downloadBlob(b, 'deskewed-scan.png'); q('#dkGrid').checked = prev; draw(); }); };
    makeSkewDemo();
  };

  // ==================== 5. WHITE BACKGROUND REMOVER ====================
  T['white-bg-remover'] = (box, ctx) => {
    let img = null;
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <label class="btn btn-sm btn-yellow" style="cursor:pointer">Choose Image<input type="file" accept="image/*" id="wbFile" class="sr-only"></label>
        <label class="small">White Threshold <input type="range" id="wbThr" min="150" max="254" value="232" style="width:120px"></label>
        <label class="small">Feather <input type="range" id="wbFea" min="0" max="40" value="15" style="width:90px"></label>
        <label class="check-row small"><input type="checkbox" id="wbEdge">Edges only (flood fill)</label>
        <button type="button" class="btn btn-sm btn-dark" id="wbSave">Download PNG</button>
      </div>
      <div class="preview-box" style="background:repeating-conic-gradient(#d4d4d8 0% 25%,#f4f4f5 0% 50%) 50% / 16px 16px"><canvas id="wbCv" style="max-width:100%"></canvas></div>
    </div>`;
    const q = (s) => box.querySelector(s);
    const makeDemo = () => {
      const c = document.createElement('canvas'); c.width = 520; c.height = 320;
      const g = c.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 520, 320);
      g.fillStyle = '#3554f5'; g.beginPath(); g.arc(260, 160, 108, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffffff'; g.font = 'bold 46px system-ui'; g.textAlign = 'center'; g.fillText('LOGO', 260, 175);
      const im = new Image(); im.onload = () => { img = im; render(); }; im.src = c.toDataURL('image/png');
    };
    const render = () => {
      if (!img) return;
      const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
      const cv = q('#wbCv'); cv.width = w; cv.height = h;
      const g = cv.getContext('2d'); g.drawImage(img, 0, 0);
      const id = g.getImageData(0, 0, w, h), d = id.data;
      const thr = Number(q('#wbThr').value) || 232, fea = Number(q('#wbFea').value) || 15;
      const isWhite = (p) => Math.min(d[p], d[p + 1], d[p + 2]) >= thr;
      if (q('#wbEdge').checked) {
        const seen = new Uint8Array(w * h), stack = [];
        const push = (x, y) => { const idx = y * w + x; if (x >= 0 && y >= 0 && x < w && y < h && !seen[idx] && isWhite(idx * 4)) { seen[idx] = 1; stack.push(idx); } };
        for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
        for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
        while (stack.length) {
          const idx = stack.pop(); d[idx * 4 + 3] = 0;
          const x = idx % w, y = (idx - x) / w;
          push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1);
        }
      } else {
        for (let i = 0; i < d.length; i += 4) {
          const mn = Math.min(d[i], d[i + 1], d[i + 2]);
          if (mn >= thr) d[i + 3] = 0;
          else if (fea > 0 && mn >= thr - fea) d[i + 3] = Math.round(((thr - mn) / fea) * 255);
        }
      }
      g.putImageData(id, 0, 0);
    };
    q('#wbFile').onchange = (e) => { const f = e.target.files?.[0]; if (!f) return; const im = new Image(); im.onload = () => { img = im; render(); }; im.src = URL.createObjectURL(f); };
    ['#wbThr', '#wbFea', '#wbEdge'].forEach((s) => { q(s).oninput = render; });
    q('#wbSave').onclick = () => q('#wbCv').toBlob((b) => b && ctx.downloadBlob(b, 'no-white-bg.png'));
    makeDemo();
  };

  // ==================== 6. PHOTO FILTERS, DUOTONE, PIXEL ART, SKETCH & BLUR REDACT ====================
  T['photo-filters'] = (box, ctx) => {
    let img = null, redacts = [], drag = null;
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <label class="btn btn-sm btn-yellow" style="cursor:pointer">Choose Image<input type="file" accept="image/*" id="pfFile" class="sr-only"></label>
        <select class="select" id="pfFx" style="width:auto">
          <option value="none">Original</option>
          <option value="duotone">Duotone</option>
          <option value="pixel">Pixel Art</option>
          <option value="sketch">Pencil Sketch</option>
          <option value="vignette">Vignette</option>
          <option value="sepia">Vintage Sepia</option>
          <option value="gray">High-Contrast B&amp;W</option>
        </select>
        <label class="small" id="pfAmtLbl">Intensity <input type="range" id="pfAmt" min="4" max="32" value="12" style="width:90px"></label>
        <input type="color" id="pfC1" value="#1e1b4b" title="Shadow color">
        <input type="color" id="pfC2" value="#facc15" title="Highlight color">
        <button type="button" class="btn btn-sm" id="pfUndoR">Undo Blur Box</button>
        <button type="button" class="btn btn-sm btn-dark" id="pfSave">Export PNG</button>
      </div>
      <div class="preview-box"><canvas id="pfCv" style="max-width:100%;cursor:crosshair;touch-action:none"></canvas>
      <div class="small muted">Drag directly on the image to add pixelated privacy blur / redaction boxes.</div></div>
    </div>`;
    const q = (s) => box.querySelector(s);
    const hexRgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    const render = () => {
      if (!img) return;
      const cv = q('#pfCv'), w = img.width, h = img.height; cv.width = w; cv.height = h;
      const g = cv.getContext('2d'), fx = q('#pfFx').value, amt = Number(q('#pfAmt').value) || 12;
      if (fx === 'pixel') {
        const pw = Math.max(8, Math.round(w / amt)), ph = Math.max(8, Math.round(h / amt));
        const t = document.createElement('canvas'); t.width = pw; t.height = ph; t.getContext('2d').drawImage(img, 0, 0, pw, ph);
        g.imageSmoothingEnabled = false; g.drawImage(t, 0, 0, w, h); g.imageSmoothingEnabled = true;
      } else {
        g.drawImage(img, 0, 0);
        if (fx === 'duotone' || fx === 'sepia' || fx === 'gray' || fx === 'sketch') {
          const id = g.getImageData(0, 0, w, h), d = id.data;
          if (fx === 'sketch') {
            const copy = new Uint8ClampedArray(d);
            for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
              const idx = (y * w + x) * 4, idxR = idx + 4, idxD = idx + w * 4;
              const l = 0.299 * copy[idx] + 0.587 * copy[idx + 1] + 0.114 * copy[idx + 2];
              const lr = 0.299 * copy[idxR] + 0.587 * copy[idxR + 1] + 0.114 * copy[idxR + 2];
              const ld = 0.299 * copy[idxD] + 0.587 * copy[idxD + 1] + 0.114 * copy[idxD + 2];
              const e = Math.max(0, 255 - (Math.abs(l - lr) + Math.abs(l - ld)) * (amt * 0.6));
              d[idx] = d[idx + 1] = d[idx + 2] = e;
            }
          } else {
            const [r1, g1, b1] = hexRgb(q('#pfC1').value), [r2, g2, b2] = hexRgb(q('#pfC2').value);
            for (let i = 0; i < d.length; i += 4) {
              const l = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
              if (fx === 'duotone') { d[i] = r1 + (r2 - r1) * l; d[i + 1] = g1 + (g2 - g1) * l; d[i + 2] = b1 + (b2 - b1) * l; }
              else if (fx === 'sepia') { d[i] = Math.min(255, d[i] * 0.393 + d[i + 1] * 0.769 + d[i + 2] * 0.189); d[i + 1] = Math.min(255, d[i] * 0.349 + d[i + 1] * 0.686 + d[i + 2] * 0.168); d[i + 2] = Math.min(255, d[i] * 0.272 + d[i + 1] * 0.534 + d[i + 2] * 0.131); }
              else { const v = Math.max(0, Math.min(255, (l - 0.5) * 255 * 1.45 + 128)); d[i] = d[i + 1] = d[i + 2] = v; }
            }
          }
          g.putImageData(id, 0, 0);
        } else if (fx === 'vignette') {
          const rad = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.28, w / 2, h / 2, Math.hypot(w, h) * 0.55);
          rad.addColorStop(0, 'rgba(0,0,0,0)'); rad.addColorStop(1, 'rgba(0,0,0,0.72)');
          g.fillStyle = rad; g.fillRect(0, 0, w, h);
        }
      }
      // Privacy pixelate blur boxes
      const all = drag ? [...redacts, drag] : redacts;
      all.forEach((b) => {
        if (b.w < 4 || b.h < 4) return;
        const bw = Math.max(2, Math.round(b.w / 14)), bh = Math.max(2, Math.round(b.h / 14));
        const tc = document.createElement('canvas'); tc.width = bw; tc.height = bh;
        tc.getContext('2d').drawImage(cv, b.x, b.y, b.w, b.h, 0, 0, bw, bh);
        g.imageSmoothingEnabled = false; g.drawImage(tc, b.x, b.y, b.w, b.h); g.imageSmoothingEnabled = true;
      });
    };
    const cv = q('#pfCv');
    const pt = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * (cv.width / r.width), y: (e.clientY - r.top) * (cv.height / r.height) }; };
    cv.onpointerdown = (e) => { const p = pt(e); drag = { sx: p.x, sy: p.y, x: p.x, y: p.y, w: 0, h: 0 }; cv.setPointerCapture(e.pointerId); };
    cv.onpointermove = (e) => { if (!drag) return; const p = pt(e); drag.x = Math.min(drag.sx, p.x); drag.y = Math.min(drag.sy, p.y); drag.w = Math.abs(p.x - drag.sx); drag.h = Math.abs(p.y - drag.sy); render(); };
    cv.onpointerup = () => { if (drag && drag.w > 6 && drag.h > 6) redacts.push({ x: drag.x, y: drag.y, w: drag.w, h: drag.h }); drag = null; render(); };
    q('#pfFile').onchange = (e) => { const f = e.target.files?.[0]; if (!f) return; const im = new Image(); im.onload = () => { img = im; redacts = []; render(); }; im.src = URL.createObjectURL(f); };
    ['#pfFx', '#pfAmt', '#pfC1', '#pfC2'].forEach((s) => { q(s).oninput = render; });
    q('#pfUndoR').onclick = () => { redacts.pop(); render(); };
    q('#pfSave').onclick = () => cv.toBlob((b) => b && ctx.downloadBlob(b, 'filtered-image.png'));
    img = makeDemoShot(800, 480, 'Filters & Redact Demo'); render();
  };
})();
