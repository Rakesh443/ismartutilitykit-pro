/* iSmartUtilityKit v4.0 — Video & GIF Studio Pro (timeline trim, frame capture, storyboard contact sheet, batch frames ZIP, animated GIF89a with boomerang/FPS/loop, audio track extract to WAV, live canvas filters) */
(() => {
  'use strict';
  const T = (window.PK_TOOLS = window.PK_TOOLS || {});

  T['media-video-pro'] = (box, ctx) => {
    let hasRealVideo = false, demoTimer = null, demoPlaying = true, demoTime = 0, demoDur = 4.0;
    let markIn = 0, markOut = 4.0, curT = 0, vidFile = null;
    let fx = { bright: 100, contrast: 100, sat: 100, gray: 0, flipH: false, stamp: true };

    box.innerHTML = `<div class="pro-shell">
      <div class="pro-topbar">
        <div class="toolbar" style="gap:6px">
          <label class="btn btn-sm btn-yellow" style="cursor:pointer">Open Video<input type="file" accept="video/*" id="vpFile" class="sr-only"></label>
          <button type="button" class="btn btn-sm" id="vpDemo">Use Animated Demo</button>
          <button type="button" class="btn btn-sm btn-dark" id="vpPlay">❚❚ Pause</button>
          <button type="button" class="wb-btn" id="vpStepL" title="Back 0.1s">‹</button>
          <button type="button" class="wb-btn" id="vpStepR" title="Forward 0.1s">›</button>
          <span class="mono small" id="vpTime">0.00 / 4.00s</span>
        </div>
        <div class="toolbar" style="gap:5px">
          <button type="button" class="wb-btn" id="vpSetIn">[ Mark In</button>
          <button type="button" class="wb-btn" id="vpSetOut">Mark Out ]</button>
          <span class="badge-pill badge-mint mono" id="vpTrimLbl">0.0s → 4.0s</span>
        </div>
      </div>

      <div class="pro-work-2">
        <div class="pro-video-stage">
          <video id="vpVid" class="hidden" playsinline muted loop crossorigin="anonymous"></video>
          <canvas id="vpCv" width="960" height="540" style="width:100%;max-width:960px;max-height:calc(100vh - 280px);object-fit:contain;border-radius:12px;box-shadow:0 12px 36px rgba(0,0,0,0.45);background:#020617"></canvas>
          <div style="width:100%;max-width:960px;display:flex;flex-direction:column;gap:8px;padding:10px 14px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.12);border-radius:10px">
            <input type="range" id="vpScrub" min="0" max="4" step="0.04" value="0" style="width:100%;accent-color:#facc15">
            <div class="toolbar" style="justify-content:space-between">
              <div class="toolbar" style="gap:10px">
                <span class="small muted">Filters:</span>
                <label class="small">Bright <input type="range" id="vpBr" min="40" max="180" value="100" style="width:76px;vertical-align:middle"></label>
                <label class="small">Contrast <input type="range" id="vpCt" min="40" max="180" value="100" style="width:76px;vertical-align:middle"></label>
                <label class="small">Sat <input type="range" id="vpSa" min="0" max="200" value="100" style="width:76px;vertical-align:middle"></label>
                <label class="check-row small"><input type="checkbox" id="vpFlip">Flip</label>
                <label class="check-row small"><input type="checkbox" id="vpStamp" checked>Timecode</label>
              </div>
              <button type="button" class="wb-btn" id="vpRstFx">Reset</button>
            </div>
          </div>
        </div>

        <aside class="pro-panel">
          <div class="pro-sec"><div class="pro-sec-head"><span>1. Capture Current Frame</span></div>
            <div class="pro-grid-3">
              <button type="button" class="btn btn-sm btn-yellow" id="vpShotPng">PNG</button>
              <button type="button" class="btn btn-sm" id="vpShotJpg">JPG</button>
              <button type="button" class="btn btn-sm" id="vpShotWebp">WebP</button>
            </div>
          </div>
          <div class="pro-sec"><div class="pro-sec-head"><span>2. Storyboard Contact Sheet</span></div>
            <div class="pro-grid-2">
              <label class="small">Cols<input type="number" class="input" id="vpCsC" min="2" max="6" value="3" style="padding:4px"></label>
              <label class="small">Rows<input type="number" class="input" id="vpCsR" min="2" max="6" value="3" style="padding:4px"></label>
            </div>
            <button type="button" class="btn btn-sm btn-dark" id="vpSheet">Generate Contact Sheet PNG</button>
          </div>
          <div class="pro-sec"><div class="pro-sec-head"><span>3. Batch Frames → ZIP</span></div>
            <label class="small">Count <input type="number" class="input" id="vpBfN" min="2" max="40" value="8" style="width:70px;padding:4px"></label>
            <button type="button" class="btn btn-sm" id="vpBatch">Extract Trimmed Frames (.zip)</button>
          </div>
          <div class="pro-sec"><div class="pro-sec-head"><span>4. Animated GIF89a Maker</span></div>
            <div class="pro-grid-2">
              <label class="small">FPS<input type="number" class="input" id="vpGifFps" min="3" max="20" value="10" style="padding:4px"></label>
              <label class="small">Width px<input type="number" class="input" id="vpGifW" min="160" max="760" value="420" style="padding:4px"></label>
            </div>
            <label class="check-row small"><input type="checkbox" id="vpBoom">Boomerang (forward + reverse)</label>
            <button type="button" class="btn btn-sm btn-yellow" id="vpGifGo">Build &amp; Download GIF</button>
          </div>
          <div class="pro-sec"><div class="pro-sec-head"><span>5. Extract Audio Track</span></div>
            <button type="button" class="btn btn-sm" id="vpAudGo">Extract Video Audio → WAV</button>
          </div>
        </aside>
      </div>
      <div class="pro-status"><span id="vpStat">Loaded interactive animated demo clip — open any local .mp4 / .webm / .mov anytime.</span><span>100% offline · zero uploads</span></div>
    </div>`;

    const q = (s) => box.querySelector(s), cv = q('#vpCv'), vid = q('#vpVid');
    const drawDemoAt = (g, w, h, t) => {
      const hue = (t * 60) % 360;
      const bg = g.createLinearGradient(0, 0, w, h); bg.addColorStop(0, `hsl(${hue},68%,18%)`); bg.addColorStop(1, `hsl(${(hue + 85) % 360},72%,36%)`);
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 6; i++) {
        const a = t * 1.4 + i * (Math.PI / 3);
        const cx = w / 2 + Math.cos(a) * 180, cy = h / 2 + Math.sin(a * 1.3) * 90;
        g.fillStyle = `hsla(${(hue + i * 50) % 360}, 92%, 68%, 0.72)`;
        g.beginPath(); g.arc(cx, cy, 42 + Math.sin(t * 3 + i) * 14, 0, Math.PI * 2); g.fill();
      }
      g.fillStyle = '#fff'; g.font = 'bold 34px system-ui, sans-serif'; g.textAlign = 'center';
      g.fillText('iSmartUtilityKit Video Studio Pro', w / 2, h / 2 - 6);
      g.font = '18px ui-monospace, monospace'; g.fillStyle = '#fef08a';
      g.fillText(`Demo Clip · t = ${t.toFixed(2)}s`, w / 2, h / 2 + 30); g.textAlign = 'left';
    };

    const renderFrameTo = (target, t, withStamp = fx.stamp) => {
      const w = target.width, h = target.height, g = target.getContext('2d');
      g.save();
      g.filter = `brightness(${fx.bright}%) contrast(${fx.contrast}%) saturate(${fx.sat}%)${fx.gray ? ' grayscale(100%)' : ''}`;
      if (fx.flipH) { g.translate(w, 0); g.scale(-1, 1); }
      if (hasRealVideo && vid.readyState >= 2) g.drawImage(vid, 0, 0, w, h);
      else drawDemoAt(g, w, h, t);
      g.restore();
      if (withStamp) {
        g.save(); g.fillStyle = 'rgba(0,0,0,0.62)'; g.beginPath(); g.roundRect(12, h - 34, 92, 22, 5); g.fill();
        g.fillStyle = '#fef08a'; g.font = 'bold 12px ui-monospace, monospace'; g.fillText(`${t.toFixed(2)}s`, 22, h - 19); g.restore();
      }
    };
    const seekTo = async (t) => {
      curT = Math.max(0, Math.min(hasRealVideo ? (vid.duration || 4) : demoDur, t));
      if (hasRealVideo) {
        await new Promise((res) => { const done = () => { vid.removeEventListener('seeked', done); res(); }; vid.addEventListener('seeked', done); vid.currentTime = curT; setTimeout(res, 180); });
      }
      renderFrameTo(cv, curT);
      q('#vpScrub').value = curT;
      q('#vpTime').textContent = `${curT.toFixed(2)} / ${(hasRealVideo ? vid.duration || 4 : demoDur).toFixed(2)}s`;
    };
    const loop = () => {
      if (!box.isConnected) { clearInterval(demoTimer); return; }
      if (hasRealVideo) {
        if (!vid.paused) { curT = vid.currentTime; q('#vpScrub').value = curT; q('#vpTime').textContent = `${curT.toFixed(2)} / ${(vid.duration || 4).toFixed(2)}s`; }
        renderFrameTo(cv, curT);
      } else if (demoPlaying) {
        demoTime = (demoTime + 0.04) % demoDur; curT = demoTime; q('#vpScrub').value = curT;
        q('#vpTime').textContent = `${curT.toFixed(2)} / ${demoDur.toFixed(2)}s`;
        renderFrameTo(cv, curT);
      }
    };
    demoTimer = setInterval(loop, 40);

    const updateTrimLbl = () => { q('#vpTrimLbl').textContent = `${markIn.toFixed(1)}s → ${markOut.toFixed(1)}s`; };
    q('#vpSetIn').onclick = () => { markIn = curT; if (markOut <= markIn) markOut = hasRealVideo ? vid.duration : demoDur; updateTrimLbl(); };
    q('#vpSetOut').onclick = () => { markOut = Math.max(markIn + 0.2, curT); updateTrimLbl(); };
    q('#vpPlay').onclick = () => {
      if (hasRealVideo) { if (vid.paused) { vid.play(); q('#vpPlay').textContent = '❚❚ Pause'; } else { vid.pause(); q('#vpPlay').textContent = '▶ Play'; } }
      else { demoPlaying = !demoPlaying; q('#vpPlay').textContent = demoPlaying ? '❚❚ Pause' : '▶ Play'; }
    };
    q('#vpStepL').onclick = () => seekTo(curT - 0.1);
    q('#vpStepR').onclick = () => seekTo(curT + 0.1);
    q('#vpScrub').oninput = (e) => seekTo(Number(e.target.value));
    ['#vpBr', '#vpCt', '#vpSa', '#vpFlip', '#vpStamp'].forEach((s) => {
      q(s).oninput = () => { fx.bright = Number(q('#vpBr').value); fx.contrast = Number(q('#vpCt').value); fx.sat = Number(q('#vpSa').value); fx.flipH = q('#vpFlip').checked; fx.stamp = q('#vpStamp').checked; renderFrameTo(cv, curT); };
    });
    q('#vpRstFx').onclick = () => { fx = { bright: 100, contrast: 100, sat: 100, gray: 0, flipH: false, stamp: true }; q('#vpBr').value = 100; q('#vpCt').value = 100; q('#vpSa').value = 100; q('#vpFlip').checked = false; q('#vpStamp').checked = true; renderFrameTo(cv, curT); };

    const cap = (mime, ext) => { renderFrameTo(cv, curT); cv.toBlob((b) => b && ctx.downloadBlob(b, `frame-${curT.toFixed(2)}s.${ext}`), mime, 0.92); };
    q('#vpShotPng').onclick = () => cap('image/png', 'png');
    q('#vpShotJpg').onclick = () => cap('image/jpeg', 'jpg');
    q('#vpShotWebp').onclick = () => cap('image/webp', 'webp');

    q('#vpSheet').onclick = async () => {
      const cols = Math.max(2, Number(q('#vpCsC').value) || 3), rows = Math.max(2, Number(q('#vpCsR').value) || 3), total = cols * rows;
      const tw = 320, th = Math.round(tw * (cv.height / cv.width)), pad = 8;
      const sheet = document.createElement('canvas'); sheet.width = cols * tw + (cols + 1) * pad; sheet.height = rows * th + (rows + 1) * pad + 34;
      const sg = sheet.getContext('2d'); sg.fillStyle = '#0f172a'; sg.fillRect(0, 0, sheet.width, sheet.height);
      sg.fillStyle = '#f8fafc'; sg.font = 'bold 14px system-ui'; sg.fillText(`Storyboard Contact Sheet (${cols}×${rows}) · ${markIn.toFixed(1)}s → ${markOut.toFixed(1)}s`, pad, 23);
      const tmp = document.createElement('canvas'); tmp.width = tw; tmp.height = th;
      for (let i = 0; i < total; i++) {
        const t = markIn + (i / Math.max(1, total - 1)) * (markOut - markIn);
        await seekTo(t); renderFrameTo(tmp, t, true);
        const c = i % cols, r = Math.floor(i / cols);
        sg.drawImage(tmp, pad + c * (tw + pad), 34 + pad + r * (th + pad));
      }
      sheet.toBlob((b) => b && ctx.downloadBlob(b, 'video-contact-sheet.png'));
    };

    q('#vpBatch').onclick = async () => {
      if (!window.JSZip) return;
      const n = Math.max(2, Math.min(40, Number(q('#vpBfN').value) || 8)), z = new window.JSZip();
      for (let i = 0; i < n; i++) {
        const t = markIn + (i / Math.max(1, n - 1)) * (markOut - markIn);
        await seekTo(t); renderFrameTo(cv, t);
        const bl = await new Promise((r) => cv.toBlob(r, 'image/png'));
        z.file(`frame-${String(i + 1).padStart(3, '0')}.png`, bl);
      }
      ctx.downloadBlob(await z.generateAsync({ type: 'blob' }), `video-frames-${n}.zip`);
    };

    q('#vpGifGo').onclick = async () => {
      if (!window.gifenc) return ctx.toast('gifenc library not loaded');
      const { GIFEncoder, quantize, applyPalette } = window.gifenc;
      const fps = Math.max(3, Math.min(20, Number(q('#vpGifFps').value) || 10));
      const w = Math.max(160, Math.min(760, Number(q('#vpGifW').value) || 420));
      const h = Math.round(w * (cv.height / cv.width));
      const dur = Math.max(0.4, markOut - markIn), step = 1 / fps;
      const times = []; for (let t = markIn; t <= markOut; t += step) times.push(t);
      if (q('#vpBoom').checked && times.length > 2) times.push(...times.slice(1, -1).reverse());
      const fc = document.createElement('canvas'); fc.width = w; fc.height = h;
      const gif = GIFEncoder();
      q('#vpStat').textContent = `Encoding ${times.length} GIF frames…`;
      for (const t of times) {
        await seekTo(t); renderFrameTo(fc, t, false);
        const data = fc.getContext('2d').getImageData(0, 0, w, h).data;
        const pal = quantize(data, 128), idx = applyPalette(data, pal);
        gif.writeFrame(idx, w, h, { palette: pal, delay: Math.round(1000 / fps) });
      }
      gif.finish();
      const bytes = gif.bytes();
      ctx.downloadBlob(new Blob([bytes], { type: 'image/gif' }), 'studio-export.gif');
      q('#vpStat').textContent = `✓ Exported GIF (${times.length} frames, ${ctx.fmtBytes(bytes.byteLength)})`;
    };

    q('#vpAudGo').onclick = async () => {
      if (!vidFile) return ctx.toast('Open a real video file with audio first');
      try {
        const ac = new (window.AudioContext || window.webkitAudioContext)();
        const ab = await ac.decodeAudioData(await vidFile.arrayBuffer()); ac.close?.();
        const ch = Math.min(2, ab.numberOfChannels), len = ab.length, sr = ab.sampleRate;
        const out = new ArrayBuffer(44 + len * ch * 2), dv = new DataView(out);
        const wr = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
        wr(0, 'RIFF'); dv.setUint32(4, 36 + len * ch * 2, true); wr(8, 'WAVE'); wr(12, 'fmt ');
        dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, ch, true); dv.setUint32(24, sr, true);
        dv.setUint32(28, sr * ch * 2, true); dv.setUint16(32, ch * 2, true); dv.setUint16(34, 16, true);
        wr(36, 'data'); dv.setUint32(40, len * ch * 2, true);
        let pos = 44; for (let i = 0; i < len; i++) for (let c = 0; c < ch; c++) { const v = Math.max(-1, Math.min(1, ab.getChannelData(c)[i])); dv.setInt16(pos, v < 0 ? v * 0x8000 : v * 0x7FFF, true); pos += 2; }
        ctx.downloadBlob(new Blob([out], { type: 'audio/wav' }), vidFile.name.replace(/\.[^.]+$/, '') + '.wav');
      } catch (e) { ctx.toast('No decodable audio track: ' + e.message); }
    };

    q('#vpFile').onchange = (e) => {
      const f = e.target.files?.[0]; if (!f) return; vidFile = f; hasRealVideo = true;
      vid.src = URL.createObjectURL(f);
      vid.onloadedmetadata = () => {
        cv.width = Math.min(960, vid.videoWidth || 760); cv.height = Math.round(cv.width * ((vid.videoHeight || 428) / Math.max(1, vid.videoWidth || 760)));
        q('#vpScrub').max = vid.duration || 4; markIn = 0; markOut = vid.duration || 4; updateTrimLbl();
        vid.play(); q('#vpStat').textContent = `Loaded ${f.name} · ${vid.videoWidth}×${vid.videoHeight} · ${vid.duration.toFixed(2)}s`;
      };
    };
    q('#vpDemo').onclick = () => { hasRealVideo = false; vidFile = null; vid.pause(); cv.width = 760; cv.height = 428; markIn = 0; markOut = 4; q('#vpScrub').max = 4; updateTrimLbl(); demoPlaying = true; q('#vpPlay').textContent = '❚❚ Pause'; };
  };
})();
