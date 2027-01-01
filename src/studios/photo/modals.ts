import type { ToolContext } from '../../types/globals';
import { Adjustments, Layer, PRESETS, defaultAdjustments, uid } from './types';
import { applyGlobalAdjustments } from './engine';
import { ExportFormat } from './codecs';
import { decodeRawFile } from './raw';
import { encodeSfwPane, SFW_PANES_2UP, SFW_PANES_4UP, SfwPaneResult } from './saveForWeb';
import {
  ActionSet,
  ActionStep,
  BUILTIN_ACTIONS,
  describeStep,
  runBatchToZip,
  runStepsOnCanvas,
} from './actions';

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
