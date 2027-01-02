import type { ToolContext } from '../../types/globals';
import {
  formatCliCommand,
  runFfmpegTranscode,
  type TranscodeOptions,
  type VideoOutFormat,
} from './ffmpegEngine';
import './video.css';

type TabId = 'timeline' | 'ffmpeg' | 'recipes';

interface FilterState {
  bright: number;
  contrast: number;
  sat: number;
  gray: boolean;
  sepia: boolean;
  flipH: boolean;
  stamp: boolean;
  watermark: string;
}

interface GifencGlobal {
  GIFEncoder: () => {
    writeFrame: (idx: Uint8Array, w: number, h: number, opts: { palette: number[][]; delay: number }) => void;
    finish: () => void;
    bytes: () => Uint8Array;
  };
  quantize: (data: Uint8ClampedArray, maxColors: number) => number[][];
  applyPalette: (data: Uint8ClampedArray, pal: number[][]) => Uint8Array;
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

const CLI_RECIPES: Array<{ title: string; desc: string; cmd: string }> = [
  {
    title: 'Compress for WhatsApp / Discord (<16 MB)',
    desc: 'H.264 720p CRF 28 with faststart streaming metadata',
    cmd: 'ffmpeg -i input.mp4 -vf "scale=-2:720" -c:v libx264 -crf 28 -preset medium -movflags +faststart -c:a aac -b:a 96k whatsapp.mp4',
  },
  {
    title: 'Burn-In SRT Subtitles',
    desc: 'Hardcode subtitles directly into video frames',
    cmd: 'ffmpeg -i input.mp4 -vf "subtitles=captions.srt" -c:a copy subtitled.mp4',
  },
  {
    title: 'High-Quality Palette GIF (12 fps)',
    desc: '2-pass palettegen/paletteuse for crisp gradients',
    cmd: 'ffmpeg -ss 0 -t 4 -i input.mp4 -vf "fps=12,scale=480:-1:flags=lanczos,split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse" -loop 0 out.gif',
  },
  {
    title: 'Convert MKV / MOV to MP4 (Lossless Remux)',
    desc: 'Instant container swap with zero re-encoding quality loss',
    cmd: 'ffmpeg -i input.mkv -c copy -movflags +faststart output.mp4',
  },
  {
    title: 'Strip All Metadata & GPS Tags',
    desc: 'Privacy scrub container & stream metadata without re-encoding',
    cmd: 'ffmpeg -i input.mp4 -map_metadata -1 -c copy clean.mp4',
  },
];

export function mountVideoStudioPro(box: HTMLElement, ctx: ToolContext): void {
  const esc = ctx.esc || ((s: unknown) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'));

  let tab: TabId = 'timeline';
  let vidFile: File | null = null;
  let hasRealVideo = false;
  let demoPlaying = true;
  let demoTime = 0;
  let demoDur = 4.0;
  let curT = 0;
  let markIn = 0;
  let markOut = 4.0;
  let vidMeta = { w: 960, h: 540, dur: 4.0 };
  let statusMsg = 'Ready · Animated 960×540 demo clip active (open any MP4/WebM/MOV/MKV anytime)';

  let fx: FilterState = {
    bright: 100,
    contrast: 100,
    sat: 100,
    gray: false,
    sepia: false,
    flipH: false,
    stamp: true,
    watermark: '',
  };

  let tcOpts: TranscodeOptions = {
    format: 'mp4',
    trimStart: 0,
    trimEnd: 4,
    height: 720,
    fps: 0,
    crf: 26,
    mute: false,
    speed: 1,
    rotate: 0,
    reverse: false,
  };
  let ffBusy = false;
  let ffPct = 0;
  let ffMsg = '';
  let ffLogs: string[] = [];

  let gifFps = 10;
  let gifW = 420;
  let gifBoom = true;
  let sheetCols = 3;
  let sheetRows = 3;
  let batchCount = 8;

  const vidEl = document.createElement('video');
  vidEl.playsInline = true;
  vidEl.muted = true;
  vidEl.loop = true;
  vidEl.crossOrigin = 'anonymous';
  let timerId: number | null = null;
  let vidObjUrl: string | null = null;

  const setStatus = (msg: string) => {
    statusMsg = msg;
    const el = box.querySelector('#mvpStatus');
    if (el) el.textContent = msg;
  };
  const toast = (msg: string) => {
    ctx.toast?.(msg);
    setStatus(msg);
  };

  const drawDemoAt = (g: CanvasRenderingContext2D, w: number, h: number, t: number) => {
    const hue = (t * 60) % 360;
    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, `hsl(${hue}, 68%, 16%)`);
    bg.addColorStop(1, `hsl(${(hue + 85) % 360}, 72%, 34%)`);
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) {
      const a = t * 1.4 + i * (Math.PI / 3);
      const cx = w / 2 + Math.cos(a) * (w * 0.22);
      const cy = h / 2 + Math.sin(a * 1.3) * (h * 0.19);
      g.fillStyle = `hsla(${(hue + i * 50) % 360}, 92%, 68%, 0.72)`;
      g.beginPath();
      g.arc(cx, cy, (h * 0.08) + Math.sin(t * 3 + i) * (h * 0.025), 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = '#fff';
    g.font = `800 ${Math.round(h * 0.068)}px system-ui, sans-serif`;
    g.textAlign = 'center';
    g.fillText('iSmartUtilityKit Video Studio Pro v5', w / 2, h / 2 - 6);
    g.font = `600 ${Math.round(h * 0.036)}px ui-monospace, monospace`;
    g.fillStyle = '#fde047';
    g.fillText(`Demo Clip · t = ${t.toFixed(2)}s · FFmpeg.wasm Ready`, w / 2, h / 2 + h * 0.065);
    g.textAlign = 'left';
  };

  const renderFrameTo = (target: HTMLCanvasElement, t: number, withOverlays = true) => {
    const w = target.width;
    const h = target.height;
    const g = target.getContext('2d');
    if (!g) return;
    g.save();
    g.filter = `brightness(${fx.bright}%) contrast(${fx.contrast}%) saturate(${fx.sat}%)${fx.gray ? ' grayscale(100%)' : ''}${fx.sepia ? ' sepia(85%)' : ''}`;
    if (fx.flipH) {
      g.translate(w, 0);
      g.scale(-1, 1);
    }
    if (hasRealVideo && vidEl.readyState >= 2) g.drawImage(vidEl, 0, 0, w, h);
    else drawDemoAt(g, w, h, t);
    g.restore();

    if (withOverlays && fx.stamp) {
      g.save();
      g.fillStyle = 'rgba(0,0,0,0.62)';
      g.beginPath();
      g.roundRect(12, h - 34, 96, 22, 5);
      g.fill();
      g.fillStyle = '#fef08a';
      g.font = 'bold 12px ui-monospace, monospace';
      g.fillText(`${t.toFixed(2)}s`, 22, h - 19);
      g.restore();
    }
    if (withOverlays && fx.watermark.trim()) {
      g.save();
      g.fillStyle = 'rgba(255,255,255,0.82)';
      g.shadowColor = 'rgba(0,0,0,0.6)';
      g.shadowBlur = 6;
      g.font = `bold ${Math.max(14, Math.round(h * 0.042))}px system-ui, sans-serif`;
      g.textAlign = 'right';
      g.fillText(fx.watermark.trim(), w - 16, h - 16);
      g.restore();
    }
  };

  const getDur = () => (hasRealVideo ? (vidEl.duration || vidMeta.dur || 4) : demoDur);

  const seekTo = async (t: number) => {
    curT = Math.max(0, Math.min(getDur(), t));
    if (hasRealVideo) {
      await new Promise<void>((res) => {
        const done = () => { vidEl.removeEventListener('seeked', done); res(); };
        vidEl.addEventListener('seeked', done);
        vidEl.currentTime = curT;
        setTimeout(res, 180);
      });
    }
    const cv = box.querySelector('#mvpCv') as HTMLCanvasElement | null;
    if (cv) renderFrameTo(cv, curT);
    const sc = box.querySelector('#mvpScrub') as HTMLInputElement | null;
    if (sc) sc.value = String(curT);
    const tm = box.querySelector('#mvpTime');
    if (tm) tm.textContent = `${curT.toFixed(2)} / ${getDur().toFixed(2)}s`;
  };

  box.innerHTML = `
    <div class="mvp-shell" id="mvpRoot">
      <div class="mvp-topbar">
        <div class="mvp-group">
          <span class="mvp-v5-badge">VIDEO v5</span>
          <label class="btn btn-sm btn-yellow" style="cursor:pointer">
            Open Video
            <input type="file" id="mvpFile" class="sr-only" accept="video/*" />
          </label>
          <button type="button" class="wb-btn" id="mvpDemoBtn">Animated Demo</button>
          <button type="button" class="btn btn-sm btn-dark" id="mvpPlayBtn">❚❚ Pause</button>
          <button type="button" class="wb-btn" id="mvpStepL" title="Back 0.1s">‹</button>
          <button type="button" class="wb-btn" id="mvpStepR" title="Forward 0.1s">›</button>
          <span class="small mono muted" id="mvpTime">0.00 / 4.00s</span>
        </div>
        <div class="mvp-group">
          <button type="button" class="wb-btn" id="mvpInBtn">[ Mark In</button>
          <button type="button" class="wb-btn" id="mvpOutBtn">Mark Out ]</button>
          <span class="mvp-chip active mono" id="mvpTrimLbl">0.0s → 4.0s</span>
        </div>
      </div>
      <div class="mvp-tabs" id="mvpTabs"></div>
      <div class="mvp-body" id="mvpBody"></div>
      <div class="mvp-statusbar">
        <span id="mvpStatus">${esc(statusMsg)}</span>
        <span id="mvpMetaStat">960×540 · demo clip</span>
      </div>
    </div>`;

  const updateTrim = () => {
    tcOpts.trimStart = markIn;
    tcOpts.trimEnd = markOut;
    const lbl = box.querySelector('#mvpTrimLbl');
    if (lbl) lbl.textContent = `${markIn.toFixed(1)}s → ${markOut.toFixed(1)}s`;
  };

  (box.querySelector('#mvpFile') as HTMLInputElement).onchange = (e) => {
    const f = (e.target as HTMLInputElement).files?.[0];
    if (!f) return;
    if (vidObjUrl) URL.revokeObjectURL(vidObjUrl);
    vidFile = f;
    hasRealVideo = true;
    vidObjUrl = URL.createObjectURL(f);
    vidEl.src = vidObjUrl;
    vidEl.onloadedmetadata = () => {
      vidMeta = {
        w: vidEl.videoWidth || 960,
        h: vidEl.videoHeight || 540,
        dur: vidEl.duration || 4,
      };
      markIn = 0;
      markOut = vidMeta.dur;
      updateTrim();
      const mEl = box.querySelector('#mvpMetaStat');
      if (mEl) mEl.textContent = `${vidMeta.w}×${vidMeta.h} · ${vidMeta.dur.toFixed(2)}s · ${(f.size / 1024 / 1024).toFixed(2)} MB`;
      void vidEl.play();
      render();
      toast(`Loaded ${f.name} (${vidMeta.w}×${vidMeta.h})`);
    };
  };

  (box.querySelector('#mvpDemoBtn') as HTMLButtonElement).onclick = () => {
    hasRealVideo = false;
    vidFile = null;
    vidEl.pause();
    vidMeta = { w: 960, h: 540, dur: demoDur };
    markIn = 0;
    markOut = demoDur;
    demoPlaying = true;
    updateTrim();
    (box.querySelector('#mvpPlayBtn') as HTMLButtonElement).textContent = '❚❚ Pause';
    const mEl = box.querySelector('#mvpMetaStat');
    if (mEl) mEl.textContent = '960×540 · demo clip';
    render();
    toast('Switched to built-in animated demo clip');
  };

  (box.querySelector('#mvpPlayBtn') as HTMLButtonElement).onclick = () => {
    const btn = box.querySelector('#mvpPlayBtn') as HTMLButtonElement;
    if (hasRealVideo) {
      if (vidEl.paused) { void vidEl.play(); btn.textContent = '❚❚ Pause'; }
      else { vidEl.pause(); btn.textContent = '▶ Play'; }
    } else {
      demoPlaying = !demoPlaying;
      btn.textContent = demoPlaying ? '❚❚ Pause' : '▶ Play';
    }
  };
  (box.querySelector('#mvpStepL') as HTMLButtonElement).onclick = () => { void seekTo(curT - 0.1); };
  (box.querySelector('#mvpStepR') as HTMLButtonElement).onclick = () => { void seekTo(curT + 0.1); };
  (box.querySelector('#mvpInBtn') as HTMLButtonElement).onclick = () => {
    markIn = curT;
    if (markOut <= markIn) markOut = getDur();
    updateTrim();
    toast(`Mark In set to ${markIn.toFixed(2)}s`);
  };
  (box.querySelector('#mvpOutBtn') as HTMLButtonElement).onclick = () => {
    markOut = Math.max(markIn + 0.2, Math.min(getDur(), curT));
    updateTrim();
    toast(`Mark Out set to ${markOut.toFixed(2)}s`);
  };

  const renderTabs = () => {
    const defs: Array<[TabId, string]> = [
      ['timeline', '🎬 Timeline, Filters & GIF'],
      ['ffmpeg', '⚡ FFmpeg.wasm Transcoder'],
      ['recipes', '📋 Info & CLI Recipes'],
    ];
    const el = box.querySelector('#mvpTabs')!;
    el.innerHTML = defs.map(([id, l]) => `<button type="button" class="mvp-tab${tab === id ? ' active' : ''}" data-t="${id}">${l}</button>`).join('');
    el.querySelectorAll<HTMLButtonElement>('[data-t]').forEach((b) => {
      b.onclick = () => { tab = b.dataset.t as TabId; render(); };
    });
  };

  const renderTimeline = () => {
    const body = box.querySelector('#mvpBody')!;
    body.innerHTML = `
      <div class="mvp-work">
        <div class="mvp-stage">
          <canvas id="mvpCv" class="mvp-canvas" width="${Math.min(960, vidMeta.w)}" height="${Math.round(Math.min(960, vidMeta.w) * (vidMeta.h / Math.max(1, vidMeta.w)))}"></canvas>
          <div class="mvp-scrubber">
            <input type="range" id="mvpScrub" min="0" max="${getDur()}" step="0.04" value="${curT}" style="width:100%;accent-color:#f97316" />
            <div class="mvp-group" style="justify-content:space-between">
              <div class="mvp-group" style="gap:8px">
                <label class="small">Bright <input type="range" id="mvpBr" min="40" max="180" value="${fx.bright}" style="width:68px;vertical-align:middle" /></label>
                <label class="small">Contrast <input type="range" id="mvpCt" min="40" max="180" value="${fx.contrast}" style="width:68px;vertical-align:middle" /></label>
                <label class="small">Sat <input type="range" id="mvpSa" min="0" max="200" value="${fx.sat}" style="width:68px;vertical-align:middle" /></label>
                <label class="small"><input type="checkbox" id="mvpGray"${fx.gray ? ' checked' : ''}/> Gray</label>
                <label class="small"><input type="checkbox" id="mvpSep"${fx.sepia ? ' checked' : ''}/> Sepia</label>
                <label class="small"><input type="checkbox" id="mvpFlip"${fx.flipH ? ' checked' : ''}/> Flip</label>
                <label class="small"><input type="checkbox" id="mvpStamp"${fx.stamp ? ' checked' : ''}/> TC</label>
              </div>
              <button type="button" class="mvp-chip" id="mvpRstFx">Reset</button>
            </div>
            <input class="input" id="mvpWm" value="${esc(fx.watermark)}" placeholder="Optional bottom-right watermark text…" style="padding:4px 8px;font-size:11.5px;background:rgba(15,23,42,0.8);color:#fff;border-color:rgba(255,255,255,0.18)" />
          </div>
        </div>
        <aside class="mvp-panel">
          <div class="mvp-sec">
            <strong class="small">1. Capture Current Frame</strong>
            <div class="mvp-grid-3">
              <button type="button" class="btn btn-sm btn-yellow" id="mvpPng">PNG</button>
              <button type="button" class="wb-btn" id="mvpJpg">JPG</button>
              <button type="button" class="wb-btn" id="mvpWebp">WebP</button>
            </div>
          </div>
          <div class="mvp-sec">
            <strong class="small">2. Storyboard Contact Sheet</strong>
            <div class="mvp-grid-2">
              <label class="small muted">Cols <input type="number" class="input" id="mvpCsC" min="2" max="6" value="${sheetCols}" style="padding:3px 6px" /></label>
              <label class="small muted">Rows <input type="number" class="input" id="mvpCsR" min="2" max="6" value="${sheetRows}" style="padding:3px 6px" /></label>
            </div>
            <button type="button" class="btn btn-sm btn-dark" id="mvpSheetBtn">Generate Contact Sheet</button>
          </div>
          <div class="mvp-sec">
            <strong class="small">3. Animated GIF89a (gifenc)</strong>
            <div class="mvp-grid-2">
              <label class="small muted">FPS <input type="number" class="input" id="mvpGifFps" min="3" max="20" value="${gifFps}" style="padding:3px 6px" /></label>
              <label class="small muted">Width <input type="number" class="input" id="mvpGifW" min="160" max="760" value="${gifW}" style="padding:3px 6px" /></label>
            </div>
            <label class="small"><input type="checkbox" id="mvpBoom"${gifBoom ? ' checked' : ''}/> Boomerang (fwd + rev)</label>
            <button type="button" class="btn btn-sm btn-yellow" id="mvpGifBtn">Build &amp; Download GIF</button>
          </div>
          <div class="mvp-sec">
            <strong class="small">4. Batch Frames → ZIP &amp; Record WebM</strong>
            <div class="mvp-group">
              <input type="number" class="input" id="mvpBfN" min="2" max="40" value="${batchCount}" style="width:62px;padding:3px 6px" />
              <button type="button" class="wb-btn" id="mvpZipBtn" style="flex:1">Extract ZIP</button>
            </div>
            <button type="button" class="wb-btn" id="mvpWebmBtn">● Record 2s Filtered WebM</button>
            <button type="button" class="wb-btn" id="mvpAudBtn">Extract Audio → WAV</button>
          </div>
        </aside>
      </div>`;

    const cv = body.querySelector('#mvpCv') as HTMLCanvasElement;
    renderFrameTo(cv, curT);

    (body.querySelector('#mvpScrub') as HTMLInputElement).oninput = (e) => {
      void seekTo(Number((e.target as HTMLInputElement).value));
    };
    const syncFx = () => {
      fx.bright = Number((body.querySelector('#mvpBr') as HTMLInputElement).value);
      fx.contrast = Number((body.querySelector('#mvpCt') as HTMLInputElement).value);
      fx.sat = Number((body.querySelector('#mvpSa') as HTMLInputElement).value);
      fx.gray = (body.querySelector('#mvpGray') as HTMLInputElement).checked;
      fx.sepia = (body.querySelector('#mvpSep') as HTMLInputElement).checked;
      fx.flipH = (body.querySelector('#mvpFlip') as HTMLInputElement).checked;
      fx.stamp = (body.querySelector('#mvpStamp') as HTMLInputElement).checked;
      fx.watermark = (body.querySelector('#mvpWm') as HTMLInputElement).value;
      renderFrameTo(cv, curT);
    };
    ['#mvpBr', '#mvpCt', '#mvpSa', '#mvpGray', '#mvpSep', '#mvpFlip', '#mvpStamp', '#mvpWm'].forEach((sel) => {
      (body.querySelector(sel) as HTMLElement).oninput = syncFx;
    });
    (body.querySelector('#mvpRstFx') as HTMLButtonElement).onclick = () => {
      fx = { bright: 100, contrast: 100, sat: 100, gray: false, sepia: false, flipH: false, stamp: true, watermark: '' };
      renderTimeline();
    };

    const cap = (mime: string, ext: string) => {
      renderFrameTo(cv, curT);
      cv.toBlob((b) => { if (b) { downloadBlob(b, `frame-${curT.toFixed(2)}s.${ext}`); toast(`Captured ${ext.toUpperCase()} frame`); } }, mime, 0.92);
    };
    (body.querySelector('#mvpPng') as HTMLButtonElement).onclick = () => cap('image/png', 'png');
    (body.querySelector('#mvpJpg') as HTMLButtonElement).onclick = () => cap('image/jpeg', 'jpg');
    (body.querySelector('#mvpWebp') as HTMLButtonElement).onclick = () => cap('image/webp', 'webp');

    (body.querySelector('#mvpSheetBtn') as HTMLButtonElement).onclick = async () => {
      sheetCols = Math.max(2, Math.min(6, Number((body.querySelector('#mvpCsC') as HTMLInputElement).value) || 3));
      sheetRows = Math.max(2, Math.min(6, Number((body.querySelector('#mvpCsR') as HTMLInputElement).value) || 3));
      const total = sheetCols * sheetRows;
      const tw = 320;
      const th = Math.round(tw * (cv.height / Math.max(1, cv.width)));
      const pad = 8;
      const sheet = document.createElement('canvas');
      sheet.width = sheetCols * tw + (sheetCols + 1) * pad;
      sheet.height = sheetRows * th + (sheetRows + 1) * pad + 34;
      const sg = sheet.getContext('2d')!;
      sg.fillStyle = '#0f172a';
      sg.fillRect(0, 0, sheet.width, sheet.height);
      sg.fillStyle = '#f8fafc';
      sg.font = 'bold 14px system-ui';
      sg.fillText(`Storyboard Contact Sheet (${sheetCols}×${sheetRows}) · ${markIn.toFixed(1)}s → ${markOut.toFixed(1)}s`, pad, 22);
      const tmp = document.createElement('canvas');
      tmp.width = tw; tmp.height = th;
      for (let i = 0; i < total; i++) {
        const t = markIn + (i / Math.max(1, total - 1)) * Math.max(0.2, markOut - markIn);
        await seekTo(t);
        renderFrameTo(tmp, t, true);
        sg.drawImage(tmp, pad + (i % sheetCols) * (tw + pad), 34 + pad + Math.floor(i / sheetCols) * (th + pad));
      }
      sheet.toBlob((b) => { if (b) { downloadBlob(b, 'storyboard-contact-sheet.png'); toast(`Generated ${sheetCols}×${sheetRows} contact sheet`); } });
    };

    (body.querySelector('#mvpGifBtn') as HTMLButtonElement).onclick = async () => {
      const gifenc = (window as unknown as { gifenc?: GifencGlobal }).gifenc;
      if (!gifenc) { toast('gifenc library not loaded'); return; }
      gifFps = Math.max(3, Math.min(20, Number((body.querySelector('#mvpGifFps') as HTMLInputElement).value) || 10));
      gifW = Math.max(160, Math.min(760, Number((body.querySelector('#mvpGifW') as HTMLInputElement).value) || 420));
      gifBoom = (body.querySelector('#mvpBoom') as HTMLInputElement).checked;
      const h = Math.round(gifW * (cv.height / Math.max(1, cv.width)));
      const step = 1 / gifFps;
      const times: number[] = [];
      for (let t = markIn; t <= markOut; t += step) times.push(t);
      if (gifBoom && times.length > 2) times.push(...times.slice(1, -1).reverse());
      const fc = document.createElement('canvas');
      fc.width = gifW; fc.height = h;
      const fCtx = fc.getContext('2d')!;
      const gif = gifenc.GIFEncoder();
      setStatus(`Encoding ${times.length} GIF89a frames…`);
      for (const t of times) {
        await seekTo(t);
        renderFrameTo(fc, t, false);
        const data = fCtx.getImageData(0, 0, gifW, h).data;
        const pal = gifenc.quantize(data, 128);
        const idx = gifenc.applyPalette(data, pal);
        gif.writeFrame(idx, gifW, h, { palette: pal, delay: Math.round(1000 / gifFps) });
      }
      gif.finish();
      const bytes = gif.bytes();
      downloadBlob(new Blob([bytes.buffer as ArrayBuffer], { type: 'image/gif' }), 'studio-export.gif');
      toast(`Exported GIF (${times.length} frames, ${(bytes.byteLength / 1024).toFixed(1)} KB)`);
    };

    (body.querySelector('#mvpZipBtn') as HTMLButtonElement).onclick = async () => {
      if (!window.JSZip) { toast('JSZip unavailable'); return; }
      batchCount = Math.max(2, Math.min(40, Number((body.querySelector('#mvpBfN') as HTMLInputElement).value) || 8));
      const zip = new window.JSZip();
      for (let i = 0; i < batchCount; i++) {
        const t = markIn + (i / Math.max(1, batchCount - 1)) * Math.max(0.2, markOut - markIn);
        await seekTo(t);
        renderFrameTo(cv, t);
        const bl = await new Promise<Blob | null>((r) => cv.toBlob(r, 'image/png'));
        if (bl) zip.file(`frame-${String(i + 1).padStart(3, '0')}.png`, bl);
      }
      downloadBlob(await zip.generateAsync({ type: 'blob' }), `video-frames-${batchCount}.zip`);
      toast(`Exported ${batchCount} PNG frames as ZIP`);
    };

    (body.querySelector('#mvpWebmBtn') as HTMLButtonElement).onclick = () => {
      if (typeof MediaRecorder === 'undefined' || !cv.captureStream) {
        toast('Canvas MediaRecorder WebM capture unavailable here.');
        return;
      }
      const stream = cv.captureStream(30);
      const chunks: BlobPart[] = [];
      const mr = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm' });
      mr.ondataavailable = (ev) => { if (ev.data.size > 0) chunks.push(ev.data); };
      mr.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        downloadBlob(blob, 'filtered-clip.webm');
        toast(`Recorded filtered WebM (${(blob.size / 1024).toFixed(1)} KB)`);
      };
      mr.start();
      setStatus('Recording 2s filtered canvas stream to WebM…');
      setTimeout(() => mr.stop(), 2000);
    };

    (body.querySelector('#mvpAudBtn') as HTMLButtonElement).onclick = async () => {
      if (!vidFile) { toast('Open a real video file with audio first.'); return; }
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ac = new AudioCtx();
        const ab = await ac.decodeAudioData(await vidFile.arrayBuffer());
        await ac.close();
        const ch = Math.min(2, ab.numberOfChannels);
        const len = ab.length;
        const sr = ab.sampleRate;
        const out = new ArrayBuffer(44 + len * ch * 2);
        const dv = new DataView(out);
        const wr = (o: number, s: string) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
        wr(0, 'RIFF'); dv.setUint32(4, 36 + len * ch * 2, true); wr(8, 'WAVE'); wr(12, 'fmt ');
        dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, ch, true);
        dv.setUint32(24, sr, true); dv.setUint32(28, sr * ch * 2, true);
        dv.setUint16(32, ch * 2, true); dv.setUint16(34, 16, true);
        wr(36, 'data'); dv.setUint32(40, len * ch * 2, true);
        let pos = 44;
        for (let i = 0; i < len; i++) {
          for (let c = 0; c < ch; c++) {
            const v = Math.max(-1, Math.min(1, ab.getChannelData(c)[i]));
            dv.setInt16(pos, v < 0 ? v * 0x8000 : v * 0x7fff, true);
            pos += 2;
          }
        }
        downloadBlob(new Blob([out], { type: 'audio/wav' }), vidFile.name.replace(/\.[^.]+$/, '') + '.wav');
        toast('Extracted video audio track to 16-bit WAV');
      } catch (err) {
        toast(`No decodable audio track: ${err instanceof Error ? err.message : String(err)}`);
      }
    };
  };

  const renderFfmpeg = () => {
    const body = box.querySelector('#mvpBody')!;
    const inName = vidFile?.name || 'input.mp4';
    const outName = `output.${tcOpts.format}`;
    const cli = formatCliCommand(inName, outName, tcOpts);

    body.innerHTML = `
      <div class="mvp-card">
        <strong>FFmpeg.wasm Transcoder (Single-Thread · No COOP/COEP Required)</strong>
        <p class="small muted" style="margin:0">Lazily loads <code>@ffmpeg/core@0.12.10</code> (~31 MB, cached in browser) from jsDelivr when you click <strong>Run Transcode</strong>. Transcoding runs 100% locally inside your browser tab.</p>
        <div class="mvp-group">
          <label class="small muted">Format
            <select class="select" id="ffFmt" style="width:auto">
              ${(['mp4', 'webm', 'mov', 'mkv', 'gif', 'mp3', 'wav'] as VideoOutFormat[]).map((f) => `<option value="${f}"${tcOpts.format === f ? ' selected' : ''}>${f.toUpperCase()}</option>`).join('')}
            </select>
          </label>
          <label class="small muted">Height
            <select class="select" id="ffH" style="width:auto">
              <option value="0"${tcOpts.height === 0 ? ' selected' : ''}>Original</option>
              <option value="1080"${tcOpts.height === 1080 ? ' selected' : ''}>1080p</option>
              <option value="720"${tcOpts.height === 720 ? ' selected' : ''}>720p</option>
              <option value="480"${tcOpts.height === 480 ? ' selected' : ''}>480p</option>
              <option value="360"${tcOpts.height === 360 ? ' selected' : ''}>360p</option>
            </select>
          </label>
          <label class="small muted">FPS
            <select class="select" id="ffFps" style="width:auto">
              <option value="0"${tcOpts.fps === 0 ? ' selected' : ''}>Original</option>
              <option value="60"${tcOpts.fps === 60 ? ' selected' : ''}>60</option>
              <option value="30"${tcOpts.fps === 30 ? ' selected' : ''}>30</option>
              <option value="24"${tcOpts.fps === 24 ? ' selected' : ''}>24</option>
              <option value="15"${tcOpts.fps === 15 ? ' selected' : ''}>15</option>
            </select>
          </label>
          <label class="small muted">CRF <input type="number" class="input" id="ffCrf" min="16" max="38" value="${tcOpts.crf}" style="width:58px;padding:3px 6px" /></label>
          <label class="small muted">Speed
            <select class="select" id="ffSpd" style="width:auto">
              ${[0.5, 0.75, 1, 1.25, 1.5, 2].map((s) => `<option value="${s}"${tcOpts.speed === s ? ' selected' : ''}>${s}×</option>`).join('')}
            </select>
          </label>
          <label class="small muted">Rotate
            <select class="select" id="ffRot" style="width:auto">
              ${[0, 90, 180, 270].map((d) => `<option value="${d}"${tcOpts.rotate === d ? ' selected' : ''}>${d}°</option>`).join('')}
            </select>
          </label>
          <label class="small"><input type="checkbox" id="ffMute"${tcOpts.mute ? ' checked' : ''}/> Mute</label>
          <label class="small"><input type="checkbox" id="ffRev"${tcOpts.reverse ? ' checked' : ''}/> Reverse</label>
        </div>
        <div class="small muted">Trim window from timeline: <strong>${tcOpts.trimStart.toFixed(2)}s → ${tcOpts.trimEnd.toFixed(2)}s</strong></div>
      </div>

      <div class="mvp-card">
        <div class="mvp-group" style="justify-content:space-between">
          <strong class="small">LIVE GENERATED FFMPEG CLI COMMAND</strong>
          <div class="mvp-group">
            <button type="button" class="wb-btn" id="ffCopyCli">Copy CLI</button>
            <button type="button" class="btn btn-sm btn-dark" id="ffRunBtn"${ffBusy ? ' disabled' : ''}>${ffBusy ? 'Encoding…' : `⚡ Run Transcode → .${tcOpts.format}`}</button>
          </div>
        </div>
        <textarea class="mvp-code" id="ffCliOut" style="min-height:66px" readonly>${esc(cli)}</textarea>
        ${ffBusy || ffMsg ? `<div class="mvp-progress"><div class="mvp-progress-fill" style="width:${ffPct}%"></div></div><div class="small mono" style="color:#ea580c">${esc(ffMsg)}</div>` : ''}
        <textarea class="mvp-code" id="ffLogOut" readonly placeholder="FFmpeg WASM console logs appear here…">${esc(ffLogs.slice(-40).join('\n'))}</textarea>
      </div>`;

    const refreshCli = () => {
      (body.querySelector('#ffCliOut') as HTMLTextAreaElement).value = formatCliCommand(inName, `output.${tcOpts.format}`, tcOpts);
    };
    (body.querySelector('#ffFmt') as HTMLSelectElement).onchange = (e) => { tcOpts.format = (e.target as HTMLSelectElement).value as VideoOutFormat; renderFfmpeg(); };
    (body.querySelector('#ffH') as HTMLSelectElement).onchange = (e) => { tcOpts.height = Number((e.target as HTMLSelectElement).value) as TranscodeOptions['height']; refreshCli(); };
    (body.querySelector('#ffFps') as HTMLSelectElement).onchange = (e) => { tcOpts.fps = Number((e.target as HTMLSelectElement).value) as TranscodeOptions['fps']; refreshCli(); };
    (body.querySelector('#ffCrf') as HTMLInputElement).oninput = (e) => { tcOpts.crf = Number((e.target as HTMLInputElement).value) || 26; refreshCli(); };
    (body.querySelector('#ffSpd') as HTMLSelectElement).onchange = (e) => { tcOpts.speed = Number((e.target as HTMLSelectElement).value) || 1; refreshCli(); };
    (body.querySelector('#ffRot') as HTMLSelectElement).onchange = (e) => { tcOpts.rotate = Number((e.target as HTMLSelectElement).value) as TranscodeOptions['rotate']; refreshCli(); };
    (body.querySelector('#ffMute') as HTMLInputElement).onchange = (e) => { tcOpts.mute = (e.target as HTMLInputElement).checked; refreshCli(); };
    (body.querySelector('#ffRev') as HTMLInputElement).onchange = (e) => { tcOpts.reverse = (e.target as HTMLInputElement).checked; refreshCli(); };
    (body.querySelector('#ffCopyCli') as HTMLButtonElement).onclick = async () => {
      try { await navigator.clipboard.writeText(cli); toast('Copied FFmpeg CLI command'); }
      catch { toast('Clipboard unavailable'); }
    };
    (body.querySelector('#ffRunBtn') as HTMLButtonElement).onclick = async () => {
      if (!vidFile) { toast('Open a real local video file first before running FFmpeg.wasm transcode.'); return; }
      ffBusy = true; ffPct = 2; ffMsg = 'Preparing FFmpeg.wasm…'; ffLogs = [];
      renderFfmpeg();
      try {
        const bytes = new Uint8Array(await vidFile.arrayBuffer());
        const ext = vidFile.name.split('.').pop()?.toLowerCase() || 'mp4';
        const res = await runFfmpegTranscode(
          bytes,
          ext,
          tcOpts,
          (pct, msg) => {
            ffPct = pct; ffMsg = msg;
            const fill = box.querySelector('.mvp-progress-fill') as HTMLElement | null;
            if (fill) fill.style.width = `${pct}%`;
            setStatus(msg);
          },
          (line) => {
            ffLogs.push(line);
            const logEl = box.querySelector('#ffLogOut') as HTMLTextAreaElement | null;
            if (logEl) { logEl.value = ffLogs.slice(-40).join('\n'); logEl.scrollTop = logEl.scrollHeight; }
          },
        );
        downloadBlob(new Blob([res.bytes.buffer as ArrayBuffer], { type: res.mime }), `${vidFile.name.replace(/\.[^.]+$/, '')}.${res.ext}`);
        ffPct = 100; ffMsg = `Done! Exported ${(res.bytes.byteLength / 1024).toFixed(1)} KB .${res.ext}`;
        toast(ffMsg);
      } catch (err) {
        ffMsg = `Transcode failed: ${err instanceof Error ? err.message : String(err)}`;
        toast(ffMsg);
      } finally {
        ffBusy = false;
        renderFfmpeg();
      }
    };
  };

  const renderRecipes = () => {
    const body = box.querySelector('#mvpBody')!;
    body.innerHTML = `
      <div class="mvp-card">
        <strong>Active Media Info</strong>
        <div class="small mono">
          Source: <strong>${esc(vidFile ? vidFile.name : 'Built-in Animated Demo Clip')}</strong> ·
          Resolution: <strong>${vidMeta.w}×${vidMeta.h}</strong> ·
          Duration: <strong>${getDur().toFixed(2)}s</strong> ·
          Aspect: <strong>${(vidMeta.w / Math.max(1, vidMeta.h)).toFixed(2)}:1</strong>
          ${vidFile ? ` · Size: <strong>${(vidFile.size / 1024 / 1024).toFixed(2)} MB</strong> · Type: <strong>${esc(vidFile.type || 'unknown')}</strong>` : ''}
        </div>
      </div>
      ${CLI_RECIPES.map((r, i) => `
        <div class="mvp-card">
          <div class="mvp-group" style="justify-content:space-between">
            <div><strong>${esc(r.title)}</strong> <span class="small muted">— ${esc(r.desc)}</span></div>
            <button type="button" class="mvp-chip" data-cp="${i}">Copy</button>
          </div>
          <pre class="mvp-code" style="min-height:auto;margin:0;white-space:pre-wrap">${esc(r.cmd)}</pre>
        </div>`).join('')}`;

    body.querySelectorAll<HTMLButtonElement>('[data-cp]').forEach((b) => {
      b.onclick = async () => {
        const cmd = CLI_RECIPES[Number(b.dataset.cp)].cmd;
        try { await navigator.clipboard.writeText(cmd); toast('Copied FFmpeg recipe'); }
        catch { toast('Clipboard unavailable'); }
      };
    });
  };

  const render = () => {
    renderTabs();
    if (tab === 'timeline') renderTimeline();
    else if (tab === 'ffmpeg') renderFfmpeg();
    else renderRecipes();
  };

  timerId = window.setInterval(() => {
    if (!box.isConnected) {
      if (timerId !== null) clearInterval(timerId);
      if (vidObjUrl) URL.revokeObjectURL(vidObjUrl);
      return;
    }
    if (tab !== 'timeline') return;
    const cv = box.querySelector('#mvpCv') as HTMLCanvasElement | null;
    if (!cv) return;
    if (hasRealVideo) {
      if (!vidEl.paused) {
        curT = vidEl.currentTime;
        const sc = box.querySelector('#mvpScrub') as HTMLInputElement | null;
        if (sc) sc.value = String(curT);
        const tm = box.querySelector('#mvpTime');
        if (tm) tm.textContent = `${curT.toFixed(2)} / ${getDur().toFixed(2)}s`;
      }
      renderFrameTo(cv, curT);
    } else if (demoPlaying) {
      demoTime = (demoTime + 0.04) % demoDur;
      curT = demoTime;
      const sc = box.querySelector('#mvpScrub') as HTMLInputElement | null;
      if (sc) sc.value = String(curT);
      const tm = box.querySelector('#mvpTime');
      if (tm) tm.textContent = `${curT.toFixed(2)} / ${demoDur.toFixed(2)}s`;
      renderFrameTo(cv, curT);
    }
  }, 40);

  render();
}
