/* iSmartUtilityKit Tools D — Files (+1), Utilities (+2), Business (+4), Social (+2), Media (+3) = 12 new working studios */
(() => {
  'use strict';
  const T = (window.PK_TOOLS = window.PK_TOOLS || {});

  const CUR_SYM = { INR: '₹', USD: '$', EUR: '€', GBP: '£' };
  const CUR_PDF = { INR: 'Rs. ', USD: '$', EUR: 'EUR ', GBP: 'GBP ' };

  function numberToWords(n) {
    n = Math.floor(Math.max(0, Number(n) || 0));
    if (n === 0) return 'Zero';
    const a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
    const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
    const sub = (x) => x < 20 ? a[x] : x < 100 ? b[Math.floor(x / 10)] + (x % 10 ? ' ' + a[x % 10] : '') : a[Math.floor(x / 100)] + ' Hundred' + (x % 100 ? ' ' + sub(x % 100) : '');
    const parts = [];
    if (n >= 1e7) { parts.push(sub(Math.floor(n / 1e7)) + ' Crore'); n %= 1e7; }
    if (n >= 1e5) { parts.push(sub(Math.floor(n / 1e5)) + ' Lakh'); n %= 1e5; }
    if (n >= 1000) { parts.push(sub(Math.floor(n / 1000)) + ' Thousand'); n %= 1000; }
    if (n > 0) parts.push(sub(n));
    return parts.join(' ');
  }

  function makeSyntheticWavBlob(seconds = 4, sr = 44100) {
    const n = Math.floor(sr * seconds), ch = 2;
    const ab = new ArrayBuffer(44 + n * ch * 2), dv = new DataView(ab);
    const wr = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
    wr(0, 'RIFF'); dv.setUint32(4, 36 + n * ch * 2, true); wr(8, 'WAVE');
    wr(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, ch, true);
    dv.setUint32(24, sr, true); dv.setUint32(28, sr * ch * 2, true); dv.setUint16(32, ch * 2, true); dv.setUint16(34, 16, true);
    wr(36, 'data'); dv.setUint32(40, n * ch * 2, true);
    const freqs = [261.63, 329.63, 392.0, 523.25];
    for (let i = 0; i < n; i++) {
      const t = i / sr, f = freqs[Math.floor(t) % freqs.length], env = Math.min(1, t * 8) * Math.min(1, (seconds - t) * 4);
      const sL = Math.sin(2 * Math.PI * f * t) * 0.45 * env;
      const sR = Math.sin(2 * Math.PI * (f * 1.004) * t) * 0.35 * env;
      dv.setInt16(44 + i * 4, Math.max(-1, Math.min(1, sL)) * 32767, true);
      dv.setInt16(44 + i * 4 + 2, Math.max(-1, Math.min(1, sR)) * 32767, true);
    }
    return new Blob([ab], { type: 'audio/wav' });
  }

  function makeDemoFrameCanvas(tNorm, w = 480, h = 270) {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d');
    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#1e1d1b'); bg.addColorStop(1, '#2f3e6e');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    // Floating pastel tiles + moving dot
    const cols = ['#f3b1a8', '#f6dc84', '#aee3c6', '#a9b5ef'];
    cols.forEach((c, i) => {
      const ang = tNorm * Math.PI * 2 + (i * Math.PI) / 2;
      const x = w / 2 + Math.cos(ang) * 90 - 24;
      const y = h / 2 + Math.sin(ang) * 52 - 24;
      g.fillStyle = c; g.beginPath(); g.roundRect(x, y, 48, 48, 12); g.fill();
    });
    g.fillStyle = '#f7f5f0'; g.font = 'bold 20px system-ui, sans-serif';
    g.fillText('iSmartUtilityKit Demo Clip', 20, 36);
    g.font = '13px ui-monospace, monospace';
    g.fillStyle = '#f6dc84';
    g.fillText(`t = ${(tNorm * 2.0).toFixed(2)}s`, 20, h - 18);
    // Progress bar
    g.fillStyle = 'rgba(255,255,255,0.2)'; g.fillRect(20, h - 42, w - 40, 6);
    g.fillStyle = '#aee3c6'; g.fillRect(20, h - 42, (w - 40) * tNorm, 6);
    return cv;
  }

  // ==================== 17. BATCH IMAGE PROCESSOR ====================
  T['batch-images'] = (box, ctx) => {
    const queue = []; // { name, size, img }
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <label class="btn btn-sm btn-yellow">Add images<input type="file" accept="image/*" multiple id="biFiles" class="sr-only"></label>
        <button type="button" class="btn btn-sm" id="biSample">Add 4 sample images</button>
        <button type="button" class="btn btn-sm btn-dark" id="biZip">Process &amp; Download ZIP</button>
      </div>
      <div class="studio-grid-3" style="grid-template-columns:1fr 1fr 1fr">
        <div class="field-group"><label>Output format</label><select class="select" id="biFmt"><option value="image/webp">WebP</option><option value="image/jpeg">JPEG</option><option value="image/png">PNG</option></select></div>
        <div class="field-group"><label>Max width (px)</label><input type="number" class="input" id="biMaxW" value="1200" min="64" max="4096"></div>
        <div class="field-group"><label>Rename pattern</label><input class="input" id="biPat" value="{name}-{n}" placeholder="{name}-{n}"></div>
      </div>
      <div class="field-group"><label>Quality</label><div class="slider-row"><input type="range" id="biQ" min="20" max="100" value="80"><span class="slider-val" id="biQV">80%</span></div></div>
      <div class="ws-list" id="biList"></div>
      <div class="status-bar"><span id="biStat">0 images queued</span></div>
    </div>`;

    const drawList = () => {
      box.querySelector('#biList').innerHTML = queue.length ? queue.map((q, i) => `<div class="ws-row"><strong>${i + 1}. ${ctx.esc(q.name)}</strong><span class="mono small muted">${q.w}×${q.h} · ${ctx.fmtBytes(q.size)}</span><button type="button" class="btn btn-sm btn-danger" data-x="${i}" style="margin-left:auto">✕</button></div>`).join('') : '<div class="empty-striped">Queue multiple images to bulk resize, rename, convert, and ZIP locally.</div>';
      box.querySelectorAll('[data-x]').forEach((b) => b.onclick = () => { queue.splice(+b.dataset.x, 1); drawList(); });
      box.querySelector('#biStat').textContent = `${queue.length} image(s) queued · Total input ${ctx.fmtBytes(queue.reduce((s, x) => s + x.size, 0))}`;
    };

    const addSample = async () => {
      const cols = ['#f3b1a8', '#f6dc84', '#aee3c6', '#a9b5ef'];
      for (let i = 0; i < 4; i++) {
        const cv = document.createElement('canvas'); cv.width = 960; cv.height = 640;
        const g = cv.getContext('2d');
        g.fillStyle = cols[i]; g.fillRect(0, 0, 960, 640);
        g.fillStyle = '#2a2723'; g.font = 'bold 54px system-ui, sans-serif'; g.fillText(`Batch Photo ${i + 1}`, 70, 340);
        const bl = await new Promise((r) => cv.toBlob(r, 'image/png'));
        const im = new Image(); const u = URL.createObjectURL(bl);
        await new Promise((r) => { im.onload = r; im.src = u; }); URL.revokeObjectURL(u);
        queue.push({ name: `photo_${i + 1}.png`, size: bl.size, w: 960, h: 640, img: im });
      }
      drawList();
    };

    box.querySelector('#biQ').oninput = () => box.querySelector('#biQV').textContent = `${box.querySelector('#biQ').value}%`;
    box.querySelector('#biSample').onclick = addSample;
    box.querySelector('#biFiles').onchange = async (e) => {
      for (const f of Array.from(e.target.files || [])) {
        const im = new Image(); const u = URL.createObjectURL(f);
        await new Promise((r) => { im.onload = r; im.src = u; }); URL.revokeObjectURL(u);
        queue.push({ name: f.name, size: f.size, w: im.naturalWidth, h: im.naturalHeight, img: im });
      }
      drawList();
    };
    box.querySelector('#biZip').onclick = async () => {
      if (!queue.length) return ctx.toast('Add images first');
      const mime = box.querySelector('#biFmt').value, ext = mime.split('/')[1] === 'jpeg' ? 'jpg' : mime.split('/')[1];
      const maxW = +box.querySelector('#biMaxW').value || 1200;
      const q = +box.querySelector('#biQ').value / 100;
      const pat = box.querySelector('#biPat').value.trim() || '{name}-{n}';
      const zip = new window.JSZip();
      let totalIn = 0, totalOut = 0;
      for (let i = 0; i < queue.length; i++) {
        const it = queue[i]; totalIn += it.size;
        const sc = Math.min(1, maxW / it.w);
        const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(it.w * sc)); cv.height = Math.max(1, Math.round(it.h * sc));
        const g = cv.getContext('2d');
        if (mime === 'image/jpeg') { g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); }
        g.drawImage(it.img, 0, 0, cv.width, cv.height);
        const bl = await new Promise((r) => cv.toBlob(r, mime, q));
        totalOut += bl.size;
        const base = it.name.replace(/\.[^.]+$/, '');
        const fname = pat.replace(/\{name\}/g, base).replace(/\{n\}/g, String(i + 1).padStart(2, '0')) + `.${ext}`;
        zip.file(fname, bl);
      }
      const zbl = await zip.generateAsync({ type: 'blob' });
      const saved = totalIn ? Math.round((1 - totalOut / totalIn) * 100) : 0;
      box.querySelector('#biStat').textContent = `Done! ${ctx.fmtBytes(totalIn)} → ${ctx.fmtBytes(totalOut)} (${saved >= 0 ? `-${saved}%` : `+${Math.abs(saved)}%`}) · ZIP ${ctx.fmtBytes(zbl.size)}`;
      ctx.downloadBlob(zbl, 'batch-images.zip');
    };
    addSample();
  };

  // ==================== 18. COMPOUND INTEREST & SIP CALCULATOR ====================
  T['compound-interest'] = (box, ctx) => {
    box.innerHTML = `<div class="studio-grid-2">
      <div class="studio-card">
        <div class="studio-grid-2">
          <div class="field-group"><label>Currency</label><select class="select" id="ciCur"><option value="INR">INR (₹)</option><option value="USD">USD ($)</option><option value="EUR">EUR (€)</option></select></div>
          <div class="field-group"><label>Compounding</label><select class="select" id="ciFreq"><option value="12" selected>Monthly</option><option value="4">Quarterly</option><option value="1">Annually</option></select></div>
          <div class="field-group"><label>Initial lump sum</label><input type="number" class="input" id="ciP" value="100000" min="0"></div>
          <div class="field-group"><label>Monthly contribution (SIP)</label><input type="number" class="input" id="ciSip" value="10000" min="0"></div>
          <div class="field-group"><label>Annual return (%)</label><input type="number" class="input" id="ciR" value="12" step="0.1" min="0" max="60"></div>
          <div class="field-group"><label>Years</label><input type="number" class="input" id="ciY" value="10" min="1" max="50"></div>
          <div class="field-group"><label>Annual inflation (%) — optional</label><input type="number" class="input" id="ciInf" value="0" step="0.5" min="0" max="25"></div>
        </div>
        <button type="button" class="btn btn-sm btn-yellow" id="ciCsv" style="align-self:flex-start">Download schedule CSV</button>
      </div>
      <div class="studio-card">
        <div id="ciKpis" class="status-bar" style="font-size:13.5px"></div>
        <div id="ciChart"></div>
      </div>
    </div>
    <div class="studio-card" style="margin-top:12px"><strong>Year-by-Year Schedule</strong><div class="data-table-wrap" id="ciTable"></div></div>`;

    let rows = [];
    const fmt = (cur, n) => `${CUR_SYM[cur] || ''}${Math.round(n).toLocaleString('en-IN')}`;
    const run = () => {
      const cur = box.querySelector('#ciCur').value;
      const freq = +box.querySelector('#ciFreq').value;
      const P = Math.max(0, +box.querySelector('#ciP').value || 0);
      const sip = Math.max(0, +box.querySelector('#ciSip').value || 0);
      const rAnn = Math.max(0, +box.querySelector('#ciR').value || 0) / 100;
      const years = Math.min(50, Math.max(1, +box.querySelector('#ciY').value || 10));
      const inf = Math.max(0, +box.querySelector('#ciInf').value || 0) / 100;
      const effMonthly = Math.pow(1 + rAnn / freq, freq / 12) - 1;

      let bal = P, inv = P; rows = [];
      for (let y = 1; y <= years; y++) {
        for (let m = 0; m < 12; m++) { bal = bal * (1 + effMonthly) + sip; inv += sip; }
        const realBal = inf > 0 ? bal / Math.pow(1 + inf, y) : bal;
        rows.push({ y, inv, interest: bal - inv, total: bal, realBal });
      }
      const last = rows[rows.length - 1];
      box.querySelector('#ciKpis').innerHTML = `<span>Invested: <strong>${fmt(cur, last.inv)}</strong></span><span>Est. Returns: <strong style="color:#12804a">${fmt(cur, last.interest)}</strong></span><span>Total Value: <strong>${fmt(cur, last.total)}</strong></span>${inf > 0 ? `<span>Real (Inflation-Adj.): <strong>${fmt(cur, last.realBal)}</strong></span>` : ''}`;

      const W = 460, H = 190, maxV = Math.max(1, last.total), bw = Math.max(4, Math.floor((W - 40) / rows.length) - 4);
      const bars = rows.map((r, i) => {
        const x = 28 + i * ((W - 40) / rows.length);
        const hTot = (r.total / maxV) * (H - 30), hInv = (r.inv / maxV) * (H - 30);
        return `<rect x="${x}" y="${H - 18 - hTot}" width="${bw}" height="${hTot}" rx="2" fill="#aee3c6"/><rect x="${x}" y="${H - 18 - hInv}" width="${bw}" height="${hInv}" rx="2" fill="#3554f5"/>`;
      }).join('');
      box.querySelector('#ciChart').innerHTML = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto">${bars}<text x="28" y="14" font-size="11" fill="currentColor">■ Invested   </text><text x="108" y="14" font-size="11" fill="#12804a">■ Interest / Gains</text></svg>`;
      box.querySelector('#ciTable').innerHTML = `<table class="data-table"><thead><tr><th>Year</th><th>Invested</th><th>Interest</th><th>Balance</th>${inf > 0 ? '<th>Real Value</th>' : ''}</tr></thead><tbody>${rows.map((r) => `<tr><td>${r.y}</td><td>${fmt(cur, r.inv)}</td><td>${fmt(cur, r.interest)}</td><td><strong>${fmt(cur, r.total)}</strong></td>${inf > 0 ? `<td>${fmt(cur, r.realBal)}</td>` : ''}</tr>`).join('')}</tbody></table>`;
    };
    ['ciCur', 'ciFreq', 'ciP', 'ciSip', 'ciR', 'ciY', 'ciInf'].forEach((id) => box.querySelector(`#${id}`).oninput = run);
    box.querySelector('#ciCsv').onclick = () => ctx.downloadText(['Year,Invested,Interest,Balance,RealBalance'].concat(rows.map((r) => `${r.y},${Math.round(r.inv)},${Math.round(r.interest)},${Math.round(r.total)},${Math.round(r.realBal)}`)).join('\n'), 'compound-schedule.csv', 'text/csv');
    run();
  };

  // ==================== 19. ASPECT RATIO CALCULATOR ====================
  T['aspect-ratio'] = (box, ctx) => {
    const gcd = (a, b) => b === 0 ? a : gcd(b, a % b);
    box.innerHTML = `<div class="studio-grid-2">
      <div class="studio-card">
        <div class="toolbar">${[['16:9', 1920, 1080], ['9:16', 1080, 1920], ['4:3', 1440, 1080], ['1:1', 1080, 1080], ['21:9', 2560, 1080], ['OG', 1200, 630]].map(([l, w, h]) => `<button type="button" class="btn btn-sm" data-p="${w}x${h}">${l}</button>`).join('')}</div>
        <div class="studio-grid-2">
          <div class="field-group"><label>Width (px)</label><input type="number" class="input" id="arW" value="1920" min="1"></div>
          <div class="field-group"><label>Height (px)</label><input type="number" class="input" id="arH" value="1080" min="1"></div>
        </div>
        <div class="status-bar"><span id="arRes">Ratio: 16:9</span><span id="arDec">1.78 : 1</span></div>
        <div class="field-group"><label>Lock ratio &amp; scale to new Width</label><input type="number" class="input" id="arNewW" value="1280" min="1"><div class="small muted" id="arOut">→ 1280 × 720</div></div>
      </div>
      <div class="studio-card"><div class="preview-box"><div id="arBox" style="background:var(--blue);border:2px solid var(--ink);border-radius:10px;display:flex;align-items:center;justify-content:center;font-weight:800;color:#111">16:9</div></div></div>
    </div>`;
    const upd = () => {
      const w = Math.max(1, Math.round(+box.querySelector('#arW').value || 1));
      const h = Math.max(1, Math.round(+box.querySelector('#arH').value || 1));
      const d = gcd(w, h), rw = w / d, rh = h / d;
      box.querySelector('#arRes').textContent = `Ratio: ${rw}:${rh}`;
      box.querySelector('#arDec').textContent = `${(w / h).toFixed(3)} : 1`;
      const nw = Math.max(1, Math.round(+box.querySelector('#arNewW').value || 1));
      box.querySelector('#arOut').textContent = `→ ${nw} × ${Math.round((nw * h) / w)} px`;
      const sc = Math.min(220 / w, 160 / h);
      const b = box.querySelector('#arBox'); b.style.width = `${Math.max(40, Math.round(w * sc))}px`; b.style.height = `${Math.max(30, Math.round(h * sc))}px`; b.textContent = `${rw}:${rh}`;
    };
    box.querySelectorAll('[data-p]').forEach((b) => b.onclick = () => { const [w, h] = b.dataset.p.split('x'); box.querySelector('#arW').value = w; box.querySelector('#arH').value = h; upd(); });
    ['arW', 'arH', 'arNewW'].forEach((id) => box.querySelector(`#${id}`).oninput = upd);
    upd();
  };

  // Shared multi-page A4 PDF helper for Business document utilities
  async function createPaginatedPdf(B, brand, title, subtitle, metaLine, colDefs, rows, drawTotalsFn) {
    const { PDFDocument, rgb } = window.PDFLib;
    const doc = await PDFDocument.create();
    const tableX = 32, tableW = 531, pad = 4;
    const totalW = colDefs.reduce((s, c) => s + c.w, 0);
    let cx = tableX;
    const layout = colDefs.map((c) => { const width = (c.w / totalW) * tableW; const o = { ...c, x: cx, width }; cx += width; return o; });

    const allPages = [];
    let p = doc.addPage([595, 842]);
    allPages.push(p);
    let { contentTopY, f, b, accent } = await B.drawPdfBranding(doc, p, brand, title, subtitle);
    let y = contentTopY;

    const drawHeader = () => {
      p.drawRectangle({ x: tableX, y: y - 6, width: tableW, height: 22, color: accent, opacity: 0.12 });
      layout.forEach((c) => {
        p.drawText(B.pdfSafe(c.label).slice(0, Math.max(4, Math.floor((c.width - pad * 2) / 5.2))), { x: c.x + pad, y, size: 8.5, font: b });
      });
      y -= 24;
    };

    const addContPage = async (withTableHead = true) => {
      p = doc.addPage([595, 842]);
      allPages.push(p);
      const m = await B.drawPdfBranding(doc, p, brand, title, `${subtitle.split('|')[0].trim()} (cont.)`);
      y = m.contentTopY;
      if (withTableHead) drawHeader();
    };

    if (metaLine) {
      p.drawText(B.pdfSafe(metaLine.left), { x: 36, y, size: 11, font: b });
      if (metaLine.right) p.drawText(B.pdfSafe(metaLine.right), { x: 420, y, size: 10.5, font: b, color: metaLine.rightColor || rgb(0.25, 0.25, 0.28) });
      y -= 32;
    }
    drawHeader();

    for (const cells of rows) {
      if (y - 20 < 96) await addContPage(true);
      layout.forEach((c, ci) => {
        const raw = String(cells[ci] ?? '');
        const maxChars = Math.max(4, Math.floor((c.width - pad * 2) / 4.7));
        p.drawText(B.pdfSafe(raw).slice(0, maxChars), { x: c.x + pad, y, size: 9, font: c.bold ? b : f });
      });
      y -= 20;
      p.drawLine({ start: { x: tableX, y: y + 8 }, end: { x: tableX + tableW, y: y + 8 }, thickness: 0.4, color: rgb(0.88, 0.88, 0.9) });
    }

    const accentHex = brand.accent || '#3554f5';
    const hc = accentHex.replace('#', '');
    const r0 = parseInt(hc.slice(0, 2), 16) || 53, g0 = parseInt(hc.slice(2, 4), 16) || 84, b0 = parseInt(hc.slice(4, 6), 16) || 245;
    const onAccent = (0.2126 * r0 + 0.7152 * g0 + 0.0722 * b0) < 150 ? rgb(1, 1, 1) : rgb(0.1, 0.1, 0.1);

    if (drawTotalsFn) {
      if (y - 98 < 92) await addContPage(false);
      drawTotalsFn({ p, y: y - 10, f, b, accent, rgb, onAccent });
    }
    if (allPages.length > 1) {
      allPages.forEach((pg, pi) => pg.drawText(`Page ${pi + 1} of ${allPages.length}`, { x: 500, y: 74, size: 7.5, font: f, color: rgb(0.45, 0.45, 0.5) }));
    }
    return await doc.save();
  }

  // ==================== 20. RECEIPT GENERATOR (Branded + Multi-Item & Multi-Page PDF) ====================
  T['receipt-generator'] = (box, ctx) => {
    const B = window.PK_BRAND;
    const brand = B.loadBrand();
    const items = [{ d: 'Filter Coffee', q: 2, p: 180 }, { d: 'Sourdough Toast', q: 1, p: 240 }];
    box.innerHTML = `<div class="studio-card">
      <div id="rcBrandSlot"></div>
      <div class="toolbar" style="justify-content:space-between">
        <div class="toolbar"><button type="button" class="btn btn-sm btn-yellow" id="rcAddToolbar">+ Add Item</button></div>
        <div class="toolbar"><button type="button" class="btn btn-sm" onclick="window.print()">Print</button><button type="button" class="btn btn-sm btn-accent" id="rcPdf">Download PDF</button></div>
      </div>
      <div class="studio-grid-2">
        <div style="display:flex;flex-direction:column;gap:10px">
          <div class="studio-grid-2">
            <div class="field-group"><label>Receipt #</label><input class="input" id="rcNo" value="RCP-2026-081"></div>
            <div class="field-group"><label>Received From</label><input class="input" id="rcFrom" value="Walk-in Customer"></div>
            <div class="field-group"><label>Payment Method</label><select class="select" id="rcPay"><option>UPI</option><option>Card</option><option>Cash</option><option>Bank Transfer</option></select></div>
            <div class="field-group"><label>Currency</label><select class="select" id="rcCur"><option value="INR">INR (₹)</option><option value="USD">USD ($)</option><option value="EUR">EUR (€)</option><option value="GBP">GBP (£)</option></select></div>
            <div class="field-group"><label>Tax (%)</label><input type="number" class="input" id="rcTax" value="5" min="0"></div>
            <div class="field-group"><label>Tip (optional)</label><input type="number" class="input" id="rcTip" value="0" min="0"></div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding-top:8px;border-top:1px solid var(--edge)">
            <strong style="font-size:13px" id="rcItemsTitle">Items / Products (2)</strong>
            <button type="button" class="btn btn-sm btn-yellow" id="rcAddTop">+ Add Item</button>
          </div>
          <div id="rcItems" style="display:flex;flex-direction:column;gap:8px"></div>
          <button type="button" class="btn btn-yellow" id="rcAddBottom" style="width:100%;justify-content:center;border-style:dashed">+ Add Another Item / Product</button>
        </div>
        <div class="inv-paper" id="rcPreview" style="overflow:hidden"></div>
      </div>
    </div>`;

    const calc = () => {
      const sub = items.reduce((s, it) => s + (+it.q || 0) * (+it.p || 0), 0);
      const tax = sub * ((+box.querySelector('#rcTax').value || 0) / 100);
      const tip = +box.querySelector('#rcTip').value || 0;
      return { sub, tax, tip, total: sub + tax + tip };
    };
    const drawPrev = () => {
      const cur = box.querySelector('#rcCur').value, sym = CUR_SYM[cur], c = calc(), col = brand.accent || '#3554f5';
      box.querySelector('#rcPreview').innerHTML = `
        ${B.renderHeaderHtml(brand, 'RECEIPT', `${box.querySelector('#rcNo').value} · ${new Date().toLocaleDateString()}`, ctx.esc)}
        <div style="display:flex;justify-content:space-between;background:#f8fafc;padding:9px 12px;border-radius:8px;border:1px solid #e4e4e7">
          <div><div class="small" style="color:#64748b;font-weight:700">RECEIVED FROM</div><strong>${ctx.esc(box.querySelector('#rcFrom').value)}</strong></div>
          <div style="text-align:right"><div class="small" style="color:#64748b;font-weight:700">PAID VIA</div><strong>${ctx.esc(box.querySelector('#rcPay').value)}</strong></div>
        </div>
        <table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr style="border-bottom:2px solid ${col};background:${col}12"><th style="text-align:left;padding:6px">Item</th><th>Qty</th><th style="text-align:right;padding:6px">Rate</th><th style="text-align:right;padding:6px">Amount</th></tr></thead><tbody>${items.map((it) => `<tr><td style="padding:6px;border-bottom:1px solid #eee">${ctx.esc(it.d)}</td><td style="text-align:center;border-bottom:1px solid #eee">${it.q}</td><td style="text-align:right;padding:6px;border-bottom:1px solid #eee">${sym}${(+it.p || 0).toFixed(2)}</td><td style="text-align:right;padding:6px;border-bottom:1px solid #eee;font-weight:600">${sym}${(it.q * it.p).toFixed(2)}</td></tr>`).join('')}</tbody></table>
        <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:12px">
          <div class="inv-stamp" style="position:static;display:inline-block;padding:4px 12px;font-size:13px">PAID</div>
          <div style="text-align:right;line-height:1.6">Subtotal: ${sym}${c.sub.toFixed(2)}<br>Tax: ${sym}${c.tax.toFixed(2)}${c.tip ? `<br>Tip: ${sym}${c.tip.toFixed(2)}` : ''}<br><strong style="font-size:16px;color:${col}">TOTAL PAID: ${sym}${c.total.toFixed(2)}</strong></div>
        </div>
        ${B.renderFooterHtml(brand, `Payment method: <strong>${ctx.esc(box.querySelector('#rcPay').value)}</strong>`, ctx.esc)}`;
    };
    const draw = () => {
      box.querySelector('#rcItemsTitle').textContent = `Items / Products (${items.length})`;
      box.querySelector('#rcItems').innerHTML = items.map((it, i) => `
        <div class="card" style="padding:9px;display:flex;flex-direction:column;gap:6px;background:var(--field)">
          <div style="display:flex;gap:5px;align-items:center">
            <span class="mono small muted" style="min-width:18px;font-weight:700">#${i + 1}</span>
            <input class="input" data-i="${i}" data-f="d" value="${ctx.esc(it.d)}" placeholder="Product / item name" style="flex:1;padding:5px 7px;font-size:12.5px;font-weight:600">
            <button type="button" class="btn btn-sm" data-dup="${i}" title="Duplicate item" style="padding:4px 7px">⧉</button>
            <button type="button" class="btn btn-sm btn-danger" data-x="${i}" title="Remove item" style="padding:4px 8px">×</button>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
            <label class="small" style="display:flex;flex-direction:column;gap:2px"><span class="muted" style="font-size:10px">Qty</span><input class="input" type="number" data-i="${i}" data-f="q" value="${it.q}" style="padding:4px 6px;font-size:12px"></label>
            <label class="small" style="display:flex;flex-direction:column;gap:2px"><span class="muted" style="font-size:10px">Rate</span><input class="input" type="number" data-i="${i}" data-f="p" value="${it.p}" style="padding:4px 6px;font-size:12px"></label>
          </div>
        </div>`).join('');
      box.querySelectorAll('#rcItems input').forEach((inp) => inp.oninput = () => { items[+inp.dataset.i][inp.dataset.f] = inp.dataset.f === 'd' ? inp.value : (+inp.value || 0); drawPrev(); });
      box.querySelectorAll('#rcItems [data-dup]').forEach((b) => b.onclick = () => { const i = +b.dataset.dup; items.splice(i + 1, 0, { ...items[i] }); draw(); ctx.toast(`Duplicated item #${i + 1}`); });
      box.querySelectorAll('#rcItems [data-x]').forEach((b) => b.onclick = () => { if (items.length <= 1) return ctx.toast('Keep at least 1 item'); items.splice(+b.dataset.x, 1); draw(); });
      drawPrev();
    };
    const addItem = () => {
      items.push({ d: '', q: 1, p: 0 }); draw();
      const inps = box.querySelectorAll('#rcItems [data-f="d"]');
      const last = inps[inps.length - 1]; if (last) { last.focus(); last.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    };
    B.mountBrandControls(box.querySelector('#rcBrandSlot'), brand, drawPrev, ctx, false);
    box.querySelector('#rcAddToolbar').onclick = addItem;
    box.querySelector('#rcAddTop').onclick = addItem;
    box.querySelector('#rcAddBottom').onclick = addItem;
    ['rcNo', 'rcFrom', 'rcPay', 'rcCur', 'rcTax', 'rcTip'].forEach((id) => box.querySelector(`#${id}`).oninput = drawPrev);
    box.querySelector('#rcPdf').onclick = async () => {
      try {
        const cur = box.querySelector('#rcCur').value, sym = CUR_PDF[cur];
        const { sub, tax, tip, total } = calc();
        const saved = await createPaginatedPdf(
          B, brand, 'RECEIPT', `${box.querySelector('#rcNo').value} | ${new Date().toLocaleDateString()}`,
          { left: `Received From: ${box.querySelector('#rcFrom').value}`, right: `PAID via ${box.querySelector('#rcPay').value}`, rightColor: window.PDFLib.rgb(0.07, 0.5, 0.29) },
          [{ label: 'Item', w: 3.1, bold: true }, { label: 'Qty', w: 0.6 }, { label: 'Rate', w: 1.0 }, { label: 'Amount', w: 1.1, bold: true }],
          items.map((it) => [it.d, it.q, `${sym}${(+it.p || 0).toFixed(2)}`, `${sym}${(it.q * it.p).toFixed(2)}`]),
          ({ p, y, f, b, accent, onAccent }) => {
            p.drawText(`Subtotal: ${sym}${sub.toFixed(2)}`, { x: 382, y, size: 10, font: f });
            p.drawText(`Tax: ${sym}${tax.toFixed(2)}${tip ? `  |  Tip: ${sym}${tip.toFixed(2)}` : ''}`, { x: 382, y: y - 16, size: 10, font: f });
            p.drawRectangle({ x: 372, y: y - 48, width: 191, height: 26, color: accent });
            p.drawText(`TOTAL PAID: ${sym}${total.toFixed(2)}`, { x: 382, y: y - 40, size: 11, font: b, color: onAccent });
          }
        );
        ctx.downloadBlob(new Blob([saved], { type: 'application/pdf' }), `${box.querySelector('#rcNo').value || 'receipt'}.pdf`.toLowerCase());
      } catch (e) { ctx.toast('PDF export failed: ' + e.message); }
    };
    draw();
  };

  // ==================== 21. SIMPLE BILL GENERATOR (Branded + Multi-Item & Multi-Page PDF) ====================
  T['bill-generator'] = (box, ctx) => {
    const B = window.PK_BRAND;
    const brand = B.loadBrand();
    const lines = [{ d: 'Wireless Mouse', q: 2, r: 650 }, { d: 'USB-C Hub', q: 1, r: 1200 }];
    box.innerHTML = `<div class="studio-card">
      <div id="blBrandSlot"></div>
      <div class="toolbar" style="justify-content:space-between">
        <div class="toolbar"><button type="button" class="btn btn-sm btn-yellow" id="blAddToolbar">+ Add Item</button></div>
        <div class="toolbar"><button type="button" class="btn btn-sm" onclick="window.print()">Print</button><button type="button" class="btn btn-sm btn-accent" id="blPdf">Download PDF</button></div>
      </div>
      <div class="studio-grid-2">
        <div style="display:flex;flex-direction:column;gap:10px">
          <div class="studio-grid-2">
            <div class="field-group"><label>Bill / Memo #</label><input class="input" id="blNo" value="MEMO-2026-104"></div>
            <div class="field-group"><label>Customer</label><input class="input" id="blCust" value="Aarav Sharma"></div>
            <div class="field-group"><label>Currency</label><select class="select" id="blCur"><option value="INR">INR (₹)</option><option value="USD">USD ($)</option><option value="EUR">EUR (€)</option></select></div>
            <div class="field-group"><label>Discount (%)</label><input type="number" class="input" id="blDisc" value="5" min="0" max="90"></div>
            <div class="field-group"><label>GST / Tax (%)</label><input type="number" class="input" id="blTax" value="18" min="0" max="50"></div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding-top:8px;border-top:1px solid var(--edge)">
            <strong style="font-size:13px" id="blItemsTitle">Items / Products (2)</strong>
            <button type="button" class="btn btn-sm btn-yellow" id="blAddTop">+ Add Item</button>
          </div>
          <div id="blLines" style="display:flex;flex-direction:column;gap:8px"></div>
          <button type="button" class="btn btn-yellow" id="blAddBottom" style="width:100%;justify-content:center;border-style:dashed">+ Add Another Item / Product</button>
        </div>
        <div class="inv-paper" id="blPrev" style="overflow:hidden"></div>
      </div>
    </div>`;
    const calc = () => {
      const sub = lines.reduce((s, l) => s + (+l.q || 0) * (+l.r || 0), 0);
      const disc = sub * ((+box.querySelector('#blDisc').value || 0) / 100);
      const taxable = sub - disc, tax = taxable * ((+box.querySelector('#blTax').value || 0) / 100);
      return { sub, disc, tax, grand: taxable + tax };
    };
    const renderPrev = () => {
      const cur = box.querySelector('#blCur').value, sym = CUR_SYM[cur], cc = calc(), col = brand.accent || '#3554f5';
      box.querySelector('#blPrev').innerHTML = `
        ${B.renderHeaderHtml(brand, 'CASH MEMO', `${box.querySelector('#blNo').value} · ${new Date().toLocaleDateString()}`, ctx.esc)}
        <div style="background:#f8fafc;padding:9px 12px;border-radius:8px;border:1px solid #e4e4e7"><strong>Bill to:</strong> ${ctx.esc(box.querySelector('#blCust').value)}</div>
        <table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr style="border-bottom:2px solid ${col};background:${col}12"><th style="text-align:left;padding:6px">Item</th><th>Qty</th><th style="text-align:right;padding:6px">Rate</th><th style="text-align:right;padding:6px">Amount</th></tr></thead><tbody>${lines.map((l) => `<tr><td style="padding:6px;border-bottom:1px solid #eee">${ctx.esc(l.d)}</td><td style="text-align:center;border-bottom:1px solid #eee">${l.q}</td><td style="text-align:right;padding:6px;border-bottom:1px solid #eee">${sym}${(+l.r || 0).toFixed(2)}</td><td style="text-align:right;padding:6px;border-bottom:1px solid #eee;font-weight:600">${sym}${(l.q * l.r).toFixed(2)}</td></tr>`).join('')}</tbody></table>
        <div style="text-align:right;line-height:1.6">Subtotal: ${sym}${cc.sub.toFixed(2)}<br>Discount: -${sym}${cc.disc.toFixed(2)}<br>GST/Tax: ${sym}${cc.tax.toFixed(2)}<br><strong style="font-size:16px;color:${col}">Grand Total: ${sym}${cc.grand.toFixed(2)}</strong></div>
        <div class="small" style="color:#555;border-top:1px dashed #ccc;padding-top:6px"><em>Amount in words:</em> ${numberToWords(cc.grand)} Only</div>
        ${B.renderFooterHtml(brand, '', ctx.esc)}`;
    };
    const draw = () => {
      box.querySelector('#blItemsTitle').textContent = `Items / Products (${lines.length})`;
      box.querySelector('#blLines').innerHTML = lines.map((l, i) => `
        <div class="card" style="padding:9px;display:flex;flex-direction:column;gap:6px;background:var(--field)">
          <div style="display:flex;gap:5px;align-items:center">
            <span class="mono small muted" style="min-width:18px;font-weight:700">#${i + 1}</span>
            <input class="input" data-i="${i}" data-f="d" value="${ctx.esc(l.d)}" placeholder="Product / item name" style="flex:1;padding:5px 7px;font-size:12.5px;font-weight:600">
            <button type="button" class="btn btn-sm" data-dup="${i}" title="Duplicate item" style="padding:4px 7px">⧉</button>
            <button type="button" class="btn btn-sm btn-danger" data-x="${i}" title="Remove item" style="padding:4px 8px">×</button>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
            <label class="small" style="display:flex;flex-direction:column;gap:2px"><span class="muted" style="font-size:10px">Qty</span><input class="input" type="number" data-i="${i}" data-f="q" value="${l.q}" style="padding:4px 6px;font-size:12px"></label>
            <label class="small" style="display:flex;flex-direction:column;gap:2px"><span class="muted" style="font-size:10px">Rate</span><input class="input" type="number" data-i="${i}" data-f="r" value="${l.r}" style="padding:4px 6px;font-size:12px"></label>
          </div>
        </div>`).join('');
      box.querySelectorAll('#blLines input').forEach((inp) => inp.oninput = () => { lines[+inp.dataset.i][inp.dataset.f] = inp.dataset.f === 'd' ? inp.value : (+inp.value || 0); renderPrev(); });
      box.querySelectorAll('#blLines [data-dup]').forEach((b) => b.onclick = () => { const i = +b.dataset.dup; lines.splice(i + 1, 0, { ...lines[i] }); draw(); ctx.toast(`Duplicated item #${i + 1}`); });
      box.querySelectorAll('#blLines [data-x]').forEach((b) => b.onclick = () => { if (lines.length <= 1) return ctx.toast('Keep at least 1 item'); lines.splice(+b.dataset.x, 1); draw(); });
      renderPrev();
    };
    const addLine = () => {
      lines.push({ d: '', q: 1, r: 0 }); draw();
      const inps = box.querySelectorAll('#blLines [data-f="d"]');
      const last = inps[inps.length - 1]; if (last) { last.focus(); last.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    };
    B.mountBrandControls(box.querySelector('#blBrandSlot'), brand, renderPrev, ctx, false);
    box.querySelector('#blAddToolbar').onclick = addLine;
    box.querySelector('#blAddTop').onclick = addLine;
    box.querySelector('#blAddBottom').onclick = addLine;
    ['blNo', 'blCust', 'blCur', 'blDisc', 'blTax'].forEach((id) => box.querySelector(`#${id}`).oninput = renderPrev);
    box.querySelector('#blPdf').onclick = async () => {
      try {
        const cur = box.querySelector('#blCur').value, sym = CUR_PDF[cur], c = calc();
        const saved = await createPaginatedPdf(
          B, brand, 'CASH MEMO', `${box.querySelector('#blNo').value} | ${new Date().toLocaleDateString()}`,
          { left: `Customer: ${box.querySelector('#blCust').value}` },
          [{ label: 'Item', w: 3.1, bold: true }, { label: 'Qty', w: 0.6 }, { label: 'Rate', w: 1.0 }, { label: 'Amount', w: 1.1, bold: true }],
          lines.map((l) => [l.d, l.q, `${sym}${(+l.r || 0).toFixed(2)}`, `${sym}${(l.q * l.r).toFixed(2)}`]),
          ({ p, y, f, b, accent, onAccent }) => {
            p.drawText(`Subtotal: ${sym}${c.sub.toFixed(2)}   Discount: -${sym}${c.disc.toFixed(2)}`, { x: 320, y, size: 9.5, font: f });
            p.drawText(`GST/Tax: ${sym}${c.tax.toFixed(2)}`, { x: 382, y: y - 16, size: 9.5, font: f });
            p.drawRectangle({ x: 372, y: y - 48, width: 191, height: 26, color: accent });
            p.drawText(`TOTAL: ${sym}${c.grand.toFixed(2)}`, { x: 382, y: y - 40, size: 11.5, font: b, color: onAccent });
            p.drawText(B.pdfSafe(`In words: ${numberToWords(c.grand)} Only`), { x: 36, y: y - 40, size: 8.5, font: f });
          }
        );
        ctx.downloadBlob(new Blob([saved], { type: 'application/pdf' }), `${box.querySelector('#blNo').value || 'bill'}.pdf`.toLowerCase());
      } catch (e) { ctx.toast('PDF export failed: ' + e.message); }
    };
    draw();
  };

  // ==================== 22. EXPENSE REPORT & PACKING SLIP (Branded + Multi-Item & Multi-Page PDF) ====================
  T['expense-packing'] = (box, ctx) => {
    const B = window.PK_BRAND;
    const brand = B.loadBrand();
    let tab = 'expense';
    const exps = [{ dt: '2026-12-18', cat: 'Travel', d: 'Airport Cab', amt: 850 }, { dt: '2026-12-19', cat: 'Meals', d: 'Team Lunch', amt: 1450 }];
    const packs = [{ sku: 'PK-01', d: 'Cotton Hoodie (L)', q: 2, wt: '1.2 kg' }, { sku: 'PK-04', d: 'Canvas Tote Bag', q: 3, wt: '0.6 kg' }];
    box.innerHTML = `<div class="studio-card">
      <div id="epBrandSlot"></div>
      <div class="toolbar"><div class="tabs" id="epTabs"><button type="button" class="tab-btn active" data-t="expense">Expense Report</button><button type="button" class="tab-btn" data-t="packing">Packing Slip (No Prices)</button></div><button type="button" class="btn btn-sm btn-yellow" id="epAddToolbar">+ Add</button><button type="button" class="btn btn-sm" onclick="window.print()">Print</button><button type="button" class="btn btn-sm btn-accent" id="epPdf" style="margin-left:auto">Download PDF</button></div>
      <div class="studio-grid-2">
        <div id="epBody" style="display:flex;flex-direction:column;gap:10px"></div>
        <div class="inv-paper" id="epPrev" style="overflow:hidden"></div>
      </div>
    </div>`;
    const body = box.querySelector('#epBody'), prev = box.querySelector('#epPrev');
    const drawPrev = () => {
      if (tab === 'expense') {
        const tot = exps.reduce((s, e) => s + (+e.amt || 0), 0);
        const emp = box.querySelector('#epEmp')?.value || 'Rohan Verma', dept = box.querySelector('#epDept')?.value || 'Engineering';
        prev.innerHTML = `${B.renderHeaderHtml(brand, 'EXPENSE REPORT', `${dept} · ${new Date().toLocaleDateString()}`, ctx.esc)}
          <div><strong>Employee:</strong> ${ctx.esc(emp)}</div>
          <table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr style="border-bottom:2px solid ${brand.accent};background:${brand.accent}12"><th style="text-align:left;padding:5px">Date</th><th style="text-align:left;padding:5px">Category</th><th style="text-align:left;padding:5px">Description</th><th style="text-align:right;padding:5px">Amount</th></tr></thead><tbody>${exps.map((e) => `<tr style="border-bottom:1px solid #eee"><td style="padding:5px">${ctx.esc(e.dt)}</td><td style="padding:5px">${ctx.esc(e.cat)}</td><td style="padding:5px">${ctx.esc(e.d)}</td><td style="text-align:right;padding:5px;font-weight:600">₹${(+e.amt || 0).toFixed(2)}</td></tr>`).join('')}</tbody></table>
          <div style="text-align:right;font-size:15px"><strong>Total Reimbursable: ₹${tot.toFixed(2)}</strong></div>
          ${B.renderFooterHtml(brand, '', ctx.esc)}`;
      } else {
        const ord = box.querySelector('#pkOrd')?.value || 'ORD-2026-510', to = box.querySelector('#pkTo')?.value || '42 MG Road, Bengaluru';
        prev.innerHTML = `${B.renderHeaderHtml(brand, 'PACKING SLIP', `${ord} · NO PRICES`, ctx.esc)}
          <div><strong>Ship To:</strong> ${ctx.esc(to)}</div>
          <table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr style="border-bottom:2px solid ${brand.accent};background:${brand.accent}12"><th style="text-align:left;padding:5px">SKU</th><th style="text-align:left;padding:5px">Item</th><th>Qty</th><th style="text-align:right;padding:5px">Weight</th></tr></thead><tbody>${packs.map((k) => `<tr style="border-bottom:1px solid #eee"><td style="padding:5px">☐ ${ctx.esc(k.sku)}</td><td style="padding:5px">${ctx.esc(k.d)}</td><td style="text-align:center">${k.q}</td><td style="text-align:right;padding:5px">${ctx.esc(k.wt)}</td></tr>`).join('')}</tbody></table>
          ${B.renderFooterHtml(brand, 'Prices intentionally omitted for shipment.', ctx.esc)}`;
      }
    };
    const addEntry = () => {
      if (tab === 'expense') exps.push({ dt: new Date().toISOString().slice(0, 10), cat: 'Other', d: '', amt: 0 });
      else packs.push({ sku: `PK-${String(packs.length + 1).padStart(2, '0')}`, d: '', q: 1, wt: '0.5 kg' });
      draw();
      const inps = body.querySelectorAll('[data-f="d"]');
      const last = inps[inps.length - 1]; if (last) { last.focus(); last.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    };
    const draw = () => {
      box.querySelector('#epAddToolbar').textContent = tab === 'expense' ? '+ Add Expense' : '+ Add SKU';
      if (tab === 'expense') {
        body.innerHTML = `<div class="studio-grid-2"><input class="input" id="epEmp" value="Rohan Verma" placeholder="Employee"><input class="input" id="epDept" value="Engineering" placeholder="Department"></div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding-top:8px;border-top:1px solid var(--edge)"><strong style="font-size:13px">Expenses (${exps.length})</strong><button type="button" class="btn btn-sm btn-yellow" id="epAddTop">+ Add Expense</button></div>
          <div style="display:flex;flex-direction:column;gap:8px">${exps.map((e, i) => `
            <div class="card" style="padding:9px;display:flex;flex-direction:column;gap:6px;background:var(--field)">
              <div style="display:flex;gap:5px;align-items:center"><span class="mono small muted" style="min-width:18px;font-weight:700">#${i + 1}</span><input class="input" style="flex:1;padding:5px 7px;font-size:12.5px;font-weight:600" value="${ctx.esc(e.d)}" data-i="${i}" data-f="d" placeholder="Expense description"><button type="button" class="btn btn-sm" data-dup="${i}" title="Duplicate" style="padding:4px 7px">⧉</button><button type="button" class="btn btn-sm btn-danger" data-x="${i}" title="Remove" style="padding:4px 8px">×</button></div>
              <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:5px">
                <label class="small" style="display:flex;flex-direction:column;gap:2px"><span class="muted" style="font-size:10px">Date</span><input class="input" value="${ctx.esc(e.dt)}" data-i="${i}" data-f="dt" style="padding:4px 6px;font-size:12px"></label>
                <label class="small" style="display:flex;flex-direction:column;gap:2px"><span class="muted" style="font-size:10px">Category</span><input class="input" value="${ctx.esc(e.cat)}" data-i="${i}" data-f="cat" style="padding:4px 6px;font-size:12px"></label>
                <label class="small" style="display:flex;flex-direction:column;gap:2px"><span class="muted" style="font-size:10px">Amount (₹)</span><input class="input" type="number" value="${e.amt}" data-i="${i}" data-f="amt" style="padding:4px 6px;font-size:12px"></label>
              </div>
            </div>`).join('')}</div>
          <button type="button" class="btn btn-yellow" id="epAddBottom" style="width:100%;justify-content:center;border-style:dashed">+ Add Another Expense</button>`;
        body.querySelectorAll('input').forEach((inp) => inp.oninput = () => { if (inp.dataset.i !== undefined) exps[+inp.dataset.i][inp.dataset.f] = inp.dataset.f === 'amt' ? (+inp.value || 0) : inp.value; drawPrev(); });
        body.querySelectorAll('[data-dup]').forEach((b) => b.onclick = () => { const i = +b.dataset.dup; exps.splice(i + 1, 0, { ...exps[i] }); draw(); ctx.toast(`Duplicated expense #${i + 1}`); });
        body.querySelectorAll('[data-x]').forEach((b) => b.onclick = () => { if (exps.length <= 1) return ctx.toast('Keep at least 1 expense'); exps.splice(+b.dataset.x, 1); draw(); });
      } else {
        body.innerHTML = `<div class="studio-grid-2"><input class="input" id="pkOrd" value="ORD-2026-510" placeholder="Order #"><input class="input" id="pkTo" value="42 MG Road, Bengaluru" placeholder="Ship to address"></div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding-top:8px;border-top:1px solid var(--edge)"><strong style="font-size:13px">Packing Items / SKUs (${packs.length})</strong><button type="button" class="btn btn-sm btn-yellow" id="epAddTop">+ Add SKU</button></div>
          <div style="display:flex;flex-direction:column;gap:8px">${packs.map((k, i) => `
            <div class="card" style="padding:9px;display:flex;flex-direction:column;gap:6px;background:var(--field)">
              <div style="display:flex;gap:5px;align-items:center"><span class="mono small muted" style="min-width:18px;font-weight:700">#${i + 1}</span><input class="input" style="flex:1;padding:5px 7px;font-size:12.5px;font-weight:600" value="${ctx.esc(k.d)}" data-i="${i}" data-f="d" placeholder="Product description"><button type="button" class="btn btn-sm" data-dup="${i}" title="Duplicate" style="padding:4px 7px">⧉</button><button type="button" class="btn btn-sm btn-danger" data-x="${i}" title="Remove" style="padding:4px 8px">×</button></div>
              <div style="display:grid;grid-template-columns:1fr 0.7fr 1fr;gap:5px">
                <label class="small" style="display:flex;flex-direction:column;gap:2px"><span class="muted" style="font-size:10px">SKU</span><input class="input" value="${ctx.esc(k.sku)}" data-i="${i}" data-f="sku" style="padding:4px 6px;font-size:12px"></label>
                <label class="small" style="display:flex;flex-direction:column;gap:2px"><span class="muted" style="font-size:10px">Qty</span><input class="input" type="number" value="${k.q}" data-i="${i}" data-f="q" style="padding:4px 6px;font-size:12px"></label>
                <label class="small" style="display:flex;flex-direction:column;gap:2px"><span class="muted" style="font-size:10px">Weight</span><input class="input" value="${ctx.esc(k.wt)}" data-i="${i}" data-f="wt" style="padding:4px 6px;font-size:12px"></label>
              </div>
            </div>`).join('')}</div>
          <button type="button" class="btn btn-yellow" id="epAddBottom" style="width:100%;justify-content:center;border-style:dashed">+ Add Another Packing Item / SKU</button>`;
        body.querySelectorAll('input').forEach((inp) => inp.oninput = () => { if (inp.dataset.i !== undefined) packs[+inp.dataset.i][inp.dataset.f] = inp.dataset.f === 'q' ? (+inp.value || 0) : inp.value; drawPrev(); });
        body.querySelectorAll('[data-dup]').forEach((b) => b.onclick = () => { const i = +b.dataset.dup; packs.splice(i + 1, 0, { ...packs[i] }); draw(); ctx.toast(`Duplicated item #${i + 1}`); });
        body.querySelectorAll('[data-x]').forEach((b) => b.onclick = () => { if (packs.length <= 1) return ctx.toast('Keep at least 1 SKU'); packs.splice(+b.dataset.x, 1); draw(); });
      }
      body.querySelector('#epAddTop').onclick = addEntry;
      body.querySelector('#epAddBottom').onclick = addEntry;
      drawPrev();
    };
    B.mountBrandControls(box.querySelector('#epBrandSlot'), brand, drawPrev, ctx, false);
    box.querySelector('#epAddToolbar').onclick = addEntry;
    box.querySelectorAll('#epTabs .tab-btn').forEach((b) => b.onclick = () => { tab = b.dataset.t; box.querySelectorAll('#epTabs .tab-btn').forEach((x) => x.classList.toggle('active', x === b)); draw(); });
    box.querySelector('#epPdf').onclick = async () => {
      try {
        if (tab === 'expense') {
          const tot = exps.reduce((s, e) => s + (+e.amt || 0), 0);
          const saved = await createPaginatedPdf(
            B, brand, 'EXPENSE REPORT', `${box.querySelector('#epDept')?.value || 'Engineering'} | ${new Date().toLocaleDateString()}`,
            { left: `Employee: ${box.querySelector('#epEmp')?.value || ''}` },
            [{ label: 'Date', w: 1.0 }, { label: 'Category', w: 1.0 }, { label: 'Description', w: 2.5, bold: true }, { label: 'Amount', w: 1.0, bold: true }],
            exps.map((e) => [e.dt, e.cat, e.d, `Rs. ${(+e.amt || 0).toFixed(2)}`]),
            ({ p, y, b, accent, onAccent }) => {
              p.drawRectangle({ x: 340, y: y - 16, width: 223, height: 26, color: accent });
              p.drawText(`TOTAL: Rs. ${tot.toFixed(2)}`, { x: 354, y: y - 8, size: 11.5, font: b, color: onAccent });
            }
          );
          ctx.downloadBlob(new Blob([saved], { type: 'application/pdf' }), 'expense-report.pdf');
        } else {
          const saved = await createPaginatedPdf(
            B, brand, 'PACKING SLIP', `${box.querySelector('#pkOrd')?.value || 'ORD'} | NO PRICES`,
            { left: `Ship To: ${box.querySelector('#pkTo')?.value || ''}` },
            [{ label: 'SKU', w: 1.1, bold: true }, { label: 'Item Description', w: 2.9, bold: true }, { label: 'Qty', w: 0.6 }, { label: 'Weight', w: 0.9 }],
            packs.map((k) => [`[ ] ${k.sku}`, k.d, k.q, k.wt]),
            null
          );
          ctx.downloadBlob(new Blob([saved], { type: 'application/pdf' }), 'packing-slip.pdf');
        }
      } catch (e) { ctx.toast('PDF export failed: ' + e.message); }
    };
    draw();
  };

  // ==================== 23. MARGIN, MARKUP & BREAK-EVEN ====================
  T['margin-calculator'] = (box) => {
    box.innerHTML = `<div class="studio-card">
      <div class="tabs" id="mcTabs">
        <button type="button" class="tab-btn active" data-t="margin">Profit Margin</button>
        <button type="button" class="tab-btn" data-t="markup">Markup Pricing</button>
        <button type="button" class="tab-btn" data-t="be">Break-Even</button>
      </div>
      <div id="mcBody"></div>
    </div>`;
    const body = box.querySelector('#mcBody');
    const drawMargin = () => {
      body.innerHTML = `<div class="studio-grid-2"><div class="field-group"><label>Cost Price</label><input type="number" class="input" id="mCost" value="600"></div><div class="field-group"><label>Selling Price</label><input type="number" class="input" id="mSell" value="1000"></div></div><div class="status-bar" id="mOut" style="margin-top:12px;font-size:14px"></div>`;
      const u = () => { const c = +body.querySelector('#mCost').value || 0, s = +body.querySelector('#mSell').value || 0, p = s - c; body.querySelector('#mOut').innerHTML = `<span>Gross Profit: <strong>${p.toFixed(2)}</strong></span><span>Margin: <strong>${s ? ((p / s) * 100).toFixed(2) : 0}%</strong></span><span>Markup: <strong>${c ? ((p / c) * 100).toFixed(2) : 0}%</strong></span>`; };
      body.querySelector('#mCost').oninput = u; body.querySelector('#mSell').oninput = u; u();
    };
    const drawMarkup = () => {
      body.innerHTML = `<div class="studio-grid-2"><div class="field-group"><label>Unit Cost</label><input type="number" class="input" id="mkCost" value="600"></div><div class="field-group"><label>Desired Markup (%)</label><input type="number" class="input" id="mkPct" value="40"></div></div><div class="status-bar" id="mkOut" style="margin-top:12px;font-size:14px"></div>`;
      const u = () => { const c = +body.querySelector('#mkCost').value || 0, m = +body.querySelector('#mkPct').value || 0, s = c * (1 + m / 100); body.querySelector('#mkOut').innerHTML = `<span>Selling Price: <strong>${s.toFixed(2)}</strong></span><span>Profit: <strong>${(s - c).toFixed(2)}</strong></span><span>Resulting Margin: <strong>${s ? (((s - c) / s) * 100).toFixed(2) : 0}%</strong></span>`; };
      body.querySelector('#mkCost').oninput = u; body.querySelector('#mkPct').oninput = u; u();
    };
    const drawBe = () => {
      body.innerHTML = `<div class="studio-grid-3"><div class="field-group"><label>Fixed Costs</label><input type="number" class="input" id="beF" value="50000"></div><div class="field-group"><label>Variable Cost / unit</label><input type="number" class="input" id="beV" value="250"></div><div class="field-group"><label>Price / unit</label><input type="number" class="input" id="beP" value="500"></div></div><div class="status-bar" id="beOut" style="margin-top:12px;font-size:14px"></div><div id="beChart" style="margin-top:12px"></div>`;
      const u = () => {
        const F = +body.querySelector('#beF').value || 0, V = +body.querySelector('#beV').value || 0, P = +body.querySelector('#beP').value || 0;
        const cm = P - V;
        if (cm <= 0) { body.querySelector('#beOut').textContent = 'Selling price must exceed variable cost per unit.'; body.querySelector('#beChart').innerHTML = ''; return; }
        const units = Math.ceil(F / cm), rev = units * P;
        body.querySelector('#beOut').innerHTML = `<span>Break-even Units: <strong>${units.toLocaleString()}</strong></span><span>Break-even Revenue: <strong>${rev.toLocaleString()}</strong></span><span>Contribution / unit: <strong>${cm.toFixed(2)}</strong></span>`;
        const maxU = units * 2, maxY = Math.max(1, maxU * P), W = 460, H = 180;
        const px = (x) => 36 + (x / maxU) * (W - 56), py = (y) => H - 24 - (y / maxY) * (H - 44);
        body.querySelector('#beChart').innerHTML = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto"><line x1="36" y1="${py(F)}" x2="${W - 20}" y2="${py(F + maxU * V)}" stroke="#d4291b" stroke-width="2.5"/><line x1="36" y1="${py(0)}" x2="${W - 20}" y2="${py(maxU * P)}" stroke="#12804a" stroke-width="2.5"/><circle cx="${px(units)}" cy="${py(rev)}" r="5" fill="#3554f5"/><text x="${px(units) + 8}" y="${py(rev) - 6}" font-size="11" fill="currentColor">BE: ${units} units</text></svg>`;
      };
      ['beF', 'beV', 'beP'].forEach((id) => body.querySelector(`#${id}`).oninput = u); u();
    };
    box.querySelectorAll('#mcTabs .tab-btn').forEach((b) => b.onclick = () => { box.querySelectorAll('#mcTabs .tab-btn').forEach((x) => x.classList.toggle('active', x === b)); if (b.dataset.t === 'margin') drawMargin(); else if (b.dataset.t === 'markup') drawMarkup(); else drawBe(); });
    drawMargin();
  };

  // ==================== 24. CAPTION & LINE BREAK FORMATTER ====================
  T['caption-formatter'] = (box, ctx) => {
    const SAMPLE = `Shipping offline tools feels surprisingly fast.\n\nNo uploads. No servers. Just clean Web APIs.\n\nWhat tool do you open most?\n\n#localfirst #webdev #indie #privacy`;
    box.innerHTML = `<div class="studio-grid-2">
      <div class="studio-card">
        <textarea class="textarea" id="cfIn" rows="10">${SAMPLE}</textarea>
        <label class="check-row"><input type="checkbox" id="cfBlank" checked>Insert invisible Instagram spacer (U+2800) on empty lines</label>
        <label class="check-row"><input type="checkbox" id="cfTags" checked>Group #hashtags cleanly at the bottom</label>
        <div class="toolbar"><button type="button" class="btn btn-sm btn-yellow" id="cfCopy">Copy formatted caption</button></div>
      </div>
      <div class="studio-card"><strong>Social Post Preview</strong><div class="card" id="cfOut" style="padding:16px;white-space:pre-wrap;line-height:1.5;font-size:14px"></div><div class="small muted" id="cfStat"></div></div>
    </div>`;
    const run = () => {
      let s = box.querySelector('#cfIn').value.replace(/[ \t]+$/gm, '').trim();
      let tags = [];
      if (box.querySelector('#cfTags').checked) {
        s = s.replace(/(^|\s)(#[a-zA-Z0-9_]+)/g, (_, sp, tg) => { tags.push(tg); return sp; }).replace(/\n{3,}/g, '\n\n').trim();
        if (tags.length) s += `\n\n${[...new Set(tags)].join(' ')}`;
      }
      const formatted = box.querySelector('#cfBlank').checked ? s.replace(/\n\n/g, '\n\u2800\n') : s;
      box.querySelector('#cfOut').textContent = formatted;
      box.querySelector('#cfStat').textContent = `${formatted.length} chars · ${tags.length} hashtag(s)`;
    };
    ['cfIn', 'cfBlank', 'cfTags'].forEach((id) => box.querySelector(`#${id}`).oninput = run);
    box.querySelector('#cfCopy').onclick = () => navigator.clipboard?.writeText(box.querySelector('#cfOut').textContent).then(() => ctx.toast('Copied caption'));
    if (ctx.droppedFile) ctx.droppedFile.text().then((t) => { box.querySelector('#cfIn').value = t; run(); }); else run();
  };

  // ==================== 25. PROFILE PICTURE MAKER ====================
  T['pfp-maker'] = (box, ctx) => {
    const makeSampleAvatar = () => {
      const cv = document.createElement('canvas'); cv.width = 480; cv.height = 480;
      const g = cv.getContext('2d');
      const bg = g.createLinearGradient(0, 0, 480, 480); bg.addColorStop(0, '#a9b5ef'); bg.addColorStop(1, '#f3b1a8');
      g.fillStyle = bg; g.fillRect(0, 0, 480, 480);
      g.fillStyle = '#2a2723'; g.beginPath(); g.arc(240, 190, 82, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(240, 415, 145, Math.PI, 0); g.fill();
      return cv;
    };
    let src = makeSampleAvatar();
    box.innerHTML = `<div class="studio-grid-2">
      <div class="studio-card">
        <div class="toolbar"><label class="btn btn-sm btn-yellow">Upload photo<input type="file" accept="image/*" id="pfFile" class="sr-only"></label><button type="button" class="btn btn-sm btn-dark" id="pfDl">Download 512px PNG</button></div>
        <div class="studio-grid-2">
          <div class="field-group"><label>Shape</label><select class="select" id="pfShape"><option value="circle">Circle</option><option value="squircle">Squircle</option><option value="square">Square</option></select></div>
          <div class="field-group"><label>Ring Color</label><input type="color" id="pfCol" value="#3554f5" style="height:36px;width:100%"></div>
        </div>
        <div class="field-group"><label>Zoom</label><div class="slider-row"><input type="range" id="pfZm" min="100" max="240" value="105"><span class="slider-val" id="pfZmV">1.05×</span></div></div>
        <div class="field-group"><label>Pan X / Y</label><div class="slider-row"><input type="range" id="pfX" min="-50" max="50" value="0"><input type="range" id="pfY" min="-50" max="50" value="0"></div></div>
        <div class="field-group"><label>Ring Thickness</label><div class="slider-row"><input type="range" id="pfRing" min="0" max="36" value="18"><span class="slider-val" id="pfRingV">18px</span></div></div>
      </div>
      <div class="studio-card"><div class="preview-box"><canvas id="pfCanvas" style="width:220px;height:220px"></canvas><div class="toolbar"><span class="small muted">Sizes: 512px export · previewed cleanly across 24–128px</span></div></div></div>
    </div>`;

    const c = box.querySelector('#pfCanvas'); c.width = 512; c.height = 512;
    const draw = () => {
      const shape = box.querySelector('#pfShape').value, col = box.querySelector('#pfCol').value;
      const zm = +box.querySelector('#pfZm').value / 100, px = +box.querySelector('#pfX').value, py = +box.querySelector('#pfY').value;
      const ring = +box.querySelector('#pfRing').value;
      box.querySelector('#pfZmV').textContent = `${zm.toFixed(2)}×`; box.querySelector('#pfRingV').textContent = `${ring}px`;
      const g = c.getContext('2d'); g.clearRect(0, 0, 512, 512);
      const maskPath = (inset) => {
        const s = 512 - inset * 2;
        g.beginPath();
        if (shape === 'circle') g.arc(256, 256, s / 2, 0, Math.PI * 2);
        else g.roundRect(inset, inset, s, s, shape === 'squircle' ? s * 0.28 : 16);
      };
      if (ring > 0) { g.fillStyle = col; maskPath(0); g.fill(); }
      g.save(); maskPath(ring); g.clip();
      const iw = src.width || src.naturalWidth, ih = src.height || src.naturalHeight;
      const base = Math.max(512 / iw, 512 / ih) * zm, dw = iw * base, dh = ih * base;
      g.drawImage(src, (512 - dw) / 2 + px * 3, (512 - dh) / 2 + py * 3, dw, dh);
      g.restore();
    };
    ['pfShape', 'pfCol', 'pfZm', 'pfX', 'pfY', 'pfRing'].forEach((id) => box.querySelector(`#${id}`).oninput = draw);
    box.querySelector('#pfFile').onchange = async (e) => { const f = e.target.files?.[0]; if (f) { const im = new Image(); const u = URL.createObjectURL(f); im.onload = () => { URL.revokeObjectURL(u); src = im; draw(); }; im.src = u; } };
    box.querySelector('#pfDl').onclick = () => c.toBlob((bl) => bl && ctx.downloadBlob(bl, 'avatar-512.png'), 'image/png');
    if (ctx.droppedFile && ctx.droppedFile.type.startsWith('image/')) { const im = new Image(); const u = URL.createObjectURL(ctx.droppedFile); im.onload = () => { URL.revokeObjectURL(u); src = im; draw(); }; im.src = u; } else draw();
  };

  // ==================== 26. AUDIO INSPECTOR ====================
  T['audio-inspector'] = (box, ctx) => {
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar"><label class="btn btn-sm btn-yellow">Choose audio<input type="file" accept="audio/*" id="aiFile" class="sr-only"></label><button type="button" class="btn btn-sm" id="aiDemo">Load 4s stereo WAV demo</button></div>
      <div class="status-bar"><span id="aiMeta">Loading demo…</span></div>
      <div class="preview-box"><canvas id="aiWave" width="760" height="150" style="width:100%;height:150px"></canvas></div>
      <div class="data-table-wrap" id="aiTable"></div>
    </div>`;

    const inspectBlob = async (blob, name) => {
      const ab = await blob.arrayBuffer(), u = new Uint8Array(ab);
      const ac = new (window.AudioContext || window.webkitAudioContext)();
      try {
        const audioBuf = await ac.decodeAudioData(ab.slice(0));
        const ch0 = audioBuf.getChannelData(0);
        let peak = 0, sumSq = 0;
        for (let i = 0; i < ch0.length; i++) { const a = Math.abs(ch0[i]); if (a > peak) peak = a; sumSq += a * a; }
        const rms = Math.sqrt(sumSq / ch0.length);
        const kbps = audioBuf.duration ? Math.round((blob.size * 8) / audioBuf.duration / 1000) : 0;
        const header = String.fromCharCode(...u.subarray(0, 4));
        const id3 = String.fromCharCode(...u.subarray(0, 3)) === 'ID3' ? `ID3v2.${u[3]}` : 'None';
        const rows = [
          ['File Name', name], ['MIME / Container', `${blob.type || 'unknown'} (${header})`],
          ['File Size', ctx.fmtBytes(blob.size)], ['Duration', `${audioBuf.duration.toFixed(2)} s`],
          ['Sample Rate', `${audioBuf.sampleRate} Hz`], ['Channels', String(audioBuf.numberOfChannels)],
          ['Est. Bitrate', `~${kbps} kbps`], ['Peak / RMS', `${(20 * Math.log10(Math.max(1e-5, peak))).toFixed(1)} dBFS / ${(20 * Math.log10(Math.max(1e-5, rms))).toFixed(1)} dBFS`],
          ['ID3 Header', id3]
        ];
        box.querySelector('#aiMeta').textContent = `${name} · ${audioBuf.duration.toFixed(2)}s · ${audioBuf.sampleRate} Hz`;
        box.querySelector('#aiTable').innerHTML = `<table class="data-table"><tbody>${rows.map(([k, v]) => `<tr><th style="width:190px">${ctx.esc(k)}</th><td class="mono">${ctx.esc(v)}</td></tr>`).join('')}</tbody></table>`;
        const cv = box.querySelector('#aiWave'), g = cv.getContext('2d');
        g.clearRect(0, 0, cv.width, cv.height);
        g.fillStyle = '#3554f5';
        const step = Math.max(1, Math.floor(ch0.length / cv.width));
        for (let x = 0; x < cv.width; x++) {
          let mn = 1, mx = -1;
          for (let j = 0; j < step; j++) { const v = ch0[x * step + j] || 0; if (v < mn) mn = v; if (v > mx) mx = v; }
          const y1 = ((1 - mx) / 2) * cv.height, y2 = ((1 - mn) / 2) * cv.height;
          g.fillRect(x, y1, 1, Math.max(1, y2 - y1));
        }
      } catch (e) { box.querySelector('#aiMeta').textContent = 'Decode failed: ' + e.message; }
      finally { ac.close?.(); }
    };

    box.querySelector('#aiFile').onchange = (e) => { const f = e.target.files?.[0]; if (f) inspectBlob(f, f.name); };
    box.querySelector('#aiDemo').onclick = () => inspectBlob(makeSyntheticWavBlob(4), 'demo-chord-4s.wav');
    if (ctx.droppedFile && ctx.droppedFile.type.startsWith('audio/')) inspectBlob(ctx.droppedFile, ctx.droppedFile.name);
    else inspectBlob(makeSyntheticWavBlob(4), 'demo-chord-4s.wav');
  };

  // ==================== 27. VIDEO FRAME EXTRACTOR ====================
  T['video-frames'] = (box, ctx) => {
    let vidUrl = null, usingDemo = true;
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <label class="btn btn-sm btn-yellow">Open video<input type="file" accept="video/*" id="vfFile" class="sr-only"></label>
        <button type="button" class="btn btn-sm" id="vfDemo">Use built-in 2s demo</button>
        <select class="select" id="vfFmt" style="width:auto"><option value="image/png">PNG</option><option value="image/jpeg">JPG</option></select>
        <button type="button" class="btn btn-sm btn-dark" id="vfCap">Capture current frame</button>
        <input type="number" class="input" id="vfCount" min="2" max="20" value="6" style="width:72px" title="Frame count">
        <button type="button" class="btn btn-sm" id="vfZip">Extract N frames → ZIP</button>
      </div>
      <div class="studio-grid-2">
        <div class="preview-box">
          <video id="vfVid" controls playsinline class="hidden" style="max-width:100%;border-radius:8px"></video>
          <canvas id="vfDemoCv" width="480" height="270" style="max-width:100%;border-radius:8px"></canvas>
          <div class="slider-row" style="width:100%"><span class="small mono">Seek:</span><input type="range" id="vfSeek" min="0" max="100" value="25"><span class="slider-val" id="vfTime">0.50s</span></div>
        </div>
        <div><strong>Captured Frames</strong><div class="showcase-tools" id="vfOut" style="margin-top:8px"></div></div>
      </div>
    </div>`;

    const vid = box.querySelector('#vfVid'), demoCv = box.querySelector('#vfDemoCv'), seek = box.querySelector('#vfSeek');
    const getCurCanvas = () => {
      if (usingDemo) return makeDemoFrameCanvas(+seek.value / 100);
      const cv = document.createElement('canvas'); cv.width = vid.videoWidth || 640; cv.height = vid.videoHeight || 360;
      cv.getContext('2d').drawImage(vid, 0, 0, cv.width, cv.height); return cv;
    };
    const drawDemo = () => {
      if (!usingDemo) return;
      const d = makeDemoFrameCanvas(+seek.value / 100);
      demoCv.getContext('2d').drawImage(d, 0, 0);
      box.querySelector('#vfTime').textContent = `${((+seek.value / 100) * 2).toFixed(2)}s`;
    };
    const loadFile = (f) => {
      if (!f) return;
      if (vidUrl) URL.revokeObjectURL(vidUrl);
      vidUrl = URL.createObjectURL(f); usingDemo = false;
      demoCv.classList.add('hidden'); vid.classList.remove('hidden');
      vid.src = vidUrl; vid.onloadedmetadata = () => { seek.value = 0; box.querySelector('#vfTime').textContent = `0.00s / ${vid.duration.toFixed(2)}s`; };
    };
    seek.oninput = () => {
      if (usingDemo) drawDemo();
      else if (vid.duration) { vid.currentTime = (+seek.value / 100) * vid.duration; box.querySelector('#vfTime').textContent = `${vid.currentTime.toFixed(2)}s`; }
    };
    box.querySelector('#vfCap').onclick = () => {
      const fmt = box.querySelector('#vfFmt').value, ext = fmt === 'image/png' ? 'png' : 'jpg';
      getCurCanvas().toBlob((bl) => {
        const u = URL.createObjectURL(bl);
        const card = document.createElement('div'); card.className = 'tool-card';
        card.innerHTML = `<img src="${u}" style="width:100%;border-radius:6px"><button type="button" class="btn btn-sm">Download ${ext.toUpperCase()}</button>`;
        card.querySelector('button').onclick = () => ctx.downloadBlob(bl, `frame-${Date.now()}.${ext}`);
        box.querySelector('#vfOut').prepend(card);
        ctx.toast('Captured frame');
      }, fmt, 0.9);
    };
    box.querySelector('#vfZip').onclick = async () => {
      const n = Math.min(20, Math.max(2, +box.querySelector('#vfCount').value || 6));
      const fmt = box.querySelector('#vfFmt').value, ext = fmt === 'image/png' ? 'png' : 'jpg';
      const zip = new window.JSZip();
      for (let i = 0; i < n; i++) {
        const norm = n === 1 ? 0 : i / (n - 1);
        let cv;
        if (usingDemo) cv = makeDemoFrameCanvas(norm);
        else {
          await new Promise((r) => { vid.onseeked = r; vid.currentTime = norm * Math.max(0.05, vid.duration - 0.05); });
          cv = getCurCanvas();
        }
        const bl = await new Promise((r) => cv.toBlob(r, fmt, 0.88));
        zip.file(`frame-${String(i + 1).padStart(2, '0')}.${ext}`, bl);
      }
      ctx.downloadBlob(await zip.generateAsync({ type: 'blob' }), 'video-frames.zip');
    };
    box.querySelector('#vfFile').onchange = (e) => loadFile(e.target.files?.[0]);
    box.querySelector('#vfDemo').onclick = () => { usingDemo = true; vid.classList.add('hidden'); demoCv.classList.remove('hidden'); drawDemo(); };
    if (ctx.droppedFile && ctx.droppedFile.type.startsWith('video/')) loadFile(ctx.droppedFile); else drawDemo();
  };

  // ==================== 28. VIDEO TO GIF MAKER (offline gifenc) ====================
  T['video-to-gif'] = (box, ctx) => {
    let usingDemo = true, vidUrl = null;
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <label class="btn btn-sm btn-yellow">Open video<input type="file" accept="video/*" id="vgFile" class="sr-only"></label>
        <button type="button" class="btn btn-sm" id="vgDemo">Use 2s demo clip</button>
        <button type="button" class="btn btn-sm btn-dark" id="vgGo">Encode Animated GIF</button>
        <button type="button" class="btn btn-sm" id="vgDl" disabled>Download .gif</button>
      </div>
      <div class="studio-grid-3" style="grid-template-columns:1fr 1fr 1fr">
        <div class="field-group"><label>Width (px)</label><input type="number" class="input" id="vgW" value="360" min="160" max="640"></div>
        <div class="field-group"><label>FPS</label><input type="number" class="input" id="vgFps" value="10" min="4" max="20"></div>
        <div class="field-group"><label>Max colors</label><select class="select" id="vgCols"><option value="64">64</option><option value="128" selected>128</option><option value="256">256</option></select></div>
      </div>
      <div class="studio-grid-2">
        <div class="field-group"><label>Start (s)</label><input type="number" class="input" id="vgStart" value="0" min="0" step="0.1"></div>
        <div class="field-group"><label>End (s)</label><input type="number" class="input" id="vgEnd" value="2" min="0.2" step="0.1"></div>
      </div>
      <div class="status-bar"><span id="vgStat">Ready (using built-in 2s animated demo clip)</span></div>
      <div class="preview-box"><video id="vgVid" controls playsinline class="hidden" style="max-width:100%;max-height:220px"></video><img id="vgOut" alt="Encoded GIF preview" class="hidden" style="max-width:100%;border-radius:8px;border:1px solid var(--edge)"></div>
    </div>`;

    let gifBlob = null;
    const vid = box.querySelector('#vgVid'), outImg = box.querySelector('#vgOut');
    box.querySelector('#vgFile').onchange = (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      if (vidUrl) URL.revokeObjectURL(vidUrl);
      vidUrl = URL.createObjectURL(f); usingDemo = false;
      vid.src = vidUrl; vid.classList.remove('hidden');
      vid.onloadedmetadata = () => { box.querySelector('#vgEnd').value = Math.min(4, vid.duration).toFixed(1); box.querySelector('#vgStat').textContent = `Loaded ${f.name} (${vid.duration.toFixed(2)}s)`; };
    };
    box.querySelector('#vgDemo').onclick = () => { usingDemo = true; vid.classList.add('hidden'); box.querySelector('#vgStart').value = '0'; box.querySelector('#vgEnd').value = '2'; box.querySelector('#vgStat').textContent = 'Ready (built-in 2s animated demo clip)'; };
    box.querySelector('#vgGo').onclick = async () => {
      if (!window.gifenc) return ctx.toast('gifenc library missing');
      const { GIFEncoder, quantize, applyPalette } = window.gifenc;
      const w = Math.min(640, Math.max(160, +box.querySelector('#vgW').value || 360));
      const h = usingDemo ? Math.round((w * 270) / 480) : Math.max(100, Math.round((w * (vid.videoHeight || 360)) / (vid.videoWidth || 640)));
      const fps = Math.min(20, Math.max(4, +box.querySelector('#vgFps').value || 10));
      const maxCols = +box.querySelector('#vgCols').value || 128;
      const start = Math.max(0, +box.querySelector('#vgStart').value || 0);
      const end = Math.max(start + 0.2, +box.querySelector('#vgEnd').value || 2);
      const frames = Math.max(2, Math.min(60, Math.round((end - start) * fps)));
      const delay = Math.round(1000 / fps);

      const enc = GIFEncoder();
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const g = cv.getContext('2d', { willReadFrequently: true });
      for (let i = 0; i < frames; i++) {
        const norm = frames === 1 ? 0 : i / (frames - 1);
        if (usingDemo) {
          const fc = makeDemoFrameCanvas(norm, w, h);
          g.drawImage(fc, 0, 0, w, h);
        } else {
          const targetT = Math.min(Math.max(0.01, vid.duration - 0.02), start + norm * (end - start));
          await new Promise((r) => { vid.onseeked = r; vid.currentTime = targetT; });
          g.drawImage(vid, 0, 0, w, h);
        }
        const rgba = g.getImageData(0, 0, w, h).data;
        const pal = quantize(rgba, maxCols);
        const idx = applyPalette(rgba, pal);
        enc.writeFrame(idx, w, h, { palette: pal, delay, repeat: 0 });
        if (i % 4 === 0) box.querySelector('#vgStat').textContent = `Encoding frame ${i + 1} / ${frames}…`;
      }
      enc.finish();
      gifBlob = new Blob([enc.bytesView()], { type: 'image/gif' });
      const u = URL.createObjectURL(gifBlob);
      outImg.onload = () => {}; outImg.src = u; outImg.classList.remove('hidden');
      box.querySelector('#vgDl').disabled = false;
      box.querySelector('#vgStat').textContent = `Done! ${w}×${h} · ${frames} frames @ ${fps} fps · ${ctx.fmtBytes(gifBlob.size)}`;
    };
    box.querySelector('#vgDl').onclick = () => gifBlob && ctx.downloadBlob(gifBlob, 'paperkit.gif');
    if (ctx.droppedFile && ctx.droppedFile.type.startsWith('video/')) {
      const f = ctx.droppedFile; vidUrl = URL.createObjectURL(f); usingDemo = false; vid.src = vidUrl; vid.classList.remove('hidden');
    }
  };
})();
