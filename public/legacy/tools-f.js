/* iSmartUtilityKit Tools F — 10 new studios: Design (2), Files (1), Utilities (3), Social (1), Security (2), Media (1) */
(() => {
  'use strict';
  const T = (window.PK_TOOLS = window.PK_TOOLS || {});

  // ==================== 1. SVG WAVE, BLOB & PATTERN STUDIO ====================
  T['svg-studio'] = (box, ctx) => {
    box.innerHTML = `<div class="studio-card">
      <div class="tabs" id="sgTabs"><button type="button" class="tab-btn active" data-t="wave">Wave</button><button type="button" class="tab-btn" data-t="blob">Organic Blob</button><button type="button" class="tab-btn" data-t="pattern">CSS Pattern</button></div>
      <div class="studio-grid-2">
        <div style="display:flex;flex-direction:column;gap:9px">
          <div class="studio-grid-2">
            <div class="field-group"><label>Primary Color</label><input type="color" id="sgC1" value="#3554f5" style="width:100%;height:36px"></div>
            <div class="field-group"><label>Background</label><input type="color" id="sgBg" value="#f7f5f0" style="width:100%;height:36px"></div>
          </div>
          <div class="slider-row"><span class="small" style="min-width:74px">Complexity</span><input type="range" id="sgComp" min="3" max="14" value="6"><span class="slider-val" id="sgCompV">6</span></div>
          <div class="slider-row"><span class="small" style="min-width:74px">Amplitude</span><input type="range" id="sgAmp" min="15" max="100" value="55"><span class="slider-val" id="sgAmpV">55</span></div>
          <div class="field-group"><label>Pattern Style (for Pattern tab)</label><select class="select" id="sgPat"><option value="dots">Dots</option><option value="grid">Grid</option><option value="diag">Diagonal Stripes</option></select></div>
          <div class="toolbar">
            <button type="button" class="btn btn-sm btn-yellow" id="sgRand">Randomize Seed</button>
            <button type="button" class="btn btn-sm" id="sgCss">Copy CSS Data-URI</button>
            <button type="button" class="btn btn-sm btn-accent" id="sgDl">Download SVG</button>
          </div>
        </div>
        <div class="preview-box" id="sgPrev" style="min-height:220px"></div>
      </div>
      <pre class="code-out" id="sgCode" style="max-height:130px;overflow:auto"></pre>
    </div>`;
    let tab = 'wave', seed = 42, lastSvg = '';
    const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const render = () => {
      const c1 = box.querySelector('#sgC1').value, bg = box.querySelector('#sgBg').value;
      const comp = +box.querySelector('#sgComp').value, amp = +box.querySelector('#sgAmp').value;
      box.querySelector('#sgCompV').textContent = comp; box.querySelector('#sgAmpV').textContent = amp;
      const sSave = seed;
      if (tab === 'wave') {
        const W = 800, H = 260, pts = [];
        for (let i = 0; i <= comp; i++) pts.push([(i / comp) * W, H * 0.48 + Math.sin(i * 1.4 + rand() * 3) * (amp * 0.9)]);
        let d = `M0,${H} L${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)} `;
        for (let i = 1; i < pts.length; i++) {
          const mx = (pts[i - 1][0] + pts[i][0]) / 2, my = (pts[i - 1][1] + pts[i][1]) / 2;
          d += `Q${pts[i - 1][0].toFixed(1)},${pts[i - 1][1].toFixed(1)} ${mx.toFixed(1)},${my.toFixed(1)} `;
        }
        d += `L${W},${pts[pts.length - 1][1].toFixed(1)} L${W},${H} Z`;
        lastSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${bg}"/><path d="${d}" fill="${c1}"/></svg>`;
      } else if (tab === 'blob') {
        const S = 320, cx = S / 2, cy = S / 2, r = 92;
        const pts = Array.from({ length: comp }, (_, i) => {
          const a = (i / comp) * Math.PI * 2, rr = r + (rand() - 0.5) * amp * 1.1;
          return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr];
        });
        let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)} `;
        for (let i = 0; i < comp; i++) {
          const p0 = pts[i], p1 = pts[(i + 1) % comp];
          d += `Q${p0[0].toFixed(1)},${p0[1].toFixed(1)} ${((p0[0]+p1[0])/2).toFixed(1)},${((p0[1]+p1[1])/2).toFixed(1)} `;
        }
        d += 'Z';
        lastSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}"><rect width="${S}" height="${S}" fill="${bg}"/><path d="${d}" fill="${c1}"/></svg>`;
      } else {
        const sz = Math.max(12, Math.round(amp * 0.6));
        const kind = box.querySelector('#sgPat').value;
        const inner = kind === 'dots'
          ? `<circle cx="${sz/2}" cy="${sz/2}" r="${Math.max(2, comp * 0.38)}" fill="${c1}"/>`
          : kind === 'grid'
            ? `<path d="M ${sz} 0 L 0 0 0 ${sz}" fill="none" stroke="${c1}" stroke-width="${Math.max(1, comp * 0.2)}"/>`
            : `<path d="M-2,${sz-2} l${sz+4},-${sz+4} M0,${sz} l${sz},-${sz} M-2,2 l4,-4" stroke="${c1}" stroke-width="${Math.max(1.5, comp * 0.3)}"/>`;
        lastSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${sz}" height="${sz}" viewBox="0 0 ${sz} ${sz}"><rect width="${sz}" height="${sz}" fill="${bg}"/>${inner}</svg>`;
      }
      seed = sSave;
      const uri = `data:image/svg+xml,${encodeURIComponent(lastSvg)}`;
      box.querySelector('#sgPrev').innerHTML = tab === 'pattern'
        ? `<div style="width:100%;height:200px;border-radius:10px;border:1px solid var(--edge);background-image:url('${uri}')"></div>`
        : `<img src="${uri}" style="max-width:100%;max-height:220px;border-radius:10px" alt="SVG preview">`;
      box.querySelector('#sgCode').textContent = lastSvg;
    };
    box.querySelectorAll('#sgTabs .tab-btn').forEach((b) => b.onclick = () => {
      tab = b.dataset.t; box.querySelectorAll('#sgTabs .tab-btn').forEach((x) => x.classList.toggle('active', x === b)); render();
    });
    box.querySelector('#sgRand').onclick = () => { seed = Math.floor(Math.random() * 99999) + 1; render(); };
    ['sgC1','sgBg','sgComp','sgAmp','sgPat'].forEach((id) => box.querySelector(`#${id}`).oninput = render);
    box.querySelector('#sgCss').onclick = () => { navigator.clipboard?.writeText(`background-image: url("data:image/svg+xml,${encodeURIComponent(lastSvg)}");`).catch(()=>{}); ctx.toast('Copied CSS Data-URI'); };
    box.querySelector('#sgDl').onclick = () => ctx.downloadText(lastSvg, `ismart-${tab}.svg`, 'image/svg+xml');
    render();
  };

  // ==================== 2. FAVICON & APP ICON PACK BUILDER ====================
  T['favicon-builder'] = (box, ctx) => {
    let customImg = null;
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <label class="btn btn-yellow">Upload Logo<input type="file" accept="image/*" id="fvFile" class="sr-only"></label>
        <button type="button" class="btn btn-sm" id="fvClr">Use Text / Emoji</button>
        <button type="button" class="btn btn-accent" id="fvZip" style="margin-left:auto">Download Icon Pack ZIP</button>
      </div>
      <div class="studio-grid-2">
        <div style="display:flex;flex-direction:column;gap:9px">
          <div class="studio-grid-2">
            <div class="field-group"><label>Glyph / Letters</label><input class="input" id="fvTxt" value="iS" maxlength="3"></div>
            <div class="field-group"><label>App Name (manifest)</label><input class="input" id="fvName" value="iSmartUtilityKit"></div>
            <div class="field-group"><label>BG Color</label><input type="color" id="fvBg" value="#1d1c1a" style="width:100%;height:36px"></div>
            <div class="field-group"><label>Text Color</label><input type="color" id="fvFg" value="#f6dc84" style="width:100%;height:36px"></div>
          </div>
          <div class="slider-row"><span class="small" style="min-width:68px">Radius</span><input type="range" id="fvRad" min="0" max="50" value="22"><span class="slider-val" id="fvRadV">22%</span></div>
          <div class="small muted">Includes real multi-size <strong>favicon.ico</strong> (16/32/48px), PNGs (16, 32, 48, 180, 192, 512), <strong>manifest.json</strong>, and HTML tags snippet.</div>
        </div>
        <div class="preview-box" style="gap:16px">
          <canvas id="fvPrev" width="128" height="128" style="border-radius:16px"></canvas>
          <div id="fvMini" style="display:flex;gap:12px;align-items:center"></div>
        </div>
      </div>
    </div>`;
    const drawTo = (size) => {
      const cv = document.createElement('canvas'); cv.width = size; cv.height = size;
      const g = cv.getContext('2d');
      const bg = box.querySelector('#fvBg').value, fg = box.querySelector('#fvFg').value;
      const rad = (+box.querySelector('#fvRad').value / 100) * size;
      g.beginPath(); g.roundRect(0, 0, size, size, rad); g.clip();
      g.fillStyle = bg; g.fillRect(0, 0, size, size);
      if (customImg) g.drawImage(customImg, 0, 0, size, size);
      else {
        g.fillStyle = fg; g.font = `900 ${Math.round(size * 0.5)}px system-ui,sans-serif`;
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(box.querySelector('#fvTxt').value || 'i', size / 2, size * 0.53);
      }
      return cv;
    };
    const buildIco = (pngList) => {
      // ICO header (6 bytes) + directory entries (16 bytes each) + embedded PNG blobs
      let offset = 6 + pngList.length * 16;
      const total = offset + pngList.reduce((s, p) => s + p.bytes.length, 0);
      const buf = new Uint8Array(total), dv = new DataView(buf.buffer);
      dv.setUint16(0, 0, true); dv.setUint16(2, 1, true); dv.setUint16(4, pngList.length, true);
      pngList.forEach((p, i) => {
        const eo = 6 + i * 16;
        buf[eo] = p.size >= 256 ? 0 : p.size; buf[eo + 1] = p.size >= 256 ? 0 : p.size;
        buf[eo + 2] = 0; buf[eo + 3] = 0; dv.setUint16(eo + 4, 1, true); dv.setUint16(eo + 6, 32, true);
        dv.setUint32(eo + 8, p.bytes.length, true); dv.setUint32(eo + 12, offset, true);
        buf.set(p.bytes, offset); offset += p.bytes.length;
      });
      return buf;
    };
    const render = () => {
      box.querySelector('#fvRadV').textContent = `${box.querySelector('#fvRad').value}%`;
      const p = box.querySelector('#fvPrev'); p.getContext('2d').clearRect(0, 0, 128, 128);
      p.getContext('2d').drawImage(drawTo(128), 0, 0);
      box.querySelector('#fvMini').innerHTML = [16, 32, 48].map((sz) => `<div style="text-align:center"><img src="${drawTo(sz).toDataURL()}" width="${sz}" height="${sz}" style="display:block;margin:0 auto 2px"><small class="muted">${sz}px</small></div>`).join('');
    };
    box.querySelector('#fvFile').onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      const im = new Image(), u = URL.createObjectURL(f);
      im.onload = () => { URL.revokeObjectURL(u); customImg = im; render(); }; im.src = u;
    };
    box.querySelector('#fvClr').onclick = () => { customImg = null; render(); };
    ['fvTxt','fvBg','fvFg','fvRad'].forEach((id) => box.querySelector(`#${id}`).oninput = render);
    box.querySelector('#fvZip').onclick = async () => {
      const zip = new JSZip(), icoParts = [];
      for (const sz of [16, 32, 48, 180, 192, 512]) {
        const bl = await new Promise((r) => drawTo(sz).toBlob(r, 'image/png'));
        const ab = new Uint8Array(await bl.arrayBuffer());
        const fname = sz === 180 ? 'apple-touch-icon.png' : `icon-${sz}x${sz}.png`;
        zip.file(fname, ab);
        if ([16, 32, 48].includes(sz)) icoParts.push({ size: sz, bytes: ab });
      }
      zip.file('favicon.ico', buildIco(icoParts));
      zip.file('manifest.json', JSON.stringify({ name: box.querySelector('#fvName').value, short_name: box.querySelector('#fvTxt').value, start_url: '/', display: 'standalone', background_color: box.querySelector('#fvBg').value, theme_color: box.querySelector('#fvBg').value, icons: [{ src: 'icon-192x192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512x512.png', sizes: '512x512', type: 'image/png' }] }, null, 2));
      zip.file('head-tags.html', `<link rel="icon" href="/favicon.ico" sizes="any">\n<link rel="apple-touch-icon" href="/apple-touch-icon.png">\n<link rel="manifest" href="/manifest.json">\n`);
      ctx.downloadBlob(await zip.generateAsync({ type: 'blob' }), 'favicon-pack.zip');
    };
    render();
  };

  // ==================== 3. DUPLICATE FILE FINDER (SHA-256) ====================
  T['duplicate-finder'] = (box, ctx) => {
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <label class="btn btn-yellow">Select Multiple Files<input type="file" multiple id="dfFiles" class="sr-only"></label>
        <button type="button" class="btn" id="dfDemo">Run Sample Demo</button>
        <span class="badge-pill" id="dfSummary">Waiting for files</span>
      </div>
      <div id="dfOut" class="ws-list"><div class="empty-striped">Pick 2+ local files to compute SHA-256 digests and find exact byte-for-byte duplicates.</div></div>
    </div>`;
    const scan = async (list) => {
      const map = new Map();
      for (const f of list) {
        const ab = await f.arrayBuffer();
        const dig = await crypto.subtle.digest('SHA-256', ab);
        const hex = [...new Uint8Array(dig)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
        if (!map.has(hex)) map.set(hex, []);
        map.get(hex).push({ name: f.name, size: f.size, hex });
      }
      let reclaim = 0, dupGroups = 0;
      const html = [];
      for (const [hex, grp] of map.entries()) {
        if (grp.length > 1) {
          dupGroups++; reclaim += grp[0].size * (grp.length - 1);
          html.push(`<div class="card" style="padding:10px;border-left:4px solid var(--coral)"><strong class="small mono">DUPLICATE · SHA-256 ${hex}… (${grp.length} copies · ${ctx.fmtBytes(grp[0].size)} each)</strong><div class="small muted" style="margin-top:4px">${grp.map((x) => ctx.esc(x.name)).join(' · ')}</div></div>`);
        }
      }
      box.querySelector('#dfSummary').textContent = `${list.length} files · ${dupGroups} dup group(s) · ${ctx.fmtBytes(reclaim)} reclaimable`;
      box.querySelector('#dfOut').innerHTML = html.join('') || '<div class="empty-striped">All files are unique (zero SHA-256 collisions).</div>';
    };
    box.querySelector('#dfFiles').onchange = (e) => e.target.files.length && scan([...e.target.files]);
    box.querySelector('#dfDemo').onclick = () => {
      const b1 = new Blob(['Exact identical content v1']), b2 = new Blob(['Unique report content v2']);
      scan([new File([b1], 'report-copy1.txt'), new File([b1], 'report-backup.txt'), new File([b2], 'notes.txt')]);
    };
  };

  // ==================== 4. BARCODE GENERATOR (Pure JS) ====================
  T['barcode-generator'] = (box, ctx) => {
    const C128_PAT = [
      '212222','222122','222221','121223','121322','131222','122213','122312','132212','221213',
      '221312','231212','112232','122132','122231','113222','123122','123221','223211','221132',
      '221231','213212','223112','312131','311222','321122','321221','312212','322112','322211',
      '212123','212321','232121','111323','131123','131321','112313','132113','132311','211313',
      '231113','231311','112133','112331','132131','113123','113321','133121','313121','211331',
      '231131','213113','213311','213131','311123','311321','331121','312113','312311','332111',
      '314111','221411','431111','111224','111422','121124','121421','141122','141221','112214',
      '112412','122114','122411','142112','142211','241211','221114','413111','241112','134111',
      '111242','121142','121241','114212','124112','124211','411212','421112','421211','212141',
      '214121','412121','111143','111341','131141','114113','114311','411113','411311','113141',
      '114131','311141','411131','211412','211214','211232','2331112'
    ];
    const C39 = { '0':'nnnwwnwnn','1':'wnnwnnnnw','2':'nnwwnnnnw','3':'wnwwnnnnn','4':'nnnwwnnnw','5':'wnnwwnnnn','6':'nnwwwnnnn','7':'nnnwnnwnw','8':'wnnwnnwnn','9':'nnwwnnwnn','A':'wnnnnwnnw','B':'nnwnnwnnw','C':'wnwnnwnnn','D':'nnnnwwnnw','E':'wnnnwwnnn','F':'nnwnwwnnn','G':'nnnnnwwnw','H':'wnnnnwwnn','I':'nnwnnwwnn','J':'nnnnwwwnn','K':'wnnnnnnww','L':'nnwnnnnww','M':'wnwnnnnwn','N':'nnnnwnnww','O':'wnnnwnnwn','P':'nnwnwnnwn','Q':'nnnnnnwww','R':'wnnnnnwwn','S':'nnwnnnwwn','T':'nnnnwnwwn','U':'wwnnnnnnw','V':'nwwnnnnnw','W':'wwwnnnnnn','X':'nwnnwnnnw','Y':'wwnnwnnnn','Z':'nwwnwnnnn','-':'nwnnnnwnw','.':'wwnnnnwnn',' ':'nwwnnnwnn','*':'nwnnwnwnn' };
    const EAN_L = ['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
    const EAN_G = ['0100111','0110011','0011011','0100001','0011101','0111001','0000101','0010001','0001001','0010111'];
    const EAN_R = ['1110010','1100110','1101100','1000010','1011100','1001110','1010000','1000100','1001000','1110100'];
    const EAN_PAR = ['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];
    const ITF = ['00110','10001','01001','11000','00101','10100','01100','00011','10010','01010'];

    const encodeBars = (fmt, val) => {
      if (fmt === 'code128') {
        const codes = [104]; // Start B
        let sum = 104;
        for (let i = 0; i < val.length; i++) {
          const c = Math.max(32, Math.min(126, val.charCodeAt(i))) - 32;
          codes.push(c); sum += c * (i + 1);
        }
        codes.push(sum % 103, 106);
        let bits = '';
        codes.forEach((c) => {
          const pat = C128_PAT[c];
          for (let j = 0; j < pat.length; j++) bits += (j % 2 === 0 ? '1' : '0').repeat(+pat[j]);
        });
        return { bits, label: val };
      }
      if (fmt === 'code39') {
        const s = `*${val.toUpperCase().replace(/[^0-9A-Z\-. ]/g, '')}*`;
        let bits = '';
        for (const ch of s) {
          const pat = C39[ch] || C39[' '];
          for (let j = 0; j < pat.length; j++) bits += (j % 2 === 0 ? '1' : '0').repeat(pat[j] === 'w' ? 3 : 1);
          bits += '0';
        }
        return { bits, label: s.slice(1, -1) };
      }
      if (fmt === 'ean13' || fmt === 'upca') {
        let dig = val.replace(/\D/g, '');
        if (fmt === 'upca') dig = dig.padStart(11, '0').slice(0, 11);
        else dig = dig.padStart(12, '0').slice(0, 12);
        const full12 = fmt === 'upca' ? '0' + dig : dig;
        let sum = 0; for (let i = 0; i < 12; i++) sum += (+full12[i]) * (i % 2 === 0 ? 1 : 3);
        const chk = (10 - (sum % 10)) % 10;
        const d13 = full12 + chk;
        const par = EAN_PAR[+d13[0]];
        let bits = '101';
        for (let i = 1; i <= 6; i++) bits += (par[i - 1] === 'L' ? EAN_L : EAN_G)[+d13[i]];
        bits += '01010';
        for (let i = 7; i <= 12; i++) bits += EAN_R[+d13[i]];
        bits += '101';
        return { bits, label: fmt === 'upca' ? d13.slice(1) : d13 };
      }
      // ITF-14
      let dig = val.replace(/\D/g, '').padStart(13, '0').slice(0, 13);
      let s = 0; for (let i = 0; i < 13; i++) s += (+dig[i]) * (i % 2 === 0 ? 3 : 1);
      dig += (10 - (s % 10)) % 10;
      let bits = '1010';
      for (let i = 0; i < dig.length; i += 2) {
        const a = ITF[+dig[i]], b = ITF[+dig[i + 1]];
        for (let j = 0; j < 5; j++) { bits += '1'.repeat(a[j] === '1' ? 3 : 1) + '0'.repeat(b[j] === '1' ? 3 : 1); }
      }
      bits += '11101';
      return { bits, label: dig };
    };

    box.innerHTML = `<div class="studio-card">
      <div class="studio-grid-2">
        <div style="display:flex;flex-direction:column;gap:9px">
          <div class="field-group"><label>Symbology</label><select class="select" id="bcFmt"><option value="code128">Code 128 (Alphanumeric)</option><option value="ean13">EAN-13 (auto check digit)</option><option value="upca">UPC-A (auto check digit)</option><option value="code39">Code 39</option><option value="itf14">ITF-14 (Shipping)</option></select></div>
          <div class="field-group"><label>Value</label><input class="input mono" id="bcVal" value="ISMART-2026"></div>
          <div class="studio-grid-2">
            <label class="small">Bar Color <input type="color" id="bcFg" value="#171717"></label>
            <label class="small">BG Color <input type="color" id="bcBg" value="#ffffff"></label>
          </div>
          <div class="slider-row"><span class="small">Height</span><input type="range" id="bcH" min="48" max="180" value="100"><span class="slider-val" id="bcHV">100px</span></div>
          <label class="check-row small"><input type="checkbox" id="bcShowTxt" checked>Show human-readable text</label>
        </div>
        <div class="preview-box" style="gap:12px">
          <canvas id="bcC" style="max-width:100%;border-radius:8px;box-shadow:var(--sh)"></canvas>
          <div class="toolbar"><button type="button" class="btn btn-sm" id="bcSvg">Download SVG</button><button type="button" class="btn btn-sm btn-accent" id="bcPng">Download PNG</button></div>
        </div>
      </div>
    </div>`;
    let lastSvg = '';
    const render = () => {
      const fmt = box.querySelector('#bcFmt').value, val = box.querySelector('#bcVal').value || '123456';
      const fg = box.querySelector('#bcFg').value, bg = box.querySelector('#bcBg').value;
      const h = +box.querySelector('#bcH').value, showTxt = box.querySelector('#bcShowTxt').checked;
      box.querySelector('#bcHV').textContent = `${h}px`;
      const { bits, label } = encodeBars(fmt, val);
      const bw = 2.5, padX = 20, padY = 14, txtH = showTxt ? 26 : 0;
      const cw = Math.ceil(bits.length * bw + padX * 2), ch = h + padY * 2 + txtH;
      const cv = box.querySelector('#bcC'); cv.width = cw; cv.height = ch;
      const g = cv.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, cw, ch); g.fillStyle = fg;
      const rects = [];
      for (let i = 0; i < bits.length; i++) if (bits[i] === '1') {
        const x = padX + i * bw; g.fillRect(x, padY, bw + 0.2, h);
        rects.push(`<rect x="${x.toFixed(1)}" y="${padY}" width="${bw.toFixed(1)}" height="${h}" fill="${fg}"/>`);
      }
      if (showTxt) { g.font = '700 16px ui-monospace,monospace'; g.textAlign = 'center'; g.fillText(label, cw / 2, padY + h + 20); }
      lastSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${cw}" height="${ch}" viewBox="0 0 ${cw} ${ch}"><rect width="${cw}" height="${ch}" fill="${bg}"/>${rects.join('')}${showTxt ? `<text x="${cw/2}" y="${padY+h+20}" text-anchor="middle" font-family="monospace" font-weight="700" font-size="16" fill="${fg}">${ctx.esc(label)}</text>` : ''}</svg>`;
    };
    box.querySelector('#bcFmt').onchange = () => {
      const f = box.querySelector('#bcFmt').value;
      if (f === 'ean13') box.querySelector('#bcVal').value = '890123456789';
      else if (f === 'upca') box.querySelector('#bcVal').value = '03600029145';
      else if (f === 'itf14') box.querySelector('#bcVal').value = '1234567890123';
      else box.querySelector('#bcVal').value = 'ISMART-2026';
      render();
    };
    ['bcVal','bcFg','bcBg','bcH','bcShowTxt'].forEach((id) => box.querySelector(`#${id}`).oninput = render);
    box.querySelector('#bcSvg').onclick = () => ctx.downloadText(lastSvg, 'barcode.svg', 'image/svg+xml');
    box.querySelector('#bcPng').onclick = () => box.querySelector('#bcC').toBlob((b) => b && ctx.downloadBlob(b, 'barcode.png'));
    render();
  };

  // ==================== 5. TIMEZONE & MEETING PLANNER ====================
  T['timezone-planner'] = (box, ctx) => {
    const ZONES = [
      ['Bengaluru / IST', 'Asia/Kolkata'],
      ['UTC', 'UTC'],
      ['London (GMT/BST)', 'Europe/London'],
      ['New York (EST/EDT)', 'America/New_York'],
      ['San Francisco (PST/PDT)', 'America/Los_Angeles'],
      ['Tokyo (JST)', 'Asia/Tokyo'],
      ['Sydney (AEST)', 'Australia/Sydney']
    ];
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <div class="slider-row" style="flex:1"><span class="small" style="min-width:110px">UTC Hour Offset</span><input type="range" id="tzShift" min="0" max="23" value="14"><span class="slider-val" id="tzShiftV">14:00 UTC</span></div>
        <button type="button" class="btn btn-sm btn-yellow" id="tzNow">Snap to Now</button>
        <button type="button" class="btn btn-sm btn-accent" id="tzCopy">Copy Invite Times</button>
      </div>
      <div id="tzGrid" class="ws-list"></div>
    </div>`;
    let inviteTxt = '';
    const render = () => {
      const hr = +box.querySelector('#tzShift').value;
      box.querySelector('#tzShiftV').textContent = `${String(hr).padStart(2, '0')}:00 UTC`;
      const base = new Date(); base.setUTCHours(hr, 0, 0, 0);
      const lines = [];
      box.querySelector('#tzGrid').innerHTML = ZONES.map(([lbl, tz]) => {
        const dtf = new Intl.DateTimeFormat('en-IN', { timeZone: tz, weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: true });
        const hr24 = +new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', hour12: false }).format(base);
        const good = hr24 >= 9 && hr24 <= 18;
        const tStr = dtf.format(base);
        lines.push(`• ${lbl}: ${tStr}`);
        return `<div class="ws-row"><strong>${lbl}</strong><span class="badge-pill ${good?'badge-mint':'badge-yellow'}">${good?'Work hours':'Off-hours'}</span><span class="mono" style="margin-left:auto;font-weight:800">${tStr}</span></div>`;
      }).join('');
      inviteTxt = `Meeting times:\n${lines.join('\n')}`;
    };
    box.querySelector('#tzShift').oninput = render;
    box.querySelector('#tzNow').onclick = () => { box.querySelector('#tzShift').value = new Date().getUTCHours(); render(); };
    box.querySelector('#tzCopy').onclick = () => { navigator.clipboard?.writeText(inviteTxt).catch(()=>{}); ctx.toast('Copied meeting invite times'); };
    box.querySelector('#tzNow').click();
  };

  // ==================== 6. POMODORO & MULTI-TIMER BOARD ====================
  T['pomodoro-timer'] = (box, ctx) => {
    let rem = 25 * 60, iv = null, running = false, mode = 'Focus';
    const extras = [];
    const logs = [];
    const chime = () => {
      try {
        const ac = new (window.AudioContext || window.webkitAudioContext)();
        const o = ac.createOscillator(), gn = ac.createGain();
        o.type = 'sine'; o.frequency.value = 660; gn.gain.value = 0.08;
        o.connect(gn); gn.connect(ac.destination); o.start();
        setTimeout(() => { o.stop(); ac.close(); }, 280);
      } catch {}
    };
    const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    box.innerHTML = `<div class="studio-card">
      <div class="studio-grid-2">
        <div class="timer-card">
          <div class="toolbar" style="justify-content:space-between"><strong id="pmMode">Focus · 25m</strong><div class="toolbar" style="gap:4px"><button type="button" class="btn btn-sm btn-yellow" data-m="25" data-lbl="Focus">25m</button><button type="button" class="btn btn-sm" data-m="5" data-lbl="Short Break">5m</button><button type="button" class="btn btn-sm" data-m="15" data-lbl="Long Break">15m</button></div></div>
          <div class="timer-big" id="pmClock">25:00</div>
          <div class="toolbar"><button type="button" class="btn btn-dark" id="pmToggle">Start</button><button type="button" class="btn" id="pmReset">Reset</button></div>
        </div>
        <div class="timer-card">
          <div class="toolbar" style="justify-content:space-between"><strong>Quick Countdown Board</strong><button type="button" class="btn btn-sm btn-yellow" id="tmAdd">+ 3m Timer</button></div>
          <div class="toolbar" style="gap:6px"><input class="input" id="tmLbl" placeholder="Label (e.g. Tea, Standup)" style="flex:1"><input type="number" class="input" id="tmMin" value="5" min="1" style="width:72px"></div>
          <div id="tmList" class="ws-list"></div>
        </div>
      </div>
      <div id="pmLog" class="small muted">Session log will appear here when a timer completes.</div>
    </div>`;
    const drawExtras = () => {
      box.querySelector('#tmList').innerHTML = extras.map((t, i) => `<div class="ws-row"><strong>${ctx.esc(t.lbl)}</strong><span class="mono" style="margin-left:auto;font-weight:800">${fmt(t.rem)}</span><button type="button" class="btn btn-sm btn-danger" data-tx="${i}">×</button></div>`).join('');
      box.querySelectorAll('[data-tx]').forEach((b) => b.onclick = () => { clearInterval(extras[+b.dataset.tx].iv); extras.splice(+b.dataset.tx, 1); drawExtras(); });
    };
    const updateClock = () => { const c = box.querySelector('#pmClock'); if (c) c.textContent = fmt(rem); };
    box.querySelectorAll('[data-m]').forEach((b) => b.onclick = () => {
      clearInterval(iv); running = false; box.querySelector('#pmToggle').textContent = 'Start';
      mode = b.dataset.lbl; rem = (+b.dataset.m) * 60; box.querySelector('#pmMode').textContent = `${mode} · ${b.dataset.m}m`; updateClock();
    });
    box.querySelector('#pmToggle').onclick = () => {
      if (running) { clearInterval(iv); running = false; box.querySelector('#pmToggle').textContent = 'Resume'; }
      else {
        running = true; box.querySelector('#pmToggle').textContent = 'Pause';
        iv = setInterval(() => {
          if (!box.isConnected) { clearInterval(iv); return; }
          rem = Math.max(0, rem - 1); updateClock();
          if (rem === 0) { clearInterval(iv); running = false; chime(); logs.unshift(`${new Date().toLocaleTimeString()} · Finished ${mode}`); box.querySelector('#pmLog').textContent = logs.slice(0, 5).join('  |  '); box.querySelector('#pmToggle').textContent = 'Start'; ctx.toast(`${mode} complete!`); }
        }, 1000);
      }
    };
    box.querySelector('#pmReset').onclick = () => { clearInterval(iv); running = false; rem = 25 * 60; updateClock(); box.querySelector('#pmToggle').textContent = 'Start'; };
    box.querySelector('#tmAdd').onclick = () => {
      const lbl = box.querySelector('#tmLbl').value.trim() || `Timer ${extras.length + 1}`;
      const sec = Math.max(10, (+box.querySelector('#tmMin').value || 3) * 60);
      const t = { lbl, rem: sec };
      t.iv = setInterval(() => {
        if (!box.isConnected) { clearInterval(t.iv); return; }
        t.rem = Math.max(0, t.rem - 1);
        if (t.rem === 0) { clearInterval(t.iv); chime(); ctx.toast(`Timer "${t.lbl}" done!`); }
        drawExtras();
      }, 1000);
      extras.push(t); drawExtras();
    };
  };

  // ==================== 7. OG META & LINK PREVIEW STUDIO ====================
  T['og-preview'] = (box, ctx) => {
    box.innerHTML = `<div class="studio-card">
      <div class="studio-grid-2">
        <div style="display:flex;flex-direction:column;gap:8px">
          <div class="field-group"><label>Page Title</label><input class="input" id="ogT" value="iSmartUtilityKit — 87 Offline Tools"></div>
          <div class="field-group"><label>Description</label><textarea class="textarea" id="ogD" rows="2">Invoices, GST, QR codes, barcodes, PDFs, AES-256 &amp; image studios running 100% locally inside your browser.</textarea></div>
          <div class="field-group"><label>Canonical URL</label><input class="input" id="ogU" value="https://ismartutilitykit.example"></div>
          <div class="field-group"><label>Optional Preview Image (local)</label><input type="file" accept="image/*" id="ogF"></div>
          <button type="button" class="btn btn-sm btn-accent" id="ogCopy" style="align-self:flex-start">Copy &lt;meta&gt; Tags</button>
        </div>
        <div id="ogCards" style="display:flex;flex-direction:column;gap:12px"></div>
      </div>
      <pre class="code-out" id="ogCode"></pre>
    </div>`;
    let imgUrl = '';
    const render = () => {
      const t = box.querySelector('#ogT').value, d = box.querySelector('#ogD').value, u = box.querySelector('#ogU').value;
      const host = (() => { try { return new URL(u).hostname; } catch { return u; } })();
      const imHtml = imgUrl ? `<img src="${imgUrl}" class="og-card-img" alt="OG preview">` : `<div class="og-card-img" style="display:flex;align-items:center;justify-content:center;color:#fff;font-weight:900;font-size:20px">${ctx.esc(t.slice(0, 26))}</div>`;
      box.querySelector('#ogCards').innerHTML = `
        <div class="og-card">${imHtml}<div class="og-card-body"><div class="small muted">${ctx.esc(host)} · X / LinkedIn Card</div><strong>${ctx.esc(t)}</strong><div class="small muted">${ctx.esc(d)}</div></div></div>
        <div class="og-wa" style="padding:8px 12px"><div class="small muted">WhatsApp Preview</div><strong>${ctx.esc(t)}</strong><div class="small">${ctx.esc(d.slice(0, 95))}</div><div class="small muted">${ctx.esc(host)}</div></div>
        <div class="og-slack"><div class="small muted">Slack Unfurl · ${ctx.esc(host)}</div><strong style="color:#1264a3">${ctx.esc(t)}</strong><div class="small">${ctx.esc(d)}</div></div>`;
      box.querySelector('#ogCode').textContent = `<title>${t}</title>\n<meta name="description" content="${d}">\n<meta property="og:title" content="${t}">\n<meta property="og:description" content="${d}">\n<meta property="og:url" content="${u}">\n<meta property="og:type" content="website">\n<meta name="twitter:card" content="summary_large_image">`;
    };
    box.querySelector('#ogF').onchange = (e) => {
      const f = e.target.files[0]; if (!f) return;
      const r = new FileReader(); r.onload = () => { imgUrl = r.result; render(); }; r.readAsDataURL(f);
    };
    ['ogT','ogD','ogU'].forEach((id) => box.querySelector(`#${id}`).oninput = render);
    box.querySelector('#ogCopy').onclick = () => { navigator.clipboard?.writeText(box.querySelector('#ogCode').textContent).catch(()=>{}); ctx.toast('Copied meta tags'); };
    render();
  };

  // ==================== 8. AES-256-GCM TEXT & FILE ENCRYPTOR ====================
  T['aes-encryptor'] = (box, ctx) => {
    const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
    const unb64 = (s) => Uint8Array.from(atob(s.trim()), (c) => c.charCodeAt(0));
    const derive = async (pass, salt) => {
      const km = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
      return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    };
    box.innerHTML = `<div class="studio-card">
      <div class="tabs" id="aeTabs"><button type="button" class="tab-btn active" data-t="text">Encrypt / Decrypt Text</button><button type="button" class="tab-btn" data-t="file">Encrypt / Decrypt File</button></div>
      <div class="field-group"><label>Passphrase (never stored or sent)</label><input type="password" class="input" id="aePass" value="MyStrongPass#2026"></div>
      <div id="aeBody"></div>
    </div>`;
    let tab = 'text';
    const body = box.querySelector('#aeBody');
    const draw = () => {
      if (tab === 'text') {
        body.innerHTML = `<div style="display:flex;flex-direction:column;gap:8px">
          <div class="toolbar"><button type="button" class="btn btn-sm btn-yellow" id="aeEnc">Encrypt →</button><button type="button" class="btn btn-sm btn-dark" id="aeDec">← Decrypt</button><button type="button" class="btn btn-sm" id="aeCopy" style="margin-left:auto">Copy Output</button></div>
          <div class="studio-grid-2">
            <textarea class="textarea mono" id="aeIn" rows="8" placeholder="Secret note or encrypted payload…">Confidential GST &amp; bank draft note — stays 100% local.</textarea>
            <textarea class="textarea mono" id="aeOut" rows="8" placeholder="Output appears here…"></textarea>
          </div>
        </div>`;
        body.querySelector('#aeEnc').onclick = async () => {
          try {
            const pass = box.querySelector('#aePass').value; if (!pass) return ctx.toast('Enter passphrase');
            const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
            const key = await derive(pass, salt);
            const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(body.querySelector('#aeIn').value));
            body.querySelector('#aeOut').value = JSON.stringify({ alg: 'AES-256-GCM', iter: 100000, salt: b64(salt), iv: b64(iv), ct: b64(ct) });
            ctx.toast('Encrypted with AES-256-GCM');
          } catch (e) { ctx.toast('Encrypt error: ' + e.message); }
        };
        body.querySelector('#aeDec').onclick = async () => {
          try {
            const pass = box.querySelector('#aePass').value;
            const env = JSON.parse(body.querySelector('#aeIn').value);
            const key = await derive(pass, unb64(env.salt));
            const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(env.iv) }, key, unb64(env.ct));
            body.querySelector('#aeOut').value = new TextDecoder().decode(pt);
            ctx.toast('Decrypted successfully');
          } catch { ctx.toast('Wrong passphrase or invalid payload'); }
        };
        body.querySelector('#aeCopy').onclick = () => { navigator.clipboard?.writeText(body.querySelector('#aeOut').value).catch(()=>{}); ctx.toast('Copied'); };
      } else {
        body.innerHTML = `<div class="toolbar"><label class="btn btn-yellow">Choose File to Encrypt<input type="file" id="afEnc" class="sr-only"></label><label class="btn btn-dark">Choose .iskenc to Decrypt<input type="file" id="afDec" class="sr-only"></label></div><div class="small muted">Header format: 16B salt + 12B IV + AES-256-GCM ciphertext. Zero server uploads.</div>`;
        body.querySelector('#afEnc').onchange = async (e) => {
          const f = e.target.files[0]; if (!f) return;
          const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
          const key = await derive(box.querySelector('#aePass').value, salt);
          const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, await f.arrayBuffer()));
          const out = new Uint8Array(28 + ct.length); out.set(salt, 0); out.set(iv, 16); out.set(ct, 28);
          ctx.downloadBlob(new Blob([out]), `${f.name}.iskenc`);
        };
        body.querySelector('#afDec').onchange = async (e) => {
          const f = e.target.files[0]; if (!f) return;
          try {
            const raw = new Uint8Array(await f.arrayBuffer());
            const key = await derive(box.querySelector('#aePass').value, raw.slice(0, 16));
            const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw.slice(16, 28) }, key, raw.slice(28));
            ctx.downloadBlob(new Blob([pt]), f.name.replace(/\.iskenc$/i, '') || 'decrypted.bin');
          } catch { ctx.toast('Decryption failed — check passphrase'); }
        };
      }
    };
    box.querySelectorAll('#aeTabs .tab-btn').forEach((b) => b.onclick = () => {
      tab = b.dataset.t; box.querySelectorAll('#aeTabs .tab-btn').forEach((x) => x.classList.toggle('active', x === b)); draw();
    });
    draw();
  };

  // ==================== 9. TOTP / 2FA CODE GENERATOR (RFC 6238) ====================
  T['totp-generator'] = (box, ctx) => {
    const b32dec = (s) => {
      const alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
      s = s.toUpperCase().replace(/[^A-Z2-7]/g, '');
      let bits = ''; for (const ch of s) bits += alpha.indexOf(ch).toString(2).padStart(5, '0');
      const out = []; for (let i = 0; i + 8 <= bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8), 2));
      return new Uint8Array(out);
    };
    box.innerHTML = `<div class="studio-card">
      <div class="studio-grid-2">
        <div style="display:flex;flex-direction:column;gap:9px">
          <div class="field-group"><label>Base32 Secret or otpauth:// URI</label><input class="input mono" id="tpSec" value="JBSWY3DPEHPK3PXP"></div>
          <div class="studio-grid-2">
            <div class="field-group"><label>Algorithm</label><select class="select" id="tpAlg"><option value="SHA-1">SHA-1</option><option value="SHA-256">SHA-256</option></select></div>
            <div class="field-group"><label>Digits</label><select class="select" id="tpDig"><option value="6">6 digits</option><option value="8">8 digits</option></select></div>
          </div>
          <button type="button" class="btn btn-sm btn-yellow" id="tpGen" style="align-self:flex-start">Generate Random Secret</button>
        </div>
        <div class="preview-box" style="gap:10px">
          <svg width="84" height="84" viewBox="0 0 84 84"><circle cx="42" cy="42" r="36" fill="none" stroke="var(--edge)" stroke-width="7"/><circle id="tpRing" cx="42" cy="42" r="36" fill="none" stroke="var(--accent)" stroke-width="7" stroke-dasharray="226.2" stroke-dashoffset="0" transform="rotate(-90 42 42)"/></svg>
          <div class="totp-digits" id="tpCode">------</div>
          <div class="small muted" id="tpLeft">30s remaining</div>
          <button type="button" class="btn btn-sm btn-accent" id="tpCopy">Copy Code</button>
        </div>
      </div>
    </div>`;
    let lastCode = '';
    const tick = async () => {
      if (!box.isConnected) return;
      let raw = box.querySelector('#tpSec').value.trim();
      if (raw.startsWith('otpauth://')) {
        try { const u = new URL(raw); raw = u.searchParams.get('secret') || raw; } catch {}
      }
      const keyBytes = b32dec(raw); if (!keyBytes.length) return;
      const step = 30, now = Math.floor(Date.now() / 1000), left = step - (now % step);
      const ctr = Math.floor(now / step), buf = new ArrayBuffer(8), dv = new DataView(buf);
      dv.setUint32(4, ctr, false);
      const alg = box.querySelector('#tpAlg').value, digits = +box.querySelector('#tpDig').value;
      const ck = await crypto.subtle.importKey('raw', keyBytes, { name: 'HMAC', hash: alg }, false, ['sign']);
      const sig = new Uint8Array(await crypto.subtle.sign('HMAC', ck, buf));
      const off = sig[sig.length - 1] & 0x0f;
      const bin = ((sig[off] & 0x7f) << 24) | ((sig[off + 1] & 0xff) << 16) | ((sig[off + 2] & 0xff) << 8) | (sig[off + 3] & 0xff);
      lastCode = String(bin % Math.pow(10, digits)).padStart(digits, '0');
      box.querySelector('#tpCode').textContent = digits === 6 ? `${lastCode.slice(0, 3)} ${lastCode.slice(3)}` : `${lastCode.slice(0, 4)} ${lastCode.slice(4)}`;
      box.querySelector('#tpLeft').textContent = `${left}s remaining · RFC 6238 offline`;
      box.querySelector('#tpRing').setAttribute('stroke-dashoffset', String(226.2 * (1 - left / 30)));
    };
    box.querySelector('#tpGen').onclick = () => {
      const alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
      const arr = crypto.getRandomValues(new Uint8Array(16));
      box.querySelector('#tpSec').value = [...arr].map((b) => alpha[b % 32]).join('');
      tick();
    };
    box.querySelector('#tpCopy').onclick = () => { navigator.clipboard?.writeText(lastCode).catch(()=>{}); ctx.toast(`Copied ${lastCode}`); };
    ['tpSec','tpAlg','tpDig'].forEach((id) => box.querySelector(`#${id}`).oninput = tick);
    tick(); const iv = setInterval(() => { if (!box.isConnected) clearInterval(iv); else tick(); }, 1000);
  };

  // ==================== 10. SCREEN, MIC & CAM RECORDER (with Visio Whiteboard Engine) ====================
  T['media-recorder'] = (box, ctx) => {
    let stream = null, rawStreams = [], mr = null, chunks = [], ac = null, raf = 0, tickIv = 0, compIv = 0, elapsedSec = 0, lastObjUrl = '';
    let overlayActive = false;
    const isIframe = (() => { try { return window.self !== window.top; } catch { return true; } })();
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
    const hasMd = !!(navigator.mediaDevices);
    const hasDisp = !!(hasMd && navigator.mediaDevices.getDisplayMedia);
    const hasGum = !!(hasMd && navigator.mediaDevices.getUserMedia);
    const hasMr = typeof window.MediaRecorder === 'function';
    const hasCanvasCap = typeof HTMLCanvasElement !== 'undefined' && typeof HTMLCanvasElement.prototype.captureStream === 'function';

    const checkPolicy = (feat) => {
      try {
        const p = document.permissionsPolicy || document.featurePolicy;
        if (p && typeof p.allowsFeature === 'function') return p.allowsFeature(feat);
      } catch {}
      return null;
    };
    const polCam = checkPolicy('camera');
    const polMic = checkPolicy('microphone');
    const polDisp = checkPolicy('display-capture');
    const policyBlocked = (isIframe && (polCam === false || polMic === false || polDisp === false));

    const fmtTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    const pickMime = (audioOnly) => {
      if (!hasMr || typeof MediaRecorder.isTypeSupported !== 'function') return '';
      const list = audioOnly
        ? ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4']
        : ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'];
      return list.find((m) => MediaRecorder.isTypeSupported(m)) || '';
    };
    const isBoardMode = (m) => m === 'canvas' || m === 'canvas-audio' || m === 'screen' || m === 'screen-only';
    const isScreenMode = (m) => m === 'screen' || m === 'screen-only';

    box.innerHTML = `<div class="studio-card">
      <div id="mrDiag" class="card" style="padding:10px 12px;background:var(--surface-2);font-size:12.5px;display:flex;flex-direction:column;gap:5px"></div>
      <div class="toolbar">
        <select class="select" id="mrMode" style="width:auto">
          <option value="screen">Screen + Audio (with Whiteboard)</option>
          <option value="screen-only">Screen Only (with Whiteboard)</option>
          <option value="canvas-audio">Whiteboard + Audio (Mic)</option>
          <option value="canvas">Whiteboard / Canvas (No Permission Needed)</option>
          <option value="cam">Webcam + Mic</option>
          <option value="cam-only">Webcam Only (No Mic)</option>
          <option value="mic">Microphone Only</option>
        </select>
        <button type="button" class="btn btn-yellow" id="mrStart">Start Recording</button>
        <button type="button" class="btn btn-sm" id="mrPause" disabled>Pause</button>
        <button type="button" class="btn btn-danger" id="mrStop" disabled>Stop</button>
        <span class="badge-pill mono" id="mrTime">00:00</span>
        <span class="badge-pill" id="mrStat">Idle · zero upload</span>
        <a href="#/tool/whiteboard-studio" class="btn btn-sm" style="margin-left:auto">Full Whiteboard Studio →</a>
      </div>
      <div id="mrHelp" class="hidden card" style="padding:11px 13px;border-left:4px solid var(--coral);background:var(--surface-2);font-size:12.5px;line-height:1.5"></div>
      <div class="preview-box" style="flex-direction:column;gap:10px">
        <div id="mrScreenStage" style="position:relative;display:none;max-width:100%;line-height:0;border-radius:10px;overflow:hidden;background:#111">
          <video id="mrVid" autoplay muted playsinline style="max-width:100%;max-height:360px;display:block;background:#111"></video>
        </div>
        <div id="mrCanvasWrap" style="width:100%;display:flex;flex-direction:column;gap:6px">
          <div class="toolbar" style="justify-content:space-between;gap:6px">
            <span class="small muted" id="mrBoardLabel" style="font-weight:700">Screen drawing / Whiteboard (Objects, Undo/Redo &amp; Visio shapes):</span>
            <label class="check-row small" id="mrOverlayWrap"><input type="checkbox" id="mrOverlayOpt" checked>Draw directly over live screen recording</label>
          </div>
          <div id="mrWbMount"></div>
        </div>
        <div style="width:100%;max-width:420px;height:14px;border-radius:999px;background:var(--surface-2);overflow:hidden;border:1px solid var(--edge)"><div id="mrBar" style="height:100%;width:0%;background:var(--mint);transition:width .08s"></div></div>
        <div id="mrOut" style="width:100%;display:flex;flex-direction:column;align-items:center;gap:8px"></div>
      </div>
    </div>`;

    const diagEl = box.querySelector('#mrDiag');
    const helpEl = box.querySelector('#mrHelp');
    const stage = box.querySelector('#mrScreenStage');
    const vid = box.querySelector('#mrVid');
    const wb = window.ISK_BOARD.mount(box.querySelector('#mrWbMount'), ctx, {
      compact: true, width: 760, height: 420,
      bg: ctx.handoff?.boardBg || 'dots',
      initialObjects: Array.isArray(ctx.handoff?.boardObjects) ? ctx.handoff.boardObjects : undefined
    });
    const board = wb.canvas;
    const compCanvas = document.createElement('canvas');
    const compCtx = compCanvas.getContext('2d');

    const badge = (ok, lbl) => `<span class="badge-pill ${ok ? 'badge-mint' : 'badge-coral'}">${ok ? '✓' : '✕'} ${lbl}</span>`;
    const renderDiag = (permStates = {}) => {
      const notes = [];
      if (isMobile) notes.push('<strong>Mobile browser detected:</strong> mobile browsers do not support web screen recording (<code>getDisplayMedia</code>). Use <strong>Whiteboard + Audio</strong> (over HTTPS), <strong>Whiteboard / Canvas</strong>, <strong>Webcam</strong>, or your phone’s built-in screen recorder.');
      if (isIframe) notes.push('<strong>Running inside a preview frame (iframe):</strong> embedded preview panes block Screen, Mic &amp; Camera permissions by browser policy. Open <code>ismartutilitykit-full.html</code> directly in Chrome/Edge/Firefox—or use <strong>Whiteboard / Canvas</strong> below immediately.');
      if (!window.isSecureContext && location.protocol !== 'file:') notes.push('<strong>Insecure origin:</strong> browsers require <code>https://</code> or <code>localhost</code> for camera/mic/screen capture.');
      if (location.protocol === 'file:') notes.push('<strong>Opened via <code>file://</code>:</strong> some browsers restrict <code>getDisplayMedia</code> on local file URLs. If blocked, serve locally over <code>http://localhost</code>.');
      if (policyBlocked) notes.push('<strong>Permissions-Policy blocked:</strong> this frame disallows <code>camera</code>, <code>microphone</code>, or <code>display-capture</code>.');
      const chips = [
        badge(window.isSecureContext || location.protocol === 'file:', window.isSecureContext ? 'Secure Context' : location.protocol),
        badge(!isIframe, isIframe ? 'Embedded iframe' : 'Top-level tab'),
        badge(hasDisp && polDisp !== false, 'Screen API'),
        badge(hasGum && polCam !== false, `Camera${permStates.camera ? ` (${permStates.camera})` : ''}`),
        badge(hasGum && polMic !== false, `Mic${permStates.microphone ? ` (${permStates.microphone})` : ''}`),
        badge(hasMr && hasCanvasCap, 'Canvas Record')
      ].join(' ');
      diagEl.innerHTML = `<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center"><strong class="small">Environment check:</strong> ${chips}</div>${notes.length ? `<div class="small" style="color:var(--ink-2)">${notes.join('<br>')}</div>` : ''}`;
    };
    renderDiag();
    if (navigator.permissions?.query) {
      Promise.all(['camera', 'microphone'].map((name) => navigator.permissions.query({ name }).then((r) => [name, r.state]).catch(() => [name, ''])))
        .then((pairs) => { if (box.isConnected) renderDiag(Object.fromEntries(pairs)); });
    }

    const syncModeUi = () => {
      const m = box.querySelector('#mrMode').value;
      box.querySelector('#mrCanvasWrap').classList.toggle('hidden', !isBoardMode(m));
      box.querySelector('#mrOverlayWrap').classList.toggle('hidden', !isScreenMode(m));
      const lbl = box.querySelector('#mrBoardLabel');
      if (m === 'canvas-audio') lbl.textContent = 'Whiteboard + Mic (Objects, Undo/Redo & Visio shapes):';
      else if (isScreenMode(m)) lbl.textContent = 'Screen drawing / Whiteboard (Objects, Undo/Redo & Visio shapes):';
      else lbl.textContent = 'Whiteboard drawing (Objects, Undo/Redo & Visio shapes):';
      if (!isScreenMode(m)) {
        if (overlayActive) { overlayActive = false; wb.mountInto(null, false); }
        stage.style.display = 'none';
      }
    };
    box.querySelector('#mrMode').onchange = () => { helpEl.classList.add('hidden'); syncModeUi(); };
    syncModeUi();

    const showHelp = (err, mode) => {
      const name = err?.name || '';
      const msg = err?.message || String(err);
      let title = `Capture failed (${name || 'Error'})`;
      let body = `Detail: <code>${ctx.esc(msg)}</code>`;
      let actions = `<button type="button" class="btn btn-sm btn-yellow" id="mrUseCanvas">Use Whiteboard Only</button>`;
      if (name === 'NotAllowedError' || /denied|permission|policy/i.test(msg)) {
        title = 'Permission Denied';
        if (isIframe || policyBlocked || /permissions policy/i.test(msg)) {
          body = `This embedded preview frame blocks <strong>${ctx.esc(mode)}</strong> capture by browser security policy—no permission popup can appear here.<br>• <strong>Fix:</strong> Open <code>ismartutilitykit-full.html</code> directly in a normal Chrome, Edge, or Firefox tab over <code>http://localhost</code> or <code>https://</code>.<br>• <strong>Right now:</strong> Use <strong>Whiteboard / Canvas</strong> (no permission needed).`;
        } else {
          body = `Your browser or OS denied access to <strong>${ctx.esc(mode)}</strong>.<br>• Click the <strong>lock / tune icon</strong> in the browser address bar → set Camera / Microphone to <strong>Allow</strong>, then reload.<br>• On <strong>macOS</strong>: System Settings → Privacy &amp; Security → enable <em>Screen Recording / Camera / Microphone</em> for your browser.<br>• On <strong>Windows</strong>: Settings → Privacy &amp; Security → enable <em>Camera / Microphone</em> access for apps &amp; browser.`;
        }
        if (mode === 'screen') actions = `<button type="button" class="btn btn-sm" id="mrRetryNoAud">Retry Screen Only (No Audio)</button> ` + actions;
        if (mode === 'cam') actions = `<button type="button" class="btn btn-sm" id="mrRetryNoAud">Retry Webcam Only (No Mic)</button> ` + actions;
        if (mode === 'canvas-audio') actions = `<button type="button" class="btn btn-sm" id="mrRetryNoAud">Retry Whiteboard Only (No Audio)</button> ` + actions;
      } else if (name === 'NotFoundError') {
        title = 'No Device Found';
        body = `No camera or microphone was detected for <strong>${ctx.esc(mode)}</strong>. Connect a device or switch to Whiteboard / Canvas mode.`;
      } else if (name === 'NotReadableError') {
        title = 'Device Busy';
        body = `Another app (Zoom, Meet, OBS, etc.) may already be using your camera or microphone. Close it and retry.`;
      } else if (name === 'NotSupportedError' || name === 'SecurityError') {
        title = 'Browser / Origin Restriction';
        body = `This browser context cannot start <strong>${ctx.esc(mode)}</strong> capture (<code>${ctx.esc(msg)}</code>). ${isMobile ? 'Mobile browsers do not support web screen recording; try Whiteboard / Canvas or your phone’s built-in screen recorder.' : 'Open the full standalone file over <code>https://</code> or <code>localhost</code> in Chrome/Edge/Firefox.'}`;
      }
      helpEl.innerHTML = `<strong>${title}</strong><div style="margin-top:4px">${body}</div><div class="toolbar" style="margin-top:8px">${actions}</div>`;
      helpEl.classList.remove('hidden');
      helpEl.querySelector('#mrUseCanvas')?.addEventListener('click', () => {
        box.querySelector('#mrMode').value = 'canvas'; helpEl.classList.add('hidden'); syncModeUi(); ctx.toast('Switched to Whiteboard Only');
      });
      helpEl.querySelector('#mrRetryNoAud')?.addEventListener('click', () => {
        box.querySelector('#mrMode').value = mode === 'screen' ? 'screen-only' : mode === 'cam' ? 'cam-only' : 'canvas';
        helpEl.classList.add('hidden'); syncModeUi();
        box.querySelector('#mrStart').click();
      });
    };

    const stopAll = () => {
      cancelAnimationFrame(raf); clearInterval(tickIv); clearInterval(compIv);
      raf = 0; tickIv = 0; compIv = 0;
      if (mr && mr.state !== 'inactive') { try { mr.stop(); } catch {} }
      rawStreams.forEach((s) => s && s.getTracks().forEach((t) => { try { t.stop(); } catch {} }));
      rawStreams = [];
      if (stream) { stream.getTracks().forEach((t) => { try { t.stop(); } catch {} }); stream = null; }
      if (ac) { ac.close().catch(() => {}); ac = null; }
      if (overlayActive) { overlayActive = false; wb.mountInto(null, false); }
      if (box.isConnected) {
        stage.style.display = 'none';
        vid.srcObject = null;
        box.querySelector('#mrStart').disabled = false;
        box.querySelector('#mrPause').disabled = true; box.querySelector('#mrPause').textContent = 'Pause';
        box.querySelector('#mrStop').disabled = true;
        box.querySelector('#mrBar').style.width = '0%';
      }
    };

    box.querySelector('#mrStart').onclick = async () => {
      helpEl.classList.add('hidden');
      if (!hasMr) return showHelp(new Error('MediaRecorder API not supported in this browser'), 'recorder');
      const mode = box.querySelector('#mrMode').value;
      const wantOverlay = isScreenMode(mode) && box.querySelector('#mrOverlayOpt').checked && hasCanvasCap;
      try {
        let recStream = null;
        rawStreams = [];
        if (mode === 'canvas' || mode === 'canvas-audio') {
          if (!hasCanvasCap) throw new Error('canvas.captureStream is not supported in this browser');
          if (overlayActive) { overlayActive = false; wb.mountInto(null, false); }
          let micS = null;
          if (mode === 'canvas-audio') {
            if (!hasGum) throw Object.assign(new Error('getUserMedia unavailable in this context'), { name: 'NotSupportedError' });
            micS = await navigator.mediaDevices.getUserMedia({ audio: true });
          }
          compCanvas.width = board.width; compCanvas.height = board.height;
          const cS = compCanvas.captureStream(30);
          const vTrack = cS.getVideoTracks()[0];
          const pumpBoard = () => {
            if (!box.isConnected || !rawStreams.length) return;
            compCtx.clearRect(0, 0, compCanvas.width, compCanvas.height);
            compCtx.drawImage(board, 0, 0);
            if (vTrack && typeof vTrack.requestFrame === 'function') vTrack.requestFrame();
          };
          rawStreams.push(cS);
          if (micS) rawStreams.push(micS);
          pumpBoard();
          compIv = setInterval(pumpBoard, 50);
          recStream = micS ? new MediaStream([...cS.getVideoTracks(), ...micS.getAudioTracks()]) : cS;
        } else if (mode === 'screen' || mode === 'screen-only') {
          if (!hasDisp) throw Object.assign(new Error('getDisplayMedia unavailable in this context'), { name: 'NotSupportedError' });
          let scrS = null;
          if (mode === 'screen') {
            try { scrS = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true }); }
            catch (err) {
              if (err?.name === 'NotAllowedError') throw err;
              scrS = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
              ctx.toast('Audio unavailable — recording screen video only');
            }
          } else {
            scrS = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
          }
          rawStreams.push(scrS);
          stage.style.display = 'inline-block';
          vid.srcObject = scrS;
          try { await vid.play(); } catch {}
          if (wantOverlay) {
            overlayActive = true;
            wb.mountInto(stage, true);
            compCanvas.width = 1280; compCanvas.height = 720;
            const drawComp = () => {
              if (!box.isConnected || !rawStreams.length) return;
              const vw = vid.videoWidth || 1280, vh = vid.videoHeight || 720;
              const sc = Math.min(1, 1280 / Math.max(1, vw));
              const cw = Math.max(2, Math.round(vw * sc)), ch = Math.max(2, Math.round(vh * sc));
              if (compCanvas.width !== cw || compCanvas.height !== ch) { compCanvas.width = cw; compCanvas.height = ch; }
              compCtx.clearRect(0, 0, cw, ch);
              if (vid.readyState >= 2) compCtx.drawImage(vid, 0, 0, cw, ch);
              compCtx.drawImage(board, 0, 0, cw, ch);
            };
            drawComp();
            compIv = setInterval(drawComp, 33);
            const compS = compCanvas.captureStream(30);
            rawStreams.push(compS);
            recStream = new MediaStream([...compS.getVideoTracks(), ...scrS.getAudioTracks()]);
          } else {
            if (overlayActive) { overlayActive = false; wb.mountInto(null, false); }
            recStream = scrS;
          }
        } else if (mode === 'cam') {
          if (!hasGum) throw Object.assign(new Error('getUserMedia unavailable in this context'), { name: 'NotSupportedError' });
          recStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
          rawStreams.push(recStream);
        } else if (mode === 'cam-only') {
          if (!hasGum) throw Object.assign(new Error('getUserMedia unavailable in this context'), { name: 'NotSupportedError' });
          recStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
          rawStreams.push(recStream);
        } else {
          if (!hasGum) throw Object.assign(new Error('getUserMedia unavailable in this context'), { name: 'NotSupportedError' });
          recStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          rawStreams.push(recStream);
        }

        stream = recStream;
        if (!isScreenMode(mode)) {
          if (mode !== 'mic' && mode !== 'canvas' && mode !== 'canvas-audio') {
            stage.style.display = 'inline-block';
            vid.srcObject = stream;
            try { await vid.play(); } catch {}
          } else {
            stage.style.display = 'none';
          }
        }

        rawStreams.forEach((s) => s.getTracks().forEach((t) => { t.onended = () => { if (mr && mr.state !== 'inactive') stopAll(); }; }));

        if (stream.getAudioTracks().length) {
          ac = new (window.AudioContext || window.webkitAudioContext)();
          const src = ac.createMediaStreamSource(stream), an = ac.createAnalyser(); an.fftSize = 256; src.connect(an);
          const data = new Uint8Array(an.frequencyBinCount);
          const meter = () => {
            if (!ac || !box.isConnected) return;
            an.getByteTimeDomainData(data);
            const max = data.reduce((m, v) => Math.max(m, Math.abs(v - 128)), 0);
            box.querySelector('#mrBar').style.width = `${Math.min(100, max * 2)}%`;
            raf = requestAnimationFrame(meter);
          };
          meter();
        }

        chunks = [];
        const audioOnly = mode === 'mic';
        const mime = pickMime(audioOnly);
        mr = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
        mr.ondataavailable = (e) => e.data?.size && chunks.push(e.data);
        mr.onstop = () => {
          if (!box.isConnected) return;
          const type = mr.mimeType || (audioOnly ? 'audio/webm' : 'video/webm');
          const ext = type.includes('mp4') ? 'mp4' : type.includes('ogg') ? 'ogg' : 'webm';
          const blob = new Blob(chunks, { type });
          if (!blob.size) {
            box.querySelector('#mrOut').innerHTML = `<div class="small muted">No media frames captured (try recording for a bit longer or checking device permissions).</div>`;
            box.querySelector('#mrStat').textContent = 'No data captured';
            return;
          }
          if (lastObjUrl) URL.revokeObjectURL(lastObjUrl);
          lastObjUrl = URL.createObjectURL(blob);
          const player = audioOnly
            ? `<audio controls src="${lastObjUrl}" style="width:100%;max-width:420px"></audio>`
            : `<video controls src="${lastObjUrl}" style="max-width:100%;max-height:260px;border-radius:10px;background:#111"></video>`;
          box.querySelector('#mrOut').innerHTML = `${player}<div class="toolbar"><button type="button" class="btn btn-sm btn-accent" id="mrDl">Download ${audioOnly ? 'Audio' : 'Video'} (${ctx.fmtBytes(blob.size)})</button></div>`;
          box.querySelector('#mrDl').onclick = () => ctx.downloadBlob(blob, `recording-${mode}-${Date.now()}.${ext}`);
          box.querySelector('#mrStat').textContent = `Saved locally · ${ctx.fmtBytes(blob.size)}`;
        };
        elapsedSec = 0; box.querySelector('#mrTime').textContent = '00:00';
        tickIv = setInterval(() => {
          if (!box.isConnected) { stopAll(); return; }
          if (mr && mr.state === 'recording') { elapsedSec++; box.querySelector('#mrTime').textContent = fmtTime(elapsedSec); }
        }, 1000);
        mr.start(250);
        box.querySelector('#mrStart').disabled = true;
        box.querySelector('#mrPause').disabled = false;
        box.querySelector('#mrStop').disabled = false;
        box.querySelector('#mrStat').textContent =
          mode === 'canvas-audio' ? 'Recording whiteboard + mic…'
          : mode === 'canvas' ? 'Recording whiteboard…'
          : wantOverlay ? 'Recording screen + live drawing…'
          : 'Recording locally…';
      } catch (e) {
        stopAll();
        box.querySelector('#mrStat').textContent = `Blocked / unavailable (${e.name || 'Error'})`;
        showHelp(e, mode);
        ctx.toast('Capture blocked: ' + (e.message || e.name));
      }
    };

    box.querySelector('#mrPause').onclick = () => {
      if (!mr) return;
      if (mr.state === 'recording') { mr.pause(); box.querySelector('#mrPause').textContent = 'Resume'; box.querySelector('#mrStat').textContent = 'Paused'; }
      else if (mr.state === 'paused') { mr.resume(); box.querySelector('#mrPause').textContent = 'Pause'; box.querySelector('#mrStat').textContent = 'Recording…'; }
    };
    box.querySelector('#mrStop').onclick = stopAll;
  };
})();
