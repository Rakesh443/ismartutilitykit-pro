import { Adjustments, HSL_BANDS, Lut3D, clamp, defaultAdjustments } from './types';

export function buildCurveLUT(pts: number[]): Uint8ClampedArray {
  const lut = new Uint8ClampedArray(256);
  const xs = [0, 64, 128, 192, 255];
  const ys = pts.map((v) => clamp(v, 0, 255));
  for (let x = 0; x < 256; x++) {
    let s = 0;
    while (s < 3 && x > xs[s + 1]) s++;
    const x0 = xs[s], x1 = xs[s + 1];
    const t = (x - x0) / Math.max(1, x1 - x0);
    const y0 = ys[Math.max(0, s - 1)], y1 = ys[s], y2 = ys[s + 1], y3 = ys[Math.min(4, s + 2)];
    const t2 = t * t, t3 = t2 * t;
    const v = 0.5 * (2 * y1 + (-y0 + y2) * t + (2 * y0 - 5 * y1 + 4 * y2 - y3) * t2 + (-y0 + 3 * y1 - 3 * y2 + y3) * t3);
    lut[x] = Math.round(clamp(v, 0, 255));
  }
  return lut;
}

export function buildLevelsLUT(lv: Adjustments['levels']): Uint8ClampedArray {
  const lut = new Uint8ClampedArray(256);
  const range = Math.max(1, lv.white - lv.black);
  const outRange = lv.outWhite - lv.outBlack;
  const invG = 1 / clamp(lv.gamma || 1, 0.1, 5);
  for (let i = 0; i < 256; i++) {
    const n = clamp((i - lv.black) / range, 0, 1);
    const g = Math.pow(n, invG);
    lut[i] = Math.round(clamp(lv.outBlack + g * outRange, 0, 255));
  }
  return lut;
}

export function isAdjNeutral(adj: Partial<Adjustments>): boolean {
  const d = defaultAdjustments();
  const c = { ...d, ...adj };
  const lin = [0, 64, 128, 192, 255];
  if (
    c.exposure || c.brightness || c.contrast || c.saturation || c.vibrance ||
    c.temp || c.tint || c.hue || c.shadows || c.highlights || c.clarity ||
    c.sharpness || c.blur || c.vignette || c.grain || c.fade || c.fx !== 'none'
  ) return false;
  if (c.curves.master.some((v, i) => v !== lin[i])) return false;
  if (c.curves.r.some((v, i) => v !== lin[i])) return false;
  if (c.curves.g.some((v, i) => v !== lin[i])) return false;
  if (c.curves.b.some((v, i) => v !== lin[i])) return false;
  const lv = c.levels;
  if (lv.black !== 0 || lv.white !== 255 || lv.gamma !== 1 || lv.outBlack !== 0 || lv.outWhite !== 255) return false;
  for (const band of HSL_BANDS) {
    const b = c.hsl[band.key];
    if (b && (b.h || b.s || b.l)) return false;
  }
  const w = c.wheels;
  if (
    w.shadows.r || w.shadows.g || w.shadows.b || w.shadows.lum ||
    w.midtones.r || w.midtones.g || w.midtones.b || w.midtones.lum ||
    w.highlights.r || w.highlights.g || w.highlights.b || w.highlights.lum
  ) return false;
  return true;
}

export function applyConvolution(data: Uint8ClampedArray, w: number, h: number, kernel: number[], strength: number): void {
  const src = new Uint8ClampedArray(data);
  const s = clamp(strength, 0, 1);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      let r = 0, g = 0, b = 0, k = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const i = ((y + dy) * w + (x + dx)) * 4;
          const wt = kernel[k++];
          r += src[i] * wt;
          g += src[i + 1] * wt;
          b += src[i + 2] * wt;
        }
      }
      const idx = (y * w + x) * 4;
      data[idx] = clamp(src[idx] * (1 - s) + r * s, 0, 255);
      data[idx + 1] = clamp(src[idx + 1] * (1 - s) + g * s, 0, 255);
      data[idx + 2] = clamp(src[idx + 2] * (1 - s) + b * s, 0, 255);
    }
  }
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [h * 60, s, l];
}

function hue2rgb(p: number, q: number, t: number): number {
  if (t < 0) t += 1;
  if (t > 1) t -= 1;
  if (t < 1 / 6) return p + (q - p) * 6 * t;
  if (t < 1 / 2) return q;
  if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
  return p;
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  h = ((h % 360) + 360) % 360;
  if (s <= 0) {
    const v = Math.round(clamp(l * 255, 0, 255));
    return [v, v, v];
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hn = h / 360;
  return [
    hue2rgb(p, q, hn + 1 / 3) * 255,
    hue2rgb(p, q, hn) * 255,
    hue2rgb(p, q, hn - 1 / 3) * 255,
  ];
}

function hexToRgb(h: string): [number, number, number] {
  const s = h.replace('#', '');
  return [parseInt(s.slice(0, 2), 16) || 0, parseInt(s.slice(2, 4), 16) || 0, parseInt(s.slice(4, 6), 16) || 0];
}

function sampleCubeLut(lut: Lut3D, r: number, g: number, b: number): [number, number, number] {
  const n = lut.size;
  const m = n - 1;
  const fr = clamp(r / 255, 0, 1) * m;
  const fg = clamp(g / 255, 0, 1) * m;
  const fb = clamp(b / 255, 0, 1) * m;
  const r0 = Math.floor(fr), g0 = Math.floor(fg), b0 = Math.floor(fb);
  const r1 = Math.min(m, r0 + 1), g1 = Math.min(m, g0 + 1), b1 = Math.min(m, b0 + 1);
  const dr = fr - r0, dg = fg - g0, db = fb - b0;
  const idx = (ri: number, gi: number, bi: number) => (bi * n * n + gi * n + ri) * 3;
  const d = lut.data;
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  const out: [number, number, number] = [0, 0, 0];
  for (let c = 0; c < 3; c++) {
    const c000 = d[idx(r0, g0, b0) + c], c100 = d[idx(r1, g0, b0) + c];
    const c010 = d[idx(r0, g1, b0) + c], c110 = d[idx(r1, g1, b0) + c];
    const c001 = d[idx(r0, g0, b1) + c], c101 = d[idx(r1, g0, b1) + c];
    const c011 = d[idx(r0, g1, b1) + c], c111 = d[idx(r1, g1, b1) + c];
    const c00 = lerp(c000, c100, dr), c10 = lerp(c010, c110, dr);
    const c01 = lerp(c001, c101, dr), c11 = lerp(c011, c111, dr);
    out[c] = lerp(lerp(c00, c10, dg), lerp(c01, c11, dg), db) * 255;
  }
  return out;
}

/** Parse Adobe/Resolve `.cube` 3D LUT text file */
export function parseCubeLut(text: string, name = 'Custom LUT'): Lut3D {
  let size = 0;
  let title = name;
  const vals: number[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    if (line.toUpperCase().startsWith('TITLE')) {
      title = line.replace(/^TITLE\s+/i, '').replace(/^"|"$/g, '').trim() || name;
    } else if (line.toUpperCase().startsWith('LUT_3D_SIZE')) {
      size = parseInt(line.split(/\s+/)[1], 10);
    } else if (line.toUpperCase().startsWith('DOMAIN_')) {
      continue;
    } else {
      const parts = line.split(/\s+/);
      if (parts.length >= 3) {
        const a = parseFloat(parts[0]), b = parseFloat(parts[1]), c = parseFloat(parts[2]);
        if (!Number.isNaN(a) && !Number.isNaN(b) && !Number.isNaN(c)) {
          vals.push(a, b, c);
        }
      }
    }
  }
  if (!size || size < 2 || size > 65 || vals.length < size * size * size * 3) {
    throw new Error('Invalid or unsupported .cube 3D LUT (need LUT_3D_SIZE 2..65 and full RGB table)');
  }
  return { name: title, size, data: new Float32Array(vals.slice(0, size * size * size * 3)) };
}

/** Export current adjustments as a portable `.cube` 3D LUT (size 17 or 33) */
export function exportCubeLut(adj: Adjustments, activeLut: Lut3D | null, size = 17, title = 'iSmartUtilityKit Grade'): string {
  const n = size * size * size;
  const rgba = new Uint8ClampedArray(n * 4);
  let p = 0;
  for (let b = 0; b < size; b++) {
    for (let g = 0; g < size; g++) {
      for (let r = 0; r < size; r++) {
        rgba[p++] = Math.round((r / (size - 1)) * 255);
        rgba[p++] = Math.round((g / (size - 1)) * 255);
        rgba[p++] = Math.round((b / (size - 1)) * 255);
        rgba[p++] = 255;
      }
    }
  }
  const lutAdj: Adjustments = { ...adj, sharpness: 0, blur: 0, vignette: 0, grain: 0, clarity: 0 };
  applyColorPipelineToData(rgba, n, 1, lutAdj, activeLut, false);
  const lines: string[] = [`TITLE "${title.replace(/"/g, "'")}"`, `LUT_3D_SIZE ${size}`, ''];
  for (let i = 0; i < rgba.length; i += 4) {
    lines.push(`${(rgba[i] / 255).toFixed(6)} ${(rgba[i + 1] / 255).toFixed(6)} ${(rgba[i + 2] / 255).toFixed(6)}`);
  }
  return lines.join('\n') + '\n';
}

export function applyColorPipelineToData(
  d: Uint8ClampedArray,
  w: number,
  h: number,
  adj: Adjustments,
  activeLut: Lut3D | null,
  doSpatial = true,
): void {
  if (doSpatial) {
    if (adj.sharpness > 0) {
      applyConvolution(d, w, h, [0, -1, 0, -1, 5, -1, 0, -1, 0], clamp(adj.sharpness / 100, 0, 1));
    }
    if (adj.clarity > 0) {
      applyConvolution(d, w, h, [-0.5, -0.5, -0.5, -0.5, 5, -0.5, -0.5, -0.5, -0.5], clamp((adj.clarity / 100) * 0.45, 0, 0.45));
    }
    if (adj.fx === 'sketch') {
      const copy = new Uint8ClampedArray(d);
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const idx = (y * w + x) * 4;
          const l = 0.299 * copy[idx] + 0.587 * copy[idx + 1] + 0.114 * copy[idx + 2];
          const lr = 0.299 * copy[idx + 4] + 0.587 * copy[idx + 5] + 0.114 * copy[idx + 6];
          const ld = 0.299 * copy[idx + w * 4] + 0.587 * copy[idx + w * 4 + 1] + 0.114 * copy[idx + w * 4 + 2];
          const e = clamp(255 - (Math.abs(l - lr) + Math.abs(l - ld)) * 4.5, 0, 255);
          d[idx] = d[idx + 1] = d[idx + 2] = e;
        }
      }
    }
  }

  const lutM = buildCurveLUT(adj.curves.master);
  const lutR = buildCurveLUT(adj.curves.r);
  const lutG = buildCurveLUT(adj.curves.g);
  const lutB = buildCurveLUT(adj.curves.b);
  const lvLut = buildLevelsLUT(adj.levels);

  const expMul = Math.pow(2, adj.exposure / 50);
  const brAdd = adj.brightness * 2.1;
  const cf = (259 * (adj.contrast * 1.9 + 255)) / (255 * (259 - adj.contrast * 1.9));
  const satMul = 1 + adj.saturation / 100;
  const vib = adj.vibrance / 100;
  const fade = adj.fade * 0.65;
  const grain = adj.grain * 0.7;
  const d1 = hexToRgb(adj.duo1);
  const d2 = hexToRgb(adj.duo2);
  const hueRad = (adj.hue * Math.PI) / 180;
  const cosH = Math.cos(hueRad), sinH = Math.sin(hueRad);

  const hasHsl = HSL_BANDS.some((b) => {
    const a = adj.hsl[b.key];
    return a && (a.h !== 0 || a.s !== 0 || a.l !== 0);
  });
  const ws = adj.wheels.shadows, wm = adj.wheels.midtones, wh = adj.wheels.highlights;
  const hasWheels = !!(
    ws.r || ws.g || ws.b || ws.lum ||
    wm.r || wm.g || wm.b || wm.lum ||
    wh.r || wh.g || wh.b || wh.lum
  );
  const lutAmt = activeLut ? clamp(adj.lutStrength / 100, 0, 1) : 0;

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    let r = d[i] * expMul + brAdd;
    let g = d[i + 1] * expMul + brAdd;
    let b = d[i + 2] * expMul + brAdd;

    // Temperature / tint
    r += adj.temp * 0.9 + adj.tint * 0.3;
    g -= adj.tint * 0.6;
    b -= adj.temp * 0.9;

    // Contrast
    r = cf * (r - 128) + 128;
    g = cf * (g - 128) + 128;
    b = cf * (b - 128) + 128;

    // Shadows / Highlights
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    if (adj.shadows) {
      const sh = (1 - clamp(lum, 0, 1)) ** 2 * adj.shadows * 1.1;
      r += sh; g += sh; b += sh;
    }
    if (adj.highlights) {
      const hl = clamp(lum, 0, 1) ** 2 * adj.highlights * 1.1;
      r += hl; g += hl; b += hl;
    }

    // 3-Way Color Wheels (Lift / Gamma / Gain)
    if (hasWheels) {
      const l = clamp((0.299 * r + 0.587 * g + 0.114 * b) / 255, 0, 1);
      const wSh = (1 - l) * (1 - l);
      const wHl = l * l;
      const wMd = 1 - Math.abs(l - 0.5) * 2;
      r += (ws.r + ws.lum) * wSh * 0.85 + (wm.r + wm.lum) * wMd * 0.85 + (wh.r + wh.lum) * wHl * 0.85;
      g += (ws.g + ws.lum) * wSh * 0.85 + (wm.g + wm.lum) * wMd * 0.85 + (wh.g + wh.lum) * wHl * 0.85;
      b += (ws.b + ws.lum) * wSh * 0.85 + (wm.b + wm.lum) * wMd * 0.85 + (wh.b + wh.lum) * wHl * 0.85;
    }

    // Global Hue rotation matrix
    if (adj.hue) {
      const nr = r * (0.213 + cosH * 0.787 - sinH * 0.213) + g * (0.715 - cosH * 0.715 - sinH * 0.715) + b * (0.072 - cosH * 0.072 + sinH * 0.928);
      const ng = r * (0.213 - cosH * 0.213 + sinH * 0.143) + g * (0.715 + cosH * 0.285 + sinH * 0.14) + b * (0.072 - cosH * 0.072 - sinH * 0.283);
      const nb = r * (0.213 - cosH * 0.213 - sinH * 0.787) + g * (0.715 - cosH * 0.715 + sinH * 0.715) + b * (0.072 + cosH * 0.928 + sinH * 0.072);
      r = nr; g = ng; b = nb;
    }

    // 8-band HSL Mixer
    if (hasHsl) {
      const [h, s, l] = rgbToHsl(clamp(r, 0, 255), clamp(g, 0, 255), clamp(b, 0, 255));
      if (s > 0.03) {
        let dh = 0, ds = 0, dl = 0;
        for (const band of HSL_BANDS) {
          const ba = adj.hsl[band.key];
          if (!ba || (!ba.h && !ba.s && !ba.l)) continue;
          let dist = Math.abs(h - band.center);
          if (dist > 180) dist = 360 - dist;
          if (dist < 48) {
            const wt = (1 - dist / 48) * (1 - dist / 48);
            dh += ba.h * 0.45 * wt;
            ds += (ba.s / 100) * wt;
            dl += (ba.l / 200) * wt;
          }
        }
        if (dh || ds || dl) {
          const [hr, hg, hb] = hslToRgb(h + dh, clamp(s + ds * s, 0, 1), clamp(l + dl * Math.min(1, s * 2), 0, 1));
          r = hr; g = hg; b = hb;
        }
      }
    }

    // Saturation + Vibrance
    const l2 = 0.299 * r + 0.587 * g + 0.114 * b;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    const sm = satMul + vib * (1 - (mx - mn) / 255);
    r = l2 + (r - l2) * sm;
    g = l2 + (g - l2) * sm;
    b = l2 + (b - l2) * sm;

    // Special FX modes
    if (adj.fx === 'bw') { r = g = b = l2; }
    else if (adj.fx === 'sepia') {
      const rr = r * 0.393 + g * 0.769 + b * 0.189;
      const gg = r * 0.349 + g * 0.686 + b * 0.168;
      const bb = r * 0.272 + g * 0.534 + b * 0.131;
      r = rr; g = gg; b = bb;
    } else if (adj.fx === 'invert') {
      r = 255 - r; g = 255 - g; b = 255 - b;
    } else if (adj.fx === 'duotone') {
      const t = clamp(l2 / 255, 0, 1);
      r = d1[0] + (d2[0] - d1[0]) * t;
      g = d1[1] + (d2[1] - d1[1]) * t;
      b = d1[2] + (d2[2] - d1[2]) * t;
    } else if (adj.fx === 'posterize') {
      const lv = Math.max(2, adj.posterize || 6) - 1;
      r = Math.round((r / 255) * lv) / lv * 255;
      g = Math.round((g / 255) * lv) / lv * 255;
      b = Math.round((b / 255) * lv) / lv * 255;
    }

    // Levels -> Per-channel Curves -> Master Curve
    r = lutM[lutR[lvLut[Math.round(clamp(r, 0, 255))]]];
    g = lutM[lutG[lvLut[Math.round(clamp(g, 0, 255))]]];
    b = lutM[lutB[lvLut[Math.round(clamp(b, 0, 255))]]];

    // Optional .cube 3D LUT
    if (activeLut && lutAmt > 0) {
      const [lr, lg, lb] = sampleCubeLut(activeLut, r, g, b);
      r = r + (lr - r) * lutAmt;
      g = g + (lg - g) * lutAmt;
      b = b + (lb - b) * lutAmt;
    }

    if (fade) {
      r = r * (1 - fade / 140) + fade;
      g = g * (1 - fade / 140) + fade;
      b = b * (1 - fade / 140) + fade;
    }
    if (grain && doSpatial) {
      const n = (((i * 2654435761) >>> 24) / 255 - 0.5) * grain;
      r += n; g += n; b += n;
    }

    d[i] = clamp(r, 0, 255);
    d[i + 1] = clamp(g, 0, 255);
    d[i + 2] = clamp(b, 0, 255);
  }
}

export function makeSamplePhotoCanvas(w = 960, h = 600): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  const sky = g.createLinearGradient(0, 0, 0, h * 0.65);
  sky.addColorStop(0, '#0f172a');
  sky.addColorStop(0.45, '#3b82f6');
  sky.addColorStop(0.82, '#fb923c');
  sky.addColorStop(1, '#fef08a');
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);

  const sun = g.createRadialGradient(w * 0.66, h * 0.42, 18, w * 0.66, h * 0.42, 220);
  sun.addColorStop(0, 'rgba(255,253,230,1)');
  sun.addColorStop(0.28, 'rgba(253,224,71,0.75)');
  sun.addColorStop(1, 'rgba(251,146,60,0)');
  g.fillStyle = sun;
  g.fillRect(0, 0, w, h);

  g.fillStyle = 'rgba(255,255,255,0.22)';
  [[140, 120, 180, 30], [360, 155, 240, 26], [720, 100, 200, 24]].forEach(([x, y, rw, rh]) => {
    g.beginPath();
    g.ellipse(x, y, rw, rh, 0, 0, Math.PI * 2);
    g.fill();
  });

  const ridge = (yBase: number, amp: number, freq: number, col: string, seed: number) => {
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(0, h);
    for (let x = 0; x <= w; x += 12) {
      const y = yBase - Math.abs(Math.sin(x * freq + seed)) * amp - Math.sin(x * freq * 2.3 + seed) * (amp * 0.25);
      g.lineTo(x, y);
    }
    g.lineTo(w, h);
    g.closePath();
    g.fill();
  };
  ridge(h * 0.62, 125, 0.0042, '#475569', 0.4);
  ridge(h * 0.70, 95, 0.0055, '#1e293b', 1.9);
  ridge(h * 0.78, 52, 0.007, '#0f172a', 3.1);

  const sea = g.createLinearGradient(0, h * 0.78, 0, h);
  sea.addColorStop(0, '#1e3a5f');
  sea.addColorStop(1, '#090d16');
  g.fillStyle = sea;
  g.fillRect(0, h * 0.78, w, h * 0.22);
  for (let i = 0; i < 18; i++) {
    const y = h * 0.79 + i * 7.5;
    g.fillStyle = `rgba(253,224,71,${0.32 - i * 0.014})`;
    g.fillRect(w * 0.66 - (55 - i * 1.6), y, 110 - i * 3.2, 2.5);
  }
  return c;
}

export function buildIcoFromCanvas(cv: HTMLCanvasElement, sizes = [16, 32, 48]): Blob {
  const pngs = sizes.map((sz) => {
    const c = document.createElement('canvas');
    c.width = sz;
    c.height = sz;
    const g = c.getContext('2d')!;
    const sc = Math.max(sz / cv.width, sz / cv.height);
    const dw = cv.width * sc, dh = cv.height * sc;
    g.drawImage(cv, (sz - dw) / 2, (sz - dh) / 2, dw, dh);
    const b64 = c.toDataURL('image/png').split(',')[1];
    const bin = atob(b64), arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return { sz, arr };
  });
  const hdrSize = 6 + pngs.length * 16;
  const total = hdrSize + pngs.reduce((s, p) => s + p.arr.length, 0);
  const out = new Uint8Array(total), dv = new DataView(out.buffer);
  dv.setUint16(0, 0, true); dv.setUint16(2, 1, true); dv.setUint16(4, pngs.length, true);
  let off = hdrSize;
  pngs.forEach((p, i) => {
    const e = 6 + i * 16;
    out[e] = p.sz >= 256 ? 0 : p.sz;
    out[e + 1] = p.sz >= 256 ? 0 : p.sz;
    dv.setUint16(e + 4, 1, true);
    dv.setUint16(e + 6, 32, true);
    dv.setUint32(e + 8, p.arr.length, true);
    dv.setUint32(e + 12, off, true);
    out.set(p.arr, off);
    off += p.arr.length;
  });
  return new Blob([out], { type: 'image/x-icon' });
}
