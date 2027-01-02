import {
  PdfAnnotation,
  PdfFormField,
  PdfMetaState,
  PdfOcrOverlayLine,
  PdfPageRef,
  PdfStampConfig,
  hexToRgb01,
} from './types';

function ensurePdfJsWorker(): void {
  if (window.pdfjsLib?.GlobalWorkerOptions && !window.pdfjsLib.GlobalWorkerOptions.workerSrc) {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = './vendor/pdf.worker.min.js';
  }
}

export async function openPdfJsDoc(bytes: Uint8Array, password?: string) {
  if (!window.pdfjsLib) throw new Error('pdf.js vendor script is not loaded.');
  ensurePdfJsWorker();
  const params: Record<string, unknown> = { data: bytes.slice(0) };
  if (password) params.password = password;
  return await window.pdfjsLib.getDocument(params).promise;
}

/** Generate a crisp 2-page sample PDF so PDF Studio Pro opens with an interactive document. */
export async function createSamplePdfBytes(): Promise<Uint8Array> {
  const { PDFDocument, StandardFonts, rgb } = window.PDFLib;
  const doc = await PDFDocument.create();
  const helv = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  // Page 1: Executive Brief
  const p1 = doc.addPage([595, 842]);
  p1.drawRectangle({ x: 0, y: 726, width: 595, height: 116, color: rgb(0.11, 0.14, 0.24) });
  p1.drawText('iSmartUtilityKit Pro v5', { x: 44, y: 786, size: 26, font: bold, color: rgb(0.98, 0.85, 0.35) });
  p1.drawText('PDF Studio Pro — Interactive Sample Document', { x: 44, y: 758, size: 13, font: helv, color: rgb(0.9, 0.93, 0.98) });

  p1.drawText('1. Overview', { x: 44, y: 678, size: 16, font: bold, color: rgb(0.1, 0.12, 0.18) });
  p1.drawText('Use this sample PDF to test editing, true 2x DPI redaction, interactive AcroForm', { x: 44, y: 652, size: 11, font: helv, color: rgb(0.22, 0.25, 0.32) });
  p1.drawText('fields, Tesseract OCR searchable PDF layers, and QPDF WASM AES-256 encryption.', { x: 44, y: 635, size: 11, font: helv, color: rgb(0.22, 0.25, 0.32) });

  // Sample summary box
  p1.drawRectangle({ x: 44, y: 515, width: 507, height: 92, color: rgb(0.95, 0.96, 0.99), borderColor: rgb(0.75, 0.8, 0.9), borderWidth: 1 });
  p1.drawText('Confidential Reference Block (Try Redact Tool Here)', { x: 60, y: 582, size: 12, font: bold, color: rgb(0.18, 0.22, 0.35) });
  p1.drawText('Account ID:   ISK-2027-00492-PRO', { x: 60, y: 558, size: 11, font: helv, color: rgb(0.2, 0.2, 0.25) });
  p1.drawText('Tax Ref / PAN: ABCDE1234F  |  Billing Region: IN-WEST', { x: 60, y: 538, size: 11, font: helv, color: rgb(0.2, 0.2, 0.25) });

  // Key table
  p1.drawText('2. Engine Capabilities', { x: 44, y: 472, size: 16, font: bold, color: rgb(0.1, 0.12, 0.18) });
  const rows = [
    ['True Encryption', 'QPDF WASM — ISO 32000-2 AES-256 & Permissions'],
    ['Optimizer', 'Fast Web View Linearization + Object Streams'],
    ['Forms', 'Fillable AcroForm Text, Checkbox & Dropdown Fields'],
    ['Searchable OCR', 'Tesseract.js v7 Multi-Language Invisible Text Layer'],
    ['Redaction', 'Irreversible 2x DPI Raster Burn-In (Scrubs Text)'],
  ];
  let ry = 442;
  for (const [k, v] of rows) {
    p1.drawRectangle({ x: 44, y: ry - 6, width: 507, height: 24, color: rgb(0.98, 0.98, 0.99), borderColor: rgb(0.86, 0.88, 0.92), borderWidth: 0.5 });
    p1.drawText(k, { x: 56, y: ry + 2, size: 10.5, font: bold, color: rgb(0.14, 0.18, 0.3) });
    p1.drawText(v, { x: 185, y: ry + 2, size: 10.5, font: helv, color: rgb(0.24, 0.28, 0.35) });
    ry -= 26;
  }

  p1.drawText('Signature: _______________________________', { x: 44, y: 120, size: 12, font: helv, color: rgb(0.25, 0.28, 0.34) });
  p1.drawText('Date:      2027-01-02', { x: 360, y: 120, size: 12, font: helv, color: rgb(0.25, 0.28, 0.34) });

  // Page 2: Form & Notes
  const p2 = doc.addPage([595, 842]);
  p2.drawText('Approval & Sign-Off Sheet (Page 2)', { x: 44, y: 782, size: 20, font: bold, color: rgb(0.1, 0.14, 0.25) });
  p2.drawLine({ start: { x: 44, y: 768 }, end: { x: 551, y: 768 }, thickness: 1.5, color: rgb(0.25, 0.36, 0.85) });
  p2.drawText('Switch to the Forms tab to place real fillable AcroForm inputs below:', { x: 44, y: 736, size: 11, font: helv, color: rgb(0.3, 0.34, 0.42) });

  p2.drawText('Reviewer Name:', { x: 44, y: 690, size: 11.5, font: bold, color: rgb(0.12, 0.14, 0.2) });
  p2.drawRectangle({ x: 160, y: 682, width: 320, height: 24, borderColor: rgb(0.65, 0.7, 0.78), borderWidth: 1 });
  p2.drawText('Department:', { x: 44, y: 648, size: 11.5, font: bold, color: rgb(0.12, 0.14, 0.2) });
  p2.drawRectangle({ x: 160, y: 640, width: 320, height: 24, borderColor: rgb(0.65, 0.7, 0.78), borderWidth: 1 });
  p2.drawText('Approved for Release:', { x: 44, y: 604, size: 11.5, font: bold, color: rgb(0.12, 0.14, 0.2) });
  p2.drawRectangle({ x: 195, y: 600, width: 16, height: 16, borderColor: rgb(0.3, 0.35, 0.45), borderWidth: 1 });

  doc.setTitle('PDF Studio Pro v5 Sample');
  doc.setAuthor('iSmartUtilityKit Pro');
  doc.setSubject('Interactive Editing, Forms, OCR & QPDF AES-256 Demo');
  return new Uint8Array(await doc.save());
}

export interface PdfExportPayload {
  sources: { bytes: Uint8Array; jsDoc: unknown }[];
  pages: PdfPageRef[];
  annotations: PdfAnnotation[];
  formFields: PdfFormField[];
  ocrLines: PdfOcrOverlayLine[];
  meta: PdfMetaState;
  stamps: PdfStampConfig;
  flattenForms: boolean;
}

async function renderPageWithRedactionsPng(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  jsDoc: any,
  srcPageIdx: number,
  rotDeg: number,
  redacts: PdfAnnotation[],
): Promise<Uint8Array> {
  const page = await jsDoc.getPage(srcPageIdx + 1);
  const vp = page.getViewport({ scale: 2.0, rotation: (page.rotate + rotDeg) % 360 });
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(vp.width));
  cv.height = Math.max(1, Math.round(vp.height));
  const g = cv.getContext('2d')!;
  await page.render({ canvasContext: g, viewport: vp }).promise;
  // Burn irreversible solid black rectangles onto raster pixels
  for (const r of redacts) {
    g.fillStyle = r.color || '#000000';
    g.fillRect(r.x * cv.width, r.y * cv.height, Math.max(2, r.w * cv.width), Math.max(2, r.h * cv.height));
  }
  const blob = await new Promise<Blob>((resolve, reject) =>
    cv.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG bake failed'))), 'image/png'),
  );
  return new Uint8Array(await blob.arrayBuffer());
}

/** Build the final PDF via pdf-lib with true 2× DPI redactions, annotations, AcroForms, OCR layer, stamps & metadata. */
export async function buildExportPdfBytes(payload: PdfExportPayload): Promise<Uint8Array> {
  const { PDFDocument, StandardFonts, rgb, degrees } = window.PDFLib;
  const outDoc = await PDFDocument.create();
  const helv = await outDoc.embedFont(StandardFonts.Helvetica);
  const bold = await outDoc.embedFont(StandardFonts.HelveticaBold);

  // Cache loaded pdf-lib source docs
  const loadedSrcs = new Map<number, ReturnType<typeof PDFDocument.load> extends Promise<infer T> ? T : never>();
  for (const p of payload.pages) {
    if (!p.isBlank && p.sourceIdx >= 0 && !loadedSrcs.has(p.sourceIdx)) {
      const src = payload.sources[p.sourceIdx];
      if (src) {
        loadedSrcs.set(p.sourceIdx, await PDFDocument.load(src.bytes, { ignoreEncryption: true }));
      }
    }
  }

  const form = payload.formFields.length ? outDoc.getForm() : null;

  for (let i = 0; i < payload.pages.length; i++) {
    const pRef = payload.pages[i];
    const pageRedacts = payload.annotations.filter((a) => a.pageId === pRef.id && a.kind === 'redact');
    const pageAnns = payload.annotations.filter((a) => a.pageId === pRef.id && a.kind !== 'redact');
    const pageForms = payload.formFields.filter((f) => f.pageId === pRef.id);
    const pageOcr = payload.ocrLines.filter((ln) => ln.pageId === pRef.id);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let page: any;
    if (pRef.isBlank || pRef.sourceIdx < 0) {
      page = outDoc.addPage([pRef.widthPt || 595, pRef.heightPt || 842]);
    } else if (pageRedacts.length > 0 && payload.sources[pRef.sourceIdx]?.jsDoc) {
      // Irreversible 2× DPI raster bake so redacted text/images are permanently scrubbed
      const pngBytes = await renderPageWithRedactionsPng(
        payload.sources[pRef.sourceIdx].jsDoc,
        pRef.srcPageIdx,
        pRef.rotate,
        pageRedacts,
      );
      const emb = await outDoc.embedPng(pngBytes);
      const swapped = pRef.rotate % 180 !== 0;
      const pw = swapped ? pRef.heightPt : pRef.widthPt;
      const ph = swapped ? pRef.widthPt : pRef.heightPt;
      page = outDoc.addPage([pw || 595, ph || 842]);
      page.drawImage(emb, { x: 0, y: 0, width: page.getWidth(), height: page.getHeight() });
    } else {
      const srcLib = loadedSrcs.get(pRef.sourceIdx);
      const [copied] = await outDoc.copyPages(srcLib, [pRef.srcPageIdx]);
      if (pRef.rotate) {
        const curRot = copied.getRotation().angle || 0;
        copied.setRotation(degrees((curRot + pRef.rotate) % 360));
      }
      page = outDoc.addPage(copied);
    }

    const pw = page.getWidth();
    const ph = page.getHeight();

    // Invisible searchable OCR layer (opacity 0 text so PDF viewers allow select/copy/Ctrl+F)
    for (const ln of pageOcr) {
      const x = ln.x * pw;
      const h = Math.max(8, ln.h * ph);
      const y = ph - (ln.y + ln.h) * ph;
      const safe = ln.text.replace(/[^\x20-\x7E]/g, ' ').trim();
      if (!safe) continue;
      try {
        page.drawText(safe, { x, y, size: Math.max(6, Math.min(48, h * 0.85)), font: helv, color: rgb(0, 0, 0), opacity: 0.005 });
      } catch {
        // Skip unsupported glyphs gracefully
      }
    }

    // Standard annotations
    for (const a of pageAnns) {
      const [cr, cg, cb] = hexToRgb01(a.color || '#111827');
      const ax = a.x * pw;
      const aw = a.w * pw;
      const ah = a.h * ph;
      const ayTop = a.y * ph;
      const ay = ph - ayTop - ah;

      if (a.kind === 'highlight') {
        page.drawRectangle({ x: ax, y: ay, width: Math.max(4, aw), height: Math.max(4, ah), color: rgb(cr, cg, cb), opacity: a.opacity ?? 0.35 });
      } else if (a.kind === 'rect') {
        page.drawRectangle({ x: ax, y: ay, width: Math.max(4, aw), height: Math.max(4, ah), borderColor: rgb(cr, cg, cb), borderWidth: a.lineWidth || 2 });
      } else if (a.kind === 'text' && a.text) {
        const fs = a.size || 14;
        const safe = a.text.replace(/[^\x20-\x7E\n]/g, ' ');
        safe.split('\n').forEach((line, li) => {
          page.drawText(line, { x: ax, y: ph - ayTop - fs - li * fs * 1.2, size: fs, font: bold, color: rgb(cr, cg, cb) });
        });
      } else if (a.kind === 'ink' && a.points && a.points.length > 1) {
        for (let k = 1; k < a.points.length; k++) {
          const p0 = a.points[k - 1];
          const p1 = a.points[k];
          page.drawLine({
            start: { x: p0.x * pw, y: ph - p0.y * ph },
            end: { x: p1.x * pw, y: ph - p1.y * ph },
            thickness: a.lineWidth || 2,
            color: rgb(cr, cg, cb),
          });
        }
      } else if (a.kind === 'sign' && a.dataUrl) {
        const b64 = a.dataUrl.split(',')[1];
        if (b64) {
          const bin = atob(b64);
          const arr = new Uint8Array(bin.length);
          for (let j = 0; j < bin.length; j++) arr[j] = bin.charCodeAt(j);
          const sigImg = await outDoc.embedPng(arr);
          page.drawImage(sigImg, { x: ax, y: ay, width: Math.max(30, aw), height: Math.max(16, ah) });
        }
      }
    }

    // Header / Footer / Bates Numbering / Watermark
    const st = payload.stamps;
    if (st.headerOn && st.headerText.trim()) {
      page.drawText(st.headerText.replace(/[^\x20-\x7E]/g, ' '), { x: 28, y: ph - 22, size: 9, font: helv, color: rgb(0.35, 0.38, 0.45) });
    }
    if (st.footerPageNums) {
      const lbl = `Page ${i + 1} of ${payload.pages.length}`;
      page.drawText(lbl, { x: pw / 2 - 26, y: 14, size: 9, font: helv, color: rgb(0.35, 0.38, 0.45) });
    }
    if (st.batesPrefix.trim()) {
      const bates = `${st.batesPrefix}${String(st.batesStart + i).padStart(5, '0')}`;
      page.drawText(bates, { x: pw - 110, y: 14, size: 9, font: bold, color: rgb(0.2, 0.25, 0.4) });
    }
    if (st.watermarkText.trim()) {
      const wmSafe = st.watermarkText.replace(/[^\x20-\x7E]/g, ' ');
      page.drawText(wmSafe, {
        x: pw * 0.16,
        y: ph * 0.36,
        size: Math.max(24, Math.round(Math.min(pw, ph) / 11)),
        font: bold,
        color: rgb(0.55, 0.58, 0.65),
        opacity: st.watermarkOpacity || 0.22,
        rotate: degrees(38),
      });
    }

    // True interactive AcroForm fields
    if (form && pageForms.length) {
      for (const ff of pageForms) {
        const fx = ff.x * pw;
        const fw = Math.max(14, ff.w * pw);
        const fh = Math.max(14, ff.h * ph);
        const fy = ph - ff.y * ph - fh;
        const uniqueName = `${ff.name.replace(/\s+/g, '_')}_${ff.id.slice(-4)}`;
        try {
          if (ff.kind === 'text') {
            const tf = form.createTextField(uniqueName);
            if (ff.defaultVal) tf.setText(ff.defaultVal);
            tf.addToPage(page, { x: fx, y: fy, width: fw, height: fh });
          } else if (ff.kind === 'checkbox') {
            const cb = form.createCheckBox(uniqueName);
            if (ff.defaultVal === 'true' || ff.defaultVal === 'yes') cb.check();
            cb.addToPage(page, { x: fx, y: fy, width: Math.min(fw, 22), height: Math.min(fh, 22) });
          } else if (ff.kind === 'dropdown') {
            const dd = form.createDropdown(uniqueName);
            const opts = ff.options.length ? ff.options : ['Option A', 'Option B'];
            dd.addOptions(opts);
            dd.select(opts[0]);
            dd.addToPage(page, { x: fx, y: fy, width: fw, height: fh });
          }
        } catch {
          // Avoid duplicate name failure crashing entire export
        }
      }
    }
  }

  if (form && payload.flattenForms) {
    try { form.flatten(); } catch {}
  }

  if (payload.meta.scrubMeta) {
    outDoc.setTitle('');
    outDoc.setAuthor('');
    outDoc.setSubject('');
    outDoc.setKeywords([]);
    outDoc.setCreator('');
    outDoc.setProducer('');
  } else {
    if (payload.meta.title) outDoc.setTitle(payload.meta.title);
    if (payload.meta.author) outDoc.setAuthor(payload.meta.author);
    if (payload.meta.subject) outDoc.setSubject(payload.meta.subject);
    if (payload.meta.keywords) outDoc.setKeywords(payload.meta.keywords.split(',').map((s) => s.trim()).filter(Boolean));
  }

  return new Uint8Array(await outDoc.save());
}

/** Rasterize every active page into PNG/JPEG inside a single ZIP archive. */
export async function exportPdfPagesAsZip(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  sources: { jsDoc: any }[],
  pages: PdfPageRef[],
  scale: number,
  fmt: 'png' | 'jpeg',
  onProgress?: (done: number, total: number) => void,
): Promise<Blob> {
  if (!window.JSZip) throw new Error('JSZip vendor library unavailable.');
  const zip = new window.JSZip();
  for (let i = 0; i < pages.length; i++) {
    const p = pages[i];
    const cv = document.createElement('canvas');
    if (p.isBlank || p.sourceIdx < 0) {
      cv.width = Math.round(p.widthPt * scale);
      cv.height = Math.round(p.heightPt * scale);
      const g = cv.getContext('2d')!;
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, cv.width, cv.height);
    } else {
      const page = await sources[p.sourceIdx].jsDoc.getPage(p.srcPageIdx + 1);
      const vp = page.getViewport({ scale, rotation: (page.rotate + p.rotate) % 360 });
      cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
      await page.render({ canvasContext: cv.getContext('2d')!, viewport: vp }).promise;
    }
    const bl = await new Promise<Blob | null>((r) => cv.toBlob(r, fmt === 'jpeg' ? 'image/jpeg' : 'image/png', 0.9));
    if (bl) zip.file(`page-${String(i + 1).padStart(3, '0')}.${fmt === 'jpeg' ? 'jpg' : 'png'}`, bl);
    onProgress?.(i + 1, pages.length);
  }
  return await zip.generateAsync({ type: 'blob' });
}

/** Extract selectable text from all pages using pdf.js. */
export async function extractPdfAllText(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  sources: { jsDoc: any }[],
  pages: PdfPageRef[],
): Promise<string> {
  const chunks: string[] = [];
  for (let i = 0; i < pages.length; i++) {
    const p = pages[i];
    if (p.isBlank || p.sourceIdx < 0) {
      chunks.push(`## Page ${i + 1}\n\n(Blank page)`);
      continue;
    }
    const page = await sources[p.sourceIdx].jsDoc.getPage(p.srcPageIdx + 1);
    const tc = await page.getTextContent();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const txt = (tc.items || []).map((it: any) => it.str || '').join(' ').replace(/\s+/g, ' ').trim();
    chunks.push(`## Page ${i + 1}\n\n${txt || '(No embedded digital text — try OCR tab)'}`);
  }
  return chunks.join('\n\n---\n\n');
}

/** Run lazy-loaded Tesseract.js v7 OCR on a rendered PDF page canvas. */
export async function ocrPdfPageCanvas(
  canvas: HTMLCanvasElement,
  pageId: string,
  lang = 'eng',
  onProgress?: (msg: string) => void,
): Promise<{ text: string; lines: PdfOcrOverlayLine[] }> {
  onProgress?.(`Loading Tesseract OCR (${lang})…`);
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker(lang, 1, {
    logger: (m: { status?: string; progress?: number }) => {
      if (onProgress && m.status) {
        onProgress(`${m.status}${typeof m.progress === 'number' ? ` ${Math.round(m.progress * 100)}%` : ''}`);
      }
    },
  });
  try {
    const res = await worker.recognize(canvas);
    const data = res.data as {
      text: string;
      lines?: { text: string; bbox: { x0: number; y0: number; x1: number; y1: number } }[];
    };
    const w = Math.max(1, canvas.width);
    const h = Math.max(1, canvas.height);
    const lines: PdfOcrOverlayLine[] = (data.lines || [])
      .filter((ln) => ln.text && ln.text.trim())
      .map((ln) => ({
        pageId,
        text: ln.text.trim(),
        x: ln.bbox.x0 / w,
        y: ln.bbox.y0 / h,
        w: (ln.bbox.x1 - ln.bbox.x0) / w,
        h: (ln.bbox.y1 - ln.bbox.y0) / h,
      }));
    return { text: data.text.trim(), lines };
  } finally {
    await worker.terminate();
  }
}
