import { SelectionMask, computeEdges, createSelection, featherSelection } from './selection';

export interface PathAnchor {
  x: number;
  y: number;
  hxOut: number; // outgoing handle relative offset
  hyOut: number;
  hxIn: number; // incoming handle relative offset
  hyIn: number;
}

export interface VectorPath {
  anchors: PathAnchor[];
  closed: boolean;
}

export const GOOGLE_FONTS = [
  'system-ui',
  'Georgia',
  'Inter',
  'Poppins',
  'Montserrat',
  'Playfair Display',
  'DM Serif Display',
  'Oswald',
  'Bebas Neue',
  'Space Grotesk',
  'Lora',
  'Caveat',
  'Pacifico',
  'Roboto Mono',
];

const loadedFonts = new Set<string>(['system-ui', 'Georgia']);

export async function loadGoogleFont(family: string): Promise<void> {
  const clean = family.split(',')[0].replace(/['"]/g, '').trim();
  if (!clean || loadedFonts.has(clean)) return;
  loadedFonts.add(clean);
  const id = `isk-gf-${clean.replace(/\s+/g, '-').toLowerCase()}`;
  if (!document.getElementById(id)) {
    const link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(clean).replace(/%20/g, '+')}:wght@400;600;700;800&display=swap`;
    document.head.appendChild(link);
  }
  try {
    await Promise.race([
      document.fonts.load(`700 32px "${clean}"`),
      new Promise((r) => window.setTimeout(r, 2500)),
    ]);
  } catch {
    // Gracefully fall back to system font if offline/blocked
  }
}

export function tracePathOnContext(g: CanvasRenderingContext2D, path: VectorPath, ox = 0, oy = 0): void {
  const pts = path.anchors;
  if (pts.length === 0) return;
  g.beginPath();
  g.moveTo(ox + pts[0].x, oy + pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    const p0 = pts[i - 1], p1 = pts[i];
    g.bezierCurveTo(
      ox + p0.x + p0.hxOut, oy + p0.y + p0.hyOut,
      ox + p1.x + p1.hxIn, oy + p1.y + p1.hyIn,
      ox + p1.x, oy + p1.y,
    );
  }
  if (path.closed && pts.length > 2) {
    const p0 = pts[pts.length - 1], p1 = pts[0];
    g.bezierCurveTo(
      ox + p0.x + p0.hxOut, oy + p0.y + p0.hyOut,
      ox + p1.x + p1.hxIn, oy + p1.y + p1.hyIn,
      ox + p1.x, oy + p1.y,
    );
    g.closePath();
  }
}

export function drawPathOverlay(
  g: CanvasRenderingContext2D,
  path: VectorPath,
  ox = 0,
  oy = 0,
  zoom = 1,
): void {
  if (!path.anchors.length) return;
  g.save();
  tracePathOnContext(g, path, ox, oy);
  g.strokeStyle = '#38bdf8';
  g.lineWidth = Math.max(1.5, 2 / zoom);
  g.stroke();

  // Handles & anchor squares
  const hs = Math.max(3.5, 4.5 / zoom);
  for (let i = 0; i < path.anchors.length; i++) {
    const a = path.anchors[i];
    if (a.hxOut || a.hyOut || a.hxIn || a.hyIn) {
      g.strokeStyle = 'rgba(250, 204, 21, 0.85)';
      g.lineWidth = Math.max(1, 1.2 / zoom);
      g.beginPath();
      g.moveTo(ox + a.x + a.hxIn, oy + a.y + a.hyIn);
      g.lineTo(ox + a.x, oy + a.y);
      g.lineTo(ox + a.x + a.hxOut, oy + a.y + a.hyOut);
      g.stroke();
      g.fillStyle = '#facc15';
      g.beginPath(); g.arc(ox + a.x + a.hxOut, oy + a.y + a.hyOut, hs * 0.75, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(ox + a.x + a.hxIn, oy + a.y + a.hyIn, hs * 0.75, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = i === 0 ? '#facc15' : '#ffffff';
    g.strokeStyle = '#0284c7';
    g.lineWidth = Math.max(1, 1.5 / zoom);
    g.fillRect(ox + a.x - hs, oy + a.y - hs, hs * 2, hs * 2);
    g.strokeRect(ox + a.x - hs, oy + a.y - hs, hs * 2, hs * 2);
  }
  g.restore();
}

export function pathToSelection(path: VectorPath, docW: number, docH: number, feather = 0): SelectionMask {
  const s = createSelection(docW, docH);
  if (path.anchors.length < 3) return s;
  const c = document.createElement('canvas'); c.width = docW; c.height = docH;
  const g = c.getContext('2d')!;
  g.fillStyle = '#ffffff';
  tracePathOnContext(g, { ...path, closed: true });
  g.fill();
  const d = g.getImageData(0, 0, docW, docH).data;
  for (let i = 0; i < docW * docH; i++) s.data[i] = d[i * 4 + 3];
  if (feather > 0) featherSelection(s, feather);
  s.edges = computeEdges(s);
  return s;
}

export function pathToRasterCanvas(
  path: VectorPath,
  docW: number,
  docH: number,
  strokeColor: string,
  fillColor: string,
  strokeWidth: number,
  fillOn: boolean,
): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = docW; c.height = docH;
  const g = c.getContext('2d')!;
  tracePathOnContext(g, path);
  if (fillOn && path.closed) { g.fillStyle = fillColor; g.fill(); }
  g.strokeStyle = strokeColor; g.lineWidth = Math.max(1, strokeWidth);
  g.lineJoin = 'round'; g.lineCap = 'round';
  g.stroke();
  return c;
}

export function pathToSvg(path: VectorPath, docW: number, docH: number, strokeColor: string, fillColor: string, strokeWidth: number, fillOn: boolean): string {
  const pts = path.anchors;
  if (!pts.length) return '';
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 1; i < pts.length; i++) {
    const p0 = pts[i - 1], p1 = pts[i];
    d += ` C ${(p0.x + p0.hxOut).toFixed(1)} ${(p0.y + p0.hyOut).toFixed(1)}, ${(p1.x + p1.hxIn).toFixed(1)} ${(p1.y + p1.hyIn).toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  if (path.closed && pts.length > 2) {
    const p0 = pts[pts.length - 1], p1 = pts[0];
    d += ` C ${(p0.x + p0.hxOut).toFixed(1)} ${(p0.y + p0.hyOut).toFixed(1)}, ${(p1.x + p1.hxIn).toFixed(1)} ${(p1.y + p1.hyIn).toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} Z`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${docW} ${docH}" width="${docW}" height="${docH}">\n  <path d="${d}" fill="${fillOn && path.closed ? fillColor : 'none'}" stroke="${strokeColor}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round"/>\n</svg>`;
}
