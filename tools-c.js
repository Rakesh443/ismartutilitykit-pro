/* iSmartUtilityKit Tools C — Images (+4), PDF (+5), Data (+1), Developer (+3), Text (+2), Design (+1) = 16 new working studios */
(() => {
  'use strict';
  const T = (window.PK_TOOLS = window.PK_TOOLS || {});

  // ---------- Shared Offline Helpers ----------
  function makeDemoImageCanvas(w = 880, h = 540, kind = 'app') {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    if (kind === 'solid') {
      g.fillStyle = '#d9f0e1';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#2a2723';
      g.beginPath(); g.roundRect(w * 0.28, h * 0.16, w * 0.44, h * 0.68, 36); g.fill();
      g.fillStyle = '#f6dc84';
      g.beginPath(); g.arc(w * 0.5, h * 0.46, Math.min(w, h) * 0.18, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#3554f5';
      g.fillRect(w * 0.36, h * 0.68, w * 0.28, h * 0.08);
      return c;
    }
    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#fdfcf9'); bg.addColorStop(1, '#efebe3');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = '#2a2723'; g.fillRect(0, 0, w, 54);
    g.fillStyle = '#f3b1a8'; g.beginPath(); g.arc(28, 27, 7, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#f6dc84'; g.beginPath(); g.arc(52, 27, 7, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#aee3c6'; g.beginPath(); g.arc(76, 27, 7, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#e6e2da'; g.font = 'bold 15px system-ui, sans-serif'; g.fillText('iSmartUtilityKit Studio Preview', 108, 32);
    // cards
    const cards = [
      { x: 40, y: 92, cw: 248, ch: 180, col: '#a9b5ef', t: 'Images', s: 'Compress & crop locally' },
      { x: 316, y: 92, cw: 248, ch: 180, col: '#f3b1a8', t: 'PDF Studio', s: 'Edit, merge & extract' },
      { x: 592, y: 92, cw: 248, ch: 180, col: '#aee3c6', t: 'ZIP & Batch', s: 'Bundle cleanly offline' }
    ];
    cards.forEach((k) => {
      g.fillStyle = '#ffffff'; g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 2;
      g.beginPath(); g.roundRect(k.x, k.y, k.cw, k.ch, 16); g.fill(); g.stroke();
      g.fillStyle = k.col; g.beginPath(); g.roundRect(k.x + 18, k.y + 18, 44, 44, 10); g.fill();
      g.fillStyle = '#2a2723'; g.font = 'bold 20px system-ui, sans-serif'; g.fillText(k.t, k.x + 18, k.y + 104);
      g.fillStyle = '#6c6862'; g.font = '14px system-ui, sans-serif'; g.fillText(k.s, k.x + 18, k.y + 132);
    });
    // bar chart
    g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(40, 304, 800, 196, 16); g.fill(); g.stroke();
    const bars = [120, 86, 142, 64, 152, 108, 134, 96, 118];
    const cols = ['#3554f5', '#f3b1a8', '#aee3c6', '#f6dc84', '#a9b5ef', '#e2b1ec', '#a8dde3', '#f4c79a', '#d6ecaa'];
    bars.forEach((bh, i) => {
      g.fillStyle = cols[i % cols.length];
      g.beginPath(); g.roundRect(76 + i * 82, 466 - bh, 52, bh, 8); g.fill();
    });
    g.fillStyle = '#2a2723'; g.font = 'bold 16px system-ui, sans-serif'; g.fillText('Local Performance (0 uploads)', 64, 336);
    return c;
  }

  function loadImgFromFile(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = (e) => { URL.revokeObjectURL(url); reject(e); };
      img.src = url;
    });
  }

  async function getPdfJsDoc(bytes) {
    const lib = window.pdfjsLib;
    if (!lib) throw new Error('pdf.js is included in the full local build (paperkit-full.html / index.html)');
    const copy = bytes instanceof Uint8Array ? bytes.slice() : new Uint8Array(bytes).slice();
    return lib.getDocument({ data: copy }).promise;
  }

  function renderPdfJsMissing(box, label) {
    box.innerHTML = `<div class="studio-card" style="gap:10px">
      <strong>${label} requires the full offline build</strong>
      <p class="small muted" style="margin:0">To keep this inline preview lightweight and fast (under ~1.2 MB), the 1.4 MB <code>pdf.js</code> rasterizer is omitted here. All 55 other studios — including <strong>Invoice Generator</strong>, <strong>QR Code Generator</strong>, <strong>Receipt/Bill/Expense/Packing</strong>, <strong>Merge PDF</strong>, <strong>Split PDF</strong>, <strong>Watermark PDF</strong>, <strong>Sign PDF</strong>, <strong>Images to PDF</strong>, and <strong>Lossless Compress PDF</strong> — work right here.</p>
      <div class="small">For full offline <code>pdf.js</code> page rendering &amp; text extraction, open <code>/home/antigravity/paperkit/paperkit-full.html</code> or <code>/home/antigravity/paperkit/index.html</code> in your browser.</div>
    </div>`;
  }

  async function makeSamplePdfBytes(pageCount = 3, titlePrefix = 'iSmartUtilityKit Sample') {
    const { PDFDocument, StandardFonts, rgb } = window.PDFLib;
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const bold = await doc.embedFont(StandardFonts.HelveticaBold);
    const colors = [[0.21, 0.33, 0.96], [0.95, 0.69, 0.66], [0.68, 0.89, 0.78]];
    for (let i = 0; i < pageCount; i++) {
      const p = doc.addPage([595, 842]);
      const col = colors[i % colors.length];
      p.drawRectangle({ x: 0, y: 780, width: 595, height: 62, color: rgb(col[0], col[1], col[2]) });
      p.drawText(`${titlePrefix} — Page ${i + 1}`, { x: 42, y: 803, size: 20, font: bold, color: rgb(0.1, 0.1, 0.1) });
      p.drawText(`Document generated 100% locally in your browser using pdf-lib.`, { x: 42, y: 726, size: 13, font, color: rgb(0.25, 0.25, 0.25) });
      p.drawText(`Section ${i + 1}.1: Local Privacy Verification`, { x: 42, y: 682, size: 15, font: bold, color: rgb(0.15, 0.15, 0.15) });
      p.drawText(`Every byte of this PDF stays strictly inside browser memory. Search terms: invoice, alpha, privacy, 2026.`, { x: 42, y: 656, size: 11.5, font, color: rgb(0.3, 0.3, 0.3) });
      p.drawRectangle({ x: 42, y: 420, width: 511, height: 190, color: rgb(0.96, 0.95, 0.92), borderColor: rgb(0.8, 0.78, 0.74), borderWidth: 1 });
      p.drawText(`Page ${i + 1} Summary Block`, { x: 60, y: 580, size: 14, font: bold, color: rgb(0.16, 0.15, 0.14) });
      p.drawText(`• Metric A: ${(i + 1) * 42} units processed locally`, { x: 60, y: 548, size: 12, font, color: rgb(0.25, 0.25, 0.25) });
      p.drawText(`• Metric B: ${100 - i * 8}% offline confidence`, { x: 60, y: 524, size: 12, font, color: rgb(0.25, 0.25, 0.25) });
      p.drawText(`• Metric C: Zero uploads, zero trackers, zero watermarks`, { x: 60, y: 500, size: 12, font, color: rgb(0.25, 0.25, 0.25) });
      p.drawText(`Footer · Page ${i + 1} of ${pageCount}`, { x: 42, y: 42, size: 10, font, color: rgb(0.45, 0.45, 0.45) });
    }
    return await doc.save();
  }

  function parseRangeStr(str, max) {
    const out = [];
    String(str || '').split(',').forEach((part) => {
      const m = part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
      if (!m) return;
      const a = Math.max(1, parseInt(m[1], 10));
      const b = m[2] ? Math.min(max, parseInt(m[2], 10)) : a;
      for (let i = Math.min(a, b); i <= Math.min(max, Math.max(a, b)); i++) if (!out.includes(i - 1)) out.push(i - 1);
    });
    return out;
  }

  // ==================== 1. SCREENSHOT STUDIO ====================
  T['screenshot-studio'] = (box, ctx) => {
    let src = makeDemoImageCanvas();
    const PRESETS = [
      ['#f6dc84', '#f3b1a8', '#a9b5ef'],
      ['#aee3c6', '#a8dde3', '#a9b5ef'],
      ['#1e1d1b', '#3554f5', '#2a2723'],
      ['#f2c0d6', '#f4c79a', '#f6dc84'],
      ['#d2c9f0', '#a9b5ef', '#aee3c6']
    ];
    let presetIdx = 0;

    box.innerHTML = `<div class="studio-grid-2">
      <div class="studio-card">
        <div class="toolbar">
          <label class="btn btn-sm btn-yellow">Upload screenshot<input type="file" accept="image/*" id="ssFile" class="sr-only"></label>
          <button type="button" class="btn btn-sm" id="ssDemo">Load demo</button>
          <button type="button" class="btn btn-sm btn-dark" id="ssDl">Download PNG</button>
        </div>
        <div class="field-group"><label>Background gradient preset</label>
          <div class="swatch-grid" id="ssPresets"></div>
        </div>
        <div class="studio-grid-2">
          <div class="field-group"><label>Frame chrome</label><select class="select" id="ssChrome"><option value="macos">macOS dots</option><option value="minimal">Minimal border</option><option value="none">No frame</option></select></div>
          <div class="field-group"><label>Output ratio</label><select class="select" id="ssRatio"><option value="auto">Auto wrap</option><option value="16:9">16:9 Wide</option><option value="4:3">4:3 Classic</option><option value="1:1">1:1 Square</option></select></div>
        </div>
        <div class="field-group"><label>Padding</label><div class="slider-row"><input type="range" id="ssPad" min="12" max="120" value="56"><span class="slider-val" id="ssPadV">56px</span></div></div>
        <div class="field-group"><label>Corner radius</label><div class="slider-row"><input type="range" id="ssRad" min="0" max="40" value="16"><span class="slider-val" id="ssRadV">16px</span></div></div>
        <div class="field-group"><label>Shadow strength</label><div class="slider-row"><input type="range" id="ssShad" min="0" max="60" value="32"><span class="slider-val" id="ssShadV">32</span></div></div>
        <div class="field-group"><label>Caption / Annotation badge (optional)</label><input class="input" id="ssCap" placeholder="e.g. Zero uploads · v2.0"></div>
        <label class="check-row"><input type="checkbox" id="ssDotGrid" checked>Subtle dot-grid texture</label>
      </div>
      <div class="studio-card">
        <strong>Framed Preview</strong>
        <div class="preview-box" style="min-height:300px"><canvas id="ssCanvas"></canvas></div>
        <div class="small muted" id="ssDims"></div>
      </div>
    </div>`;

    const c = box.querySelector('#ssCanvas');
    const presetsBox = box.querySelector('#ssPresets');
    presetsBox.innerHTML = PRESETS.map((p, i) => `<button type="button" class="swatch" data-p="${i}" style="width:46px;padding:0"><div class="swatch-color" style="height:34px;background:linear-gradient(135deg,${p[0]},${p[1]},${p[2]})"></div></button>`).join('');
    presetsBox.querySelectorAll('[data-p]').forEach((b) => b.onclick = () => { presetIdx = +b.dataset.p; draw(); });

    const draw = () => {
      const pad = +box.querySelector('#ssPad').value;
      const rad = +box.querySelector('#ssRad').value;
      const shad = +box.querySelector('#ssShad').value;
      const chrome = box.querySelector('#ssChrome').value;
      const ratio = box.querySelector('#ssRatio').value;
      const cap = box.querySelector('#ssCap').value.trim();
      const dots = box.querySelector('#ssDotGrid').checked;
      box.querySelector('#ssPadV').textContent = `${pad}px`;
      box.querySelector('#ssRadV').textContent = `${rad}px`;
      box.querySelector('#ssShadV').textContent = `${shad}`;

      const sw = src.width || src.naturalWidth || 880;
      const sh = src.height || src.naturalHeight || 540;
      const barH = chrome === 'macos' ? 36 : 0;
      const capH = cap ? 44 : 0;

      let cw = sw + pad * 2;
      let ch = sh + barH + pad * 2 + capH;
      if (ratio !== 'auto') {
        const [rw, rh] = ratio.split(':').map(Number);
        const target = rw / rh;
        if (cw / ch < target) cw = Math.round(ch * target);
        else ch = Math.round(cw / target);
      }
      c.width = cw; c.height = ch;
      const g = c.getContext('2d');
      const cols = PRESETS[presetIdx];
      const grad = g.createLinearGradient(0, 0, cw, ch);
      grad.addColorStop(0, cols[0]); grad.addColorStop(0.55, cols[1]); grad.addColorStop(1, cols[2]);
      g.fillStyle = grad; g.fillRect(0, 0, cw, ch);

      if (dots) {
        g.fillStyle = 'rgba(255,255,255,0.22)';
        for (let y = 14; y < ch; y += 24) for (let x = 14; x < cw; x += 24) g.fillRect(x, y, 2, 2);
      }

      const fx = Math.round((cw - sw) / 2);
      const fy = Math.round((ch - (sh + barH + capH)) / 2);
      g.save();
      if (shad > 0) { g.shadowColor = 'rgba(0,0,0,0.34)'; g.shadowBlur = shad * 1.4; g.shadowOffsetY = Math.round(shad * 0.45); }
      g.fillStyle = chrome === 'macos' ? '#f7f5f0' : '#ffffff';
      g.beginPath(); g.roundRect(fx, fy, sw, sh + barH, rad); g.fill();
      g.restore();

      g.save();
      g.beginPath(); g.roundRect(fx, fy, sw, sh + barH, rad); g.clip();
      if (chrome === 'macos') {
        g.fillStyle = '#2a2723'; g.fillRect(fx, fy, sw, barH);
        ['#f3b1a8', '#f6dc84', '#aee3c6'].forEach((dc, i) => {
          g.fillStyle = dc; g.beginPath(); g.arc(fx + 20 + i * 18, fy + 18, 5.5, 0, Math.PI * 2); g.fill();
        });
      }
      g.drawImage(src, fx, fy + barH, sw, sh);
      g.restore();

      if (chrome === 'minimal') {
        g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = 2;
        g.beginPath(); g.roundRect(fx, fy, sw, sh, rad); g.stroke();
      }
      if (cap) {
        g.font = 'bold 20px system-ui, sans-serif';
        const tw = g.measureText(cap).width;
        const bx = Math.round((cw - (tw + 32)) / 2), by = fy + sh + barH + 14;
        g.fillStyle = 'rgba(20,19,17,0.86)';
        g.beginPath(); g.roundRect(bx, by, tw + 32, 34, 17); g.fill();
        g.fillStyle = '#f7f5f0'; g.fillText(cap, bx + 16, by + 23);
      }
      box.querySelector('#ssDims').textContent = `Output: ${cw} × ${ch} px PNG`;
    };

    const load = async (f) => { if (!f) return; try { src = await loadImgFromFile(f); draw(); } catch { ctx.toast('Could not decode image'); } };
    box.querySelector('#ssFile').onchange = (e) => load(e.target.files?.[0]);
    box.querySelector('#ssDemo').onclick = () => { src = makeDemoImageCanvas(); draw(); };
    box.querySelector('#ssDl').onclick = () => c.toBlob((b) => b && ctx.downloadBlob(b, 'screenshot-framed.png'), 'image/png');
    ['ssChrome', 'ssRatio', 'ssPad', 'ssRad', 'ssShad', 'ssCap', 'ssDotGrid'].forEach((id) => box.querySelector(`#${id}`).oninput = draw);
    if (ctx.droppedFile && ctx.droppedFile.type.startsWith('image/')) load(ctx.droppedFile); else draw();
  };

  // ==================== 2. IMAGE CROPPER ====================
  T['image-cropper'] = (box, ctx) => {
    let img = makeDemoImageCanvas(880, 540);
    let rot = 0, flipX = false;
    let crop = { x: 0.1, y: 0.1, w: 0.8, h: 0.8 };
    let dragging = false, startPt = null;

    box.innerHTML = `<div class="studio-grid-2">
      <div class="studio-card">
        <div class="toolbar">
          <label class="btn btn-sm btn-yellow">Choose image<input type="file" accept="image/*" id="icFile" class="sr-only"></label>
          <button type="button" class="btn btn-sm" id="icRot">Rotate 90°</button>
          <button type="button" class="btn btn-sm" id="icFlip">Flip H</button>
          <button type="button" class="btn btn-sm" id="icReset">Reset crop</button>
        </div>
        <div class="field-group"><label>Drag on the image to select crop region</label>
          <div class="preview-box" style="padding:8px;cursor:crosshair"><canvas id="icCanvas" style="touch-action:none"></canvas></div>
        </div>
        <div class="toolbar">
          <span class="small muted">Preset ratio:</span>
          ${['free', '1:1', '4:3', '16:9', '9:16'].map((r) => `<button type="button" class="btn btn-sm" data-r="${r}">${r}</button>`).join('')}
        </div>
      </div>
      <div class="studio-card">
        <strong>Cropped Result</strong>
        <div class="preview-box"><canvas id="icOut"></canvas></div>
        <div class="status-bar"><span id="icInfo">—</span></div>
        <div class="toolbar">
          <select class="select" id="icFmt" style="width:auto"><option value="image/png">PNG</option><option value="image/jpeg">JPEG</option><option value="image/webp">WebP</option></select>
          <button type="button" class="btn btn-dark" id="icDl">Download cropped</button>
        </div>
      </div>
    </div>`;

    const c = box.querySelector('#icCanvas'), out = box.querySelector('#icOut');
    const getRotated = () => {
      const iw = img.width || img.naturalWidth, ih = img.height || img.naturalHeight;
      const swap = rot % 180 !== 0;
      const tmp = document.createElement('canvas');
      tmp.width = swap ? ih : iw; tmp.height = swap ? iw : ih;
      const g = tmp.getContext('2d');
      g.translate(tmp.width / 2, tmp.height / 2);
      g.rotate((rot * Math.PI) / 180);
      if (flipX) g.scale(-1, 1);
      g.drawImage(img, -iw / 2, -ih / 2);
      return tmp;
    };

    const draw = () => {
      const srcC = getRotated();
      const maxW = 540, sc = Math.min(1, maxW / srcC.width);
      c.width = Math.round(srcC.width * sc); c.height = Math.round(srcC.height * sc);
      const g = c.getContext('2d');
      g.drawImage(srcC, 0, 0, c.width, c.height);
      const rx = crop.x * c.width, ry = crop.y * c.height, rw = crop.w * c.width, rh = crop.h * c.height;
      g.fillStyle = 'rgba(0,0,0,0.45)';
      g.fillRect(0, 0, c.width, ry); g.fillRect(0, ry + rh, c.width, c.height - ry - rh);
      g.fillRect(0, ry, rx, rh); g.fillRect(rx + rw, ry, c.width - rx - rw, rh);
      g.strokeStyle = '#f6dc84'; g.lineWidth = 2; g.strokeRect(rx, ry, rw, rh);

      const ox = Math.round(crop.x * srcC.width), oy = Math.round(crop.y * srcC.height);
      const ow = Math.max(1, Math.round(crop.w * srcC.width)), oh = Math.max(1, Math.round(crop.h * srcC.height));
      out.width = ow; out.height = oh;
      out.getContext('2d').drawImage(srcC, ox, oy, ow, oh, 0, 0, ow, oh);
      box.querySelector('#icInfo').textContent = `Crop: ${ow} × ${oh} px (from ${srcC.width} × ${srcC.height})`;
    };

    const normPt = (e) => {
      const r = c.getBoundingClientRect();
      return { x: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), y: Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)) };
    };
    c.onpointerdown = (e) => { dragging = true; startPt = normPt(e); c.setPointerCapture(e.pointerId); };
    c.onpointermove = (e) => {
      if (!dragging) return;
      const p = normPt(e);
      crop = { x: Math.min(startPt.x, p.x), y: Math.min(startPt.y, p.y), w: Math.max(0.03, Math.abs(p.x - startPt.x)), h: Math.max(0.03, Math.abs(p.y - startPt.y)) };
      draw();
    };
    c.onpointerup = () => { dragging = false; };

    box.querySelectorAll('[data-r]').forEach((b) => b.onclick = () => {
      const srcC = getRotated(), ir = srcC.width / srcC.height;
      if (b.dataset.r === 'free') { crop = { x: 0.08, y: 0.08, w: 0.84, h: 0.84 }; }
      else {
        const [rw, rh] = b.dataset.r.split(':').map(Number), tr = rw / rh;
        let w = 0.86, h = (w * ir) / tr;
        if (h > 0.86) { h = 0.86; w = (h * tr) / ir; }
        crop = { x: (1 - w) / 2, y: (1 - h) / 2, w, h };
      }
      draw();
    });
    box.querySelector('#icRot').onclick = () => { rot = (rot + 90) % 360; draw(); };
    box.querySelector('#icFlip').onclick = () => { flipX = !flipX; draw(); };
    box.querySelector('#icReset').onclick = () => { rot = 0; flipX = false; crop = { x: 0, y: 0, w: 1, h: 1 }; draw(); };
    box.querySelector('#icFile').onchange = async (e) => { const f = e.target.files?.[0]; if (f) { img = await loadImgFromFile(f); rot = 0; flipX = false; crop = { x: 0.05, y: 0.05, w: 0.9, h: 0.9 }; draw(); } };
    box.querySelector('#icDl').onclick = () => {
      const mime = box.querySelector('#icFmt').value;
      const ext = mime.split('/')[1];
      out.toBlob((bl) => bl && ctx.downloadBlob(bl, `cropped.${ext}`), mime, 0.92);
    };
    if (ctx.droppedFile && ctx.droppedFile.type.startsWith('image/')) loadImgFromFile(ctx.droppedFile).then((im) => { img = im; draw(); }); else draw();
  };

  // ==================== 3. SOLID BACKGROUND REMOVER ====================
  T['bg-remover'] = (box, ctx) => {
    let src = makeDemoImageCanvas(640, 420, 'solid');
    let target = [217, 240, 225]; // #d9f0e1 demo background

    box.innerHTML = `<div class="studio-grid-2">
      <div class="studio-card">
        <div class="toolbar">
          <label class="btn btn-sm btn-yellow">Upload image<input type="file" accept="image/*" id="bgFile" class="sr-only"></label>
          <button type="button" class="btn btn-sm" id="bgDemo">Load demo</button>
          <button type="button" class="btn btn-sm btn-dark" id="bgDl">Download PNG</button>
        </div>
        <div class="small muted">Best for solid/studio backgrounds. Click anywhere on the preview canvas to pick the color to remove.</div>
        <div class="field-group"><label>Key color</label><div class="toolbar"><input type="color" id="bgCol" value="#d9f0e1"><span class="mono small" id="bgHex">#d9f0e1</span></div></div>
        <div class="field-group"><label>Color tolerance</label><div class="slider-row"><input type="range" id="bgTol" min="5" max="150" value="38"><span class="slider-val" id="bgTolV">38</span></div></div>
        <div class="field-group"><label>Edge feather softness</label><div class="slider-row"><input type="range" id="bgSoft" min="0" max="60" value="14"><span class="slider-val" id="bgSoftV">14</span></div></div>
        <label class="check-row"><input type="checkbox" id="bgFlood">Edge-connected flood fill only (keeps matching interior pixels)</label>
        <div class="status-bar"><span id="bgStats">—</span></div>
      </div>
      <div class="studio-card">
        <strong>Transparency Preview (click to sample color)</strong>
        <div class="preview-box" style="background-image:linear-gradient(45deg,#d8d5ce 25%,transparent 25%),linear-gradient(-45deg,#d8d5ce 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#d8d5ce 75%),linear-gradient(-45deg,transparent 75%,#d8d5ce 75%);background-size:18px 18px;background-position:0 0,0 9px,9px -9px,-9px 0">
          <canvas id="bgCanvas" style="cursor:crosshair"></canvas>
        </div>
      </div>
    </div>`;

    const c = box.querySelector('#bgCanvas');
    const hexToRgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    const rgbToHex = (r, g, b) => '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');

    const draw = () => {
      const tol = +box.querySelector('#bgTol').value;
      const soft = +box.querySelector('#bgSoft').value;
      const flood = box.querySelector('#bgFlood').checked;
      box.querySelector('#bgTolV').textContent = tol;
      box.querySelector('#bgSoftV').textContent = soft;

      const w = src.width || src.naturalWidth, h = src.height || src.naturalHeight;
      const sc = Math.min(1, 900 / w);
      c.width = Math.round(w * sc); c.height = Math.round(h * sc);
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(src, 0, 0, c.width, c.height);
      const imgData = g.getImageData(0, 0, c.width, c.height);
      const d = imgData.data;
      const [tr, tg, tb] = target;
      const dist = (i) => Math.hypot(d[i] - tr, d[i + 1] - tg, d[i + 2] - tb);
      let removed = 0;

      if (flood) {
        const seen = new Uint8Array(c.width * c.height);
        const q = [];
        for (let x = 0; x < c.width; x++) { q.push(x, (c.height - 1) * c.width + x); }
        for (let y = 0; y < c.height; y++) { q.push(y * c.width, y * c.width + c.width - 1); }
        while (q.length) {
          const p = q.pop();
          if (p < 0 || p >= seen.length || seen[p]) continue;
          seen[p] = 1;
          const di = p * 4, dd = dist(di);
          if (dd <= tol + soft) {
            d[di + 3] = dd <= tol ? 0 : Math.round(((dd - tol) / Math.max(1, soft)) * 255);
            if (d[di + 3] < 128) removed++;
            const x = p % c.width, y = (p - x) / c.width;
            if (x > 0) q.push(p - 1); if (x < c.width - 1) q.push(p + 1);
            if (y > 0) q.push(p - c.width); if (y < c.height - 1) q.push(p + c.width);
          }
        }
      } else {
        for (let i = 0; i < d.length; i += 4) {
          const dd = dist(i);
          if (dd <= tol) { d[i + 3] = 0; removed++; }
          else if (soft > 0 && dd < tol + soft) { d[i + 3] = Math.round(((dd - tol) / soft) * d[i + 3]); }
        }
      }
      g.putImageData(imgData, 0, 0);
      const pct = Math.round((removed / (c.width * c.height)) * 100);
      box.querySelector('#bgStats').textContent = `${c.width}×${c.height} px · ${pct}% removed`;
    };

    c.onclick = (e) => {
      const r = c.getBoundingClientRect();
      const x = Math.min(c.width - 1, Math.max(0, Math.round(((e.clientX - r.left) / r.width) * c.width)));
      const y = Math.min(c.height - 1, Math.max(0, Math.round(((e.clientY - r.top) / r.height) * c.height)));
      const tmp = document.createElement('canvas'); tmp.width = c.width; tmp.height = c.height;
      const tg = tmp.getContext('2d'); tg.drawImage(src, 0, 0, c.width, c.height);
      const px = tg.getImageData(x, y, 1, 1).data;
      target = [px[0], px[1], px[2]];
      const hx = rgbToHex(px[0], px[1], px[2]);
      box.querySelector('#bgCol').value = hx; box.querySelector('#bgHex').textContent = hx;
      draw();
    };
    box.querySelector('#bgCol').oninput = (e) => { target = hexToRgb(e.target.value); box.querySelector('#bgHex').textContent = e.target.value; draw(); };
    ['bgTol', 'bgSoft', 'bgFlood'].forEach((id) => box.querySelector(`#${id}`).oninput = draw);
    box.querySelector('#bgFile').onchange = async (e) => { const f = e.target.files?.[0]; if (f) { src = await loadImgFromFile(f); draw(); } };
    box.querySelector('#bgDemo').onclick = () => { src = makeDemoImageCanvas(640, 420, 'solid'); target = [217, 240, 225]; box.querySelector('#bgCol').value = '#d9f0e1'; box.querySelector('#bgHex').textContent = '#d9f0e1'; draw(); };
    box.querySelector('#bgDl').onclick = () => c.toBlob((bl) => bl && ctx.downloadBlob(bl, 'bg-removed.png'), 'image/png');
    if (ctx.droppedFile && ctx.droppedFile.type.startsWith('image/')) loadImgFromFile(ctx.droppedFile).then((im) => { src = im; draw(); }); else draw();
  };

  // ==================== 4. EXIF INSPECTOR & LOSSLESS STRIPPER ====================
  function buildDemoExifJpegBytes(rawJpeg) {
    // Minimal valid APP1 EXIF segment with IFD0: Make, Model, Software, DateTime
    const u = new Uint8Array(rawJpeg);
    const make = 'iSmartUtilityKit Camera\0', model = 'PK-100 Local\0', soft = 'iSmartUtilityKit v2\0', dt = '2026:12:22 10:15:00\0';
    const strBlob = make + model + soft + dt;
    const tiffLen = 8 + 2 + 4 * 12 + 4 + strBlob.length;
    const app1Len = 2 + 6 + tiffLen;
    const seg = new Uint8Array(2 + app1Len);
    const dv = new DataView(seg.buffer);
    seg[0] = 0xFF; seg[1] = 0xE1;
    dv.setUint16(2, app1Len, false);
    'Exif\0\0'.split('').forEach((ch, i) => seg[4 + i] = ch.charCodeAt(0));
    const t = 10; // TIFF start
    seg[t] = 0x4D; seg[t + 1] = 0x4D; // big-endian MM
    dv.setUint16(t + 2, 42, false);
    dv.setUint32(t + 4, 8, false);
    dv.setUint16(t + 8, 4, false);
    let dataOff = 8 + 2 + 4 * 12 + 4;
    const entries = [[0x010F, make], [0x0110, model], [0x0131, soft], [0x0132, dt]];
    entries.forEach(([tag, val], idx) => {
      const eo = t + 10 + idx * 12;
      dv.setUint16(eo, tag, false);
      dv.setUint16(eo + 2, 2, false); // ASCII
      dv.setUint32(eo + 4, val.length, false);
      dv.setUint32(eo + 8, dataOff, false);
      for (let i = 0; i < val.length; i++) seg[t + dataOff + i] = val.charCodeAt(i);
      dataOff += val.length;
    });
    dv.setUint32(t + 10 + 4 * 12, 0, false);
    const out = new Uint8Array(u.length + seg.length);
    out.set(u.subarray(0, 2), 0); out.set(seg, 2); out.set(u.subarray(2), 2 + seg.length);
    return out;
  }

  function parseJpegExif(bytes) {
    const tags = [], segs = [];
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (bytes[0] !== 0xFF || bytes[1] !== 0xD8) return { tags, segs };
    let off = 2;
    const NAMES = { 0x010F: 'Make', 0x0110: 'Model', 0x0112: 'Orientation', 0x0131: 'Software', 0x0132: 'DateTime', 0x829A: 'ExposureTime', 0x829D: 'FNumber', 0x8827: 'ISO', 0x9003: 'DateTimeOriginal', 0x920A: 'FocalLength', 0xA002: 'PixelXDimension', 0xA003: 'PixelYDimension', 0x8825: 'GPSInfoIFDPointer' };
    while (off + 4 < bytes.length && bytes[off] === 0xFF) {
      const marker = bytes[off + 1];
      if (marker === 0xDA || marker === 0xD9) break;
      const len = dv.getUint16(off + 2, false);
      segs.push({ marker: `0xFF${marker.toString(16).toUpperCase()}`, off, len: len + 2 });
      if (marker === 0xE1 && len > 8 && String.fromCharCode(...bytes.subarray(off + 4, off + 8)) === 'Exif') {
        const ts = off + 10;
        const le = bytes[ts] === 0x49;
        const readU16 = (p) => dv.getUint16(p, le);
        const readU32 = (p) => dv.getUint32(p, le);
        const ifdOff = ts + readU32(ts + 4);
        if (ifdOff + 2 < bytes.length) {
          const count = readU16(ifdOff);
          for (let i = 0; i < Math.min(count, 64); i++) {
            const eo = ifdOff + 2 + i * 12;
            if (eo + 12 > bytes.length) break;
            const tag = readU16(eo), type = readU16(eo + 2), cnt = readU32(eo + 4);
            let val = '';
            if (type === 2) {
              const strOff = cnt <= 4 ? eo + 8 : ts + readU32(eo + 8);
              if (strOff + cnt <= bytes.length) val = String.fromCharCode(...bytes.subarray(strOff, strOff + cnt)).replace(/\0+$/, '');
            } else if (type === 3) val = String(readU16(eo + 8));
            else if (type === 4) val = String(readU32(eo + 8));
            else val = `(type ${type}, ${cnt})`;
            tags.push({ name: NAMES[tag] || `Tag 0x${tag.toString(16).toUpperCase()}`, value: val });
          }
        }
      }
      off += 2 + len;
    }
    return { tags, segs };
  }

  function stripJpegMetadata(bytes) {
    if (bytes[0] !== 0xFF || bytes[1] !== 0xD8) return bytes;
    const chunks = [bytes.subarray(0, 2)];
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 2, removedBytes = 0;
    while (off + 4 < bytes.length && bytes[off] === 0xFF) {
      const marker = bytes[off + 1];
      if (marker === 0xDA) { chunks.push(bytes.subarray(off)); break; }
      if (marker === 0xD9) { chunks.push(bytes.subarray(off)); break; }
      const len = dv.getUint16(off + 2, false);
      const isMeta = (marker >= 0xE1 && marker <= 0xEF) || marker === 0xFE;
      if (isMeta) removedBytes += 2 + len;
      else chunks.push(bytes.subarray(off, off + 2 + len));
      off += 2 + len;
    }
    const total = chunks.reduce((s, c) => s + c.length, 0);
    const out = new Uint8Array(total);
    let p = 0; chunks.forEach((c) => { out.set(c, p); p += c.length; });
    return { bytes: out, removedBytes };
  }

  function parseAndStripPngChunks(bytes, strip = false) {
    const keep = [bytes.subarray(0, 8)], info = [];
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 8, removedBytes = 0;
    while (off + 8 <= bytes.length) {
      const len = dv.getUint32(off, false);
      const type = String.fromCharCode(...bytes.subarray(off + 4, off + 8));
      const end = off + 12 + len;
      if (end > bytes.length) break;
      const isMeta = ['tEXt', 'iTXt', 'zTXt', 'eXIf', 'tIME', 'pHYs'].includes(type);
      if (isMeta) {
        let preview = `${len} bytes`;
        if (type === 'tEXt') preview = String.fromCharCode(...bytes.subarray(off + 8, Math.min(end - 4, off + 72))).replace(/\0/g, ': ');
        info.push({ name: `PNG ${type}`, value: preview });
      }
      if (strip && isMeta) removedBytes += end - off;
      else keep.push(bytes.subarray(off, end));
      off = end;
      if (type === 'IEND') break;
    }
    if (!strip) return { tags: info };
    const total = keep.reduce((s, c) => s + c.length, 0);
    const out = new Uint8Array(total);
    let p = 0; keep.forEach((c) => { out.set(c, p); p += c.length; });
    return { bytes: out, removedBytes, tags: info };
  }

  T['exif-inspector'] = (box, ctx) => {
    let curBytes = null, curName = 'demo-exif.jpg', curMime = 'image/jpeg';
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <label class="btn btn-sm btn-yellow">Choose JPEG / PNG / WebP<input type="file" accept="image/*" id="exFile" class="sr-only"></label>
        <button type="button" class="btn btn-sm" id="exDemo">Generate EXIF demo JPEG</button>
        <button type="button" class="btn btn-sm btn-dark" id="exStrip">Strip metadata &amp; download</button>
      </div>
      <div class="status-bar"><span id="exMeta">No image loaded</span><span id="exDelta"></span></div>
      <div class="studio-grid-2">
        <div><strong>Detected Metadata Tags</strong><div id="exTags" class="data-table-wrap" style="margin-top:6px"></div></div>
        <div><strong>Preview</strong><div class="preview-box" style="margin-top:6px"><img id="exImg" alt="Preview" style="max-height:240px"></div></div>
      </div>
    </div>`;

    const render = () => {
      if (!curBytes) return;
      let tags = [], segNote = '';
      if (curBytes[0] === 0xFF && curBytes[1] === 0xD8) {
        const res = parseJpegExif(curBytes); tags = res.tags;
        segNote = `${res.segs.length} JPEG segment(s)`;
      } else if (curBytes[0] === 0x89 && curBytes[1] === 0x50) {
        tags = parseAndStripPngChunks(curBytes, false).tags; segNote = 'PNG chunk scan';
      } else {
        tags = [{ name: 'Format', value: `${curMime} (re-encode via canvas to clear metadata)` }];
      }
      box.querySelector('#exMeta').textContent = `${curName} · ${ctx.fmtBytes(curBytes.length)} · ${segNote}`;
      box.querySelector('#exTags').innerHTML = tags.length
        ? `<table class="data-table"><thead><tr><th>Tag</th><th>Value</th></tr></thead><tbody>${tags.map((t) => `<tr><td class="mono">${ctx.esc(t.name)}</td><td>${ctx.esc(t.value)}</td></tr>`).join('')}</tbody></table>`
        : '<div style="padding:14px" class="small muted">No EXIF / text metadata found — already clean.</div>';
      const u = URL.createObjectURL(new Blob([curBytes], { type: curMime }));
      const im = box.querySelector('#exImg'); im.onload = () => URL.revokeObjectURL(u); im.src = u;
    };

    const loadDemo = () => {
      const c = makeDemoImageCanvas(640, 380);
      c.toBlob(async (b) => {
        curBytes = buildDemoExifJpegBytes(await b.arrayBuffer());
        curName = 'demo-exif.jpg'; curMime = 'image/jpeg';
        box.querySelector('#exDelta').textContent = ''; render();
      }, 'image/jpeg', 0.88);
    };

    box.querySelector('#exFile').onchange = async (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      curBytes = new Uint8Array(await f.arrayBuffer()); curName = f.name; curMime = f.type || 'image/jpeg';
      box.querySelector('#exDelta').textContent = ''; render();
    };
    box.querySelector('#exDemo').onclick = loadDemo;
    box.querySelector('#exStrip').onclick = () => {
      if (!curBytes) return;
      if (curBytes[0] === 0xFF && curBytes[1] === 0xD8) {
        const res = stripJpegMetadata(curBytes);
        box.querySelector('#exDelta').textContent = `Removed ${ctx.fmtBytes(res.removedBytes)} losslessly`;
        curBytes = res.bytes; render();
        ctx.downloadBlob(new Blob([curBytes], { type: 'image/jpeg' }), `clean-${curName}`);
      } else if (curBytes[0] === 0x89 && curBytes[1] === 0x50) {
        const res = parseAndStripPngChunks(curBytes, true);
        box.querySelector('#exDelta').textContent = `Removed ${ctx.fmtBytes(res.removedBytes)} of PNG metadata`;
        curBytes = res.bytes; render();
        ctx.downloadBlob(new Blob([curBytes], { type: 'image/png' }), `clean-${curName}`);
      } else {
        const im = box.querySelector('#exImg');
        const c = document.createElement('canvas'); c.width = im.naturalWidth || 640; c.height = im.naturalHeight || 400;
        c.getContext('2d').drawImage(im, 0, 0);
        c.toBlob((bl) => bl && ctx.downloadBlob(bl, `clean-${curName.replace(/\.\w+$/, '.png')}`), 'image/png');
      }
    };
    if (ctx.droppedFile && ctx.droppedFile.type.startsWith('image/')) {
      ctx.droppedFile.arrayBuffer().then((ab) => { curBytes = new Uint8Array(ab); curName = ctx.droppedFile.name; curMime = ctx.droppedFile.type; render(); });
    } else loadDemo();
  };

  // ==================== 5. PDF STUDIO & EDITOR (moved to pdf-editor.js) ====================

  // ==================== 6. PDF TO JPG / PNG ====================
  T['pdf-to-jpg'] = (box, ctx) => {
    if (!window.pdfjsLib) return renderPdfJsMissing(box, 'PDF to JPG / PNG');
    let rawBytes = null, rendered = [];
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <label class="btn btn-sm btn-yellow">Choose PDF<input type="file" accept="application/pdf" id="pjFile" class="sr-only"></label>
        <button type="button" class="btn btn-sm" id="pjSample">Load sample PDF</button>
        <select class="select" id="pjFmt" style="width:auto"><option value="image/jpeg">JPG</option><option value="image/png">PNG</option></select>
        <select class="select" id="pjScale" style="width:auto"><option value="1">1× (72 DPI)</option><option value="1.5" selected>1.5× (108 DPI)</option><option value="2">2× (144 DPI)</option><option value="3">3× (216 DPI)</option></select>
        <button type="button" class="btn btn-sm btn-dark" id="pjRender">Render pages</button>
        <button type="button" class="btn btn-sm" id="pjZip">Download all (.zip)</button>
      </div>
      <div class="status-bar"><span id="pjStat">Ready</span></div>
      <div class="showcase-tools" id="pjGrid"></div>
    </div>`;

    const runRender = async () => {
      if (!rawBytes) return;
      const fmt = box.querySelector('#pjFmt').value, ext = fmt === 'image/png' ? 'png' : 'jpg';
      const scale = +box.querySelector('#pjScale').value;
      const doc = await getPdfJsDoc(rawBytes);
      rendered = [];
      box.querySelector('#pjGrid').innerHTML = '';
      for (let i = 1; i <= doc.numPages; i++) {
        const page = await doc.getPage(i);
        const vp = page.getViewport({ scale });
        const cv = document.createElement('canvas'); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
        await page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
        const blob = await new Promise((r) => cv.toBlob(r, fmt, 0.88));
        const url = URL.createObjectURL(blob);
        rendered.push({ name: `page-${String(i).padStart(2, '0')}.${ext}`, blob });
        const card = document.createElement('div'); card.className = 'tool-card';
        card.innerHTML = `<img src="${url}" alt="Page ${i}" style="width:100%;border-radius:6px;border:1px solid var(--edge)"><div style="display:flex;justify-content:space-between;align-items:center"><strong>Page ${i}</strong><small class="muted">${ctx.fmtBytes(blob.size)}</small></div><button type="button" class="btn btn-sm">Download ${ext.toUpperCase()}</button>`;
        card.querySelector('button').onclick = () => ctx.downloadBlob(blob, `page-${String(i).padStart(2, '0')}.${ext}`);
        box.querySelector('#pjGrid').appendChild(card);
      }
      box.querySelector('#pjStat').textContent = `Rendered ${doc.numPages} page(s) at ${scale}× ${ext.toUpperCase()}`;
    };

    box.querySelector('#pjFile').onchange = async (e) => { const f = e.target.files?.[0]; if (f) { rawBytes = new Uint8Array(await f.arrayBuffer()); await runRender(); } };
    box.querySelector('#pjSample').onclick = async () => { rawBytes = await makeSamplePdfBytes(3, 'Export Sample'); await runRender(); };
    box.querySelector('#pjRender').onclick = runRender;
    box.querySelector('#pjZip').onclick = async () => {
      if (!rendered.length) return ctx.toast('Render pages first');
      const zip = new window.JSZip();
      rendered.forEach((r) => zip.file(r.name, r.blob));
      const bl = await zip.generateAsync({ type: 'blob' });
      ctx.downloadBlob(bl, 'pdf-pages.zip');
    };
    if (ctx.droppedFile && ctx.droppedFile.name.toLowerCase().endsWith('.pdf')) ctx.droppedFile.arrayBuffer().then((ab) => { rawBytes = new Uint8Array(ab); runRender(); });
    else makeSamplePdfBytes(2, 'Export Sample').then((b) => { rawBytes = b; runRender(); });
  };

  // ==================== 7. IMAGES TO PDF ====================
  T['images-to-pdf'] = (box, ctx) => {
    const items = []; // { name, bytes, mime }
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <label class="btn btn-sm btn-yellow">Add images<input type="file" accept="image/png,image/jpeg,image/webp" multiple id="ipFiles" class="sr-only"></label>
        <button type="button" class="btn btn-sm" id="ipSample">Add 2 sample images</button>
        <select class="select" id="ipSize" style="width:auto"><option value="a4">A4 (595×842)</option><option value="letter">Letter (612×792)</option><option value="fit">Fit to image</option></select>
        <select class="select" id="ipMargin" style="width:auto"><option value="24">Margin 24pt</option><option value="0">Full bleed (0pt)</option><option value="48">Margin 48pt</option></select>
        <button type="button" class="btn btn-sm btn-dark" id="ipBuild">Build &amp; Download PDF</button>
      </div>
      <div class="ws-list" id="ipList"></div>
      <div class="status-bar"><span id="ipStat">0 images queued</span></div>
    </div>`;

    const draw = () => {
      box.querySelector('#ipList').innerHTML = items.length ? items.map((it, i) => `
        <div class="ws-row"><strong>${i + 1}. ${ctx.esc(it.name)}</strong><span class="mono small muted">${ctx.fmtBytes(it.bytes.length)}</span>
          <div class="toolbar" style="margin-left:auto"><button type="button" class="btn btn-sm" data-u="${i}">↑</button><button type="button" class="btn btn-sm" data-d="${i}">↓</button><button type="button" class="btn btn-sm btn-danger" data-x="${i}">✕</button></div>
        </div>`).join('') : '<div class="empty-striped">Add PNG, JPG, or WebP images to pack into a PDF.</div>';
      box.querySelectorAll('[data-u]').forEach((b) => b.onclick = () => { const i = +b.dataset.u; if (i > 0) { [items[i - 1], items[i]] = [items[i], items[i - 1]]; draw(); } });
      box.querySelectorAll('[data-d]').forEach((b) => b.onclick = () => { const i = +b.dataset.d; if (i < items.length - 1) { [items[i + 1], items[i]] = [items[i], items[i + 1]]; draw(); } });
      box.querySelectorAll('[data-x]').forEach((b) => b.onclick = () => { items.splice(+b.dataset.x, 1); draw(); });
      box.querySelector('#ipStat').textContent = `${items.length} image(s) queued`;
    };

    const addSample = async () => {
      for (const [label, kind] of [['slide-1.png', 'app'], ['slide-2.png', 'solid']]) {
        const cv = makeDemoImageCanvas(760, 480, kind);
        const blob = await new Promise((r) => cv.toBlob(r, 'image/png'));
        items.push({ name: label, bytes: new Uint8Array(await blob.arrayBuffer()), mime: 'image/png' });
      }
      draw();
    };
    box.querySelector('#ipSample').onclick = addSample;
    box.querySelector('#ipFiles').onchange = async (e) => {
      for (const f of Array.from(e.target.files || [])) {
        let bytes = new Uint8Array(await f.arrayBuffer()), mime = f.type || 'image/png';
        if (mime === 'image/webp') {
          const im = await loadImgFromFile(f);
          const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight;
          cv.getContext('2d').drawImage(im, 0, 0);
          const bl = await new Promise((r) => cv.toBlob(r, 'image/png'));
          bytes = new Uint8Array(await bl.arrayBuffer()); mime = 'image/png';
        }
        items.push({ name: f.name, bytes, mime });
      }
      draw();
    };
    box.querySelector('#ipBuild').onclick = async () => {
      if (!items.length) return ctx.toast('Add at least 1 image');
      const { PDFDocument } = window.PDFLib;
      const doc = await PDFDocument.create();
      const size = box.querySelector('#ipSize').value;
      const margin = +box.querySelector('#ipMargin').value;
      for (const it of items) {
        const img = it.mime === 'image/jpeg' ? await doc.embedJpg(it.bytes) : await doc.embedPng(it.bytes);
        if (size === 'fit') {
          const p = doc.addPage([img.width + margin * 2, img.height + margin * 2]);
          p.drawImage(img, { x: margin, y: margin, width: img.width, height: img.height });
        } else {
          const [pw, ph] = size === 'letter' ? [612, 792] : [595, 842];
          const p = doc.addPage([pw, ph]);
          const sc = Math.min((pw - margin * 2) / img.width, (ph - margin * 2) / img.height);
          const dw = img.width * sc, dh = img.height * sc;
          p.drawImage(img, { x: (pw - dw) / 2, y: (ph - dh) / 2, width: dw, height: dh });
        }
      }
      const saved = await doc.save();
      ctx.downloadBlob(new Blob([saved], { type: 'application/pdf' }), 'images-combined.pdf');
    };
    addSample();
  };

  // ==================== 8. PDF VIEWER & TEXT EXTRACTOR ====================
  T['pdf-to-text'] = (box, ctx) => {
    if (!window.pdfjsLib) return renderPdfJsMissing(box, 'PDF Viewer & Text Extractor');
    let docJs = null, curPage = 1, zoom = 1.0, fullText = '';
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <label class="btn btn-sm btn-yellow">Open PDF<input type="file" accept="application/pdf" id="ptFile" class="sr-only"></label>
        <button type="button" class="btn btn-sm" id="ptSample">Load sample PDF</button>
        <button type="button" class="btn btn-sm" id="ptPrev">← Prev</button>
        <span class="mono small" id="ptPg">0 / 0</span>
        <button type="button" class="btn btn-sm" id="ptNext">Next →</button>
        <button type="button" class="btn btn-sm" id="ptZmOut">−</button>
        <button type="button" class="btn btn-sm" id="ptZmIn">+</button>
        <input class="input" id="ptSearch" placeholder="Find text…" style="max-width:170px">
      </div>
      <div class="studio-grid-2">
        <div class="preview-box" style="max-height:520px;overflow:auto;justify-content:flex-start"><canvas id="ptCanvas" style="background:#fff;box-shadow:var(--sh)"></canvas></div>
        <div class="field-group">
          <div class="toolbar" style="justify-content:space-between"><label>Extracted Text (all pages)</label>
            <div class="toolbar"><button type="button" class="btn btn-sm" id="ptCopy">Copy</button><button type="button" class="btn btn-sm btn-dark" id="ptDl">Download .txt</button></div>
          </div>
          <textarea class="textarea" id="ptOut" rows="20" readonly></textarea>
          <div class="small muted" id="ptStat"></div>
        </div>
      </div>
    </div>`;

    const drawPage = async () => {
      if (!docJs) return;
      const page = await docJs.getPage(curPage);
      const vp = page.getViewport({ scale: zoom });
      const cv = box.querySelector('#ptCanvas');
      cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
      await page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
      box.querySelector('#ptPg').textContent = `${curPage} / ${docJs.numPages}`;
    };

    const load = async (bytes) => {
      docJs = await getPdfJsDoc(bytes);
      curPage = 1;
      const chunks = [];
      for (let i = 1; i <= docJs.numPages; i++) {
        const pg = await docJs.getPage(i);
        const tc = await pg.getTextContent();
        chunks.push(`--- Page ${i} ---\n${tc.items.map((x) => x.str).join(' ')}`);
      }
      fullText = chunks.join('\n\n');
      box.querySelector('#ptOut').value = fullText;
      const words = fullText.trim() ? fullText.trim().split(/\s+/).length : 0;
      box.querySelector('#ptStat').textContent = `${docJs.numPages} pages · ${words} words · ${fullText.length} chars`;
      drawPage();
    };

    box.querySelector('#ptPrev').onclick = () => { if (curPage > 1) { curPage--; drawPage(); } };
    box.querySelector('#ptNext').onclick = () => { if (docJs && curPage < docJs.numPages) { curPage++; drawPage(); } };
    box.querySelector('#ptZmOut').onclick = () => { zoom = Math.max(0.5, zoom - 0.2); drawPage(); };
    box.querySelector('#ptZmIn').onclick = () => { zoom = Math.min(2.5, zoom + 0.2); drawPage(); };
    box.querySelector('#ptSearch').oninput = (e) => {
      const q = e.target.value.trim().toLowerCase();
      if (!q) { box.querySelector('#ptOut').value = fullText; return; }
      const hits = fullText.split('\n').filter((l) => l.toLowerCase().includes(q));
      box.querySelector('#ptOut').value = hits.length ? hits.join('\n\n') : `No lines matching "${q}"`;
    };
    box.querySelector('#ptCopy').onclick = () => navigator.clipboard?.writeText(fullText).then(() => ctx.toast('Copied text'));
    box.querySelector('#ptDl').onclick = () => ctx.downloadText(fullText, 'pdf-extracted.txt');
    box.querySelector('#ptFile').onchange = async (e) => { const f = e.target.files?.[0]; if (f) load(new Uint8Array(await f.arrayBuffer())); };
    box.querySelector('#ptSample').onclick = async () => load(await makeSamplePdfBytes(3, 'Reader Sample'));
    if (ctx.droppedFile && ctx.droppedFile.name.toLowerCase().endsWith('.pdf')) ctx.droppedFile.arrayBuffer().then((ab) => load(new Uint8Array(ab)));
    else makeSamplePdfBytes(3, 'Reader Sample').then(load);
  };

  // ==================== 9. COMPRESS PDF ====================
  T['pdf-compress'] = (box, ctx) => {
    const hasPdfJs = !!window.pdfjsLib;
    let rawBytes = null, outBytes = null;
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <label class="btn btn-sm btn-yellow">Open PDF<input type="file" accept="application/pdf" id="pcFile" class="sr-only"></label>
        <button type="button" class="btn btn-sm" id="pcSample">Load sample PDF</button>
        <select class="select" id="pcMode" style="width:auto">
          <option value="raster"${hasPdfJs ? ' selected' : ' disabled'}>Rasterize &amp; Optimize${hasPdfJs ? ' (JPEG pages — best shrink)' : ' (requires full build)'}</option>
          <option value="lossless"${hasPdfJs ? '' : ' selected'}>Lossless Rewrite (object streams + strip meta)</option>
        </select>
        <button type="button" class="btn btn-sm btn-dark" id="pcRun">Compress</button>
        <button type="button" class="btn btn-sm" id="pcDl" disabled>Download compressed</button>
      </div>
      <div class="studio-grid-2">
        <div class="field-group"><label>JPEG Quality (raster mode)</label><div class="slider-row"><input type="range" id="pcQ" min="25" max="90" value="62"><span class="slider-val" id="pcQV">62%</span></div></div>
        <div class="field-group"><label>Render Scale (raster mode)</label><div class="slider-row"><input type="range" id="pcSc" min="75" max="200" step="25" value="125"><span class="slider-val" id="pcScV">1.25×</span></div></div>
      </div>
      <div class="status-bar"><span id="pcStat">No PDF loaded</span><span id="pcDelta"></span></div>
      <div class="small muted">Note: Rasterize mode converts pages into optimized JPEGs (selectable text is flattened). Lossless mode keeps vector text intact.</div>
    </div>`;

    const run = async () => {
      if (!rawBytes) return;
      const mode = box.querySelector('#pcMode').value;
      const q = +box.querySelector('#pcQ').value / 100;
      const sc = +box.querySelector('#pcSc').value / 100;
      box.querySelector('#pcQV').textContent = `${Math.round(q * 100)}%`;
      box.querySelector('#pcScV').textContent = `${sc.toFixed(2)}×`;
      box.querySelector('#pcStat').textContent = 'Compressing locally…';
      try {
        const { PDFDocument } = window.PDFLib;
        if (mode === 'lossless') {
          const d = await PDFDocument.load(rawBytes);
          d.setTitle(''); d.setAuthor(''); d.setSubject(''); d.setKeywords([]); d.setProducer(''); d.setCreator('');
          outBytes = await d.save({ useObjectStreams: true });
        } else {
          const docJs = await getPdfJsDoc(rawBytes);
          const out = await PDFDocument.create();
          for (let i = 1; i <= docJs.numPages; i++) {
            const pg = await docJs.getPage(i);
            const origVp = pg.getViewport({ scale: 1 });
            const vp = pg.getViewport({ scale: sc });
            const cv = document.createElement('canvas'); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
            await pg.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
            const jpgBlob = await new Promise((r) => cv.toBlob(r, 'image/jpeg', q));
            const jpgBytes = new Uint8Array(await jpgBlob.arrayBuffer());
            const emb = await out.embedJpg(jpgBytes);
            const np = out.addPage([origVp.width, origVp.height]);
            np.drawImage(emb, { x: 0, y: 0, width: origVp.width, height: origVp.height });
          }
          outBytes = await out.save({ useObjectStreams: true });
        }
        const pct = rawBytes.length ? Math.round((1 - outBytes.length / rawBytes.length) * 100) : 0;
        box.querySelector('#pcStat').textContent = `Before: ${ctx.fmtBytes(rawBytes.length)} → After: ${ctx.fmtBytes(outBytes.length)}`;
        box.querySelector('#pcDelta').textContent = pct >= 0 ? `Saved ${pct}%` : `+${Math.abs(pct)}% (try lower quality/scale or lossless mode)`;
        box.querySelector('#pcDl').disabled = false;
      } catch (e) { box.querySelector('#pcStat').textContent = 'Error: ' + e.message; }
    };

    box.querySelector('#pcQ').oninput = () => box.querySelector('#pcQV').textContent = `${box.querySelector('#pcQ').value}%`;
    box.querySelector('#pcSc').oninput = () => box.querySelector('#pcScV').textContent = `${(+box.querySelector('#pcSc').value / 100).toFixed(2)}×`;
    box.querySelector('#pcRun').onclick = run;
    box.querySelector('#pcDl').onclick = () => outBytes && ctx.downloadBlob(new Blob([outBytes], { type: 'application/pdf' }), 'compressed.pdf');
    box.querySelector('#pcFile').onchange = async (e) => { const f = e.target.files?.[0]; if (f) { rawBytes = new Uint8Array(await f.arrayBuffer()); box.querySelector('#pcStat').textContent = `Loaded ${f.name} (${ctx.fmtBytes(rawBytes.length)})`; box.querySelector('#pcDl').disabled = true; } };
    box.querySelector('#pcSample').onclick = async () => { rawBytes = await makeSamplePdfBytes(3, 'Compress Demo'); box.querySelector('#pcStat').textContent = `Loaded sample (${ctx.fmtBytes(rawBytes.length)})`; run(); };
    makeSamplePdfBytes(3, 'Compress Demo').then((b) => { rawBytes = b; box.querySelector('#pcStat').textContent = `Loaded sample (${ctx.fmtBytes(b.length)})`; });
  };

  // ==================== 10. CSV ANALYZER & SPLITTER ====================
  T['csv-analyzer'] = (box, ctx) => {
    const SAMPLE = `name,city,role,score,email\nAda,Paris,Engineer,94,ada@example.org\nLin,Oslo,Designer,88,lin@example.org\nMo,Rome,Analyst,,mo@example.org\nSam,Delhi,Engineer,91,sam@example.org\nMaya,Tokyo,Manager,42,maya@example.org\nBen,Oslo,Engineer,150,ben@example.org\nLin,Oslo,Designer,88,lin@example.org`;
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <label class="btn btn-sm btn-yellow">Load CSV<input type="file" accept=".csv,.tsv,text/csv" id="caFile" class="sr-only"></label>
        <button type="button" class="btn btn-sm btn-dark" id="caRun">Analyze columns</button>
      </div>
      <textarea class="textarea" id="caIn" rows="6">${SAMPLE}</textarea>
      <div class="status-bar"><span id="caSummary">—</span></div>
      <div class="data-table-wrap" id="caReport"></div>
      <div class="card" style="padding:14px;display:flex;flex-direction:column;gap:8px">
        <strong>Column Splitter</strong>
        <div class="toolbar">
          <select class="select" id="caCol" style="width:auto"></select>
          <input class="input" id="caDelim" value="@" style="width:80px" placeholder="Delimiter">
          <button type="button" class="btn btn-sm btn-yellow" id="caSplitDl">Split &amp; download CSV</button>
        </div>
      </div>
    </div>`;

    const parse = (txt) => {
      const lines = txt.split(/\r?\n/).filter((l) => l.trim().length);
      if (!lines.length) return { headers: [], rows: [] };
      const delim = (lines[0].split('\t').length > lines[0].split(',').length) ? '\t' : ',';
      const splitRow = (line) => line.split(delim).map((s) => s.trim().replace(/^"|"$/g, ''));
      return { headers: splitRow(lines[0]), rows: lines.slice(1).map(splitRow), delim };
    };

    const analyze = () => {
      const { headers, rows } = parse(box.querySelector('#caIn').value);
      const seen = new Set(); let dupes = 0;
      rows.forEach((r) => { const k = JSON.stringify(r); if (seen.has(k)) dupes++; else seen.add(k); });
      box.querySelector('#caSummary').textContent = `${rows.length} rows · ${headers.length} columns · ${dupes} exact duplicate row(s)`;
      box.querySelector('#caCol').innerHTML = headers.map((h, i) => `<option value="${i}">${ctx.esc(h)}</option>`).join('');

      const profiles = headers.map((h, ci) => {
        const vals = rows.map((r) => (r[ci] ?? '').trim());
        const nonEmpty = vals.filter((v) => v !== '');
        const missing = vals.length - nonEmpty.length;
        const uniq = new Set(nonEmpty).size;
        const nums = nonEmpty.map(Number).filter((n) => !Number.isNaN(n));
        let type = 'string', extra = '—';
        if (nonEmpty.length && nums.length === nonEmpty.length) {
          type = 'number';
          const sorted = [...nums].sort((a, b) => a - b);
          const mean = nums.reduce((s, n) => s + n, 0) / nums.length;
          const q1 = sorted[Math.floor(sorted.length * 0.25)], q3 = sorted[Math.floor(sorted.length * 0.75)], iqr = q3 - q1;
          const outliers = nums.filter((n) => n < q1 - 1.5 * iqr || n > q3 + 1.5 * iqr).length;
          extra = `min ${sorted[0]} · max ${sorted[sorted.length - 1]} · mean ${mean.toFixed(1)} · ${outliers} outlier(s)`;
        } else if (nonEmpty.every((v) => /^\d{4}-\d{2}-\d{2}/.test(v))) type = 'date';
        else if (nonEmpty.every((v) => /^(true|false|yes|no)$/i.test(v))) type = 'boolean';
        else {
          const freq = {}; nonEmpty.forEach((v) => freq[v] = (freq[v] || 0) + 1);
          const top = Object.entries(freq).sort((a, b) => b[1] - a[1])[0];
          extra = top ? `top: "${top[0]}" (${top[1]}×)` : '—';
        }
        return { h, type, missing, uniq, extra };
      });
      box.querySelector('#caReport').innerHTML = `<table class="data-table"><thead><tr><th>Column</th><th>Type</th><th>Missing</th><th>Unique</th><th>Stats / Top value</th></tr></thead><tbody>${profiles.map((p) => `<tr><td><strong>${ctx.esc(p.h)}</strong></td><td><span class="badge-pill">${p.type}</span></td><td>${p.missing}</td><td>${p.uniq}</td><td class="mono small">${ctx.esc(p.extra)}</td></tr>`).join('')}</tbody></table>`;
    };

    box.querySelector('#caRun').onclick = analyze;
    box.querySelector('#caFile').onchange = async (e) => { const f = e.target.files?.[0]; if (f) { box.querySelector('#caIn').value = await f.text(); analyze(); } };
    box.querySelector('#caSplitDl').onclick = () => {
      const { headers, rows } = parse(box.querySelector('#caIn').value);
      const ci = +box.querySelector('#caCol').value, d = box.querySelector('#caDelim').value || ' ';
      const newHeaders = [...headers, `${headers[ci]}_part1`, `${headers[ci]}_part2`];
      const out = [newHeaders.join(',')].concat(rows.map((r) => {
        const val = r[ci] || '', idx = val.indexOf(d);
        const p1 = idx >= 0 ? val.slice(0, idx) : val, p2 = idx >= 0 ? val.slice(idx + d.length) : '';
        return [...r, p1, p2].map((s) => `"${String(s).replace(/"/g, '""')}"`).join(',');
      })).join('\n');
      ctx.downloadText(out, 'csv-split.csv', 'text/csv;charset=utf-8');
    };
    if (ctx.droppedFile) ctx.droppedFile.text().then((t) => { box.querySelector('#caIn').value = t; analyze(); }); else analyze();
  };

  // ==================== 11. SQL FORMATTER & MINIFIER ====================
  T['sql-formatter'] = (box, ctx) => {
    const SAMPLE = `select u.id, u.name, count(o.id) as orders, sum(o.total) as spend from users u left join orders o on o.user_id = u.id where u.active = 1 and o.created_at >= '2026-01-01' group by u.id, u.name having count(o.id) > 2 order by spend desc limit 25;`;
    const KW = ['SELECT', 'FROM', 'WHERE', 'LEFT JOIN', 'RIGHT JOIN', 'INNER JOIN', 'FULL JOIN', 'JOIN', 'ON', 'GROUP BY', 'ORDER BY', 'HAVING', 'LIMIT', 'OFFSET', 'UNION ALL', 'UNION', 'VALUES', 'SET', 'INSERT INTO', 'UPDATE', 'DELETE FROM', 'AND', 'OR'];

    const formatSql = (sql, upper = true, indentStr = '  ') => {
      // Mask single-quoted strings so keywords inside literals stay untouched
      const lits = [];
      let s = sql.replace(/'(?:''|[^'])*'/g, (m) => `__LIT_${lits.push(m) - 1}__`);
      s = s.replace(/\s+/g, ' ').trim();
      KW.forEach((kw) => {
        const re = new RegExp(`\\b${kw.replace(/ /g, '\\s+')}\\b`, 'gi');
        const label = upper ? kw : kw.toLowerCase();
        const nl = ['AND', 'OR', 'ON'].includes(kw) ? `\n${indentStr}` : `\n`;
        s = s.replace(re, `${nl}${label}`);
      });
      s = s.replace(/,\s*/g, `,\n${indentStr}`).replace(/^\n+/, '').replace(/\n{2,}/g, '\n');
      return s.replace(/__LIT_(\d+)__/g, (_, i) => lits[+i]);
    };

    const minifySql = (sql) => {
      const lits = [];
      return sql.replace(/'(?:''|[^'])*'/g, (m) => `__LIT_${lits.push(m) - 1}__`)
        .replace(/--[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/\s+/g, ' ').trim()
        .replace(/__LIT_(\d+)__/g, (_, i) => lits[+i]);
    };

    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <button type="button" class="btn btn-sm btn-yellow" id="sqFmt">Format SQL</button>
        <button type="button" class="btn btn-sm" id="sqMin">Minify</button>
        <label class="check-row"><input type="checkbox" id="sqUp" checked>Uppercase keywords</label>
        <select class="select" id="sqInd" style="width:auto"><option value="  ">2 spaces</option><option value="    ">4 spaces</option></select>
        <button type="button" class="btn btn-sm" id="sqCopy">Copy</button>
        <button type="button" class="btn btn-sm" id="sqDl">Download .sql</button>
      </div>
      <div class="studio-grid-2">
        <div class="field-group"><label>Input SQL</label><textarea class="textarea" id="sqIn" rows="10">${SAMPLE}</textarea></div>
        <div class="field-group"><label>Output</label><textarea class="textarea" id="sqOut" rows="10" readonly></textarea></div>
      </div>
    </div>`;

    const doFmt = () => box.querySelector('#sqOut').value = formatSql(box.querySelector('#sqIn').value, box.querySelector('#sqUp').checked, box.querySelector('#sqInd').value);
    box.querySelector('#sqFmt').onclick = doFmt;
    box.querySelector('#sqMin').onclick = () => box.querySelector('#sqOut').value = minifySql(box.querySelector('#sqIn').value);
    box.querySelector('#sqCopy').onclick = () => navigator.clipboard?.writeText(box.querySelector('#sqOut').value).then(() => ctx.toast('Copied SQL'));
    box.querySelector('#sqDl').onclick = () => ctx.downloadText(box.querySelector('#sqOut').value, 'query.sql');
    if (ctx.droppedFile) ctx.droppedFile.text().then((t) => { box.querySelector('#sqIn').value = t; doFmt(); }); else doFmt();
  };

  // ==================== 12. YAML ⇄ JSON CONVERTER ====================
  function toYaml(v, ind = 0) {
    const sp = '  '.repeat(ind);
    if (v === null) return 'null';
    if (typeof v === 'boolean' || typeof v === 'number') return String(v);
    if (typeof v === 'string') return /[:#\n\r"'[\]{}]|^$|\s$/.test(v) || /^(true|false|null|\d+)$/i.test(v) ? JSON.stringify(v) : v;
    if (Array.isArray(v)) return v.length ? v.map((it) => typeof it === 'object' && it !== null ? `${sp}- ${toYaml(it, ind + 1).trimStart()}` : `${sp}- ${toYaml(it, 0)}`).join('\n') : '[]';
    const keys = Object.keys(v);
    if (!keys.length) return '{}';
    return keys.map((k) => {
      const val = v[k];
      return (val && typeof val === 'object') ? `${sp}${k}:\n${toYaml(val, ind + 1)}` : `${sp}${k}: ${toYaml(val, 0)}`;
    }).join('\n');
  }

  function parseScalar(raw) {
    const s = raw.trim();
    if (s === '' || s === 'null' || s === '~') return null;
    if (s === 'true') return true;
    if (s === 'false') return false;
    if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) return s.slice(1, -1);
    if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s);
    if (s.startsWith('[') && s.endsWith(']')) return s.slice(1, -1).split(',').map((x) => parseScalar(x)).filter((x) => x !== null || s.length > 2);
    return s;
  }

  function parseYamlSimple(text) {
    const rawLines = text.split(/\r?\n/).filter((l) => l.trim() && !l.trim().startsWith('#'));
    let idx = 0;
    const parseBlock = (minInd) => {
      if (idx >= rawLines.length) return null;
      const isArr = rawLines[idx].trim().startsWith('- ');
      const out = isArr ? [] : {};
      while (idx < rawLines.length) {
        const line = rawLines[idx];
        const ind = line.match(/^ */)[0].length;
        if (ind < minInd) break;
        const trim = line.trim();
        if (isArr) {
          if (!trim.startsWith('- ')) break;
          const rest = trim.slice(2);
          idx++;
          if (/^[a-zA-Z0-9_-]+:\s*/.test(rest)) {
            const ci = rest.indexOf(':');
            const obj = { [rest.slice(0, ci).trim()]: rest.slice(ci + 1).trim() ? parseScalar(rest.slice(ci + 1)) : parseBlock(ind + 2) };
            while (idx < rawLines.length && rawLines[idx].match(/^ */)[0].length > ind && !rawLines[idx].trim().startsWith('- ')) {
              const sl = rawLines[idx].trim(), sci = sl.indexOf(':');
              idx++;
              obj[sl.slice(0, sci).trim()] = sl.slice(sci + 1).trim() ? parseScalar(sl.slice(sci + 1)) : parseBlock(ind + 4);
            }
            out.push(obj);
          } else out.push(rest ? parseScalar(rest) : parseBlock(ind + 2));
        } else {
          const ci = trim.indexOf(':');
          if (ci < 0) { idx++; continue; }
          const k = trim.slice(0, ci).trim();
          const rest = trim.slice(ci + 1).trim();
          idx++;
          if (rest === '') out[k] = (idx < rawLines.length && rawLines[idx].match(/^ */)[0].length > ind) ? parseBlock(rawLines[idx].match(/^ */)[0].length) : null;
          else out[k] = parseScalar(rest);
        }
      }
      return out;
    };
    return parseBlock(0);
  }

  T['yaml-json'] = (box, ctx) => {
    const SAMPLE = `app: iSmartUtilityKit\nversion: 2\noffline: true\nengines:\n  - pdf-lib\n  - pdf.js\n  - jszip\n  - gifenc\ntheme:\n  light: "#f7f5f0"\n  dark: "#161513"`;
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <button type="button" class="btn btn-sm btn-yellow" id="yjY2J">YAML → JSON</button>
        <button type="button" class="btn btn-sm" id="yjJ2Y">JSON → YAML</button>
        <button type="button" class="btn btn-sm" id="yjFmt">Validate &amp; Format YAML</button>
        <button type="button" class="btn btn-sm" id="yjCopy">Copy output</button>
      </div>
      <div class="studio-grid-2">
        <div class="field-group"><label>YAML</label><textarea class="textarea" id="yjYaml" rows="12">${SAMPLE}</textarea></div>
        <div class="field-group"><label>JSON</label><textarea class="textarea" id="yjJson" rows="12"></textarea></div>
      </div>
      <div class="status-bar"><span id="yjStat">Ready</span></div>
    </div>`;

    const y2j = () => {
      try {
        const obj = parseYamlSimple(box.querySelector('#yjYaml').value);
        box.querySelector('#yjJson').value = JSON.stringify(obj, null, 2);
        box.querySelector('#yjStat').textContent = 'Valid YAML → converted to JSON';
      } catch (e) { box.querySelector('#yjStat').textContent = 'Parse error: ' + e.message; }
    };
    const j2y = () => {
      try {
        const obj = JSON.parse(box.querySelector('#yjJson').value);
        box.querySelector('#yjYaml').value = toYaml(obj);
        box.querySelector('#yjStat').textContent = 'Valid JSON → converted to YAML';
      } catch (e) { box.querySelector('#yjStat').textContent = 'Invalid JSON: ' + e.message; }
    };
    box.querySelector('#yjY2J').onclick = y2j;
    box.querySelector('#yjJ2Y').onclick = j2y;
    box.querySelector('#yjFmt').onclick = () => { y2j(); j2y(); };
    box.querySelector('#yjCopy').onclick = () => navigator.clipboard?.writeText(box.querySelector('#yjJson').value || box.querySelector('#yjYaml').value).then(() => ctx.toast('Copied'));
    if (ctx.droppedFile) ctx.droppedFile.text().then((t) => { box.querySelector('#yjYaml').value = t; y2j(); }); else y2j();
  };

  // ==================== 13. UUID, ULID & NANO ID GENERATOR ====================
  T['id-generator'] = (box, ctx) => {
    const randBytes = (n) => crypto.getRandomValues(new Uint8Array(n));
    const hex = (b) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
    const uuidV4 = () => crypto.randomUUID ? crypto.randomUUID() : (() => {
      const b = randBytes(16); b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
      const h = hex(b); return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`;
    })();
    const uuidV7 = () => {
      const b = randBytes(16), ts = BigInt(Date.now());
      for (let i = 5; i >= 0; i--) b[i] = Number((ts >> BigInt((5 - i) * 8)) & 0xffn);
      b[6] = (b[6] & 0x0f) | 0x70; b[8] = (b[8] & 0x3f) | 0x80;
      const h = hex(b); return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`;
    };
    const ulid = () => {
      const A = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
      let t = Date.now(), s = '';
      for (let i = 0; i < 10; i++) { s = A[t % 32] + s; t = Math.floor(t / 32); }
      const r = randBytes(16); for (let i = 0; i < 16; i++) s += A[r[i] & 31];
      return s;
    };
    const nanoid = (len = 21, alpha = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz-') => {
      const b = randBytes(len); let s = '';
      for (let i = 0; i < len; i++) s += alpha[b[i] % alpha.length];
      return s;
    };

    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <select class="select" id="idKind" style="width:auto">
          <option value="v4">UUID v4 (Random)</option>
          <option value="v7">UUID v7 (Time-ordered RFC 9562)</option>
          <option value="ulid">ULID (26-char sortable)</option>
          <option value="nano">Nano ID (URL-safe)</option>
        </select>
        <input type="number" class="input" id="idCount" min="1" max="100" value="10" style="width:86px">
        <input type="number" class="input" id="idLen" min="6" max="64" value="21" style="width:80px" title="Nano ID length">
        <button type="button" class="btn btn-sm btn-yellow" id="idGen">Generate</button>
        <button type="button" class="btn btn-sm" id="idCopy">Copy all</button>
        <button type="button" class="btn btn-sm" id="idJson">Download JSON</button>
      </div>
      <textarea class="textarea" id="idOut" rows="12" readonly></textarea>
      <div class="small muted">Generated with <code>crypto.getRandomValues</code> strictly inside this tab.</div>
    </div>`;

    let list = [];
    const run = () => {
      const k = box.querySelector('#idKind').value;
      const n = Math.min(100, Math.max(1, +box.querySelector('#idCount').value || 10));
      const l = Math.min(64, Math.max(6, +box.querySelector('#idLen').value || 21));
      list = Array.from({ length: n }, () => k === 'v4' ? uuidV4() : k === 'v7' ? uuidV7() : k === 'ulid' ? ulid() : nanoid(l));
      box.querySelector('#idOut').value = list.join('\n');
    };
    box.querySelector('#idGen').onclick = run;
    box.querySelector('#idKind').onchange = run;
    box.querySelector('#idCopy').onclick = () => navigator.clipboard?.writeText(list.join('\n')).then(() => ctx.toast(`Copied ${list.length} IDs`));
    box.querySelector('#idJson').onclick = () => ctx.downloadText(JSON.stringify(list, null, 2), 'ids.json', 'application/json');
    run();
  };

  // ==================== 14. TEXT ANALYZER & ENTITY EXTRACTOR ====================
  T['text-extractor'] = (box, ctx) => {
    const SAMPLE = `Launch note from @paperkit #localfirst #privacy\nRead docs at https://paperkit.local/docs or email team@paperkit.local and support@example.org.\nServer check: 192.168.1.42 and 10.0.0.7 responded in 12ms. Budget: $1,250.50 and ₹8400.`;
    box.innerHTML = `<div class="studio-card">
      <textarea class="textarea" id="teIn" rows="6">${SAMPLE}</textarea>
      <div class="status-bar" id="teStats"></div>
      <div class="toolbar" id="teTabs">
        ${[['urls', 'URLs'], ['emails', 'Emails'], ['tags', '#Hashtags'], ['mentions', '@Mentions'], ['ips', 'IPv4'], ['nums', 'Numbers/Prices']].map(([k, l], i) => `<button type="button" class="btn btn-sm${i === 0 ? ' btn-dark' : ''}" data-k="${k}">${l}</button>`).join('')}
        <button type="button" class="btn btn-sm btn-yellow" id="teCopy" style="margin-left:auto">Copy extracted</button>
      </div>
      <textarea class="textarea" id="teOut" rows="8" readonly></textarea>
    </div>`;

    let kind = 'urls';
    const extract = () => {
      const s = box.querySelector('#teIn').value;
      const words = s.trim() ? s.trim().split(/\s+/).length : 0;
      const chars = s.length, noSp = s.replace(/\s/g, '').length;
      const sents = (s.match(/[.!?]+(?:\s|$)/g) || []).length || (words ? 1 : 0);
      const paras = s.split(/\n\s*\n/).filter((p) => p.trim()).length;
      const readMin = Math.max(1, Math.ceil(words / 225)), speakMin = Math.max(1, Math.ceil(words / 140));
      box.querySelector('#teStats').innerHTML = `<span><strong>${words}</strong> words · ${chars} chars (${noSp} no-space) · ${sents} sentences · ${paras} paragraphs</span><span>Read ~${readMin}m · Speak ~${speakMin}m</span>`;

      const MAP = {
        urls: /https?:\/\/[^\s<>")']+/gi,
        emails: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
        tags: /#[a-zA-Z0-9_]+/g,
        mentions: /@[a-zA-Z0-9_]+/g,
        ips: /\b(?:\d{1,3}\.){3}\d{1,3}\b/g,
        nums: /[$₹€£]?\d[\d,]*(?:\.\d+)?/g
      };
      const matches = [...new Set((s.match(MAP[kind]) || []))];
      box.querySelector('#teOut').value = matches.length ? matches.join('\n') : `(No ${kind} found)`;
    };

    box.querySelector('#teIn').oninput = extract;
    box.querySelectorAll('[data-k]').forEach((b) => b.onclick = () => {
      kind = b.dataset.k;
      box.querySelectorAll('[data-k]').forEach((x) => x.classList.toggle('btn-dark', x === b));
      extract();
    });
    box.querySelector('#teCopy').onclick = () => navigator.clipboard?.writeText(box.querySelector('#teOut').value).then(() => ctx.toast('Copied'));
    if (ctx.droppedFile) ctx.droppedFile.text().then((t) => { box.querySelector('#teIn').value = t; extract(); }); else extract();
  };

  // ==================== 15. LATEX MATH & DOC PREVIEWER ====================
  T['latex-math'] = (box, ctx) => {
    const SAMPLE = `\\section{Quadratic Formula & Series}\nFor any quadratic equation $ax^2 + bx + c = 0$, the roots are given by:\n\n$$x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$$\n\n\\subsection{Euler's Identity}\n$$e^{i\\pi} + 1 = 0$$\n\n\\subsection{Gaussian Sum}\n$$\\sum_{k=1}^{n} k = \\frac{n(n+1)}{2} \\quad \\Rightarrow \\quad \\alpha, \\beta, \\gamma, \\infty, \\le, \\ge, \\neq$$`;
    const renderMathExpr = (tex) => {
      let s = ctx.esc(tex.trim());
      const GREEK = { alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', theta: 'θ', lambda: 'λ', mu: 'μ', pi: 'π', sigma: 'σ', omega: 'ω', Omega: 'Ω', Delta: 'Δ', Sigma: 'Σ', pm: '±', times: '×', div: '÷', cdot: '·', infty: '∞', le: '≤', ge: '≥', neq: '≠', approx: '≈', Rightarrow: '⇒', rightarrow: '→', sum: '∑', int: '∫', prod: '∏', partial: '∂', quad: '&emsp;' };
      // Simple nested frac / sqrt passes
      for (let k = 0; k < 3; k++) {
        s = s.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '<span style="display:inline-flex;flex-direction:column;align-items:center;vertical-align:middle;margin:0 3px;line-height:1.1"><span style="border-bottom:1px solid currentColor;padding:0 4px">$1</span><span style="padding:0 4px">$2</span></span>');
        s = s.replace(/\\sqrt\{([^{}]+)\}/g, '√<span style="border-top:1px solid currentColor;padding:0 2px">$1</span>');
      }
      s = s.replace(/\^\{([^{}]+)\}/g, '<sup>$1</sup>').replace(/\^([a-zA-Z0-9])/g, '<sup>$1</sup>');
      s = s.replace(/_\{([^{}]+)\}/g, '<sub>$1</sub>').replace(/_([a-zA-Z0-9])/g, '<sub>$1</sub>');
      s = s.replace(/\\([a-zA-Z]+)/g, (_, n) => GREEK[n] || n);
      return s;
    };
    const renderDoc = (src) => {
      const blocks = [];
      let s = src.replace(/\$\$([\s\S]*?)\$\$/g, (_, m) => `@@BLK_${blocks.push(`<div style="text-align:center;font-size:19px;font-family:Georgia,serif;padding:12px 0;margin:8px 0;background:var(--surface-2);border-radius:8px">${renderMathExpr(m)}</div>`) - 1}@@`);
      s = s.replace(/\$([^$\n]+)\$/g, (_, m) => `@@BLK_${blocks.push(`<span style="font-family:Georgia,serif;font-style:italic">${renderMathExpr(m)}</span>`) - 1}@@`);
      s = ctx.esc(s);
      s = s.replace(/\\section\{([^}]+)\}/g, '<h2>$1</h2>').replace(/\\subsection\{([^}]+)\}/g, '<h3>$1</h3>');
      s = s.replace(/\\textbf\{([^}]+)\}/g, '<strong>$1</strong>').replace(/\\textit\{([^}]+)\}/g, '<em>$1</em>');
      s = s.replace(/\n{2,}/g, '<br><br>');
      return s.replace(/@@BLK_(\d+)@@/g, (_, i) => blocks[+i]);
    };

    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <button type="button" class="btn btn-sm btn-yellow" id="lxPrint">Print / Save PDF</button>
        <button type="button" class="btn btn-sm" id="lxDl">Download .tex</button>
        <span class="small muted">Lightweight built-in offline math renderer (excludes 30+ MB TeX Live WASM).</span>
      </div>
      <div class="studio-grid-2">
        <textarea class="textarea" id="lxIn" rows="16">${SAMPLE}</textarea>
        <div class="md-preview" id="lxOut" style="font-family:Georgia,serif;line-height:1.65"></div>
      </div>
    </div>`;

    const draw = () => box.querySelector('#lxOut').innerHTML = renderDoc(box.querySelector('#lxIn').value);
    box.querySelector('#lxIn').oninput = draw;
    box.querySelector('#lxPrint').onclick = () => window.print();
    box.querySelector('#lxDl').onclick = () => ctx.downloadText(box.querySelector('#lxIn').value, 'document.tex');
    if (ctx.droppedFile) ctx.droppedFile.text().then((t) => { box.querySelector('#lxIn').value = t; draw(); }); else draw();
  };

  // ==================== 16. BORDER RADIUS, TYPE SCALE & FONT PAIRING ====================
  T['css-type-studio'] = (box, ctx) => {
    box.innerHTML = `<div class="studio-card">
      <div class="tabs" id="ctTabs">
        <button type="button" class="tab-btn active" data-t="radius">Border Radius</button>
        <button type="button" class="tab-btn" data-t="scale">Type Scale</button>
        <button type="button" class="tab-btn" data-t="fonts">Font Pairing</button>
      </div>
      <div id="ctBody"></div>
    </div>`;

    const body = box.querySelector('#ctBody');
    const drawRadius = () => {
      body.innerHTML = `<div class="studio-grid-2">
        <div style="display:flex;flex-direction:column;gap:10px">
          ${[['tl', 'Top Left', 24], ['tr', 'Top Right', 8], ['br', 'Bottom Right', 28], ['bl', 'Bottom Left', 12]].map(([id, l, v]) => `<div class="field-group"><label>${l}</label><div class="slider-row"><input type="range" id="br_${id}" min="0" max="120" value="${v}"><span class="slider-val" id="brv_${id}">${v}px</span></div></div>`).join('')}
          <pre class="code-out" id="brCss"></pre>
          <button type="button" class="btn btn-sm btn-yellow" id="brCopy" style="align-self:flex-start">Copy CSS</button>
        </div>
        <div class="preview-box"><div id="brBox" style="width:180px;height:180px;background:linear-gradient(135deg,var(--yellow),var(--coral));border:2px solid var(--ink)"></div></div>
      </div>`;
      const upd = () => {
        const vals = ['tl', 'tr', 'br', 'bl'].map((k) => { const v = +body.querySelector(`#br_${k}`).value; body.querySelector(`#brv_${k}`).textContent = `${v}px`; return `${v}px`; }).join(' ');
        body.querySelector('#brBox').style.borderRadius = vals;
        body.querySelector('#brCss').textContent = `border-radius: ${vals};`;
      };
      ['tl', 'tr', 'br', 'bl'].forEach((k) => body.querySelector(`#br_${k}`).oninput = upd);
      body.querySelector('#brCopy').onclick = () => navigator.clipboard?.writeText(body.querySelector('#brCss').textContent).then(() => ctx.toast('Copied CSS'));
      upd();
    };

    const drawScale = () => {
      body.innerHTML = `<div class="toolbar">
        <div class="field-group"><label>Base (px)</label><input type="number" id="tsBase" class="input" value="16" min="10" max="24" style="width:84px"></div>
        <div class="field-group"><label>Ratio</label><select class="select" id="tsRatio" style="width:auto"><option value="1.125">1.125 Major Second</option><option value="1.2">1.200 Minor Third</option><option value="1.25" selected>1.250 Major Third</option><option value="1.333">1.333 Perfect Fourth</option><option value="1.618">1.618 Golden Ratio</option></select></div>
        <button type="button" class="btn btn-sm btn-yellow" id="tsCopy">Copy CSS variables</button>
      </div><div id="tsList" class="ws-list" style="margin-top:12px"></div><pre class="code-out" id="tsCss" style="margin-top:12px"></pre>`;
      const upd = () => {
        const base = +body.querySelector('#tsBase').value || 16, r = +body.querySelector('#tsRatio').value;
        const steps = [[-1, 'xs'], [0, 'base'], [1, 'lg'], [2, 'xl'], [3, '2xl'], [4, '3xl'], [5, '4xl']].reverse();
        const rows = steps.map(([p, name]) => ({ name, px: (base * Math.pow(r, p)).toFixed(1) }));
        body.querySelector('#tsList').innerHTML = rows.map((x) => `<div class="ws-row"><span class="mono small" style="min-width:60px">${x.name} (${x.px}px)</span><span style="font-size:${Math.min(48, +x.px)}px;font-weight:800;line-height:1.15">iSmartUtilityKit Type</span></div>`).join('');
        body.querySelector('#tsCss').textContent = `:root {\n${rows.map((x) => `  --text-${x.name}: ${(x.px / 16).toFixed(3)}rem; /* ${x.px}px */`).join('\n')}\n}`;
      };
      body.querySelector('#tsBase').oninput = upd; body.querySelector('#tsRatio').onchange = upd;
      body.querySelector('#tsCopy').onclick = () => navigator.clipboard?.writeText(body.querySelector('#tsCss').textContent).then(() => ctx.toast('Copied CSS variables'));
      upd();
    };

    const drawFonts = () => {
      const PAIRS = [
        { name: 'Editorial Paper', h: 'Georgia, serif', b: 'system-ui, -apple-system, sans-serif' },
        { name: 'Swiss Grotesk', h: 'system-ui, -apple-system, sans-serif', b: 'system-ui, -apple-system, sans-serif' },
        { name: 'Technical Mono', h: 'ui-monospace, SFMono-Regular, monospace', b: 'system-ui, -apple-system, sans-serif' },
        { name: 'Classic Book', h: '"Palatino Linotype", Georgia, serif', b: 'Georgia, serif' }
      ];
      body.innerHTML = `<div class="showcase-tools">${PAIRS.map((p) => `<div class="card" style="padding:16px;display:flex;flex-direction:column;gap:8px"><span class="badge-pill badge-yellow" style="align-self:flex-start">${p.name}</span><div style="font-family:${p.h};font-size:24px;font-weight:800;line-height:1.15">Crafted locally, never uploaded.</div><p style="margin:0;font-family:${p.b};font-size:14px;color:var(--ink-2)">Warm typography pairs readable body copy with confident display headlines using offline system fonts.</p><code class="small muted">Heading: ${p.h}</code></div>`).join('')}</div>`;
    };

    box.querySelectorAll('#ctTabs .tab-btn').forEach((b) => b.onclick = () => {
      box.querySelectorAll('#ctTabs .tab-btn').forEach((x) => x.classList.toggle('active', x === b));
      if (b.dataset.t === 'radius') drawRadius(); else if (b.dataset.t === 'scale') drawScale(); else drawFonts();
    });
    drawRadius();
  };
})();
