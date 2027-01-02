import { clamp } from './types';

export type LiquifyMode = 'push' | 'bloat' | 'pinch' | 'twirl' | 'twirlCCW' | 'reconstruct';

/** Displacement field on a compact grid (dx, dy in source pixel units) for smooth 60fps Liquify. */
export interface LiquifyField {
  w: number;
  h: number;
  gw: number;
  gh: number;
  dx: Float32Array;
  dy: Float32Array;
}

export function createLiquifyField(w: number, h: number, gridSize = 64): LiquifyField {
  const gw = Math.max(16, Math.min(96, gridSize));
  const gh = Math.max(16, Math.min(96, Math.round((gw * h) / Math.max(1, w))));
  return {
    w,
    h,
    gw,
    gh,
    dx: new Float32Array(gw * gh),
    dy: new Float32Array(gw * gh),
  };
}

export function resetLiquifyField(field: LiquifyField): void {
  field.dx.fill(0);
  field.dy.fill(0);
}

/** Apply one interactive Liquify brush dab directly to the displacement field. */
export function applyLiquifyBrush(
  field: LiquifyField,
  mode: LiquifyMode,
  px: number,
  py: number,
  prevX: number,
  prevY: number,
  radius: number,
  strength: number,
): void {
  const { w, h, gw, gh, dx, dy } = field;
  const r = Math.max(8, radius);
  const str = clamp(strength, 0.05, 1);
  const mvx = px - prevX;
  const mvy = py - prevY;
  const cellW = w / Math.max(1, gw - 1);
  const cellH = h / Math.max(1, gh - 1);

  const gx0 = Math.max(0, Math.floor((px - r) / cellW));
  const gx1 = Math.min(gw - 1, Math.ceil((px + r) / cellW));
  const gy0 = Math.max(0, Math.floor((py - r) / cellH));
  const gy1 = Math.min(gh - 1, Math.ceil((py + r) / cellH));

  for (let gy = gy0; gy <= gy1; gy++) {
    const sy = gy * cellH;
    for (let gx = gx0; gx <= gx1; gx++) {
      const sx = gx * cellW;
      const vx = sx - px;
      const vy = sy - py;
      const dist = Math.hypot(vx, vy);
      if (dist >= r) continue;
      const falloff = Math.pow(1 - dist / r, 1.6);
      const idx = gy * gw + gx;

      if (mode === 'push') {
        dx[idx] -= mvx * falloff * str * 0.9;
        dy[idx] -= mvy * falloff * str * 0.9;
      } else if (mode === 'bloat') {
        const s = falloff * str * 0.14;
        dx[idx] -= vx * s;
        dy[idx] -= vy * s;
      } else if (mode === 'pinch') {
        const s = falloff * str * 0.14;
        dx[idx] += vx * s;
        dy[idx] += vy * s;
      } else if (mode === 'twirl' || mode === 'twirlCCW') {
        const ang = (mode === 'twirl' ? 1 : -1) * falloff * str * 0.22;
        const c = Math.cos(ang), s = Math.sin(ang);
        const rx = vx * c - vy * s;
        const ry = vx * s + vy * c;
        dx[idx] += rx - vx;
        dy[idx] += ry - vy;
      } else if (mode === 'reconstruct') {
        const keep = 1 - falloff * str * 0.35;
        dx[idx] *= keep;
        dy[idx] *= keep;
      }
    }
  }
}

/** Render a source canvas warped through a LiquifyField using bilinear sampling. */
export function renderLiquify(
  src: HTMLCanvasElement,
  dst: HTMLCanvasElement,
  field: LiquifyField,
): HTMLCanvasElement {
  const w = src.width;
  const h = src.height;
  dst.width = w;
  dst.height = h;
  const sg = src.getContext('2d')!;
  const dg = dst.getContext('2d')!;
  const sData = sg.getImageData(0, 0, w, h).data;
  const outImg = dg.createImageData(w, h);
  const od = outImg.data;
  const { gw, gh, dx, dy } = field;
  const sxScale = (gw - 1) / Math.max(1, w);
  const syScale = (gh - 1) / Math.max(1, h);

  for (let y = 0; y < h; y++) {
    const gyf = y * syScale;
    const gy0 = Math.min(gh - 2, gyf | 0);
    const fy = gyf - gy0;
    const row0 = gy0 * gw;
    const row1 = row0 + gw;
    for (let x = 0; x < w; x++) {
      const gxf = x * sxScale;
      const gx0 = Math.min(gw - 2, gxf | 0);
      const fx = gxf - gx0;

      const i00 = row0 + gx0;
      const i10 = i00 + 1;
      const i01 = row1 + gx0;
      const i11 = i01 + 1;

      const offX = (dx[i00] * (1 - fx) + dx[i10] * fx) * (1 - fy) + (dx[i01] * (1 - fx) + dx[i11] * fx) * fy;
      const offY = (dy[i00] * (1 - fx) + dy[i10] * fx) * (1 - fy) + (dy[i01] * (1 - fx) + dy[i11] * fx) * fy;

      const sx = clamp(x + offX, 0, w - 1);
      const sy = clamp(y + offY, 0, h - 1);
      const x0 = sx | 0, y0 = sy | 0;
      const x1 = Math.min(w - 1, x0 + 1), y1 = Math.min(h - 1, y0 + 1);
      const tx = sx - x0, ty = sy - y0;
      const w00 = (1 - tx) * (1 - ty);
      const w10 = tx * (1 - ty);
      const w01 = (1 - tx) * ty;
      const w11 = tx * ty;

      const p00 = (y0 * w + x0) * 4;
      const p10 = (y0 * w + x1) * 4;
      const p01 = (y1 * w + x0) * 4;
      const p11 = (y1 * w + x1) * 4;
      const op = (y * w + x) * 4;
      od[op] = sData[p00] * w00 + sData[p10] * w10 + sData[p01] * w01 + sData[p11] * w11;
      od[op + 1] = sData[p00 + 1] * w00 + sData[p10 + 1] * w10 + sData[p01 + 1] * w01 + sData[p11 + 1] * w11;
      od[op + 2] = sData[p00 + 2] * w00 + sData[p10 + 2] * w10 + sData[p01 + 2] * w01 + sData[p11 + 2] * w11;
      od[op + 3] = sData[p00 + 3] * w00 + sData[p10 + 3] * w10 + sData[p01 + 3] * w01 + sData[p11 + 3] * w11;
    }
  }
  dg.putImageData(outImg, 0, 0);
  return dst;
}

export interface Point2D {
  x: number;
  y: number;
}

/** Solve 8x8 linear system via Gaussian elimination with partial pivoting. */
function solve8x8(A: number[][], b: number[]): number[] | null {
  const n = 8;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(M[r][col]) > Math.abs(M[pivot][col])) pivot = r;
    }
    if (Math.abs(M[pivot][col]) < 1e-10) return null;
    if (pivot !== col) [M[col], M[pivot]] = [M[pivot], M[col]];
    const div = M[col][col];
    for (let c = col; c <= n; c++) M[col][c] /= div;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const f = M[r][col];
      for (let c = col; c <= n; c++) M[r][c] -= f * M[col][c];
    }
  }
  return M.map((row) => row[n]);
}

/**
 * Compute 3x3 projective homography mapping dstQuad -> srcQuad (inverse map for sharp sampling).
 * Corners order: [top-left, top-right, bottom-right, bottom-left].
 */
export function computeHomography(dstQuad: Point2D[], srcQuad: Point2D[]): number[] | null {
  const A: number[][] = [];
  const b: number[] = [];
  for (let i = 0; i < 4; i++) {
    const x = dstQuad[i].x;
    const y = dstQuad[i].y;
    const u = srcQuad[i].x;
    const v = srcQuad[i].y;
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
    b.push(v);
  }
  const h = solve8x8(A, b);
  return h ? [...h, 1] : null;
}

/** Apply 4-corner perspective warp mapping the 4 draggable destination corners into rectangular output. */
export function applyPerspectiveWarp(
  src: HTMLCanvasElement,
  dstQuad: [Point2D, Point2D, Point2D, Point2D],
  dst?: HTMLCanvasElement,
): HTMLCanvasElement {
  const w = src.width;
  const h = src.height;
  const out = dst || document.createElement('canvas');
  out.width = w;
  out.height = h;
  const srcQuad: Point2D[] = [
    { x: 0, y: 0 },
    { x: w, y: 0 },
    { x: w, y: h },
    { x: 0, y: h },
  ];
  const H = computeHomography(dstQuad, srcQuad);
  if (!H) {
    out.getContext('2d')!.drawImage(src, 0, 0);
    return out;
  }

  const sData = src.getContext('2d')!.getImageData(0, 0, w, h).data;
  const og = out.getContext('2d')!;
  const oImg = og.createImageData(w, h);
  const od = oImg.data;
  const [h0, h1, h2, h3, h4, h5, h6, h7, h8] = H;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const denom = h6 * x + h7 * y + h8;
      if (Math.abs(denom) < 1e-6) continue;
      const u = (h0 * x + h1 * y + h2) / denom;
      const v = (h3 * x + h4 * y + h5) / denom;
      if (u < 0 || v < 0 || u >= w - 1 || v >= h - 1) continue;

      const x0 = u | 0, y0 = v | 0;
      const fx = u - x0, fy = v - y0;
      const w00 = (1 - fx) * (1 - fy);
      const w10 = fx * (1 - fy);
      const w01 = (1 - fx) * fy;
      const w11 = fx * fy;

      const p00 = (y0 * w + x0) * 4;
      const p10 = p00 + 4;
      const p01 = p00 + w * 4;
      const p11 = p01 + 4;
      const op = (y * w + x) * 4;
      od[op] = sData[p00] * w00 + sData[p10] * w10 + sData[p01] * w01 + sData[p11] * w11;
      od[op + 1] = sData[p00 + 1] * w00 + sData[p10 + 1] * w10 + sData[p01 + 1] * w01 + sData[p11 + 1] * w11;
      od[op + 2] = sData[p00 + 2] * w00 + sData[p10 + 2] * w10 + sData[p01 + 2] * w01 + sData[p11 + 2] * w11;
      od[op + 3] = sData[p00 + 3] * w00 + sData[p10 + 3] * w10 + sData[p01 + 3] * w01 + sData[p11 + 3] * w11;
    }
  }
  og.putImageData(oImg, 0, 0);
  return out;
}
