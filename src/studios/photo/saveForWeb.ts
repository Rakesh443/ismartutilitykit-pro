import { encodeWithCodec, ExportFormat, resizeCanvasPica } from './codecs';

export interface SfwPaneResult {
  fmt: ExportFormat;
  label: string;
  ext: string;
  blob: Blob;
  url: string;
  size: number;
  ms: number;
}

export interface SfwPaneConfig {
  fmt: ExportFormat;
  label: string;
}

export const SFW_PANES_4UP: SfwPaneConfig[] = [
  { fmt: 'image/png', label: 'PNG (Lossless)' },
  { fmt: 'image/jpeg', label: 'MozJPEG' },
  { fmt: 'image/webp', label: 'WebP' },
  { fmt: 'image/avif', label: 'AVIF (WASM)' },
];

export const SFW_PANES_2UP: SfwPaneConfig[] = [
  { fmt: 'image/jpeg', label: 'MozJPEG' },
  { fmt: 'image/webp', label: 'WebP' },
];

export async function encodeSfwPane(
  src: HTMLCanvasElement,
  scale: number,
  fmt: ExportFormat,
  label: string,
  quality01: number,
): Promise<SfwPaneResult> {
  const t0 = performance.now();
  const out = scale === 1 ? src : await resizeCanvasPica(src, Math.round(src.width * scale), Math.round(src.height * scale));
  const { blob, ext } = await encodeWithCodec(out, fmt, quality01);
  return {
    fmt,
    label,
    ext,
    blob,
    url: URL.createObjectURL(blob),
    size: blob.size,
    ms: Math.round(performance.now() - t0),
  };
}
