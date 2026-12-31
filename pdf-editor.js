/* iSmartUtilityKit v3.3 — Desktop-Class PDF Editor Studio (dual-layer zero-flicker pdf.js + pdf-lib engine)
   Features: Visual thumbnail organizer, drag-reorder, multi-PDF append, Blank A4 start, Edit Existing Text (visual replace),
   Add Text/Shapes/Arrows/Highlight/Underline/Strike/Whiteout/True Rasterized Redact/Pen/Highlighter/Eraser/Comment/Link/Image/Signature,
   CropBox trimming, Header/Footer/Page Numbers/Watermark, Metadata scrub, Undo/Redo, Search, Zoom/Fit, Range & Split ZIP export. */
(() => {
  'use strict';
  const T = (window.PK_TOOLS = window.PK_TOOLS || {});

  const uid = () => 'a' + Math.random().toString(36).slice(2, 9);
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const winAnsi = (s) => String(s ?? '').replace(/₹/g, 'Rs. ').replace(/[—–]/g, '-').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/•/g, '*').replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '');
  const hexToRgb01 = (hex) => {
    const h = String(hex || '#000000').replace('#', '');
    const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h.padEnd(6, '0');
    return [parseInt(full.slice(0, 2), 16) / 255, parseInt(full.slice(2, 4), 16) / 255, parseInt(full.slice(4, 6), 16) / 255];
  };
  const ptToMm = (pt) => (pt * 25.4 / 72).toFixed(0);
  const parsePageRanges = (str, total) => {
    const out = new Set();
    String(str || '').split(',').forEach((part) => {
      const s = part.trim(); if (!s) return;
      const m = s.match(/^(\d+)?\s*-\s*(\d+)?$/);
      if (m) {
        const a = Math.max(1, m[1] ? Number(m[1]) : 1);
        const b = Math.min(total, m[2] ? Number(m[2]) : total);
        for (let i = a; i <= b; i++) out.add(i - 1);
      } else if (/^\d+$/.test(s)) {
        const n = Number(s); if (n >= 1 && n <= total) out.add(n - 1);
      }
    });
    return [...out].sort((a, b) => a - b);
  };
  const dataUrlToBytes = (dataUrl) => {
    const comma = String(dataUrl || '').indexOf(',');
    const b64 = comma >= 0 ? dataUrl.slice(comma + 1) : '';
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  };

  async function buildSamplePdf(num = 3) {
    const { PDFDocument, StandardFonts, rgb } = window.PDFLib;
    const d = await PDFDocument.create();
    const helv = await d.embedFont(StandardFonts.Helvetica);
    const bold = await d.embedFont(StandardFonts.HelveticaBold);
    d.setTitle('iSmartUtilityKit Sample PDF');
    d.setAuthor('iSmartUtilityKit');
    for (let i = 1; i <= num; i++) {
      const p = d.addPage([595.28, 841.89]);
      p.drawRectangle({ x: 0, y: 782, width: 595.28, height: 60, color: rgb(0.11, 0.11, 0.10) });
      p.drawText(`iSmartUtilityKit PDF Studio — Sample Page ${i}`, { x: 44, y: 805, size: 17, font: bold, color: rgb(0.96, 0.86, 0.52) });
      p.drawText(`Section ${i}.1: Project Overview & Review Copy`, { x: 44, y: 730, size: 15, font: bold, color: rgb(0.08, 0.09, 0.12) });
      p.drawText('Click "Edit Text" in the toolbar and click any line on this page to visually replace it.', { x: 44, y: 700, size: 11.5, font: helv, color: rgb(0.25, 0.28, 0.34) });
      p.drawText('Sensitive Note: Account ID #ISK-4092-SECRET (try Redact box to erase permanently).', { x: 44, y: 668, size: 11.5, font: helv, color: rgb(0.75, 0.15, 0.12) });
      p.drawRectangle({ x: 44, y: 520, width: 507, height: 112, borderColor: rgb(0.80, 0.83, 0.88), borderWidth: 1, color: rgb(0.97, 0.98, 0.99) });
      p.drawText('Key Takeaways', { x: 60, y: 604, size: 12.5, font: bold, color: rgb(0.21, 0.33, 0.96) });
      p.drawText('• Drag thumbnails on the left to reorder pages, or insert blank / external PDF pages.', { x: 60, y: 580, size: 11, font: helv, color: rgb(0.18, 0.20, 0.24) });
      p.drawText('• Add text boxes, highlights, shapes, arrows, comments, links, images & signatures.', { x: 60, y: 558, size: 11, font: helv, color: rgb(0.18, 0.20, 0.24) });
      p.drawText('• Export whole document, page range, or split ZIP — 100% locally in your browser.', { x: 60, y: 536, size: 11, font: helv, color: rgb(0.18, 0.20, 0.24) });
      p.drawLine({ start: { x: 44, y: 120 }, end: { x: 240, y: 120 }, thickness: 1, color: rgb(0.4, 0.44, 0.5) });
      p.drawText('Authorized Signature', { x: 44, y: 102, size: 10, font: helv, color: rgb(0.4, 0.44, 0.5) });
      p.drawText(`Page ${i} of ${num}`, { x: 500, y: 32, size: 10, font: helv, color: rgb(0.45, 0.48, 0.52) });
    }
    return new Uint8Array(await d.save());
  }

  async function buildBlankA4Pdf() {
    const { PDFDocument } = window.PDFLib;
    const d = await PDFDocument.create();
    d.addPage([595.28, 841.89]);
    return new Uint8Array(await d.save());
  }

  const TOOLS = [
    { id: 'select', label: 'Select', short: '↖', hint: 'Click to select · drag to move · edit in right Inspector · Arrow keys nudge 1pt (Shift=10pt)' },
    { id: 'edittext', label: 'Edit Text', short: 'I|', hint: 'Click any word or line on the PDF to cover & replace it visually' },
    { id: 'text', label: '+ Text', short: 'T', hint: 'Click anywhere on the page to place an editable text box' },
    { id: 'pen', label: 'Pen', short: '✎', hint: 'Drag to draw smooth freehand ink strokes' },
    { id: 'hpen', label: 'Marker', short: '🖍', hint: 'Drag to draw translucent highlighter strokes' },
    { id: 'eraser', label: 'Erase', short: '⌫', hint: 'Click any ink stroke or annotation to remove it' },
    { id: 'highlight', label: 'Highlight', short: 'H', hint: 'Drag over text to add a soft highlight band' },
    { id: 'underline', label: 'Under', short: 'U', hint: 'Drag across text to draw an underline' },
    { id: 'strike', label: 'Strike', short: 'S', hint: 'Drag across text to draw a strikethrough line' },
    { id: 'rect', label: 'Rect', short: '▢', hint: 'Drag to draw a rectangle' },
    { id: 'ellipse', label: 'Oval', short: '◯', hint: 'Drag to draw an ellipse / circle' },
    { id: 'line', label: 'Line', short: '／', hint: 'Drag to draw a straight line' },
    { id: 'arrow', label: 'Arrow', short: '→', hint: 'Drag to draw an arrow' },
    { id: 'comment', label: 'Note', short: '💬', hint: 'Click to place a sticky comment note' },
    { id: 'link', label: 'Link', short: '🔗', hint: 'Drag an area to add a clickable web link' },
    { id: 'whiteout', label: 'Whiteout', short: '▭', hint: 'Drag to paint an opaque white cover box (keeps underlying PDF)' },
    { id: 'redact', label: 'Redact', short: '█', hint: 'Drag over sensitive content — page is permanently rasterized at 2× DPI on export' }
  ];

  T['pdf-editor'] = (box, ctx) => {
    const esc = ctx.esc;
    if (!window.pdfjsLib) {
      box.innerHTML = `<div class="studio-card"><strong>pdf.js required for PDF Editor Studio</strong><p class="small muted">Open the full offline desktop bundle (<code>ismartutilitykit-v3-full.html</code>) or modular <code>index.html</code> to render PDF pages with full editing tools.</p></div>`;
      return;
    }

    // Sources: [{ id, name, bytes, jsDoc }] — allows multi-PDF append/merge inside the editor!
    let sources = [];
    // Pages: [{ id, srcId, origIdx, rot, w, h, crop: {t,b,l,r}, anns: [] }]
    let pages = [];
    let selPageIdx = 0;
    let selectedId = null;
    let tool = 'select';
    let zoom = 0.9;
    let zoomMode = 'manual'; // manual | fitW | fitP
    let undoStack = [];
    let redoStack = [];
    let clipboardAnn = null;
    let dirty = false;
    let openMenu = null; // file | edit | view | page | help | null
    let activeModal = null; // null | sig | decor | meta | export | help
    let searchOpen = false, searchQ = '', searchHits = [], searchIdx = -1;
    let thumbCache = new Map(); // key -> dataURL
    let imgCache = new Map(); // ann.id -> HTMLImageElement
    let textItemsCache = new Map(); // `${srcId}_${origIdx}_${rot}` -> [{x,y,w,h,str,fontSize}]
    let dragState = null;
    let hoverTextBox = null;
    let activeKeyHandler = null;
    let lastBaseKey = '';
    let docTitle = 'Edited PDF';
    let docMeta = { title: '', author: '', subject: '', keywords: '', scrub: false };
    let decor = { headerOn: false, headerText: '', footerOn: false, footerText: '', numOn: false, numPos: 'bc', wmOn: false, wmText: 'CONFIDENTIAL', wmColor: '#dc2626', wmOp: 0.16, borderOn: false, borderColor: '#334155' };
    let toolDef = { color: '#1d4ed8', fill: '#fef08a', fillOn: false, sw: 2, fontSize: 14, fontFam: 'Helvetica', bold: false, italic: false, op: 1 };
    let dragThumbIdx = null;
    let baseRenderToken = 0;
    let started = false;

    const getPage = () => pages[selPageIdx] || null;
    const getSrc = (srcId) => sources.find((s) => s.id === srcId) || sources[0];
    const getSelAnn = () => { const p = getPage(); return p ? p.anns.find((a) => a.id === selectedId) || null : null; };

    const pushUndo = () => {
      undoStack.push(clone({ pages, selPageIdx }));
      if (undoStack.length > 50) undoStack.shift();
      redoStack.length = 0;
      dirty = true;
      updateStatus();
    };
    const doUndo = () => {
      if (!undoStack.length) return;
      redoStack.push(clone({ pages, selPageIdx }));
      const prev = undoStack.pop();
      pages = prev.pages; selPageIdx = Math.min(prev.selPageIdx, Math.max(0, pages.length - 1));
      selectedId = null; dirty = true;
      renderThumbs(); renderBase(true); renderOverlay(); renderInspector(); updateStatus();
    };
    const doRedo = () => {
      if (!redoStack.length) return;
      undoStack.push(clone({ pages, selPageIdx }));
      const next = redoStack.pop();
      pages = next.pages; selPageIdx = Math.min(next.selPageIdx, Math.max(0, pages.length - 1));
      selectedId = null; dirty = true;
      renderThumbs(); renderBase(true); renderOverlay(); renderInspector(); updateStatus();
    };

    // Load PDF bytes (append = true merges pages into existing session)
    async function loadPdfBytes(bytes, name = 'document.pdf', append = false) {
      try {
        const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
        if (window.pdfjsLib.GlobalWorkerOptions && !window.pdfjsLib.GlobalWorkerOptions.workerSrc) {
          // pdf.worker.min.js is already loaded globally when bundled/inline
        }
        const jsDoc = await window.pdfjsLib.getDocument({ data: u8.slice(0) }).promise;
        const srcId = uid();
        sources.push({ id: srcId, name, bytes: u8, jsDoc });
        const newPages = [];
        for (let i = 0; i < jsDoc.numPages; i++) {
          const pg = await jsDoc.getPage(i + 1);
          const vp = pg.getViewport({ scale: 1 });
          newPages.push({ id: uid(), srcId, origIdx: i, rot: 0, w: vp.width, h: vp.height, crop: { t: 0, b: 0, l: 0, r: 0 }, anns: [] });
        }
        if (append && pages.length) {
          pushUndo();
          pages.push(...newPages);
          selPageIdx = pages.length - newPages.length;
          ctx.toast(`Added ${newPages.length} page(s) from ${name}`);
        } else {
          pages = newPages; selPageIdx = 0; selectedId = null; undoStack = []; redoStack = [];
          docTitle = name.replace(/\.pdf$/i, '') || 'Edited PDF';
          docMeta.title = docTitle; dirty = false;
          thumbCache.clear(); textItemsCache.clear();
          // Keep only this source
          sources = [{ id: srcId, name, bytes: u8, jsDoc }];
        }
        started = true;
        renderShell();
        await renderThumbs();
        await fitZoom('fitW');
        await renderBase(true);
        renderOverlay();
        renderInspector();
        updateStatus();
      } catch (err) {
        if (err?.name === 'PasswordException') {
          ctx.toast('This PDF is password-protected — unlock it in Unlock PDF first.');
          ctx.navigate('#/tool/pdf-unlock');
        } else {
          ctx.toast('Could not open PDF: ' + (err?.message || err));
        }
      }
    }

    function renderEntry() {
      box.innerHTML = `<div class="studio-card" style="padding:36px 24px;align-items:center;text-align:center;gap:14px">
        <div style="font-size:36px">📄</div>
        <h2 style="margin:0">PDF Editor Studio</h2>
        <p class="muted" style="max-width:520px;margin:0">Edit text visually, highlight, whiteout, truly redact (2× DPI rasterize), draw, annotate, add images &amp; signatures, reorder/rotate/crop pages, merge PDFs, scrub metadata &amp; split ZIP — 100% locally in your browser.</p>
        <div class="toolbar" style="justify-content:center;gap:10px;margin-top:6px">
          <label class="btn btn-yellow" style="cursor:pointer">Open PDF(s)<input type="file" accept="application/pdf,.pdf" multiple id="pedEntryFile" class="sr-only"></label>
          <button type="button" class="btn btn-dark" id="pedEntrySample">Try 3-Page Sample PDF</button>
          <button type="button" class="btn" id="pedEntryBlank">Start with Blank A4</button>
        </div>
        <div class="small muted">Or drop any PDF directly onto this page · Protected PDF? Use <a href="#/tool/pdf-unlock" class="inline-link">Unlock PDF →</a></div>
      </div>`;
      box.querySelector('#pedEntryFile').onchange = async (e) => {
        const files = [...(e.target.files || [])];
        for (let i = 0; i < files.length; i++) await loadPdfBytes(new Uint8Array(await files[i].arrayBuffer()), files[i].name, i > 0);
      };
      box.querySelector('#pedEntrySample').onclick = async () => loadPdfBytes(await buildSamplePdf(3), 'sample-report.pdf', false);
      box.querySelector('#pedEntryBlank').onclick = async () => loadPdfBytes(await buildBlankA4Pdf(), 'blank-a4.pdf', false);
    }

    function renderShell() {
      box.innerHTML = `<div class="ped-shell" id="pedShell">
        <div class="ped-banner" id="pedBanner">
          <span>💡 <strong>Honest note:</strong> <em>Edit Text</em> visually covers original words and draws replacements on top. Pages with <strong>Redact</strong> boxes are permanently rasterized (2× DPI) on export so hidden content cannot be copied or searched.</span>
          <button type="button" class="api-x-btn" id="pedBanClose" aria-label="Dismiss">×</button>
        </div>

        <div class="ped-toprow">
          <div class="ped-menus" id="pedMenus">
            ${[['file', 'File'], ['edit', 'Edit'], ['view', 'View'], ['page', 'Page'], ['help', 'Help']].map(([id, l]) => `<button type="button" class="ped-menu-btn" data-menu="${id}">${l}</button>`).join('')}
            <div class="ped-menu-pop hidden" id="pedMenuPop"></div>
          </div>
          <div class="ped-top-group">
            <button type="button" class="wb-btn" id="pedUndo" title="Undo (Ctrl+Z)">↩</button>
            <button type="button" class="wb-btn" id="pedRedo" title="Redo (Ctrl+Shift+Z)">↪</button>
            <span class="ped-vsep"></span>
            <button type="button" class="wb-btn" id="pedZm" title="Zoom out">−</button>
            <button type="button" class="wb-btn mono" id="pedZv" title="Reset to 100%" style="min-width:48px">100%</button>
            <button type="button" class="wb-btn" id="pedZp" title="Zoom in">+</button>
            <button type="button" class="wb-btn" id="pedFitW" title="Fit Width">Fit W</button>
            <button type="button" class="wb-btn" id="pedFitP" title="Fit Page">Fit P</button>
            <span class="ped-vsep"></span>
            <button type="button" class="wb-btn" id="pedSearchBtn" title="Search text (Ctrl+F)">🔍</button>
            <button type="button" class="btn btn-sm btn-dark" id="pedExportBtn">Export PDF</button>
          </div>
        </div>

        <div class="ped-searchbar hidden" id="pedSearchBar">
          <input class="input" id="pedSearchIn" placeholder="Find text in document…" style="max-width:240px;padding:4px 8px;font-size:12px">
          <button type="button" class="wb-btn" id="pedSearchGo">Find</button>
          <button type="button" class="wb-btn" id="pedSearchPrev">↑</button>
          <button type="button" class="wb-btn" id="pedSearchNext">↓</button>
          <span class="small muted" id="pedSearchStat"></span>
          <button type="button" class="api-x-btn" id="pedSearchClose" style="margin-left:auto">×</button>
        </div>

        <div class="ped-toolbar">
          <div class="ped-tools-scroll" id="pedToolBtns">
            ${TOOLS.map((t) => `<button type="button" class="ped-tool-btn${tool === t.id ? ' active' : ''}" data-tool="${t.id}" title="${t.label}: ${t.hint}"><span class="ped-ti">${t.short}</span><span>${t.label}</span></button>`).join('')}
            <label class="ped-tool-btn" style="cursor:pointer" title="Insert Image or Logo"><span class="ped-ti">🖼</span><span>Image</span><input type="file" accept="image/*" id="pedImgInp" class="sr-only"></label>
            <button type="button" class="ped-tool-btn" id="pedSigBtn" title="Draw, type or upload Signature"><span class="ped-ti">✍</span><span>Sign</span></button>
          </div>
        </div>

        <div class="ped-hint" id="pedHint">${TOOLS.find((t) => t.id === tool)?.hint || ''}</div>

        <div class="ped-work">
          <aside class="ped-pages">
            <div class="ped-pages-head">
              <strong id="pedPagesCnt">Pages · 0</strong>
              <div style="display:flex;gap:3px">
                <button type="button" class="wb-btn" id="pedPRotL" title="Rotate left">↺</button>
                <button type="button" class="wb-btn" id="pedPRotR" title="Rotate right">↻</button>
                <button type="button" class="wb-btn" id="pedPDup" title="Duplicate page">⧉</button>
                <button type="button" class="wb-btn wb-btn-danger" id="pedPDel" title="Delete page">×</button>
              </div>
            </div>
            <div class="ped-thumbs" id="pedThumbs"></div>
            <div class="ped-pages-foot">
              <button type="button" class="btn btn-sm" id="pedAddBlank">+ Blank Page</button>
              <label class="btn btn-sm" style="cursor:pointer">+ Add PDF…<input type="file" accept="application/pdf,.pdf" id="pedAddPdf" class="sr-only"></label>
            </div>
          </aside>

          <main class="ped-viewport" id="pedViewport">
            <div class="ped-stage" id="pedStage">
              <canvas id="pedBaseCv"></canvas>
              <canvas id="pedOverCv"></canvas>
            </div>
          </main>

          <aside class="ped-inspector" id="pedInspector"></aside>
        </div>

        <div class="ped-status">
          <div style="display:flex;gap:6px;align-items:center">
            <button type="button" class="wb-btn" id="pedPrevP">‹</button>
            <span class="mono" id="pedStatPage">Page 1 / 1</span>
            <button type="button" class="wb-btn" id="pedNextP">›</button>
            <span class="ped-vsep"></span>
            <span id="pedStatMode">Select</span>
          </div>
          <div style="display:flex;gap:8px;align-items:center">
            <span id="pedStatSel"></span>
            <span id="pedStatDirty" class="badge-pill">Ready</span>
          </div>
        </div>

        <div class="ped-modal-backdrop hidden" id="pedModalBg">
          <div class="ped-modal" id="pedModalBox"></div>
        </div>
      </div>`;

      bindShellEvents();
    }

    const q = (s) => box.querySelector(s);
    const overCv = () => q('#pedOverCv');
    const baseCv = () => q('#pedBaseCv');

    async function fitZoom(kind) {
      const vp = q('#pedViewport'), p = getPage(); if (!vp || !p) return;
      zoomMode = kind;
      const vw = Math.max(240, vp.clientWidth - 48);
      const vh = Math.max(300, vp.clientHeight - 40);
      const disp = getDisplaySize(p);
      zoom = kind === 'fitP' ? Math.max(0.35, Math.min(2.2, Math.min(vw / disp.w, vh / disp.h))) : Math.max(0.4, Math.min(2.0, vw / disp.w));
      await renderBase(true);
      renderOverlay();
      updateStatus();
    }

    const getDisplaySize = (p) => {
      const swap = (p.rot % 180) !== 0;
      return { w: swap ? p.h : p.w, h: swap ? p.w : p.h };
    };

    async function renderThumbs() {
      const host = q('#pedThumbs'); if (!host) return;
      q('#pedPagesCnt').textContent = `Pages · ${pages.length}`;
      q('#pedPDel').disabled = pages.length <= 1;
      host.innerHTML = pages.map((p, i) => `
        <div class="ped-thumb${i === selPageIdx ? ' active' : ''}" draggable="true" data-ti="${i}">
          <div class="ped-thumb-img-wrap"><img id="pedThImg_${p.id}" alt="Page ${i + 1}"></div>
          <div class="ped-thumb-meta"><strong>${i + 1}</strong>${p.rot ? `<span>${p.rot}°</span>` : ''}${p.anns.length ? `<span class="ped-edit-badge">${p.anns.length} edit${p.anns.length > 1 ? 's' : ''}</span>` : ''}</div>
        </div>`).join('');

      host.querySelectorAll('[data-ti]').forEach((el) => {
        const idx = Number(el.dataset.ti);
        el.onclick = () => { selPageIdx = idx; selectedId = null; renderThumbs(); renderBase(false); renderOverlay(); renderInspector(); updateStatus(); };
        el.ondragstart = () => { dragThumbIdx = idx; el.classList.add('dragging'); };
        el.ondragend = () => { dragThumbIdx = null; el.classList.remove('dragging'); };
        el.ondragover = (e) => e.preventDefault();
        el.ondrop = (e) => {
          e.preventDefault();
          if (dragThumbIdx === null || dragThumbIdx === idx) return;
          pushUndo();
          const [mv] = pages.splice(dragThumbIdx, 1);
          pages.splice(idx, 0, mv);
          selPageIdx = idx;
          renderThumbs(); renderBase(false); renderOverlay(); updateStatus();
        };
      });

      // Async thumbnail rendering with cache
      for (const p of pages) {
        if (!box.isConnected) return;
        const key = `${p.srcId}_${p.origIdx}_${p.rot}`;
        let url = thumbCache.get(key);
        if (!url) {
          try {
            const src = getSrc(p.srcId);
            const pg = await src.jsDoc.getPage(p.origIdx + 1);
            const vp = pg.getViewport({ scale: 0.24, rotation: (pg.rotate + p.rot) % 360 });
            const cv = document.createElement('canvas'); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
            await pg.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
            url = cv.toDataURL('image/jpeg', 0.72);
            thumbCache.set(key, url);
          } catch {}
        }
        if (!box.isConnected) return;
        const img = q(`#pedThImg_${p.id}`);
        if (img && url) img.src = url;
      }
    }

    async function renderBase(force = false) {
      const p = getPage(), bc = baseCv(), oc = overCv(), st = q('#pedStage');
      if (!p || !bc || !oc || !st || !box.isConnected) return;
      const key = `${p.srcId}_${p.origIdx}_${p.rot}_${zoom.toFixed(3)}`;
      if (!force && key === lastBaseKey) return;
      const myTok = ++baseRenderToken;
      const src = getSrc(p.srcId);
      const pg = await src.jsDoc.getPage(p.origIdx + 1);
      const vp = pg.getViewport({ scale: zoom, rotation: (pg.rotate + p.rot) % 360 });
      if (myTok !== baseRenderToken || !box.isConnected) return;
      const cw = Math.round(vp.width), ch = Math.round(vp.height);
      bc.width = cw; bc.height = ch;
      oc.width = cw; oc.height = ch;
      st.style.width = `${cw}px`; st.style.height = `${ch}px`;
      const g = bc.getContext('2d');
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, cw, ch);
      await pg.render({ canvasContext: g, viewport: vp }).promise;
      if (myTok !== baseRenderToken || !box.isConnected) return;
      lastBaseKey = key;
      renderOverlay();
    }

    async function getPageTextBoxes(p) {
      const key = `${p.srcId}_${p.origIdx}_${p.rot}`;
      if (textItemsCache.has(key)) return textItemsCache.get(key);
      const src = getSrc(p.srcId);
      const pg = await src.jsDoc.getPage(p.origIdx + 1);
      const vp = pg.getViewport({ scale: 1, rotation: (pg.rotate + p.rot) % 360 });
      const tc = await pg.getTextContent();
      const boxes = [];
      for (const it of tc.items) {
        if (!it.str || !it.str.trim()) continue;
        const tx = window.pdfjsLib.Util.transform(vp.transform, it.transform);
        const fs = Math.max(6, Math.hypot(tx[0], tx[1]));
        const x = tx[4], y = tx[5] - fs * 0.85;
        const w = Math.max(8, it.width || it.str.length * fs * 0.5);
        const h = fs * 1.18;
        boxes.push({ x, y, w, h, str: it.str, fontSize: Math.round(fs * 10) / 10 });
      }
      textItemsCache.set(key, boxes);
      return boxes;
    }

    function drawAnn(g, a, sc) {
      g.save();
      g.globalAlpha = a.op ?? 1;
      const x = a.x * sc, y = a.y * sc, w = (a.w || 0) * sc, h = (a.h || 0) * sc;
      if (a.type === 'text') {
        if (a.bgOn) { g.fillStyle = a.bgColor || '#ffffff'; g.fillRect(x, y, w, h); }
        g.fillStyle = a.color || '#1d4ed8';
        const fs = Math.max(6, (a.fontSize || 14) * sc);
        const fam = a.fontFam === 'Times' ? 'Georgia, serif' : a.fontFam === 'Courier' ? 'ui-monospace, monospace' : 'system-ui, sans-serif';
        g.font = `${a.italic ? 'italic ' : ''}${a.bold ? '700 ' : '400 '}${fs}px ${fam}`;
        g.textBaseline = 'top';
        const lh = fs * 1.24;
        String(a.text || '').split('\n').forEach((ln, idx) => g.fillText(ln, x + 2 * sc, y + 2 * sc + idx * lh));
      } else if (a.type === 'whiteout') {
        g.fillStyle = '#ffffff'; g.fillRect(x, y, w, h);
        g.strokeStyle = 'rgba(148,163,184,0.45)'; g.lineWidth = 1; g.setLineDash([4, 3]); g.strokeRect(x, y, w, h);
      } else if (a.type === 'redact') {
        g.fillStyle = '#000000'; g.fillRect(x, y, w, h);
      } else if (a.type === 'highlight') {
        g.fillStyle = a.color || '#fef08a'; g.globalAlpha = (a.op ?? 1) * 0.42; g.fillRect(x, y, w, h);
      } else if (a.type === 'underline') {
        g.strokeStyle = a.color || '#2563eb'; g.lineWidth = Math.max(1.5, 2 * sc);
        g.beginPath(); g.moveTo(x, y + h); g.lineTo(x + w, y + h); g.stroke();
      } else if (a.type === 'strike') {
        g.strokeStyle = a.color || '#dc2626'; g.lineWidth = Math.max(1.5, 2 * sc);
        g.beginPath(); g.moveTo(x, y + h / 2); g.lineTo(x + w, y + h / 2); g.stroke();
      } else if (a.type === 'rect') {
        if (a.fillOn) { g.fillStyle = a.fill || '#fef08a'; g.fillRect(x, y, w, h); }
        g.strokeStyle = a.color || '#1d4ed8'; g.lineWidth = Math.max(1, (a.sw || 2) * sc); g.strokeRect(x, y, w, h);
      } else if (a.type === 'ellipse') {
        g.beginPath(); g.ellipse(x + w / 2, y + h / 2, Math.abs(w / 2), Math.abs(h / 2), 0, 0, Math.PI * 2);
        if (a.fillOn) { g.fillStyle = a.fill || '#fef08a'; g.fill(); }
        g.strokeStyle = a.color || '#1d4ed8'; g.lineWidth = Math.max(1, (a.sw || 2) * sc); g.stroke();
      } else if (a.type === 'line' || a.type === 'arrow') {
        const x1 = a.x1 * sc, y1 = a.y1 * sc, x2 = a.x2 * sc, y2 = a.y2 * sc;
        g.strokeStyle = a.color || '#1d4ed8'; g.lineWidth = Math.max(1.2, (a.sw || 2) * sc); g.lineCap = 'round';
        g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
        if (a.type === 'arrow') {
          const ang = Math.atan2(y2 - y1, x2 - x1), sz = Math.max(8, 10 * sc);
          g.fillStyle = a.color || '#1d4ed8'; g.beginPath();
          g.moveTo(x2, y2); g.lineTo(x2 - sz * Math.cos(ang - 0.45), y2 - sz * Math.sin(ang - 0.45));
          g.lineTo(x2 - sz * Math.cos(ang + 0.45), y2 - sz * Math.sin(ang + 0.45)); g.closePath(); g.fill();
        }
      } else if (a.type === 'pen' || a.type === 'hpen') {
        if (a.pts?.length > 1) {
          g.strokeStyle = a.color || (a.type === 'hpen' ? '#fef08a' : '#111827');
          g.lineWidth = Math.max(1.5, (a.sw || (a.type === 'hpen' ? 14 : 2.5)) * sc);
          g.lineCap = 'round'; g.lineJoin = 'round';
          if (a.type === 'hpen') g.globalAlpha = (a.op ?? 1) * 0.35;
          g.beginPath(); g.moveTo(a.pts[0].x * sc, a.pts[0].y * sc);
          for (let i = 1; i < a.pts.length; i++) g.lineTo(a.pts[i].x * sc, a.pts[i].y * sc);
          g.stroke();
        }
      } else if (a.type === 'comment') {
        g.fillStyle = '#fef08a'; g.strokeStyle = '#ca8a04'; g.lineWidth = 1.5;
        g.beginPath(); g.roundRect(x, y, Math.max(24, w), Math.max(24, h), 6); g.fill(); g.stroke();
        g.fillStyle = '#854d0e'; g.font = `700 ${Math.round(14 * sc)}px system-ui, sans-serif`;
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('💬', x + Math.max(24, w) / 2, y + Math.max(24, h) / 2);
      } else if (a.type === 'link') {
        g.fillStyle = 'rgba(53,84,245,0.12)'; g.fillRect(x, y, w, h);
        g.strokeStyle = '#3554f5'; g.lineWidth = 1.2; g.setLineDash([4, 3]); g.strokeRect(x, y, w, h);
      } else if (a.type === 'image' && a.src) {
        let im = imgCache.get(a.id);
        if (!im) { im = new Image(); im.onload = renderOverlay; im.src = a.src; imgCache.set(a.id, im); }
        if (im.complete && im.naturalWidth) g.drawImage(im, x, y, w, h);
      }
      g.restore();
    }

    function renderOverlay() {
      const p = getPage(), oc = overCv(); if (!p || !oc) return;
      const g = oc.getContext('2d');
      g.clearRect(0, 0, oc.width, oc.height);

      // CropBox visual dim mask
      const cr = p.crop || { t: 0, b: 0, l: 0, r: 0 };
      if (cr.t || cr.b || cr.l || cr.r) {
        g.save(); g.fillStyle = 'rgba(15,23,42,0.28)';
        const t = cr.t * zoom, b = cr.b * zoom, l = cr.l * zoom, r = cr.r * zoom;
        if (t > 0) g.fillRect(0, 0, oc.width, t);
        if (b > 0) g.fillRect(0, oc.height - b, oc.width, b);
        if (l > 0) g.fillRect(0, t, l, oc.height - t - b);
        if (r > 0) g.fillRect(oc.width - r, t, r, oc.height - t - b);
        g.restore();
      }

      // Live watermark preview
      if (decor.wmOn && decor.wmText) {
        g.save(); g.globalAlpha = decor.wmOp; g.fillStyle = decor.wmColor;
        g.translate(oc.width / 2, oc.height / 2); g.rotate(-Math.PI / 6);
        g.font = `800 ${Math.round(48 * zoom)}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(decor.wmText, 0, 0); g.restore();
      }
      if (decor.headerOn && decor.headerText) {
        g.save(); g.fillStyle = '#475569'; g.font = `${Math.round(10 * zoom)}px system-ui, sans-serif`;
        g.fillText(decor.headerText, 30 * zoom, 22 * zoom); g.restore();
      }
      if (decor.footerOn && decor.footerText) {
        g.save(); g.fillStyle = '#475569'; g.font = `${Math.round(10 * zoom)}px system-ui, sans-serif`;
        g.fillText(decor.footerText, 30 * zoom, oc.height - 14 * zoom); g.restore();
      }
      if (decor.numOn) {
        g.save(); g.fillStyle = '#475569'; g.font = `${Math.round(10 * zoom)}px system-ui, sans-serif`; g.textAlign = 'center';
        const txt = `Page ${selPageIdx + 1} of ${pages.length}`;
        const ny = decor.numPos.startsWith('t') ? 22 * zoom : oc.height - 14 * zoom;
        const nx = decor.numPos.endsWith('l') ? 60 * zoom : decor.numPos.endsWith('r') ? oc.width - 60 * zoom : oc.width / 2;
        g.fillText(txt, nx, ny); g.restore();
      }
      if (decor.borderOn) {
        g.save(); g.strokeStyle = decor.borderColor; g.lineWidth = Math.max(1, 1.5 * zoom);
        g.strokeRect(18 * zoom, 18 * zoom, oc.width - 36 * zoom, oc.height - 36 * zoom); g.restore();
      }

      // Edit-text hover highlights
      if (tool === 'edittext' && hoverTextBox) {
        const hb = hoverTextBox;
        g.save(); g.fillStyle = 'rgba(29,78,216,0.12)'; g.strokeStyle = '#1d4ed8'; g.lineWidth = 1;
        g.fillRect(hb.x * zoom, hb.y * zoom, hb.w * zoom, hb.h * zoom);
        g.strokeRect(hb.x * zoom, hb.y * zoom, hb.w * zoom, hb.h * zoom); g.restore();
      }

      // Draw all annotations
      p.anns.forEach((a) => drawAnn(g, a, zoom));

      // Search match highlight on current page
      searchHits.forEach((h, i) => {
        if (h.pageIdx !== selPageIdx) return;
        g.save(); g.fillStyle = i === searchIdx ? 'rgba(234,88,12,0.45)' : 'rgba(250,204,21,0.35)';
        g.fillRect(h.x * zoom, h.y * zoom, h.w * zoom, h.h * zoom); g.restore();
      });

      // Drag-creation preview
      if (dragState?.kind === 'create' && dragState.cur) {
        const tmp = makePreviewAnn(dragState.start, dragState.cur);
        if (tmp) drawAnn(g, tmp, zoom);
      }

      // Selection box + SE handle
      const sa = getSelAnn();
      if (sa && sa.type !== 'pen' && sa.type !== 'hpen') {
        const bx = (sa.type === 'line' || sa.type === 'arrow' ? Math.min(sa.x1, sa.x2) : sa.x) * zoom;
        const by = (sa.type === 'line' || sa.type === 'arrow' ? Math.min(sa.y1, sa.y2) : sa.y) * zoom;
        const bw = (sa.type === 'line' || sa.type === 'arrow' ? Math.abs(sa.x2 - sa.x1) : sa.w) * zoom;
        const bh = (sa.type === 'line' || sa.type === 'arrow' ? Math.abs(sa.y2 - sa.y1) : sa.h) * zoom;
        g.save(); g.strokeStyle = '#d4291b'; g.lineWidth = 1.5; g.setLineDash([5, 3]);
        g.strokeRect(bx - 3, by - 3, bw + 6, bh + 6); g.setLineDash([]);
        if (sa.type !== 'line' && sa.type !== 'arrow') {
          g.fillStyle = '#fff'; g.strokeStyle = '#d4291b'; g.lineWidth = 2;
          g.fillRect(bx + bw - 3, by + bh - 3, 9, 9); g.strokeRect(bx + bw - 3, by + bh - 3, 9, 9);
        }
        g.restore();
      }
    }

    function makePreviewAnn(s, c) {
      const x = Math.min(s.x, c.x), y = Math.min(s.y, c.y);
      const w = Math.abs(c.x - s.x), h = Math.abs(c.y - s.y);
      if (tool === 'line' || tool === 'arrow') return { id: '_pv', type: tool, x1: s.x, y1: s.y, x2: c.x, y2: c.y, color: toolDef.color, sw: toolDef.sw, op: toolDef.op };
      if (tool === 'highlight') return { id: '_pv', type: 'highlight', x, y, w, h: Math.max(12, h), color: toolDef.fill, op: 1 };
      if (tool === 'underline' || tool === 'strike') return { id: '_pv', type: tool, x, y, w, h: Math.max(10, h), color: toolDef.color, op: 1 };
      if (tool === 'whiteout' || tool === 'redact') return { id: '_pv', type: tool, x, y, w, h, op: 1 };
      if (tool === 'link') return { id: '_pv', type: 'link', x, y, w, h, url: 'https://example.com', op: 1 };
      return { id: '_pv', type: tool, x, y, w, h, color: toolDef.color, fill: toolDef.fill, fillOn: toolDef.fillOn, sw: toolDef.sw, op: toolDef.op };
    }

    function hitAnn(p, pt) {
      for (let i = p.anns.length - 1; i >= 0; i--) {
        const a = p.anns[i];
        if (a.type === 'pen' || a.type === 'hpen') {
          for (let j = 1; j < (a.pts?.length || 0); j++) {
            const p1 = a.pts[j - 1], p2 = a.pts[j];
            const dx = p2.x - p1.x, dy = p2.y - p1.y, l2 = dx * dx + dy * dy || 1;
            const t = Math.max(0, Math.min(1, ((pt.x - p1.x) * dx + (pt.y - p1.y) * dy) / l2));
            if (Math.hypot(pt.x - (p1.x + t * dx), pt.y - (p1.y + t * dy)) < 9) return a;
          }
        } else if (a.type === 'line' || a.type === 'arrow') {
          const dx = a.x2 - a.x1, dy = a.y2 - a.y1, l2 = dx * dx + dy * dy || 1;
          const t = Math.max(0, Math.min(1, ((pt.x - a.x1) * dx + (pt.y - a.y1) * dy) / l2));
          if (Math.hypot(pt.x - (a.x1 + t * dx), pt.y - (a.y1 + t * dy)) < 9) return a;
        } else if (pt.x >= a.x - 4 && pt.x <= a.x + (a.w || 24) + 4 && pt.y >= a.y - 4 && pt.y <= a.y + (a.h || 24) + 4) return a;
      }
      return null;
    }

    function renderInspector() {
      const el = q('#pedInspector'); if (!el) return;
      const p = getPage(); if (!p) { el.innerHTML = ''; return; }
      const sa = getSelAnn();
      if (!sa) {
        const cr = p.crop || { t: 0, b: 0, l: 0, r: 0 };
        const disp = getDisplaySize(p);
        el.innerHTML = `
          <div class="ped-ins-head"><strong>Page ${selPageIdx + 1} of ${pages.length}</strong></div>
          <div class="small muted">${disp.w.toFixed(1)} × ${disp.h.toFixed(1)} pt<br>${ptToMm(disp.w)} × ${ptToMm(disp.h)} mm · Rotation ${p.rot}°</div>
          <div class="toolbar" style="gap:4px">
            <button type="button" class="wb-btn" id="pedInsRotL" style="flex:1">↺ Left</button>
            <button type="button" class="wb-btn" id="pedInsRotR" style="flex:1">↻ Right</button>
          </div>
          <div class="ped-ins-sec">
            <strong>CropBox Trim (pt)</strong>
            <div class="ped-grid2">
              <label class="small">Top<input type="number" class="input" id="pedCrT" min="0" value="${cr.t}"></label>
              <label class="small">Bottom<input type="number" class="input" id="pedCrB" min="0" value="${cr.b}"></label>
              <label class="small">Left<input type="number" class="input" id="pedCrL" min="0" value="${cr.l}"></label>
              <label class="small">Right<input type="number" class="input" id="pedCrR" min="0" value="${cr.r}"></label>
            </div>
            <div class="toolbar" style="gap:4px"><button type="button" class="wb-btn" id="pedCrAll" style="flex:1">Apply All</button><button type="button" class="wb-btn" id="pedCrRst">Reset</button></div>
            <div class="small muted" style="font-size:10.5px">Hides edges visually (use Redact to erase content).</div>
          </div>
          <div class="ped-ins-sec">
            <strong>Tool Defaults</strong>
            <div class="ped-grid2">
              <label class="small">Color<input type="color" class="input" id="pedDefCol" value="${toolDef.color}" style="padding:2px;height:30px"></label>
              <label class="small">Fill<input type="color" class="input" id="pedDefFill" value="${toolDef.fill}" style="padding:2px;height:30px"></label>
              <label class="small">Size (pt)<input type="number" class="input" id="pedDefSz" min="6" max="96" value="${toolDef.fontSize}"></label>
              <label class="small">Stroke<input type="number" class="input" id="pedDefSw" min="1" max="24" value="${toolDef.sw}"></label>
            </div>
            <label class="check-row small"><input type="checkbox" id="pedDefFillOn"${toolDef.fillOn ? ' checked' : ''}>Fill shapes</label>
          </div>
          <div class="ped-ins-sec">
            <strong>Document</strong>
            <button type="button" class="wb-btn" id="pedOpenDecor" style="width:100%">Header, Footer &amp; Watermark…</button>
            <button type="button" class="wb-btn" id="pedOpenMeta" style="width:100%">Properties &amp; Metadata Scrub…</button>
          </div>`;
        q('#pedInsRotL').onclick = () => { pushUndo(); p.rot = (p.rot + 270) % 360; renderThumbs(); renderBase(true); renderInspector(); };
        q('#pedInsRotR').onclick = () => { pushUndo(); p.rot = (p.rot + 90) % 360; renderThumbs(); renderBase(true); renderInspector(); };
        ['T', 'B', 'L', 'R'].forEach((k) => { q(`#pedCr${k}`).oninput = () => { p.crop[k.toLowerCase()] = Math.max(0, Number(q(`#pedCr${k}`).value) || 0); dirty = true; renderOverlay(); updateStatus(); }; });
        q('#pedCrAll').onclick = () => { pushUndo(); pages.forEach((pg) => { pg.crop = { ...p.crop }; }); ctx.toast('Applied crop to all pages'); };
        q('#pedCrRst').onclick = () => { pushUndo(); p.crop = { t: 0, b: 0, l: 0, r: 0 }; renderInspector(); renderOverlay(); };
        q('#pedDefCol').oninput = (e) => { toolDef.color = e.target.value; };
        q('#pedDefFill').oninput = (e) => { toolDef.fill = e.target.value; };
        q('#pedDefSz').oninput = (e) => { toolDef.fontSize = Math.max(6, Number(e.target.value) || 14); };
        q('#pedDefSw').oninput = (e) => { toolDef.sw = Math.max(1, Number(e.target.value) || 2); };
        q('#pedDefFillOn').onchange = (e) => { toolDef.fillOn = e.target.checked; };
        q('#pedOpenDecor').onclick = () => openModal('decor');
        q('#pedOpenMeta').onclick = () => openModal('meta');
        return;
      }

      const isText = sa.type === 'text', isComment = sa.type === 'comment', isLink = sa.type === 'link';
      el.innerHTML = `
        <div class="ped-ins-head">
          <strong>${esc(sa.type.toUpperCase())}</strong>
          <div style="display:flex;gap:3px">
            <button type="button" class="wb-btn" id="pedAFront" title="Bring forward">↑</button>
            <button type="button" class="wb-btn" id="pedABack" title="Send back">↓</button>
            <button type="button" class="wb-btn" id="pedADup" title="Duplicate (Ctrl+D)">⧉</button>
            <button type="button" class="wb-btn wb-btn-danger" id="pedADel" title="Delete (Del)">×</button>
          </div>
        </div>
        ${isText || isComment ? `<div class="field-group"><label>${isComment ? 'Comment Note' : 'Text'}</label><textarea class="textarea" id="pedAText" rows="3" style="font-family:inherit;font-size:12.5px">${esc(sa.text || '')}</textarea></div>` : ''}
        ${isLink ? `<div class="field-group"><label>Link URL (https:// or mailto:)</label><input class="input mono" id="pedAUrl" value="${esc(sa.url || '')}"></div>` : ''}
        ${isText ? `
          <div class="ped-grid2">
            <label class="small">Font<select class="select" id="pedAFont"><option value="Helvetica"${sa.fontFam === 'Helvetica' ? ' selected' : ''}>Helvetica</option><option value="Times"${sa.fontFam === 'Times' ? ' selected' : ''}>Times</option><option value="Courier"${sa.fontFam === 'Courier' ? ' selected' : ''}>Courier</option></select></label>
            <label class="small">Size (pt)<input type="number" class="input" id="pedASz" min="6" max="96" value="${sa.fontSize || 14}"></label>
          </div>
          <div class="toolbar" style="gap:4px">
            <button type="button" class="wb-btn${sa.bold ? ' active' : ''}" id="pedABold"><b>B</b></button>
            <button type="button" class="wb-btn${sa.italic ? ' active' : ''}" id="pedAItal"><i>I</i></button>
            <label class="check-row small" style="margin-left:auto"><input type="checkbox" id="pedABgOn"${sa.bgOn ? ' checked' : ''}>BG Box</label>
          </div>` : ''}
        ${sa.type !== 'image' && sa.type !== 'whiteout' && sa.type !== 'redact' ? `<label class="small">Color<input type="color" class="input" id="pedACol" value="${sa.color || '#1d4ed8'}" style="padding:2px;height:30px"></label>` : ''}
        ${sa.type === 'rect' || sa.type === 'ellipse' ? `<div class="toolbar" style="gap:8px"><label class="check-row small"><input type="checkbox" id="pedAFillOn"${sa.fillOn ? ' checked' : ''}>Fill</label><input type="color" id="pedAFill" value="${sa.fill || '#fef08a'}"></div>` : ''}
        ${sa.type === 'rect' || sa.type === 'ellipse' || sa.type === 'line' || sa.type === 'arrow' || sa.type === 'pen' ? `<label class="small">Width (pt)<input type="number" class="input" id="pedASw" min="1" max="30" value="${sa.sw || 2}"></label>` : ''}
        <label class="small">Opacity (${Math.round((sa.op ?? 1) * 100)}%)<input type="range" id="pedAOp" min="0.1" max="1" step="0.05" value="${sa.op ?? 1}" style="width:100%"></label>
        ${sa.x !== undefined ? `<div class="ped-ins-sec"><strong>Geometry (pt)</strong><div class="ped-grid2">
          <label class="small">X<input type="number" class="input" id="pedAX" value="${Math.round(sa.x)}"></label>
          <label class="small">Y<input type="number" class="input" id="pedAY" value="${Math.round(sa.y)}"></label>
          <label class="small">W<input type="number" class="input" id="pedAW" value="${Math.round(sa.w || 0)}"></label>
          <label class="small">H<input type="number" class="input" id="pedAH" value="${Math.round(sa.h || 0)}"></label>
        </div></div>` : ''}`;

      const upd = () => { dirty = true; renderOverlay(); renderThumbs(); updateStatus(); };
      q('#pedADel').onclick = () => deleteSel();
      q('#pedADup').onclick = () => dupSel();
      q('#pedAFront').onclick = () => { pushUndo(); const i = p.anns.indexOf(sa); if (i >= 0 && i < p.anns.length - 1) { p.anns.splice(i, 1); p.anns.push(sa); upd(); } };
      q('#pedABack').onclick = () => { pushUndo(); const i = p.anns.indexOf(sa); if (i > 0) { p.anns.splice(i, 1); p.anns.unshift(sa); upd(); } };
      const bind = (id, fn) => { const n = q(id); if (n) n.oninput = () => { fn(n); upd(); }; };
      bind('#pedAText', (n) => { sa.text = n.value; });
      bind('#pedAUrl', (n) => { sa.url = n.value; });
      bind('#pedASz', (n) => { sa.fontSize = Math.max(6, Number(n.value) || 14); });
      bind('#pedACol', (n) => { sa.color = n.value; });
      bind('#pedAFill', (n) => { sa.fill = n.value; });
      bind('#pedASw', (n) => { sa.sw = Math.max(1, Number(n.value) || 2); });
      bind('#pedAOp', (n) => { sa.op = Number(n.value); });
      bind('#pedAX', (n) => { sa.x = Number(n.value) || 0; });
      bind('#pedAY', (n) => { sa.y = Number(n.value) || 0; });
      bind('#pedAW', (n) => { sa.w = Math.max(8, Number(n.value) || 8); });
      bind('#pedAH', (n) => { sa.h = Math.max(8, Number(n.value) || 8); });
      const af = q('#pedAFont'); if (af) af.onchange = () => { sa.fontFam = af.value; upd(); };
      const ab = q('#pedABold'); if (ab) ab.onclick = () => { sa.bold = !sa.bold; renderInspector(); upd(); };
      const ai = q('#pedAItal'); if (ai) ai.onclick = () => { sa.italic = !sa.italic; renderInspector(); upd(); };
      const abg = q('#pedABgOn'); if (abg) abg.onchange = () => { sa.bgOn = abg.checked; upd(); };
      const afo = q('#pedAFillOn'); if (afo) afo.onchange = () => { sa.fillOn = afo.checked; upd(); };
    }

    function updateStatus() {
      const sp = q('#pedStatPage'), zv = q('#pedZv'), sm = q('#pedStatMode'), ss = q('#pedStatSel'), sd = q('#pedStatDirty');
      if (!sp) return;
      sp.textContent = `Page ${selPageIdx + 1} / ${pages.length}`;
      zv.textContent = `${Math.round(zoom * 100)}%`;
      sm.textContent = TOOLS.find((t) => t.id === tool)?.label || tool;
      ss.textContent = selectedId ? '1 selected' : '';
      sd.textContent = dirty ? 'Unsaved changes' : 'Ready';
      sd.className = `badge-pill ${dirty ? 'badge-yellow' : 'badge-mint'}`;
      q('#pedUndo').disabled = !undoStack.length;
      q('#pedRedo').disabled = !redoStack.length;
      q('#pedHint').textContent = TOOLS.find((t) => t.id === tool)?.hint || '';
    }

    const setTool = (t) => {
      tool = t;
      hoverTextBox = null;
      box.querySelectorAll('[data-tool]').forEach((b) => b.classList.toggle('active', b.dataset.tool === t));
      const oc = overCv();
      if (oc) oc.style.cursor = t === 'select' ? 'default' : (t === 'text' || t === 'edittext' ? 'text' : 'crosshair');
      renderOverlay();
      updateStatus();
    };

    const deleteSel = () => {
      const p = getPage(); if (!p || !selectedId) return;
      pushUndo(); p.anns = p.anns.filter((a) => a.id !== selectedId); selectedId = null;
      renderThumbs(); renderOverlay(); renderInspector(); updateStatus();
    };
    const dupSel = () => {
      const p = getPage(), sa = getSelAnn(); if (!p || !sa) return;
      pushUndo(); const copy = clone(sa); copy.id = uid();
      if (copy.x !== undefined) { copy.x += 16; copy.y += 16; }
      else if (copy.x1 !== undefined) { copy.x1 += 16; copy.y1 += 16; copy.x2 += 16; copy.y2 += 16; }
      p.anns.push(copy); selectedId = copy.id;
      renderThumbs(); renderOverlay(); renderInspector(); updateStatus();
    };

    function bindShellEvents() {
      q('#pedBanClose').onclick = () => q('#pedBanner').classList.add('hidden');
      q('#pedUndo').onclick = doUndo;
      q('#pedRedo').onclick = doRedo;
      q('#pedZm').onclick = () => { zoomMode = 'manual'; zoom = Math.max(0.35, zoom - 0.15); renderBase(false); updateStatus(); };
      q('#pedZp').onclick = () => { zoomMode = 'manual'; zoom = Math.min(2.4, zoom + 0.15); renderBase(false); updateStatus(); };
      q('#pedZv').onclick = () => { zoomMode = 'manual'; zoom = 1; renderBase(false); updateStatus(); };
      q('#pedFitW').onclick = () => fitZoom('fitW');
      q('#pedFitP').onclick = () => fitZoom('fitP');
      q('#pedPrevP').onclick = () => { if (selPageIdx > 0) { selPageIdx--; selectedId = null; renderThumbs(); renderBase(false); renderOverlay(); renderInspector(); updateStatus(); } };
      q('#pedNextP').onclick = () => { if (selPageIdx < pages.length - 1) { selPageIdx++; selectedId = null; renderThumbs(); renderBase(false); renderOverlay(); renderInspector(); updateStatus(); } };
      q('#pedExportBtn').onclick = () => openModal('export');
      q('#pedSigBtn').onclick = () => openModal('sig');
      q('#pedSearchBtn').onclick = () => { searchOpen = !searchOpen; q('#pedSearchBar').classList.toggle('hidden', !searchOpen); if (searchOpen) q('#pedSearchIn').focus(); };
      q('#pedSearchClose').onclick = () => { searchOpen = false; searchHits = []; q('#pedSearchBar').classList.add('hidden'); renderOverlay(); };
      q('#pedSearchGo').onclick = runSearch;
      q('#pedSearchIn').onkeydown = (e) => { if (e.key === 'Enter') runSearch(); };
      q('#pedSearchPrev').onclick = () => jumpSearch(-1);
      q('#pedSearchNext').onclick = () => jumpSearch(1);

      box.querySelectorAll('[data-tool]').forEach((b) => { b.onclick = () => setTool(b.dataset.tool); });

      q('#pedImgInp').onchange = (e) => {
        const f = e.target.files?.[0]; if (!f) return;
        const fr = new FileReader();
        fr.onload = () => {
          const im = new Image();
          im.onload = () => {
            const p = getPage(); if (!p) return;
            let srcUrl = String(fr.result || '');
            // Normalize WebP/GIF/BMP/SVG images to PNG so pdf-lib embedPng always succeeds offline
            if (!/^data:image\/(png|jpe?g);/i.test(srcUrl)) {
              const cv = document.createElement('canvas');
              cv.width = Math.max(1, im.naturalWidth || 200); cv.height = Math.max(1, im.naturalHeight || 120);
              cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
              srcUrl = cv.toDataURL('image/png');
            }
            pushUndo();
            const sc = Math.min(1, 200 / Math.max(im.naturalWidth || 1, im.naturalHeight || 1));
            const a = { id: uid(), type: 'image', x: 60, y: 60, w: Math.round((im.naturalWidth || 140) * sc), h: Math.round((im.naturalHeight || 80) * sc), src: srcUrl, op: 1 };
            imgCache.set(a.id, im); p.anns.push(a); selectedId = a.id; setTool('select');
            renderThumbs(); renderOverlay(); renderInspector(); updateStatus();
          };
          im.src = fr.result;
        };
        fr.readAsDataURL(f); e.target.value = '';
      };

      // Page buttons
      q('#pedPRotL').onclick = () => { const p = getPage(); if (p) { pushUndo(); p.rot = (p.rot + 270) % 360; renderThumbs(); renderBase(true); renderInspector(); } };
      q('#pedPRotR').onclick = () => { const p = getPage(); if (p) { pushUndo(); p.rot = (p.rot + 90) % 360; renderThumbs(); renderBase(true); renderInspector(); } };
      q('#pedPDup').onclick = () => { const p = getPage(); if (p) { pushUndo(); const c = clone(p); c.id = uid(); c.anns.forEach((a) => { a.id = uid(); }); pages.splice(selPageIdx + 1, 0, c); selPageIdx++; selectedId = null; renderThumbs(); renderBase(true); renderOverlay(); renderInspector(); updateStatus(); } };
      q('#pedPDel').onclick = () => { if (pages.length <= 1) return ctx.toast('Keep at least 1 page'); pushUndo(); pages.splice(selPageIdx, 1); selPageIdx = Math.max(0, selPageIdx - 1); selectedId = null; renderThumbs(); renderBase(true); renderInspector(); updateStatus(); };
      q('#pedAddBlank').onclick = async () => {
        const blank = await buildBlankA4Pdf();
        const jsDoc = await window.pdfjsLib.getDocument({ data: blank.slice(0) }).promise;
        const srcId = uid(); sources.push({ id: srcId, name: 'blank.pdf', bytes: blank, jsDoc });
        pushUndo(); pages.splice(selPageIdx + 1, 0, { id: uid(), srcId, origIdx: 0, rot: 0, w: 595.28, h: 841.89, crop: { t: 0, b: 0, l: 0, r: 0 }, anns: [] });
        selPageIdx++; renderThumbs(); renderBase(true); renderInspector(); updateStatus(); ctx.toast('Inserted blank A4 page');
      };
      q('#pedAddPdf').onchange = async (e) => { const f = e.target.files?.[0]; if (f) await loadPdfBytes(new Uint8Array(await f.arrayBuffer()), f.name, true); e.target.value = ''; };

      // Menus
      const pop = q('#pedMenuPop');
      box.querySelectorAll('[data-menu]').forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          const m = btn.dataset.menu;
          if (openMenu === m) { openMenu = null; pop.classList.add('hidden'); return; }
          openMenu = m;
          const items = m === 'file' ? [
            ['Open PDF…', () => { const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/pdf'; inp.onchange = async () => { const f = inp.files?.[0]; if (f) await loadPdfBytes(new Uint8Array(await f.arrayBuffer()), f.name, false); }; inp.click(); }],
            ['Start Blank A4', async () => loadPdfBytes(await buildBlankA4Pdf(), 'blank-a4.pdf', false)],
            ['Load 3-Page Sample', async () => loadPdfBytes(await buildSamplePdf(3), 'sample-report.pdf', false)],
            ['Export PDF… (Ctrl+S)', () => openModal('export')],
            ['Document Properties & Scrub…', () => openModal('meta')],
            ['Protect PDF (Password) →', () => ctx.navigate('#/tool/pdf-protect')],
            ['Unlock PDF →', () => ctx.navigate('#/tool/pdf-unlock')],
            ['Close Document', () => { started = false; sources = []; pages = []; selectedId = null; hoverTextBox = null; thumbCache.clear(); textItemsCache.clear(); imgCache.clear(); if (activeKeyHandler) { document.removeEventListener('keydown', activeKeyHandler); activeKeyHandler = null; } renderEntry(); }]
          ] : m === 'edit' ? [
            ['Undo (Ctrl+Z)', doUndo],
            ['Redo (Ctrl+Shift+Z)', doRedo],
            ['Copy (Ctrl+C)', () => { const s = getSelAnn(); if (s) { clipboardAnn = clone(s); ctx.toast('Copied'); } }],
            ['Paste (Ctrl+V)', () => { if (clipboardAnn) { const p = getPage(); pushUndo(); const c = clone(clipboardAnn); c.id = uid(); if (c.x !== undefined) { c.x += 16; c.y += 16; } else if (c.x1 !== undefined) { c.x1 += 16; c.y1 += 16; c.x2 += 16; c.y2 += 16; } p.anns.push(c); selectedId = c.id; renderThumbs(); renderOverlay(); renderInspector(); updateStatus(); } }],
            ['Duplicate (Ctrl+D)', dupSel],
            ['Delete (Del)', deleteSel],
            ['Clear Page Annotations', () => { const p = getPage(); if (p) { pushUndo(); p.anns = []; selectedId = null; renderThumbs(); renderOverlay(); renderInspector(); } }],
            ['Search… (Ctrl+F)', () => { searchOpen = true; q('#pedSearchBar').classList.remove('hidden'); q('#pedSearchIn').focus(); }]
          ] : m === 'view' ? [
            ['Zoom In', () => q('#pedZp').click()],
            ['Zoom Out', () => q('#pedZm').click()],
            ['Actual Size (100%)', () => q('#pedZv').click()],
            ['Fit Width', () => fitZoom('fitW')],
            ['Fit Page', () => fitZoom('fitP')]
          ] : m === 'page' ? [
            ['Insert Blank Page After', () => q('#pedAddBlank').click()],
            ['Duplicate Page', () => q('#pedPDup').click()],
            ['Rotate Left', () => q('#pedPRotL').click()],
            ['Rotate Right', () => q('#pedPRotR').click()],
            ['Delete Page', () => q('#pedPDel').click()],
            ['Header, Footer, Numbers & Watermark…', () => openModal('decor')]
          ] : [['Shortcuts & Limits', () => openModal('help')]];
          pop.innerHTML = items.map(([lbl], i) => `<button type="button" class="ped-menu-item" data-mi="${i}">${lbl}</button>`).join('');
          pop.style.left = `${btn.offsetLeft}px`;
          pop.classList.remove('hidden');
          pop.querySelectorAll('[data-mi]').forEach((mb) => { mb.onclick = () => { pop.classList.add('hidden'); openMenu = null; items[Number(mb.dataset.mi)][1](); }; });
        };
      });
      q('#pedShell').addEventListener('click', (e) => { if (!e.target.closest('#pedMenus')) { openMenu = null; pop.classList.add('hidden'); } });

      // Dual-layer Overlay Canvas Pointer Events (zero base re-render!)
      const oc = overCv();
      const ptOf = (e) => {
        const r = oc.getBoundingClientRect();
        return { x: ((e.clientX - r.left) * (oc.width / Math.max(1, r.width))) / zoom, y: ((e.clientY - r.top) * (oc.height / Math.max(1, r.height))) / zoom };
      };

      oc.onpointerdown = async (e) => {
        if (e.button !== 0) return;
        const p = getPage(); if (!p) return;
        const pt = ptOf(e);
        const r = oc.getBoundingClientRect();
        const scX = oc.width / Math.max(1, r.width), scY = oc.height / Math.max(1, r.height);

        if (tool === 'edittext') {
          const boxes = await getPageTextBoxes(p);
          const hit = boxes.find((b) => pt.x >= b.x - 2 && pt.x <= b.x + b.w + 2 && pt.y >= b.y - 2 && pt.y <= b.y + b.h + 2);
          if (!hit) return ctx.toast('Click directly over a line of text on the PDF');
          pushUndo();
          const disp = getDisplaySize(p);
          const repW = Math.min(Math.max(40, disp.w - (hit.x - 1) - 4), Math.max(60, Math.round(hit.w * 1.08 + 20)));
          const a = { id: uid(), type: 'text', x: hit.x - 1, y: hit.y - 1, w: repW, h: Math.max(16, hit.h + 4), text: hit.str, fontSize: hit.fontSize, fontFam: 'Helvetica', color: '#111827', bgOn: true, bgColor: '#ffffff', op: 1, bold: false, italic: false };
          p.anns.push(a); selectedId = a.id; setTool('select');
          renderThumbs(); renderOverlay(); renderInspector(); updateStatus();
          ctx.toast('Edit replacement text in the right Inspector');
          q('#pedAText')?.focus();
          return;
        }
        if (tool === 'text') {
          pushUndo();
          const a = { id: uid(), type: 'text', x: pt.x, y: pt.y, w: 170, h: Math.max(24, toolDef.fontSize * 1.6), text: 'New Text', fontSize: toolDef.fontSize, fontFam: toolDef.fontFam, color: toolDef.color, bgOn: false, op: toolDef.op, bold: toolDef.bold, italic: toolDef.italic };
          p.anns.push(a); selectedId = a.id; setTool('select');
          renderThumbs(); renderOverlay(); renderInspector(); updateStatus();
          q('#pedAText')?.focus(); q('#pedAText')?.select();
          return;
        }
        if (tool === 'comment') {
          pushUndo();
          const a = { id: uid(), type: 'comment', x: pt.x, y: pt.y, w: 28, h: 28, text: 'Review note…', color: '#fef08a', op: 1 };
          p.anns.push(a); selectedId = a.id; setTool('select');
          renderThumbs(); renderOverlay(); renderInspector(); updateStatus();
          q('#pedAText')?.focus(); return;
        }
        if (tool === 'eraser') {
          const hit = hitAnn(p, pt);
          if (hit) { pushUndo(); p.anns = p.anns.filter((a) => a.id !== hit.id); if (selectedId === hit.id) selectedId = null; renderThumbs(); renderOverlay(); renderInspector(); updateStatus(); }
          return;
        }
        if (tool === 'pen' || tool === 'hpen') {
          pushUndo();
          const a = { id: uid(), type: tool, pts: [pt], color: tool === 'hpen' ? '#fef08a' : toolDef.color, sw: tool === 'hpen' ? 14 : toolDef.sw, op: 1 };
          p.anns.push(a); dragState = { kind: 'pen', ann: a };
          try { oc.setPointerCapture(e.pointerId); } catch {}
          renderOverlay(); return;
        }
        if (tool !== 'select') {
          dragState = { kind: 'create', start: pt, cur: pt };
          try { oc.setPointerCapture(e.pointerId); } catch {}
          return;
        }

        // Select / Move / Resize (screen-delta + 4px threshold!)
        const sa = getSelAnn();
        if (sa && sa.type !== 'pen' && sa.type !== 'hpen' && sa.type !== 'line' && sa.type !== 'arrow') {
          if (Math.abs(pt.x - (sa.x + sa.w)) < 12 / zoom && Math.abs(pt.y - (sa.y + sa.h)) < 12 / zoom) {
            dragState = { kind: 'resize', ann: sa, sx: e.clientX, sy: e.clientY, ow: sa.w, oh: sa.h, scX, scY, moved: false };
            try { oc.setPointerCapture(e.pointerId); } catch {}
            return;
          }
        }
        const hit = hitAnn(p, pt);
        if (hit) {
          selectedId = hit.id;
          if (hit.x !== undefined) {
            dragState = { kind: 'move', ann: hit, sx: e.clientX, sy: e.clientY, startX: hit.x, startY: hit.y, scX, scY, moved: false };
            try { oc.setPointerCapture(e.pointerId); } catch {}
          } else if (hit.x1 !== undefined) {
            dragState = { kind: 'moveLine', ann: hit, sx: e.clientX, sy: e.clientY, x1: hit.x1, y1: hit.y1, x2: hit.x2, y2: hit.y2, scX, scY, moved: false };
            try { oc.setPointerCapture(e.pointerId); } catch {}
          }
          renderOverlay(); renderInspector(); updateStatus();
        } else {
          selectedId = null; renderOverlay(); renderInspector(); updateStatus();
        }
      };

      oc.onpointermove = async (e) => {
        const p = getPage(); if (!p) return;
        if (!dragState) {
          if (tool === 'edittext') {
            const pt = ptOf(e);
            const boxes = await getPageTextBoxes(p);
            if (dragState || tool !== 'edittext' || !box.isConnected) return;
            hoverTextBox = boxes.find((b) => pt.x >= b.x - 2 && pt.x <= b.x + b.w + 2 && pt.y >= b.y - 2 && pt.y <= b.y + b.h + 2) || null;
            renderOverlay();
          }
          return;
        }
        const disp = getDisplaySize(p);
        if (dragState.kind === 'pen') { dragState.ann.pts.push(ptOf(e)); renderOverlay(); return; }
        if (dragState.kind === 'create') { dragState.cur = ptOf(e); renderOverlay(); return; }
        if (dragState.kind === 'move') {
          const dxS = e.clientX - dragState.sx, dyS = e.clientY - dragState.sy;
          if (!dragState.moved) { if (Math.hypot(dxS, dyS) < 4) return; dragState.moved = true; pushUndo(); }
          const maxX = Math.max(0, disp.w - 16), maxY = Math.max(0, disp.h - 16);
          dragState.ann.x = Math.max(0, Math.min(maxX, dragState.startX + (dxS * dragState.scX) / zoom));
          dragState.ann.y = Math.max(0, Math.min(maxY, dragState.startY + (dyS * dragState.scY) / zoom));
          renderOverlay(); return;
        }
        if (dragState.kind === 'moveLine') {
          const dxS = e.clientX - dragState.sx, dyS = e.clientY - dragState.sy;
          if (!dragState.moved) { if (Math.hypot(dxS, dyS) < 4) return; dragState.moved = true; pushUndo(); }
          const dxP = (dxS * dragState.scX) / zoom, dyP = (dyS * dragState.scY) / zoom;
          dragState.ann.x1 = dragState.x1 + dxP; dragState.ann.y1 = dragState.y1 + dyP;
          dragState.ann.x2 = dragState.x2 + dxP; dragState.ann.y2 = dragState.y2 + dyP;
          renderOverlay(); return;
        }
        if (dragState.kind === 'resize') {
          const dxS = e.clientX - dragState.sx, dyS = e.clientY - dragState.sy;
          if (!dragState.moved) { if (Math.hypot(dxS, dyS) < 4) return; dragState.moved = true; pushUndo(); }
          dragState.ann.w = Math.max(12, Math.min(disp.w - dragState.ann.x, dragState.ow + (dxS * dragState.scX) / zoom));
          dragState.ann.h = Math.max(10, Math.min(disp.h - dragState.ann.y, dragState.oh + (dyS * dragState.scY) / zoom));
          renderOverlay();
        }
      };

      oc.onpointerup = () => {
        if (!dragState) return;
        const p = getPage();
        const shouldThumbs = dragState.kind === 'create' || dragState.kind === 'pen' || dragState.moved;
        if (dragState.kind === 'create' && p) {
          const a = makePreviewAnn(dragState.start, dragState.cur);
          if (a && (a.type === 'line' || a.type === 'arrow' || (a.w || 0) > 4 || (a.h || 0) > 4)) {
            a.id = uid(); pushUndo(); p.anns.push(a); selectedId = a.id;
            if (a.type === 'link') setTool('select');
          }
        }
        dragState = null;
        if (shouldThumbs) renderThumbs();
        renderOverlay(); renderInspector(); updateStatus();
      };

      // Keyboard shortcuts (ensure only one listener is active per mounted studio)
      if (activeKeyHandler) document.removeEventListener('keydown', activeKeyHandler);
      activeKeyHandler = (e) => {
        if (!box.isConnected || !started) { document.removeEventListener('keydown', activeKeyHandler); activeKeyHandler = null; return; }
        const inField = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '');
        if (e.key === 'Escape' && activeModal) { closeModal(); return; }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); openModal('export'); return; }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') { e.preventDefault(); searchOpen = true; q('#pedSearchBar').classList.remove('hidden'); q('#pedSearchIn').focus(); return; }
        if (inField) return;
        if (e.key === 'Escape') { selectedId = null; closeModal(); setTool('select'); renderOverlay(); renderInspector(); return; }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) doRedo(); else doUndo(); return; }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') { e.preventDefault(); dupSel(); return; }
        if (e.key === 'Delete' || e.key === 'Backspace') { if (selectedId) { e.preventDefault(); deleteSel(); } return; }
        const sa = getSelAnn();
        if (sa && (sa.x !== undefined || sa.x1 !== undefined) && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
          e.preventDefault(); const step = e.shiftKey ? 10 : 1; pushUndo();
          const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
          const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
          if (sa.x !== undefined) { sa.x = Math.max(0, sa.x + dx); sa.y = Math.max(0, sa.y + dy); }
          else { sa.x1 += dx; sa.y1 += dy; sa.x2 += dx; sa.y2 += dy; }
          renderOverlay(); renderInspector(); return;
        }
        const km = { v: 'select', e: 'edittext', t: 'text', p: 'pen', h: 'highlight', r: 'rect', x: 'redact' };
        if (km[e.key.toLowerCase()] && !e.ctrlKey && !e.metaKey) setTool(km[e.key.toLowerCase()]);
      };
      document.addEventListener('keydown', activeKeyHandler);
    }

    async function runSearch() {
      searchQ = (q('#pedSearchIn').value || '').trim().toLowerCase();
      searchHits = []; searchIdx = -1;
      if (!searchQ) { q('#pedSearchStat').textContent = ''; renderOverlay(); return; }
      for (let i = 0; i < pages.length; i++) {
        const boxes = await getPageTextBoxes(pages[i]);
        boxes.forEach((b) => { if (b.str.toLowerCase().includes(searchQ)) searchHits.push({ pageIdx: i, ...b }); });
      }
      if (searchHits.length) {
        searchIdx = 0; selPageIdx = searchHits[0].pageIdx; selectedId = null;
        q('#pedSearchStat').textContent = `1 / ${searchHits.length}`;
        renderThumbs(); await renderBase(false); renderOverlay(); renderInspector(); updateStatus();
      } else { q('#pedSearchStat').textContent = '0 matches'; renderOverlay(); }
    }
    async function jumpSearch(dir) {
      if (!searchHits.length) return;
      searchIdx = (searchIdx + dir + searchHits.length) % searchHits.length;
      selPageIdx = searchHits[searchIdx].pageIdx; selectedId = null;
      q('#pedSearchStat').textContent = `${searchIdx + 1} / ${searchHits.length}`;
      renderThumbs(); await renderBase(false); renderOverlay(); renderInspector(); updateStatus();
    }

    function closeModal() { activeModal = null; q('#pedModalBg')?.classList.add('hidden'); }
    function openModal(kind) {
      activeModal = kind;
      const bg = q('#pedModalBg'), mb = q('#pedModalBox'); if (!bg || !mb) return;
      bg.classList.remove('hidden');
      bg.onclick = (e) => { if (e.target === bg) closeModal(); };

      if (kind === 'sig') {
        let sigTab = 'draw', sigCol = '#0f172a';
        const drawSig = () => {
          mb.innerHTML = `<div class="toolbar" style="justify-content:space-between"><strong>Add Signature</strong><button type="button" class="api-x-btn" id="pedMClose">×</button></div>
            <div class="tabs"><button type="button" class="tab-btn${sigTab === 'draw' ? ' active' : ''}" data-st="draw">Draw</button><button type="button" class="tab-btn${sigTab === 'type' ? ' active' : ''}" data-st="type">Type</button></div>
            ${sigTab === 'draw' ? `<canvas id="pedSigCv" width="420" height="140" style="border:1px solid var(--edge-strong);border-radius:8px;background:#fff;touch-action:none;cursor:crosshair"></canvas>`
              : `<input class="input" id="pedSigType" value="Authorized Signatory" placeholder="Type your signature…" style="font-family:Georgia,serif;font-style:italic;font-size:26px;text-align:center;padding:18px">`}
            <div class="toolbar" style="justify-content:space-between">
              <div style="display:flex;gap:8px;align-items:center"><label class="small">Ink <input type="color" id="pedSigCol" value="${sigCol}"></label><button type="button" class="btn btn-sm" id="pedSigClr">Clear</button></div>
              <div style="display:flex;gap:6px"><button type="button" class="btn btn-sm" id="pedSigCancel">Cancel</button><button type="button" class="btn btn-sm btn-yellow" id="pedSigPlace">Place Signature</button></div>
            </div>
            <div class="small muted">Places a visual signature image (not a cryptographic PKI certificate).</div>`;
          q('#pedMClose').onclick = closeModal; q('#pedSigCancel').onclick = closeModal;
          mb.querySelectorAll('[data-st]').forEach((b) => { b.onclick = () => { sigTab = b.dataset.st; drawSig(); }; });
          q('#pedSigCol').oninput = (e) => { sigCol = e.target.value; };
          const scv = q('#pedSigCv');
          let drawing = false;
          if (scv) {
            const sg = scv.getContext('2d'); sg.lineCap = 'round'; sg.lineJoin = 'round';
            const sp = (e) => { const r = scv.getBoundingClientRect(); return { x: (e.clientX - r.left) * (scv.width / r.width), y: (e.clientY - r.top) * (scv.height / r.height) }; };
            scv.onpointerdown = (e) => { drawing = true; try { scv.setPointerCapture(e.pointerId); } catch {} const pt = sp(e); sg.strokeStyle = sigCol; sg.lineWidth = 3; sg.beginPath(); sg.moveTo(pt.x, pt.y); };
            scv.onpointermove = (e) => { if (!drawing) return; const pt = sp(e); sg.lineTo(pt.x, pt.y); sg.stroke(); };
            scv.onpointerup = () => { drawing = false; };
            scv.onpointercancel = () => { drawing = false; };
            q('#pedSigClr').onclick = () => sg.clearRect(0, 0, scv.width, scv.height);
          } else q('#pedSigClr').onclick = () => { q('#pedSigType').value = ''; };
          q('#pedSigPlace').onclick = () => {
            let dataUrl = '';
            if (sigTab === 'draw') dataUrl = scv.toDataURL('image/png');
            else {
              const tmp = document.createElement('canvas'); tmp.width = 420; tmp.height = 120;
              const tg = tmp.getContext('2d'); tg.fillStyle = sigCol; tg.font = 'italic 48px Georgia, serif'; tg.textAlign = 'center'; tg.textBaseline = 'middle';
              tg.fillText(q('#pedSigType').value.trim() || 'Signature', 210, 60); dataUrl = tmp.toDataURL('image/png');
            }
            const p = getPage(); if (!p) return;
            pushUndo();
            const a = { id: uid(), type: 'image', x: 60, y: Math.max(40, p.h - 140), w: 170, h: 56, src: dataUrl, op: 1 };
            p.anns.push(a); selectedId = a.id; closeModal(); setTool('select');
            renderThumbs(); renderOverlay(); renderInspector(); updateStatus();
          };
        };
        drawSig();
      } else if (kind === 'decor') {
        mb.innerHTML = `<div class="toolbar" style="justify-content:space-between"><strong>Header, Footer, Page Numbers &amp; Watermark</strong><button type="button" class="api-x-btn" id="pedMClose">×</button></div>
          <label class="check-row"><input type="checkbox" id="dHdrOn"${decor.headerOn ? ' checked' : ''}>Header text</label>
          <input class="input" id="dHdrTxt" value="${esc(decor.headerText)}" placeholder="e.g. Company Confidential">
          <label class="check-row"><input type="checkbox" id="dFtrOn"${decor.footerOn ? ' checked' : ''}>Footer text</label>
          <input class="input" id="dFtrTxt" value="${esc(decor.footerText)}" placeholder="e.g. Internal Use Only">
          <div class="ped-grid2">
            <label class="check-row"><input type="checkbox" id="dNumOn"${decor.numOn ? ' checked' : ''}>Page Numbers</label>
            <select class="select" id="dNumPos"><option value="bc"${decor.numPos === 'bc' ? ' selected' : ''}>Bottom Center</option><option value="br"${decor.numPos === 'br' ? ' selected' : ''}>Bottom Right</option><option value="tc"${decor.numPos === 'tc' ? ' selected' : ''}>Top Center</option></select>
          </div>
          <label class="check-row"><input type="checkbox" id="dWmOn"${decor.wmOn ? ' checked' : ''}>Diagonal Watermark</label>
          <div class="ped-grid2"><input class="input" id="dWmTxt" value="${esc(decor.wmText)}"><input type="color" class="input" id="dWmCol" value="${decor.wmColor}" style="padding:2px;height:36px"></div>
          <label class="check-row"><input type="checkbox" id="dBdrOn"${decor.borderOn ? ' checked' : ''}>Draw Page Border</label>
          <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn btn-sm btn-yellow" id="dApply">Apply to All Pages</button></div>`;
        q('#pedMClose').onclick = closeModal;
        q('#dApply').onclick = () => {
          decor = {
            headerOn: q('#dHdrOn').checked, headerText: q('#dHdrTxt').value,
            footerOn: q('#dFtrOn').checked, footerText: q('#dFtrTxt').value,
            numOn: q('#dNumOn').checked, numPos: q('#dNumPos').value,
            wmOn: q('#dWmOn').checked, wmText: q('#dWmTxt').value, wmColor: q('#dWmCol').value, wmOp: 0.16,
            borderOn: q('#dBdrOn').checked, borderColor: '#334155'
          };
          dirty = true; closeModal(); renderOverlay(); updateStatus(); ctx.toast('Updated page decorations');
        };
      } else if (kind === 'meta') {
        mb.innerHTML = `<div class="toolbar" style="justify-content:space-between"><strong>Document Properties &amp; Privacy Scrub</strong><button type="button" class="api-x-btn" id="pedMClose">×</button></div>
          <div class="ped-grid2">
            <label class="small">Title<input class="input" id="mTitle" value="${esc(docMeta.title)}"></label>
            <label class="small">Author<input class="input" id="mAuth" value="${esc(docMeta.author)}"></label>
            <label class="small">Subject<input class="input" id="mSubj" value="${esc(docMeta.subject)}"></label>
            <label class="small">Keywords<input class="input" id="mKw" value="${esc(docMeta.keywords)}"></label>
          </div>
          <label class="check-row small"><input type="checkbox" id="mScrub"${docMeta.scrub ? ' checked' : ''}>Scrub existing PDF metadata on export</label>
          <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn btn-sm btn-yellow" id="mSave">Save</button></div>`;
        q('#pedMClose').onclick = closeModal;
        q('#mSave').onclick = () => {
          docMeta = { title: q('#mTitle').value, author: q('#mAuth').value, subject: q('#mSubj').value, keywords: q('#mKw').value, scrub: q('#mScrub').checked };
          dirty = true; closeModal(); updateStatus();
        };
      } else if (kind === 'export') {
        mb.innerHTML = `<div class="toolbar" style="justify-content:space-between"><strong>Export PDF</strong><button type="button" class="api-x-btn" id="pedMClose">×</button></div>
          <div style="display:flex;flex-direction:column;gap:8px">
            <label class="check-row"><input type="radio" name="exMode" value="all" checked>Whole document (${pages.length} page(s))</label>
            <label class="check-row"><input type="radio" name="exMode" value="range">Page range</label>
            <input class="input mono" id="exRange" value="1-${pages.length}" placeholder="e.g. 1-2, 4">
            <label class="check-row"><input type="radio" name="exMode" value="split">Split into ZIP (pages per PDF)</label>
            <input type="number" class="input mono" id="exSplitN" min="1" max="${pages.length}" value="1" style="max-width:100px">
            <label class="check-row small"><input type="checkbox" id="exScrub"${docMeta.scrub ? ' checked' : ''}>Scrub metadata on export</label>
          </div>
          <div class="small muted">Pages containing Redact boxes are permanently flattened at 2× DPI so hidden text is completely erased.</div>
          <div class="toolbar" style="justify-content:space-between">
            <button type="button" class="btn btn-sm" id="exGoProtect">Export &amp; Protect →</button>
            <div style="display:flex;gap:6px"><button type="button" class="btn btn-sm" id="exCancel">Cancel</button><button type="button" class="btn btn-sm btn-yellow" id="exGo">Download</button></div>
          </div>`;
        q('#pedMClose').onclick = closeModal; q('#exCancel').onclick = closeModal;
        q('#exGo').onclick = () => runExport(false);
        q('#exGoProtect').onclick = () => runExport(true);
      } else if (kind === 'help') {
        mb.innerHTML = `<div class="toolbar" style="justify-content:space-between"><strong>PDF Editor Shortcuts &amp; Limits</strong><button type="button" class="api-x-btn" id="pedMClose">×</button></div>
          <div class="small" style="line-height:1.7">
            <strong>Tools:</strong> <code>V</code> Select · <code>E</code> Edit text · <code>T</code> Add text · <code>P</code> Pen · <code>H</code> Highlight · <code>R</code> Rect · <code>X</code> Redact<br>
            <strong>Editing:</strong> <code>Ctrl+Z</code> Undo · <code>Ctrl+Shift+Z</code> Redo · <code>Ctrl+D</code> Duplicate · <code>Del</code> Delete · <code>Arrow</code> Nudge 1pt (<code>Shift</code>=10pt)<br>
            <strong>Navigation:</strong> <code>Ctrl+F</code> Search · <code>Ctrl+S</code> Export PDF · Drag thumbnails left to reorder pages.<br>
            <strong>Honest limits:</strong> Replacing existing PDF text is visual (white cover + drawn Latin font). Redact boxes flatten the redacted page to a crisp 2× DPI image so underlying hidden text is permanently destroyed.
          </div>
          <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn btn-sm btn-yellow" id="pedHelpOk">Got it</button></div>`;
        q('#pedMClose').onclick = closeModal; q('#pedHelpOk').onclick = closeModal;
      }
    }

    async function exportSubset(indices, scrub) {
      const L = window.PDFLib;
      const out = await L.PDFDocument.create();
      const loadedSrcs = new Map();
      const helv = await out.embedFont(L.StandardFonts.Helvetica);
      const helvB = await out.embedFont(L.StandardFonts.HelveticaBold);
      const helvI = await out.embedFont(L.StandardFonts.HelveticaOblique);
      const times = await out.embedFont(L.StandardFonts.TimesRoman);
      const timesB = await out.embedFont(L.StandardFonts.TimesRomanBold);
      const cour = await out.embedFont(L.StandardFonts.Courier);
      const pickFont = (a) => {
        if (a.fontFam === 'Times') return a.bold ? timesB : times;
        if (a.fontFam === 'Courier') return cour;
        return a.bold ? helvB : (a.italic ? helvI : helv);
      };

      for (const idx of indices) {
        const p = pages[idx];
        const src = getSrc(p.srcId);
        const hasRedact = p.anns.some((a) => a.type === 'redact');
        const disp = getDisplaySize(p);
        let targetPage;

        if (hasRedact) {
          // Permanent real redaction: flatten entire page + black redaction boxes at 2x DPI into brand-new image page!
          const pg = await src.jsDoc.getPage(p.origIdx + 1);
          const vp = pg.getViewport({ scale: 2, rotation: (pg.rotate + p.rot) % 360 });
          const cv = document.createElement('canvas'); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
          const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
          await pg.render({ canvasContext: g, viewport: vp }).promise;
          p.anns.filter((a) => a.type === 'redact').forEach((a) => drawAnn(g, a, 2));
          const jpgBlob = await new Promise((r) => cv.toBlob(r, 'image/jpeg', 0.92));
          const img = await out.embedJpg(new Uint8Array(await jpgBlob.arrayBuffer()));
          targetPage = out.addPage([disp.w, disp.h]);
          targetPage.drawImage(img, { x: 0, y: 0, width: disp.w, height: disp.h });
        } else {
          if (!loadedSrcs.has(src.id)) loadedSrcs.set(src.id, await L.PDFDocument.load(src.bytes, { updateMetadata: false }));
          const srcDoc = loadedSrcs.get(src.id);
          if (p.rot === 0) {
            const [copied] = await out.copyPages(srcDoc, [p.origIdx]);
            targetPage = out.addPage(copied);
          } else {
            // Embed page into upright canvas so annotations align cleanly with display coordinates!
            const srcPg = srcDoc.getPage(p.origIdx);
            const emb = await out.embedPage(srcPg);
            targetPage = out.addPage([disp.w, disp.h]);
            const rot = p.rot % 360;
            if (rot === 90) targetPage.drawPage(emb, { x: disp.w, y: 0, rotate: L.degrees(90) });
            else if (rot === 180) targetPage.drawPage(emb, { x: disp.w, y: disp.h, rotate: L.degrees(180) });
            else targetPage.drawPage(emb, { x: 0, y: disp.h, rotate: L.degrees(270) });
          }
        }

        const { width, height } = targetPage.getSize();
        const cr = p.crop || { t: 0, b: 0, l: 0, r: 0 };
        if (cr.t || cr.b || cr.l || cr.r) {
          targetPage.setCropBox(cr.l, cr.b, Math.max(20, width - cr.l - cr.r), Math.max(20, height - cr.t - cr.b));
        }

        // Draw non-redaction annotations (or all non-redacts on flattened pages too)
        for (const a of p.anns) {
          if (a.type === 'redact') continue;
          const op = a.op ?? 1;
          const col = L.rgb(...hexToRgb01(a.color || '#1d4ed8'));
          if (a.type === 'text') {
            if (a.bgOn) targetPage.drawRectangle({ x: a.x, y: height - a.y - a.h, width: a.w, height: a.h, color: L.rgb(...hexToRgb01(a.bgColor || '#ffffff')), opacity: op });
            const fnt = pickFont(a), fs = a.fontSize || 14;
            winAnsi(a.text).split('\n').forEach((ln, li) => {
              targetPage.drawText(ln, { x: a.x + 2, y: height - a.y - fs - li * fs * 1.24, size: fs, font: fnt, color: col, opacity: op });
            });
          } else if (a.type === 'whiteout') {
            targetPage.drawRectangle({ x: a.x, y: height - a.y - a.h, width: a.w, height: a.h, color: L.rgb(1, 1, 1) });
          } else if (a.type === 'highlight') {
            targetPage.drawRectangle({ x: a.x, y: height - a.y - a.h, width: a.w, height: a.h, color: L.rgb(...hexToRgb01(a.color || '#fef08a')), opacity: op * 0.42 });
          } else if (a.type === 'underline') {
            targetPage.drawLine({ start: { x: a.x, y: height - a.y - a.h }, end: { x: a.x + a.w, y: height - a.y - a.h }, thickness: 1.8, color: col, opacity: op });
          } else if (a.type === 'strike') {
            targetPage.drawLine({ start: { x: a.x, y: height - a.y - a.h / 2 }, end: { x: a.x + a.w, y: height - a.y - a.h / 2 }, thickness: 1.8, color: col, opacity: op });
          } else if (a.type === 'rect') {
            targetPage.drawRectangle({
              x: a.x, y: height - a.y - a.h, width: a.w, height: a.h,
              borderColor: col, borderWidth: a.sw || 2,
              ...(a.fillOn ? { color: L.rgb(...hexToRgb01(a.fill || '#fef08a')) } : {}),
              opacity: op, borderOpacity: op
            });
          } else if (a.type === 'ellipse') {
            targetPage.drawEllipse({
              x: a.x + a.w / 2, y: height - a.y - a.h / 2, xScale: a.w / 2, yScale: a.h / 2,
              borderColor: col, borderWidth: a.sw || 2,
              ...(a.fillOn ? { color: L.rgb(...hexToRgb01(a.fill || '#fef08a')) } : {}),
              opacity: op, borderOpacity: op
            });
          } else if (a.type === 'line' || a.type === 'arrow') {
            const sy = height - a.y1, ey = height - a.y2;
            targetPage.drawLine({ start: { x: a.x1, y: sy }, end: { x: a.x2, y: ey }, thickness: a.sw || 2, color: col, opacity: op });
            if (a.type === 'arrow') {
              const ang = Math.atan2(ey - sy, a.x2 - a.x1), sz = 9;
              targetPage.drawLine({ start: { x: a.x2, y: ey }, end: { x: a.x2 - sz * Math.cos(ang - 0.45), y: ey - sz * Math.sin(ang - 0.45) }, thickness: a.sw || 2, color: col, opacity: op });
              targetPage.drawLine({ start: { x: a.x2, y: ey }, end: { x: a.x2 - sz * Math.cos(ang + 0.45), y: ey - sz * Math.sin(ang + 0.45) }, thickness: a.sw || 2, color: col, opacity: op });
            }
          } else if ((a.type === 'pen' || a.type === 'hpen') && a.pts?.length > 1) {
            const cap = L.LineCapStyle ? { lineCap: L.LineCapStyle.Round } : {};
            for (let k = 1; k < a.pts.length; k++) {
              targetPage.drawLine({ start: { x: a.pts[k - 1].x, y: height - a.pts[k - 1].y }, end: { x: a.pts[k].x, y: height - a.pts[k].y }, thickness: a.sw || (a.type === 'hpen' ? 14 : 2.5), color: col, opacity: a.type === 'hpen' ? op * 0.35 : op, ...cap });
            }
          } else if (a.type === 'image' && a.src) {
            const b = dataUrlToBytes(a.src);
            const emb = /^data:image\/jpe?g/i.test(a.src) ? await out.embedJpg(b) : await out.embedPng(b);
            targetPage.drawImage(emb, { x: a.x, y: height - a.y - a.h, width: a.w, height: a.h, opacity: op });
          } else if (a.type === 'comment' && a.text) {
            targetPage.drawRectangle({ x: a.x, y: height - a.y - 24, width: 24, height: 24, color: L.rgb(0.99, 0.94, 0.54), borderColor: L.rgb(0.79, 0.54, 0.02), borderWidth: 1 });
            targetPage.drawText(winAnsi(a.text).slice(0, 60), { x: a.x + 28, y: height - a.y - 14, size: 9, font: helv, color: L.rgb(0.4, 0.25, 0.05) });
          } else if (a.type === 'link' && a.url && /^(https?:|mailto:)/i.test(a.url)) {
            const linkAnnot = out.context.obj({
              Type: 'Annot', Subtype: 'Link', Rect: [a.x, height - a.y - a.h, a.x + a.w, height - a.y],
              Border: [0, 0, 0], A: { Type: 'Action', S: 'URI', URI: L.PDFString.of(a.url) }
            });
            const annRef = out.context.register(linkAnnot);
            const existing = targetPage.node.get(L.PDFName.of('Annots'));
            if (existing instanceof L.PDFArray) existing.push(annRef);
            else targetPage.node.set(L.PDFName.of('Annots'), out.context.obj([annRef]));
          }
        }

        // Decorations (header / footer / numbers / watermark / border)
        if (decor.wmOn && decor.wmText) {
          const wmTxt = winAnsi(decor.wmText), wmSz = 46;
          const wmW = helvB.widthOfTextAtSize(wmTxt, wmSz);
          const rad = Math.PI / 6;
          targetPage.drawText(wmTxt, {
            x: width / 2 - (wmW / 2) * Math.cos(rad),
            y: height / 2 - (wmW / 2) * Math.sin(rad) - wmSz * 0.25,
            size: wmSz, font: helvB, color: L.rgb(...hexToRgb01(decor.wmColor)), opacity: decor.wmOp, rotate: L.degrees(30)
          });
        }
        if (decor.headerOn && decor.headerText) targetPage.drawText(winAnsi(decor.headerText), { x: 30, y: height - 24, size: 9.5, font: helv, color: L.rgb(0.35, 0.38, 0.44) });
        if (decor.footerOn && decor.footerText) targetPage.drawText(winAnsi(decor.footerText), { x: 30, y: 16, size: 9.5, font: helv, color: L.rgb(0.35, 0.38, 0.44) });
        if (decor.numOn) {
          const nTxt = `Page ${idx + 1} of ${pages.length}`;
          const nW = helv.widthOfTextAtSize(nTxt, 9.5);
          const ny = decor.numPos.startsWith('t') ? height - 24 : 16;
          const nx = decor.numPos.endsWith('l') ? 30 : decor.numPos.endsWith('r') ? width - nW - 30 : (width - nW) / 2;
          targetPage.drawText(nTxt, { x: nx, y: ny, size: 9.5, font: helv, color: L.rgb(0.35, 0.38, 0.44) });
        }
        if (decor.borderOn) targetPage.drawRectangle({ x: 18, y: 18, width: width - 36, height: height - 36, borderColor: L.rgb(...hexToRgb01(decor.borderColor)), borderWidth: 1.2 });
      }

      if (scrub) {
        out.setTitle(''); out.setAuthor(''); out.setSubject(''); out.setKeywords([]); out.setCreator(''); out.setProducer('');
      } else {
        if (docMeta.title) out.setTitle(winAnsi(docMeta.title));
        if (docMeta.author) out.setAuthor(winAnsi(docMeta.author));
        if (docMeta.subject) out.setSubject(winAnsi(docMeta.subject));
        if (docMeta.keywords) out.setKeywords(docMeta.keywords.split(',').map((s) => s.trim()).filter(Boolean));
      }
      return new Uint8Array(await out.save());
    }

    async function runExport(sendToProtect = false) {
      const modeVal = mbChecked('exMode') || 'all';
      const scrub = q('#exScrub')?.checked || false;
      const btn = q('#exGo'); if (btn) { btn.disabled = true; btn.textContent = 'Exporting…'; }
      try {
        const slug = (docTitle || 'edited').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'edited';
        if (modeVal === 'split' && window.JSZip) {
          const per = Math.max(1, Number(q('#exSplitN').value) || 1);
          const zip = new window.JSZip();
          for (let i = 0; i < pages.length; i += per) {
            const slice = []; for (let j = i; j < Math.min(pages.length, i + per); j++) slice.push(j);
            zip.file(`${slug}-p${i + 1}-${slice[slice.length - 1] + 1}.pdf`, await exportSubset(slice, scrub));
          }
          const zb = await zip.generateAsync({ type: 'blob' });
          ctx.downloadBlob(zb, `${slug}-split.zip`);
        } else {
          const idxs = modeVal === 'range' ? parsePageRanges(q('#exRange').value, pages.length) : pages.map((_, i) => i);
          if (!idxs.length) throw new Error('No valid pages in range');
          const bytes = await exportSubset(idxs, scrub);
          const blob = new Blob([bytes], { type: 'application/pdf' });
          if (sendToProtect) {
            closeModal();
            ctx.sendTo('pdf-protect', { pdfBytes: blob, fileName: `${slug}-edited.pdf` }, 'Sent edited PDF to Protect PDF');
            return;
          }
          ctx.downloadBlob(blob, `ismartutilitykit-${slug}.pdf`);
        }
        dirty = false; closeModal(); updateStatus();
      } catch (err) {
        ctx.toast('Export failed: ' + (err?.message || err));
      } finally { if (btn) { btn.disabled = false; btn.textContent = 'Download'; } }
    }
    const mbChecked = (name) => box.querySelector(`input[name="${name}"]:checked`)?.value;

    // Initial mount
    if (ctx.handoff?.pdfBytes) {
      Promise.resolve(ctx.handoff.pdfBytes.arrayBuffer ? ctx.handoff.pdfBytes.arrayBuffer() : ctx.handoff.pdfBytes)
        .then((ab) => loadPdfBytes(new Uint8Array(ab), ctx.handoff.fileName || 'document.pdf', false));
    } else if (ctx.droppedFile && ctx.droppedFile.name.toLowerCase().endsWith('.pdf')) {
      ctx.droppedFile.arrayBuffer().then((ab) => loadPdfBytes(new Uint8Array(ab), ctx.droppedFile.name, false));
    } else {
      renderEntry();
    }
  };
})();
