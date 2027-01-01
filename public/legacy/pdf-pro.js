/* iSmartUtilityKit v3.4 — PDF Pro Pack (9 offline tools: Compare, N-up/Booklet, Interleave, Metadata/Bookmarks/Attachments, Link Auditor, Resize, Table Extractor, Doc->PDF, Signature Extractor) */
(() => {
  'use strict';
  const T = (window.PK_TOOLS = window.PK_TOOLS || {});
  const winAnsi = (s) => String(s ?? '').replace(/₹/g, 'Rs. ').replace(/[—–]/g, '-').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/•/g, '*').replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '');
  const csvEsc = (v) => { const s = String(v ?? ''); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };

  async function makeDemoPdf(pagesCount = 4, title = 'Sample Document', variant = 'A') {
    const { PDFDocument, StandardFonts, rgb } = window.PDFLib;
    const d = await PDFDocument.create();
    const helv = await d.embedFont(StandardFonts.Helvetica);
    const bold = await d.embedFont(StandardFonts.HelveticaBold);
    d.setTitle(title); d.setAuthor('iSmartUtilityKit'); d.setSubject('Offline PDF Demo');
    for (let i = 1; i <= pagesCount; i++) {
      const p = d.addPage([595.28, 841.89]);
      const accent = variant === 'B' ? rgb(0.82, 0.22, 0.18) : rgb(0.18, 0.30, 0.85);
      p.drawRectangle({ x: 0, y: 785, width: 595.28, height: 57, color: accent });
      p.drawText(`${title} — Page ${i}`, { x: 40, y: 806, size: 17, font: bold, color: rgb(1, 1, 1) });
      p.drawText(`Revision: ${variant === 'B' ? 'v2.0 (Updated)' : 'v1.0 (Baseline)'}`, { x: 40, y: 742, size: 12, font: bold, color: rgb(0.15, 0.16, 0.2) });
      p.drawText(variant === 'B' ? 'Updated budget allocation: Rs. 2,85,000 approved for Q4.' : 'Initial budget allocation: Rs. 2,40,000 proposed for Q4.', { x: 40, y: 716, size: 11, font: helv, color: rgb(0.25, 0.27, 0.32) });
      // Draw mini table for Table Extractor
      const rows = [
        ['Item', 'Qty', 'Unit Price', 'Total'],
        ['Cloud Server', '2', '4500', '9000'],
        ['SSL Wildcard', '1', variant === 'B' ? '3200' : '2800', variant === 'B' ? '3200' : '2800'],
        ['Support Plan', '4', '1500', '6000']
      ];
      rows.forEach((r, ri) => {
        const yy = 650 - ri * 26;
        if (ri === 0) p.drawRectangle({ x: 40, y: yy - 6, width: 500, height: 24, color: rgb(0.93, 0.94, 0.97) });
        r.forEach((cell, ci) => {
          p.drawText(cell, { x: 52 + ci * 125, y: yy, size: 10.5, font: ri === 0 ? bold : helv, color: rgb(0.12, 0.13, 0.16) });
        });
      });
      p.drawText('Reference: https://example.org/docs  |  Contact: mailto:team@example.org', { x: 40, y: 495, size: 10, font: helv, color: rgb(0.18, 0.30, 0.85) });
      const linkAnnot = d.context.obj({ Type: 'Annot', Subtype: 'Link', Rect: [96, 490, 232, 508], Border: [0, 0, 0], A: { Type: 'Action', S: 'URI', URI: window.PDFLib.PDFString.of(variant === 'B' ? 'https://example.org/v2' : 'https://example.org/docs') } });
      p.node.set(window.PDFLib.PDFName.of('Annots'), d.context.obj([d.context.register(linkAnnot)]));
      p.drawText(`Footer · Page ${i} of ${pagesCount}`, { x: 40, y: 34, size: 9.5, font: helv, color: rgb(0.45, 0.48, 0.52) });
    }
    return new Uint8Array(await d.save());
  }

  function needPdfJs(box, name) {
    box.innerHTML = `<div class="studio-card"><strong>${name} requires pdf.js</strong><p class="small muted">Open the full offline bundle (<code>ismartutilitykit-v3-full.html</code>) or modular <code>index.html</code> to render PDF pages locally.</p></div>`;
  }

  // ==================== 1. COMPARE PDFs ====================
  T['pdf-compare'] = (box, ctx) => {
    if (!window.pdfjsLib) return needPdfJs(box, 'Compare PDFs');
    let bytesA = null, bytesB = null, docA = null, docB = null, pageIdx = 0;
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <label class="btn btn-sm btn-yellow" style="cursor:pointer">PDF A (Original)<input type="file" accept="application/pdf" id="pcA" class="sr-only"></label>
        <label class="btn btn-sm btn-yellow" style="cursor:pointer">PDF B (Revised)<input type="file" accept="application/pdf" id="pcB" class="sr-only"></label>
        <button type="button" class="btn btn-sm" id="pcDemo">Load Demo v1 vs v2</button>
        <div class="tabs" id="pcMode">
          <button type="button" class="tab-btn active" data-m="diff">Diff Overlay</button>
          <button type="button" class="tab-btn" data-m="side">Side-by-Side</button>
          <button type="button" class="tab-btn" data-m="blend">Blend Slider</button>
        </div>
      </div>
      <div class="toolbar" style="justify-content:space-between">
        <div class="toolbar">
          <button type="button" class="btn btn-sm" id="pcPrev">‹ Prev</button>
          <span class="mono small" id="pcPageLbl">Page 1 / 1</span>
          <button type="button" class="btn btn-sm" id="pcNext">Next ›</button>
          <label class="small">Sensitivity <input type="range" id="pcSens" min="5" max="80" value="25" style="width:90px"></label>
          <label class="small hidden" id="pcBlendLbl">Blend <input type="range" id="pcBlend" min="0" max="100" value="50" style="width:90px"></label>
        </div>
        <div class="toolbar">
          <span class="badge-pill badge-coral" id="pcStat">0% changed</span>
          <button type="button" class="btn btn-sm btn-dark" id="pcExp">Export Diff PNG</button>
        </div>
      </div>
      <div id="pcStage" class="preview-box" style="overflow:auto;min-height:420px;align-items:center">
        <canvas id="pcCv" style="max-width:100%;background:#fff;box-shadow:var(--sh)"></canvas>
      </div>
      <div class="small muted">Red highlights indicate pixels present in PDF B or changed relative to PDF A. Works 100% locally via <code>pdf.js</code>.</div>
    </div>`;
    let mode = 'diff';
    const q = (s) => box.querySelector(s);
    const render = async () => {
      if (!docA && !docB) return;
      const maxP = Math.max(docA?.numPages || 0, docB?.numPages || 0);
      pageIdx = Math.max(0, Math.min(maxP - 1, pageIdx));
      q('#pcPageLbl').textContent = `Page ${pageIdx + 1} / ${maxP}`;
      const renderOne = async (doc, idx, sc = 1.15) => {
        if (!doc || idx >= doc.numPages) return null;
        const p = await doc.getPage(idx + 1);
        const vp = p.getViewport({ scale: sc });
        const c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
        await p.render({ canvasContext: g, viewport: vp }).promise;
        return c;
      };
      const cA = await renderOne(docA, pageIdx);
      const cB = await renderOne(docB, pageIdx);
      const w = Math.max(cA?.width || 400, cB?.width || 400), h = Math.max(cA?.height || 500, cB?.height || 500);
      const out = q('#pcCv'), g = out.getContext('2d');
      if (mode === 'side') {
        out.width = w * 2 + 12; out.height = h;
        g.fillStyle = '#e5e7eb'; g.fillRect(0, 0, out.width, out.height);
        g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillRect(w + 12, 0, w, h);
        if (cA) g.drawImage(cA, 0, 0); if (cB) g.drawImage(cB, w + 12, 0);
        q('#pcStat').textContent = 'Side-by-side'; return;
      }
      out.width = w; out.height = h;
      g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
      if (mode === 'blend') {
        const alpha = (Number(q('#pcBlend').value) || 50) / 100;
        if (cA) g.drawImage(cA, 0, 0);
        if (cB) { g.globalAlpha = alpha; g.drawImage(cB, 0, 0); g.globalAlpha = 1; }
        q('#pcStat').textContent = `Blend ${Math.round(alpha * 100)}%`; return;
      }
      const dCanvas = (src) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const cg = c.getContext('2d'); cg.fillStyle = '#fff'; cg.fillRect(0, 0, w, h); if (src) cg.drawImage(src, 0, 0); return cg.getImageData(0, 0, w, h); };
      const iA = dCanvas(cA), iB = dCanvas(cB), res = g.createImageData(w, h);
      const thr = Number(q('#pcSens').value) || 25;
      let diffCount = 0;
      for (let i = 0; i < res.data.length; i += 4) {
        const dr = Math.abs(iA.data[i] - iB.data[i]);
        const dg = Math.abs(iA.data[i + 1] - iB.data[i + 1]);
        const db = Math.abs(iA.data[i + 2] - iB.data[i + 2]);
        if (dr + dg + db > thr * 3) {
          diffCount++;
          res.data[i] = 220; res.data[i + 1] = 38; res.data[i + 2] = 38; res.data[i + 3] = 255;
        } else {
          const lum = (iB.data[i] + iB.data[i + 1] + iB.data[i + 2]) / 3;
          const v = Math.round(lum * 0.35 + 255 * 0.65);
          res.data[i] = v; res.data[i + 1] = v; res.data[i + 2] = v; res.data[i + 3] = 255;
        }
      }
      g.putImageData(res, 0, 0);
      const pct = ((diffCount / (w * h)) * 100).toFixed(2);
      q('#pcStat').textContent = `${pct}% pixels changed`;
    };
    const loadSide = async (which, bytes) => {
      const u8 = new Uint8Array(bytes);
      const doc = await window.pdfjsLib.getDocument({ data: u8.slice() }).promise;
      if (which === 'A') { bytesA = u8; docA = doc; } else { bytesB = u8; docB = doc; }
      render();
    };
    q('#pcA').onchange = async (e) => { const f = e.target.files?.[0]; if (f) await loadSide('A', await f.arrayBuffer()); };
    q('#pcB').onchange = async (e) => { const f = e.target.files?.[0]; if (f) await loadSide('B', await f.arrayBuffer()); };
    q('#pcDemo').onclick = async () => { await loadSide('A', await makeDemoPdf(2, 'Contract Draft', 'A')); await loadSide('B', await makeDemoPdf(2, 'Contract Draft', 'B')); pageIdx = 0; render(); };
    q('#pcPrev').onclick = () => { pageIdx--; render(); };
    q('#pcNext').onclick = () => { pageIdx++; render(); };
    q('#pcSens').oninput = render;
    q('#pcBlend').oninput = render;
    box.querySelectorAll('#pcMode .tab-btn').forEach((b) => { b.onclick = () => { mode = b.dataset.m; box.querySelectorAll('#pcMode .tab-btn').forEach((x) => x.classList.toggle('active', x === b)); q('#pcBlendLbl').classList.toggle('hidden', mode !== 'blend'); render(); }; });
    q('#pcExp').onclick = () => q('#pcCv').toBlob((bl) => bl && ctx.downloadBlob(bl, `pdf-diff-page-${pageIdx + 1}.png`));
    q('#pcDemo').click();
  };

  // ==================== 2. BOOKLET & N-UP IMPOSITION ====================
  T['pdf-nup'] = (box, ctx) => {
    let bytes = null, pageCount = 0;
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <label class="btn btn-sm btn-yellow" style="cursor:pointer">Choose PDF<input type="file" accept="application/pdf" id="nuFile" class="sr-only"></label>
        <button type="button" class="btn btn-sm" id="nuDemo">Load 4-Page Demo</button>
        <span class="small muted" id="nuInfo">No PDF loaded</span>
      </div>
      <div class="studio-grid-2">
        <div class="field-group"><label>Imposition Mode</label><select class="select" id="nuMode">
          <option value="2up">2-Up (2 pages per sheet, side-by-side)</option>
          <option value="4up">4-Up (2×2 grid per sheet)</option>
          <option value="booklet">Booklet (Saddle-stitch duplex order)</option>
        </select></div>
        <div class="field-group"><label>Output Sheet Size</label><select class="select" id="nuSheet">
          <option value="A4L" selected>A4 Landscape (842 × 595 pt)</option>
          <option value="A4P">A4 Portrait (595 × 842 pt)</option>
          <option value="LetterL">US Letter Landscape (792 × 612 pt)</option>
          <option value="LetterP">US Letter Portrait (612 × 792 pt)</option>
        </select></div>
        <div class="field-group"><label>Margin / Gutter (pt)</label><input type="number" class="input" id="nuGap" min="0" max="60" value="16"></div>
        <label class="check-row" style="align-self:end;padding-bottom:8px"><input type="checkbox" id="nuGuide" checked>Draw center fold / cut lines</label>
      </div>
      <div class="preview-box" style="min-height:140px" id="nuPrev"></div>
      <div class="toolbar"><button type="button" class="btn btn-dark" id="nuGo">Build &amp; Download Imposed PDF</button></div>
    </div>`;
    const q = (s) => box.querySelector(s);
    const getSheetOrder = (n, mode) => {
      if (mode === 'booklet') {
        const padded = Math.ceil(n / 4) * 4;
        const sheets = [];
        for (let s = 0; s < padded / 2; s++) {
          const left = s % 2 === 0 ? padded - 1 - s : s;
          const right = s % 2 === 0 ? s : padded - 1 - s;
          sheets.push([left < n ? left : null, right < n ? right : null]);
        }
        return sheets;
      }
      const per = mode === '4up' ? 4 : 2, sheets = [];
      for (let i = 0; i < n; i += per) sheets.push(Array.from({ length: per }, (_, k) => (i + k < n ? i + k : null)));
      return sheets;
    };
    const drawPrev = () => {
      if (!pageCount) { q('#nuPrev').innerHTML = '<span class="small muted">Load a PDF to preview sheet layout.</span>'; return; }
      const mode = q('#nuMode').value, sheets = getSheetOrder(pageCount, mode);
      q('#nuPrev').innerHTML = `<div class="small"><strong>${sheets.length} output sheet(s)</strong> from ${pageCount} page(s):</div>
        <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center">${sheets.slice(0, 6).map((sh, si) => `<div style="border:1.5px solid var(--edge-strong);background:#fff;border-radius:6px;padding:6px;display:grid;grid-template-columns:${mode === '4up' ? 'repeat(2,44px)' : 'repeat(2,50px)'};gap:4px">
          ${sh.map((p) => `<div style="height:40px;border:1px dashed #94a3b8;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;color:#1e293b">${p === null ? '—' : p + 1}</div>`).join('')}
          <div style="grid-column:1/-1;text-align:center;font-size:9px;color:#64748b">Sheet ${si + 1}${mode === 'booklet' ? (si % 2 === 0 ? ' (Front)' : ' (Back)') : ''}</div>
        </div>`).join('')}</div>`;
    };
    const setPdf = async (b, name) => {
      bytes = new Uint8Array(b);
      const d = await window.PDFLib.PDFDocument.load(bytes);
      pageCount = d.getPageCount();
      q('#nuInfo').textContent = `${name} · ${pageCount} page(s)`; drawPrev();
    };
    q('#nuFile').onchange = async (e) => { const f = e.target.files?.[0]; if (f) await setPdf(await f.arrayBuffer(), f.name); };
    q('#nuDemo').onclick = async () => setPdf(await makeDemoPdf(4, 'Booklet Demo', 'A'), 'booklet-demo.pdf');
    q('#nuMode').onchange = drawPrev;
    q('#nuGo').onclick = async () => {
      if (!bytes) return ctx.toast('Load a PDF first');
      const L = window.PDFLib;
      const src = await L.PDFDocument.load(bytes);
      const out = await L.PDFDocument.create();
      const mode = q('#nuMode').value, gap = Math.max(0, Number(q('#nuGap').value) || 0), guide = q('#nuGuide').checked;
      const dims = { A4L: [841.89, 595.28], A4P: [595.28, 841.89], LetterL: [792, 612], LetterP: [612, 792] }[q('#nuSheet').value];
      const [sw, sh] = dims;
      const cols = 2, rows = mode === '4up' ? 2 : 1;
      const cw = (sw - gap * (cols + 1)) / cols, ch = (sh - gap * (rows + 1)) / rows;
      const sheets = getSheetOrder(src.getPageCount(), mode);
      const embedded = await out.embedPdf(src, src.getPageIndices());
      for (const arr of sheets) {
        const pg = out.addPage([sw, sh]);
        arr.forEach((pIdx, slot) => {
          if (pIdx === null) return;
          const ep = embedded[pIdx];
          const sc = Math.min(cw / ep.width, ch / ep.height);
          const dw = ep.width * sc, dh = ep.height * sc;
          const col = slot % cols, row = Math.floor(slot / cols);
          const x = gap + col * (cw + gap) + (cw - dw) / 2;
          const y = sh - gap - (row + 1) * ch - row * gap + (ch - dh) / 2;
          pg.drawPage(ep, { x, y, width: dw, height: dh });
        });
        if (guide) {
          pg.drawLine({ start: { x: sw / 2, y: 0 }, end: { x: sw / 2, y: sh }, thickness: 0.6, color: L.rgb(0.6, 0.64, 0.7), dashArray: [4, 4] });
          if (rows === 2) pg.drawLine({ start: { x: 0, y: sh / 2 }, end: { x: sw, y: sh / 2 }, thickness: 0.6, color: L.rgb(0.6, 0.64, 0.7), dashArray: [4, 4] });
        }
      }
      ctx.downloadBlob(new Blob([await out.save()], { type: 'application/pdf' }), `imposed-${mode}.pdf`);
    };
    q('#nuDemo').click();
  };

  // ==================== 3. MERGE FRONT & BACK SCANS (INTERLEAVE) ====================
  T['pdf-interleave'] = (box, ctx) => {
    let frontBytes = null, backBytes = null, fCnt = 0, bCnt = 0;
    box.innerHTML = `<div class="studio-card">
      <div class="studio-grid-2">
        <div class="field-group"><label>Front / Odd Pages PDF (1, 3, 5…)</label><label class="btn btn-sm btn-yellow" style="cursor:pointer;width:fit-content">Choose Front PDF<input type="file" accept="application/pdf" id="ilF" class="sr-only"></label><span class="small muted" id="ilFInfo">Not loaded</span></div>
        <div class="field-group"><label>Back / Even Pages PDF (2, 4, 6…)</label><label class="btn btn-sm btn-yellow" style="cursor:pointer;width:fit-content">Choose Back PDF<input type="file" accept="application/pdf" id="ilB" class="sr-only"></label><span class="small muted" id="ilBInfo">Not loaded</span></div>
      </div>
      <div class="toolbar">
        <label class="check-row"><input type="checkbox" id="ilRev" checked>Reverse back stack (typical ADF scanner)</label>
        <button type="button" class="btn btn-sm" id="ilDemo">Load Demo Front/Back</button>
        <button type="button" class="btn btn-sm" id="ilSwap">Swap A ⇄ B</button>
      </div>
      <div class="status-bar"><span id="ilOrder">Page order preview appears here.</span></div>
      <div class="toolbar"><button type="button" class="btn btn-dark" id="ilGo">Interleave &amp; Download PDF</button></div>
    </div>`;
    const q = (s) => box.querySelector(s);
    const update = () => {
      const rev = q('#ilRev').checked;
      const ord = [], n = Math.max(fCnt, bCnt);
      for (let i = 0; i < n; i++) {
        if (i < fCnt) ord.push(`F${i + 1}`);
        if (i < bCnt) ord.push(`B${rev ? bCnt - i : i + 1}`);
      }
      q('#ilOrder').textContent = ord.length ? `Output (${ord.length} pages): ${ord.join(' → ')}` : 'Load both Front and Back PDFs.';
    };
    const loadOne = async (side, ab, name) => {
      const u8 = new Uint8Array(ab), d = await window.PDFLib.PDFDocument.load(u8);
      if (side === 'F') { frontBytes = u8; fCnt = d.getPageCount(); q('#ilFInfo').textContent = `${name} · ${fCnt} page(s)`; }
      else { backBytes = u8; bCnt = d.getPageCount(); q('#ilBInfo').textContent = `${name} · ${bCnt} page(s)`; }
      update();
    };
    q('#ilF').onchange = async (e) => { const f = e.target.files?.[0]; if (f) await loadOne('F', await f.arrayBuffer(), f.name); };
    q('#ilB').onchange = async (e) => { const f = e.target.files?.[0]; if (f) await loadOne('B', await f.arrayBuffer(), f.name); };
    q('#ilRev').onchange = update;
    q('#ilSwap').onclick = () => { [frontBytes, backBytes] = [backBytes, frontBytes]; [fCnt, bCnt] = [bCnt, fCnt]; q('#ilFInfo').textContent = `${fCnt} page(s)`; q('#ilBInfo').textContent = `${bCnt} page(s)`; update(); };
    q('#ilDemo').onclick = async () => { await loadOne('F', await makeDemoPdf(3, 'Odd Scan', 'A'), 'front.pdf'); await loadOne('B', await makeDemoPdf(3, 'Even Scan', 'B'), 'back.pdf'); };
    q('#ilGo').onclick = async () => {
      if (!frontBytes || !backBytes) return ctx.toast('Load both PDFs first');
      const L = window.PDFLib;
      const dF = await L.PDFDocument.load(frontBytes), dB = await L.PDFDocument.load(backBytes);
      const out = await L.PDFDocument.create();
      const rev = q('#ilRev').checked, max = Math.max(dF.getPageCount(), dB.getPageCount());
      for (let i = 0; i < max; i++) {
        if (i < dF.getPageCount()) { const [p] = await out.copyPages(dF, [i]); out.addPage(p); }
        if (i < dB.getPageCount()) { const [p] = await out.copyPages(dB, [rev ? dB.getPageCount() - 1 - i : i]); out.addPage(p); }
      }
      ctx.downloadBlob(new Blob([await out.save()], { type: 'application/pdf' }), 'interleaved-scans.pdf');
    };
  };

  // ==================== 4. METADATA, BOOKMARKS & ATTACHMENTS ====================
  T['pdf-metadata-bookmarks'] = (box, ctx) => {
    let bytes = null, bookmarks = [], attachments = [], pageCount = 1, fileName = 'document.pdf';
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <label class="btn btn-sm btn-yellow" style="cursor:pointer">Choose PDF<input type="file" accept="application/pdf" id="mbFile" class="sr-only"></label>
        <button type="button" class="btn btn-sm" id="mbDemo">Load Demo PDF</button>
        <span class="small muted" id="mbInfo">No PDF loaded</span>
      </div>
      <div class="studio-grid-2">
        <div class="field-group"><label>Title</label><input class="input" id="mbTitle"></div>
        <div class="field-group"><label>Author</label><input class="input" id="mbAuthor"></div>
        <div class="field-group"><label>Subject</label><input class="input" id="mbSubject"></div>
        <div class="field-group"><label>Keywords (comma-separated)</label><input class="input" id="mbKw"></div>
        <div class="field-group"><label>Creator</label><input class="input" id="mbCreator"></div>
        <div class="field-group"><label>Producer</label><input class="input" id="mbProd"></div>
      </div>
      <div class="field-group">
        <label>Bookmarks / Outlines (written to PDF /Outlines tree)</label>
        <div class="toolbar"><input class="input" id="bmTxt" placeholder="Chapter title" style="max-width:240px"><input type="number" class="input" id="bmPg" min="1" value="1" style="max-width:85px"><button type="button" class="btn btn-sm" id="bmAdd">+ Add Bookmark</button></div>
        <div id="bmList" class="ws-list"></div>
      </div>
      <div class="field-group">
        <label>Embed File Attachments (optional)</label>
        <label class="btn btn-sm" style="cursor:pointer;width:fit-content">+ Attach File<input type="file" id="atInp" class="sr-only"></label>
        <div id="atList" class="small muted">No new attachments queued.</div>
      </div>
      <div class="toolbar">
        <button type="button" class="btn btn-sm" id="mbScrub">Clear All Metadata</button>
        <button type="button" class="btn btn-dark" id="mbSave">Save Updated PDF</button>
      </div>
    </div>`;
    const q = (s) => box.querySelector(s);
    const drawLists = () => {
      q('#bmList').innerHTML = bookmarks.length ? bookmarks.map((b, i) => `<div class="ws-row"><strong>${ctx.esc(b.title)}</strong><span class="small muted">Page ${b.page}</span><button type="button" class="api-x-btn" data-dbm="${i}">×</button></div>`).join('') : '<span class="small muted">No bookmarks added yet.</span>';
      q('#bmList').querySelectorAll('[data-dbm]').forEach((el) => { el.onclick = () => { bookmarks.splice(Number(el.dataset.dbm), 1); drawLists(); }; });
      q('#atList').innerHTML = attachments.length ? attachments.map((a, i) => `<span class="badge-pill">${ctx.esc(a.name)} (${ctx.fmtBytes(a.bytes.length)}) <button type="button" class="api-x-btn" data-dat="${i}">×</button></span>`).join(' ') : 'No new attachments queued.';
      q('#atList').querySelectorAll('[data-dat]').forEach((el) => { el.onclick = () => { attachments.splice(Number(el.dataset.dat), 1); drawLists(); }; });
    };
    const load = async (ab, name) => {
      bytes = new Uint8Array(ab); fileName = name;
      const d = await window.PDFLib.PDFDocument.load(bytes, { updateMetadata: false });
      pageCount = d.getPageCount();
      q('#mbInfo').textContent = `${name} · ${pageCount} page(s)`;
      q('#mbTitle').value = d.getTitle() || '';
      q('#mbAuthor').value = d.getAuthor() || '';
      q('#mbSubject').value = d.getSubject() || '';
      q('#mbKw').value = d.getKeywords() || '';
      q('#mbCreator').value = d.getCreator() || '';
      q('#mbProd').value = d.getProducer() || '';
      q('#bmPg').max = String(pageCount);
      bookmarks = Array.from({ length: Math.min(pageCount, 3) }, (_, i) => ({ title: `Section ${i + 1}`, page: i + 1 }));
      drawLists();
    };
    q('#mbFile').onchange = async (e) => { const f = e.target.files?.[0]; if (f) await load(await f.arrayBuffer(), f.name); };
    q('#mbDemo').onclick = async () => load(await makeDemoPdf(3, 'Report with Outlines', 'A'), 'report.pdf');
    q('#bmAdd').onclick = () => {
      const t = q('#bmTxt').value.trim(); if (!t) return;
      bookmarks.push({ title: t, page: Math.max(1, Math.min(pageCount, Number(q('#bmPg').value) || 1)) });
      q('#bmTxt').value = ''; drawLists();
    };
    q('#atInp').onchange = async (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      attachments.push({ name: f.name, mime: f.type || 'application/octet-stream', bytes: new Uint8Array(await f.arrayBuffer()) });
      drawLists(); e.target.value = '';
    };
    q('#mbScrub').onclick = () => { ['#mbTitle', '#mbAuthor', '#mbSubject', '#mbKw', '#mbCreator', '#mbProd'].forEach((id) => { q(id).value = ''; }); ctx.toast('Metadata fields cleared — click Save Updated PDF'); };
    q('#mbSave').onclick = async () => {
      if (!bytes) return ctx.toast('Load a PDF first');
      const L = window.PDFLib;
      const d = await L.PDFDocument.load(bytes, { updateMetadata: false });
      d.setTitle(winAnsi(q('#mbTitle').value)); d.setAuthor(winAnsi(q('#mbAuthor').value));
      d.setSubject(winAnsi(q('#mbSubject').value));
      d.setKeywords(q('#mbKw').value.split(',').map((s) => winAnsi(s.trim())).filter(Boolean));
      d.setCreator(winAnsi(q('#mbCreator').value)); d.setProducer(winAnsi(q('#mbProd').value));
      // Write /Outlines tree directly via pdf-lib low-level context
      if (bookmarks.length) {
        const outlineRef = d.context.nextRef();
        const refs = bookmarks.map(() => d.context.nextRef());
        const pages = d.getPages();
        bookmarks.forEach((bm, i) => {
          const pRef = pages[Math.max(0, Math.min(pages.length - 1, bm.page - 1))].ref;
          const dict = {
            Title: L.PDFString.of(winAnsi(bm.title)),
            Parent: outlineRef,
            Dest: d.context.obj([pRef, L.PDFName.of('Fit')])
          };
          if (i > 0) dict.Prev = refs[i - 1];
          if (i < refs.length - 1) dict.Next = refs[i + 1];
          d.context.assign(refs[i], d.context.obj(dict));
        });
        d.context.assign(outlineRef, d.context.obj({ Type: L.PDFName.of('Outlines'), First: refs[0], Last: refs[refs.length - 1], Count: bookmarks.length }));
        d.catalog.set(L.PDFName.of('Outlines'), outlineRef);
      }
      for (const a of attachments) await d.attach(a.bytes, a.name, { mimeType: a.mime, description: 'Embedded by iSmartUtilityKit' });
      ctx.downloadBlob(new Blob([await d.save()], { type: 'application/pdf' }), fileName.replace(/\.pdf$/i, '') + '-updated.pdf');
    };
    q('#mbDemo').click();
  };

  // ==================== 5. PDF LINK AUDITOR ====================
  T['pdf-link-auditor'] = (box, ctx) => {
    let bytes = null, links = [], fileName = 'document.pdf';
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <label class="btn btn-sm btn-yellow" style="cursor:pointer">Choose PDF<input type="file" accept="application/pdf" id="laFile" class="sr-only"></label>
        <button type="button" class="btn btn-sm" id="laDemo">Load Demo PDF</button>
        <button type="button" class="btn btn-sm" id="laCsv">Export CSV</button>
        <button type="button" class="btn btn-sm btn-dark" id="laStrip">Strip All Links &amp; Save PDF</button>
      </div>
      <div class="status-bar"><span id="laStat">Load a PDF to inspect URI annotations &amp; plain-text URLs.</span></div>
      <div class="data-table-wrap"><table class="data-table"><thead><tr><th>Page</th><th>Type</th><th>URL / URI</th><th>Safety Check</th></tr></thead><tbody id="laBody"></tbody></table></div>
    </div>`;
    const q = (s) => box.querySelector(s);
    const classify = (u) => {
      if (/^https:\/\//i.test(u)) return '<span class="badge-pill badge-mint">HTTPS OK</span>';
      if (/^mailto:/i.test(u)) return '<span class="badge-pill">Mailto</span>';
      if (/^http:\/\//i.test(u)) return '<span class="badge-pill badge-yellow">Insecure HTTP</span>';
      if (/^javascript:/i.test(u)) return '<span class="badge-pill badge-coral">Risky scheme</span>';
      return '<span class="badge-pill">Other</span>';
    };
    const scan = async (ab, name) => {
      bytes = new Uint8Array(ab); fileName = name; links = [];
      const L = window.PDFLib, d = await L.PDFDocument.load(bytes);
      d.getPages().forEach((pg, pi) => {
        const annots = pg.node.lookupMaybe(L.PDFName.of('Annots'), L.PDFArray);
        if (!annots) return;
        for (let i = 0; i < annots.size(); i++) {
          const a = annots.lookupMaybe(i, L.PDFDict); if (!a) continue;
          const act = a.lookupMaybe(L.PDFName.of('A'), L.PDFDict); if (!act) continue;
          const uriObj = act.lookup(L.PDFName.of('URI'));
          if (uriObj) links.push({ page: pi + 1, type: 'Annotation', url: uriObj.decodeText ? uriObj.decodeText() : String(uriObj).replace(/^\(|\)$/g, '') });
        }
      });
      q('#laStat').textContent = `${name} · ${d.getPageCount()} page(s) · Found ${links.length} clickable link annotation(s)`;
      q('#laBody').innerHTML = links.length ? links.map((l) => `<tr><td>${l.page}</td><td>${l.type}</td><td class="mono small">${ctx.esc(l.url)}</td><td>${classify(l.url)}</td></tr>`).join('') : '<tr><td colspan="4" class="muted">No clickable /URI link annotations found in this PDF.</td></tr>';
    };
    q('#laFile').onchange = async (e) => { const f = e.target.files?.[0]; if (f) await scan(await f.arrayBuffer(), f.name); };
    q('#laDemo').onclick = async () => scan(await makeDemoPdf(3, 'Links Demo', 'A'), 'links-demo.pdf');
    q('#laCsv').onclick = () => {
      if (!links.length) return ctx.toast('No links to export');
      ctx.downloadText(['Page,Type,URL', ...links.map((l) => `${l.page},${l.type},${csvEsc(l.url)}`)].join('\n'), 'pdf-links.csv', 'text/csv');
    };
    q('#laStrip').onclick = async () => {
      if (!bytes) return ctx.toast('Load a PDF first');
      const L = window.PDFLib, d = await L.PDFDocument.load(bytes);
      d.getPages().forEach((pg) => pg.node.delete(L.PDFName.of('Annots')));
      ctx.downloadBlob(new Blob([await d.save()], { type: 'application/pdf' }), fileName.replace(/\.pdf$/i, '') + '-no-links.pdf');
    };
    q('#laDemo').click();
  };

  // ==================== 6. PDF PAGE RESIZE / STANDARDIZE ====================
  T['pdf-resize'] = (box, ctx) => {
    let bytes = null, fileName = 'document.pdf', infoText = '';
    const SIZES = { A4: [595.28, 841.89], Letter: [612, 792], Legal: [612, 1008], A3: [841.89, 1190.55], A5: [419.53, 595.28] };
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <label class="btn btn-sm btn-yellow" style="cursor:pointer">Choose PDF<input type="file" accept="application/pdf" id="rsFile" class="sr-only"></label>
        <button type="button" class="btn btn-sm" id="rsDemo">Load Demo PDF</button>
        <span class="small muted" id="rsInfo">No PDF loaded</span>
      </div>
      <div class="studio-grid-2">
        <div class="field-group"><label>Target Paper Size</label><select class="select" id="rsSize"><option>A4</option><option>Letter</option><option>Legal</option><option>A3</option><option>A5</option><option value="Custom">Custom (mm)</option></select></div>
        <div class="field-group"><label>Orientation</label><select class="select" id="rsOri"><option value="auto">Auto (match page)</option><option value="portrait">Portrait</option><option value="landscape">Landscape</option></select></div>
        <div class="field-group hidden" id="rsCW"><label>Width (mm)</label><input type="number" class="input" id="rsWmm" value="210"></div>
        <div class="field-group hidden" id="rsCH"><label>Height (mm)</label><input type="number" class="input" id="rsHmm" value="297"></div>
        <div class="field-group"><label>Scaling Mode</label><select class="select" id="rsFit"><option value="fit">Fit (preserve aspect ratio)</option><option value="fill">Fill (crop edges slightly)</option><option value="stretch">Stretch to page</option></select></div>
        <div class="field-group"><label>Outer Margin (pt)</label><input type="number" class="input" id="rsMar" min="0" max="100" value="0"></div>
      </div>
      <div class="toolbar"><button type="button" class="btn btn-dark" id="rsGo">Resize &amp; Download PDF</button></div>
    </div>`;
    const q = (s) => box.querySelector(s);
    q('#rsSize').onchange = () => { const c = q('#rsSize').value === 'Custom'; q('#rsCW').classList.toggle('hidden', !c); q('#rsCH').classList.toggle('hidden', !c); };
    const load = async (ab, name) => { bytes = new Uint8Array(ab); fileName = name; const d = await window.PDFLib.PDFDocument.load(bytes); const { width, height } = d.getPage(0).getSize(); infoText = `${name} · ${d.getPageCount()} pg · p1=${Math.round(width)}×${Math.round(height)} pt`; q('#rsInfo').textContent = infoText; };
    q('#rsFile').onchange = async (e) => { const f = e.target.files?.[0]; if (f) await load(await f.arrayBuffer(), f.name); };
    q('#rsDemo').onclick = async () => load(await makeDemoPdf(2, 'Resize Demo', 'A'), 'resize-demo.pdf');
    q('#rsGo').onclick = async () => {
      if (!bytes) return ctx.toast('Load a PDF first');
      const L = window.PDFLib, src = await L.PDFDocument.load(bytes), out = await L.PDFDocument.create();
      const base = q('#rsSize').value === 'Custom' ? [Number(q('#rsWmm').value) * 72 / 25.4, Number(q('#rsHmm').value) * 72 / 25.4] : SIZES[q('#rsSize').value];
      const ori = q('#rsOri').value, fit = q('#rsFit').value, mar = Math.max(0, Number(q('#rsMar').value) || 0);
      const embs = await out.embedPdf(src, src.getPageIndices());
      embs.forEach((ep) => {
        let [tw, th] = base;
        const isLand = ori === 'landscape' || (ori === 'auto' && ep.width > ep.height);
        if (isLand && th > tw) [tw, th] = [th, tw];
        if (!isLand && tw > th) [tw, th] = [th, tw];
        const pg = out.addPage([tw, th]);
        const aw = Math.max(20, tw - mar * 2), ah = Math.max(20, th - mar * 2);
        let dw = aw, dh = ah;
        if (fit === 'fit') { const sc = Math.min(aw / ep.width, ah / ep.height); dw = ep.width * sc; dh = ep.height * sc; }
        else if (fit === 'fill') { const sc = Math.max(aw / ep.width, ah / ep.height); dw = ep.width * sc; dh = ep.height * sc; }
        pg.drawPage(ep, { x: (tw - dw) / 2, y: (th - dh) / 2, width: dw, height: dh });
      });
      ctx.downloadBlob(new Blob([await out.save()], { type: 'application/pdf' }), fileName.replace(/\.pdf$/i, '') + `-${q('#rsSize').value.toLowerCase()}.pdf`);
    };
    q('#rsDemo').click();
  };

  // ==================== 7. PDF TABLE EXTRACTOR -> CSV ====================
  T['pdf-table-extract'] = (box, ctx) => {
    if (!window.pdfjsLib) return needPdfJs(box, 'PDF Table Extractor');
    let bytes = null, rows = [];
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <label class="btn btn-sm btn-yellow" style="cursor:pointer">Choose PDF<input type="file" accept="application/pdf" id="teFile" class="sr-only"></label>
        <button type="button" class="btn btn-sm" id="teDemo">Load Demo Table PDF</button>
        <label class="small">Page <input type="number" class="input" id="tePg" min="1" value="1" style="width:64px"></label>
        <label class="small">Row Y-Tol <input type="number" class="input" id="teYTol" min="1" max="20" value="5" style="width:58px"></label>
        <button type="button" class="btn btn-sm btn-dark" id="teRun">Extract</button>
        <button type="button" class="btn btn-sm" id="teCsv">Export CSV</button>
        <button type="button" class="btn btn-sm" id="teJson">Export JSON</button>
      </div>
      <div class="data-table-wrap" style="max-height:420px;overflow:auto"><table class="data-table" id="teTable"></table></div>
      <div class="small muted">Groups positioned text items into rows using Y-coordinate clustering. Best on digital PDFs (not scanned images).</div>
    </div>`;
    const q = (s) => box.querySelector(s);
    const extract = async () => {
      if (!bytes) return;
      const doc = await window.pdfjsLib.getDocument({ data: bytes.slice() }).promise;
      const pNo = Math.max(1, Math.min(doc.numPages, Number(q('#tePg').value) || 1));
      q('#tePg').max = String(doc.numPages);
      const pg = await doc.getPage(pNo), tc = await pg.getTextContent();
      const yTol = Number(q('#teYTol').value) || 5;
      const grouped = [];
      tc.items.filter((i) => i.str && i.str.trim()).forEach((it) => {
        const y = it.transform[5], x = it.transform[4];
        let row = grouped.find((g) => Math.abs(g.y - y) <= yTol);
        if (!row) { row = { y, cells: [] }; grouped.push(row); }
        row.cells.push({ x, s: it.str.trim() });
      });
      grouped.sort((a, b) => b.y - a.y);
      rows = grouped.map((r) => r.cells.sort((a, b) => a.x - b.x).map((c) => c.s));
      const maxCols = Math.max(1, ...rows.map((r) => r.length));
      q('#teTable').innerHTML = rows.map((r, ri) => `<tr>${Array.from({ length: maxCols }, (_, ci) => (ri === 0 ? `<th>${ctx.esc(r[ci] || '')}</th>` : `<td>${ctx.esc(r[ci] || '')}</td>`)).join('')}</tr>`).join('');
    };
    q('#teFile').onchange = async (e) => { const f = e.target.files?.[0]; if (f) { bytes = new Uint8Array(await f.arrayBuffer()); await extract(); } };
    q('#teDemo').onclick = async () => { bytes = await makeDemoPdf(1, 'Invoice Table', 'A'); await extract(); };
    q('#teRun').onclick = extract;
    q('#teCsv').onclick = () => rows.length && ctx.downloadText(rows.map((r) => r.map(csvEsc).join(',')).join('\n'), 'extracted-table.csv', 'text/csv');
    q('#teJson').onclick = () => {
      if (!rows.length) return;
      const [hdr, ...body] = rows;
      const objs = body.map((r) => Object.fromEntries(hdr.map((k, i) => [k || `col_${i + 1}`, r[i] || ''])));
      ctx.downloadText(JSON.stringify(objs, null, 2), 'extracted-table.json', 'application/json');
    };
    q('#teDemo').click();
  };

  // ==================== 8. HTML / MARKDOWN / CSV / TEXT -> PDF ====================
  T['doc-to-pdf'] = (box, ctx) => {
    let tab = 'md';
    const samples = {
      text: 'iSmartUtilityKit Plain Text Report\n\nEvery line wraps cleanly to A4 or US Letter page width with automatic pagination.\n\n• 100% client-side offline pdf-lib export\n• Zero uploads, zero servers, zero watermarks',
      md: '# Quarterly Project Report\n\nPrepared locally in **iSmartUtilityKit**.\n\n## Highlights\n- Shipped PDF Editor Studio v3.3\n- Added 45 new offline tools across 12 categories\n- Zero external CDN dependencies\n\n## Notes\nAll formatting converts cleanly to multi-page vector PDF.',
      csv: 'Product,Category,Qty,Price\nNotebook Pro,Stationery,12,240\nDesk Lamp,Lighting,4,1490\nUSB-C Hub,Electronics,8,1250\nErgonomic Mouse,Electronics,6,999',
      html: '<h1>HTML Document</h1><p>This converter strips tags safely and renders <b>headings</b>, paragraphs, and list items to a clean multi-page PDF.</p><ul><li>No scripts executed</li><li>Automatic pagination</li></ul>'
    };
    box.innerHTML = `<div class="studio-card">
      <div class="tabs" id="dpTabs">
        <button type="button" class="tab-btn active" data-t="md">Markdown → PDF</button>
        <button type="button" class="tab-btn" data-t="csv">CSV Table → PDF</button>
        <button type="button" class="tab-btn" data-t="html">HTML → PDF</button>
        <button type="button" class="tab-btn" data-t="text">Text → PDF</button>
      </div>
      <div class="studio-grid-2">
        <div class="field-group"><label>Input</label><textarea class="textarea" id="dpIn" rows="12">${ctx.esc(samples.md)}</textarea></div>
        <div class="field-group">
          <label>PDF Page Options</label>
          <div class="ped-grid2">
            <label class="small">Size<select class="select" id="dpSize"><option value="A4">A4</option><option value="Letter">Letter</option></select></label>
            <label class="small">Font Size (pt)<input type="number" class="input" id="dpFs" min="8" max="20" value="11"></label>
            <label class="small">Margin (pt)<input type="number" class="input" id="dpMar" min="20" max="90" value="44"></label>
            <label class="small">Filename<input class="input" id="dpName" value="converted.pdf"></label>
          </div>
          <label class="check-row small" style="margin-top:8px"><input type="checkbox" id="dpNums" checked>Add page numbers in footer</label>
          <div class="toolbar" style="margin-top:auto"><button type="button" class="btn btn-dark" id="dpGo">Generate &amp; Download PDF</button></div>
        </div>
      </div>
    </div>`;
    const q = (s) => box.querySelector(s);
    box.querySelectorAll('#dpTabs .tab-btn').forEach((b) => { b.onclick = () => { tab = b.dataset.t; box.querySelectorAll('#dpTabs .tab-btn').forEach((x) => x.classList.toggle('active', x === b)); q('#dpIn').value = samples[tab]; }; });
    const parseCsvLine = (ln) => { const out = []; let cur = '', qd = false; for (let i = 0; i < ln.length; i++) { const c = ln[i]; if (c === '"') { if (qd && ln[i + 1] === '"') { cur += '"'; i++; } else qd = !qd; } else if (c === ',' && !qd) { out.push(cur); cur = ''; } else cur += c; } out.push(cur); return out; };
    const wrapLines = (text, font, sz, maxW) => {
      const words = winAnsi(text).split(/\s+/), lines = []; let cur = '';
      words.forEach((w) => {
        const cand = cur ? `${cur} ${w}` : w;
        if (font.widthOfTextAtSize(cand, sz) > maxW && cur) { lines.push(cur); cur = w; } else cur = cand;
      });
      if (cur) lines.push(cur);
      return lines.length ? lines : [''];
    };
    q('#dpGo').onclick = async () => {
      const L = window.PDFLib, d = await L.PDFDocument.create();
      const helv = await d.embedFont(L.StandardFonts.Helvetica), bold = await d.embedFont(L.StandardFonts.HelveticaBold);
      const [pw, ph] = q('#dpSize').value === 'Letter' ? [612, 792] : [595.28, 841.89];
      const fs = Math.max(8, Number(q('#dpFs').value) || 11), mar = Math.max(20, Number(q('#dpMar').value) || 44);
      let pg = d.addPage([pw, ph]), y = ph - mar;
      const newPage = () => { pg = d.addPage([pw, ph]); y = ph - mar; };
      const raw = q('#dpIn').value;
      if (tab === 'csv') {
        const rows = raw.trim().split(/\r?\n/).filter(Boolean).map(parseCsvLine);
        const cols = Math.max(1, ...rows.map((r) => r.length)), cw = (pw - mar * 2) / cols, rh = fs + 10;
        rows.forEach((r, ri) => {
          if (y - rh < mar + 18) newPage();
          if (ri === 0) pg.drawRectangle({ x: mar, y: y - rh + 4, width: pw - mar * 2, height: rh, color: L.rgb(0.92, 0.94, 0.97) });
          r.forEach((c, ci) => {
            pg.drawRectangle({ x: mar + ci * cw, y: y - rh + 4, width: cw, height: rh, borderColor: L.rgb(0.8, 0.83, 0.88), borderWidth: 0.5 });
            pg.drawText(winAnsi(c).slice(0, Math.max(6, Math.floor(cw / (fs * 0.52)))), { x: mar + ci * cw + 5, y: y - fs, size: fs - 1, font: ri === 0 ? bold : helv, color: L.rgb(0.1, 0.12, 0.16) });
          });
          y -= rh;
        });
      } else {
        const src = tab === 'html' ? raw.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<\/(h[1-6]|p|li|div|tr)>/gi, '\n').replace(/<h([1-6])[^>]*>/gi, (_, n) => '#'.repeat(Number(n)) + ' ').replace(/<li[^>]*>/gi, '- ').replace(/<[^>]+>/g, '') : raw;
        src.split(/\r?\n/).forEach((ln) => {
          let font = helv, sz = fs, gap = 4, txt = ln;
          if (/^###\s+/.test(ln)) { font = bold; sz = fs + 2; txt = ln.replace(/^###\s+/, ''); gap = 6; }
          else if (/^##\s+/.test(ln)) { font = bold; sz = fs + 4; txt = ln.replace(/^##\s+/, ''); gap = 8; }
          else if (/^#\s+/.test(ln)) { font = bold; sz = fs + 8; txt = ln.replace(/^#\s+/, ''); gap = 10; }
          else if (/^[-*]\s+/.test(ln)) txt = '* ' + ln.replace(/^[-*]\s+/, '').replace(/\*\*(.*?)\*\*/g, '$1');
          else txt = ln.replace(/\*\*(.*?)\*\*/g, '$1');
          wrapLines(txt, font, sz, pw - mar * 2).forEach((wl) => {
            if (y - sz < mar + 18) newPage();
            pg.drawText(wl, { x: mar, y: y - sz, size: sz, font, color: L.rgb(0.12, 0.13, 0.16) });
            y -= sz * 1.38;
          });
          y -= gap;
        });
      }
      if (q('#dpNums').checked) {
        const all = d.getPages();
        all.forEach((p, i) => p.drawText(`Page ${i + 1} of ${all.length}`, { x: pw / 2 - 26, y: 18, size: 9, font: helv, color: L.rgb(0.45, 0.48, 0.54) }));
      }
      const fn = q('#dpName').value.trim().endsWith('.pdf') ? q('#dpName').value.trim() : (q('#dpName').value.trim() || 'converted') + '.pdf';
      ctx.downloadBlob(new Blob([await d.save()], { type: 'application/pdf' }), fn);
    };
  };

  // ==================== 9. SIGNATURE EXTRACTOR ====================
  T['signature-extractor'] = (box, ctx) => {
    let srcImg = null;
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <label class="btn btn-sm btn-yellow" style="cursor:pointer">Upload Signature Photo<input type="file" accept="image/*" id="sxFile" class="sr-only"></label>
        <button type="button" class="btn btn-sm" id="sxDemo">Use Demo Paper Scan</button>
        <label class="small">Threshold <input type="range" id="sxThr" min="60" max="245" value="185" style="width:120px"></label>
        <label class="small">Ink <input type="color" id="sxCol" value="#0f172a"></label>
        <label class="check-row small"><input type="checkbox" id="sxTrim" checked>Auto-trim margins</label>
        <button type="button" class="btn btn-sm btn-dark" id="sxSave">Download Transparent PNG</button>
      </div>
      <div class="preview-box" style="background:repeating-conic-gradient(#e5e7eb 0% 25%,#fff 0% 50%) 50% / 16px 16px;min-height:220px"><canvas id="sxCv" style="max-width:100%"></canvas></div>
      <div class="small muted">Removes paper background using luminance thresholding and re-tints extracted ink to a crisp transparent PNG ready for PDFs &amp; invoices.</div>
    </div>`;
    const q = (s) => box.querySelector(s);
    const makeDemoScan = () => {
      const c = document.createElement('canvas'); c.width = 560; c.height = 200;
      const g = c.getContext('2d'); g.fillStyle = '#e7e2d7'; g.fillRect(0, 0, c.width, c.height);
      for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(0,0,0,0.015)'; g.fillRect(i * 10, 0, 4, 200); }
      g.fillStyle = '#1e3a8a'; g.font = 'italic 58px Georgia, serif'; g.fillText('A. K. Verma', 85, 118);
      g.strokeStyle = '#1e3a8a'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(80, 134); g.quadraticCurveTo(250, 152, 430, 122); g.stroke();
      const im = new Image(); im.onload = () => { srcImg = im; process(); }; im.src = c.toDataURL('image/png');
    };
    const process = () => {
      if (!srcImg) return;
      const w = srcImg.naturalWidth || srcImg.width, h = srcImg.naturalHeight || srcImg.height;
      const sc = Math.min(1, 1000 / Math.max(w, h)), cw = Math.round(w * sc), ch = Math.round(h * sc);
      const tmp = document.createElement('canvas'); tmp.width = cw; tmp.height = ch;
      const tg = tmp.getContext('2d'); tg.drawImage(srcImg, 0, 0, cw, ch);
      const id = tg.getImageData(0, 0, cw, ch), thr = Number(q('#sxThr').value) || 185;
      const hx = q('#sxCol').value.replace('#', '');
      const ir = parseInt(hx.slice(0, 2), 16), ig = parseInt(hx.slice(2, 4), 16), ib = parseInt(hx.slice(4, 6), 16);
      let minX = cw, minY = ch, maxX = 0, maxY = 0;
      for (let y = 0; y < ch; y++) {
        for (let x = 0; x < cw; x++) {
          const i = (y * cw + x) * 4;
          const lum = 0.299 * id.data[i] + 0.587 * id.data[i + 1] + 0.114 * id.data[i + 2];
          if (lum >= thr) { id.data[i + 3] = 0; }
          else {
            const alpha = Math.min(255, Math.round(((thr - lum) / Math.max(20, thr * 0.45)) * 255));
            id.data[i] = ir; id.data[i + 1] = ig; id.data[i + 2] = ib; id.data[i + 3] = alpha;
            if (alpha > 30) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
          }
        }
      }
      tg.putImageData(id, 0, 0);
      const cv = q('#sxCv');
      if (q('#sxTrim').checked && maxX > minX && maxY > minY) {
        const pad = 14, sx = Math.max(0, minX - pad), sy = Math.max(0, minY - pad);
        const sw = Math.min(cw - sx, maxX - minX + pad * 2), sh = Math.min(ch - sy, maxY - minY + pad * 2);
        cv.width = sw; cv.height = sh; cv.getContext('2d').drawImage(tmp, sx, sy, sw, sh, 0, 0, sw, sh);
      } else { cv.width = cw; cv.height = ch; cv.getContext('2d').drawImage(tmp, 0, 0); }
    };
    q('#sxFile').onchange = (e) => { const f = e.target.files?.[0]; if (!f) return; const im = new Image(); im.onload = () => { srcImg = im; process(); }; im.src = URL.createObjectURL(f); };
    q('#sxDemo').onclick = makeDemoScan;
    ['#sxThr', '#sxCol', '#sxTrim'].forEach((id) => { q(id).oninput = process; });
    q('#sxSave').onclick = () => q('#sxCv').toBlob((b) => b && ctx.downloadBlob(b, 'signature-transparent.png'));
    makeDemoScan();
  };
})();
