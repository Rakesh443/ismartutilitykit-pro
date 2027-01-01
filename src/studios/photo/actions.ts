import { Adjustments, PRESETS, WatermarkConfig, defaultAdjustments } from './types';
import { applyGlobalAdjustments } from './engine';
import { decodeAnyImageFile, encodeWithCodec, ExportFormat, resizeCanvasPica } from './codecs';

export type ActionStep =
  | { kind: 'preset'; name: string }
  | { kind: 'auto-enhance' }
  | { kind: 'adjust'; patch: Partial<Adjustments> }
  | { kind: 'resize'; width: number; height: number; keepAspect?: boolean }
  | { kind: 'watermark'; text: string; pos: WatermarkConfig['pos']; opacity: number; color: string; size: number }
  | { kind: 'remove-white-bg'; tolerance: number }
  | { kind: 'fx'; mode: Adjustments['fx'] };

export interface ActionSet {
  name: string;
  version: 1;
  steps: ActionStep[];
}

export const BUILTIN_ACTIONS: ActionSet[] = [
  {
    name: 'Auto Vivid + Resize 1280px',
    version: 1,
    steps: [
      { kind: 'auto-enhance' },
      { kind: 'resize', width: 1280, height: 1280, keepAspect: true },
    ],
  },
  {
    name: 'Cinematic Grade + Watermark',
    version: 1,
    steps: [
      { kind: 'preset', name: 'Cinematic' },
      { kind: 'watermark', text: '© iSmartUtilityKit Pro', pos: 'br', opacity: 0.5, color: '#ffffff', size: 24 },
    ],
  },
  {
    name: 'Moody B&W High Contrast',
    version: 1,
    steps: [
      { kind: 'preset', name: 'Moody B&W' },
      { kind: 'adjust', patch: { contrast: 32, vignette: 38, grain: 14 } },
    ],
  },
  {
    name: 'Product Cutout Prep (Kill White)',
    version: 1,
    steps: [
      { kind: 'remove-white-bg', tolerance: 28 },
      { kind: 'adjust', patch: { brightness: 6, contrast: 12, sharpness: 16 } },
    ],
  },
];

export function describeStep(step: ActionStep): string {
  switch (step.kind) {
    case 'preset': return `Preset: ${step.name}`;
    case 'auto-enhance': return 'Auto-Enhance';
    case 'adjust': return `Adjust (${Object.keys(step.patch).join(', ')})`;
    case 'resize': return `Resize ${step.width}×${step.height}${step.keepAspect ? ' (fit)' : ''}`;
    case 'watermark': return `Watermark "${step.text}" (${step.pos})`;
    case 'remove-white-bg': return `Remove White BG (tol ${step.tolerance})`;
    case 'fx': return `FX: ${step.mode}`;
  }
}

export async function runStepsOnCanvas(
  src: HTMLCanvasElement,
  steps: ActionStep[],
): Promise<HTMLCanvasElement> {
  let cur = document.createElement('canvas');
  cur.width = src.width; cur.height = src.height;
  cur.getContext('2d')!.drawImage(src, 0, 0);

  let adj: Adjustments = defaultAdjustments();
  let wm: WatermarkConfig = { on: false, text: '', pos: 'br', opacity: 0.5, color: '#ffffff', size: 22 };

  const flushAdj = () => {
    const out = document.createElement('canvas');
    applyGlobalAdjustments(cur, out, adj, null, wm);
    cur = out;
    adj = defaultAdjustments();
    wm = { ...wm, on: false };
  };

  for (const s of steps) {
    if (s.kind === 'preset') {
      const p = PRESETS[s.name];
      if (p) adj = { ...adj, ...JSON.parse(JSON.stringify(p)) };
    } else if (s.kind === 'auto-enhance') {
      adj = { ...adj, contrast: 16, vibrance: 22, shadows: 14, highlights: -8, clarity: 16, sharpness: 14 };
    } else if (s.kind === 'adjust') {
      adj = { ...adj, ...JSON.parse(JSON.stringify(s.patch)) };
    } else if (s.kind === 'fx') {
      adj.fx = s.mode;
    } else if (s.kind === 'watermark') {
      wm = { on: true, text: s.text, pos: s.pos, opacity: s.opacity, color: s.color, size: s.size };
    } else if (s.kind === 'remove-white-bg') {
      flushAdj();
      const g = cur.getContext('2d')!;
      const id = g.getImageData(0, 0, cur.width, cur.height), d = id.data;
      const thr = 255 - s.tolerance;
      for (let i = 0; i < d.length; i += 4) if (Math.min(d[i], d[i + 1], d[i + 2]) >= thr) d[i + 3] = 0;
      g.putImageData(id, 0, 0);
    } else if (s.kind === 'resize') {
      flushAdj();
      let tw = Math.max(16, s.width), th = Math.max(16, s.height);
      if (s.keepAspect) {
        const sc = Math.min(tw / cur.width, th / cur.height, 1);
        tw = Math.max(1, Math.round(cur.width * sc));
        th = Math.max(1, Math.round(cur.height * sc));
      }
      cur = await resizeCanvasPica(cur, tw, th);
    }
  }
  flushAdj();
  return cur;
}

export async function runBatchToZip(
  files: File[],
  steps: ActionStep[],
  fmt: ExportFormat,
  quality01: number,
  onProgress: (done: number, total: number, name: string) => void,
): Promise<Blob> {
  if (!window.JSZip) throw new Error('JSZip is not loaded');
  const z = new window.JSZip();
  for (let i = 0; i < files.length; i++) {
    const f = files[i];
    onProgress(i, files.length, f.name);
    const dec = await decodeAnyImageFile(f);
    const base = dec.layers.find((l) => l.canvas)?.canvas;
    if (!base) continue;
    const processed = await runStepsOnCanvas(base, steps);
    const { blob, ext } = await encodeWithCodec(processed, fmt, quality01);
    const stem = f.name.replace(/\.[^.]+$/, '').replace(/[^a-z0-9_-]/gi, '_') || `image_${i + 1}`;
    z.file(`${stem}.${ext}`, blob);
  }
  onProgress(files.length, files.length, 'Creating ZIP…');
  return z.generateAsync({ type: 'blob' });
}
