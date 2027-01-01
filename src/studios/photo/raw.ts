export const RAW_EXT_RE = /\.(dng|cr2|cr3|nef|nrw|arw|sr2|srf|raf|orf|ori|rw2|rwl|pef|ptx|srw|3fr|iiq|erf|mef|mos|gpr)$/i;

export interface RawDecodeResult {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  formatLabel: string;
  exif: Record<string, unknown>;
}

/** Lazy-load FlashRaw (Rust/WASM, single-thread SIMD fallback) to decode camera RAW files */
export async function decodeRawFile(file: File): Promise<RawDecodeResult> {
  const flashraw = await import('flashraw');
  const frame = await flashraw.decodeRaw(file, {
    output: 'rgba8',
    demosaic: 'auto',
  });
  const w = frame.width;
  const h = frame.height;
  const rawBytes = frame.data instanceof Uint8ClampedArray
    ? frame.data
    : new Uint8ClampedArray((frame.data as Uint8Array).buffer, (frame.data as Uint8Array).byteOffset, (frame.data as Uint8Array).byteLength);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(rawBytes), w, h), 0, 0);

  let exif: Record<string, unknown> = {
    Width: w,
    Height: h,
    Layout: frame.layout,
    DecodeMs: Math.round(frame.timings?.totalMs ?? 0),
  };
  try {
    const meta = await flashraw.readMetadata(file);
    exif = {
      Make: meta.camera?.make,
      Model: meta.camera?.model,
      Lens: meta.lens?.model,
      Format: meta.format,
      Width: w,
      Height: h,
      ISO: meta.exposure?.iso,
      Aperture: meta.exposure?.fNumber ? `f/${meta.exposure.fNumber}` : undefined,
      Shutter: meta.exposure?.exposureTime,
      FocalLength: meta.exposure?.focalLength ? `${meta.exposure.focalLength}mm` : undefined,
      DecodeMs: Math.round(frame.timings?.totalMs ?? 0),
    };
  } catch {
    // Metadata optional
  }

  return {
    canvas: c,
    width: w,
    height: h,
    formatLabel: String(exif.Format || 'RAW').toUpperCase(),
    exif,
  };
}
