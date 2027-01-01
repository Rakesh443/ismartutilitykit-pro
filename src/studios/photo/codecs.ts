import { BlendMode, Layer, uid } from './types';

export interface DecodedDocument {
  docW: number;
  docH: number;
  layers: Layer[];
  exif?: Record<string, unknown> | null;
  formatLabel: string;
}

const PSD_TO_BLEND: Record<string, BlendMode> = {
  normal: 'source-over',
  multiply: 'multiply',
  screen: 'screen',
  overlay: 'overlay',
  darken: 'darken',
  lighten: 'lighten',
  'color dodge': 'color-dodge',
  'color burn': 'color-burn',
  'hard light': 'hard-light',
  'soft light': 'soft-light',
  difference: 'difference',
  exclusion: 'exclusion',
  hue: 'hue',
  saturation: 'saturation',
  color: 'color',
  luminosity: 'luminosity',
};

const BLEND_TO_PSD: Record<BlendMode, string> = Object.fromEntries(
  Object.entries(PSD_TO_BLEND).map(([k, v]) => [v, k]),
) as Record<BlendMode, string>;

function imageDataToCanvas(data: Uint8ClampedArray, w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(data), w, h), 0, 0);
  return c;
}

/** Lazy-load EXIF / IPTC / XMP metadata via exifr */
export async function readImageExif(file: File): Promise<Record<string, unknown> | null> {
  try {
    const exifr = await import('exifr');
    const parse = exifr.parse || (exifr.default && exifr.default.parse);
    if (!parse) return null;
    const data = await parse(file, { tiff: true, exif: true, gps: true, iptc: true, xmp: false });
    if (!data || typeof data !== 'object') return null;
    return data as Record<string, unknown>;
  } catch {
    return null;
  }
}

/** High-quality Lanczos3 resize via lazy-loaded Pica */
export async function resizeCanvasPica(src: HTMLCanvasElement, targetW: number, targetH: number): Promise<HTMLCanvasElement> {
  const dst = document.createElement('canvas');
  dst.width = Math.max(1, Math.round(targetW));
  dst.height = Math.max(1, Math.round(targetH));
  try {
    const { default: Pica } = await import('pica');
    const pica = Pica();
    await pica.resize(src, dst);
    return dst;
  } catch {
    const g = dst.getContext('2d')!;
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.drawImage(src, 0, 0, dst.width, dst.height);
    return dst;
  }
}

/** Decode PSD/PSB files into layered document via lazy-loaded ag-psd */
export async function importPsdFile(file: File): Promise<DecodedDocument> {
  const { readPsd } = await import('ag-psd');
  const buf = await file.arrayBuffer();
  const psd = readPsd(buf);
  const docW = psd.width || 960;
  const docH = psd.height || 600;
  const out: Layer[] = [];

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const walk = (children: any[], parentId: string | null) => {
    for (const node of children) {
      const id = uid();
      const left = node.left ?? 0;
      const top = node.top ?? 0;
      const w = Math.max(1, (node.right ?? left + docW) - left);
      const h = Math.max(1, (node.bottom ?? top + docH) - top);
      const opacity = node.opacity !== undefined ? node.opacity : 1;
      const blend = PSD_TO_BLEND[node.blendMode || 'normal'] || 'source-over';
      const visible = node.hidden !== true;

      let maskCanvas: HTMLCanvasElement | null = null;
      if (node.mask?.canvas) {
        const mc = document.createElement('canvas');
        mc.width = docW; mc.height = docH;
        const mg = mc.getContext('2d')!;
        mg.fillStyle = node.mask.defaultColor ? '#ffffff' : '#000000';
        mg.fillRect(0, 0, docW, docH);
        mg.drawImage(node.mask.canvas, node.mask.left ?? 0, node.mask.top ?? 0);
        maskCanvas = mc;
      }

      if (node.children && node.children.length > 0) {
        out.push({
          id,
          name: node.name || 'Group',
          type: 'group',
          visible,
          locked: false,
          opacity,
          blend,
          x: 0,
          y: 0,
          w: docW,
          h: docH,
          rotation: 0,
          parentId,
          expanded: node.opened !== false,
          mask: maskCanvas,
          maskEnabled: !node.mask?.disabled,
        });
        walk(node.children, id);
      } else if (node.text?.text) {
        const st = node.text.style || {};
        const col = st.fillColor
          ? `#${[st.fillColor.r ?? 255, st.fillColor.g ?? 255, st.fillColor.b ?? 255]
              .map((v: number) => Math.round(v).toString(16).padStart(2, '0'))
              .join('')}`
          : '#ffffff';
        out.push({
          id,
          name: node.name || node.text.text.slice(0, 20),
          type: 'text',
          visible,
          locked: false,
          opacity,
          blend,
          x: left,
          y: top,
          w: Math.max(120, w),
          h: Math.max(40, h),
          rotation: 0,
          parentId,
          clipped: !!node.clipping,
          text: String(node.text.text),
          font: st.font?.name || 'system-ui, sans-serif',
          size: Math.max(10, Math.round(st.fontSize || 36)),
          color: col,
          mask: maskCanvas,
          maskEnabled: !node.mask?.disabled,
        });
      } else if (node.canvas) {
        out.push({
          id,
          name: node.name || 'Layer',
          type: 'raster',
          visible,
          locked: false,
          opacity,
          blend,
          x: left,
          y: top,
          w: node.canvas.width || w,
          h: node.canvas.height || h,
          rotation: 0,
          parentId,
          clipped: !!node.clipping,
          canvas: node.canvas as HTMLCanvasElement,
          mask: maskCanvas,
          maskEnabled: !node.mask?.disabled,
        });
      }
    }
  };

  if (psd.children && psd.children.length > 0) {
    walk(psd.children, null);
  }
  if (out.length === 0 && psd.canvas) {
    out.push({
      id: uid(),
      name: file.name,
      type: 'raster',
      visible: true,
      locked: false,
      opacity: 1,
      blend: 'source-over',
      x: 0,
      y: 0,
      w: docW,
      h: docH,
      rotation: 0,
      canvas: psd.canvas as HTMLCanvasElement,
    });
  }
  return { docW, docH, layers: out, formatLabel: 'PSD' };
}

/** Export layered PSD via lazy-loaded ag-psd */
export async function exportPsdBlob(
  layers: Layer[],
  docW: number,
  docH: number,
  composite: HTMLCanvasElement,
): Promise<Blob> {
  const { writePsd } = await import('ag-psd');

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const buildChild = (l: Layer): any => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const node: any = {
      name: l.name,
      hidden: !l.visible,
      opacity: l.opacity ?? 1,
      blendMode: BLEND_TO_PSD[l.blend] || 'normal',
      clipping: !!l.clipped,
    };
    if (l.mask) {
      node.mask = { left: 0, top: 0, right: l.mask.width, bottom: l.mask.height, canvas: l.mask, disabled: l.maskEnabled === false };
    }
    if (l.type === 'group') {
      node.opened = l.expanded !== false;
      node.children = layers.filter((c) => c.parentId === l.id).map(buildChild);
      return node;
    }
    // Render individual layer transformed into doc-aligned canvas for maximum Photoshop fidelity
    const c = document.createElement('canvas');
    c.width = docW; c.height = docH;
    const g = c.getContext('2d')!;
    if (l.type === 'raster' && l.canvas) {
      g.save();
      g.translate(l.x + l.w / 2, l.y + l.h / 2);
      if (l.rotation) g.rotate((l.rotation * Math.PI) / 180);
      if (l.flipH || l.flipV) g.scale(l.flipH ? -1 : 1, l.flipV ? -1 : 1);
      g.drawImage(l.canvas, -l.w / 2, -l.h / 2, l.w, l.h);
      g.restore();
    } else if (l.type === 'fill') {
      g.fillStyle = l.fill || '#3554f5';
      g.fillRect(0, 0, docW, docH);
    } else if (l.type === 'text') {
      g.fillStyle = l.color || '#ffffff';
      const fs = l.size || 48;
      g.font = `${l.bold ? '800 ' : '700 '}${fs}px ${l.font || 'system-ui, sans-serif'}`;
      g.textBaseline = 'top';
      String(l.text || '').split('\n').forEach((ln, i) => g.fillText(ln, l.x, l.y + i * fs * 1.18));
      node.text = { text: l.text || '', style: { fontSize: fs } };
    } else if (l.type === 'shape') {
      g.strokeStyle = l.stroke || '#facc15';
      g.fillStyle = l.fill || '#facc15';
      g.lineWidth = l.sw || 4;
      if (l.shape === 'rect' || l.shape === 'roundrect') {
        if (l.fillOn) g.fillRect(l.x, l.y, l.w, l.h);
        g.strokeRect(l.x, l.y, l.w, l.h);
      } else if (l.shape === 'ellipse') {
        g.beginPath();
        g.ellipse(l.x + l.w / 2, l.y + l.h / 2, Math.abs(l.w / 2), Math.abs(l.h / 2), 0, 0, Math.PI * 2);
        if (l.fillOn) g.fill();
        g.stroke();
      }
    }
    node.left = 0; node.top = 0; node.right = docW; node.bottom = docH;
    node.canvas = c;
    return node;
  };

  const roots = layers.filter((l) => !l.parentId || !layers.some((p) => p.id === l.parentId && p.type === 'group'));
  const buf = writePsd({
    width: docW,
    height: docH,
    canvas: composite,
    children: roots.map(buildChild),
  });
  return new Blob([buf], { type: 'image/vnd.adobe.photoshop' });
}

/** Decode HEIC/HEIF files via lazy-loaded libheif-js WASM bundle */
export async function importHeicFile(file: File): Promise<DecodedDocument> {
  const { default: initHeif } = await import('libheif-js/libheif-wasm/libheif-bundle.mjs');
  const libheif = initHeif();
  const decoder = new libheif.HeifDecoder();
  const bytes = new Uint8Array(await file.arrayBuffer());
  const images = decoder.decode(bytes);
  if (!images || !images.length) throw new Error('No image frames found inside HEIC/HEIF file');
  const img = images[0];
  const w = img.get_width();
  const h = img.get_height();
  const data = new Uint8ClampedArray(w * h * 4);
  await new Promise<void>((resolve, reject) => {
    img.display({ data, width: w, height: h }, (res) => {
      if (!res) reject(new Error('Failed to decode HEIC image data'));
      else resolve();
    });
  });
  img.free?.();
  const cv = imageDataToCanvas(data, w, h);
  const exif = await readImageExif(file);
  return {
    docW: w,
    docH: h,
    exif,
    formatLabel: 'HEIC',
    layers: [{ id: uid(), name: file.name, type: 'raster', visible: true, locked: false, opacity: 1, blend: 'source-over', x: 0, y: 0, w, h, rotation: 0, canvas: cv }],
  };
}

/** Decode TIFF files via lazy-loaded utif2 */
export async function importTiffFile(file: File): Promise<DecodedDocument> {
  const UTIF = await import('utif2');
  const buf = await file.arrayBuffer();
  const ifds = UTIF.decode(buf);
  if (!ifds.length) throw new Error('No TIFF directories found');
  const first = ifds[0];
  UTIF.decodeImage(buf, first);
  const rgba = UTIF.toRGBA8(first);
  const w = first.width;
  const h = first.height;
  const cv = imageDataToCanvas(new Uint8ClampedArray(rgba.buffer, rgba.byteOffset, rgba.byteLength), w, h);
  const exif = await readImageExif(file);
  return {
    docW: w,
    docH: h,
    exif,
    formatLabel: 'TIFF',
    layers: [{ id: uid(), name: file.name, type: 'raster', visible: true, locked: false, opacity: 1, blend: 'source-over', x: 0, y: 0, w, h, rotation: 0, canvas: cv }],
  };
}

/** Encode TIFF blob via lazy-loaded utif2 */
export async function exportTiffBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  const UTIF = await import('utif2');
  const g = canvas.getContext('2d')!;
  const id = g.getImageData(0, 0, canvas.width, canvas.height);
  const buf = UTIF.encodeImage(id.data, canvas.width, canvas.height);
  return new Blob([buf], { type: 'image/tiff' });
}

/** Universal smart image importer (auto-routes PSD, HEIC, TIFF, AVIF, JXL, PNG/JPG/WebP) */
export async function decodeAnyImageFile(file: File): Promise<DecodedDocument> {
  const name = file.name.toLowerCase();
  if (name.endsWith('.psd') || name.endsWith('.psb')) return importPsdFile(file);
  if (name.endsWith('.heic') || name.endsWith('.heif')) return importHeicFile(file);
  if (name.endsWith('.tif') || name.endsWith('.tiff')) return importTiffFile(file);
  if (/\.(dng|cr2|cr3|nef|nrw|arw|sr2|srf|raf|orf|ori|rw2|rwl|pef|ptx|srw|3fr|iiq|erf|mef|mos|gpr)$/i.test(name)) {
    const { decodeRawFile } = await import('./raw');
    const raw = await decodeRawFile(file);
    return {
      docW: raw.width,
      docH: raw.height,
      exif: raw.exif,
      formatLabel: raw.formatLabel,
      layers: [{ id: uid(), name: file.name, type: 'raster', visible: true, locked: false, opacity: 1, blend: 'source-over', x: 0, y: 0, w: raw.width, h: raw.height, rotation: 0, canvas: raw.canvas }],
    };
  }

  // Try @jsquash/jxl if JXL
  if (name.endsWith('.jxl')) {
    const jxl = await import('@jsquash/jxl/decode');
    const imgData = await jxl.default(await file.arrayBuffer());
    const cv = imageDataToCanvas(imgData.data, imgData.width, imgData.height);
    return {
      docW: imgData.width, docH: imgData.height, formatLabel: 'JXL',
      layers: [{ id: uid(), name: file.name, type: 'raster', visible: true, locked: false, opacity: 1, blend: 'source-over', x: 0, y: 0, w: imgData.width, h: imgData.height, rotation: 0, canvas: cv }],
    };
  }

  // Try native browser decode first (handles PNG/JPG/WebP/GIF/SVG/AVIF fast)
  const exif = await readImageExif(file);
  try {
    const url = URL.createObjectURL(file);
    const im = await new Promise<HTMLImageElement>((res, rej) => {
      const el = new Image();
      el.onload = () => res(el);
      el.onerror = () => rej(new Error('Native decode failed'));
      el.src = url;
    });
    const c = document.createElement('canvas');
    c.width = im.naturalWidth; c.height = im.naturalHeight;
    c.getContext('2d')!.drawImage(im, 0, 0);
    URL.revokeObjectURL(url);
    return {
      docW: c.width, docH: c.height, exif, formatLabel: file.type.split('/')[1]?.toUpperCase() || 'IMG',
      layers: [{ id: uid(), name: file.name, type: 'raster', visible: true, locked: false, opacity: 1, blend: 'source-over', x: 0, y: 0, w: c.width, h: c.height, rotation: 0, canvas: c }],
    };
  } catch (err) {
    // Fallback to @jsquash/avif WASM decoder
    if (name.endsWith('.avif')) {
      const avif = await import('@jsquash/avif/decode');
      const imgData = await avif.default(await file.arrayBuffer());
      if (!imgData) throw new Error('AVIF decoder returned empty image');
      const cv = imageDataToCanvas(imgData.data, imgData.width, imgData.height);
      return {
        docW: imgData.width, docH: imgData.height, exif, formatLabel: 'AVIF',
        layers: [{ id: uid(), name: file.name, type: 'raster', visible: true, locked: false, opacity: 1, blend: 'source-over', x: 0, y: 0, w: imgData.width, h: imgData.height, rotation: 0, canvas: cv }],
      };
    }
    throw err;
  }
}

export type ExportFormat =
  | 'image/png'
  | 'image/jpeg'
  | 'image/webp'
  | 'image/avif'
  | 'image/jxl'
  | 'image/tiff'
  | 'image/vnd.adobe.photoshop'
  | 'image/x-icon'
  | 'application/pdf'
  | 'zip-layers';

export interface ExportLossWarning {
  severity: 'info' | 'warn';
  message: string;
}

/** OpenShop-inspired honest loss-boundary warnings before saving */
export function getExportLossWarnings(fmt: ExportFormat, layers: Layer[], hasGlobalAdj: boolean): ExportLossWarning[] {
  const warnings: ExportLossWarning[] = [];
  const hasGroups = layers.some((l) => l.type === 'group');
  const hasMasks = layers.some((l) => !!l.mask);
  const hasText = layers.some((l) => l.type === 'text');
  const hasAdj = layers.some((l) => l.type === 'adjustment') || hasGlobalAdj;

  if (fmt === 'image/vnd.adobe.photoshop') {
    warnings.push({ severity: 'info', message: 'PSD preserves layers, groups, masks, blend modes & opacity.' });
    if (hasAdj) warnings.push({ severity: 'warn', message: 'Adjustment layers & global color grades are baked into composite preview (not editable PSD adj records yet).' });
    if (hasText) warnings.push({ severity: 'warn', message: 'Text layers are rasterized cleanly alongside basic text metadata for cross-app fidelity.' });
  } else if (fmt === 'zip-layers') {
    warnings.push({ severity: 'info', message: 'Exports each layer as an individual transparent PNG inside a ZIP archive.' });
  } else {
    if (layers.length > 1 || hasGroups || hasMasks) {
      warnings.push({ severity: 'warn', message: `Flattens ${layers.length} layer(s)${hasGroups ? ', groups' : ''}${hasMasks ? ', masks' : ''} into a single image.` });
    }
    if (fmt === 'image/jpeg' || fmt === 'application/pdf') {
      warnings.push({ severity: 'warn', message: 'Transparency (alpha channel) is flattened — use PNG, WebP, AVIF, or PSD to keep alpha.' });
    }
    if (fmt === 'image/avif' || fmt === 'image/jxl') {
      warnings.push({ severity: 'info', message: 'Uses lazy-loaded WebAssembly encoder (runs locally in browser, may take a few seconds on 4K images).' });
    }
  }
  return warnings;
}

/** Encode canvas via @jsquash WASM codecs (MozJPEG, OxiPNG, WebP, AVIF, JXL), TIFF, or native fallback */
export async function encodeWithCodec(
  canvas: HTMLCanvasElement,
  fmt: ExportFormat,
  quality01: number,
): Promise<{ blob: Blob; ext: string }> {
  const q100 = Math.round(quality01 * 100);
  const g = canvas.getContext('2d')!;
  const imgData = g.getImageData(0, 0, canvas.width, canvas.height);

  if (fmt === 'image/avif') {
    const enc = await import('@jsquash/avif/encode');
    const buf = await enc.default(imgData, { quality: q100 });
    return { blob: new Blob([buf], { type: 'image/avif' }), ext: 'avif' };
  }
  if (fmt === 'image/jxl') {
    const enc = await import('@jsquash/jxl/encode');
    const buf = await enc.default(imgData, { quality: q100 });
    return { blob: new Blob([buf], { type: 'image/jxl' }), ext: 'jxl' };
  }
  if (fmt === 'image/tiff') {
    return { blob: await exportTiffBlob(canvas), ext: 'tiff' };
  }
  if (fmt === 'image/jpeg') {
    try {
      const enc = await import('@jsquash/jpeg/encode');
      const buf = await enc.default(imgData, { quality: q100 });
      return { blob: new Blob([buf], { type: 'image/jpeg' }), ext: 'jpg' };
    } catch {
      const b = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', quality01));
      if (!b) throw new Error('JPEG encode failed');
      return { blob: b, ext: 'jpg' };
    }
  }
  if (fmt === 'image/webp') {
    try {
      const enc = await import('@jsquash/webp/encode');
      const buf = await enc.default(imgData, { quality: q100 });
      return { blob: new Blob([buf], { type: 'image/webp' }), ext: 'webp' };
    } catch {
      const b = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/webp', quality01));
      if (!b) throw new Error('WebP encode failed');
      return { blob: b, ext: 'webp' };
    }
  }
  // PNG (use @jsquash/png or native)
  try {
    const enc = await import('@jsquash/png/encode');
    const buf = await enc.default(imgData);
    return { blob: new Blob([buf], { type: 'image/png' }), ext: 'png' };
  } catch {
    const b = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'));
    if (!b) throw new Error('PNG encode failed');
    return { blob: b, ext: 'png' };
  }
}
