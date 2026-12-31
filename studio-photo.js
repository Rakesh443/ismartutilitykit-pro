/* iSmartUtilityKit v4.0 — Photo & Image Studio Pro (Photoshop-style multi-layer editor, curves, histogram, blend modes, retouch/paint/clone/magic-wand, crop/mockup/transform, multi-format export) */
(() => {
  'use strict';
  const T = (window.PK_TOOLS = window.PK_TOOLS || {});
  const uid = () => 'L' + Math.random().toString(36).slice(2, 9);
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

  const BLEND_MODES = [
    'source-over', 'multiply', 'screen', 'overlay', 'darken', 'lighten',
    'color-dodge', 'color-burn', 'hard-light', 'soft-light', 'difference',
    'exclusion', 'hue', 'saturation', 'color', 'luminosity'
  ];
  const BLEND_LABEL = {
    'source-over': 'Normal', multiply: 'Multiply', screen: 'Screen', overlay: 'Overlay',
    darken: 'Darken', lighten: 'Lighten', 'color-dodge': 'Color Dodge', 'color-burn': 'Color Burn',
    'hard-light': 'Hard Light', 'soft-light': 'Soft Light', difference: 'Difference',
    exclusion: 'Exclusion', hue: 'Hue', saturation: 'Saturation', color: 'Color', luminosity: 'Luminosity'
  };
  const DEFAULT_ADJ = () => ({
    exposure: 0, brightness: 0, contrast: 0, saturation: 0, vibrance: 0,
    temp: 0, tint: 0, hue: 0, shadows: 0, highlights: 0,
    sharpness: 0, blur: 0, vignette: 0, grain: 0, fade: 0,
    fx: 'none', duo1: '#1e1b4b', duo2: '#facc15', posterize: 6, pixelate: 10,
    curves: [0, 64, 128, 192, 255] // 5-point master tone curve (input 0,64,128,192,255)
  });
  const PRESETS = {
    Natural: {},
    'Auto Vivid': { contrast: 14, vibrance: 24, shadows: 14, sharpness: 15 },
    Cinematic: { contrast: 18, temp: -14, shadows: -10, highlights: -16, vignette: 35, fade: 12 },
    'Warm Film': { temp: 26, tint: 6, saturation: -8, fade: 22, grain: 14, vignette: 24 },
    'Moody B&W': { fx: 'bw', contrast: 28, shadows: -14, vignette: 30, grain: 12 },
    Vintage: { fx: 'sepia', fade: 24, contrast: -6, vignette: 38, grain: 18 },
    Cyberpunk: { fx: 'duotone', duo1: '#1e1b4b', duo2: '#ec4899', contrast: 20 },
    Blueprint: { fx: 'sketch', contrast: 12 },
    Retro8Bit: { fx: 'pixel', pixelate: 8, posterize: 5 }
  };

  function buildCurveLUT(pts) {
    // Smooth piecewise-linear + Catmull-Rom interpolation across 5 anchors [0,64,128,192,255]
    const lut = new Uint8ClampedArray(256);
    const xs = [0, 64, 128, 192, 255];
    const ys = pts.map((v) => clamp(v, 0, 255));
    for (let x = 0; x < 256; x++) {
      let s = 0;
      while (s < 3 && x > xs[s + 1]) s++;
      const x0 = xs[s], x1 = xs[s + 1];
      const t = (x - x0) / Math.max(1, x1 - x0);
      const y0 = ys[Math.max(0, s - 1)], y1 = ys[s], y2 = ys[s + 1], y3 = ys[Math.min(4, s + 2)];
      const t2 = t * t, t3 = t2 * t;
      const v = 0.5 * ((2 * y1) + (-y0 + y2) * t + (2 * y0 - 5 * y1 + 4 * y2 - y3) * t2 + (-y0 + 3 * y1 - 3 * y2 + y3) * t3);
      lut[x] = Math.round(clamp(v, 0, 255));
    }
    return lut;
  }

  function makeSamplePhotoCanvas(w = 960, h = 600) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    const sky = g.createLinearGradient(0, 0, 0, h * 0.65);
    sky.addColorStop(0, '#0f172a'); sky.addColorStop(0.45, '#3b82f6'); sky.addColorStop(0.82, '#fb923c'); sky.addColorStop(1, '#fef08a');
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    // Sun + glow
    const sun = g.createRadialGradient(w * 0.66, h * 0.42, 18, w * 0.66, h * 0.42, 220);
    sun.addColorStop(0, 'rgba(255,253,230,1)'); sun.addColorStop(0.28, 'rgba(253,224,71,0.75)'); sun.addColorStop(1, 'rgba(251,146,60,0)');
    g.fillStyle = sun; g.fillRect(0, 0, w, h);
    // Clouds
    g.fillStyle = 'rgba(255,255,255,0.22)';
    [[140,120,180,30],[360,155,240,26],[720,100,200,24]].forEach(([x,y,rw,rh]) => { g.beginPath(); g.ellipse(x,y,rw,rh,0,0,Math.PI*2); g.fill(); });
    // Layered mountain ridges
    const ridge = (yBase, amp, freq, col, seed) => {
      g.fillStyle = col; g.beginPath(); g.moveTo(0, h);
      for (let x = 0; x <= w; x += 12) {
        const y = yBase - Math.abs(Math.sin(x * freq + seed)) * amp - Math.sin(x * freq * 2.3 + seed) * (amp * 0.25);
        g.lineTo(x, y);
      }
      g.lineTo(w, h); g.closePath(); g.fill();
    };
    ridge(h * 0.62, 125, 0.0042, '#475569', 0.4);
    ridge(h * 0.70, 95, 0.0055, '#1e293b', 1.9);
    ridge(h * 0.78, 52, 0.007, '#0f172a', 3.1);
    // Water reflection
    const sea = g.createLinearGradient(0, h * 0.78, 0, h);
    sea.addColorStop(0, '#1e3a5f'); sea.addColorStop(1, '#090d16');
    g.fillStyle = sea; g.fillRect(0, h * 0.78, w, h * 0.22);
    for (let i = 0; i < 18; i++) {
      const y = h * 0.79 + i * 7.5;
      g.fillStyle = `rgba(253,224,71,${0.32 - i * 0.014})`;
      g.fillRect(w * 0.66 - (55 - i * 1.6), y, (110 - i * 3.2), 2.5);
    }
    return c;
  }

  function applyConvolution(data, w, h, kernel, strength) {
    const src = new Uint8ClampedArray(data);
    const s = strength;
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        let r = 0, g = 0, b = 0, k = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const i = ((y + dy) * w + (x + dx)) * 4;
          const wt = kernel[k++];
          r += src[i] * wt; g += src[i + 1] * wt; b += src[i + 2] * wt;
        }
        const idx = (y * w + x) * 4;
        data[idx] = clamp(src[idx] * (1 - s) + r * s, 0, 255);
        data[idx + 1] = clamp(src[idx + 1] * (1 - s) + g * s, 0, 255);
        data[idx + 2] = clamp(src[idx + 2] * (1 - s) + b * s, 0, 255);
      }
    }
  }

  function buildIcoFromCanvas(cv, sizes = [16, 32, 48]) {
    const pngs = sizes.map((sz) => {
      const c = document.createElement('canvas'); c.width = sz; c.height = sz;
      const g = c.getContext('2d');
      const sc = Math.max(sz / cv.width, sz / cv.height);
      const dw = cv.width * sc, dh = cv.height * sc;
      g.drawImage(cv, (sz - dw) / 2, (sz - dh) / 2, dw, dh);
      const b64 = c.toDataURL('image/png').split(',')[1];
      const bin = atob(b64), arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      return { sz, arr };
    });
    const hdrSize = 6 + pngs.length * 16;
    const total = hdrSize + pngs.reduce((s, p) => s + p.arr.length, 0);
    const out = new Uint8Array(total), dv = new DataView(out.buffer);
    dv.setUint16(0, 0, true); dv.setUint16(2, 1, true); dv.setUint16(4, pngs.length, true);
    let off = hdrSize;
    pngs.forEach((p, i) => {
      const e = 6 + i * 16;
      out[e] = p.sz >= 256 ? 0 : p.sz; out[e + 1] = p.sz >= 256 ? 0 : p.sz;
      dv.setUint16(e + 4, 1, true); dv.setUint16(e + 6, 32, true);
      dv.setUint32(e + 8, p.arr.length, true); dv.setUint32(e + 12, off, true);
      out.set(p.arr, off); off += p.arr.length;
    });
    return new Blob([out], { type: 'image/x-icon' });
  }

  T['photo-studio-pro'] = (box, ctx) => {
    const esc = ctx.esc;
    let docW = 960, docH = 600, bgMode = 'transparent';
    let layers = []; // { id, name, type: 'raster'|'text'|'shape'|'fill', visible, locked, opacity, blend, x, y, w, h, canvas?, text?, font?, size?, color?, shape?, fill?, stroke?, sw? }
    let selId = null;
    let adj = DEFAULT_ADJ();
    let tool = 'move'; // move | brush | eraser | bucket | wand | text | rect | ellipse | arrow | crop | pixelbox | dropper | zoom
    let brush = { size: 18, color: '#facc15', opacity: 1, hardness: 0.85, wandTol: 36, font: 'system-ui, sans-serif', fontSize: 54 };
    let zoom = 0.82;
    let splitCompare = false, splitPos = 0.5;
    let panelTab = 'adjust'; // adjust | layers | transform | fx
    let undoStack = [], redoStack = [];
    let cropRect = null, drag = null, activeModal = null;
    let lastComposite = document.createElement('canvas');
    let rawComposite = document.createElement('canvas'); // pre-adjustment for before/after compare
    let thumbUrls = new Map();
    let wm = { on: false, text: '© iSmartUtilityKit', pos: 'br', opacity: 0.45, color: '#ffffff', size: 22 };
    let mockup = 'none'; // none | macos | phone | laptop

    const getLayer = (id = selId) => layers.find((l) => l.id === id) || null;
    const snapLayer = (l) => {
      const base = { ...l }; delete base.canvas;
      if (l.canvas) base.dataUrl = l.canvas.toDataURL('image/png');
      return base;
    };
    const pushUndo = () => {
      try {
        undoStack.push({ docW, docH, adj: JSON.parse(JSON.stringify(adj)), layers: layers.map(snapLayer), selId });
        if (undoStack.length > 18) undoStack.shift();
        redoStack.length = 0;
        syncUndoButtons();
      } catch {}
    };
    const restoreSnap = async (snap) => {
      docW = snap.docW; docH = snap.docH; adj = snap.adj; selId = snap.selId;
      const rebuilt = [];
      for (const s of snap.layers) {
        const l = { ...s }; delete l.dataUrl;
        if (s.dataUrl) {
          const cv = document.createElement('canvas');
          await new Promise((r) => { const im = new Image(); im.onload = () => { cv.width = im.width; cv.height = im.height; cv.getContext('2d').drawImage(im, 0, 0); r(); }; im.src = s.dataUrl; });
          l.canvas = cv;
        }
        rebuilt.push(l);
      }
      layers = rebuilt;
      renderAll();
    };

    const TOOLS = [
      ['move', '↖', 'Move', 'V'], ['crop', '⌗', 'Crop', 'C'], ['brush', '🖌', 'Brush', 'B'],
      ['eraser', '⌫', 'Erase', 'E'], ['bucket', '▤', 'Fill', 'G'], ['wand', '✦', 'Wand', 'W'],
      ['text', 'T', 'Text', 'T'], ['rect', '▢', 'Rect', 'U'], ['ellipse', '◯', 'Oval', 'O'],
      ['arrow', '↗', 'Arrow', 'A'], ['pixelbox', '▦', 'Blur', 'X'], ['dropper', '◉', 'Pick', 'I']
    ];

    box.innerHTML = `<div class="pro-shell" id="pspShell">
      <div class="pro-topbar">
        <div class="toolbar" style="gap:5px">
          <label class="btn btn-sm btn-yellow" style="cursor:pointer">Open Image<input type="file" accept="image/*" id="pspOpen" class="sr-only"></label>
          <label class="btn btn-sm" style="cursor:pointer">+ Layer<input type="file" accept="image/*" id="pspAddImg" class="sr-only"></label>
          <button type="button" class="wb-btn" id="pspSample" title="Load sample landscape">Sample</button>
          <button type="button" class="wb-btn" id="pspNew" title="New blank canvas">New</button>
          <button type="button" class="wb-btn" id="pspLoadProj" title="Open .iskimg project">Open Proj</button>
          <input type="file" accept=".iskimg,.json" id="pspProjInp" class="sr-only">
          <span class="ped-vsep"></span>
          <button type="button" class="wb-btn" id="pspUndo" title="Undo (Ctrl+Z)">↩</button>
          <button type="button" class="wb-btn" id="pspRedo" title="Redo (Ctrl+Shift+Z)">↪</button>
          <button type="button" class="wb-btn" id="pspCmp" title="Before / After Split Compare">◫ Compare</button>
        </div>
        <div class="toolbar" style="gap:5px">
          <button type="button" class="wb-btn" id="pspZm">−</button>
          <button type="button" class="wb-btn mono" id="pspZv" style="min-width:48px">82%</button>
          <button type="button" class="wb-btn" id="pspZp">+</button>
          <button type="button" class="wb-btn" id="pspFit">Fit</button>
          <span class="ped-vsep"></span>
          <button type="button" class="btn btn-sm" id="pspSaveProj">Save Proj</button>
          <button type="button" class="btn btn-sm btn-dark" id="pspExport">Export / Convert…</button>
        </div>
      </div>

      <div class="pro-subbar" id="pspOptBar">
        <span class="badge-pill badge-lavender" id="pspToolLbl">Move</span>
        <label class="small">Color <input type="color" id="pspCol" value="${brush.color}" style="vertical-align:middle;width:26px;height:22px;padding:0;border:0"></label>
        <label class="small">Size <input type="range" id="pspSz" min="2" max="120" value="${brush.size}" style="width:76px;vertical-align:middle"> <span class="mono" id="pspSzV">${brush.size}px</span></label>
        <label class="small">Opacity <input type="range" id="pspOp" min="0.05" max="1" step="0.05" value="1" style="width:70px;vertical-align:middle"></label>
        <label class="small">Wand Tol <input type="number" class="input" id="pspTol" min="4" max="120" value="${brush.wandTol}" style="width:52px;padding:2px 5px;font-size:11px"></label>
        <button type="button" class="btn btn-sm btn-yellow hidden" id="pspApplyCrop">Apply Crop</button>
        <button type="button" class="btn btn-sm hidden" id="pspCancelCrop">Cancel</button>
        <span class="small muted" id="pspHint" style="margin-left:auto">Drag active layer · switch tools on left rail</span>
      </div>

      <div class="pro-work-3">
        <aside class="pro-rail" id="pspRail">
          ${TOOLS.map(([id, ico, lbl, hk]) => `<button type="button" class="pro-tool${tool === id ? ' active' : ''}" data-t="${id}" title="${lbl} (${hk})">${ico}<span>${lbl}</span></button>`).join('')}
        </aside>

        <main class="pro-viewport" id="pspViewport">
          <div class="pro-canvas-wrap" id="pspWrap">
            <canvas id="pspCv"></canvas>
          </div>
        </main>

        <aside class="pro-panel">
          <div class="pro-panel-tabs">
            <button type="button" class="pro-ptab active" data-pt="adjust">Adjust</button>
            <button type="button" class="pro-ptab" data-pt="layers">Layers</button>
            <button type="button" class="pro-ptab" data-pt="fx">Effects</button>
            <button type="button" class="pro-ptab" data-pt="transform">Size/WM</button>
          </div>
          <div id="pspPanelBody"></div>
        </aside>
      </div>

      <div class="pro-status">
        <span class="mono" id="pspDim">${docW} × ${docH} px · ${layers.length} layer(s)</span>
        <span class="small muted" id="pspCursor">Ready · zero uploads</span>
      </div>

      <div class="pro-modal-bg hidden" id="pspModalBg"><div class="pro-modal" id="pspModalBox"></div></div>
    </div>`;

    const q = (s) => box.querySelector(s);
    const cv = q('#pspCv');

    const syncUndoButtons = () => { q('#pspUndo').disabled = !undoStack.length; q('#pspRedo').disabled = !redoStack.length; };

    function loadSampleLayers() {
      const sample = makeSamplePhotoCanvas(960, 600);
      docW = 960; docH = 600; adj = DEFAULT_ADJ(); mockup = 'none'; cropRect = null;
      layers = [
        { id: uid(), name: 'Background Landscape', type: 'raster', visible: true, locked: false, opacity: 1, blend: 'source-over', x: 0, y: 0, w: 960, h: 600, canvas: sample },
        { id: uid(), name: 'Headline Text', type: 'text', visible: true, locked: false, opacity: 0.96, blend: 'source-over', x: 52, y: 48, w: 420, h: 86, text: 'GOLDEN HOUR', font: 'Georgia, serif', size: 52, color: '#fef9c3' }
      ];
      selId = layers[0].id; undoStack = []; redoStack = [];
      fitZoom(); renderAll();
    }

    function fitZoom() {
      const vp = q('#pspViewport'); if (!vp) return;
      const vw = Math.max(240, vp.clientWidth - 48), vh = Math.max(240, vp.clientHeight - 44);
      zoom = clamp(Math.min(vw / docW, vh / docH), 0.15, 2.5);
      q('#pspZv').textContent = `${Math.round(zoom * 100)}%`;
      applyCanvasDisplaySize();
    }
    const applyCanvasDisplaySize = () => {
      cv.style.width = `${Math.round(cv.width * zoom)}px`;
      cv.style.height = `${Math.round(cv.height * zoom)}px`;
    };

    function compositeRaw() {
      const c = rawComposite; c.width = docW; c.height = docH;
      const g = c.getContext('2d'); g.clearRect(0, 0, docW, docH);
      if (bgMode === 'white') { g.fillStyle = '#ffffff'; g.fillRect(0, 0, docW, docH); }
      else if (bgMode === 'dark') { g.fillStyle = '#0f172a'; g.fillRect(0, 0, docW, docH); }
      for (const l of layers) {
        if (!l.visible) continue;
        g.save();
        g.globalAlpha = l.opacity ?? 1;
        g.globalCompositeOperation = l.blend || 'source-over';
        if (l.type === 'raster' && l.canvas) g.drawImage(l.canvas, l.x, l.y, l.w, l.h);
        else if (l.type === 'fill') { g.fillStyle = l.fill || '#3554f5'; g.fillRect(0, 0, docW, docH); }
        else if (l.type === 'text') {
          g.fillStyle = l.color || '#ffffff';
          g.font = `${l.bold ? '700 ' : '800 '}${l.size || 48}px ${l.font || 'system-ui, sans-serif'}`;
          g.textBaseline = 'top';
          g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = 10;
          String(l.text || '').split('\n').forEach((ln, i) => g.fillText(ln, l.x, l.y + i * (l.size || 48) * 1.18));
        } else if (l.type === 'shape') {
          g.strokeStyle = l.stroke || '#facc15'; g.fillStyle = l.fill || '#facc15'; g.lineWidth = l.sw || 4;
          if (l.shape === 'rect') { if (l.fillOn) g.fillRect(l.x, l.y, l.w, l.h); g.strokeRect(l.x, l.y, l.w, l.h); }
          else if (l.shape === 'ellipse') { g.beginPath(); g.ellipse(l.x + l.w / 2, l.y + l.h / 2, Math.abs(l.w / 2), Math.abs(l.h / 2), 0, 0, Math.PI * 2); if (l.fillOn) g.fill(); g.stroke(); }
          else if (l.shape === 'arrow') {
            const x1 = l.x, y1 = l.y, x2 = l.x + l.w, y2 = l.y + l.h;
            g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
            const ang = Math.atan2(y2 - y1, x2 - x1), sz = 16;
            g.beginPath(); g.moveTo(x2, y2); g.lineTo(x2 - sz * Math.cos(ang - 0.45), y2 - sz * Math.sin(ang - 0.45)); g.lineTo(x2 - sz * Math.cos(ang + 0.45), y2 - sz * Math.sin(ang + 0.45)); g.closePath(); g.fill();
          }
        }
        g.restore();
      }
      return c;
    }

    function applyAdjustments(srcCanvas) {
      const c = lastComposite; c.width = srcCanvas.width; c.height = srcCanvas.height;
      const g = c.getContext('2d');
      // Native blur filter pass if > 0
      g.filter = adj.blur > 0 ? `blur(${adj.blur}px)` : 'none';
      if (adj.fx === 'pixel') {
        const ps = Math.max(2, adj.pixelate || 10);
        const pw = Math.max(8, Math.round(c.width / ps)), ph = Math.max(8, Math.round(c.height / ps));
        const tc = document.createElement('canvas'); tc.width = pw; tc.height = ph;
        tc.getContext('2d').drawImage(srcCanvas, 0, 0, pw, ph);
        g.imageSmoothingEnabled = false; g.drawImage(tc, 0, 0, c.width, c.height); g.imageSmoothingEnabled = true;
      } else {
        g.drawImage(srcCanvas, 0, 0);
      }
      g.filter = 'none';
      const w = c.width, h = c.height;
      const needPix = adj.exposure || adj.brightness || adj.contrast || adj.saturation || adj.vibrance || adj.temp || adj.tint || adj.hue || adj.shadows || adj.highlights || adj.sharpness || adj.grain || adj.fade || adj.fx !== 'none' || adj.curves.some((v, i) => v !== [0, 64, 128, 192, 255][i]);
      if (needPix) {
        const id = g.getImageData(0, 0, w, h), d = id.data;
        if (adj.sharpness > 0) applyConvolution(d, w, h, [0, -1, 0, -1, 5, -1, 0, -1, 0], clamp(adj.sharpness / 100, 0, 1));
        if (adj.fx === 'sketch') {
          const copy = new Uint8ClampedArray(d);
          for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
            const idx = (y * w + x) * 4, l = 0.299 * copy[idx] + 0.587 * copy[idx + 1] + 0.114 * copy[idx + 2];
            const lr = 0.299 * copy[idx + 4] + 0.587 * copy[idx + 5] + 0.114 * copy[idx + 6];
            const ld = 0.299 * copy[idx + w * 4] + 0.587 * copy[idx + w * 4 + 1] + 0.114 * copy[idx + w * 4 + 2];
            const e = clamp(255 - (Math.abs(l - lr) + Math.abs(l - ld)) * 4.5, 0, 255);
            d[idx] = d[idx + 1] = d[idx + 2] = e;
          }
        }
        const lut = buildCurveLUT(adj.curves);
        const expMul = Math.pow(2, adj.exposure / 50);
        const brAdd = adj.brightness * 2.1;
        const cf = (259 * (adj.contrast * 1.9 + 255)) / (255 * (259 - adj.contrast * 1.9));
        const satMul = 1 + adj.saturation / 100;
        const vib = adj.vibrance / 100;
        const fade = adj.fade * 0.65;
        const grain = adj.grain * 0.7;
        const h2rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
        const d1 = h2rgb(adj.duo1), d2 = h2rgb(adj.duo2);
        const hueRad = (adj.hue * Math.PI) / 180, cosH = Math.cos(hueRad), sinH = Math.sin(hueRad);
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] === 0) continue;
          let r = d[i] * expMul + brAdd, gr = d[i + 1] * expMul + brAdd, b = d[i + 2] * expMul + brAdd;
          // Temperature / tint
          r += adj.temp * 0.9 + adj.tint * 0.3; gr -= adj.tint * 0.6; b -= adj.temp * 0.9;
          // Contrast
          r = cf * (r - 128) + 128; gr = cf * (gr - 128) + 128; b = cf * (b - 128) + 128;
          // Shadows / Highlights
          const lum = (0.299 * r + 0.587 * gr + 0.114 * b) / 255;
          if (adj.shadows) { const sh = (1 - clamp(lum, 0, 1)) ** 2 * adj.shadows * 1.1; r += sh; gr += sh; b += sh; }
          if (adj.highlights) { const hl = clamp(lum, 0, 1) ** 2 * adj.highlights * 1.1; r += hl; gr += hl; b += hl; }
          // Hue rotation matrix
          if (adj.hue) {
            const nr = r * (0.213 + cosH * 0.787 - sinH * 0.213) + gr * (0.715 - cosH * 0.715 - sinH * 0.715) + b * (0.072 - cosH * 0.072 + sinH * 0.928);
            const ng = r * (0.213 - cosH * 0.213 + sinH * 0.143) + gr * (0.715 + cosH * 0.285 + sinH * 0.140) + b * (0.072 - cosH * 0.072 - sinH * 0.283);
            const nb = r * (0.213 - cosH * 0.213 - sinH * 0.787) + gr * (0.715 - cosH * 0.715 + sinH * 0.715) + b * (0.072 + cosH * 0.928 + sinH * 0.072);
            r = nr; gr = ng; b = nb;
          }
          // Saturation + Vibrance
          const l2 = 0.299 * r + 0.587 * gr + 0.114 * b;
          const mx = Math.max(r, gr, b), mn = Math.min(r, gr, b);
          const sm = satMul + vib * (1 - (mx - mn) / 255);
          r = l2 + (r - l2) * sm; gr = l2 + (gr - l2) * sm; b = l2 + (b - l2) * sm;
          // Special FX modes
          if (adj.fx === 'bw') { r = gr = b = l2; }
          else if (adj.fx === 'sepia') { const rr = r * 0.393 + gr * 0.769 + b * 0.189, gg = r * 0.349 + gr * 0.686 + b * 0.168, bb = r * 0.272 + gr * 0.534 + b * 0.131; r = rr; gr = gg; b = bb; }
          else if (adj.fx === 'invert') { r = 255 - r; gr = 255 - gr; b = 255 - b; }
          else if (adj.fx === 'duotone') { const t = clamp(l2 / 255, 0, 1); r = d1[0] + (d2[0] - d1[0]) * t; gr = d1[1] + (d2[1] - d1[1]) * t; b = d1[2] + (d2[2] - d1[2]) * t; }
          else if (adj.fx === 'posterize') { const lv = Math.max(2, adj.posterize || 6) - 1; r = Math.round(r / 255 * lv) / lv * 255; gr = Math.round(gr / 255 * lv) / lv * 255; b = Math.round(b / 255 * lv) / lv * 255; }
          // Master Curve LUT + Fade + Grain
          r = lut[Math.round(clamp(r, 0, 255))]; gr = lut[Math.round(clamp(gr, 0, 255))]; b = lut[Math.round(clamp(b, 0, 255))];
          if (fade) { r = r * (1 - fade / 140) + fade; gr = gr * (1 - fade / 140) + fade; b = b * (1 - fade / 140) + fade; }
          if (grain) { const n = (((i * 2654435761) >>> 24) / 255 - 0.5) * grain; r += n; gr += n; b += n; }
          d[i] = clamp(r, 0, 255); d[i + 1] = clamp(gr, 0, 255); d[i + 2] = clamp(b, 0, 255);
        }
        g.putImageData(id, 0, 0);
      }
      if (adj.vignette > 0) {
        const rad = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.hypot(w, h) * 0.56);
        rad.addColorStop(0, 'rgba(0,0,0,0)'); rad.addColorStop(1, `rgba(0,0,0,${(adj.vignette / 100 * 0.85).toFixed(2)})`);
        g.fillStyle = rad; g.fillRect(0, 0, w, h);
      }
      if (wm.on && wm.text) {
        g.save(); g.globalAlpha = wm.opacity; g.fillStyle = wm.color;
        g.font = `700 ${wm.size}px system-ui, sans-serif`;
        if (wm.pos === 'tile') {
          g.rotate(-Math.PI / 6);
          for (let y = -h; y < h * 2; y += 110) for (let x = -w; x < w * 2; x += 260) g.fillText(wm.text, x, y);
        } else {
          const pad = 22;
          g.textAlign = wm.pos.endsWith('r') ? 'right' : 'left';
          g.textBaseline = wm.pos.startsWith('b') ? 'bottom' : 'top';
          g.fillText(wm.text, wm.pos.endsWith('r') ? w - pad : pad, wm.pos.startsWith('b') ? h - pad : pad);
        }
        g.restore();
      }
      return c;
    }

    function drawStage() {
      const raw = compositeRaw();
      const fin = applyAdjustments(raw);
      // Optional mockup wrapper preview (only affects final display/export)
      const pad = mockup === 'none' ? 0 : 48, chr = mockup === 'macos' ? 34 : 0;
      cv.width = fin.width + pad * 2; cv.height = fin.height + pad * 2 + chr;
      const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height);
      if (mockup !== 'none') {
        const bg = g.createLinearGradient(0, 0, cv.width, cv.height); bg.addColorStop(0, '#6366f1'); bg.addColorStop(1, '#ec4899');
        g.fillStyle = bg; g.fillRect(0, 0, cv.width, cv.height);
        g.save(); g.shadowColor = 'rgba(0,0,0,0.34)'; g.shadowBlur = 32; g.shadowOffsetY = 16;
        g.fillStyle = mockup === 'phone' ? '#111827' : '#f1f5f9';
        g.beginPath(); g.roundRect(pad - (mockup === 'phone' ? 12 : 0), pad - (mockup === 'phone' ? 12 : 0), fin.width + (mockup === 'phone' ? 24 : 0), fin.height + chr + (mockup === 'phone' ? 24 : 0), mockup === 'phone' ? 28 : 12); g.fill(); g.restore();
        if (mockup === 'macos') {
          ['#ef4444', '#f59e0b', '#22c55e'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(pad + 18 + i * 18, pad + 17, 5.5, 0, Math.PI * 2); g.fill(); });
        }
      }
      g.drawImage(fin, pad, pad + chr);
      if (splitCompare && mockup === 'none') {
        const sx = Math.round(cv.width * splitPos);
        g.save(); g.beginPath(); g.rect(0, 0, sx, cv.height); g.clip(); g.drawImage(raw, 0, 0); g.restore();
        g.fillStyle = '#fff'; g.fillRect(sx - 1, 0, 2, cv.height);
        g.fillStyle = 'rgba(15,23,42,0.78)'; g.fillRect(10, 10, 62, 22); g.fillRect(cv.width - 66, 10, 56, 22);
        g.fillStyle = '#fff'; g.font = 'bold 11px system-ui'; g.fillText('BEFORE', 18, 25); g.fillText('AFTER', cv.width - 56, 25);
      }
      if (cropRect) {
        g.save(); g.fillStyle = 'rgba(0,0,0,0.45)';
        g.fillRect(0, 0, cv.width, cropRect.y);
        g.fillRect(0, cropRect.y + cropRect.h, cv.width, cv.height - cropRect.y - cropRect.h);
        g.fillRect(0, cropRect.y, cropRect.x, cropRect.h);
        g.fillRect(cropRect.x + cropRect.w, cropRect.y, cv.width - cropRect.x - cropRect.w, cropRect.h);
        g.strokeStyle = '#facc15'; g.lineWidth = 2; g.strokeRect(cropRect.x, cropRect.y, cropRect.w, cropRect.h); g.restore();
      }
      const sl = getLayer();
      if (sl && tool === 'move' && !splitCompare && !cropRect && sl.type !== 'fill') {
        g.save(); g.strokeStyle = '#3554f5'; g.lineWidth = 2; g.setLineDash([6, 4]);
        g.strokeRect(pad + sl.x, pad + chr + sl.y, sl.w, sl.h); g.restore();
      }
      applyCanvasDisplaySize();
      drawHistogram(fin);
      q('#pspDim').textContent = `${docW} × ${docH} px · ${layers.length} layer(s) · ${Math.round(zoom * 100)}%`;
    }

    function drawHistogram(src) {
      const hc = q('#pspHist'); if (!hc) return;
      const g = hc.getContext('2d'), w = hc.width, h = hc.height;
      const tc = document.createElement('canvas'); tc.width = 160; tc.height = 100;
      const tg = tc.getContext('2d'); tg.drawImage(src, 0, 0, 160, 100);
      const d = tg.getImageData(0, 0, 160, 100).data;
      const hr = new Uint32Array(64), hg = new Uint32Array(64), hb = new Uint32Array(64);
      for (let i = 0; i < d.length; i += 4) { hr[d[i] >> 2]++; hg[d[i + 1] >> 2]++; hb[d[i + 2] >> 2]++; }
      const mx = Math.max(1, ...hr, ...hg, ...hb);
      g.fillStyle = '#0f172a'; g.fillRect(0, 0, w, h);
      [[hr, 'rgba(239,68,68,0.55)'], [hg, 'rgba(34,197,94,0.55)'], [hb, 'rgba(59,130,246,0.55)']].forEach(([arr, col]) => {
        g.fillStyle = col; g.beginPath(); g.moveTo(0, h);
        for (let i = 0; i < 64; i++) g.lineTo((i / 63) * w, h - (arr[i] / mx) * (h - 6));
        g.lineTo(w, h); g.closePath(); g.fill();
      });
    }

    function drawCurveCanvas() {
      const cc = q('#pspCurve'); if (!cc) return;
      const g = cc.getContext('2d'), w = cc.width, h = cc.height;
      g.fillStyle = '#0f172a'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = 1;
      for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / 4); g.lineTo(w, i * h / 4); g.stroke(); }
      const lut = buildCurveLUT(adj.curves);
      g.strokeStyle = '#facc15'; g.lineWidth = 2; g.beginPath();
      for (let x = 0; x < 256; x++) { const px = (x / 255) * w, py = h - (lut[x] / 255) * h; if (x === 0) g.moveTo(px, py); else g.lineTo(px, py); }
      g.stroke();
      const xs = [0, 64, 128, 192, 255];
      xs.forEach((x, i) => {
        const px = (x / 255) * w, py = h - (adj.curves[i] / 255) * h;
        g.fillStyle = '#fff'; g.strokeStyle = '#3554f5'; g.lineWidth = 2;
        g.beginPath(); g.arc(px, py, 5, 0, Math.PI * 2); g.fill(); g.stroke();
      });
    }

    function renderPanel() {
      const body = q('#pspPanelBody'); if (!body) return;
      box.querySelectorAll('.pro-ptab').forEach((b) => b.classList.toggle('active', b.dataset.pt === panelTab));
      if (panelTab === 'adjust') {
        const sl = (k, lbl, mn, mx) => `<div class="pro-sl-row"><span>${lbl}</span><input type="range" min="${mn}" max="${mx}" value="${adj[k]}" data-adj="${k}"><span class="mono" id="pv_${k}">${adj[k]}</span></div>`;
        body.innerHTML = `
          <div class="pro-sec"><div class="pro-sec-head"><span>Live Histogram</span><button type="button" class="wb-link-btn" id="pspAutoLv">Auto-Enhance</button></div><canvas id="pspHist" width="268" height="64" style="width:100%;border-radius:6px"></canvas></div>
          <div class="pro-sec"><div class="pro-sec-head"><span>Presets</span><button type="button" class="wb-link-btn" id="pspResetAdj">Reset All</button></div><div class="pro-grid-3">${Object.keys(PRESETS).map((n) => `<button type="button" class="pro-chip" data-pre="${n}">${n}</button>`).join('')}</div></div>
          <div class="pro-sec"><div class="pro-sec-head"><span>Light &amp; Color</span></div>
            ${sl('exposure', 'Exposure', -100, 100)}${sl('brightness', 'Brightness', -100, 100)}${sl('contrast', 'Contrast', -100, 100)}
            ${sl('highlights', 'Highlights', -100, 100)}${sl('shadows', 'Shadows', -100, 100)}
            ${sl('saturation', 'Saturation', -100, 100)}${sl('vibrance', 'Vibrance', -100, 100)}
            ${sl('temp', 'Warmth', -100, 100)}${sl('tint', 'Tint', -100, 100)}${sl('hue', 'Hue °', -180, 180)}
          </div>
          <div class="pro-sec"><div class="pro-sec-head"><span>Tone Curve (drag dots)</span><button type="button" class="wb-link-btn" id="pspRstCurve">Linear</button></div><canvas id="pspCurve" width="268" height="128" style="width:100%;border-radius:6px;cursor:ns-resize;touch-action:none"></canvas></div>`;
        body.querySelectorAll('[data-adj]').forEach((el) => {
          el.oninput = () => { const k = el.dataset.adj; adj[k] = Number(el.value); q(`#pv_${k}`).textContent = el.value; drawStage(); };
        });
        body.querySelectorAll('[data-pre]').forEach((b) => { b.onclick = () => { pushUndo(); adj = { ...DEFAULT_ADJ(), ...PRESETS[b.dataset.pre] }; renderPanel(); drawStage(); }; });
        q('#pspAutoLv').onclick = () => { pushUndo(); adj = { ...DEFAULT_ADJ(), contrast: 16, vibrance: 22, shadows: 14, highlights: -8, sharpness: 14 }; renderPanel(); drawStage(); ctx.toast('Applied Auto-Enhance'); };
        q('#pspResetAdj').onclick = () => { pushUndo(); adj = DEFAULT_ADJ(); renderPanel(); drawStage(); };
        q('#pspRstCurve').onclick = () => { adj.curves = [0, 64, 128, 192, 255]; drawCurveCanvas(); drawStage(); };
        const cc = q('#pspCurve'); let dragPt = -1;
        const cPt = (e) => { const r = cc.getBoundingClientRect(); return { x: (e.clientX - r.left) * (255 / r.width), y: clamp(255 - (e.clientY - r.top) * (255 / r.height), 0, 255) }; };
        cc.onpointerdown = (e) => { const p = cPt(e), xs = [0, 64, 128, 192, 255]; dragPt = xs.reduce((bi, x, i) => Math.abs(x - p.x) < Math.abs(xs[bi] - p.x) ? i : bi, 0); adj.curves[dragPt] = Math.round(p.y); cc.setPointerCapture(e.pointerId); drawCurveCanvas(); drawStage(); };
        cc.onpointermove = (e) => { if (dragPt < 0) return; adj.curves[dragPt] = Math.round(cPt(e).y); drawCurveCanvas(); drawStage(); };
        cc.onpointerup = () => { dragPt = -1; };
        drawCurveCanvas(); drawHistogram(lastComposite);
      } else if (panelTab === 'layers') {
        const sl = getLayer();
        body.innerHTML = `
          <div class="pro-sec"><div class="pro-sec-head"><span>Add Layer</span></div>
            <div class="pro-grid-3">
              <button type="button" class="pro-chip" id="lyAddBlank">+ Raster</button>
              <button type="button" class="pro-chip" id="lyAddTxt">+ Text</button>
              <button type="button" class="pro-chip" id="lyAddFill">+ Fill</button>
            </div>
            <div class="pro-grid-2">
              <button type="button" class="pro-chip" id="lyDup">Duplicate</button>
              <button type="button" class="pro-chip" id="lyFlat">Flatten All</button>
            </div>
          </div>
          ${sl ? `<div class="pro-sec"><div class="pro-sec-head"><span>Active Layer</span><div style="display:flex;gap:3px"><button type="button" class="wb-btn" id="lyUp">↑</button><button type="button" class="wb-btn" id="lyDn">↓</button><button type="button" class="wb-btn wb-btn-danger" id="lyDel">×</button></div></div>
            <input class="input" id="lyName" value="${esc(sl.name)}" style="padding:4px 7px;font-size:12px">
            <div class="pro-grid-2">
              <select class="select" id="lyBlend" style="padding:4px;font-size:11.5px">${BLEND_MODES.map((m) => `<option value="${m}"${sl.blend === m ? ' selected' : ''}>${BLEND_LABEL[m]}</option>`).join('')}</select>
              <label class="small" style="display:flex;align-items:center;gap:4px">Op <input type="range" id="lyOp" min="0" max="1" step="0.05" value="${sl.opacity}" style="flex:1"></label>
            </div>
            ${sl.type === 'text' ? `<textarea class="textarea" id="lyTxt" rows="2" style="font-family:inherit;font-size:12px">${esc(sl.text)}</textarea>
              <div class="pro-grid-2"><input type="number" class="input" id="lyFsz" value="${sl.size || 48}" min="10" max="240" style="padding:4px;font-size:12px"><input type="color" id="lyFcol" value="${sl.color || '#ffffff'}" style="width:100%;height:30px"></div>` : ''}
            ${sl.type === 'fill' ? `<label class="small">Fill Color <input type="color" id="lyFillC" value="${sl.fill || '#3554f5'}"></label>` : ''}
          </div>` : ''}
          <div class="pro-sec"><div class="pro-sec-head"><span>Stack (${layers.length}) — top renders first</span></div>
            <div class="pro-layers">${[...layers].reverse().map((l) => `<div class="pro-layer${l.id === selId ? ' active' : ''}" data-ly="${l.id}">
              <button type="button" class="wb-btn" data-eye="${l.id}" style="padding:2px 4px;font-size:11px">${l.visible ? '👁' : '🚫'}</button>
              <div class="pro-layer-thumb">${l.type === 'text' ? 'T' : l.type === 'fill' ? '■' : l.type === 'shape' ? '▢' : '🖼'}</div>
              <span class="pro-layer-name">${esc(l.name)}</span>
              <span class="small muted">${Math.round((l.opacity ?? 1) * 100)}%</span>
            </div>`).join('')}</div>
          </div>`;
        q('#lyAddBlank').onclick = () => { pushUndo(); const c = document.createElement('canvas'); c.width = docW; c.height = docH; const l = { id: uid(), name: `Paint Layer ${layers.length + 1}`, type: 'raster', visible: true, locked: false, opacity: 1, blend: 'source-over', x: 0, y: 0, w: docW, h: docH, canvas: c }; layers.push(l); selId = l.id; setTool('brush'); renderAll(); };
        q('#lyAddTxt').onclick = () => { pushUndo(); const l = { id: uid(), name: `Text ${layers.length + 1}`, type: 'text', visible: true, locked: false, opacity: 1, blend: 'source-over', x: 80, y: 120, w: 320, h: 64, text: 'Edit Text', font: 'system-ui, sans-serif', size: 48, color: brush.color }; layers.push(l); selId = l.id; setTool('move'); renderAll(); };
        q('#lyAddFill').onclick = () => { pushUndo(); const l = { id: uid(), name: 'Color Overlay', type: 'fill', visible: true, locked: false, opacity: 0.35, blend: 'overlay', x: 0, y: 0, w: docW, h: docH, fill: brush.color }; layers.push(l); selId = l.id; renderAll(); };
        q('#lyDup').onclick = () => { if (!sl) return; pushUndo(); const cp = { ...sl, id: uid(), name: sl.name + ' copy', x: sl.x + 20, y: sl.y + 20 }; if (sl.canvas) { const c = document.createElement('canvas'); c.width = sl.canvas.width; c.height = sl.canvas.height; c.getContext('2d').drawImage(sl.canvas, 0, 0); cp.canvas = c; } layers.push(cp); selId = cp.id; renderAll(); };
        q('#lyFlat').onclick = () => { pushUndo(); const c = document.createElement('canvas'); c.width = docW; c.height = docH; c.getContext('2d').drawImage(applyAdjustments(compositeRaw()), 0, 0); adj = DEFAULT_ADJ(); layers = [{ id: uid(), name: 'Flattened Image', type: 'raster', visible: true, locked: false, opacity: 1, blend: 'source-over', x: 0, y: 0, w: docW, h: docH, canvas: c }]; selId = layers[0].id; renderAll(); ctx.toast('Flattened all layers & baked adjustments'); };
        body.querySelectorAll('[data-ly]').forEach((row) => { row.onclick = (e) => { if (e.target.dataset.eye) return; selId = row.dataset.ly; renderAll(); }; });
        body.querySelectorAll('[data-eye]').forEach((btn) => { btn.onclick = (e) => { e.stopPropagation(); const l = getLayer(btn.dataset.eye); if (l) { l.visible = !l.visible; renderAll(); } }; });
        if (sl) {
          q('#lyName').oninput = (e) => { sl.name = e.target.value; };
          q('#lyBlend').onchange = (e) => { sl.blend = e.target.value; drawStage(); };
          q('#lyOp').oninput = (e) => { sl.opacity = Number(e.target.value); drawStage(); };
          q('#lyUp').onclick = () => { const i = layers.indexOf(sl); if (i < layers.length - 1) { pushUndo(); [layers[i], layers[i + 1]] = [layers[i + 1], layers[i]]; renderAll(); } };
          q('#lyDn').onclick = () => { const i = layers.indexOf(sl); if (i > 0) { pushUndo(); [layers[i], layers[i - 1]] = [layers[i - 1], layers[i]]; renderAll(); } };
          q('#lyDel').onclick = () => { if (layers.length <= 1) return ctx.toast('Keep at least 1 layer'); pushUndo(); layers = layers.filter((x) => x.id !== sl.id); selId = layers[layers.length - 1].id; renderAll(); };
          const lt = q('#lyTxt'); if (lt) lt.oninput = (e) => { sl.text = e.target.value; drawStage(); };
          const lf = q('#lyFsz'); if (lf) lf.oninput = (e) => { sl.size = Number(e.target.value) || 48; drawStage(); };
          const lc = q('#lyFcol'); if (lc) lc.oninput = (e) => { sl.color = e.target.value; drawStage(); };
          const lfc = q('#lyFillC'); if (lfc) lfc.oninput = (e) => { sl.fill = e.target.value; drawStage(); };
        }
      } else if (panelTab === 'fx') {
        const sl = (k, lbl, mn, mx) => `<div class="pro-sl-row"><span>${lbl}</span><input type="range" min="${mn}" max="${mx}" value="${adj[k]}" data-adj="${k}"><span class="mono" id="pv_${k}">${adj[k]}</span></div>`;
        body.innerHTML = `
          <div class="pro-sec"><div class="pro-sec-head"><span>Detail &amp; Atmosphere</span></div>
            ${sl('sharpness', 'Sharpen', 0, 100)}${sl('blur', 'Blur (px)', 0, 20)}
            ${sl('vignette', 'Vignette', 0, 100)}${sl('grain', 'Film Grain', 0, 100)}${sl('fade', 'Matte Fade', 0, 100)}
          </div>
          <div class="pro-sec"><div class="pro-sec-head"><span>Artistic Filter Mode</span></div>
            <div class="pro-grid-3">${[['none','None'],['bw','B&W'],['sepia','Sepia'],['invert','Invert'],['duotone','Duotone'],['sketch','Sketch'],['pixel','Pixel Art'],['posterize','Posterize']].map(([v, l]) => `<button type="button" class="pro-chip${adj.fx === v ? ' active' : ''}" data-fx="${v}">${l}</button>`).join('')}</div>
            <div class="pro-grid-2"><label class="small">Shadow<input type="color" id="fxD1" value="${adj.duo1}" style="width:100%;height:28px"></label><label class="small">Highlight<input type="color" id="fxD2" value="${adj.duo2}" style="width:100%;height:28px"></label></div>
            ${sl('pixelate', 'Pixel Size', 2, 32)}${sl('posterize', 'Levels', 2, 16)}
          </div>
          <div class="pro-sec"><div class="pro-sec-head"><span>Device Mockup Frame</span></div>
            <div class="pro-grid-3">${[['none','None'],['macos','macOS'],['phone','Phone']].map(([v, l]) => `<button type="button" class="pro-chip${mockup === v ? ' active' : ''}" data-mk="${v}">${l}</button>`).join('')}</div>
          </div>`;
        body.querySelectorAll('[data-adj]').forEach((el) => { el.oninput = () => { const k = el.dataset.adj; adj[k] = Number(el.value); q(`#pv_${k}`).textContent = el.value; drawStage(); }; });
        body.querySelectorAll('[data-fx]').forEach((b) => { b.onclick = () => { adj.fx = b.dataset.fx; renderPanel(); drawStage(); }; });
        body.querySelectorAll('[data-mk]').forEach((b) => { b.onclick = () => { mockup = b.dataset.mk; renderPanel(); drawStage(); }; });
        q('#fxD1').oninput = (e) => { adj.duo1 = e.target.value; drawStage(); };
        q('#fxD2').oninput = (e) => { adj.duo2 = e.target.value; drawStage(); };
      } else {
        body.innerHTML = `
          <div class="pro-sec"><div class="pro-sec-head"><span>Canvas Dimensions</span></div>
            <div class="pro-grid-2"><label class="small">Width (px)<input type="number" class="input" id="tfW" value="${docW}" min="16" max="6000"></label><label class="small">Height (px)<input type="number" class="input" id="tfH" value="${docH}" min="16" max="6000"></label></div>
            <button type="button" class="btn btn-sm btn-yellow" id="tfResize">Resize Canvas &amp; Layers</button>
            <div class="pro-grid-4">
              <button type="button" class="pro-chip" id="tfRotL">↺ 90°</button><button type="button" class="pro-chip" id="tfRotR">↻ 90°</button>
              <button type="button" class="pro-chip" id="tfFlipH">⇄ Flip</button><button type="button" class="pro-chip" id="tfFlipV">⇅ Flip</button>
            </div>
            <div class="pro-grid-3">
              <button type="button" class="pro-chip" data-bg="transparent">Transp</button>
              <button type="button" class="pro-chip" data-bg="white">White</button>
              <button type="button" class="pro-chip" data-bg="dark">Dark</button>
            </div>
          </div>
          <div class="pro-sec"><div class="pro-sec-head"><span>1-Click White BG Remove</span></div>
            <button type="button" class="btn btn-sm" id="tfKillWhite">Remove White from Active Layer</button>
          </div>
          <div class="pro-sec"><div class="pro-sec-head"><span>Watermark Stamp</span></div>
            <label class="check-row small"><input type="checkbox" id="wmOn"${wm.on ? ' checked' : ''}>Enable watermark</label>
            <input class="input" id="wmTxt" value="${esc(wm.text)}" style="padding:5px 7px;font-size:12px">
            <div class="pro-grid-2">
              <select class="select" id="wmPos" style="padding:4px;font-size:11.5px"><option value="br"${wm.pos === 'br' ? ' selected' : ''}>Bottom Right</option><option value="bl"${wm.pos === 'bl' ? ' selected' : ''}>Bottom Left</option><option value="tr"${wm.pos === 'tr' ? ' selected' : ''}>Top Right</option><option value="tl"${wm.pos === 'tl' ? ' selected' : ''}>Top Left</option><option value="tile"${wm.pos === 'tile' ? ' selected' : ''}>Diagonal Tile</option></select>
              <input type="color" id="wmCol" value="${wm.color}" style="width:100%;height:30px">
            </div>
            <label class="small">Opacity (${Math.round(wm.opacity * 100)}%)<input type="range" id="wmOp" min="0.1" max="1" step="0.05" value="${wm.opacity}" style="width:100%"></label>
          </div>`;
        q('#tfResize').onclick = () => {
          const nw = clamp(Number(q('#tfW').value) || docW, 16, 6000), nh = clamp(Number(q('#tfH').value) || docH, 16, 6000);
          pushUndo();
          const sx = nw / docW, sy = nh / docH;
          layers.forEach((l) => { l.x *= sx; l.y *= sy; l.w *= sx; l.h *= sy; if (l.size) l.size = Math.round(l.size * Math.min(sx, sy)); });
          docW = nw; docH = nh; fitZoom(); drawStage();
        };
        const xformAll = (mode) => {
          pushUndo();
          const flat = document.createElement('canvas'); flat.width = mode.startsWith('rot') ? docH : docW; flat.height = mode.startsWith('rot') ? docW : docH;
          const g = flat.getContext('2d'), src = compositeRaw();
          g.save(); g.translate(flat.width / 2, flat.height / 2);
          if (mode === 'rotR') g.rotate(Math.PI / 2); else if (mode === 'rotL') g.rotate(-Math.PI / 2);
          else if (mode === 'flipH') g.scale(-1, 1); else g.scale(1, -1);
          g.drawImage(src, -docW / 2, -docH / 2); g.restore();
          docW = flat.width; docH = flat.height;
          layers = [{ id: uid(), name: 'Transformed Image', type: 'raster', visible: true, locked: false, opacity: 1, blend: 'source-over', x: 0, y: 0, w: docW, h: docH, canvas: flat }];
          selId = layers[0].id; fitZoom(); renderAll();
        };
        q('#tfRotL').onclick = () => xformAll('rotL'); q('#tfRotR').onclick = () => xformAll('rotR');
        q('#tfFlipH').onclick = () => xformAll('flipH'); q('#tfFlipV').onclick = () => xformAll('flipV');
        body.querySelectorAll('[data-bg]').forEach((b) => { b.onclick = () => { bgMode = b.dataset.bg; drawStage(); }; });
        q('#tfKillWhite').onclick = () => {
          const sl = getLayer(); if (!sl || sl.type !== 'raster' || !sl.canvas) return ctx.toast('Select a raster image layer');
          pushUndo(); const g = sl.canvas.getContext('2d'), id = g.getImageData(0, 0, sl.canvas.width, sl.canvas.height), d = id.data;
          const thr = 255 - brush.wandTol;
          for (let i = 0; i < d.length; i += 4) if (Math.min(d[i], d[i + 1], d[i + 2]) >= thr) d[i + 3] = 0;
          g.putImageData(id, 0, 0); drawStage(); ctx.toast('Removed light/white background');
        };
        q('#wmOn').onchange = (e) => { wm.on = e.target.checked; drawStage(); };
        q('#wmTxt').oninput = (e) => { wm.text = e.target.value; drawStage(); };
        q('#wmPos').onchange = (e) => { wm.pos = e.target.value; drawStage(); };
        q('#wmCol').oninput = (e) => { wm.color = e.target.value; drawStage(); };
        q('#wmOp').oninput = (e) => { wm.opacity = Number(e.target.value); drawStage(); };
      }
    }

    function renderAll() { renderPanel(); drawStage(); syncUndoButtons(); }

    const setTool = (t) => {
      tool = t; cropRect = null;
      box.querySelectorAll('#pspRail .pro-tool').forEach((b) => b.classList.toggle('active', b.dataset.t === t));
      q('#pspToolLbl').textContent = TOOLS.find((x) => x[0] === t)?.[2] || t;
      q('#pspApplyCrop').classList.toggle('hidden', t !== 'crop');
      q('#pspCancelCrop').classList.toggle('hidden', t !== 'crop');
      cv.style.cursor = t === 'move' ? 'grab' : t === 'dropper' ? 'copy' : 'crosshair';
      drawStage();
    };

    const canvasPt = (e) => {
      const r = cv.getBoundingClientRect();
      const pad = mockup === 'none' ? 0 : 48, chr = mockup === 'macos' ? 34 : 0;
      return { x: (e.clientX - r.left) * (cv.width / Math.max(1, r.width)) - pad, y: (e.clientY - r.top) * (cv.height / Math.max(1, r.height)) - pad - chr };
    };

    function floodFillErase(layer, startX, startY, tol, mode) {
      const c = layer.canvas, w = c.width, h = c.height, g = c.getContext('2d');
      const sx = clamp(Math.round(startX), 0, w - 1), sy = clamp(Math.round(startY), 0, h - 1);
      const id = g.getImageData(0, 0, w, h), d = id.data, si = (sy * w + sx) * 4;
      const tr = d[si], tg = d[si + 1], tb = d[si + 2];
      const hx = brush.color.replace('#', '');
      const fr = parseInt(hx.slice(0, 2), 16), fg = parseInt(hx.slice(2, 4), 16), fb = parseInt(hx.slice(4, 6), 16);
      const seen = new Uint8Array(w * h), stack = [sy * w + sx]; seen[sy * w + sx] = 1;
      const maxD = tol * 3;
      while (stack.length) {
        const idx = stack.pop(), p = idx * 4;
        if (Math.abs(d[p] - tr) + Math.abs(d[p + 1] - tg) + Math.abs(d[p + 2] - tb) > maxD) continue;
        if (mode === 'erase') d[p + 3] = 0; else { d[p] = fr; d[p + 1] = fg; d[p + 2] = fb; d[p + 3] = 255; }
        const x = idx % w, y = (idx - x) / w;
        if (x > 0 && !seen[idx - 1]) { seen[idx - 1] = 1; stack.push(idx - 1); }
        if (x < w - 1 && !seen[idx + 1]) { seen[idx + 1] = 1; stack.push(idx + 1); }
        if (y > 0 && !seen[idx - w]) { seen[idx - w] = 1; stack.push(idx - w); }
        if (y < h - 1 && !seen[idx + w]) { seen[idx + w] = 1; stack.push(idx + w); }
      }
      g.putImageData(id, 0, 0);
    }

    function ensureRasterLayer() {
      let sl = getLayer();
      if (!sl || sl.type !== 'raster' || !sl.canvas) {
        const c = document.createElement('canvas'); c.width = docW; c.height = docH;
        sl = { id: uid(), name: `Paint Layer ${layers.length + 1}`, type: 'raster', visible: true, locked: false, opacity: 1, blend: 'source-over', x: 0, y: 0, w: docW, h: docH, canvas: c };
        layers.push(sl); selId = sl.id;
      }
      return sl;
    }

    cv.onpointerdown = (e) => {
      const p = canvasPt(e);
      if (splitCompare && mockup === 'none') { splitPos = clamp(p.x / cv.width, 0.05, 0.95); drag = { kind: 'split' }; cv.setPointerCapture(e.pointerId); drawStage(); return; }
      if (tool === 'dropper') {
        const r = cv.getBoundingClientRect(), gx = clamp(Math.round((e.clientX - r.left) * (cv.width / r.width)), 0, cv.width - 1), gy = clamp(Math.round((e.clientY - r.top) * (cv.height / r.height)), 0, cv.height - 1);
        const px = cv.getContext('2d').getImageData(gx, gy, 1, 1).data;
        const hex = '#' + [px[0], px[1], px[2]].map((v) => v.toString(16).padStart(2, '0')).join('');
        brush.color = hex; q('#pspCol').value = hex; ctx.toast(`Picked ${hex}`); setTool('brush'); return;
      }
      if (tool === 'text') {
        pushUndo();
        const l = { id: uid(), name: 'Text Layer', type: 'text', visible: true, locked: false, opacity: 1, blend: 'source-over', x: p.x, y: p.y, w: 300, h: 64, text: 'Your Text', font: brush.font, size: brush.fontSize, color: brush.color };
        layers.push(l); selId = l.id; panelTab = 'layers'; setTool('move'); renderAll(); return;
      }
      if (tool === 'wand' || tool === 'bucket') {
        const sl = ensureRasterLayer(); pushUndo();
        floodFillErase(sl, (p.x - sl.x) * (sl.canvas.width / sl.w), (p.y - sl.y) * (sl.canvas.height / sl.h), brush.wandTol, tool === 'wand' ? 'erase' : 'fill');
        drawStage(); return;
      }
      if (tool === 'brush' || tool === 'eraser') {
        const sl = ensureRasterLayer(); pushUndo();
        drag = { kind: 'paint', layer: sl, last: p };
        cv.setPointerCapture(e.pointerId);
        const lg = sl.canvas.getContext('2d'), sx = sl.canvas.width / sl.w, sy = sl.canvas.height / sl.h;
        lg.save(); lg.globalCompositeOperation = tool === 'eraser' ? 'destination-out' : 'source-over';
        lg.fillStyle = brush.color; lg.globalAlpha = brush.opacity;
        lg.beginPath(); lg.arc((p.x - sl.x) * sx, (p.y - sl.y) * sy, (brush.size / 2) * sx, 0, Math.PI * 2); lg.fill(); lg.restore();
        drawStage(); return;
      }
      if (tool === 'crop' || tool === 'pixelbox' || tool === 'rect' || tool === 'ellipse' || tool === 'arrow') {
        drag = { kind: tool, start: p, cur: p }; cv.setPointerCapture(e.pointerId); return;
      }
      // Move active layer
      const sl = getLayer();
      if (sl) { drag = { kind: 'move', layer: sl, sx: e.clientX, sy: e.clientY, ox: sl.x, oy: sl.y, moved: false }; cv.setPointerCapture(e.pointerId); }
    };

    cv.onpointermove = (e) => {
      const p = canvasPt(e);
      q('#pspCursor').textContent = `X: ${Math.round(p.x)} · Y: ${Math.round(p.y)} px`;
      if (!drag) return;
      if (drag.kind === 'split') { splitPos = clamp(p.x / cv.width, 0.05, 0.95); drawStage(); return; }
      if (drag.kind === 'move') {
        const dx = (e.clientX - drag.sx) / zoom, dy = (e.clientY - drag.sy) / zoom;
        if (!drag.moved) { if (Math.hypot(dx, dy) < 2) return; drag.moved = true; pushUndo(); }
        drag.layer.x = drag.ox + dx; drag.layer.y = drag.oy + dy; drawStage(); return;
      }
      if (drag.kind === 'paint') {
        const sl = drag.layer, lg = sl.canvas.getContext('2d'), sx = sl.canvas.width / sl.w, sy = sl.canvas.height / sl.h;
        lg.save(); lg.globalCompositeOperation = tool === 'eraser' ? 'destination-out' : 'source-over';
        lg.strokeStyle = brush.color; lg.lineWidth = brush.size * sx; lg.lineCap = 'round'; lg.lineJoin = 'round'; lg.globalAlpha = brush.opacity;
        lg.beginPath(); lg.moveTo((drag.last.x - sl.x) * sx, (drag.last.y - sl.y) * sy); lg.lineTo((p.x - sl.x) * sx, (p.y - sl.y) * sy); lg.stroke(); lg.restore();
        drag.last = p; drawStage(); return;
      }
      if (drag.kind === 'crop') {
        cropRect = { x: Math.min(drag.start.x, p.x), y: Math.min(drag.start.y, p.y), w: Math.abs(p.x - drag.start.x), h: Math.abs(p.y - drag.start.y) };
        drawStage();
      } else { drag.cur = p; }
    };

    cv.onpointerup = () => {
      if (!drag) return;
      const d = drag; drag = null;
      if (d.kind === 'rect' || d.kind === 'ellipse' || d.kind === 'arrow') {
        const x = d.kind === 'arrow' ? d.start.x : Math.min(d.start.x, d.cur.x);
        const y = d.kind === 'arrow' ? d.start.y : Math.min(d.start.y, d.cur.y);
        const w = d.kind === 'arrow' ? d.cur.x - d.start.x : Math.abs(d.cur.x - d.start.x);
        const h = d.kind === 'arrow' ? d.cur.y - d.start.y : Math.abs(d.cur.y - d.start.y);
        if (Math.hypot(w, h) > 6) {
          pushUndo();
          const l = { id: uid(), name: d.kind.toUpperCase(), type: 'shape', shape: d.kind, visible: true, locked: false, opacity: 1, blend: 'source-over', x, y, w, h, stroke: brush.color, fill: brush.color, fillOn: false, sw: Math.max(2, Math.round(brush.size / 4)) };
          layers.push(l); selId = l.id; renderAll();
        }
      } else if (d.kind === 'pixelbox') {
        const bx = Math.round(Math.min(d.start.x, d.cur.x)), by = Math.round(Math.min(d.start.y, d.cur.y));
        const bw = Math.round(Math.abs(d.cur.x - d.start.x)), bh = Math.round(Math.abs(d.cur.y - d.start.y));
        if (bw > 8 && bh > 8) {
          const sl = ensureRasterLayer(); pushUndo();
          const tc = document.createElement('canvas'); tc.width = Math.max(2, Math.round(bw / 14)); tc.height = Math.max(2, Math.round(bh / 14));
          const rc = compositeRaw();
          tc.getContext('2d').drawImage(rc, bx, by, bw, bh, 0, 0, tc.width, tc.height);
          const lg = sl.canvas.getContext('2d'); lg.imageSmoothingEnabled = false; lg.drawImage(tc, bx - sl.x, by - sl.y, bw, bh); lg.imageSmoothingEnabled = true;
          drawStage(); ctx.toast('Pixelated privacy region');
        }
      }
      renderPanel();
    };

    q('#pspApplyCrop').onclick = () => {
      if (!cropRect || cropRect.w < 10 || cropRect.h < 10) return ctx.toast('Drag a crop box on the canvas first');
      pushUndo();
      const nx = Math.max(0, Math.round(cropRect.x)), ny = Math.max(0, Math.round(cropRect.y));
      const nw = Math.min(docW - nx, Math.round(cropRect.w)), nh = Math.min(docH - ny, Math.round(cropRect.h));
      layers.forEach((l) => { l.x -= nx; l.y -= ny; });
      docW = nw; docH = nh; cropRect = null; setTool('move'); fitZoom(); renderAll();
    };
    q('#pspCancelCrop').onclick = () => { cropRect = null; setTool('move'); };

    // Topbar & rail controls
    box.querySelectorAll('#pspRail .pro-tool').forEach((b) => { b.onclick = () => setTool(b.dataset.t); });
    box.querySelectorAll('.pro-ptab').forEach((b) => { b.onclick = () => { panelTab = b.dataset.pt; renderPanel(); }; });
    q('#pspCol').oninput = (e) => { brush.color = e.target.value; };
    q('#pspSz').oninput = (e) => { brush.size = Number(e.target.value); q('#pspSzV').textContent = `${brush.size}px`; };
    q('#pspOp').oninput = (e) => { brush.opacity = Number(e.target.value); };
    q('#pspTol').oninput = (e) => { brush.wandTol = Number(e.target.value) || 36; };
    q('#pspUndo').onclick = () => { if (!undoStack.length) return; redoStack.push({ docW, docH, adj: JSON.parse(JSON.stringify(adj)), layers: layers.map(snapLayer), selId }); restoreSnap(undoStack.pop()); };
    q('#pspRedo').onclick = () => { if (!redoStack.length) return; undoStack.push({ docW, docH, adj: JSON.parse(JSON.stringify(adj)), layers: layers.map(snapLayer), selId }); restoreSnap(redoStack.pop()); };
    q('#pspCmp').onclick = () => { splitCompare = !splitCompare; q('#pspCmp').classList.toggle('active', splitCompare); drawStage(); };
    q('#pspZm').onclick = () => { zoom = clamp(zoom * 0.85, 0.15, 4); q('#pspZv').textContent = `${Math.round(zoom * 100)}%`; applyCanvasDisplaySize(); };
    q('#pspZp').onclick = () => { zoom = clamp(zoom * 1.18, 0.15, 4); q('#pspZv').textContent = `${Math.round(zoom * 100)}%`; applyCanvasDisplaySize(); };
    q('#pspZv').onclick = () => { zoom = 1; q('#pspZv').textContent = '100%'; applyCanvasDisplaySize(); };
    q('#pspFit').onclick = fitZoom;
    q('#pspSample').onclick = loadSampleLayers;
    q('#pspNew').onclick = () => { docW = 1080; docH = 1080; bgMode = 'white'; adj = DEFAULT_ADJ(); layers = [{ id: uid(), name: 'Canvas Layer 1', type: 'raster', visible: true, locked: false, opacity: 1, blend: 'source-over', x: 0, y: 0, w: 1080, h: 1080, canvas: Object.assign(document.createElement('canvas'), { width: 1080, height: 1080 }) }]; selId = layers[0].id; fitZoom(); renderAll(); };

    const readImgFile = (file, asNewDoc) => {
      const im = new Image();
      im.onload = () => {
        const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
        c.getContext('2d').drawImage(im, 0, 0);
        if (asNewDoc) {
          docW = c.width; docH = c.height; adj = DEFAULT_ADJ(); mockup = 'none'; cropRect = null;
          layers = [{ id: uid(), name: file.name, type: 'raster', visible: true, locked: false, opacity: 1, blend: 'source-over', x: 0, y: 0, w: docW, h: docH, canvas: c }];
          selId = layers[0].id; undoStack = []; redoStack = []; fitZoom(); renderAll();
        } else {
          pushUndo();
          const sc = Math.min(1, (docW * 0.7) / Math.max(1, c.width));
          const l = { id: uid(), name: file.name, type: 'raster', visible: true, locked: false, opacity: 1, blend: 'source-over', x: Math.round((docW - c.width * sc) / 2), y: Math.round((docH - c.height * sc) / 2), w: Math.round(c.width * sc), h: Math.round(c.height * sc), canvas: c };
          layers.push(l); selId = l.id; renderAll();
        }
      };
      im.src = URL.createObjectURL(file);
    };
    q('#pspOpen').onchange = (e) => { const f = e.target.files?.[0]; if (f) readImgFile(f, true); e.target.value = ''; };
    q('#pspAddImg').onchange = (e) => { const f = e.target.files?.[0]; if (f) readImgFile(f, false); e.target.value = ''; };
    q('#pspSaveProj').onclick = () => {
      const proj = { app: 'iSmartUtilityKit-PhotoPro', docW, docH, bgMode, adj, wm, layers: layers.map(snapLayer) };
      ctx.downloadText(JSON.stringify(proj), 'photo-studio-project.iskimg', 'application/json');
    };
    q('#pspLoadProj').onclick = () => q('#pspProjInp').click();
    q('#pspProjInp').onchange = async (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      try { const proj = JSON.parse(await f.text()); bgMode = proj.bgMode || 'transparent'; wm = proj.wm || wm; await restoreSnap(proj); fitZoom(); ctx.toast('Loaded project'); }
      catch (err) { ctx.toast('Invalid project: ' + err.message); }
    };

    // Export / Convert All-in-One Modal
    q('#pspExport').onclick = () => {
      const bg = q('#pspModalBg'), mb = q('#pspModalBox'); bg.classList.remove('hidden');
      bg.onclick = (e) => { if (e.target === bg) bg.classList.add('hidden'); };
      mb.innerHTML = `<div class="toolbar" style="justify-content:space-between"><strong>Export &amp; Convert Image</strong><button type="button" class="api-x-btn" id="peMClose">×</button></div>
        <div class="pro-grid-2">
          <label class="small">Format<select class="select" id="exFmt">
            <option value="image/png">PNG (Lossless + Alpha)</option>
            <option value="image/jpeg">JPEG (Smallest Photo)</option>
            <option value="image/webp">WebP (Modern Web)</option>
            <option value="image/x-icon">Favicon ICO (16/32/48)</option>
            <option value="application/pdf">PDF Document (pdf-lib)</option>
            <option value="zip-layers">ZIP (All Layers as PNG)</option>
          </select></label>
          <label class="small">Scale<select class="select" id="exSc"><option value="0.5">0.5×</option><option value="1" selected>1× (${cv.width}×${cv.height})</option><option value="2">2× (${cv.width * 2}×${cv.height * 2})</option></select></label>
        </div>
        <label class="small">Quality (<span id="exQV">92</span>%)<input type="range" id="exQ" min="10" max="100" value="92" style="width:100%"></label>
        <div class="small muted">EXIF/GPS metadata is automatically stripped on export.</div>
        <div class="toolbar" style="justify-content:flex-end;gap:6px">
          <button type="button" class="btn btn-sm" id="exMClose2">Cancel</button>
          <button type="button" class="btn btn-sm btn-yellow" id="exMGo">Download File</button>
        </div>`;
      q('#peMClose').onclick = () => bg.classList.add('hidden');
      q('#exMClose2').onclick = () => bg.classList.add('hidden');
      q('#exQ').oninput = () => { q('#exQV').textContent = q('#exQ').value; };
      q('#exMGo').onclick = async () => {
        const fmt = q('#exFmt').value, sc = Number(q('#exSc').value) || 1, qual = (Number(q('#exQ').value) || 92) / 100;
        const prevSel = selId; selId = null; drawStage(); selId = prevSel;
        const out = document.createElement('canvas'); out.width = Math.max(1, Math.round(cv.width * sc)); out.height = Math.max(1, Math.round(cv.height * sc));
        out.getContext('2d').drawImage(cv, 0, 0, out.width, out.height);
        if (fmt === 'image/x-icon') ctx.downloadBlob(buildIcoFromCanvas(out), 'ismart-favicon.ico');
        else if (fmt === 'application/pdf') {
          const L = window.PDFLib, d = await L.PDFDocument.create();
          const b64 = out.toDataURL('image/jpeg', qual).split(',')[1], bin = atob(b64), arr = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
          const img = await d.embedJpg(arr);
          const p = d.addPage([out.width * 0.75, out.height * 0.75]); p.drawImage(img, { x: 0, y: 0, width: p.getWidth(), height: p.getHeight() });
          ctx.downloadBlob(new Blob([await d.save()], { type: 'application/pdf' }), 'ismart-photo-export.pdf');
        } else if (fmt === 'zip-layers' && window.JSZip) {
          const z = new window.JSZip();
          for (let i = 0; i < layers.length; i++) {
            const l = layers[i], lc = document.createElement('canvas'); lc.width = docW; lc.height = docH;
            if (l.canvas) lc.getContext('2d').drawImage(l.canvas, l.x, l.y, l.w, l.h);
            const bl = await new Promise((r) => lc.toBlob(r, 'image/png'));
            z.file(`${i + 1}-${l.name.replace(/[^a-z0-9]/gi, '_')}.png`, bl);
          }
          ctx.downloadBlob(await z.generateAsync({ type: 'blob' }), 'photo-layers.zip');
        } else {
          const ext = fmt === 'image/jpeg' ? 'jpg' : fmt === 'image/webp' ? 'webp' : 'png';
          out.toBlob((bl) => bl && ctx.downloadBlob(bl, `ismart-studio-export.${ext}`), fmt, qual);
        }
        drawStage(); bg.classList.add('hidden');
      };
    };

    if (ctx.droppedFile && ctx.droppedFile.type.startsWith('image/')) readImgFile(ctx.droppedFile, true);
    else loadSampleLayers();
  };
})();
