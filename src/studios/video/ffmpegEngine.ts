import type { FFmpeg } from '@ffmpeg/ffmpeg';

export type VideoOutFormat = 'mp4' | 'webm' | 'mov' | 'mkv' | 'gif' | 'mp3' | 'wav';

export interface TranscodeOptions {
  format: VideoOutFormat;
  trimStart: number;
  trimEnd: number;
  height: 0 | 1080 | 720 | 480 | 360;
  fps: 0 | 60 | 30 | 24 | 15;
  crf: number;
  mute: boolean;
  speed: number;
  rotate: 0 | 90 | 180 | 270;
  reverse: boolean;
}

const CORE_CDN_BASE = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/esm';

let ffmpegInstance: FFmpeg | null = null;
let ffmpegLoaded = false;

export function buildFfmpegArgs(inputName: string, outputName: string, opts: TranscodeOptions): string[] {
  const args: string[] = [];
  if (opts.trimStart > 0.01) args.push('-ss', opts.trimStart.toFixed(2));
  args.push('-i', inputName);
  if (opts.trimEnd > opts.trimStart + 0.05) {
    args.push('-t', (opts.trimEnd - opts.trimStart).toFixed(2));
  }

  const vFilters: string[] = [];
  if (opts.height > 0) vFilters.push(`scale=-2:${opts.height}`);
  if (opts.rotate === 90) vFilters.push('transpose=1');
  else if (opts.rotate === 180) vFilters.push('transpose=1,transpose=1');
  else if (opts.rotate === 270) vFilters.push('transpose=2');
  if (Math.abs(opts.speed - 1) > 0.01) vFilters.push(`setpts=${(1 / opts.speed).toFixed(3)}*PTS`);
  if (opts.reverse) vFilters.push('reverse');

  const aFilters: string[] = [];
  if (Math.abs(opts.speed - 1) > 0.01) {
    const s = Math.max(0.5, Math.min(2.0, opts.speed));
    aFilters.push(`atempo=${s.toFixed(2)}`);
  }
  if (opts.reverse) aFilters.push('areverse');

  if (opts.format === 'mp3') {
    if (aFilters.length) args.push('-af', aFilters.join(','));
    args.push('-vn', '-c:a', 'libmp3lame', '-b:a', '192k', outputName);
    return args;
  }
  if (opts.format === 'wav') {
    if (aFilters.length) args.push('-af', aFilters.join(','));
    args.push('-vn', '-c:a', 'pcm_s16le', outputName);
    return args;
  }
  if (opts.format === 'gif') {
    const gifFps = opts.fps || 12;
    const gifH = opts.height || 360;
    const base = [...vFilters.filter((f) => !f.startsWith('scale=')), `fps=${gifFps}`, `scale=-2:${gifH}:flags=lanczos`].join(',');
    args.push('-vf', `${base},split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse`, '-loop', '0', outputName);
    return args;
  }

  if (vFilters.length) args.push('-vf', vFilters.join(','));
  if (opts.fps > 0) args.push('-r', String(opts.fps));

  if (opts.format === 'webm') {
    args.push('-c:v', 'libvpx', '-crf', String(opts.crf), '-b:v', '0');
    if (opts.mute) args.push('-an');
    else {
      if (aFilters.length) args.push('-af', aFilters.join(','));
      args.push('-c:a', 'libopus', '-b:a', '128k');
    }
  } else {
    args.push('-c:v', 'libx264', '-preset', 'veryfast', '-crf', String(opts.crf), '-pix_fmt', 'yuv420p');
    if (opts.format === 'mp4' || opts.format === 'mov') args.push('-movflags', '+faststart');
    if (opts.mute) args.push('-an');
    else {
      if (aFilters.length) args.push('-af', aFilters.join(','));
      args.push('-c:a', 'aac', '-b:a', '128k');
    }
  }
  args.push(outputName);
  return args;
}

export function formatCliCommand(inputName: string, outputName: string, opts: TranscodeOptions): string {
  const args = buildFfmpegArgs(inputName, outputName, opts);
  const quoted = args.map((a) => (/[\s[\];,=]/.test(a) ? `"${a}"` : a));
  return `ffmpeg -y ${quoted.join(' ')}`;
}

export async function runFfmpegTranscode(
  inputBytes: Uint8Array,
  inputExt: string,
  opts: TranscodeOptions,
  onProgress?: (pct: number, msg: string) => void,
  onLog?: (line: string) => void,
): Promise<{ bytes: Uint8Array; mime: string; ext: VideoOutFormat }> {
  if (!ffmpegInstance) {
    const { FFmpeg } = await import('@ffmpeg/ffmpeg');
    ffmpegInstance = new FFmpeg();
  }
  const ffmpeg = ffmpegInstance;
  ffmpeg.on('log', ({ message }) => onLog?.(message));
  ffmpeg.on('progress', ({ progress }) => {
    const pct = Math.max(0, Math.min(100, Math.round(progress * 100)));
    onProgress?.(pct, `Encoding ${opts.format.toUpperCase()}… ${pct}%`);
  });

  if (!ffmpegLoaded) {
    onProgress?.(5, 'Downloading single-thread FFmpeg.wasm core (~31 MB, cached by browser)…');
    const { toBlobURL } = await import('@ffmpeg/util');
    const coreURL = await toBlobURL(`${CORE_CDN_BASE}/ffmpeg-core.js`, 'text/javascript');
    const wasmURL = await toBlobURL(`${CORE_CDN_BASE}/ffmpeg-core.wasm`, 'application/wasm');
    await ffmpeg.load({ coreURL, wasmURL });
    ffmpegLoaded = true;
  }

  const inName = `input.${inputExt || 'mp4'}`;
  const outName = `output.${opts.format}`;
  await ffmpeg.writeFile(inName, inputBytes);
  const args = buildFfmpegArgs(inName, outName, opts);
  onLog?.(`$ ffmpeg ${args.join(' ')}`);
  onProgress?.(10, `Running FFmpeg (${opts.format.toUpperCase()})…`);

  const code = await ffmpeg.exec(args);
  if (code !== 0) {
    try { await ffmpeg.deleteFile(inName); } catch { /* ignore */ }
    throw new Error(`FFmpeg exited with code ${code}`);
  }
  const data = await ffmpeg.readFile(outName);
  const bytes = data instanceof Uint8Array ? new Uint8Array(data) : new TextEncoder().encode(String(data));
  try { await ffmpeg.deleteFile(inName); } catch { /* ignore */ }
  try { await ffmpeg.deleteFile(outName); } catch { /* ignore */ }

  const mimeMap: Record<VideoOutFormat, string> = {
    mp4: 'video/mp4',
    webm: 'video/webm',
    mov: 'video/quicktime',
    mkv: 'video/x-matroska',
    gif: 'image/gif',
    mp3: 'audio/mpeg',
    wav: 'audio/wav',
  };
  return { bytes, mime: mimeMap[opts.format], ext: opts.format };
}
