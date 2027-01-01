/* iSmartUtilityKit Tools E — 12 new studios: Images (3), PDF (2), Data (2), Developer (4), Text (1) */
(() => {
  'use strict';
  const T = (window.PK_TOOLS = window.PK_TOOLS || {});

  function loadImg(fileOrUrl) {
    return new Promise((res, rej) => {
      const im = new Image();
      const isObj = typeof fileOrUrl !== 'string';
      const u = isObj ? URL.createObjectURL(fileOrUrl) : fileOrUrl;
      im.onload = () => { if (isObj) URL.revokeObjectURL(u); res(im); };
      im.onerror = (e) => { if (isObj) URL.revokeObjectURL(u); rej(e); };
      im.src = u;
    });
  }
  function makeSampleBlob(w = 800, h = 500, label = 'iSmartUtilityKit', hue = 225) {
    return new Promise((res) => {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d');
      const gr = g.createLinearGradient(0, 0, w, h);
      gr.addColorStop(0, `hsl(${hue},78%,52%)`);
      gr.addColorStop(0.5, `hsl(${(hue + 55) % 360},75%,58%)`);
      gr.addColorStop(1, `hsl(${(hue + 110) % 360},72%,46%)`);
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,0.16)';
      g.beginPath(); g.arc(w * 0.78, h * 0.25, h * 0.28, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(w * 0.22, h * 0.75, h * 0.22, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff'; g.font = `900 ${Math.round(h * 0.085)}px system-ui,sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, w / 2, h / 2);
      c.toBlob(res, 'image/png');
    });
  }
  function rgbToHex(r, g, b) { return '#' + [r, g, b].map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join(''); }
  function rgbToOklch(r, g, b) {
    const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    const lr = lin(r), lg = lin(g), lb = lin(b);
    const l1 = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
    const m1 = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
    const s1 = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
    const L = 0.2104542553 * l1 + 0.7936177850 * m1 - 0.0040720468 * s1;
    const A = 1.9779984951 * l1 - 2.4285922050 * m1 + 0.4505937099 * s1;
    const B = 0.0259040371 * l1 + 0.7827717662 * m1 - 0.8086757660 * s1;
    const C = Math.hypot(A, B);
    let H = (Math.atan2(B, A) * 180) / Math.PI; if (H < 0) H += 360;
    return `oklch(${(L * 100).toFixed(1)}% ${C.toFixed(3)} ${H.toFixed(1)})`;
  }

  // ==================== 1. IMAGE WATERMARK & STAMP ====================
  T['image-watermark'] = (box, ctx) => {
    const files = [];
    let logoImg = null, previewImg = null;
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <label class="btn btn-yellow">Add Images<input type="file" accept="image/*" multiple id="wmFiles" class="sr-only"></label>
        <button type="button" class="btn" id="wmSample">Load Sample</button>
        <label class="btn btn-sm">Optional Logo<input type="file" accept="image/*" id="wmLogo" class="sr-only"></label>
        <button type="button" class="btn btn-sm" id="wmLogoClr">Clear Logo</button>
        <button type="button" class="btn btn-accent" id="wmDl" style="margin-left:auto">Export PNG / ZIP</button>
      </div>
      <div class="studio-grid-2">
        <div style="display:flex;flex-direction:column;gap:9px">
          <div class="field-group"><label>Watermark Text</label><input class="input" id="wmText" value="© iSmartUtilityKit"></div>
          <div class="studio-grid-2">
            <div class="field-group"><label>Layout</label><select class="select" id="wmMode"><option value="tiled">Tiled Diagonal</option><option value="br">Bottom Right</option><option value="bl">Bottom Left</option><option value="tr">Top Right</option><option value="center">Center</option></select></div>
            <div class="field-group"><label>Color</label><input type="color" id="wmCol" value="#ffffff" style="width:100%;height:36px"></div>
          </div>
          <div class="slider-row"><span class="small" style="min-width:68px">Opacity</span><input type="range" id="wmOp" min="5" max="100" value="38"><span class="slider-val" id="wmOpV">38%</span></div>
          <div class="slider-row"><span class="small" style="min-width:68px">Size</span><input type="range" id="wmSz" min="12" max="120" value="34"><span class="slider-val" id="wmSzV">34px</span></div>
          <div class="slider-row"><span class="small" style="min-width:68px">Angle</span><input type="range" id="wmAng" min="-60" max="60" value="-24"><span class="slider-val" id="wmAngV">-24°</span></div>
          <div class="small muted" id="wmCount">No images loaded yet.</div>
        </div>
        <div class="preview-box"><canvas id="wmC" style="max-width:100%;height:auto;border-radius:8px"></canvas></div>
      </div>
    </div>`;
    const drawOnCanvas = (cv, im) => {
      cv.width = im.naturalWidth; cv.height = im.naturalHeight;
      const g = cv.getContext('2d'); g.drawImage(im, 0, 0);
      const txt = box.querySelector('#wmText').value;
      const mode = box.querySelector('#wmMode').value;
      const op = +box.querySelector('#wmOp').value / 100;
      const sz = Math.round((+box.querySelector('#wmSz').value / 800) * Math.max(im.naturalWidth, im.naturalHeight));
      const ang = (+box.querySelector('#wmAng').value * Math.PI) / 180;
      const col = box.querySelector('#wmCol').value;
      g.save(); g.globalAlpha = op; g.fillStyle = col; g.font = `800 ${Math.max(12, sz)}px system-ui,sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      const drawStamp = (x, y) => {
        g.save(); g.translate(x, y); g.rotate(ang);
        if (logoImg) {
          const lh = Math.max(24, sz * 1.8), lw = (logoImg.naturalWidth / Math.max(1, logoImg.naturalHeight)) * lh;
          g.drawImage(logoImg, -lw / 2, -lh / 2, lw, lh);
        } else {
          g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 4; g.fillText(txt, 0, 0);
        }
        g.restore();
      };
      if (mode === 'tiled') {
        const stepX = Math.max(140, sz * 6.5), stepY = Math.max(110, sz * 4.2);
        for (let y = -stepY; y < cv.height + stepY; y += stepY) {
          for (let x = -stepX; x < cv.width + stepX; x += stepX) drawStamp(x + ((Math.round(y / stepY) % 2) ? stepX / 2 : 0), y);
        }
      } else {
        const pad = Math.max(24, sz * 1.6);
        const pos = { center: [cv.width / 2, cv.height / 2], br: [cv.width - pad * 2, cv.height - pad], bl: [pad * 2, cv.height - pad], tr: [cv.width - pad * 2, pad] }[mode];
        drawStamp(pos[0], pos[1]);
      }
      g.restore();
    };
    const render = () => {
      box.querySelector('#wmOpV').textContent = `${box.querySelector('#wmOp').value}%`;
      box.querySelector('#wmSzV').textContent = `${box.querySelector('#wmSz').value}px`;
      box.querySelector('#wmAngV').textContent = `${box.querySelector('#wmAng').value}°`;
      if (previewImg) drawOnCanvas(box.querySelector('#wmC'), previewImg);
    };
    const loadFiles = async (list) => {
      files.length = 0; for (const f of list) files.push(f);
      previewImg = await loadImg(files[0]);
      box.querySelector('#wmCount').textContent = `${files.length} image${files.length > 1 ? 's' : ''} queued (showing preview of ${files[0].name})`;
      render();
    };
    box.querySelector('#wmFiles').onchange = (e) => e.target.files.length && loadFiles(e.target.files);
    box.querySelector('#wmSample').onclick = async () => {
      const b = await makeSampleBlob(800, 500, 'Watermark Demo', 260);
      await loadFiles([new File([b], 'demo-photo.png', { type: 'image/png' })]);
    };
    box.querySelector('#wmLogo').onchange = async (e) => { if (e.target.files[0]) { logoImg = await loadImg(e.target.files[0]); render(); } };
    box.querySelector('#wmLogoClr').onclick = () => { logoImg = null; render(); };
    ['wmText','wmMode','wmCol','wmOp','wmSz','wmAng'].forEach((id) => box.querySelector(`#${id}`).oninput = render);
    box.querySelector('#wmDl').onclick = async () => {
      if (!files.length) return ctx.toast('Load at least 1 image');
      if (files.length === 1) {
        box.querySelector('#wmC').toBlob((b) => b && ctx.downloadBlob(b, `watermarked-${files[0].name.replace(/\.\w+$/, '')}.png`));
      } else {
        const zip = new JSZip();
        for (const f of files) {
          const im = await loadImg(f), cv = document.createElement('canvas');
          drawOnCanvas(cv, im);
          const bl = await new Promise((r) => cv.toBlob(r, 'image/png'));
          zip.file(`wm-${f.name.replace(/\.\w+$/, '')}.png`, bl);
        }
        ctx.downloadBlob(await zip.generateAsync({ type: 'blob' }), 'watermarked-batch.zip');
      }
    };
    if (ctx.droppedFile) loadFiles([ctx.droppedFile]); else box.querySelector('#wmSample').click();
  };

  // ==================== 2. IMAGE COLLAGE & GRID MAKER ====================
  T['image-collage'] = (box, ctx) => {
    const imgs = [];
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <label class="btn btn-yellow">Add Photos (2–9)<input type="file" accept="image/*" multiple id="clFiles" class="sr-only"></label>
        <button type="button" class="btn" id="clSamples">Load 4 Samples</button>
        <button type="button" class="btn btn-sm" id="clClear">Clear</button>
        <button type="button" class="btn btn-accent" id="clDl" style="margin-left:auto">Export Collage PNG</button>
      </div>
      <div class="studio-grid-2">
        <div style="display:flex;flex-direction:column;gap:9px">
          <div class="studio-grid-2">
            <div class="field-group"><label>Layout</label><select class="select" id="clLay"><option value="auto">Auto Grid</option><option value="row">Horizontal Strip</option><option value="col">Vertical Stack</option><option value="hero">Hero + Side Grid</option></select></div>
            <div class="field-group"><label>Background</label><input type="color" id="clBg" value="#f7f5f0" style="width:100%;height:36px"></div>
          </div>
          <div class="slider-row"><span class="small" style="min-width:68px">Gap</span><input type="range" id="clGap" min="0" max="40" value="14"><span class="slider-val" id="clGapV">14px</span></div>
          <div class="slider-row"><span class="small" style="min-width:68px">Radius</span><input type="range" id="clRad" min="0" max="40" value="16"><span class="slider-val" id="clRadV">16px</span></div>
          <div class="field-group"><label>Caption Footer (optional)</label><input class="input" id="clCap" placeholder="Summer Memories · 2026"></div>
          <div class="small muted" id="clMeta">0 photos</div>
        </div>
        <div class="preview-box"><canvas id="clC" style="max-width:100%;height:auto;border-radius:10px"></canvas></div>
      </div>
    </div>`;
    const drawCover = (g, im, x, y, w, h, rad) => {
      g.save(); g.beginPath(); g.roundRect(x, y, w, h, rad); g.clip();
      const s = Math.max(w / im.naturalWidth, h / im.naturalHeight);
      const dw = im.naturalWidth * s, dh = im.naturalHeight * s;
      g.drawImage(im, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
      g.restore();
    };
    const render = () => {
      const gap = +box.querySelector('#clGap').value, rad = +box.querySelector('#clRad').value;
      const bg = box.querySelector('#clBg').value, lay = box.querySelector('#clLay').value;
      const cap = box.querySelector('#clCap').value.trim();
      box.querySelector('#clGapV').textContent = `${gap}px`; box.querySelector('#clRadV').textContent = `${rad}px`;
      box.querySelector('#clMeta').textContent = `${imgs.length} photo${imgs.length === 1 ? '' : 's'} loaded`;
      const cv = box.querySelector('#clC'); const W = 900, capH = cap ? 54 : 0;
      const n = Math.min(9, imgs.length); if (!n) { cv.width = 400; cv.height = 220; return; }
      let H = 680;
      if (lay === 'row') H = 360;
      else if (lay === 'col') H = n * 240 + gap * (n + 1);
      cv.width = W; cv.height = H + capH;
      const g = cv.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, cv.width, cv.height);
      if (lay === 'row') {
        const cw = (W - gap * (n + 1)) / n;
        for (let i = 0; i < n; i++) drawCover(g, imgs[i], gap + i * (cw + gap), gap, cw, H - gap * 2, rad);
      } else if (lay === 'col') {
        const ch = (H - gap * (n + 1)) / n;
        for (let i = 0; i < n; i++) drawCover(g, imgs[i], gap, gap + i * (ch + gap), W - gap * 2, ch, rad);
      } else if (lay === 'hero' && n >= 2) {
        const hw = (W - gap * 3) * 0.62, sw = (W - gap * 3) * 0.38;
        drawCover(g, imgs[0], gap, gap, hw, H - gap * 2, rad);
        const sideN = n - 1, sh = (H - gap * (sideN + 1)) / sideN;
        for (let i = 1; i < n; i++) drawCover(g, imgs[i], gap * 2 + hw, gap + (i - 1) * (sh + gap), sw, sh, rad);
      } else {
        const cols = Math.ceil(Math.sqrt(n)), rows = Math.ceil(n / cols);
        const cw = (W - gap * (cols + 1)) / cols, ch = (H - gap * (rows + 1)) / rows;
        for (let i = 0; i < n; i++) {
          const r = Math.floor(i / cols), c = i % cols;
          drawCover(g, imgs[i], gap + c * (cw + gap), gap + r * (ch + gap), cw, ch, rad);
        }
      }
      if (cap) {
        g.fillStyle = '#27272a'; g.font = '700 22px Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(cap, W / 2, H + capH / 2);
      }
    };
    box.querySelector('#clFiles').onchange = async (e) => { for (const f of e.target.files) if (imgs.length < 9) imgs.push(await loadImg(f)); render(); };
    box.querySelector('#clSamples').onclick = async () => {
      imgs.length = 0;
      for (const [lbl, hue] of [['Studio', 220], ['Craft', 340], ['Paper', 35], ['Code', 150]]) imgs.push(await loadImg(await makeSampleBlob(600, 450, lbl, hue)));
      render();
    };
    box.querySelector('#clClear').onclick = () => { imgs.length = 0; render(); };
    ['clLay','clBg','clGap','clRad','clCap'].forEach((id) => box.querySelector(`#${id}`).oninput = render);
    box.querySelector('#clDl').onclick = () => box.querySelector('#clC').toBlob((b) => b && ctx.downloadBlob(b, 'collage.png'));
    box.querySelector('#clSamples').click();
  };

  // ==================== 3. IMAGE COLOR PALETTE EXTRACTOR ====================
  T['palette-extractor'] = (box, ctx) => {
    let palette = [];
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <label class="btn btn-yellow">Choose Image<input type="file" accept="image/*" id="peFile" class="sr-only"></label>
        <button type="button" class="btn" id="peSample">Sample Image</button>
        <select class="select" id="peCount" style="width:auto"><option value="5">5 colors</option><option value="6" selected>6 colors</option><option value="8">8 colors</option></select>
        <button type="button" class="btn btn-sm" id="peCss">Copy CSS Vars</button>
        <button type="button" class="btn btn-sm" id="peTw">Copy Tailwind</button>
        <button type="button" class="btn btn-sm btn-accent" id="peGrad">Send to Gradient →</button>
      </div>
      <div class="studio-grid-2">
        <div class="preview-box"><canvas id="peC" style="max-width:100%;max-height:280px;border-radius:8px"></canvas></div>
        <div id="peSwatches" class="ws-list"></div>
      </div>
    </div>`;
    const kmeans = (pixels, k) => {
      const centers = [];
      for (let i = 0; i < k; i++) centers.push([...pixels[Math.floor((i / k) * pixels.length)]]);
      let counts = new Array(k).fill(0);
      for (let iter = 0; iter < 8; iter++) {
        const sums = Array.from({ length: k }, () => [0, 0, 0]); counts.fill(0);
        for (const p of pixels) {
          let best = 0, bd = 1e9;
          for (let j = 0; j < k; j++) {
            const c = centers[j], d = (p[0]-c[0])**2 + (p[1]-c[1])**2 + (p[2]-c[2])**2;
            if (d < bd) { bd = d; best = j; }
          }
          sums[best][0] += p[0]; sums[best][1] += p[1]; sums[best][2] += p[2]; counts[best]++;
        }
        for (let j = 0; j < k; j++) if (counts[j]) centers[j] = [sums[j][0]/counts[j], sums[j][1]/counts[j], sums[j][2]/counts[j]];
      }
      return centers.map((c, i) => ({ rgb: c.map(Math.round), pct: (counts[i] / Math.max(1, pixels.length)) * 100 }))
        .sort((a, b) => b.pct - a.pct);
    };
    let lastImg = null;
    const extract = () => {
      if (!lastImg) return;
      const cv = box.querySelector('#peC'), sc = Math.min(1, 240 / Math.max(lastImg.naturalWidth, lastImg.naturalHeight));
      cv.width = Math.max(1, Math.round(lastImg.naturalWidth * sc)); cv.height = Math.max(1, Math.round(lastImg.naturalHeight * sc));
      const g = cv.getContext('2d'); g.drawImage(lastImg, 0, 0, cv.width, cv.height);
      const data = g.getImageData(0, 0, cv.width, cv.height).data;
      const pts = [];
      for (let i = 0; i < data.length; i += 16) if (data[i + 3] > 128) pts.push([data[i], data[i + 1], data[i + 2]]);
      palette = kmeans(pts.length ? pts : [[53,84,245]], +box.querySelector('#peCount').value);
      box.querySelector('#peSwatches').innerHTML = palette.map((x) => {
        const hex = rgbToHex(...x.rgb);
        return `<div class="ws-row"><span style="width:28px;height:28px;border-radius:7px;background:${hex};border:1px solid var(--edge)"></span><div><strong class="mono">${hex}</strong><div class="small muted">${rgbToOklch(...x.rgb)} · ${x.pct.toFixed(1)}%</div></div><button type="button" class="btn btn-sm" data-cp="${hex}" style="margin-left:auto">Copy</button></div>`;
      }).join('');
      box.querySelectorAll('[data-cp]').forEach((b) => b.onclick = () => { navigator.clipboard?.writeText(b.dataset.cp).catch(()=>{}); ctx.toast(`Copied ${b.dataset.cp}`); });
    };
    const load = async (f) => { lastImg = await loadImg(f); extract(); };
    box.querySelector('#peFile').onchange = (e) => e.target.files[0] && load(e.target.files[0]);
    box.querySelector('#peCount').onchange = extract;
    box.querySelector('#peSample').onclick = async () => load(await makeSampleBlob(640, 420, 'Palette Demo', 310));
    box.querySelector('#peCss').onclick = () => {
      const css = `:root {\n${palette.map((x, i) => `  --palette-${i + 1}: ${rgbToHex(...x.rgb)};`).join('\n')}\n}`;
      navigator.clipboard?.writeText(css).catch(()=>{}); ctx.toast('Copied CSS variables');
    };
    box.querySelector('#peTw').onclick = () => {
      const tw = `colors: {\n${palette.map((x, i) => `  p${i + 1}: '${rgbToHex(...x.rgb)}',`).join('\n')}\n}`;
      navigator.clipboard?.writeText(tw).catch(()=>{}); ctx.toast('Copied Tailwind palette');
    };
    box.querySelector('#peGrad').onclick = () => ctx.sendTo('gradient-generator', { colors: palette.slice(0, 3).map((x) => rgbToHex(...x.rgb)) }, 'Sent palette → Gradient Generator');
    if (ctx.droppedFile) load(ctx.droppedFile); else box.querySelector('#peSample').click();
  };

  // ==================== 4. PDF PAGE NUMBERS & HEADER/FOOTER ====================
  T['pdf-page-numbers'] = (box, ctx) => {
    let bytes = null, name = 'document.pdf', pageCount = 0;
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <label class="btn btn-yellow">Choose PDF<input type="file" accept="application/pdf,.pdf" id="pnFile" class="sr-only"></label>
        <button type="button" class="btn" id="pnSample">Load 4-Page Sample</button>
        <button type="button" class="btn btn-accent" id="pnRun" style="margin-left:auto">Stamp &amp; Download PDF</button>
      </div>
      <div class="status-bar" id="pnInfo">No PDF loaded.</div>
      <div class="studio-grid-2">
        <div class="field-group"><label>Number Format</label><select class="select" id="pnFmt"><option value="xy">Page X of Y</option><option value="x">Page X</option><option value="bates">Bates Number (DOC-0001)</option></select></div>
        <div class="field-group"><label>Position</label><select class="select" id="pnPos"><option value="bc">Bottom Center</option><option value="br">Bottom Right</option><option value="bl">Bottom Left</option><option value="tc">Top Center</option><option value="tr">Top Right</option></select></div>
        <div class="field-group"><label>Bates Prefix / Start #</label><div class="toolbar" style="gap:6px"><input class="input" id="pnPfx" value="DOC-" style="flex:1"><input type="number" class="input" id="pnStart" value="1" min="1" style="width:80px"></div></div>
        <div class="field-group"><label>Font Size (pt)</label><input type="number" class="input" id="pnSz" value="10" min="7" max="20"></div>
        <div class="field-group"><label>Custom Header Text (optional)</label><input class="input" id="pnHead" placeholder="CONFIDENTIAL · Internal Review"></div>
        <div class="field-group"><label>Custom Footer Text (optional)</label><input class="input" id="pnFoot" placeholder="Generated locally by iSmartUtilityKit"></div>
      </div>
    </div>`;
    const load = async (n, ab) => {
      bytes = ab; name = n;
      const d = await window.PDFLib.PDFDocument.load(ab); pageCount = d.getPageCount();
      box.querySelector('#pnInfo').textContent = `${n} · ${pageCount} pages · ${ctx.fmtBytes(ab.byteLength)}`;
    };
    box.querySelector('#pnFile').onchange = async (e) => e.target.files[0] && load(e.target.files[0].name, await e.target.files[0].arrayBuffer());
    box.querySelector('#pnSample').onclick = async () => {
      const d = await window.PDFLib.PDFDocument.create();
      for (let i = 1; i <= 4; i++) { const p = d.addPage([595, 842]); p.drawText(`Sample Document — Sheet ${i}`, { x: 70, y: 700, size: 22 }); }
      load('sample-4pages.pdf', await d.save());
    };
    box.querySelector('#pnRun').onclick = async () => {
      if (!bytes) return ctx.toast('Load a PDF first');
      const { PDFDocument, StandardFonts, rgb } = window.PDFLib;
      const d = await PDFDocument.load(bytes);
      const font = await d.embedFont(StandardFonts.Helvetica);
      const fmt = box.querySelector('#pnFmt').value, pos = box.querySelector('#pnPos').value;
      const pfx = box.querySelector('#pnPfx').value || 'DOC-';
      const start = Math.max(1, +box.querySelector('#pnStart').value || 1);
      const sz = Math.max(7, +box.querySelector('#pnSz').value || 10);
      const hd = box.querySelector('#pnHead').value.trim(), ft = box.querySelector('#pnFoot').value.trim();
      const pages = d.getPages(), tot = pages.length;
      pages.forEach((p, i) => {
        const { width, height } = p.getSize();
        const label = fmt === 'xy' ? `Page ${i + 1} of ${tot}` : fmt === 'bates' ? `${pfx}${String(start + i).padStart(4, '0')}` : `Page ${i + 1}`;
        const tw = font.widthOfTextAtSize(label, sz);
        const y = pos.startsWith('t') ? height - 28 : 22;
        const x = pos.endsWith('r') ? width - 32 - tw : pos.endsWith('l') ? 32 : (width - tw) / 2;
        p.drawText(label, { x, y, size: sz, font, color: rgb(0.25, 0.25, 0.3) });
        if (hd) p.drawText(hd, { x: 32, y: height - 28, size: Math.max(7, sz - 1), font, color: rgb(0.45, 0.45, 0.5) });
        if (ft) p.drawText(ft, { x: 32, y: 22, size: Math.max(7, sz - 1), font, color: rgb(0.45, 0.45, 0.5) });
      });
      ctx.downloadBlob(new Blob([await d.save()], { type: 'application/pdf' }), `${name.replace(/\.pdf$/i, '')}-numbered.pdf`);
    };
    if (ctx.droppedFile) ctx.droppedFile.arrayBuffer().then((b) => load(ctx.droppedFile.name, b));
  };

  // ==================== 5. PDF FORM FILLER & OVERLAY ====================
  T['pdf-form-filler'] = (box, ctx) => {
    let bytes = null, name = 'form.pdf', fields = [], overlays = [];
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <label class="btn btn-yellow">Open PDF Form<input type="file" accept="application/pdf,.pdf" id="pfFile" class="sr-only"></label>
        <button type="button" class="btn" id="pfSample">Load Sample AcroForm</button>
        <label class="check-row small"><input type="checkbox" id="pfFlatten" checked>Flatten fields on export</label>
        <button type="button" class="btn btn-accent" id="pfSave" style="margin-left:auto">Fill &amp; Download PDF</button>
      </div>
      <div class="status-bar" id="pfInfo">Load a fillable PDF (AcroForm) or add custom text/checkbox overlays below.</div>
      <div class="studio-grid-2">
        <div class="card" style="padding:12px;background:var(--surface-2);display:flex;flex-direction:column;gap:8px">
          <strong class="small">Detected AcroForm Fields</strong>
          <div id="pfFields" style="display:flex;flex-direction:column;gap:8px"><div class="empty-striped">No form loaded.</div></div>
        </div>
        <div class="card" style="padding:12px;background:var(--surface-2);display:flex;flex-direction:column;gap:8px">
          <div class="toolbar" style="justify-content:space-between"><strong class="small">Manual Text / Date Overlays</strong><button type="button" class="btn btn-sm btn-yellow" id="pfAddOv">+ Add Overlay</button></div>
          <div id="pfOvs" style="display:flex;flex-direction:column;gap:6px"></div>
        </div>
      </div>
    </div>`;
    const drawOvs = () => {
      box.querySelector('#pfOvs').innerHTML = overlays.map((o, i) => `
        <div style="display:grid;grid-template-columns:1.8fr 0.6fr 0.6fr 0.6fr auto;gap:4px;align-items:center">
          <input class="input" data-oi="${i}" data-of="text" value="${ctx.esc(o.text)}" placeholder="Text / [X]" style="padding:4px 6px;font-size:12px">
          <input type="number" class="input" data-oi="${i}" data-of="pg" value="${o.pg}" min="1" title="Page" style="padding:4px;font-size:12px">
          <input type="number" class="input" data-oi="${i}" data-of="x" value="${o.x}" title="X" style="padding:4px;font-size:12px">
          <input type="number" class="input" data-oi="${i}" data-of="y" value="${o.y}" title="Y" style="padding:4px;font-size:12px">
          <button type="button" class="btn btn-sm btn-danger" data-ox="${i}" style="padding:4px 7px">×</button>
        </div>`).join('') || '<div class="small muted">Add text/date stamps at X,Y coordinates on any page.</div>';
      box.querySelectorAll('[data-oi]').forEach((inp) => inp.oninput = () => { overlays[+inp.dataset.oi][inp.dataset.of] = inp.dataset.of === 'text' ? inp.value : (+inp.value || 0); });
      box.querySelectorAll('[data-ox]').forEach((b) => b.onclick = () => { overlays.splice(+b.dataset.ox, 1); drawOvs(); });
    };
    const load = async (n, ab) => {
      bytes = ab; name = n;
      const d = await window.PDFLib.PDFDocument.load(ab);
      const form = d.getForm();
      fields = form.getFields().map((f) => {
        const type = f.constructor.name;
        const nm = f.getName();
        let val = '';
        if (type === 'PDFTextField') val = f.getText() || '';
        else if (type === 'PDFCheckBox') val = f.isChecked();
        else if (type === 'PDFDropdown') val = f.getSelected()?.[0] || '';
        return { name: nm, type, val, options: type === 'PDFDropdown' ? f.getOptions() : [] };
      });
      box.querySelector('#pfInfo').textContent = `${n} · ${d.getPageCount()} pages · ${fields.length} AcroForm fields`;
      box.querySelector('#pfFields').innerHTML = fields.length ? fields.map((f, i) => {
        if (f.type === 'PDFCheckBox') return `<label class="check-row"><input type="checkbox" data-fi="${i}"${f.val ? ' checked' : ''}>${ctx.esc(f.name)}</label>`;
        if (f.type === 'PDFDropdown') return `<div class="field-group"><label>${ctx.esc(f.name)}</label><select class="select" data-fi="${i}">${f.options.map((o) => `<option${o===f.val?' selected':''}>${ctx.esc(o)}</option>`).join('')}</select></div>`;
        return `<div class="field-group"><label>${ctx.esc(f.name)}</label><input class="input" data-fi="${i}" value="${ctx.esc(f.val)}"></div>`;
      }).join('') : '<div class="empty-striped">No AcroForm fields detected — use Manual Overlays on the right!</div>';
      box.querySelectorAll('[data-fi]').forEach((inp) => inp.oninput = () => {
        const f = fields[+inp.dataset.fi];
        f.val = f.type === 'PDFCheckBox' ? inp.checked : inp.value;
      });
    };
    box.querySelector('#pfFile').onchange = async (e) => e.target.files[0] && load(e.target.files[0].name, await e.target.files[0].arrayBuffer());
    box.querySelector('#pfSample').onclick = async () => {
      const d = await window.PDFLib.PDFDocument.create(), p = d.addPage([595, 842]);
      const form = d.getForm();
      p.drawText('iSmartUtilityKit — Sample Fillable Form', { x: 50, y: 760, size: 18 });
      p.drawText('Full Name:', { x: 50, y: 705, size: 12 });
      const tf = form.createTextField('full_name'); tf.setText('Aarav Sharma'); tf.addToPage(p, { x: 150, y: 695, width: 280, height: 26 });
      p.drawText('Email:', { x: 50, y: 655, size: 12 });
      const em = form.createTextField('email'); em.setText('aarav@example.com'); em.addToPage(p, { x: 150, y: 645, width: 280, height: 26 });
      p.drawText('Agree to Terms:', { x: 50, y: 605, size: 12 });
      const cb = form.createCheckBox('agree_terms'); cb.check(); cb.addToPage(p, { x: 150, y: 600, width: 18, height: 18 });
      load('sample-acroform.pdf', await d.save());
    };
    box.querySelector('#pfAddOv').onclick = () => { overlays.push({ text: new Date().toISOString().slice(0, 10), pg: 1, x: 50, y: 540 }); drawOvs(); };
    box.querySelector('#pfSave').onclick = async () => {
      if (!bytes) return ctx.toast('Load a PDF first');
      const d = await window.PDFLib.PDFDocument.load(bytes);
      const form = d.getForm();
      fields.forEach((f) => {
        try {
          if (f.type === 'PDFTextField') form.getTextField(f.name).setText(String(f.val || ''));
          else if (f.type === 'PDFCheckBox') { const c = form.getCheckBox(f.name); if (f.val) c.check(); else c.uncheck(); }
          else if (f.type === 'PDFDropdown') form.getDropdown(f.name).select(String(f.val));
        } catch {}
      });
      if (overlays.length) {
        const font = await d.embedFont(window.PDFLib.StandardFonts.Helvetica);
        const pages = d.getPages();
        overlays.forEach((o) => {
          const pg = pages[Math.max(0, Math.min(pages.length - 1, (+o.pg || 1) - 1))];
          pg.drawText(String(o.text || ''), { x: +o.x || 50, y: +o.y || 50, size: 11, font });
        });
      }
      if (box.querySelector('#pfFlatten').checked && fields.length) { try { form.flatten(); } catch {} }
      ctx.downloadBlob(new Blob([await d.save()], { type: 'application/pdf' }), `${name.replace(/\.pdf$/i, '')}-filled.pdf`);
    };
    drawOvs();
    if (ctx.droppedFile) ctx.droppedFile.arrayBuffer().then((b) => load(ctx.droppedFile.name, b));
  };

  // ==================== 6. JSON PATH & QUERY TESTER ====================
  T['json-path'] = (box, ctx) => {
    const sample = ctx.handoff?.text || JSON.stringify({
      store: {
        name: 'iSmart Books',
        books: [
          { title: 'Clean Design', author: 'Maya', price: 18 },
          { title: 'Local-First Web', author: 'Arjun', price: 29 },
          { title: 'Offline Tools', author: 'Priya', price: 12 }
        ]
      }
    }, null, 2);
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <input class="input mono" id="jpExpr" value="$.store.books[*].title" style="flex:1;min-width:200px" placeholder="$.store.books[*].title  or  $..price">
        <button type="button" class="btn btn-sm" data-ex="$.store.books[*].title">Titles</button>
        <button type="button" class="btn btn-sm" data-ex="$.store.books[?(@.price<20)].title">price &lt; 20</button>
        <button type="button" class="btn btn-sm" data-ex="$..author">..author</button>
        <button type="button" class="btn btn-sm btn-accent" id="jpCopy">Copy Result</button>
      </div>
      <div class="studio-grid-2">
        <div class="field-group"><label>Source JSON</label><textarea class="textarea mono" id="jpSrc" rows="12">${ctx.esc(sample)}</textarea></div>
        <div class="field-group"><label id="jpLbl">Query Output</label><pre class="code-out" id="jpOut" style="min-height:240px"></pre></div>
      </div>
    </div>`;
    const evalPath = (root, expr) => {
      let s = String(expr || '$').trim().replace(/^\$\.?/, '');
      if (!s) return [root];
      const tokens = [];
      let i = 0;
      while (i < s.length) {
        if (s[i] === '.' && s[i + 1] === '.') { tokens.push({ t: 'rec' }); i += 2; continue; }
        if (s[i] === '.') { i++; continue; }
        if (s[i] === '[') {
          const end = s.indexOf(']', i); if (end === -1) throw new Error('Unclosed bracket');
          const inner = s.slice(i + 1, end).trim(); i = end + 1;
          if (inner === '*') tokens.push({ t: 'wild' });
          else if (inner.startsWith('?(@.')) {
            const m = inner.match(/^\?\(@\.([a-zA-Z0-9_]+)\s*(<=|>=|<|>|==|!=)\s*(.+)\)$/);
            if (!m) throw new Error('Unsupported filter syntax');
            tokens.push({ t: 'filter', key: m[1], op: m[2], val: m[3].replace(/^['"]|['"]$/g, '') });
          } else if (/^\d+$/.test(inner)) tokens.push({ t: 'idx', v: +inner });
          else tokens.push({ t: 'key', v: inner.replace(/^['"]|['"]$/g, '') });
        } else {
          let j = i; while (j < s.length && s[j] !== '.' && s[j] !== '[') j++;
          const k = s.slice(i, j); i = j;
          tokens.push(k === '*' ? { t: 'wild' } : { t: 'key', v: k });
        }
      }
      let cur = [root];
      const collectAll = (obj, out = []) => {
        if (obj && typeof obj === 'object') {
          out.push(obj);
          Object.values(obj).forEach((v) => collectAll(v, out));
        }
        return out;
      };
      for (const tk of tokens) {
        const next = [];
        if (tk.t === 'rec') {
          cur.forEach((v) => collectAll(v, next));
        } else if (tk.t === 'wild') {
          cur.forEach((v) => { if (Array.isArray(v)) next.push(...v); else if (v && typeof v === 'object') next.push(...Object.values(v)); });
        } else if (tk.t === 'idx') {
          cur.forEach((v) => { if (Array.isArray(v) && tk.v < v.length) next.push(v[tk.v]); });
        } else if (tk.t === 'key') {
          cur.forEach((v) => { if (v && typeof v === 'object' && Object.prototype.hasOwnProperty.call(v, tk.v)) next.push(v[tk.v]); });
        } else if (tk.t === 'filter') {
          cur.forEach((v) => {
            const arr = Array.isArray(v) ? v : (v && typeof v === 'object' ? Object.values(v) : []);
            arr.forEach((it) => {
              if (!it || typeof it !== 'object') return;
              const lv = it[tk.key], rv = isNaN(Number(tk.val)) ? tk.val : Number(tk.val);
              const ok = tk.op === '<' ? lv < rv : tk.op === '<=' ? lv <= rv : tk.op === '>' ? lv > rv : tk.op === '>=' ? lv >= rv : tk.op === '!=' ? lv != rv : lv == rv;
              if (ok) next.push(it);
            });
          });
        }
        cur = next;
      }
      return cur;
    };
    let lastStr = '';
    const run = () => {
      try {
        const data = JSON.parse(box.querySelector('#jpSrc').value);
        const res = evalPath(data, box.querySelector('#jpExpr').value);
        lastStr = JSON.stringify(res, null, 2);
        box.querySelector('#jpOut').textContent = lastStr;
        box.querySelector('#jpLbl').textContent = `Query Output (${res.length} match${res.length === 1 ? '' : 'es'})`;
      } catch (e) { box.querySelector('#jpOut').textContent = `Error: ${e.message}`; }
    };
    box.querySelectorAll('[data-ex]').forEach((b) => b.onclick = () => { box.querySelector('#jpExpr').value = b.dataset.ex; run(); });
    box.querySelector('#jpExpr').oninput = run;
    box.querySelector('#jpSrc').oninput = run;
    box.querySelector('#jpCopy').onclick = () => { navigator.clipboard?.writeText(lastStr).catch(()=>{}); ctx.toast('Copied query result'); };
    if (ctx.droppedFile) ctx.droppedFile.text().then((t) => { box.querySelector('#jpSrc').value = t; run(); }); else run();
  };

  // ==================== 7. XML ⇄ JSON & FORMATTER ====================
  T['xml-json'] = (box, ctx) => {
    const sample = ctx.handoff?.text || `<catalog><book id="101"><title>Offline Web</title><price>19.99</price></book><book id="102"><title>Smart Tools</title><price>14.50</price></book></catalog>`;
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <button type="button" class="btn btn-sm btn-yellow" id="xjFmt">Format XML</button>
        <button type="button" class="btn btn-sm" id="xjMin">Minify XML</button>
        <button type="button" class="btn btn-sm btn-dark" id="xjToJson">XML → JSON</button>
        <button type="button" class="btn btn-sm btn-dark" id="xjToXml">JSON → XML</button>
        <button type="button" class="btn btn-sm btn-accent" id="xjCopy" style="margin-left:auto">Copy Output</button>
      </div>
      <div class="studio-grid-2">
        <textarea class="textarea mono" id="xjIn" rows="12">${ctx.esc(sample)}</textarea>
        <textarea class="textarea mono" id="xjOut" rows="12" readonly placeholder="Output appears here…"></textarea>
      </div>
    </div>`;
    const fmtXml = (xml) => {
      let pad = 0;
      return xml.replace(/>\s*</g, '><').replace(/(>)(<)(\/*)/g, '$1\n$2$3').split('\n').map((line) => {
        let ind = 0;
        if (line.match(/^<\/\w/)) pad = Math.max(0, pad - 1);
        else if (line.match(/^<\w[^>]*[^/]>.*$/)) ind = 1;
        const out = '  '.repeat(pad) + line; pad += ind; return out;
      }).join('\n');
    };
    const nodeToObj = (n) => {
      const obj = {};
      if (n.attributes?.length) { obj['@attrs'] = {}; for (const a of n.attributes) obj['@attrs'][a.name] = a.value; }
      const els = [...n.childNodes];
      if (els.every((c) => c.nodeType === 3)) {
        const txt = n.textContent.trim();
        return Object.keys(obj).length ? { ...obj, '#text': txt } : txt;
      }
      els.forEach((c) => {
        if (c.nodeType !== 1) return;
        const val = nodeToObj(c);
        if (obj[c.nodeName] !== undefined) {
          if (!Array.isArray(obj[c.nodeName])) obj[c.nodeName] = [obj[c.nodeName]];
          obj[c.nodeName].push(val);
        } else obj[c.nodeName] = val;
      });
      return obj;
    };
    const objToXml = (key, val) => {
      if (Array.isArray(val)) return val.map((x) => objToXml(key, x)).join('');
      if (val && typeof val === 'object') {
        const attrs = val['@attrs'] ? ' ' + Object.entries(val['@attrs']).map(([k, v]) => `${k}="${ctx.esc(v)}"`).join(' ') : '';
        const body = Object.entries(val).filter(([k]) => k !== '@attrs').map(([k, v]) => k === '#text' ? ctx.esc(v) : objToXml(k, v)).join('');
        return `<${key}${attrs}>${body}</${key}>`;
      }
      return `<${key}>${ctx.esc(val)}</${key}>`;
    };
    const parseXml = (raw) => {
      const doc = new DOMParser().parseFromString(raw, 'application/xml');
      const err = doc.querySelector('parsererror');
      if (err) throw new Error(err.textContent.split('\n')[0]);
      return doc;
    };
    box.querySelector('#xjFmt').onclick = () => { try { parseXml(box.querySelector('#xjIn').value); box.querySelector('#xjOut').value = fmtXml(box.querySelector('#xjIn').value); } catch (e) { box.querySelector('#xjOut').value = 'Invalid XML: ' + e.message; } };
    box.querySelector('#xjMin').onclick = () => { try { parseXml(box.querySelector('#xjIn').value); box.querySelector('#xjOut').value = box.querySelector('#xjIn').value.replace(/>\s+</g, '><').trim(); } catch (e) { box.querySelector('#xjOut').value = 'Invalid XML: ' + e.message; } };
    box.querySelector('#xjToJson').onclick = () => { try { const doc = parseXml(box.querySelector('#xjIn').value); box.querySelector('#xjOut').value = JSON.stringify({ [doc.documentElement.nodeName]: nodeToObj(doc.documentElement) }, null, 2); } catch (e) { box.querySelector('#xjOut').value = 'Invalid XML: ' + e.message; } };
    box.querySelector('#xjToXml').onclick = () => {
      try {
        const obj = JSON.parse(box.querySelector('#xjIn').value);
        const xml = Object.entries(obj).map(([k, v]) => objToXml(k, v)).join('');
        box.querySelector('#xjOut').value = fmtXml(xml);
      } catch (e) { box.querySelector('#xjOut').value = 'Invalid JSON: ' + e.message; }
    };
    box.querySelector('#xjCopy').onclick = () => { navigator.clipboard?.writeText(box.querySelector('#xjOut').value).catch(()=>{}); ctx.toast('Copied output'); };
    if (ctx.droppedFile) ctx.droppedFile.text().then((t) => { box.querySelector('#xjIn').value = t; box.querySelector('#xjFmt').click(); });
  };

  // ==================== 8. CRON EXPRESSION BUILDER ====================
  T['cron-builder'] = (box, ctx) => {
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <input class="input mono" id="crExpr" value="0 9 * * 1-5" style="max-width:240px;font-weight:800">
        <button type="button" class="btn btn-sm" data-cr="*/15 * * * *">Every 15m</button>
        <button type="button" class="btn btn-sm" data-cr="0 9 * * 1-5">Weekdays 9am</button>
        <button type="button" class="btn btn-sm" data-cr="0 0 * * *">Midnight daily</button>
        <button type="button" class="btn btn-sm" data-cr="30 18 1 * *">Monthly 1st</button>
        <select class="select" id="crTz" style="width:auto;margin-left:auto"><option value="Asia/Kolkata">Asia/Kolkata (IST)</option><option value="UTC">UTC</option><option value="America/New_York">New York (EST)</option><option value="America/Los_Angeles">Los Angeles (PST)</option><option value="Europe/London">London (GMT)</option></select>
      </div>
      <div class="studio-grid-2">
        <div class="card" style="padding:12px;background:var(--surface-2);display:flex;flex-direction:column;gap:8px">
          <strong class="small">Visual Field Builder</strong>
          <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px">
            ${[['crM','Min (0-59)','0'],['crH','Hr (0-23)','9'],['crDom','Day (1-31)','*'],['crMo','Mon (1-12)','*'],['crDow','DOW (0-6)','1-5']].map(([id,l,v]) => `<label class="small" style="display:flex;flex-direction:column;gap:2px"><span class="muted" style="font-size:10px">${l}</span><input class="input mono" id="${id}" value="${v}" style="padding:5px"></label>`).join('')}
          </div>
          <div id="crHuman" class="status-bar" style="font-weight:700"></div>
        </div>
        <div class="card" style="padding:12px;background:var(--surface-2);display:flex;flex-direction:column;gap:6px">
          <strong class="small">Next 10 Scheduled Runs</strong>
          <div id="crRuns" class="ws-list"></div>
        </div>
      </div>
    </div>`;
    const matchField = (spec, val, min, max) => {
      return spec.split(',').some((part) => {
        if (part === '*') return true;
        const [rng, stepStr] = part.split('/');
        const step = stepStr ? Math.max(1, +stepStr) : 1;
        let lo = min, hi = max;
        if (rng !== '*') {
          if (rng.includes('-')) { [lo, hi] = rng.split('-').map(Number); }
          else { lo = hi = Number(rng); }
        }
        return val >= lo && val <= hi && (val - lo) % step === 0;
      });
    };
    const render = () => {
      const expr = box.querySelector('#crExpr').value.trim();
      const parts = expr.split(/\s+/);
      if (parts.length !== 5) { box.querySelector('#crHuman').textContent = 'Enter 5 space-separated cron fields (min hr dom mon dow).'; box.querySelector('#crRuns').innerHTML = ''; return; }
      const [mS, hS, dS, moS, wS] = parts;
      box.querySelector('#crM').value = mS; box.querySelector('#crH').value = hS; box.querySelector('#crDom').value = dS; box.querySelector('#crMo').value = moS; box.querySelector('#crDow').value = wS;
      const dowDesc = wS === '1-5' ? 'on weekdays' : wS === '*' ? '' : `on weekday ${wS}`;
      box.querySelector('#crHuman').textContent = `Runs at min [${mS}], hour [${hS}], day [${dS}], month [${moS}] ${dowDesc}`.trim();
      const tz = box.querySelector('#crTz').value;
      const dtf = new Intl.DateTimeFormat('en-IN', { timeZone: tz, dateStyle: 'medium', timeStyle: 'short' });
      const runs = [];
      let dt = new Date(Date.now() + 60000); dt.setSeconds(0, 0);
      for (let guard = 0; guard < 120000 && runs.length < 10; guard++) {
        if (matchField(moS, dt.getMonth() + 1, 1, 12) && matchField(dS, dt.getDate(), 1, 31) && matchField(wS, dt.getDay(), 0, 6) && matchField(hS, dt.getHours(), 0, 23) && matchField(mS, dt.getMinutes(), 0, 59)) {
          runs.push(dtf.format(dt));
        }
        dt = new Date(dt.getTime() + 60000);
      }
      box.querySelector('#crRuns').innerHTML = runs.map((r, i) => `<div class="ws-row"><span class="mono small muted">#${i + 1}</span><strong class="mono small">${r}</strong><span class="small muted" style="margin-left:auto">${tz}</span></div>`).join('') || '<div class="empty-striped">No matches found in next ~83 days.</div>';
    };
    ['crM','crH','crDom','crMo','crDow'].forEach((id) => box.querySelector(`#${id}`).oninput = () => {
      box.querySelector('#crExpr').value = ['crM','crH','crDom','crMo','crDow'].map((x) => box.querySelector(`#${x}`).value.trim() || '*').join(' ');
      render();
    });
    box.querySelectorAll('[data-cr]').forEach((b) => b.onclick = () => { box.querySelector('#crExpr').value = b.dataset.cr; render(); });
    box.querySelector('#crExpr').oninput = render; box.querySelector('#crTz').onchange = render;
    render();
  };

  // ==================== 9. HTTP STATUS, MIME & CURL CONVERTER ====================
  T['http-curl'] = (box, ctx) => {
    const STATUS = [
      [200,'OK','Request succeeded'], [201,'Created','Resource created'], [204,'No Content','Succeeded, empty body'],
      [301,'Moved Permanently','Permanent redirect'], [302,'Found','Temporary redirect'], [304,'Not Modified','Use cached copy'],
      [400,'Bad Request','Malformed syntax/params'], [401,'Unauthorized','Authentication required'], [403,'Forbidden','Access denied'],
      [404,'Not Found','Resource missing'], [409,'Conflict','State conflict'], [422,'Unprocessable Entity','Validation failed'],
      [429,'Too Many Requests','Rate limited'], [500,'Internal Server Error','Server exception'], [502,'Bad Gateway','Upstream error'],
      [503,'Service Unavailable','Overloaded/maintenance'], [504,'Gateway Timeout','Upstream timeout']
    ];
    const sampleCurl = ctx.handoff?.curl || `curl -X POST "https://api.example.com/v1/items" -H "Content-Type: application/json" -H "Authorization: Bearer TOKEN" -d '{"name":"Widget","qty":2}'`;
    box.innerHTML = `<div class="studio-card">
      <div class="tabs" id="hcTabs"><button type="button" class="tab-btn active" data-t="curl">cURL Converter</button><button type="button" class="tab-btn" data-t="status">HTTP Status Codes</button></div>
      <div id="hcBody"></div>
    </div>`;
    const body = box.querySelector('#hcBody');
    const drawCurl = () => {
      body.innerHTML = `<div style="display:flex;flex-direction:column;gap:10px">
        <textarea class="textarea mono" id="cuIn" rows="4">${ctx.esc(sampleCurl)}</textarea>
        <div class="toolbar"><select class="select" id="cuLang" style="width:auto"><option value="fetch">JavaScript fetch()</option><option value="axios">Axios</option><option value="python">Python requests</option></select><button type="button" class="btn btn-sm btn-accent" id="cuCopy">Copy Code</button><button type="button" class="btn btn-sm btn-yellow" id="cuSendApi">Test in API Studio →</button></div>
        <pre class="code-out" id="cuOut"></pre>
      </div>`;
      const conv = () => {
        const raw = body.querySelector('#cuIn').value.replace(/\\\n/g, ' ');
        const toks = raw.match(/(?:"(?:\\.|[^"])*"|'(?:\\.|[^'])*'|\S+)/g) || [];
        let method = 'GET', url = '', data = '', headers = {};
        for (let i = 0; i < toks.length; i++) {
          const t = toks[i], unq = (s) => String(s || '').replace(/^['"]|['"]$/g, '');
          if (t === '-X' || t === '--request') method = unq(toks[++i]).toUpperCase();
          else if (t === '-H' || t === '--header') { const h = unq(toks[++i]); const idx = h.indexOf(':'); if (idx > 0) headers[h.slice(0, idx).trim()] = h.slice(idx + 1).trim(); }
          else if (t === '-d' || t === '--data' || t === '--data-raw') { data = unq(toks[++i]); if (method === 'GET') method = 'POST'; }
          else if (/^['"]?https?:\/\//.test(t)) url = unq(t);
        }
        const lg = body.querySelector('#cuLang').value;
        const hStr = JSON.stringify(headers, null, 2);
        let code = '';
        if (lg === 'fetch') code = `const res = await fetch(${JSON.stringify(url)}, {\n  method: '${method}',\n  headers: ${hStr}${data ? `,\n  body: ${JSON.stringify(data)}` : ''}\n});\nconst json = await res.json();`;
        else if (lg === 'axios') code = `const { data } = await axios({\n  method: '${method.toLowerCase()}',\n  url: ${JSON.stringify(url)},\n  headers: ${hStr}${data ? `,\n  data: ${data.startsWith('{') ? data : JSON.stringify(data)}` : ''}\n});`;
        else code = `import requests\n\nres = requests.${method.toLowerCase()}(\n    ${JSON.stringify(url)},\n    headers=${hStr}${data ? `,\n    data=${JSON.stringify(data)}` : ''}\n)\nprint(res.json())`;
        body.querySelector('#cuOut').textContent = code;
      };
      body.querySelector('#cuIn').oninput = conv; body.querySelector('#cuLang').onchange = conv;
      body.querySelector('#cuCopy').onclick = () => { navigator.clipboard?.writeText(body.querySelector('#cuOut').textContent).catch(()=>{}); ctx.toast('Copied snippet'); };
      body.querySelector('#cuSendApi').onclick = () => ctx.sendTo('api-tester', { curl: body.querySelector('#cuIn').value }, 'Loaded cURL in API Tester');
      conv();
    };
    const drawStatus = () => {
      body.innerHTML = `<input class="input" id="stQ" placeholder="Filter status code or reason (e.g. 404, timeout, auth)…" style="max-width:340px;margin-bottom:8px"><div id="stList" class="ws-list"></div>`;
      const draw = () => {
        const q = (body.querySelector('#stQ').value || '').toLowerCase();
        body.querySelector('#stList').innerHTML = STATUS.filter(([c, t, d]) => !q || `${c} ${t} ${d}`.toLowerCase().includes(q)).map(([c, t, d]) => `<div class="ws-row"><span class="badge-pill ${c<300?'badge-mint':c<400?'badge-yellow':'badge-coral'}">${c}</span><strong>${t}</strong><span class="small muted" style="margin-left:auto">${d}</span></div>`).join('');
      };
      body.querySelector('#stQ').oninput = draw; draw();
    };
    box.querySelectorAll('#hcTabs .tab-btn').forEach((b) => b.onclick = () => {
      box.querySelectorAll('#hcTabs .tab-btn').forEach((x) => x.classList.toggle('active', x === b));
      if (b.dataset.t === 'curl') drawCurl(); else drawStatus();
    });
    drawCurl();
  };

  // ==================== 10. MARKDOWN TABLE & DATA GRID BUILDER ====================
  T['md-table-builder'] = (box, ctx) => {
    let rows = [['Tool', 'Category', 'Offline'], ['Invoice Studio', 'Business', 'Yes'], ['QR & Batch', 'Utilities', 'Yes'], ['AES-256', 'Security', 'Yes']];
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <button type="button" class="btn btn-sm btn-yellow" id="mtAddR">+ Row</button>
        <button type="button" class="btn btn-sm btn-yellow" id="mtAddC">+ Col</button>
        <select class="select" id="mtFmt" style="width:auto"><option value="md">Markdown Table</option><option value="html">HTML Table</option><option value="csv">CSV</option><option value="latex">LaTeX tabular</option></select>
        <button type="button" class="btn btn-sm" id="mtPaste">Paste CSV/TSV</button>
        <button type="button" class="btn btn-sm btn-accent" id="mtCopy" style="margin-left:auto">Copy Output</button>
      </div>
      <div class="mdtb-wrap" id="mtGrid"></div>
      <pre class="code-out" id="mtOut"></pre>
    </div>`;
    const renderOut = () => {
      const fmt = box.querySelector('#mtFmt').value;
      const head = rows[0], body = rows.slice(1);
      let out = '';
      if (fmt === 'md') out = [`| ${head.join(' | ')} |`, `| ${head.map(() => '---').join(' | ')} |`, ...body.map((r) => `| ${r.join(' | ')} |`)].join('\n');
      else if (fmt === 'html') out = `<table>\n  <thead><tr>${head.map((c) => `<th>${ctx.esc(c)}</th>`).join('')}</tr></thead>\n  <tbody>\n${body.map((r) => `    <tr>${r.map((c) => `<td>${ctx.esc(c)}</td>`).join('')}</tr>`).join('\n')}\n  </tbody>\n</table>`;
      else if (fmt === 'csv') out = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
      else out = `\\begin{tabular}{${head.map(() => 'l').join('|')}}\n\\hline\n${head.join(' & ')} \\\\\n\\hline\n${body.map((r) => `${r.join(' & ')} \\\\`).join('\n')}\n\\hline\n\\end{tabular}`;
      box.querySelector('#mtOut').textContent = out;
    };
    const renderGrid = () => {
      box.querySelector('#mtGrid').innerHTML = `<table class="mdtb-table"><thead><tr>${rows[0].map((c, ci) => `<th><input data-r="0" data-c="${ci}" value="${ctx.esc(c)}"></th>`).join('')}</tr></thead><tbody>${rows.slice(1).map((r, ri) => `<tr>${r.map((c, ci) => `<td><input data-r="${ri + 1}" data-c="${ci}" value="${ctx.esc(c)}"></td>`).join('')}</tr>`).join('')}</tbody></table>`;
      box.querySelectorAll('#mtGrid input').forEach((inp) => inp.oninput = () => { rows[+inp.dataset.r][+inp.dataset.c] = inp.value; renderOut(); });
      renderOut();
    };
    box.querySelector('#mtAddR').onclick = () => { rows.push(rows[0].map(() => '')); renderGrid(); };
    box.querySelector('#mtAddC').onclick = () => { rows.forEach((r, i) => r.push(i === 0 ? `Col ${r.length + 1}` : '')); renderGrid(); };
    box.querySelector('#mtFmt').onchange = renderOut;
    box.querySelector('#mtCopy').onclick = () => { navigator.clipboard?.writeText(box.querySelector('#mtOut').textContent).catch(()=>{}); ctx.toast('Copied table'); };
    box.querySelector('#mtPaste').onclick = async () => {
      try {
        const txt = (await navigator.clipboard.readText()).trim(); if (!txt) return;
        const delim = txt.includes('\t') ? '\t' : ',';
        rows = txt.split(/\r?\n/).map((l) => l.split(delim).map((s) => s.trim()));
        renderGrid(); ctx.toast('Imported pasted rows');
      } catch { ctx.toast('Copy CSV/TSV first, then click Paste'); }
    };
    renderGrid();
  };

  // ==================== 11. CSS FLEXBOX & GRID PLAYGROUND ====================
  T['css-layout-studio'] = (box, ctx) => {
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <select class="select" id="clMode" style="width:auto"><option value="flex">Flexbox</option><option value="grid">CSS Grid</option></select>
        <div class="slider-row"><span class="small">Items</span><input type="range" id="clN" min="2" max="12" value="5"><span class="slider-val" id="clNV">5</span></div>
        <div class="slider-row"><span class="small">Gap</span><input type="range" id="clG" min="0" max="36" value="10"><span class="slider-val" id="clGV">10px</span></div>
        <button type="button" class="btn btn-sm btn-accent" id="clCopy" style="margin-left:auto">Copy CSS</button>
      </div>
      <div class="studio-grid-2">
        <div id="clCtrls" style="display:flex;flex-direction:column;gap:8px"></div>
        <div class="pg-stage" id="clStage"></div>
      </div>
      <pre class="code-out" id="clCss"></pre>
    </div>`;
    const renderCtrls = () => {
      const m = box.querySelector('#clMode').value;
      box.querySelector('#clCtrls').innerHTML = m === 'flex'
        ? `<div class="field-group"><label>flex-direction</label><select class="select" id="fxDir"><option>row</option><option>column</option><option>row-reverse</option></select></div>
           <div class="field-group"><label>justify-content</label><select class="select" id="fxJus"><option>flex-start</option><option>center</option><option>space-between</option><option>space-around</option><option>flex-end</option></select></div>
           <div class="field-group"><label>align-items</label><select class="select" id="fxAli"><option>stretch</option><option>center</option><option>flex-start</option><option>flex-end</option></select></div>
           <label class="check-row"><input type="checkbox" id="fxWrap" checked>flex-wrap: wrap</label>`
        : `<div class="field-group"><label>grid-template-columns</label><input class="input mono" id="grCols" value="repeat(3, 1fr)"></div>
           <div class="field-group"><label>align-items</label><select class="select" id="grAli"><option>stretch</option><option>center</option><option>start</option><option>end</option></select></div>
           <div class="field-group"><label>justify-items</label><select class="select" id="grJus"><option>stretch</option><option>center</option><option>start</option><option>end</option></select></div>`;
      box.querySelectorAll('#clCtrls select, #clCtrls input').forEach((el) => el.oninput = render);
    };
    const render = () => {
      const m = box.querySelector('#clMode').value, n = +box.querySelector('#clN').value, g = +box.querySelector('#clG').value;
      box.querySelector('#clNV').textContent = n; box.querySelector('#clGV').textContent = `${g}px`;
      const st = box.querySelector('#clStage');
      st.innerHTML = Array.from({ length: n }, (_, i) => `<div class="pg-item">${i + 1}</div>`).join('');
      let css = '';
      if (m === 'flex') {
        const dir = box.querySelector('#fxDir').value, jus = box.querySelector('#fxJus').value, ali = box.querySelector('#fxAli').value, wr = box.querySelector('#fxWrap').checked ? 'wrap' : 'nowrap';
        Object.assign(st.style, { display: 'flex', flexDirection: dir, justifyContent: jus, alignItems: ali, flexWrap: wr, gap: `${g}px`, gridTemplateColumns: '' });
        css = `.container {\n  display: flex;\n  flex-direction: ${dir};\n  justify-content: ${jus};\n  align-items: ${ali};\n  flex-wrap: ${wr};\n  gap: ${g}px;\n}`;
      } else {
        const cols = box.querySelector('#grCols').value, ali = box.querySelector('#grAli').value, jus = box.querySelector('#grJus').value;
        Object.assign(st.style, { display: 'grid', gridTemplateColumns: cols, alignItems: ali, justifyItems: jus, gap: `${g}px` });
        css = `.container {\n  display: grid;\n  grid-template-columns: ${cols};\n  align-items: ${ali};\n  justify-items: ${jus};\n  gap: ${g}px;\n}`;
      }
      box.querySelector('#clCss').textContent = css;
    };
    box.querySelector('#clMode').onchange = () => { renderCtrls(); render(); };
    box.querySelector('#clN').oninput = render; box.querySelector('#clG').oninput = render;
    box.querySelector('#clCopy').onclick = () => { navigator.clipboard?.writeText(box.querySelector('#clCss').textContent).catch(()=>{}); ctx.toast('Copied CSS'); };
    renderCtrls(); render();
  };

  // ==================== 12. READABILITY & TONE CHECKER ====================
  T['readability-checker'] = (box, ctx) => {
    const sample = `The report was written by our engineering team because we really wanted to actually ship faster. Local-first tools keep your documents inside the browser tab so files are never sent to external cloud servers. This very simple sentence structure makes complex workflows easier to read, understand, and verify for every customer.`;
    box.innerHTML = `<div class="studio-card">
      <div class="studio-grid-2">
        <div class="field-group"><label>Paste or type text</label><textarea class="textarea" id="rdIn" rows="10">${ctx.esc(sample)}</textarea></div>
        <div style="display:flex;flex-direction:column;gap:8px">
          <div id="rdStats" class="ws-list"></div>
          <div class="small"><span class="rd-mark-long">Long sentence (22+ words)</span> · <span class="rd-mark-pass">Passive voice</span> · <span class="rd-mark-fill">Adverb / filler</span></div>
        </div>
      </div>
      <div class="card" id="rdHL" style="padding:14px;line-height:1.75;background:var(--surface-2)"></div>
      <div id="rdKeys" class="chip-row"></div>
    </div>`;
    const FILLERS = new Set(['really','very','actually','basically','literally','just','simply','quite','maybe','perhaps','somewhat']);
    const countSyl = (w) => {
      w = w.toLowerCase().replace(/[^a-z]/g, ''); if (!w) return 0; if (w.length <= 3) return 1;
      w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
      return Math.max(1, (w.match(/[aeiouy]{1,2}/g) || []).length);
    };
    const render = () => {
      const txt = box.querySelector('#rdIn').value.trim();
      const sents = txt.split(/(?<=[.!?])\s+/).filter(Boolean);
      const words = txt.match(/[A-Za-z0-9'-]+/g) || [];
      const syls = words.reduce((s, w) => s + countSyl(w), 0);
      const fk = words.length && sents.length ? (0.39 * (words.length / sents.length) + 11.8 * (syls / words.length) - 15.59) : 0;
      const ease = words.length && sents.length ? (206.835 - 1.015 * (words.length / sents.length) - 84.6 * (syls / words.length)) : 0;
      const passiveHits = (txt.match(/\b(is|are|was|were|be|been|being)\s+\w+(ed|en)\b/gi) || []).length;
      const longHits = sents.filter((s) => (s.match(/\b\w+\b/g) || []).length >= 22).length;
      const fillerHits = words.filter((w) => FILLERS.has(w.toLowerCase())).length;
      box.querySelector('#rdStats').innerHTML = `
        <div class="ws-row"><span>Flesch-Kincaid Grade</span><strong>${Math.max(0, fk).toFixed(1)}</strong></div>
        <div class="ws-row"><span>Reading Ease (0–100)</span><strong>${Math.max(0, Math.min(100, ease)).toFixed(0)}</strong></div>
        <div class="ws-row"><span>Words / Sentences</span><strong>${words.length} / ${sents.length}</strong></div>
        <div class="ws-row"><span>Passive / Long / Fillers</span><strong>${passiveHits} / ${longHits} / ${fillerHits}</strong></div>`;
      box.querySelector('#rdHL').innerHTML = sents.map((s) => {
        let h = ctx.esc(s)
          .replace(/\b(is|are|was|were|be|been|being)\s+(\w+(?:ed|en))\b/gi, '<span class="rd-mark-pass">$&</span>')
          .replace(/\b(really|very|actually|basically|literally|just|simply|quite|maybe|perhaps|somewhat)\b/gi, '<span class="rd-mark-fill">$&</span>');
        if ((s.match(/\b\w+\b/g) || []).length >= 22) h = `<span class="rd-mark-long">${h}</span>`;
        return h;
      }).join(' ');
      const freq = {};
      words.map((w) => w.toLowerCase()).filter((w) => w.length > 4 && !FILLERS.has(w)).forEach((w) => freq[w] = (freq[w] || 0) + 1);
      box.querySelector('#rdKeys').innerHTML = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([w, c]) => `<span class="task-chip">${ctx.esc(w)} (${c})</span>`).join('');
    };
    box.querySelector('#rdIn').oninput = render;
    if (ctx.droppedFile) ctx.droppedFile.text().then((t) => { box.querySelector('#rdIn').value = t; render(); }); else render();
  };
})();
