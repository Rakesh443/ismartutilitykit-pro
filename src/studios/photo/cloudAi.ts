import { SelectionMask, computeEdges, createSelection, featherSelection } from './selection';
import { clamp } from './types';

export type CloudProvider = 'openai' | 'gemini' | 'custom';
export type CloudPersistMode = 'session' | 'local';

export interface CloudAiConfig {
  provider: CloudProvider;
  apiKey: string;
  baseUrl: string;
  model: string;
  persist: CloudPersistMode;
}

export const PROVIDER_DEFAULTS: Record<CloudProvider, { label: string; baseUrl: string; model: string; keyHint: string; needsKey: boolean }> = {
  openai: {
    label: 'OpenAI Images',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-image-1',
    keyHint: 'sk-… (OpenAI Platform key)',
    needsKey: true,
  },
  gemini: {
    label: 'Google Gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    model: 'gemini-2.5-flash-image',
    keyHint: 'AIza… (Google AI Studio key)',
    needsKey: true,
  },
  custom: {
    label: 'Custom OpenAI-Compat',
    baseUrl: 'http://localhost:8000/v1',
    model: 'flux-schnell',
    keyHint: 'Optional bearer token',
    needsKey: false,
  },
};

const STORAGE_KEY = 'isk_photo_cloud_ai_v1';

// In-memory session config (never persisted unless user opts into 'local')
let sessionConfig: CloudAiConfig = {
  provider: 'openai',
  apiKey: '',
  baseUrl: PROVIDER_DEFAULTS.openai.baseUrl,
  model: PROVIDER_DEFAULTS.openai.model,
  persist: 'session',
};

export function loadCloudConfig(): CloudAiConfig {
  if (sessionConfig.apiKey || sessionConfig.persist === 'local') {
    return { ...sessionConfig };
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CloudAiConfig>;
      const provider: CloudProvider =
        parsed.provider === 'gemini' || parsed.provider === 'custom' || parsed.provider === 'openai'
          ? parsed.provider
          : 'openai';
      const def = PROVIDER_DEFAULTS[provider];
      sessionConfig = {
        provider,
        apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey : '',
        baseUrl: typeof parsed.baseUrl === 'string' && parsed.baseUrl.trim() ? parsed.baseUrl.trim() : def.baseUrl,
        model: typeof parsed.model === 'string' && parsed.model.trim() ? parsed.model.trim() : def.model,
        persist: 'local',
      };
    }
  } catch {
    // Ignore storage access errors in restricted iframes
  }
  return { ...sessionConfig };
}

export function saveCloudConfig(cfg: CloudAiConfig): void {
  const def = PROVIDER_DEFAULTS[cfg.provider];
  sessionConfig = {
    provider: cfg.provider,
    apiKey: cfg.apiKey.trim(),
    baseUrl: (cfg.baseUrl.trim() || def.baseUrl).replace(/\/+$/, ''),
    model: cfg.model.trim() || def.model,
    persist: cfg.persist,
  };
  try {
    if (sessionConfig.persist === 'local') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sessionConfig));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function clearCloudConfig(): CloudAiConfig {
  const provider = sessionConfig.provider;
  const def = PROVIDER_DEFAULTS[provider];
  sessionConfig = {
    provider,
    apiKey: '',
    baseUrl: def.baseUrl,
    model: def.model,
    persist: 'session',
  };
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  return { ...sessionConfig };
}

export function hasCloudConfigReady(cfg: CloudAiConfig): boolean {
  const def = PROVIDER_DEFAULTS[cfg.provider];
  if (def.needsKey && !cfg.apiKey.trim()) return false;
  if (!cfg.baseUrl.trim()) return false;
  return true;
}

function sanitizeError(raw: string, apiKey: string): string {
  let msg = raw;
  const key = apiKey.trim();
  if (key.length >= 6) msg = msg.split(key).join('[REDACTED]');
  return msg.slice(0, 400);
}

function assertReady(cfg: CloudAiConfig): void {
  const def = PROVIDER_DEFAULTS[cfg.provider];
  if (def.needsKey && !cfg.apiKey.trim()) {
    throw new Error(`Enter your ${def.label} API key in Cloud Settings first (stored locally in this browser only).`);
  }
  if (!cfg.baseUrl.trim()) {
    throw new Error('Base URL is required in Cloud Settings.');
  }
}

function pickOpenAiSize(w: number, h: number, model: string): string {
  const ratio = w / Math.max(1, h);
  if (model.startsWith('dall-e-3')) {
    if (ratio > 1.2) return '1792x1024';
    if (ratio < 0.8) return '1024x1792';
    return '1024x1024';
  }
  if (ratio > 1.2) return '1536x1024';
  if (ratio < 0.8) return '1024x1536';
  return '1024x1024';
}

function scaleDownCanvas(src: HTMLCanvasElement, maxDim = 1536): HTMLCanvasElement {
  const sc = Math.min(1, maxDim / Math.max(src.width, src.height));
  if (sc >= 1) return src;
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(src.width * sc));
  c.height = Math.max(1, Math.round(src.height * sc));
  c.getContext('2d')!.drawImage(src, 0, 0, c.width, c.height);
  return c;
}

async function canvasToPngBlob(cv: HTMLCanvasElement): Promise<Blob> {
  return await new Promise<Blob>((resolve, reject) => {
    cv.toBlob((b) => (b ? resolve(b) : reject(new Error('Failed to encode canvas to PNG'))), 'image/png');
  });
}

async function canvasToBase64Png(cv: HTMLCanvasElement): Promise<string> {
  const url = cv.toDataURL('image/png');
  const idx = url.indexOf(',');
  return idx >= 0 ? url.slice(idx + 1) : url;
}

async function blobOrB64ToCanvas(b64: string, mime = 'image/png'): Promise<HTMLCanvasElement> {
  const dataUrl = b64.startsWith('data:') ? b64 : `data:${mime};base64,${b64}`;
  const img = new Image();
  img.crossOrigin = 'anonymous';
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('Failed to decode returned image'));
    img.src = dataUrl;
  });
  const c = document.createElement('canvas');
  c.width = img.naturalWidth || img.width;
  c.height = img.naturalHeight || img.height;
  c.getContext('2d')!.drawImage(img, 0, 0);
  return c;
}

async function urlToCanvas(url: string): Promise<HTMLCanvasElement> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch generated image URL (${res.status})`);
  const blob = await res.blob();
  const objUrl = URL.createObjectURL(blob);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Failed to decode image URL'));
      img.src = objUrl;
    });
    const c = document.createElement('canvas');
    c.width = img.naturalWidth || img.width;
    c.height = img.naturalHeight || img.height;
    c.getContext('2d')!.drawImage(img, 0, 0);
    return c;
  } finally {
    URL.revokeObjectURL(objUrl);
  }
}

async function parseErrorResponse(res: Response, apiKey: string): Promise<string> {
  let detail = '';
  try {
    const text = await res.text();
    try {
      const json = JSON.parse(text) as { error?: { message?: string } | string; message?: string };
      if (typeof json.error === 'string') detail = json.error;
      else if (json.error?.message) detail = json.error.message;
      else if (json.message) detail = json.message;
      else detail = text;
    } catch {
      detail = text;
    }
  } catch {
    detail = res.statusText;
  }
  return sanitizeError(`HTTP ${res.status}: ${detail || res.statusText}`, apiKey);
}

/** Build OpenAI-format mask PNG where alpha=0 marks pixels to regenerate & alpha=255 preserves pixels. */
export function buildOpenAiMaskCanvas(width: number, height: number, sel: SelectionMask): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const g = c.getContext('2d')!;
  const id = g.createImageData(width, height);
  const d = id.data;
  for (let y = 0; y < height; y++) {
    const sy = Math.min(sel.h - 1, Math.floor((y / height) * sel.h));
    for (let x = 0; x < width; x++) {
      const sx = Math.min(sel.w - 1, Math.floor((x / width) * sel.w));
      const cov = sel.data[sy * sel.w + sx]; // 255 = selected (regenerate)
      const p = (y * width + x) * 4;
      d[p] = 0;
      d[p + 1] = 0;
      d[p + 2] = 0;
      d[p + 3] = 255 - cov; // OpenAI: alpha 0 = edit region
    }
  }
  g.putImageData(id, 0, 0);
  return c;
}

/** Build visual grayscale mask guide (white = edit, black = keep) for Gemini image editing. */
function buildWhiteBlackMaskCanvas(width: number, height: number, sel: SelectionMask): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const g = c.getContext('2d')!;
  const id = g.createImageData(width, height);
  const d = id.data;
  for (let y = 0; y < height; y++) {
    const sy = Math.min(sel.h - 1, Math.floor((y / height) * sel.h));
    for (let x = 0; x < width; x++) {
      const sx = Math.min(sel.w - 1, Math.floor((x / width) * sel.w));
      const cov = sel.data[sy * sel.w + sx];
      const p = (y * width + x) * 4;
      d[p] = d[p + 1] = d[p + 2] = cov;
      d[p + 3] = 255;
    }
  }
  g.putImageData(id, 0, 0);
  return c;
}

/** Composite generated canvas back onto original pixels using SelectionMask coverage. */
function blendWithSelection(src: HTMLCanvasElement, generated: HTMLCanvasElement, sel: SelectionMask): HTMLCanvasElement {
  const w = src.width;
  const h = src.height;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const og = out.getContext('2d')!;
  og.drawImage(src, 0, 0);

  const genScaled = document.createElement('canvas');
  genScaled.width = w;
  genScaled.height = h;
  genScaled.getContext('2d')!.drawImage(generated, 0, 0, w, h);

  const sImg = og.getImageData(0, 0, w, h);
  const gData = genScaled.getContext('2d')!.getImageData(0, 0, w, h).data;
  const sd = sImg.data;
  for (let y = 0; y < h; y++) {
    const sy = Math.min(sel.h - 1, Math.floor((y / h) * sel.h));
    for (let x = 0; x < w; x++) {
      const sx = Math.min(sel.w - 1, Math.floor((x / w) * sel.w));
      const t = sel.data[sy * sel.w + sx] / 255;
      if (t <= 0) continue;
      const p = (y * w + x) * 4;
      sd[p] = sd[p] + (gData[p] - sd[p]) * t;
      sd[p + 1] = sd[p + 1] + (gData[p + 1] - sd[p + 1]) * t;
      sd[p + 2] = sd[p + 2] + (gData[p + 2] - sd[p + 2]) * t;
      sd[p + 3] = sd[p + 3] + (gData[p + 3] - sd[p + 3]) * t;
    }
  }
  og.putImageData(sImg, 0, 0);
  return out;
}

/** Expand canvas with transparent border padding and create an outpaint selection mask with slight seam overlap. */
export function buildOutpaintPrep(
  src: HTMLCanvasElement,
  top: number,
  right: number,
  bottom: number,
  left: number,
  seamOverlap = 12,
): { expandedCanvas: HTMLCanvasElement; selectionMask: SelectionMask } {
  const t = clamp(Math.round(top), 0, 1024);
  const r = clamp(Math.round(right), 0, 1024);
  const b = clamp(Math.round(bottom), 0, 1024);
  const l = clamp(Math.round(left), 0, 1024);
  const nw = src.width + l + r;
  const nh = src.height + t + b;

  const expanded = document.createElement('canvas');
  expanded.width = nw;
  expanded.height = nh;
  const eg = expanded.getContext('2d')!;
  eg.drawImage(src, l, t);

  // Mark outside + slight inner seam border as selected for seamless blend
  const sel = createSelection(nw, nh);
  const ox0 = l + (l > 0 ? seamOverlap : 0);
  const oy0 = t + (t > 0 ? seamOverlap : 0);
  const ox1 = l + src.width - (r > 0 ? seamOverlap : 0);
  const oy1 = t + src.height - (b > 0 ? seamOverlap : 0);
  for (let y = 0; y < nh; y++) {
    for (let x = 0; x < nw; x++) {
      if (x < ox0 || x >= ox1 || y < oy0 || y >= oy1) {
        sel.data[y * nw + x] = 255;
      }
    }
  }
  featherSelection(sel, Math.min(8, Math.max(2, Math.floor(seamOverlap / 2))));
  sel.edges = computeEdges(sel);
  return { expandedCanvas: expanded, selectionMask: sel };
}

async function openAiGenerate(cfg: CloudAiConfig, prompt: string, width: number, height: number): Promise<HTMLCanvasElement> {
  const base = cfg.baseUrl.replace(/\/+$/, '');
  const model = cfg.model.trim() || 'gpt-image-1';
  const body: Record<string, unknown> = {
    model,
    prompt,
    size: pickOpenAiSize(width, height, model),
    n: 1,
  };
  if (model.startsWith('dall-e')) body.response_format = 'b64_json';

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (cfg.apiKey.trim()) headers.Authorization = `Bearer ${cfg.apiKey.trim()}`;

  const res = await fetch(`${base}/images/generations`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await parseErrorResponse(res, cfg.apiKey));
  const json = (await res.json()) as { data?: { b64_json?: string; url?: string }[] };
  const item = json.data?.[0];
  if (item?.b64_json) return await blobOrB64ToCanvas(item.b64_json, 'image/png');
  if (item?.url) return await urlToCanvas(item.url);
  throw new Error('Endpoint returned no image data (expected data[0].b64_json or url).');
}

async function openAiEdit(
  cfg: CloudAiConfig,
  srcCanvas: HTMLCanvasElement,
  maskCanvas: HTMLCanvasElement | null,
  prompt: string,
): Promise<HTMLCanvasElement> {
  const base = cfg.baseUrl.replace(/\/+$/, '');
  const model = cfg.model.trim() || 'gpt-image-1';
  const scaled = scaleDownCanvas(srcCanvas, 1536);
  const imgBlob = await canvasToPngBlob(scaled);

  const form = new FormData();
  form.append('model', model);
  form.append('prompt', prompt);
  form.append('size', pickOpenAiSize(scaled.width, scaled.height, model));
  form.append('image', new File([imgBlob], 'image.png', { type: 'image/png' }));
  if (maskCanvas) {
    const maskScaled = document.createElement('canvas');
    maskScaled.width = scaled.width;
    maskScaled.height = scaled.height;
    maskScaled.getContext('2d')!.drawImage(maskCanvas, 0, 0, scaled.width, scaled.height);
    const maskBlob = await canvasToPngBlob(maskScaled);
    form.append('mask', new File([maskBlob], 'mask.png', { type: 'image/png' }));
  }

  // Do NOT set Content-Type manually so the browser sets the multipart boundary.
  const headers: Record<string, string> = {};
  if (cfg.apiKey.trim()) headers.Authorization = `Bearer ${cfg.apiKey.trim()}`;

  const res = await fetch(`${base}/images/edits`, {
    method: 'POST',
    headers,
    body: form,
  });
  if (!res.ok) throw new Error(await parseErrorResponse(res, cfg.apiKey));
  const json = (await res.json()) as { data?: { b64_json?: string; url?: string }[] };
  const item = json.data?.[0];
  if (item?.b64_json) return await blobOrB64ToCanvas(item.b64_json, 'image/png');
  if (item?.url) return await urlToCanvas(item.url);
  throw new Error('Endpoint returned no edited image data.');
}

async function geminiGenerateContent(
  cfg: CloudAiConfig,
  parts: Record<string, unknown>[],
): Promise<HTMLCanvasElement> {
  const base = cfg.baseUrl.replace(/\/+$/, '');
  const model = encodeURIComponent(cfg.model.trim() || 'gemini-2.5-flash-image');
  const url = `${base}/models/${model}:generateContent`;

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (cfg.apiKey.trim()) headers['x-goog-api-key'] = cfg.apiKey.trim();

  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      contents: [{ parts }],
      generationConfig: { responseModalities: ['IMAGE', 'TEXT'] },
    }),
  });
  if (!res.ok) throw new Error(await parseErrorResponse(res, cfg.apiKey));
  const json = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string; inlineData?: { mimeType?: string; data?: string } }[] } }[];
  };
  const outParts = json.candidates?.[0]?.content?.parts || [];
  const imgPart = outParts.find((p) => p.inlineData?.data);
  if (imgPart?.inlineData?.data) {
    return await blobOrB64ToCanvas(imgPart.inlineData.data, imgPart.inlineData.mimeType || 'image/png');
  }
  const textMsg = outParts.map((p) => p.text).filter(Boolean).join(' ');
  throw new Error(textMsg ? `Model returned text only: ${textMsg.slice(0, 220)}` : 'Gemini returned no image in response.');
}

function wrapFetchErr(err: unknown, cfg: CloudAiConfig): Error {
  const msg = err instanceof Error ? err.message : String(err);
  if (/failed to fetch|networkerror|load failed/i.test(msg)) {
    let host = cfg.baseUrl;
    try { host = new URL(cfg.baseUrl).origin; } catch {}
    return new Error(`Could not reach ${host} (${sanitizeError(msg, cfg.apiKey)}). Check internet access, CORS policy on custom endpoints, ad-blockers, or API URL.`);
  }
  return new Error(sanitizeError(msg, cfg.apiKey));
}

/** Generate a new image from text prompt via configured cloud AI provider. */
export async function cloudTextToImage(
  cfg: CloudAiConfig,
  prompt: string,
  width = 1024,
  height = 1024,
): Promise<HTMLCanvasElement> {
  assertReady(cfg);
  const p = prompt.trim();
  if (!p) throw new Error('Enter a prompt first.');
  try {
    if (cfg.provider === 'gemini') {
      return await geminiGenerateContent(cfg, [{ text: p }]);
    }
    return await openAiGenerate(cfg, p, width, height);
  } catch (err) {
    throw wrapFetchErr(err, cfg);
  }
}

/** Generative Fill / Inpaint using active selection mask (blends result strictly inside selection). */
export async function cloudGenerativeFill(
  cfg: CloudAiConfig,
  srcCanvas: HTMLCanvasElement,
  selection: SelectionMask,
  prompt: string,
): Promise<HTMLCanvasElement> {
  assertReady(cfg);
  const p = prompt.trim();
  if (!p) throw new Error('Describe what should fill the selected area.');
  try {
    if (cfg.provider === 'gemini') {
      const scaled = scaleDownCanvas(srcCanvas, 1280);
      const imgB64 = await canvasToBase64Png(scaled);
      const maskGuide = buildWhiteBlackMaskCanvas(scaled.width, scaled.height, selection);
      const maskB64 = await canvasToBase64Png(maskGuide);
      const edited = await geminiGenerateContent(cfg, [
        {
          text: `Edit the first image using the second black-and-white mask image. Regenerate ONLY the white masked region to match: "${p}". Keep all black masked regions faithful and blend lighting/perspective seamlessly at the boundary. Output the full edited image.`,
        },
        { inlineData: { mimeType: 'image/png', data: imgB64 } },
        { inlineData: { mimeType: 'image/png', data: maskB64 } },
      ]);
      return blendWithSelection(srcCanvas, edited, selection);
    }
    const maskCv = buildOpenAiMaskCanvas(srcCanvas.width, srcCanvas.height, selection);
    const edited = await openAiEdit(cfg, srcCanvas, maskCv, p);
    return blendWithSelection(srcCanvas, edited, selection);
  } catch (err) {
    throw wrapFetchErr(err, cfg);
  }
}

/** Outpaint / expand canvas borders seamlessly using the configured cloud AI provider. */
export async function cloudOutpaint(
  cfg: CloudAiConfig,
  srcCanvas: HTMLCanvasElement,
  opts: { top: number; right: number; bottom: number; left: number; prompt: string },
): Promise<HTMLCanvasElement> {
  assertReady(cfg);
  if (opts.top <= 0 && opts.right <= 0 && opts.bottom <= 0 && opts.left <= 0) {
    throw new Error('Add expansion pixels on at least one side.');
  }
  const { expandedCanvas, selectionMask } = buildOutpaintPrep(srcCanvas, opts.top, opts.right, opts.bottom, opts.left, 14);
  const prompt = opts.prompt.trim() || 'Seamlessly extend the background, lighting, textures, and scenery naturally into the blank expanded edges.';
  return await cloudGenerativeFill(cfg, expandedCanvas, selectionMask, prompt);
}

/** Full-image prompt-driven retouch or style transfer. */
export async function cloudPromptEdit(
  cfg: CloudAiConfig,
  srcCanvas: HTMLCanvasElement,
  prompt: string,
): Promise<HTMLCanvasElement> {
  assertReady(cfg);
  const p = prompt.trim();
  if (!p) throw new Error('Enter an editing instruction first.');
  try {
    if (cfg.provider === 'gemini') {
      const scaled = scaleDownCanvas(srcCanvas, 1280);
      const imgB64 = await canvasToBase64Png(scaled);
      return await geminiGenerateContent(cfg, [
        { text: `Edit this image: ${p}. Return only the edited image.` },
        { inlineData: { mimeType: 'image/png', data: imgB64 } },
      ]);
    }
    return await openAiEdit(cfg, srcCanvas, null, p);
  } catch (err) {
    throw wrapFetchErr(err, cfg);
  }
}
