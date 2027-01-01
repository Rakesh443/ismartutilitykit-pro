import { BrushState, clamp } from './types';
import { SelectionMask } from './selection';

function hexToRgb(h: string): [number, number, number] {
  const s = h.replace('#', '');
  return [parseInt(s.slice(0, 2), 16) || 0, parseInt(s.slice(2, 4), 16) || 0, parseInt(s.slice(4, 6), 16) || 0];
}

function maskAlpha(sel: SelectionMask | null, x: number, y: number): number {
  if (!sel) return 1;
  const ix = Math.round(x), iy = Math.round(y);
  if (ix < 0 || iy < 0 || ix >= sel.w || iy >= sel.h) return 0;
  return sel.data[iy * sel.w + ix] / 255;
}

/** Soft/hard radial brush dab (paint or erase or layer-mask paint) */
export function stampBrushDab(
  canvas: HTMLCanvasElement,
  cx: number,
  cy: number,
  radius: number,
  color: string,
  opacity: number,
  hardness: number,
  erase: boolean,
  sel: SelectionMask | null,
  layerX = 0,
  layerY = 0,
): void {
  const r = Math.max(1, radius);
  const g = canvas.getContext('2d')!;
  g.save();
  if (sel) {
    // Clip cleanly to active selection using temporary alpha mask
    const tc = document.createElement('canvas');
    const pad = Math.ceil(r) + 2;
    const x0 = Math.max(0, Math.floor(cx - pad)), y0 = Math.max(0, Math.floor(cy - pad));
    const x1 = Math.min(canvas.width, Math.ceil(cx + pad)), y1 = Math.min(canvas.height, Math.ceil(cy + pad));
    const tw = x1 - x0, th = y1 - y0;
    if (tw <= 0 || th <= 0) { g.restore(); return; }
    tc.width = tw; tc.height = th;
    const tg = tc.getContext('2d')!;
    const [cr, cg, cb] = hexToRgb(color);
    const id = tg.createImageData(tw, th);
    const hardStop = clamp(hardness, 0, 0.98);
    for (let y = 0; y < th; y++) {
      for (let x = 0; x < tw; x++) {
        const px = x0 + x, py = y0 + y;
        const dist = Math.hypot(px - cx, py - cy) / r;
        if (dist > 1) continue;
        const fall = dist <= hardStop ? 1 : 1 - (dist - hardStop) / (1 - hardStop);
        const sa = maskAlpha(sel, px + layerX, py + layerY);
        const a = Math.round(fall * fall * opacity * sa * 255);
        const p = (y * tw + x) * 4;
        id.data[p] = cr; id.data[p + 1] = cg; id.data[p + 2] = cb; id.data[p + 3] = a;
      }
    }
    tg.putImageData(id, 0, 0);
    g.globalCompositeOperation = erase ? 'destination-out' : 'source-over';
    g.drawImage(tc, x0, y0);
  } else {
    const [cr, cg, cb] = hexToRgb(color);
    const grad = g.createRadialGradient(cx, cy, r * clamp(hardness, 0, 0.98), cx, cy, r);
    if (erase) {
      g.globalCompositeOperation = 'destination-out';
      grad.addColorStop(0, `rgba(0,0,0,${opacity})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
    } else {
      grad.addColorStop(0, `rgba(${cr},${cg},${cb},${opacity})`);
      grad.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
    }
    g.fillStyle = grad;
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

export function strokeBrushSegment(
  canvas: HTMLCanvasElement,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  radius: number,
  color: string,
  opacity: number,
  hardness: number,
  erase: boolean,
  sel: SelectionMask | null,
  layerX = 0,
  layerY = 0,
): void {
  const dist = Math.hypot(x1 - x0, y1 - y0);
  const step = Math.max(1, radius * 0.25);
  const count = Math.max(1, Math.ceil(dist / step));
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    stampBrushDab(canvas, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, radius, color, opacity, hardness, erase, sel, layerX, layerY);
  }
}

/** Retouch tools: Dodge / Burn / Sponge / Blur / Sharpen / Smudge / Spot Heal / Clone Stamp */
export function applyRetouchDab(
  mode: 'clone' | 'heal' | 'dodge' | 'burn' | 'sponge' | 'smudge' | 'blurbrush',
  canvas: HTMLCanvasElement,
  cx: number,
  cy: number,
  radius: number,
  strength: number,
  sel: SelectionMask | null,
  opts: {
    layerX?: number;
    layerY?: number;
    cloneOffset?: { dx: number; dy: number } | null;
    prevX?: number;
    prevY?: number;
  } = {},
): void {
  const w = canvas.width, h = canvas.height;
  const r = Math.max(2, Math.round(radius));
  const x0 = Math.max(0, Math.floor(cx - r)), y0 = Math.max(0, Math.floor(cy - r));
  const x1 = Math.min(w, Math.ceil(cx + r)), y1 = Math.min(h, Math.ceil(cy + r));
  const bw = x1 - x0, bh = y1 - y0;
  if (bw <= 0 || bh <= 0) return;

  const g = canvas.getContext('2d')!;
  const id = g.getImageData(x0, y0, bw, bh);
  const d = id.data;
  const srcCopy = new Uint8ClampedArray(d);
  const lx = opts.layerX ?? 0, ly = opts.layerY ?? 0;

  let cloneData: Uint8ClampedArray | null = null;
  let csx = 0, csy = 0;
  if (mode === 'clone' && opts.cloneOffset) {
    csx = Math.round(x0 + opts.cloneOffset.dx);
    csy = Math.round(y0 + opts.cloneOffset.dy);
    if (csx >= 0 && csy >= 0 && csx + bw <= w && csy + bh <= h) {
      cloneData = g.getImageData(csx, csy, bw, bh).data;
    } else {
      // Safe clamped sample for edges
      cloneData = new Uint8ClampedArray(bw * bh * 4);
      const full = g.getImageData(0, 0, w, h).data;
      for (let yy = 0; yy < bh; yy++) {
        for (let xx = 0; xx < bw; xx++) {
          const sx = clamp(csx + xx, 0, w - 1), sy = clamp(csy + yy, 0, h - 1);
          const sp = (sy * w + sx) * 4, dp = (yy * bw + xx) * 4;
          cloneData[dp] = full[sp]; cloneData[dp + 1] = full[sp + 1]; cloneData[dp + 2] = full[sp + 2]; cloneData[dp + 3] = full[sp + 3];
        }
      }
    }
  }

  // Average perimeter color for quick Spot Healing
  let healR = 0, healG = 0, healB = 0, healN = 0;
  if (mode === 'heal') {
    for (let y = 0; y < bh; y++) {
      for (let x = 0; x < bw; x++) {
        const dist = Math.hypot(x0 + x - cx, y0 + y - cy) / r;
        if (dist >= 0.8 && dist <= 1.02) {
          const p = (y * bw + x) * 4;
          if (srcCopy[p + 3] > 0) {
            healR += srcCopy[p]; healG += srcCopy[p + 1]; healB += srcCopy[p + 2]; healN++;
          }
        }
      }
    }
    if (healN > 0) { healR /= healN; healG /= healN; healB /= healN; }
  }

  const smDx = mode === 'smudge' && opts.prevX !== undefined ? cx - opts.prevX : 0;
  const smDy = mode === 'smudge' && opts.prevY !== undefined ? cy - opts.prevY : 0;

  for (let y = 0; y < bh; y++) {
    for (let x = 0; x < bw; x++) {
      const px = x0 + x, py = y0 + y;
      const dist = Math.hypot(px - cx, py - cy) / r;
      if (dist > 1) continue;
      const fall = (1 - dist * dist) * strength * maskAlpha(sel, px + lx, py + ly);
      if (fall <= 0) continue;
      const p = (y * bw + x) * 4;

      if (mode === 'clone' && cloneData) {
        d[p] = d[p] + (cloneData[p] - d[p]) * fall;
        d[p + 1] = d[p + 1] + (cloneData[p + 1] - d[p + 1]) * fall;
        d[p + 2] = d[p + 2] + (cloneData[p + 2] - d[p + 2]) * fall;
        d[p + 3] = Math.max(d[p + 3], Math.round(cloneData[p + 3] * fall));
      } else if (mode === 'heal' && healN > 0) {
        // Blend perimeter mean + subtle high-frequency retention for smooth blemish removal
        const nx = clamp(x + Math.round((Math.sin(px * 12.98 + py * 78.23) * 0.5)), 0, bw - 1);
        const ny = clamp(y + Math.round((Math.cos(px * 45.16 + py * 19.31) * 0.5)), 0, bh - 1);
        const np = (ny * bw + nx) * 4;
        const tr = healR * 0.8 + srcCopy[np] * 0.2;
        const tg = healG * 0.8 + srcCopy[np + 1] * 0.2;
        const tb = healB * 0.8 + srcCopy[np + 2] * 0.2;
        d[p] = d[p] + (tr - d[p]) * fall;
        d[p + 1] = d[p + 1] + (tg - d[p + 1]) * fall;
        d[p + 2] = d[p + 2] + (tb - d[p + 2]) * fall;
      } else if (mode === 'dodge') {
        const f = 1 + fall * 0.35;
        d[p] = clamp(d[p] * f + fall * 10, 0, 255);
        d[p + 1] = clamp(d[p + 1] * f + fall * 10, 0, 255);
        d[p + 2] = clamp(d[p + 2] * f + fall * 10, 0, 255);
      } else if (mode === 'burn') {
        const f = 1 - fall * 0.3;
        d[p] = clamp(d[p] * f, 0, 255);
        d[p + 1] = clamp(d[p + 1] * f, 0, 255);
        d[p + 2] = clamp(d[p + 2] * f, 0, 255);
      } else if (mode === 'sponge') {
        const lum = 0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2];
        const satF = 1 + fall * 0.5;
        d[p] = clamp(lum + (d[p] - lum) * satF, 0, 255);
        d[p + 1] = clamp(lum + (d[p + 1] - lum) * satF, 0, 255);
        d[p + 2] = clamp(lum + (d[p + 2] - lum) * satF, 0, 255);
      } else if (mode === 'smudge') {
        const sx = clamp(Math.round(x - smDx * 0.8), 0, bw - 1);
        const sy = clamp(Math.round(y - smDy * 0.8), 0, bh - 1);
        const sp = (sy * bw + sx) * 4;
        d[p] = d[p] + (srcCopy[sp] - d[p]) * fall * 0.65;
        d[p + 1] = d[p + 1] + (srcCopy[sp + 1] - d[p + 1]) * fall * 0.65;
        d[p + 2] = d[p + 2] + (srcCopy[sp + 2] - d[p + 2]) * fall * 0.65;
      } else if (mode === 'blurbrush') {
        let ar = 0, ag = 0, ab = 0, cnt = 0;
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            const nx = clamp(x + dx, 0, bw - 1), ny = clamp(y + dy, 0, bh - 1);
            const sp = (ny * bw + nx) * 4;
            ar += srcCopy[sp]; ag += srcCopy[sp + 1]; ab += srcCopy[sp + 2]; cnt++;
          }
        }
        d[p] = d[p] + (ar / cnt - d[p]) * fall;
        d[p + 1] = d[p + 1] + (ag / cnt - d[p + 1]) * fall;
        d[p + 2] = d[p + 2] + (ab / cnt - d[p + 2]) * fall;
      }
    }
  }
  g.putImageData(id, x0, y0);
}

/** Paint linear / radial / conic gradient onto a raster layer or mask */
export function drawGradientFill(
  canvas: HTMLCanvasElement,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  brush: BrushState,
  sel: SelectionMask | null,
  layerX = 0,
  layerY = 0,
): void {
  const tc = document.createElement('canvas');
  tc.width = canvas.width; tc.height = canvas.height;
  const tg = tc.getContext('2d')!;
  let grad: CanvasGradient;
  if (brush.gradientType === 'radial') {
    const r = Math.max(4, Math.hypot(x1 - x0, y1 - y0));
    grad = tg.createRadialGradient(x0, y0, 0, x0, y0, r);
  } else if (brush.gradientType === 'conic' && typeof tg.createConicGradient === 'function') {
    const ang = Math.atan2(y1 - y0, x1 - x0);
    grad = tg.createConicGradient(ang, x0, y0);
  } else {
    grad = tg.createLinearGradient(x0, y0, x1, y1);
  }
  grad.addColorStop(0, brush.color);
  grad.addColorStop(1, brush.bgColor);
  tg.fillStyle = grad;
  tg.globalAlpha = brush.opacity;
  tg.fillRect(0, 0, tc.width, tc.height);

  if (sel) {
    const id = tg.getImageData(0, 0, tc.width, tc.height), d = id.data;
    for (let y = 0; y < tc.height; y++) {
      for (let x = 0; x < tc.width; x++) {
        const a = maskAlpha(sel, x + layerX, y + layerY);
        d[(y * tc.width + x) * 4 + 3] = Math.round(d[(y * tc.width + x) * 4 + 3] * a);
      }
    }
    tg.putImageData(id, 0, 0);
  }
  canvas.getContext('2d')!.drawImage(tc, 0, 0);
}
