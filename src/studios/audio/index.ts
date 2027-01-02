import type { ToolContext } from '../../types/globals';
import './audio.css';
import {
  analyzeAudio,
  cloneBuffer,
  createAudioContext,
  defaultFx,
  editSelection,
  encodeMp3,
  encodeWav,
  EQ_FREQS,
  EQ_PRESETS,
  generateSampleBuffer,
  renderFxChain,
  type FxSettings,
} from './dsp';
import { chunksToSrt, chunksToVtt, transcribeWithWhisper, type TranscriptResult } from './whisper';

type TabId = 'wave' | 'fx' | 'spec' | 'whisper' | 'export';

function fmtTime(sec: number): string {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem < 10 ? '0' : ''}${rem.toFixed(2)}`;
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

export function mountAudioStudioPro(box: HTMLElement, ctx: ToolContext): void {
  const esc = ctx.esc || ((s: unknown) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'));

  const ac = createAudioContext();
  let buffer: AudioBuffer = generateSampleBuffer(ac, 'beat');
  let trackName = 'sample-beat-120bpm';
  let undoStack: AudioBuffer[] = [];
  let tab: TabId = 'wave';
  let selStart = 0;
  let selEnd = 0;
  let fx: FxSettings = defaultFx();
  let statusMsg = 'Ready · Loaded 4.00s 120 BPM sample beat (import audio/video or edit directly)';

  // Playback state
  let playingSrc: AudioBufferSourceNode | null = null;
  let analyser: AnalyserNode | null = null;
  let playStartedAt = 0;
  let playOffset = 0;
  let rafId = 0;
  let isPlaying = false;

  // Whisper state
  let whisperModel = 'onnx-community/whisper-tiny.en';
  let whisperBusy = false;
  let whisperProgress = '';
  let transcript: TranscriptResult | null = null;

  // Export state
  let expFmt: 'mp3' | 'wav16' | 'wav24' = 'mp3';
  let expBitrate: 128 | 192 | 256 | 320 = 192;
  let expSr = 0;
  let expMono = false;
  let gainInput = 3;

  // Recording state
  let mediaRec: MediaRecorder | null = null;
  let recChunks: BlobPart[] = [];

  const setStatus = (msg: string) => {
    statusMsg = msg;
    const el = box.querySelector('#aupStatus');
    if (el) el.textContent = msg;
  };
  const toast = (msg: string) => {
    ctx.toast?.(msg);
    setStatus(msg);
  };
  const pushUndo = () => {
    undoStack.push(cloneBuffer(ac, buffer));
    if (undoStack.length > 16) undoStack.shift();
  };

  const stopPlayback = () => {
    if (playingSrc) {
      try { playingSrc.stop(); } catch { /* ignore */ }
      try { playingSrc.disconnect(); } catch { /* ignore */ }
      playingSrc = null;
    }
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    isPlaying = false;
    const pBtn = box.querySelector('#aupPlayBtn');
    if (pBtn) pBtn.textContent = '▶ Play';
  };

  const startPlayback = async (fromSec = 0) => {
    stopPlayback();
    if (ac.state === 'suspended') {
      try { await ac.resume(); } catch { /* ignore */ }
    }
    const startOff = Math.max(0, Math.min(buffer.duration - 0.01, fromSec));
    const endOff = selEnd > selStart + 0.02 && fromSec >= selStart && fromSec < selEnd ? selEnd : buffer.duration;
    const src = ac.createBufferSource();
    src.buffer = buffer;
    analyser = ac.createAnalyser();
    analyser.fftSize = 1024;
    src.connect(analyser);
    analyser.connect(ac.destination);
    playingSrc = src;
    playOffset = startOff;
    playStartedAt = ac.currentTime;
    isPlaying = true;
    const pBtn = box.querySelector('#aupPlayBtn');
    if (pBtn) pBtn.textContent = '■ Stop';

    src.onended = () => {
      if (playingSrc === src) stopPlayback();
    };
    src.start(0, startOff, Math.max(0.01, endOff - startOff));
    const tick = () => {
      if (!isPlaying) return;
      const cur = playOffset + (ac.currentTime - playStartedAt);
      if (tab === 'wave') drawWaveform(cur);
      if (tab === 'spec') drawLiveSpectrum();
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
  };

  const drawWaveform = (playheadSec = -1) => {
    const cvs = box.querySelector('#aupWaveCvs') as HTMLCanvasElement | null;
    if (!cvs) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = cvs.getBoundingClientRect();
    const w = Math.max(300, Math.floor(rect.width || 900));
    const h = Math.max(120, Math.floor(rect.height || 196));
    if (cvs.width !== w * dpr || cvs.height !== h * dpr) {
      cvs.width = w * dpr;
      cvs.height = h * dpr;
    }
    const c = cvs.getContext('2d');
    if (!c) return;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = '#0b1220';
    c.fillRect(0, 0, w, h);

    // Grid
    c.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(0, h / 2);
    c.lineTo(w, h / 2);
    c.stroke();
    const secs = Math.max(1, Math.ceil(buffer.duration));
    const stepSec = secs > 20 ? 5 : secs > 8 ? 2 : 1;
    c.fillStyle = '#64748b';
    c.font = '10px ui-monospace, monospace';
    for (let s = 0; s <= buffer.duration; s += stepSec) {
      const x = (s / buffer.duration) * w;
      c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke();
      c.fillText(`${s}s`, x + 3, 12);
    }

    // Selection shading
    if (selEnd > selStart + 0.01) {
      const x0 = (selStart / buffer.duration) * w;
      const x1 = (selEnd / buffer.duration) * w;
      c.fillStyle = 'rgba(16, 185, 129, 0.22)';
      c.fillRect(x0, 0, x1 - x0, h);
      c.strokeStyle = '#10b981';
      c.lineWidth = 1.5;
      c.strokeRect(x0, 0, x1 - x0, h);
    }

    // Peaks
    const data = buffer.getChannelData(0);
    const step = Math.max(1, Math.floor(data.length / w));
    const mid = h / 2;
    c.strokeStyle = '#38bdf8';
    c.lineWidth = 1;
    c.beginPath();
    for (let x = 0; x < w; x++) {
      let min = 1;
      let max = -1;
      const start = Math.floor((x / w) * data.length);
      for (let i = 0; i < step; i++) {
        const v = data[start + i] ?? 0;
        if (v < min) min = v;
        if (v > max) max = v;
      }
      c.moveTo(x, mid + min * mid * 0.9);
      c.lineTo(x, mid + max * mid * 0.9);
    }
    c.stroke();

    if (playheadSec >= 0 && playheadSec <= buffer.duration) {
      const px = (playheadSec / buffer.duration) * w;
      c.strokeStyle = '#f97316';
      c.lineWidth = 2;
      c.beginPath(); c.moveTo(px, 0); c.lineTo(px, h); c.stroke();
    }
  };

  const drawLiveSpectrum = () => {
    const cvs = box.querySelector('#aupSpecCvs') as HTMLCanvasElement | null;
    if (!cvs || !analyser) return;
    const c = cvs.getContext('2d');
    if (!c) return;
    const bins = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteFrequencyData(bins);
    const w = cvs.width;
    const h = cvs.height;
    c.fillStyle = '#0b1220';
    c.fillRect(0, 0, w, h);
    const barW = w / 64;
    for (let i = 0; i < 64; i++) {
      const val = bins[i * 4] / 255;
      const bh = val * (h - 10);
      c.fillStyle = `hsl(${170 + i * 2.2}, 85%, ${45 + val * 20}%)`;
      c.fillRect(i * barW + 1, h - bh, Math.max(2, barW - 2), bh);
    }
  };

  const drawStaticSpectrumPlaceholder = () => {
    const cvs = box.querySelector('#aupSpecCvs') as HTMLCanvasElement | null;
    if (!cvs) return;
    const c = cvs.getContext('2d');
    if (!c) return;
    const w = cvs.width;
    const h = cvs.height;
    c.fillStyle = '#0b1220';
    c.fillRect(0, 0, w, h);
    // Draw static waveform energy envelope across 64 slices so view looks informative before pressing Play
    const d = buffer.getChannelData(0);
    const slice = Math.max(1, Math.floor(d.length / 64));
    const barW = w / 64;
    for (let i = 0; i < 64; i++) {
      let sum = 0;
      const off = i * slice;
      for (let j = 0; j < slice; j += Math.max(1, Math.floor(slice / 200))) sum += Math.abs(d[off + j] ?? 0);
      const norm = Math.min(1, (sum / Math.min(slice, 200)) * 2.6);
      const bh = Math.max(3, norm * (h - 18));
      c.fillStyle = '#0ea5e9';
      c.fillRect(i * barW + 1, h - bh, Math.max(2, barW - 2), bh);
    }
    c.fillStyle = '#94a3b8';
    c.font = '11px ui-monospace, monospace';
    c.fillText('Press ▶ Play for live real-time FFT spectrum (showing amplitude envelope)', 10, 18);
  };

  box.innerHTML = `
    <div class="aup-shell" id="aupRoot">
      <div class="aup-topbar">
        <div class="aup-group">
          <span class="aup-v5-badge">AUDIO v5</span>
          <label class="btn btn-sm btn-yellow" style="cursor:pointer">
            Import Audio / Video
            <input type="file" id="aupFile" class="sr-only" accept="audio/*,video/*" />
          </label>
          <select class="select" id="aupSample" style="width:auto;padding:4px 8px;font-size:12px">
            <option value="">Generate Sample…</option>
            <option value="beat">Beat 120 BPM (4s)</option>
            <option value="chord">Warm C-Maj Stereo Chord (3s)</option>
            <option value="sweep">Frequency Sweep (3s)</option>
            <option value="noise">Pink Noise (3s)</option>
          </select>
          <button type="button" class="wb-btn" id="aupRecBtn">● Record Mic</button>
        </div>
        <div class="aup-group">
          <button type="button" class="btn btn-sm btn-dark" id="aupPlayBtn">▶ Play</button>
          <button type="button" class="wb-btn" id="aupUndoBtn">↩ Undo</button>
          <span class="small mono muted" id="aupMeta"></span>
        </div>
      </div>
      <div class="aup-tabs" id="aupTabs"></div>
      <div class="aup-body" id="aupBody"></div>
      <div class="aup-statusbar">
        <span id="aupStatus">${esc(statusMsg)}</span>
        <span id="aupSelStat">No selection (edits apply to full track)</span>
      </div>
    </div>`;

  const updateMeta = () => {
    const el = box.querySelector('#aupMeta');
    if (el) el.textContent = `${fmtTime(buffer.duration)} · ${buffer.sampleRate} Hz · ${buffer.numberOfChannels}ch`;
    const selEl = box.querySelector('#aupSelStat');
    if (selEl) {
      selEl.textContent = selEnd > selStart + 0.01
        ? `Selected ${fmtTime(selStart)} → ${fmtTime(selEnd)} (${fmtTime(selEnd - selStart)})`
        : `No selection (edits apply to full track)`;
    }
  };

  (box.querySelector('#aupFile') as HTMLInputElement).onchange = async (e) => {
    const f = (e.target as HTMLInputElement).files?.[0];
    if (!f) return;
    try {
      stopPlayback();
      setStatus(`Decoding ${f.name}…`);
      const ab = await f.arrayBuffer();
      const decoded = await ac.decodeAudioData(ab);
      pushUndo();
      buffer = decoded;
      trackName = f.name.replace(/\.[^.]+$/, '') || 'audio';
      selStart = 0; selEnd = 0;
      transcript = null;
      render();
      toast(`Loaded ${f.name} (${fmtTime(buffer.duration)})`);
    } catch (err) {
      toast(`Decode failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  (box.querySelector('#aupSample') as HTMLSelectElement).onchange = (e) => {
    const sel = e.target as HTMLSelectElement;
    const v = sel.value as '' | 'beat' | 'chord' | 'sweep' | 'noise';
    if (!v) return;
    stopPlayback();
    pushUndo();
    buffer = generateSampleBuffer(ac, v);
    trackName = `sample-${v}`;
    selStart = 0; selEnd = 0;
    transcript = null;
    render();
    toast(`Generated ${v} sample (${fmtTime(buffer.duration)})`);
    sel.value = '';
  };

  (box.querySelector('#aupPlayBtn') as HTMLButtonElement).onclick = () => {
    if (isPlaying) stopPlayback();
    else void startPlayback(selEnd > selStart + 0.01 ? selStart : 0);
  };

  (box.querySelector('#aupUndoBtn') as HTMLButtonElement).onclick = () => {
    if (!undoStack.length) { toast('Nothing to undo'); return; }
    stopPlayback();
    buffer = undoStack.pop()!;
    selStart = 0; selEnd = 0;
    render();
    toast('Undid last audio edit');
  };

  (box.querySelector('#aupRecBtn') as HTMLButtonElement).onclick = async () => {
    const btn = box.querySelector('#aupRecBtn') as HTMLButtonElement;
    if (mediaRec && mediaRec.state === 'recording') {
      mediaRec.stop();
      btn.textContent = '● Record Mic';
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      toast('Microphone recording unavailable in this browser context.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recChunks = [];
      mediaRec = new MediaRecorder(stream);
      mediaRec.ondataavailable = (ev) => { if (ev.data.size > 0) recChunks.push(ev.data); };
      mediaRec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(recChunks, { type: mediaRec?.mimeType || 'audio/webm' });
        try {
          const decoded = await ac.decodeAudioData(await blob.arrayBuffer());
          pushUndo();
          buffer = decoded;
          trackName = 'mic-recording';
          selStart = 0; selEnd = 0;
          render();
          toast(`Recorded ${fmtTime(buffer.duration)}`);
        } catch (err) {
          toast(`Recording decode failed: ${err instanceof Error ? err.message : String(err)}`);
        }
      };
      mediaRec.start();
      btn.textContent = '■ Stop Rec';
      setStatus('Recording microphone…');
    } catch (err) {
      toast(`Mic denied: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const renderTabs = () => {
    const defs: Array<[TabId, string]> = [
      ['wave', '∿ Waveform Edit'],
      ['fx', '🎚 10-Band EQ & FX'],
      ['spec', '📊 Spectrum & BPM'],
      ['whisper', '🤖 AI Transcript (Whisper)'],
      ['export', '↓ Export (MP3 / WAV)'],
    ];
    const el = box.querySelector('#aupTabs')!;
    el.innerHTML = defs.map(([id, l]) => `<button type="button" class="aup-tab${tab === id ? ' active' : ''}" data-t="${id}">${l}</button>`).join('');
    el.querySelectorAll<HTMLButtonElement>('[data-t]').forEach((b) => {
      b.onclick = () => { tab = b.dataset.t as TabId; render(); };
    });
  };

  const renderWave = () => {
    const body = box.querySelector('#aupBody')!;
    const st = analyzeAudio(buffer);
    body.innerHTML = `
      <div class="aup-wave-stage">
        <canvas class="aup-wave-canvas" id="aupWaveCvs"></canvas>
      </div>
      <div class="aup-card">
        <div class="aup-group">
          <button type="button" class="wb-btn" data-op="cut">✂ Cut</button>
          <button type="button" class="wb-btn" data-op="trim">⌶ Trim</button>
          <button type="button" class="wb-btn" data-op="silence">🔇 Silence</button>
          <button type="button" class="wb-btn" data-op="fadeIn">◺ Fade In</button>
          <button type="button" class="wb-btn" data-op="fadeOut">◿ Fade Out</button>
          <button type="button" class="wb-btn" data-op="reverse">⇄ Reverse</button>
          <button type="button" class="wb-btn" data-op="normalize">⇕ Normalize (-1 dB)</button>
          <button type="button" class="wb-btn" data-op="removeDc">Remove DC</button>
          <button type="button" class="wb-btn" data-op="stripSilence">Strip Silences (${st.silences.length})</button>
          <span class="small muted" style="margin-left:auto">Gain dB</span>
          <input type="number" id="aupGainVal" class="input" value="${gainInput}" step="1" min="-24" max="24" style="width:58px;padding:3px 6px" />
          <button type="button" class="wb-btn" id="aupGainBtn">Apply</button>
          <button type="button" class="aup-chip" id="aupClearSel">Clear Sel</button>
        </div>
      </div>
      <div class="aup-kpi-grid">
        <div class="aup-kpi"><div class="aup-kpi-val">${st.peakDb} dB</div><div class="aup-kpi-lbl">Peak Level</div></div>
        <div class="aup-kpi"><div class="aup-kpi-val">${st.rmsDb} dB</div><div class="aup-kpi-lbl">RMS Loudness</div></div>
        <div class="aup-kpi"><div class="aup-kpi-val">${st.estLufs}</div><div class="aup-kpi-lbl">Est. LUFS</div></div>
        <div class="aup-kpi"><div class="aup-kpi-val">${st.bpm || '—'}</div><div class="aup-kpi-lbl">Est. BPM</div></div>
        <div class="aup-kpi"><div class="aup-kpi-val">${st.crestDb} dB</div><div class="aup-kpi-lbl">Crest Factor</div></div>
        <div class="aup-kpi"><div class="aup-kpi-val" style="${st.clippingSamples ? 'color:#dc2626' : ''}">${st.clippingSamples}</div><div class="aup-kpi-lbl">Clipped Samples</div></div>
      </div>`;

    const cvs = body.querySelector('#aupWaveCvs') as HTMLCanvasElement;
    let dragging = false;
    let dragAnchor = 0;
    const xToSec = (ev: PointerEvent) => {
      const r = cvs.getBoundingClientRect();
      return Math.max(0, Math.min(buffer.duration, ((ev.clientX - r.left) / Math.max(1, r.width)) * buffer.duration));
    };
    cvs.onpointerdown = (ev) => {
      dragging = true;
      dragAnchor = xToSec(ev);
      selStart = dragAnchor;
      selEnd = dragAnchor;
      cvs.setPointerCapture(ev.pointerId);
      drawWaveform();
      updateMeta();
    };
    cvs.onpointermove = (ev) => {
      if (!dragging) return;
      const cur = xToSec(ev);
      selStart = Math.min(dragAnchor, cur);
      selEnd = Math.max(dragAnchor, cur);
      drawWaveform();
      updateMeta();
    };
    cvs.onpointerup = () => { dragging = false; };

    body.querySelectorAll<HTMLButtonElement>('[data-op]').forEach((btn) => {
      btn.onclick = () => {
        const op = btn.dataset.op as Parameters<typeof editSelection>[2];
        stopPlayback();
        pushUndo();
        buffer = editSelection(ac, buffer, op, selStart, selEnd);
        if (op === 'cut' || op === 'trim' || op === 'stripSilence') { selStart = 0; selEnd = 0; }
        render();
        toast(`Applied "${op}" edit`);
      };
    });

    (body.querySelector('#aupGainBtn') as HTMLButtonElement).onclick = () => {
      gainInput = Number((body.querySelector('#aupGainVal') as HTMLInputElement).value) || 0;
      stopPlayback();
      pushUndo();
      buffer = editSelection(ac, buffer, 'gain', selStart, selEnd, gainInput);
      render();
      toast(`Applied ${gainInput >= 0 ? '+' : ''}${gainInput} dB gain`);
    };

    (body.querySelector('#aupClearSel') as HTMLButtonElement).onclick = () => {
      selStart = 0; selEnd = 0; drawWaveform(); updateMeta();
    };

    requestAnimationFrame(() => drawWaveform());
  };

  const renderFx = () => {
    const body = box.querySelector('#aupBody')!;
    body.innerHTML = `
      <div class="aup-card">
        <div class="aup-group" style="justify-content:space-between">
          <strong>10-Band Parametric EQ (±12 dB)</strong>
          <div class="aup-group">
            ${Object.keys(EQ_PRESETS).map((name) => `<button type="button" class="aup-chip" data-eqp="${esc(name)}">${esc(name)}</button>`).join('')}
          </div>
        </div>
        <div class="aup-eq-grid">
          ${EQ_FREQS.map((f, i) => `
            <div class="aup-eq-band">
              <span id="aupEqLbl${i}">${fx.eqGains[i] > 0 ? '+' : ''}${fx.eqGains[i]} dB</span>
              <input type="range" class="aup-eq-slider" min="-12" max="12" step="1" value="${fx.eqGains[i]}" data-eqi="${i}" />
              <span>${f >= 1000 ? `${f / 1000}k` : f}</span>
            </div>`).join('')}
        </div>
      </div>
      <div class="aup-two-col">
        <div class="aup-card">
          <strong>Dynamics Compressor &amp; Noise Gate</strong>
          <label class="small"><input type="checkbox" id="aupCompOn"${fx.compEnabled ? ' checked' : ''}/> Enable Compressor</label>
          <label class="small muted">Threshold: <strong id="aupThV">${fx.compThreshold} dB</strong> <input type="range" id="aupCompTh" min="-40" max="0" value="${fx.compThreshold}" /></label>
          <label class="small muted">Ratio: <strong id="aupRatV">${fx.compRatio}:1</strong> <input type="range" id="aupCompRat" min="1" max="20" value="${fx.compRatio}" /></label>
          <label class="small muted">Noise Gate: <strong id="aupGateV">${fx.gateThresholdDb <= -79 ? 'OFF' : `${fx.gateThresholdDb} dB`}</strong> <input type="range" id="aupGate" min="-80" max="-20" value="${fx.gateThresholdDb}" /></label>
        </div>
        <div class="aup-card">
          <strong>Echo Delay &amp; Convolution Reverb</strong>
          <label class="small muted">Delay Mix: <strong id="aupDlMixV">${Math.round(fx.delayMix * 100)}%</strong> <input type="range" id="aupDlMix" min="0" max="70" value="${Math.round(fx.delayMix * 100)}" /></label>
          <label class="small muted">Delay Time: <strong id="aupDlTV">${fx.delayTime.toFixed(2)}s</strong> <input type="range" id="aupDlT" min="5" max="80" value="${Math.round(fx.delayTime * 100)}" /></label>
          <label class="small muted">Reverb Mix: <strong id="aupRevV">${Math.round(fx.reverbMix * 100)}%</strong> <input type="range" id="aupRev" min="0" max="70" value="${Math.round(fx.reverbMix * 100)}" /></label>
          <div class="aup-group" style="margin-top:4px">
            <button type="button" class="btn btn-sm btn-dark" id="aupApplyFx">✨ Apply FX Chain (Render Offline)</button>
            <button type="button" class="wb-btn" id="aupResetFx">Reset FX</button>
          </div>
        </div>
      </div>`;

    body.querySelectorAll<HTMLButtonElement>('[data-eqp]').forEach((b) => {
      b.onclick = () => {
        const vals = EQ_PRESETS[b.dataset.eqp!];
        if (!vals) return;
        fx.eqGains = vals.slice();
        renderFx();
        setStatus(`Loaded EQ preset: ${b.dataset.eqp}`);
      };
    });
    body.querySelectorAll<HTMLInputElement>('[data-eqi]').forEach((r) => {
      r.oninput = () => {
        const i = Number(r.dataset.eqi);
        fx.eqGains[i] = Number(r.value);
        const l = body.querySelector(`#aupEqLbl${i}`);
        if (l) l.textContent = `${fx.eqGains[i] > 0 ? '+' : ''}${fx.eqGains[i]} dB`;
      };
    });
    (body.querySelector('#aupCompOn') as HTMLInputElement).onchange = (e) => { fx.compEnabled = (e.target as HTMLInputElement).checked; };
    (body.querySelector('#aupCompTh') as HTMLInputElement).oninput = (e) => { fx.compThreshold = Number((e.target as HTMLInputElement).value); body.querySelector('#aupThV')!.textContent = `${fx.compThreshold} dB`; };
    (body.querySelector('#aupCompRat') as HTMLInputElement).oninput = (e) => { fx.compRatio = Number((e.target as HTMLInputElement).value); body.querySelector('#aupRatV')!.textContent = `${fx.compRatio}:1`; };
    (body.querySelector('#aupGate') as HTMLInputElement).oninput = (e) => { fx.gateThresholdDb = Number((e.target as HTMLInputElement).value); body.querySelector('#aupGateV')!.textContent = fx.gateThresholdDb <= -79 ? 'OFF' : `${fx.gateThresholdDb} dB`; };
    (body.querySelector('#aupDlMix') as HTMLInputElement).oninput = (e) => { fx.delayMix = Number((e.target as HTMLInputElement).value) / 100; body.querySelector('#aupDlMixV')!.textContent = `${Math.round(fx.delayMix * 100)}%`; };
    (body.querySelector('#aupDlT') as HTMLInputElement).oninput = (e) => { fx.delayTime = Number((e.target as HTMLInputElement).value) / 100; body.querySelector('#aupDlTV')!.textContent = `${fx.delayTime.toFixed(2)}s`; };
    (body.querySelector('#aupRev') as HTMLInputElement).oninput = (e) => { fx.reverbMix = Number((e.target as HTMLInputElement).value) / 100; body.querySelector('#aupRevV')!.textContent = `${Math.round(fx.reverbMix * 100)}%`; };
    (body.querySelector('#aupResetFx') as HTMLButtonElement).onclick = () => { fx = defaultFx(); renderFx(); };
    (body.querySelector('#aupApplyFx') as HTMLButtonElement).onclick = async () => {
      try {
        stopPlayback();
        setStatus('Rendering FX chain via OfflineAudioContext…');
        const next = await renderFxChain(buffer, fx);
        pushUndo();
        buffer = next;
        updateMeta();
        toast(`Applied FX chain offline (${fmtTime(buffer.duration)})`);
      } catch (err) {
        toast(`FX render failed: ${err instanceof Error ? err.message : String(err)}`);
      }
    };
  };

  const renderSpec = () => {
    const body = box.querySelector('#aupBody')!;
    const st = analyzeAudio(buffer);
    body.innerHTML = `
      <div class="aup-card">
        <strong>Real-Time FFT Spectrum &amp; Amplitude Envelope</strong>
        <canvas id="aupSpecCvs" class="aup-spec-canvas" width="900" height="180"></canvas>
      </div>
      <div class="aup-kpi-grid">
        <div class="aup-kpi"><div class="aup-kpi-val">${st.bpm || '—'} BPM</div><div class="aup-kpi-lbl">Detected Tempo</div></div>
        <div class="aup-kpi"><div class="aup-kpi-val">${st.peakDb} dBFS</div><div class="aup-kpi-lbl">True Sample Peak</div></div>
        <div class="aup-kpi"><div class="aup-kpi-val">${st.rmsDb} dBFS</div><div class="aup-kpi-lbl">RMS Average</div></div>
        <div class="aup-kpi"><div class="aup-kpi-val">${st.estLufs} LUFS</div><div class="aup-kpi-lbl">Estimated Loudness</div></div>
      </div>
      <div class="aup-card">
        <strong>Detected Silence Regions (${st.silences.length})</strong>
        <div class="small mono muted">${st.silences.length ? st.silences.map((s) => `${fmtTime(s.start)} → ${fmtTime(s.end)} (${s.dur}s)`).join(' · ') : 'No silences longer than 0.2s below -42 dBFS detected.'}</div>
      </div>`;
    drawStaticSpectrumPlaceholder();
  };

  const renderWhisper = () => {
    const body = box.querySelector('#aupBody')!;
    body.innerHTML = `
      <div class="aup-card">
        <strong>Local AI Speech-to-Text (Whisper WASM via Transformers.js)</strong>
        <p class="small muted" style="margin:0">Downloads an opt-in <code>q8</code> quantized Whisper model from Hugging Face into your browser cache and transcribes locally — zero audio leaves your device.</p>
        <div class="aup-group">
          <select class="select" id="aupWhMod" style="width:auto">
            <option value="onnx-community/whisper-tiny.en"${whisperModel === 'onnx-community/whisper-tiny.en' ? ' selected' : ''}>whisper-tiny.en (Fastest, English)</option>
            <option value="onnx-community/whisper-base.en"${whisperModel === 'onnx-community/whisper-base.en' ? ' selected' : ''}>whisper-base.en (Higher accuracy)</option>
          </select>
          <button type="button" class="btn btn-sm btn-dark" id="aupWhRun"${whisperBusy ? ' disabled' : ''}>${whisperBusy ? 'Transcribing…' : '🤖 Transcribe Locally'}</button>
          <button type="button" class="wb-btn" id="aupWhSrt"${transcript ? '' : ' disabled'}>↓ SRT</button>
          <button type="button" class="wb-btn" id="aupWhVtt"${transcript ? '' : ' disabled'}>↓ VTT</button>
          <button type="button" class="wb-btn" id="aupWhTxt"${transcript ? '' : ' disabled'}>↓ TXT</button>
        </div>
        ${whisperProgress ? `<div class="small mono" style="color:#059669">${esc(whisperProgress)}</div>` : ''}
        <textarea class="aup-code" id="aupWhOut" readonly placeholder="Transcript output will appear here…">${esc(transcript ? transcript.text : '')}</textarea>
      </div>`;

    (body.querySelector('#aupWhMod') as HTMLSelectElement).onchange = (e) => { whisperModel = (e.target as HTMLSelectElement).value; };
    (body.querySelector('#aupWhRun') as HTMLButtonElement).onclick = async () => {
      whisperBusy = true;
      whisperProgress = 'Starting…';
      renderWhisper();
      try {
        transcript = await transcribeWithWhisper(buffer, whisperModel, (m) => {
          whisperProgress = m;
          setStatus(m);
          const el = box.querySelector('#aupWhRun')?.parentElement?.nextElementSibling;
          if (el) el.textContent = m;
        });
        whisperProgress = `Done · ${transcript.chunks.length} segment(s)`;
        toast(`Transcription complete`);
      } catch (err) {
        whisperProgress = `Error: ${err instanceof Error ? err.message : String(err)}`;
        toast(`Whisper failed: ${err instanceof Error ? err.message : String(err)}`);
      } finally {
        whisperBusy = false;
        renderWhisper();
      }
    };
    (body.querySelector('#aupWhSrt') as HTMLButtonElement).onclick = () => {
      if (transcript) downloadBlob(new Blob([chunksToSrt(transcript.chunks)], { type: 'text/plain;charset=utf-8' }), `${trackName}.srt`);
    };
    (body.querySelector('#aupWhVtt') as HTMLButtonElement).onclick = () => {
      if (transcript) downloadBlob(new Blob([chunksToVtt(transcript.chunks)], { type: 'text/vtt;charset=utf-8' }), `${trackName}.vtt`);
    };
    (body.querySelector('#aupWhTxt') as HTMLButtonElement).onclick = () => {
      if (transcript) downloadBlob(new Blob([transcript.text], { type: 'text/plain;charset=utf-8' }), `${trackName}.txt`);
    };
  };

  const renderExport = () => {
    const body = box.querySelector('#aupBody')!;
    const outSr = expSr || buffer.sampleRate;
    const ch = expMono ? 1 : Math.min(2, buffer.numberOfChannels);
    const estBytes = expFmt === 'mp3'
      ? Math.round((buffer.duration * expBitrate * 1000) / 8)
      : Math.round(buffer.duration * outSr * ch * (expFmt === 'wav24' ? 3 : 2)) + 44;

    body.innerHTML = `
      <div class="aup-card">
        <strong>Export Audio (Real MP3 via LAMEjs · 16/24-bit WAV)</strong>
        <div class="aup-group">
          ${([['mp3', 'MP3 (LAMEjs)'], ['wav16', 'WAV 16-bit PCM'], ['wav24', 'WAV 24-bit Hi-Res']] as const).map(([id, l]) => `<button type="button" class="aup-chip${expFmt === id ? ' active' : ''}" data-ef="${id}">${l}</button>`).join('')}
        </div>
        <div class="aup-group">
          ${expFmt === 'mp3' ? `<label class="small muted">Bitrate <select class="select" id="aupBr" style="width:auto">${([128, 192, 256, 320] as const).map((b) => `<option value="${b}"${expBitrate === b ? ' selected' : ''}>${b} kbps</option>`).join('')}</select></label>` : ''}
          <label class="small muted">Sample Rate
            <select class="select" id="aupSr" style="width:auto">
              <option value="0"${expSr === 0 ? ' selected' : ''}>Original (${buffer.sampleRate} Hz)</option>
              <option value="48000"${expSr === 48000 ? ' selected' : ''}>48 kHz (Video)</option>
              <option value="44100"${expSr === 44100 ? ' selected' : ''}>44.1 kHz (CD)</option>
              <option value="22050"${expSr === 22050 ? ' selected' : ''}>22.05 kHz (Compact)</option>
              <option value="16000"${expSr === 16000 ? ' selected' : ''}>16 kHz (Speech)</option>
            </select>
          </label>
          <label class="small"><input type="checkbox" id="aupMono"${expMono ? ' checked' : ''}/> Force Mono</label>
        </div>
        <div class="small mono muted">Estimated size: ~${(estBytes / 1024).toFixed(1)} KB (${ch}ch · ${outSr} Hz · ${fmtTime(buffer.duration)})</div>
        <div class="aup-group">
          <button type="button" class="btn btn-sm btn-dark" id="aupDoExport">↓ Encode &amp; Download ${expFmt === 'mp3' ? 'MP3' : 'WAV'}</button>
        </div>
      </div>`;

    body.querySelectorAll<HTMLButtonElement>('[data-ef]').forEach((b) => {
      b.onclick = () => { expFmt = b.dataset.ef as typeof expFmt; renderExport(); };
    });
    const brEl = body.querySelector('#aupBr') as HTMLSelectElement | null;
    if (brEl) brEl.onchange = () => { expBitrate = Number(brEl.value) as typeof expBitrate; renderExport(); };
    (body.querySelector('#aupSr') as HTMLSelectElement).onchange = (e) => { expSr = Number((e.target as HTMLSelectElement).value); renderExport(); };
    (body.querySelector('#aupMono') as HTMLInputElement).onchange = (e) => { expMono = (e.target as HTMLInputElement).checked; renderExport(); };
    (body.querySelector('#aupDoExport') as HTMLButtonElement).onclick = async () => {
      try {
        setStatus(`Encoding ${expFmt.toUpperCase()}…`);
        const blob = expFmt === 'mp3'
          ? await encodeMp3(buffer, expBitrate, expSr || undefined, expMono)
          : encodeWav(buffer, expFmt === 'wav24' ? 24 : 16, expSr || undefined, expMono);
        const ext = expFmt === 'mp3' ? 'mp3' : 'wav';
        downloadBlob(blob, `${trackName}.${ext}`);
        toast(`Exported ${trackName}.${ext} (${(blob.size / 1024).toFixed(1)} KB)`);
      } catch (err) {
        toast(`Export failed: ${err instanceof Error ? err.message : String(err)}`);
      }
    };
  };

  const render = () => {
    renderTabs();
    updateMeta();
    if (tab === 'wave') renderWave();
    else if (tab === 'fx') renderFx();
    else if (tab === 'spec') renderSpec();
    else if (tab === 'whisper') renderWhisper();
    else renderExport();
  };

  render();
}
