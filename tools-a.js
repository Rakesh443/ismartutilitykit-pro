/* iSmartUtilityKit Tools A — Images (4), PDF (4), Data (3), Developer (4), Text (2) = 17 working client-side studios */
(() => {
  'use strict';
  const T = (window.PK_TOOLS = window.PK_TOOLS || {});

  function loadImgFromBlob(blob) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); res(img); };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Could not decode image')); };
      img.src = url;
    });
  }

  function makeSampleImageBlob(w = 960, h = 600, label = 'iSmartUtilityKit Sample') {
    return new Promise((res) => {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const g = c.getContext('2d');
      const gr = g.createLinearGradient(0, 0, w, h);
      gr.addColorStop(0, '#f6dc84'); gr.addColorStop(0.5, '#aee3c6'); gr.addColorStop(1, '#a9b5ef');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = '#2a2723';
      g.beginPath(); g.arc(w * 0.25, h * 0.35, 110, 0, Math.PI * 2); g.globalAlpha = 0.14; g.fill();
      g.beginPath(); g.arc(w * 0.78, h * 0.68, 150, 0, Math.PI * 2); g.fill();
      g.globalAlpha = 1;
      g.font = '900 58px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(label, w / 2, h / 2);
      g.font = '600 24px ui-monospace, monospace'; g.fillText(`${w}×${h} canvas sample`, w / 2, h / 2 + 52);
      c.toBlob((b) => res(b), 'image/png');
    });
  }

  function parsePageRanges(spec, total) {
    const clean = String(spec || '').trim().toLowerCase();
    if (!clean || clean === 'all') return Array.from({ length: total }, (_, i) => i);
    const set = new Set();
    clean.split(',').forEach((part) => {
      const p = part.trim();
      if (p === 'odd') { for (let i = 0; i < total; i += 2) set.add(i); }
      else if (p === 'even') { for (let i = 1; i < total; i += 2) set.add(i); }
      else if (p.includes('-')) {
        const [aStr, bStr] = p.split('-');
        const a = Math.max(1, parseInt(aStr, 10) || 1);
        const b = Math.min(total, parseInt(bStr, 10) || total);
        for (let i = a; i <= b; i++) set.add(i - 1);
      } else {
        const n = parseInt(p, 10);
        if (n >= 1 && n <= total) set.add(n - 1);
      }
    });
    return [...set].sort((a, b) => a - b);
  }

  function parseCsv(text, delim = '') {
    const raw = String(text || '').replace(/\r/g, '').trim();
    if (!raw) return { delim: ',', headers: [], rows: [] };
    if (!delim) {
      const first = raw.split('\n')[0] || '';
      const counts = [',', ';', '\t'].map((d) => ({ d, n: first.split(d).length - 1 }));
      counts.sort((a, b) => b.n - a.n);
      delim = counts[0].n > 0 ? counts[0].d : ',';
    }
    const rows = [];
    let cur = [], field = '', inQ = false;
    for (let i = 0; i < raw.length; i++) {
      const ch = raw[i], next = raw[i + 1];
      if (inQ) {
        if (ch === '"' && next === '"') { field += '"'; i++; }
        else if (ch === '"') inQ = false;
        else field += ch;
      } else {
        if (ch === '"') inQ = true;
        else if (ch === delim) { cur.push(field); field = ''; }
        else if (ch === '\n') { cur.push(field); rows.push(cur); cur = []; field = ''; }
        else field += ch;
      }
    }
    cur.push(field); rows.push(cur);
    const headers = rows.shift() || [];
    return { delim, headers, rows };
  }

  function toCsv(headers, rows, delim = ',') {
    const escCell = (v) => {
      const s = String(v ?? '');
      return (s.includes(delim) || s.includes('"') || s.includes('\n')) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    return [headers, ...rows].map((r) => r.map(escCell).join(delim)).join('\n');
  }

  function jsonToYaml(val, indent = 0) {
    const sp = '  '.repeat(indent);
    if (val === null || val === undefined) return 'null';
    if (typeof val === 'number' || typeof val === 'boolean') return String(val);
    if (typeof val === 'string') return (/[:\n#]|^\s|\s$/.test(val) || val === '') ? JSON.stringify(val) : val;
    if (Array.isArray(val)) {
      if (!val.length) return '[]';
      return val.map((item) => {
        if (typeof item === 'object' && item !== null) {
          const inner = jsonToYaml(item, indent + 1).trimStart();
          return `${sp}- ${inner}`;
        }
        return `${sp}- ${jsonToYaml(item, 0)}`;
      }).join('\n');
    }
    const keys = Object.keys(val);
    if (!keys.length) return '{}';
    return keys.map((k) => {
      const v = val[k];
      if (typeof v === 'object' && v !== null) return `${sp}${k}:\n${jsonToYaml(v, indent + 1)}`;
      return `${sp}${k}: ${jsonToYaml(v, 0)}`;
    }).join('\n');
  }

  function sortKeysDeep(v) {
    if (Array.isArray(v)) return v.map(sortKeysDeep);
    if (v && typeof v === 'object') {
      return Object.keys(v).sort().reduce((acc, k) => { acc[k] = sortKeysDeep(v[k]); return acc; }, {});
    }
    return v;
  }

  // ==================== 1. IMAGE COMPRESSOR & CONVERTER ====================
  T['image-compressor'] = (el, ctx) => {
    let srcBlob = null, srcImg = null, srcName = 'sample.png', outBlob = null;
    el.innerHTML = `
      <div class="studio-card">
        <div class="toolbar">
          <label class="btn btn-yellow">Choose Image<input type="file" accept="image/*" id="icFile" class="sr-only"></label>
          <button class="btn" id="icSample">Use Sample Image</button>
          <select class="select" id="icFmt" style="width:auto">
            <option value="image/webp">WebP</option>
            <option value="image/jpeg">JPEG</option>
            <option value="image/png">PNG</option>
          </select>
          <select class="select" id="icMax" style="width:auto">
            <option value="0">Original size</option>
            <option value="800">Max 800px</option>
            <option value="1280" selected>Max 1280px</option>
            <option value="1920">Max 1920px</option>
          </select>
        </div>
        <div class="slider-row">
          <label class="small" style="min-width:60px;font-weight:700">Quality</label>
          <input type="range" id="icQ" min="1" max="100" value="78">
          <span class="slider-val" id="icQVal">78%</span>
        </div>
        <div class="preview-box"><canvas id="icCanvas"></canvas><div id="icStats" class="small mono muted">Load an image or sample to compress.</div></div>
        <div class="toolbar"><button class="btn btn-accent" id="icDl">Download Converted Image</button></div>
      </div>`;
    const run = async () => {
      if (!srcImg) return;
      const maxD = Number(el.querySelector('#icMax').value);
      const q = Number(el.querySelector('#icQ').value) / 100;
      const mime = el.querySelector('#icFmt').value;
      el.querySelector('#icQVal').textContent = `${Math.round(q * 100)}%`;
      let w = srcImg.naturalWidth, h = srcImg.naturalHeight;
      if (maxD > 0 && Math.max(w, h) > maxD) {
        const s = maxD / Math.max(w, h); w = Math.round(w * s); h = Math.round(h * s);
      }
      const c = el.querySelector('#icCanvas'); c.width = w; c.height = h;
      const g = c.getContext('2d'); g.clearRect(0, 0, w, h); g.drawImage(srcImg, 0, 0, w, h);
      outBlob = await new Promise((r) => c.toBlob(r, mime, q));
      const pct = srcBlob ? Math.round((1 - outBlob.size / srcBlob.size) * 100) : 0;
      el.querySelector('#icStats').textContent = `${w}×${h} · Before: ${ctx.fmtBytes(srcBlob.size)} → After: ${ctx.fmtBytes(outBlob.size)} (${pct >= 0 ? '-' + pct : '+' + Math.abs(pct)}%)`;
    };
    const loadFile = async (f) => {
      if (!f) return;
      srcBlob = f; srcName = f.name || 'image.png';
      srcImg = await loadImgFromBlob(f);
      run();
    };
    el.querySelector('#icFile').onchange = (e) => loadFile(e.target.files[0]);
    el.querySelector('#icSample').onclick = async () => loadFile(new File([await makeSampleImageBlob()], 'paperkit-sample.png', { type: 'image/png' }));
    ['icFmt', 'icMax', 'icQ'].forEach((id) => el.querySelector('#' + id).oninput = run);
    el.querySelector('#icDl').onclick = () => {
      if (!outBlob) return ctx.toast('Load an image first');
      const ext = el.querySelector('#icFmt').value.split('/')[1].replace('jpeg', 'jpg');
      ctx.downloadBlob(outBlob, `${srcName.replace(/\.[^.]+$/, '')}-compressed.${ext}`);
    };
    if (ctx.droppedFile) loadFile(ctx.droppedFile); else el.querySelector('#icSample').click();
  };

  // ==================== 2. PHOTO EDITOR ====================
  T['photo-editor'] = (el, ctx) => {
    let img = null, rot = 0, flipX = 1, flipY = 1;
    const undoStack = [], redoStack = [];
    const PRESETS = {
      Warm: { peBr: 106, peCt: 108, peSa: 118, peBl: 0, peGr: 0, peSp: 22 },
      'B&W': { peBr: 104, peCt: 128, peSa: 0, peBl: 0, peGr: 100, peSp: 0 },
      Matte: { peBr: 108, peCt: 86, peSa: 88, peBl: 0, peGr: 0, peSp: 10 },
      Vintage: { peBr: 98, peCt: 95, peSa: 78, peBl: 0, peGr: 10, peSp: 42 },
      Vivid: { peBr: 104, peCt: 118, peSa: 148, peBl: 0, peGr: 0, peSp: 0 }
    };
    const snap = () => ({ peBr: el.querySelector('#peBr').value, peCt: el.querySelector('#peCt').value, peSa: el.querySelector('#peSa').value, peBl: el.querySelector('#peBl').value, peGr: el.querySelector('#peGr').value, peSp: el.querySelector('#peSp').value, rot, flipX, flipY });
    const applySnap = (s) => {
      ['peBr','peCt','peSa','peBl','peGr','peSp'].forEach((id) => { el.querySelector('#'+id).value = s[id]; });
      rot = s.rot; flipX = s.flipX; flipY = s.flipY; draw();
    };
    const pushUndo = () => { undoStack.push(snap()); if (undoStack.length > 25) undoStack.shift(); redoStack.length = 0; };

    el.innerHTML = `
      <div class="studio-card">
        <div class="toolbar">
          <label class="btn btn-yellow">Open Photo<input type="file" accept="image/*" id="peFile" class="sr-only"></label>
          <button class="btn btn-sm" id="peSample">Sample</button>
          <button class="btn btn-sm" id="peUndo">↩ Undo</button>
          <button class="btn btn-sm" id="peRedo">↪ Redo</button>
          <button class="btn btn-sm" id="peRot">Rotate 90°</button>
          <button class="btn btn-sm" id="peFlipH">Flip H</button>
          <button class="btn btn-sm" id="peFlipV">Flip V</button>
          <button class="btn btn-sm" id="peReset">Reset</button>
          <button class="btn btn-sm" id="peToWm">Send to Watermark →</button>
          <button class="btn btn-accent" id="peDl">Export PNG</button>
        </div>
        <div class="toolbar" style="gap:6px"><span class="small muted">Presets:</span>${Object.keys(PRESETS).map((k) => `<button type="button" class="btn btn-sm" data-pr="${k}">${k}</button>`).join('')}</div>
        <div class="studio-grid-2">
          <div class="preview-box" style="flex-direction:column;gap:8px">
            <div class="ba-wrap">
              <canvas id="peOrig"></canvas>
              <div class="ba-after" id="peAfterClip"><canvas id="peCanvas"></canvas></div>
              <div class="ba-divider" id="peDiv"></div>
            </div>
            <div class="slider-row" style="width:100%;max-width:340px"><span class="small">Before</span><input type="range" id="peSplit" min="0" max="100" value="100"><span class="small">After</span></div>
          </div>
          <div style="display:flex;flex-direction:column;gap:10px">
            ${[['peBr','Brightness',0,200,100,'%'],['peCt','Contrast',0,200,100,'%'],['peSa','Saturation',0,200,100,'%'],['peBl','Blur',0,12,0,'px'],['peGr','Grayscale',0,100,0,'%'],['peSp','Sepia',0,100,0,'%']].map(([id,l,mn,mx,v,u]) =>
              `<div class="slider-row"><label class="small" style="min-width:78px;font-weight:700">${l}</label><input type="range" id="${id}" min="${mn}" max="${mx}" value="${v}"><span class="slider-val" id="${id}V">${v}${u}</span></div>`
            ).join('')}
          </div>
        </div>
      </div>`;
    const updateSplit = () => {
      const pct = +el.querySelector('#peSplit').value;
      el.querySelector('#peAfterClip').style.clipPath = `inset(0 ${100 - pct}% 0 0)`;
      el.querySelector('#peDiv').style.left = `${pct}%`;
      el.querySelector('#peDiv').style.display = (pct > 0 && pct < 100) ? 'block' : 'none';
    };
    const draw = () => {
      if (!img) return;
      const g = (id) => el.querySelector('#' + id).value;
      [['peBr','%'],['peCt','%'],['peSa','%'],['peBl','px'],['peGr','%'],['peSp','%']].forEach(([id,u]) => el.querySelector(`#${id}V`).textContent = `${g(id)}${u}`);
      const swap = (rot % 180) !== 0;
      const w = img.naturalWidth, h = img.naturalHeight;
      const cw = swap ? h : w, ch = swap ? w : h;
      const drawOne = (cv, filtered) => {
        cv.width = cw; cv.height = ch;
        const cx = cv.getContext('2d'); cx.clearRect(0, 0, cw, ch);
        cx.filter = filtered ? `brightness(${g('peBr')}%) contrast(${g('peCt')}%) saturate(${g('peSa')}%) blur(${g('peBl')}px) grayscale(${g('peGr')}%) sepia(${g('peSp')}%)` : 'none';
        cx.translate(cw / 2, ch / 2); cx.rotate((rot * Math.PI) / 180); cx.scale(flipX, flipY); cx.drawImage(img, -w / 2, -h / 2);
      };
      drawOne(el.querySelector('#peOrig'), false);
      drawOne(el.querySelector('#peCanvas'), true);
      updateSplit();
    };
    const load = async (f) => { img = await loadImgFromBlob(f); rot = 0; flipX = 1; flipY = 1; undoStack.length = 0; redoStack.length = 0; draw(); };
    el.querySelector('#peFile').onchange = (e) => e.target.files[0] && load(e.target.files[0]);
    el.querySelector('#peSample').onclick = async () => load(await makeSampleImageBlob(800, 500, 'Photo Studio'));
    el.querySelector('#peUndo').onclick = () => { if (!undoStack.length) return ctx.toast('Nothing to undo'); redoStack.push(snap()); applySnap(undoStack.pop()); };
    el.querySelector('#peRedo').onclick = () => { if (!redoStack.length) return ctx.toast('Nothing to redo'); undoStack.push(snap()); applySnap(redoStack.pop()); };
    el.querySelector('#peRot').onclick = () => { pushUndo(); rot = (rot + 90) % 360; draw(); };
    el.querySelector('#peFlipH').onclick = () => { pushUndo(); flipX *= -1; draw(); };
    el.querySelector('#peFlipV').onclick = () => { pushUndo(); flipY *= -1; draw(); };
    el.querySelector('#peReset').onclick = () => {
      pushUndo();
      [['peBr',100],['peCt',100],['peSa',100],['peBl',0],['peGr',0],['peSp',0]].forEach(([id,v]) => el.querySelector('#'+id).value = v);
      rot = 0; flipX = 1; flipY = 1; el.querySelector('#peSplit').value = 100; draw();
    };
    el.querySelectorAll('[data-pr]').forEach((b) => b.onclick = () => {
      pushUndo(); const p = PRESETS[b.dataset.pr];
      Object.entries(p).forEach(([id, v]) => el.querySelector('#'+id).value = v);
      el.querySelector('#peSplit').value = 50; draw(); ctx.toast(`Applied ${b.dataset.pr} preset`);
    });
    ['peBr','peCt','peSa','peBl','peGr','peSp'].forEach((id) => {
      const inp = el.querySelector('#'+id);
      inp.addEventListener('pointerdown', pushUndo);
      inp.oninput = draw;
    });
    el.querySelector('#peSplit').oninput = updateSplit;
    el.querySelector('#peToWm').onclick = () => el.querySelector('#peCanvas').toBlob((b) => { if (b) ctx.sendTo('image-watermark', null, 'Open Watermark Studio (export first to keep edits)'); }, 'image/png');
    el.querySelector('#peDl').onclick = () => el.querySelector('#peCanvas').toBlob((b) => b && ctx.downloadBlob(b, 'edited-photo.png'), 'image/png');
    if (ctx.droppedFile) load(ctx.droppedFile); else el.querySelector('#peSample').click();
  };

  // ==================== 3. IMAGE RESIZER ====================
  T['image-resizer'] = (el, ctx) => {
    let img = null, ratio = 1;
    el.innerHTML = `
      <div class="studio-card">
        <div class="toolbar">
          <label class="btn btn-yellow">Choose Image<input type="file" accept="image/*" id="irFile" class="sr-only"></label>
          <button class="btn" id="irSample">Sample</button>
          <button class="btn btn-sm" data-s="0.25">25%</button>
          <button class="btn btn-sm" data-s="0.5">50%</button>
          <button class="btn btn-sm" data-s="0.75">75%</button>
          <button class="btn btn-sm" data-s="2">200%</button>
        </div>
        <div class="toolbar">
          <label class="small">Width <input type="number" class="input" id="irW" style="width:100px" value="800"></label>
          <label class="small">Height <input type="number" class="input" id="irH" style="width:100px" value="500"></label>
          <label class="check-row"><input type="checkbox" id="irLock" checked>Lock ratio</label>
          <button class="btn btn-accent" id="irDl">Download Resized PNG</button>
        </div>
        <div class="preview-box"><canvas id="irC"></canvas></div>
      </div>`;
    const render = () => {
      if (!img) return;
      const w = Math.max(1, Number(el.querySelector('#irW').value) || 1);
      const h = Math.max(1, Number(el.querySelector('#irH').value) || 1);
      const c = el.querySelector('#irC'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
    };
    const load = async (f) => {
      img = await loadImgFromBlob(f); ratio = img.naturalWidth / img.naturalHeight;
      el.querySelector('#irW').value = img.naturalWidth; el.querySelector('#irH').value = img.naturalHeight; render();
    };
    el.querySelector('#irFile').onchange = (e) => e.target.files[0] && load(e.target.files[0]);
    el.querySelector('#irSample').onclick = async () => load(await makeSampleImageBlob());
    el.querySelector('#irW').oninput = () => { if (el.querySelector('#irLock').checked && img) el.querySelector('#irH').value = Math.round(Number(el.querySelector('#irW').value) / ratio); render(); };
    el.querySelector('#irH').oninput = () => { if (el.querySelector('#irLock').checked && img) el.querySelector('#irW').value = Math.round(Number(el.querySelector('#irH').value) * ratio); render(); };
    el.querySelectorAll('[data-s]').forEach((b) => b.onclick = () => {
      if (!img) return;
      const s = Number(b.dataset.s);
      el.querySelector('#irW').value = Math.round(img.naturalWidth * s);
      el.querySelector('#irH').value = Math.round(img.naturalHeight * s); render();
    });
    el.querySelector('#irDl').onclick = () => el.querySelector('#irC').toBlob((b) => b && ctx.downloadBlob(b, `resized-${el.querySelector('#irW').value}x${el.querySelector('#irH').value}.png`));
    if (ctx.droppedFile) load(ctx.droppedFile); else el.querySelector('#irSample').click();
  };

  // ==================== 4. SVG TO PNG ====================
  T['svg-to-png'] = (el, ctx) => {
    const sampleSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240"><rect x="12" y="12" width="216" height="216" rx="44" fill="#2a2723"/><rect x="34" y="34" width="76" height="76" rx="18" fill="#f3b1a8"/><rect x="130" y="34" width="76" height="76" rx="18" fill="#f6dc84"/><rect x="34" y="130" width="76" height="76" rx="18" fill="#aee3c6"/><rect x="130" y="130" width="76" height="76" rx="18" fill="#a9b5ef"/></svg>`;
    el.innerHTML = `
      <div class="studio-card">
        <div class="toolbar">
          <label class="btn btn-yellow">Upload SVG<input type="file" accept=".svg,image/svg+xml" id="svgF" class="sr-only"></label>
          <select class="select" id="svgScale" style="width:auto"><option value="1">1× scale</option><option value="2" selected>2× scale</option><option value="4">4× scale</option></select>
          <label class="check-row"><input type="checkbox" id="svgTrans" checked>Transparent bg</label>
          <input type="color" id="svgBg" value="#f7f5f0">
          <button class="btn btn-accent" id="svgDl">Export PNG</button>
        </div>
        <div class="studio-grid-2">
          <textarea class="textarea" id="svgIn" rows="10">${ctx.esc(sampleSvg)}</textarea>
          <div class="preview-box"><canvas id="svgOut"></canvas><div id="svgMeta" class="small mono muted"></div></div>
        </div>
      </div>`;
    const sanitizeSvg = (s) => s.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/\son[a-z]+\s*=\s*(['"]).*?\1/gi, '');
    const render = async () => {
      try {
        const clean = sanitizeSvg(el.querySelector('#svgIn').value.trim());
        const blob = new Blob([clean], { type: 'image/svg+xml;charset=utf-8' });
        const img = await loadImgFromBlob(blob);
        const scale = Number(el.querySelector('#svgScale').value) || 2;
        const w = (img.naturalWidth || 240) * scale, h = (img.naturalHeight || 240) * scale;
        const c = el.querySelector('#svgOut'); c.width = w; c.height = h;
        const g = c.getContext('2d'); g.clearRect(0, 0, w, h);
        if (!el.querySelector('#svgTrans').checked) { g.fillStyle = el.querySelector('#svgBg').value; g.fillRect(0, 0, w, h); }
        g.drawImage(img, 0, 0, w, h);
        el.querySelector('#svgMeta').textContent = `${w}×${h} px (scripts stripped)`;
      } catch { el.querySelector('#svgMeta').textContent = 'Invalid SVG markup'; }
    };
    el.querySelector('#svgF').onchange = async (e) => { if (e.target.files[0]) { el.querySelector('#svgIn').value = await e.target.files[0].text(); render(); } };
    ['svgIn', 'svgScale', 'svgTrans', 'svgBg'].forEach((id) => el.querySelector('#' + id).oninput = render);
    el.querySelector('#svgDl').onclick = () => el.querySelector('#svgOut').toBlob((b) => b && ctx.downloadBlob(b, 'converted.png'), 'image/png');
    if (ctx.droppedFile) ctx.droppedFile.text().then((t) => { el.querySelector('#svgIn').value = t; render(); }); else render();
  };

  // Helper: render thumbnail of a single PDF page via pdf.js if available
  async function renderPdfThumbDataUrl(bytes, pageNum = 1, maxW = 140) {
    if (!window.pdfjsLib) return '';
    try {
      const pdf = await window.pdfjsLib.getDocument({ data: bytes.slice(0) }).promise;
      const pg = await pdf.getPage(Math.min(pageNum, pdf.numPages));
      const vp0 = pg.getViewport({ scale: 1 });
      const vp = pg.getViewport({ scale: maxW / Math.max(1, vp0.width) });
      const cv = document.createElement('canvas'); cv.width = Math.max(1, vp.width); cv.height = Math.max(1, vp.height);
      await pg.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
      return cv.toDataURL('image/jpeg', 0.72);
    } catch { return ''; }
  }

  // ==================== 5. MERGE PDF ====================
  T['pdf-merge'] = (el, ctx) => {
    const items = [];
    let dragIdx = -1;
    el.innerHTML = `
      <div class="studio-card">
        <div class="toolbar">
          <label class="btn btn-yellow">Add PDFs<input type="file" accept="application/pdf,.pdf" multiple id="pmFile" class="sr-only"></label>
          <button class="btn" id="pmSample">Add 2 Sample PDFs</button>
          <button class="btn btn-accent" id="pmMerge">Merge &amp; Download PDF</button>
        </div>
        <div id="pmList" class="ws-list"><div class="empty-striped">Add two or more PDFs (or click "Add 2 Sample PDFs"). Drag cards or use ↑↓ to reorder.</div></div>
      </div>`;
    const drawList = () => {
      const box = el.querySelector('#pmList');
      if (!items.length) { box.innerHTML = '<div class="empty-striped">No PDFs added yet.</div>'; return; }
      box.innerHTML = items.map((it, i) => `
        <div class="ws-row" draggable="true" data-di="${i}" style="cursor:grab;align-items:center">
          ${it.thumb ? `<img src="${it.thumb}" alt="Page 1" style="width:36px;height:48px;object-fit:cover;border-radius:4px;border:1px solid var(--edge);background:#fff">` : `<span class="mono small muted">${i + 1}.</span>`}
          <div><strong>${ctx.esc(it.name)}</strong><div class="small muted">${it.pages}p · ${ctx.fmtBytes(it.bytes.byteLength)} · drag to reorder</div></div>
          <input class="input" data-r="${i}" value="${ctx.esc(it.range)}" placeholder="Pages (all, 1-2, odd)" style="width:130px;padding:4px 8px;margin-left:auto">
          <button class="btn btn-sm" data-u="${i}">↑</button>
          <button class="btn btn-sm" data-d="${i}">↓</button>
          <button class="btn btn-sm btn-danger" data-x="${i}">×</button>
        </div>`).join('');
      box.querySelectorAll('[data-di]').forEach((row) => {
        row.ondragstart = () => { dragIdx = +row.dataset.di; row.style.opacity = '0.5'; };
        row.ondragend = () => { row.style.opacity = '1'; };
        row.ondragover = (e) => e.preventDefault();
        row.ondrop = (e) => {
          e.preventDefault();
          const to = +row.dataset.di;
          if (dragIdx >= 0 && dragIdx !== to) { const [mv] = items.splice(dragIdx, 1); items.splice(to, 0, mv); drawList(); }
          dragIdx = -1;
        };
      });
      box.querySelectorAll('[data-r]').forEach((inp) => inp.oninput = () => items[inp.dataset.r].range = inp.value);
      box.querySelectorAll('[data-u]').forEach((b) => b.onclick = () => { const i = +b.dataset.u; if (i > 0) { [items[i-1], items[i]] = [items[i], items[i-1]]; drawList(); } });
      box.querySelectorAll('[data-d]').forEach((b) => b.onclick = () => { const i = +b.dataset.d; if (i < items.length - 1) { [items[i+1], items[i]] = [items[i], items[i+1]]; drawList(); } });
      box.querySelectorAll('[data-x]').forEach((b) => b.onclick = () => { items.splice(+b.dataset.x, 1); drawList(); });
    };
    const addPdfBytes = async (name, bytes) => {
      const doc = await PDFLib.PDFDocument.load(bytes);
      const thumb = await renderPdfThumbDataUrl(bytes, 1, 90);
      items.push({ name, bytes, pages: doc.getPageCount(), range: 'all', thumb }); drawList();
    };
    el.querySelector('#pmFile').onchange = async (e) => {
      for (const f of e.target.files) await addPdfBytes(f.name, await f.arrayBuffer());
      e.target.value = '';
    };
    el.querySelector('#pmSample').onclick = async () => {
      for (const label of ['Cover Page A', 'Report Body B']) {
        const d = await PDFLib.PDFDocument.create();
        const p = d.addPage([595, 842]);
        p.drawText(`iSmartUtilityKit — ${label}`, { x: 60, y: 740, size: 24 });
        p.drawText('Generated 100% locally with pdf-lib.', { x: 60, y: 700, size: 14 });
        await addPdfBytes(`${label.toLowerCase().replace(/\s+/g,'-')}.pdf`, await d.save());
      }
    };
    el.querySelector('#pmMerge').onclick = async () => {
      if (!items.length) return ctx.toast('Add at least 1 PDF');
      const out = await PDFLib.PDFDocument.create();
      for (const it of items) {
        const src = await PDFLib.PDFDocument.load(it.bytes);
        const idxs = parsePageRanges(it.range, src.getPageCount());
        const copied = await out.copyPages(src, idxs);
        copied.forEach((p) => out.addPage(p));
      }
      ctx.downloadBlob(new Blob([await out.save()], { type: 'application/pdf' }), 'merged.pdf');
      ctx.toast(`Merged ${out.getPageCount()} pages into merged.pdf`);
    };
    if (ctx.droppedFile) ctx.droppedFile.arrayBuffer().then((b) => addPdfBytes(ctx.droppedFile.name, b));
  };

  // ==================== 6. SPLIT & EXTRACT PDF ====================
  T['pdf-split'] = (el, ctx) => {
    let bytes = null, total = 0, name = 'document.pdf';
    const picked = new Set();
    el.innerHTML = `
      <div class="studio-card">
        <div class="toolbar">
          <label class="btn btn-yellow">Choose PDF<input type="file" accept="application/pdf,.pdf" id="psFile" class="sr-only"></label>
          <button class="btn" id="psSample">Load 4-Page Sample PDF</button>
        </div>
        <div id="psInfo" class="status-bar">No PDF loaded.</div>
        <div id="psThumbs" class="pdf-thumb-grid"></div>
        <div class="toolbar">
          <input class="input" id="psRange" value="1-2" placeholder="e.g. 1-2, 4 or odd" style="max-width:240px">
          <button class="btn btn-accent" id="psExtract">Extract Range as PDF</button>
          <button class="btn" id="psBurst">Split All Pages to ZIP</button>
        </div>
      </div>`;
    const syncRange = () => {
      if (picked.size) el.querySelector('#psRange').value = [...picked].sort((a, b) => a - b).join(', ');
    };
    const load = async (n, ab) => {
      bytes = ab; name = n; picked.clear();
      const d = await PDFLib.PDFDocument.load(ab); total = d.getPageCount();
      el.querySelector('#psInfo').textContent = `${n} · ${total} pages · ${ctx.fmtBytes(ab.byteLength)}${window.pdfjsLib ? ' · click thumbnails to toggle pages' : ' · enter range below (thumbnails require full build)'}`;
      const grid = el.querySelector('#psThumbs'); grid.innerHTML = '';
      if (window.pdfjsLib && total <= 24) {
        for (let i = 1; i <= total; i++) {
          const thumb = await renderPdfThumbDataUrl(ab, i, 120);
          const card = document.createElement('div'); card.className = 'pdf-thumb-card';
          card.innerHTML = `${thumb ? `<img src="${thumb}" alt="Page ${i}">` : ''}<strong class="small">Page ${i}</strong>`;
          card.onclick = () => {
            if (picked.has(i)) { picked.delete(i); card.classList.remove('selected'); }
            else { picked.add(i); card.classList.add('selected'); }
            syncRange();
          };
          grid.appendChild(card);
        }
      }
    };
    el.querySelector('#psFile').onchange = async (e) => { if (e.target.files[0]) load(e.target.files[0].name, await e.target.files[0].arrayBuffer()); };
    el.querySelector('#psSample').onclick = async () => {
      const d = await PDFLib.PDFDocument.create();
      for (let i = 1; i <= 4; i++) { const p = d.addPage([595, 842]); p.drawText(`Page ${i} of 4`, { x: 80, y: 740, size: 30 }); }
      load('sample-4page.pdf', await d.save());
    };
    el.querySelector('#psExtract').onclick = async () => {
      if (!bytes) return ctx.toast('Load a PDF first');
      const src = await PDFLib.PDFDocument.load(bytes);
      const idxs = parsePageRanges(el.querySelector('#psRange').value, total);
      const out = await PDFLib.PDFDocument.create();
      (await out.copyPages(src, idxs)).forEach((p) => out.addPage(p));
      ctx.downloadBlob(new Blob([await out.save()], { type: 'application/pdf' }), `${name.replace(/\.pdf$/i,'')}-extracted.pdf`);
    };
    el.querySelector('#psBurst').onclick = async () => {
      if (!bytes) return ctx.toast('Load a PDF first');
      const src = await PDFLib.PDFDocument.load(bytes);
      const zip = new JSZip();
      for (let i = 0; i < total; i++) {
        const single = await PDFLib.PDFDocument.create();
        const [pg] = await single.copyPages(src, [i]); single.addPage(pg);
        zip.file(`page-${i + 1}.pdf`, await single.save());
      }
      ctx.downloadBlob(await zip.generateAsync({ type: 'blob' }), `${name.replace(/\.pdf$/i,'')}-pages.zip`);
    };
    if (ctx.droppedFile) ctx.droppedFile.arrayBuffer().then((b) => load(ctx.droppedFile.name, b));
  };

  // ==================== 7. PDF WATERMARK & ROTATE ====================
  T['pdf-watermark'] = (el, ctx) => {
    let bytes = null, name = 'document.pdf';
    el.innerHTML = `
      <div class="studio-card">
        <div class="toolbar">
          <label class="btn btn-yellow">Choose PDF<input type="file" accept="application/pdf,.pdf" id="pwFile" class="sr-only"></label>
          <button class="btn" id="pwSample">Sample PDF</button>
          <span id="pwInfo" class="small muted">No PDF loaded</span>
        </div>
        <div class="studio-grid-2">
          <div class="field-group"><label>Watermark text</label><input class="input" id="pwText" value="CONFIDENTIAL"></div>
          <div class="field-group"><label>Rotate pages</label><select class="select" id="pwRot"><option value="0">0° (unchanged)</option><option value="90">90° CW</option><option value="180">180°</option><option value="270">270° CW</option></select></div>
          <div class="field-group"><label>Title metadata</label><input class="input" id="pwTitle" value="Stamped Document"></div>
          <div class="field-group"><label>Author metadata</label><input class="input" id="pwAuthor" value="iSmartUtilityKit"></div>
        </div>
        <div class="slider-row"><label class="small" style="min-width:64px;font-weight:700">Opacity</label><input type="range" id="pwOp" min="10" max="80" value="28"><span class="slider-val" id="pwOpV">28%</span></div>
        <div class="toolbar"><button class="btn btn-accent" id="pwGo">Apply &amp; Download PDF</button></div>
      </div>`;
    el.querySelector('#pwOp').oninput = (e) => el.querySelector('#pwOpV').textContent = `${e.target.value}%`;
    const load = (n, ab) => { bytes = ab; name = n; el.querySelector('#pwInfo').textContent = `${n} (${ctx.fmtBytes(ab.byteLength)})`; };
    el.querySelector('#pwFile').onchange = async (e) => e.target.files[0] && load(e.target.files[0].name, await e.target.files[0].arrayBuffer());
    el.querySelector('#pwSample').onclick = async () => {
      const d = await PDFLib.PDFDocument.create(); const p = d.addPage([595, 842]);
      p.drawText('iSmartUtilityKit Watermark Demo', { x: 80, y: 740, size: 24 }); load('sample.pdf', await d.save());
    };
    el.querySelector('#pwGo').onclick = async () => {
      if (!bytes) return ctx.toast('Load a PDF first');
      const d = await PDFLib.PDFDocument.load(bytes);
      const wm = el.querySelector('#pwText').value.trim();
      const rot = Number(el.querySelector('#pwRot').value);
      const op = Number(el.querySelector('#pwOp').value) / 100;
      d.setTitle(el.querySelector('#pwTitle').value); d.setAuthor(el.querySelector('#pwAuthor').value);
      d.getPages().forEach((pg) => {
        if (rot) pg.setRotation(PDFLib.degrees((pg.getRotation().angle + rot) % 360));
        if (wm) {
          const { width, height } = pg.getSize();
          pg.drawText(wm, { x: width * 0.16, y: height * 0.45, size: 54, rotate: PDFLib.degrees(35), opacity: op, color: PDFLib.rgb(0.8, 0.15, 0.15) });
        }
      });
      ctx.downloadBlob(new Blob([await d.save()], { type: 'application/pdf' }), `${name.replace(/\.pdf$/i,'')}-stamped.pdf`);
    };
    if (ctx.droppedFile) ctx.droppedFile.arrayBuffer().then((b) => load(ctx.droppedFile.name, b));
  };

  // ==================== 8. QUICK SIGN PDF ====================
  T['pdf-sign'] = (el, ctx) => {
    let bytes = null;
    el.innerHTML = `
      <div class="studio-card">
        <div class="toolbar">
          <label class="btn btn-yellow">Upload PDF (optional)<input type="file" accept="application/pdf,.pdf" id="psgFile" class="sr-only"></label>
          <span id="psgStatus" class="small muted">Will sign a new blank letter page if no PDF uploaded.</span>
        </div>
        <div class="field-group"><label>Draw signature below</label>
          <canvas id="sigCanvas" width="520" height="140" style="background:#fff;border:1px solid var(--edge-strong);border-radius:10px;max-width:100%;touch-action:none"></canvas>
        </div>
        <div class="toolbar">
          <button class="btn" id="sigClear">Clear Signature</button>
          <input class="input" id="sigName" value="Approved by iSmartUtilityKit User" style="max-width:260px">
          <button class="btn btn-accent" id="sigGo">Stamp &amp; Download Signed PDF</button>
        </div>
      </div>`;
    const c = el.querySelector('#sigCanvas'), g = c.getContext('2d');
    g.strokeStyle = '#111827'; g.lineWidth = 3; g.lineCap = 'round';
    let drawing = false;
    const pos = (e) => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * (c.width / r.width), (e.clientY - r.top) * (c.height / r.height)]; };
    c.onpointerdown = (e) => { drawing = true; const [x, y] = pos(e); g.beginPath(); g.moveTo(x, y); };
    c.onpointermove = (e) => { if (!drawing) return; const [x, y] = pos(e); g.lineTo(x, y); g.stroke(); };
    window.addEventListener('pointerup', () => drawing = false);
    el.querySelector('#sigClear').onclick = () => g.clearRect(0, 0, c.width, c.height);
    el.querySelector('#psgFile').onchange = async (e) => { if (e.target.files[0]) { bytes = await e.target.files[0].arrayBuffer(); el.querySelector('#psgStatus').textContent = `Loaded: ${e.target.files[0].name}`; } };
    el.querySelector('#sigGo').onclick = async () => {
      const d = bytes ? await PDFLib.PDFDocument.load(bytes) : await PDFLib.PDFDocument.create();
      if (!bytes) { const p = d.addPage([595, 842]); p.drawText('Signed Document', { x: 60, y: 740, size: 24 }); }
      const pngBytes = await new Promise((r) => c.toBlob((b) => b.arrayBuffer().then(r), 'image/png'));
      const sigImg = await d.embedPng(pngBytes);
      const last = d.getPages()[d.getPageCount() - 1];
      last.drawImage(sigImg, { x: 60, y: 90, width: 200, height: 54 });
      last.drawText(el.querySelector('#sigName').value, { x: 60, y: 74, size: 11 });
      ctx.downloadBlob(new Blob([await d.save()], { type: 'application/pdf' }), 'signed-document.pdf');
    };
  };

  // ==================== 9. JSON STUDIO & FORMATTER ====================
  T['json-formatter'] = (el, ctx) => {
    const sample = ctx.handoff?.text || JSON.stringify({ app: 'iSmartUtilityKit', local: true, users: [{ id: 1, name: 'Asha', role: 'Design' }, { id: 2, name: 'Rohan', role: 'Engineering' }, { id: 3, name: 'Maya', role: 'Product' }] }, null, 2);
    let mode = 'raw';
    el.innerHTML = `
      <div class="studio-card">
        <div class="toolbar" style="justify-content:space-between">
          <div class="tabs">${['raw','tree','table','yaml','csv'].map((m) => `<button class="tab-btn${m==='raw'?' active':''}" data-m="${m}">${m.toUpperCase()}</button>`).join('')}</div>
          <div class="toolbar">
            <button class="btn btn-sm" id="jfSample">Sample</button>
            <button class="btn btn-sm" id="jfPretty">Beautify</button>
            <button class="btn btn-sm" id="jfMin">Minify</button>
            <label class="check-row small"><input type="checkbox" id="jfSort">Sort keys</label>
            <select class="select" id="jfInd" style="width:auto;padding:5px 8px"><option value="2">2 spaces</option><option value="4">4 spaces</option><option value="tab">Tab</option></select>
            <button class="btn btn-sm btn-accent" id="jfCopy">Copy</button>
            <button class="btn btn-sm" id="jfDl">Export</button>
          </div>
        </div>
        <div class="studio-grid-2">
          <textarea class="textarea" id="jfIn" rows="13">${ctx.esc(sample)}</textarea>
          <div id="jfOut" class="code-out" style="max-height:310px;overflow:auto"></div>
        </div>
        <div class="status-bar"><span id="jfStatus">Valid JSON</span></div>
      </div>`;
    const render = () => {
      const indRaw = el.querySelector('#jfInd').value;
      const ind = indRaw === 'tab' ? '\t' : Number(indRaw);
      try {
        let obj = JSON.parse(el.querySelector('#jfIn').value);
        if (el.querySelector('#jfSort').checked) obj = sortKeysDeep(obj);
        el.querySelector('#jfStatus').textContent = `Valid JSON · ${Object.keys(obj).length} top-level key(s)`;
        const out = el.querySelector('#jfOut');
        if (mode === 'raw') out.textContent = JSON.stringify(obj, null, ind);
        else if (mode === 'yaml') out.textContent = jsonToYaml(obj);
        else if (mode === 'csv') {
          const arr = Array.isArray(obj) ? obj : (Object.values(obj).find(Array.isArray) || [obj]);
          const cols = [...new Set(arr.flatMap((x) => (x && typeof x === 'object') ? Object.keys(x) : ['value']))];
          out.textContent = toCsv(cols, arr.map((r) => cols.map((k) => (typeof r === 'object' && r !== null) ? (typeof r[k] === 'object' ? JSON.stringify(r[k]) : r[k] ?? '') : r)));
        } else if (mode === 'table') {
          const arr = Array.isArray(obj) ? obj : (Object.values(obj).find(Array.isArray) || [obj]);
          const cols = [...new Set(arr.flatMap((x) => (x && typeof x === 'object') ? Object.keys(x) : ['value']))];
          out.innerHTML = `<div class="data-table-wrap"><table class="data-table"><thead><tr>${cols.map((c) => `<th>${ctx.esc(c)}</th>`).join('')}</tr></thead><tbody>${arr.slice(0,200).map((r) => `<tr>${cols.map((c) => `<td>${ctx.esc(typeof r==='object'&&r!==null?r[c]??'':r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
        } else {
          const renderNode = (v) => {
            if (v === null || typeof v !== 'object') return `<span style="color:var(--accent)">${ctx.esc(JSON.stringify(v))}</span>`;
            const entries = Array.isArray(v) ? v.map((x,i)=>[i,x]) : Object.entries(v);
            return `<details open style="margin-left:14px"><summary class="mono small">${Array.isArray(v)?`Array(${v.length})`:`Object{${entries.length}}`}</summary>${entries.map(([k,val])=>`<div><strong>${ctx.esc(k)}:</strong> ${renderNode(val)}</div>`).join('')}</details>`;
          };
          out.innerHTML = renderNode(obj);
        }
      } catch (e) {
        el.querySelector('#jfStatus').textContent = `Syntax error: ${e.message}`;
        el.querySelector('#jfOut').textContent = e.message;
      }
    };
    el.querySelectorAll('[data-m]').forEach((b) => b.onclick = () => { el.querySelectorAll('[data-m]').forEach((x) => x.classList.remove('active')); b.classList.add('active'); mode = b.dataset.m; render(); });
    el.querySelector('#jfPretty').onclick = () => { try { const indRaw = el.querySelector('#jfInd').value; let o = JSON.parse(el.querySelector('#jfIn').value); if (el.querySelector('#jfSort').checked) o = sortKeysDeep(o); el.querySelector('#jfIn').value = JSON.stringify(o, null, indRaw === 'tab' ? '\t' : Number(indRaw)); render(); } catch {} };
    el.querySelector('#jfMin').onclick = () => { try { el.querySelector('#jfIn').value = JSON.stringify(JSON.parse(el.querySelector('#jfIn').value)); render(); } catch {} };
    el.querySelector('#jfSample').onclick = () => { el.querySelector('#jfIn').value = sample; render(); };
    el.querySelector('#jfCopy').onclick = () => { navigator.clipboard?.writeText(el.querySelector('#jfOut').innerText).catch(()=>{}); ctx.toast('Copied output'); };
    el.querySelector('#jfDl').onclick = () => ctx.downloadText(el.querySelector('#jfOut').innerText, `data.${mode==='yaml'?'yaml':mode==='csv'?'csv':'json'}`);
    ['jfIn', 'jfSort', 'jfInd'].forEach((id) => el.querySelector('#' + id).oninput = render);
    if (ctx.droppedFile) ctx.droppedFile.text().then((t) => { el.querySelector('#jfIn').value = t; render(); }); else render();
  };

  // ==================== 10. CSV STUDIO ====================
  T['csv-studio'] = (el, ctx) => {
    const sample = `City,Orders,Revenue,Region\nBengaluru,420,18400,South\nMumbai,510,24200,West\nDelhi,390,17100,North\nPune,260,11800,West\nHyderabad,340,15200,South\nChennai,295,12900,South`;
    let data = parseCsv(sample), sortCol = -1, sortAsc = true;
    el.innerHTML = `
      <div class="studio-card">
        <div class="toolbar">
          <label class="btn btn-yellow">Open CSV<input type="file" accept=".csv,.tsv,text/csv" id="csFile" class="sr-only"></label>
          <button class="btn btn-sm" id="csTrim">Trim whitespace</button>
          <button class="btn btn-sm" id="csDedupe">Remove duplicates</button>
          <button class="btn btn-sm" id="csExpCsv">Export CSV</button>
          <button class="btn btn-sm btn-accent" id="csExpJson">Export JSON</button>
        </div>
        <textarea class="textarea" id="csIn" rows="5">${ctx.esc(sample)}</textarea>
        <div class="status-bar" id="csStats"></div>
        <div class="studio-grid-2">
          <div class="data-table-wrap" id="csTable"></div>
          <div class="preview-box" style="align-items:stretch">
            <div class="toolbar" style="justify-content:space-between"><strong class="small">Chart Preview (first numeric column)</strong><select class="select" id="csChartMode" style="width:auto;padding:4px 8px;font-size:12px"><option value="bar">Bar</option><option value="line">Line</option><option value="hist">Histogram</option><option value="pie">Pie</option></select></div>
            <div id="csChart"></div>
          </div>
        </div>
      </div>`;
    const draw = () => {
      const missing = data.rows.reduce((s, r) => s + r.filter((v) => !String(v).trim()).length, 0);
      el.querySelector('#csStats').textContent = `${data.rows.length} rows · ${data.headers.length} columns · delimiter: ${data.delim === '\t' ? 'TAB' : data.delim} · missing cells: ${missing}`;
      el.querySelector('#csTable').innerHTML = `<table class="data-table"><thead><tr>${data.headers.map((h, i) => `<th data-c="${i}">${ctx.esc(h)} ${sortCol===i?(sortAsc?'↑':'↓'):''}</th>`).join('')}</tr></thead><tbody>${data.rows.map((r) => `<tr>${data.headers.map((_, i) => `<td>${ctx.esc(r[i] ?? '')}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
      el.querySelectorAll('th[data-c]').forEach((th) => th.onclick = () => {
        const c = +th.dataset.c; sortAsc = sortCol === c ? !sortAsc : true; sortCol = c;
        data.rows.sort((a, b) => {
          const av = a[c] ?? '', bv = b[c] ?? '', an = Number(av), bn = Number(bv);
          const cmp = (!Number.isNaN(an) && !Number.isNaN(bn) && av !== '' && bv !== '') ? an - bn : String(av).localeCompare(String(bv));
          return sortAsc ? cmp : -cmp;
        }); draw();
      });
      const numCol = data.headers.findIndex((_, i) => data.rows.some((r) => r[i] !== '' && !Number.isNaN(Number(r[i]))));
      const cmode = el.querySelector('#csChartMode')?.value || 'bar';
      if (numCol >= 0) {
        const vals = data.rows.slice(0, 10).map((r) => ({ lbl: r[0] || '', v: Math.max(0, Number(r[numCol]) || 0) }));
        const maxV = Math.max(1, ...vals.map((x) => x.v));
        const PAL = ['#3554f5','#f3b1a8','#aee3c6','#f6dc84','#a9b5ef','#e2b1ec','#a8dde3','#f4c79a','#d6ecaa','#f1b3cb'];
        if (cmode === 'bar') {
          el.querySelector('#csChart').innerHTML = `<div style="display:flex;flex-direction:column;gap:6px">${vals.map((x) => `<div style="display:flex;align-items:center;gap:8px;font-size:12px"><span style="width:84px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${ctx.esc(x.lbl)}</span><div style="flex:1;height:16px;background:var(--surface-2);border-radius:4px;overflow:hidden"><div style="width:${(x.v/maxV)*100}%;height:100%;background:var(--accent)"></div></div><span class="mono" style="width:52px;text-align:right">${x.v}</span></div>`).join('')}</div>`;
        } else if (cmode === 'line') {
          const W = 380, H = 160, pts = vals.map((x, i) => `${24 + (i / Math.max(1, vals.length - 1)) * (W - 48)},${H - 24 - (x.v / maxV) * (H - 44)}`).join(' ');
          el.querySelector('#csChart').innerHTML = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto"><polyline points="${pts}" fill="none" stroke="var(--accent)" stroke-width="2.5"/>${vals.map((x, i) => `<circle cx="${24 + (i / Math.max(1, vals.length - 1)) * (W - 48)}" cy="${H - 24 - (x.v / maxV) * (H - 44)}" r="3.5" fill="var(--accent)"><title>${ctx.esc(x.lbl)}: ${x.v}</title></circle>`).join('')}</svg>`;
        } else if (cmode === 'hist') {
          const bins = [0,0,0,0], allNums = data.rows.map((r) => Number(r[numCol])).filter((n) => !Number.isNaN(n));
          const mn = Math.min(...allNums), mx = Math.max(...allNums), span = Math.max(1e-6, mx - mn);
          allNums.forEach((n) => bins[Math.min(3, Math.floor(((n - mn) / span) * 4))]++);
          const bmax = Math.max(1, ...bins);
          el.querySelector('#csChart').innerHTML = `<div style="display:flex;align-items:flex-end;gap:10px;height:140px;padding-top:12px">${bins.map((c, i) => `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px"><span class="mono small">${c}</span><div style="width:100%;height:${(c/bmax)*96}px;background:${PAL[i]};border-radius:6px 6px 0 0;border:1px solid var(--edge)"></div><small class="mono muted" style="font-size:10px">${Math.round(mn + (span*i)/4)}–${Math.round(mn + (span*(i+1))/4)}</small></div>`).join('')}</div>`;
        } else {
          const sum = vals.reduce((s, x) => s + x.v, 0) || 1; let acc = 0;
          const slices = vals.map((x, i) => {
            const a0 = acc * 2 * Math.PI - Math.PI / 2; acc += x.v / sum; const a1 = acc * 2 * Math.PI - Math.PI / 2;
            const lg = (a1 - a0) > Math.PI ? 1 : 0;
            return `<path d="M90,90 L${90 + 70 * Math.cos(a0)},${90 + 70 * Math.sin(a0)} A70,70 0 ${lg} 1 ${90 + 70 * Math.cos(a1)},${90 + 70 * Math.sin(a1)} Z" fill="${PAL[i % PAL.length]}" stroke="#fff" stroke-width="1"/>`;
          }).join('');
          el.querySelector('#csChart').innerHTML = `<div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><svg viewBox="0 0 180 180" width="160" height="160">${slices}</svg><div class="small">${vals.map((x, i) => `<div><span style="display:inline-block;width:10px;height:10px;border-radius:2px;background:${PAL[i%PAL.length]};margin-right:6px"></span>${ctx.esc(x.lbl)}: ${Math.round((x.v/sum)*100)}%</div>`).join('')}</div></div>`;
        }
      } else el.querySelector('#csChart').textContent = 'No numeric column found.';
    };
    el.querySelector('#csChartMode').onchange = draw;
    el.querySelector('#csIn').oninput = () => { data = parseCsv(el.querySelector('#csIn').value); draw(); };
    el.querySelector('#csFile').onchange = async (e) => { if (e.target.files[0]) { const t = await e.target.files[0].text(); el.querySelector('#csIn').value = t; data = parseCsv(t); draw(); } };
    el.querySelector('#csTrim').onclick = () => { data.headers = data.headers.map((h) => h.trim()); data.rows = data.rows.map((r) => r.map((v) => String(v).trim())); el.querySelector('#csIn').value = toCsv(data.headers, data.rows, data.delim); draw(); ctx.toast('Trimmed whitespace'); };
    el.querySelector('#csDedupe').onclick = () => { const seen = new Set(); const before = data.rows.length; data.rows = data.rows.filter((r) => { const k = JSON.stringify(r); if (seen.has(k)) return false; seen.add(k); return true; }); el.querySelector('#csIn').value = toCsv(data.headers, data.rows, data.delim); draw(); ctx.toast(`Removed ${before - data.rows.length} duplicate(s)`); };
    el.querySelector('#csExpCsv').onclick = () => ctx.downloadText(toCsv(data.headers, data.rows, ','), 'cleaned.csv', 'text/csv');
    el.querySelector('#csExpJson').onclick = () => { const objs = data.rows.map((r) => Object.fromEntries(data.headers.map((h, i) => [h, r[i] ?? '']))); ctx.downloadText(JSON.stringify(objs, null, 2), 'data.json', 'application/json'); };
    if (ctx.droppedFile) ctx.droppedFile.text().then((t) => { el.querySelector('#csIn').value = t; data = parseCsv(t); draw(); }); else draw();
  };

  // ==================== 11. MOCK DATA GENERATOR ====================
  T['mock-data'] = (el, ctx) => {
    const names = ['Asha Nair', 'Rohan Mehta', 'Maya Iyer', 'Dev Kapoor', 'Elena Diaz', 'Liam Chen', 'Nora Patel', 'Sam Brooks'];
    const cities = ['Bengaluru', 'Mumbai', 'London', 'Berlin', 'Tokyo', 'Austin', 'Toronto', 'Singapore'];
    const roles = ['Engineer', 'Designer', 'Analyst', 'Manager', 'Founder', 'Researcher'];
    el.innerHTML = `
      <div class="studio-card">
        <div class="toolbar">
          <label class="small">Rows <input type="number" class="input" id="mdN" value="12" min="1" max="200" style="width:84px"></label>
          <select class="select" id="mdFmt" style="width:auto"><option value="json">JSON</option><option value="csv">CSV</option></select>
          <button class="btn btn-yellow" id="mdGen">Generate</button>
          <button class="btn btn-accent" id="mdCopy">Copy</button>
          <button class="btn" id="mdDl">Download</button>
        </div>
        <pre class="code-out" id="mdOut" style="max-height:320px"></pre>
      </div>`;
    const gen = () => {
      const n = Math.min(200, Math.max(1, Number(el.querySelector('#mdN').value) || 10));
      const fmt = el.querySelector('#mdFmt').value;
      const rows = Array.from({ length: n }, (_, i) => {
        const name = names[(i * 3 + Math.floor(Math.random() * names.length)) % names.length];
        return { id: i + 1, name, email: `${name.toLowerCase().replace(/\s+/g, '.')}${i+1}@example.org`, city: cities[Math.floor(Math.random() * cities.length)], role: roles[Math.floor(Math.random() * roles.length)], amount: +(50 + Math.random() * 950).toFixed(2) };
      });
      el.querySelector('#mdOut').textContent = fmt === 'csv' ? toCsv(Object.keys(rows[0]), rows.map((r) => Object.values(r))) : JSON.stringify(rows, null, 2);
    };
    el.querySelector('#mdGen').onclick = gen;
    el.querySelector('#mdFmt').onchange = gen;
    el.querySelector('#mdCopy').onclick = () => { navigator.clipboard?.writeText(el.querySelector('#mdOut').textContent).catch(()=>{}); ctx.toast('Copied mock data'); };
    el.querySelector('#mdDl').onclick = () => { const f = el.querySelector('#mdFmt').value; ctx.downloadText(el.querySelector('#mdOut').textContent, `mock-data.${f}`); };
    gen();
  };

  // ==================== 12. REGEX TESTER ====================
  T['regex-tester'] = (el, ctx) => {
    const flags = ['g', 'i', 'm', 's', 'u', 'y'];
    el.innerHTML = `
      <div class="studio-card">
        <div class="toolbar">
          <input class="input mono" id="rxPat" value="([a-z0-9._%+-]+)@([a-z0-9.-]+\\.[a-z]{2,})" style="flex:1;min-width:200px" placeholder="Regex pattern">
          <div class="tabs">${flags.map((f) => `<button class="tab-btn${f==='g'||f==='i'?' active':''}" data-f="${f}">${f}</button>`).join('')}</div>
          <button class="btn btn-sm" id="rxLibEmail">Email</button>
          <button class="btn btn-sm" id="rxLibUrl">URL</button>
        </div>
        <div class="field-group"><label>Replace with (optional)</label><input class="input mono" id="rxRep" value="" placeholder="$1 [at] $2"></div>
        <div class="studio-grid-2">
          <div class="field-group"><label>Test string</label><textarea class="textarea" id="rxIn" rows="7">Contact team@paperkit.local or support@example.org for offline help. Visit https://example.org/docs.</textarea></div>
          <div class="field-group"><label>Highlighted Matches</label><div class="regex-hl" id="rxHl"></div></div>
        </div>
        <div class="status-bar"><span id="rxStats"></span></div>
        <div id="rxRepWrap" class="hidden"><strong class="small">Replaced Output</strong><pre class="code-out" id="rxRepOut"></pre></div>
      </div>`;
    const run = () => {
      const pat = el.querySelector('#rxPat').value;
      const fl = [...el.querySelectorAll('[data-f].active')].map((b) => b.dataset.f).join('');
      const txt = el.querySelector('#rxIn').value;
      const t0 = performance.now();
      try {
        const re = new RegExp(pat, fl);
        let html = '', last = 0, count = 0;
        if (fl.includes('g') || fl.includes('y')) {
          let m;
          while ((m = re.exec(txt)) !== null) {
            html += ctx.esc(txt.slice(last, m.index)) + `<mark title="${ctx.esc(m.slice(1).join(', '))}">${ctx.esc(m[0])}</mark>`;
            last = m.index + m[0].length; count++;
            if (m[0].length === 0) re.lastIndex++;
            if (count > 500) break;
          }
          html += ctx.esc(txt.slice(last));
        } else {
          const m = re.exec(txt);
          if (m) { count = 1; html = ctx.esc(txt.slice(0, m.index)) + `<mark>${ctx.esc(m[0])}</mark>` + ctx.esc(txt.slice(m.index + m[0].length)); }
          else html = ctx.esc(txt);
        }
        el.querySelector('#rxHl').innerHTML = html;
        el.querySelector('#rxStats').textContent = `${count} match(es) · /${pat}/${fl} · ${(performance.now() - t0).toFixed(2)} ms`;
        const rep = el.querySelector('#rxRep').value;
        el.querySelector('#rxRepWrap').classList.toggle('hidden', !rep);
        if (rep) el.querySelector('#rxRepOut').textContent = txt.replace(new RegExp(pat, fl), rep);
      } catch (e) { el.querySelector('#rxStats').textContent = `Invalid regex: ${e.message}`; }
    };
    el.querySelectorAll('[data-f]').forEach((b) => b.onclick = () => { b.classList.toggle('active'); run(); });
    ['rxPat', 'rxIn', 'rxRep'].forEach((id) => el.querySelector('#' + id).oninput = run);
    el.querySelector('#rxLibEmail').onclick = () => { el.querySelector('#rxPat').value = '([a-z0-9._%+-]+)@([a-z0-9.-]+\\.[a-z]{2,})'; run(); };
    el.querySelector('#rxLibUrl').onclick = () => { el.querySelector('#rxPat').value = 'https?:\\/\\/[^\\s]+'; run(); };
    run();
  };

  // ==================== 13. DIFF CHECKER ====================
  T['diff-checker'] = (el, ctx) => {
    const aDef = 'name: iSmartUtilityKit\nversion: 1.0\nprivacy: local-only\nfeatures:\n  - images\n  - pdf';
    const bDef = ctx.handoff?.text || 'name: iSmartUtilityKit\nversion: 1.1\nprivacy: local-only\nfeatures:\n  - images\n  - pdf\n  - zip';
    el.innerHTML = `
      <div class="studio-card">
        <div class="toolbar">
          <select class="select" id="dfMode" style="width:auto"><option value="text">Text / Code</option><option value="json">JSON (semantic)</option></select>
          <select class="select" id="dfView" style="width:auto"><option value="split">Side by side</option><option value="unified">Unified</option></select>
          <label class="check-row small"><input type="checkbox" id="dfWs">Ignore whitespace</label>
          <label class="check-row small"><input type="checkbox" id="dfCase">Ignore case</label>
          <button class="btn btn-sm" id="dfSwap">Swap</button>
          <button class="btn btn-sm btn-accent" id="dfPatch">Export .patch</button>
        </div>
        <div class="studio-grid-2">
          <textarea class="textarea" id="dfA" rows="6">${ctx.esc(aDef)}</textarea>
          <textarea class="textarea" id="dfB" rows="6">${ctx.esc(bDef)}</textarea>
        </div>
        <div id="dfOut"></div>
      </div>`;
    let lastPatch = '';
    const run = () => {
      let ta = el.querySelector('#dfA').value, tb = el.querySelector('#dfB').value;
      if (el.querySelector('#dfMode').value === 'json') {
        try { ta = JSON.stringify(sortKeysDeep(JSON.parse(ta)), null, 2); tb = JSON.stringify(sortKeysDeep(JSON.parse(tb)), null, 2); } catch {}
      }
      const norm = (s) => {
        let o = s; if (el.querySelector('#dfWs').checked) o = o.trim().replace(/\s+/g, ' ');
        if (el.querySelector('#dfCase').checked) o = o.toLowerCase(); return o;
      };
      const la = ta.split('\n'), lb = tb.split('\n');
      const maxL = Math.max(la.length, lb.length);
      const patch = ['--- original', '+++ modified'];
      let leftHtml = '', rightHtml = '', uniHtml = '';
      for (let i = 0; i < maxL; i++) {
        const a = la[i] ?? '', b = lb[i] ?? '';
        const same = norm(a) === norm(b);
        if (same) {
          leftHtml += `<div class="diff-line">  ${ctx.esc(a)}</div>`;
          rightHtml += `<div class="diff-line">  ${ctx.esc(b)}</div>`;
          uniHtml += `<div class="diff-line">  ${ctx.esc(a)}</div>`;
        } else {
          if (i < la.length) { leftHtml += `<div class="diff-line diff-del">- ${ctx.esc(a)}</div>`; uniHtml += `<div class="diff-line diff-del">- ${ctx.esc(a)}</div>`; patch.push(`- ${a}`); }
          if (i < lb.length) { rightHtml += `<div class="diff-line diff-add">+ ${ctx.esc(b)}</div>`; uniHtml += `<div class="diff-line diff-add">+ ${ctx.esc(b)}</div>`; patch.push(`+ ${b}`); }
        }
      }
      lastPatch = patch.join('\n');
      el.querySelector('#dfOut').innerHTML = el.querySelector('#dfView').value === 'split'
        ? `<div class="diff-grid"><div class="diff-pane">${leftHtml}</div><div class="diff-pane">${rightHtml}</div></div>`
        : `<div class="diff-pane" style="border:1px solid var(--edge);border-radius:8px">${uniHtml}</div>`;
    };
    ['dfA','dfB','dfMode','dfView','dfWs','dfCase'].forEach((id) => el.querySelector('#'+id).oninput = run);
    el.querySelector('#dfSwap').onclick = () => { const a = el.querySelector('#dfA').value; el.querySelector('#dfA').value = el.querySelector('#dfB').value; el.querySelector('#dfB').value = a; run(); };
    el.querySelector('#dfPatch').onclick = () => ctx.downloadText(lastPatch, 'changes.patch', 'text/plain');
    run();
  };

  // ==================== 14. JWT DECODER ====================
  T['jwt-decoder'] = (el, ctx) => {
    const sample = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IlBhcGVyS2l0IERlbW8iLCJyb2xlIjoibG9jYWwtdXNlciIsImlhdCI6MTczMDAwMDAwMCwiZXhwIjoxOTAwMDAwMDAwfQ.demo-signature-not-verified';
    el.innerHTML = `
      <div class="studio-card">
        <div class="field-group"><label>JWT Token (decoded locally — never transmitted)</label><textarea class="textarea" id="jwtIn" rows="3">${sample}</textarea></div>
        <div id="jwtStatus" class="status-bar"></div>
        <div class="studio-grid-2">
          <div><strong class="small">Header</strong><pre class="code-out" id="jwtH"></pre></div>
          <div><strong class="small">Payload</strong><pre class="code-out" id="jwtP"></pre></div>
        </div>
      </div>`;
    const b64url = (s) => { const pad = s.replace(/-/g, '+').replace(/_/g, '/'); return new TextDecoder().decode(Uint8Array.from(atob(pad + '==='.slice((pad.length + 3) % 4)), (c) => c.charCodeAt(0))); };
    const run = () => {
      const parts = el.querySelector('#jwtIn').value.trim().split('.');
      if (parts.length < 2) { el.querySelector('#jwtStatus').textContent = 'Invalid JWT (expected 3 dot-separated segments)'; return; }
      try {
        const h = JSON.parse(b64url(parts[0])), p = JSON.parse(b64url(parts[1]));
        el.querySelector('#jwtH').textContent = JSON.stringify(h, null, 2);
        el.querySelector('#jwtP').textContent = JSON.stringify(p, null, 2);
        const expMsg = p.exp ? (Date.now() / 1000 > p.exp ? `Expired ${new Date(p.exp * 1000).toLocaleDateString()}` : `Valid until ${new Date(p.exp * 1000).toLocaleDateString()}`) : 'No exp claim';
        el.querySelector('#jwtStatus').textContent = `Algorithm: ${h.alg || '?'} · ${expMsg} · Signature not cryptographically verified in browser`;
      } catch (e) { el.querySelector('#jwtStatus').textContent = `Decode error: ${e.message}`; }
    };
    el.querySelector('#jwtIn').oninput = run; run();
  };

  // ==================== 15. BASE64, URL & HASH ====================
  T['encoders'] = (el, ctx) => {
    el.innerHTML = `
      <div class="studio-card">
        <div class="toolbar">
          <button class="btn btn-sm" id="enB64E">Base64 Encode</button>
          <button class="btn btn-sm" id="enB64D">Base64 Decode</button>
          <button class="btn btn-sm" id="enUrlE">URL Encode</button>
          <button class="btn btn-sm" id="enUrlD">URL Decode</button>
          <button class="btn btn-sm" id="enHtmlE">HTML Escape</button>
          <button class="btn btn-sm btn-accent" id="enHash">Compute SHA Hashes</button>
        </div>
        <div class="studio-grid-2">
          <textarea class="textarea" id="enIn" rows="7">Hello iSmartUtilityKit — local UTF-8 text!</textarea>
          <textarea class="textarea" id="enOut" rows="7" readonly placeholder="Output appears here"></textarea>
        </div>
        <div class="toolbar">
          <input class="input mono" id="enHmacKey" placeholder="HMAC secret key (optional, e.g. my-secret)" value="paperkit-secret" style="max-width:300px">
          <span class="small muted">Computes SHA-1, SHA-256, SHA-384, SHA-512 &amp; HMAC-SHA256 locally.</span>
        </div>
        <pre class="code-out" id="enHashes"></pre>
      </div>`;
    const enc = new TextEncoder(), dec = new TextDecoder();
    el.querySelector('#enB64E').onclick = () => { const b = enc.encode(el.querySelector('#enIn').value); el.querySelector('#enOut').value = btoa(String.fromCharCode(...b)); };
    el.querySelector('#enB64D').onclick = () => { try { el.querySelector('#enOut').value = dec.decode(Uint8Array.from(atob(el.querySelector('#enIn').value.trim()), (c) => c.charCodeAt(0))); } catch { ctx.toast('Invalid Base64'); } };
    el.querySelector('#enUrlE').onclick = () => el.querySelector('#enOut').value = encodeURIComponent(el.querySelector('#enIn').value);
    el.querySelector('#enUrlD').onclick = () => { try { el.querySelector('#enOut').value = decodeURIComponent(el.querySelector('#enIn').value); } catch { ctx.toast('Invalid URL encoding'); } };
    el.querySelector('#enHtmlE').onclick = () => el.querySelector('#enOut').value = ctx.esc(el.querySelector('#enIn').value);
    const hash = async () => {
      const data = enc.encode(el.querySelector('#enIn').value);
      const lines = [];
      for (const alg of ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512']) {
        const buf = await crypto.subtle.digest(alg, data);
        lines.push(`${alg.padEnd(11)}: ${[...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2,'0')).join('')}`);
      }
      const keyStr = el.querySelector('#enHmacKey').value;
      if (keyStr) {
        const key = await crypto.subtle.importKey('raw', enc.encode(keyStr), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
        const sig = await crypto.subtle.sign('HMAC', key, data);
        lines.push(`HMAC-SHA256: ${[...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2,'0')).join('')}`);
      }
      el.querySelector('#enHashes').textContent = lines.join('\n');
    };
    el.querySelector('#enHash').onclick = hash;
    el.querySelector('#enHmacKey').oninput = hash;
    hash();
  };

  // ==================== 16. MARKDOWN EDITOR ====================
  T['markdown-editor'] = (el, ctx) => {
    let saved = '';
    try { saved = localStorage.getItem('pk_md_draft') || ''; } catch {}
    if (!saved) saved = `# iSmartUtilityKit Markdown\n\nWrite **bold**, *italic*, \`inline code\`, or [links](https://example.org).\n\n> Everything stays in your browser.\n\n- Edit, Split, or Preview mode\n- Remote images blocked by default\n- Export clean HTML or \`.md\`\n\n\`\`\`js\nconsole.log('Hello local world!');\n\`\`\``;
    el.innerHTML = `
      <div class="studio-card">
        <div class="toolbar">
          <div class="tabs"><button class="tab-btn" data-v="edit">Edit</button><button class="tab-btn active" data-v="split">Split</button><button class="tab-btn" data-v="preview">Preview</button></div>
          <label class="check-row small"><input type="checkbox" id="mdRemote">Load remote images</label>
          <button class="btn btn-sm" id="mdCopyHtml">Copy HTML</button>
          <button class="btn btn-sm" id="mdDlHtml">Export HTML</button>
          <button class="btn btn-sm btn-accent" id="mdDlMd">Export .md</button>
        </div>
        <div class="studio-grid-2" id="mdGrid">
          <textarea class="textarea" id="mdIn" rows="13">${ctx.esc(saved)}</textarea>
          <div class="md-preview" id="mdPrev"></div>
        </div>
        <div class="status-bar"><span id="mdStats"></span></div>
      </div>`;
    const renderMd = (src) => {
      const allowImg = el.querySelector('#mdRemote').checked;
      let s = ctx.esc(src);
      s = s.replace(/```[\s\S]*?```/g, (m) => `<pre><code>${m.replace(/^```\w*\n?|```$/g,'')}</code></pre>`);
      s = s.replace(/^### (.+)$/gm, '<h3>$1</h3>').replace(/^## (.+)$/gm, '<h2>$1</h2>').replace(/^# (.+)$/gm, '<h1>$1</h1>');
      s = s.replace(/^&gt; (.+)$/gm, '<blockquote>$1</blockquote>');
      s = s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>').replace(/`([^`]+)`/g, '<code>$1</code>');
      s = s.replace(/!\[([^\]]*)\]\((https?:\/\/[^\s)]+)\)/g, allowImg ? '<img src="$2" alt="$1" style="max-width:100%">' : '<span class="badge-pill">Blocked remote image: $1</span>');
      s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" class="inline-link">$1</a>');
      s = s.replace(/^- (.+)$/gm, '<li>$1</li>').replace(/(<li>.*<\/li>\n?)+/g, (m) => `<ul>${m}</ul>`);
      return s.replace(/\n{2,}/g, '<br><br>');
    };
    const update = () => {
      const txt = el.querySelector('#mdIn').value;
      try { localStorage.setItem('pk_md_draft', txt); } catch {}
      el.querySelector('#mdPrev').innerHTML = renderMd(txt);
      const words = txt.trim() ? txt.trim().split(/\s+/).length : 0;
      el.querySelector('#mdStats').textContent = `${words} words · ${txt.split('\n').length} lines · ~${Math.max(1, Math.ceil(words / 200))} min read · draft autosaved`;
    };
    el.querySelectorAll('[data-v]').forEach((b) => b.onclick = () => {
      el.querySelectorAll('[data-v]').forEach((x) => x.classList.remove('active')); b.classList.add('active');
      const v = b.dataset.v, grid = el.querySelector('#mdGrid');
      el.querySelector('#mdIn').classList.toggle('hidden', v === 'preview');
      el.querySelector('#mdPrev').classList.toggle('hidden', v === 'edit');
      grid.style.gridTemplateColumns = v === 'split' ? '' : '1fr';
    });
    el.querySelector('#mdIn').oninput = update; el.querySelector('#mdRemote').onchange = update;
    el.querySelector('#mdCopyHtml').onclick = () => { navigator.clipboard?.writeText(el.querySelector('#mdPrev').innerHTML).catch(()=>{}); ctx.toast('Copied HTML'); };
    el.querySelector('#mdDlHtml').onclick = () => ctx.downloadText(`<!doctype html><meta charset="utf-8"><title>Markdown</title>${el.querySelector('#mdPrev').innerHTML}`, 'document.html', 'text/html');
    el.querySelector('#mdDlMd').onclick = () => ctx.downloadText(el.querySelector('#mdIn').value, 'document.md', 'text/markdown');
    if (ctx.droppedFile) ctx.droppedFile.text().then((t) => { el.querySelector('#mdIn').value = t; update(); }); else update();
  };

  // ==================== 17. TEXT CLEANER & COUNTER ====================
  T['text-cleaner'] = (el, ctx) => {
    el.innerHTML = `
      <div class="studio-card">
        <div class="toolbar">
          <button class="btn btn-sm" id="tcUp">UPPER</button>
          <button class="btn btn-sm" id="tcLo">lower</button>
          <button class="btn btn-sm" id="tcTi">Title Case</button>
          <button class="btn btn-sm" id="tcTrim">Trim Spaces</button>
          <button class="btn btn-sm" id="tcBlank">Drop Blank Lines</button>
          <button class="btn btn-sm" id="tcDedupe">Dedupe Lines</button>
          <button class="btn btn-sm" id="tcSort">Sort A–Z</button>
          <button class="btn btn-sm btn-accent" id="tcCopy">Copy</button>
        </div>
        <textarea class="textarea" id="tcIn" rows="9">hello   world\n\nbanana\napple\nbanana\n  iSmartUtilityKit runs locally!  </textarea>
        <div class="status-bar" id="tcStats"></div>
      </div>`;
    const inp = el.querySelector('#tcIn');
    const stats = () => {
      const t = inp.value, w = t.trim() ? t.trim().split(/\s+/).length : 0;
      el.querySelector('#tcStats').textContent = `${t.length} chars · ${t.replace(/\s/g,'').length} no-space · ${w} words · ${t.split('\n').length} lines`;
    };
    el.querySelector('#tcUp').onclick = () => { inp.value = inp.value.toUpperCase(); stats(); };
    el.querySelector('#tcLo').onclick = () => { inp.value = inp.value.toLowerCase(); stats(); };
    el.querySelector('#tcTi').onclick = () => { inp.value = inp.value.replace(/\b\w/g, (c) => c.toUpperCase()); stats(); };
    el.querySelector('#tcTrim').onclick = () => { inp.value = inp.value.split('\n').map((l) => l.trim().replace(/\s+/g,' ')).join('\n'); stats(); };
    el.querySelector('#tcBlank').onclick = () => { inp.value = inp.value.split('\n').filter((l) => l.trim()).join('\n'); stats(); };
    el.querySelector('#tcDedupe').onclick = () => { inp.value = [...new Set(inp.value.split('\n'))].join('\n'); stats(); };
    el.querySelector('#tcSort').onclick = () => { inp.value = inp.value.split('\n').sort((a,b) => a.localeCompare(b)).join('\n'); stats(); };
    el.querySelector('#tcCopy').onclick = () => { navigator.clipboard?.writeText(inp.value).catch(()=>{}); ctx.toast('Copied cleaned text'); };
    inp.oninput = stats; stats();
  };
})();
