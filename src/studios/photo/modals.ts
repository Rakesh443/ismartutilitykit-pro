import type { ToolContext } from '../../types/globals';
import { Adjustments, Layer, PRESETS, defaultAdjustments, uid } from './types';
import { applyGlobalAdjustments } from './engine';
import { ExportFormat } from './codecs';
import { encodeSfwPane, SFW_PANES_2UP, SFW_PANES_4UP, SfwPaneResult } from './saveForWeb';
import {
  ActionSet,
  ActionStep,
  BUILTIN_ACTIONS,
  describeStep,
  runBatchToZip,
  runStepsOnCanvas,
} from './actions';
import type { SelectionMask } from './selection';
import {
  CloudPersistMode,
  CloudProvider,
  PROVIDER_DEFAULTS,
  clearCloudConfig,
  cloudGenerativeFill,
  cloudOutpaint,
  cloudPromptEdit,
  cloudTextToImage,
  hasCloudConfigReady,
  loadCloudConfig,
  saveCloudConfig,
} from './cloudAi';
import {
  LiquifyMode,
  Point2D,
  applyLiquifyBrush,
  applyPerspectiveWarp,
  createLiquifyField,
  renderLiquify,
  resetLiquifyField,
} from './warp';

export interface ModalHost {
  bg: HTMLElement;
  box: HTMLElement;
  ctx: ToolContext;
}

/** Save for Web 2-Up / 4-Up side-by-side comparison modal */
export function openSaveForWebModal(host: ModalHost, srcCanvas: HTMLCanvasElement): void {
  const { bg, box, ctx } = host;
  bg.classList.remove('hidden');
  bg.onclick = (e) => { if (e.target === bg) cleanup(); };

  let mode: '4up' | '2up' = '4up';
  let quality = 82;
  let scale = 1;
  let results: SfwPaneResult[] = [];
  let selectedIdx = 1;

  const revokeAll = () => { results.forEach((r) => URL.revokeObjectURL(r.url)); results = []; };
  const cleanup = () => { revokeAll(); bg.classList.add('hidden'); };

  box.style.maxWidth = '760px';
  box.innerHTML = `<div class="toolbar" style="justify-content:space-between">
      <strong>Save for Web — ${mode.toUpperCase()} Compare</strong>
      <div class="toolbar" style="gap:5px">
        <button type="button" class="pro-chip active" id="sfw4">4-Up</button>
        <button type="button" class="pro-chip" id="sfw2">2-Up</button>
        <button type="button" class="api-x-btn" id="sfwX">×</button>
      </div>
    </div>
    <div class="toolbar" style="gap:10px;flex-wrap:wrap">
      <label class="small">Quality (<span class="mono" id="sfwQV">${quality}</span>%)
        <input type="range" id="sfwQ" min="10" max="100" value="${quality}" style="width:130px;vertical-align:middle">
      </label>
      <label class="small">Scale
        <select class="select" id="sfwSc" style="padding:3px 6px;font-size:12px">
          <option value="0.5">0.5×</option>
          <option value="0.75">0.75×</option>
          <option value="1" selected>1× (${srcCanvas.width}×${srcCanvas.height})</option>
          <option value="2">2×</option>
        </select>
      </label>
      <button type="button" class="btn btn-sm" id="sfwRe">Re-encode</button>
      <span class="small muted" id="sfwStat" style="margin-left:auto">Encoding panes…</span>
    </div>
    <div class="psp-sfw-grid" id="sfwGrid"></div>
    <div class="toolbar" style="justify-content:flex-end;gap:6px">
      <button type="button" class="btn btn-sm" id="sfwCancel">Cancel</button>
      <button type="button" class="btn btn-sm btn-yellow" id="sfwDl" disabled>Download Selected</button>
    </div>`;

  const q = <T extends HTMLElement = HTMLElement>(s: string) => box.querySelector(s) as T;

  const renderPanes = async () => {
    revokeAll();
    const grid = q('#sfwGrid');
    const stat = q('#sfwStat');
    const dl = q<HTMLButtonElement>('#sfwDl');
    dl.disabled = true;
    stat.textContent = 'Encoding panes…';
    const configs = mode === '4up' ? SFW_PANES_4UP : SFW_PANES_2UP;
    grid.innerHTML = configs.map((c) => `<div class="psp-sfw-pane"><div style="height:148px;display:flex;align-items:center;justify-content:center;font-size:12px" class="muted">Encoding ${c.label}…</div><div class="psp-sfw-meta"><strong>${c.label}</strong><span>…</span></div></div>`).join('');

    const next: SfwPaneResult[] = [];
    for (let i = 0; i < configs.length; i++) {
      try {
        const res = await encodeSfwPane(srcCanvas, scale, configs[i].fmt, configs[i].label, quality / 100);
        next.push(res);
      } catch {
        // Skip unsupported encoder gracefully
      }
    }
    results = next;
    if (selectedIdx >= results.length) selectedIdx = 0;
    const baseSize = results[0]?.size || 1;
    grid.innerHTML = results.map((r, i) => {
      const pct = i === 0 ? '' : ` (${r.size <= baseSize ? '−' : '+'}${Math.abs(Math.round((1 - r.size / baseSize) * 100))}%)`;
      return `<div class="psp-sfw-pane${i === selectedIdx ? ' active' : ''}" data-sfwi="${i}">
        <img src="${r.url}" alt="${ctx.esc(r.label)}">
        <div class="psp-sfw-meta"><strong>${ctx.esc(r.label)}</strong><span class="mono">${ctx.fmtBytes(r.size)}${pct} · ${r.ms}ms</span></div>
      </div>`;
    }).join('');
    grid.querySelectorAll<HTMLElement>('[data-sfwi]').forEach((el) => {
      el.onclick = () => {
        selectedIdx = Number(el.dataset.sfwi);
        grid.querySelectorAll('.psp-sfw-pane').forEach((p, idx) => p.classList.toggle('active', idx === selectedIdx));
      };
    });
    stat.textContent = results.length ? `Click a pane to select · ${results.length} formats ready` : 'No formats encoded';
    dl.disabled = !results.length;
  };

  q('#sfwX').onclick = cleanup;
  q('#sfwCancel').onclick = cleanup;
  q('#sfw4').onclick = () => { mode = '4up'; q('#sfw4').classList.add('active'); q('#sfw2').classList.remove('active'); void renderPanes(); };
  q('#sfw2').onclick = () => { mode = '2up'; q('#sfw2').classList.add('active'); q('#sfw4').classList.remove('active'); void renderPanes(); };
  q('#sfwQ').oninput = () => { quality = Number(q<HTMLInputElement>('#sfwQ').value); q('#sfwQV').textContent = String(quality); };
  q('#sfwSc').onchange = () => { scale = Number(q<HTMLSelectElement>('#sfwSc').value) || 1; void renderPanes(); };
  q('#sfwRe').onclick = () => void renderPanes();
  q('#sfwDl').onclick = () => {
    const r = results[selectedIdx];
    if (r) { ctx.downloadBlob(r.blob, `ismart-web-opt.${r.ext}`); ctx.toast(`Downloaded ${r.label} (${ctx.fmtBytes(r.size)})`); }
  };

  void renderPanes();
}

/** Camera RAW Develop Dialog (FlashRaw Rust/WASM decode + live develop sliders) */
export async function openRawDevelopModal(
  host: ModalHost,
  file: File,
  onCommit: (canvas: HTMLCanvasElement, exif: Record<string, unknown>, label: string) => void,
): Promise<void> {
  const { bg, box, ctx } = host;
  bg.classList.remove('hidden');
  box.style.maxWidth = '740px';
  box.innerHTML = `<div class="toolbar" style="justify-content:space-between"><strong>Camera RAW Develop — ${ctx.esc(file.name)}</strong><button type="button" class="api-x-btn" id="rawX">×</button></div>
    <div style="padding:28px;text-align:center"><strong>Decoding sensor RAW via FlashRaw (Rust/WASM)…</strong><p class="small muted">Demosaicing ${ctx.fmtBytes(file.size)} locally inside your browser.</p></div>`;
  const q = <T extends HTMLElement = HTMLElement>(s: string) => box.querySelector(s) as T;
  q('#rawX').onclick = () => bg.classList.add('hidden');

  try {
    const { decodeRawFile } = await import('./raw');
    const raw = await decodeRawFile(file);
    const devAdj: Adjustments = defaultAdjustments();
    const wmOff = { on: false, text: '', pos: 'br' as const, opacity: 0, color: '#fff', size: 20 };
    const maxPrev = 720;
    const sc = Math.min(1, maxPrev / Math.max(raw.width, raw.height));
    const prevSrc = document.createElement('canvas');
    prevSrc.width = Math.max(1, Math.round(raw.width * sc));
    prevSrc.height = Math.max(1, Math.round(raw.height * sc));
    prevSrc.getContext('2d')!.drawImage(raw.canvas, 0, 0, prevSrc.width, prevSrc.height);

    box.innerHTML = `<div class="toolbar" style="justify-content:space-between">
        <strong>Camera RAW Develop — ${ctx.esc(raw.formatLabel)} (${raw.width}×${raw.height})</strong>
        <button type="button" class="api-x-btn" id="rawX">×</button>
      </div>
      <div class="psp-raw-grid">
        <canvas id="rawPrev"></canvas>
        <div style="display:flex;flex-direction:column;gap:5px">
          <div class="small muted">${ctx.esc(String(raw.exif.Make || ''))} ${ctx.esc(String(raw.exif.Model || ''))} · Decoded in ${raw.exif.DecodeMs ?? 0}ms</div>
          ${([
            ['exposure', 'Exposure', -100, 100],
            ['temp', 'Warmth', -100, 100],
            ['tint', 'Tint', -100, 100],
            ['contrast', 'Contrast', -100, 100],
            ['highlights', 'Highlights', -100, 100],
            ['shadows', 'Shadows', -100, 100],
            ['saturation', 'Saturation', -100, 100],
            ['clarity', 'Clarity', 0, 100],
          ] as const).map(([k, l, mn, mx]) => `<div class="pro-sl-row"><span>${l}</span><input type="range" min="${mn}" max="${mx}" value="0" data-ra="${k}"><span class="mono" id="rv_${k}">0</span></div>`).join('')}
          <button type="button" class="btn btn-sm" id="rawReset">Reset Develop</button>
        </div>
      </div>
      <div class="toolbar" style="justify-content:flex-end;gap:6px">
        <button type="button" class="btn btn-sm" id="rawCancel">Cancel</button>
        <button type="button" class="btn btn-sm btn-yellow" id="rawOpen">Open Developed Layer</button>
      </div>`;

    const prevCv = q<HTMLCanvasElement>('#rawPrev');
    const drawPrev = () => applyGlobalAdjustments(prevSrc, prevCv, devAdj, null, wmOff);
    drawPrev();
    box.querySelectorAll<HTMLInputElement>('[data-ra]').forEach((el) => {
      el.oninput = () => {
        const k = el.dataset.ra as keyof Adjustments;
        (devAdj as unknown as Record<string, number>)[k] = Number(el.value);
        q(`#rv_${k}`).textContent = el.value;
        drawPrev();
      };
    });
    q('#rawReset').onclick = () => {
      Object.assign(devAdj, defaultAdjustments());
      box.querySelectorAll<HTMLInputElement>('[data-ra]').forEach((el) => { el.value = '0'; q(`#rv_${el.dataset.ra}`).textContent = '0'; });
      drawPrev();
    };
    q('#rawX').onclick = () => bg.classList.add('hidden');
    q('#rawCancel').onclick = () => bg.classList.add('hidden');
    q('#rawOpen').onclick = () => {
      const fullOut = document.createElement('canvas');
      applyGlobalAdjustments(raw.canvas, fullOut, devAdj, null, wmOff);
      onCommit(fullOut, raw.exif, raw.formatLabel);
      bg.classList.add('hidden');
    };
  } catch (err) {
    bg.classList.add('hidden');
    ctx.toast(`RAW decode error: ${err instanceof Error ? err.message : String(err)}`);
  }
}

/** Actions Macro Recorder + Batch ZIP Processor Modal */
export function openActionsModal(
  host: ModalHost,
  getCurrentCanvas: () => HTMLCanvasElement,
  onApplyToDoc: (out: HTMLCanvasElement, label: string) => void,
  savedActions: ActionStep[],
  setSavedActions: (steps: ActionStep[]) => void,
): void {
  const { bg, box, ctx } = host;
  bg.classList.remove('hidden');
  bg.onclick = (e) => { if (e.target === bg) bg.classList.add('hidden'); };
  box.style.maxWidth = '640px';
  let steps: ActionStep[] = [...savedActions];
  let batchFiles: File[] = [];

  const render = () => {
    box.innerHTML = `<div class="toolbar" style="justify-content:space-between">
        <strong>Actions Macro Recorder &amp; Batch ZIP</strong>
        <button type="button" class="api-x-btn" id="actX">×</button>
      </div>
      <div class="pro-grid-2">
        <label class="small">Starter Action Set
          <select class="select" id="actPreset" style="padding:4px;font-size:12px">
            <option value="">Choose built-in…</option>
            ${BUILTIN_ACTIONS.map((a, i) => `<option value="${i}">${ctx.esc(a.name)}</option>`).join('')}
          </select>
        </label>
        <div style="display:flex;gap:4px;align-items:flex-end">
          <label class="btn btn-sm" style="cursor:pointer;flex:1;text-align:center">Load .iskact<input type="file" accept=".iskact,.json" id="actLoad" class="sr-only"></label>
          <button type="button" class="btn btn-sm" id="actSave" style="flex:1">Save .iskact</button>
        </div>
      </div>
      <div class="toolbar" style="gap:5px;flex-wrap:wrap">
        <select class="select" id="actAddKind" style="padding:4px;font-size:12px">
          <option value="auto-enhance">Auto-Enhance</option>
          <option value="preset:Cinematic">Preset: Cinematic</option>
          <option value="preset:Warm Film">Preset: Warm Film</option>
          <option value="preset:Moody B&W">Preset: Moody B&amp;W</option>
          <option value="preset:Teal & Orange">Preset: Teal &amp; Orange</option>
          <option value="resize:1280">Resize max 1280px (fit)</option>
          <option value="resize:1920">Resize max 1920px (fit)</option>
          <option value="watermark">Watermark Stamp</option>
          <option value="remove-white-bg">Remove White BG</option>
        </select>
        <button type="button" class="btn btn-sm btn-yellow" id="actAddBtn">+ Add Step</button>
        <button type="button" class="btn btn-sm" id="actClear">Clear</button>
      </div>
      <div class="psp-action-list">${steps.length ? steps.map((s, i) => `<div class="psp-action-item"><span><strong>${i + 1}.</strong> ${ctx.esc(describeStep(s))}</span><button type="button" class="wb-btn wb-btn-danger" data-adel="${i}">×</button></div>`).join('') : '<div class="small muted">No steps queued yet — add steps or pick a starter set above.</div>'}</div>
      <div class="pro-sec" style="padding:8px 0 0;border:0">
        <div class="pro-sec-head"><span>Batch Process Multiple Images → ZIP</span></div>
        <div class="pro-grid-3">
          <label class="btn btn-sm" style="cursor:pointer;text-align:center">Pick Files (${batchFiles.length})<input type="file" multiple accept="image/*,.psd,.heic,.avif,.jxl,.tiff?" id="actFiles" class="sr-only"></label>
          <select class="select" id="actFmt" style="padding:4px;font-size:11.5px">
            <option value="image/webp">WebP</option>
            <option value="image/jpeg">MozJPEG</option>
            <option value="image/png">PNG</option>
            <option value="image/avif">AVIF (WASM)</option>
          </select>
          <input type="number" class="input" id="actQ" min="15" max="100" value="85" title="Quality %" style="padding:4px;font-size:12px">
        </div>
        <div id="actProg" class="small muted" style="margin-top:4px"></div>
      </div>
      <div class="toolbar" style="justify-content:flex-end;gap:6px">
        <button type="button" class="btn btn-sm" id="actRunCur">Apply to Current Doc</button>
        <button type="button" class="btn btn-sm btn-yellow" id="actRunBatch"${batchFiles.length && steps.length ? '' : ' disabled'}>Run Batch → ZIP</button>
      </div>`;

    const q = <T extends HTMLElement = HTMLElement>(s: string) => box.querySelector(s) as T;
    q('#actX').onclick = () => { setSavedActions(steps); bg.classList.add('hidden'); };
    q<HTMLSelectElement>('#actPreset').onchange = (e) => {
      const idx = (e.target as HTMLSelectElement).value;
      if (idx !== '') { steps = JSON.parse(JSON.stringify(BUILTIN_ACTIONS[Number(idx)].steps)); setSavedActions(steps); render(); }
    };
    q('#actAddBtn').onclick = () => {
      const v = q<HTMLSelectElement>('#actAddKind').value;
      if (v === 'auto-enhance') steps.push({ kind: 'auto-enhance' });
      else if (v.startsWith('preset:')) {
        const name = v.slice(7);
        if (PRESETS[name]) steps.push({ kind: 'preset', name });
      } else if (v.startsWith('resize:')) {
        const sz = Number(v.slice(7));
        steps.push({ kind: 'resize', width: sz, height: sz, keepAspect: true });
      } else if (v === 'watermark') {
        steps.push({ kind: 'watermark', text: '© iSmartUtilityKit Pro', pos: 'br', opacity: 0.5, color: '#ffffff', size: 24 });
      } else if (v === 'remove-white-bg') {
        steps.push({ kind: 'remove-white-bg', tolerance: 28 });
      }
      setSavedActions(steps);
      render();
    };
    q('#actClear').onclick = () => { steps = []; setSavedActions(steps); render(); };
    box.querySelectorAll<HTMLButtonElement>('[data-adel]').forEach((b) => {
      b.onclick = () => { steps.splice(Number(b.dataset.adel), 1); setSavedActions(steps); render(); };
    });
    q('#actSave').onclick = () => {
      const set: ActionSet = { name: 'Custom Action', version: 1, steps };
      ctx.downloadText(JSON.stringify(set, null, 2), 'photo-action.iskact', 'application/json');
    };
    q<HTMLInputElement>('#actLoad').onchange = async (e) => {
      const f = (e.target as HTMLInputElement).files?.[0]; if (!f) return;
      try {
        const parsed = JSON.parse(await f.text()) as ActionSet;
        if (Array.isArray(parsed.steps)) { steps = parsed.steps; setSavedActions(steps); render(); ctx.toast(`Loaded ${steps.length} action steps`); }
      } catch { ctx.toast('Invalid .iskact file'); }
    };
    q<HTMLInputElement>('#actFiles').onchange = (e) => {
      batchFiles = Array.from((e.target as HTMLInputElement).files || []);
      render();
    };
    q('#actRunCur').onclick = async () => {
      if (!steps.length) return ctx.toast('Add at least one action step');
      const out = await runStepsOnCanvas(getCurrentCanvas(), steps);
      onApplyToDoc(out, 'Action Result');
      setSavedActions(steps);
      bg.classList.add('hidden');
    };
    q('#actRunBatch').onclick = async () => {
      const btn = q<HTMLButtonElement>('#actRunBatch');
      const prog = q('#actProg');
      btn.disabled = true;
      try {
        const fmt = q<HTMLSelectElement>('#actFmt').value as ExportFormat;
        const qual = Math.max(0.15, Math.min(1, (Number(q<HTMLInputElement>('#actQ').value) || 85) / 100));
        const zip = await runBatchToZip(batchFiles, steps, fmt, qual, (done, tot, nm) => {
          prog.textContent = `Processing ${done}/${tot}: ${nm}`;
        });
        ctx.downloadBlob(zip, 'ismart-batch-processed.zip');
        ctx.toast(`Batch complete: ${batchFiles.length} images exported!`);
        bg.classList.add('hidden');
      } catch (err) {
        ctx.toast(`Batch error: ${err instanceof Error ? err.message : String(err)}`);
        btn.disabled = false;
      }
    };
  };
  render();
}

export type CloudModalMode = 'txt2img' | 'genfill' | 'outpaint' | 'edit' | 'settings';

export interface CloudModalCallbacks {
  getComposite: () => HTMLCanvasElement;
  getActiveRaster: () => HTMLCanvasElement | null;
  getSelection: () => SelectionMask | null;
  getDocSize: () => { w: number; h: number };
  onAddLayer: (cv: HTMLCanvasElement, name: string, replaceDoc?: boolean) => void;
  onReplaceActiveLayer: (cv: HTMLCanvasElement, label: string, resizeDoc?: boolean) => void;
  onConfigChanged?: () => void;
}

/** Optional BYO-key Cloud AI Modal: Text-to-Image, Generative Fill, Outpainting, Prompt Edit */
export function openCloudAiModal(
  host: ModalHost,
  initialMode: CloudModalMode,
  cb: CloudModalCallbacks,
): void {
  const { bg, box, ctx } = host;
  bg.classList.remove('hidden');
  bg.onclick = (e) => { if (e.target === bg) bg.classList.add('hidden'); };
  box.style.maxWidth = '660px';

  let mode: CloudModalMode = initialMode;
  let cfg = loadCloudConfig();
  let busy = false;
  let statusMsg = '';
  let errMsg = '';
  let lastPrompt = '';
  let outTop = 0;
  let outRight = 160;
  let outBottom = 0;
  let outLeft = 160;
  let targetSize = '1024x1024';
  let addAsLayer = true;

  // If user clicked a generation tab without a required key, prompt Settings clearly
  const render = () => {
    const ready = hasCloudConfigReady(cfg);
    const def = PROVIDER_DEFAULTS[cfg.provider];
    const docSz = cb.getDocSize();
    const sel = cb.getSelection();
    const tabs: [CloudModalMode, string][] = [
      ['txt2img', 'Text→Img'],
      ['genfill', 'Gen Fill'],
      ['outpaint', 'Outpaint'],
      ['edit', 'Prompt Edit'],
      ['settings', '🔑 Settings'],
    ];

    let bodyHtml = '';
    if (mode === 'settings') {
      bodyHtml = `
        <div class="psp-privacy-pill">
          <strong>Client-side BYO Key:</strong> Requests go directly from your browser to your selected provider. Keys are stored in session RAM by default (or opt-in <code>localStorage</code>) and never sent to any iSmartUtilityKit server.
        </div>
        <div class="pro-grid-2">
          <label class="small">Provider
            <select class="select" id="caiProv" style="padding:5px;font-size:12px">
              <option value="openai"${cfg.provider === 'openai' ? ' selected' : ''}>OpenAI Images (gpt-image-1 / dall-e-3)</option>
              <option value="gemini"${cfg.provider === 'gemini' ? ' selected' : ''}>Google Gemini (Nano Banana / Flash Image)</option>
              <option value="custom"${cfg.provider === 'custom' ? ' selected' : ''}>Custom OpenAI-Compatible (Local Flux/SDXL)</option>
            </select>
          </label>
          <label class="small">Model ID
            <input class="input" id="caiModel" value="${ctx.esc(cfg.model)}" placeholder="${ctx.esc(def.model)}" style="padding:5px 7px;font-size:12px">
          </label>
        </div>
        <label class="small">API Base URL
          <input class="input" id="caiBase" value="${ctx.esc(cfg.baseUrl)}" placeholder="${ctx.esc(def.baseUrl)}" style="padding:5px 7px;font-size:12px">
        </label>
        <label class="small">API Key ${def.needsKey ? '(required)' : '(optional)'}
          <input class="input" type="password" id="caiKey" value="${ctx.esc(cfg.apiKey)}" placeholder="${ctx.esc(def.keyHint)}" autocomplete="off" spellcheck="false" style="padding:5px 7px;font-size:12px">
        </label>
        <label class="small">Key Storage
          <select class="select" id="caiPersist" style="padding:5px;font-size:12px">
            <option value="session"${cfg.persist === 'session' ? ' selected' : ''}>Session RAM only (clears on page reload — safest)</option>
            <option value="local"${cfg.persist === 'local' ? ' selected' : ''}>Remember in localStorage on this browser</option>
          </select>
        </label>
        <div class="toolbar" style="justify-content:space-between;margin-top:4px">
          <button type="button" class="btn btn-sm" id="caiClearKey">Clear Saved Key</button>
          <button type="button" class="btn btn-sm btn-yellow" id="caiSaveCfg">Save Settings</button>
        </div>`;
    } else if (mode === 'txt2img') {
      bodyHtml = `
        <label class="small">Prompt
          <textarea class="textarea" id="caiPrompt" rows="3" placeholder="e.g. Studio product photo of matte ceramic coffee mug on warm oak table, soft morning window light, crisp shadows">${ctx.esc(lastPrompt)}</textarea>
        </label>
        <div class="pro-grid-2">
          <label class="small">Aspect / Size
            <select class="select" id="caiSize" style="padding:5px;font-size:12px">
              <option value="1024x1024"${targetSize === '1024x1024' ? ' selected' : ''}>Square (1024 × 1024)</option>
              <option value="1536x1024"${targetSize === '1536x1024' ? ' selected' : ''}>Landscape (1536 × 1024)</option>
              <option value="1024x1536"${targetSize === '1024x1536' ? ' selected' : ''}>Portrait (1024 × 1536)</option>
            </select>
          </label>
          <label class="check-row small" style="align-self:end;padding-bottom:6px">
            <input type="checkbox" id="caiAsLayer"${addAsLayer ? ' checked' : ''}>Add as new layer (keep doc)
          </label>
        </div>
        <div class="toolbar" style="justify-content:flex-end;gap:6px">
          <button type="button" class="btn btn-sm btn-yellow" id="caiRun"${busy ? ' disabled' : ''}>${busy ? 'Generating…' : 'Generate Image'}</button>
        </div>`;
    } else if (mode === 'genfill') {
      bodyHtml = sel
        ? `<div class="small" style="color:#047857;font-weight:700">✓ Active selection detected — only selected pixels will be regenerated &amp; blended back.</div>
           <label class="small">What should fill the selected region?
             <textarea class="textarea" id="caiPrompt" rows="3" placeholder="e.g. wooden sailboat floating peacefully on the lake with soft reflection">${ctx.esc(lastPrompt)}</textarea>
           </label>
           <div class="toolbar" style="justify-content:flex-end;gap:6px">
             <button type="button" class="btn btn-sm btn-yellow" id="caiRun"${busy ? ' disabled' : ''}>${busy ? 'Filling…' : 'Run Generative Fill'}</button>
           </div>`
        : `<div class="psp-loss-warn" style="padding:10px;border:1px solid rgba(245,158,11,0.4);border-radius:6px;background:rgba(245,158,11,0.08)">
             ⚠ No selection active. Close this dialog and drag with <strong>RectSel</strong>, <strong>OvalSel</strong>, <strong>Lasso</strong>, or <strong>Wand</strong> over the region you want to replace or generate.
           </div>`;
    } else if (mode === 'outpaint') {
      const nw = docSz.w + outLeft + outRight;
      const nh = docSz.h + outTop + outBottom;
      bodyHtml = `
        <div class="small muted">Expand canvas borders outward and generate seamless scenery around the existing image.</div>
        <div class="pro-grid-4">
          <label class="small">Top (px)<input type="number" class="input" id="caiOT" min="0" max="1024" value="${outTop}" style="padding:4px;font-size:12px"></label>
          <label class="small">Right (px)<input type="number" class="input" id="caiOR" min="0" max="1024" value="${outRight}" style="padding:4px;font-size:12px"></label>
          <label class="small">Bottom (px)<input type="number" class="input" id="caiOB" min="0" max="1024" value="${outBottom}" style="padding:4px;font-size:12px"></label>
          <label class="small">Left (px)<input type="number" class="input" id="caiOL" min="0" max="1024" value="${outLeft}" style="padding:4px;font-size:12px"></label>
        </div>
        <div class="toolbar" style="gap:5px;flex-wrap:wrap">
          <button type="button" class="pro-chip" id="caiOWide">Wide +160 L/R</button>
          <button type="button" class="pro-chip" id="caiOTall">Tall +160 T/B</button>
          <button type="button" class="pro-chip" id="caiOAll">All +128</button>
          <span class="small mono muted" id="caiODim" style="margin-left:auto">${docSz.w}×${docSz.h} → ${nw}×${nh}</span>
        </div>
        <label class="small">Scene Extension Prompt (optional)
          <textarea class="textarea" id="caiPrompt" rows="2" placeholder="Leave blank to auto-extend matching scenery, sky, lighting &amp; textures">${ctx.esc(lastPrompt)}</textarea>
        </label>
        <div class="toolbar" style="justify-content:flex-end;gap:6px">
          <button type="button" class="btn btn-sm btn-yellow" id="caiRun"${busy ? ' disabled' : ''}>${busy ? 'Outpainting…' : 'Expand &amp; Outpaint'}</button>
        </div>`;
    } else {
      bodyHtml = `
        <label class="small">Full-Image Edit / Style Instruction
          <textarea class="textarea" id="caiPrompt" rows="3" placeholder="e.g. Convert daylight sky into dramatic golden-hour sunset with warm water reflections">${ctx.esc(lastPrompt)}</textarea>
        </label>
        <label class="check-row small">
          <input type="checkbox" id="caiAsLayer"${addAsLayer ? ' checked' : ''}>Keep original (add edited result as new layer)
        </label>
        <div class="toolbar" style="justify-content:flex-end;gap:6px">
          <button type="button" class="btn btn-sm btn-yellow" id="caiRun"${busy ? ' disabled' : ''}>${busy ? 'Editing…' : 'Run Prompt Edit'}</button>
        </div>`;
    }

    box.innerHTML = `<div class="toolbar" style="justify-content:space-between;margin-bottom:4px">
        <strong>Cloud AI Studio (Phase 4 · BYO Key)</strong>
        <div class="toolbar" style="gap:6px">
          <span class="psp-ai-badge${ready ? '' : ' cpu'}">${ready ? `${ctx.esc(def.label)} · Ready` : 'Key Needed'}</span>
          <button type="button" class="api-x-btn" id="caiX">×</button>
        </div>
      </div>
      <div class="psp-cloud-tabs">
        ${tabs.map(([k, l]) => `<button type="button" class="pro-chip${mode === k ? ' active' : ''}" data-caim="${k}" style="font-size:11px;padding:5px 3px">${l}</button>`).join('')}
      </div>
      ${!ready && mode !== 'settings' ? `<div class="psp-loss-info" style="padding:7px 9px;border:1px solid rgba(14,165,233,0.3);border-radius:6px;background:rgba(14,165,233,0.08);margin-bottom:4px">No API key configured for <strong>${ctx.esc(def.label)}</strong>. Click <strong>🔑 Settings</strong> to add your own OpenAI, Gemini, or local Flux/SDXL key.</div>` : ''}
      <div style="display:flex;flex-direction:column;gap:8px">${bodyHtml}</div>
      ${statusMsg ? `<div class="small" style="color:#0369a1;margin-top:6px">${ctx.esc(statusMsg)}</div>` : ''}
      ${errMsg ? `<div class="small" style="color:#b91c1c;margin-top:6px;word-break:break-word">⚠ ${ctx.esc(errMsg)}</div>` : ''}`;

    const q = <T extends HTMLElement = HTMLElement>(s: string) => box.querySelector(s) as T;
    q('#caiX').onclick = () => bg.classList.add('hidden');
    box.querySelectorAll<HTMLButtonElement>('[data-caim]').forEach((b) => {
      b.onclick = () => {
        const pEl = box.querySelector('#caiPrompt') as HTMLTextAreaElement | null;
        if (pEl) lastPrompt = pEl.value;
        mode = b.dataset.caim as CloudModalMode;
        errMsg = '';
        statusMsg = '';
        render();
      };
    });

    if (mode === 'settings') {
      q<HTMLSelectElement>('#caiProv').onchange = (e) => {
        const nextProv = (e.target as HTMLSelectElement).value as CloudProvider;
        const nextDef = PROVIDER_DEFAULTS[nextProv];
        cfg = { ...cfg, provider: nextProv, baseUrl: nextDef.baseUrl, model: nextDef.model };
        render();
      };
      q('#caiSaveCfg').onclick = () => {
        cfg = {
          provider: q<HTMLSelectElement>('#caiProv').value as CloudProvider,
          model: q<HTMLInputElement>('#caiModel').value,
          baseUrl: q<HTMLInputElement>('#caiBase').value,
          apiKey: q<HTMLInputElement>('#caiKey').value,
          persist: q<HTMLSelectElement>('#caiPersist').value as CloudPersistMode,
        };
        saveCloudConfig(cfg);
        cb.onConfigChanged?.();
        statusMsg = `Saved ${PROVIDER_DEFAULTS[cfg.provider].label} settings (${cfg.persist === 'local' ? 'localStorage' : 'session RAM only'}).`;
        errMsg = '';
        ctx.toast('Cloud AI settings saved locally');
        render();
      };
      q('#caiClearKey').onclick = () => {
        cfg = clearCloudConfig();
        cb.onConfigChanged?.();
        statusMsg = 'Cleared API key from memory and localStorage.';
        errMsg = '';
        ctx.toast('Cleared Cloud AI key');
        render();
      };
      return;
    }

    const szSel = box.querySelector('#caiSize') as HTMLSelectElement | null;
    if (szSel) szSel.onchange = () => { targetSize = szSel.value; };
    const layerChk = box.querySelector('#caiAsLayer') as HTMLInputElement | null;
    if (layerChk) layerChk.onchange = () => { addAsLayer = layerChk.checked; };

    if (mode === 'outpaint') {
      const syncOut = () => {
        outTop = Math.max(0, Math.min(1024, Number(q<HTMLInputElement>('#caiOT').value) || 0));
        outRight = Math.max(0, Math.min(1024, Number(q<HTMLInputElement>('#caiOR').value) || 0));
        outBottom = Math.max(0, Math.min(1024, Number(q<HTMLInputElement>('#caiOB').value) || 0));
        outLeft = Math.max(0, Math.min(1024, Number(q<HTMLInputElement>('#caiOL').value) || 0));
        q('#caiODim').textContent = `${docSz.w}×${docSz.h} → ${docSz.w + outLeft + outRight}×${docSz.h + outTop + outBottom}`;
      };
      ['#caiOT', '#caiOR', '#caiOB', '#caiOL'].forEach((id) => { q<HTMLInputElement>(id).oninput = syncOut; });
      q('#caiOWide').onclick = () => { outTop = 0; outBottom = 0; outLeft = 160; outRight = 160; render(); };
      q('#caiOTall').onclick = () => { outTop = 160; outBottom = 160; outLeft = 0; outRight = 0; render(); };
      q('#caiOAll').onclick = () => { outTop = 128; outBottom = 128; outLeft = 128; outRight = 128; render(); };
    }

    const runBtn = box.querySelector('#caiRun') as HTMLButtonElement | null;
    if (runBtn) {
      runBtn.onclick = async () => {
        const pEl = box.querySelector('#caiPrompt') as HTMLTextAreaElement | null;
        lastPrompt = pEl ? pEl.value : '';
        if (!hasCloudConfigReady(cfg)) {
          errMsg = `Configure your ${PROVIDER_DEFAULTS[cfg.provider].label} API key in 🔑 Settings first.`;
          render();
          return;
        }
        busy = true;
        errMsg = '';
        statusMsg = `Calling ${PROVIDER_DEFAULTS[cfg.provider].label} (${cfg.model})…`;
        render();
        try {
          if (mode === 'txt2img') {
            const [tw, th] = targetSize.split('x').map(Number);
            const out = await cloudTextToImage(cfg, lastPrompt, tw || 1024, th || 1024);
            cb.onAddLayer(out, `AI: ${lastPrompt.slice(0, 18) || 'Generated'}`, !addAsLayer);
            ctx.toast('Cloud image generated!');
            bg.classList.add('hidden');
          } else if (mode === 'genfill') {
            const activeSel = cb.getSelection();
            if (!activeSel) throw new Error('Selection lost — create a selection first.');
            const src = cb.getActiveRaster() || cb.getComposite();
            const out = await cloudGenerativeFill(cfg, src, activeSel, lastPrompt);
            cb.onReplaceActiveLayer(out, 'Generative Fill', false);
            ctx.toast('Generative Fill applied!');
            bg.classList.add('hidden');
          } else if (mode === 'outpaint') {
            const src = cb.getComposite();
            const out = await cloudOutpaint(cfg, src, { top: outTop, right: outRight, bottom: outBottom, left: outLeft, prompt: lastPrompt });
            cb.onReplaceActiveLayer(out, 'AI Outpaint', true);
            ctx.toast(`Outpainted to ${out.width}×${out.height}!`);
            bg.classList.add('hidden');
          } else if (mode === 'edit') {
            const src = cb.getComposite();
            const out = await cloudPromptEdit(cfg, src, lastPrompt);
            if (addAsLayer) cb.onAddLayer(out, `AI Edit: ${lastPrompt.slice(0, 14) || 'Retouch'}`, false);
            else cb.onReplaceActiveLayer(out, 'AI Prompt Edit', true);
            ctx.toast('AI prompt edit complete!');
            bg.classList.add('hidden');
          }
        } catch (err) {
          errMsg = err instanceof Error ? err.message : String(err);
          statusMsg = '';
        } finally {
          busy = false;
          if (!bg.classList.contains('hidden')) render();
        }
      };
    }
  };
  render();
}

/** Interactive Liquify Mesh Warp Modal (Push / Bloat / Pinch / Twirl / Reconstruct) */
export function openLiquifyModal(
  host: ModalHost,
  srcCanvas: HTMLCanvasElement,
  onCommit: (out: HTMLCanvasElement) => void,
): void {
  const { bg, box, ctx } = host;
  bg.classList.remove('hidden');
  bg.onclick = (e) => { if (e.target === bg) bg.classList.add('hidden'); };
  box.style.maxWidth = '760px';

  // Work at responsive preview resolution for smooth 60fps sculpting, replay field at full res on commit
  const maxPrev = 640;
  const sc = Math.min(1, maxPrev / Math.max(srcCanvas.width, srcCanvas.height));
  const pw = Math.max(16, Math.round(srcCanvas.width * sc));
  const ph = Math.max(16, Math.round(srcCanvas.height * sc));
  const prevSrc = document.createElement('canvas');
  prevSrc.width = pw; prevSrc.height = ph;
  prevSrc.getContext('2d')!.drawImage(srcCanvas, 0, 0, pw, ph);

  const field = createLiquifyField(pw, ph, 56);
  let mode: LiquifyMode = 'push';
  let brushR = 64;
  let strength = 0.7;

  const modes: [LiquifyMode, string][] = [
    ['push', '↗ Push'],
    ['bloat', '◉ Bloat'],
    ['pinch', '◎ Pinch'],
    ['twirl', '↻ Twirl'],
    ['twirlCCW', '↺ CCWT'],
    ['reconstruct', '⟲ Restore'],
  ];

  box.innerHTML = `<div class="toolbar" style="justify-content:space-between">
      <strong>Liquify Studio (Phase 5 Mesh Warp)</strong>
      <button type="button" class="api-x-btn" id="lqX">×</button>
    </div>
    <div class="toolbar" style="gap:5px;flex-wrap:wrap">
      ${modes.map(([k, l]) => `<button type="button" class="pro-chip${mode === k ? ' active' : ''}" data-lqm="${k}">${l}</button>`).join('')}
      <label class="small" style="margin-left:auto">Size <span class="mono" id="lqSzV">${brushR}</span> <input type="range" id="lqSz" min="18" max="180" value="${brushR}" style="width:82px;vertical-align:middle"></label>
      <label class="small">Str <input type="range" id="lqSt" min="10" max="100" value="${Math.round(strength * 100)}" style="width:72px;vertical-align:middle"></label>
    </div>
    <div class="psp-warp-stage">
      <canvas id="lqCv" width="${pw}" height="${ph}"></canvas>
    </div>
    <div class="toolbar" style="justify-content:space-between;gap:6px">
      <span class="small muted">Click &amp; drag directly on the image to sculpt pixels cleanly.</span>
      <span class="toolbar" style="gap:6px">
        <button type="button" class="btn btn-sm" id="lqReset">Reset</button>
        <button type="button" class="btn btn-sm" id="lqCancel">Cancel</button>
        <button type="button" class="btn btn-sm btn-yellow" id="lqApply">Apply Liquify</button>
      </span>
    </div>`;

  const q = <T extends HTMLElement = HTMLElement>(s: string) => box.querySelector(s) as T;
  const cv = q<HTMLCanvasElement>('#lqCv');
  renderLiquify(prevSrc, cv, field);

  box.querySelectorAll<HTMLButtonElement>('[data-lqm]').forEach((b) => {
    b.onclick = () => {
      mode = b.dataset.lqm as LiquifyMode;
      box.querySelectorAll('[data-lqm]').forEach((x) => x.classList.toggle('active', x === b));
    };
  });
  q<HTMLInputElement>('#lqSz').oninput = (e) => { brushR = Number((e.target as HTMLInputElement).value); q('#lqSzV').textContent = String(brushR); };
  q<HTMLInputElement>('#lqSt').oninput = (e) => { strength = Number((e.target as HTMLInputElement).value) / 100; };
  q('#lqReset').onclick = () => { resetLiquifyField(field); renderLiquify(prevSrc, cv, field); };
  q('#lqX').onclick = () => bg.classList.add('hidden');
  q('#lqCancel').onclick = () => bg.classList.add('hidden');

  let dragging = false;
  let last = { x: 0, y: 0 };
  let raf = 0;
  const pt = (e: PointerEvent) => {
    const r = cv.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (pw / Math.max(1, r.width)), y: (e.clientY - r.top) * (ph / Math.max(1, r.height)) };
  };
  const schedule = () => {
    if (raf) return;
    raf = window.requestAnimationFrame(() => { raf = 0; renderLiquify(prevSrc, cv, field); });
  };

  cv.onpointerdown = (e) => {
    dragging = true;
    last = pt(e);
    cv.setPointerCapture(e.pointerId);
    applyLiquifyBrush(field, mode, last.x, last.y, last.x, last.y, brushR, strength);
    schedule();
  };
  cv.onpointermove = (e) => {
    if (!dragging) return;
    const p = pt(e);
    applyLiquifyBrush(field, mode, p.x, p.y, last.x, last.y, brushR, strength);
    last = p;
    schedule();
  };
  cv.onpointerup = () => { dragging = false; };

  q('#lqApply').onclick = () => {
    const fullField = {
      w: srcCanvas.width,
      h: srcCanvas.height,
      gw: field.gw,
      gh: field.gh,
      dx: field.dx.map((v) => v / sc),
      dy: field.dy.map((v) => v / sc),
    };
    const out = document.createElement('canvas');
    renderLiquify(srcCanvas, out, fullField);
    onCommit(out);
    bg.classList.add('hidden');
    ctx.toast('Applied Liquify mesh warp!');
  };
}

/** Interactive 4-Corner Perspective Warp / Homography Modal */
export function openPerspectiveModal(
  host: ModalHost,
  srcCanvas: HTMLCanvasElement,
  onCommit: (out: HTMLCanvasElement) => void,
): void {
  const { bg, box, ctx } = host;
  bg.classList.remove('hidden');
  bg.onclick = (e) => { if (e.target === bg) bg.classList.add('hidden'); };
  box.style.maxWidth = '740px';

  const maxPrev = 600;
  const sc = Math.min(1, maxPrev / Math.max(srcCanvas.width, srcCanvas.height));
  const pw = Math.max(16, Math.round(srcCanvas.width * sc));
  const ph = Math.max(16, Math.round(srcCanvas.height * sc));
  const prevSrc = document.createElement('canvas');
  prevSrc.width = pw; prevSrc.height = ph;
  prevSrc.getContext('2d')!.drawImage(srcCanvas, 0, 0, pw, ph);

  let quad: [Point2D, Point2D, Point2D, Point2D] = [
    { x: 0, y: 0 },
    { x: pw, y: 0 },
    { x: pw, y: ph },
    { x: 0, y: ph },
  ];

  box.innerHTML = `<div class="toolbar" style="justify-content:space-between">
      <strong>Perspective Warp (4-Corner Homography)</strong>
      <button type="button" class="api-x-btn" id="pwX">×</button>
    </div>
    <div class="toolbar" style="gap:5px;flex-wrap:wrap">
      <button type="button" class="pro-chip" id="pwKeyV">Keystone Top</button>
      <button type="button" class="pro-chip" id="pwTiltL">Tilt Left</button>
      <button type="button" class="pro-chip" id="pwTiltR">Tilt Right</button>
      <button type="button" class="pro-chip" id="pwReset">Reset Corners</button>
    </div>
    <div class="psp-warp-stage">
      <canvas id="pwCv" width="${pw}" height="${ph}"></canvas>
    </div>
    <div class="toolbar" style="justify-content:space-between;gap:6px">
      <span class="small muted">Drag the 4 yellow corner pins to tilt, skew, or correct building perspective.</span>
      <span class="toolbar" style="gap:6px">
        <button type="button" class="btn btn-sm" id="pwCancel">Cancel</button>
        <button type="button" class="btn btn-sm btn-yellow" id="pwApply">Apply Perspective</button>
      </span>
    </div>`;

  const q = <T extends HTMLElement = HTMLElement>(s: string) => box.querySelector(s) as T;
  const cv = q<HTMLCanvasElement>('#pwCv');

  const draw = () => {
    applyPerspectiveWarp(prevSrc, quad, cv);
    const g = cv.getContext('2d')!;
    g.save();
    g.strokeStyle = '#38bdf8';
    g.lineWidth = 2;
    g.setLineDash([6, 4]);
    g.beginPath();
    g.moveTo(quad[0].x, quad[0].y);
    quad.slice(1).forEach((p) => g.lineTo(p.x, p.y));
    g.closePath();
    g.stroke();
    g.setLineDash([]);
    quad.forEach((p, idx) => {
      const px = Math.max(10, Math.min(pw - 10, p.x));
      const py = Math.max(10, Math.min(ph - 10, p.y));
      g.fillStyle = '#facc15';
      g.strokeStyle = '#0f172a';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(px, py, 9, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillStyle = '#0f172a';
      g.font = 'bold 9px system-ui';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(String(idx + 1), px, py + 0.5);
    });
    g.restore();
  };
  draw();

  let activeIdx = -1;
  const pt = (e: PointerEvent) => {
    const r = cv.getBoundingClientRect();
    return { x: Math.max(0, Math.min(pw, (e.clientX - r.left) * (pw / Math.max(1, r.width)))), y: Math.max(0, Math.min(ph, (e.clientY - r.top) * (ph / Math.max(1, r.height)))) };
  };
  cv.onpointerdown = (e) => {
    const p = pt(e);
    activeIdx = quad.findIndex((c) => Math.hypot(c.x - p.x, c.y - p.y) <= 18);
    if (activeIdx >= 0) cv.setPointerCapture(e.pointerId);
  };
  cv.onpointermove = (e) => {
    if (activeIdx < 0) return;
    quad[activeIdx] = pt(e);
    draw();
  };
  cv.onpointerup = () => { activeIdx = -1; };

  q('#pwKeyV').onclick = () => { quad = [{ x: pw * 0.14, y: ph * 0.04 }, { x: pw * 0.86, y: ph * 0.04 }, { x: pw, y: ph }, { x: 0, y: ph }]; draw(); };
  q('#pwTiltL').onclick = () => { quad = [{ x: pw * 0.04, y: ph * 0.1 }, { x: pw * 0.94, y: 0 }, { x: pw * 0.94, y: ph }, { x: pw * 0.04, y: ph * 0.9 }]; draw(); };
  q('#pwTiltR').onclick = () => { quad = [{ x: pw * 0.06, y: 0 }, { x: pw * 0.96, y: ph * 0.1 }, { x: pw * 0.96, y: ph * 0.9 }, { x: pw * 0.06, y: ph }]; draw(); };
  q('#pwReset').onclick = () => { quad = [{ x: 0, y: 0 }, { x: pw, y: 0 }, { x: pw, y: ph }, { x: 0, y: ph }]; draw(); };
  q('#pwX').onclick = () => bg.classList.add('hidden');
  q('#pwCancel').onclick = () => bg.classList.add('hidden');
  q('#pwApply').onclick = () => {
    const fullQuad: [Point2D, Point2D, Point2D, Point2D] = [
      { x: quad[0].x / sc, y: quad[0].y / sc },
      { x: quad[1].x / sc, y: quad[1].y / sc },
      { x: quad[2].x / sc, y: quad[2].y / sc },
      { x: quad[3].x / sc, y: quad[3].y / sc },
    ];
    const out = applyPerspectiveWarp(srcCanvas, fullQuad);
    onCommit(out);
    bg.classList.add('hidden');
    ctx.toast('Applied 4-corner perspective warp!');
  };
}


