import './pdf.css';
import type { ToolContext } from '../../types/globals';
import {
  PdfAnnotation,
  PdfFormField,
  PdfMetaState,
  PdfOcrOverlayLine,
  PdfPageRef,
  PdfTabId,
  PdfToolId,
  puid,
} from './types';
import {
  buildExportPdfBytes,
  createSamplePdfBytes,
  exportPdfPagesAsZip,
  extractPdfAllText,
  ocrPdfPageCanvas,
  openPdfJsDoc,
} from './ops';
import {
  QpdfCheckResult,
  qpdfCheck,
  qpdfDecrypt,
  qpdfEncrypt,
  qpdfOptimize,
  qpdfRepair,
} from './qpdf';

interface PdfSource {
  name: string;
  bytes: Uint8Array;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  jsDoc: any;
}

const TOOL_BUTTONS: [PdfToolId, string, string][] = [
  ['select', '↖', 'Select'],
  ['text', 'T', 'Text'],
  ['highlight', '▬', 'Highlight'],
  ['redact', '█', 'Redact'],
  ['rect', '▢', 'Box'],
  ['ink', '✎', 'Ink'],
  ['sign', '✍', 'Sign'],
  ['form-text', '⌨', '+Field'],
  ['form-check', '☑', '+Check'],
  ['form-select', '▾', '+Drop'],
];

export function mountPdfStudioPro(box: HTMLElement, ctx: ToolContext): void {
  const esc = ctx.esc;
  let sources: PdfSource[] = [];
  let pages: PdfPageRef[] = [];
  let curPageIdx = 0;
  let annotations: PdfAnnotation[] = [];
  let formFields: PdfFormField[] = [];
  let ocrLines: PdfOcrOverlayLine[] = [];
  let selAnnId: string | null = null;
  let selFormId: string | null = null;
  let tool: PdfToolId = 'select';
  let tab: PdfTabId = 'edit';
  let drawColor = '#111827';
  let hlColor = '#facc15';
  let zoom = 1.0;
  let flattenForms = false;
  let ocrLang = 'eng';
  let ocrBusy = false;
  let ocrStatus = 'Run Tesseract.js v7 OCR on current or all pages to make scanned PDFs searchable.';
  let ocrText = '';
  let qpdfBusy = false;
  let qpdfCheckRes: QpdfCheckResult | null = null;
  let qpdfOptMsg = '';
  let qpdfSecMsg = '';
  let meta: PdfMetaState = { title: '', author: '', subject: '', keywords: '', scrubMeta: false };
  let stamps = {
    headerOn: false,
    headerText: 'CONFIDENTIAL — iSmartUtilityKit Pro',
    footerPageNums: false,
    batesPrefix: '',
    batesStart: 1,
    watermarkText: '',
    watermarkOpacity: 0.22,
  };
  let undoStack: string[] = [];
  let redoStack: string[] = [];
  let signatureDataUrl: string | null = null;

  let drag:
    | { kind: 'box'; startX: number; startY: number; curX: number; curY: number }
    | { kind: 'ink'; points: { x: number; y: number }[] }
    | null = null;

  box.innerHTML = `<div class="pro-shell pdfp-shell" id="pdfpShell">
    <div class="pro-topbar">
      <div class="toolbar" style="gap:5px;flex-wrap:wrap">
        <span class="pdfp-v5-badge">PRO v5 · QPDF+WASM</span>
        <label class="btn btn-sm btn-yellow" style="cursor:pointer">Open PDF<input type="file" accept=".pdf,application/pdf" id="pdfpOpen" class="sr-only"></label>
        <label class="btn btn-sm" style="cursor:pointer">+ Merge<input type="file" accept=".pdf,application/pdf" id="pdfpMerge" class="sr-only"></label>
        <button type="button" class="wb-btn" id="pdfpSample">Sample</button>
        <button type="button" class="wb-btn" id="pdfpAddBlank" title="Insert blank A4 page">+ Blank</button>
        <span class="ped-vsep"></span>
        <button type="button" class="wb-btn" id="pdfpUndo" title="Undo" disabled>↩</button>
        <button type="button" class="wb-btn" id="pdfpRedo" title="Redo" disabled>↪</button>
      </div>
      <div class="toolbar" style="gap:5px">
        <button type="button" class="wb-btn" id="pdfpPrev" title="Previous page">◀</button>
        <span class="mono small" id="pdfpPageInd">1 / 1</span>
        <button type="button" class="wb-btn" id="pdfpNext" title="Next page">▶</button>
        <span class="ped-vsep"></span>
        <button type="button" class="wb-btn" id="pdfpZm">−</button>
        <button type="button" class="wb-btn mono" id="pdfpZv" style="min-width:48px">100%</button>
        <button type="button" class="wb-btn" id="pdfpZp">+</button>
        <button type="button" class="wb-btn" id="pdfpFit">Fit</button>
        <span class="ped-vsep"></span>
        <button type="button" class="btn btn-sm btn-dark" id="pdfpExport">Export PDF…</button>
      </div>
    </div>

    <div class="pro-subbar" style="flex-wrap:wrap;gap:6px">
      ${TOOL_BUTTONS.map(([id, ic, lbl]) => `<button type="button" class="wb-btn${tool === id ? ' active' : ''}" data-ptool="${id}" title="${lbl}">${ic} ${lbl}</button>`).join('')}
      <span class="ped-vsep"></span>
      <span class="small" style="display:inline-flex;align-items:center;gap:4px">Ink <input type="color" id="pdfpCol" value="${drawColor}" style="width:22px;height:20px;padding:0;border:0"> HL <input type="color" id="pdfpHl" value="${hlColor}" style="width:22px;height:20px;padding:0;border:0"></span>
      <span class="small muted" id="pdfpHint" style="margin-left:auto">Select tool or drag on page to add Text / Highlight / 2× Redact / AcroForm</span>
    </div>

    <div class="pro-work-3">
      <aside class="pdfp-thumbs" id="pdfpThumbs" aria-label="Page thumbnails"></aside>
      <main class="pdfp-viewport" id="pdfpVp">
        <div class="pdfp-stage" id="pdfpStage">
          <canvas id="pdfpCv"></canvas>
          <div class="pdfp-overlay" id="pdfpOv"></div>
        </div>
      </main>
      <aside class="pro-panel">
        <div class="pro-panel-tabs">
          <button type="button" class="pro-ptab active" data-tab="edit">Edit</button>
          <button type="button" class="pro-ptab" data-tab="forms">Forms</button>
          <button type="button" class="pro-ptab" data-tab="ocr">OCR</button>
          <button type="button" class="pro-ptab" data-tab="sec">Sec</button>
          <button type="button" class="pro-ptab" data-tab="opt">Opt</button>
          <button type="button" class="pro-ptab" data-tab="info">Info</button>
        </div>
        <div id="pdfpPanelBody"></div>
      </aside>
    </div>

    <div class="pro-status">
      <span class="mono" id="pdfpDim">Loading sample PDF…</span>
      <span id="pdfpEncPill"></span>
      <span class="small muted" id="pdfpStatus">Ready · QPDF WASM + pdf.js + pdf-lib + Tesseract v7</span>
    </div>

    <div class="pro-modal-bg hidden" id="pdfpModalBg"><div class="pro-modal" id="pdfpModalBox" style="max-width:480px"></div></div>
  </div>`;

  const q = <T extends HTMLElement = HTMLElement>(s: string) => box.querySelector(s) as T;
  const cv = q<HTMLCanvasElement>('#pdfpCv');
  const ov = q('#pdfpOv');

  const curPage = () => pages[curPageIdx] || null;
  const snapshot = () => JSON.stringify({ pages, annotations, formFields, ocrLines, meta, stamps, flattenForms });
  const pushUndo = () => {
    undoStack.push(snapshot());
    if (undoStack.length > 30) undoStack.shift();
    redoStack.length = 0;
    syncUndo();
  };
  const applySnapshot = (raw: string) => {
    const s = JSON.parse(raw);
    pages = s.pages; annotations = s.annotations; formFields = s.formFields;
    ocrLines = s.ocrLines || []; meta = s.meta; stamps = s.stamps; flattenForms = !!s.flattenForms;
    curPageIdx = Math.min(curPageIdx, Math.max(0, pages.length - 1));
    selAnnId = null; selFormId = null;
    syncUndo(); renderThumbs(); void renderPage(); renderPanel();
  };
  const syncUndo = () => {
    q<HTMLButtonElement>('#pdfpUndo').disabled = !undoStack.length;
    q<HTMLButtonElement>('#pdfpRedo').disabled = !redoStack.length;
  };

  const setTool = (t: PdfToolId) => {
    tool = t;
    box.querySelectorAll('[data-ptool]').forEach((b) => b.classList.toggle('active', (b as HTMLElement).dataset.ptool === t));
    ov.style.cursor = t === 'select' ? 'default' : t === 'text' ? 'text' : 'crosshair';
    const hints: Record<PdfToolId, string> = {
      select: 'Click any annotation or form field to edit/delete it',
      text: 'Click anywhere on page to place editable text',
      highlight: 'Drag across text to highlight',
      redact: 'Drag box to mark irreversible 2× DPI true redaction (scrubbed on export)',
      rect: 'Drag to draw vector rectangle outline',
      ink: 'Draw freehand ink directly on the page',
      sign: signatureDataUrl ? 'Click page to stamp your saved signature' : 'Opens Signature Pad so you can draw & stamp',
      'form-text': 'Drag or click to place a fillable AcroForm Text Field',
      'form-check': 'Click to place a fillable AcroForm Checkbox',
      'form-select': 'Drag or click to place a fillable AcroForm Dropdown',
    };
    q('#pdfpHint').textContent = hints[t];
    if (t === 'sign' && !signatureDataUrl) openSignModal();
  };

  const renderOverlay = () => {
    const p = curPage();
    if (!p) { ov.innerHTML = ''; return; }
    const pw = cv.clientWidth || cv.width;
    const ph = cv.clientHeight || cv.height;
    const pageAnns = annotations.filter((a) => a.pageId === p.id);
    const pageForms = formFields.filter((f) => f.pageId === p.id);

    let svgParts: string[] = [];
    for (const a of pageAnns) {
      if (a.kind === 'ink' && a.points && a.points.length > 1) {
        const d = a.points.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${(pt.x * pw).toFixed(1)} ${(pt.y * ph).toFixed(1)}`).join(' ');
        svgParts.push(`<path d="${d}" fill="none" stroke="${esc(a.color)}" stroke-width="${a.lineWidth || 2}" stroke-linecap="round" stroke-linejoin="round"/>`);
      }
    }
    if (drag?.kind === 'ink' && drag.points.length > 1) {
      const d = drag.points.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${(pt.x * pw).toFixed(1)} ${(pt.y * ph).toFixed(1)}`).join(' ');
      svgParts.push(`<path d="${d}" fill="none" stroke="${esc(drawColor)}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`);
    }

    const html: string[] = [];
    if (svgParts.length) {
      html.push(`<svg width="${pw}" height="${ph}" style="position:absolute;inset:0;pointer-events:none">${svgParts.join('')}</svg>`);
    }

    for (const a of pageAnns) {
      if (a.kind === 'ink') continue;
      const selCls = a.id === selAnnId ? ' selected' : '';
      const style = `left:${a.x * 100}%;top:${a.y * 100}%;width:${a.w * 100}%;height:${a.h * 100}%;`;
      if (a.kind === 'highlight') {
        html.push(`<div class="pdfp-ann-box${selCls}" data-ann="${a.id}" style="${style}background:${esc(a.color)};opacity:${a.opacity ?? 0.35};border-radius:2px"></div>`);
      } else if (a.kind === 'redact') {
        html.push(`<div class="pdfp-ann-box${selCls}" data-ann="${a.id}" style="${style}background:#000;color:#fff;font-size:9px;display:flex;align-items:center;justify-content:center;font-weight:800;letter-spacing:.05em">REDACTED</div>`);
      } else if (a.kind === 'rect') {
        html.push(`<div class="pdfp-ann-box${selCls}" data-ann="${a.id}" style="${style}border:${a.lineWidth || 2}px solid ${esc(a.color)}"></div>`);
      } else if (a.kind === 'text') {
        html.push(`<div class="pdfp-ann-box${selCls}" data-ann="${a.id}" style="left:${a.x * 100}%;top:${a.y * 100}%;color:${esc(a.color)};font-size:${Math.round((a.size || 14) * zoom)}px;font-weight:700;white-space:pre-wrap;padding:1px 3px">${esc(a.text)}</div>`);
      } else if (a.kind === 'sign' && a.dataUrl) {
        html.push(`<div class="pdfp-ann-box${selCls}" data-ann="${a.id}" style="${style}"><img src="${a.dataUrl}" alt="Signature" style="width:100%;height:100%;object-fit:contain;pointer-events:none"></div>`);
      }
    }

    for (const f of pageForms) {
      const selCls = f.id === selFormId ? ' selected' : '';
      const style = `left:${f.x * 100}%;top:${f.y * 100}%;width:${f.w * 100}%;height:${f.h * 100}%;`;
      const lbl = f.kind === 'checkbox' ? `☑ ${f.name}` : f.kind === 'dropdown' ? `▾ ${f.name}` : `${f.name}${f.defaultVal ? `: ${f.defaultVal}` : ''}`;
      html.push(`<div class="pdfp-form-box${selCls}" data-form="${f.id}" style="${style}">${esc(lbl)}</div>`);
    }

    if (drag?.kind === 'box') {
      const bx = Math.min(drag.startX, drag.curX) * 100;
      const by = Math.min(drag.startY, drag.curY) * 100;
      const bw = Math.abs(drag.curX - drag.startX) * 100;
      const bh = Math.abs(drag.curY - drag.startY) * 100;
      const bg = tool === 'redact' ? 'rgba(0,0,0,0.68)' : tool === 'highlight' ? 'rgba(250,204,21,0.4)' : 'rgba(59,130,246,0.18)';
      const bd = tool === 'redact' ? '#ef4444' : '#2563eb';
      html.push(`<div style="position:absolute;left:${bx}%;top:${by}%;width:${bw}%;height:${bh}%;background:${bg};border:1.5px dashed ${bd};pointer-events:none"></div>`);
    }

    ov.innerHTML = html.join('');
    ov.querySelectorAll<HTMLElement>('[data-ann]').forEach((el) => {
      el.onpointerdown = (e) => {
        if (tool !== 'select') return;
        e.stopPropagation();
        selAnnId = el.dataset.ann || null;
        selFormId = null;
        renderOverlay(); renderPanel();
      };
    });
    ov.querySelectorAll<HTMLElement>('[data-form]').forEach((el) => {
      el.onpointerdown = (e) => {
        if (tool !== 'select') return;
        e.stopPropagation();
        selFormId = el.dataset.form || null;
        selAnnId = null;
        tab = 'forms';
        renderOverlay(); renderPanel();
      };
    });
    const dimEl = box.querySelector('#pdfpDim');
    if (dimEl) {
      dimEl.textContent = `${pages.length} page(s) · ${Math.round(p.widthPt)}×${Math.round(p.heightPt)} pt · ${pageAnns.length} ann · ${pageForms.length} field(s)`;
    }
  };

  const renderPage = async () => {
    const p = curPage();
    q('#pdfpPageInd').textContent = pages.length ? `${curPageIdx + 1} / ${pages.length}` : '0 / 0';
    q('#pdfpZv').textContent = `${Math.round(zoom * 100)}%`;
    if (!p) return;

    const scale = Math.max(0.3, Math.min(3, zoom));
    if (p.isBlank || p.sourceIdx < 0) {
      const swapped = p.rotate % 180 !== 0;
      cv.width = Math.round((swapped ? p.heightPt : p.widthPt) * scale);
      cv.height = Math.round((swapped ? p.widthPt : p.heightPt) * scale);
      const g = cv.getContext('2d')!;
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, cv.width, cv.height);
    } else {
      const src = sources[p.sourceIdx];
      const page = await src.jsDoc.getPage(p.srcPageIdx + 1);
      const vp = page.getViewport({ scale, rotation: (page.rotate + p.rotate) % 360 });
      cv.width = Math.max(1, Math.round(vp.width));
      cv.height = Math.max(1, Math.round(vp.height));
      await page.render({ canvasContext: cv.getContext('2d')!, viewport: vp }).promise;
    }

    const annCnt = annotations.filter((a) => a.pageId === p.id).length;
    const frmCnt = formFields.filter((f) => f.pageId === p.id).length;
    q('#pdfpDim').textContent = `${pages.length} page(s) · ${Math.round(p.widthPt)}×${Math.round(p.heightPt)} pt · ${annCnt} ann · ${frmCnt} field(s)`;
    const firstBytes = sources[0]?.bytes;
    if (firstBytes) {
      q('#pdfpStatus').textContent = `Source: ${sources[0].name} (${ctx.fmtBytes(firstBytes.byteLength)})`;
    }
    renderOverlay();
  };

  const fitZoom = () => {
    const p = curPage(); if (!p) return;
    const vp = q('#pdfpVp');
    const vw = Math.max(260, vp.clientWidth - 60);
    const vh = Math.max(260, vp.clientHeight - 48);
    const swapped = p.rotate % 180 !== 0;
    const pw = swapped ? p.heightPt : p.widthPt;
    const ph = swapped ? p.widthPt : p.heightPt;
    zoom = Math.max(0.35, Math.min(2.2, Math.min(vw / pw, vh / ph)));
    void renderPage();
  };

  const renderThumbs = () => {
    const rail = q('#pdfpThumbs');
    rail.innerHTML = pages.map((p, i) => `
      <div class="pdfp-thumb${i === curPageIdx ? ' active' : ''}" data-pidx="${i}">
        <canvas id="pdfth_${p.id}" width="96" height="124"></canvas>
        <div class="pdfp-thumb-meta"><span>Page ${i + 1}</span><span>${p.rotate ? `${p.rotate}°` : ''}</span></div>
        <div class="pdfp-thumb-acts">
          <button type="button" data-pact="up" data-pi="${i}" title="Move up">↑</button>
          <button type="button" data-pact="dn" data-pi="${i}" title="Move down">↓</button>
          <button type="button" data-pact="rot" data-pi="${i}" title="Rotate 90°">↻</button>
          <button type="button" data-pact="del" data-pi="${i}" title="Delete page">×</button>
        </div>
      </div>`).join('');

    rail.querySelectorAll<HTMLElement>('[data-pidx]').forEach((el) => {
      el.onclick = (e) => {
        if ((e.target as HTMLElement).dataset.pact) return;
        curPageIdx = Number(el.dataset.pidx);
        selAnnId = null; selFormId = null;
        renderThumbs(); void renderPage(); renderPanel();
      };
    });
    rail.querySelectorAll<HTMLButtonElement>('[data-pact]').forEach((b) => {
      b.onclick = (e) => {
        e.stopPropagation();
        const i = Number(b.dataset.pi);
        const act = b.dataset.pact;
        if (act === 'up' && i > 0) { pushUndo(); [pages[i], pages[i - 1]] = [pages[i - 1], pages[i]]; curPageIdx = i - 1; }
        else if (act === 'dn' && i < pages.length - 1) { pushUndo(); [pages[i], pages[i + 1]] = [pages[i + 1], pages[i]]; curPageIdx = i + 1; }
        else if (act === 'rot') { pushUndo(); pages[i].rotate = (pages[i].rotate + 90) % 360; }
        else if (act === 'del') {
          if (pages.length <= 1) return ctx.toast('Keep at least 1 page');
          pushUndo(); pages.splice(i, 1); curPageIdx = Math.min(curPageIdx, pages.length - 1);
        }
        renderThumbs(); void renderPage(); renderPanel();
      };
    });

    // Paint lightweight thumbnails asynchronously
    pages.forEach((p) => {
      void (async () => {
        const tc = box.querySelector(`#pdfth_${p.id}`) as HTMLCanvasElement | null;
        if (!tc) return;
        if (p.isBlank || p.sourceIdx < 0) {
          tc.width = 96; tc.height = 135;
          const g = tc.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, 96, 135);
          return;
        }
        const page = await sources[p.sourceIdx].jsDoc.getPage(p.srcPageIdx + 1);
        const vp0 = page.getViewport({ scale: 1, rotation: (page.rotate + p.rotate) % 360 });
        const sc = 96 / Math.max(1, vp0.width);
        const vp = page.getViewport({ scale: sc, rotation: (page.rotate + p.rotate) % 360 });
        tc.width = Math.round(vp.width); tc.height = Math.round(vp.height);
        await page.render({ canvasContext: tc.getContext('2d')!, viewport: vp }).promise;
      })();
    });
  };

  const openSignModal = () => {
    const bg = q('#pdfpModalBg'), mb = q('#pdfpModalBox');
    bg.classList.remove('hidden');
    bg.onclick = (e) => { if (e.target === bg) bg.classList.add('hidden'); };
    mb.innerHTML = `<div class="toolbar" style="justify-content:space-between"><strong>Draw Signature</strong><button type="button" class="api-x-btn" id="sgX">×</button></div>
      <canvas class="pdfp-sig-cv" id="sgCv" width="420" height="150"></canvas>
      <div class="toolbar" style="justify-content:space-between;margin-top:6px">
        <button type="button" class="btn btn-sm" id="sgClr">Clear</button>
        <button type="button" class="btn btn-sm btn-yellow" id="sgSave">Use Signature</button>
      </div>`;
    const sc = mb.querySelector('#sgCv') as HTMLCanvasElement;
    const g = sc.getContext('2d')!;
    g.strokeStyle = '#0f172a'; g.lineWidth = 3; g.lineCap = 'round'; g.lineJoin = 'round';
    let down = false;
    const pt = (e: PointerEvent) => { const r = sc.getBoundingClientRect(); return { x: (e.clientX - r.left) * (sc.width / r.width), y: (e.clientY - r.top) * (sc.height / r.height) }; };
    sc.onpointerdown = (e) => { down = true; sc.setPointerCapture(e.pointerId); const p = pt(e); g.beginPath(); g.moveTo(p.x, p.y); };
    sc.onpointermove = (e) => { if (!down) return; const p = pt(e); g.lineTo(p.x, p.y); g.stroke(); };
    sc.onpointerup = () => { down = false; };
    (mb.querySelector('#sgClr') as HTMLButtonElement).onclick = () => g.clearRect(0, 0, sc.width, sc.height);
    (mb.querySelector('#sgX') as HTMLButtonElement).onclick = () => bg.classList.add('hidden');
    (mb.querySelector('#sgSave') as HTMLButtonElement).onclick = () => {
      signatureDataUrl = sc.toDataURL('image/png');
      bg.classList.add('hidden');
      ctx.toast('Signature saved — click page to stamp it!');
    };
  };

  const renderPanel = () => {
    const body = q('#pdfpPanelBody'); if (!body) return;
    box.querySelectorAll('.pro-ptab').forEach((b) => b.classList.toggle('active', (b as HTMLElement).dataset.tab === tab));

    if (tab === 'edit') {
      const ann = annotations.find((a) => a.id === selAnnId) || null;
      const pageRedacts = annotations.filter((a) => a.kind === 'redact').length;
      body.innerHTML = `
        <div class="pro-sec"><div class="pro-sec-head"><span>Selected Annotation</span>${ann ? `<button type="button" class="wb-btn wb-btn-danger" id="annDel">Delete</button>` : ''}</div>
          ${ann ? `
            <div class="small muted">Type: <strong>${esc(ann.kind.toUpperCase())}</strong></div>
            ${ann.kind === 'text' ? `<textarea class="textarea" id="annTxt" rows="2" style="font-size:12px">${esc(ann.text)}</textarea><label class="small">Size <input type="number" class="input" id="annSz" min="8" max="72" value="${ann.size || 14}" style="width:68px;padding:3px"></label>` : ''}
            <label class="small">Color <input type="color" id="annCol" value="${ann.color || '#000000'}"></label>
          ` : `<div class="small muted">Pick a tool in the subbar (Text, Highlight, Redact, Box, Ink, Sign) and click/drag on the PDF page.</div>`}
          <div class="small" style="color:${pageRedacts ? '#b91c1c' : 'var(--ink-3)'}">Pending 2× Redactions: <strong>${pageRedacts}</strong> (scrubbed irreversibly on export)</div>
          <button type="button" class="btn btn-sm" id="pdfpSigOpen">✍ Open Signature Pad</button>
        </div>
        <div class="pro-sec"><div class="pro-sec-head"><span>Headers, Bates &amp; Watermark</span></div>
          <label class="check-row small"><input type="checkbox" id="stHdrOn"${stamps.headerOn ? ' checked' : ''}>Header text</label>
          <input class="input" id="stHdrTxt" value="${esc(stamps.headerText)}" style="padding:4px 6px;font-size:11.5px">
          <label class="check-row small"><input type="checkbox" id="stFtrPg"${stamps.footerPageNums ? ' checked' : ''}>Footer Page X of Y</label>
          <div class="pro-grid-2">
            <label class="small">Bates Prefix<input class="input" id="stBates" value="${esc(stamps.batesPrefix)}" placeholder="DOC-" style="padding:4px;font-size:11.5px"></label>
            <label class="small">Start #<input type="number" class="input" id="stBatesN" value="${stamps.batesStart}" min="1" style="padding:4px;font-size:11.5px"></label>
          </div>
          <label class="small">Diagonal Watermark<input class="input" id="stWm" value="${esc(stamps.watermarkText)}" placeholder="DRAFT / CONFIDENTIAL" style="padding:4px 6px;font-size:11.5px"></label>
          <label class="small">WM Opacity (${Math.round(stamps.watermarkOpacity * 100)}%)<input type="range" id="stWmOp" min="0.05" max="0.6" step="0.05" value="${stamps.watermarkOpacity}" style="width:100%"></label>
        </div>`;

      q('#pdfpSigOpen').onclick = openSignModal;
      if (ann) {
        q('#annDel').onclick = () => { pushUndo(); annotations = annotations.filter((a) => a.id !== ann.id); selAnnId = null; renderOverlay(); renderPanel(); };
        q<HTMLInputElement>('#annCol').oninput = (e) => { ann.color = (e.target as HTMLInputElement).value; renderOverlay(); };
        const at = box.querySelector('#annTxt') as HTMLTextAreaElement | null;
        if (at) at.oninput = () => { ann.text = at.value; renderOverlay(); };
        const as = box.querySelector('#annSz') as HTMLInputElement | null;
        if (as) as.oninput = () => { ann.size = Number(as.value) || 14; renderOverlay(); };
      }
      q<HTMLInputElement>('#stHdrOn').onchange = (e) => { stamps.headerOn = (e.target as HTMLInputElement).checked; };
      q<HTMLInputElement>('#stHdrTxt').oninput = (e) => { stamps.headerText = (e.target as HTMLInputElement).value; };
      q<HTMLInputElement>('#stFtrPg').onchange = (e) => { stamps.footerPageNums = (e.target as HTMLInputElement).checked; };
      q<HTMLInputElement>('#stBates').oninput = (e) => { stamps.batesPrefix = (e.target as HTMLInputElement).value; };
      q<HTMLInputElement>('#stBatesN').oninput = (e) => { stamps.batesStart = Math.max(1, Number((e.target as HTMLInputElement).value) || 1); };
      q<HTMLInputElement>('#stWm').oninput = (e) => { stamps.watermarkText = (e.target as HTMLInputElement).value; };
      q<HTMLInputElement>('#stWmOp').oninput = (e) => { stamps.watermarkOpacity = Number((e.target as HTMLInputElement).value); };
    } else if (tab === 'forms') {
      const selF = formFields.find((f) => f.id === selFormId) || null;
      body.innerHTML = `
        <div class="pro-sec"><div class="pro-sec-head"><span>AcroForm Builder</span><span class="small muted">${formFields.length} field(s)</span></div>
          <div class="pro-grid-3">
            <button type="button" class="pro-chip" id="fmAddTxt">+ TextBox</button>
            <button type="button" class="pro-chip" id="fmAddChk">+ Check</button>
            <button type="button" class="pro-chip" id="fmAddDd">+ Drop</button>
          </div>
          <label class="check-row small"><input type="checkbox" id="fmFlat"${flattenForms ? ' checked' : ''}>Flatten fields on export (non-editable)</label>
        </div>
        ${selF ? `<div class="pro-sec"><div class="pro-sec-head"><span>Edit Field (${esc(selF.kind)})</span><button type="button" class="wb-btn wb-btn-danger" id="fmDel">Delete</button></div>
          <label class="small">Field Name<input class="input" id="fmName" value="${esc(selF.name)}" style="padding:4px 6px;font-size:12px"></label>
          <label class="small">Default Value<input class="input" id="fmDef" value="${esc(selF.defaultVal)}" style="padding:4px 6px;font-size:12px"></label>
          ${selF.kind === 'dropdown' ? `<label class="small">Options (comma-separated)<input class="input" id="fmOpts" value="${esc(selF.options.join(', '))}" style="padding:4px 6px;font-size:12px"></label>` : ''}
        </div>` : `<div class="pro-sec"><div class="small muted">Click a quick button above or use <strong>+Field / +Check / +Drop</strong> in the toolbar to place real interactive fillable PDF inputs.</div></div>`}
        <div class="pro-sec"><div class="pro-sec-head"><span>All Fields</span></div>
          <div style="display:flex;flex-direction:column;gap:3px;max-height:180px;overflow-y:auto">
            ${formFields.length ? formFields.map((f) => `<div class="pdfp-list-item" data-fsel="${f.id}" style="cursor:pointer"><span><strong>${esc(f.kind)}</strong> · ${esc(f.name)}</span><span class="small muted">P${pages.findIndex((p) => p.id === f.pageId) + 1}</span></div>`).join('') : '<span class="small muted">No fields yet.</span>'}
          </div>
        </div>`;
      const quickAdd = (kind: PdfFormField['kind']) => {
        const p = curPage(); if (!p) return;
        pushUndo();
        const f: PdfFormField = {
          id: puid('f'),
          pageId: p.id,
          kind,
          name: kind === 'checkbox' ? `agree_${formFields.length + 1}` : kind === 'dropdown' ? `choice_${formFields.length + 1}` : `field_${formFields.length + 1}`,
          x: 0.27, y: 0.19 + (formFields.length % 5) * 0.055,
          w: kind === 'checkbox' ? 0.032 : 0.36,
          h: kind === 'checkbox' ? 0.022 : 0.032,
          defaultVal: kind === 'checkbox' ? 'false' : '',
          options: ['Approved', 'Needs Review', 'Rejected'],
          required: false,
        };
        formFields.push(f); selFormId = f.id; renderOverlay(); renderPanel();
        ctx.toast(`Added ${kind} AcroForm field`);
      };
      q('#fmAddTxt').onclick = () => quickAdd('text');
      q('#fmAddChk').onclick = () => quickAdd('checkbox');
      q('#fmAddDd').onclick = () => quickAdd('dropdown');
      q<HTMLInputElement>('#fmFlat').onchange = (e) => { flattenForms = (e.target as HTMLInputElement).checked; };
      body.querySelectorAll<HTMLElement>('[data-fsel]').forEach((el) => {
        el.onclick = () => {
          selFormId = el.dataset.fsel || null;
          const ff = formFields.find((f) => f.id === selFormId);
          if (ff) {
            const idx = pages.findIndex((p) => p.id === ff.pageId);
            if (idx >= 0 && idx !== curPageIdx) { curPageIdx = idx; renderThumbs(); void renderPage(); }
          }
          renderOverlay(); renderPanel();
        };
      });
      if (selF) {
        q('#fmDel').onclick = () => { pushUndo(); formFields = formFields.filter((f) => f.id !== selF.id); selFormId = null; renderOverlay(); renderPanel(); };
        q<HTMLInputElement>('#fmName').oninput = (e) => { selF.name = (e.target as HTMLInputElement).value; renderOverlay(); };
        q<HTMLInputElement>('#fmDef').oninput = (e) => { selF.defaultVal = (e.target as HTMLInputElement).value; renderOverlay(); };
        const fo = box.querySelector('#fmOpts') as HTMLInputElement | null;
        if (fo) fo.oninput = () => { selF.options = fo.value.split(',').map((s) => s.trim()).filter(Boolean); };
      }
    } else if (tab === 'ocr') {
      body.innerHTML = `
        <div class="pro-sec"><div class="pro-sec-head"><span>Searchable OCR (Tesseract v7)</span><span class="pdfp-status-pill">${ocrLines.length} lines</span></div>
          <div class="small muted">${esc(ocrStatus)}</div>
          <select class="select" id="pdfOcrLang" style="padding:4px;font-size:12px">
            <option value="eng"${ocrLang === 'eng' ? ' selected' : ''}>English (eng)</option>
            <option value="hin"${ocrLang === 'hin' ? ' selected' : ''}>Hindi (hin)</option>
            <option value="spa"${ocrLang === 'spa' ? ' selected' : ''}>Spanish (spa)</option>
            <option value="fra"${ocrLang === 'fra' ? ' selected' : ''}>French (fra)</option>
            <option value="deu"${ocrLang === 'deu' ? ' selected' : ''}>German (deu)</option>
          </select>
          <div class="pro-grid-2">
            <button type="button" class="btn btn-sm btn-yellow" id="pdfOcrCur"${ocrBusy ? ' disabled' : ''}>OCR This Page</button>
            <button type="button" class="btn btn-sm" id="pdfOcrClr">Clear Layer</button>
          </div>
          <div class="small muted">Exporting embeds recognized lines as an invisible searchable text layer inside the PDF.</div>
        </div>
        <div class="pro-sec"><div class="pro-sec-head"><span>Extracted Text</span><button type="button" class="wb-link-btn" id="pdfOcrCopy">Copy</button></div>
          <textarea class="textarea" rows="8" id="pdfOcrTxt" style="font-size:11px">${esc(ocrText)}</textarea>
          <button type="button" class="btn btn-sm" id="pdfExtDigital">Extract Digital Text (All Pages)</button>
        </div>`;

      q<HTMLSelectElement>('#pdfOcrLang').onchange = (e) => { ocrLang = (e.target as HTMLSelectElement).value; };
      q('#pdfOcrClr').onclick = () => { ocrLines = []; ocrText = ''; ocrStatus = 'Cleared OCR layer.'; renderPanel(); };
      q('#pdfOcrCopy').onclick = async () => { try { await navigator.clipboard.writeText(ocrText); ctx.toast('Copied text'); } catch {} };
      q('#pdfExtDigital').onclick = async () => {
        try {
          ocrText = await extractPdfAllText(sources, pages);
          ocrStatus = `Extracted digital text from ${pages.length} page(s).`;
          renderPanel();
        } catch (err) {
          ctx.toast(`Extract error: ${err instanceof Error ? err.message : String(err)}`);
        }
      };
      q('#pdfOcrCur').onclick = async () => {
        const p = curPage(); if (!p || ocrBusy) return;
        ocrBusy = true; ocrStatus = 'Preparing page raster for OCR…'; renderPanel();
        try {
          const res = await ocrPdfPageCanvas(cv, p.id, ocrLang, (m) => { ocrStatus = m; const st = q('#pdfpPanelBody .muted'); if (st) st.textContent = m; });
          ocrLines = [...ocrLines.filter((l) => l.pageId !== p.id), ...res.lines];
          ocrText = res.text;
          ocrStatus = `OCR complete: ${res.lines.length} searchable lines added to Page ${curPageIdx + 1}.`;
          ctx.toast(`Added ${res.lines.length} searchable OCR lines!`);
        } catch (err) {
          ocrStatus = `OCR error: ${err instanceof Error ? err.message : String(err)}`;
          ctx.toast(ocrStatus);
        } finally {
          ocrBusy = false; renderPanel();
        }
      };
    } else if (tab === 'sec') {
      body.innerHTML = `
        <div class="pro-sec"><div class="pro-sec-head"><span>AES-256 Encrypt (QPDF WASM)</span><span class="pdfp-status-pill">ISO 32000-2</span></div>
          <label class="small">User Password (required to open)<input type="password" class="input" id="secUser" autocomplete="off" placeholder="Enter password…" style="padding:4px 6px;font-size:12px"></label>
          <label class="small">Owner Password (permissions)<input type="password" class="input" id="secOwner" autocomplete="off" placeholder="Optional separate owner password" style="padding:4px 6px;font-size:12px"></label>
          <div class="pro-grid-2">
            <label class="check-row small"><input type="checkbox" id="secPrint" checked>Allow Print</label>
            <label class="check-row small"><input type="checkbox" id="secCopy" checked>Allow Copy</label>
            <label class="check-row small"><input type="checkbox" id="secMod">Allow Modify</label>
            <label class="check-row small"><input type="checkbox" id="secAnn" checked>Allow Annotate</label>
          </div>
          <button type="button" class="btn btn-sm btn-yellow" id="secEncGo"${qpdfBusy ? ' disabled' : ''}>${qpdfBusy ? 'Running QPDF…' : '🔒 Encrypt & Download AES-256'}</button>
        </div>
        <div class="pro-sec"><div class="pro-sec-head"><span>Lossless Decrypt / Unlock</span></div>
          <label class="small">Authorized Password<input type="password" class="input" id="secUnlockPw" autocomplete="off" placeholder="Password for locked PDF" style="padding:4px 6px;font-size:12px"></label>
          <button type="button" class="btn btn-sm" id="secDecGo"${qpdfBusy ? ' disabled' : ''}>🔓 Unlock &amp; Open Current PDF</button>
          <div class="small muted">${esc(qpdfSecMsg || 'Uses real QPDF WASM (1.3 MB lazy) to handle RC4-40/128, AES-128 & AES-256 losslessly.')}</div>
        </div>`;

      q('#secEncGo').onclick = async () => {
        const userPass = q<HTMLInputElement>('#secUser').value;
        const ownerPass = q<HTMLInputElement>('#secOwner').value;
        if (!userPass && !ownerPass) return ctx.toast('Enter at least a User or Owner password');
        qpdfBusy = true; qpdfSecMsg = 'Exporting & encrypting with QPDF AES-256…'; renderPanel();
        try {
          const built = await buildExportPdfBytes({ sources, pages, annotations, formFields, ocrLines, meta, stamps, flattenForms });
          const enc = await qpdfEncrypt(built, {
            userPass,
            ownerPass: ownerPass || userPass,
            allowPrint: q<HTMLInputElement>('#secPrint').checked,
            allowExtract: q<HTMLInputElement>('#secCopy').checked,
            allowModify: q<HTMLInputElement>('#secMod').checked,
            allowAnnot: q<HTMLInputElement>('#secAnn').checked,
            keyBits: 256,
          });
          ctx.downloadBlob(new Blob([new Uint8Array(enc)], { type: 'application/pdf' }), 'protected-aes256.pdf');
          qpdfSecMsg = `Encrypted PDF saved (${ctx.fmtBytes(enc.byteLength)}, AES-256).`;
          ctx.toast('Downloaded AES-256 encrypted PDF!');
        } catch (err) {
          qpdfSecMsg = `Encrypt error: ${err instanceof Error ? err.message : String(err)}`;
          ctx.toast(qpdfSecMsg);
        } finally {
          qpdfBusy = false; renderPanel();
        }
      };
      q('#secDecGo').onclick = async () => {
        if (!sources[0]) return;
        const pw = q<HTMLInputElement>('#secUnlockPw').value;
        qpdfBusy = true; qpdfSecMsg = 'Decrypting PDF via QPDF WASM…'; renderPanel();
        try {
          const dec = await qpdfDecrypt(sources[0].bytes, pw);
          await loadPdfBytes(dec, `unlocked-${sources[0].name}`, true);
          qpdfSecMsg = `Unlocked successfully (${ctx.fmtBytes(dec.byteLength)}).`;
          ctx.toast('PDF unlocked losslessly!');
        } catch (err) {
          qpdfSecMsg = `Unlock failed: ${err instanceof Error ? err.message : String(err)}`;
          ctx.toast(qpdfSecMsg);
        } finally {
          qpdfBusy = false; renderPanel();
        }
      };
    } else if (tab === 'opt') {
      body.innerHTML = `
        <div class="pro-sec"><div class="pro-sec-head"><span>Structural Optimizer (QPDF WASM)</span></div>
          <label class="check-row small"><input type="checkbox" id="optLin" checked>Linearize (Fast Web View)</label>
          <label class="check-row small"><input type="checkbox" id="optComp" checked>Recompress Flate Streams (Lvl 9)</label>
          <label class="check-row small"><input type="checkbox" id="optObj" checked>Generate Compressed Object Streams</label>
          <div class="pro-grid-2">
            <button type="button" class="btn btn-sm btn-yellow" id="optRun"${qpdfBusy ? ' disabled' : ''}>Optimize &amp; Download</button>
            <button type="button" class="btn btn-sm" id="optRepair"${qpdfBusy ? ' disabled' : ''}>Repair XRef</button>
          </div>
          ${qpdfOptMsg ? `<div class="small" style="color:#0369a1;word-break:break-word">${esc(qpdfOptMsg)}</div>` : ''}
        </div>
        <div class="pro-sec"><div class="pro-sec-head"><span>Integrity Check (qpdf --check)</span></div>
          <button type="button" class="btn btn-sm" id="optCheck"${qpdfBusy ? ' disabled' : ''}>Run Structural Check</button>
          ${qpdfCheckRes ? `<div style="display:flex;gap:4px;flex-wrap:wrap;margin:4px 0">
            <span class="pdfp-status-pill${qpdfCheckRes.ok ? '' : ' warn'}">${qpdfCheckRes.ok ? 'Valid' : 'Warnings'}</span>
            <span class="pdfp-status-pill">PDF ${esc(qpdfCheckRes.pdfVersion)}</span>
            <span class="pdfp-status-pill${qpdfCheckRes.encrypted ? ' warn' : ''}">${qpdfCheckRes.encrypted ? 'Encrypted' : 'Unencrypted'}</span>
            <span class="pdfp-status-pill">${qpdfCheckRes.linearized ? 'Linearized' : 'Standard'}</span>
          </div><div class="pdfp-diag-box">${esc(qpdfCheckRes.output)}</div>` : '<div class="small muted">Inspect PDF version, encryption flags, linearization &amp; xref integrity.</div>'}
        </div>`;

      q('#optRun').onclick = async () => {
        qpdfBusy = true; qpdfOptMsg = 'Building & optimizing PDF via QPDF WASM…'; renderPanel();
        try {
          const built = await buildExportPdfBytes({ sources, pages, annotations, formFields, ocrLines, meta, stamps, flattenForms });
          const opt = await qpdfOptimize(built, {
            linearize: q<HTMLInputElement>('#optLin').checked,
            recompressStreams: q<HTMLInputElement>('#optComp').checked,
            objectStreams: q<HTMLInputElement>('#optObj').checked,
          });
          const pct = Math.round((1 - opt.byteLength / Math.max(1, built.byteLength)) * 100);
          qpdfOptMsg = `${ctx.fmtBytes(built.byteLength)} → ${ctx.fmtBytes(opt.byteLength)} (${pct >= 0 ? `−${pct}` : `+${Math.abs(pct)}`}%).`;
          ctx.downloadBlob(new Blob([new Uint8Array(opt)], { type: 'application/pdf' }), 'optimized-linearized.pdf');
          ctx.toast(`Optimized PDF (${qpdfOptMsg})`);
        } catch (err) {
          qpdfOptMsg = `Optimize error: ${err instanceof Error ? err.message : String(err)}`;
          ctx.toast(qpdfOptMsg);
        } finally {
          qpdfBusy = false; renderPanel();
        }
      };
      q('#optRepair').onclick = async () => {
        if (!sources[0]) return;
        qpdfBusy = true; qpdfOptMsg = 'Repairing xref/objects…'; renderPanel();
        try {
          const rep = await qpdfRepair(sources[0].bytes);
          await loadPdfBytes(rep.bytes, `repaired-${sources[0].name}`, true);
          qpdfOptMsg = `Repaired (${ctx.fmtBytes(rep.bytes.byteLength)}).`;
          ctx.toast('Repaired PDF structure!');
        } catch (err) {
          qpdfOptMsg = `Repair error: ${err instanceof Error ? err.message : String(err)}`;
          ctx.toast(qpdfOptMsg);
        } finally {
          qpdfBusy = false; renderPanel();
        }
      };
      q('#optCheck').onclick = async () => {
        if (!sources[0]) return;
        qpdfBusy = true; renderPanel();
        try {
          qpdfCheckRes = await qpdfCheck(sources[0].bytes);
        } catch (err) {
          qpdfOptMsg = `Check error: ${err instanceof Error ? err.message : String(err)}`;
        } finally {
          qpdfBusy = false; renderPanel();
        }
      };
    } else {
      body.innerHTML = `
        <div class="pro-sec"><div class="pro-sec-head"><span>Document Metadata</span></div>
          <label class="check-row small"><input type="checkbox" id="mtScrub"${meta.scrubMeta ? ' checked' : ''}>Scrub all metadata on export</label>
          <label class="small">Title<input class="input" id="mtTitle" value="${esc(meta.title)}" style="padding:4px 6px;font-size:12px"></label>
          <label class="small">Author<input class="input" id="mtAuth" value="${esc(meta.author)}" style="padding:4px 6px;font-size:12px"></label>
          <label class="small">Subject<input class="input" id="mtSubj" value="${esc(meta.subject)}" style="padding:4px 6px;font-size:12px"></label>
          <label class="small">Keywords<input class="input" id="mtKw" value="${esc(meta.keywords)}" placeholder="comma, separated" style="padding:4px 6px;font-size:12px"></label>
        </div>
        <div class="pro-sec"><div class="pro-sec-head"><span>Export Assets</span></div>
          <div class="pro-grid-2">
            <button type="button" class="btn btn-sm" id="infZipPng">Pages → PNG ZIP</button>
            <button type="button" class="btn btn-sm" id="infZipJpg">Pages → JPG ZIP</button>
          </div>
          <button type="button" class="btn btn-sm" id="infExpTxt">Export Text / Markdown</button>
        </div>`;
      q<HTMLInputElement>('#mtScrub').onchange = (e) => { meta.scrubMeta = (e.target as HTMLInputElement).checked; };
      q<HTMLInputElement>('#mtTitle').oninput = (e) => { meta.title = (e.target as HTMLInputElement).value; };
      q<HTMLInputElement>('#mtAuth').oninput = (e) => { meta.author = (e.target as HTMLInputElement).value; };
      q<HTMLInputElement>('#mtSubj').oninput = (e) => { meta.subject = (e.target as HTMLInputElement).value; };
      q<HTMLInputElement>('#mtKw').oninput = (e) => { meta.keywords = (e.target as HTMLInputElement).value; };
      const doZip = async (fmt: 'png' | 'jpeg') => {
        ctx.toast(`Rendering ${pages.length} page(s) to ${fmt.toUpperCase()} ZIP…`);
        const blob = await exportPdfPagesAsZip(sources, pages, 1.5, fmt);
        ctx.downloadBlob(blob, `pdf-pages-${fmt}.zip`);
        ctx.toast('Downloaded page ZIP!');
      };
      q('#infZipPng').onclick = () => void doZip('png');
      q('#infZipJpg').onclick = () => void doZip('jpeg');
      q('#infExpTxt').onclick = async () => {
        const md = await extractPdfAllText(sources, pages);
        ctx.downloadText(md, 'extracted-pdf-text.md', 'text/markdown');
      };
    }
  };

  // Overlay pointer interactions
  const normPt = (e: PointerEvent) => {
    const r = ov.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width))),
      y: Math.max(0, Math.min(1, (e.clientY - r.top) / Math.max(1, r.height))),
    };
  };

  ov.onpointerdown = (e) => {
    const p = curPage(); if (!p) return;
    if (tool === 'select') { selAnnId = null; selFormId = null; renderOverlay(); renderPanel(); return; }
    const pt = normPt(e);
    if (tool === 'text') {
      pushUndo();
      const ann: PdfAnnotation = { id: puid('a'), pageId: p.id, kind: 'text', x: pt.x, y: pt.y, w: 0.25, h: 0.05, text: 'New Note', color: drawColor, size: 15 };
      annotations.push(ann); selAnnId = ann.id; setTool('select'); renderOverlay(); renderPanel();
      return;
    }
    if (tool === 'sign') {
      if (!signatureDataUrl) { openSignModal(); return; }
      pushUndo();
      const ann: PdfAnnotation = { id: puid('a'), pageId: p.id, kind: 'sign', x: Math.max(0, pt.x - 0.12), y: Math.max(0, pt.y - 0.04), w: 0.24, h: 0.08, color: '#000', dataUrl: signatureDataUrl };
      annotations.push(ann); selAnnId = ann.id; setTool('select'); renderOverlay(); renderPanel();
      return;
    }
    if (tool === 'form-check') {
      pushUndo();
      const f: PdfFormField = { id: puid('f'), pageId: p.id, kind: 'checkbox', name: `check_${formFields.length + 1}`, x: pt.x, y: pt.y, w: 0.032, h: 0.022, defaultVal: 'false', options: [], required: false };
      formFields.push(f); selFormId = f.id; tab = 'forms'; setTool('select'); renderOverlay(); renderPanel();
      return;
    }
    if (tool === 'ink') {
      drag = { kind: 'ink', points: [pt] };
      ov.setPointerCapture(e.pointerId);
      return;
    }
    drag = { kind: 'box', startX: pt.x, startY: pt.y, curX: pt.x, curY: pt.y };
    ov.setPointerCapture(e.pointerId);
  };

  ov.onpointermove = (e) => {
    if (!drag) return;
    const pt = normPt(e);
    if (drag.kind === 'ink') { drag.points.push(pt); renderOverlay(); }
    else { drag.curX = pt.x; drag.curY = pt.y; renderOverlay(); }
  };

  ov.onpointerup = () => {
    const p = curPage();
    if (!drag || !p) { drag = null; return; }
    const d = drag; drag = null;
    if (d.kind === 'ink' && d.points.length > 2) {
      pushUndo();
      annotations.push({ id: puid('a'), pageId: p.id, kind: 'ink', x: 0, y: 0, w: 1, h: 1, color: drawColor, lineWidth: 2, points: d.points });
      renderOverlay();
      return;
    }
    if (d.kind === 'box') {
      const x = Math.min(d.startX, d.curX), y = Math.min(d.startY, d.curY);
      const w = Math.max(0.02, Math.abs(d.curX - d.startX));
      const h = Math.max(0.015, Math.abs(d.curY - d.startY));
      if (tool === 'form-text' || tool === 'form-select') {
        pushUndo();
        const f: PdfFormField = {
          id: puid('f'), pageId: p.id,
          kind: tool === 'form-select' ? 'dropdown' : 'text',
          name: `${tool === 'form-select' ? 'dropdown' : 'field'}_${formFields.length + 1}`,
          x, y, w: Math.max(0.16, w), h: Math.max(0.028, h),
          defaultVal: '', options: ['Option A', 'Option B', 'Option C'], required: false,
        };
        formFields.push(f); selFormId = f.id; tab = 'forms'; setTool('select'); renderOverlay(); renderPanel();
      } else if (tool === 'highlight' || tool === 'redact' || tool === 'rect') {
        pushUndo();
        const ann: PdfAnnotation = {
          id: puid('a'), pageId: p.id, kind: tool, x, y, w, h,
          color: tool === 'highlight' ? hlColor : tool === 'redact' ? '#000000' : drawColor,
          opacity: tool === 'highlight' ? 0.35 : 1,
          lineWidth: 2,
        };
        annotations.push(ann); selAnnId = ann.id; renderOverlay(); renderPanel();
      }
    }
  };

  const loadPdfBytes = async (bytes: Uint8Array, name: string, replaceAll: boolean, password?: string) => {
    try {
      const jsDoc = await openPdfJsDoc(bytes, password);
      const srcIdx = replaceAll ? 0 : sources.length;
      if (replaceAll) {
        sources = [{ name, bytes, jsDoc }];
        pages = []; annotations = []; formFields = []; ocrLines = []; selAnnId = null; selFormId = null; curPageIdx = 0; qpdfCheckRes = null; undoStack = []; redoStack = [];
      } else {
        sources.push({ name, bytes, jsDoc });
      }
      for (let i = 1; i <= jsDoc.numPages; i++) {
        const pg = await jsDoc.getPage(i);
        const vp = pg.getViewport({ scale: 1 });
        pages.push({ id: puid('pg'), sourceIdx: srcIdx, srcPageIdx: i - 1, rotate: 0, widthPt: vp.width, heightPt: vp.height });
      }
      q('#pdfpEncPill').innerHTML = password ? '<span class="pdfp-status-pill warn">Unlocked</span>' : '';
      renderThumbs(); fitZoom(); renderPanel(); syncUndo();
      ctx.toast(`${replaceAll ? 'Opened' : 'Merged'} ${name} (${jsDoc.numPages} page(s))`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (/password/i.test(msg)) {
        tab = 'sec'; qpdfSecMsg = 'This PDF is password-protected. Enter the password below and click Unlock.';
        sources = [{ name, bytes, jsDoc: null }];
        renderPanel();
        ctx.toast('PDF is encrypted — unlock in Sec tab');
      } else {
        ctx.toast(`PDF load error: ${msg}`);
      }
    }
  };

  // Topbar / subbar wiring
  box.querySelectorAll<HTMLButtonElement>('[data-ptool]').forEach((b) => { b.onclick = () => setTool(b.dataset.ptool as PdfToolId); });
  box.querySelectorAll<HTMLButtonElement>('.pro-ptab').forEach((b) => { b.onclick = () => { tab = b.dataset.tab as PdfTabId; renderPanel(); }; });
  q<HTMLInputElement>('#pdfpCol').oninput = (e) => { drawColor = (e.target as HTMLInputElement).value; };
  q<HTMLInputElement>('#pdfpHl').oninput = (e) => { hlColor = (e.target as HTMLInputElement).value; };
  q<HTMLInputElement>('#pdfpOpen').onchange = async (e) => {
    const f = (e.target as HTMLInputElement).files?.[0]; if (!f) return;
    await loadPdfBytes(new Uint8Array(await f.arrayBuffer()), f.name, true);
    (e.target as HTMLInputElement).value = '';
  };
  q<HTMLInputElement>('#pdfpMerge').onchange = async (e) => {
    const f = (e.target as HTMLInputElement).files?.[0]; if (!f) return;
    await loadPdfBytes(new Uint8Array(await f.arrayBuffer()), f.name, false);
    (e.target as HTMLInputElement).value = '';
  };
  q('#pdfpSample').onclick = async () => {
    const bytes = await createSamplePdfBytes();
    await loadPdfBytes(bytes, 'sample-pro-v5.pdf', true);
  };
  q('#pdfpAddBlank').onclick = () => {
    pushUndo();
    const blank: PdfPageRef = { id: puid('pg'), sourceIdx: -1, srcPageIdx: -1, rotate: 0, widthPt: 595, heightPt: 842, isBlank: true };
    pages.splice(curPageIdx + 1, 0, blank);
    curPageIdx++;
    renderThumbs(); void renderPage();
  };
  q('#pdfpUndo').onclick = () => { if (!undoStack.length) return; redoStack.push(snapshot()); applySnapshot(undoStack.pop()!); };
  q('#pdfpRedo').onclick = () => { if (!redoStack.length) return; undoStack.push(snapshot()); applySnapshot(redoStack.pop()!); };
  q('#pdfpPrev').onclick = () => { if (curPageIdx > 0) { curPageIdx--; renderThumbs(); void renderPage(); renderPanel(); } };
  q('#pdfpNext').onclick = () => { if (curPageIdx < pages.length - 1) { curPageIdx++; renderThumbs(); void renderPage(); renderPanel(); } };
  q('#pdfpZm').onclick = () => { zoom = Math.max(0.35, zoom * 0.85); void renderPage(); };
  q('#pdfpZp').onclick = () => { zoom = Math.min(3, zoom * 1.18); void renderPage(); };
  q('#pdfpZv').onclick = () => { zoom = 1; void renderPage(); };
  q('#pdfpFit').onclick = fitZoom;

  q('#pdfpExport').onclick = async () => {
    try {
      ctx.toast('Building PDF…');
      const built = await buildExportPdfBytes({ sources, pages, annotations, formFields, ocrLines, meta, stamps, flattenForms });
      ctx.downloadBlob(new Blob([new Uint8Array(built)], { type: 'application/pdf' }), 'ismart-pdf-studio-pro.pdf');
      ctx.toast(`Exported PDF (${ctx.fmtBytes(built.byteLength)})!`);
    } catch (err) {
      ctx.toast(`Export error: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  if (ctx.droppedFile) {
    void ctx.droppedFile.arrayBuffer().then((buf) => loadPdfBytes(new Uint8Array(buf), ctx.droppedFile!.name, true));
  } else {
    void createSamplePdfBytes().then((bytes) => loadPdfBytes(bytes, 'sample-pro-v5.pdf', true));
  }
}
