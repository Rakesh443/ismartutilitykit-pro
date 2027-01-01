/* iSmartUtilityKit v4.0 — PDF Master Workbench (Single persistent PDF session -> switch across Edit/Redact, Organize/Rotate/Split/N-up, Watermark/Numbers, Metadata/Links, Protect/Unlock & Extract without re-uploading!) */
(() => {
  'use strict';
  const T = (window.PK_TOOLS = window.PK_TOOLS || {});
  const winAnsi = (s) => String(s ?? '').replace(/₹/g, 'Rs. ').replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '');

  async function buildDemoPdf() {
    const L = window.PDFLib, d = await L.PDFDocument.create();
    const h = await d.embedFont(L.StandardFonts.Helvetica), b = await d.embedFont(L.StandardFonts.HelveticaBold);
    d.setTitle('PDF Master Workbench Demo'); d.setAuthor('iSmartUtilityKit');
    for (let i = 1; i <= 3; i++) {
      const p = d.addPage([595.28, 841.89]);
      p.drawRectangle({ x: 0, y: 785, width: 595.28, height: 57, color: L.rgb(0.11, 0.11, 0.10) });
      p.drawText(`Master Workbench Sample — Page ${i}`, { x: 40, y: 806, size: 17, font: b, color: L.rgb(0.96, 0.86, 0.52) });
      p.drawText(`Load one PDF once and chain Edit, Stamp, Resize, Extract, Merge & Protect seamlessly.`, { x: 40, y: 728, size: 11.5, font: h, color: L.rgb(0.2, 0.22, 0.26) });
      p.drawText(`Confidential Ref: WB-2026-00${i}`, { x: 40, y: 696, size: 11, font: b, color: L.rgb(0.75, 0.18, 0.14) });
    }
    return new Uint8Array(await d.save());
  }

  T['pdf-workbench'] = (box, ctx) => {
    let bytes = null, fileName = 'document.pdf', pageCount = 0, tab = 'overview';
    box.innerHTML = `<div class="pro-shell">
      <div class="pro-topbar">
        <div class="toolbar" style="gap:6px">
          <label class="btn btn-sm btn-yellow" style="cursor:pointer">Load PDF Once<input type="file" accept="application/pdf" id="pwFile" class="sr-only"></label>
          <button type="button" class="btn btn-sm" id="pwDemo">Demo 3-Page PDF</button>
          <span class="small muted mono" id="pwInfo">No PDF loaded</span>
        </div>
        <div class="toolbar" style="gap:5px">
          <button type="button" class="btn btn-sm" id="pwSendEdit">Open in Full Editor →</button>
          <button type="button" class="btn btn-sm btn-dark" id="pwSendProt">Encrypt / Protect →</button>
        </div>
      </div>
      <div class="pro-subbar" id="pwTabs">
        ${[['overview','Session & Quick Actions'],['stamp','Watermark & Numbers'],['organize','Rotate / Reverse / Extract'],['meta','Metadata & Clean'],['export','Images / Text']].map(([id, l]) => `<button type="button" class="wb-tab${tab === id ? ' active' : ''}" data-wt="${id}">${l}</button>`).join('')}
      </div>
      <div id="pwBody" style="padding:18px;flex:1 1 0;min-height:0;overflow:auto"></div>
      <div class="pro-status"><span>One persistent PDF session · chain Stamp, Rotate, Scrub, Extract &amp; Protect without re-uploading</span><span>100% offline</span></div>
    </div>`;

    const q = (s) => box.querySelector(s);
    const setPdf = async (u8, name) => {
      bytes = new Uint8Array(u8); fileName = name || 'document.pdf';
      const d = await window.PDFLib.PDFDocument.load(bytes, { updateMetadata: false });
      pageCount = d.getPageCount();
      q('#pwInfo').textContent = `${fileName} · ${pageCount} pg · ${ctx.fmtBytes(bytes.byteLength)}`;
      render();
    };
    const render = () => {
      q('#pwTabs').querySelectorAll('[data-wt]').forEach((b) => b.classList.toggle('active', b.dataset.wt === tab));
      const body = q('#pwBody');
      if (!bytes) { body.innerHTML = '<div class="empty-striped">Load a PDF or click Demo 3-Page PDF above.</div>'; return; }
      if (tab === 'overview') {
        body.innerHTML = `<div class="quick-grid">
          <button type="button" class="card" id="pwActEdit" style="padding:16px;text-align:left;cursor:pointer"><strong>✏️ Visual Edit &amp; Redact</strong><div class="small muted">Send this exact PDF to the dual-layer PDF Editor Studio without re-uploading.</div></button>
          <button type="button" class="card" id="pwActProt" style="padding:16px;text-align:left;cursor:pointer"><strong>🔒 Protect with Password</strong><div class="small muted">Encrypt with ISO RC4-128 User/Owner passwords &amp; permissions.</div></button>
          <button type="button" class="card" id="pwActDl" style="padding:16px;text-align:left;cursor:pointer"><strong>💾 Download Current PDF</strong><div class="small muted">Save ${ctx.esc(fileName)} (${ctx.fmtBytes(bytes.byteLength)}).</div></button>
          <a href="#/tool/pdf-compare" class="card" style="padding:16px;text-decoration:none;color:inherit"><strong>◫ Compare PDFs</strong><div class="small muted">Open pixel-diff overlay comparing two PDF revisions.</div></a>
        </div>`;
        q('#pwActEdit').onclick = () => ctx.sendTo('pdf-editor', { pdfBytes: new Blob([bytes], { type: 'application/pdf' }), fileName }, 'Loaded into PDF Editor Studio');
        q('#pwActProt').onclick = () => ctx.sendTo('pdf-protect', { pdfBytes: new Blob([bytes], { type: 'application/pdf' }), fileName }, 'Loaded into Protect PDF');
        q('#pwActDl').onclick = () => ctx.downloadBlob(new Blob([bytes], { type: 'application/pdf' }), fileName);
      } else if (tab === 'stamp') {
        body.innerHTML = `<div class="studio-grid-2">
          <div class="field-group"><label>Diagonal Watermark</label><input class="input" id="wsTxt" value="CONFIDENTIAL"><label class="small">Opacity <input type="range" id="wsOp" min="0.05" max="0.6" step="0.05" value="0.18"></label></div>
          <div class="field-group"><label>Footer Header/Numbers</label><input class="input" id="wsHdr" placeholder="Header text (optional)"><label class="check-row small"><input type="checkbox" id="wsNum" checked>Stamp "Page X of Y"</label></div>
        </div><div class="toolbar" style="margin-top:12px"><button type="button" class="btn btn-yellow" id="wsApply">Apply to Session PDF</button></div>`;
        q('#wsApply').onclick = async () => {
          const L = window.PDFLib, d = await L.PDFDocument.load(bytes);
          const f = await d.embedFont(L.StandardFonts.Helvetica), fb = await d.embedFont(L.StandardFonts.HelveticaBold);
          const wm = winAnsi(q('#wsTxt').value.trim()), hdr = winAnsi(q('#wsHdr').value.trim()), op = Number(q('#wsOp').value) || 0.18;
          d.getPages().forEach((pg, i) => {
            const { width, height } = pg.getSize();
            if (wm) { const w = fb.widthOfTextAtSize(wm, 44); pg.drawText(wm, { x: width / 2 - (w / 2) * 0.866, y: height / 2 - (w / 2) * 0.5, size: 44, font: fb, color: L.rgb(0.85, 0.15, 0.12), opacity: op, rotate: L.degrees(30) }); }
            if (hdr) pg.drawText(hdr, { x: 30, y: height - 22, size: 9, font: f, color: L.rgb(0.35, 0.38, 0.44) });
            if (q('#wsNum').checked) pg.drawText(`Page ${i + 1} of ${d.getPageCount()}`, { x: width / 2 - 26, y: 16, size: 9, font: f, color: L.rgb(0.35, 0.38, 0.44) });
          });
          await setPdf(await d.save(), fileName.replace(/\.pdf$/i, '') + '-stamped.pdf'); ctx.toast('Applied stamp to session PDF!');
        };
      } else if (tab === 'organize') {
        body.innerHTML = `<div class="toolbar" style="margin-bottom:10px">
          <button type="button" class="btn btn-sm" id="woRot90">Rotate All +90°</button>
          <button type="button" class="btn btn-sm" id="woRev">Reverse Page Order</button>
          <input class="input mono" id="woExt" value="1-${pageCount}" style="max-width:140px">
          <button type="button" class="btn btn-sm btn-yellow" id="woExtGo">Keep Only Range</button>
        </div><div class="small muted">All changes update the shared session PDF immediately — then switch to Stamp, Protect, or Export!</div>`;
        q('#woRot90').onclick = async () => { const L = window.PDFLib, d = await L.PDFDocument.load(bytes); d.getPages().forEach((p) => p.setRotation(L.degrees((p.getRotation().angle + 90) % 360))); await setPdf(await d.save(), fileName); ctx.toast('Rotated all pages +90°'); };
        q('#woRev').onclick = async () => { const L = window.PDFLib, s = await L.PDFDocument.load(bytes), o = await L.PDFDocument.create(); const idx = s.getPageIndices().reverse(); (await o.copyPages(s, idx)).forEach((p) => o.addPage(p)); await setPdf(await o.save(), fileName); ctx.toast('Reversed page order'); };
        q('#woExtGo').onclick = async () => {
          const L = window.PDFLib, s = await L.PDFDocument.load(bytes), o = await L.PDFDocument.create(), out = new Set();
          q('#woExt').value.split(',').forEach((t) => { const m = t.trim().match(/^(\d+)-(\d+)$/); if (m) { for (let i = +m[1]; i <= Math.min(s.getPageCount(), +m[2]); i++) if (i >= 1) out.add(i - 1); } else if (/^\d+$/.test(t.trim())) { const n = +t.trim(); if (n >= 1 && n <= s.getPageCount()) out.add(n - 1); } });
          const idx = [...out].sort((a, b) => a - b); if (!idx.length) return ctx.toast('Invalid range');
          (await o.copyPages(s, idx)).forEach((p) => o.addPage(p)); await setPdf(await o.save(), fileName); ctx.toast(`Kept ${idx.length} page(s)`);
        };
      } else if (tab === 'meta') {
        body.innerHTML = `<div class="toolbar"><button type="button" class="btn btn-sm btn-yellow" id="wmScrub">Scrub All Metadata &amp; Rewrite Clean PDF</button><button type="button" class="btn btn-sm" id="wmStripL">Strip /Annots Links</button></div>`;
        q('#wmScrub').onclick = async () => { const L = window.PDFLib, d = await L.PDFDocument.load(bytes, { updateMetadata: false }); d.setTitle(''); d.setAuthor(''); d.setSubject(''); d.setKeywords([]); d.setCreator(''); d.setProducer(''); await setPdf(await d.save(), fileName.replace(/\.pdf$/i, '') + '-clean.pdf'); ctx.toast('Metadata scrubbed'); };
        q('#wmStripL').onclick = async () => { const L = window.PDFLib, d = await L.PDFDocument.load(bytes); d.getPages().forEach((p) => p.node.delete(L.PDFName.of('Annots'))); await setPdf(await d.save(), fileName); ctx.toast('All link annotations removed'); };
      } else {
        body.innerHTML = `<div class="toolbar"><button type="button" class="btn btn-sm btn-yellow" id="weTxt">Extract All Text (.txt)</button><button type="button" class="btn btn-sm btn-dark" id="weZip">Render All Pages → PNG ZIP</button></div><pre class="code-out" id="weOut" style="margin-top:10px;max-height:300px;overflow:auto"></pre>`;
        q('#weTxt').onclick = async () => {
          if (!window.pdfjsLib) return ctx.toast('pdf.js required');
          const doc = await window.pdfjsLib.getDocument({ data: bytes.slice() }).promise; let out = '';
          for (let i = 1; i <= doc.numPages; i++) { const p = await doc.getPage(i), tc = await p.getTextContent(); out += `=== Page ${i} ===\n` + tc.items.map((x) => x.str).join(' ') + '\n\n'; }
          q('#weOut').textContent = out; ctx.downloadText(out, fileName.replace(/\.pdf$/i, '') + '.txt', 'text/plain');
        };
        q('#weZip').onclick = async () => {
          if (!window.pdfjsLib || !window.JSZip) return ctx.toast('pdf.js & JSZip required');
          const doc = await window.pdfjsLib.getDocument({ data: bytes.slice() }).promise, z = new window.JSZip();
          for (let i = 1; i <= doc.numPages; i++) {
            const p = await doc.getPage(i), vp = p.getViewport({ scale: 1.6 }), c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
            await p.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
            z.file(`page-${i}.png`, await new Promise((r) => c.toBlob(r, 'image/png')));
          }
          ctx.downloadBlob(await z.generateAsync({ type: 'blob' }), fileName.replace(/\.pdf$/i, '') + '-pages.zip');
        };
      }
    };
    q('#pwFile').onchange = async (e) => { const f = e.target.files?.[0]; if (f) await setPdf(await f.arrayBuffer(), f.name); };
    q('#pwDemo').onclick = async () => setPdf(await buildDemoPdf(), 'workbench-demo.pdf');
    q('#pwSendEdit').onclick = () => bytes && ctx.sendTo('pdf-editor', { pdfBytes: new Blob([bytes], { type: 'application/pdf' }), fileName }, 'Opened in PDF Editor Studio');
    q('#pwSendProt').onclick = () => bytes && ctx.sendTo('pdf-protect', { pdfBytes: new Blob([bytes], { type: 'application/pdf' }), fileName }, 'Opened in Protect PDF');
    q('#pwTabs').querySelectorAll('[data-wt]').forEach((b) => { b.onclick = () => { tab = b.dataset.wt; render(); }; });
    q('#pwDemo').click();
  };
})();
