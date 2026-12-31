/* iSmartUtilityKit Tools B — Design (3), Files (2), Utilities (3), Business (1), Social (2), Security (2), Media (1) = 14 working studios */
(() => {
  'use strict';
  const T = (window.PK_TOOLS = window.PK_TOOLS || {});

  // ==================== SHARED BUSINESS BRAND KIT ====================
  const BRAND_KEY = 'pk_brand_kit_v1';
  const BRAND_DEFAULTS = {
    company: 'iSmartUtilityKit Studio',
    tagline: 'Design & Local-First Engineering',
    address: '42 MG Road, Indiranagar, Bengaluru 560038',
    contact: 'hello@ismartutilitykit.local · +91 98765 43210',
    taxId: 'GSTIN: 29AABCP1234F1Z5',
    accent: '#3554f5',
    layout: 'band', // band | split | center
    headerNote: 'ORIGINAL FOR RECIPIENT',
    footerNote: 'Thank you for your business! Please retain this document for your records.',
    footerLegal: 'Generated locally with iSmartUtilityKit · Zero cloud uploads',
    sigName: 'Authorized Signatory',
    logoDataUrl: '',
    bannerDataUrl: '',
    sigDataUrl: ''
  };

  function loadBrand() {
    try { return { ...BRAND_DEFAULTS, ...(JSON.parse(localStorage.getItem(BRAND_KEY) || '{}')) }; }
    catch { return { ...BRAND_DEFAULTS }; }
  }
  function saveBrand(b) {
    try { localStorage.setItem(BRAND_KEY, JSON.stringify(b)); } catch {}
  }
  function makeMonogramDataUrl(name, color = '#3554f5') {
    const words = String(name || 'PK').trim().split(/\s+/).filter(Boolean);
    const initials = (words.length >= 2 ? words[0][0] + words[1][0] : (words[0] || 'PK').slice(0, 2)).toUpperCase();
    const cv = document.createElement('canvas'); cv.width = 160; cv.height = 160;
    const g = cv.getContext('2d');
    g.fillStyle = color; g.beginPath(); g.roundRect(0, 0, 160, 160, 34); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.16)'; g.beginPath(); g.arc(132, 28, 42, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff'; g.font = '900 66px system-ui, -apple-system, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(initials, 80, 84);
    return cv.toDataURL('image/png');
  }
  function effectiveLogoUrl(brand) {
    return brand.logoDataUrl || makeMonogramDataUrl(brand.company, brand.accent || '#3554f5');
  }
  function pdfSafe(s) {
    return String(s ?? '')
      .replace(/₹/g, 'Rs. ').replace(/€/g, 'EUR ').replace(/£/g, 'GBP ').replace(/¥/g, 'JPY ')
      .replace(/[—–]/g, '-').replace(/·/g, '|').replace(/×/g, 'x').replace(/[^\x20-\x7E\xA0-\xFF]/g, '');
  }
  function hexToPdfRgb(hex) {
    const [r, g, b] = hexToRgb(hex || '#3554f5');
    return window.PDFLib.rgb(r / 255, g / 255, b / 255);
  }
  function dataUrlToPngBytes(url) {
    return new Promise((resolve) => {
      if (!url) return resolve(null);
      const im = new Image();
      im.onload = () => {
        const sc = Math.min(1, 700 / Math.max(im.naturalWidth || 1, im.naturalHeight || 1));
        const cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round((im.naturalWidth || 160) * sc));
        cv.height = Math.max(1, Math.round((im.naturalHeight || 160) * sc));
        cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
        cv.toBlob(async (bl) => resolve(bl ? new Uint8Array(await bl.arrayBuffer()) : null), 'image/png');
      };
      im.onerror = () => resolve(null);
      im.src = url;
    });
  }
  function fileToDataUrl(file) {
    return new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onload = () => res(String(fr.result || ''));
      fr.onerror = rej;
      fr.readAsDataURL(file);
    });
  }
  function isDarkHex(hex) {
    const [r, g, b] = hexToRgb(hex || '#3554f5');
    return luminance(r, g, b) < 0.45;
  }
  function renderHeaderHtml(brand, title, subtitle, esc) {
    const logo = effectiveLogoUrl(brand);
    const col = brand.accent || '#3554f5';
    const onCol = isDarkHex(col) ? '#ffffff' : '#171717';
    const onColMuted = isDarkHex(col) ? 'rgba(255,255,255,0.82)' : 'rgba(23,23,23,0.72)';
    const banner = brand.bannerDataUrl ? `<img src="${brand.bannerDataUrl}" class="doc-brand-banner" alt="Brand banner">` : '';
    const note = brand.headerNote ? `<div style="font-size:10px;letter-spacing:0.08em;text-transform:uppercase;opacity:0.85">${esc(brand.headerNote)}</div>` : '';
    const meta = `<div style="font-size:11px;line-height:1.45">${brand.tagline ? `<div>${esc(brand.tagline)}</div>` : ''}${brand.address ? `<div>${esc(brand.address)}</div>` : ''}${brand.contact ? `<div>${esc(brand.contact)}</div>` : ''}${brand.taxId ? `<div><strong>${esc(brand.taxId)}</strong></div>` : ''}</div>`;
    if (brand.layout === 'center') {
      return `${banner}<div style="text-align:center;border-bottom:2.5px solid ${col};padding-bottom:12px;display:flex;flex-direction:column;align-items:center;gap:6px">
        <img src="${logo}" class="doc-brand-logo" alt="Logo">
        <strong style="font-size:19px;color:${col}">${esc(brand.company)}</strong>
        <div style="color:#52525b">${meta}</div>
        ${note}
        <div style="margin-top:4px"><strong style="font-size:17px">${esc(title)}</strong><div style="font-size:11.5px;color:#52525b">${esc(subtitle)}</div></div>
      </div>`;
    }
    if (brand.layout === 'split') {
      return `${banner}<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:14px;border-bottom:2.5px solid ${col};padding-bottom:12px;flex-wrap:wrap">
        <div style="display:flex;gap:12px;align-items:flex-start">
          <img src="${logo}" class="doc-brand-logo" alt="Logo">
          <div><strong style="font-size:17px;color:${col}">${esc(brand.company)}</strong><div style="color:#52525b">${meta}</div></div>
        </div>
        <div style="text-align:right">${note}<strong style="font-size:20px;color:${col}">${esc(title)}</strong><div style="font-size:11.5px;color:#52525b">${esc(subtitle)}</div></div>
      </div>`;
    }
    return `${banner ? `<div style="margin:-16px -16px 6px">${banner}</div>` : ''}<div class="doc-head-band" style="background:${col};color:${onCol}">
      <div style="display:flex;gap:12px;align-items:center;min-width:0">
        <img src="${logo}" class="doc-brand-logo" alt="Logo" style="border-color:rgba(255,255,255,0.35)">
        <div><strong style="font-size:18px;display:block">${esc(brand.company)}</strong><div style="color:${onColMuted}">${meta}</div></div>
      </div>
      <div style="text-align:right;flex-shrink:0">${note}<strong style="font-size:21px;display:block;letter-spacing:0.02em">${esc(title)}</strong><div style="font-size:11.5px;color:${onColMuted}">${esc(subtitle)}</div></div>
    </div>`;
  }
  function renderFooterHtml(brand, extraLeft, esc) {
    const col = brand.accent || '#3554f5';
    return `<div class="doc-footer-strip" style="border-top:2px solid ${col}">
      <div style="line-height:1.45">
        ${extraLeft ? `<div style="margin-bottom:3px">${extraLeft}</div>` : ''}
        ${brand.footerNote ? `<div style="font-weight:600;color:#27272a">${esc(brand.footerNote)}</div>` : ''}
        ${brand.footerLegal ? `<div style="color:#71717a">${esc(brand.footerLegal)}</div>` : ''}
      </div>
      <div style="text-align:right;flex-shrink:0">
        ${brand.sigDataUrl ? `<img src="${brand.sigDataUrl}" class="doc-sig-img" alt="Signature">` : `<div style="height:24px;border-bottom:1px solid #a1a1aa;width:116px;margin-left:auto;margin-bottom:2px"></div>`}
        <div style="font-weight:600;color:#27272a">${esc(brand.sigName || 'Authorized Signatory')}</div>
      </div>
    </div>`;
  }
  function mountBrandControls(slot, brand, onChange, ctx, openDefault = false) {
    slot.innerHTML = `<details class="card" style="padding:12px 14px;background:var(--surface-2)"${openDefault ? ' open' : ''}>
      <summary style="cursor:pointer;font-weight:800;font-size:13px;display:flex;justify-content:space-between;align-items:center">
        <span>Brand Kit · Logo, Banner, Header &amp; Footer</span>
        <span class="badge-pill badge-yellow">Shared across Business docs</span>
      </summary>
      <div style="display:flex;flex-direction:column;gap:9px;margin-top:12px">
        <div class="toolbar">
          <label class="btn btn-sm btn-yellow">Upload Logo<input type="file" accept="image/*" id="bkLogo" class="sr-only"></label>
          <button type="button" class="btn btn-sm" id="bkLogoClr">Use Monogram</button>
          <label class="btn btn-sm">Header Banner<input type="file" accept="image/*" id="bkBanner" class="sr-only"></label>
          <button type="button" class="btn btn-sm" id="bkBanClr">Clear Banner</button>
          <label class="btn btn-sm">Signature Img<input type="file" accept="image/*" id="bkSig" class="sr-only"></label>
          <button type="button" class="btn btn-sm" id="bkSigClr">Clear Sig</button>
        </div>
        <div class="studio-grid-2">
          <div class="field-group"><label>Business Name</label><input class="input" id="bkCo" value="${ctx.esc(brand.company)}"></div>
          <div class="field-group"><label>Tagline</label><input class="input" id="bkTag" value="${ctx.esc(brand.tagline)}"></div>
          <div class="field-group"><label>Address</label><input class="input" id="bkAddr" value="${ctx.esc(brand.address)}"></div>
          <div class="field-group"><label>Contact (email / phone)</label><input class="input" id="bkCon" value="${ctx.esc(brand.contact)}"></div>
          <div class="field-group"><label>Tax / GSTIN / VAT ID</label><input class="input" id="bkTax" value="${ctx.esc(brand.taxId)}"></div>
          <div class="field-group"><label>Header Layout</label><select class="select" id="bkLay"><option value="band"${brand.layout==='band'?' selected':''}>Colored Band</option><option value="split"${brand.layout==='split'?' selected':''}>Clean Split</option><option value="center"${brand.layout==='center'?' selected':''}>Centered Letterhead</option></select></div>
          <div class="field-group"><label>Header Label</label><input class="input" id="bkHNote" value="${ctx.esc(brand.headerNote)}"></div>
          <div class="field-group"><label>Brand Accent</label><input type="color" id="bkAcc" value="${brand.accent}" style="height:36px;width:100%"></div>
        </div>
        <div class="studio-grid-2">
          <div class="field-group"><label>Footer Thank-You / Terms</label><input class="input" id="bkFNote" value="${ctx.esc(brand.footerNote)}"></div>
          <div class="field-group"><label>Footer Legal / Subline</label><input class="input" id="bkFLeg" value="${ctx.esc(brand.footerLegal)}"></div>
        </div>
        <div class="toolbar" style="justify-content:space-between">
          <div class="field-group" style="flex:1;max-width:260px"><label>Signatory Name</label><input class="input" id="bkSigN" value="${ctx.esc(brand.sigName)}"></div>
          <div class="toolbar">
            <button type="button" class="btn btn-sm" id="bkReset">Reset defaults</button>
            <button type="button" class="btn btn-sm btn-dark" id="bkSave">Save Brand Kit</button>
          </div>
        </div>
      </div>
    </details>`;
    const bind = (id, key) => { const el = slot.querySelector('#' + id); el.oninput = () => { brand[key] = el.value; onChange(); }; };
    bind('bkCo', 'company'); bind('bkTag', 'tagline'); bind('bkAddr', 'address'); bind('bkCon', 'contact');
    bind('bkTax', 'taxId'); bind('bkLay', 'layout'); bind('bkHNote', 'headerNote'); bind('bkAcc', 'accent');
    bind('bkFNote', 'footerNote'); bind('bkFLeg', 'footerLegal'); bind('bkSigN', 'sigName');
    const bindFile = (id, key, label) => {
      slot.querySelector('#' + id).onchange = async (e) => {
        const f = e.target.files?.[0]; if (!f) return;
        brand[key] = await fileToDataUrl(f); onChange(); ctx.toast(`${label} updated`);
      };
    };
    bindFile('bkLogo', 'logoDataUrl', 'Logo');
    bindFile('bkBanner', 'bannerDataUrl', 'Header banner');
    bindFile('bkSig', 'sigDataUrl', 'Signature');
    slot.querySelector('#bkLogoClr').onclick = () => { brand.logoDataUrl = ''; onChange(); ctx.toast('Using monogram logo'); };
    slot.querySelector('#bkBanClr').onclick = () => { brand.bannerDataUrl = ''; onChange(); };
    slot.querySelector('#bkSigClr').onclick = () => { brand.sigDataUrl = ''; onChange(); };
    slot.querySelector('#bkSave').onclick = () => { saveBrand(brand); ctx.toast('Brand kit saved locally'); };
    slot.querySelector('#bkReset').onclick = () => { Object.assign(brand, BRAND_DEFAULTS); saveBrand(brand); mountBrandControls(slot, brand, onChange, ctx, true); onChange(); ctx.toast('Brand kit reset'); };
  }
  async function drawPdfBranding(doc, page, brand, title, subtitle) {
    const { StandardFonts, rgb } = window.PDFLib;
    const f = await doc.embedFont(StandardFonts.Helvetica);
    const b = await doc.embedFont(StandardFonts.HelveticaBold);
    const { width, height } = page.getSize();
    const accent = hexToPdfRgb(brand.accent || '#3554f5');
    const onDark = isDarkHex(brand.accent || '#3554f5') ? rgb(1, 1, 1) : rgb(0.1, 0.1, 0.1);
    const onDarkSub = isDarkHex(brand.accent || '#3554f5') ? rgb(0.9, 0.92, 0.97) : rgb(0.25, 0.25, 0.25);

    let topY = height;
    if (brand.bannerDataUrl) {
      const bb = await dataUrlToPngBytes(brand.bannerDataUrl);
      if (bb) { const bi = await doc.embedPng(bb); page.drawImage(bi, { x: 0, y: height - 54, width, height: 54 }); topY = height - 54; }
    }
    const bandH = 92;
    const logoBytes = await dataUrlToPngBytes(effectiveLogoUrl(brand));
    const logoImg = logoBytes ? await doc.embedPng(logoBytes) : null;

    if (brand.layout === 'band') {
      page.drawRectangle({ x: 0, y: topY - bandH, width, height: bandH, color: accent });
      if (logoImg) page.drawImage(logoImg, { x: 32, y: topY - 68, width: 46, height: 46 });
      const tx = logoImg ? 90 : 32;
      page.drawText(pdfSafe(brand.company), { x: tx, y: topY - 34, size: 16, font: b, color: onDark });
      if (brand.tagline) page.drawText(pdfSafe(brand.tagline), { x: tx, y: topY - 49, size: 8.5, font: f, color: onDarkSub });
      if (brand.address) page.drawText(pdfSafe(brand.address).slice(0, 62), { x: tx, y: topY - 62, size: 8, font: f, color: onDarkSub });
      if (brand.contact || brand.taxId) page.drawText(pdfSafe(`${brand.contact}  ${brand.taxId}`).slice(0, 74), { x: tx, y: topY - 75, size: 8, font: f, color: onDarkSub });
      if (brand.headerNote) page.drawText(pdfSafe(brand.headerNote).slice(0, 32), { x: width - 190, y: topY - 26, size: 7.5, font: f, color: onDarkSub });
      page.drawText(pdfSafe(title), { x: width - 190, y: topY - 48, size: 18, font: b, color: onDark });
      page.drawText(pdfSafe(subtitle).slice(0, 36), { x: width - 190, y: topY - 64, size: 8.5, font: f, color: onDarkSub });
    } else {
      page.drawRectangle({ x: 0, y: topY - bandH - 4, width, height: 3, color: accent });
      if (logoImg) page.drawImage(logoImg, { x: 32, y: topY - 72, width: 46, height: 46 });
      const tx = logoImg ? 90 : 32;
      page.drawText(pdfSafe(brand.company), { x: tx, y: topY - 34, size: 16, font: b, color: accent });
      if (brand.tagline) page.drawText(pdfSafe(brand.tagline), { x: tx, y: topY - 49, size: 8.5, font: f, color: rgb(0.35, 0.35, 0.38) });
      if (brand.address) page.drawText(pdfSafe(brand.address).slice(0, 62), { x: tx, y: topY - 62, size: 8, font: f, color: rgb(0.35, 0.35, 0.38) });
      if (brand.contact || brand.taxId) page.drawText(pdfSafe(`${brand.contact}  ${brand.taxId}`).slice(0, 74), { x: tx, y: topY - 75, size: 8, font: f, color: rgb(0.35, 0.35, 0.38) });
      page.drawText(pdfSafe(title), { x: width - 190, y: topY - 42, size: 18, font: b, color: accent });
      page.drawText(pdfSafe(subtitle).slice(0, 36), { x: width - 190, y: topY - 58, size: 8.5, font: f, color: rgb(0.35, 0.35, 0.38) });
    }

    // Footer strip + optional signature
    page.drawLine({ start: { x: 32, y: 66 }, end: { x: width - 32, y: 66 }, thickness: 1.5, color: accent });
    if (brand.footerNote) page.drawText(pdfSafe(brand.footerNote).slice(0, 72), { x: 32, y: 48, size: 8.5, font: b, color: rgb(0.2, 0.2, 0.22) });
    if (brand.footerLegal) page.drawText(pdfSafe(brand.footerLegal).slice(0, 78), { x: 32, y: 34, size: 7.5, font: f, color: rgb(0.45, 0.45, 0.48) });
    if (brand.sigDataUrl) {
      const sb = await dataUrlToPngBytes(brand.sigDataUrl);
      if (sb) { const si = await doc.embedPng(sb); page.drawImage(si, { x: width - 140, y: 36, width: 96, height: 26 }); }
    } else {
      page.drawLine({ start: { x: width - 148, y: 40 }, end: { x: width - 32, y: 40 }, thickness: 0.7, color: rgb(0.6, 0.6, 0.65) });
    }
    page.drawText(pdfSafe(brand.sigName || 'Authorized Signatory').slice(0, 26), { x: width - 144, y: 26, size: 7.5, font: f, color: rgb(0.25, 0.25, 0.28) });
    return { contentTopY: topY - bandH - 28, f, b, accent };
  }

  window.PK_BRAND = { loadBrand, saveBrand, makeMonogramDataUrl, effectiveLogoUrl, pdfSafe, hexToPdfRgb, renderHeaderHtml, renderFooterHtml, mountBrandControls, drawPdfBranding };

  function hslToHex(h, s, l) {
    h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
    const f = (n) => {
      const k = (n + h / 30) % 12;
      const a = s * Math.min(l, 1 - l);
      const col = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
      return Math.round(255 * col).toString(16).padStart(2, '0');
    };
    return `#${f(0)}${f(8)}${f(4)}`;
  }

  function hexToRgb(hex) {
    const clean = String(hex).replace('#', '').trim();
    const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
    const n = parseInt(full, 16);
    if (Number.isNaN(n)) return [53, 84, 245];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let h = 0, s = 0, l = (mx + mn) / 2;
    if (d !== 0) {
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      if (mx === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
      else if (mx === g) h = ((b - r) / d + 2) * 60;
      else h = ((r - g) / d + 4) * 60;
    }
    return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
  }

  function luminance(r, g, b) {
    const t = [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * t[0] + 0.7152 * t[1] + 0.0722 * t[2];
  }

  function contrastRatio(rgb1, rgb2) {
    const l1 = luminance(...rgb1), l2 = luminance(...rgb2);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }

  // Safe recursive-descent math evaluator (zero eval / Function)
  function safeEvalMath(expr) {
    const s = String(expr || '').replace(/×/g, '*').replace(/÷/g, '/').replace(/π/gi, String(Math.PI)).replace(/\^/g, '**').trim();
    if (!s) return NaN;
    let pos = 0;
    const skip = () => { while (pos < s.length && s[pos] === ' ') pos++; };
    const parseFactor = () => {
      skip();
      if (s[pos] === '+') { pos++; return parseFactor(); }
      if (s[pos] === '-') { pos++; return -parseFactor(); }
      if (s[pos] === '(') { pos++; const v = parseExpr(); skip(); if (s[pos] === ')') pos++; return v; }
      const fnM = s.slice(pos).match(/^(sqrt|sin|cos|tan|abs|log|ln|exp)\s*\(/i);
      if (fnM) {
        pos += fnM[0].length;
        const arg = parseExpr(); skip(); if (s[pos] === ')') pos++;
        switch (fnM[1].toLowerCase()) {
          case 'sqrt': return Math.sqrt(arg);
          case 'sin': return Math.sin(arg);
          case 'cos': return Math.cos(arg);
          case 'tan': return Math.tan(arg);
          case 'abs': return Math.abs(arg);
          case 'log': return Math.log10(arg);
          case 'ln': return Math.log(arg);
          case 'exp': return Math.exp(arg);
        }
      }
      const numM = s.slice(pos).match(/^\d+(\.\d+)?/);
      if (numM) { pos += numM[0].length; return Number(numM[0]); }
      throw new Error(`Unexpected token at ${pos}`);
    };
    const parsePow = () => {
      let left = parseFactor(); skip();
      if (s.slice(pos, pos + 2) === '**') { pos += 2; left = Math.pow(left, parsePow()); }
      return left;
    };
    const parseTerm = () => {
      let v = parsePow();
      while (true) {
        skip();
        if (s[pos] === '*' && s[pos + 1] !== '*') { pos++; v *= parsePow(); }
        else if (s[pos] === '/') { pos++; v /= parsePow(); }
        else if (s[pos] === '%') { pos++; v %= parsePow(); }
        else break;
      }
      return v;
    };
    const parseExpr = () => {
      let v = parseTerm();
      while (true) {
        skip();
        if (s[pos] === '+') { pos++; v += parseTerm(); }
        else if (s[pos] === '-') { pos++; v -= parseTerm(); }
        else break;
      }
      return v;
    };
    const res = parseExpr(); skip();
    if (pos < s.length) throw new Error('Trailing characters');
    return res;
  }

  // ==================== 18. COLOR PICKER & HARMONIES ====================
  T['color-tools'] = (el, ctx) => {
    let h = 230, s = 88, l = 58, a = 100;
    el.innerHTML = `
      <div class="studio-card">
        <div class="toolbar">
          <input type="color" id="ctPick" value="#3554f5" style="width:46px;height:38px;border:0;background:none;cursor:pointer">
          <input class="input mono" id="ctHex" value="#3554f5" style="max-width:160px">
          <button class="btn btn-yellow" id="ctRand">Random</button>
          <span id="ctWcag" class="badge-pill"></span>
        </div>
        <div class="studio-grid-2">
          <div style="display:flex;flex-direction:column;gap:10px">
            <div id="ctSwatch" style="height:110px;border-radius:12px;border:1px solid var(--edge);background:#3554f5"></div>
            ${[['ctH','Hue',0,360,230,'°'],['ctS','Sat',0,100,88,'%'],['ctL','Light',0,100,58,'%'],['ctA','Alpha',0,100,100,'%']].map(([id,lbl,mn,mx,v,u]) =>
              `<div class="slider-row"><label class="small" style="min-width:44px;font-weight:700">${lbl}</label><input type="range" id="${id}" min="${mn}" max="${mx}" value="${v}"><span class="slider-val" id="${id}V">${v}${u}</span></div>`
            ).join('')}
          </div>
          <div id="ctFormats" class="ws-list"></div>
        </div>
        <div><strong class="small">Harmonies (click to copy)</strong><div class="swatch-grid" id="ctHarm" style="margin-top:6px"></div></div>
        <div><strong class="small">50–950 Scale (click to copy)</strong><div class="swatch-grid" id="ctScale" style="margin-top:6px"></div></div>
      </div>`;
    const copy = (v) => { navigator.clipboard?.writeText(v).catch(()=>{}); ctx.toast(`Copied ${v}`); };
    const render = () => {
      const hex = hslToHex(h, s, l);
      const [r, g, b] = hexToRgb(hex);
      const alpha = (a / 100).toFixed(2);
      el.querySelector('#ctPick').value = hex;
      el.querySelector('#ctHex').value = hex;
      el.querySelector('#ctSwatch').style.background = `rgba(${r},${g},${b},${alpha})`;
      el.querySelector('#ctH').value = h; el.querySelector('#ctHV').textContent = `${h}°`;
      el.querySelector('#ctS').value = s; el.querySelector('#ctSV').textContent = `${s}%`;
      el.querySelector('#ctL').value = l; el.querySelector('#ctLV').textContent = `${l}%`;
      el.querySelector('#ctA').value = a; el.querySelector('#ctAV').textContent = `${a}%`;
      const crW = contrastRatio([r, g, b], [255, 255, 255]).toFixed(2);
      const crB = contrastRatio([r, g, b], [17, 17, 17]).toFixed(2);
      const apcaY = (rr, gg, bb) => {
        const s = (v) => Math.pow(v / 255, 2.4);
        const y = 0.2126729 * s(rr) + 0.7151522 * s(gg) + 0.0721750 * s(bb);
        return y > 0.022 ? y : y + Math.pow(0.022 - y, 1.414);
      };
      const apcaLc = (fgRgb, bgRgb) => {
        const yt = apcaY(...fgRgb), yb = apcaY(...bgRgb);
        const norm = yb > yt ? (Math.pow(yb, 0.56) - Math.pow(yt, 0.57)) * 1.14 : (Math.pow(yb, 0.65) - Math.pow(yt, 0.62)) * 1.14;
        return Math.abs(norm) < 0.1 ? 0 : Math.round(norm * 100);
      };
      const lcW = apcaLc([r, g, b], [255, 255, 255]), lcB = apcaLc([r, g, b], [17, 17, 17]);
      el.querySelector('#ctWcag').textContent = `WCAG W ${crW}:1 · B ${crB}:1 | APCA Lc ${Math.abs(lcW)}/${Math.abs(lcB)}`;
      const rgbToOklch = (rr, gg, bb) => {
        const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
        const lr = lin(rr), lg = lin(gg), lb = lin(bb);
        const l1 = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
        const m1 = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
        const s1 = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
        const L = 0.2104542553 * l1 + 0.7936177850 * m1 - 0.0040720468 * s1;
        const A = 1.9779984951 * l1 - 2.4285922050 * m1 + 0.4505937099 * s1;
        const B = 0.0259040371 * l1 + 0.7827717662 * m1 - 0.8086757660 * s1;
        const C = Math.hypot(A, B);
        let H = (Math.atan2(B, A) * 180) / Math.PI; if (H < 0) H += 360;
        return `oklch(${(L * 100).toFixed(1)}% ${C.toFixed(3)} ${H.toFixed(1)})`;
      };
      const fmts = [
        ['HEX', hex],
        ['RGB', a < 100 ? `rgba(${r}, ${g}, ${b}, ${alpha})` : `rgb(${r}, ${g}, ${b})`],
        ['HSL', `hsl(${h}, ${s}%, ${l}%)`],
        ['OKLCH', rgbToOklch(r, g, b)],
        ['CSS Var', `--brand: ${hex};`]
      ];
      const simCvd = (rr, gg, bb, m) => {
        const cl = (v) => Math.max(0, Math.min(255, Math.round(v)));
        const r2 = cl(rr * m[0] + gg * m[1] + bb * m[2]);
        const g2 = cl(rr * m[3] + gg * m[4] + bb * m[5]);
        const b2 = cl(rr * m[6] + gg * m[7] + bb * m[8]);
        return '#' + [r2, g2, b2].map((x) => x.toString(16).padStart(2, '0')).join('');
      };
      const cvds = [
        ['Normal', hex],
        ['Protanopia', simCvd(r, g, b, [0.567,0.433,0, 0.558,0.442,0, 0,0.242,0.758])],
        ['Deuteranopia', simCvd(r, g, b, [0.625,0.375,0, 0.7,0.3,0, 0,0.3,0.7])],
        ['Tritanopia', simCvd(r, g, b, [0.95,0.05,0, 0,0.433,0.567, 0,0.475,0.525])]
      ];
      el.querySelector('#ctFormats').innerHTML = fmts.map(([k, v]) => `<div class="ws-row"><strong class="small" style="min-width:60px">${k}</strong><span class="mono small">${v}</span><button class="btn btn-sm" data-cp="${v}" style="margin-left:auto">Copy</button></div>`).join('')
        + `<div style="margin-top:8px"><strong class="small">Color-Blindness Simulator</strong><div class="cvd-grid" style="margin-top:6px">${cvds.map(([n, hx]) => `<div class="cvd-card"><div class="cvd-swatch" style="background:${hx};color:${isDarkHex(hx)?'#fff':'#111'}">${hx}</div><div class="cvd-meta">${n}</div></div>`).join('')}</div></div>`;
      el.querySelectorAll('[data-cp]').forEach((btn) => btn.onclick = () => copy(btn.dataset.cp));
      const harm = [['Base', h], ['Comp', h + 180], ['Analog-', h - 30], ['Analog+', h + 30], ['Triad 1', h + 120], ['Triad 2', h + 240]].map(([lbl, hh]) => ({ lbl, hex: hslToHex(hh, s, l) }));
      el.querySelector('#ctHarm').innerHTML = harm.map((x) => `<div class="swatch" data-cp="${x.hex}"><div class="swatch-color" style="background:${x.hex}"></div><small>${x.lbl}<br>${x.hex}</small></div>`).join('');
      const scale = [95,90,82,72,62,52,43,34,26,18,10].map((lv, i) => ({ lbl: i===0?'50':i===10?'950':String(i*100), hex: hslToHex(h, Math.min(95, s), lv) }));
      el.querySelector('#ctScale').innerHTML = scale.map((x) => `<div class="swatch" data-cp="${x.hex}"><div class="swatch-color" style="background:${x.hex}"></div><small>${x.lbl}</small></div>`).join('');
      el.querySelectorAll('.swatch[data-cp]').forEach((sw) => sw.onclick = () => copy(sw.dataset.cp));
    };
    el.querySelector('#ctPick').oninput = (e) => { [h, s, l] = rgbToHsl(...hexToRgb(e.target.value)); render(); };
    el.querySelector('#ctHex').onchange = (e) => { [h, s, l] = rgbToHsl(...hexToRgb(e.target.value)); render(); };
    ['ctH','ctS','ctL','ctA'].forEach((id) => el.querySelector('#'+id).oninput = () => {
      h = +el.querySelector('#ctH').value; s = +el.querySelector('#ctS').value; l = +el.querySelector('#ctL').value; a = +el.querySelector('#ctA').value; render();
    });
    el.querySelector('#ctRand').onclick = () => { h = Math.floor(Math.random() * 360); s = 60 + Math.floor(Math.random() * 35); l = 42 + Math.floor(Math.random() * 30); render(); };
    render();
  };

  // ==================== 19. GRADIENT GENERATOR ====================
  T['gradient-generator'] = (el, ctx) => {
    const presets = {
      Dusk: ['#f3b1a8', '#d2c9f0', '#a9b5ef'],
      Ocean: ['#0ea5e9', '#2563eb', '#1e3a8a'],
      Ember: ['#fde047', '#fb923c', '#dc2626'],
      Mint: ['#f6dc84', '#aee3c6', '#0d9488'],
      Slate: ['#334155', '#1e293b', '#0f172a'],
      Aurora: ['#4ade80', '#38bdf8', '#a855f7']
    };
    let stops = (Array.isArray(ctx.handoff?.colors) && ctx.handoff.colors.length >= 2)
      ? ctx.handoff.colors.slice(0, 4).map((c, i, arr) => ({ color: c, pos: Math.round((i / (arr.length - 1)) * 100) }))
      : [{ color: '#f6dc84', pos: 0 }, { color: '#aee3c6', pos: 50 }, { color: '#a9b5ef', pos: 100 }];
    el.innerHTML = `
      <div class="studio-card">
        <div class="toolbar">
          <select class="select" id="ggType" style="width:auto"><option value="linear">Linear</option><option value="radial">Radial</option><option value="conic">Conic</option></select>
          <button class="btn btn-sm" id="ggAdd">+ Stop</button>
          <button class="btn btn-sm btn-yellow" id="ggRand">Randomize</button>
          ${Object.keys(presets).map((k) => `<button class="btn btn-sm" data-p="${k}">${k}</button>`).join('')}
        </div>
        <div id="ggPrev" style="height:170px;border-radius:12px;border:1px solid var(--edge)"></div>
        <div class="slider-row"><label class="small" style="min-width:50px;font-weight:700">Angle</label><input type="range" id="ggAng" min="0" max="360" value="135"><span class="slider-val" id="ggAngV">135°</span></div>
        <div id="ggStops" class="ws-list"></div>
        <pre class="code-out" id="ggCss"></pre>
        <div class="toolbar">
          <button class="btn btn-accent" id="ggCopy">Copy CSS</button>
          <input type="number" class="input" id="ggW" value="1280" style="width:86px"> × <input type="number" class="input" id="ggH" value="720" style="width:86px">
          <button class="btn" id="ggPng">Download PNG</button>
        </div>
      </div>`;
    const getCss = () => {
      const type = el.querySelector('#ggType').value;
      const ang = el.querySelector('#ggAng').value;
      const list = [...stops].sort((a, b) => a.pos - b.pos).map((s) => `${s.color} ${s.pos}%`).join(', ');
      if (type === 'radial') return `radial-gradient(circle, ${list})`;
      if (type === 'conic') return `conic-gradient(from ${ang}deg, ${list})`;
      return `linear-gradient(${ang}deg, ${list})`;
    };
    const renderStops = () => {
      el.querySelector('#ggStops').innerHTML = stops.map((st, i) => `
        <div class="ws-row">
          <input type="color" data-c="${i}" value="${st.color}">
          <input class="input mono" data-h="${i}" value="${st.color}" style="width:94px;padding:4px 8px">
          <input type="range" data-pos="${i}" min="0" max="100" value="${st.pos}" style="flex:1">
          <span class="mono small" style="width:36px">${st.pos}%</span>
          ${stops.length > 2 ? `<button class="btn btn-sm btn-danger" data-rm="${i}">×</button>` : ''}
        </div>`).join('');
      el.querySelectorAll('[data-c]').forEach((x) => x.oninput = () => { stops[x.dataset.c].color = x.value; el.querySelector(`[data-h="${x.dataset.c}"]`).value = x.value; update(); });
      el.querySelectorAll('[data-h]').forEach((x) => x.onchange = () => { stops[x.dataset.h].color = x.value; renderStops(); update(); });
      el.querySelectorAll('[data-pos]').forEach((x) => x.oninput = () => { stops[x.dataset.pos].pos = +x.value; x.nextElementSibling.textContent = `${x.value}%`; update(); });
      el.querySelectorAll('[data-rm]').forEach((x) => x.onclick = () => { stops.splice(+x.dataset.rm, 1); renderStops(); update(); });
    };
    const update = () => {
      el.querySelector('#ggAngV').textContent = `${el.querySelector('#ggAng').value}°`;
      const css = getCss();
      el.querySelector('#ggPrev').style.background = css;
      el.querySelector('#ggCss').textContent = `background: ${css};`;
    };
    el.querySelector('#ggType').onchange = update;
    el.querySelector('#ggAng').oninput = update;
    el.querySelector('#ggAdd').onclick = () => { stops.push({ color: hslToHex(Math.random()*360, 75, 68), pos: 50 }); renderStops(); update(); };
    el.querySelector('#ggRand').onclick = () => { stops = [0, 50, 100].map((pos) => ({ color: hslToHex(Math.random()*360, 72, 66), pos })); renderStops(); update(); };
    el.querySelectorAll('[data-p]').forEach((b) => b.onclick = () => { const arr = presets[b.dataset.p]; stops = arr.map((c, i) => ({ color: c, pos: Math.round((i / (arr.length - 1)) * 100) })); renderStops(); update(); });
    el.querySelector('#ggCopy').onclick = () => { navigator.clipboard?.writeText(el.querySelector('#ggCss').textContent).catch(()=>{}); ctx.toast('Copied CSS gradient'); };
    el.querySelector('#ggPng').onclick = () => {
      const w = Math.max(16, Math.min(4096, +el.querySelector('#ggW').value || 1280));
      const h = Math.max(16, Math.min(4096, +el.querySelector('#ggH').value || 720));
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d');
      const ang = (+el.querySelector('#ggAng').value * Math.PI) / 180;
      const gr = el.querySelector('#ggType').value === 'radial'
        ? g.createRadialGradient(w/2, h/2, 0, w/2, h/2, Math.max(w, h)/2)
        : g.createLinearGradient(w/2 - Math.cos(ang)*w/2, h/2 - Math.sin(ang)*h/2, w/2 + Math.cos(ang)*w/2, h/2 + Math.sin(ang)*h/2);
      [...stops].sort((a,b)=>a.pos-b.pos).forEach((s) => gr.addColorStop(s.pos / 100, s.color));
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      c.toBlob((b) => b && ctx.downloadBlob(b, `gradient-${w}x${h}.png`));
    };
    renderStops(); update();
  };

  // ==================== 20. BOX SHADOW GENERATOR ====================
  T['shadow-generator'] = (el, ctx) => {
    el.innerHTML = `
      <div class="studio-card">
        <div class="studio-grid-2">
          <div class="preview-box" style="min-height:220px"><div id="shBox" style="width:160px;height:110px;background:var(--surface);border-radius:14px;border:1px solid var(--edge);display:flex;align-items:center;justify-content:center;font-weight:800">Card</div></div>
          <div style="display:flex;flex-direction:column;gap:8px">
            ${[['shX','Offset X',-40,40,6,'px'],['shY','Offset Y',-40,40,10,'px'],['shB','Blur',0,80,24,'px'],['shS','Spread',-20,40,0,'px'],['shO','Opacity',0,100,18,'%']].map(([id,l,mn,mx,v,u]) =>
              `<div class="slider-row"><label class="small" style="min-width:64px;font-weight:700">${l}</label><input type="range" id="${id}" min="${mn}" max="${mx}" value="${v}"><span class="slider-val" id="${id}V">${v}${u}</span></div>`
            ).join('')}
            <label class="check-row small"><input type="checkbox" id="shIn">Inset shadow</label>
          </div>
        </div>
        <pre class="code-out" id="shCss"></pre>
        <div><button class="btn btn-accent" id="shCopy">Copy CSS</button></div>
      </div>`;
    const run = () => {
      const g = (id) => +el.querySelector('#'+id).value;
      [['shX','px'],['shY','px'],['shB','px'],['shS','px'],['shO','%']].forEach(([id,u]) => el.querySelector('#'+id+'V').textContent = `${g(id)}${u}`);
      const ins = el.querySelector('#shIn').checked ? 'inset ' : '';
      const val = `${ins}${g('shX')}px ${g('shY')}px ${g('shB')}px ${g('shS')}px rgba(42, 39, 35, ${(g('shO')/100).toFixed(2)})`;
      el.querySelector('#shBox').style.boxShadow = val;
      el.querySelector('#shCss').textContent = `box-shadow: ${val};`;
    };
    ['shX','shY','shB','shS','shO','shIn'].forEach((id) => el.querySelector('#'+id).oninput = run);
    el.querySelector('#shCopy').onclick = () => { navigator.clipboard?.writeText(el.querySelector('#shCss').textContent).catch(()=>{}); ctx.toast('Copied CSS shadow'); };
    run();
  };

  // ==================== 21. ZIP CREATOR & EXTRACTOR ====================
  T['zip-tool'] = (el, ctx) => {
    const filesToZip = [];
    el.innerHTML = `
      <div class="studio-card">
        <div class="tabs"><button class="tab-btn active" data-t="create">Create ZIP</button><button class="tab-btn" data-t="extract">Extract ZIP</button></div>
        <div id="ztCreate" style="display:flex;flex-direction:column;gap:12px">
          <div class="toolbar">
            <label class="btn btn-yellow">Add Files<input type="file" multiple id="ztAdd" class="sr-only"></label>
            <input class="input" id="ztName" value="archive.zip" style="max-width:200px">
            <select class="select" id="ztLvl" style="width:auto"><option value="0">Store (0)</option><option value="1">Fast (1)</option><option value="6" selected>Balanced (6)</option><option value="9">Smallest (9)</option></select>
            <button class="btn btn-accent" id="ztGo">Build &amp; Download ZIP</button>
          </div>
          <div id="ztList" class="ws-list"><div class="empty-striped">Add files to pack into a ZIP archive.</div></div>
        </div>
        <div id="ztExtract" class="hidden" style="display:flex;flex-direction:column;gap:12px">
          <div class="toolbar"><label class="btn btn-yellow">Open .zip File<input type="file" accept=".zip,application/zip" id="ztOpen" class="sr-only"></label></div>
          <div id="ztEntries" class="ws-list"><div class="empty-striped">Open a .zip to browse &amp; extract files locally.</div></div>
        </div>
      </div>`;
    const drawList = () => {
      const box = el.querySelector('#ztList');
      box.innerHTML = filesToZip.length ? filesToZip.map((f, i) => `<div class="ws-row"><strong>${ctx.esc(f.name)}</strong><small>${ctx.fmtBytes(f.size)}</small><button class="btn btn-sm btn-danger" data-rm="${i}">×</button></div>`).join('') : '<div class="empty-striped">No files added yet.</div>';
      box.querySelectorAll('[data-rm]').forEach((b) => b.onclick = () => { filesToZip.splice(+b.dataset.rm, 1); drawList(); });
    };
    const openZip = async (f) => {
      const z = await JSZip.loadAsync(await f.arrayBuffer());
      const entries = Object.values(z.files).filter((x) => !x.dir);
      const box = el.querySelector('#ztEntries');
      box.innerHTML = entries.map((e, i) => `<div class="ws-row"><strong>${ctx.esc(e.name)}</strong><button class="btn btn-sm btn-accent" data-ex="${i}" style="margin-left:auto">Extract</button></div>`).join('') || '<div class="empty-striped">Empty ZIP</div>';
      box.querySelectorAll('[data-ex]').forEach((b) => b.onclick = async () => {
        const ent = entries[+b.dataset.ex];
        ctx.downloadBlob(await ent.async('blob'), ent.name.split('/').pop());
      });
    };
    el.querySelectorAll('[data-t]').forEach((b) => b.onclick = () => {
      el.querySelectorAll('[data-t]').forEach((x) => x.classList.remove('active')); b.classList.add('active');
      el.querySelector('#ztCreate').classList.toggle('hidden', b.dataset.t !== 'create');
      el.querySelector('#ztExtract').classList.toggle('hidden', b.dataset.t !== 'extract');
    });
    el.querySelector('#ztAdd').onchange = (e) => { filesToZip.push(...e.target.files); drawList(); e.target.value = ''; };
    el.querySelector('#ztGo').onclick = async () => {
      if (!filesToZip.length) return ctx.toast('Add at least 1 file');
      const zip = new JSZip(), lvl = +el.querySelector('#ztLvl').value;
      filesToZip.forEach((f) => zip.file(f.name, f));
      const blob = await zip.generateAsync({ type: 'blob', compression: lvl === 0 ? 'STORE' : 'DEFLATE', compressionOptions: { level: lvl } });
      ctx.downloadBlob(blob, el.querySelector('#ztName').value.trim() || 'archive.zip');
    };
    el.querySelector('#ztOpen').onchange = (e) => e.target.files[0] && openZip(e.target.files[0]);
    if (ctx.droppedFile && ctx.droppedFile.name.toLowerCase().endsWith('.zip')) {
      el.querySelector('[data-t="extract"]').click(); openZip(ctx.droppedFile);
    } else if (ctx.droppedFile) { filesToZip.push(ctx.droppedFile); drawList(); }
  };

  // ==================== 22. FILE INSPECTOR ====================
  T['file-inspector'] = (el, ctx) => {
    el.innerHTML = `
      <div class="studio-card">
        <div class="toolbar"><label class="btn btn-yellow">Inspect Any File<input type="file" id="fiFile" class="sr-only"></label></div>
        <div id="fiOut" class="empty-striped">Pick or drop any file to inspect metadata, SHA-256 hash, and magic-byte hex dump.</div>
      </div>`;
    const inspect = async (f) => {
      const head = new Uint8Array(await f.slice(0, 128).arrayBuffer());
      const hex = [...head].map((b) => b.toString(16).padStart(2, '0')).join(' ').replace(/(.{47}) /g, '$1\n');
      const hashBuf = f.size <= 50 * 1024 * 1024 ? await crypto.subtle.digest('SHA-256', await f.arrayBuffer()) : null;
      const sha = hashBuf ? [...new Uint8Array(hashBuf)].map((b) => b.toString(16).padStart(2, '0')).join('') : 'Skipped (>50 MB)';
      el.querySelector('#fiOut').className = 'ws-list';
      el.querySelector('#fiOut').innerHTML = `
        <div class="ws-row"><strong style="min-width:110px">Name</strong><span class="mono">${ctx.esc(f.name)}</span></div>
        <div class="ws-row"><strong style="min-width:110px">Size</strong><span class="mono">${ctx.fmtBytes(f.size)} (${f.size} bytes)</span></div>
        <div class="ws-row"><strong style="min-width:110px">MIME Type</strong><span class="mono">${ctx.esc(f.type || 'unknown')}</span></div>
        <div class="ws-row"><strong style="min-width:110px">Last Modified</strong><span>${new Date(f.lastModified).toLocaleString()}</span></div>
        <div class="ws-row"><strong style="min-width:110px">SHA-256</strong><span class="mono small" style="word-break:break-all">${sha}</span></div>
        <div><strong class="small">First 128 bytes (hex)</strong><pre class="code-out">${hex}</pre></div>`;
    };
    el.querySelector('#fiFile').onchange = (e) => e.target.files[0] && inspect(e.target.files[0]);
    if (ctx.droppedFile) inspect(ctx.droppedFile);
  };

  // ==================== 23. QR CODE GENERATOR (Styled: Gradients, Eyes, Cute Borders, Logo, UPI) ====================
  T['qr-generator'] = (el, ctx) => {
    const PRESETS = [
      { n: 'Classic', fg: '#171717', fg2: '#171717', bg: '#ffffff', eye: '#171717', border: '#171717' },
      { n: 'Cobalt', fg: '#3554f5', fg2: '#6366f1', bg: '#fdfcf9', eye: '#1e3a8a', border: '#3554f5' },
      { n: 'Berry', fg: '#db2777', fg2: '#f97316', bg: '#fff5f8', eye: '#9d174d', border: '#f472b6' },
      { n: 'Matcha', fg: '#15803d', fg2: '#0d9488', bg: '#f2fbf5', eye: '#14532d', border: '#6ee7b7' },
      { n: 'Violet', fg: '#6d28d9', fg2: '#ec4899', bg: '#f8f5ff', eye: '#4c1d95', border: '#a78bfa' },
      { n: 'Sunset', fg: '#ea580c', fg2: '#dc2626', bg: '#fff7ed', eye: '#7c2d12', border: '#fb923c' },
      { n: 'Dark Gold', fg: '#f6dc84', fg2: '#f4c79a', bg: '#1e1d1b', eye: '#f6dc84', border: '#f6dc84' }
    ];
    const LOGOS = [
      { id: 'none', lbl: 'None', glyph: '' },
      { id: 'star', lbl: '★', glyph: '★' },
      { id: 'heart', lbl: '♥', glyph: '♥' },
      { id: 'cafe', lbl: '☕', glyph: '☕' },
      { id: 'rupee', lbl: '₹', glyph: '₹' },
      { id: 'wifi', lbl: 'Wi-Fi', glyph: 'W' },
      { id: 'spark', lbl: '✦', glyph: '✦' },
      { id: 'isk', lbl: 'iS', glyph: 'iS' }
    ];
    let customLogoImg = null, customLogoDataUrl = '';
    let presetLogoId = 'none';

    el.innerHTML = `
      <div class="studio-card">
        <div class="studio-grid-2">
          <div style="display:flex;flex-direction:column;gap:11px">
            <div class="field-group"><label>Content type</label>
              <select class="select" id="qrType">
                <option value="url">Link / URL</option>
                <option value="upi">UPI Payment (India)</option>
                <option value="vcard">vCard Contact</option>
                <option value="ics">Calendar Event (ICS)</option>
                <option value="whatsapp">WhatsApp Chat (wa.me)</option>
                <option value="geo">Geo Location (lat/lng)</option>
                <option value="wifi">Wi-Fi Network</option>
                <option value="text">Plain Text</option>
                <option value="email">Email</option>
                <option value="phone">Phone</option>
                <option value="sms">SMS</option>
              </select>
            </div>
            <div id="qrFields"></div>

            <div class="field-group"><label>Color presets</label>
              <div class="toolbar" id="qrPresets">${PRESETS.map((p, i) => `<button type="button" class="qr-preset-dot" data-pr="${i}" title="${p.n}" style="background:linear-gradient(135deg,${p.fg},${p.fg2})"></button>`).join('')}</div>
            </div>

            <div class="studio-grid-2">
              <div class="toolbar"><label class="small">FG <input type="color" id="qrFg" value="#3554f5"></label><label class="small">End <input type="color" id="qrFg2" value="#db2777"></label><label class="check-row small"><input type="checkbox" id="qrGrad">Gradient</label></div>
              <div class="toolbar"><label class="small">BG <input type="color" id="qrBg" value="#ffffff"></label><label class="small">Eyes <input type="color" id="qrEye" value="#1e3a8a"></label></div>
            </div>

            <div class="studio-grid-2">
              <div class="field-group"><label>Module shape</label><select class="select" id="qrShape"><option value="round">Rounded</option><option value="dots">Dots / Circles</option><option value="diamond">Diamonds</option><option value="square">Classic Square</option></select></div>
              <div class="field-group"><label>Error Correction</label><select class="select" id="qrEcl"><option value="L">L (7%)</option><option value="M" selected>M (15%)</option><option value="Q">Q (25%)</option><option value="H">H (30% · best w/ logo)</option></select></div>
            </div>

            <div class="card" style="padding:10px 12px;background:var(--surface-2);display:flex;flex-direction:column;gap:8px">
              <strong class="small">Cute Border / Frame</strong>
              <div class="studio-grid-2">
                <select class="select" id="qrFrame">
                  <option value="none">No Border</option>
                  <option value="pill" selected>Scan Me Pill Banner</option>
                  <option value="polaroid">Polaroid Card + ♥</option>
                  <option value="ticket">Dashed Stamp Ticket</option>
                  <option value="ribbon">Ribbon Badge + ✦</option>
                  <option value="ears">Cute Cat Ears Frame</option>
                  <option value="postage">Postage Stamp Edge</option>
                  <option value="bubble">Heart Speech Bubble</option>
                  <option value="badge">Minimal Corner Badge</option>
                  <option value="festive">Festive Star Frame</option>
                </select>
                <input class="input" id="qrLabel" value="SCAN ME" placeholder="Banner text">
              </div>
              <div class="toolbar"><label class="small">Border color <input type="color" id="qrFrameCol" value="#3554f5"></label><label class="small">Text color <input type="color" id="qrLblCol" value="#ffffff"></label></div>
            </div>

            <div class="card" style="padding:10px 12px;background:var(--surface-2);display:flex;flex-direction:column;gap:8px">
              <div class="toolbar" style="justify-content:space-between"><strong class="small">Center Logo Overlay</strong><label class="btn btn-sm btn-yellow">Upload logo<input type="file" accept="image/*" id="qrLogoFile" class="sr-only"></label></div>
              <div class="toolbar" id="qrLogoBtns">${LOGOS.map((l) => `<button type="button" class="btn btn-sm${l.id==='none'?' btn-dark':''}" data-lg="${l.id}">${l.lbl}</button>`).join('')}</div>
              <div class="studio-grid-2">
                <select class="select" id="qrLogoShape"><option value="circle">Circle mask</option><option value="round">Squircle / Rounded</option><option value="square">Square badge</option><option value="none">No badge</option></select>
                <div class="slider-row"><span class="small">Size</span><input type="range" id="qrLogoSz" min="14" max="26" value="21"><span class="slider-val" id="qrLogoSzV">21%</span></div>
              </div>
              <div class="slider-row"><span class="small">Logo Pad</span><input type="range" id="qrLogoPad" min="0" max="28" value="14"><span class="slider-val" id="qrLogoPadV">14%</span></div>
            </div>

            <div class="slider-row"><label class="small" style="min-width:68px;font-weight:700">Module px</label><input type="range" id="qrSize" min="6" max="16" value="10"><span class="slider-val" id="qrSizeV"></span></div>

            <details class="card" style="padding:10px 12px;background:var(--surface-2)">
              <summary style="cursor:pointer;font-weight:800;font-size:12.5px">Batch QR Generator (→ ZIP)</summary>
              <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px">
                <textarea class="textarea mono" id="qrBatchIn" rows="3" placeholder="One link / SKU / text per line (uses current colors, shape &amp; frame)">https://example.com/item-1\nhttps://example.com/item-2\nSKU-1003</textarea>
                <button type="button" class="btn btn-sm btn-dark" id="qrBatchBtn" style="align-self:flex-start">Generate Styled Batch ZIP</button>
              </div>
            </details>
          </div>

          <div class="preview-box" style="justify-content:flex-start;padding-top:24px">
            <canvas id="qrC" style="max-width:100%;height:auto;border-radius:12px;box-shadow:var(--sh)"></canvas>
            <div id="qrMeta" class="small mono muted"></div>
            <div class="toolbar"><button type="button" class="btn btn-sm" id="qrSvg">Download SVG</button><button type="button" class="btn btn-sm btn-accent" id="qrPng">Download PNG</button></div>
          </div>
        </div>
      </div>`;

    let lastSvg = '';
    const renderFields = () => {
      const t = el.querySelector('#qrType').value;
      const map = {
        url: `<input class="input" id="qrV1" value="https://ismartutilitykit.local" placeholder="https://...">`,
        upi: `<input class="input" id="qrV1" value="studio@okaxis" placeholder="UPI ID (e.g. name@okaxis)"><div class="studio-grid-2"><input class="input" id="qrV2" value="iSmartUtilityKit Studio" placeholder="Payee name"><input class="input" id="qrV3" value="499" placeholder="Amount (optional)"></div>`,
        vcard: `<div class="studio-grid-2"><input class="input" id="qrV1" value="Priya Nair" placeholder="Full name"><input class="input" id="qrV2" value="+919876543210" placeholder="Phone"><input class="input" id="qrV3" value="priya@example.com" placeholder="Email"><input class="input" id="qrV4" value="iSmartUtilityKit" placeholder="Company"></div>`,
        ics: `<input class="input" id="qrV1" value="Product Demo Call" placeholder="Event title"><div class="studio-grid-2"><input class="input" id="qrV2" value="20261228T100000Z" placeholder="Start (YYYYMMDDTHHMMSSZ)"><input class="input" id="qrV3" value="20261228T110000Z" placeholder="End"></div><input class="input" id="qrV4" value="Online Meet" placeholder="Location">`,
        whatsapp: `<div class="studio-grid-2"><input class="input" id="qrV1" value="919876543210" placeholder="Country+Phone digits"><input class="input" id="qrV2" value="Hello! Inquiry from QR." placeholder="Pre-filled message"></div>`,
        geo: `<div class="studio-grid-2"><input class="input" id="qrV1" value="12.9716" placeholder="Latitude"><input class="input" id="qrV2" value="77.5946" placeholder="Longitude"></div>`,
        wifi: `<input class="input" id="qrV1" placeholder="SSID" value="HomeWiFi"><input class="input" id="qrV2" placeholder="Password" value="secret123">`,
        text: `<textarea class="textarea" id="qrV1" rows="3">Hello from iSmartUtilityKit!</textarea>`,
        email: `<input class="input" id="qrV1" value="hello@example.org" placeholder="Email"><input class="input" id="qrV2" value="Hello" placeholder="Subject">`,
        phone: `<input class="input" id="qrV1" value="+919876543210">`,
        sms: `<input class="input" id="qrV1" value="+919876543210"><input class="input" id="qrV2" value="Hi there!">`
      };
      el.querySelector('#qrFields').innerHTML = `<div style="display:flex;flex-direction:column;gap:8px">${map[t]}</div>`;
      el.querySelectorAll('#qrFields input, #qrFields textarea').forEach((x) => x.oninput = render);
      const lblMap = { upi: 'PAY VIA UPI', wifi: 'JOIN WI-FI', vcard: 'SAVE CONTACT', whatsapp: 'CHAT ON WA', ics: 'ADD EVENT', geo: 'OPEN MAP' };
      el.querySelector('#qrLabel').value = lblMap[t] || 'SCAN ME';
    };

    const getPayload = () => {
      const t = el.querySelector('#qrType').value;
      const g = (id) => el.querySelector('#' + id)?.value || '';
      const v1 = g('qrV1'), v2 = g('qrV2'), v3 = g('qrV3'), v4 = g('qrV4');
      if (t === 'upi') return `upi://pay?pa=${encodeURIComponent(v1)}&pn=${encodeURIComponent(v2)}${v3 ? `&am=${encodeURIComponent(v3)}` : ''}&cu=INR`;
      if (t === 'vcard') return `BEGIN:VCARD\nVERSION:3.0\nFN:${v1}\nORG:${v4}\nTEL:${v2}\nEMAIL:${v3}\nEND:VCARD`;
      if (t === 'ics') return `BEGIN:VEVENT\nSUMMARY:${v1}\nDTSTART:${v2}\nDTEND:${v3}\nLOCATION:${v4}\nEND:VEVENT`;
      if (t === 'whatsapp') return `https://wa.me/${v1.replace(/\D/g, '')}?text=${encodeURIComponent(v2)}`;
      if (t === 'geo') return `geo:${v1},${v2}`;
      if (t === 'wifi') return `WIFI:T:WPA;S:${v1};P:${v2};;`;
      if (t === 'email') return `mailto:${v1}?subject=${encodeURIComponent(v2)}`;
      if (t === 'phone') return `tel:${v1}`;
      if (t === 'sms') return `SMSTO:${v1}:${v2}`;
      return v1 || ' ';
    };

    const isEye = (r, c, n) => (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);

    const drawQrToCanvas = (canvas, payload, makeSvg = false) => {
      const hasLogo = !!customLogoImg || presetLogoId !== 'none';
      const ecl = el.querySelector('#qrEcl').value;
      const scale = +el.querySelector('#qrSize').value;
      const fg = el.querySelector('#qrFg').value, fg2 = el.querySelector('#qrFg2').value;
      const useGrad = el.querySelector('#qrGrad').checked;
      const bg = el.querySelector('#qrBg').value, eyeCol = el.querySelector('#qrEye').value;
      const shape = el.querySelector('#qrShape').value;
      const frame = el.querySelector('#qrFrame').value;
      const frameCol = el.querySelector('#qrFrameCol').value;
      const lbl = el.querySelector('#qrLabel').value.trim() || 'SCAN ME';
      const lblCol = el.querySelector('#qrLblCol').value;
      const logoShape = el.querySelector('#qrLogoShape').value;
      const logoPct = +el.querySelector('#qrLogoSz').value / 100;
      const logoPadPct = +el.querySelector('#qrLogoPad').value / 100;

      const qr = qrcode(0, ecl); qr.addData(payload); qr.make();
      const count = qr.getModuleCount(), qz = 2, qrPx = (count + qz * 2) * scale;
      const padX = frame === 'none' ? 0 : 28;
      const padTop = frame === 'none' ? 0 : (frame === 'ears' ? 76 : frame === 'ribbon' ? 54 : frame === 'postage' ? 32 : 26);
      const padBot = frame === 'none' ? 0 : (frame === 'polaroid' ? 76 : frame === 'pill' || frame === 'bubble' ? 68 : 54);
      const cw = qrPx + padX * 2, ch = qrPx + padTop + padBot;
      canvas.width = cw; canvas.height = ch;
      const g = canvas.getContext('2d'); g.clearRect(0, 0, cw, ch);

      const svgParts = [], svgDefs = [];
      if (useGrad) svgDefs.push(`<linearGradient id="qrG" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${fg}"/><stop offset="100%" stop-color="${fg2}"/></linearGradient>`);

      if (frame === 'none') {
        g.fillStyle = bg; g.fillRect(0, 0, cw, ch);
        if (makeSvg) svgParts.push(`<rect width="${cw}" height="${ch}" fill="${bg}"/>`);
      } else if (frame === 'pill') {
        g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(0, 0, cw, ch, 24); g.fill();
        g.strokeStyle = frameCol; g.lineWidth = 5; g.beginPath(); g.roundRect(4, 4, cw - 8, ch - 8, 22); g.stroke();
        const bw = Math.min(cw - 48, Math.max(120, lbl.length * 13 + 38)), bx = (cw - bw) / 2, by = ch - 52;
        g.fillStyle = frameCol; g.beginPath(); g.roundRect(bx, by, bw, 36, 18); g.fill();
        g.fillStyle = lblCol; g.font = '900 15px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(lbl, cw / 2, by + 18);
        if (makeSvg) svgParts.push(`<rect x="2.5" y="2.5" width="${cw-5}" height="${ch-5}" rx="22" fill="#fff" stroke="${frameCol}" stroke-width="5"/><rect x="${bx}" y="${by}" width="${bw}" height="36" rx="18" fill="${frameCol}"/><text x="${cw/2}" y="${by+23}" font-family="system-ui,sans-serif" font-weight="900" font-size="15" text-anchor="middle" fill="${lblCol}">${ctx.esc(lbl)}</text>`);
      } else if (frame === 'polaroid') {
        g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(0, 0, cw, ch, 14); g.fill();
        g.strokeStyle = 'rgba(0,0,0,0.14)'; g.lineWidth = 3; g.strokeRect(2, 2, cw - 4, ch - 4);
        g.fillStyle = frameCol; g.font = '800 18px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`♥  ${lbl}  ♥`, cw / 2, ch - 36);
        if (makeSvg) svgParts.push(`<rect width="${cw}" height="${ch}" rx="14" fill="#fff" stroke="#d4d4d8" stroke-width="3"/><text x="${cw/2}" y="${ch-30}" font-family="Georgia,serif" font-weight="800" font-size="18" text-anchor="middle" fill="${frameCol}">♥  ${ctx.esc(lbl)}  ♥</text>`);
      } else if (frame === 'ticket') {
        g.fillStyle = '#fdfcf9'; g.beginPath(); g.roundRect(0, 0, cw, ch, 18); g.fill();
        g.save(); g.setLineDash([10, 8]); g.strokeStyle = frameCol; g.lineWidth = 4; g.beginPath(); g.roundRect(10, 10, cw - 20, ch - 20, 14); g.stroke(); g.restore();
        g.fillStyle = frameCol; [[10,10],[cw-10,10],[10,ch-10],[cw-10,ch-10]].forEach(([dx,dy]) => { g.beginPath(); g.arc(dx, dy, 5, 0, Math.PI*2); g.fill(); });
        g.font = '800 14px ui-monospace, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`★ ${lbl} ★`, cw / 2, ch - 30);
        if (makeSvg) svgParts.push(`<rect width="${cw}" height="${ch}" rx="18" fill="#fdfcf9"/><rect x="10" y="10" width="${cw-20}" height="${ch-20}" rx="14" fill="none" stroke="${frameCol}" stroke-width="4" stroke-dasharray="10 8"/><text x="${cw/2}" y="${ch-25}" font-family="monospace" font-weight="800" font-size="14" text-anchor="middle" fill="${frameCol}">★ ${ctx.esc(lbl)} ★</text>`);
      } else if (frame === 'ribbon') {
        g.fillStyle = `${frameCol}22`; g.beginPath(); g.roundRect(0, 14, cw, ch - 14, 24); g.fill();
        g.strokeStyle = frameCol; g.lineWidth = 4; g.beginPath(); g.roundRect(2, 16, cw - 4, ch - 18, 22); g.stroke();
        const bw = Math.min(cw - 40, Math.max(130, lbl.length * 12 + 44)), bx = (cw - bw) / 2;
        g.fillStyle = frameCol; g.beginPath(); g.roundRect(bx, 0, bw, 36, 18); g.fill();
        g.fillStyle = lblCol; g.font = '900 14px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`✦ ${lbl} ✦`, cw / 2, 19);
        if (makeSvg) svgParts.push(`<rect x="2" y="16" width="${cw-4}" height="${ch-18}" rx="22" fill="${frameCol}22" stroke="${frameCol}" stroke-width="4"/><rect x="${bx}" y="0" width="${bw}" height="36" rx="18" fill="${frameCol}"/><text x="${cw/2}" y="23" font-family="system-ui,sans-serif" font-weight="900" font-size="14" text-anchor="middle" fill="${lblCol}">✦ ${ctx.esc(lbl)} ✦</text>`);
      } else if (frame === 'ears') {
        g.fillStyle = frameCol; g.beginPath(); g.moveTo(46, 60); g.lineTo(74, 4); g.lineTo(126, 56); g.closePath(); g.fill(); g.beginPath(); g.moveTo(cw - 46, 60); g.lineTo(cw - 74, 4); g.lineTo(cw - 126, 56); g.closePath(); g.fill();
        g.fillStyle = '#f9a8d4'; g.beginPath(); g.moveTo(62, 56); g.lineTo(78, 22); g.lineTo(108, 54); g.closePath(); g.fill(); g.beginPath(); g.moveTo(cw - 62, 56); g.lineTo(cw - 78, 22); g.lineTo(cw - 108, 54); g.closePath(); g.fill();
        g.fillStyle = '#ffffff'; g.strokeStyle = frameCol; g.lineWidth = 6; g.beginPath(); g.roundRect(6, 52, cw - 12, ch - 58, 28); g.fill(); g.stroke();
        g.fillStyle = '#f9a8d4'; g.beginPath(); g.arc(46, ch - 28, 8, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(cw - 46, ch - 28, 8, 0, Math.PI * 2); g.fill();
        g.fillStyle = frameCol; g.font = '900 15px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(lbl, cw / 2, ch - 28);
        if (makeSvg) svgParts.push(`<polygon points="46,60 74,4 126,56" fill="${frameCol}"/><polygon points="${cw-46},60 ${cw-74},4 ${cw-126},56" fill="${frameCol}"/><polygon points="62,56 78,22 108,54" fill="#f9a8d4"/><polygon points="${cw-62},56 ${cw-78},22 ${cw-108},54" fill="#f9a8d4"/><rect x="6" y="52" width="${cw-12}" height="${ch-58}" rx="28" fill="#fff" stroke="${frameCol}" stroke-width="6"/><text x="${cw/2}" y="${ch-23}" font-family="system-ui,sans-serif" font-weight="900" font-size="15" text-anchor="middle" fill="${frameCol}">${ctx.esc(lbl)}</text>`);
      } else if (frame === 'postage') {
        g.fillStyle = frameCol; g.fillRect(0, 0, cw, ch);
        g.fillStyle = '#fffdf8';
        for (let px = 12; px < cw; px += 20) { g.beginPath(); g.arc(px, 0, 6, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(px, ch, 6, 0, Math.PI * 2); g.fill(); }
        for (let py = 12; py < ch; py += 20) { g.beginPath(); g.arc(0, py, 6, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(cw, py, 6, 0, Math.PI * 2); g.fill(); }
        g.fillStyle = '#ffffff'; g.fillRect(14, 14, cw - 28, ch - 28);
        g.fillStyle = frameCol; g.font = '800 13px ui-monospace, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`AIR MAIL · ${lbl}`, cw / 2, ch - 30);
        if (makeSvg) svgParts.push(`<rect width="${cw}" height="${ch}" fill="${frameCol}"/><rect x="14" y="14" width="${cw-28}" height="${ch-28}" fill="#fff"/><text x="${cw/2}" y="${ch-25}" font-family="monospace" font-weight="800" font-size="13" text-anchor="middle" fill="${frameCol}">AIR MAIL · ${ctx.esc(lbl)}</text>`);
      } else if (frame === 'bubble') {
        g.fillStyle = '#fff'; g.strokeStyle = frameCol; g.lineWidth = 5;
        g.beginPath(); g.roundRect(4, 4, cw - 8, ch - 24, 28); g.fill(); g.stroke();
        g.fillStyle = frameCol; g.beginPath(); g.moveTo(cw/2 - 14, ch - 22); g.lineTo(cw/2, ch - 2); g.lineTo(cw/2 + 14, ch - 22); g.closePath(); g.fill();
        g.fillStyle = frameCol; g.font = '800 16px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`♥ ${lbl}`, cw / 2, ch - 44);
        if (makeSvg) svgParts.push(`<rect x="4" y="4" width="${cw-8}" height="${ch-24}" rx="28" fill="#fff" stroke="${frameCol}" stroke-width="5"/><polygon points="${cw/2-14},${ch-22} ${cw/2},${ch-2} ${cw/2+14},${ch-22}" fill="${frameCol}"/><text x="${cw/2}" y="${ch-39}" font-family="system-ui,sans-serif" font-weight="800" font-size="16" text-anchor="middle" fill="${frameCol}">♥ ${ctx.esc(lbl)}</text>`);
      } else if (frame === 'badge') {
        g.fillStyle = '#fff'; g.beginPath(); g.roundRect(0, 0, cw, ch, 12); g.fill();
        g.strokeStyle = frameCol; g.lineWidth = 6;
        const L = 34;
        [[6,6,1,1],[cw-6,6,-1,1],[6,ch-6,1,-1],[cw-6,ch-6,-1,-1]].forEach(([x,y,dx,dy]) => { g.beginPath(); g.moveTo(x+dx*L,y); g.lineTo(x,y); g.lineTo(x,y+dy*L); g.stroke(); });
        g.fillStyle = frameCol; g.font = '900 13px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(lbl, cw / 2, ch - 26);
        if (makeSvg) svgParts.push(`<rect width="${cw}" height="${ch}" rx="12" fill="#fff" stroke="${frameCol}" stroke-width="2"/><text x="${cw/2}" y="${ch-22}" font-family="system-ui,sans-serif" font-weight="900" font-size="13" text-anchor="middle" fill="${frameCol}">${ctx.esc(lbl)}</text>`);
      } else if (frame === 'festive') {
        g.fillStyle = `${frameCol}18`; g.beginPath(); g.roundRect(0, 0, cw, ch, 24); g.fill();
        g.strokeStyle = frameCol; g.lineWidth = 5; g.beginPath(); g.roundRect(6, 6, cw - 12, ch - 12, 20); g.stroke();
        g.fillStyle = '#f59e0b'; g.font = '900 18px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('★', 22, 22); g.fillText('★', cw - 22, 22); g.fillText('✦', 22, ch - 28); g.fillText('✦', cw - 22, ch - 28);
        g.fillStyle = frameCol; g.font = '900 15px Georgia, serif'; g.fillText(`✨ ${lbl} ✨`, cw / 2, ch - 28);
        if (makeSvg) svgParts.push(`<rect width="${cw}" height="${ch}" rx="24" fill="${frameCol}18" stroke="${frameCol}" stroke-width="5"/><text x="${cw/2}" y="${ch-23}" font-family="Georgia,serif" font-weight="900" font-size="15" text-anchor="middle" fill="${frameCol}">✨ ${ctx.esc(lbl)} ✨</text>`);
      }

      g.fillStyle = bg; g.beginPath(); g.roundRect(padX, padTop, qrPx, qrPx, frame === 'none' ? 0 : 12); g.fill();
      if (makeSvg) svgParts.push(`<rect x="${padX}" y="${padTop}" width="${qrPx}" height="${qrPx}" rx="${frame==='none'?0:12}" fill="${bg}"/>`);

      const gradFill = g.createLinearGradient(padX, padTop, padX + qrPx, padTop + qrPx);
      gradFill.addColorStop(0, fg); gradFill.addColorStop(1, fg2);
      const svgFill = useGrad ? 'url(#qrG)' : fg;

      const ox = padX + qz * scale, oy = padTop + qz * scale;
      for (let r = 0; r < count; r++) for (let col = 0; col < count; col++) {
        if (!qr.isDark(r, col)) continue;
        const x = ox + col * scale, y = oy + r * scale;
        const eye = isEye(r, col, count);
        g.fillStyle = eye ? eyeCol : (useGrad ? gradFill : fg);
        const sf = eye ? eyeCol : svgFill;
        if (shape === 'dots' && !eye) { g.beginPath(); g.arc(x + scale / 2, y + scale / 2, scale * 0.44, 0, Math.PI * 2); g.fill(); if (makeSvg) svgParts.push(`<circle cx="${x+scale/2}" cy="${y+scale/2}" r="${scale*0.44}" fill="${sf}"/>`); }
        else if (shape === 'diamond' && !eye) { g.beginPath(); g.moveTo(x + scale / 2, y); g.lineTo(x + scale, y + scale / 2); g.lineTo(x + scale / 2, y + scale); g.lineTo(x, y + scale / 2); g.closePath(); g.fill(); if (makeSvg) svgParts.push(`<polygon points="${x+scale/2},${y} ${x+scale},${y+scale/2} ${x+scale/2},${y+scale} ${x},${y+scale/2}" fill="${sf}"/>`); }
        else if (shape === 'round') { g.beginPath(); g.roundRect(x, y, scale, scale, scale * 0.28); g.fill(); if (makeSvg) svgParts.push(`<rect x="${x}" y="${y}" width="${scale}" height="${scale}" rx="${(scale*0.28).toFixed(1)}" fill="${sf}"/>`); }
        else { g.fillRect(x, y, scale, scale); if (makeSvg) svgParts.push(`<rect x="${x}" y="${y}" width="${scale}" height="${scale}" fill="${sf}"/>`); }
      }

      if (hasLogo) {
        const lSize = Math.round(qrPx * logoPct);
        const lx = padX + (qrPx - lSize) / 2, ly = padTop + (qrPx - lSize) / 2;
        const padL = Math.round(lSize * logoPadPct);
        if (logoShape !== 'none') {
          g.fillStyle = bg; g.strokeStyle = frameCol; g.lineWidth = 3; g.beginPath();
          if (logoShape === 'circle') g.arc(lx + lSize / 2, ly + lSize / 2, lSize / 2 + padL / 2, 0, Math.PI * 2);
          else if (logoShape === 'square') g.rect(lx - padL / 2, ly - padL / 2, lSize + padL, lSize + padL);
          else g.roundRect(lx - padL / 2, ly - padL / 2, lSize + padL, lSize + padL, 12);
          g.fill(); g.stroke();
        }
        if (customLogoImg) {
          g.save();
          if (logoShape === 'circle') { g.beginPath(); g.arc(lx + lSize / 2, ly + lSize / 2, lSize / 2, 0, Math.PI * 2); g.clip(); }
          else if (logoShape === 'round') { g.beginPath(); g.roundRect(lx, ly, lSize, lSize, 10); g.clip(); }
          g.drawImage(customLogoImg, lx, ly, lSize, lSize); g.restore();
          if (makeSvg) svgParts.push(`<image href="${customLogoDataUrl}" x="${lx}" y="${ly}" width="${lSize}" height="${lSize}" preserveAspectRatio="xMidYMid slice"/>`);
        } else {
          const item = LOGOS.find((z) => z.id === presetLogoId);
          if (item && item.glyph) {
            g.fillStyle = eyeCol; g.font = `900 ${Math.round(lSize * 0.6)}px system-ui, sans-serif`;
            g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(item.glyph, lx + lSize / 2, ly + lSize / 2 + 2);
            if (makeSvg) svgParts.push(`<text x="${lx+lSize/2}" y="${ly+lSize/2+lSize*0.2}" font-family="system-ui,sans-serif" font-weight="900" font-size="${Math.round(lSize*0.6)}" text-anchor="middle" fill="${eyeCol}">${ctx.esc(item.glyph)}</text>`);
          }
        }
      }
      if (makeSvg) lastSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${cw}" height="${ch}" viewBox="0 0 ${cw} ${ch}">${svgDefs.length ? `<defs>${svgDefs.join('')}</defs>` : ''}${svgParts.join('')}</svg>`;
      return { count, cw, ch, ecl };
    };

    const render = () => {
      el.querySelector('#qrLogoSzV').textContent = `${el.querySelector('#qrLogoSz').value}%`;
      el.querySelector('#qrLogoPadV').textContent = `${el.querySelector('#qrLogoPad').value}%`;
      const payload = getPayload();
      const { count, cw, ch, ecl } = drawQrToCanvas(el.querySelector('#qrC'), payload, true);
      el.querySelector('#qrSizeV').textContent = `${cw}×${ch}px`;
      el.querySelector('#qrMeta').textContent = `${count}×${count} modules · ECL ${ecl} · ${payload.length} bytes`;
    };

    el.querySelector('#qrBatchBtn').onclick = async () => {
      const lines = el.querySelector('#qrBatchIn').value.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
      if (!lines.length) return ctx.toast('Enter 1+ lines to batch generate');
      const zip = new JSZip(), tmp = document.createElement('canvas');
      for (let i = 0; i < lines.length; i++) {
        drawQrToCanvas(tmp, lines[i], false);
        const bl = await new Promise((r) => tmp.toBlob(r, 'image/png'));
        const safe = lines[i].replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 28);
        zip.file(`${String(i + 1).padStart(2, '0')}-${safe}.png`, bl);
      }
      ctx.downloadBlob(await zip.generateAsync({ type: 'blob' }), 'qr-batch-styled.zip');
    };
    el.querySelectorAll('[data-pr]').forEach((b) => b.onclick = () => {
      const p = PRESETS[+b.dataset.pr];
      el.querySelector('#qrFg').value = p.fg; el.querySelector('#qrFg2').value = p.fg2;
      el.querySelector('#qrGrad').checked = p.fg !== p.fg2;
      el.querySelector('#qrBg').value = p.bg; el.querySelector('#qrEye').value = p.eye; el.querySelector('#qrFrameCol').value = p.border;
      render();
    });
    el.querySelectorAll('[data-lg]').forEach((b) => b.onclick = () => {
      customLogoImg = null; customLogoDataUrl = ''; presetLogoId = b.dataset.lg;
      el.querySelectorAll('[data-lg]').forEach((x) => x.classList.toggle('btn-dark', x === b));
      if (presetLogoId !== 'none') el.querySelector('#qrEcl').value = 'H';
      render();
    });
    el.querySelector('#qrLogoFile').onchange = async (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      customLogoDataUrl = await fileToDataUrl(f);
      const im = new Image(); im.onload = () => { customLogoImg = im; presetLogoId = 'none'; el.querySelector('#qrEcl').value = 'H'; render(); }; im.src = customLogoDataUrl;
    };
    el.querySelector('#qrType').onchange = () => { renderFields(); render(); };
    ['qrEcl','qrFg','qrFg2','qrGrad','qrBg','qrEye','qrShape','qrFrame','qrLabel','qrFrameCol','qrLblCol','qrLogoShape','qrLogoSz','qrLogoPad','qrSize'].forEach((id) => el.querySelector('#'+id).oninput = render);
    el.querySelector('#qrSvg').onclick = () => ctx.downloadText(lastSvg, 'qrcode-styled.svg', 'image/svg+xml');
    el.querySelector('#qrPng').onclick = () => el.querySelector('#qrC').toBlob((b) => b && ctx.downloadBlob(b, 'qrcode-styled.png'));
    renderFields(); render();
  };

  // ==================== 24. UNIT CONVERTER ====================
  T['unit-converter'] = (el, ctx) => {
    const units = {
      Length: { m: 1, km: 1000, cm: 0.01, mm: 0.001, mi: 1609.344, yd: 0.9144, ft: 0.3048, in: 0.0254 },
      Mass: { kg: 1, g: 0.001, mg: 1e-6, lb: 0.453592, oz: 0.0283495, t: 1000 },
      Data: { B: 1, KB: 1024, MB: 1048576, GB: 1073741824, TB: 1099511627776, bit: 0.125 },
      Time: { s: 1, ms: 0.001, min: 60, h: 3600, day: 86400, week: 604800 },
      Speed: { 'm/s': 1, 'km/h': 1 / 3.6, mph: 0.44704, knot: 0.514444 },
      Area: { 'm²': 1, 'km²': 1e6, ha: 1e4, acre: 4046.86, 'ft²': 0.092903 },
      Volume: { L: 1, mL: 0.001, 'm³': 1000, gal: 3.78541, qt: 0.946353, cup: 0.236588 },
      Pressure: { Pa: 1, kPa: 1000, bar: 1e5, atm: 101325, psi: 6894.76 },
      Energy: { J: 1, kJ: 1000, cal: 4.184, kcal: 4184, Wh: 3600, kWh: 3.6e6 },
      Angle: { deg: 1, rad: 57.2957795, grad: 0.9, turn: 360 },
      Temperature: { C: 1, F: 1, K: 1 }
    };
    let cat = 'Length';
    const conv = (v, from, to) => {
      if (cat === 'Temperature') {
        const c = from === 'C' ? v : from === 'F' ? (v - 32) * 5/9 : v - 273.15;
        return to === 'C' ? c : to === 'F' ? c * 9/5 + 32 : c + 273.15;
      }
      return (v * units[cat][from]) / units[cat][to];
    };
    el.innerHTML = `
      <div class="studio-card">
        <div class="tabs" id="ucTabs">${Object.keys(units).map((k) => `<button class="tab-btn${k===cat?' active':''}" data-k="${k}">${k}</button>`).join('')}</div>
        <div class="toolbar">
          <input type="number" class="input mono" id="ucVal" value="1" style="width:130px">
          <select class="select" id="ucFrom" style="width:auto"></select>
          <button class="btn btn-sm" id="ucSwap">⇄</button>
          <select class="select" id="ucTo" style="width:auto"></select>
          <strong class="mono" id="ucRes" style="font-size:17px"></strong>
        </div>
        <div class="data-table-wrap" id="ucTable"></div>
      </div>`;
    const fill = () => {
      const keys = Object.keys(units[cat]);
      el.querySelector('#ucFrom').innerHTML = keys.map((k) => `<option>${k}</option>`).join('');
      el.querySelector('#ucTo').innerHTML = keys.map((k, i) => `<option${i===1?' selected':''}>${k}</option>`).join('');
    };
    const render = () => {
      const v = Number(el.querySelector('#ucVal').value) || 0;
      const f = el.querySelector('#ucFrom').value, t = el.querySelector('#ucTo').value;
      const fmt = (n) => Number.isFinite(n) ? (Math.abs(n) >= 1e6 || (Math.abs(n) < 1e-4 && n !== 0) ? n.toExponential(4) : +n.toFixed(6)) : '—';
      el.querySelector('#ucRes').textContent = `= ${fmt(conv(v, f, t))} ${t}`;
      el.querySelector('#ucTable').innerHTML = `<table class="data-table"><thead><tr><th>Unit</th><th>Value</th></tr></thead><tbody>${Object.keys(units[cat]).map((u) => `<tr><td><strong>${u}</strong></td><td class="mono">${fmt(conv(v, f, u))}</td></tr>`).join('')}</tbody></table>`;
    };
    el.querySelectorAll('#ucTabs button').forEach((b) => b.onclick = () => { el.querySelectorAll('#ucTabs button').forEach((x)=>x.classList.remove('active')); b.classList.add('active'); cat = b.dataset.k; fill(); render(); });
    el.querySelector('#ucSwap').onclick = () => { const a = el.querySelector('#ucFrom').value; el.querySelector('#ucFrom').value = el.querySelector('#ucTo').value; el.querySelector('#ucTo').value = a; render(); };
    ['ucVal','ucFrom','ucTo'].forEach((id) => el.querySelector('#'+id).oninput = render);
    fill(); render();
  };

  // ==================== 25. CALCULATOR & TIMESTAMP ====================
  T['calc-timestamp'] = (el, ctx) => {
    el.innerHTML = `
      <div class="studio-grid-2">
        <div class="studio-card">
          <strong>Scientific Calculator (safe parser)</strong>
          <input class="input mono" id="mcIn" value="sqrt(144) + 2^8 / 4" placeholder="e.g. sin(pi/2) + fact(5) + nCr(10,3)">
          <div class="status-bar"><span id="mcOut" class="mono" style="font-size:18px;font-weight:800"></span><span class="mono small" id="mcMem">Mem: 0</span></div>
          <div class="toolbar">
            ${['sqrt(','sin(','cos(','log(','^','pi','fact(','nCr('].map((tok) => `<button class="btn btn-sm" data-tok="${tok}">${tok}</button>`).join('')}
          </div>
          <div class="toolbar">
            <button class="btn btn-sm" id="mcMPlus">M+</button>
            <button class="btn btn-sm" id="mcMR">MR</button>
            <button class="btn btn-sm" id="mcMC">MC</button>
            <button class="btn btn-sm btn-yellow" id="mcSave">Save to history</button>
          </div>
          <div class="small muted" id="mcHist"></div>
        </div>
        <div class="studio-card">
          <strong>Unix Timestamp Converter</strong>
          <div class="toolbar"><span class="small muted">Now:</span><strong class="mono" id="tsNow"></strong><button class="btn btn-sm" id="tsUseNow">Use Now</button></div>
          <div class="field-group"><label>Unix seconds</label><input class="input mono" id="tsIn" value="${Math.floor(Date.now()/1000)}"></div>
          <pre class="code-out" id="tsOut"></pre>
        </div>
      </div>`;
    let mem = 0, lastVal = 0; const hist = [];
    const fact = (n) => { n = Math.floor(n); if (n < 0 || n > 170) return NaN; let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; };
    const nCr = (n, r) => fact(n) / (fact(r) * fact(n - r));
    const evalExtra = (expr) => {
      let s = String(expr || '');
      s = s.replace(/\bfact\s*\(\s*(\d+)\s*\)/gi, (_, a) => String(fact(+a)));
      s = s.replace(/\bnCr\s*\(\s*(\d+)\s*,\s*(\d+)\s*\)/gi, (_, a, b) => String(nCr(+a, +b)));
      return safeEvalMath(s);
    };
    const evalCalc = () => {
      try { lastVal = evalExtra(el.querySelector('#mcIn').value); el.querySelector('#mcOut').textContent = String(+lastVal.toFixed(8)); }
      catch (e) { el.querySelector('#mcOut').textContent = e.message; }
    };
    const evalTs = () => {
      const sec = Number(el.querySelector('#tsIn').value);
      const d = new Date(sec * 1000);
      el.querySelector('#tsOut').textContent = Number.isNaN(d.getTime()) ? 'Invalid timestamp' : `ISO   : ${d.toISOString()}\nLocal : ${d.toLocaleString()}\nUTC   : ${d.toUTCString()}`;
      el.querySelector('#tsNow').textContent = String(Math.floor(Date.now() / 1000));
    };
    el.querySelector('#mcIn').oninput = evalCalc;
    el.querySelectorAll('[data-tok]').forEach((b) => b.onclick = () => { el.querySelector('#mcIn').value += b.dataset.tok; evalCalc(); });
    el.querySelector('#mcMPlus').onclick = () => { if (!Number.isNaN(lastVal)) mem += lastVal; el.querySelector('#mcMem').textContent = `Mem: ${+mem.toFixed(4)}`; };
    el.querySelector('#mcMR').onclick = () => { el.querySelector('#mcIn').value += String(+mem.toFixed(4)); evalCalc(); };
    el.querySelector('#mcMC').onclick = () => { mem = 0; el.querySelector('#mcMem').textContent = 'Mem: 0'; };
    el.querySelector('#mcSave').onclick = () => {
      const q = el.querySelector('#mcIn').value;
      if (!Number.isNaN(lastVal)) { hist.unshift(`${q} = ${+lastVal.toFixed(6)}`); el.querySelector('#mcHist').textContent = hist.slice(0, 5).join(' · '); }
    };
    el.querySelector('#tsIn').oninput = evalTs;
    el.querySelector('#tsUseNow').onclick = () => { el.querySelector('#tsIn').value = Math.floor(Date.now()/1000); evalTs(); };
    evalCalc(); evalTs();
  };

  // ==================== 26. INVOICE GENERATOR (Branded + Custom Item Fields & PDF) ====================
  T['invoice-generator'] = (el, ctx) => {
    const brand = loadBrand();
    const DRAFT_KEY = 'pk_invoice_draft';
    const syms = { INR: '₹', USD: '$', EUR: '€', GBP: '£', JPY: '¥' };
    const DEFAULT_ITEMS = [
      { desc: 'UI Design & Frontend Build', note: 'Responsive landing page & component kit', unit: 'pkg', sku: '998314', qty: 1, rate: 1200, disc: 0, tax: 18, custom: {} },
      { desc: 'Local Performance Audit', note: 'Core Web Vitals & bundle cleanup', unit: 'hrs', sku: '998313', qty: 2, rate: 250, disc: 0, tax: 18, custom: {} }
    ];
    let savedDraft = null;
    try { savedDraft = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null'); } catch {}

    const normItem = (it) => ({
      desc: it?.desc ?? '', note: it?.note ?? '', unit: it?.unit ?? '', sku: it?.sku ?? '',
      qty: +it?.qty || 0, rate: +it?.rate || 0, disc: +it?.disc || 0, tax: +it?.tax || 0,
      custom: (it?.custom && typeof it.custom === 'object') ? { ...it.custom } : {}
    });
    const items = (Array.isArray(savedDraft?.items) && savedDraft.items.length ? savedDraft.items : DEFAULT_ITEMS).map(normItem);
    const opts = {
      unit: !!savedDraft?.opts?.unit,
      sku: !!savedDraft?.opts?.sku,
      note: !!savedDraft?.opts?.note,
      disc: !!savedDraft?.opts?.disc,
      tax: !!savedDraft?.opts?.tax
    };
    const customCols = Array.isArray(savedDraft?.customCols) ? savedDraft.customCols.filter((c) => c && c.id && c.label) : [];

    el.innerHTML = `
      <div class="studio-card">
        <div id="ivBrandSlot"></div>
        <div class="toolbar" style="justify-content:space-between">
          <div class="toolbar">
            <button type="button" class="btn btn-sm btn-yellow" id="ivAdd">+ Line Item</button>
            <select class="select" id="ivCur" style="width:auto"><option>INR</option><option selected>USD</option><option>EUR</option><option>GBP</option><option>JPY</option></select>
            <select class="select" id="ivStamp" style="width:auto"><option value="NONE">No Stamp</option><option value="PAID" selected>PAID</option><option value="DUE">DUE</option><option value="DRAFT">DRAFT</option></select>
          </div>
          <div class="toolbar">
            <button type="button" class="btn btn-sm" id="ivSave">Save Draft</button>
            <button type="button" class="btn btn-sm" id="ivPrint">Print</button>
            <button type="button" class="btn btn-sm btn-accent" id="ivPdf">Download PDF</button>
          </div>
        </div>
        <div class="studio-grid-3">
          <div style="display:flex;flex-direction:column;gap:10px">
            <div class="field-group"><label>Bill To (Client)</label><input class="input" id="ivTo" value="${ctx.esc(savedDraft?.to || 'Acme Client Pvt Ltd')}" placeholder="Client name"></div>
            <div class="field-group"><label>Client Address / GSTIN</label><input class="input" id="ivToAddr" value="${ctx.esc(savedDraft?.toAddr || '18 Park Street, Mumbai 400001')}"></div>
            <div class="studio-grid-2">
              <div class="field-group"><label>Invoice #</label><input class="input" id="ivNo" value="${ctx.esc(savedDraft?.no || 'INV-2026-042')}"></div>
              <div class="field-group"><label>Due Date</label><input type="date" class="input" id="ivDue" value="${ctx.esc(savedDraft?.due || '2027-01-06')}"></div>
            </div>
            <div class="studio-grid-2">
              <div class="field-group"><label>Invoice Discount (%)</label><input type="number" class="input" id="ivDisc" value="${savedDraft?.disc ?? 0}" min="0" max="90"></div>
              <div class="field-group"><label id="ivTaxLbl">Tax / GST (%)</label><input type="number" class="input" id="ivTax" value="${savedDraft?.tax ?? 18}" min="0" max="50"></div>
            </div>
            <div class="field-group"><label>Payment / UPI / Bank Note</label><input class="input" id="ivPay" value="${ctx.esc(savedDraft?.pay || 'UPI: studio@okaxis · Bank A/C ending 4821')}"></div>

            <details class="card" style="padding:10px 12px;background:var(--surface-2)" open>
              <summary style="cursor:pointer;font-weight:800;font-size:12.5px">Item Fields &amp; Custom Columns</summary>
              <div style="display:flex;flex-wrap:wrap;gap:8px 12px;margin-top:8px">
                <label class="check-row small"><input type="checkbox" id="ivOptUnit"${opts.unit ? ' checked' : ''}>Unit</label>
                <label class="check-row small"><input type="checkbox" id="ivOptSku"${opts.sku ? ' checked' : ''}>HSN / SKU</label>
                <label class="check-row small"><input type="checkbox" id="ivOptNote"${opts.note ? ' checked' : ''}>Sub-note</label>
                <label class="check-row small"><input type="checkbox" id="ivOptDisc"${opts.disc ? ' checked' : ''}>Item Disc %</label>
                <label class="check-row small"><input type="checkbox" id="ivOptTax"${opts.tax ? ' checked' : ''}>Item Tax %</label>
              </div>
              <div class="toolbar" style="margin-top:8px;gap:6px">
                <input class="input" id="ivNewCol" placeholder="Custom field (e.g. Warranty, Batch)" style="flex:1;padding:6px 8px;font-size:12px">
                <button type="button" class="btn btn-sm btn-dark" id="ivAddCol">+ Add</button>
              </div>
              <div class="chip-row" id="ivColChips" style="margin-top:6px"></div>
            </details>

            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:4px;padding-top:8px;border-top:1px solid var(--edge)">
              <strong style="font-size:13px" id="ivItemsTitle">Items / Products (2)</strong>
              <button type="button" class="btn btn-sm btn-yellow" id="ivAddTop">+ Add Item</button>
            </div>
            <div id="ivItems" style="display:flex;flex-direction:column;gap:8px"></div>
            <button type="button" class="btn btn-yellow" id="ivAddBottom" style="width:100%;justify-content:center;border-style:dashed">+ Add Another Item / Product</button>
          </div>
          <div id="ivPrev" class="inv-paper" style="grid-column: span 2;overflow:hidden"></div>
        </div>
      </div>`;

    if (savedDraft?.cur) el.querySelector('#ivCur').value = savedDraft.cur;
    if (savedDraft?.stamp) el.querySelector('#ivStamp').value = savedDraft.stamp;

    const lineCalc = (it) => {
      const base = (+it.qty || 0) * (+it.rate || 0);
      const lineDisc = opts.disc ? base * ((+it.disc || 0) / 100) : 0;
      const net = base - lineDisc;
      const lineTax = opts.tax ? net * ((+it.tax || 0) / 100) : 0;
      return { base, lineDisc, net, lineTax };
    };

    const calc = () => {
      const lines = items.map(lineCalc);
      const sub = lines.reduce((s, x) => s + x.net, 0);
      const discPct = Number(el.querySelector('#ivDisc').value) || 0;
      const disc = sub * (discPct / 100);
      const factor = sub > 0 ? (sub - disc) / sub : 1;
      const taxPct = Number(el.querySelector('#ivTax').value) || 0;
      const tax = opts.tax ? lines.reduce((s, x) => s + x.lineTax, 0) * factor : (sub - disc) * (taxPct / 100);
      return { sub, discPct, disc, taxPct, tax, total: sub - disc + tax, lines };
    };

    const drawColChips = () => {
      el.querySelector('#ivColChips').innerHTML = customCols.map((c, i) => `
        <span class="badge-pill" style="display:inline-flex;align-items:center;gap:5px">${ctx.esc(c.label)}<button type="button" data-rmcol="${i}" style="border:0;background:none;color:inherit;cursor:pointer;font-weight:900;padding:0;line-height:1" title="Remove field">×</button></span>`).join('');
      el.querySelectorAll('[data-rmcol]').forEach((b) => b.onclick = () => {
        const [removed] = customCols.splice(+b.dataset.rmcol, 1);
        if (removed) items.forEach((it) => delete it.custom[removed.id]);
        drawColChips(); drawItems(); render();
      });
    };

    const drawItems = () => {
      const taxInp = el.querySelector('#ivTax');
      taxInp.disabled = opts.tax;
      el.querySelector('#ivTaxLbl').textContent = opts.tax ? 'Tax (per-item)' : 'Tax / GST (%)';
      const titleEl = el.querySelector('#ivItemsTitle');
      if (titleEl) titleEl.textContent = `Items / Products (${items.length})`;

      el.querySelector('#ivItems').innerHTML = items.map((it, i) => `
        <div class="card" style="padding:9px;display:flex;flex-direction:column;gap:6px;background:var(--field)">
          <div style="display:flex;gap:5px;align-items:center">
            <span class="mono small muted" style="min-width:18px;font-weight:700">#${i + 1}</span>
            <input class="input" data-f="desc" data-i="${i}" value="${ctx.esc(it.desc)}" placeholder="Product / service name" style="flex:1;padding:5px 7px;font-size:12.5px;font-weight:600">
            <button type="button" class="btn btn-sm" data-dup="${i}" title="Duplicate item" style="padding:4px 7px">⧉</button>
            <button type="button" class="btn btn-sm btn-danger" data-x="${i}" title="Remove item" style="padding:4px 8px">×</button>
          </div>
          ${opts.note ? `<input class="input" data-f="note" data-i="${i}" value="${ctx.esc(it.note)}" placeholder="Item details / sub-note" style="padding:4px 7px;font-size:11.5px">` : ''}
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(68px,1fr));gap:5px">
            <label class="small" style="display:flex;flex-direction:column;gap:2px"><span class="muted" style="font-size:10px">Qty</span><input type="number" class="input" data-f="qty" data-i="${i}" value="${it.qty}" style="padding:4px 6px;font-size:12px"></label>
            ${opts.unit ? `<label class="small" style="display:flex;flex-direction:column;gap:2px"><span class="muted" style="font-size:10px">Unit</span><input class="input" data-f="unit" data-i="${i}" value="${ctx.esc(it.unit)}" placeholder="hrs/pcs" style="padding:4px 6px;font-size:12px"></label>` : ''}
            <label class="small" style="display:flex;flex-direction:column;gap:2px"><span class="muted" style="font-size:10px">Rate</span><input type="number" class="input" data-f="rate" data-i="${i}" value="${it.rate}" style="padding:4px 6px;font-size:12px"></label>
            ${opts.sku ? `<label class="small" style="display:flex;flex-direction:column;gap:2px"><span class="muted" style="font-size:10px">HSN/SKU</span><input class="input" data-f="sku" data-i="${i}" value="${ctx.esc(it.sku)}" placeholder="Code" style="padding:4px 6px;font-size:12px"></label>` : ''}
            ${opts.disc ? `<label class="small" style="display:flex;flex-direction:column;gap:2px"><span class="muted" style="font-size:10px">Disc %</span><input type="number" class="input" data-f="disc" data-i="${i}" value="${it.disc}" min="0" max="100" style="padding:4px 6px;font-size:12px"></label>` : ''}
            ${opts.tax ? `<label class="small" style="display:flex;flex-direction:column;gap:2px"><span class="muted" style="font-size:10px">Tax %</span><input type="number" class="input" data-f="tax" data-i="${i}" value="${it.tax}" min="0" max="50" style="padding:4px 6px;font-size:12px"></label>` : ''}
          </div>
          ${customCols.length ? `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(95px,1fr));gap:5px">${customCols.map((c) => `
            <label class="small" style="display:flex;flex-direction:column;gap:2px"><span class="muted" style="font-size:10px">${ctx.esc(c.label)}</span><input class="input" data-cf="${ctx.esc(c.id)}" data-i="${i}" value="${ctx.esc(it.custom[c.id] || '')}" placeholder="${ctx.esc(c.label)}" style="padding:4px 6px;font-size:12px"></label>`).join('')}</div>` : ''}
        </div>`).join('');

      el.querySelectorAll('#ivItems [data-f]').forEach((inp) => inp.oninput = () => {
        const f = inp.dataset.f, idx = +inp.dataset.i;
        items[idx][f] = ['qty', 'rate', 'disc', 'tax'].includes(f) ? (+inp.value || 0) : inp.value;
        render();
      });
      el.querySelectorAll('#ivItems [data-cf]').forEach((inp) => inp.oninput = () => {
        items[+inp.dataset.i].custom[inp.dataset.cf] = inp.value;
        render();
      });
      el.querySelectorAll('#ivItems [data-dup]').forEach((b) => b.onclick = () => {
        const idx = +b.dataset.dup, src = items[idx];
        items.splice(idx + 1, 0, normItem(src));
        drawItems(); render(); ctx.toast(`Duplicated item #${idx + 1}`);
      });
      el.querySelectorAll('#ivItems [data-x]').forEach((b) => b.onclick = () => {
        if (items.length <= 1) return ctx.toast('Keep at least 1 line item');
        items.splice(+b.dataset.x, 1); drawItems(); render();
      });
    };

    const getColumns = () => {
      const cols = [{ key: 'desc', label: 'Description', align: 'left', w: 2.3 }];
      if (opts.sku) cols.push({ key: 'sku', label: 'HSN/SKU', align: 'left', w: 0.9 });
      customCols.forEach((c) => cols.push({ key: `c:${c.id}`, label: c.label, align: 'left', w: 0.95 }));
      cols.push({ key: 'qty', label: 'Qty', align: 'center', w: 0.58 });
      if (opts.unit) cols.push({ key: 'unit', label: 'Unit', align: 'center', w: 0.62 });
      cols.push({ key: 'rate', label: 'Rate', align: 'right', w: 0.92 });
      if (opts.disc) cols.push({ key: 'disc', label: 'Disc', align: 'right', w: 0.65 });
      if (opts.tax) cols.push({ key: 'tax', label: 'Tax', align: 'right', w: 0.62 });
      cols.push({ key: 'amt', label: 'Amount', align: 'right', w: 1.0 });
      return cols;
    };

    const cellText = (it, lc, key, sym) => {
      if (key === 'desc') return it.desc;
      if (key === 'sku') return it.sku || '—';
      if (key.startsWith('c:')) return it.custom[key.slice(2)] || '—';
      if (key === 'qty') return String(it.qty);
      if (key === 'unit') return it.unit || '—';
      if (key === 'rate') return `${sym}${(+it.rate).toFixed(2)}`;
      if (key === 'disc') return it.disc ? `${it.disc}%` : '—';
      if (key === 'tax') return `${it.tax}%`;
      if (key === 'amt') return `${sym}${lc.net.toFixed(2)}`;
      return '';
    };

    const render = () => {
      const cur = el.querySelector('#ivCur').value, sym = syms[cur] || '$';
      const col = brand.accent || '#3554f5', st = el.querySelector('#ivStamp').value;
      const { sub, discPct, disc, taxPct, tax, total, lines } = calc();
      const invNo = el.querySelector('#ivNo').value, due = el.querySelector('#ivDue').value;
      const pay = el.querySelector('#ivPay').value;
      const cols = getColumns();
      el.querySelector('#ivPrev').innerHTML = `
        ${renderHeaderHtml(brand, 'INVOICE', `${invNo} · ${new Date().toLocaleDateString()}`, ctx.esc)}
        <div style="display:flex;justify-content:space-between;gap:12px;background:#f8fafc;padding:10px 12px;border-radius:8px;border:1px solid #e4e4e7">
          <div><div class="small" style="color:#64748b;font-weight:700">BILL TO</div><strong>${ctx.esc(el.querySelector('#ivTo').value)}</strong><div style="color:#52525b;font-size:11.5px">${ctx.esc(el.querySelector('#ivToAddr').value)}</div></div>
          <div style="text-align:right"><div class="small" style="color:#64748b;font-weight:700">DUE DATE</div><strong>${ctx.esc(due || 'On receipt')}</strong><div style="color:#52525b;font-size:11.5px">Currency: ${cur}</div></div>
        </div>
        <div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:11.5px"><thead><tr style="border-bottom:2px solid ${col};background:${col}12">${cols.map((c) => `<th style="text-align:${c.align};padding:7px 6px;white-space:nowrap">${ctx.esc(c.label)}</th>`).join('')}</tr></thead><tbody>${items.map((x, idx) => `<tr style="border-bottom:1px solid #e4e4e7">${cols.map((c) => {
          const val = cellText(x, lines[idx], c.key, sym);
          if (c.key === 'desc') return `<td style="padding:7px 6px"><div style="font-weight:600">${ctx.esc(val)}</div>${opts.note && x.note ? `<div style="font-size:10.5px;color:#64748b;margin-top:2px">${ctx.esc(x.note)}</div>` : ''}</td>`;
          return `<td style="padding:7px 6px;text-align:${c.align};${c.key === 'amt' ? 'font-weight:700;' : ''}white-space:nowrap">${ctx.esc(val)}</td>`;
        }).join('')}</tr>`).join('')}</tbody></table></div>
        <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap">
          <div>${st !== 'NONE' ? `<div class="inv-stamp" style="position:static;display:inline-block;padding:4px 12px;font-size:13px;border-color:${st==='PAID'?'#12804a':'#b91c1c'};color:${st==='PAID'?'#12804a':'#b91c1c'}">${st}</div>` : ''}</div>
          <div style="min-width:220px;text-align:right;line-height:1.65">
            Subtotal: ${sym}${sub.toFixed(2)}${disc > 0 ? `<br>Invoice Disc (${discPct}%): -${sym}${disc.toFixed(2)}` : ''}<br>${opts.tax ? 'Total Line Tax' : `Tax / GST (${taxPct}%)`}: ${sym}${tax.toFixed(2)}
            <div style="margin-top:6px;padding:6px 10px;border-radius:6px;background:${col};color:${isDarkHex(col)?'#fff':'#111'};font-weight:800;font-size:15px">Total: ${sym}${total.toFixed(2)}</div>
          </div>
        </div>
        ${renderFooterHtml(brand, `<strong>Payment:</strong> ${ctx.esc(pay)}`, ctx.esc)}`;
    };

    const addCustomCol = () => {
      const inp = el.querySelector('#ivNewCol');
      const label = inp.value.trim();
      if (!label) return ctx.toast('Enter a field name');
      if (customCols.length >= 4) return ctx.toast('Up to 4 custom columns fit cleanly on A4');
      const id = 'f_' + label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') + '_' + Math.random().toString(36).slice(2, 5);
      customCols.push({ id, label });
      inp.value = '';
      drawColChips(); drawItems(); render();
      ctx.toast(`Added "${label}" field`);
    };

    [['ivOptUnit', 'unit'], ['ivOptSku', 'sku'], ['ivOptNote', 'note'], ['ivOptDisc', 'disc'], ['ivOptTax', 'tax']].forEach(([id, key]) => {
      el.querySelector('#' + id).onchange = (e) => { opts[key] = e.target.checked; drawItems(); render(); };
    });
    el.querySelector('#ivAddCol').onclick = addCustomCol;
    el.querySelector('#ivNewCol').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); addCustomCol(); } };

    mountBrandControls(el.querySelector('#ivBrandSlot'), brand, render, ctx, false);
    const addNewItem = () => {
      items.push({ desc: '', note: '', unit: 'pcs', sku: '', qty: 1, rate: 0, disc: 0, tax: +el.querySelector('#ivTax').value || 0, custom: {} });
      drawItems(); render();
      const inputs = el.querySelectorAll('#ivItems [data-f="desc"]');
      const last = inputs[inputs.length - 1];
      if (last) { last.focus(); last.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    };
    el.querySelector('#ivAdd').onclick = addNewItem;
    el.querySelector('#ivAddTop').onclick = addNewItem;
    el.querySelector('#ivAddBottom').onclick = addNewItem;
    ['ivTo','ivToAddr','ivNo','ivDue','ivDisc','ivTax','ivPay','ivCur','ivStamp'].forEach((id) => el.querySelector('#'+id).oninput = render);
    el.querySelector('#ivSave').onclick = () => {
      saveBrand(brand);
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify({
          to: el.querySelector('#ivTo').value, toAddr: el.querySelector('#ivToAddr').value,
          no: el.querySelector('#ivNo').value, due: el.querySelector('#ivDue').value,
          disc: +el.querySelector('#ivDisc').value || 0, tax: +el.querySelector('#ivTax').value || 0,
          pay: el.querySelector('#ivPay').value, cur: el.querySelector('#ivCur').value,
          stamp: el.querySelector('#ivStamp').value, opts, customCols, items
        }));
      } catch {}
      ctx.toast('Invoice draft, fields & Brand Kit saved');
    };
    el.querySelector('#ivPrint').onclick = () => window.print();
    el.querySelector('#ivPdf').onclick = async () => {
      try {
        const d = await window.PDFLib.PDFDocument.create();
        const { sub, discPct, disc, taxPct, tax, total, lines } = calc();
        const cur = el.querySelector('#ivCur').value;
        const invNo = el.querySelector('#ivNo').value;
        const due = el.querySelector('#ivDue').value;
        const cols = getColumns();
        const totalW = cols.reduce((s, c) => s + c.w, 0);
        const tableX = 32, tableW = 531, pad = 4;
        let cx = tableX;
        const layout = cols.map((c) => { const width = (c.w / totalW) * tableW; const colObj = { ...c, x: cx, width }; cx += width; return colObj; });

        const allPages = [];
        let p = d.addPage([595, 842]);
        allPages.push(p);
        let { contentTopY, f, b, accent } = await drawPdfBranding(d, p, brand, 'INVOICE', `${invNo} | Due: ${due}`);
        let y = contentTopY;

        const drawTableHeader = () => {
          p.drawRectangle({ x: tableX, y: y - 6, width: tableW, height: 22, color: accent, opacity: 0.12 });
          layout.forEach((c) => {
            const txt = pdfSafe(c.label).slice(0, Math.max(4, Math.floor((c.width - pad * 2) / 5.2)));
            p.drawText(txt, { x: c.x + pad, y, size: 8.5, font: b });
          });
          y -= 24;
        };

        const addContPage = async (withHeader = true) => {
          p = d.addPage([595, 842]);
          allPages.push(p);
          const meta = await drawPdfBranding(d, p, brand, 'INVOICE', `${invNo} (cont.)`);
          y = meta.contentTopY;
          if (withHeader) drawTableHeader();
        };

        p.drawText(`BILL TO: ${pdfSafe(el.querySelector('#ivTo').value)}`, { x: 36, y, size: 11, font: b });
        p.drawText(pdfSafe(el.querySelector('#ivToAddr').value).slice(0, 68), { x: 36, y: y - 14, size: 9, font: f, color: window.PDFLib.rgb(0.35, 0.35, 0.38) });
        const st = el.querySelector('#ivStamp').value;
        if (st !== 'NONE') p.drawText(`STATUS: ${st}`, { x: 465, y, size: 10, font: b, color: st === 'PAID' ? window.PDFLib.rgb(0.07, 0.5, 0.29) : window.PDFLib.rgb(0.72, 0.11, 0.11) });
        y -= 42;
        drawTableHeader();

        for (let idx = 0; idx < items.length; idx++) {
          const it = items[idx];
          const rowH = (opts.note && it.note) ? 30 : 19;
          if (y - rowH < 96) await addContPage(true);
          layout.forEach((c) => {
            const raw = c.key === 'amt' ? `${cur} ${lines[idx].net.toFixed(2)}` : c.key === 'rate' ? `${cur} ${(+it.rate).toFixed(2)}` : cellText(it, lines[idx], c.key, '');
            const maxChars = Math.max(4, Math.floor((c.width - pad * 2) / 4.7));
            p.drawText(pdfSafe(raw).slice(0, maxChars), { x: c.x + pad, y, size: 8.5, font: c.key === 'amt' || c.key === 'desc' ? b : f });
          });
          if (opts.note && it.note) {
            y -= 11;
            const dcol = layout[0];
            p.drawText(pdfSafe(it.note).slice(0, Math.max(10, Math.floor((dcol.width - pad * 2) / 4.1))), { x: dcol.x + pad, y, size: 7.5, font: f, color: window.PDFLib.rgb(0.4, 0.42, 0.46) });
          }
          y -= 19;
          p.drawLine({ start: { x: tableX, y: y + 8 }, end: { x: tableX + tableW, y: y + 8 }, thickness: 0.4, color: window.PDFLib.rgb(0.88, 0.88, 0.9) });
        }

        const totalsNeeded = disc > 0 ? 96 : 80;
        if (y - totalsNeeded < 92) await addContPage(false);
        y -= 8;
        p.drawText(`Subtotal: ${cur} ${sub.toFixed(2)}`, { x: 382, y, size: 9.5, font: f });
        if (disc > 0) { y -= 15; p.drawText(`Discount (${discPct}%): -${cur} ${disc.toFixed(2)}`, { x: 382, y, size: 9.5, font: f }); }
        y -= 15; p.drawText(`${opts.tax ? 'Total Line Tax' : `Tax (${taxPct}%)`}: ${cur} ${tax.toFixed(2)}`, { x: 382, y, size: 9.5, font: f });
        y -= 28;
        p.drawRectangle({ x: 372, y: y - 8, width: 191, height: 26, color: accent });
        p.drawText(`TOTAL: ${cur} ${total.toFixed(2)}`, { x: 385, y, size: 11.5, font: b, color: isDarkHex(brand.accent || '#3554f5') ? window.PDFLib.rgb(1,1,1) : window.PDFLib.rgb(0.1,0.1,0.1) });
        p.drawText(pdfSafe(`Payment: ${el.querySelector('#ivPay').value}`).slice(0, 76), { x: 36, y: 84, size: 9, font: f, color: window.PDFLib.rgb(0.3, 0.3, 0.34) });
        if (allPages.length > 1) {
          allPages.forEach((pg, pi) => pg.drawText(`Page ${pi + 1} of ${allPages.length}`, { x: 500, y: 74, size: 7.5, font: f, color: window.PDFLib.rgb(0.45, 0.45, 0.5) }));
        }
        ctx.downloadBlob(new Blob([await d.save()], { type: 'application/pdf' }), `${invNo.toLowerCase()}.pdf`);
      } catch (e) { ctx.toast('PDF export failed: ' + e.message); }
    };
    drawColChips(); drawItems(); render();
  };

  // ==================== 27. SOCIAL IMAGE MAKER ====================
  T['social-image-maker'] = (el, ctx) => {
    const sizes = { 'Instagram Post (1080×1080)': [1080, 1080], 'Instagram Story (1080×1920)': [1080, 1920], 'X Header (1500×500)': [1500, 500], 'YouTube Thumb (1280×720)': [1280, 720], 'LinkedIn Banner (1584×396)': [1584, 396], 'Open Graph (1200×630)': [1200, 630] };
    el.innerHTML = `
      <div class="studio-card">
        <div class="studio-grid-2">
          <div style="display:flex;flex-direction:column;gap:8px">
            <select class="select" id="siSize">${Object.keys(sizes).map((k) => `<option>${k}</option>`).join('')}</select>
            <input class="input" id="siHead" value="Build Faster. Locally." placeholder="Headline">
            <input class="input" id="siSub" value="Zero uploads · Pure browser tools" placeholder="Subtitle">
            <div class="toolbar">
              <select class="select" id="siPat" style="width:auto"><option value="grad">Gradient</option><option value="dots">Dots</option><option value="grid">Grid</option><option value="solid">Solid</option></select>
              <input type="color" id="siC1" value="#f6dc84">
              <input type="color" id="siC2" value="#a9b5ef">
              <select class="select" id="siStyle" style="width:auto"><option value="card">Light Card</option><option value="dark">Dark Card</option><option value="none">No Card</option></select>
            </div>
            <div class="slider-row"><label class="small" style="min-width:60px;font-weight:700">Text</label><input type="range" id="siTs" min="28" max="110" value="64"><span class="slider-val" id="siTsV">64px</span></div>
            <div class="toolbar"><button class="btn btn-accent" id="siPng">Export PNG</button><button class="btn" id="siJpg">Export JPG</button></div>
          </div>
          <div class="preview-box"><canvas id="siC" style="max-height:280px"></canvas></div>
        </div>
      </div>`;
    const draw = () => {
      const [w, h] = sizes[el.querySelector('#siSize').value];
      const ts = +el.querySelector('#siTs').value; el.querySelector('#siTsV').textContent = `${ts}px`;
      const c = el.querySelector('#siC'); c.width = w; c.height = h;
      const g = c.getContext('2d'), pat = el.querySelector('#siPat').value;
      const c1 = el.querySelector('#siC1').value, c2 = el.querySelector('#siC2').value;
      if (pat === 'solid') { g.fillStyle = c1; g.fillRect(0, 0, w, h); }
      else { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
      if (pat === 'dots') { g.fillStyle = 'rgba(0,0,0,0.1)'; for (let x=20;x<w;x+=40) for (let y=20;y<h;y+=40) { g.beginPath(); g.arc(x,y,4,0,Math.PI*2); g.fill(); } }
      if (pat === 'grid') { g.strokeStyle = 'rgba(0,0,0,0.08)'; g.lineWidth = 2; for (let x=0;x<w;x+=60) { g.beginPath(); g.moveTo(x,0); g.lineTo(x,h); g.stroke(); } for (let y=0;y<h;y+=60) { g.beginPath(); g.moveTo(0,y); g.lineTo(w,y); g.stroke(); } }
      const st = el.querySelector('#siStyle').value;
      if (st !== 'none') {
        g.fillStyle = st === 'dark' ? '#181816' : '#fdfcf9';
        g.fillRect(w * 0.1, h * 0.25, w * 0.8, h * 0.5);
      }
      g.fillStyle = st === 'dark' ? '#f7f5f0' : '#111111';
      g.textAlign = 'center'; g.font = `900 ${ts}px system-ui, sans-serif`;
      g.fillText(el.querySelector('#siHead').value, w / 2, h / 2 - 8, w * 0.72);
      g.font = `600 ${Math.round(ts * 0.4)}px system-ui, sans-serif`;
      g.fillStyle = st === 'dark' ? '#c2bdb3' : '#4d4943';
      g.fillText(el.querySelector('#siSub').value, w / 2, h / 2 + ts * 0.7, w * 0.72);
    };
    ['siSize','siHead','siSub','siPat','siC1','siC2','siStyle','siTs'].forEach((id) => el.querySelector('#'+id).oninput = draw);
    el.querySelector('#siPng').onclick = () => el.querySelector('#siC').toBlob((b) => b && ctx.downloadBlob(b, 'social-graphic.png'), 'image/png');
    el.querySelector('#siJpg').onclick = () => el.querySelector('#siC').toBlob((b) => b && ctx.downloadBlob(b, 'social-graphic.jpg'), 'image/jpeg', 0.92);
    draw();
  };

  // ==================== 28. SOCIAL CHARACTER COUNTER ====================
  T['social-counter'] = (el) => {
    const limits = [['X / Twitter', 280], ['Bluesky', 300], ['Threads', 500], ['LinkedIn Post', 3000], ['Instagram Caption', 2200], ['TikTok Caption', 2200], ['YouTube Title', 100], ['SEO Title Tag', 60], ['SEO Meta Desc', 160], ['SMS (1 segment)', 160]];
    el.innerHTML = `<div class="studio-card"><textarea class="textarea" id="scIn" rows="5" placeholder="Draft your post here…">Just launched iSmartUtilityKit — 87 local-first browser tools with zero uploads and dark mode!</textarea><div id="scGrid" class="quick-grid"></div></div>`;
    const run = () => {
      const len = el.querySelector('#scIn').value.length;
      el.querySelector('#scGrid').innerHTML = limits.map(([n, mx]) => `<div class="card" style="padding:12px"><strong class="small">${n}</strong><div class="mono" style="font-size:18px;font-weight:800;color:${len>mx?'var(--danger)':'var(--success)'}">${len} / ${mx}</div><small class="muted">${mx-len >= 0 ? `${mx-len} left` : `${len-mx} over`}</small></div>`).join('');
    };
    el.querySelector('#scIn').oninput = run; run();
  };

  // ==================== 29. PASSWORD GENERATOR ====================
  T['password-generator'] = (el, ctx) => {
    const words = ['amber','paper','cobalt','river','cedar','prism','orbit','velvet','harbor','quartz','meadow','signal','summit','linen','pixel','linen','spark','frost'];
    el.innerHTML = `
      <div class="studio-card">
        <div class="toolbar">
          <div class="tabs"><button class="tab-btn active" data-m="password">Password</button><button class="tab-btn" data-m="passphrase">Passphrase</button><button class="tab-btn" data-m="hex">Secret key</button></div>
          <button class="btn btn-yellow" id="pgGen">New</button>
          <button class="btn btn-accent" id="pgCopyAll">Copy all</button>
        </div>
        <div class="slider-row"><label class="small" style="min-width:60px;font-weight:700">Length</label><input type="range" id="pgLen" min="6" max="64" value="20"><span class="slider-val" id="pgLenV">20</span></div>
        <div class="toolbar">
          <label class="check-row small"><input type="checkbox" id="pgLo" checked>a–z</label>
          <label class="check-row small"><input type="checkbox" id="pgUp" checked>A–Z</label>
          <label class="check-row small"><input type="checkbox" id="pgDi" checked>0–9</label>
          <label class="check-row small"><input type="checkbox" id="pgSy" checked>!@#$</label>
          <label class="check-row small"><input type="checkbox" id="pgNoAmb">Avoid Il1O0</label>
          <label class="small">Count <input type="number" class="input" id="pgCnt" value="5" min="1" max="50" style="width:68px"></label>
        </div>
        <div class="status-bar"><span id="pgStrength"></span></div>
        <pre class="code-out" id="pgOut"></pre>
      </div>`;
    let mode = 'password';
    const randIdx = (n) => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
    const gen = () => {
      const len = +el.querySelector('#pgLen').value, cnt = Math.min(50, Math.max(1, +el.querySelector('#pgCnt').value || 1));
      el.querySelector('#pgLenV').textContent = mode === 'passphrase' ? `${Math.max(3, Math.round(len/4))} words` : String(len);
      const out = [];
      let bits = 0;
      if (mode === 'passphrase') {
        const wc = Math.max(3, Math.round(len / 4));
        bits = Math.round(wc * Math.log2(words.length));
        for (let k = 0; k < cnt; k++) out.push(Array.from({ length: wc }, () => words[randIdx(words.length)]).join('-'));
      } else if (mode === 'hex') {
        bits = len * 4;
        for (let k = 0; k < cnt; k++) { const b = new Uint8Array(Math.ceil(len / 2)); crypto.getRandomValues(b); out.push([...b].map((x)=>x.toString(16).padStart(2,'0')).join('').slice(0, len)); }
      } else {
        let cs = '';
        if (el.querySelector('#pgLo').checked) cs += 'abcdefghijklmnopqrstuvwxyz';
        if (el.querySelector('#pgUp').checked) cs += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        if (el.querySelector('#pgDi').checked) cs += '0123456789';
        if (el.querySelector('#pgSy').checked) cs += '!@#$%^&*()-_=+[]{}?';
        if (el.querySelector('#pgNoAmb').checked) cs = cs.replace(/[Il1O0]/g, '');
        if (!cs) cs = 'abcdefghijklmnopqrstuvwxyz';
        bits = Math.round(len * Math.log2(cs.length));
        for (let k = 0; k < cnt; k++) out.push(Array.from({ length: len }, () => cs[randIdx(cs.length)]).join(''));
      }
      const tier = bits >= 90 ? 'Excellent' : bits >= 60 ? 'Strong' : bits >= 40 ? 'Fair' : 'Weak';
      el.querySelector('#pgStrength').textContent = `${tier} · ~${bits} bits of entropy (crypto.getRandomValues)`;
      el.querySelector('#pgOut').textContent = out.join('\n');
    };
    el.querySelectorAll('[data-m]').forEach((b) => b.onclick = () => { el.querySelectorAll('[data-m]').forEach((x)=>x.classList.remove('active')); b.classList.add('active'); mode = b.dataset.m; gen(); });
    ['pgLen','pgLo','pgUp','pgDi','pgSy','pgNoAmb','pgCnt'].forEach((id) => el.querySelector('#'+id).oninput = gen);
    el.querySelector('#pgGen').onclick = gen;
    el.querySelector('#pgCopyAll').onclick = () => { navigator.clipboard?.writeText(el.querySelector('#pgOut').textContent).catch(()=>{}); ctx.toast('Copied generated passwords'); };
    gen();
  };

  // ==================== 30. TEXT REDACTOR ====================
  T['text-redactor'] = (el, ctx) => {
    el.innerHTML = `
      <div class="studio-card">
        <div class="toolbar">
          <label class="check-row small"><input type="checkbox" id="trMail" checked>Emails</label>
          <label class="check-row small"><input type="checkbox" id="trPhone" checked>Phones</label>
          <label class="check-row small"><input type="checkbox" id="trIp" checked>IPv4</label>
          <label class="check-row small"><input type="checkbox" id="trUrl" checked>URLs</label>
          <select class="select" id="trMask" style="width:auto"><option value="[REDACTED]">[REDACTED]</option><option value="████████">████████</option></select>
          <input class="input" id="trKw" placeholder="Custom word" style="max-width:150px">
          <button class="btn btn-accent" id="trCopy">Copy Clean</button>
        </div>
        <div class="studio-grid-2">
          <textarea class="textarea" id="trIn" rows="8">Email alice@company.org or call +91-98765-43210 from 192.168.1.24. Secret doc: https://internal.example/doc/42.</textarea>
          <textarea class="textarea" id="trOut" rows="8" readonly></textarea>
        </div>
      </div>`;
    const run = () => {
      const m = el.querySelector('#trMask').value; let s = el.querySelector('#trIn').value;
      if (el.querySelector('#trMail').checked) s = s.replace(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi, m);
      if (el.querySelector('#trPhone').checked) s = s.replace(/(\+?\d[\d\s\-()]{8,}\d)/g, m);
      if (el.querySelector('#trIp').checked) s = s.replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, m);
      if (el.querySelector('#trUrl').checked) s = s.replace(/https?:\/\/[^\s]+/gi, m);
      const kw = el.querySelector('#trKw').value.trim();
      if (kw) s = s.replace(new RegExp(kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), m);
      el.querySelector('#trOut').value = s;
    };
    ['trIn','trMail','trPhone','trIp','trUrl','trMask','trKw'].forEach((id) => el.querySelector('#'+id).oninput = run);
    el.querySelector('#trCopy').onclick = () => { navigator.clipboard?.writeText(el.querySelector('#trOut').value).catch(()=>{}); ctx.toast('Copied redacted text'); };
    run();
  };

  // ==================== 31. AUDIO TRIMMER & WAV ====================
  T['audio-trimmer'] = (el, ctx) => {
    let audioBuf = null, ac = null, srcNode = null;
    el.innerHTML = `
      <div class="studio-card">
        <div class="toolbar">
          <label class="btn btn-yellow">Open Audio<input type="file" accept="audio/*" id="atFile" class="sr-only"></label>
          <button class="btn" id="atSample">Generate 8s Synth</button>
          <button class="btn btn-sm" id="atPlay">▶ Play Trim</button>
          <button class="btn btn-accent" id="atDl">Export 16-bit WAV</button>
        </div>
        <div class="preview-box" style="min-height:110px"><canvas id="atWave" width="760" height="100" style="width:100%"></canvas></div>
        <div class="studio-grid-2">
          <div class="slider-row"><label class="small" style="min-width:60px;font-weight:700">Start</label><input type="range" id="atS" min="0" max="8" step="0.1" value="0.5"><span class="slider-val" id="atSV">0.5s</span></div>
          <div class="slider-row"><label class="small" style="min-width:60px;font-weight:700">End</label><input type="range" id="atE" min="0.5" max="8" step="0.1" value="7.5"><span class="slider-val" id="atEV">7.5s</span></div>
          <div class="slider-row"><label class="small" style="min-width:60px;font-weight:700">Fade in</label><input type="range" id="atFi" min="0" max="3" step="0.1" value="0.3"><span class="slider-val" id="atFiV">0.3s</span></div>
          <div class="slider-row"><label class="small" style="min-width:60px;font-weight:700">Gain dB</label><input type="range" id="atDb" min="-18" max="12" step="1" value="0"><span class="slider-val" id="atDbV">0 dB</span></div>
        </div>
        <div class="toolbar"><label class="check-row small"><input type="checkbox" id="atMono">Mix to mono</label><label class="check-row small"><input type="checkbox" id="atNorm" checked>Normalize</label></div>
      </div>`;
    const getAc = () => (ac = ac || new (window.AudioContext || window.webkitAudioContext)());
    const drawWave = () => {
      if (!audioBuf) return;
      const c = el.querySelector('#atWave'), g = c.getContext('2d'), w = c.width, h = c.height;
      g.clearRect(0, 0, w, h); g.fillStyle = '#181816'; g.fillRect(0, 0, w, h);
      const d = audioBuf.getChannelData(0), bars = 96, blk = Math.floor(d.length / bars);
      const s = +el.querySelector('#atS').value / audioBuf.duration, e = +el.querySelector('#atE').value / audioBuf.duration;
      for (let i = 0; i < bars; i++) {
        let pk = 0; for (let j = i * blk; j < (i + 1) * blk; j += 16) pk = Math.max(pk, Math.abs(d[j] || 0));
        const r = i / bars; g.fillStyle = (r >= s && r <= e) ? '#aee3c6' : 'rgba(255,255,255,0.25)';
        const bh = Math.max(4, pk * h * 0.85); g.fillRect(i * (w / bars) + 1, (h - bh) / 2, (w / bars) - 2, bh);
      }
      el.querySelector('#atSV').textContent = `${el.querySelector('#atS').value}s`;
      el.querySelector('#atEV').textContent = `${el.querySelector('#atE').value}s`;
      el.querySelector('#atFiV').textContent = `${el.querySelector('#atFi').value}s`;
      el.querySelector('#atDbV').textContent = `${el.querySelector('#atDb').value} dB`;
    };
    const syncSliders = () => {
      const dur = audioBuf.duration;
      el.querySelector('#atS').max = dur.toFixed(1); el.querySelector('#atE').max = dur.toFixed(1);
      el.querySelector('#atS').value = 0; el.querySelector('#atE').value = dur.toFixed(1); drawWave();
    };
    el.querySelector('#atSample').onclick = () => {
      const c = getAc(), sr = 44100, len = sr * 8, b = c.createBuffer(2, len, sr);
      const L = b.getChannelData(0), R = b.getChannelData(1), ns = [261.63, 329.63, 392, 523.25];
      for (let i = 0; i < len; i++) { const t = i / sr, f = ns[Math.floor(t) % ns.length], lt = t % 1, s = Math.sin(2 * Math.PI * f * t) * Math.exp(-lt * 2.2) * 0.35; L[i] = R[i] = s; }
      audioBuf = b; syncSliders(); ctx.toast('Generated 8s stereo synth');
    };
    el.querySelector('#atFile').onchange = async (e) => { if (e.target.files[0]) { audioBuf = await getAc().decodeAudioData(await e.target.files[0].arrayBuffer()); syncSliders(); } };
    el.querySelector('#atPlay').onclick = () => {
      if (!audioBuf) return;
      if (srcNode) { try { srcNode.stop(); } catch {} srcNode = null; return; }
      const c = getAc(); srcNode = c.createBufferSource(); srcNode.buffer = audioBuf; srcNode.connect(c.destination);
      const s = +el.querySelector('#atS').value, e = Math.max(s + 0.1, +el.querySelector('#atE').value);
      srcNode.start(0, s, e - s); srcNode.onended = () => srcNode = null;
    };
    el.querySelector('#atDl').onclick = () => {
      if (!audioBuf) return;
      const sr = audioBuf.sampleRate, s0 = Math.floor(+el.querySelector('#atS').value * sr), s1 = Math.min(audioBuf.length, Math.floor(+el.querySelector('#atE').value * sr));
      const frames = Math.max(1, s1 - s0), mono = el.querySelector('#atMono').checked, nc = mono ? 1 : Math.min(2, audioBuf.numberOfChannels);
      const fi = Math.floor(+el.querySelector('#atFi').value * sr);
      let gain = Math.pow(10, +el.querySelector('#atDb').value / 20);
      const chs = Array.from({ length: nc }, (_, ci) => {
        const out = new Float32Array(frames);
        const a = audioBuf.getChannelData(0), b = audioBuf.numberOfChannels > 1 ? audioBuf.getChannelData(1) : a;
        for (let i = 0; i < frames; i++) {
          let v = mono ? (a[s0+i] + b[s0+i]) * 0.5 : (ci === 0 ? a[s0+i] : b[s0+i]);
          if (fi > 0 && i < fi) v *= i / fi;
          out[i] = v * gain;
        }
        return out;
      });
      if (el.querySelector('#atNorm').checked) {
        let pk = 0; chs.forEach((d) => { for (let i=0;i<d.length;i++) pk = Math.max(pk, Math.abs(d[i])); });
        if (pk > 0.001) { const k = 0.96 / pk; chs.forEach((d) => { for (let i=0;i<d.length;i++) d[i] = Math.max(-1, Math.min(1, d[i] * k)); }); }
      }
      const ba = nc * 2, ds = frames * ba, ab = new ArrayBuffer(44 + ds), v = new DataView(ab);
      const ws = (o, s) => { for (let i=0;i<s.length;i++) v.setUint8(o+i, s.charCodeAt(i)); };
      ws(0,'RIFF'); v.setUint32(4,36+ds,true); ws(8,'WAVE'); ws(12,'fmt '); v.setUint32(16,16,true); v.setUint16(20,1,true); v.setUint16(22,nc,true); v.setUint32(24,sr,true); v.setUint32(28,sr*ba,true); v.setUint16(32,ba,true); v.setUint16(34,16,true); ws(36,'data'); v.setUint32(40,ds,true);
      let off = 44; for (let i=0;i<frames;i++) for (let c=0;c<nc;c++) { const s = Math.max(-1, Math.min(1, chs[c][i])); v.setInt16(off, s<0?s*0x8000:s*0x7fff, true); off += 2; }
      ctx.downloadBlob(new Blob([ab], { type: 'audio/wav' }), 'trimmed-audio.wav');
    };
    ['atS','atE','atFi','atDb'].forEach((id) => el.querySelector('#'+id).oninput = drawWave);
    if (ctx.droppedFile) ctx.droppedFile.arrayBuffer().then((b) => getAc().decodeAudioData(b)).then((d) => { audioBuf = d; syncSliders(); });
    else el.querySelector('#atSample').click();
  };
})();
