import { Layer, clamp } from './types';

export type ProofMode = 'none' | 'cmyk' | 'cmyk-gamut' | 'p3-vivid' | 'grayscale';

export const PROOF_LABELS: Record<ProofMode, string> = {
  none: 'sRGB (Off)',
  cmyk: 'CMYK Print',
  'cmyk-gamut': 'Gamut Warn',
  'p3-vivid': 'Display-P3',
  grayscale: 'Grayscale',
};

/**
 * Preview-only soft proofing transform (never mutates original document layers).
 * Simulates print CMYK gamut compression, out-of-gamut warning highlights,
 * Display-P3 vividness preview, or BT.709 luminance grayscale.
 */
export function applySoftProof(canvas: HTMLCanvasElement, mode: ProofMode): void {
  if (mode === 'none') return;
  const w = canvas.width;
  const h = canvas.height;
  const g = canvas.getContext('2d')!;
  const img = g.getImageData(0, 0, w, h);
  const d = img.data;

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 8) continue;
    const r = d[i] / 255;
    const gr = d[i + 1] / 255;
    const b = d[i + 2] / 255;

    if (mode === 'grayscale') {
      const y = Math.round(clamp((0.2126 * r + 0.7152 * gr + 0.0722 * b) * 255, 0, 255));
      d[i] = d[i + 1] = d[i + 2] = y;
      continue;
    }

    if (mode === 'p3-vivid') {
      const max = Math.max(r, gr, b);
      const min = Math.min(r, gr, b);
      const sat = max - min;
      const boost = 1 + (1 - sat * 0.4) * 0.16;
      const avg = (r + gr + b) / 3;
      d[i] = Math.round(clamp((avg + (r - avg) * boost) * 255, 0, 255));
      d[i + 1] = Math.round(clamp((avg + (gr - avg) * boost) * 255, 0, 255));
      d[i + 2] = Math.round(clamp((avg + (b - avg) * boost) * 255, 0, 255));
      continue;
    }

    // Approximate sRGB -> CMYK -> simulated coated print sRGB gamut compression
    const k = 1 - Math.max(r, gr, b);
    const invK = 1 - k;
    const c = invK > 1e-4 ? (1 - r - k) / invK : 0;
    const m = invK > 1e-4 ? (1 - gr - k) / invK : 0;
    const y = invK > 1e-4 ? (1 - b - k) / invK : 0;

    // Detect neon/high-chroma colors outside typical SWOP CMYK print envelope
    const chroma = Math.max(r, gr, b) - Math.min(r, gr, b);
    const outOfGamut =
      (b > 0.78 && r < 0.35 && chroma > 0.55) ||
      (gr > 0.76 && r < 0.4 && chroma > 0.52) ||
      (r > 0.85 && gr > 0.25 && b < 0.22 && chroma > 0.68) ||
      (r > 0.82 && b > 0.62 && gr < 0.3 && chroma > 0.56);

    if (mode === 'cmyk-gamut') {
      if (outOfGamut) {
        d[i] = 255;
        d[i + 1] = 0;
        d[i + 2] = 220;
      }
      continue;
    }

    // Coated print curve: slight chroma compression, paper white warmth, lifted deep black
    const inkSum = c + m + y + k;
    const tacScale = inkSum > 3.0 ? 3.0 / inkSum : 1;
    const c2 = c * tacScale * 0.92;
    const m2 = m * tacScale * 0.92;
    const y2 = y * tacScale * 0.94;
    const k2 = clamp(k * 0.93 + 0.025, 0, 0.96);

    const rr = (1 - c2) * (1 - k2) * 0.985;
    const gg = (1 - m2) * (1 - k2) * 0.978;
    const bb = (1 - y2) * (1 - k2) * 0.958;
    d[i] = Math.round(clamp(rr * 255, 0, 255));
    d[i + 1] = Math.round(clamp(gg * 255, 0, 255));
    d[i + 2] = Math.round(clamp(bb * 255, 0, 255));
  }

  g.putImageData(img, 0, 0);
}

export interface SnapGuide {
  axis: 'x' | 'y';
  pos: number; // document coordinate
  kind: 'doc' | 'layer';
}

export interface SnapResult {
  dx: number;
  dy: number;
  guides: SnapGuide[];
}

/**
 * Compute smart alignment snapping delta & visible guide lines against document bounds
 * and other visible layers (left/center/right, top/middle/bottom).
 */
export function computeSnapGuides(
  rect: { x: number; y: number; w: number; h: number },
  docW: number,
  docH: number,
  otherLayers: Layer[],
  threshold = 6,
): SnapResult {
  const xTargets: { pos: number; kind: 'doc' | 'layer' }[] = [
    { pos: 0, kind: 'doc' },
    { pos: docW / 2, kind: 'doc' },
    { pos: docW, kind: 'doc' },
  ];
  const yTargets: { pos: number; kind: 'doc' | 'layer' }[] = [
    { pos: 0, kind: 'doc' },
    { pos: docH / 2, kind: 'doc' },
    { pos: docH, kind: 'doc' },
  ];

  for (const l of otherLayers) {
    if (!l.visible || l.type === 'fill' || l.type === 'group' || l.type === 'adjustment') continue;
    xTargets.push({ pos: l.x, kind: 'layer' }, { pos: l.x + l.w / 2, kind: 'layer' }, { pos: l.x + l.w, kind: 'layer' });
    yTargets.push({ pos: l.y, kind: 'layer' }, { pos: l.y + l.h / 2, kind: 'layer' }, { pos: l.y + l.h, kind: 'layer' });
  }

  const rx = [rect.x, rect.x + rect.w / 2, rect.x + rect.w];
  const ry = [rect.y, rect.y + rect.h / 2, rect.y + rect.h];

  let bestDx = 0;
  let bestXDist = threshold + 0.01;
  let bestXGuide: SnapGuide | null = null;
  for (const src of rx) {
    for (const tgt of xTargets) {
      const diff = tgt.pos - src;
      const ad = Math.abs(diff);
      if (ad < bestXDist) {
        bestXDist = ad;
        bestDx = diff;
        bestXGuide = { axis: 'x', pos: tgt.pos, kind: tgt.kind };
      }
    }
  }

  let bestDy = 0;
  let bestYDist = threshold + 0.01;
  let bestYGuide: SnapGuide | null = null;
  for (const src of ry) {
    for (const tgt of yTargets) {
      const diff = tgt.pos - src;
      const ad = Math.abs(diff);
      if (ad < bestYDist) {
        bestYDist = ad;
        bestDy = diff;
        bestYGuide = { axis: 'y', pos: tgt.pos, kind: tgt.kind };
      }
    }
  }

  const guides: SnapGuide[] = [];
  if (bestXGuide) guides.push(bestXGuide);
  if (bestYGuide) guides.push(bestYGuide);
  return { dx: bestDx, dy: bestDy, guides };
}

/** Draw document rulers with pixel ticks & active cursor marker. */
export function drawRuler(
  cv: HTMLCanvasElement,
  axis: 'h' | 'v',
  lengthPx: number,
  docOriginPx: number,
  zoom: number,
  cursorDocPos: number | null,
): void {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const thick = 18;
  const w = axis === 'h' ? Math.max(10, Math.round(lengthPx)) : thick;
  const h = axis === 'v' ? Math.max(10, Math.round(lengthPx)) : thick;
  if (cv.width !== w * dpr || cv.height !== h * dpr) {
    cv.width = w * dpr;
    cv.height = h * dpr;
    cv.style.width = `${w}px`;
    cv.style.height = `${h}px`;
  }
  const g = cv.getContext('2d')!;
  g.save();
  g.scale(dpr, dpr);
  const isDark = document.documentElement.dataset.theme === 'dark';
  g.fillStyle = isDark ? '#18181b' : '#f1f5f9';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = isDark ? 'rgba(255,255,255,0.18)' : 'rgba(15,23,42,0.2)';
  g.fillStyle = isDark ? 'rgba(244,244,245,0.75)' : 'rgba(15,23,42,0.72)';
  g.font = '9px ui-monospace, SFMono-Regular, monospace';

  // Choose clean major tick spacing in doc pixels
  const candidates = [20, 50, 100, 200, 250, 500, 1000];
  let step = 100;
  for (const c of candidates) {
    if (c * zoom >= 52) { step = c; break; }
  }
  const minor = step / 5;

  const startDoc = Math.floor((-docOriginPx / Math.max(0.05, zoom)) / minor) * minor;
  const endDoc = Math.ceil(((axis === 'h' ? w : h) - docOriginPx) / Math.max(0.05, zoom));

  g.beginPath();
  for (let d = startDoc; d <= endDoc; d += minor) {
    const pos = Math.round(docOriginPx + d * zoom) + 0.5;
    if (pos < 0 || pos > (axis === 'h' ? w : h)) continue;
    const isMajor = Math.abs(Math.round(d / step) * step - d) < 0.01;
    if (axis === 'h') {
      g.moveTo(pos, isMajor ? 2 : 12);
      g.lineTo(pos, h);
      if (isMajor) g.fillText(String(Math.round(d)), pos + 3, 10);
    } else {
      g.moveTo(isMajor ? 2 : 12, pos);
      g.lineTo(w, pos);
      if (isMajor) {
        g.save();
        g.translate(10, pos + 3);
        g.rotate(-Math.PI / 2);
        g.fillText(String(Math.round(d)), -18, 0);
        g.restore();
      }
    }
  }
  g.stroke();

  if (cursorDocPos !== null) {
    const cp = docOriginPx + cursorDocPos * zoom;
    g.strokeStyle = '#3b82f6';
    g.lineWidth = 1.5;
    g.beginPath();
    if (axis === 'h') { g.moveTo(cp, 0); g.lineTo(cp, h); }
    else { g.moveTo(0, cp); g.lineTo(w, cp); }
    g.stroke();
  }
  g.restore();
}

/** Fast zero-dependency posterized SVG trace (run-length grouped <rect> paths) for crisp vector export. */
export function traceCanvasToSvg(canvas: HTMLCanvasElement, colorLevels = 4, maxWidth = 180): string {
  const sc = Math.min(1, maxWidth / Math.max(1, canvas.width));
  const tw = Math.max(8, Math.round(canvas.width * sc));
  const th = Math.max(8, Math.round(canvas.height * sc));
  const tc = document.createElement('canvas');
  tc.width = tw;
  tc.height = th;
  const g = tc.getContext('2d')!;
  g.drawImage(canvas, 0, 0, tw, th);
  const d = g.getImageData(0, 0, tw, th).data;
  const lv = clamp(Math.round(colorLevels), 2, 8);
  const qStep = 255 / Math.max(1, lv - 1);
  const quant = (v: number) => Math.round(Math.round(v / qStep) * qStep);

  const rects: string[] = [];
  for (let y = 0; y < th; y++) {
    let x = 0;
    while (x < tw) {
      const p = (y * tw + x) * 4;
      if (d[p + 3] < 40) { x++; continue; }
      const r = quant(d[p]), gr = quant(d[p + 1]), b = quant(d[p + 2]);
      let run = 1;
      while (x + run < tw) {
        const np = (y * tw + x + run) * 4;
        if (d[np + 3] < 40 || quant(d[np]) !== r || quant(d[np + 1]) !== gr || quant(d[np + 2]) !== b) break;
        run++;
      }
      const hex = `#${r.toString(16).padStart(2, '0')}${gr.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
      rects.push(`<rect x="${x}" y="${y}" width="${run}" height="1" fill="${hex}"/>`);
      x += run;
    }
  }
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${tw} ${th}" width="${canvas.width}" height="${canvas.height}" shape-rendering="crispEdges">\n${rects.join('\n')}\n</svg>`;
}
