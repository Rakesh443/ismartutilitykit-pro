import { clamp } from './types';

export interface SelectionMask {
  w: number;
  h: number;
  data: Uint8Array; // 0..255 coverage per pixel
  edges: Int32Array | null; // cached flat pairs [x1,y1,x2,y2,...] for marching ants
}

export function createSelection(w: number, h: number): SelectionMask {
  return { w, h, data: new Uint8Array(w * h), edges: null };
}

export function hasSelection(sel: SelectionMask | null): boolean {
  if (!sel) return false;
  for (let i = 0; i < sel.data.length; i++) if (sel.data[i] > 0) return true;
  return false;
}

export function selectRect(
  w: number,
  h: number,
  x: number,
  y: number,
  rw: number,
  rh: number,
  ellipse = false,
  feather = 0,
): SelectionMask {
  const s = createSelection(w, h);
  const x0 = clamp(Math.round(Math.min(x, x + rw)), 0, w);
  const y0 = clamp(Math.round(Math.min(y, y + rh)), 0, h);
  const x1 = clamp(Math.round(Math.max(x, x + rw)), 0, w);
  const y1 = clamp(Math.round(Math.max(y, y + rh)), 0, h);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const rx = Math.max(1, (x1 - x0) / 2), ry = Math.max(1, (y1 - y0) / 2);
  for (let py = y0; py < y1; py++) {
    for (let px = x0; px < x1; px++) {
      if (ellipse) {
        const dx = (px + 0.5 - cx) / rx, dy = (py + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1) s.data[py * w + px] = 255;
      } else {
        s.data[py * w + px] = 255;
      }
    }
  }
  if (feather > 0) featherSelection(s, feather);
  s.edges = computeEdges(s);
  return s;
}

export function selectLasso(w: number, h: number, pts: { x: number; y: number }[], feather = 0): SelectionMask {
  const s = createSelection(w, h);
  if (pts.length < 3) return s;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d')!;
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
  g.closePath();
  g.fill();
  const d = g.getImageData(0, 0, w, h).data;
  for (let i = 0; i < w * h; i++) s.data[i] = d[i * 4 + 3];
  if (feather > 0) featherSelection(s, feather);
  s.edges = computeEdges(s);
  return s;
}

export function selectMagicWand(
  canvas: HTMLCanvasElement,
  startX: number,
  startY: number,
  tolerance: number,
  contiguous: boolean,
  feather = 0,
): SelectionMask {
  const w = canvas.width, h = canvas.height;
  const s = createSelection(w, h);
  const d = canvas.getContext('2d')!.getImageData(0, 0, w, h).data;
  const sx = clamp(Math.round(startX), 0, w - 1);
  const sy = clamp(Math.round(startY), 0, h - 1);
  const si = (sy * w + sx) * 4;
  const tr = d[si], tg = d[si + 1], tb = d[si + 2], ta = d[si + 3];
  const maxD = tolerance * 3.5;

  if (!contiguous) {
    for (let i = 0; i < w * h; i++) {
      const p = i * 4;
      const dist = Math.abs(d[p] - tr) + Math.abs(d[p + 1] - tg) + Math.abs(d[p + 2] - tb) + Math.abs(d[p + 3] - ta);
      if (dist <= maxD) s.data[i] = 255;
    }
  } else {
    const seen = new Uint8Array(w * h);
    const stack = [sy * w + sx];
    seen[sy * w + sx] = 1;
    while (stack.length) {
      const idx = stack.pop()!;
      const p = idx * 4;
      const dist = Math.abs(d[p] - tr) + Math.abs(d[p + 1] - tg) + Math.abs(d[p + 2] - tb) + Math.abs(d[p + 3] - ta);
      if (dist > maxD) continue;
      s.data[idx] = 255;
      const x = idx % w, y = (idx - x) / w;
      if (x > 0 && !seen[idx - 1]) { seen[idx - 1] = 1; stack.push(idx - 1); }
      if (x < w - 1 && !seen[idx + 1]) { seen[idx + 1] = 1; stack.push(idx + 1); }
      if (y > 0 && !seen[idx - w]) { seen[idx - w] = 1; stack.push(idx - w); }
      if (y < h - 1 && !seen[idx + w]) { seen[idx + w] = 1; stack.push(idx + w); }
    }
  }
  if (feather > 0) featherSelection(s, feather);
  s.edges = computeEdges(s);
  return s;
}

export function invertSelection(sel: SelectionMask): void {
  for (let i = 0; i < sel.data.length; i++) sel.data[i] = 255 - sel.data[i];
  sel.edges = computeEdges(sel);
}

export function growShrinkSelection(sel: SelectionMask, delta: number): void {
  const { w, h, data } = sel;
  const steps = Math.min(20, Math.abs(Math.round(delta)));
  const grow = delta > 0;
  const tmp = new Uint8Array(w * h);
  for (let st = 0; st < steps; st++) {
    tmp.set(data);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const cur = tmp[i] >= 128;
        if (grow && !cur) {
          if (
            (x > 0 && tmp[i - 1] >= 128) || (x < w - 1 && tmp[i + 1] >= 128) ||
            (y > 0 && tmp[i - w] >= 128) || (y < h - 1 && tmp[i + w] >= 128)
          ) data[i] = 255;
        } else if (!grow && cur) {
          if (
            x === 0 || x === w - 1 || y === 0 || y === h - 1 ||
            tmp[i - 1] < 128 || tmp[i + 1] < 128 || tmp[i - w] < 128 || tmp[i + w] < 128
          ) data[i] = 0;
        }
      }
    }
  }
  sel.edges = computeEdges(sel);
}

export function featherSelection(sel: SelectionMask, radius: number): void {
  const r = clamp(Math.round(radius), 1, 40);
  const { w, h, data } = sel;
  const tmp = new Float32Array(w * h);
  // Horizontal box pass (x2)
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < h; y++) {
      let sum = 0;
      const row = y * w;
      for (let dx = -r; dx <= r; dx++) sum += data[row + clamp(dx, 0, w - 1)];
      for (let x = 0; x < w; x++) {
        tmp[row + x] = sum / (2 * r + 1);
        sum += data[row + clamp(x + r + 1, 0, w - 1)] - data[row + clamp(x - r, 0, w - 1)];
      }
    }
    for (let x = 0; x < w; x++) {
      let sum = 0;
      for (let dy = -r; dy <= r; dy++) sum += tmp[clamp(dy, 0, h - 1) * w + x];
      for (let y = 0; y < h; y++) {
        data[y * w + x] = Math.round(sum / (2 * r + 1));
        sum += tmp[clamp(y + r + 1, 0, h - 1) * w + x] - tmp[clamp(y - r, 0, h - 1) * w + x];
      }
    }
  }
  sel.edges = computeEdges(sel);
}

export function selectAll(w: number, h: number): SelectionMask {
  const s = createSelection(w, h);
  s.data.fill(255);
  s.edges = computeEdges(s);
  return s;
}

/** Extract boundary segments for fast marching-ants rendering */
export function computeEdges(sel: SelectionMask): Int32Array {
  const { w, h, data } = sel;
  const segs: number[] = [];
  // Decimate slightly if doc is huge so ants stay 60fps
  const step = w * h > 2_000_000 ? 2 : 1;
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      if (data[y * w + x] < 128) continue;
      if (y === 0 || data[(y - step) * w + x] < 128) segs.push(x, y, x + step, y);
      if (y + step >= h || data[(y + step) * w + x] < 128) segs.push(x, y + step, x + step, y + step);
      if (x === 0 || data[y * w + (x - step)] < 128) segs.push(x, y, x, y + step);
      if (x + step >= w || data[y * w + (x + step)] < 128) segs.push(x + step, y, x + step, y + step);
    }
  }
  return new Int32Array(segs);
}

export function drawMarchingAnts(
  ctx: CanvasRenderingContext2D,
  sel: SelectionMask | null,
  dashOffset: number,
  ox = 0,
  oy = 0,
): void {
  if (!sel || !sel.edges || sel.edges.length === 0) return;
  const e = sel.edges;
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < e.length; i += 4) {
    ctx.moveTo(ox + e[i], oy + e[i + 1]);
    ctx.lineTo(ox + e[i + 2], oy + e[i + 3]);
  }
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#ffffff';
  ctx.setLineDash([5, 5]);
  ctx.lineDashOffset = 0;
  ctx.stroke();
  ctx.strokeStyle = '#0f172a';
  ctx.lineDashOffset = dashOffset;
  ctx.stroke();
  ctx.restore();
}

export function selectionToMaskCanvas(sel: SelectionMask): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = sel.w; c.height = sel.h;
  const g = c.getContext('2d')!;
  const id = g.createImageData(sel.w, sel.h);
  for (let i = 0; i < sel.data.length; i++) {
    const v = sel.data[i];
    const p = i * 4;
    id.data[p] = id.data[p + 1] = id.data[p + 2] = v;
    id.data[p + 3] = 255;
  }
  g.putImageData(id, 0, 0);
  return c;
}

export function clearSelectedPixels(canvas: HTMLCanvasElement, sel: SelectionMask, layerX = 0, layerY = 0): void {
  const w = canvas.width, h = canvas.height;
  const g = canvas.getContext('2d')!;
  const id = g.getImageData(0, 0, w, h), d = id.data;
  for (let y = 0; y < h; y++) {
    const dy = Math.round(y + layerY);
    if (dy < 0 || dy >= sel.h) continue;
    for (let x = 0; x < w; x++) {
      const dx = Math.round(x + layerX);
      if (dx < 0 || dx >= sel.w) continue;
      const m = sel.data[dy * sel.w + dx];
      if (m > 0) d[(y * w + x) * 4 + 3] = Math.round(d[(y * w + x) * 4 + 3] * (1 - m / 255));
    }
  }
  g.putImageData(id, 0, 0);
}
