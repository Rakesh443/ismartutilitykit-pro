export interface TranscriptChunk {
  start: number;
  end: number;
  text: string;
}

export interface TranscriptResult {
  text: string;
  chunks: TranscriptChunk[];
}

function fmtSrtTime(sec: number): string {
  const s = Math.max(0, sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = Math.floor(s % 60);
  const ms = Math.floor((s - Math.floor(s)) * 1000);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}

function fmtVttTime(sec: number): string {
  return fmtSrtTime(sec).replace(',', '.');
}

export function chunksToSrt(chunks: TranscriptChunk[]): string {
  return chunks
    .map((c, i) => `${i + 1}\n${fmtSrtTime(c.start)} --> ${fmtSrtTime(c.end)}\n${c.text.trim()}`)
    .join('\n\n');
}

export function chunksToVtt(chunks: TranscriptChunk[]): string {
  const body = chunks
    .map((c) => `${fmtVttTime(c.start)} --> ${fmtVttTime(c.end)}\n${c.text.trim()}`)
    .join('\n\n');
  return `WEBVTT\n\n${body}`;
}

export async function resampleTo16kMono(buf: AudioBuffer): Promise<Float32Array> {
  const targetSr = 16000;
  const outLen = Math.max(1, Math.ceil(buf.duration * targetSr));
  const off = new OfflineAudioContext(1, outLen, targetSr);
  const src = off.createBufferSource();
  src.buffer = buf;
  src.connect(off.destination);
  src.start(0);
  const rendered = await off.startRendering();
  return rendered.getChannelData(0).slice();
}

export async function transcribeWithWhisper(
  buf: AudioBuffer,
  modelId: string,
  onProgress?: (msg: string) => void,
): Promise<TranscriptResult> {
  onProgress?.('Resampling audio to 16 kHz mono…');
  const pcm = await resampleTo16kMono(buf);

  onProgress?.(`Loading ${modelId} (Transformers.js)…`);
  const { pipeline, env } = await import('@huggingface/transformers');
  env.allowLocalModels = false;
  if (env.backends?.onnx?.wasm) {
    env.backends.onnx.wasm.numThreads = 1;
  }

  const transcriber = await pipeline('automatic-speech-recognition', modelId, {
    dtype: 'q8',
    progress_callback: (info: { status?: string; file?: string; progress?: number }) => {
      if (info.status === 'progress' && typeof info.progress === 'number') {
        onProgress?.(`Downloading ${info.file || 'model'}: ${Math.round(info.progress)}%`);
      }
    },
  });

  onProgress?.('Transcribing audio locally…');
  const out = (await (transcriber as unknown as (audio: Float32Array, opts: Record<string, unknown>) => Promise<{
    text?: string;
    chunks?: Array<{ timestamp?: [number, number | null]; text?: string }>;
  }>)(pcm, {
    chunk_length_s: 30,
    stride_length_s: 5,
    return_timestamps: true,
  }));

  const fullText = String(out?.text ?? '').trim();
  const chunks: TranscriptChunk[] = Array.isArray(out?.chunks) && out.chunks.length > 0
    ? out.chunks.map((c) => ({
        start: Number(c.timestamp?.[0] ?? 0),
        end: Number(c.timestamp?.[1] ?? buf.duration),
        text: String(c.text ?? '').trim(),
      }))
    : [{ start: 0, end: buf.duration, text: fullText }];

  return { text: fullText, chunks };
}
