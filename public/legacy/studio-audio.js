/* iSmartUtilityKit v4.0 — Audio Studio Pro (Audacity-style offline DAW: waveform select/cut/trim/copy/paste/silence, 5-band EQ, Reverb/Echo, Noise Gate, DC offset, Normalize, Speed/Reverse, FFT Spectrum & Spectrogram, Peak/RMS meters, Video->Audio import, 16/24-bit WAV export) */
(() => {
  'use strict';
  const T = (window.PK_TOOLS = window.PK_TOOLS || {});
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

  function encodeWav(audioBuf, bits = 16, targetSr = null, forceMono = false) {
    const srcSr = audioBuf.sampleRate;
    const sr = targetSr || srcSr;
    const numCh = forceMono ? 1 : Math.min(2, audioBuf.numberOfChannels);
    const ratio = srcSr / sr;
    const outLen = Math.max(1, Math.floor(audioBuf.length / ratio));
    const bps = bits === 24 ? 3 : 2;
    const out = new ArrayBuffer(44 + outLen * numCh * bps), dv = new DataView(out);
    const wr = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
    wr(0, 'RIFF'); dv.setUint32(4, 36 + outLen * numCh * bps, true); wr(8, 'WAVE'); wr(12, 'fmt ');
    dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, numCh, true);
    dv.setUint32(24, sr, true); dv.setUint32(28, sr * numCh * bps, true);
    dv.setUint16(32, numCh * bps, true); dv.setUint16(34, bits, true);
    wr(36, 'data'); dv.setUint32(40, outLen * numCh * bps, true);
    const chs = Array.from({ length: audioBuf.numberOfChannels }, (_, c) => audioBuf.getChannelData(c));
    let pos = 44;
    for (let i = 0; i < outLen; i++) {
      const si = Math.min(audioBuf.length - 1, Math.floor(i * ratio));
      for (let c = 0; c < numCh; c++) {
        let v = forceMono ? chs.reduce((s, a) => s + a[si], 0) / chs.length : chs[Math.min(c, chs.length - 1)][si];
        v = clamp(v, -1, 1);
        if (bits === 24) {
          const val = Math.round(v < 0 ? v * 0x800000 : v * 0x7FFFFF);
          dv.setUint8(pos, val & 255); dv.setUint8(pos + 1, (val >> 8) & 255); dv.setUint8(pos + 2, (val >> 16) & 255); pos += 3;
        } else {
          dv.setInt16(pos, v < 0 ? v * 0x8000 : v * 0x7FFF, true); pos += 2;
        }
      }
    }
    return new Blob([out], { type: 'audio/wav' });
  }

  function cloneBuf(ac, src, newChData) {
    const chs = newChData || Array.from({ length: src.numberOfChannels }, (_, i) => src.getChannelData(i).slice());
    const out = ac.createBuffer(chs.length, chs[0].length, src.sampleRate);
    chs.forEach((d, i) => out.getChannelData(i).set(d));
    return out;
  }

  function genBuffer(kind) {
    const sr = 44100, len = sr * 3, ac = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, len, sr);
    const b = ac.createBuffer(1, len, sr), d = b.getChannelData(0);
    if (kind === 'chord') {
      [261.63, 329.63, 392.00, 523.25].forEach((f, idx) => {
        for (let i = 0; i < len; i++) {
          const env = Math.sin(Math.PI * i / len) ** 0.7;
          d[i] += 0.2 * env * Math.sin(2 * Math.PI * f * (i / sr) + idx * 0.4);
        }
      });
    } else if (kind === 'beat') {
      for (let i = 0; i < len; i++) {
        const t = i / sr, beat = t % 0.5;
        const kick = Math.exp(-beat * 26) * Math.sin(2 * Math.PI * (120 * Math.exp(-beat * 14) + 42) * beat);
        const hat = ((t % 0.25) < 0.03 ? (Math.sin(i * 12.9898) * 43758.5 % 1) * 0.25 : 0);
        d[i] = clamp(kick * 0.75 + hat, -1, 1);
      }
    } else if (kind === 'noise') {
      let b0 = 0, b1 = 0;
      for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b0 = 0.99 * b0 + w * 0.05; b1 = 0.96 * b1 + w * 0.08; d[i] = clamp((b0 + b1) * 1.4, -0.7, 0.7); }
    } else {
      for (let i = 0; i < len; i++) d[i] = 0.5 * Math.sin(2 * Math.PI * (180 + (i / len) * 1100) * (i / sr)) * Math.sin(Math.PI * i / len);
    }
    return b;
  }

  T['audio-studio-pro'] = (box, ctx) => {
    let audioBuf = null, fileName = 'master-track', selA = 0, selB = 1, clipBuf = null;
    let undoStack = [], redoStack = [];
    let eq = [0, 0, 0, 0, 0]; // 60, 250, 1k, 4k, 12k dB
    let fx = { gainDb: 0, speed: 1, echoMix: 0, echoMs: 220, reverbMix: 0, gateDb: -60 };
    let playCtx = null, playSrc = null, isPlaying = false, dragSel = null;

    const getAc = () => new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 128, audioBuf?.sampleRate || 44100);
    const pushUndo = () => { if (!audioBuf) return; undoStack.push(cloneBuf(getAc(), audioBuf)); if (undoStack.length > 10) undoStack.shift(); redoStack.length = 0; syncBtns(); };

    box.innerHTML = `<div class="pro-shell">
      <div class="pro-topbar">
        <div class="toolbar" style="gap:5px">
          <label class="btn btn-sm btn-yellow" style="cursor:pointer">Open Audio / Video<input type="file" accept="audio/*,video/*" id="asFile" class="sr-only"></label>
          <select class="select" id="asGen" style="width:auto;padding:4px 8px;font-size:12px">
            <option value="">+ Generate…</option>
            <option value="chord">Warm Cmaj7 Chord (3s)</option>
            <option value="beat">Synth Drum Loop (3s)</option>
            <option value="sweep">Frequency Sweep (3s)</option>
            <option value="noise">Pink Noise (3s)</option>
          </select>
          <span class="ped-vsep"></span>
          <button type="button" class="btn btn-sm btn-dark" id="asPlay">▶ Play</button>
          <button type="button" class="btn btn-sm" id="asStop">■ Stop</button>
          <button type="button" class="wb-btn" id="asUndo" title="Undo">↩</button>
          <button type="button" class="wb-btn" id="asRedo" title="Redo">↪</button>
        </div>
        <div class="toolbar" style="gap:5px">
          <span class="mono small" id="asMeta">0.00s · 44100 Hz</span>
          <select class="select" id="asExpFmt" style="width:auto;padding:4px 7px;font-size:11.5px">
            <option value="16">WAV 16-bit PCM</option>
            <option value="24">WAV 24-bit Studio</option>
            <option value="mono16">WAV Mono 16kHz (Voice)</option>
          </select>
          <button type="button" class="btn btn-sm btn-yellow" id="asExport">Export Audio</button>
        </div>
      </div>

      <div class="pro-subbar">
        <span class="small muted">Edit Region:</span>
        <button type="button" class="wb-btn" id="asTrim">Trim</button>
        <button type="button" class="wb-btn" id="asCut">Cut</button>
        <button type="button" class="wb-btn" id="asCopy">Copy</button>
        <button type="button" class="wb-btn" id="asPaste">Paste</button>
        <button type="button" class="wb-btn" id="asSil">Silence</button>
        <span class="ped-vsep"></span>
        <button type="button" class="wb-btn" id="asFadeIn">Fade In</button>
        <button type="button" class="wb-btn" id="asFadeOut">Fade Out</button>
        <button type="button" class="wb-btn" id="asNorm">Normalize</button>
        <button type="button" class="wb-btn" id="asDc">Remove DC</button>
        <button type="button" class="wb-btn" id="asRev">Reverse</button>
        <button type="button" class="wb-btn" id="asSelAll">Select All</button>
      </div>

      <div class="pro-work-2">
        <div class="pro-audio-stage">
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;font-weight:700">
            <span>Waveform Timeline <span class="muted" style="font-weight:500">(drag to select region)</span></span>
            <span class="mono muted" id="asLoud">Peak: -0.0 dB · RMS: -0.0 dB</span>
          </div>
          <div class="pro-audio-box" style="flex:1.25;min-height:190px;display:flex">
            <canvas id="asWave" width="1080" height="240" style="width:100%;height:100%;display:block;cursor:text;touch-action:none"></canvas>
          </div>
          <div style="display:flex;justify-content:space-between;font-size:11px" class="mono muted">
            <span id="asSelInfo">Selection: 0.00s → 3.00s (drag waveform to select)</span>
            <span>Frequency Spectrogram</span>
          </div>
          <div class="pro-audio-box" style="flex:1;min-height:150px;display:flex">
            <canvas id="asSpec" width="1080" height="190" style="width:100%;height:100%;display:block"></canvas>
          </div>
          <div class="small muted">Color spectrogram waterfall (bottom: low bass Hz → top: crisp treble Hz). All DSP runs via Web Audio API offline.</div>
        </div>

        <aside class="pro-panel">
          <div class="pro-sec"><div class="pro-sec-head"><span>5-Band Graphic EQ (dB)</span><button type="button" class="wb-link-btn" id="asEqFlat">Flat</button></div>
            <div class="pro-eq-grid">
              ${['60Hz', '250Hz', '1kHz', '4kHz', '12kHz'].map((lbl, i) => `<div class="pro-eq-band"><span class="mono" id="eqv_${i}">0</span><input type="range" min="-15" max="15" step="1" value="0" data-eq="${i}"><span>${lbl}</span></div>`).join('')}
            </div>
          </div>
          <div class="pro-sec"><div class="pro-sec-head"><span>FX Rack (Non-destructive Bake)</span></div>
            <div class="pro-sl-row"><span>Gain (dB)</span><input type="range" id="asGain" min="-24" max="18" step="1" value="0"><span class="mono" id="asGainV">0</span></div>
            <div class="pro-sl-row"><span>Speed ×</span><input type="range" id="asSpd" min="0.5" max="2" step="0.05" value="1"><span class="mono" id="asSpdV">1.0</span></div>
            <div class="pro-sl-row"><span>Echo Mix</span><input type="range" id="asEcho" min="0" max="0.7" step="0.05" value="0"><span class="mono" id="asEchoV">0%</span></div>
            <div class="pro-sl-row"><span>Echo (ms)</span><input type="range" id="asEchoMs" min="60" max="600" step="20" value="220"><span class="mono" id="asEchoMsV">220</span></div>
            <div class="pro-sl-row"><span>Reverb</span><input type="range" id="asRevb" min="0" max="0.8" step="0.05" value="0"><span class="mono" id="asRevbV">0%</span></div>
            <div class="pro-sl-row"><span>Noise Gate</span><input type="range" id="asGate" min="-60" max="-10" step="2" value="-60"><span class="mono" id="asGateV">-60</span></div>
            <button type="button" class="btn btn-sm btn-dark" id="asBake">Apply EQ &amp; FX to Waveform</button>
          </div>
          <div class="pro-sec"><div class="pro-sec-head"><span>Channel &amp; Info</span></div>
            <div class="pro-grid-2">
              <button type="button" class="pro-chip" id="asToMono">Mix to Mono</button>
              <button type="button" class="pro-chip" id="asToStereo">Duplicate Stereo</button>
            </div>
            <div class="small muted" id="asClipStat">0 clipped samples</div>
          </div>
        </aside>
      </div>
      <div class="pro-status"><span>Audacity-style offline DAW · Web Audio API DSP</span><span id="asStat">Ready</span></div>
    </div>`;

    const q = (s) => box.querySelector(s);
    const syncBtns = () => { q('#asUndo').disabled = !undoStack.length; q('#asRedo').disabled = !redoStack.length; };

    const getRangeSamples = () => {
      const s = Math.floor(Math.min(selA, selB) * audioBuf.length);
      const e = Math.max(s + 1, Math.floor(Math.max(selA, selB) * audioBuf.length));
      return [s, Math.min(audioBuf.length, e)];
    };

    function drawVisuals() {
      if (!audioBuf) return;
      const d = audioBuf.getChannelData(0), wcv = q('#asWave'), g = wcv.getContext('2d');
      const W = wcv.width, H = wcv.height;
      g.fillStyle = '#0f172a'; g.fillRect(0, 0, W, H);
      // Grid
      g.strokeStyle = 'rgba(148,163,184,0.16)'; g.lineWidth = 1;
      for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(0, i * H / 4); g.lineTo(W, i * H / 4); g.stroke(); }
      // Selection highlight
      const sx = Math.min(selA, selB) * W, ex = Math.max(selA, selB) * W;
      g.fillStyle = 'rgba(56,189,248,0.22)'; g.fillRect(sx, 0, ex - sx, H);
      // Waveform
      const step = Math.max(1, Math.floor(d.length / W));
      let peak = 0, sumSq = 0, clips = 0;
      g.fillStyle = '#60a5fa';
      for (let x = 0; x < W; x++) {
        let mn = 1, mx = -1;
        for (let j = 0; j < step; j++) {
          const v = d[x * step + j] || 0;
          if (v < mn) mn = v; if (v > mx) mx = v;
        }
        g.fillRect(x, ((1 - mx) / 2) * H, 1, Math.max(1.5, ((mx - mn) / 2) * H));
      }
      for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; sumSq += d[i] * d[i]; if (a >= 0.995) clips++; }
      const rms = Math.sqrt(sumSq / d.length);
      const db = (v) => v > 0.0001 ? (20 * Math.log10(v)).toFixed(1) : '-∞';
      q('#asMeta').textContent = `${audioBuf.duration.toFixed(2)}s · ${audioBuf.sampleRate} Hz · ${audioBuf.numberOfChannels} ch`;
      q('#asSelInfo').textContent = `Selection: ${(Math.min(selA, selB) * audioBuf.duration).toFixed(2)}s → ${(Math.max(selA, selB) * audioBuf.duration).toFixed(2)}s`;
      q('#asLoud').textContent = `Peak: ${db(peak)} dB · RMS: ${db(rms)} dB`;
      q('#asClipStat').textContent = `${clips} clipped sample(s) (≥0.995)`;

      // Spectrogram waterfall (96 × 32 DFT bins)
      const scv = q('#asSpec'), sg = scv.getContext('2d'); sg.fillStyle = '#0f172a'; sg.fillRect(0, 0, scv.width, scv.height);
      const cols = 96, bins = 32, cw = scv.width / cols, ch = scv.height / bins, win = 64;
      for (let c = 0; c < cols; c++) {
        const off = Math.floor((c / cols) * Math.max(1, d.length - win));
        for (let k = 1; k <= bins; k++) {
          let re = 0, im = 0;
          for (let n = 0; n < win; n++) { const v = d[off + n] || 0, a = (2 * Math.PI * k * n) / win; re += v * Math.cos(a); im -= v * Math.sin(a); }
          const mag = clamp(Math.hypot(re, im) / 14, 0, 1);
          sg.fillStyle = `hsl(${260 - mag * 220}, 88%, ${10 + mag * 58}%)`;
          sg.fillRect(c * cw, scv.height - k * ch, cw + 0.5, ch + 0.5);
        }
      }
      syncBtns();
    }

    async function bakeFx() {
      if (!audioBuf) return;
      pushUndo();
      const sr = audioBuf.sampleRate, outLen = Math.max(128, Math.floor(audioBuf.length / fx.speed));
      const extraTail = fx.reverbMix > 0 || fx.echoMix > 0 ? Math.floor(sr * 0.6) : 0;
      const oac = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(audioBuf.numberOfChannels, outLen + extraTail, sr);
      const src = oac.createBufferSource(); src.buffer = audioBuf; src.playbackRate.value = fx.speed;
      // Chain 5-band Biquad EQ
      const freqs = [60, 250, 1000, 4000, 12000];
      let node = src;
      freqs.forEach((f, i) => {
        if (!eq[i]) return;
        const bq = oac.createBiquadFilter(); bq.type = i === 0 ? 'lowshelf' : i === 4 ? 'highshelf' : 'peaking';
        bq.frequency.value = f; bq.gain.value = eq[i]; node.connect(bq); node = bq;
      });
      const gainN = oac.createGain(); gainN.gain.value = Math.pow(10, fx.gainDb / 20);
      node.connect(gainN); gainN.connect(oac.destination);
      if (fx.echoMix > 0) {
        const dly = oac.createDelay(1.0); dly.delayTime.value = fx.echoMs / 1000;
        const fb = oac.createGain(); fb.gain.value = 0.4;
        const wet = oac.createGain(); wet.gain.value = fx.echoMix;
        gainN.connect(dly); dly.connect(fb); fb.connect(dly); dly.connect(wet); wet.connect(oac.destination);
      }
      if (fx.reverbMix > 0) {
        const irLen = Math.floor(sr * 0.7), ir = oac.createBuffer(1, irLen, sr), ird = ir.getChannelData(0);
        for (let i = 0; i < irLen; i++) ird[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / irLen, 2.6);
        const conv = oac.createConvolver(); conv.buffer = ir;
        const rw = oac.createGain(); rw.gain.value = fx.reverbMix;
        gainN.connect(conv); conv.connect(rw); rw.connect(oac.destination);
      }
      src.start();
      const rendered = await oac.startRendering();
      // Noise gate pass
      if (fx.gateDb > -60) {
        const thr = Math.pow(10, fx.gateDb / 20);
        for (let c = 0; c < rendered.numberOfChannels; c++) {
          const ch = rendered.getChannelData(c);
          for (let i = 0; i < ch.length; i++) if (Math.abs(ch[i]) < thr) ch[i] *= 0.08;
        }
      }
      audioBuf = rendered; selA = 0; selB = 1;
      eq = [0, 0, 0, 0, 0]; fx = { gainDb: 0, speed: 1, echoMix: 0, echoMs: 220, reverbMix: 0, gateDb: -60 };
      box.querySelectorAll('[data-eq]').forEach((el, i) => { el.value = 0; q(`#eqv_${i}`).textContent = '0'; });
      q('#asGain').value = 0; q('#asGainV').textContent = '0'; q('#asSpd').value = 1; q('#asSpdV').textContent = '1.0';
      q('#asEcho').value = 0; q('#asEchoV').textContent = '0%'; q('#asRevb').value = 0; q('#asRevbV').textContent = '0%';
      q('#asGate').value = -60; q('#asGateV').textContent = '-60';
      drawVisuals(); ctx.toast('Applied EQ & FX chain to waveform');
    }

    const stopPlay = () => { try { playSrc?.stop(); } catch {} try { playCtx?.close(); } catch {} playSrc = null; playCtx = null; isPlaying = false; q('#asPlay').textContent = '▶ Play'; };
    q('#asPlay').onclick = () => {
      if (!audioBuf) return;
      if (isPlaying) { stopPlay(); return; }
      playCtx = new (window.AudioContext || window.webkitAudioContext)();
      playSrc = playCtx.createBufferSource(); playSrc.buffer = audioBuf; playSrc.playbackRate.value = fx.speed;
      const g = playCtx.createGain(); g.gain.value = Math.pow(10, fx.gainDb / 20);
      playSrc.connect(g); g.connect(playCtx.destination);
      const start = Math.min(selA, selB) * audioBuf.duration;
      const dur = Math.max(0.05, Math.abs(selB - selA) * audioBuf.duration);
      playSrc.onended = () => { isPlaying = false; q('#asPlay').textContent = '▶ Play'; };
      playSrc.start(0, start, dur); isPlaying = true; q('#asPlay').textContent = '❚❚ Playing…';
    };
    q('#asStop').onclick = stopPlay;

    const wcv = q('#asWave');
    wcv.onpointerdown = (e) => { const r = wcv.getBoundingClientRect(); selA = clamp((e.clientX - r.left) / r.width, 0, 1); selB = selA; dragSel = true; wcv.setPointerCapture(e.pointerId); drawVisuals(); };
    wcv.onpointermove = (e) => { if (!dragSel) return; const r = wcv.getBoundingClientRect(); selB = clamp((e.clientX - r.left) / r.width, 0, 1); drawVisuals(); };
    wcv.onpointerup = () => { dragSel = false; if (Math.abs(selB - selA) < 0.01) { selA = 0; selB = 1; drawVisuals(); } };

    q('#asTrim').onclick = () => { if (!audioBuf) return; const [s, e] = getRangeSamples(); pushUndo(); const chs = Array.from({ length: audioBuf.numberOfChannels }, (_, c) => audioBuf.getChannelData(c).slice(s, e)); audioBuf = cloneBuf(getAc(), audioBuf, chs); selA = 0; selB = 1; drawVisuals(); };
    q('#asCut').onclick = () => { if (!audioBuf) return; const [s, e] = getRangeSamples(); if (e - s >= audioBuf.length) return ctx.toast('Select a smaller region to cut'); pushUndo(); clipBuf = cloneBuf(getAc(), audioBuf, Array.from({ length: audioBuf.numberOfChannels }, (_, c) => audioBuf.getChannelData(c).slice(s, e))); const chs = Array.from({ length: audioBuf.numberOfChannels }, (_, c) => { const src = audioBuf.getChannelData(c), out = new Float32Array(src.length - (e - s)); out.set(src.subarray(0, s), 0); out.set(src.subarray(e), s); return out; }); audioBuf = cloneBuf(getAc(), audioBuf, chs); selA = 0; selB = 1; drawVisuals(); };
    q('#asCopy').onclick = () => { if (!audioBuf) return; const [s, e] = getRangeSamples(); clipBuf = cloneBuf(getAc(), audioBuf, Array.from({ length: audioBuf.numberOfChannels }, (_, c) => audioBuf.getChannelData(c).slice(s, e))); ctx.toast('Copied region to clipboard'); };
    q('#asPaste').onclick = () => { if (!audioBuf || !clipBuf) return ctx.toast('Copy or Cut a region first'); pushUndo(); const [s] = getRangeSamples(); const chs = Array.from({ length: audioBuf.numberOfChannels }, (_, c) => { const src = audioBuf.getChannelData(c), ins = clipBuf.getChannelData(Math.min(c, clipBuf.numberOfChannels - 1)), out = new Float32Array(src.length + ins.length); out.set(src.subarray(0, s), 0); out.set(ins, s); out.set(src.subarray(s), s + ins.length); return out; }); audioBuf = cloneBuf(getAc(), audioBuf, chs); drawVisuals(); };
    q('#asSil').onclick = () => { if (!audioBuf) return; const [s, e] = getRangeSamples(); pushUndo(); for (let c = 0; c < audioBuf.numberOfChannels; c++) audioBuf.getChannelData(c).fill(0, s, e); drawVisuals(); };
    q('#asFadeIn').onclick = () => { if (!audioBuf) return; const [s, e] = getRangeSamples(); pushUndo(); for (let c = 0; c < audioBuf.numberOfChannels; c++) { const d = audioBuf.getChannelData(c); for (let i = s; i < e; i++) d[i] *= (i - s) / Math.max(1, e - s); } drawVisuals(); };
    q('#asFadeOut').onclick = () => { if (!audioBuf) return; const [s, e] = getRangeSamples(); pushUndo(); for (let c = 0; c < audioBuf.numberOfChannels; c++) { const d = audioBuf.getChannelData(c); for (let i = s; i < e; i++) d[i] *= (e - i) / Math.max(1, e - s); } drawVisuals(); };
    q('#asNorm').onclick = () => { if (!audioBuf) return; pushUndo(); let pk = 0; for (let c = 0; c < audioBuf.numberOfChannels; c++) { const d = audioBuf.getChannelData(c); for (let i = 0; i < d.length; i++) if (Math.abs(d[i]) > pk) pk = Math.abs(d[i]); } if (pk > 0) { const k = 0.94 / pk; for (let c = 0; c < audioBuf.numberOfChannels; c++) { const d = audioBuf.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] *= k; } } drawVisuals(); ctx.toast('Normalized peak to -0.5 dB'); };
    q('#asDc').onclick = () => { if (!audioBuf) return; pushUndo(); for (let c = 0; c < audioBuf.numberOfChannels; c++) { const d = audioBuf.getChannelData(c); let m = 0; for (let i = 0; i < d.length; i++) m += d[i]; m /= d.length; for (let i = 0; i < d.length; i++) d[i] -= m; } drawVisuals(); ctx.toast('Removed DC offset'); };
    q('#asRev').onclick = () => { if (!audioBuf) return; pushUndo(); const [s, e] = getRangeSamples(); for (let c = 0; c < audioBuf.numberOfChannels; c++) audioBuf.getChannelData(c).subarray(s, e).reverse(); drawVisuals(); };
    q('#asSelAll').onclick = () => { selA = 0; selB = 1; drawVisuals(); };
    q('#asToMono').onclick = () => { if (!audioBuf || audioBuf.numberOfChannels < 2) return; pushUndo(); const l = audioBuf.getChannelData(0), r = audioBuf.getChannelData(1), m = new Float32Array(l.length); for (let i = 0; i < l.length; i++) m[i] = (l[i] + r[i]) * 0.5; audioBuf = cloneBuf(getAc(), audioBuf, [m]); drawVisuals(); };
    q('#asToStereo').onclick = () => { if (!audioBuf || audioBuf.numberOfChannels > 1) return; pushUndo(); const d = audioBuf.getChannelData(0); audioBuf = cloneBuf(getAc(), audioBuf, [d.slice(), d.slice()]); drawVisuals(); };
    q('#asUndo').onclick = () => { if (!undoStack.length) return; redoStack.push(cloneBuf(getAc(), audioBuf)); audioBuf = undoStack.pop(); drawVisuals(); };
    q('#asRedo').onclick = () => { if (!redoStack.length) return; undoStack.push(cloneBuf(getAc(), audioBuf)); audioBuf = redoStack.pop(); drawVisuals(); };
    q('#asBake').onclick = bakeFx;
    box.querySelectorAll('[data-eq]').forEach((el) => { el.oninput = () => { eq[el.dataset.eq] = Number(el.value); q(`#eqv_${el.dataset.eq}`).textContent = el.value; }; });
    q('#asEqFlat').onclick = () => { eq = [0, 0, 0, 0, 0]; box.querySelectorAll('[data-eq]').forEach((el, i) => { el.value = 0; q(`#eqv_${i}`).textContent = '0'; }); };
    q('#asGain').oninput = (e) => { fx.gainDb = Number(e.target.value); q('#asGainV').textContent = e.target.value; };
    q('#asSpd').oninput = (e) => { fx.speed = Number(e.target.value); q('#asSpdV').textContent = Number(e.target.value).toFixed(2); };
    q('#asEcho').oninput = (e) => { fx.echoMix = Number(e.target.value); q('#asEchoV').textContent = Math.round(fx.echoMix * 100) + '%'; };
    q('#asEchoMs').oninput = (e) => { fx.echoMs = Number(e.target.value); q('#asEchoMsV').textContent = e.target.value; };
    q('#asRevb').oninput = (e) => { fx.reverbMix = Number(e.target.value); q('#asRevbV').textContent = Math.round(fx.reverbMix * 100) + '%'; };
    q('#asGate').oninput = (e) => { fx.gateDb = Number(e.target.value); q('#asGateV').textContent = e.target.value; };
    q('#asGen').onchange = (e) => { if (!e.target.value) return; stopPlay(); audioBuf = genBuffer(e.target.value); fileName = `synth-${e.target.value}`; selA = 0; selB = 1; drawVisuals(); e.target.value = ''; };
    q('#asFile').onchange = async (e) => {
      const f = e.target.files?.[0]; if (!f) return; stopPlay();
      try { const ac = new (window.AudioContext || window.webkitAudioContext)(); audioBuf = await ac.decodeAudioData(await f.arrayBuffer()); ac.close?.(); fileName = f.name.replace(/\.[^.]+$/, ''); selA = 0; selB = 1; undoStack = []; redoStack = []; drawVisuals(); }
      catch (err) { ctx.toast('Decode error: ' + err.message); }
    };
    q('#asExport').onclick = () => {
      if (!audioBuf) return;
      const mode = q('#asExpFmt').value;
      const blob = mode === '24' ? encodeWav(audioBuf, 24) : mode === 'mono16' ? encodeWav(audioBuf, 16, 16000, true) : encodeWav(audioBuf, 16);
      ctx.downloadBlob(blob, `${fileName}-${mode === 'mono16' ? '16k-mono' : mode + 'bit'}.wav`);
    };

    audioBuf = genBuffer('chord'); drawVisuals();
  };
})();
