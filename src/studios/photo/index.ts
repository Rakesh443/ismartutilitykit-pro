import './photo.css';
import type { ToolContext } from '../../types/globals';
import {
  Adjustments,
  BLEND_LABEL,
  BLEND_MODES,
  BgMode,
  BrushState,
  CurveChannel,
  HSL_BANDS,
  HslBandKey,
  HistoryEntry,
  Layer,
  Lut3D,
  MockupMode,
  PRESETS,
  PanelTab,
  RAW_EXT_RE,
  ToolId,
  WatermarkConfig,
  clamp,
  cloneAdj,
  defaultAdjustments,
  uid,
} from './types';
import {
  buildCurveLUT,
  buildIcoFromCanvas,
  exportCubeLut,
  makeSamplePhotoCanvas,
  parseCubeLut,
} from './color';
import {
  applyGlobalAdjustments,
  compositeDocument,
  drawTransformBox,
  getMockupMetrics,
  hitTestHandle,
  makeLayerThumbnail,
  type HandlePos,
} from './engine';
import {
  SelectionMask,
  clearSelectedPixels,
  drawMarchingAnts,
  featherSelection,
  growShrinkSelection,
  hasSelection,
  invertSelection,
  selectAll,
  selectLasso,
  selectMagicWand,
  selectRect,
  selectionToMaskCanvas,
} from './selection';
import { applyRetouchDab, drawGradientFill, strokeBrushSegment } from './retouch';
import {
  ExportFormat,
  decodeAnyImageFile,
  encodeWithCodec,
  exportPsdBlob,
  getExportLossWarnings,
  resizeCanvasPica,
} from './codecs';
import {
  autosaveDocument,
  clearAutosavedDocument,
  deserializeLayers,
  loadAutosavedDocument,
  serializeLayersAsBlobs,
  snapshotToHistory,
} from './storage';
import { ActionStep } from './actions';
import {
  GOOGLE_FONTS,
  VectorPath,
  drawPathOverlay,
  loadGoogleFont,
  pathToRasterCanvas,
  pathToSelection,
  pathToSvg,
} from './paths';
import { fastContentAwareFill } from './inpaint';
import {
  CloudModalMode,
  openActionsModal,
  openCloudAiModal,
  openLiquifyModal,
  openPerspectiveModal,
  openRawDevelopModal,
  openSaveForWebModal,
} from './modals';
import {
  PROOF_LABELS,
  ProofMode,
  SnapGuide,
  applySoftProof,
  computeSnapGuides,
  drawRuler,
  traceCanvasToSvg,
} from './proofing';
import {
  ConnectivityProbeResult,
  applyDepthBokeh,
  detectAndAnonymizeFaces,
  estimateDepthCanvasAI,
  getHfEndpoint,
  hasWebGpu,
  probeAiConnectivity,
  removeBackgroundAI,
  removeBackgroundLocalFast,
  runOcrOnCanvas,
  samClickSelect,
  setHfEndpoint,
  upscaleImageAI,
} from './ai';
import { PROVIDER_DEFAULTS, hasCloudConfigReady, loadCloudConfig } from './cloudAi';

const TOOL_DEFS: (readonly [ToolId, string, string, string] | 'sep')[] = [
  ['move', '↖', 'Move', 'V'],
  ['crop', '⌗', 'Crop', 'C'],
  'sep',
  ['marquee-rect', '⬚', 'RectSel', 'M'],
  ['marquee-ellipse', '◯', 'OvalSel', 'Shift+M'],
  ['lasso', '⟆', 'Lasso', 'L'],
  ['wand', '✦', 'Wand', 'W'],
  ['sam', '✧', 'AISel', 'K'],
  'sep',
  ['brush', '🖌', 'Brush', 'B'],
  ['eraser', '⌫', 'Erase', 'E'],
  ['clone', '⧉', 'Clone', 'S'],
  ['heal', '✚', 'Heal', 'J'],
  ['dodge', '☀', 'Dodge', 'O'],
  ['burn', '☾', 'Burn', 'Shift+O'],
  ['sponge', '◈', 'Sponge', 'R'],
  ['smudge', '≈', 'Smudge', ''],
  ['blurbrush', '◌', 'BlurBr', ''],
  ['gradient', '▤', 'Grad', 'G'],
  ['bucket', '◩', 'Fill', 'Shift+G'],
  'sep',
  ['pen', '✒', 'Pen', 'P'],
  ['text', 'T', 'Text', 'T'],
  ['rect', '▢', 'Rect', 'U'],
  ['ellipse', '○', 'Oval', ''],
  ['arrow', '↗', 'Arrow', 'A'],
  ['pixelbox', '▦', 'Redact', 'X'],
  ['dropper', '◉', 'Pick', 'I'],
];

const ALL_TOOLS = TOOL_DEFS.filter((x): x is readonly [ToolId, string, string, string] => x !== 'sep');

function drawWheel(cv: HTMLCanvasElement, rx: number, bx: number, gx: number): void {
  const g = cv.getContext('2d')!;
  const w = cv.width, h = cv.height, cx = w / 2, cy = h / 2, r = w / 2 - 2;
  g.clearRect(0, 0, w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (x - cx) / r, dy = (y - cy) / r;
      const dist = Math.hypot(dx, dy);
      if (dist > 1) continue;
      const ang = (Math.atan2(dy, dx) * 180) / Math.PI + 180;
      g.fillStyle = `hsl(${ang}, ${Math.round(dist * 92)}%, ${Math.round(48 + (1 - dist) * 14)}%)`;
      g.fillRect(x, y, 1, 1);
    }
  }
  // Approximate handle location from RGB bias
  const px = clamp(cx + (rx - bx) * 0.35, 6, w - 6);
  const py = clamp(cy + (gx - (rx + bx) * 0.5) * 0.35, 6, h - 6);
  g.strokeStyle = '#0f172a';
  g.fillStyle = '#ffffff';
  g.lineWidth = 2;
  g.beginPath();
  g.arc(px, py, 4.5, 0, Math.PI * 2);
  g.fill();
  g.stroke();
}

export function mountPhotoStudioPro(box: HTMLElement, ctx: ToolContext): void {
  const esc = ctx.esc;
  let docW = 960;
  let docH = 600;
  let bgMode: BgMode = 'transparent';
  let layers: Layer[] = [];
  let selId: string | null = null;
  let editingMask = false;
  let adj: Adjustments = defaultAdjustments();
  let activeLut: Lut3D | null = null;
  let activeExif: Record<string, unknown> | null = null;
  let activeCurveCh: CurveChannel = 'master';
  let activeHslBand: HslBandKey = 'red';
  let tool: ToolId = 'move';
  let brush: BrushState = {
    size: 22,
    color: '#facc15',
    bgColor: '#1e1b4b',
    opacity: 1,
    hardness: 0.72,
    wandTol: 36,
    wandContiguous: true,
    feather: 0,
    gradientType: 'linear',
    retouchStrength: 0.65,
    font: 'system-ui, sans-serif',
    fontSize: 54,
    cloneSrc: null,
  };
  let zoom = 0.8;
  let splitCompare = false;
  let splitPos = 0.5;
  let panelTab: PanelTab = 'adjust';
  let undoStack: HistoryEntry[] = [];
  let redoStack: HistoryEntry[] = [];
  let selection: SelectionMask | null = null;
  let lassoPts: { x: number; y: number }[] | null = null;
  let marqueeDraft: { x: number; y: number; w: number; h: number; ellipse: boolean } | null = null;
  let cropRect: { x: number; y: number; w: number; h: number } | null = null;
  let gradDraft: { x0: number; y0: number; x1: number; y1: number } | null = null;
  let shapeDraft: { kind: 'rect' | 'ellipse' | 'arrow' | 'pixelbox'; x0: number; y0: number; x1: number; y1: number } | null = null;
  let wm: WatermarkConfig = { on: false, text: '© iSmartUtilityKit Pro', pos: 'br', opacity: 0.45, color: '#ffffff', size: 22 };
  let mockup: MockupMode = 'none';
  let activePath: VectorPath = { anchors: [], closed: false };
  let savedActions: ActionStep[] = [];
  let cachedDepthMap: HTMLCanvasElement | null = null;
  let bokehFocus = 0.72;
  let bokehBlur = 12;
  let aiBusy = false;
  let aiStatus = 'Idle — models download lazily on first use & cache locally.';
  let aiPct: number | null = null;
  let aiLastOcr = '';
  let aiProbeResults: ConnectivityProbeResult[] | null = null;
  let aiProbeBusy = false;
  let aiShowMirror = false;
  let showRulers = true;
  let showGrid = false;
  let snapEnabled = true;
  let proofMode: ProofMode = 'none';
  let activeGuides: SnapGuide[] = [];
  let cursorDoc: { x: number; y: number } | null = null;
  let rawComposite = document.createElement('canvas');
  let lastComposite = document.createElement('canvas');
  let dashOffset = 0;
  let rafDraw = 0;
  let autosaveTimer: number | null = null;
  let spacePan = false;
  let alive = true;

  type DragState =
    | { kind: 'split' }
    | { kind: 'move'; layer: Layer; sx: number; sy: number; ox: number; oy: number; moved: boolean }
    | { kind: 'handle'; layer: Layer; handle: HandlePos['id']; sx: number; sy: number; ox: number; oy: number; ow: number; oh: number; orot: number; moved: boolean }
    | { kind: 'paint'; layer: Layer; target: HTMLCanvasElement; last: { x: number; y: number }; cloneOff: { dx: number; dy: number } | null }
    | { kind: 'marquee'; start: { x: number; y: number }; ellipse: boolean }
    | { kind: 'lasso' }
    | { kind: 'crop'; start: { x: number; y: number } }
    | { kind: 'gradient'; start: { x: number; y: number } }
    | { kind: 'shape'; shapeKind: 'rect' | 'ellipse' | 'arrow' | 'pixelbox'; start: { x: number; y: number } }
    | { kind: 'pan'; sx: number; sy: number; sl: number; st: number }
    | { kind: 'pen'; anchorIdx: number };

  let drag: DragState | null = null;

  box.innerHTML = `<div class="pro-shell psp-shell" id="pspShell">
    <div id="pspRestoreSlot"></div>
    <div class="pro-topbar">
      <div class="toolbar" style="gap:5px;flex-wrap:wrap">
        <span class="psp-v5-badge">PRO v5 · TS+WASM</span>
        <label class="btn btn-sm btn-yellow" style="cursor:pointer">Open File<input type="file" accept="image/*,.psd,.psb,.heic,.heif,.avif,.jxl,.tif,.tiff,.dng,.cr2,.cr3,.nef,.arw,.raf,.orf,.rw2,.pef,.gpr" id="pspOpen" class="sr-only"></label>
        <label class="btn btn-sm" style="cursor:pointer">+ Layer<input type="file" accept="image/*,.psd,.heic,.heif,.avif,.jxl,.tif,.tiff,.dng,.cr2,.cr3,.nef,.arw,.raf,.orf,.rw2,.pef,.gpr" id="pspAddImg" class="sr-only"></label>
        <button type="button" class="wb-btn" id="pspSample" title="Load sample landscape">Sample</button>
        <button type="button" class="wb-btn" id="pspNew" title="New blank canvas">New</button>
        <button type="button" class="wb-btn" id="pspLoadProj" title="Open .iskimg project">Open Proj</button>
        <input type="file" accept=".iskimg,.json" id="pspProjInp" class="sr-only">
        <span class="ped-vsep"></span>
        <button type="button" class="wb-btn" id="pspUndo" title="Undo (Ctrl+Z)" disabled>↩</button>
        <button type="button" class="wb-btn" id="pspRedo" title="Redo (Ctrl+Shift+Z)" disabled>↪</button>
        <button type="button" class="wb-btn" id="pspCmp" title="Before / After Split Compare">◫ Compare</button>
      </div>
      <div class="toolbar" style="gap:5px">
        <button type="button" class="wb-btn" id="pspZm">−</button>
        <button type="button" class="wb-btn mono" id="pspZv" style="min-width:48px">80%</button>
        <button type="button" class="wb-btn" id="pspZp">+</button>
        <button type="button" class="wb-btn" id="pspFit">Fit</button>
        <span class="ped-vsep"></span>
        <button type="button" class="wb-btn" id="pspActionsBtn" title="Actions Macro Recorder & Batch ZIP">Actions</button>
        <button type="button" class="wb-btn" id="pspSfwBtn" title="Save for Web 2-Up / 4-Up Compare">Web Opt</button>
        <button type="button" class="btn btn-sm" id="pspSaveProj">Save</button>
        <button type="button" class="btn btn-sm btn-dark" id="pspExport">Export / PSD…</button>
      </div>
    </div>

    <div class="pro-subbar" id="pspOptBar" style="flex-wrap:wrap;gap:8px">
      <span class="badge-pill badge-lavender" id="pspToolLbl">Move</span>
      <span class="small" style="display:inline-flex;align-items:center;gap:3px">FG <input type="color" id="pspCol" value="${brush.color}" style="width:22px;height:20px;padding:0;border:0"> BG <input type="color" id="pspBgCol" value="${brush.bgColor}" style="width:22px;height:20px;padding:0;border:0"></span>
      <label class="small">Sz <input type="range" id="pspSz" min="2" max="150" value="${brush.size}" style="width:66px;vertical-align:middle"> <span class="mono" id="pspSzV">${brush.size}</span></label>
      <label class="small">Hard <input type="range" id="pspHard" min="0" max="1" step="0.05" value="${brush.hardness}" style="width:52px;vertical-align:middle"></label>
      <label class="small">Op <input type="range" id="pspOp" min="0.05" max="1" step="0.05" value="${brush.opacity}" style="width:52px;vertical-align:middle"></label>
      <label class="small">Tol <input type="number" class="input" id="pspTol" min="4" max="150" value="${brush.wandTol}" style="width:46px;padding:1px 4px;font-size:11px"></label>
      <span class="psp-sel-pills" style="background:rgba(99,102,241,0.08);border-color:rgba(99,102,241,0.28)">
        <button type="button" class="wb-btn active" id="pspRulBtn" title="Toggle pixel rulers">Rulers</button>
        <button type="button" class="wb-btn" id="pspGridBtn" title="Toggle rule-of-thirds &amp; pixel grid">Grid</button>
        <button type="button" class="wb-btn active" id="pspSnapBtn" title="Smart snapping guides (hold Alt while dragging to bypass)">Snap</button>
      </span>
      <span class="psp-sel-pills hidden" id="pspSelBar">
        <button type="button" class="wb-btn" id="selInv" title="Invert selection (Ctrl+Shift+I)">Inv</button>
        <button type="button" class="wb-btn" id="selGrow" title="Expand 4px">+4</button>
        <button type="button" class="wb-btn" id="selShrink" title="Contract 4px">−4</button>
        <button type="button" class="wb-btn" id="selFeather" title="Feather 4px">Fthr</button>
        <button type="button" class="wb-btn" id="selToMask" title="Turn selection into active layer mask">→Mask</button>
        <button type="button" class="wb-btn" id="selInpaint" title="Instant Content-Aware Object Erase">ObjErase</button>
        <button type="button" class="wb-btn" id="selClear" title="Clear pixels inside selection (Del)">Erase</button>
        <button type="button" class="wb-btn" id="selNone" title="Deselect (Ctrl+D)">✕</button>
      </span>
      <span class="psp-pen-pills hidden" id="pspPenBar">
        <button type="button" class="wb-btn" id="penClose" title="Toggle closed path">Close</button>
        <button type="button" class="wb-btn" id="penToLayer" title="Rasterize path to layer">→Layer</button>
        <button type="button" class="wb-btn" id="penToSel" title="Convert path to selection">→Sel</button>
        <button type="button" class="wb-btn" id="penSvg" title="Export path as SVG">SVG</button>
        <button type="button" class="wb-btn" id="penClear" title="Clear anchors">Clear</button>
      </span>
      <span class="hidden" id="pspGradWrap">
        <select class="select" id="pspGradType" style="padding:2px 4px;font-size:11px">
          <option value="linear">Linear</option>
          <option value="radial">Radial</option>
          <option value="conic">Conic</option>
        </select>
      </span>
      <span class="hidden" id="pspMaskBadge" style="font-size:11px;font-weight:800;color:#b45309">Editing MASK</span>
      <button type="button" class="btn btn-sm btn-yellow hidden" id="pspApplyCrop">Apply Crop</button>
      <button type="button" class="btn btn-sm hidden" id="pspCancelCrop">Cancel</button>
      <span class="small muted" id="pspHint" style="margin-left:auto">Handles: drag corners/knob · Ctrl+Wheel zoom · Alt bypass snap</span>
    </div>

    <div class="pro-work-3">
      <aside class="pro-rail psp-rail" id="pspRail">
        ${TOOL_DEFS.map((t) =>
          t === 'sep'
            ? '<div class="psp-rail-sep"></div>'
            : `<button type="button" class="pro-tool${tool === t[0] ? ' active' : ''}" data-t="${t[0]}" title="${t[2]}${t[3] ? ` (${t[3]})` : ''}">${t[1]}<span>${t[2]}</span></button>`,
        ).join('')}
      </aside>

      <div class="psp-vp-shell" id="pspVpShell">
        <div class="psp-ruler-corner">px</div>
        <canvas class="psp-ruler-h" id="pspRulerH"></canvas>
        <canvas class="psp-ruler-v" id="pspRulerV"></canvas>
        <main class="pro-viewport" id="pspViewport">
          <div class="psp-canvas-stage" id="pspStage">
            <canvas id="pspCv"></canvas>
            <canvas id="pspOverlay"></canvas>
          </div>
        </main>
      </div>

      <aside class="pro-panel">
        <div class="pro-panel-tabs">
          <button type="button" class="pro-ptab active" data-pt="adjust">Adj</button>
          <button type="button" class="pro-ptab" data-pt="color">Color</button>
          <button type="button" class="pro-ptab" data-pt="layers">Layers</button>
          <button type="button" class="pro-ptab" data-pt="fx">FX</button>
          <button type="button" class="pro-ptab" data-pt="ai">AI</button>
          <button type="button" class="pro-ptab" data-pt="transform">Size</button>
        </div>
        <div id="pspPanelBody"></div>
      </aside>
    </div>

    <div class="pro-status">
      <span class="mono" id="pspDim">${docW} × ${docH} px · 0 layer(s)</span>
      <span id="pspProofSlot"></span>
      <span class="small muted" id="pspCursor">Ready · IndexedDB autosave active</span>
    </div>

    <div class="pro-modal-bg hidden" id="pspModalBg"><div class="pro-modal" id="pspModalBox" style="max-width:520px"></div></div>
  </div>`;

  const q = <T extends HTMLElement = HTMLElement>(s: string) => box.querySelector(s) as T;
  const cv = q<HTMLCanvasElement>('#pspCv');
  const ov = q<HTMLCanvasElement>('#pspOverlay');
  const getLayer = (id: string | null = selId): Layer | null => layers.find((l) => l.id === id) || null;

  const syncUndoButtons = () => {
    q<HTMLButtonElement>('#pspUndo').disabled = undoStack.length === 0;
    q<HTMLButtonElement>('#pspRedo').disabled = redoStack.length === 0;
  };

  const scheduleAutosave = () => {
    if (autosaveTimer !== null) window.clearTimeout(autosaveTimer);
    autosaveTimer = window.setTimeout(async () => {
      if (!alive || layers.length === 0) return;
      const serialized = await serializeLayersAsBlobs(layers);
      await autosaveDocument({ version: 5, savedAt: Date.now(), docW, docH, bgMode, adj: cloneAdj(adj), selId, layers: serialized });
      const cur = q('#pspCursor');
      if (cur && !drag) cur.textContent = `Autosaved ${new Date().toLocaleTimeString()} (IndexedDB)`;
    }, 1200);
  };

  const pushUndo = (label = 'Edit') => {
    // Capture snapshot synchronously via cloning layer canvases so subsequent pixel edits never mutate history
    const clonedLayers = layers.map((l) => {
      const cp: Layer = { ...l };
      if (l.canvas) {
        const c = document.createElement('canvas'); c.width = l.canvas.width; c.height = l.canvas.height;
        c.getContext('2d')!.drawImage(l.canvas, 0, 0);
        cp.canvas = c;
      }
      if (l.mask) {
        const m = document.createElement('canvas'); m.width = l.mask.width; m.height = l.mask.height;
        m.getContext('2d')!.drawImage(l.mask, 0, 0);
        cp.mask = m;
      }
      return cp;
    });
    void snapshotToHistory(label, docW, docH, bgMode, adj, selId, clonedLayers).then((entry) => {
      undoStack.push(entry);
      if (undoStack.length > 24) undoStack.shift();
      redoStack.length = 0;
      syncUndoButtons();
      scheduleAutosave();
    });
  };

  const restoreHistory = async (snap: HistoryEntry) => {
    docW = snap.docW; docH = snap.docH; bgMode = snap.bgMode; adj = cloneAdj(snap.adj); selId = snap.selId;
    layers = await deserializeLayers(snap.layers);
    selection = null;
    syncSelBar();
    fitZoom();
    renderAll();
  };

  const applyCanvasDisplaySize = () => {
    const dw = `${Math.round(cv.width * zoom)}px`;
    const dh = `${Math.round(cv.height * zoom)}px`;
    cv.style.width = dw; cv.style.height = dh;
    ov.width = cv.width; ov.height = cv.height;
    ov.style.width = dw; ov.style.height = dh;
  };

  const fitZoom = () => {
    const vp = q('#pspViewport'); if (!vp) return;
    const vw = Math.max(240, vp.clientWidth - 76);
    const vh = Math.max(220, vp.clientHeight - 92);
    zoom = clamp(Math.min(vw / Math.max(1, cv.width || docW), vh / Math.max(1, cv.height || docH)), 0.12, 3);
    q('#pspZv').textContent = `${Math.round(zoom * 100)}%`;
    applyCanvasDisplaySize();
    drawOverlay();
  };

  const drawHistogram = (src: HTMLCanvasElement) => {
    const hc = box.querySelector('#pspHist') as HTMLCanvasElement | null;
    if (!hc) return;
    const g = hc.getContext('2d')!, w = hc.width, h = hc.height;
    const tc = document.createElement('canvas'); tc.width = 160; tc.height = 100;
    const tg = tc.getContext('2d')!; tg.drawImage(src, 0, 0, 160, 100);
    const d = tg.getImageData(0, 0, 160, 100).data;
    const hr = new Uint32Array(64), hg = new Uint32Array(64), hb = new Uint32Array(64);
    for (let i = 0; i < d.length; i += 4) { hr[d[i] >> 2]++; hg[d[i + 1] >> 2]++; hb[d[i + 2] >> 2]++; }
    const mx = Math.max(1, ...hr, ...hg, ...hb);
    g.fillStyle = '#0f172a'; g.fillRect(0, 0, w, h);
    ([
      [hr, 'rgba(239,68,68,0.55)'],
      [hg, 'rgba(34,197,94,0.55)'],
      [hb, 'rgba(59,130,246,0.55)'],
    ] as const).forEach(([arr, col]) => {
      g.fillStyle = col; g.beginPath(); g.moveTo(0, h);
      for (let i = 0; i < 64; i++) g.lineTo((i / 63) * w, h - (arr[i] / mx) * (h - 6));
      g.lineTo(w, h); g.closePath(); g.fill();
    });
  };

  const drawCurveCanvas = () => {
    const cc = box.querySelector('#pspCurve') as HTMLCanvasElement | null;
    if (!cc) return;
    const g = cc.getContext('2d')!, w = cc.width, h = cc.height;
    g.fillStyle = '#0f172a'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      g.beginPath(); g.moveTo((i * w) / 4, 0); g.lineTo((i * w) / 4, h); g.stroke();
      g.beginPath(); g.moveTo(0, (i * h) / 4); g.lineTo(w, (i * h) / 4); g.stroke();
    }
    const pts = adj.curves[activeCurveCh];
    const lut = buildCurveLUT(pts);
    const colMap: Record<CurveChannel, string> = { master: '#facc15', r: '#ef4444', g: '#22c55e', b: '#3b82f6' };
    g.strokeStyle = colMap[activeCurveCh]; g.lineWidth = 2; g.beginPath();
    for (let x = 0; x < 256; x++) {
      const px = (x / 255) * w, py = h - (lut[x] / 255) * h;
      if (x === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.stroke();
    [0, 64, 128, 192, 255].forEach((x, i) => {
      const px = (x / 255) * w, py = h - (pts[i] / 255) * h;
      g.fillStyle = '#fff'; g.strokeStyle = colMap[activeCurveCh]; g.lineWidth = 2;
      g.beginPath(); g.arc(px, py, 5, 0, Math.PI * 2); g.fill(); g.stroke();
    });
  };

  const drawRulers = () => {
    const vp = q('#pspViewport');
    const shell = q('#pspVpShell');
    const rh = box.querySelector('#pspRulerH') as HTMLCanvasElement | null;
    const rv = box.querySelector('#pspRulerV') as HTMLCanvasElement | null;
    if (!vp || !shell || !rh || !rv) return;
    shell.classList.toggle('no-rulers', !showRulers);
    if (!showRulers) return;
    const vpRect = vp.getBoundingClientRect();
    const cvRect = cv.getBoundingClientRect();
    const { pad, chr } = getMockupMetrics(mockup);
    const ox = cvRect.left - vpRect.left + pad * zoom;
    const oy = cvRect.top - vpRect.top + (pad + chr) * zoom;
    drawRuler(rh, 'h', vp.clientWidth, ox, zoom, cursorDoc ? cursorDoc.x : null);
    drawRuler(rv, 'v', vp.clientHeight, oy, zoom, cursorDoc ? cursorDoc.y : null);
  };

  const drawOverlay = () => {
    const { pad, chr } = getMockupMetrics(mockup);
    ov.width = cv.width; ov.height = cv.height;
    const g = ov.getContext('2d')!;
    g.clearRect(0, 0, ov.width, ov.height);

    // Optional alignment grid + rule of thirds
    if (showGrid) {
      g.save();
      const step = Math.max(20, docW > 1600 ? 100 : 50);
      g.strokeStyle = 'rgba(56,189,248,0.22)';
      g.lineWidth = Math.max(0.75, 1 / zoom);
      g.beginPath();
      for (let x = step; x < docW; x += step) { g.moveTo(pad + x, pad + chr); g.lineTo(pad + x, pad + chr + docH); }
      for (let y = step; y < docH; y += step) { g.moveTo(pad, pad + chr + y); g.lineTo(pad + docW, pad + chr + y); }
      g.stroke();
      // Rule of thirds accent lines
      g.strokeStyle = 'rgba(250,204,21,0.45)';
      g.setLineDash([4 / zoom, 4 / zoom]);
      g.beginPath();
      for (let i = 1; i <= 2; i++) {
        g.moveTo(pad + (docW * i) / 3, pad + chr); g.lineTo(pad + (docW * i) / 3, pad + chr + docH);
        g.moveTo(pad, pad + chr + (docH * i) / 3); g.lineTo(pad + docW, pad + chr + (docH * i) / 3);
      }
      g.stroke();
      g.restore();
    }

    // Active layer transform box + resize/rotate handles
    const sl = getLayer();
    if (sl && tool === 'move' && !splitCompare && !cropRect && sl.type !== 'fill' && sl.type !== 'group' && sl.type !== 'adjustment') {
      drawTransformBox(g, sl, pad, pad + chr, zoom);
    }

    // Smart snapping guides during Move drag
    if (activeGuides.length) {
      g.save();
      g.lineWidth = Math.max(1, 1.5 / zoom);
      g.setLineDash([5 / zoom, 3 / zoom]);
      for (const guide of activeGuides) {
        g.strokeStyle = guide.kind === 'doc' ? '#ec4899' : '#06b6d4';
        g.beginPath();
        if (guide.axis === 'x') {
          g.moveTo(pad + guide.pos, pad + chr);
          g.lineTo(pad + guide.pos, pad + chr + docH);
        } else {
          g.moveTo(pad, pad + chr + guide.pos);
          g.lineTo(pad + docW, pad + chr + guide.pos);
        }
        g.stroke();
      }
      g.restore();
    }

    // Crop overlay
    if (cropRect) {
      g.save();
      g.fillStyle = 'rgba(0,0,0,0.48)';
      g.fillRect(0, 0, ov.width, cropRect.y);
      g.fillRect(0, cropRect.y + cropRect.h, ov.width, ov.height - cropRect.y - cropRect.h);
      g.fillRect(0, cropRect.y, cropRect.x, cropRect.h);
      g.fillRect(cropRect.x + cropRect.w, cropRect.y, ov.width - cropRect.x - cropRect.w, cropRect.h);
      g.strokeStyle = '#facc15'; g.lineWidth = 2; g.strokeRect(cropRect.x, cropRect.y, cropRect.w, cropRect.h);
      // Rule of thirds
      g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 1;
      for (let i = 1; i <= 2; i++) {
        g.beginPath(); g.moveTo(cropRect.x + (cropRect.w * i) / 3, cropRect.y); g.lineTo(cropRect.x + (cropRect.w * i) / 3, cropRect.y + cropRect.h); g.stroke();
        g.beginPath(); g.moveTo(cropRect.x, cropRect.y + (cropRect.h * i) / 3); g.lineTo(cropRect.x + cropRect.w, cropRect.y + (cropRect.h * i) / 3); g.stroke();
      }
      g.restore();
    }
    // Marquee draft
    if (marqueeDraft) {
      g.save();
      g.strokeStyle = '#38bdf8'; g.lineWidth = 2; g.setLineDash([5, 4]);
      if (marqueeDraft.ellipse) {
        g.beginPath();
        g.ellipse(pad + marqueeDraft.x + marqueeDraft.w / 2, pad + chr + marqueeDraft.y + marqueeDraft.h / 2, Math.abs(marqueeDraft.w / 2), Math.abs(marqueeDraft.h / 2), 0, 0, Math.PI * 2);
        g.stroke();
      } else {
        g.strokeRect(pad + marqueeDraft.x, pad + chr + marqueeDraft.y, marqueeDraft.w, marqueeDraft.h);
      }
      g.restore();
    }
    // Lasso draft
    if (lassoPts && lassoPts.length > 1) {
      g.save(); g.strokeStyle = '#38bdf8'; g.lineWidth = 2; g.setLineDash([5, 4]);
      g.beginPath(); g.moveTo(pad + lassoPts[0].x, pad + chr + lassoPts[0].y);
      for (let i = 1; i < lassoPts.length; i++) g.lineTo(pad + lassoPts[i].x, pad + chr + lassoPts[i].y);
      g.stroke(); g.restore();
    }
    // Gradient draft
    if (gradDraft) {
      g.save(); g.strokeStyle = '#facc15'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(pad + gradDraft.x0, pad + chr + gradDraft.y0); g.lineTo(pad + gradDraft.x1, pad + chr + gradDraft.y1); g.stroke();
      g.fillStyle = brush.color; g.beginPath(); g.arc(pad + gradDraft.x0, pad + chr + gradDraft.y0, 5, 0, Math.PI * 2); g.fill();
      g.fillStyle = brush.bgColor; g.beginPath(); g.arc(pad + gradDraft.x1, pad + chr + gradDraft.y1, 5, 0, Math.PI * 2); g.fill();
      g.restore();
    }
    // Shape / redact draft
    if (shapeDraft) {
      g.save(); g.strokeStyle = shapeDraft.kind === 'pixelbox' ? '#ef4444' : brush.color; g.lineWidth = 2; g.setLineDash([5, 4]);
      const x = Math.min(shapeDraft.x0, shapeDraft.x1), y = Math.min(shapeDraft.y0, shapeDraft.y1);
      const w = Math.abs(shapeDraft.x1 - shapeDraft.x0), h = Math.abs(shapeDraft.y1 - shapeDraft.y0);
      if (shapeDraft.kind === 'ellipse') { g.beginPath(); g.ellipse(pad + x + w / 2, pad + chr + y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2); g.stroke(); }
      else if (shapeDraft.kind === 'arrow') { g.beginPath(); g.moveTo(pad + shapeDraft.x0, pad + chr + shapeDraft.y0); g.lineTo(pad + shapeDraft.x1, pad + chr + shapeDraft.y1); g.stroke(); }
      else g.strokeRect(pad + x, pad + chr + y, w, h);
      g.restore();
    }
    // Clone source crosshair
    if (tool === 'clone' && brush.cloneSrc) {
      const { x, y } = brush.cloneSrc;
      g.save(); g.strokeStyle = '#ef4444'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(pad + x - 8, pad + chr + y); g.lineTo(pad + x + 8, pad + chr + y);
      g.moveTo(pad + x, pad + chr + y - 8); g.lineTo(pad + x, pad + chr + y + 8); g.stroke(); g.restore();
    }
    // Vector Bezier Pen path overlay
    if (tool === 'pen' && activePath.anchors.length) {
      drawPathOverlay(g, activePath, pad, pad + chr, zoom);
    }
    // Selection marching ants
    if (selection) drawMarchingAnts(g, selection, dashOffset, pad, pad + chr);
  };

  const drawStage = () => {
    rawComposite = compositeDocument(layers, docW, docH, bgMode);
    const fin = applyGlobalAdjustments(rawComposite, lastComposite, adj, activeLut, wm);
    let displayFin = fin;
    if (proofMode !== 'none') {
      const pc = document.createElement('canvas');
      pc.width = fin.width; pc.height = fin.height;
      pc.getContext('2d')!.drawImage(fin, 0, 0);
      applySoftProof(pc, proofMode);
      displayFin = pc;
    }
    const { pad, chr } = getMockupMetrics(mockup);
    cv.width = displayFin.width + pad * 2;
    cv.height = displayFin.height + pad * 2 + chr;
    const g = cv.getContext('2d')!;
    g.clearRect(0, 0, cv.width, cv.height);

    if (mockup !== 'none') {
      const bg = g.createLinearGradient(0, 0, cv.width, cv.height);
      bg.addColorStop(0, '#6366f1'); bg.addColorStop(1, '#ec4899');
      g.fillStyle = bg; g.fillRect(0, 0, cv.width, cv.height);
      g.save(); g.shadowColor = 'rgba(0,0,0,0.34)'; g.shadowBlur = 32; g.shadowOffsetY = 16;
      g.fillStyle = mockup === 'phone' ? '#111827' : '#f1f5f9';
      g.beginPath();
      g.roundRect(pad - (mockup === 'phone' ? 12 : 0), pad - (mockup === 'phone' ? 12 : 0), displayFin.width + (mockup === 'phone' ? 24 : 0), displayFin.height + chr + (mockup === 'phone' ? 24 : 0), mockup === 'phone' ? 28 : 12);
      g.fill(); g.restore();
      if (mockup === 'macos') {
        ['#ef4444', '#f59e0b', '#22c55e'].forEach((c, i) => {
          g.fillStyle = c; g.beginPath(); g.arc(pad + 18 + i * 18, pad + 17, 5.5, 0, Math.PI * 2); g.fill();
        });
      }
    }
    g.drawImage(displayFin, pad, pad + chr);

    if (splitCompare && mockup === 'none') {
      const sx = Math.round(cv.width * splitPos);
      g.save(); g.beginPath(); g.rect(0, 0, sx, cv.height); g.clip(); g.drawImage(rawComposite, 0, 0); g.restore();
      g.fillStyle = '#fff'; g.fillRect(sx - 1, 0, 2, cv.height);
      g.fillStyle = 'rgba(15,23,42,0.78)'; g.fillRect(10, 10, 62, 22); g.fillRect(cv.width - 66, 10, 56, 22);
      g.fillStyle = '#fff'; g.font = 'bold 11px system-ui'; g.fillText('BEFORE', 18, 25); g.fillText('AFTER', cv.width - 56, 25);
    }

    applyCanvasDisplaySize();
    drawOverlay();
    drawRulers();
    drawHistogram(displayFin);
    q('#pspDim').textContent = `${docW} × ${docH} px · ${layers.length} layer(s) · ${Math.round(zoom * 100)}%${selection ? ' · SEL' : ''}`;
    const pSlot = q('#pspProofSlot');
    if (pSlot) pSlot.innerHTML = proofMode !== 'none' ? `<span class="psp-proof-pill">Proof: ${esc(PROOF_LABELS[proofMode])}</span>` : '';
  };

  const requestStageDraw = () => {
    if (rafDraw) return;
    rafDraw = window.requestAnimationFrame(() => {
      rafDraw = 0;
      drawStage();
    });
  };

  // Marching ants animation timer (lightweight — only redraws overlay!)
  const antsTimer = window.setInterval(() => {
    if (!alive) { window.clearInterval(antsTimer); return; }
    if (selection && selection.edges && selection.edges.length > 0) {
      dashOffset = (dashOffset + 1) % 10;
      drawOverlay();
    }
  }, 110);

  const syncSelBar = () => {
    q('#pspSelBar').classList.toggle('hidden', !hasSelection(selection));
  };

  const ensureRasterLayer = (): Layer => {
    let sl = getLayer();
    if (!sl || sl.type !== 'raster' || !sl.canvas) {
      const c = document.createElement('canvas'); c.width = docW; c.height = docH;
      sl = { id: uid(), name: `Paint Layer ${layers.length + 1}`, type: 'raster', visible: true, locked: false, opacity: 1, blend: 'source-over', x: 0, y: 0, w: docW, h: docH, rotation: 0, canvas: c };
      layers.push(sl); selId = sl.id; editingMask = false;
    }
    return sl;
  };

  const ensureMaskCanvas = (l: Layer): HTMLCanvasElement => {
    if (!l.mask) {
      const m = document.createElement('canvas'); m.width = docW; m.height = docH;
      const mg = m.getContext('2d')!; mg.fillStyle = '#ffffff'; mg.fillRect(0, 0, docW, docH);
      l.mask = m; l.maskEnabled = true;
    }
    return l.mask;
  };

  const setTool = (t: ToolId) => {
    tool = t; cropRect = null; lassoPts = null; marqueeDraft = null; gradDraft = null; shapeDraft = null;
    box.querySelectorAll('#pspRail .pro-tool').forEach((b) => b.classList.toggle('active', (b as HTMLElement).dataset.t === t));
    q('#pspToolLbl').textContent = ALL_TOOLS.find((x) => x[0] === t)?.[2] || t;
    q('#pspApplyCrop').classList.toggle('hidden', t !== 'crop');
    q('#pspCancelCrop').classList.toggle('hidden', t !== 'crop');
    q('#pspGradWrap').classList.toggle('hidden', t !== 'gradient');
    q('#pspPenBar').classList.toggle('hidden', t !== 'pen');
    q('#pspMaskBadge').classList.toggle('hidden', !editingMask);
    cv.style.cursor = t === 'move' ? 'default' : t === 'dropper' ? 'copy' : 'crosshair';
    const hint = t === 'clone' ? 'Alt+Click canvas to set clone source, then paint' : t === 'pen' ? 'Click to add anchors · Drag to curve handles · Close/→Layer/→Sel' : t === 'sam' ? 'Click any subject to run local SlimSAM AI selection' : t === 'lasso' ? 'Drag freehand loop to select' : t === 'gradient' ? 'Drag start → end for gradient' : 'Handles: resize/rotate · Space+drag pan · Ctrl+Z/J/M/D';
    q('#pspHint').textContent = hint;
    drawOverlay();
  };

  const renderPanel = () => {
    const body = q('#pspPanelBody'); if (!body) return;
    box.querySelectorAll('.pro-ptab').forEach((b) => b.classList.toggle('active', (b as HTMLElement).dataset.pt === panelTab));
    const slRow = (k: keyof Adjustments, lbl: string, mn: number, mx: number) =>
      `<div class="pro-sl-row"><span>${lbl}</span><input type="range" min="${mn}" max="${mx}" value="${adj[k] as number}" data-adj="${k}"><span class="mono" id="pv_${k}">${adj[k] as number}</span></div>`;

    if (panelTab === 'adjust') {
      body.innerHTML = `
        <div class="pro-sec"><div class="pro-sec-head"><span>Live Histogram</span><button type="button" class="wb-link-btn" id="pspAutoLv">Auto-Enhance</button></div><canvas id="pspHist" width="276" height="62" style="width:100%;border-radius:6px"></canvas></div>
        <div class="pro-sec"><div class="pro-sec-head"><span>Presets</span><button type="button" class="wb-link-btn" id="pspResetAdj">Reset All</button></div><div class="pro-grid-3">${Object.keys(PRESETS).map((n) => `<button type="button" class="pro-chip" data-pre="${n}">${n}</button>`).join('')}</div></div>
        <div class="pro-sec"><div class="pro-sec-head"><span>Light &amp; Presence</span></div>
          ${slRow('exposure', 'Exposure', -100, 100)}
          ${slRow('brightness', 'Brightness', -100, 100)}
          ${slRow('contrast', 'Contrast', -100, 100)}
          ${slRow('highlights', 'Highlights', -100, 100)}
          ${slRow('shadows', 'Shadows', -100, 100)}
          ${slRow('clarity', 'Clarity', 0, 100)}
          ${slRow('saturation', 'Saturation', -100, 100)}
          ${slRow('vibrance', 'Vibrance', -100, 100)}
          ${slRow('temp', 'Warmth', -100, 100)}
          ${slRow('tint', 'Tint', -100, 100)}
          ${slRow('hue', 'Hue °', -180, 180)}
        </div>`;
      body.querySelectorAll<HTMLInputElement>('[data-adj]').forEach((el) => {
        el.onpointerdown = () => pushUndo('Adjust');
        el.oninput = () => {
          const k = el.dataset.adj as keyof Adjustments;
          (adj as unknown as Record<string, number>)[k] = Number(el.value);
          q(`#pv_${k}`).textContent = el.value;
          requestStageDraw();
        };
      });
      body.querySelectorAll<HTMLButtonElement>('[data-pre]').forEach((b) => {
        b.onclick = () => { pushUndo('Preset'); adj = { ...defaultAdjustments(), ...JSON.parse(JSON.stringify(PRESETS[b.dataset.pre!])) }; renderPanel(); drawStage(); };
      });
      q('#pspAutoLv').onclick = () => { pushUndo('Auto Enhance'); adj = { ...defaultAdjustments(), contrast: 16, vibrance: 22, shadows: 14, highlights: -8, clarity: 16, sharpness: 14 }; renderPanel(); drawStage(); ctx.toast('Applied Auto-Enhance'); };
      q('#pspResetAdj').onclick = () => { pushUndo('Reset Adjustments'); adj = defaultAdjustments(); activeLut = null; renderPanel(); drawStage(); };
      drawHistogram(lastComposite);
    } else if (panelTab === 'color') {
      const hb = adj.hsl[activeHslBand];
      body.innerHTML = `
        <div class="pro-sec"><div class="pro-sec-head"><span>RGB Tone Curves</span><button type="button" class="wb-link-btn" id="pspRstCurve">Linear</button></div>
          <div class="psp-curve-tabs">
            ${(['master', 'r', 'g', 'b'] as CurveChannel[]).map((ch) => `<button type="button" class="psp-curve-tab${activeCurveCh === ch ? ' active' : ''}" data-cch="${ch}">${ch.toUpperCase()}</button>`).join('')}
          </div>
          <canvas id="pspCurve" width="276" height="124" style="width:100%;border-radius:6px;cursor:ns-resize;touch-action:none"></canvas>
        </div>
        <div class="pro-sec"><div class="pro-sec-head"><span>Levels</span><button type="button" class="wb-link-btn" id="lvReset">Reset</button></div>
          <div class="pro-sl-row"><span>In Black</span><input type="range" min="0" max="240" value="${adj.levels.black}" id="lvB"><span class="mono" id="lvBV">${adj.levels.black}</span></div>
          <div class="pro-sl-row"><span>Gamma</span><input type="range" min="0.25" max="3" step="0.05" value="${adj.levels.gamma}" id="lvG"><span class="mono" id="lvGV">${adj.levels.gamma.toFixed(2)}</span></div>
          <div class="pro-sl-row"><span>In White</span><input type="range" min="15" max="255" value="${adj.levels.white}" id="lvW"><span class="mono" id="lvWV">${adj.levels.white}</span></div>
          <div class="pro-sl-row"><span>Out Black</span><input type="range" min="0" max="255" value="${adj.levels.outBlack}" id="lvOB"><span class="mono" id="lvOBV">${adj.levels.outBlack}</span></div>
          <div class="pro-sl-row"><span>Out White</span><input type="range" min="0" max="255" value="${adj.levels.outWhite}" id="lvOW"><span class="mono" id="lvOWV">${adj.levels.outWhite}</span></div>
        </div>
        <div class="pro-sec"><div class="pro-sec-head"><span>8-Band HSL Mixer</span><span class="small muted">${activeHslBand}</span></div>
          <div class="psp-hsl-grid">
            ${HSL_BANDS.map((b) => `<button type="button" class="psp-hsl-dot${activeHslBand === b.key ? ' active' : ''}" data-hband="${b.key}" style="background:${b.color}" title="${b.label}"></button>`).join('')}
          </div>
          <div class="pro-sl-row"><span>Hue</span><input type="range" min="-100" max="100" value="${hb.h}" id="hslH"><span class="mono" id="hslHV">${hb.h}</span></div>
          <div class="pro-sl-row"><span>Sat</span><input type="range" min="-100" max="100" value="${hb.s}" id="hslS"><span class="mono" id="hslSV">${hb.s}</span></div>
          <div class="pro-sl-row"><span>Lum</span><input type="range" min="-100" max="100" value="${hb.l}" id="hslL"><span class="mono" id="hslLV">${hb.l}</span></div>
        </div>
        <div class="pro-sec"><div class="pro-sec-head"><span>3-Way Color Wheels</span><button type="button" class="wb-link-btn" id="whReset">Reset</button></div>
          <div class="psp-wheels">
            <div class="psp-wheel-box"><canvas id="wh_shadows" width="80" height="80"></canvas><span>Shadows</span></div>
            <div class="psp-wheel-box"><canvas id="wh_midtones" width="80" height="80"></canvas><span>Midtones</span></div>
            <div class="psp-wheel-box"><canvas id="wh_highlights" width="80" height="80"></canvas><span>Highlights</span></div>
          </div>
        </div>
        <div class="pro-sec"><div class="pro-sec-head"><span>3D LUT (.cube)</span>${activeLut ? `<button type="button" class="wb-link-btn" id="lutClear">Remove</button>` : ''}</div>
          <div class="pro-grid-2">
            <label class="pro-chip" style="text-align:center;cursor:pointer">Load .cube<input type="file" accept=".cube" id="lutFile" class="sr-only"></label>
            <button type="button" class="pro-chip" id="lutExport">Export .cube</button>
          </div>
          ${activeLut ? `<div class="small muted">${esc(activeLut.name)} (${activeLut.size}³)</div><div class="pro-sl-row"><span>Mix %</span><input type="range" min="0" max="100" value="${adj.lutStrength}" id="lutMix"><span class="mono" id="lutMixV">${adj.lutStrength}</span></div>` : ''}
        </div>
        <div class="pro-sec"><div class="pro-sec-head"><span>Soft-Proof &amp; Gamut (Preview Only)</span></div>
          <div class="pro-grid-3">
            ${(['none', 'cmyk', 'cmyk-gamut', 'p3-vivid', 'grayscale'] as ProofMode[]).map((pm) => `<button type="button" class="pro-chip${proofMode === pm ? ' active' : ''}" data-proof="${pm}">${PROOF_LABELS[pm]}</button>`).join('')}
          </div>
          <div class="small muted">${proofMode === 'cmyk-gamut' ? 'Magenta highlights neon pixels that may clip in CMYK print.' : proofMode === 'cmyk' ? 'Simulating coated print gamut compression (non-destructive).' : 'Preview print/wide-gamut behavior without altering exports.'}</div>
        </div>`;

      body.querySelectorAll<HTMLButtonElement>('[data-proof]').forEach((b) => {
        b.onclick = () => { proofMode = b.dataset.proof as ProofMode; renderPanel(); drawStage(); };
      });
      body.querySelectorAll<HTMLButtonElement>('[data-cch]').forEach((b) => {
        b.onclick = () => { activeCurveCh = b.dataset.cch as CurveChannel; renderPanel(); };
      });
      q('#pspRstCurve').onclick = () => { adj.curves[activeCurveCh] = [0, 64, 128, 192, 255]; drawCurveCanvas(); requestStageDraw(); };
      const cc = q<HTMLCanvasElement>('#pspCurve');
      let dragPt = -1;
      const cPt = (e: PointerEvent) => {
        const r = cc.getBoundingClientRect();
        return { x: (e.clientX - r.left) * (255 / r.width), y: clamp(255 - (e.clientY - r.top) * (255 / r.height), 0, 255) };
      };
      cc.onpointerdown = (e) => {
        pushUndo('Curve');
        const p = cPt(e), xs = [0, 64, 128, 192, 255];
        dragPt = xs.reduce((bi, x, i) => Math.abs(x - p.x) < Math.abs(xs[bi] - p.x) ? i : bi, 0);
        adj.curves[activeCurveCh][dragPt] = Math.round(p.y);
        cc.setPointerCapture(e.pointerId); drawCurveCanvas(); requestStageDraw();
      };
      cc.onpointermove = (e) => { if (dragPt < 0) return; adj.curves[activeCurveCh][dragPt] = Math.round(cPt(e).y); drawCurveCanvas(); requestStageDraw(); };
      cc.onpointerup = () => { dragPt = -1; };
      drawCurveCanvas();

      // Levels
      const bindLv = (id: string, key: keyof Adjustments['levels'], fmt?: (v: number) => string) => {
        const el = q<HTMLInputElement>(`#${id}`);
        el.onpointerdown = () => pushUndo('Levels');
        el.oninput = () => {
          const val = Number(el.value);
          adj.levels[key] = val;
          q(`#${id}V`).textContent = fmt ? fmt(val) : String(val);
          requestStageDraw();
        };
      };
      bindLv('lvB', 'black'); bindLv('lvG', 'gamma', (v) => v.toFixed(2)); bindLv('lvW', 'white');
      bindLv('lvOB', 'outBlack'); bindLv('lvOW', 'outWhite');
      q('#lvReset').onclick = () => { pushUndo('Reset Levels'); adj.levels = { black: 0, gamma: 1, white: 255, outBlack: 0, outWhite: 255 }; renderPanel(); requestStageDraw(); };

      // HSL
      body.querySelectorAll<HTMLButtonElement>('[data-hband]').forEach((b) => {
        b.onclick = () => { activeHslBand = b.dataset.hband as HslBandKey; renderPanel(); };
      });
      (['H', 'S', 'L'] as const).forEach((ch) => {
        const k = ch.toLowerCase() as 'h' | 's' | 'l';
        const el = q<HTMLInputElement>(`#hsl${ch}`);
        el.onpointerdown = () => pushUndo('HSL');
        el.oninput = () => { adj.hsl[activeHslBand][k] = Number(el.value); q(`#hsl${ch}V`).textContent = el.value; requestStageDraw(); };
      });

      // 3-Way Wheels
      (['shadows', 'midtones', 'highlights'] as const).forEach((wk) => {
        const wc = q<HTMLCanvasElement>(`#wh_${wk}`);
        const wobj = adj.wheels[wk];
        drawWheel(wc, wobj.r, wobj.b, wobj.g);
        let dragging = false;
        const setFromEvt = (e: PointerEvent) => {
          const r = wc.getBoundingClientRect();
          const dx = clamp((e.clientX - r.left - r.width / 2) / (r.width / 2), -1, 1);
          const dy = clamp((e.clientY - r.top - r.height / 2) / (r.height / 2), -1, 1);
          wobj.r = Math.round(dx * 65);
          wobj.b = Math.round(-dx * 65);
          wobj.g = Math.round(dy * 55);
          drawWheel(wc, wobj.r, wobj.b, wobj.g);
          requestStageDraw();
        };
        wc.onpointerdown = (e) => { pushUndo('Color Wheel'); dragging = true; wc.setPointerCapture(e.pointerId); setFromEvt(e); };
        wc.onpointermove = (e) => { if (dragging) setFromEvt(e); };
        wc.onpointerup = () => { dragging = false; };
      });
      q('#whReset').onclick = () => { pushUndo('Reset Wheels'); adj.wheels = { shadows: { r: 0, g: 0, b: 0, lum: 0 }, midtones: { r: 0, g: 0, b: 0, lum: 0 }, highlights: { r: 0, g: 0, b: 0, lum: 0 } }; renderPanel(); requestStageDraw(); };

      // .cube LUT
      q<HTMLInputElement>('#lutFile').onchange = async (e) => {
        const f = (e.target as HTMLInputElement).files?.[0]; if (!f) return;
        try {
          activeLut = parseCubeLut(await f.text(), f.name.replace(/\.cube$/i, ''));
          renderPanel(); requestStageDraw(); ctx.toast(`Loaded 3D LUT: ${activeLut.name}`);
        } catch (err) {
          ctx.toast(`LUT Error: ${err instanceof Error ? err.message : String(err)}`);
        }
      };
      q('#lutExport').onclick = () => {
        const txt = exportCubeLut(adj, activeLut, 17, 'iSmartUtilityKit Grade');
        ctx.downloadText(txt, 'ismart-grade-17.cube', 'text/plain');
        ctx.toast('Exported 17×17×17 .cube 3D LUT');
      };
      const lc = box.querySelector('#lutClear') as HTMLButtonElement | null;
      if (lc) lc.onclick = () => { activeLut = null; renderPanel(); requestStageDraw(); };
      const lm = box.querySelector('#lutMix') as HTMLInputElement | null;
      if (lm) lm.oninput = () => { adj.lutStrength = Number(lm.value); q('#lutMixV').textContent = lm.value; requestStageDraw(); };
    } else if (panelTab === 'layers') {
      const sl = getLayer();
      const ordered = [...layers].reverse();
      body.innerHTML = `
        <div class="pro-sec"><div class="pro-sec-head"><span>Add Layer / Non-Destructive</span></div>
          <div class="pro-grid-3">
            <button type="button" class="pro-chip" id="lyAddBlank">+ Raster</button>
            <button type="button" class="pro-chip" id="lyAddTxt">+ Text</button>
            <button type="button" class="pro-chip" id="lyAddFill">+ Fill</button>
          </div>
          <div class="pro-grid-3">
            <button type="button" class="pro-chip" id="lyAddGroup">+ Group</button>
            <button type="button" class="pro-chip" id="lyAddAdj">+ Adj Layer</button>
            <button type="button" class="pro-chip" id="lyAddMask">${sl?.mask ? 'Mask ✓' : '+ Mask'}</button>
          </div>
          <div class="pro-grid-2">
            <button type="button" class="pro-chip" id="lyDup">Duplicate</button>
            <button type="button" class="pro-chip" id="lyFlat">Flatten All</button>
          </div>
        </div>
        ${sl ? `<div class="pro-sec"><div class="pro-sec-head"><span>Active: ${esc(sl.type.toUpperCase())}</span>
          <div style="display:flex;gap:3px">
            <button type="button" class="wb-btn" id="lyClip" title="Toggle clipping mask to layer below">${sl.clipped ? '↳ Clip ON' : '↳ Clip'}</button>
            <button type="button" class="wb-btn" id="lyUp" title="Move up">↑</button>
            <button type="button" class="wb-btn" id="lyDn" title="Move down">↓</button>
            <button type="button" class="wb-btn wb-btn-danger" id="lyDel" title="Delete layer">×</button>
          </div></div>
          <input class="input" id="lyName" value="${esc(sl.name)}" style="padding:4px 7px;font-size:12px">
          <div class="pro-grid-2">
            <select class="select" id="lyBlend" style="padding:4px;font-size:11.5px">${BLEND_MODES.map((m) => `<option value="${m}"${sl.blend === m ? ' selected' : ''}>${BLEND_LABEL[m]}</option>`).join('')}</select>
            <label class="small" style="display:flex;align-items:center;gap:4px">Op <input type="range" id="lyOp" min="0" max="1" step="0.05" value="${sl.opacity}" style="flex:1"></label>
          </div>
          ${sl.parentId ? `<button type="button" class="wb-btn" id="lyUngroup">Move out of Group</button>` : layers.some((g) => g.type === 'group' && g.id !== sl.id) && sl.type !== 'group' ? `<select class="select" id="lyMoveGrp" style="padding:3px;font-size:11px"><option value="">Put inside Group…</option>${layers.filter((g) => g.type === 'group' && g.id !== sl.id).map((g) => `<option value="${g.id}">${esc(g.name)}</option>`).join('')}</select>` : ''}
          ${sl.mask ? `<div class="pro-grid-3">
            <button type="button" class="pro-chip${editingMask ? ' active' : ''}" id="lyEditMask">${editingMask ? 'Paint Mask' : 'Edit Mask'}</button>
            <button type="button" class="pro-chip" id="lyInvMask">${sl.maskInverted ? 'Un-Invert' : 'Invert'}</button>
            <button type="button" class="pro-chip" id="lyDelMask">Drop Mask</button>
          </div>` : ''}
          ${sl.type === 'raster' ? `<div class="pro-grid-2">
            <button type="button" class="pro-chip${sl.isSmartObject ? ' active' : ''}" id="lySmartToggle">${sl.isSmartObject ? '◈ Rasterize' : '◈ → Smart Obj'}</button>
            ${sl.isSmartObject ? `<button type="button" class="pro-chip${sl.smartFilter?.grayscale ? ' active' : ''}" id="lySmartBw">Smart B&amp;W</button>` : `<span class="small muted" style="align-self:center;text-align:center">Non-destructive scale</span>`}
          </div>
          ${sl.isSmartObject ? `<div class="pro-sl-row"><span>Sm.Blur</span><input type="range" min="0" max="20" value="${sl.smartFilter?.blur ?? 0}" id="lySmartBlur"><span class="mono" id="lySmartBlurV">${sl.smartFilter?.blur ?? 0}px</span></div>` : ''}` : ''}
          ${sl.type === 'text' ? `<textarea class="textarea" id="lyTxt" rows="2" style="font-family:inherit;font-size:12px">${esc(sl.text)}</textarea>
            <select class="select" id="lyFont" style="padding:3px 5px;font-size:11.5px">${GOOGLE_FONTS.map((fn) => `<option value="${fn}"${(sl.font || '').includes(fn) ? ' selected' : ''}>${fn}</option>`).join('')}</select>
            <div class="pro-grid-4">
              <input type="number" class="input" id="lyFsz" value="${sl.size || 48}" min="10" max="240" style="padding:4px;font-size:11px">
              <input type="color" id="lyFcol" value="${sl.color || '#ffffff'}" style="width:100%;height:28px">
              <button type="button" class="pro-chip${sl.bold ? ' active' : ''}" id="lyBold"><strong>B</strong></button>
              <button type="button" class="pro-chip${sl.italic ? ' active' : ''}" id="lyItal"><em>I</em></button>
            </div>
            <div class="pro-grid-3">
              ${(['left', 'center', 'right'] as CanvasTextAlign[]).map((al) => `<button type="button" class="pro-chip${(sl.align || 'left') === al ? ' active' : ''}" data-lyal="${al}">${al === 'left' ? 'Left' : al === 'center' ? 'Center' : 'Right'}</button>`).join('')}
            </div>
            <div class="pro-sl-row"><span>Track</span><input type="range" min="-4" max="24" value="${sl.letterSpacing ?? 0}" id="lyTrack"><span class="mono" id="lyTrackV">${sl.letterSpacing ?? 0}</span></div>
            <div class="pro-sl-row"><span>Line H</span><input type="range" min="0.8" max="2.4" step="0.05" value="${sl.lineHeight ?? 1.18}" id="lyLh"><span class="mono" id="lyLhV">${(sl.lineHeight ?? 1.18).toFixed(2)}</span></div>
            <div class="pro-sl-row"><span>Arc°</span><input type="range" min="-100" max="100" value="${sl.textArc ?? 0}" id="lyArc"><span class="mono" id="lyArcV">${sl.textArc ?? 0}%</span></div>` : ''}
          ${sl.type === 'fill' ? `<label class="small">Fill Color <input type="color" id="lyFillC" value="${sl.fill || '#3554f5'}"></label>` : ''}
          ${sl.type === 'adjustment' ? `<div class="pro-sl-row"><span>Contrast</span><input type="range" min="-100" max="100" value="${sl.adjData?.contrast ?? 0}" id="adjLC"><span class="mono">${sl.adjData?.contrast ?? 0}</span></div>
            <div class="pro-sl-row"><span>Sat</span><input type="range" min="-100" max="100" value="${sl.adjData?.saturation ?? 0}" id="adjLS"><span class="mono">${sl.adjData?.saturation ?? 0}</span></div>
            <div class="pro-sl-row"><span>Temp</span><input type="range" min="-100" max="100" value="${sl.adjData?.temp ?? 0}" id="adjLT"><span class="mono">${sl.adjData?.temp ?? 0}</span></div>` : ''}
          <details style="margin-top:4px"><summary class="small" style="cursor:pointer;font-weight:700">Layer Styles (Shadow / Glow / Stroke)</summary>
            <div style="display:flex;flex-direction:column;gap:4px;margin-top:5px">
              <label class="check-row small"><input type="checkbox" id="stShOn"${sl.style?.shadowOn ? ' checked' : ''}>Drop Shadow <input type="color" id="stShCol" value="${sl.style?.shadowColor || '#000000'}" style="margin-left:auto;width:24px;height:18px"></label>
              <label class="check-row small"><input type="checkbox" id="stGlOn"${sl.style?.glowOn ? ' checked' : ''}>Outer Glow <input type="color" id="stGlCol" value="${sl.style?.glowColor || '#facc15'}" style="margin-left:auto;width:24px;height:18px"></label>
              <label class="check-row small"><input type="checkbox" id="stSrOn"${sl.style?.strokeOn ? ' checked' : ''}>Stroke (${sl.style?.strokeSize ?? 3}px) <input type="color" id="stSrCol" value="${sl.style?.strokeColor || '#ffffff'}" style="margin-left:auto;width:24px;height:18px"></label>
            </div>
          </details>
        </div>` : ''}
        <div class="pro-sec"><div class="pro-sec-head"><span>Stack (${layers.length})</span></div>
          <div class="pro-layers">${ordered.map((l) => {
            const thumb = makeLayerThumbnail(l, 28);
            const icon = l.type === 'group' ? '📁' : l.type === 'adjustment' ? '◐' : l.type === 'text' ? 'T' : l.type === 'fill' ? '■' : l.type === 'shape' ? '▢' : '';
            return `<div class="psp-layer-row${l.id === selId ? ' active' : ''}${l.parentId ? ' indent' : ''}" data-ly="${l.id}">
              <button type="button" class="wb-btn" data-eye="${l.id}" style="padding:1px 4px;font-size:10px">${l.visible ? '👁' : '🚫'}</button>
              ${l.clipped ? '<span title="Clipped to layer below">↳</span>' : ''}
              <div class="pro-layer-thumb">${thumb ? `<img src="${thumb}" alt="">` : icon}</div>
              ${l.mask ? `<button type="button" class="psp-mask-pill${l.id === selId && editingMask ? ' editing' : ''}${l.maskEnabled === false ? ' disabled' : ''}" data-mpill="${l.id}" title="Click to toggle Mask Edit mode"></button>` : ''}
              <span class="pro-layer-name">${l.isSmartObject ? '<span class="psp-smart-badge" title="Smart Object">◈</span> ' : ''}${esc(l.name)}</span>
              <span class="small muted">${Math.round((l.opacity ?? 1) * 100)}%</span>
            </div>`;
          }).join('')}</div>
        </div>`;

      q('#lyAddBlank').onclick = () => { pushUndo('Add Raster'); const c = document.createElement('canvas'); c.width = docW; c.height = docH; const l: Layer = { id: uid(), name: `Paint Layer ${layers.length + 1}`, type: 'raster', visible: true, locked: false, opacity: 1, blend: 'source-over', x: 0, y: 0, w: docW, h: docH, rotation: 0, canvas: c }; layers.push(l); selId = l.id; editingMask = false; setTool('brush'); renderAll(); };
      q('#lyAddTxt').onclick = () => { pushUndo('Add Text'); const l: Layer = { id: uid(), name: `Text ${layers.length + 1}`, type: 'text', visible: true, locked: false, opacity: 1, blend: 'source-over', x: 80, y: 120, w: 340, h: 70, rotation: 0, text: 'Edit Text', font: brush.font, size: brush.fontSize, color: brush.color }; layers.push(l); selId = l.id; editingMask = false; setTool('move'); renderAll(); };
      q('#lyAddFill').onclick = () => { pushUndo('Add Fill'); const l: Layer = { id: uid(), name: 'Color Overlay', type: 'fill', visible: true, locked: false, opacity: 0.35, blend: 'overlay', x: 0, y: 0, w: docW, h: docH, rotation: 0, fill: brush.color }; layers.push(l); selId = l.id; renderAll(); };
      q('#lyAddGroup').onclick = () => { pushUndo('Add Group'); const l: Layer = { id: uid(), name: `Group ${layers.filter((x) => x.type === 'group').length + 1}`, type: 'group', visible: true, locked: false, opacity: 1, blend: 'source-over', x: 0, y: 0, w: docW, h: docH, rotation: 0, expanded: true }; layers.push(l); selId = l.id; renderAll(); };
      q('#lyAddAdj').onclick = () => { pushUndo('Add Adj Layer'); const l: Layer = { id: uid(), name: `Grade ${layers.filter((x) => x.type === 'adjustment').length + 1}`, type: 'adjustment', visible: true, locked: false, opacity: 1, blend: 'source-over', x: 0, y: 0, w: docW, h: docH, rotation: 0, adjData: { contrast: 18, saturation: 12, temp: 0 } }; layers.push(l); selId = l.id; renderAll(); ctx.toast('Added live Adjustment Layer'); };
      q('#lyAddMask').onclick = () => { if (!sl) return; pushUndo('Add Mask'); ensureMaskCanvas(sl); editingMask = true; setTool('brush'); renderAll(); ctx.toast('Added white mask — paint Black to hide, White to reveal'); };
      q('#lyDup').onclick = () => { if (!sl) return; pushUndo('Duplicate'); const cp: Layer = { ...sl, id: uid(), name: `${sl.name} copy`, x: sl.x + 18, y: sl.y + 18 }; if (sl.canvas) { const c = document.createElement('canvas'); c.width = sl.canvas.width; c.height = sl.canvas.height; c.getContext('2d')!.drawImage(sl.canvas, 0, 0); cp.canvas = c; } if (sl.mask) { const m = document.createElement('canvas'); m.width = sl.mask.width; m.height = sl.mask.height; m.getContext('2d')!.drawImage(sl.mask, 0, 0); cp.mask = m; } layers.push(cp); selId = cp.id; renderAll(); };
      q('#lyFlat').onclick = () => { pushUndo('Flatten'); const c = document.createElement('canvas'); c.width = docW; c.height = docH; const raw = compositeDocument(layers, docW, docH, bgMode); const fin = applyGlobalAdjustments(raw, lastComposite, adj, activeLut, wm); c.getContext('2d')!.drawImage(fin, 0, 0); adj = defaultAdjustments(); activeLut = null; layers = [{ id: uid(), name: 'Flattened Image', type: 'raster', visible: true, locked: false, opacity: 1, blend: 'source-over', x: 0, y: 0, w: docW, h: docH, rotation: 0, canvas: c }]; selId = layers[0].id; editingMask = false; renderAll(); ctx.toast('Flattened all layers & baked adjustments'); };

      body.querySelectorAll<HTMLElement>('[data-ly]').forEach((row) => {
        row.onclick = (e) => {
          const tgt = e.target as HTMLElement;
          if (tgt.dataset.eye || tgt.dataset.mpill) return;
          selId = row.dataset.ly || null; editingMask = false; q('#pspMaskBadge').classList.add('hidden'); renderAll();
        };
      });
      body.querySelectorAll<HTMLButtonElement>('[data-eye]').forEach((b) => {
        b.onclick = (e) => { e.stopPropagation(); const l = getLayer(b.dataset.eye || null); if (l) { l.visible = !l.visible; renderAll(); } };
      });
      body.querySelectorAll<HTMLButtonElement>('[data-mpill]').forEach((b) => {
        b.onclick = (e) => { e.stopPropagation(); selId = b.dataset.mpill || null; editingMask = !editingMask; q('#pspMaskBadge').classList.toggle('hidden', !editingMask); setTool('brush'); renderPanel(); };
      });

      if (sl) {
        q<HTMLInputElement>('#lyName').oninput = (e) => { sl.name = (e.target as HTMLInputElement).value; };
        q<HTMLSelectElement>('#lyBlend').onchange = (e) => { sl.blend = (e.target as HTMLSelectElement).value as Layer['blend']; requestStageDraw(); };
        q<HTMLInputElement>('#lyOp').oninput = (e) => { sl.opacity = Number((e.target as HTMLInputElement).value); requestStageDraw(); };
        q('#lyClip').onclick = () => { pushUndo('Clip Mask'); sl.clipped = !sl.clipped; renderAll(); };
        q('#lyUp').onclick = () => { const i = layers.indexOf(sl); if (i < layers.length - 1) { pushUndo('Reorder'); [layers[i], layers[i + 1]] = [layers[i + 1], layers[i]]; renderAll(); } };
        q('#lyDn').onclick = () => { const i = layers.indexOf(sl); if (i > 0) { pushUndo('Reorder'); [layers[i], layers[i - 1]] = [layers[i - 1], layers[i]]; renderAll(); } };
        q('#lyDel').onclick = () => { if (layers.length <= 1) return ctx.toast('Keep at least 1 layer'); pushUndo('Delete Layer'); layers = layers.filter((x) => x.id !== sl.id); selId = layers[layers.length - 1].id; editingMask = false; renderAll(); };
        const smTog = box.querySelector('#lySmartToggle') as HTMLButtonElement | null;
        if (smTog) {
          smTog.onclick = () => {
            pushUndo(sl.isSmartObject ? 'Rasterize Smart Object' : 'Convert to Smart Object');
            if (!sl.isSmartObject && sl.canvas) {
              const copy = document.createElement('canvas'); copy.width = sl.canvas.width; copy.height = sl.canvas.height;
              copy.getContext('2d')!.drawImage(sl.canvas, 0, 0);
              sl.isSmartObject = true; sl.smartSource = copy; sl.smartFilter = { blur: 0, grayscale: false };
              ctx.toast('Converted to non-destructive Smart Object');
            } else if (sl.isSmartObject && sl.smartSource) {
              const flat = document.createElement('canvas'); flat.width = sl.smartSource.width; flat.height = sl.smartSource.height;
              const fg = flat.getContext('2d')!;
              const flts: string[] = [];
              if (sl.smartFilter?.blur) flts.push(`blur(${sl.smartFilter.blur}px)`);
              if (sl.smartFilter?.grayscale) flts.push('grayscale(1)');
              if (flts.length) fg.filter = flts.join(' ');
              fg.drawImage(sl.smartSource, 0, 0);
              sl.canvas = flat; sl.isSmartObject = false; sl.smartSource = undefined; sl.smartFilter = undefined;
              ctx.toast('Rasterized Smart Object');
            }
            renderAll();
          };
        }
        const smBw = box.querySelector('#lySmartBw') as HTMLButtonElement | null;
        if (smBw) smBw.onclick = () => { pushUndo('Smart B&W'); sl.smartFilter = { ...(sl.smartFilter || {}), grayscale: !sl.smartFilter?.grayscale }; renderAll(); };
        const smBl = box.querySelector('#lySmartBlur') as HTMLInputElement | null;
        if (smBl) smBl.oninput = () => { sl.smartFilter = { ...(sl.smartFilter || {}), blur: Number(smBl.value) }; q('#lySmartBlurV').textContent = `${smBl.value}px`; requestStageDraw(); };
        const un = box.querySelector('#lyUngroup') as HTMLButtonElement | null;
        if (un) un.onclick = () => { pushUndo('Ungroup'); sl.parentId = null; renderAll(); };
        const mg = box.querySelector('#lyMoveGrp') as HTMLSelectElement | null;
        if (mg) mg.onchange = () => { if (mg.value) { pushUndo('Group Layer'); sl.parentId = mg.value; renderAll(); } };
        const em = box.querySelector('#lyEditMask') as HTMLButtonElement | null;
        if (em) em.onclick = () => { editingMask = !editingMask; q('#pspMaskBadge').classList.toggle('hidden', !editingMask); renderPanel(); };
        const im = box.querySelector('#lyInvMask') as HTMLButtonElement | null;
        if (im) im.onclick = () => { pushUndo('Invert Mask'); sl.maskInverted = !sl.maskInverted; renderAll(); };
        const dm = box.querySelector('#lyDelMask') as HTMLButtonElement | null;
        if (dm) dm.onclick = () => { pushUndo('Drop Mask'); sl.mask = null; editingMask = false; q('#pspMaskBadge').classList.add('hidden'); renderAll(); };
        const lt = box.querySelector('#lyTxt') as HTMLTextAreaElement | null;
        if (lt) lt.oninput = () => { sl.text = lt.value; requestStageDraw(); };
        const lfn = box.querySelector('#lyFont') as HTMLSelectElement | null;
        if (lfn) lfn.onchange = async () => { sl.font = `"${lfn.value}", sans-serif`; await loadGoogleFont(lfn.value); requestStageDraw(); ctx.toast(`Font loaded: ${lfn.value}`); };
        const lfs = box.querySelector('#lyFsz') as HTMLInputElement | null;
        if (lfs) lfs.oninput = () => { sl.size = Number(lfs.value) || 48; requestStageDraw(); };
        const lfc = box.querySelector('#lyFcol') as HTMLInputElement | null;
        if (lfc) lfc.oninput = () => { sl.color = lfc.value; requestStageDraw(); };
        const lb = box.querySelector('#lyBold') as HTMLButtonElement | null;
        if (lb) lb.onclick = () => { sl.bold = !sl.bold; renderAll(); };
        const li = box.querySelector('#lyItal') as HTMLButtonElement | null;
        if (li) li.onclick = () => { sl.italic = !sl.italic; renderAll(); };
        body.querySelectorAll<HTMLButtonElement>('[data-lyal]').forEach((b) => { b.onclick = () => { sl.align = b.dataset.lyal as CanvasTextAlign; renderAll(); }; });
        const ltr = box.querySelector('#lyTrack') as HTMLInputElement | null;
        if (ltr) ltr.oninput = () => { sl.letterSpacing = Number(ltr.value); q('#lyTrackV').textContent = ltr.value; requestStageDraw(); };
        const llh = box.querySelector('#lyLh') as HTMLInputElement | null;
        if (llh) llh.oninput = () => { sl.lineHeight = Number(llh.value); q('#lyLhV').textContent = Number(llh.value).toFixed(2); requestStageDraw(); };
        const larc = box.querySelector('#lyArc') as HTMLInputElement | null;
        if (larc) larc.oninput = () => { sl.textArc = Number(larc.value); q('#lyArcV').textContent = `${larc.value}%`; requestStageDraw(); };
        const fillC = box.querySelector('#lyFillC') as HTMLInputElement | null;
        if (fillC) fillC.oninput = () => { sl.fill = fillC.value; requestStageDraw(); };
        const adjC = box.querySelector('#adjLC') as HTMLInputElement | null;
        if (adjC) adjC.oninput = () => { sl.adjData = { ...(sl.adjData || {}), contrast: Number(adjC.value) }; requestStageDraw(); };
        const adjS = box.querySelector('#adjLS') as HTMLInputElement | null;
        if (adjS) adjS.oninput = () => { sl.adjData = { ...(sl.adjData || {}), saturation: Number(adjS.value) }; requestStageDraw(); };
        const adjT = box.querySelector('#adjLT') as HTMLInputElement | null;
        if (adjT) adjT.oninput = () => { sl.adjData = { ...(sl.adjData || {}), temp: Number(adjT.value) }; requestStageDraw(); };
        // Styles
        const ensureStyle = () => (sl.style = sl.style || {});
        q<HTMLInputElement>('#stShOn').onchange = (e) => { ensureStyle().shadowOn = (e.target as HTMLInputElement).checked; requestStageDraw(); };
        q<HTMLInputElement>('#stShCol').oninput = (e) => { ensureStyle().shadowColor = (e.target as HTMLInputElement).value; requestStageDraw(); };
        q<HTMLInputElement>('#stGlOn').onchange = (e) => { ensureStyle().glowOn = (e.target as HTMLInputElement).checked; requestStageDraw(); };
        q<HTMLInputElement>('#stGlCol').oninput = (e) => { ensureStyle().glowColor = (e.target as HTMLInputElement).value; requestStageDraw(); };
        q<HTMLInputElement>('#stSrOn').onchange = (e) => { ensureStyle().strokeOn = (e.target as HTMLInputElement).checked; ensureStyle().strokeSize = ensureStyle().strokeSize ?? 3; requestStageDraw(); };
        q<HTMLInputElement>('#stSrCol').oninput = (e) => { ensureStyle().strokeColor = (e.target as HTMLInputElement).value; requestStageDraw(); };
      }
    } else if (panelTab === 'fx') {
      body.innerHTML = `
        <div class="pro-sec"><div class="pro-sec-head"><span>Detail &amp; Atmosphere</span></div>
          ${slRow('sharpness', 'Sharpen', 0, 100)}
          ${slRow('blur', 'Blur (px)', 0, 20)}
          ${slRow('vignette', 'Vignette', 0, 100)}
          ${slRow('grain', 'Film Grain', 0, 100)}
          ${slRow('fade', 'Matte Fade', 0, 100)}
        </div>
        <div class="pro-sec"><div class="pro-sec-head"><span>Artistic Filter Mode</span></div>
          <div class="pro-grid-3">${[['none', 'None'], ['bw', 'B&W'], ['sepia', 'Sepia'], ['invert', 'Invert'], ['duotone', 'Duotone'], ['sketch', 'Sketch'], ['pixel', 'Pixel Art'], ['posterize', 'Posterize']].map(([v, l]) => `<button type="button" class="pro-chip${adj.fx === v ? ' active' : ''}" data-fx="${v}">${l}</button>`).join('')}</div>
          <div class="pro-grid-2"><label class="small">Shadow<input type="color" id="fxD1" value="${adj.duo1}" style="width:100%;height:28px"></label><label class="small">Highlight<input type="color" id="fxD2" value="${adj.duo2}" style="width:100%;height:28px"></label></div>
          ${slRow('pixelate', 'Pixel Size', 2, 32)}
          ${slRow('posterize', 'Levels', 2, 16)}
        </div>
        <div class="pro-sec"><div class="pro-sec-head"><span>Device Mockup Frame</span></div>
          <div class="pro-grid-3">${[['none', 'None'], ['macos', 'macOS'], ['phone', 'Phone']].map(([v, l]) => `<button type="button" class="pro-chip${mockup === v ? ' active' : ''}" data-mk="${v}">${l}</button>`).join('')}</div>
        </div>`;
      body.querySelectorAll<HTMLInputElement>('[data-adj]').forEach((el) => {
        el.onpointerdown = () => pushUndo('FX');
        el.oninput = () => { const k = el.dataset.adj as keyof Adjustments; (adj as unknown as Record<string, number>)[k] = Number(el.value); q(`#pv_${k}`).textContent = el.value; requestStageDraw(); };
      });
      body.querySelectorAll<HTMLButtonElement>('[data-fx]').forEach((b) => { b.onclick = () => { pushUndo('FX Mode'); adj.fx = b.dataset.fx as Adjustments['fx']; renderPanel(); requestStageDraw(); }; });
      body.querySelectorAll<HTMLButtonElement>('[data-mk]').forEach((b) => { b.onclick = () => { mockup = b.dataset.mk as MockupMode; renderPanel(); fitZoom(); requestStageDraw(); }; });
      q<HTMLInputElement>('#fxD1').oninput = (e) => { adj.duo1 = (e.target as HTMLInputElement).value; requestStageDraw(); };
      q<HTMLInputElement>('#fxD2').oninput = (e) => { adj.duo2 = (e.target as HTMLInputElement).value; requestStageDraw(); };
    } else if (panelTab === 'ai') {
      const gpu = hasWebGpu();
      const cloudCfg = loadCloudConfig();
      const cloudReady = hasCloudConfigReady(cloudCfg);
      const cloudLabel = PROVIDER_DEFAULTS[cloudCfg.provider].label;
      const setProg = (msg: string, pct?: number) => {
        aiStatus = msg;
        aiPct = typeof pct === 'number' ? pct : null;
        const st = box.querySelector('#aiStat');
        const pf = box.querySelector('#aiProgFill') as HTMLElement | null;
        if (st) st.textContent = msg;
        if (pf) pf.style.width = `${aiPct ?? (aiBusy ? 60 : 0)}%`;
      };
      const runAiTask = async (fn: () => Promise<void>) => {
        if (aiBusy) return;
        aiBusy = true; renderPanel();
        try { await fn(); }
        catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          setProg(`Error: ${msg}`, 0);
          ctx.toast(`AI error: ${msg}`);
        } finally {
          aiBusy = false; renderPanel();
        }
      };
      const launchCloud = (mode: CloudModalMode) => {
        openCloudAiModal({ bg: q('#pspModalBg'), box: q('#pspModalBox'), ctx }, mode, {
          getComposite: () => compositeDocument(layers, docW, docH, bgMode),
          getActiveRaster: () => {
            const sl = getLayer();
            return sl && sl.type === 'raster' && sl.canvas ? sl.canvas : null;
          },
          getSelection: () => selection,
          getDocSize: () => ({ w: docW, h: docH }),
          onAddLayer: (out, name, replaceDoc) => {
            pushUndo(name);
            if (replaceDoc) {
              docW = out.width; docH = out.height; adj = defaultAdjustments(); activeLut = null;
              layers = [{ id: uid(), name, type: 'raster', visible: true, locked: false, opacity: 1, blend: 'source-over', x: 0, y: 0, w: docW, h: docH, rotation: 0, canvas: out }];
              selId = layers[0].id;
              fitZoom();
            } else {
              const sc = Math.min(1, (docW * 0.9) / Math.max(1, out.width), (docH * 0.9) / Math.max(1, out.height));
              const w = Math.max(1, Math.round(out.width * sc)), h = Math.max(1, Math.round(out.height * sc));
              const l: Layer = { id: uid(), name, type: 'raster', visible: true, locked: false, opacity: 1, blend: 'source-over', x: Math.round((docW - w) / 2), y: Math.round((docH - h) / 2), w, h, rotation: 0, canvas: out };
              layers.push(l); selId = l.id;
            }
            renderAll(); scheduleAutosave();
          },
          onReplaceActiveLayer: (out, label, resizeDoc) => {
            pushUndo(label);
            if (resizeDoc) {
              docW = out.width; docH = out.height;
              layers = [{ id: uid(), name: label, type: 'raster', visible: true, locked: false, opacity: 1, blend: 'source-over', x: 0, y: 0, w: docW, h: docH, rotation: 0, canvas: out }];
              selId = layers[0].id;
              selection = null; syncSelBar(); fitZoom();
            } else {
              const sl = ensureRasterLayer();
              sl.canvas = out;
              selection = null; syncSelBar();
            }
            renderAll(); scheduleAutosave();
          },
          onConfigChanged: () => renderPanel(),
        });
      };

      const probeHtml = aiProbeResults
        ? `<div class="psp-probe-list">${aiProbeResults.map((p) => `<div class="psp-probe-item ${p.ok ? 'ok' : 'fail'}"><strong>${p.ok ? '✓' : '✕'} ${esc(p.name)}</strong><span class="mono">${esc(p.detail)}</span></div>`).join('')}</div>`
        : '';

      body.innerHTML = `
        <div class="pro-sec">
          <div class="pro-sec-head"><span>Local AI Engine (q8)</span><span class="psp-ai-badge${gpu ? '' : ' cpu'}">${gpu ? '⚡ WebGPU' : '🧩 WASM CPU'}</span></div>
          <div class="small muted" id="aiStat" style="word-break:break-word">${esc(aiStatus)}</div>
          <div class="psp-prog-wrap"><div class="psp-prog-fill" id="aiProgFill" style="width:${aiPct ?? 0}%"></div></div>
          <div class="pro-grid-2" style="margin-top:4px">
            <button type="button" class="btn btn-sm" id="aiProbeBtn"${aiProbeBusy ? ' disabled' : ''}>${aiProbeBusy ? 'Checking…' : 'Test Connectivity'}</button>
            <button type="button" class="btn btn-sm" id="aiMirrorToggle">HF Mirror</button>
          </div>
          ${aiShowMirror ? `<div class="psp-hf-row"><input class="input" id="aiHfInput" value="${esc(getHfEndpoint())}" placeholder="https://huggingface.co/" style="padding:4px 6px;font-size:11px"><button type="button" class="btn btn-sm btn-yellow" id="aiHfSave">Save</button></div>` : ''}
          ${probeHtml}
        </div>
        <div class="pro-sec">
          <div class="psp-cloud-card">
            <div class="pro-sec-head" style="margin:0"><span>Cloud AI · Phase 4 (BYO Key)</span><span class="psp-ai-badge${cloudReady ? '' : ' cpu'}">${cloudReady ? esc(cloudLabel) : 'No Key'}</span></div>
            <div class="pro-grid-2">
              <button type="button" class="btn btn-sm btn-yellow" id="caiOpenTxt">Text → Image</button>
              <button type="button" class="btn btn-sm" id="caiOpenFill">Gen Fill (Sel)</button>
              <button type="button" class="btn btn-sm" id="caiOpenOut">Outpaint</button>
              <button type="button" class="btn btn-sm" id="caiOpenEdit">Prompt Edit</button>
            </div>
            <button type="button" class="btn btn-sm" id="caiOpenCfg">🔑 API Key &amp; Provider (${esc(cloudLabel)})</button>
          </div>
        </div>
        <div class="pro-sec">
          <div class="pro-sec-head"><span>Subject &amp; Background</span></div>
          <button type="button" class="btn btn-sm btn-yellow" id="aiBgLocal">⚡ Local Cutout (Offline · Instant)</button>
          <div class="pro-grid-2">
            <button type="button" class="btn btn-sm" id="aiBgMod"${aiBusy ? ' disabled' : ''}>MODNet q8 (6.6MB)</button>
            <button type="button" class="btn btn-sm" id="aiBgRmbg"${aiBusy ? ' disabled' : ''}>RMBG-1.4</button>
          </div>
          <button type="button" class="btn btn-sm" id="aiSamBtn"${aiBusy ? ' disabled' : ''}>✧ Click-to-Select Subject (SlimSAM)</button>
        </div>
        <div class="pro-sec">
          <div class="pro-sec-head"><span>Object Erase &amp; Restore</span></div>
          <button type="button" class="btn btn-sm" id="aiInpaintBtn">Instant Content-Aware Fill (Selection)</button>
          <button type="button" class="btn btn-sm" id="aiUpscaleBtn"${aiBusy ? ' disabled' : ''}>2× AI Super-Resolution (Swin2SR)</button>
        </div>
        <div class="pro-sec">
          <div class="pro-sec-head"><span>Portrait Bokeh (Depth Anything V2)</span></div>
          <div class="pro-grid-2">
            <button type="button" class="btn btn-sm" id="aiDepthBtn"${aiBusy ? ' disabled' : ''}>${cachedDepthMap ? 'Re-scan Depth' : 'Compute Depth'}</button>
            <button type="button" class="btn btn-sm" id="aiDepthLayer"${cachedDepthMap ? '' : ' disabled'}>Depth → Layer</button>
          </div>
          <div class="pro-sl-row"><span>Focus</span><input type="range" min="0" max="1" step="0.02" value="${bokehFocus}" id="aiBkFoc"><span class="mono">${Math.round(bokehFocus * 100)}%</span></div>
          <div class="pro-sl-row"><span>Blur</span><input type="range" min="2" max="28" value="${bokehBlur}" id="aiBkBlr"><span class="mono">${bokehBlur}px</span></div>
          <button type="button" class="btn btn-sm" id="aiBokehApply"${cachedDepthMap ? '' : ' disabled'}>Apply Portrait Bokeh</button>
        </div>
        <div class="pro-sec">
          <div class="pro-sec-head"><span>Privacy Face Tools (MediaPipe)</span></div>
          <div class="pro-grid-2">
            <button type="button" class="btn btn-sm" id="aiFaceBlur"${aiBusy ? ' disabled' : ''}>Blur Faces</button>
            <button type="button" class="btn btn-sm" id="aiFacePix"${aiBusy ? ' disabled' : ''}>Pixelate Faces</button>
          </div>
        </div>
        <div class="pro-sec">
          <div class="pro-sec-head"><span>OCR → Editable Text (Tesseract v7)</span></div>
          <div class="pro-grid-2">
            <select class="select" id="aiOcrLang" style="padding:3px;font-size:11.5px">
              <option value="eng">English</option>
              <option value="hin">Hindi</option>
              <option value="spa">Spanish</option>
              <option value="fra">French</option>
              <option value="deu">German</option>
              <option value="jpn">Japanese</option>
            </select>
            <button type="button" class="btn btn-sm btn-yellow" id="aiOcrBtn"${aiBusy ? ' disabled' : ''}>Extract Text</button>
          </div>
          ${aiLastOcr ? `<textarea class="textarea" rows="3" style="font-size:11px;margin-top:4px">${esc(aiLastOcr)}</textarea>` : ''}
        </div>`;

      q('#aiProbeBtn').onclick = async () => {
        if (aiProbeBusy) return;
        aiProbeBusy = true; renderPanel();
        try {
          aiProbeResults = await probeAiConnectivity();
          const okCnt = aiProbeResults.filter((r) => r.ok).length;
          aiStatus = okCnt === aiProbeResults.length
            ? `All ${okCnt} AI model hosts reachable from this browser.`
            : `${okCnt}/${aiProbeResults.length} AI hosts reachable. Blocked hosts need internet/firewall access or an HF mirror.`;
        } finally {
          aiProbeBusy = false; renderPanel();
        }
      };
      q('#aiMirrorToggle').onclick = () => { aiShowMirror = !aiShowMirror; renderPanel(); };
      const hfSave = box.querySelector('#aiHfSave') as HTMLButtonElement | null;
      if (hfSave) {
        hfSave.onclick = () => {
          const val = (box.querySelector('#aiHfInput') as HTMLInputElement).value;
          const next = setHfEndpoint(val);
          aiStatus = `Model host set to ${next}`;
          ctx.toast(`HF endpoint: ${next}`);
          renderPanel();
        };
      }
      q('#caiOpenTxt').onclick = () => launchCloud('txt2img');
      q('#caiOpenFill').onclick = () => launchCloud('genfill');
      q('#caiOpenOut').onclick = () => launchCloud('outpaint');
      q('#caiOpenEdit').onclick = () => launchCloud('edit');
      q('#caiOpenCfg').onclick = () => launchCloud('settings');
      q('#aiBgLocal').onclick = () => {
        const sl = ensureRasterLayer();
        pushUndo('Local BG Cutout');
        sl.mask = removeBackgroundLocalFast(sl.canvas!, Math.max(14, brush.wandTol));
        sl.maskEnabled = true; sl.maskInverted = false;
        setProg(`Instant offline cutout added (tol=${Math.max(14, brush.wandTol)}). Tune Tol in subbar & refine mask with Brush.`, 100);
        renderAll(); ctx.toast('Offline cutout mask applied (zero downloads)!');
      };

      const runBg = (modelId: 'Xenova/modnet' | 'briaai/RMBG-1.4') => runAiTask(async () => {
        const sl = ensureRasterLayer();
        pushUndo('AI Remove BG');
        const mask = await removeBackgroundAI(sl.canvas!, modelId, setProg);
        sl.mask = mask; sl.maskEnabled = true; sl.maskInverted = false;
        setProg(`Done — editable mask added (${modelId}).`, 100);
        renderAll(); ctx.toast('Background removed into editable layer mask!');
      });
      q('#aiBgMod').onclick = () => void runBg('Xenova/modnet');
      q('#aiBgRmbg').onclick = () => void runBg('briaai/RMBG-1.4');
      q('#aiSamBtn').onclick = () => { setTool('sam'); ctx.toast('Click any object on canvas to select via SlimSAM'); };
      q('#aiInpaintBtn').onclick = () => {
        if (!selection) return ctx.toast('Create a selection (RectSel / Lasso / Wand) over the object first');
        const sl = ensureRasterLayer(); pushUndo('Content-Aware Erase');
        fastContentAwareFill(sl.canvas!, selection, sl.x, sl.y);
        selection = null; syncSelBar(); requestStageDraw(); ctx.toast('Object erased using local Content-Aware Fill');
      };
      q('#aiUpscaleBtn').onclick = () => void runAiTask(async () => {
        const src = compositeDocument(layers, docW, docH, bgMode);
        const up = await upscaleImageAI(src, setProg);
        pushUndo('AI 2x Upscale');
        docW = up.width; docH = up.height;
        layers = [{ id: uid(), name: 'AI Upscaled 2×', type: 'raster', visible: true, locked: false, opacity: 1, blend: 'source-over', x: 0, y: 0, w: docW, h: docH, rotation: 0, canvas: up }];
        selId = layers[0].id;
        setProg(`Upscaled to ${docW}×${docH} px!`, 100);
        fitZoom(); renderAll(); ctx.toast(`AI upscaled to ${docW}×${docH}`);
      });
      q('#aiDepthBtn').onclick = () => void runAiTask(async () => {
        const src = compositeDocument(layers, docW, docH, bgMode);
        cachedDepthMap = await estimateDepthCanvasAI(src, setProg);
        setProg('Depth map ready — tweak Focus/Blur and Apply Bokeh.', 100);
        ctx.toast('Depth map computed!');
      });
      q('#aiDepthLayer').onclick = () => {
        if (!cachedDepthMap) return;
        pushUndo('Depth Map Layer');
        const c = document.createElement('canvas'); c.width = cachedDepthMap.width; c.height = cachedDepthMap.height; c.getContext('2d')!.drawImage(cachedDepthMap, 0, 0);
        const l: Layer = { id: uid(), name: 'Depth Map', type: 'raster', visible: true, locked: false, opacity: 0.7, blend: 'source-over', x: 0, y: 0, w: docW, h: docH, rotation: 0, canvas: c };
        layers.push(l); selId = l.id; renderAll();
      };
      q<HTMLInputElement>('#aiBkFoc').oninput = (e) => { bokehFocus = Number((e.target as HTMLInputElement).value); renderPanel(); };
      q<HTMLInputElement>('#aiBkBlr').oninput = (e) => { bokehBlur = Number((e.target as HTMLInputElement).value); renderPanel(); };
      q('#aiBokehApply').onclick = () => {
        if (!cachedDepthMap) return;
        const sl = ensureRasterLayer(); pushUndo('Portrait Bokeh');
        sl.canvas = applyDepthBokeh(sl.canvas!, cachedDepthMap, bokehFocus, bokehBlur);
        requestStageDraw(); ctx.toast('Applied AI Portrait Bokeh');
      };
      const runFaces = (mode: 'blur' | 'pixelate') => runAiTask(async () => {
        const sl = ensureRasterLayer(); pushUndo(`Face ${mode}`);
        const res = await detectAndAnonymizeFaces(sl.canvas!, mode, setProg);
        sl.canvas = res.out;
        setProg(`Detected & ${mode}d ${res.count} face(s).`, 100);
        requestStageDraw(); ctx.toast(`Anonymized ${res.count} face(s)`);
      });
      q('#aiFaceBlur').onclick = () => void runFaces('blur');
      q('#aiFacePix').onclick = () => void runFaces('pixelate');
      q('#aiOcrBtn').onclick = () => void runAiTask(async () => {
        const src = compositeDocument(layers, docW, docH, bgMode);
        const lang = q<HTMLSelectElement>('#aiOcrLang').value;
        const res = await runOcrOnCanvas(src, lang, setProg);
        aiLastOcr = res.text;
        if (res.lines.length) {
          pushUndo('OCR Text Layers');
          res.lines.slice(0, 8).forEach((ln, idx) => {
            layers.push({
              id: uid(),
              name: `OCR ${idx + 1}: ${ln.text.slice(0, 14)}`,
              type: 'text', visible: true, locked: false, opacity: 1, blend: 'source-over',
              x: ln.x, y: ln.y, w: Math.max(120, ln.w), h: ln.h, rotation: 0,
              text: ln.text, font: 'Inter, sans-serif', size: Math.max(14, Math.round(ln.h * 0.85)), color: brush.color, bold: true,
            });
          });
          selId = layers[layers.length - 1].id;
        }
        try { await navigator.clipboard.writeText(res.text); } catch {}
        setProg(`OCR done (${res.lines.length} line(s) extracted & copied).`, 100);
        renderAll(); ctx.toast(`Extracted ${res.lines.length} OCR line(s) as editable text`);
      });
    } else {
      const exifEntries = activeExif ? Object.entries(activeExif).filter(([, v]) => typeof v !== 'object' && v !== undefined && v !== null).slice(0, 32) : [];
      body.innerHTML = `
        <div class="pro-sec"><div class="pro-sec-head"><span>Canvas &amp; Lanczos3 Resize</span></div>
          <div class="pro-grid-2"><label class="small">Width (px)<input type="number" class="input" id="tfW" value="${docW}" min="16" max="8000"></label><label class="small">Height (px)<input type="number" class="input" id="tfH" value="${docH}" min="16" max="8000"></label></div>
          <button type="button" class="btn btn-sm btn-yellow" id="tfResize">Resize (Pica Lanczos3)</button>
          <div class="pro-grid-4">
            <button type="button" class="pro-chip" id="tfRotL">↺ 90°</button>
            <button type="button" class="pro-chip" id="tfRotR">↻ 90°</button>
            <button type="button" class="pro-chip" id="tfFlipH">⇄ Flip</button>
            <button type="button" class="pro-chip" id="tfFlipV">⇅ Flip</button>
          </div>
          <div class="pro-grid-3">
            <button type="button" class="pro-chip" data-bg="transparent">Transp</button>
            <button type="button" class="pro-chip" data-bg="white">White</button>
            <button type="button" class="pro-chip" data-bg="dark">Dark</button>
          </div>
        </div>
        <div class="pro-sec"><div class="pro-sec-head"><span>Warp &amp; Vectorize (Phase 5)</span></div>
          <div class="pro-grid-2">
            <button type="button" class="btn btn-sm btn-yellow" id="tfLiquify">Liquify Mesh</button>
            <button type="button" class="btn btn-sm" id="tfPersp">Perspective</button>
          </div>
          <button type="button" class="btn btn-sm" id="tfTraceSvg">Trace Layer → SVG Vector</button>
        </div>
        <div class="pro-sec"><div class="pro-sec-head"><span>1-Click White BG Remove</span></div>
          <button type="button" class="btn btn-sm" id="tfKillWhite">Remove White from Active Layer</button>
        </div>
        <div class="pro-sec"><div class="pro-sec-head"><span>Watermark Stamp</span></div>
          <label class="check-row small"><input type="checkbox" id="wmOn"${wm.on ? ' checked' : ''}>Enable watermark</label>
          <input class="input" id="wmTxt" value="${esc(wm.text)}" style="padding:5px 7px;font-size:12px">
          <div style="display:grid;grid-template-columns:1fr 48px;gap:6px;align-items:center">
            <select class="select" id="wmPos" style="padding:4px;font-size:11.5px"><option value="br"${wm.pos === 'br' ? ' selected' : ''}>Bottom Right</option><option value="bl"${wm.pos === 'bl' ? ' selected' : ''}>Bottom Left</option><option value="tr"${wm.pos === 'tr' ? ' selected' : ''}>Top Right</option><option value="tl"${wm.pos === 'tl' ? ' selected' : ''}>Top Left</option><option value="tile"${wm.pos === 'tile' ? ' selected' : ''}>Diagonal Tile</option></select>
            <input type="color" id="wmCol" value="${wm.color}" style="width:48px;height:30px;padding:0">
          </div>
          <label class="small">Opacity (${Math.round(wm.opacity * 100)}%)<input type="range" id="wmOp" min="0.1" max="1" step="0.05" value="${wm.opacity}" style="width:100%"></label>
        </div>
        <div class="pro-sec"><div class="pro-sec-head"><span>EXIF / Camera Metadata</span><span class="small muted">${exifEntries.length} tags</span></div>
          ${exifEntries.length ? `<div class="psp-exif-grid">${exifEntries.map(([k, v]) => `<span class="psp-exif-k" title="${esc(k)}">${esc(k)}</span><span class="psp-exif-v" title="${esc(String(v))}">${esc(String(v))}</span>`).join('')}</div>` : '<div class="small muted">Open a JPEG/TIFF/HEIC photo to inspect EXIF/GPS metadata. Stripped automatically on export.</div>'}
        </div>`;
      q('#tfResize').onclick = async () => {
        const nw = clamp(Number(q<HTMLInputElement>('#tfW').value) || docW, 16, 8000);
        const nh = clamp(Number(q<HTMLInputElement>('#tfH').value) || docH, 16, 8000);
        pushUndo('Resize');
        const sx = nw / docW, sy = nh / docH;
        for (const l of layers) {
          l.x *= sx; l.y *= sy; l.w *= sx; l.h *= sy;
          if (l.size) l.size = Math.round(l.size * Math.min(sx, sy));
          if (l.canvas && l.type === 'raster') l.canvas = await resizeCanvasPica(l.canvas, l.w, l.h);
        }
        docW = nw; docH = nh; fitZoom(); renderAll(); ctx.toast(`Resized to ${nw}×${nh} px (Lanczos3)`);
      };
      const xformAll = (mode: 'rotL' | 'rotR' | 'flipH' | 'flipV') => {
        pushUndo('Transform');
        const flat = document.createElement('canvas');
        flat.width = mode.startsWith('rot') ? docH : docW;
        flat.height = mode.startsWith('rot') ? docW : docH;
        const g = flat.getContext('2d')!, src = compositeDocument(layers, docW, docH, bgMode);
        g.save(); g.translate(flat.width / 2, flat.height / 2);
        if (mode === 'rotR') g.rotate(Math.PI / 2);
        else if (mode === 'rotL') g.rotate(-Math.PI / 2);
        else if (mode === 'flipH') g.scale(-1, 1);
        else g.scale(1, -1);
        g.drawImage(src, -docW / 2, -docH / 2); g.restore();
        docW = flat.width; docH = flat.height;
        layers = [{ id: uid(), name: 'Transformed Image', type: 'raster', visible: true, locked: false, opacity: 1, blend: 'source-over', x: 0, y: 0, w: docW, h: docH, rotation: 0, canvas: flat }];
        selId = layers[0].id; fitZoom(); renderAll();
      };
      q('#tfRotL').onclick = () => xformAll('rotL'); q('#tfRotR').onclick = () => xformAll('rotR');
      q('#tfFlipH').onclick = () => xformAll('flipH'); q('#tfFlipV').onclick = () => xformAll('flipV');
      body.querySelectorAll<HTMLButtonElement>('[data-bg]').forEach((b) => { b.onclick = () => { bgMode = b.dataset.bg as BgMode; requestStageDraw(); }; });
      q('#tfLiquify').onclick = () => {
        const sl = ensureRasterLayer();
        const src = sl.isSmartObject && sl.smartSource ? sl.smartSource : sl.canvas!;
        openLiquifyModal({ bg: q('#pspModalBg'), box: q('#pspModalBox'), ctx }, src, (out) => {
          pushUndo('Liquify Warp');
          if (sl.isSmartObject) sl.smartSource = out;
          else sl.canvas = out;
          requestStageDraw(); scheduleAutosave();
        });
      };
      q('#tfPersp').onclick = () => {
        const sl = ensureRasterLayer();
        const src = sl.isSmartObject && sl.smartSource ? sl.smartSource : sl.canvas!;
        openPerspectiveModal({ bg: q('#pspModalBg'), box: q('#pspModalBox'), ctx }, src, (out) => {
          pushUndo('Perspective Warp');
          if (sl.isSmartObject) sl.smartSource = out;
          else sl.canvas = out;
          requestStageDraw(); scheduleAutosave();
        });
      };
      q('#tfTraceSvg').onclick = () => {
        const sl = getLayer();
        const src = sl && sl.type === 'raster' ? (sl.isSmartObject && sl.smartSource ? sl.smartSource : sl.canvas) : compositeDocument(layers, docW, docH, bgMode);
        if (!src) return;
        const svg = traceCanvasToSvg(src, 5, 160);
        ctx.downloadText(svg, 'traced-vector.svg', 'image/svg+xml');
        ctx.toast('Exported traced SVG vector!');
      };
      q('#tfKillWhite').onclick = () => {
        const sl = getLayer(); if (!sl || sl.type !== 'raster' || !sl.canvas) return ctx.toast('Select a raster layer');
        pushUndo('White BG Remove');
        const g = sl.canvas.getContext('2d')!, id = g.getImageData(0, 0, sl.canvas.width, sl.canvas.height), d = id.data;
        const thr = 255 - brush.wandTol;
        for (let i = 0; i < d.length; i += 4) if (Math.min(d[i], d[i + 1], d[i + 2]) >= thr) d[i + 3] = 0;
        g.putImageData(id, 0, 0); requestStageDraw(); ctx.toast('Removed light/white background');
      };
      q<HTMLInputElement>('#wmOn').onchange = (e) => { wm.on = (e.target as HTMLInputElement).checked; requestStageDraw(); };
      q<HTMLInputElement>('#wmTxt').oninput = (e) => { wm.text = (e.target as HTMLInputElement).value; requestStageDraw(); };
      q<HTMLSelectElement>('#wmPos').onchange = (e) => { wm.pos = (e.target as HTMLSelectElement).value as WatermarkConfig['pos']; requestStageDraw(); };
      q<HTMLInputElement>('#wmCol').oninput = (e) => { wm.color = (e.target as HTMLInputElement).value; requestStageDraw(); };
      q<HTMLInputElement>('#wmOp').oninput = (e) => { wm.opacity = Number((e.target as HTMLInputElement).value); requestStageDraw(); };
    }
  };

  const renderAll = () => { renderPanel(); drawStage(); syncUndoButtons(); syncSelBar(); };

  const loadSampleLayers = () => {
    const sample = makeSamplePhotoCanvas(960, 600);
    docW = 960; docH = 600; bgMode = 'transparent'; adj = defaultAdjustments(); activeLut = null; activeExif = null; mockup = 'none'; cropRect = null; selection = null; editingMask = false;
    layers = [
      { id: uid(), name: 'Background Landscape', type: 'raster', visible: true, locked: false, opacity: 1, blend: 'source-over', x: 0, y: 0, w: 960, h: 600, rotation: 0, canvas: sample },
      { id: uid(), name: 'Headline Text', type: 'text', visible: true, locked: false, opacity: 0.96, blend: 'source-over', x: 52, y: 48, w: 420, h: 74, rotation: 0, text: 'GOLDEN HOUR', font: 'Georgia, serif', size: 52, color: '#fef9c3', bold: true },
    ];
    selId = layers[0].id; undoStack = []; redoStack = [];
    drawStage(); fitZoom(); renderAll();
  };

  const canvasPt = (e: PointerEvent) => {
    const r = cv.getBoundingClientRect();
    const { pad, chr } = getMockupMetrics(mockup);
    return {
      x: (e.clientX - r.left) * (cv.width / Math.max(1, r.width)) - pad,
      y: (e.clientY - r.top) * (cv.height / Math.max(1, r.height)) - pad - chr,
    };
  };

  // Pointer interactions on canvas
  cv.onpointerdown = (e) => {
    const p = canvasPt(e);
    if (spacePan) {
      const vp = q('#pspViewport');
      drag = { kind: 'pan', sx: e.clientX, sy: e.clientY, sl: vp.scrollLeft, st: vp.scrollTop };
      cv.setPointerCapture(e.pointerId); return;
    }
    if (splitCompare && mockup === 'none') {
      splitPos = clamp(p.x / cv.width, 0.05, 0.95);
      drag = { kind: 'split' }; cv.setPointerCapture(e.pointerId); drawStage(); return;
    }
    if (tool === 'pen') {
      const first = activePath.anchors[0];
      if (first && activePath.anchors.length > 2 && Math.hypot(p.x - first.x, p.y - first.y) < 12 / zoom) {
        activePath.closed = true;
      } else {
        activePath.anchors.push({ x: p.x, y: p.y, hxOut: 0, hyOut: 0, hxIn: 0, hyIn: 0 });
        drag = { kind: 'pen', anchorIdx: activePath.anchors.length - 1 };
        cv.setPointerCapture(e.pointerId);
      }
      drawOverlay(); return;
    }
    if (tool === 'sam') {
      const src = compositeDocument(layers, docW, docH, bgMode);
      q('#pspCursor').textContent = 'Running SlimSAM AI click-select…';
      void samClickSelect(src, p.x, p.y, (m, pct) => {
        q('#pspCursor').textContent = `${m}${typeof pct === 'number' ? ` ${pct}%` : ''}`;
      }).then((sel) => {
        selection = sel; syncSelBar(); drawOverlay();
        q('#pspCursor').textContent = 'SlimSAM selection ready';
        ctx.toast('AI subject selected!');
      }).catch((err) => {
        ctx.toast(`SlimSAM error: ${err instanceof Error ? err.message : String(err)}`);
        q('#pspCursor').textContent = 'SlimSAM failed';
      });
      return;
    }
    if (tool === 'dropper') {
      const gx = clamp(Math.round(p.x), 0, lastComposite.width - 1);
      const gy = clamp(Math.round(p.y), 0, lastComposite.height - 1);
      const px = lastComposite.getContext('2d')!.getImageData(gx, gy, 1, 1).data;
      const hex = '#' + [px[0], px[1], px[2]].map((v) => v.toString(16).padStart(2, '0')).join('');
      brush.color = hex; q<HTMLInputElement>('#pspCol').value = hex; ctx.toast(`Picked ${hex}`); setTool('brush'); return;
    }
    if (tool === 'clone' && e.altKey) {
      brush.cloneSrc = { x: p.x, y: p.y };
      ctx.toast(`Clone source set at (${Math.round(p.x)}, ${Math.round(p.y)})`);
      drawOverlay(); return;
    }
    if (tool === 'marquee-rect' || tool === 'marquee-ellipse') {
      drag = { kind: 'marquee', start: p, ellipse: tool === 'marquee-ellipse' };
      cv.setPointerCapture(e.pointerId); return;
    }
    if (tool === 'lasso') {
      lassoPts = [p]; drag = { kind: 'lasso' }; cv.setPointerCapture(e.pointerId); return;
    }
    if (tool === 'wand') {
      const src = compositeDocument(layers, docW, docH, bgMode);
      selection = selectMagicWand(src, p.x, p.y, brush.wandTol, brush.wandContiguous, brush.feather);
      syncSelBar(); drawOverlay(); ctx.toast('Magic Wand selection created'); return;
    }
    if (tool === 'bucket') {
      const sl = ensureRasterLayer(); pushUndo('Fill Bucket');
      const tc = editingMask ? ensureMaskCanvas(sl) : sl.canvas!;
      const lx = editingMask ? 0 : sl.x, ly = editingMask ? 0 : sl.y;
      const selW = selectMagicWand(tc, p.x - lx, p.y - ly, brush.wandTol, true, 0);
      const g = tc.getContext('2d')!, id = g.getImageData(0, 0, tc.width, tc.height), d = id.data;
      const hx = brush.color.replace('#', '');
      const fr = parseInt(hx.slice(0, 2), 16), fg = parseInt(hx.slice(2, 4), 16), fb = parseInt(hx.slice(4, 6), 16);
      for (let i = 0; i < selW.data.length; i++) {
        if (selW.data[i] > 128 && (!selection || selection.data[i] > 0)) {
          const idx = i * 4; d[idx] = fr; d[idx + 1] = fg; d[idx + 2] = fb; d[idx + 3] = 255;
        }
      }
      g.putImageData(id, 0, 0); requestStageDraw(); return;
    }
    if (tool === 'text') {
      pushUndo('Add Text');
      const l: Layer = { id: uid(), name: 'Text Layer', type: 'text', visible: true, locked: false, opacity: 1, blend: 'source-over', x: p.x, y: p.y, w: 320, h: 70, rotation: 0, text: 'Your Text', font: brush.font, size: brush.fontSize, color: brush.color };
      layers.push(l); selId = l.id; panelTab = 'layers'; setTool('move'); renderAll(); return;
    }
    if (tool === 'brush' || tool === 'eraser' || tool === 'clone' || tool === 'heal' || tool === 'dodge' || tool === 'burn' || tool === 'sponge' || tool === 'smudge' || tool === 'blurbrush') {
      const sl = ensureRasterLayer();
      const target = editingMask ? ensureMaskCanvas(sl) : sl.canvas!;
      const lx = editingMask ? 0 : sl.x, ly = editingMask ? 0 : sl.y;
      const sx = editingMask ? 1 : target.width / Math.max(1, sl.w);
      const sy = editingMask ? 1 : target.height / Math.max(1, sl.h);
      const px = (p.x - lx) * sx, py = (p.y - ly) * sy;
      if (tool === 'clone' && !brush.cloneSrc) { ctx.toast('Hold Alt and click canvas to pick clone source first'); return; }
      const cloneOff = tool === 'clone' && brush.cloneSrc ? { dx: (brush.cloneSrc.x - p.x) * sx, dy: (brush.cloneSrc.y - p.y) * sy } : null;
      pushUndo(tool);
      drag = { kind: 'paint', layer: sl, target, last: p, cloneOff };
      cv.setPointerCapture(e.pointerId);
      if (tool === 'brush' || tool === 'eraser') {
        strokeBrushSegment(target, px, py, px, py, (brush.size / 2) * sx, brush.color, brush.opacity, brush.hardness, tool === 'eraser', selection, lx, ly);
      } else {
        applyRetouchDab(tool, target, px, py, (brush.size / 2) * sx, brush.retouchStrength, selection, { layerX: lx, layerY: ly, cloneOffset: cloneOff });
      }
      requestStageDraw(); return;
    }
    if (tool === 'crop') { drag = { kind: 'crop', start: p }; cv.setPointerCapture(e.pointerId); return; }
    if (tool === 'gradient') { drag = { kind: 'gradient', start: p }; cv.setPointerCapture(e.pointerId); return; }
    if (tool === 'rect' || tool === 'ellipse' || tool === 'arrow' || tool === 'pixelbox') {
      drag = { kind: 'shape', shapeKind: tool, start: p }; cv.setPointerCapture(e.pointerId); return;
    }

    // Move tool: check transform handles first
    const sl = getLayer();
    if (sl && sl.type !== 'fill' && sl.type !== 'group' && sl.type !== 'adjustment') {
      const h = hitTestHandle(sl, p.x, p.y, zoom);
      if (h) {
        drag = { kind: 'handle', layer: sl, handle: h.id, sx: e.clientX, sy: e.clientY, ox: sl.x, oy: sl.y, ow: sl.w, oh: sl.h, orot: sl.rotation || 0, moved: false };
        cv.setPointerCapture(e.pointerId); return;
      }
      drag = { kind: 'move', layer: sl, sx: e.clientX, sy: e.clientY, ox: sl.x, oy: sl.y, moved: false };
      cv.setPointerCapture(e.pointerId);
    }
  };

  cv.onpointerleave = () => { cursorDoc = null; if (showRulers) drawRulers(); };
  cv.onpointermove = (e) => {
    const p = canvasPt(e);
    cursorDoc = p;
    if (showRulers) drawRulers();
    q('#pspCursor').textContent = `X: ${Math.round(p.x)} · Y: ${Math.round(p.y)} px${selection ? ' · Selection Active' : ''}`;
    if (!drag) {
      if (tool === 'move') {
        const sl = getLayer();
        const h = sl && sl.type !== 'fill' && sl.type !== 'group' ? hitTestHandle(sl, p.x, p.y, zoom) : null;
        cv.style.cursor = spacePan ? 'grab' : h ? h.cursor : 'move';
      }
      return;
    }
    if (drag.kind === 'pan') {
      const vp = q('#pspViewport');
      vp.scrollLeft = drag.sl - (e.clientX - drag.sx);
      vp.scrollTop = drag.st - (e.clientY - drag.sy);
      return;
    }
    if (drag.kind === 'split') { splitPos = clamp(p.x / cv.width, 0.05, 0.95); requestStageDraw(); return; }
    if (drag.kind === 'marquee') {
      marqueeDraft = { x: Math.min(drag.start.x, p.x), y: Math.min(drag.start.y, p.y), w: Math.abs(p.x - drag.start.x), h: Math.abs(p.y - drag.start.y), ellipse: drag.ellipse };
      drawOverlay(); return;
    }
    if (drag.kind === 'pen') {
      const a = activePath.anchors[drag.anchorIdx];
      if (a) { a.hxOut = p.x - a.x; a.hyOut = p.y - a.y; a.hxIn = -a.hxOut; a.hyIn = -a.hyOut; }
      drawOverlay(); return;
    }
    if (drag.kind === 'lasso' && lassoPts) { lassoPts.push(p); drawOverlay(); return; }
    if (drag.kind === 'crop') {
      cropRect = { x: Math.min(drag.start.x, p.x), y: Math.min(drag.start.y, p.y), w: Math.abs(p.x - drag.start.x), h: Math.abs(p.y - drag.start.y) };
      drawOverlay(); return;
    }
    if (drag.kind === 'gradient') { gradDraft = { x0: drag.start.x, y0: drag.start.y, x1: p.x, y1: p.y }; drawOverlay(); return; }
    if (drag.kind === 'shape') { shapeDraft = { kind: drag.shapeKind, x0: drag.start.x, y0: drag.start.y, x1: p.x, y1: p.y }; drawOverlay(); return; }
    if (drag.kind === 'move') {
      const dx = (e.clientX - drag.sx) / zoom, dy = (e.clientY - drag.sy) / zoom;
      if (!drag.moved) { if (Math.hypot(dx, dy) < 2) return; drag.moved = true; pushUndo('Move Layer'); }
      let nx = drag.ox + dx;
      let ny = drag.oy + dy;
      const ml = drag.layer;
      if (snapEnabled && !e.altKey) {
        const others = layers.filter((l) => l.id !== ml.id);
        const snap = computeSnapGuides({ x: nx, y: ny, w: ml.w, h: ml.h }, docW, docH, others, Math.max(4, 7 / zoom));
        nx += snap.dx;
        ny += snap.dy;
        activeGuides = snap.guides;
      } else {
        activeGuides = [];
      }
      ml.x = nx; ml.y = ny; requestStageDraw(); return;
    }
    if (drag.kind === 'handle') {
      const l = drag.layer;
      if (!drag.moved) { drag.moved = true; pushUndo('Transform'); }
      if (drag.handle === 'rot') {
        const cx = drag.ox + drag.ow / 2, cy = drag.oy + drag.oh / 2;
        l.rotation = Math.round(((Math.atan2(p.y - cy, p.x - cx) * 180) / Math.PI + 90) % 360);
      } else {
        const dx = (e.clientX - drag.sx) / zoom, dy = (e.clientY - drag.sy) / zoom;
        if (drag.handle.includes('e')) l.w = Math.max(12, drag.ow + dx);
        if (drag.handle.includes('s')) l.h = Math.max(12, drag.oh + dy);
        if (drag.handle.includes('w')) { const nw = Math.max(12, drag.ow - dx); l.x = drag.ox + (drag.ow - nw); l.w = nw; }
        if (drag.handle.includes('n')) { const nh = Math.max(12, drag.oh - dy); l.y = drag.oy + (drag.oh - nh); l.h = nh; }
      }
      requestStageDraw(); return;
    }
    if (drag.kind === 'paint') {
      const sl = drag.layer, target = drag.target;
      const lx = editingMask ? 0 : sl.x, ly = editingMask ? 0 : sl.y;
      const sx = editingMask ? 1 : target.width / Math.max(1, sl.w);
      const sy = editingMask ? 1 : target.height / Math.max(1, sl.h);
      const x0 = (drag.last.x - lx) * sx, y0 = (drag.last.y - ly) * sy;
      const x1 = (p.x - lx) * sx, y1 = (p.y - ly) * sy;
      if (tool === 'brush' || tool === 'eraser') {
        strokeBrushSegment(target, x0, y0, x1, y1, (brush.size / 2) * sx, brush.color, brush.opacity, brush.hardness, tool === 'eraser', selection, lx, ly);
      } else if (tool === 'clone' || tool === 'heal' || tool === 'dodge' || tool === 'burn' || tool === 'sponge' || tool === 'smudge' || tool === 'blurbrush') {
        applyRetouchDab(tool, target, x1, y1, (brush.size / 2) * sx, brush.retouchStrength, selection, { layerX: lx, layerY: ly, cloneOffset: drag.cloneOff, prevX: x0, prevY: y0 });
      }
      drag.last = p; requestStageDraw();
    }
  };

  cv.onpointerup = () => {
    if (activeGuides.length) { activeGuides = []; drawOverlay(); }
    if (!drag) return;
    const d = drag; drag = null;
    if (d.kind === 'marquee' && marqueeDraft) {
      if (marqueeDraft.w > 4 && marqueeDraft.h > 4) {
        selection = selectRect(docW, docH, marqueeDraft.x, marqueeDraft.y, marqueeDraft.w, marqueeDraft.h, marqueeDraft.ellipse, brush.feather);
        syncSelBar();
      }
      marqueeDraft = null; drawOverlay();
    } else if (d.kind === 'lasso' && lassoPts) {
      if (lassoPts.length > 4) { selection = selectLasso(docW, docH, lassoPts, brush.feather); syncSelBar(); }
      lassoPts = null; drawOverlay();
    } else if (d.kind === 'gradient' && gradDraft) {
      const sl = ensureRasterLayer(); pushUndo('Gradient');
      const target = editingMask ? ensureMaskCanvas(sl) : sl.canvas!;
      drawGradientFill(target, gradDraft.x0 - (editingMask ? 0 : sl.x), gradDraft.y0 - (editingMask ? 0 : sl.y), gradDraft.x1 - (editingMask ? 0 : sl.x), gradDraft.y1 - (editingMask ? 0 : sl.y), brush, selection, editingMask ? 0 : sl.x, editingMask ? 0 : sl.y);
      gradDraft = null; requestStageDraw();
    } else if (d.kind === 'shape' && shapeDraft) {
      const x = shapeDraft.kind === 'arrow' ? shapeDraft.x0 : Math.min(shapeDraft.x0, shapeDraft.x1);
      const y = shapeDraft.kind === 'arrow' ? shapeDraft.y0 : Math.min(shapeDraft.y0, shapeDraft.y1);
      const w = shapeDraft.kind === 'arrow' ? shapeDraft.x1 - shapeDraft.x0 : Math.abs(shapeDraft.x1 - shapeDraft.x0);
      const h = shapeDraft.kind === 'arrow' ? shapeDraft.y1 - shapeDraft.y0 : Math.abs(shapeDraft.y1 - shapeDraft.y0);
      const kind = shapeDraft.kind; shapeDraft = null;
      if (kind === 'pixelbox' && Math.abs(w) > 8 && Math.abs(h) > 8) {
        const sl = ensureRasterLayer(); pushUndo('Redact');
        const tc = document.createElement('canvas'); tc.width = Math.max(2, Math.round(w / 14)); tc.height = Math.max(2, Math.round(h / 14));
        const rc = compositeDocument(layers, docW, docH, bgMode);
        tc.getContext('2d')!.drawImage(rc, x, y, w, h, 0, 0, tc.width, tc.height);
        const lg = sl.canvas!.getContext('2d')!; lg.imageSmoothingEnabled = false; lg.drawImage(tc, x - sl.x, y - sl.y, w, h); lg.imageSmoothingEnabled = true;
        requestStageDraw(); ctx.toast('Pixelated privacy region');
      } else if (Math.hypot(w, h) > 6) {
        pushUndo('Add Shape');
        const l: Layer = { id: uid(), name: kind.toUpperCase(), type: 'shape', shape: kind === 'pixelbox' ? 'rect' : kind, visible: true, locked: false, opacity: 1, blend: 'source-over', x, y, w, h, rotation: 0, stroke: brush.color, fill: brush.color, fillOn: false, sw: Math.max(2, Math.round(brush.size / 4)) };
        layers.push(l); selId = l.id; renderAll();
      } else drawOverlay();
    }
    if (panelTab === 'layers') renderPanel();
  };

  // Selection actions
  q('#selInv').onclick = () => { if (!selection) return; invertSelection(selection); drawOverlay(); };
  q('#selGrow').onclick = () => { if (!selection) return; growShrinkSelection(selection, 4); drawOverlay(); };
  q('#selShrink').onclick = () => { if (!selection) return; growShrinkSelection(selection, -4); drawOverlay(); };
  q('#selFeather').onclick = () => { if (!selection) return; featherSelection(selection, 4); drawOverlay(); ctx.toast('Feathered selection 4px'); };
  q('#selToMask').onclick = () => {
    const sl = getLayer(); if (!sl || !selection) return;
    pushUndo('Selection to Mask');
    sl.mask = selectionToMaskCanvas(selection); sl.maskEnabled = true; sl.maskInverted = false;
    selection = null; syncSelBar(); renderAll(); ctx.toast('Applied selection as layer mask');
  };
  q('#selInpaint').onclick = () => {
    if (!selection) return;
    const sl = ensureRasterLayer(); pushUndo('Content-Aware Erase');
    fastContentAwareFill(sl.canvas!, selection, sl.x, sl.y);
    selection = null; syncSelBar(); requestStageDraw(); ctx.toast('Object erased (Content-Aware Fill)');
  };
  q('#selClear').onclick = () => {
    const sl = getLayer(); if (!sl || sl.type !== 'raster' || !sl.canvas || !selection) return;
    pushUndo('Clear Selection'); clearSelectedPixels(sl.canvas, selection, sl.x, sl.y); requestStageDraw();
  };
  q('#selNone').onclick = () => { selection = null; syncSelBar(); drawOverlay(); };

  // Vector Pen Path actions
  q('#penClose').onclick = () => { if (activePath.anchors.length > 2) { activePath.closed = !activePath.closed; drawOverlay(); } };
  q('#penClear').onclick = () => { activePath = { anchors: [], closed: false }; drawOverlay(); };
  q('#penToSel').onclick = () => {
    if (activePath.anchors.length < 3) return ctx.toast('Place at least 3 anchors first');
    selection = pathToSelection(activePath, docW, docH, brush.feather); syncSelBar(); drawOverlay(); ctx.toast('Path converted to selection');
  };
  q('#penToLayer').onclick = () => {
    if (activePath.anchors.length < 2) return ctx.toast('Place at least 2 anchors first');
    pushUndo('Path to Layer');
    const c = pathToRasterCanvas(activePath, docW, docH, brush.color, brush.bgColor, Math.max(2, Math.round(brush.size / 4)), activePath.closed);
    const l: Layer = { id: uid(), name: 'Vector Path', type: 'raster', visible: true, locked: false, opacity: 1, blend: 'source-over', x: 0, y: 0, w: docW, h: docH, rotation: 0, canvas: c };
    layers.push(l); selId = l.id; activePath = { anchors: [], closed: false }; renderAll(); ctx.toast('Path rasterized to layer');
  };
  q('#penSvg').onclick = () => {
    if (activePath.anchors.length < 2) return ctx.toast('Place at least 2 anchors first');
    ctx.downloadText(pathToSvg(activePath, docW, docH, brush.color, brush.bgColor, Math.max(2, Math.round(brush.size / 4)), activePath.closed), 'vector-path.svg', 'image/svg+xml');
  };

  // Phase 2 Topbar modals: Save for Web & Actions/Batch
  q('#pspSfwBtn').onclick = () => {
    const raw = compositeDocument(layers, docW, docH, bgMode);
    const fin = applyGlobalAdjustments(raw, lastComposite, adj, activeLut, wm);
    openSaveForWebModal({ bg: q('#pspModalBg'), box: q('#pspModalBox'), ctx }, fin);
  };
  q('#pspActionsBtn').onclick = () => {
    openActionsModal(
      { bg: q('#pspModalBg'), box: q('#pspModalBox'), ctx },
      () => applyGlobalAdjustments(compositeDocument(layers, docW, docH, bgMode), lastComposite, adj, activeLut, wm),
      (out, label) => {
        pushUndo(label);
        docW = out.width; docH = out.height; adj = defaultAdjustments(); activeLut = null;
        layers = [{ id: uid(), name: label, type: 'raster', visible: true, locked: false, opacity: 1, blend: 'source-over', x: 0, y: 0, w: docW, h: docH, rotation: 0, canvas: out }];
        selId = layers[0].id; fitZoom(); renderAll(); ctx.toast(`Applied ${label}`);
      },
      savedActions,
      (next) => { savedActions = next; },
    );
  };

  // Crop
  q('#pspApplyCrop').onclick = () => {
    if (!cropRect || cropRect.w < 10 || cropRect.h < 10) return ctx.toast('Drag a crop box first');
    pushUndo('Crop');
    const nx = Math.max(0, Math.round(cropRect.x)), ny = Math.max(0, Math.round(cropRect.y));
    const nw = Math.min(docW - nx, Math.round(cropRect.w)), nh = Math.min(docH - ny, Math.round(cropRect.h));
    layers.forEach((l) => { l.x -= nx; l.y -= ny; });
    docW = nw; docH = nh; cropRect = null; selection = null; syncSelBar(); setTool('move'); fitZoom(); renderAll();
  };
  q('#pspCancelCrop').onclick = () => { cropRect = null; setTool('move'); };

  // Topbar / subbar wiring
  box.querySelectorAll<HTMLButtonElement>('#pspRail .pro-tool').forEach((b) => { b.onclick = () => setTool(b.dataset.t as ToolId); });
  box.querySelectorAll<HTMLButtonElement>('.pro-ptab').forEach((b) => { b.onclick = () => { panelTab = b.dataset.pt as PanelTab; renderPanel(); }; });
  q<HTMLInputElement>('#pspCol').oninput = (e) => { brush.color = (e.target as HTMLInputElement).value; };
  q<HTMLInputElement>('#pspBgCol').oninput = (e) => { brush.bgColor = (e.target as HTMLInputElement).value; };
  q<HTMLInputElement>('#pspSz').oninput = (e) => { brush.size = Number((e.target as HTMLInputElement).value); q('#pspSzV').textContent = String(brush.size); };
  q<HTMLInputElement>('#pspHard').oninput = (e) => { brush.hardness = Number((e.target as HTMLInputElement).value); };
  q<HTMLInputElement>('#pspOp').oninput = (e) => { brush.opacity = Number((e.target as HTMLInputElement).value); };
  q<HTMLInputElement>('#pspTol').oninput = (e) => { brush.wandTol = Number((e.target as HTMLInputElement).value) || 36; };
  q<HTMLSelectElement>('#pspGradType').onchange = (e) => { brush.gradientType = (e.target as HTMLSelectElement).value as BrushState['gradientType']; };

  q('#pspUndo').onclick = async () => {
    if (!undoStack.length) return;
    const curSnap = await snapshotToHistory('Redo', docW, docH, bgMode, adj, selId, layers);
    redoStack.push(curSnap);
    await restoreHistory(undoStack.pop()!);
  };
  q('#pspRedo').onclick = async () => {
    if (!redoStack.length) return;
    const curSnap = await snapshotToHistory('Undo', docW, docH, bgMode, adj, selId, layers);
    undoStack.push(curSnap);
    await restoreHistory(redoStack.pop()!);
  };
  q('#pspCmp').onclick = () => { splitCompare = !splitCompare; q('#pspCmp').classList.toggle('active', splitCompare); drawStage(); };
  q('#pspZm').onclick = () => { zoom = clamp(zoom * 0.85, 0.12, 5); q('#pspZv').textContent = `${Math.round(zoom * 100)}%`; applyCanvasDisplaySize(); drawOverlay(); drawRulers(); };
  q('#pspZp').onclick = () => { zoom = clamp(zoom * 1.18, 0.12, 5); q('#pspZv').textContent = `${Math.round(zoom * 100)}%`; applyCanvasDisplaySize(); drawOverlay(); drawRulers(); };
  q('#pspZv').onclick = () => { zoom = 1; q('#pspZv').textContent = '100%'; applyCanvasDisplaySize(); drawOverlay(); drawRulers(); };
  q('#pspFit').onclick = () => { fitZoom(); drawRulers(); };
  q('#pspRulBtn').onclick = () => { showRulers = !showRulers; q('#pspRulBtn').classList.toggle('active', showRulers); drawRulers(); };
  q('#pspGridBtn').onclick = () => { showGrid = !showGrid; q('#pspGridBtn').classList.toggle('active', showGrid); drawOverlay(); };
  q('#pspSnapBtn').onclick = () => { snapEnabled = !snapEnabled; q('#pspSnapBtn').classList.toggle('active', snapEnabled); ctx.toast(snapEnabled ? 'Smart snapping ON (hold Alt to bypass)' : 'Smart snapping OFF'); };
  const vpEl = q('#pspViewport');
  vpEl.addEventListener('scroll', () => { if (showRulers) drawRulers(); });
  vpEl.addEventListener('wheel', (e) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.12 : 0.89;
      zoom = clamp(zoom * factor, 0.12, 5);
      q('#pspZv').textContent = `${Math.round(zoom * 100)}%`;
      applyCanvasDisplaySize();
      drawOverlay();
      drawRulers();
    }
  }, { passive: false });
  q('#pspSample').onclick = loadSampleLayers;
  q('#pspNew').onclick = () => {
    docW = 1080; docH = 1080; bgMode = 'white'; adj = defaultAdjustments(); activeLut = null; activeExif = null; selection = null;
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1080;
    layers = [{ id: uid(), name: 'Canvas Layer 1', type: 'raster', visible: true, locked: false, opacity: 1, blend: 'source-over', x: 0, y: 0, w: 1080, h: 1080, rotation: 0, canvas: c }];
    selId = layers[0].id; undoStack = []; redoStack = []; drawStage(); fitZoom(); renderAll();
  };

  const openFileSmart = async (file: File, asNewDoc: boolean) => {
    if (asNewDoc && RAW_EXT_RE.test(file.name)) {
      await openRawDevelopModal({ bg: q('#pspModalBg'), box: q('#pspModalBox'), ctx }, file, (cvOut, exif, label) => {
        docW = cvOut.width; docH = cvOut.height; adj = defaultAdjustments(); activeLut = null; activeExif = exif;
        mockup = 'none'; cropRect = null; selection = null; editingMask = false;
        layers = [{ id: uid(), name: file.name, type: 'raster', visible: true, locked: false, opacity: 1, blend: 'source-over', x: 0, y: 0, w: docW, h: docH, rotation: 0, canvas: cvOut }];
        selId = layers[0].id; undoStack = []; redoStack = [];
        drawStage(); fitZoom(); renderAll(); scheduleAutosave();
        ctx.toast(`Developed ${label}: ${file.name}`);
      });
      return;
    }
    q('#pspCursor').textContent = `Decoding ${file.name}…`;
    try {
      const dec = await decodeAnyImageFile(file);
      if (asNewDoc) {
        docW = dec.docW; docH = dec.docH; adj = defaultAdjustments(); activeLut = null; activeExif = dec.exif || null;
        mockup = 'none'; cropRect = null; selection = null; editingMask = false;
        layers = dec.layers; selId = layers[layers.length - 1]?.id || null;
        undoStack = []; redoStack = [];
        drawStage(); fitZoom(); renderAll();
        ctx.toast(`Opened ${dec.formatLabel}: ${file.name} (${dec.layers.length} layer(s))`);
      } else {
        pushUndo('Add Image Layer');
        for (const l of dec.layers) {
          const sc = Math.min(1, (docW * 0.72) / Math.max(1, l.w));
          l.w = Math.round(l.w * sc); l.h = Math.round(l.h * sc);
          l.x = Math.round((docW - l.w) / 2); l.y = Math.round((docH - l.h) / 2);
          layers.push(l); selId = l.id;
        }
        renderAll(); ctx.toast(`Added ${file.name} as layer`);
      }
      scheduleAutosave();
    } catch (err) {
      ctx.toast(`Decode error: ${err instanceof Error ? err.message : String(err)}`);
      q('#pspCursor').textContent = 'Decode failed';
    }
  };
  q<HTMLInputElement>('#pspOpen').onchange = (e) => { const f = (e.target as HTMLInputElement).files?.[0]; if (f) void openFileSmart(f, true); (e.target as HTMLInputElement).value = ''; };
  q<HTMLInputElement>('#pspAddImg').onchange = (e) => { const f = (e.target as HTMLInputElement).files?.[0]; if (f) void openFileSmart(f, false); (e.target as HTMLInputElement).value = ''; };

  // .iskimg project save/load
  q('#pspSaveProj').onclick = async () => {
    const ser = layers.map((l) => {
      const { canvas, mask, smartSource, ...rest } = l;
      return { ...rest, dataUrl: canvas?.toDataURL('image/png'), maskDataUrl: mask?.toDataURL('image/png'), smartSourceDataUrl: smartSource?.toDataURL('image/png') };
    });
    const proj = { app: 'iSmartUtilityKit-PhotoPro-v5', docW, docH, bgMode, adj, wm, layers: ser };
    ctx.downloadText(JSON.stringify(proj), 'photo-studio-project.iskimg', 'application/json');
  };
  q('#pspLoadProj').onclick = () => q('#pspProjInp').click();
  q<HTMLInputElement>('#pspProjInp').onchange = async (e) => {
    const f = (e.target as HTMLInputElement).files?.[0]; if (!f) return;
    try {
      const proj = JSON.parse(await f.text());
      docW = proj.docW; docH = proj.docH; bgMode = proj.bgMode || 'transparent'; wm = proj.wm || wm;
      adj = { ...defaultAdjustments(), ...(proj.adj || {}) };
      if (Array.isArray(proj.adj?.curves)) adj.curves.master = proj.adj.curves; // legacy v4 .iskimg compat
      layers = await deserializeLayers(proj.layers || []);
      selId = layers[0]?.id || null; drawStage(); fitZoom(); renderAll(); ctx.toast('Loaded project');
    } catch (err) {
      ctx.toast('Invalid project: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  // Export Modal with PSD, TIFF, AVIF, JXL, MozJPEG, OxiPNG, WebP, ICO, PDF, ZIP + Loss Warnings
  q('#pspExport').onclick = () => {
    const bg = q('#pspModalBg'), mb = q('#pspModalBox');
    bg.classList.remove('hidden');
    bg.onclick = (e) => { if (e.target === bg) bg.classList.add('hidden'); };
    const formatOpts: [ExportFormat, string][] = [
      ['image/vnd.adobe.photoshop', 'PSD — Adobe Photoshop Layered (.psd)'],
      ['image/png', 'PNG — Lossless + Alpha (OxiPNG WASM)'],
      ['image/jpeg', 'JPEG — MozJPEG WASM'],
      ['image/webp', 'WebP — Modern Web WASM'],
      ['image/avif', 'AVIF — Next-Gen Smallest (WASM)'],
      ['image/jxl', 'JPEG XL — Archive Grade (WASM)'],
      ['image/tiff', 'TIFF — Print / Uncompressed (.tiff)'],
      ['image/x-icon', 'Favicon ICO (16 / 32 / 48)'],
      ['application/pdf', 'PDF Document (pdf-lib)'],
      ['zip-layers', 'ZIP — All Layers as PNGs'],
    ];
    mb.innerHTML = `<div class="toolbar" style="justify-content:space-between"><strong>Export &amp; Convert (Pro Codecs)</strong><button type="button" class="api-x-btn" id="peMClose">×</button></div>
      <div class="pro-grid-2">
        <label class="small">Format<select class="select" id="exFmt">${formatOpts.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></label>
        <label class="small">Scale<select class="select" id="exSc"><option value="0.5">0.5×</option><option value="1" selected>1× (${cv.width}×${cv.height})</option><option value="2">2× (${cv.width * 2}×${cv.height * 2})</option></select></label>
      </div>
      <label class="small">Quality (<span id="exQV">88</span>%)<input type="range" id="exQ" min="10" max="100" value="88" style="width:100%"></label>
      <div class="psp-loss-box" id="exLossBox"></div>
      <div class="small muted">EXIF/GPS metadata is stripped on export. Heavy WASM codecs load lazily on first use.</div>
      <div class="toolbar" style="justify-content:flex-end;gap:6px">
        <button type="button" class="btn btn-sm" id="exMClose2">Cancel</button>
        <button type="button" class="btn btn-sm btn-yellow" id="exMGo">Download File</button>
      </div>`;

    const updateWarnings = () => {
      const fmt = q<HTMLSelectElement>('#exFmt').value as ExportFormat;
      const warns = getExportLossWarnings(fmt, layers, adj.contrast !== 0 || adj.exposure !== 0 || adj.saturation !== 0 || activeLut !== null);
      q('#exLossBox').innerHTML = warns.length
        ? warns.map((w) => `<div class="${w.severity === 'warn' ? 'psp-loss-warn' : 'psp-loss-info'}">${w.severity === 'warn' ? '⚠' : 'ℹ'} ${esc(w.message)}</div>`).join('')
        : '<div class="psp-loss-info">✓ No structural data loss detected.</div>';
    };
    updateWarnings();
    q('#exFmt').onchange = updateWarnings;
    q('#exQ').oninput = () => { q('#exQV').textContent = q<HTMLInputElement>('#exQ').value; };
    q('#peMClose').onclick = () => bg.classList.add('hidden');
    q('#exMClose2').onclick = () => bg.classList.add('hidden');

    q('#exMGo').onclick = async () => {
      const btn = q<HTMLButtonElement>('#exMGo');
      btn.disabled = true; btn.textContent = 'Encoding…';
      try {
        const fmt = q<HTMLSelectElement>('#exFmt').value as ExportFormat;
        const sc = Number(q<HTMLSelectElement>('#exSc').value) || 1;
        const qual = (Number(q<HTMLInputElement>('#exQ').value) || 88) / 100;
        const raw = compositeDocument(layers, docW, docH, bgMode);
        const fin = applyGlobalAdjustments(raw, lastComposite, adj, activeLut, wm);

        if (fmt === 'image/vnd.adobe.photoshop') {
          const blob = await exportPsdBlob(layers, docW, docH, fin);
          ctx.downloadBlob(blob, 'ismart-photo-pro.psd');
        } else if (fmt === 'zip-layers' && window.JSZip) {
          const z = new window.JSZip();
          for (let i = 0; i < layers.length; i++) {
            const l = layers[i], lc = document.createElement('canvas'); lc.width = docW; lc.height = docH;
            if (l.canvas) lc.getContext('2d')!.drawImage(l.canvas, l.x, l.y, l.w, l.h);
            const bl = await new Promise<Blob | null>((r) => lc.toBlob(r, 'image/png'));
            if (bl) z.file(`${i + 1}-${l.name.replace(/[^a-z0-9]/gi, '_')}.png`, bl);
          }
          ctx.downloadBlob(await z.generateAsync({ type: 'blob' }), 'photo-layers.zip');
        } else {
          const out = sc === 1 ? fin : await resizeCanvasPica(fin, Math.round(fin.width * sc), Math.round(fin.height * sc));
          if (fmt === 'image/x-icon') ctx.downloadBlob(buildIcoFromCanvas(out), 'ismart-favicon.ico');
          else if (fmt === 'application/pdf' && window.PDFLib) {
            const d = await window.PDFLib.PDFDocument.create();
            const b64 = out.toDataURL('image/jpeg', qual).split(',')[1], bin = atob(b64), arr = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
            const img = await d.embedJpg(arr);
            const p = d.addPage([out.width * 0.75, out.height * 0.75]);
            p.drawImage(img, { x: 0, y: 0, width: p.getWidth(), height: p.getHeight() });
            ctx.downloadBlob(new Blob([new Uint8Array(await d.save())], { type: 'application/pdf' }), 'ismart-photo-export.pdf');
          } else {
            const res = await encodeWithCodec(out, fmt, qual);
            ctx.downloadBlob(res.blob, `ismart-studio-export.${res.ext}`);
          }
        }
        ctx.toast('Export complete!');
        bg.classList.add('hidden');
      } catch (err) {
        ctx.toast(`Export error: ${err instanceof Error ? err.message : String(err)}`);
      } finally {
        btn.disabled = false; btn.textContent = 'Download File';
      }
    };
  };

  // Photoshop-style keyboard shortcuts (scoped safely while mounted)
  const onKeyDown = (e: KeyboardEvent) => {
    if (!document.body.contains(box)) {
      alive = false;
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      return;
    }
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.code === 'Space' && !spacePan) { spacePan = true; cv.style.cursor = 'grab'; }
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); if (e.shiftKey) q('#pspRedo').click(); else q('#pspUndo').click(); return; }
    if ((e.ctrlKey || e.metaKey) && k === 'd') { e.preventDefault(); selection = null; syncSelBar(); drawOverlay(); return; }
    if ((e.ctrlKey || e.metaKey) && k === 'a') { e.preventDefault(); selection = selectAll(docW, docH); syncSelBar(); drawOverlay(); return; }
    if ((e.ctrlKey || e.metaKey) && k === 'j') { e.preventDefault(); const b = box.querySelector('#lyDup') as HTMLButtonElement | null; if (b) b.click(); else { const sl = getLayer(); if (sl) { pushUndo('Duplicate'); const cp = { ...sl, id: uid(), name: `${sl.name} copy`, x: sl.x + 18, y: sl.y + 18 }; layers.push(cp); selId = cp.id; renderAll(); } } return; }
    if ((e.ctrlKey || e.metaKey) && k === 'm') { e.preventDefault(); panelTab = 'color'; renderPanel(); return; }
    if (k === 'delete' || k === 'backspace') { if (selection) { q('#selClear').click(); return; } }
    if (!e.ctrlKey && !e.metaKey && !e.altKey) {
      const map: Record<string, ToolId> = { v: 'move', c: 'crop', m: e.shiftKey ? 'marquee-ellipse' : 'marquee-rect', l: 'lasso', w: 'wand', k: 'sam', p: 'pen', b: 'brush', e: 'eraser', s: 'clone', j: 'heal', o: e.shiftKey ? 'burn' : 'dodge', r: 'sponge', g: e.shiftKey ? 'bucket' : 'gradient', t: 'text', u: 'rect', a: 'arrow', x: 'pixelbox', i: 'dropper' };
      if (map[k]) setTool(map[k]);
    }
  };
  const onKeyUp = (e: KeyboardEvent) => { if (e.code === 'Space') { spacePan = false; cv.style.cursor = tool === 'move' ? 'default' : 'crosshair'; } };
  const onResize = () => {
    if (!document.body.contains(box)) {
      window.removeEventListener('resize', onResize);
      return;
    }
    if (showRulers) drawRulers();
  };
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('resize', onResize);

  // Check IndexedDB autosave recovery banner
  void loadAutosavedDocument().then((rec) => {
    if (!alive || !rec || !rec.layers?.length) return;
    const slot = q('#pspRestoreSlot');
    slot.innerHTML = `<div class="psp-autosave-bar"><span>💾 Recovered draft from <strong>${new Date(rec.savedAt).toLocaleString()}</strong> (${rec.docW}×${rec.docH}, ${rec.layers.length} layers)</span>
      <span class="toolbar" style="gap:5px"><button type="button" class="btn btn-sm btn-yellow" id="pspRestoreGo">Restore</button><button type="button" class="btn btn-sm" id="pspRestoreDrop">Dismiss</button></span></div>`;
    q('#pspRestoreGo').onclick = async () => {
      docW = rec.docW; docH = rec.docH; bgMode = rec.bgMode; adj = cloneAdj(rec.adj); selId = rec.selId;
      layers = await deserializeLayers(rec.layers);
      slot.innerHTML = ''; drawStage(); fitZoom(); renderAll(); ctx.toast('Restored autosaved project');
    };
    q('#pspRestoreDrop').onclick = () => { slot.innerHTML = ''; void clearAutosavedDocument(); };
  });

  if (ctx.droppedFile) void openFileSmart(ctx.droppedFile, true);
  else loadSampleLayers();
}
