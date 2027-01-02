import { SelectionMask, computeEdges, createSelection } from './selection';
import { clamp } from './types';

export type ProgressFn = (msg: string, pct?: number) => void;

const HF_ENDPOINT_KEY = 'isk_photo_hf_endpoint_v1';
const DEFAULT_HF_ENDPOINT = 'https://huggingface.co/';
const ORT_WASM_VERSION = '1.31.1';

export function hasWebGpu(): boolean {
  return typeof navigator !== 'undefined' && 'gpu' in navigator;
}

export function getHfEndpoint(): string {
  try {
    const saved = localStorage.getItem(HF_ENDPOINT_KEY);
    if (saved && saved.trim()) return saved.trim().replace(/\/+$/, '') + '/';
  } catch {
    // Ignore storage errors in restricted iframes
  }
  return DEFAULT_HF_ENDPOINT;
}

export function setHfEndpoint(url: string): string {
  const clean = url.trim();
  try {
    if (!clean) {
      localStorage.removeItem(HF_ENDPOINT_KEY);
      return DEFAULT_HF_ENDPOINT;
    }
    const normalized = clean.replace(/\/+$/, '') + '/';
    localStorage.setItem(HF_ENDPOINT_KEY, normalized);
    // Clear cached pipelines so new mirror takes effect on next run
    pipelineCache.clear();
    samState = null;
    return normalized;
  } catch {
    return clean ? clean.replace(/\/+$/, '') + '/' : DEFAULT_HF_ENDPOINT;
  }
}

function isNetworkOrChunkError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    msg.includes('failed to fetch') ||
    msg.includes('unable to fetch') ||
    msg.includes('dynamically imported module') ||
    msg.includes('networkerror') ||
    msg.includes('load failed') ||
    msg.includes('403') ||
    msg.includes('404') ||
    msg.includes('timeout') ||
    msg.includes('cors') ||
    msg.includes('err_blocked')
  );
}

/** Convert raw fetch / WASM / dynamic-import errors into concise, actionable messages. */
export function describeAiError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  const low = raw.toLowerCase();

  if (low.includes('dynamically imported module')) {
    return `Could not load local app chunk (${raw.split('/').pop() || 'ai chunk'}). Reload the page or check if a preview proxy/extension is blocking /assets/ai-*.js.`;
  }
  if (low.includes('huggingface') || low.includes('hf-mirror') || low.includes('config.json') || low.includes('model_quantized') || low.includes('.onnx')) {
    return `Could not download model weights from ${getHfEndpoint()} (${raw}). Check internet access, ad-blocker/firewall, or set an alternate HF mirror below. Tip: use "Local Cutout (Offline)" for instant zero-download BG removal.`;
  }
  if (low.includes('cdn.jsdelivr.net') || low.includes('ort-wasm')) {
    return `Could not load ONNX/MediaPipe runtime WASM from cdn.jsdelivr.net (${raw}). Check internet/firewall access to jsDelivr.`;
  }
  if (low.includes('storage.googleapis.com') || low.includes('blaze_face')) {
    return `Could not download MediaPipe face model from storage.googleapis.com (${raw}).`;
  }
  if (low.includes('failed to fetch') || low.includes('unable to fetch') || low.includes('networkerror') || low.includes('load failed')) {
    return `Network fetch blocked or offline (${raw}). Run "Test Connectivity" below to see which host is unreachable, or use "Local Cutout (Offline)" / Phase 4 Cloud AI.`;
  }
  if (low.includes('securityerror') || low.includes('caches')) {
    return `Browser cache API is restricted in this context (${raw}).`;
  }
  return raw;
}

export interface ConnectivityProbeResult {
  name: string;
  host: string;
  ok: boolean;
  status?: number;
  ms: number;
  detail: string;
}

/** Probe external CDNs needed by local AI models with fast timeouts. */
export async function probeAiConnectivity(): Promise<ConnectivityProbeResult[]> {
  const hfBase = getHfEndpoint();
  const targets = [
    { name: 'HF Models (MODNet)', host: hfBase, url: `${hfBase}Xenova/modnet/resolve/main/config.json` },
    { name: 'jsDelivr (ONNX WASM)', host: 'cdn.jsdelivr.net', url: `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ORT_WASM_VERSION}/dist/ort-wasm-simd-threaded.asyncify.mjs` },
    { name: 'Google Storage (Faces)', host: 'storage.googleapis.com', url: 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite' },
  ];

  const probeOne = async (t: { name: string; host: string; url: string }): Promise<ConnectivityProbeResult> => {
    const t0 = performance.now();
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), 6000);
    try {
      // Simple CORS GET with no custom headers avoids OPTIONS preflight
      // (storage.googleapis.com omits ACAO headers on OPTIONS preflight and HEAD).
      const res = await fetch(t.url, { method: 'GET', mode: 'cors', signal: ctrl.signal });
      const ms = Math.round(performance.now() - t0);
      // Cancel body immediately after headers arrive so we don't download full assets.
      void res.body?.cancel().catch(() => {});
      if (res.ok || res.status === 206) {
        return { name: t.name, host: t.host, ok: true, status: res.status, ms, detail: `OK (${res.status}) · ${ms}ms` };
      }
      return { name: t.name, host: t.host, ok: false, status: res.status, ms, detail: `HTTP ${res.status} (${res.statusText || 'blocked'})` };
    } catch (err) {
      const ms = Math.round(performance.now() - t0);
      const isAbort = err instanceof DOMException && err.name === 'AbortError';
      const rawMsg = err instanceof Error ? err.message : '';
      return {
        name: t.name,
        host: t.host,
        ok: false,
        ms,
        detail: isAbort ? 'Timed out (>6s)' : rawMsg ? `Failed (${rawMsg})` : 'Network / Blocked / Offline',
      };
    } finally {
      window.clearTimeout(timer);
    }
  };

  return await Promise.all(targets.map(probeOne));
}

function rawImageToCanvas(img: { data: Uint8Array | Uint8ClampedArray; width: number; height: number; channels: number }): HTMLCanvasElement {
  const { width, height, channels, data } = img;
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const g = c.getContext('2d')!;
  const id = g.createImageData(width, height);
  const out = id.data;
  if (channels === 4) {
    out.set(data instanceof Uint8ClampedArray ? data : new Uint8ClampedArray(data));
  } else if (channels === 3) {
    for (let i = 0, j = 0; i < width * height; i++, j += 3) {
      const p = i * 4;
      out[p] = data[j];
      out[p + 1] = data[j + 1];
      out[p + 2] = data[j + 2];
      out[p + 3] = 255;
    }
  } else {
    for (let i = 0; i < width * height; i++) {
      const v = data[i];
      const p = i * 4;
      out[p] = out[p + 1] = out[p + 2] = v;
      out[p + 3] = 255;
    }
  }
  g.putImageData(id, 0, 0);
  return c;
}

function canvasToDataUrl(cv: HTMLCanvasElement, maxDim = 1024): string {
  const sc = Math.min(1, maxDim / Math.max(cv.width, cv.height));
  if (sc >= 1) return cv.toDataURL('image/png');
  const tc = document.createElement('canvas');
  tc.width = Math.max(1, Math.round(cv.width * sc));
  tc.height = Math.max(1, Math.round(cv.height * sc));
  tc.getContext('2d')!.drawImage(cv, 0, 0, tc.width, tc.height);
  return tc.toDataURL('image/png');
}

async function getTf() {
  const tf = await import('@huggingface/transformers');
  tf.env.allowLocalModels = false;
  tf.env.allowRemoteModels = true;
  tf.env.remoteHost = getHfEndpoint();
  // Guard Cache API in sandboxed iframes or non-secure contexts
  try {
    tf.env.useBrowserCache = typeof caches !== 'undefined' && Boolean(window.isSecureContext);
  } catch {
    tf.env.useBrowserCache = false;
  }
  // Configure single-threaded WASM when COOP/COEP headers are absent
  const wasmEnv = tf.env.backends?.onnx?.wasm;
  if (wasmEnv) {
    if (!window.crossOriginIsolated) wasmEnv.numThreads = 1;
    if (!wasmEnv.wasmPaths) {
      const prefix = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ORT_WASM_VERSION}/dist/`;
      wasmEnv.wasmPaths = {
        mjs: `${prefix}ort-wasm-simd-threaded.asyncify.mjs`,
        wasm: `${prefix}ort-wasm-simd-threaded.asyncify.wasm`,
      };
    }
  }
  return tf;
}

// Cache heavy pipelines across calls so repeat clicks are instant
const pipelineCache = new Map<string, Promise<unknown>>();
async function getPipeline(task: 'background-removal' | 'depth-estimation' | 'image-to-image', modelId: string, onProgress?: ProgressFn) {
  const key = `${task}:${modelId}:${getHfEndpoint()}`;
  if (!pipelineCache.has(key)) {
    pipelineCache.set(
      key,
      (async () => {
        const tf = await getTf();
        const optsBase = {
          progress_callback: (ev: { status?: string; progress?: number; file?: string }) => {
            if (onProgress) {
              const pct = typeof ev.progress === 'number' ? Math.round(ev.progress) : undefined;
              onProgress(`${ev.status || 'Loading'} ${ev.file ? `(${ev.file})` : ''}`, pct);
            }
          },
        };

        // Prefer quantized q8 weights (~4x smaller download, e.g. MODNet 6.6 MB vs 25.9 MB)
        const loadWithDevice = async (device: 'webgpu' | 'wasm') => {
          try {
            return await tf.pipeline(task, modelId, { ...optsBase, device, dtype: 'q8' });
          } catch (q8Err) {
            // Never retry network/HTTP failures — only retry if q8 variant is unsupported/missing
            if (isNetworkOrChunkError(q8Err)) throw q8Err;
            onProgress?.(`Retrying ${modelId} default weights (${device})…`);
            return await tf.pipeline(task, modelId, { ...optsBase, device });
          }
        };

        if (hasWebGpu()) {
          try {
            return await loadWithDevice('webgpu');
          } catch (gpuErr) {
            // Do NOT double-fetch over network errors — only fall back on WebGPU adapter/runtime failures
            if (isNetworkOrChunkError(gpuErr)) throw gpuErr;
            onProgress?.('WebGPU unavailable, falling back to WASM CPU…');
          }
        }
        return await loadWithDevice('wasm');
      })().catch((err) => {
        pipelineCache.delete(key);
        throw new Error(describeAiError(err));
      }),
    );
  }
  return pipelineCache.get(key) as Promise<(input: string) => Promise<unknown>>;
}

/** Zero-download instant border-sampled BG cutout returning an editable grayscale Mask Canvas. */
export function removeBackgroundLocalFast(canvas: HTMLCanvasElement, tolerance = 38): HTMLCanvasElement {
  const w = canvas.width;
  const h = canvas.height;
  const g = canvas.getContext('2d')!;
  const src = g.getImageData(0, 0, w, h).data;

  // Sample border perimeter colors into coarse buckets to find dominant background color(s)
  const step = Math.max(1, Math.floor(Math.min(w, h) / 48));
  const samples: [number, number, number][] = [];
  for (let x = 0; x < w; x += step) {
    const pTop = x * 4;
    const pBot = ((h - 1) * w + x) * 4;
    if (src[pTop + 3] > 20) samples.push([src[pTop], src[pTop + 1], src[pTop + 2]]);
    if (src[pBot + 3] > 20) samples.push([src[pBot], src[pBot + 1], src[pBot + 2]]);
  }
  for (let y = 0; y < h; y += step) {
    const pLeft = (y * w) * 4;
    const pRight = (y * w + (w - 1)) * 4;
    if (src[pLeft + 3] > 20) samples.push([src[pLeft], src[pLeft + 1], src[pLeft + 2]]);
    if (src[pRight + 3] > 20) samples.push([src[pRight], src[pRight + 1], src[pRight + 2]]);
  }

  // Find dominant background color bucket (16-step RGB quantize) along perimeter so varied foreground edges don't get erased
  const buckets = new Map<string, { count: number; sr: number; sg: number; sb: number }>();
  for (const [r, gr, b] of samples) {
    const key = `${r >> 4},${gr >> 4},${b >> 4}`;
    const cur = buckets.get(key);
    if (cur) { cur.count++; cur.sr += r; cur.sg += gr; cur.sb += b; }
    else buckets.set(key, { count: 1, sr: r, sg: gr, sb: b });
  }
  let domR = 255, domG = 255, domB = 255, bestCount = -1;
  for (const b of buckets.values()) {
    if (b.count > bestCount) {
      bestCount = b.count;
      domR = b.sr / b.count;
      domG = b.sg / b.count;
      domB = b.sb / b.count;
    }
  }

  const tol = clamp(tolerance, 8, 120);
  const tolDist = tol * 1.4;
  const softDist = tolDist + 20;
  const visited = new Uint8Array(w * h);
  const bgAlpha = new Uint8Array(w * h); // 255 = foreground kept, 0 = background removed
  bgAlpha.fill(255);

  const stack = new Int32Array(w * h);
  let sp = 0;

  // Seed flood fill from all 4 edges
  const push = (idx: number) => {
    if (!visited[idx]) {
      visited[idx] = 1;
      stack[sp++] = idx;
    }
  };
  for (let x = 0; x < w; x++) {
    push(x);
    push((h - 1) * w + x);
  }
  for (let y = 1; y < h - 1; y++) {
    push(y * w);
    push(y * w + (w - 1));
  }

  while (sp > 0) {
    const idx = stack[--sp];
    const p = idx * 4;
    if (src[p + 3] < 20) {
      bgAlpha[idx] = 0;
    } else {
      const dist = Math.hypot(src[p] - domR, src[p + 1] - domG, src[p + 2] - domB);
      if (dist > softDist) continue;
      if (dist <= tolDist) {
        bgAlpha[idx] = 0;
      } else {
        const t = (dist - tolDist) / Math.max(1, softDist - tolDist);
        bgAlpha[idx] = clamp(Math.round(t * 255), 0, 255);
      }
    }
    const x = idx % w;
    const y = (idx - x) / w;
    if (x > 0) push(idx - 1);
    if (x + 1 < w) push(idx + 1);
    if (y > 0) push(idx - w);
    if (y + 1 < h) push(idx + w);
  }

  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = w;
  maskCanvas.height = h;
  const mg = maskCanvas.getContext('2d')!;
  const id = mg.createImageData(w, h);
  for (let i = 0; i < w * h; i++) {
    const v = bgAlpha[i];
    const p = i * 4;
    id.data[p] = id.data[p + 1] = id.data[p + 2] = v;
    id.data[p + 3] = 255;
  }
  mg.putImageData(id, 0, 0);
  return maskCanvas;
}

/** 1-Click AI Background Removal returning an editable grayscale Mask Canvas */
export async function removeBackgroundAI(
  canvas: HTMLCanvasElement,
  modelId: 'Xenova/modnet' | 'briaai/RMBG-1.4' = 'Xenova/modnet',
  onProgress?: ProgressFn,
): Promise<HTMLCanvasElement> {
  onProgress?.(`Initializing ${modelId} (quantized q8)…`);
  const segmenter = await getPipeline('background-removal', modelId, onProgress);
  onProgress?.('Running foreground segmentation…');
  const out = (await segmenter(canvasToDataUrl(canvas, 1024))) as { data: Uint8ClampedArray | Uint8Array; width: number; height: number; channels: number };

  const maskRaw = document.createElement('canvas');
  maskRaw.width = out.width;
  maskRaw.height = out.height;
  const mg = maskRaw.getContext('2d')!;
  const id = mg.createImageData(out.width, out.height);
  for (let i = 0; i < out.width * out.height; i++) {
    const a = out.channels >= 4 ? out.data[i * out.channels + 3] : out.data[i];
    const p = i * 4;
    id.data[p] = id.data[p + 1] = id.data[p + 2] = a;
    id.data[p + 3] = 255;
  }
  mg.putImageData(id, 0, 0);

  const maskFull = document.createElement('canvas');
  maskFull.width = canvas.width;
  maskFull.height = canvas.height;
  maskFull.getContext('2d')!.drawImage(maskRaw, 0, 0, canvas.width, canvas.height);
  return maskFull;
}

/** AI Depth Estimation + Portrait Bokeh Blur via depth-anything-v2-small */
export async function estimateDepthCanvasAI(
  canvas: HTMLCanvasElement,
  onProgress?: ProgressFn,
): Promise<HTMLCanvasElement> {
  onProgress?.('Loading Depth Anything V2 Small (q8)…');
  const estimator = await getPipeline('depth-estimation', 'onnx-community/depth-anything-v2-small', onProgress);
  onProgress?.('Estimating depth map…');
  const out = (await estimator(canvasToDataUrl(canvas, 768))) as { depth: { data: Uint8Array | Uint8ClampedArray; width: number; height: number; channels: number } };
  const rawDepth = rawImageToCanvas(out.depth);
  const full = document.createElement('canvas');
  full.width = canvas.width;
  full.height = canvas.height;
  full.getContext('2d')!.drawImage(rawDepth, 0, 0, canvas.width, canvas.height);
  return full;
}

export function applyDepthBokeh(
  src: HTMLCanvasElement,
  depthMap: HTMLCanvasElement,
  focusDepth01: number,
  blurPx: number,
  range = 0.25,
): HTMLCanvasElement {
  const w = src.width;
  const h = src.height;
  const blurCv = document.createElement('canvas');
  blurCv.width = w;
  blurCv.height = h;
  const bg = blurCv.getContext('2d')!;
  bg.filter = `blur(${clamp(blurPx, 1, 32)}px)`;
  bg.drawImage(src, 0, 0);
  bg.filter = 'none';

  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const og = out.getContext('2d')!;
  const sData = src.getContext('2d')!.getImageData(0, 0, w, h).data;
  const bData = bg.getImageData(0, 0, w, h).data;
  const dData = depthMap.getContext('2d')!.getImageData(0, 0, w, h).data;
  const oImg = og.createImageData(w, h);
  const od = oImg.data;
  for (let i = 0; i < w * h; i++) {
    const p = i * 4;
    const d01 = dData[p] / 255;
    const t = clamp((Math.abs(d01 - focusDepth01) - range * 0.5) / Math.max(0.05, range), 0, 1);
    od[p] = sData[p] + (bData[p] - sData[p]) * t;
    od[p + 1] = sData[p + 1] + (bData[p + 1] - sData[p + 1]) * t;
    od[p + 2] = sData[p + 2] + (bData[p + 2] - sData[p + 2]) * t;
    od[p + 3] = sData[p + 3];
  }
  og.putImageData(oImg, 0, 0);
  return out;
}

/** 2× AI Super-Resolution Upscale via Swin2SR (caps input to 512px max side to prevent OOM) */
export async function upscaleImageAI(
  canvas: HTMLCanvasElement,
  onProgress?: ProgressFn,
): Promise<HTMLCanvasElement> {
  onProgress?.('Loading Swin2SR 2× Super-Resolution (q8)…');
  const upscaler = await getPipeline('image-to-image', 'Xenova/swin2SR-classical-sr-x2-64', onProgress);
  const inputUrl = canvasToDataUrl(canvas, 512);
  onProgress?.('Upscaling image 2×…');
  const out = (await upscaler(inputUrl)) as { data: Uint8Array | Uint8ClampedArray; width: number; height: number; channels: number };
  return rawImageToCanvas(out);
}

/** Click-to-Select Subject via SlimSAM (caches embeddings per canvas snapshot) */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let samState: { model: any; processor: any; key: string; embeds: any; inputs: any; w: number; h: number } | null = null;

export async function samClickSelect(
  canvas: HTMLCanvasElement,
  clickX: number,
  clickY: number,
  onProgress?: ProgressFn,
): Promise<SelectionMask> {
  try {
    const tf = await getTf();
    if (!samState) {
      onProgress?.('Loading SlimSAM (first time only, q8)…');
      const device: 'webgpu' | 'wasm' = hasWebGpu() ? 'webgpu' : 'wasm';
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const cb = (ev: any) => {
        if (onProgress && typeof ev?.progress === 'number') onProgress(`Loading SlimSAM ${ev.file || ''}`, Math.round(ev.progress));
      };
      const loadSam = async (dev: 'webgpu' | 'wasm') => {
        try {
          return await tf.SamModel.from_pretrained('Xenova/slimsam-77-uniform', { device: dev, dtype: 'q8', progress_callback: cb });
        } catch (q8Err) {
          if (isNetworkOrChunkError(q8Err)) throw q8Err;
          return await tf.SamModel.from_pretrained('Xenova/slimsam-77-uniform', { device: dev, progress_callback: cb });
        }
      };
      const [model, processor] = await Promise.all([
        loadSam(device).catch((err) => {
          if (device === 'wasm' || isNetworkOrChunkError(err)) throw err;
          onProgress?.('WebGPU unavailable for SlimSAM, falling back to WASM CPU…');
          return loadSam('wasm');
        }),
        tf.AutoProcessor.from_pretrained('Xenova/slimsam-77-uniform'),
      ]);
      samState = { model, processor, key: '', embeds: null, inputs: null, w: canvas.width, h: canvas.height };
    }

    const key = `${canvas.width}x${canvas.height}:${canvas.toDataURL('image/jpeg', 0.5).slice(-32)}`;
    if (samState.key !== key || !samState.embeds) {
      onProgress?.('Computing image embeddings…');
      const raw = await tf.RawImage.fromURL(canvasToDataUrl(canvas, 1024));
      const inputs = await samState.processor(raw);
      const embeds = await samState.model.get_image_embeddings(inputs);
      samState.key = key;
      samState.inputs = inputs;
      samState.embeds = embeds;
      samState.w = raw.width;
      samState.h = raw.height;
    }

    onProgress?.('Decoding subject mask…');
    const sx = clickX * (samState.w / canvas.width);
    const sy = clickY * (samState.h / canvas.height);
    const ptInputs = await samState.processor(await tf.RawImage.fromURL(canvasToDataUrl(canvas, 1024)), {
      input_points: [[[sx, sy]]],
      input_labels: [[1]],
    });
    const outputs = await samState.model({ ...samState.embeds, input_points: ptInputs.input_points, input_labels: ptInputs.input_labels });
    const masks = await samState.processor.post_process_masks(outputs.pred_masks, samState.inputs.original_sizes, samState.inputs.reshaped_input_sizes);
    const tensor = masks[0];
    const mh = tensor.dims[tensor.dims.length - 2];
    const mw = tensor.dims[tensor.dims.length - 1];
    const scores = outputs.iou_scores?.data as Float32Array | undefined;
    let best = 0;
    if (scores && scores.length > 1) {
      for (let i = 1; i < scores.length; i++) if (scores[i] > scores[best]) best = i;
    }
    const offset = best * mh * mw;
    const sel = createSelection(canvas.width, canvas.height);
    for (let y = 0; y < canvas.height; y++) {
      const syIdx = Math.min(mh - 1, Math.floor((y / canvas.height) * mh));
      for (let x = 0; x < canvas.width; x++) {
        const sxIdx = Math.min(mw - 1, Math.floor((x / canvas.width) * mw));
        if (tensor.data[offset + syIdx * mw + sxIdx]) sel.data[y * canvas.width + x] = 255;
      }
    }
    sel.edges = computeEdges(sel);
    return sel;
  } catch (err) {
    throw new Error(describeAiError(err));
  }
}

/** Local OCR via Tesseract.js v7 (returns recognized text & lines with bboxes) */
export interface OcrLineBox {
  text: string;
  x: number;
  y: number;
  w: number;
  h: number;
  confidence: number;
}

export async function runOcrOnCanvas(
  canvas: HTMLCanvasElement,
  lang = 'eng',
  onProgress?: ProgressFn,
): Promise<{ text: string; lines: OcrLineBox[] }> {
  onProgress?.('Loading Tesseract OCR engine…');
  try {
    const { createWorker } = await import('tesseract.js');
    const worker = await createWorker(lang, 1, {
      logger: (m: { status?: string; progress?: number }) => {
        if (onProgress && m.status) onProgress(m.status, typeof m.progress === 'number' ? Math.round(m.progress * 100) : undefined);
      },
    });
    try {
      const res = await worker.recognize(canvas);
      const data = res.data as {
        text: string;
        lines?: { text: string; confidence: number; bbox: { x0: number; y0: number; x1: number; y1: number } }[];
      };
      const lines: OcrLineBox[] = (data.lines || [])
        .filter((ln) => ln.text && ln.text.trim().length > 0)
        .map((ln) => ({
          text: ln.text.trim(),
          x: ln.bbox.x0,
          y: ln.bbox.y0,
          w: Math.max(40, ln.bbox.x1 - ln.bbox.x0),
          h: Math.max(16, ln.bbox.y1 - ln.bbox.y0),
          confidence: ln.confidence,
        }));
      return { text: data.text.trim(), lines };
    } finally {
      await worker.terminate();
    }
  } catch (err) {
    throw new Error(describeAiError(err));
  }
}

/** Auto Face Detection + Blur/Pixelate via MediaPipe Tasks Vision BlazeFace */
export async function detectAndAnonymizeFaces(
  canvas: HTMLCanvasElement,
  mode: 'blur' | 'pixelate',
  onProgress?: ProgressFn,
): Promise<{ count: number; out: HTMLCanvasElement }> {
  onProgress?.('Loading MediaPipe Face Detector…');
  try {
    const mp = await import('@mediapipe/tasks-vision');
    const vision = await mp.FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm');
    const detector = await mp.FaceDetector.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite',
      },
      runningMode: 'IMAGE',
    });
    onProgress?.('Scanning faces…');
    const result = detector.detect(canvas);
    detector.close();

    const out = document.createElement('canvas');
    out.width = canvas.width;
    out.height = canvas.height;
    const g = out.getContext('2d')!;
    g.drawImage(canvas, 0, 0);

    const dets = result.detections || [];
    for (const d of dets) {
      const bb = d.boundingBox;
      if (!bb) continue;
      const pad = Math.round(Math.max(bb.width, bb.height) * 0.14);
      const x = Math.max(0, Math.round(bb.originX - pad));
      const y = Math.max(0, Math.round(bb.originY - pad));
      const w = Math.min(out.width - x, Math.round(bb.width + pad * 2));
      const h = Math.min(out.height - y, Math.round(bb.height + pad * 2));
      if (w <= 4 || h <= 4) continue;
      if (mode === 'pixelate') {
        const tc = document.createElement('canvas');
        tc.width = Math.max(3, Math.round(w / 14));
        tc.height = Math.max(3, Math.round(h / 14));
        tc.getContext('2d')!.drawImage(canvas, x, y, w, h, 0, 0, tc.width, tc.height);
        g.imageSmoothingEnabled = false;
        g.drawImage(tc, x, y, w, h);
        g.imageSmoothingEnabled = true;
      } else {
        g.save();
        g.beginPath();
        g.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
        g.clip();
        g.filter = `blur(${Math.max(10, Math.round(Math.min(w, h) / 7))}px)`;
        g.drawImage(canvas, 0, 0);
        g.restore();
      }
    }
    return { count: dets.length, out };
  } catch (err) {
    throw new Error(describeAiError(err));
  }
}
