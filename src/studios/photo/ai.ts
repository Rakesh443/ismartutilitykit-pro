import { SelectionMask, computeEdges, createSelection } from './selection';
import { clamp } from './types';

export type ProgressFn = (msg: string, pct?: number) => void;

export function hasWebGpu(): boolean {
  return typeof navigator !== 'undefined' && 'gpu' in navigator;
}

function rawImageToCanvas(img: { data: Uint8Array | Uint8ClampedArray; width: number; height: number; channels: number }): HTMLCanvasElement {
  const { width, height, channels, data } = img;
  const c = document.createElement('canvas');
  c.width = width; c.height = height;
  const g = c.getContext('2d')!;
  const id = g.createImageData(width, height);
  const out = id.data;
  if (channels === 4) {
    out.set(data instanceof Uint8ClampedArray ? data : new Uint8ClampedArray(data));
  } else if (channels === 3) {
    for (let i = 0, j = 0; i < width * height; i++, j += 3) {
      const p = i * 4;
      out[p] = data[j]; out[p + 1] = data[j + 1]; out[p + 2] = data[j + 2]; out[p + 3] = 255;
    }
  } else {
    for (let i = 0; i < width * height; i++) {
      const v = data[i];
      const p = i * 4;
      out[p] = out[p + 1] = out[p + 2] = v; out[p + 3] = 255;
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
  return tf;
}

// Cache heavy pipelines across calls so repeat clicks are instant
const pipelineCache = new Map<string, Promise<unknown>>();
async function getPipeline(task: 'background-removal' | 'depth-estimation' | 'image-to-image', modelId: string, onProgress?: ProgressFn) {
  const key = `${task}:${modelId}`;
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
        if (hasWebGpu()) {
          try {
            return await tf.pipeline(task, modelId, { ...optsBase, device: 'webgpu' });
          } catch {
            onProgress?.('WebGPU unavailable, falling back to WASM CPU…');
          }
        }
        return await tf.pipeline(task, modelId, { ...optsBase, device: 'wasm' });
      })().catch((err) => {
        pipelineCache.delete(key);
        throw err;
      }),
    );
  }
  return pipelineCache.get(key) as Promise<(input: string) => Promise<unknown>>;
}

/** 1-Click AI Background Removal returning an editable grayscale Mask Canvas */
export async function removeBackgroundAI(
  canvas: HTMLCanvasElement,
  modelId: 'Xenova/modnet' | 'briaai/RMBG-1.4' = 'Xenova/modnet',
  onProgress?: ProgressFn,
): Promise<HTMLCanvasElement> {
  onProgress?.(`Initializing ${modelId}…`);
  const segmenter = await getPipeline('background-removal', modelId, onProgress);
  onProgress?.('Running foreground segmentation…');
  const out = (await segmenter(canvasToDataUrl(canvas, 1024))) as { data: Uint8ClampedArray | Uint8Array; width: number; height: number; channels: number };

  // Convert alpha channel into full-doc grayscale layer mask
  const maskRaw = document.createElement('canvas');
  maskRaw.width = out.width; maskRaw.height = out.height;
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
  maskFull.width = canvas.width; maskFull.height = canvas.height;
  maskFull.getContext('2d')!.drawImage(maskRaw, 0, 0, canvas.width, canvas.height);
  return maskFull;
}

/** AI Depth Estimation + Portrait Bokeh Blur via depth-anything-v2-small */
export async function estimateDepthCanvasAI(
  canvas: HTMLCanvasElement,
  onProgress?: ProgressFn,
): Promise<HTMLCanvasElement> {
  onProgress?.('Loading Depth Anything V2 Small…');
  const estimator = await getPipeline('depth-estimation', 'onnx-community/depth-anything-v2-small', onProgress);
  onProgress?.('Estimating depth map…');
  const out = (await estimator(canvasToDataUrl(canvas, 768))) as { depth: { data: Uint8Array | Uint8ClampedArray; width: number; height: number; channels: number } };
  const rawDepth = rawImageToCanvas(out.depth);
  const full = document.createElement('canvas');
  full.width = canvas.width; full.height = canvas.height;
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
  const w = src.width, h = src.height;
  const blurCv = document.createElement('canvas');
  blurCv.width = w; blurCv.height = h;
  const bg = blurCv.getContext('2d')!;
  bg.filter = `blur(${clamp(blurPx, 1, 32)}px)`;
  bg.drawImage(src, 0, 0);
  bg.filter = 'none';

  const out = document.createElement('canvas');
  out.width = w; out.height = h;
  const og = out.getContext('2d')!;
  const sData = src.getContext('2d')!.getImageData(0, 0, w, h).data;
  const bData = bg.getImageData(0, 0, w, h).data;
  const dData = depthMap.getContext('2d')!.getImageData(0, 0, w, h).data;
  const oImg = og.createImageData(w, h), od = oImg.data;
  for (let i = 0; i < w * h; i++) {
    const p = i * 4;
    const d01 = dData[p] / 255; // near=bright, far=dark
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
  onProgress?.('Loading Swin2SR 2× Super-Resolution…');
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
  const tf = await getTf();
  if (!samState) {
    onProgress?.('Loading SlimSAM (first time only)…');
    const device = hasWebGpu() ? 'webgpu' : 'wasm';
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const cb = (ev: any) => {
      if (onProgress && typeof ev?.progress === 'number') onProgress(`Loading SlimSAM ${ev.file || ''}`, Math.round(ev.progress));
    };
    const [model, processor] = await Promise.all([
      tf.SamModel.from_pretrained('Xenova/slimsam-77-uniform', { device, progress_callback: cb }).catch(() =>
        tf.SamModel.from_pretrained('Xenova/slimsam-77-uniform', { device: 'wasm', progress_callback: cb }),
      ),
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
  const tensor = masks[0]; // [1, numMasks, H, W]
  const mh = tensor.dims[tensor.dims.length - 2];
  const mw = tensor.dims[tensor.dims.length - 1];
  // Pick best IoU score mask index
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
}

/** Auto Face Detection + Blur/Pixelate via MediaPipe Tasks Vision BlazeFace */
export async function detectAndAnonymizeFaces(
  canvas: HTMLCanvasElement,
  mode: 'blur' | 'pixelate',
  onProgress?: ProgressFn,
): Promise<{ count: number; out: HTMLCanvasElement }> {
  onProgress?.('Loading MediaPipe Face Detector…');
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
  out.width = canvas.width; out.height = canvas.height;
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
      tc.width = Math.max(3, Math.round(w / 14)); tc.height = Math.max(3, Math.round(h / 14));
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
}
