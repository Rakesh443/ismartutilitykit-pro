import { SelectionMask } from './selection';
import { clamp } from './types';

/**
 * Fast zero-download Content-Aware / Object Erase fill using iterative inward
 * boundary diffusion (Telea-inspired harmonic fill with subtle texture preservation).
 */
export function fastContentAwareFill(
  canvas: HTMLCanvasElement,
  sel: SelectionMask,
  layerX = 0,
  layerY = 0,
): void {
  const w = canvas.width, h = canvas.height;
  const g = canvas.getContext('2d')!;
  const img = g.getImageData(0, 0, w, h);
  const d = img.data;

  // Build local binary mask (1 = hole to fill, 0 = known pixel)
  const hole = new Uint8Array(w * h);
  let minX = w, minY = h, maxX = 0, maxY = 0, count = 0;
  for (let y = 0; y < h; y++) {
    const dy = Math.round(y + layerY);
    if (dy < 0 || dy >= sel.h) continue;
    for (let x = 0; x < w; x++) {
      const dx = Math.round(x + layerX);
      if (dx < 0 || dx >= sel.w) continue;
      if (sel.data[dy * sel.w + dx] > 100) {
        hole[y * w + x] = 1;
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
        count++;
      }
    }
  }
  if (!count) return;

  // Pad bbox for boundary sampling
  const bx0 = Math.max(0, minX - 2), by0 = Math.max(0, minY - 2);
  const bx1 = Math.min(w - 1, maxX + 2), by1 = Math.min(h - 1, maxY + 2);

  // Float buffer for smooth propagation without uint8 banding
  const buf = new Float32Array(w * h * 4);
  for (let i = 0; i < d.length; i++) buf[i] = d[i];

  // Phase 1: Onion-peel inward initialization from known neighbors
  const known = new Uint8Array(w * h);
  for (let i = 0; i < hole.length; i++) known[i] = hole[i] ? 0 : 1;

  let remaining = count;
  let guard = 0;
  while (remaining > 0 && guard < 400) {
    guard++;
    const updates: number[] = [];
    for (let y = by0; y <= by1; y++) {
      for (let x = bx0; x <= bx1; x++) {
        const idx = y * w + x;
        if (known[idx]) continue;
        let r = 0, gr = 0, b = 0, a = 0, n = 0;
        for (let oy = -1; oy <= 1; oy++) {
          for (let ox = -1; ox <= 1; ox++) {
            if (!ox && !oy) continue;
            const nx = x + ox, ny = y + oy;
            if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
            const ni = ny * w + nx;
            if (!known[ni]) continue;
            const wt = !ox || !oy ? 1.4 : 1.0;
            const p = ni * 4;
            r += buf[p] * wt; gr += buf[p + 1] * wt; b += buf[p + 2] * wt; a += buf[p + 3] * wt;
            n += wt;
          }
        }
        if (n > 0) {
          const p = idx * 4;
          buf[p] = r / n; buf[p + 1] = gr / n; buf[p + 2] = b / n; buf[p + 3] = a / n;
          updates.push(idx);
        }
      }
    }
    if (!updates.length) break;
    for (const idx of updates) { known[idx] = 1; remaining--; }
  }

  // Phase 2: Gauss-Seidel harmonic smoothing inside the hole
  for (let it = 0; it < 20; it++) {
    for (let y = by0; y <= by1; y++) {
      for (let x = bx0; x <= bx1; x++) {
        const idx = y * w + x;
        if (!hole[idx]) continue;
        let r = 0, gr = 0, b = 0, n = 0;
        if (x > 0) { const p = (idx - 1) * 4; r += buf[p]; gr += buf[p + 1]; b += buf[p + 2]; n++; }
        if (x < w - 1) { const p = (idx + 1) * 4; r += buf[p]; gr += buf[p + 1]; b += buf[p + 2]; n++; }
        if (y > 0) { const p = (idx - w) * 4; r += buf[p]; gr += buf[p + 1]; b += buf[p + 2]; n++; }
        if (y < h - 1) { const p = (idx + w) * 4; r += buf[p]; gr += buf[p + 1]; b += buf[p + 2]; n++; }
        if (n > 0) {
          const p = idx * 4;
          buf[p] = r / n; buf[p + 1] = gr / n; buf[p + 2] = b / n;
        }
      }
    }
  }

  // Subtle organic grain blend so filled patches don't look plastic
  for (let i = 0; i < hole.length; i++) {
    if (!hole[i]) continue;
    const p = i * 4;
    const grain = ((((i * 2654435761) >>> 24) / 255) - 0.5) * 4.5;
    d[p] = clamp(Math.round(buf[p] + grain), 0, 255);
    d[p + 1] = clamp(Math.round(buf[p + 1] + grain), 0, 255);
    d[p + 2] = clamp(Math.round(buf[p + 2] + grain), 0, 255);
    d[p + 3] = clamp(Math.round(buf[p + 3]), 0, 255);
  }
  g.putImageData(img, 0, 0);
}
