/* iSmartUtilityKit Business Suite — CRM Hub, Catalog, Drafts, Auto-Numbering, UPI QR, Templates, 6 New Business Studios & Unified Upgrades */
(() => {
  'use strict';
  const T = (window.PK_TOOLS = window.PK_TOOLS || {});

  const K_CLIENTS = 'isk_clients_v1';
  const K_PRODUCTS = 'isk_products_v1';
  const K_DRAFTS = 'isk_doc_drafts_v1';
  const K_COUNTERS = 'isk_doc_counters_v1';
  const K_UPI = 'isk_brand_upi_v1';

  const SYM = { INR: '₹', USD: '$', EUR: '€', GBP: '£', JPY: '¥' };
  const PSYM = { INR: 'Rs. ', USD: 'USD ', EUR: 'EUR ', GBP: 'GBP ', JPY: 'JPY ' };

  const jload = (k, fb) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch { return fb; } };
  const jsave = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

  const DEFAULT_CLIENTS = [
    { id: 'c1', name: 'Acme Client Pvt Ltd', address: '18 Park Street, Mumbai 400001', gstin: '27AABCA1234K1Z2', contact: 'billing@acme.example' },
    { id: 'c2', name: 'Sunrise Retail India', address: '77 Residency Road, Bengaluru 560025', gstin: '29AAFCS9012B1Z8', contact: 'accounts@sunrise.example' }
  ];
  const DEFAULT_PRODUCTS = [
    { id: 'p1', desc: 'UI Design & Frontend Build', note: 'Responsive design & component library', unit: 'pkg', sku: '998314', rate: 1200, tax: 18 },
    { id: 'p2', desc: 'Performance & SEO Audit', note: 'Core Web Vitals & bundle cleanup', unit: 'hrs', sku: '998313', rate: 250, tax: 18 },
    { id: 'p3', desc: 'Wireless Ergonomic Mouse', note: '2.4GHz + BT dual mode', unit: 'pcs', sku: '847160', rate: 650, tax: 18 },
    { id: 'p4', desc: 'USB-C Multiport Hub', note: 'HDMI 4K, PD 100W, SD', unit: 'pcs', sku: '847180', rate: 1200, tax: 18 }
  ];
  const DEFAULT_COUNTERS = { invoice: 42, quote: 10, receipt: 81, bill: 104, po: 20, credit: 5, debit: 2, payslip: 12 };

  const PREFIX_MAP = {
    invoice: 'INV', quote: 'QTE', receipt: 'RCP', bill: 'MEMO',
    po: 'PO', credit: 'CN', debit: 'DN', payslip: 'PAY'
  };
  const ROUTE_MAP = {
    invoice: 'invoice-generator', quote: 'quote-generator', receipt: 'receipt-generator',
    bill: 'bill-generator', po: 'po-generator', credit: 'credit-note-generator',
    debit: 'credit-note-generator', payslip: 'payslip-generator',
    expense: 'expense-packing', packing: 'expense-packing'
  };

  function getClients() { return jload(K_CLIENTS, DEFAULT_CLIENTS); }
  function saveClients(list) { jsave(K_CLIENTS, list); }
  function getProducts() { return jload(K_PRODUCTS, DEFAULT_PRODUCTS); }
  function saveProducts(list) { jsave(K_PRODUCTS, list); }
  function getDrafts() { return jload(K_DRAFTS, []); }
  function saveDrafts(list) { jsave(K_DRAFTS, list); }
  function getCounters() { return { ...DEFAULT_COUNTERS, ...jload(K_COUNTERS, {}) }; }
  function saveCounters(c) { jsave(K_COUNTERS, c); }
  function getUpiId() { try { return localStorage.getItem(K_UPI) || 'studio@okaxis'; } catch { return 'studio@okaxis'; } }
  function setUpiId(v) { try { localStorage.setItem(K_UPI, String(v || '').trim()); } catch {} }

  function fmtDocNo(kind, num) {
    const yr = new Date().getFullYear();
    const pfx = PREFIX_MAP[kind] || 'DOC';
    return `${pfx}-${yr}-${String(num).padStart(3, '0')}`;
  }
  function peekNextNo(kind) {
    const c = getCounters();
    return fmtDocNo(kind, (c[kind] || 0) + 1);
  }
  function bumpDocNo(kind) {
    const c = getCounters();
    c[kind] = (c[kind] || 0) + 1;
    saveCounters(c);
    return fmtDocNo(kind, c[kind]);
  }

  function saveDraft(draft) {
    const all = getDrafts();
    const id = draft.id || `d_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const entry = { ...draft, id, updatedAt: new Date().toISOString() };
    const idx = all.findIndex((x) => x.id === id);
    if (idx >= 0) all[idx] = entry; else all.unshift(entry);
    saveDrafts(all.slice(0, 120));
    return entry;
  }

  function uid(prefix = 'id') { return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`; }

  function numToWords(n) {
    const num = Math.round(Math.max(0, Number(n) || 0));
    if (num === 0) return 'Zero';
    const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
    const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
    const chunk = (x) => {
      if (x < 20) return ones[x];
      if (x < 100) return tens[Math.floor(x / 10)] + (x % 10 ? ' ' + ones[x % 10] : '');
      return ones[Math.floor(x / 100)] + ' Hundred' + (x % 100 ? ' ' + chunk(x % 100) : '');
    };
    const parts = [];
    const cr = Math.floor(num / 10000000);
    const lk = Math.floor((num % 10000000) / 100000);
    const th = Math.floor((num % 100000) / 1000);
    const rem = num % 1000;
    if (cr) parts.push(`${chunk(cr)} Crore`);
    if (lk) parts.push(`${chunk(lk)} Lakh`);
    if (th) parts.push(`${chunk(th)} Thousand`);
    if (rem) parts.push(chunk(rem));
    return parts.join(' ').trim();
  }

  function makeQrPngDataUrl(payload, fg = '#171717', bg = '#ffffff', size = 220) {
    try {
      if (typeof window.qrcode !== 'function' || !payload) return '';
      const qr = window.qrcode(0, 'M');
      qr.addData(payload); qr.make();
      const n = qr.getModuleCount(), qz = 2;
      const sc = Math.max(2, Math.floor(size / (n + qz * 2)));
      const dim = (n + qz * 2) * sc;
      const cv = document.createElement('canvas'); cv.width = dim; cv.height = dim;
      const g = cv.getContext('2d');
      g.fillStyle = bg; g.fillRect(0, 0, dim, dim);
      g.fillStyle = fg;
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
        if (qr.isDark(r, c)) g.fillRect((c + qz) * sc, (r + qz) * sc, sc, sc);
      }
      return cv.toDataURL('image/png');
    } catch { return ''; }
  }

  async function dataUrlToPngBytes(url) {
    return new Promise((resolve) => {
      if (!url) return resolve(null);
      const im = new Image();
      im.onload = () => {
        const cv = document.createElement('canvas');
        cv.width = im.naturalWidth || 160; cv.height = im.naturalHeight || 160;
        cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
        cv.toBlob(async (bl) => resolve(bl ? new Uint8Array(await bl.arrayBuffer()) : null), 'image/png');
      };
      im.onerror = () => resolve(null);
      im.src = url;
    });
  }

  function isDark(hex) {
    const h = String(hex || '#3554f5').replace('#', '');
    const r = parseInt(h.slice(0, 2), 16) || 53, g = parseInt(h.slice(2, 4), 16) || 84, b = parseInt(h.slice(4, 6), 16) || 245;
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) < 145;
  }

  // ==================== BUSINESS HUB (#/hub) ====================
  function renderHub(box, ctx) {
    let tab = 'drafts';
    box.innerHTML = `<div class="page-wrap">
      <div class="studio-head">
        <div>
          <h1 style="margin:0">Business Hub</h1>
          <p>Central workspace for Saved Drafts, Client Directory, Product Catalog &amp; Auto-Numbering — stored 100% locally.</p>
        </div>
        <div class="toolbar">
          <a href="#/tool/invoice-generator" class="btn btn-sm btn-yellow">+ New Invoice</a>
          <a href="#/tool/quote-generator" class="btn btn-sm">+ New Quote</a>
          <a href="#/tool/receipt-generator" class="btn btn-sm">+ Receipt</a>
        </div>
      </div>
      <div class="studio-card">
        <div class="tabs" id="hubTabs">
          <button type="button" class="tab-btn active" data-t="drafts">Saved Drafts</button>
          <button type="button" class="tab-btn" data-t="clients">Clients</button>
          <button type="button" class="tab-btn" data-t="products">Product Catalog</button>
          <button type="button" class="tab-btn" data-t="numbering">Numbering &amp; UPI</button>
        </div>
        <div id="hubBody"></div>
      </div>
    </div>`;

    const body = box.querySelector('#hubBody');

    const drawDrafts = () => {
      const all = getDrafts();
      body.innerHTML = `
        <div class="toolbar" style="justify-content:space-between">
          <input class="input" id="hubDSearch" placeholder="Search drafts by # or client…" style="max-width:260px">
          <select class="select" id="hubDType" style="width:auto">
            <option value="">All types</option>
            ${['invoice','quote','receipt','bill','po','credit','debit','payslip'].map((k) => `<option value="${k}">${k.toUpperCase()}</option>`).join('')}
          </select>
        </div>
        <div id="hubDList" class="ws-list" style="margin-top:8px"></div>`;
      const renderList = () => {
        const q = (body.querySelector('#hubDSearch').value || '').toLowerCase().trim();
        const tp = body.querySelector('#hubDType').value;
        const rows = all.filter((d) => (!tp || d.kind === tp) && (!q || `${d.no} ${d.party} ${d.kind}`.toLowerCase().includes(q)));
        body.querySelector('#hubDList').innerHTML = rows.length ? rows.map((d) => `
          <div class="ws-row" style="flex-wrap:wrap;gap:8px">
            <span class="badge-pill badge-yellow">${ctx.esc(String(d.kind || 'doc').toUpperCase())}</span>
            <strong>${ctx.esc(d.no || 'Untitled')}</strong>
            <span class="small muted">${ctx.esc(d.party || '')}</span>
            <span class="mono small" style="margin-left:auto">${ctx.esc(d.totalLabel || '')}</span>
            <span class="small muted">${new Date(d.updatedAt).toLocaleDateString()}</span>
            <button type="button" class="btn btn-sm btn-yellow" data-open="${d.id}">Open</button>
            <button type="button" class="btn btn-sm" data-clone="${d.id}">Clone</button>
            <button type="button" class="btn btn-sm btn-danger" data-del="${d.id}">×</button>
          </div>`).join('') : '<div class="empty-striped">No saved drafts yet. Click "Save Draft" inside any Business studio to keep history here.</div>';
        body.querySelectorAll('[data-open]').forEach((b) => b.onclick = () => {
          const d = all.find((x) => x.id === b.dataset.open); if (!d) return;
          ctx.sendTo(ROUTE_MAP[d.kind] || 'invoice-generator', { loadDraft: d }, `Loaded ${d.no}`);
        });
        body.querySelectorAll('[data-clone]').forEach((b) => b.onclick = () => {
          const d = all.find((x) => x.id === b.dataset.clone); if (!d) return;
          const copy = { ...d, id: undefined, no: `${d.no}-COPY`, updatedAt: new Date().toISOString() };
          saveDraft(copy); ctx.toast(`Cloned ${d.no}`); drawDrafts();
        });
        body.querySelectorAll('[data-del]').forEach((b) => b.onclick = () => {
          saveDrafts(getDrafts().filter((x) => x.id !== b.dataset.del)); ctx.toast('Draft deleted'); drawDrafts();
        });
      };
      body.querySelector('#hubDSearch').oninput = renderList;
      body.querySelector('#hubDType').onchange = renderList;
      renderList();
    };

    const drawClients = () => {
      const list = getClients();
      body.innerHTML = `
        <div class="card" style="padding:12px;background:var(--surface-2);display:flex;flex-direction:column;gap:8px">
          <strong class="small">Add Client / Vendor</strong>
          <div class="studio-grid-2">
            <input class="input" id="clName" placeholder="Company / Client name">
            <input class="input" id="clGstin" placeholder="GSTIN / Tax ID (optional)">
            <input class="input" id="clAddr" placeholder="Address">
            <input class="input" id="clCon" placeholder="Email / Phone">
          </div>
          <div><button type="button" class="btn btn-sm btn-yellow" id="clAddBtn">+ Save Client</button></div>
        </div>
        <div class="ws-list" style="margin-top:10px">
          ${list.map((c) => `
            <div class="ws-row" style="flex-wrap:wrap;gap:8px">
              <div><strong>${ctx.esc(c.name)}</strong><div class="small muted">${ctx.esc(c.address)} ${c.gstin ? `· ${ctx.esc(c.gstin)}` : ''} ${c.contact ? `· ${ctx.esc(c.contact)}` : ''}</div></div>
              <div class="toolbar" style="margin-left:auto">
                <button type="button" class="btn btn-sm" data-inv="${c.id}">Invoice →</button>
                <button type="button" class="btn btn-sm btn-danger" data-del="${c.id}">×</button>
              </div>
            </div>`).join('') || '<div class="empty-striped">No clients saved yet.</div>'}
        </div>`;
      body.querySelector('#clAddBtn').onclick = () => {
        const name = body.querySelector('#clName').value.trim(); if (!name) return ctx.toast('Enter client name');
        const next = [{ id: uid('cl'), name, gstin: body.querySelector('#clGstin').value.trim(), address: body.querySelector('#clAddr').value.trim(), contact: body.querySelector('#clCon').value.trim() }, ...getClients()];
        saveClients(next); ctx.toast(`Saved client "${name}"`); drawClients();
      };
      body.querySelectorAll('[data-inv]').forEach((b) => b.onclick = () => {
        const c = list.find((x) => x.id === b.dataset.inv);
        if (c) ctx.sendTo('invoice-generator', { party: c.name, partyAddr: [c.address, c.gstin].filter(Boolean).join(' · ') }, `Drafting invoice for ${c.name}`);
      });
      body.querySelectorAll('[data-del]').forEach((b) => b.onclick = () => {
        saveClients(getClients().filter((x) => x.id !== b.dataset.del)); drawClients();
      });
    };

    const drawProducts = () => {
      const list = getProducts();
      body.innerHTML = `
        <div class="card" style="padding:12px;background:var(--surface-2);display:flex;flex-direction:column;gap:8px">
          <strong class="small">Add Product / Service to Catalog</strong>
          <div class="studio-grid-3">
            <input class="input" id="prDesc" placeholder="Name / description">
            <input class="input" id="prSku" placeholder="HSN / SKU">
            <input class="input" id="prUnit" placeholder="Unit (pcs/hrs/pkg)" value="pcs">
            <input class="input" type="number" id="prRate" placeholder="Rate" value="500">
            <input class="input" type="number" id="prTax" placeholder="Tax %" value="18">
            <input class="input" id="prNote" placeholder="Sub-note (optional)">
          </div>
          <div><button type="button" class="btn btn-sm btn-yellow" id="prAddBtn">+ Save Product</button></div>
        </div>
        <div class="ws-list" style="margin-top:10px">
          ${list.map((p) => `
            <div class="ws-row" style="flex-wrap:wrap;gap:8px">
              <div><strong>${ctx.esc(p.desc)}</strong><div class="small muted">${p.sku ? `HSN/SKU: ${ctx.esc(p.sku)} · ` : ''}Unit: ${ctx.esc(p.unit || 'pcs')} · Tax: ${p.tax}% ${p.note ? `· ${ctx.esc(p.note)}` : ''}</div></div>
              <span class="mono" style="margin-left:auto;font-weight:700">${(+p.rate || 0).toFixed(2)}</span>
              <button type="button" class="btn btn-sm btn-danger" data-del="${p.id}">×</button>
            </div>`).join('') || '<div class="empty-striped">Catalog is empty.</div>'}
        </div>`;
      body.querySelector('#prAddBtn').onclick = () => {
        const desc = body.querySelector('#prDesc').value.trim(); if (!desc) return ctx.toast('Enter product name');
        const next = [{ id: uid('pr'), desc, sku: body.querySelector('#prSku').value.trim(), unit: body.querySelector('#prUnit').value.trim() || 'pcs', rate: +body.querySelector('#prRate').value || 0, tax: +body.querySelector('#prTax').value || 0, note: body.querySelector('#prNote').value.trim() }, ...getProducts()];
        saveProducts(next); ctx.toast(`Saved "${desc}" to catalog`); drawProducts();
      };
      body.querySelectorAll('[data-del]').forEach((b) => b.onclick = () => {
        saveProducts(getProducts().filter((x) => x.id !== b.dataset.del)); drawProducts();
      });
    };

    const drawNumbering = () => {
      const cnt = getCounters();
      body.innerHTML = `
        <div class="studio-grid-2">
          <div class="card" style="padding:12px;background:var(--surface-2);display:flex;flex-direction:column;gap:8px">
            <strong class="small">Default UPI ID (embedded payment QR)</strong>
            <input class="input" id="hubUpi" value="${ctx.esc(getUpiId())}" placeholder="yourname@okaxis">
            <button type="button" class="btn btn-sm btn-yellow" id="hubUpiSave" style="align-self:flex-start">Save UPI ID</button>
          </div>
          <div class="card" style="padding:12px;background:var(--surface-2);display:flex;flex-direction:column;gap:8px">
            <strong class="small">Next Document Numbers</strong>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
              ${Object.keys(PREFIX_MAP).map((k) => `<label class="small" style="display:flex;flex-direction:column;gap:2px"><span class="muted">${k.toUpperCase()} last #</span><input type="number" class="input" data-cnt="${k}" value="${cnt[k] || 0}" style="padding:5px 7px"></label>`).join('')}
            </div>
            <button type="button" class="btn btn-sm btn-dark" id="hubCntSave" style="align-self:flex-start">Save Counters</button>
          </div>
        </div>`;
      body.querySelector('#hubUpiSave').onclick = () => { setUpiId(body.querySelector('#hubUpi').value); ctx.toast('Saved default UPI ID'); };
      body.querySelector('#hubCntSave').onclick = () => {
        const next = { ...cnt };
        body.querySelectorAll('[data-cnt]').forEach((inp) => { next[inp.dataset.cnt] = Math.max(0, Math.floor(+inp.value || 0)); });
        saveCounters(next); ctx.toast('Saved document counters');
      };
    };

    const draw = () => {
      if (tab === 'drafts') drawDrafts();
      else if (tab === 'clients') drawClients();
      else if (tab === 'products') drawProducts();
      else drawNumbering();
    };
    box.querySelectorAll('#hubTabs .tab-btn').forEach((b) => b.onclick = () => {
      tab = b.dataset.t;
      box.querySelectorAll('#hubTabs .tab-btn').forEach((x) => x.classList.toggle('active', x === b));
      draw();
    });
    draw();
  }

  window.PK_CRM = {
    getClients, saveClients, getProducts, saveProducts, getDrafts, saveDrafts,
    getUpiId, setUpiId, peekNextNo, bumpDocNo, saveDraft, numToWords,
    makeQrPngDataUrl, renderHub
  };

  // ==================== SHARED BRANDED BUSINESS DOC ENGINE ====================
  function mountBizDocStudio(el, ctx, cfg) {
    const B = window.PK_BRAND;
    const brand = B.loadBrand();
    const ho = ctx.handoff || {};
    const ld = ho.loadDraft || null;

    let docKind = ld?.kind || cfg.kind;
    let draftId = ld?.id || null;
    const defaultItems = (ld?.items || ho.items || cfg.defaultItems).map((it) => ({
      desc: it.desc ?? it.d ?? '',
      note: it.note ?? '',
      unit: it.unit ?? 'pcs',
      sku: it.sku ?? '',
      qty: +(it.qty ?? it.q ?? 1) || 0,
      rate: +(it.rate ?? it.r ?? it.p ?? 0) || 0,
      disc: +it.disc || 0,
      tax: it.tax !== undefined ? (+it.tax || 0) : (cfg.defaultTax ?? 18),
      custom: (it.custom && typeof it.custom === 'object') ? { ...it.custom } : {}
    }));
    const items = defaultItems.length ? defaultItems : [{ desc: '', note: '', unit: 'pcs', sku: '', qty: 1, rate: 0, disc: 0, tax: 18, custom: {} }];
    const opts = {
      unit: !!(ld?.opts?.unit ?? cfg.defaultOpts?.unit),
      sku: !!(ld?.opts?.sku ?? cfg.defaultOpts?.sku),
      note: !!(ld?.opts?.note ?? cfg.defaultOpts?.note),
      disc: !!(ld?.opts?.disc ?? cfg.defaultOpts?.disc),
      tax: !!(ld?.opts?.tax ?? cfg.defaultOpts?.tax)
    };
    const customCols = Array.isArray(ld?.customCols) ? ld.customCols.map((c) => ({ ...c })) : [];

    const initNo = ld?.no || ho.no || peekNextNo(docKind);
    const initParty = ld?.party || ho.party || cfg.defaultParty || 'Acme Client Pvt Ltd';
    const initPartyAddr = ld?.partyAddr || ho.partyAddr || cfg.defaultPartyAddr || '18 Park Street, Mumbai 400001';
    const initCur = ld?.cur || ho.cur || cfg.defaultCur || 'INR';
    const initDue = ld?.due || ho.due || new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);
    const initRef = ld?.ref || ho.ref || cfg.defaultRef || '';
    const initNote = ld?.note || ho.note || cfg.defaultNote || '';
    const initTpl = ld?.tpl || cfg.defaultTpl || 'classic';
    const initStamp = ld?.stamp || cfg.defaultStamp || 'NONE';
    const initPay = ld?.pay || cfg.defaultPay || `UPI: ${getUpiId()}`;
    const initDisc = ld?.disc ?? ho.disc ?? cfg.defaultDisc ?? 0;
    const initTax = ld?.tax ?? ho.tax ?? cfg.defaultTax ?? 18;
    const initTip = ld?.tip ?? 0;
    const initShowQr = ld?.showQr ?? !!cfg.defaultShowQr;
    const uidP = cfg.idPrefix || 'bd';

    el.innerHTML = `<div class="studio-card">
      <div id="${uidP}_brand"></div>
      <div class="toolbar" style="justify-content:space-between">
        <div class="toolbar">
          <button type="button" class="btn btn-sm btn-yellow" id="${uidP}_addTopBar">+ Line Item</button>
          <select class="select" id="${uidP}_cur" style="width:auto">${Object.keys(SYM).map((c) => `<option value="${c}"${c === initCur ? ' selected' : ''}>${c} (${SYM[c]})</option>`).join('')}</select>
          <select class="select" id="${uidP}_tpl" style="width:auto" title="Document template">
            <option value="classic"${initTpl==='classic'?' selected':''}>Classic Editorial</option>
            <option value="minimal"${initTpl==='minimal'?' selected':''}>Modern Minimal</option>
            <option value="gst"${initTpl==='gst'?' selected':''}>GST Grid</option>
            ${cfg.allowThermal ? `<option value="thermal"${initTpl==='thermal'?' selected':''}>Thermal 80mm</option>` : ''}
          </select>
          ${cfg.stamps ? `<select class="select" id="${uidP}_stamp" style="width:auto">${cfg.stamps.map((s) => `<option value="${s}"${s===initStamp?' selected':''}>${s==='NONE'?'No Stamp':s}</option>`).join('')}</select>` : ''}
          ${cfg.modeSwitch ? `<select class="select" id="${uidP}_mode" style="width:auto">${cfg.modeSwitch.map((m) => `<option value="${m.value}"${m.value===docKind?' selected':''}>${m.label}</option>`).join('')}</select>` : ''}
        </div>
        <div class="toolbar">
          ${cfg.convertToInvoice ? `<button type="button" class="btn btn-sm btn-dark" id="${uidP}_convert">Convert to Invoice →</button>` : ''}
          <button type="button" class="btn btn-sm" id="${uidP}_save">Save Draft</button>
          <button type="button" class="btn btn-sm" id="${uidP}_nextNo" title="Auto-increment document number">Next #</button>
          <button type="button" class="btn btn-sm" onclick="window.print()">Print</button>
          <button type="button" class="btn btn-sm btn-accent" id="${uidP}_pdf">Download PDF</button>
        </div>
      </div>
      <div class="studio-grid-3">
        <div style="display:flex;flex-direction:column;gap:9px">
          <div class="toolbar" style="gap:6px">
            <select class="select" id="${uidP}_clientPick" style="flex:1;padding:5px 7px;font-size:12px"><option value="">Quick-pick saved client…</option></select>
            <button type="button" class="btn btn-sm" id="${uidP}_saveClient" title="Save current party to Client Directory">+ Client</button>
          </div>
          <div class="field-group"><label>${ctx.esc(cfg.partyLabel || 'Bill To / Client')}</label><input class="input" id="${uidP}_party" value="${ctx.esc(initParty)}"></div>
          <div class="field-group"><label>Address / GSTIN / Contact</label><input class="input" id="${uidP}_partyAddr" value="${ctx.esc(initPartyAddr)}"></div>
          <div class="studio-grid-2">
            <div class="field-group"><label>${ctx.esc(cfg.noLabel || 'Doc #')}</label><input class="input" id="${uidP}_no" value="${ctx.esc(initNo)}"></div>
            <div class="field-group"><label>${ctx.esc(cfg.dateLabel || 'Due / Valid Until')}</label><input type="date" class="input" id="${uidP}_due" value="${ctx.esc(initDue)}"></div>
          </div>
          ${cfg.refLabel ? `<div class="field-group"><label>${ctx.esc(cfg.refLabel)}</label><input class="input" id="${uidP}_ref" value="${ctx.esc(initRef)}" placeholder="${ctx.esc(cfg.refPlaceholder || '')}"></div>` : ''}
          ${cfg.payMethods ? `<div class="studio-grid-2">
            <div class="field-group"><label>Payment Method</label><select class="select" id="${uidP}_pay">${cfg.payMethods.map((m) => `<option${m===initPay?' selected':''}>${m}</option>`).join('')}</select></div>
            <div class="field-group"><label>Tip (optional)</label><input type="number" class="input" id="${uidP}_tip" value="${initTip}" min="0"></div>
          </div>` : `<div class="field-group"><label>Payment / Terms / Bank Note</label><input class="input" id="${uidP}_pay" value="${ctx.esc(initPay)}"></div>`}
          <div class="studio-grid-2">
            <div class="field-group"><label>Global Discount (%)</label><input type="number" class="input" id="${uidP}_disc" value="${initDisc}" min="0" max="90"></div>
            <div class="field-group"><label id="${uidP}_taxLbl">Global Tax / GST (%)</label><input type="number" class="input" id="${uidP}_tax" value="${initTax}" min="0" max="50"></div>
          </div>
          <div class="field-group"><label>UPI ID (for embedded QR)</label>
            <div class="toolbar" style="gap:6px">
              <input class="input" id="${uidP}_upi" value="${ctx.esc(getUpiId())}" style="flex:1;padding:5px 8px;font-size:12px">
              <label class="check-row small"><input type="checkbox" id="${uidP}_qrOn"${initShowQr ? ' checked' : ''}>Show QR</label>
            </div>
          </div>
          ${cfg.noteLabel ? `<div class="field-group"><label>${ctx.esc(cfg.noteLabel)}</label><textarea class="textarea" id="${uidP}_note" rows="2">${ctx.esc(initNote)}</textarea></div>` : ''}

          <details class="card" style="padding:10px 12px;background:var(--surface-2)">
            <summary style="cursor:pointer;font-weight:800;font-size:12.5px">Item Fields &amp; Custom Columns</summary>
            <div style="display:flex;flex-wrap:wrap;gap:8px 12px;margin-top:8px">
              <label class="check-row small"><input type="checkbox" id="${uidP}_optUnit"${opts.unit?' checked':''}>Unit</label>
              <label class="check-row small"><input type="checkbox" id="${uidP}_optSku"${opts.sku?' checked':''}>HSN / SKU</label>
              <label class="check-row small"><input type="checkbox" id="${uidP}_optNote"${opts.note?' checked':''}>Sub-note</label>
              <label class="check-row small"><input type="checkbox" id="${uidP}_optDisc"${opts.disc?' checked':''}>Item Disc %</label>
              <label class="check-row small"><input type="checkbox" id="${uidP}_optTax"${opts.tax?' checked':''}>Item Tax %</label>
            </div>
            <div class="toolbar" style="margin-top:8px;gap:6px">
              <input class="input" id="${uidP}_newCol" placeholder="Custom field (e.g. Warranty, Batch)" style="flex:1;padding:5px 8px;font-size:12px">
              <button type="button" class="btn btn-sm btn-dark" id="${uidP}_addCol">+ Add</button>
            </div>
            <div class="chip-row" id="${uidP}_colChips" style="margin-top:6px"></div>
          </details>

          <div class="toolbar" style="gap:6px">
            <select class="select" id="${uidP}_prodPick" style="flex:1;padding:5px 7px;font-size:12px"><option value="">+ Quick-add from Product Catalog…</option></select>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding-top:6px;border-top:1px solid var(--edge)">
            <strong style="font-size:13px" id="${uidP}_itemsTitle">Items / Products (${items.length})</strong>
            <button type="button" class="btn btn-sm btn-yellow" id="${uidP}_addTop">+ Add Item</button>
          </div>
          <div id="${uidP}_items" style="display:flex;flex-direction:column;gap:8px"></div>
          <button type="button" class="btn btn-yellow" id="${uidP}_addBottom" style="width:100%;justify-content:center;border-style:dashed">+ Add Another Item / Product</button>
        </div>
        <div id="${uidP}_prev" class="inv-paper" style="grid-column:span 2;overflow:hidden"></div>
      </div>
    </div>`;

    const $l = (id) => el.querySelector(`#${uidP}_${id}`);

    const fillPickers = () => {
      const cls = getClients();
      $l('clientPick').innerHTML = `<option value="">Quick-pick saved client…</option>` + cls.map((c) => `<option value="${c.id}">${ctx.esc(c.name)}</option>`).join('');
      const prods = getProducts();
      $l('prodPick').innerHTML = `<option value="">+ Quick-add from Product Catalog…</option>` + prods.map((p) => `<option value="${p.id}">${ctx.esc(p.desc)} (${(+p.rate || 0).toFixed(2)})</option>`).join('');
    };

    const docTitle = () => {
      if (cfg.modeSwitch) {
        const m = cfg.modeSwitch.find((x) => x.value === docKind);
        if (m) return m.title;
      }
      return cfg.title;
    };

    const lineCalc = (it) => {
      const base = (+it.qty || 0) * (+it.rate || 0);
      const lDisc = opts.disc ? base * ((+it.disc || 0) / 100) : 0;
      const net = base - lDisc;
      const lTax = opts.tax ? net * ((+it.tax || 0) / 100) : 0;
      return { base, lDisc, net, lTax };
    };
    const calc = () => {
      const lines = items.map(lineCalc);
      const sub = lines.reduce((s, x) => s + x.net, 0);
      const discPct = +$l('disc').value || 0;
      const disc = sub * (discPct / 100);
      const factor = sub > 0 ? (sub - disc) / sub : 1;
      const taxPct = +$l('tax').value || 0;
      const tax = opts.tax ? lines.reduce((s, x) => s + x.lTax, 0) * factor : (sub - disc) * (taxPct / 100);
      const tip = $l('tip') ? (+$l('tip').value || 0) : 0;
      return { lines, sub, discPct, disc, taxPct, tax, tip, total: sub - disc + tax + tip };
    };

    const getColumns = () => {
      const cols = [{ key: 'desc', label: 'Item', w: 2.7 }];
      if (opts.sku) cols.push({ key: 'sku', label: 'HSN/SKU', w: 0.95 });
      cols.push({ key: 'qty', label: 'Qty', w: 0.55 });
      if (opts.unit) cols.push({ key: 'unit', label: 'Unit', w: 0.6 });
      cols.push({ key: 'rate', label: 'Rate', w: 0.95 });
      if (opts.disc) cols.push({ key: 'disc', label: 'Disc%', w: 0.65 });
      if (opts.tax) cols.push({ key: 'tax', label: 'Tax%', w: 0.65 });
      customCols.forEach((c) => cols.push({ key: `c:${c.id}`, label: c.label, w: 0.95 }));
      cols.push({ key: 'amt', label: 'Amount', w: 1.05 });
      return cols;
    };

    const cellText = (it, ln, key, sym) => {
      if (key === 'desc') return it.desc;
      if (key === 'sku') return it.sku || '';
      if (key === 'qty') return String(it.qty);
      if (key === 'unit') return it.unit || '';
      if (key === 'rate') return `${sym}${(+it.rate || 0).toFixed(2)}`;
      if (key === 'disc') return `${(+it.disc || 0).toFixed(0)}%`;
      if (key === 'tax') return `${(+it.tax || 0).toFixed(0)}%`;
      if (key === 'amt') return `${sym}${ln.net.toFixed(2)}`;
      if (key.startsWith('c:')) return it.custom?.[key.slice(2)] || '';
      return '';
    };

    const drawColChips = () => {
      $l('colChips').innerHTML = customCols.map((c, i) => `<span class="badge-pill" style="display:inline-flex;align-items:center;gap:5px">${ctx.esc(c.label)}<button type="button" data-rm="${i}" style="border:0;background:none;color:inherit;cursor:pointer;font-weight:900;padding:0">×</button></span>`).join('');
      $l('colChips').querySelectorAll('[data-rm]').forEach((b) => b.onclick = () => {
        const [rm] = customCols.splice(+b.dataset.rm, 1);
        if (rm) items.forEach((it) => delete it.custom[rm.id]);
        drawColChips(); drawItems(); renderPrev();
      });
    };

    const renderPrev = () => {
      const cur = $l('cur').value, sym = SYM[cur] || '', tpl = $l('tpl').value;
      const c = calc(), col = brand.accent || '#3554f5';
      const cols = getColumns();
      const prevEl = $l('prev');
      prevEl.className = `inv-paper${tpl !== 'classic' ? ` doc-tpl-${tpl}` : ''}`;
      const docNo = $l('no').value, due = $l('due').value;
      const refVal = $l('ref')?.value || '', noteVal = $l('note')?.value || '';
      const upiId = $l('upi').value.trim(), showQr = $l('qrOn').checked && upiId;
      const qrPayload = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(brand.company)}&am=${encodeURIComponent(c.total.toFixed(2))}&cu=INR&tn=${encodeURIComponent(docNo)}`;
      const qrUrl = showQr ? makeQrPngDataUrl(qrPayload, tpl === 'thermal' ? '#111111' : col, '#ffffff', 160) : '';
      const st = $l('stamp')?.value || 'NONE';

      const subLine = `${docNo}${due ? ` · ${cfg.dateShort || 'Due'}: ${due}` : ''}`;
      prevEl.innerHTML = `
        ${B.renderHeaderHtml(brand, docTitle(), subLine, ctx.esc)}
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;background:${tpl==='thermal'?'transparent':'#f8fafc'};padding:${tpl==='thermal'?'4px 0':'9px 12px'};border-radius:8px;border:${tpl==='thermal'?'none':'1px solid #e4e4e7'};flex-wrap:wrap">
          <div><div class="small" style="color:#64748b;font-weight:700">${ctx.esc(cfg.partyHead || 'BILL TO')}</div><strong>${ctx.esc($l('party').value)}</strong><div class="small" style="color:#52525b">${ctx.esc($l('partyAddr').value)}</div></div>
          ${refVal ? `<div style="text-align:right"><div class="small" style="color:#64748b;font-weight:700">${ctx.esc(cfg.refShort || 'REF')}</div><strong>${ctx.esc(refVal)}</strong></div>` : ''}
        </div>
        <div style="overflow-x:auto">
          <table style="width:100%;border-collapse:collapse;font-size:${tpl==='thermal'?'10.5px':'11.5px'}">
            <thead><tr style="border-bottom:2px solid ${col};background:${tpl==='thermal'?'transparent':`${col}12`}">${cols.map((x) => `<th style="text-align:${x.key==='amt'||x.key==='rate'?'right':x.key==='qty'?'center':'left'};padding:5px">${ctx.esc(x.label)}</th>`).join('')}</tr></thead>
            <tbody>${items.map((it, i) => `<tr style="border-bottom:1px solid #e4e4e7">${cols.map((x) => {
              const al = x.key === 'amt' || x.key === 'rate' ? 'right' : x.key === 'qty' ? 'center' : 'left';
              if (x.key === 'desc') return `<td style="padding:5px;text-align:${al}"><strong>${ctx.esc(it.desc)}</strong>${opts.note && it.note ? `<div style="font-size:10px;color:#64748b">${ctx.esc(it.note)}</div>` : ''}</td>`;
              return `<td style="padding:5px;text-align:${al};font-weight:${x.key==='amt'?'700':'400'}">${ctx.esc(cellText(it, c.lines[i], x.key, sym))}</td>`;
            }).join('')}</tr>`).join('')}</tbody>
          </table>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:14px;flex-wrap:wrap">
          <div style="display:flex;flex-direction:column;align-items:flex-start;gap:8px">
            ${st !== 'NONE' ? `<div class="inv-stamp" style="position:static;display:inline-block;padding:3px 11px;font-size:12px;margin:2px">${ctx.esc(st)}</div>` : ''}
            ${qrUrl ? `<div class="doc-upi-box"><img src="${qrUrl}" alt="UPI QR"><div style="font-size:10px;line-height:1.35"><strong>Scan to Pay (UPI)</strong><br>${ctx.esc(upiId)}<br><span style="color:#64748b">${sym}${c.total.toFixed(2)}</span></div></div>` : ''}
          </div>
          <div style="text-align:right;line-height:1.6">
            Subtotal: ${sym}${c.sub.toFixed(2)}<br>
            ${c.disc > 0 ? `Discount (${c.discPct}%): -${sym}${c.disc.toFixed(2)}<br>` : ''}
            ${opts.tax ? 'Total Line Tax' : `Tax/GST (${c.taxPct}%)`}: ${sym}${c.tax.toFixed(2)}<br>
            ${c.tip > 0 ? `Tip: ${sym}${c.tip.toFixed(2)}<br>` : ''}
            <strong style="font-size:${tpl==='thermal'?'13px':'16px'};color:${tpl==='thermal'?'#111':col}">${ctx.esc(cfg.totalLabel || 'TOTAL')}: ${sym}${c.total.toFixed(2)}</strong>
          </div>
        </div>
        ${cfg.showWords ? `<div class="small" style="color:#555;border-top:1px dashed #ccc;padding-top:6px"><em>Amount in words:</em> ${numToWords(c.total)} Only</div>` : ''}
        ${noteVal ? `<div class="small" style="color:#3f3f46;background:#f8fafc;padding:7px 10px;border-radius:6px;border-left:3px solid ${col}"><strong>Notes / Terms:</strong> ${ctx.esc(noteVal)}</div>` : ''}
        ${B.renderFooterHtml(brand, $l('pay').value ? `Payment: ${ctx.esc($l('pay').value)}` : '', ctx.esc)}`;
    };

    const drawItems = () => {
      $l('tax').disabled = opts.tax;
      $l('taxLbl').textContent = opts.tax ? 'Tax (per-item)' : 'Global Tax / GST (%)';
      $l('itemsTitle').textContent = `Items / Products (${items.length})`;
      $l('items').innerHTML = items.map((it, i) => `
        <div class="card" style="padding:9px;display:flex;flex-direction:column;gap:6px;background:var(--field)">
          <div style="display:flex;gap:5px;align-items:center">
            <span class="mono small muted" style="min-width:18px;font-weight:700">#${i + 1}</span>
            <input class="input" data-i="${i}" data-f="desc" value="${ctx.esc(it.desc)}" placeholder="Product / service name" style="flex:1;padding:5px 7px;font-size:12.5px;font-weight:600">
            <button type="button" class="btn btn-sm" data-dup="${i}" title="Duplicate" style="padding:4px 7px">⧉</button>
            <button type="button" class="btn btn-sm btn-danger" data-x="${i}" title="Remove" style="padding:4px 8px">×</button>
          </div>
          ${opts.note ? `<input class="input" data-i="${i}" data-f="note" value="${ctx.esc(it.note)}" placeholder="Sub-note / item details" style="padding:4px 6px;font-size:11.5px">` : ''}
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(68px,1fr));gap:5px">
            <label class="small" style="display:flex;flex-direction:column;gap:2px"><span class="muted" style="font-size:10px">Qty</span><input type="number" class="input" data-i="${i}" data-f="qty" value="${it.qty}" style="padding:4px 6px;font-size:12px"></label>
            <label class="small" style="display:flex;flex-direction:column;gap:2px"><span class="muted" style="font-size:10px">Rate</span><input type="number" class="input" data-i="${i}" data-f="rate" value="${it.rate}" style="padding:4px 6px;font-size:12px"></label>
            ${opts.unit ? `<label class="small" style="display:flex;flex-direction:column;gap:2px"><span class="muted" style="font-size:10px">Unit</span><input class="input" data-i="${i}" data-f="unit" value="${ctx.esc(it.unit)}" style="padding:4px 6px;font-size:12px"></label>` : ''}
            ${opts.sku ? `<label class="small" style="display:flex;flex-direction:column;gap:2px"><span class="muted" style="font-size:10px">HSN/SKU</span><input class="input" data-i="${i}" data-f="sku" value="${ctx.esc(it.sku)}" style="padding:4px 6px;font-size:12px"></label>` : ''}
            ${opts.disc ? `<label class="small" style="display:flex;flex-direction:column;gap:2px"><span class="muted" style="font-size:10px">Disc%</span><input type="number" class="input" data-i="${i}" data-f="disc" value="${it.disc}" style="padding:4px 6px;font-size:12px"></label>` : ''}
            ${opts.tax ? `<label class="small" style="display:flex;flex-direction:column;gap:2px"><span class="muted" style="font-size:10px">Tax%</span><input type="number" class="input" data-i="${i}" data-f="tax" value="${it.tax}" style="padding:4px 6px;font-size:12px"></label>` : ''}
            ${customCols.map((c) => `<label class="small" style="display:flex;flex-direction:column;gap:2px"><span class="muted" style="font-size:10px">${ctx.esc(c.label)}</span><input class="input" data-i="${i}" data-cf="${c.id}" value="${ctx.esc(it.custom?.[c.id] || '')}" style="padding:4px 6px;font-size:12px"></label>`).join('')}
          </div>
        </div>`).join('');
      $l('items').querySelectorAll('input').forEach((inp) => inp.oninput = () => {
        const idx = +inp.dataset.i;
        if (inp.dataset.cf) { items[idx].custom[inp.dataset.cf] = inp.value; }
        else {
          const f = inp.dataset.f;
          items[idx][f] = ['qty','rate','disc','tax'].includes(f) ? (+inp.value || 0) : inp.value;
        }
        renderPrev();
      });
      $l('items').querySelectorAll('[data-dup]').forEach((b) => b.onclick = () => {
        const i = +b.dataset.dup; items.splice(i + 1, 0, { ...items[i], custom: { ...items[i].custom } }); drawItems(); renderPrev();
      });
      $l('items').querySelectorAll('[data-x]').forEach((b) => b.onclick = () => {
        if (items.length <= 1) return ctx.toast('Keep at least 1 item');
        items.splice(+b.dataset.x, 1); drawItems(); renderPrev();
      });
    };

    const addItem = (preset = null) => {
      items.push(preset ? { desc: preset.desc, note: preset.note || '', unit: preset.unit || 'pcs', sku: preset.sku || '', qty: 1, rate: +preset.rate || 0, disc: 0, tax: preset.tax ?? 18, custom: {} } : { desc: '', note: '', unit: 'pcs', sku: '', qty: 1, rate: 0, disc: 0, tax: +$l('tax').value || 18, custom: {} });
      drawItems(); renderPrev();
      const inps = $l('items').querySelectorAll('[data-f="desc"]');
      const last = inps[inps.length - 1]; if (last && !preset) { last.focus(); last.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    };

    const gatherDraft = () => {
      const cur = $l('cur').value, c = calc();
      return {
        id: draftId, kind: docKind, no: $l('no').value, party: $l('party').value, partyAddr: $l('partyAddr').value,
        cur, due: $l('due').value, ref: $l('ref')?.value || '', pay: $l('pay').value,
        disc: +$l('disc').value || 0, tax: +$l('tax').value || 0, tip: $l('tip') ? (+$l('tip').value || 0) : 0,
        note: $l('note')?.value || '', tpl: $l('tpl').value, stamp: $l('stamp')?.value || 'NONE',
        showQr: $l('qrOn').checked, opts: { ...opts }, customCols: customCols.map((x) => ({ ...x })),
        items: items.map((it) => ({ ...it, custom: { ...it.custom } })),
        totalLabel: `${SYM[cur] || ''}${c.total.toFixed(2)}`
      };
    };

    const exportPdf = async () => {
      try {
        const { PDFDocument, rgb } = window.PDFLib;
        const d = await PDFDocument.create();
        const cur = $l('cur').value, ps = PSYM[cur] || `${cur} `, c = calc();
        const cols = getColumns();
        const totalW = cols.reduce((s, x) => s + x.w, 0);
        const tableX = 32, tableW = 531, pad = 4;
        let cx = tableX;
        const layout = cols.map((x) => { const width = (x.w / totalW) * tableW; const o = { ...x, x: cx, width }; cx += width; return o; });
        const docNo = $l('no').value, due = $l('due').value, title = docTitle();
        const refVal = $l('ref')?.value || '';
        const upiId = $l('upi').value.trim(), showQr = $l('qrOn').checked && upiId;
        const qrImgBytes = showQr ? await dataUrlToPngBytes(makeQrPngDataUrl(`upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(brand.company)}&am=${encodeURIComponent(c.total.toFixed(2))}&cu=INR&tn=${encodeURIComponent(docNo)}`, '#171717', '#ffffff', 180)) : null;
        const qrImg = qrImgBytes ? await d.embedPng(qrImgBytes) : null;

        const allPages = [];
        let p = d.addPage([595, 842]); allPages.push(p);
        let { contentTopY, f, b, accent } = await B.drawPdfBranding(d, p, brand, title, `${docNo}${due ? ` | ${cfg.dateShort || 'Due'}: ${due}` : ''}`);
        let y = contentTopY;

        const drawHead = () => {
          p.drawRectangle({ x: tableX, y: y - 6, width: tableW, height: 22, color: accent, opacity: 0.12 });
          layout.forEach((x) => p.drawText(B.pdfSafe(x.label).slice(0, Math.max(4, Math.floor((x.width - pad * 2) / 5.2))), { x: x.x + pad, y, size: 8.5, font: b }));
          y -= 24;
        };
        const addPage = async (withHead = true) => {
          p = d.addPage([595, 842]); allPages.push(p);
          const m = await B.drawPdfBranding(d, p, brand, title, `${docNo} (cont.)`);
          y = m.contentTopY; if (withHead) drawHead();
        };

        p.drawText(B.pdfSafe(`${cfg.partyHead || 'BILL TO'}: ${$l('party').value}`), { x: 36, y, size: 11, font: b });
        if ($l('partyAddr').value) p.drawText(B.pdfSafe($l('partyAddr').value).slice(0, 68), { x: 36, y: y - 14, size: 8.5, font: f, color: rgb(0.35, 0.35, 0.38) });
        const st = $l('stamp')?.value || 'NONE';
        if (st !== 'NONE') p.drawText(`STATUS: ${st}`, { x: 455, y, size: 10, font: b, color: st === 'PAID' || st === 'APPROVED' ? rgb(0.07, 0.5, 0.29) : rgb(0.72, 0.11, 0.11) });
        if (refVal) p.drawText(B.pdfSafe(`${cfg.refShort || 'REF'}: ${refVal}`).slice(0, 32), { x: 410, y: y - 14, size: 8.5, font: b, color: rgb(0.25, 0.25, 0.3) });
        y -= 42;
        drawHead();

        for (let i = 0; i < items.length; i++) {
          const it = items[i], rowH = (opts.note && it.note) ? 30 : 19;
          if (y - rowH < 96) await addPage(true);
          layout.forEach((x) => {
            const raw = cellText(it, c.lines[i], x.key, ps);
            const maxChars = Math.max(4, Math.floor((x.width - pad * 2) / 4.7));
            p.drawText(B.pdfSafe(raw).slice(0, maxChars), { x: x.x + pad, y, size: 8.5, font: x.key === 'amt' || x.key === 'desc' ? b : f });
          });
          if (opts.note && it.note) {
            y -= 11;
            p.drawText(B.pdfSafe(it.note).slice(0, 62), { x: layout[0].x + pad, y, size: 7.5, font: f, color: rgb(0.4, 0.42, 0.46) });
          }
          y -= 19;
          p.drawLine({ start: { x: tableX, y: y + 8 }, end: { x: tableX + tableW, y: y + 8 }, thickness: 0.4, color: rgb(0.88, 0.88, 0.9) });
        }

        const needH = qrImg ? 116 : 92;
        if (y - needH < 92) await addPage(false);
        y -= 10;
        if (qrImg) {
          p.drawImage(qrImg, { x: 36, y: y - 62, width: 62, height: 62 });
          p.drawText(B.pdfSafe(`Scan to pay UPI`), { x: 106, y: y - 18, size: 8.5, font: b });
          p.drawText(B.pdfSafe(upiId).slice(0, 32), { x: 106, y: y - 30, size: 8, font: f, color: rgb(0.35, 0.35, 0.38) });
          p.drawText(B.pdfSafe(`${ps}${c.total.toFixed(2)}`), { x: 106, y: y - 42, size: 8, font: b });
        }
        const onAcc = isDark(brand.accent || '#3554f5') ? rgb(1, 1, 1) : rgb(0.1, 0.1, 0.1);
        p.drawText(`Subtotal: ${ps}${c.sub.toFixed(2)}`, { x: 382, y, size: 9.5, font: f });
        if (c.disc > 0) { y -= 14; p.drawText(`Discount (${c.discPct}%): -${ps}${c.disc.toFixed(2)}`, { x: 382, y, size: 9.5, font: f }); }
        y -= 14; p.drawText(`${opts.tax ? 'Total Line Tax' : `Tax/GST (${c.taxPct}%)`}: ${ps}${c.tax.toFixed(2)}`, { x: 382, y, size: 9.5, font: f });
        if (c.tip > 0) { y -= 14; p.drawText(`Tip: ${ps}${c.tip.toFixed(2)}`, { x: 382, y, size: 9.5, font: f }); }
        y -= 28;
        p.drawRectangle({ x: 372, y: y - 8, width: 191, height: 26, color: accent });
        p.drawText(B.pdfSafe(`${cfg.totalLabel || 'TOTAL'}: ${ps}${c.total.toFixed(2)}`), { x: 382, y, size: 10.5, font: b, color: onAcc });
        if (cfg.showWords) p.drawText(B.pdfSafe(`In words: ${numToWords(c.total)} Only`).slice(0, 56), { x: 36, y: Math.max(82, y - 16), size: 8, font: f, color: rgb(0.3, 0.3, 0.34) });
        else if ($l('pay').value) p.drawText(B.pdfSafe(`Payment: ${$l('pay').value}`).slice(0, 74), { x: 36, y: 80, size: 8.5, font: f, color: rgb(0.3, 0.3, 0.34) });
        if ($l('note')?.value) p.drawText(B.pdfSafe(`Note: ${$l('note').value}`).slice(0, 82), { x: 36, y: 74, size: 7.5, font: f, color: rgb(0.35, 0.35, 0.4) });
        if (allPages.length > 1) allPages.forEach((pg, pi) => pg.drawText(`Page ${pi + 1} of ${allPages.length}`, { x: 500, y: 74, size: 7.5, font: f, color: rgb(0.45, 0.45, 0.5) }));
        ctx.downloadBlob(new Blob([await d.save()], { type: 'application/pdf' }), `${docNo || docKind}.pdf`.toLowerCase().replace(/\s+/g, '-'));
      } catch (e) { ctx.toast('PDF export failed: ' + e.message); }
    };

    B.mountBrandControls($l('brand'), brand, renderPrev, ctx, false);
    fillPickers();
    $l('clientPick').onchange = () => {
      const c = getClients().find((x) => x.id === $l('clientPick').value);
      if (c) { $l('party').value = c.name; $l('partyAddr').value = [c.address, c.gstin].filter(Boolean).join(' · '); renderPrev(); }
    };
    $l('saveClient').onclick = () => {
      const name = $l('party').value.trim(); if (!name) return ctx.toast('Enter client name first');
      saveClients([{ id: uid('cl'), name, address: $l('partyAddr').value.trim(), gstin: '', contact: '' }, ...getClients().filter((x) => x.name !== name)]);
      fillPickers(); ctx.toast(`Saved "${name}" to Clients`);
    };
    $l('prodPick').onchange = () => {
      const p = getProducts().find((x) => x.id === $l('prodPick').value);
      if (p) { addItem(p); $l('prodPick').value = ''; ctx.toast(`Added "${p.desc}"`); }
    };
    $l('addTopBar').onclick = () => addItem();
    $l('addTop').onclick = () => addItem();
    $l('addBottom').onclick = () => addItem();
    $l('nextNo').onclick = () => { $l('no').value = bumpDocNo(docKind); renderPrev(); ctx.toast(`Assigned ${$l('no').value}`); };
    $l('save').onclick = () => { const saved = saveDraft(gatherDraft()); draftId = saved.id; ctx.toast(`Saved draft ${saved.no} to Business Hub`); };
    if ($l('convert')) {
      $l('convert').onclick = () => {
        const d = gatherDraft();
        ctx.sendTo('invoice-generator', { ...d, kind: 'invoice', id: undefined, no: peekNextNo('invoice'), stamp: 'DUE' }, `Converted ${d.no} → Invoice!`);
      };
    }
    if ($l('mode')) $l('mode').onchange = () => { docKind = $l('mode').value; $l('no').value = peekNextNo(docKind); renderPrev(); };
    $l('addCol').onclick = () => {
      const lbl = $l('newCol').value.trim(); if (!lbl) return;
      if (customCols.length >= 4) return ctx.toast('Up to 4 custom columns');
      customCols.push({ id: `col_${Date.now().toString(36)}`, label: lbl });
      $l('newCol').value = ''; drawColChips(); drawItems(); renderPrev();
    };
    [['optUnit','unit'],['optSku','sku'],['optNote','note'],['optDisc','disc'],['optTax','tax']].forEach(([id, k]) => {
      $l(id).onchange = (e) => { opts[k] = e.target.checked; drawItems(); renderPrev(); };
    });
    $l('upi').oninput = () => { setUpiId($l('upi').value); renderPrev(); };
    ['cur','tpl','stamp','party','partyAddr','no','due','ref','pay','disc','tax','tip','qrOn','note'].forEach((id) => {
      const node = $l(id); if (node) node.oninput = renderPrev;
    });
    $l('pdf').onclick = exportPdf;

    drawColChips(); drawItems(); renderPrev();
  }

  // ==================== UPGRADE EXISTING BUSINESS DOC STUDIOS ====================
  T['invoice-generator'] = (el, ctx) => mountBizDocStudio(el, ctx, {
    idPrefix: 'iv2', kind: 'invoice', title: 'INVOICE', noLabel: 'Invoice #',
    partyLabel: 'Bill To (Client)', partyHead: 'BILL TO', dateLabel: 'Due Date', dateShort: 'Due',
    totalLabel: 'TOTAL', defaultCur: 'USD', defaultTax: 18, defaultStamp: 'PAID',
    stamps: ['NONE', 'PAID', 'DUE', 'DRAFT'], defaultShowQr: true, showWords: true,
    defaultItems: [
      { desc: 'UI Design & Frontend Build', note: 'Responsive landing page & component kit', unit: 'pkg', sku: '998314', qty: 1, rate: 1200, disc: 0, tax: 18 },
      { desc: 'Local Performance Audit', note: 'Core Web Vitals & bundle cleanup', unit: 'hrs', sku: '998313', qty: 2, rate: 250, disc: 0, tax: 18 }
    ]
  });

  T['receipt-generator'] = (el, ctx) => mountBizDocStudio(el, ctx, {
    idPrefix: 'rc2', kind: 'receipt', title: 'RECEIPT', noLabel: 'Receipt #',
    partyLabel: 'Received From', partyHead: 'RECEIVED FROM', dateLabel: 'Date', dateShort: 'Date',
    totalLabel: 'TOTAL PAID', defaultCur: 'INR', defaultTax: 5, defaultStamp: 'PAID',
    stamps: ['PAID', 'NONE'], payMethods: ['UPI', 'Card', 'Cash', 'Bank Transfer'],
    allowThermal: true, defaultShowQr: true, defaultItems: [
      { desc: 'Filter Coffee', unit: 'cup', qty: 2, rate: 180, tax: 5 },
      { desc: 'Sourdough Toast', unit: 'pcs', qty: 1, rate: 240, tax: 5 }
    ]
  });

  T['bill-generator'] = (el, ctx) => mountBizDocStudio(el, ctx, {
    idPrefix: 'bl2', kind: 'bill', title: 'CASH MEMO', noLabel: 'Bill / Memo #',
    partyLabel: 'Customer', partyHead: 'BILL TO', dateLabel: 'Date', dateShort: 'Date',
    totalLabel: 'GRAND TOTAL', defaultCur: 'INR', defaultDisc: 5, defaultTax: 18,
    allowThermal: true, showWords: true, defaultShowQr: true, defaultItems: [
      { desc: 'Wireless Mouse', unit: 'pcs', sku: '847160', qty: 2, rate: 650, tax: 18 },
      { desc: 'USB-C Hub', unit: 'pcs', sku: '847180', qty: 1, rate: 1200, tax: 18 }
    ]
  });

  // ==================== NEW 1: ESTIMATE / QUOTATION ====================
  T['quote-generator'] = (el, ctx) => mountBizDocStudio(el, ctx, {
    idPrefix: 'qt1', kind: 'quote', title: 'QUOTATION', noLabel: 'Quote #',
    partyLabel: 'Prepared For (Client)', partyHead: 'PREPARED FOR', dateLabel: 'Valid Until', dateShort: 'Valid',
    totalLabel: 'ESTIMATE TOTAL', defaultCur: 'INR', defaultTax: 18, defaultStamp: 'DRAFT',
    stamps: ['NONE', 'DRAFT', 'SENT', 'APPROVED'], convertToInvoice: true, showWords: true,
    noteLabel: 'Scope & Validity Terms', defaultNote: 'This quotation is valid for 14 days. 50% advance upon approval.',
    defaultItems: [
      { desc: 'Web App Design & Architecture', note: 'Wireframes, UI kit & prototype', unit: 'pkg', sku: '998314', qty: 1, rate: 45000, tax: 18 },
      { desc: 'Launch Support & Handover', note: '2 weeks post-launch warranty', unit: 'pkg', sku: '998313', qty: 1, rate: 12000, tax: 18 }
    ]
  });

  // ==================== NEW 2: PURCHASE ORDER (PO) ====================
  T['po-generator'] = (el, ctx) => mountBizDocStudio(el, ctx, {
    idPrefix: 'po1', kind: 'po', title: 'PURCHASE ORDER', noLabel: 'PO #',
    partyLabel: 'Vendor / Supplier', partyHead: 'VENDOR', dateLabel: 'Expected Delivery', dateShort: 'Delivery',
    refLabel: 'Ship To Address / Warehouse', refPlaceholder: '42 MG Road, Bengaluru', refShort: 'SHIP TO',
    totalLabel: 'PO TOTAL', defaultCur: 'INR', defaultTax: 18, defaultStamp: 'ISSUED',
    stamps: ['NONE', 'ISSUED', 'APPROVED', 'DRAFT'], defaultRef: '42 MG Road, Indiranagar, Bengaluru',
    noteLabel: 'Shipping & Payment Terms', defaultNote: 'Net 30 from invoice receipt. Please quote PO # on all shipments.',
    defaultItems: [
      { desc: 'Kraft Packaging Boxes (M)', sku: '481910', unit: 'box', qty: 100, rate: 38, tax: 12 },
      { desc: 'Thermal Shipping Labels (4×6)', sku: '482110', unit: 'roll', qty: 10, rate: 260, tax: 18 }
    ]
  });

  // ==================== NEW 3: CREDIT & DEBIT NOTE ====================
  T['credit-note-generator'] = (el, ctx) => mountBizDocStudio(el, ctx, {
    idPrefix: 'cn1', kind: 'credit', title: 'CREDIT NOTE', noLabel: 'Note #',
    partyLabel: 'Client / Account', partyHead: 'ISSUED TO', dateLabel: 'Issue Date', dateShort: 'Date',
    refLabel: 'Original Invoice #', refPlaceholder: 'INV-2026-042', refShort: 'AGAINST INV',
    defaultRef: 'INV-2026-042', totalLabel: 'ADJUSTMENT TOTAL', defaultCur: 'INR', defaultTax: 18,
    modeSwitch: [{ value: 'credit', label: 'Credit Note', title: 'CREDIT NOTE' }, { value: 'debit', label: 'Debit Note', title: 'DEBIT NOTE' }],
    noteLabel: 'Reason for Adjustment', defaultNote: 'Partial return of damaged goods / billing adjustment against referenced invoice.',
    showWords: true, defaultItems: [
      { desc: 'Returned: USB-C Hub (Batch B2)', sku: '847180', unit: 'pcs', qty: 1, rate: 1200, tax: 18 }
    ]
  });

  // ==================== NEW 4: GST / VAT & TAX CALCULATOR ====================
  T['gst-calculator'] = (box, ctx) => {
    box.innerHTML = `<div class="studio-card">
      <div class="studio-grid-2">
        <div style="display:flex;flex-direction:column;gap:10px">
          <div class="field-group"><label>Amount</label><input type="number" class="input" id="gsAmt" value="10000" min="0" step="0.01"></div>
          <div class="studio-grid-2">
            <div class="field-group"><label>Tax Mode</label><select class="select" id="gsMode"><option value="excl">Exclusive (Add Tax)</option><option value="incl">Inclusive (Reverse Extract)</option></select></div>
            <div class="field-group"><label>Supply Type</label><select class="select" id="gsType"><option value="intra">Intra-State (CGST + SGST)</option><option value="inter">Inter-State (IGST)</option><option value="vat">Global VAT / Sales Tax</option></select></div>
          </div>
          <div class="field-group"><label>Tax Rate (%)</label>
            <div class="toolbar" style="gap:6px">
              ${[0, 5, 12, 18, 28].map((r) => `<button type="button" class="btn btn-sm${r===18?' btn-yellow':''}" data-slab="${r}">${r}%</button>`).join('')}
              <input type="number" class="input" id="gsRate" value="18" min="0" max="100" step="0.1" style="width:84px">
            </div>
          </div>
          <div class="toolbar">
            <select class="select" id="gsCur" style="width:auto"><option value="INR">INR (₹)</option><option value="USD">USD ($)</option><option value="EUR">EUR (€)</option><option value="GBP">GBP (£)</option></select>
            <button type="button" class="btn btn-sm" id="gsCopy">Copy Summary</button>
          </div>
        </div>
        <div class="card" id="gsOut" style="padding:16px;background:var(--surface-2);display:flex;flex-direction:column;gap:10px"></div>
      </div>
    </div>`;
    let lastText = '';
    const render = () => {
      const amt = +box.querySelector('#gsAmt').value || 0;
      const rate = +box.querySelector('#gsRate').value || 0;
      const mode = box.querySelector('#gsMode').value;
      const tp = box.querySelector('#gsType').value;
      const sym = SYM[box.querySelector('#gsCur').value] || '₹';
      const base = mode === 'incl' ? amt / (1 + rate / 100) : amt;
      const total = mode === 'incl' ? amt : amt * (1 + rate / 100);
      const tax = total - base;
      const splitHtml = tp === 'intra'
        ? `<div class="ws-row"><span>CGST (${(rate / 2).toFixed(2)}%)</span><strong>${sym}${(tax / 2).toFixed(2)}</strong></div><div class="ws-row"><span>SGST (${(rate / 2).toFixed(2)}%)</span><strong>${sym}${(tax / 2).toFixed(2)}</strong></div>`
        : tp === 'inter'
          ? `<div class="ws-row"><span>IGST (${rate}%)</span><strong>${sym}${tax.toFixed(2)}</strong></div>`
          : `<div class="ws-row"><span>VAT / Sales Tax (${rate}%)</span><strong>${sym}${tax.toFixed(2)}</strong></div>`;
      const pctBase = total > 0 ? (base / total) * 100 : 100;
      box.querySelector('#gsOut').innerHTML = `
        <div class="ws-list">
          <div class="ws-row"><span>Taxable Base Amount</span><strong>${sym}${base.toFixed(2)}</strong></div>
          ${splitHtml}
          <div class="ws-row"><span>Total Tax</span><strong>${sym}${tax.toFixed(2)}</strong></div>
          <div class="ws-row" style="background:var(--yellow);border-radius:8px;padding:8px 10px"><strong>Final Gross Total</strong><strong style="font-size:18px">${sym}${total.toFixed(2)}</strong></div>
        </div>
        <div style="height:14px;border-radius:999px;overflow:hidden;background:var(--coral);display:flex">
          <div style="width:${pctBase.toFixed(1)}%;background:var(--mint)"></div>
        </div>
        <div class="small muted" style="display:flex;justify-content:space-between"><span>Base ${pctBase.toFixed(1)}%</span><span>Tax ${(100 - pctBase).toFixed(1)}%</span></div>
        <div class="small muted"><em>In words:</em> ${numToWords(total)} Only</div>`;
      lastText = `Base: ${sym}${base.toFixed(2)} | Tax (${rate}%): ${sym}${tax.toFixed(2)} | Total: ${sym}${total.toFixed(2)}`;
    };
    box.querySelectorAll('[data-slab]').forEach((b) => b.onclick = () => {
      box.querySelector('#gsRate').value = b.dataset.slab;
      box.querySelectorAll('[data-slab]').forEach((x) => x.classList.toggle('btn-yellow', x === b));
      render();
    });
    ['gsAmt','gsMode','gsType','gsRate','gsCur'].forEach((id) => box.querySelector(`#${id}`).oninput = render);
    box.querySelector('#gsCopy').onclick = () => { navigator.clipboard?.writeText(lastText).catch(()=>{}); ctx.toast('Copied tax summary'); };
    render();
  };

  // ==================== NEW 5: SALARY / CTC & PAYSLIP GENERATOR ====================
  T['payslip-generator'] = (box, ctx) => {
    const B = window.PK_BRAND, brand = B.loadBrand();
    box.innerHTML = `<div class="studio-card">
      <div id="psBrand"></div>
      <div class="toolbar" style="justify-content:space-between">
        <span class="badge-pill badge-yellow">Monthly Payslip + Annual CTC</span>
        <div class="toolbar">
          <button type="button" class="btn btn-sm" onclick="window.print()">Print</button>
          <button type="button" class="btn btn-sm btn-accent" id="psPdf">Download Payslip PDF</button>
        </div>
      </div>
      <div class="studio-grid-2">
        <div style="display:flex;flex-direction:column;gap:8px">
          <div class="studio-grid-2">
            <div class="field-group"><label>Employee Name</label><input class="input" id="psName" value="Priya Nair"></div>
            <div class="field-group"><label>Employee ID</label><input class="input" id="psEmpId" value="EMP-1042"></div>
            <div class="field-group"><label>Designation</label><input class="input" id="psRole" value="Senior Product Engineer"></div>
            <div class="field-group"><label>Pay Period</label><input type="month" class="input" id="psMonth" value="2026-12"></div>
          </div>
          <div class="studio-grid-2">
            <div class="field-group"><label>Basic Pay (₹/mo)</label><input type="number" class="input" id="psBasic" value="50000"></div>
            <div class="field-group"><label>HRA (₹/mo)</label><input type="number" class="input" id="psHra" value="20000"></div>
            <div class="field-group"><label>Special Allowance (₹/mo)</label><input type="number" class="input" id="psSpec" value="22000"></div>
            <div class="field-group"><label>Bonus / Variable (₹/mo)</label><input type="number" class="input" id="psBonus" value="5000"></div>
            <div class="field-group"><label>Employee PF (₹/mo)</label><input type="number" class="input" id="psPf" value="1800"></div>
            <div class="field-group"><label>Professional Tax (₹/mo)</label><input type="number" class="input" id="psPt" value="200"></div>
            <div class="field-group"><label>TDS / Income Tax (₹/mo)</label><input type="number" class="input" id="psTds" value="4500"></div>
            <div class="field-group"><label>Paid Days / Total</label><input class="input" id="psDays" value="31 / 31"></div>
          </div>
        </div>
        <div class="inv-paper" id="psPrev" style="overflow:hidden"></div>
      </div>
    </div>`;
    const calc = () => {
      const basic = +box.querySelector('#psBasic').value || 0;
      const hra = +box.querySelector('#psHra').value || 0;
      const spec = +box.querySelector('#psSpec').value || 0;
      const bonus = +box.querySelector('#psBonus').value || 0;
      const pf = +box.querySelector('#psPf').value || 0;
      const pt = +box.querySelector('#psPt').value || 0;
      const tds = +box.querySelector('#psTds').value || 0;
      const gross = basic + hra + spec + bonus;
      const ded = pf + pt + tds;
      const net = gross - ded;
      return { basic, hra, spec, bonus, pf, pt, tds, gross, ded, net, ctcAnnual: (gross + pf) * 12 };
    };
    const render = () => {
      const c = calc(), col = brand.accent || '#3554f5';
      const period = box.querySelector('#psMonth').value;
      box.querySelector('#psPrev').innerHTML = `
        ${B.renderHeaderHtml(brand, 'PAYSLIP', `Period: ${period}`, ctx.esc)}
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;background:#f8fafc;padding:9px 12px;border-radius:8px;border:1px solid #e4e4e7;font-size:12px">
          <div><strong>${ctx.esc(box.querySelector('#psName').value)}</strong><br><span style="color:#52525b">${ctx.esc(box.querySelector('#psRole').value)}</span></div>
          <div style="text-align:right">ID: <strong>${ctx.esc(box.querySelector('#psEmpId').value)}</strong><br>Paid Days: <strong>${ctx.esc(box.querySelector('#psDays').value)}</strong></div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;font-size:12px">
          <table style="width:100%;border-collapse:collapse"><thead><tr style="border-bottom:2px solid ${col};background:${col}12"><th style="text-align:left;padding:5px">Earnings</th><th style="text-align:right;padding:5px">₹</th></tr></thead><tbody>
            <tr><td style="padding:4px">Basic Pay</td><td style="text-align:right;padding:4px">${c.basic.toFixed(2)}</td></tr>
            <tr><td style="padding:4px">HRA</td><td style="text-align:right;padding:4px">${c.hra.toFixed(2)}</td></tr>
            <tr><td style="padding:4px">Special Allowance</td><td style="text-align:right;padding:4px">${c.spec.toFixed(2)}</td></tr>
            <tr><td style="padding:4px">Bonus / Variable</td><td style="text-align:right;padding:4px">${c.bonus.toFixed(2)}</td></tr>
            <tr style="font-weight:800;border-top:1px solid #cbd5e1"><td style="padding:5px">Gross Earnings</td><td style="text-align:right;padding:5px">₹${c.gross.toFixed(2)}</td></tr>
          </tbody></table>
          <table style="width:100%;border-collapse:collapse"><thead><tr style="border-bottom:2px solid #dc2626;background:#fef2f2"><th style="text-align:left;padding:5px">Deductions</th><th style="text-align:right;padding:5px">₹</th></tr></thead><tbody>
            <tr><td style="padding:4px">Employee PF</td><td style="text-align:right;padding:4px">${c.pf.toFixed(2)}</td></tr>
            <tr><td style="padding:4px">Professional Tax</td><td style="text-align:right;padding:4px">${c.pt.toFixed(2)}</td></tr>
            <tr><td style="padding:4px">TDS / Income Tax</td><td style="text-align:right;padding:4px">${c.tds.toFixed(2)}</td></tr>
            <tr style="font-weight:800;border-top:1px solid #cbd5e1"><td style="padding:5px">Total Deductions</td><td style="text-align:right;padding:5px">₹${c.ded.toFixed(2)}</td></tr>
          </tbody></table>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border-radius:8px;background:${col};color:${isDark(col)?'#fff':'#111'}">
          <span><strong>Net Pay:</strong> ₹${c.net.toFixed(2)}</span>
          <span class="small">Est. Annual CTC (incl. employer PF): <strong>₹${c.ctcAnnual.toLocaleString('en-IN')}</strong></span>
        </div>
        <div class="small" style="color:#555"><em>Net pay in words:</em> Rupees ${numToWords(c.net)} Only</div>
        ${B.renderFooterHtml(brand, 'System-generated payslip', ctx.esc)}`;
    };
    B.mountBrandControls(box.querySelector('#psBrand'), brand, render, ctx, false);
    box.querySelectorAll('input').forEach((inp) => inp.oninput = render);
    box.querySelector('#psPdf').onclick = async () => {
      try {
        const { PDFDocument, rgb } = window.PDFLib;
        const d = await PDFDocument.create(), p = d.addPage([595, 842]);
        const c = calc(), period = box.querySelector('#psMonth').value;
        const { contentTopY, f, b, accent } = await B.drawPdfBranding(d, p, brand, 'PAYSLIP', `Period: ${period}`);
        let y = contentTopY;
        p.drawText(B.pdfSafe(`${box.querySelector('#psName').value} (${box.querySelector('#psEmpId').value})`), { x: 36, y, size: 12, font: b });
        p.drawText(B.pdfSafe(`${box.querySelector('#psRole').value} | Days: ${box.querySelector('#psDays').value}`), { x: 36, y: y - 16, size: 9, font: f, color: rgb(0.35, 0.35, 0.4) });
        y -= 48;
        p.drawText('EARNINGS', { x: 36, y, size: 9.5, font: b }); p.drawText('DEDUCTIONS', { x: 320, y, size: 9.5, font: b });
        y -= 18;
        const er = [['Basic Pay', c.basic], ['HRA', c.hra], ['Special Allowance', c.spec], ['Bonus / Variable', c.bonus]];
        const de = [['Employee PF', c.pf], ['Professional Tax', c.pt], ['TDS / Income Tax', c.tds]];
        er.forEach(([lbl, v], i) => { p.drawText(lbl, { x: 36, y: y - i * 18, size: 9, font: f }); p.drawText(`Rs. ${v.toFixed(2)}`, { x: 205, y: y - i * 18, size: 9, font: f }); });
        de.forEach(([lbl, v], i) => { p.drawText(lbl, { x: 320, y: y - i * 18, size: 9, font: f }); p.drawText(`Rs. ${v.toFixed(2)}`, { x: 480, y: y - i * 18, size: 9, font: f }); });
        y -= 92;
        p.drawText(`Gross Earnings: Rs. ${c.gross.toFixed(2)}`, { x: 36, y, size: 9.5, font: b });
        p.drawText(`Total Deductions: Rs. ${c.ded.toFixed(2)}`, { x: 320, y, size: 9.5, font: b });
        y -= 36;
        p.drawRectangle({ x: 36, y: y - 10, width: 523, height: 32, color: accent });
        const onAcc = isDark(brand.accent || '#3554f5') ? rgb(1, 1, 1) : rgb(0.1, 0.1, 0.1);
        p.drawText(`NET PAY: Rs. ${c.net.toFixed(2)}   |   Annual CTC: Rs. ${c.ctcAnnual.toFixed(0)}`, { x: 50, y: y + 2, size: 11.5, font: b, color: onAcc });
        p.drawText(B.pdfSafe(`In words: Rupees ${numToWords(c.net)} Only`).slice(0, 84), { x: 36, y: y - 30, size: 8.5, font: f });
        ctx.downloadBlob(new Blob([await d.save()], { type: 'application/pdf' }), `payslip-${period}.pdf`);
      } catch (e) { ctx.toast('PDF failed: ' + e.message); }
    };
    render();
  };

  // ==================== NEW 6: EMI & LOAN REPAYMENT CALCULATOR ====================
  T['emi-calculator'] = (box, ctx) => {
    box.innerHTML = `<div class="studio-card">
      <div class="studio-grid-2">
        <div style="display:flex;flex-direction:column;gap:10px">
          <div class="field-group"><label>Loan Principal</label><input type="number" class="input" id="emP" value="2500000" min="1000"></div>
          <div class="studio-grid-2">
            <div class="field-group"><label>Interest Rate (% / yr)</label><input type="number" class="input" id="emR" value="8.5" step="0.1" min="0.1"></div>
            <div class="field-group"><label>Tenure (Years)</label><input type="number" class="input" id="emY" value="15" min="1" max="40"></div>
          </div>
          <div class="studio-grid-2">
            <div class="field-group"><label>Interest Type</label><select class="select" id="emType"><option value="reducing">Reducing Balance</option><option value="flat">Flat Rate</option></select></div>
            <div class="field-group"><label>Extra Prepayment / mo</label><input type="number" class="input" id="emPre" value="0" min="0"></div>
          </div>
          <div class="toolbar">
            <select class="select" id="emCur" style="width:auto"><option value="INR">INR (₹)</option><option value="USD">USD ($)</option><option value="EUR">EUR (€)</option></select>
            <button type="button" class="btn btn-sm btn-accent" id="emCsv">Export Schedule CSV</button>
          </div>
          <div id="emStats" class="ws-list"></div>
        </div>
        <div class="card" style="padding:14px;background:var(--surface-2);display:flex;flex-direction:column;gap:10px">
          <strong class="small">Annual Balance &amp; Interest Breakdown</strong>
          <div id="emChart"></div>
        </div>
      </div>
    </div>`;
    let schedule = [];
    const render = () => {
      const P = Math.max(0, +box.querySelector('#emP').value || 0);
      const rAnn = Math.max(0, +box.querySelector('#emR').value || 0);
      const yrs = Math.max(1, Math.min(40, +box.querySelector('#emY').value || 1));
      const mode = box.querySelector('#emType').value;
      const pre = Math.max(0, +box.querySelector('#emPre').value || 0);
      const sym = SYM[box.querySelector('#emCur').value] || '₹';
      const months = Math.round(yrs * 12), r = rAnn / 1200;
      let emi = 0, bal = P, totInt = 0, totPaid = 0, mCount = 0;
      schedule = [];
      const yearly = [];
      if (mode === 'flat') {
        const flatIntTotal = P * (rAnn / 100) * yrs;
        emi = (P + flatIntTotal) / months;
        const mInt = flatIntTotal / months, mPrin = P / months;
        for (let m = 1; m <= months && bal > 0.01; m++) {
          const prin = Math.min(bal, mPrin + pre);
          bal = Math.max(0, bal - prin);
          totInt += mInt; totPaid += prin + mInt; mCount = m;
          schedule.push({ m, emi: prin + mInt, prin, int: mInt, bal });
          const yi = Math.floor((m - 1) / 12);
          yearly[yi] = yearly[yi] || { yr: yi + 1, bal, int: 0 }; yearly[yi].bal = bal; yearly[yi].int += mInt;
        }
      } else {
        emi = r === 0 ? P / months : (P * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1);
        for (let m = 1; m <= months && bal > 0.01; m++) {
          const mInt = bal * r;
          const prin = Math.min(bal, emi - mInt + pre);
          bal = Math.max(0, bal - prin);
          totInt += mInt; totPaid += prin + mInt; mCount = m;
          schedule.push({ m, emi: prin + mInt, prin, int: mInt, bal });
          const yi = Math.floor((m - 1) / 12);
          yearly[yi] = yearly[yi] || { yr: yi + 1, bal, int: 0 }; yearly[yi].bal = bal; yearly[yi].int += mInt;
        }
      }
      box.querySelector('#emStats').innerHTML = `
        <div class="ws-row" style="background:var(--yellow);border-radius:8px;padding:8px 10px"><strong>Monthly EMI</strong><strong style="font-size:18px">${sym}${Math.round(emi).toLocaleString('en-IN')}</strong></div>
        <div class="ws-row"><span>Total Interest</span><strong>${sym}${Math.round(totInt).toLocaleString('en-IN')}</strong></div>
        <div class="ws-row"><span>Total Payable</span><strong>${sym}${Math.round(totPaid).toLocaleString('en-IN')}</strong></div>
        <div class="ws-row"><span>Payoff Duration</span><strong>${Math.floor(mCount / 12)}y ${mCount % 12}m (${mCount} mo)</strong></div>`;

      const W = 420, H = 200, maxB = Math.max(1, P);
      const pts = yearly.map((y, i) => {
        const x = 32 + (i / Math.max(1, yearly.length - 1)) * (W - 48);
        const yy = 16 + (1 - y.bal / maxB) * (H - 42);
        return `${x.toFixed(1)},${yy.toFixed(1)}`;
      }).join(' ');
      const bars = yearly.map((y, i) => {
        const bw = Math.max(4, ((W - 48) / Math.max(1, yearly.length)) - 3);
        const x = 32 + i * ((W - 48) / Math.max(1, yearly.length));
        const h = (y.bal / maxB) * (H - 42);
        return `<rect x="${x.toFixed(1)}" y="${(H - 26 - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="var(--blue)" opacity="0.65"/>`;
      }).join('');
      const prinPct = totPaid > 0 ? (P / totPaid) * 100 : 100;
      box.querySelector('#emChart').innerHTML = `
        <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto">
          <line x1="32" y1="${H-26}" x2="${W-12}" y2="${H-26}" stroke="var(--edge)" stroke-width="1"/>
          ${bars}
          <polyline fill="none" stroke="var(--accent)" stroke-width="2.5" points="${pts}"/>
          <text x="32" y="${H-8}" font-size="10" fill="var(--muted)">Year 1</text>
          <text x="${W-48}" y="${H-8}" font-size="10" fill="var(--muted)">Year ${yearly.length}</text>
        </svg>
        <div style="height:12px;border-radius:999px;overflow:hidden;background:var(--coral);display:flex"><div style="width:${prinPct.toFixed(1)}%;background:var(--mint)"></div></div>
        <div class="small muted" style="display:flex;justify-content:space-between"><span>Principal ${prinPct.toFixed(1)}%</span><span>Interest ${(100 - prinPct).toFixed(1)}%</span></div>`;
    };
    ['emP','emR','emY','emType','emPre','emCur'].forEach((id) => box.querySelector(`#${id}`).oninput = render);
    box.querySelector('#emCsv').onclick = () => {
      const csv = ['Month,Payment,Principal,Interest,Remaining Balance', ...schedule.map((s) => `${s.m},${s.emi.toFixed(2)},${s.prin.toFixed(2)},${s.int.toFixed(2)},${s.bal.toFixed(2)}`)].join('\n');
      ctx.downloadText(csv, 'loan-amortization.csv', 'text/csv');
    };
    render();
  };
})();

// ==================== UPGRADE EXPENSE & PACKING SLIP (Custom Fields & Drafts) ====================
(() => {
  'use strict';
  const T = (window.PK_TOOLS = window.PK_TOOLS || {});
  const baseExpense = T['expense-packing'];
  if (!baseExpense) return;
  T['expense-packing'] = (box, ctx) => {
    const B = window.PK_BRAND, CRM = window.PK_CRM;
    const brand = B.loadBrand();
    let tab = ctx.handoff?.loadDraft?.kind === 'packing' ? 'packing' : 'expense';
    const exps = Array.isArray(ctx.handoff?.loadDraft?.exps) ? ctx.handoff.loadDraft.exps : [
      { dt: '2026-12-18', cat: 'Travel', d: 'Airport Cab', proj: 'Client Launch', amt: 850 },
      { dt: '2026-12-19', cat: 'Meals', d: 'Team Lunch', proj: 'Internal', amt: 1450 }
    ];
    const packs = Array.isArray(ctx.handoff?.loadDraft?.packs) ? ctx.handoff.loadDraft.packs : [
      { sku: 'PK-01', d: 'Cotton Hoodie (L)', q: 2, wt: '1.2 kg', bin: 'A2' },
      { sku: 'PK-04', d: 'Canvas Tote Bag', q: 3, wt: '0.6 kg', bin: 'B1' }
    ];
    let showExtra = false;
    box.innerHTML = `<div class="studio-card">
      <div id="ep2Brand"></div>
      <div class="toolbar" style="justify-content:space-between">
        <div class="toolbar">
          <div class="tabs" id="ep2Tabs">
            <button type="button" class="tab-btn${tab==='expense'?' active':''}" data-t="expense">Expense Report</button>
            <button type="button" class="tab-btn${tab==='packing'?' active':''}" data-t="packing">Packing Slip (No Prices)</button>
          </div>
          <label class="check-row small"><input type="checkbox" id="ep2Extra">Extra field (Project / Bin)</label>
          <button type="button" class="btn btn-sm btn-yellow" id="ep2AddTopBar">+ Add</button>
        </div>
        <div class="toolbar">
          <button type="button" class="btn btn-sm" id="ep2Save">Save Draft</button>
          <button type="button" class="btn btn-sm" onclick="window.print()">Print</button>
          <button type="button" class="btn btn-sm btn-accent" id="ep2Pdf">Download PDF</button>
        </div>
      </div>
      <div class="studio-grid-2">
        <div id="ep2Body" style="display:flex;flex-direction:column;gap:9px"></div>
        <div class="inv-paper" id="ep2Prev" style="overflow:hidden"></div>
      </div>
    </div>`;
    const body = box.querySelector('#ep2Body'), prev = box.querySelector('#ep2Prev');
    const drawPrev = () => {
      if (tab === 'expense') {
        const tot = exps.reduce((s, e) => s + (+e.amt || 0), 0);
        const emp = box.querySelector('#ep2Emp')?.value || 'Rohan Verma', dept = box.querySelector('#ep2Dept')?.value || 'Engineering';
        prev.innerHTML = `${B.renderHeaderHtml(brand, 'EXPENSE REPORT', `${dept} · ${new Date().toLocaleDateString()}`, ctx.esc)}
          <div><strong>Employee:</strong> ${ctx.esc(emp)}</div>
          <table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr style="border-bottom:2px solid ${brand.accent};background:${brand.accent}12"><th style="text-align:left;padding:5px">Date</th><th style="text-align:left;padding:5px">Category</th><th style="text-align:left;padding:5px">Description</th>${showExtra?'<th style="text-align:left;padding:5px">Project</th>':''}<th style="text-align:right;padding:5px">Amount</th></tr></thead><tbody>${exps.map((e) => `<tr style="border-bottom:1px solid #eee"><td style="padding:5px">${ctx.esc(e.dt)}</td><td style="padding:5px">${ctx.esc(e.cat)}</td><td style="padding:5px">${ctx.esc(e.d)}</td>${showExtra?`<td style="padding:5px">${ctx.esc(e.proj||'')}</td>`:''}<td style="text-align:right;padding:5px;font-weight:600">₹${(+e.amt||0).toFixed(2)}</td></tr>`).join('')}</tbody></table>
          <div style="text-align:right;font-size:15px"><strong>Total Reimbursable: ₹${tot.toFixed(2)}</strong></div>
          ${B.renderFooterHtml(brand, '', ctx.esc)}`;
      } else {
        const ord = box.querySelector('#ep2Ord')?.value || 'ORD-2026-510', to = box.querySelector('#ep2To')?.value || '42 MG Road, Bengaluru';
        prev.innerHTML = `${B.renderHeaderHtml(brand, 'PACKING SLIP', `${ord} · NO PRICES`, ctx.esc)}
          <div><strong>Ship To:</strong> ${ctx.esc(to)}</div>
          <table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr style="border-bottom:2px solid ${brand.accent};background:${brand.accent}12"><th style="text-align:left;padding:5px">SKU</th><th style="text-align:left;padding:5px">Item</th>${showExtra?'<th style="text-align:left;padding:5px">Bin</th>':''}<th>Qty</th><th style="text-align:right;padding:5px">Weight</th></tr></thead><tbody>${packs.map((k) => `<tr style="border-bottom:1px solid #eee"><td style="padding:5px">☐ ${ctx.esc(k.sku)}</td><td style="padding:5px">${ctx.esc(k.d)}</td>${showExtra?`<td style="padding:5px">${ctx.esc(k.bin||'')}</td>`:''}<td style="text-align:center">${k.q}</td><td style="text-align:right;padding:5px">${ctx.esc(k.wt)}</td></tr>`).join('')}</tbody></table>
          ${B.renderFooterHtml(brand, 'Prices intentionally omitted for shipment.', ctx.esc)}`;
      }
    };
    const addEntry = () => {
      if (tab === 'expense') exps.push({ dt: new Date().toISOString().slice(0, 10), cat: 'Other', d: '', proj: '', amt: 0 });
      else packs.push({ sku: `PK-${String(packs.length + 1).padStart(2, '0')}`, d: '', q: 1, wt: '0.5 kg', bin: '' });
      draw();
    };
    const draw = () => {
      if (tab === 'expense') {
        body.innerHTML = `<div class="studio-grid-2"><input class="input" id="ep2Emp" value="Rohan Verma" placeholder="Employee"><input class="input" id="ep2Dept" value="Engineering" placeholder="Department"></div>
          <div style="display:flex;justify-content:space-between;align-items:center"><strong class="small">Expenses (${exps.length})</strong><button type="button" class="btn btn-sm btn-yellow" id="ep2AddTop">+ Add Expense</button></div>
          <div style="display:flex;flex-direction:column;gap:8px">${exps.map((e, i) => `<div class="card" style="padding:9px;display:flex;flex-direction:column;gap:6px;background:var(--field)">
            <div style="display:flex;gap:5px;align-items:center"><span class="mono small muted">#${i+1}</span><input class="input" style="flex:1;padding:5px 7px;font-size:12px;font-weight:600" value="${ctx.esc(e.d)}" data-i="${i}" data-f="d" placeholder="Description"><button type="button" class="btn btn-sm" data-dup="${i}">⧉</button><button type="button" class="btn btn-sm btn-danger" data-x="${i}">×</button></div>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(80px,1fr));gap:5px">
              <input class="input" value="${ctx.esc(e.dt)}" data-i="${i}" data-f="dt" style="padding:4px 6px;font-size:12px">
              <input class="input" value="${ctx.esc(e.cat)}" data-i="${i}" data-f="cat" style="padding:4px 6px;font-size:12px">
              ${showExtra?`<input class="input" value="${ctx.esc(e.proj||'')}" data-i="${i}" data-f="proj" placeholder="Project" style="padding:4px 6px;font-size:12px">`:''}
              <input type="number" class="input" value="${e.amt}" data-i="${i}" data-f="amt" style="padding:4px 6px;font-size:12px">
            </div></div>`).join('')}</div>
          <button type="button" class="btn btn-yellow" id="ep2AddBottom" style="width:100%;justify-content:center;border-style:dashed">+ Add Another Expense</button>`;
        body.querySelectorAll('input').forEach((inp) => inp.oninput = () => { if (inp.dataset.i !== undefined) exps[+inp.dataset.i][inp.dataset.f] = inp.dataset.f === 'amt' ? (+inp.value || 0) : inp.value; drawPrev(); });
        body.querySelectorAll('[data-dup]').forEach((b) => b.onclick = () => { exps.splice(+b.dataset.dup + 1, 0, { ...exps[+b.dataset.dup] }); draw(); });
        body.querySelectorAll('[data-x]').forEach((b) => b.onclick = () => { if (exps.length > 1) { exps.splice(+b.dataset.x, 1); draw(); } });
      } else {
        body.innerHTML = `<div class="studio-grid-2"><input class="input" id="ep2Ord" value="ORD-2026-510"><input class="input" id="ep2To" value="42 MG Road, Bengaluru"></div>
          <div style="display:flex;justify-content:space-between;align-items:center"><strong class="small">Packing SKUs (${packs.length})</strong><button type="button" class="btn btn-sm btn-yellow" id="ep2AddTop">+ Add SKU</button></div>
          <div style="display:flex;flex-direction:column;gap:8px">${packs.map((k, i) => `<div class="card" style="padding:9px;display:flex;flex-direction:column;gap:6px;background:var(--field)">
            <div style="display:flex;gap:5px;align-items:center"><span class="mono small muted">#${i+1}</span><input class="input" style="flex:1;padding:5px 7px;font-size:12px;font-weight:600" value="${ctx.esc(k.d)}" data-i="${i}" data-f="d" placeholder="Item description"><button type="button" class="btn btn-sm" data-dup="${i}">⧉</button><button type="button" class="btn btn-sm btn-danger" data-x="${i}">×</button></div>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(70px,1fr));gap:5px">
              <input class="input" value="${ctx.esc(k.sku)}" data-i="${i}" data-f="sku" style="padding:4px 6px;font-size:12px">
              ${showExtra?`<input class="input" value="${ctx.esc(k.bin||'')}" data-i="${i}" data-f="bin" placeholder="Bin/Rack" style="padding:4px 6px;font-size:12px">`:''}
              <input type="number" class="input" value="${k.q}" data-i="${i}" data-f="q" style="padding:4px 6px;font-size:12px">
              <input class="input" value="${ctx.esc(k.wt)}" data-i="${i}" data-f="wt" style="padding:4px 6px;font-size:12px">
            </div></div>`).join('')}</div>
          <button type="button" class="btn btn-yellow" id="ep2AddBottom" style="width:100%;justify-content:center;border-style:dashed">+ Add Another SKU</button>`;
        body.querySelectorAll('input').forEach((inp) => inp.oninput = () => { if (inp.dataset.i !== undefined) packs[+inp.dataset.i][inp.dataset.f] = inp.dataset.f === 'q' ? (+inp.value || 0) : inp.value; drawPrev(); });
        body.querySelectorAll('[data-dup]').forEach((b) => b.onclick = () => { packs.splice(+b.dataset.dup + 1, 0, { ...packs[+b.dataset.dup] }); draw(); });
        body.querySelectorAll('[data-x]').forEach((b) => b.onclick = () => { if (packs.length > 1) { packs.splice(+b.dataset.x, 1); draw(); } });
      }
      body.querySelector('#ep2AddTop').onclick = addEntry;
      body.querySelector('#ep2AddBottom').onclick = addEntry;
      drawPrev();
    };
    B.mountBrandControls(box.querySelector('#ep2Brand'), brand, drawPrev, ctx, false);
    box.querySelector('#ep2Extra').onchange = (e) => { showExtra = e.target.checked; draw(); };
    box.querySelector('#ep2AddTopBar').onclick = addEntry;
    box.querySelector('#ep2Save').onclick = () => {
      const no = tab === 'expense' ? `EXP-${new Date().toISOString().slice(0,10)}` : (box.querySelector('#ep2Ord')?.value || 'PACK');
      const tot = tab === 'expense' ? `₹${exps.reduce((s,e)=>s+(+e.amt||0),0).toFixed(2)}` : `${packs.length} SKUs`;
      CRM.saveDraft({ kind: tab, no, party: tab === 'expense' ? (box.querySelector('#ep2Emp')?.value||'') : (box.querySelector('#ep2To')?.value||''), exps, packs, totalLabel: tot });
      ctx.toast(`Saved ${no} to Business Hub`);
    };
    box.querySelector('#ep2Pdf').onclick = async () => {
      try {
        const { PDFDocument, rgb } = window.PDFLib;
        const d = await PDFDocument.create();
        const isExp = tab === 'expense';
        const rows = isExp ? exps : packs;
        const allP = [];
        let p = d.addPage([595, 842]); allP.push(p);
        let { contentTopY, f, b, accent } = await B.drawPdfBranding(d, p, brand, isExp ? 'EXPENSE REPORT' : 'PACKING SLIP', isExp ? 'Reimbursement' : 'NO PRICES');
        let y = contentTopY;
        const drawHead = () => {
          p.drawRectangle({ x: 32, y: y - 6, width: 531, height: 22, color: accent, opacity: 0.12 });
          const hdrs = isExp ? ['Date','Category','Description', showExtra?'Project':'', 'Amount'] : ['SKU','Item', showExtra?'Bin':'', 'Qty', 'Weight'];
          [36, 110, 195, 390, 480].forEach((x, idx) => hdrs[idx] && p.drawText(hdrs[idx], { x, y, size: 8.5, font: b }));
          y -= 24;
        };
        drawHead();
        for (const r of rows) {
          if (y < 100) { p = d.addPage([595, 842]); allP.push(p); const m = await B.drawPdfBranding(d, p, brand, isExp ? 'EXPENSE REPORT' : 'PACKING SLIP', '(cont.)'); y = m.contentTopY; drawHead(); }
          if (isExp) {
            p.drawText(B.pdfSafe(r.dt), { x: 36, y, size: 8.5, font: f });
            p.drawText(B.pdfSafe(r.cat).slice(0, 14), { x: 110, y, size: 8.5, font: f });
            p.drawText(B.pdfSafe(r.d).slice(0, 32), { x: 195, y, size: 8.5, font: b });
            if (showExtra) p.drawText(B.pdfSafe(r.proj||'').slice(0, 14), { x: 390, y, size: 8.5, font: f });
            p.drawText(`Rs. ${(+r.amt||0).toFixed(2)}`, { x: 480, y, size: 8.5, font: b });
          } else {
            p.drawText(B.pdfSafe(`[ ] ${r.sku}`), { x: 36, y, size: 8.5, font: b });
            p.drawText(B.pdfSafe(r.d).slice(0, 32), { x: 195, y, size: 8.5, font: b });
            if (showExtra) p.drawText(B.pdfSafe(r.bin||'').slice(0, 12), { x: 390, y, size: 8.5, font: f });
            p.drawText(String(r.q), { x: 445, y, size: 8.5, font: f });
            p.drawText(B.pdfSafe(r.wt), { x: 480, y, size: 8.5, font: f });
          }
          y -= 20;
        }
        if (isExp) {
          const tot = exps.reduce((s,e)=>s+(+e.amt||0),0);
          p.drawText(`TOTAL REIMBURSABLE: Rs. ${tot.toFixed(2)}`, { x: 350, y: Math.max(88, y - 14), size: 11, font: b, color: accent });
        }
        if (allP.length > 1) allP.forEach((pg, pi) => pg.drawText(`Page ${pi + 1} of ${allP.length}`, { x: 500, y: 74, size: 7.5, font: f, color: rgb(0.45, 0.45, 0.5) }));
        ctx.downloadBlob(new Blob([await d.save()], { type: 'application/pdf' }), `${isExp?'expense-report':'packing-slip'}.pdf`);
      } catch (e) { ctx.toast('PDF failed: ' + e.message); }
    };
    box.querySelectorAll('#ep2Tabs .tab-btn').forEach((b) => b.onclick = () => {
      tab = b.dataset.t; box.querySelectorAll('#ep2Tabs .tab-btn').forEach((x) => x.classList.toggle('active', x === b)); draw();
    });
    draw();
  };
})();
