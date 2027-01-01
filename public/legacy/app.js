/* iSmartUtilityKit — Shell, routing, Tool Chaining, Business Hub, Backup/Restore, Shortcuts, Ctrl+K & i18n */
(() => {
  'use strict';

  const D = window.PK_DATA;
  const T = window.PK_TOOLS;

  const KEYS = {
    theme: 'pk_theme_v1',
    lang: 'pk_lang_v1',
    favs: 'pk_favs_v1',
    recent: 'pk_recent_v1',
    recentOn: 'pk_recent_on_v1',
    collapsed: 'pk_sb_collapsed_v1'
  };

  const load = (k, fb) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch { return fb; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

  const state = {
    theme: load(KEYS.theme, 'light'),
    lang: load(KEYS.lang, 'en'),
    favs: load(KEYS.favs, ['invoice-generator', 'qr-generator', 'photo-editor', 'aes-encryptor']),
    recent: load(KEYS.recent, []),
    recentOn: load(KEYS.recentOn, true),
    collapsed: load(KEYS.collapsed, false),
    pendingFile: null,
    handoff: null,
    openCatIds: new Set(['business', 'images']),
    cmdIdx: 0,
    cmdItems: []
  };

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const fmtBytes = (b) => b < 1024 ? `${b} B` : b < 1048576 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1048576).toFixed(2)} MB`;
  const catLabel = (catId) => (D.I18N[state.lang]?.cats?.[catId]) || D.catById(catId).name;

  let toastTimer = null;
  function toast(msg) {
    const el = $('toast'); if (!el) return;
    el.textContent = msg; el.classList.remove('hidden');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.add('hidden'), 2800);
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = filename; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
    toast(`Downloaded ${filename}`);
  }

  function downloadText(text, filename, mime = 'text/plain;charset=utf-8') {
    downloadBlob(new Blob([text], { type: mime }), filename);
  }

  function navigate(hash) {
    const h = hash.startsWith('#') ? hash : `#/${hash.replace(/^\/+/, '')}`;
    if (window.location.hash !== h) window.location.hash = h;
    else renderRoute();
  }

  // Tool chaining ("Send to…") across studios
  function sendTo(toolId, payload, label) {
    state.handoff = payload;
    navigate(`#/tool/${toolId}`);
    if (label) toast(label);
    else toast(`Sent to ${D.toolById(toolId)?.name || toolId}`);
  }

  function exportWorkspaceBackup() {
    const data = { app: 'iSmartUtilityKit', version: 3, exportedAt: new Date().toISOString(), store: {} };
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && (k.startsWith('pk_') || k.startsWith('isk_'))) data.store[k] = localStorage.getItem(k);
      }
    } catch {}
    downloadText(JSON.stringify(data, null, 2), `ismartutilitykit-backup-${new Date().toISOString().slice(0, 10)}.json`, 'application/json');
  }

  async function importWorkspaceBackup(file) {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (!parsed || typeof parsed.store !== 'object') throw new Error('Invalid backup file format');
      let count = 0;
      for (const [k, v] of Object.entries(parsed.store)) {
        if ((k.startsWith('pk_') || k.startsWith('isk_')) && typeof v === 'string') {
          try { localStorage.setItem(k, v); count++; } catch {}
        }
      }
      state.theme = load(KEYS.theme, state.theme);
      state.lang = load(KEYS.lang, state.lang);
      state.favs = load(KEYS.favs, state.favs);
      state.recent = load(KEYS.recent, state.recent);
      state.recentOn = load(KEYS.recentOn, true);
      state.collapsed = load(KEYS.collapsed, false);
      applyTheme(state.theme);
      applyLang(state.lang, false);
      renderRoute();
      toast(`Restored ${count} workspace keys from backup`);
    } catch (e) {
      toast('Backup restore failed: ' + e.message);
    }
  }

  function routeFileToTool(file) {
    if (!file) return;
    const name = file.name.toLowerCase();
    const mime = (file.type || '').toLowerCase();
    let target = 'file-inspector';
    if (name.endsWith('.svg') || mime.includes('svg')) target = 'svg-to-png';
    else if (/\.(psd|psb|heic|heif|avif|jxl|tiff?|qoi|iskimg|dng|cr2|cr3|nef|nrw|arw|raf|orf|rw2|pef|gpr)$/i.test(name) || /image\/(heic|heif|avif|jxl|tiff|vnd\.adobe\.photoshop)/i.test(mime)) target = 'photo-studio-pro';
    else if (mime.startsWith('image/')) target = 'image-compressor';
    else if (name.endsWith('.pdf') || mime === 'application/pdf') target = 'pdf-merge';
    else if (name.endsWith('.csv') || name.endsWith('.tsv') || mime.includes('csv')) target = 'csv-studio';
    else if (name.endsWith('.json') || mime.includes('json')) target = 'json-formatter';
    else if (name.endsWith('.xml') || mime.includes('xml')) target = 'xml-json';
    else if (name.endsWith('.zip') || mime.includes('zip')) target = 'zip-tool';
    else if (name.endsWith('.md') || name.endsWith('.markdown')) target = 'markdown-editor';
    else if (name.endsWith('.sql')) target = 'sql-formatter';
    else if (name.endsWith('.yaml') || name.endsWith('.yml')) target = 'yaml-json';
    else if (name.endsWith('.tex')) target = 'latex-math';
    else if (mime.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|flac)$/i.test(name)) target = 'audio-inspector';
    else if (mime.startsWith('video/') || /\.(mp4|webm|mov|m4v|ogv)$/i.test(name)) target = 'video-frames';
    else if (name.endsWith('.docx')) { state.handoff = null; target = 'word-processor'; }
    else if (/\.(html?|xhtml)$/i.test(name) || mime === 'text/html') target = 'html-editor';
    else if (/\.(txt|log|eml)$/i.test(name)) target = 'notes-pad';

    state.pendingFile = file;
    navigate(`#/tool/${target}`);
    toast(`Opened "${file.name}" in ${D.toolById(target)?.name || target}`);
  }

  // ==================== Theme & Language ====================
  function applyTheme(mode) {
    state.theme = mode; save(KEYS.theme, mode);
    const dark = mode === 'dark' || (mode === 'system' && window.matchMedia?.('(prefers-color-scheme: dark)').matches);
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    $('themeIconMoon').classList.toggle('hidden', dark);
    $('themeIconSun').classList.toggle('hidden', !dark);
  }

  function applyLang(code, rerender = true) {
    state.lang = D.I18N[code] ? code : 'en'; save(KEYS.lang, state.lang);
    $('langCode').textContent = state.lang.toUpperCase();
    const t = D.I18N[state.lang];
    document.querySelectorAll('[data-i18n]').forEach((el) => { if (t[el.dataset.i18n]) el.textContent = t[el.dataset.i18n]; });
    $('langPopover').classList.add('hidden');
    if (rerender) renderRoute();
  }

  function recordRecent(toolId) {
    if (!state.recentOn) return;
    state.recent = [{ id: toolId, ts: Date.now() }, ...state.recent.filter((r) => r.id !== toolId)].slice(0, 16);
    save(KEYS.recent, state.recent);
  }

  function toggleFav(toolId) {
    if (state.favs.includes(toolId)) { state.favs = state.favs.filter((id) => id !== toolId); toast('Removed from Favorites'); }
    else { state.favs = [toolId, ...state.favs]; toast('Pinned to Favorites'); }
    save(KEYS.favs, state.favs);
    renderRoute();
  }

  // ==================== Sidebar ====================
  function renderSidebar(activePath) {
    $('shell').classList.toggle('collapsed', state.collapsed);
    document.querySelectorAll('.sb-item[data-nav]').forEach((el) => {
      const n = el.dataset.nav;
      el.classList.toggle('active', (n === 'home' && activePath === '') || activePath === n);
    });

    $('sbCats').innerHTML = D.CATS.map((c) => {
      const tools = D.toolsInCat(c.id);
      const isOpen = state.openCatIds.has(c.id);
      const isActive = activePath === `cat/${c.id}`;
      return `
        <div class="sb-cat-row${isOpen ? ' open' : ''}" data-cat="${c.id}">
          <button type="button" class="sb-cat-btn${isActive ? ' active' : ''}" data-cat-btn="${c.id}">
            <span class="cat-tile" style="background:${c.color}">${D.iconSvg(c.id, 13)}</span>
            <span class="sb-label">${esc(catLabel(c.id))}</span>
            <span class="sb-count">${tools.length}</span>
            <span class="sb-chev"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="9 18 15 12 9 6"/></svg></span>
          </button>
          <div class="sb-sub">
            ${tools.slice(0, 8).map((t) => `<a href="#/tool/${t.id}">${esc(t.name)}</a>`).join('')}
            <a href="#/cat/${c.id}" style="font-weight:700;color:var(--accent)">All ${tools.length} →</a>
          </div>
        </div>`;
    }).join('');

    $('sbCats').querySelectorAll('[data-cat-btn]').forEach((btn) => {
      btn.onclick = () => {
        const cid = btn.dataset.catBtn;
        if (state.collapsed) { navigate(`#/cat/${cid}`); return; }
        if (state.openCatIds.has(cid)) state.openCatIds.delete(cid); else state.openCatIds.add(cid);
        btn.closest('.sb-cat-row').classList.toggle('open');
      };
    });
  }

  // ==================== Views ====================
  function catTileHtml(catId, lg = false) {
    const c = D.catById(catId);
    return `<span class="cat-tile${lg ? ' cat-tile-lg' : ''}" style="background:${c.color}">${D.iconSvg(catId, lg ? 17 : 14)}</span>`;
  }

  function renderHome(box) {
    const t = D.I18N[state.lang] || D.I18N.en;
    const quickCards = D.QUICK_IDS.map((id) => {
      const tool = D.toolById(id), cat = D.catById(tool.cat);
      return `<a href="#/tool/${tool.id}" class="quick-card" style="--cat:${cat.color}">${catTileHtml(tool.cat)}<span>${esc(tool.name.replace(/ & .*/, ''))}</span></a>`;
    }).join('');

    const recentHtml = state.recent.length
      ? `<div class="ws-list">${state.recent.slice(0, 5).map((r) => {
          const tool = D.toolById(r.id); if (!tool) return '';
          return `<a href="#/tool/${tool.id}" class="ws-row">${catTileHtml(tool.cat)}<strong>${esc(tool.name)}</strong><small>${new Date(r.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small></a>`;
        }).join('')}</div>`
      : `<div class="empty-striped">Tools you open appear here locally. Nothing leaves this device.</div>`;

    const favHtml = state.favs.length
      ? `<div class="ws-list">${state.favs.slice(0, 5).map((id) => {
          const tool = D.toolById(id); if (!tool) return '';
          return `<a href="#/tool/${tool.id}" class="ws-row">${catTileHtml(tool.cat)}<strong>${esc(tool.name)}</strong><small>★</small></a>`;
        }).join('')}</div>`
      : `<div class="empty-striped">Star any tool to pin it to your workspace.</div>`;

    const topHtml = D.TOP_IDS.map((id, i) => {
      const tool = D.toolById(id), cat = D.catById(tool.cat);
      return `<a href="#/tool/${tool.id}" class="top-item"><span class="top-num">${String(i + 1).padStart(2, '0')}</span>${catTileHtml(tool.cat)}<div><strong>${esc(tool.name)}</strong><small>${esc(catLabel(cat.id))}</small></div></a>`;
    }).join('');

    const catCards = D.CATS.map((c) => {
      const n = D.toolsInCat(c.id).length;
      return `<a href="#/cat/${c.id}" class="cat-card" style="--cat:${c.color}"><div class="cat-card-top">${catTileHtml(c.id, true)}<span class="mono small muted">${n}</span></div><strong>${esc(catLabel(c.id))}</strong><p>${esc(c.desc)}</p></a>`;
    }).join('');

    const showcases = D.CATS.map((c, idx) => {
      const tools = D.toolsInCat(c.id);
      return `
        <section class="showcase-sec">
          <div class="showcase-head">
            <div class="showcase-title-group">
              <span class="showcase-num" style="background:${c.color}">${String(idx + 1).padStart(2, '0')}</span>
              <div><h2 style="margin:0;font-size:21px;font-weight:800">${esc(catLabel(c.id))}</h2><div class="small muted">${esc(c.desc)}</div></div>
            </div>
            <a href="#/cat/${c.id}" class="inline-link">${tools.length} tool${tools.length > 1 ? 's' : ''} →</a>
          </div>
          <div class="showcase-tools">
            ${tools.map((tool) => `<a href="#/tool/${tool.id}" class="tool-card" style="--cat:${c.color}"><div style="display:flex;align-items:center;gap:10px">${catTileHtml(c.id)}<strong>${esc(tool.name)}</strong></div><p>${esc(tool.desc)}</p><div class="tool-card-foot">Open studio →</div></a>`).join('')}
          </div>
        </section>`;
    }).join('');

    box.innerHTML = `<div class="page-wrap">
      <div class="hero-grid">
        <div class="hero-left">
          <div class="hero-badges">
            <span class="badge-pill badge-mint"><span class="dot-green"></span>Runs in your browser</span>
            <span class="badge-pill">${D.TOOLS.length} working studios · 0 uploads</span>
          </div>
          <div class="hero-notice">
            <span>🚀</span>
            <span><strong>iSmartUtilityKit Pro v5.0</strong> — now powered by <strong>Vite + TypeScript + WebAssembly codecs</strong>! Upgraded <strong>Photo Studio Pro v5</strong> adds layered <strong>PSD R/W, HEIC/AVIF/JXL/TIFF, RGB Curves, Levels, 8-Band HSL, 3-Way Color Wheels, Masks, Retouch Brushes &amp; IndexedDB Autosave</strong> across all 160 tools.</span>
          </div>
          <div class="hero-brand-line">iSmartUtilityKit Pro. <span class="badge-pill badge-yellow">v5.0 · 160 tools + WASM</span></div>
          <h1 class="hero-h1">${esc(t.heroTitle)}</h1>
          <div class="hero-subline">${esc(t.heroRight)} <span class="hl-yellow">${esc(t.heroWord)}</span></div>
          <p class="hero-copy">${esc(t.heroCopy)}</p>
          <div class="hero-actions">
            <a href="#/tools" class="btn-yellow">All ${D.TOOLS.length} tools</a>
            <a href="#/tool/photo-studio-pro" class="btn btn-dark">Photo Studio Pro</a>
            <a href="#/tool/audio-studio-pro" class="btn">Audio DAW Pro</a>
            <a href="#/tool/data-studio-pro" class="btn">Data Studio Pro</a>
          </div>
          <div class="drop-zone" id="heroDropZone" tabindex="0" role="button" aria-label="Universal file drop zone">
            <span class="drop-tag">Universal drop</span>
            <div class="drop-plus-tile">+</div>
            <div class="drop-zone-body">
              <strong>Drop anything — we’ll pick the right studio.</strong>
              <p>Images, PDFs, DOCX, EPUB, CSV, JSON, XML, SQL, YAML, ZIP, SVG, Markdown, Audio, or Video. Nothing leaves this device.</p>
              <div class="drop-zone-actions">
                <label class="btn btn-sm btn-yellow" onclick="event.stopPropagation()">Choose file<input type="file" id="heroFileInp" class="sr-only"></label>
                <button type="button" class="btn btn-sm" id="heroPasteBtn">Paste <kbd class="kbd">Ctrl V</kbd></button>
              </div>
            </div>
          </div>
        </div>

        <aside class="card highlights-panel">
          <div class="hp-head"><strong>8 All-in-One Pro Studios (v5.0)</strong><span class="badge-pill badge-yellow">${D.TOOLS.length} tools</span></div>
          <div class="hp-sub">Full multi-panel desktop workbenches · zero uploads</div>
          <div class="hp-grid">
            <a href="#/tool/photo-studio-pro" class="hp-tile">${catTileHtml('images')}<strong>Photo Studio Pro</strong><span>Layers, blend modes, curves, histogram &amp; 6 exports.</span></a>
            <a href="#/tool/pdf-workbench" class="hp-tile">${catTileHtml('pdf')}<strong>PDF Workbench Pro</strong><span>One persistent PDF across stamp, scrub, edit &amp; protect.</span></a>
            <a href="#/tool/data-studio-pro" class="hp-tile">${catTileHtml('data')}<strong>Data Studio Pro</strong><span>Editable grid, pivot, 5 charts, stats &amp; 10 formats.</span></a>
            <a href="#/tool/dev-studio-pro" class="hp-tile">${catTileHtml('developer')}<strong>Dev Workbench Pro</strong><span>Pipelines, regex, JWT+HS256, hash, encode &amp; Cron.</span></a>
            <a href="#/tool/audio-studio-pro" class="hp-tile">${catTileHtml('media')}<strong>Audio Studio Pro</strong><span>Waveform DAW, 5-band EQ, reverb, echo &amp; spectrogram.</span></a>
            <a href="#/tool/media-video-pro" class="hp-tile">${catTileHtml('media')}<strong>Video &amp; GIF Pro</strong><span>Trim, filters, storyboard, GIF89a &amp; audio WAV.</span></a>
            <a href="#/tool/design-css-pro" class="hp-tile">${catTileHtml('design')}<strong>Design &amp; CSS Pro</strong><span>Live UI tokens, WCAG, 50–900 &amp; Glass/Neu/Brutal.</span></a>
            <a href="#/tool/security-files-pro" class="hp-tile">${catTileHtml('security')}<strong>Security Vault Pro</strong><span>AES-256, ECDSA Sign/Verify, SHA, PII &amp; hex lab.</span></a>
          </div>
          <div class="hp-foot"><span>Zero trackers · zero ads</span><a href="#/tools" class="inline-link">Explore all →</a></div>
        </aside>
      </div>

      <section>
        <div class="sec-head"><h2>${esc(t.quickActions)}</h2><span class="small muted">Jump straight into a working tool</span></div>
        <div class="quick-grid">${quickCards}</div>
      </section>

      <section class="two-col">
        <div class="card ws-card">
          <div class="sec-head" style="margin-bottom:10px"><h2 style="font-size:17px">${esc(t.recentTools)}</h2><a href="#/recent" class="inline-link small">All →</a></div>
          ${recentHtml}
        </div>
        <div class="card ws-card">
          <div class="sec-head" style="margin-bottom:10px"><h2 style="font-size:17px">${esc(t.yourFavorites)}</h2><a href="#/favorites" class="inline-link small">Manage →</a></div>
          ${favHtml}
        </div>
      </section>

      <section>
        <div class="sec-head"><h2>Top ${D.TOP_IDS.length} most used</h2><span class="small muted">Click any studio to launch locally</span></div>
        <div class="top-grid">${topHtml}</div>
      </section>

      <section>
        <div class="sec-head"><h2>${esc(t.commonTasks)}</h2></div>
        <div class="chip-row">${D.COMMON_TASKS.map((x) => `<a href="#/tool/${x.tool}" class="task-chip">${esc(x.label)}</a>`).join('')}</div>
      </section>

      <section>
        <div class="sec-head"><h2>Browse ${D.TOOLS.length} tools across ${D.CATS.length} categories</h2><a href="#/tools" class="inline-link">All ${D.TOOLS.length} tools →</a></div>
        <div class="cat-grid">${catCards}</div>
      </section>

      ${showcases}

      <section class="privacy-split">
        <div class="priv-dark">
          <span class="badge-pill badge-mint" style="align-self:flex-start">Privacy-first architecture</span>
          <h2>Nothing leaves your device.</h2>
          <p style="margin:0;color:rgba(243,240,232,0.75)">iSmartUtilityKit runs entirely inside your browser using native Web APIs and bundled offline JS libraries.</p>
          <div class="priv-checks">
            <div class="priv-check">✓ No file uploads</div>
            <div class="priv-check">✓ No account required</div>
            <div class="priv-check">✓ Full JSON backup/restore</div>
            <div class="priv-check">✓ Zero external CDN</div>
          </div>
          <div><a href="#/privacy" class="btn" style="background:var(--mint);color:#111;border-color:transparent">How it works →</a></div>
        </div>
        <div class="priv-light">
          <strong style="font-size:15px">Security &amp; Privacy tools</strong>
          <a href="#/tool/aes-encryptor" class="ws-row">${catTileHtml('security')}<div><strong>AES-256 Encryptor</strong><br><small class="muted">PBKDF2 + AES-GCM locally</small></div></a>
          <a href="#/tool/totp-generator" class="ws-row">${catTileHtml('security')}<div><strong>TOTP / 2FA Codes</strong><br><small class="muted">RFC 6238 Web Crypto HMAC</small></div></a>
          <a href="#/tool/password-generator" class="ws-row">${catTileHtml('security')}<div><strong>Password Generator</strong><br><small class="muted">Web Crypto CSPRNG</small></div></a>
          <a href="#/tool/duplicate-finder" class="ws-row">${catTileHtml('files')}<div><strong>Duplicate File Finder</strong><br><small class="muted">Local SHA-256 grouping</small></div></a>
        </div>
      </section>

      <section>
        <div class="sec-head"><h2>Frequently Asked Questions</h2></div>
        <div class="faq-list">${D.FAQS.map((f, i) => `<div class="faq-item"><button type="button" class="faq-q" data-fq="${i}"><span>${esc(f.q)}</span><span>+</span></button><div class="faq-a hidden" id="fq_${i}">${esc(f.a)}</div></div>`).join('')}</div>
      </section>

      <footer class="site-footer">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px">
          <div><strong style="font-size:16px">iSmartUtilityKit.</strong> <span class="muted">${D.TOOLS.length} tools · Nothing leaves your device.</span></div>
          <a href="#/tools" class="btn-yellow">Browse all ${D.TOOLS.length} tools</a>
        </div>
        <div class="footer-links">
          ${D.CATS.map((c) => `<a href="#/cat/${c.id}">${esc(catLabel(c.id))}</a>`).join('')}
        </div>
        <div class="small muted">iSmartUtilityKit v4.0 · Offline bundled with pdf-lib, pdf.js, JSZip, qrcode-generator, and gifenc. Zero runtime CDN dependencies.</div>
      </footer>
    </div>`;

    box.querySelector('#heroFileInp').onchange = (e) => routeFileToTool(e.target.files?.[0]);
    box.querySelector('#heroDropZone').onclick = (e) => { if (!e.target.closest('button, label, input')) box.querySelector('#heroFileInp').click(); };
    box.querySelector('#heroPasteBtn').onclick = async (e) => {
      e.stopPropagation();
      try {
        const txt = await navigator.clipboard.readText();
        if (!txt.trim()) return toast('Clipboard is empty');
        if (txt.trim().startsWith('{') || txt.trim().startsWith('[')) { navigate('#/tool/json-formatter'); toast('Opened JSON Studio'); }
        else if (txt.trim().startsWith('<')) { navigate('#/tool/xml-json'); toast('Opened XML Studio'); }
        else if (/^curl\s+/i.test(txt.trim())) { sendTo('http-curl', { curl: txt }, 'Opened cURL Converter'); }
        else { navigate('#/tool/text-cleaner'); toast('Opened Text Cleaner'); }
      } catch { toast('Press Ctrl+V to paste a file or text'); }
    };
    box.querySelectorAll('.faq-q').forEach((b) => b.onclick = () => {
      const a = box.querySelector(`#fq_${b.dataset.fq}`);
      const closed = a.classList.toggle('hidden');
      b.lastElementChild.textContent = closed ? '+' : '−';
    });
  }

  function renderAllTools(box, filterCat = null) {
    const base = filterCat ? D.toolsInCat(filterCat) : D.TOOLS;
    const cat = filterCat ? D.catById(filterCat) : null;
    box.innerHTML = `<div class="page-wrap">
      <div class="studio-head">
        <div>
          <h1 style="display:flex;align-items:center;gap:10px">${cat ? catTileHtml(cat.id, true) : ''} ${cat ? esc(catLabel(cat.id)) : `All ${D.TOOLS.length} Tools`}</h1>
          <p>${cat ? esc(cat.desc) : 'Every tool runs 100% locally in your browser with zero uploads.'}</p>
        </div>
        <input class="input" id="dirFilter" placeholder="Filter tools…" style="max-width:240px">
      </div>
      <div class="chip-row">
        <a href="#/tools" class="task-chip"${!filterCat ? ' style="background:var(--ink);color:var(--paper)"' : ''}>All (${D.TOOLS.length})</a>
        ${D.CATS.map((c) => `<a href="#/cat/${c.id}" class="task-chip"${filterCat === c.id ? ` style="background:${c.color};color:#111"` : ''}>${esc(catLabel(c.id))} (${D.toolsInCat(c.id).length})</a>`).join('')}
      </div>
      <div class="showcase-tools" id="dirGrid"></div>
    </div>`;
    const draw = () => {
      const q = (box.querySelector('#dirFilter').value || '').toLowerCase().trim();
      const list = base.filter((t) => !q || t.name.toLowerCase().includes(q) || t.desc.toLowerCase().includes(q));
      box.querySelector('#dirGrid').innerHTML = list.map((t) => {
        const c = D.catById(t.cat);
        return `<a href="#/tool/${t.id}" class="tool-card" style="--cat:${c.color}"><div style="display:flex;align-items:center;gap:10px">${catTileHtml(t.cat)}<strong>${esc(t.name)}</strong></div><p>${esc(t.desc)}</p><div class="tool-card-foot">${state.favs.includes(t.id) ? '★ Favorited · ' : ''}Open →</div></a>`;
      }).join('') || '<div class="empty-striped">No tools match that filter.</div>';
    };
    box.querySelector('#dirFilter').oninput = draw; draw();
  }

  const PRO_STUDIO_IDS = new Set([
    'photo-studio-pro', 'audio-studio-pro', 'media-video-pro',
    'data-studio-pro', 'dev-studio-pro', 'design-css-pro',
    'security-files-pro', 'pdf-workbench', 'pdf-editor',
    'html-builder', 'html-editor', 'api-tester',
    'word-processor', 'notes-pad', 'whiteboard-studio',
    'visio-studio', 'sticky-board', 'visual-mindmap',
    'org-chart-studio', 'media-recorder'
  ]);

  let toolFullscreen = false;
  let currentToolIsPro = false;

  function setToolFullscreen(on) {
    toolFullscreen = !!on;
    document.body.classList.toggle('tool-fullscreen', toolFullscreen);
    const tbBtn = $('tbFsBtn'), tbIco = $('tbFsIco'), tbLbl = $('tbFsLbl');
    if (tbBtn) tbBtn.classList.toggle('active', toolFullscreen);
    if (tbIco) tbIco.textContent = toolFullscreen ? '⤢' : '⛶';
    if (tbLbl) tbLbl.textContent = toolFullscreen ? 'Exit Full' : 'Full Screen';
    const hdBtn = document.getElementById('toolFsBtn');
    if (hdBtn) {
      hdBtn.classList.toggle('btn-dark', toolFullscreen);
      hdBtn.textContent = toolFullscreen ? '⤢ Exit Full Screen' : '⛶ Full Screen';
    }
    if (toolFullscreen && document.activeElement === hdBtn) tbBtn?.focus({ preventScroll: true });
  }

  function toggleToolFullscreen(force) {
    if (!document.body.classList.contains('tool-route')) return;
    setToolFullscreen(typeof force === 'boolean' ? force : !toolFullscreen);
  }

  window.PK_SHELL = { toggleToolFullscreen, isFullscreen: () => toolFullscreen };

  function renderToolPage(box, toolId) {
    const tool = D.toolById(toolId);
    if (!tool) { navigate('#/tools'); return; }
    const cat = D.catById(tool.cat);
    const isFav = state.favs.includes(tool.id);
    const isPro = PRO_STUDIO_IDS.has(tool.id);
    const isStarPro = tool.id.endsWith('-pro') || tool.id === 'pdf-workbench' || tool.id === 'pdf-editor' || tool.id === 'html-builder' || tool.id === 'html-editor';
    const related = D.toolsInCat(tool.cat).filter((x) => x.id !== tool.id);
    currentToolIsPro = isPro;
    recordRecent(tool.id);

    document.body.classList.add('tool-route');
    document.body.classList.toggle('pro-tool-route', isPro);
    if (isPro && window.innerWidth >= 860) $('shell').classList.add('pro-auto-rail');
    else $('shell').classList.remove('pro-auto-rail');
    const tbFs = $('tbFsBtn'); if (tbFs) tbFs.classList.remove('hidden');
    setToolFullscreen(toolFullscreen);

    $('tbCrumb').innerHTML = `<a href="#/cat/${cat.id}" class="inline-link">${esc(catLabel(cat.id))}</a><span class="tb-sep">/</span><strong>${esc(tool.name)}</strong>${isStarPro ? '<span class="pro-card-badge" style="margin-left:4px">PRO</span>' : ''}`;

    box.innerHTML = `<div class="page-wrap studio-shell tool-page-wrap${isPro ? ' is-pro-wrap' : ''}">
      <div class="studio-head studio-head-compact">
        <div class="studio-head-info" title="${esc(tool.desc)}">
          ${catTileHtml(cat.id)}
          <h1>${esc(tool.name)}</h1>
          ${isStarPro ? '<span class="pro-card-badge">PRO WORKBENCH</span>' : ''}
          <span class="studio-head-desc">${esc(tool.desc)}</span>
        </div>
        <div class="toolbar" style="flex-shrink:0;gap:6px">
          ${tool.cat === 'business' ? '<a href="#/hub" class="btn btn-sm">Business Hub</a>' : ''}
          <button type="button" class="btn btn-sm" id="toolFsBtn" title="Full-Screen Workspace (Alt+F · Esc exits)">${toolFullscreen ? '⤢ Exit Full Screen' : '⛶ Full Screen'}</button>
          <button type="button" class="btn btn-sm" id="favStarBtn">${isFav ? '★ Saved' : '☆ Favorite'}</button>
          <a href="#/cat/${cat.id}" class="btn btn-sm">More ${esc(catLabel(cat.id))}</a>
        </div>
      </div>
      <div id="toolMount"></div>
      <div class="status-bar tool-global-foot"><span>🟢 Runs locally in this browser · nothing uploaded</span><span>Category: ${esc(catLabel(cat.id))} · Press <kbd class="kbd">Alt</kbd>+<kbd class="kbd">F</kbd> for Full Screen</span></div>
      ${related.length ? `<section class="tool-related-sec"><div class="sec-head"><h2 style="font-size:16px">Related in ${esc(catLabel(cat.id))}</h2></div><div class="showcase-tools">${related.map((r) => `<a href="#/tool/${r.id}" class="tool-card" style="--cat:${cat.color}"><strong>${esc(r.name)}</strong><p>${esc(r.desc)}</p></a>`).join('')}</div></section>` : ''}
    </div>`;

    box.querySelector('#favStarBtn').onclick = () => toggleFav(tool.id);
    box.querySelector('#toolFsBtn').onclick = () => toggleToolFullscreen();

    const droppedFile = state.pendingFile; state.pendingFile = null;
    const handoff = state.handoff; state.handoff = null;
    const mount = box.querySelector('#toolMount');
    const runner = T[tool.id];
    if (runner) {
      runner(mount, { toast, downloadBlob, downloadText, esc, fmtBytes, droppedFile, handoff, sendTo, navigate, toggleFullscreen: toggleToolFullscreen });
    } else {
      mount.innerHTML = '<div class="studio-card">Studio not found.</div>';
    }
  }

  function renderRecent(box) {
    box.innerHTML = `<div class="page-wrap"><div class="studio-head"><div><h1>Recent Tools</h1><p>Stored locally in your browser.</p></div><button class="btn btn-danger btn-sm" id="clrRecBtn">Clear history</button></div>
      <div class="card ws-card">${state.recent.length ? `<div class="ws-list">${state.recent.map((r) => { const t = D.toolById(r.id); return t ? `<a href="#/tool/${t.id}" class="ws-row">${catTileHtml(t.cat)}<strong>${esc(t.name)}</strong><small>${new Date(r.ts).toLocaleString()}</small></a>` : ''; }).join('')}</div>` : '<div class="empty-striped">No recently used tools yet.</div>'}</div></div>`;
    box.querySelector('#clrRecBtn').onclick = () => { state.recent = []; save(KEYS.recent, []); renderRecent(box); toast('Cleared recent tools'); };
  }

  function renderFavorites(box) {
    box.innerHTML = `<div class="page-wrap"><div class="studio-head"><div><h1>Favorites</h1><p>Your pinned local tools.</p></div></div>
      <div class="showcase-tools">${state.favs.map((id) => { const t = D.toolById(id); if (!t) return ''; const c = D.catById(t.cat); return `<a href="#/tool/${t.id}" class="tool-card" style="--cat:${c.color}"><div style="display:flex;align-items:center;gap:10px">${catTileHtml(t.cat)}<strong>${esc(t.name)}</strong></div><p>${esc(t.desc)}</p></a>`; }).join('') || '<div class="empty-striped">No favorites yet — click ☆ Favorite on any tool.</div>'}</div></div>`;
  }

  function renderSettings(box) {
    let usedBytes = 0;
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); usedBytes += (k.length + (localStorage.getItem(k) || '').length) * 2; } } catch {}
    box.innerHTML = `<div class="page-wrap">
      <div class="studio-head"><div><h1>Settings &amp; Workspace Backup</h1><p>Preferences, Brand Kit, clients, catalog &amp; drafts live solely in your browser.</p></div></div>
      <div class="studio-card">
        <strong>Theme</strong>
        <div class="toolbar">
          ${['light', 'dark', 'system'].map((m) => `<button class="btn${state.theme === m ? ' btn-dark' : ''}" data-th="${m}">${m.charAt(0).toUpperCase() + m.slice(1)}</button>`).join('')}
        </div>
        <label class="check-row"><input type="checkbox" id="setRecOn"${state.recentOn ? ' checked' : ''}>Track recently used tools</label>
        <label class="check-row"><input type="checkbox" id="setCol"${state.collapsed ? ' checked' : ''}>Collapse desktop sidebar rail</label>
        <div class="card" style="padding:12px;background:var(--surface-2);display:flex;flex-direction:column;gap:8px">
          <strong>Backup &amp; Restore Entire Workspace</strong>
          <p class="small muted" style="margin:0">Export Brand Kit, Client Directory, Product Catalog, Saved Drafts, Document Counters, Favorites &amp; Settings as one JSON file.</p>
          <div class="toolbar">
            <button type="button" class="btn btn-sm btn-yellow" id="bkExportBtn">Export Backup JSON</button>
            <label class="btn btn-sm">Import Backup JSON<input type="file" accept="application/json,.json" id="bkImportInp" class="sr-only"></label>
            <a href="#/hub" class="btn btn-sm">Open Business Hub →</a>
          </div>
        </div>
        <div class="status-bar"><span>Local storage used: <strong>${fmtBytes(usedBytes)}</strong></span><button class="btn btn-sm btn-danger" id="eraseAllBtn">Erase all local data</button></div>
      </div>
    </div>`;
    box.querySelectorAll('[data-th]').forEach((b) => b.onclick = () => { applyTheme(b.dataset.th); renderSettings(box); });
    box.querySelector('#setRecOn').onchange = (e) => { state.recentOn = e.target.checked; save(KEYS.recentOn, state.recentOn); };
    box.querySelector('#setCol').onchange = (e) => { state.collapsed = e.target.checked; save(KEYS.collapsed, state.collapsed); renderSidebar('settings'); };
    box.querySelector('#bkExportBtn').onclick = exportWorkspaceBackup;
    box.querySelector('#bkImportInp').onchange = (e) => { const f = e.target.files?.[0]; if (f) importWorkspaceBackup(f); e.target.value = ''; };
    box.querySelector('#eraseAllBtn').onclick = () => { try { localStorage.clear(); } catch {} state.favs = []; state.recent = []; toast('All local data erased'); renderSettings(box); };
  }

  function renderAbout(box) {
    box.innerHTML = `<div class="page-wrap"><div class="studio-card">
      <h1 style="margin:0">About iSmartUtilityKit v4.0</h1>
      <p style="margin:0;color:var(--ink-2)">An all-in-one, local-first utility suite featuring <strong>${D.TOOLS.length} working client-side studios</strong> across ${D.CATS.length} categories, a shared <strong>Business CRM Hub</strong> (clients, product catalog, saved drafts, auto-numbering), real <strong>PDF Protect/Unlock</strong>, real <strong>.docx Word Studio</strong>, <strong>Notespad</strong>, separate visual diagram tools, one-click <strong>Tool Chaining</strong>, full JSON backup/restore, and zero external CDN dependencies.</p>
      <div class="ws-list">
        <div class="ws-row"><strong>PDF creation, forms &amp; numbering</strong><span class="mono small">pdf-lib (vendored offline)</span></div>
        <div class="ws-row"><strong>PDF protect &amp; lossless unlock</strong><span class="mono small">Pure-JS ISO 32000-1 RC4-128 + pdf.js AES fallback</span></div>
        <div class="ws-row"><strong>PDF render, thumbnails &amp; text</strong><span class="mono small">pdf.js v3 + inline worker (vendored offline)</span></div>
        <div class="ws-row"><strong>Word (.docx), ZIP &amp; batch archives</strong><span class="mono small">JSZip (vendored offline)</span></div>
        <div class="ws-row"><strong>QR, barcodes &amp; GIF</strong><span class="mono small">qrcode-generator · pure-JS barcode · gifenc</span></div>
        <div class="ws-row"><strong>Security, Media &amp; Graphics</strong><span class="mono small">Web Crypto (AES-GCM/TOTP/SHA) · MediaRecorder · Canvas</span></div>
      </div>
      <div class="small muted">Intentional limits (no fake stubs): full TeX Live WASM compilation (~50–100 MB) and cracking unknown PDF passwords are excluded from this offline build.</div>
    </div></div>`;
  }

  function renderPrivacy(box) {
    box.innerHTML = `<div class="page-wrap"><div class="studio-card">
      <h1 style="margin:0">Privacy Architecture</h1>
      <p style="margin:0;color:var(--ink-2)">Zero backend servers, zero file uploads, zero cookies, zero tracking scripts. External remote images in Markdown are blocked by default, SVG scripts/event handlers are stripped before rasterization, and AES-256 / TOTP secrets stay strictly in browser RAM.</p>
      <div class="priv-checks" style="color:var(--ink)">
        <div class="card" style="padding:12px"><strong>1. In-memory processing</strong><br><span class="small muted">Blobs, PDFs &amp; keys live strictly in RAM.</span></div>
        <div class="card" style="padding:12px"><strong>2. localStorage only</strong><br><span class="small muted">Only Brand Kit, CRM, drafts &amp; preferences persist.</span></div>
        <div class="card" style="padding:12px"><strong>3. Zero external CDNs</strong><br><span class="small muted">Works completely offline once loaded.</span></div>
        <div class="card" style="padding:12px"><strong>4. Backup &amp; instant erase</strong><br><span class="small muted">Export JSON or wipe everything from Settings.</span></div>
      </div>
    </div></div>`;
  }

  // ==================== Routing ====================
  function renderRoute() {
    const raw = window.location.hash.replace(/^#\/?/, '').split('?')[0];
    const parts = raw.split('/').filter(Boolean);
    const box = $('viewContainer');
    $('sidebar').classList.remove('mobile-open');
    $('sbBackdrop').classList.add('hidden');
    if (parts[0] !== 'tool') {
      currentToolIsPro = false;
      document.body.classList.remove('tool-route', 'pro-tool-route');
      $('shell').classList.remove('pro-auto-rail');
      setToolFullscreen(false);
      const tbFs = $('tbFsBtn'); if (tbFs) tbFs.classList.add('hidden');
    }

    if (parts.length === 0) {
      $('tbCrumb').innerHTML = `<strong>Dashboard</strong><span class="tb-sep">|</span><span class="small"><kbd class="kbd">Ctrl</kbd> <kbd class="kbd">K</kbd> search · <kbd class="kbd">?</kbd> keys</span>`;
      renderHome(box);
      renderSidebar('');
    } else if (parts[0] === 'tools') {
      $('tbCrumb').innerHTML = `<strong>All ${D.TOOLS.length} tools</strong>`;
      renderAllTools(box, null);
      renderSidebar('tools');
    } else if (parts[0] === 'hub') {
      $('tbCrumb').innerHTML = `<strong>Business Hub</strong><span class="tb-sep">|</span><span class="small muted">Clients, Catalog &amp; Drafts</span>`;
      if (window.PK_CRM?.renderHub) window.PK_CRM.renderHub(box, { toast, downloadBlob, downloadText, esc, fmtBytes, sendTo, navigate });
      else box.innerHTML = '<div class="page-wrap"><div class="studio-card">Business Hub module unavailable.</div></div>';
      renderSidebar('hub');
    } else if (parts[0] === 'cat' && parts[1]) {
      const c = D.catById(parts[1]);
      $('tbCrumb').innerHTML = `<a href="#/tools" class="inline-link">Tools</a><span class="tb-sep">/</span><strong>${esc(catLabel(c.id))}</strong>`;
      renderAllTools(box, parts[1]);
      renderSidebar(`cat/${parts[1]}`);
    } else if (parts[0] === 'tool' && parts[1]) {
      renderToolPage(box, parts[1]);
      renderSidebar(`tool/${parts[1]}`);
    } else if (parts[0] === 'recent') {
      $('tbCrumb').innerHTML = `<strong>Recent</strong>`;
      renderRecent(box); renderSidebar('recent');
    } else if (parts[0] === 'favorites') {
      $('tbCrumb').innerHTML = `<strong>Favorites</strong>`;
      renderFavorites(box); renderSidebar('favorites');
    } else if (parts[0] === 'settings') {
      $('tbCrumb').innerHTML = `<strong>Settings</strong>`;
      renderSettings(box); renderSidebar('settings');
    } else if (parts[0] === 'about') {
      $('tbCrumb').innerHTML = `<strong>About</strong>`;
      renderAbout(box); renderSidebar('about');
    } else if (parts[0] === 'privacy') {
      $('tbCrumb').innerHTML = `<strong>Privacy</strong>`;
      renderPrivacy(box); renderSidebar('privacy');
    } else {
      navigate('#/');
    }
    try { window.scrollTo({ top: 0, behavior: 'instant' }); } catch { window.scrollTo(0, 0); }
    $('mainScroll').scrollTop = 0;
  }

  // ==================== Ctrl+K Search + Quick Actions ====================
  function openCmd() {
    $('kbBackdrop').classList.add('hidden');
    $('cmdBackdrop').classList.remove('hidden');
    $('cmdInput').value = ''; state.cmdIdx = 0;
    renderCmd(); setTimeout(() => $('cmdInput').focus(), 20);
  }
  function closeCmd() { $('cmdBackdrop').classList.add('hidden'); }
  function openKb() { closeCmd(); $('kbBackdrop').classList.remove('hidden'); }
  function closeKb() { $('kbBackdrop').classList.add('hidden'); }

  function getQuickActions() {
    return [
      { kind: 'action', name: 'Protect PDF with Password', desc: 'Encrypt PDFs offline with RC4-128 & print/copy permissions', tag: 'Action', run: () => navigate('#/tool/pdf-protect') },
      { kind: 'action', name: 'Unlock PDF (Remove Password)', desc: 'Decrypt password-protected PDFs locally using the valid password', tag: 'Action', run: () => navigate('#/tool/pdf-unlock') },
      { kind: 'action', name: 'New Word Document (.docx)', desc: 'Rich editor with tables, Outline, headers/footers & .docx export', tag: 'Action', run: () => navigate('#/tool/word-processor') },
      { kind: 'action', name: 'New Note (Notespad)', desc: 'Fast offline Notepad with tags, pin, Checklist & PDF export', tag: 'Action', run: () => navigate('#/tool/notes-pad') },
      { kind: 'action', name: 'New API Request (REST / SOAP)', desc: 'Open HTTP/REST/SOAP client with WSDL parser, Tests & Mock Echo', tag: 'Action', run: () => navigate('#/tool/api-tester') },
      { kind: 'action', name: 'New HTML Page (Canvas Builder)', desc: 'Drag-and-drop 44 components & 12 templates in Flow or Free Canvas', tag: 'Action', run: () => navigate('#/tool/html-builder') },
      { kind: 'action', name: 'Upload & Edit HTML File', desc: 'Open HTML File Editor (Split/Visual/Code, DOM, CSS vars, SEO audit)', tag: 'Action', run: () => navigate('#/tool/html-editor') },
      { kind: 'action', name: 'New Whiteboard', desc: 'Open clean freehand whiteboard with Save, Drafts & Focus Mode', tag: 'Action', run: () => navigate('#/tool/whiteboard-studio') },
      { kind: 'action', name: 'New Visio Flowchart / Architecture', desc: '19 stencils, smart elbow connectors, swimlanes & SVG/PDF', tag: 'Action', run: () => navigate('#/tool/visio-studio') },
      { kind: 'action', name: 'New Sticky / Retro / SWOT Board', desc: 'Pastel sticky notes, stickers, Retro & SWOT matrices', tag: 'Action', run: () => navigate('#/tool/sticky-board') },
      { kind: 'action', name: 'New Visual Mind Map', desc: 'Drag-and-drop curved branch mind map with + Child Node', tag: 'Action', run: () => navigate('#/tool/visual-mindmap') },
      { kind: 'action', name: 'New Org Chart', desc: 'Visual reporting hierarchy with Save, Drafts & Export', tag: 'Action', run: () => navigate('#/tool/org-chart-studio') },
      { kind: 'action', name: 'New Invoice', desc: 'Open Invoice Generator with Brand Kit & UPI QR', tag: 'Action', run: () => navigate('#/tool/invoice-generator') },
      { kind: 'action', name: 'New Quotation / Estimate', desc: 'Create a quote and convert to invoice in 1 click', tag: 'Action', run: () => navigate('#/tool/quote-generator') },
      { kind: 'action', name: 'Open Business Hub', desc: 'Manage saved clients, product catalog & document drafts', tag: 'Action', run: () => navigate('#/hub') },
      { kind: 'action', name: 'Toggle Light / Dark Theme', desc: 'Switch color mode immediately', tag: 'Action', run: () => applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark') },
      { kind: 'action', name: 'Export Workspace Backup JSON', desc: 'Download Brand Kit, CRM, drafts & settings', tag: 'Action', run: exportWorkspaceBackup },
      { kind: 'action', name: 'Keyboard Shortcuts', desc: 'Open keyboard shortcuts cheat sheet', tag: 'Action', run: openKb }
    ];
  }

  function renderCmd() {
    const q = $('cmdInput').value.toLowerCase().trim();
    const actions = getQuickActions().filter((a) => !q || a.name.toLowerCase().includes(q) || a.desc.toLowerCase().includes(q));
    const tools = D.TOOLS.filter((t) => !q || t.name.toLowerCase().includes(q) || t.desc.toLowerCase().includes(q) || t.cat.includes(q)).map((t) => ({ kind: 'tool', tool: t }));
    state.cmdItems = [...actions.slice(0, q ? 6 : 3), ...tools];
    state.cmdIdx = Math.min(state.cmdIdx, Math.max(0, state.cmdItems.length - 1));
    $('cmdResults').innerHTML = state.cmdItems.map((it, i) => {
      if (it.kind === 'action') {
        return `<div class="cmd-row${i === state.cmdIdx ? ' selected' : ''}" data-i="${i}" style="cursor:pointer">
          <span class="cat-tile" style="background:var(--yellow)">⚡</span>
          <div><strong>${esc(it.name)}</strong><div class="small muted">${esc(it.desc)}</div></div>
          <small>${it.tag}</small>
        </div>`;
      }
      const t = it.tool;
      return `<a href="#/tool/${t.id}" class="cmd-row${i === state.cmdIdx ? ' selected' : ''}" data-i="${i}">
        ${catTileHtml(t.cat)}
        <div><strong>${esc(t.name)}</strong><div class="small muted">${esc(t.desc)}</div></div>
        <small>${esc(catLabel(t.cat))}</small>
      </a>`;
    }).join('') || '<div class="empty-striped" style="margin:10px">No matching tools or actions.</div>';
    $('cmdResults').querySelectorAll('[data-i]').forEach((el) => el.onclick = () => {
      const it = state.cmdItems[+el.dataset.i];
      closeCmd();
      if (it?.kind === 'action') it.run();
    });
  }

  // ==================== Wire Shell Events ====================
  function init() {
    $('langPopover').innerHTML = [['en','English (EN)'],['es','Español (ES)'],['fr','Français (FR)'],['de','Deutsch (DE)'],['hi','हिन्दी (HI)']]
      .map(([c, lbl]) => `<button type="button" data-l="${c}">${lbl}</button>`).join('');
    $('langPopover').querySelectorAll('button').forEach((b) => b.onclick = () => applyLang(b.dataset.l));

    $('langBtn').onclick = (e) => { e.stopPropagation(); $('localPopover').classList.add('hidden'); $('langPopover').classList.toggle('hidden'); };
    $('localBtn').onclick = (e) => { e.stopPropagation(); $('langPopover').classList.add('hidden'); $('localPopover').classList.toggle('hidden'); };
    $('localHowLink').onclick = () => $('localPopover').classList.add('hidden');
    document.addEventListener('click', (e) => { if (!e.target.closest('.pop-wrap')) { $('langPopover').classList.add('hidden'); $('localPopover').classList.add('hidden'); } });

    $('themeBtn').onclick = () => applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    if ($('tbFsBtn')) $('tbFsBtn').onclick = () => toggleToolFullscreen();
    $('kbHelpBtn').onclick = openKb;
    $('kbCloseBtn').onclick = closeKb;
    $('kbBackdrop').onclick = (e) => { if (e.target === $('kbBackdrop')) closeKb(); };
    $('sbCollapseBtn').onclick = () => {
      if ($('shell').classList.contains('pro-auto-rail')) {
        $('shell').classList.remove('pro-auto-rail');
        state.collapsed = false;
      } else {
        state.collapsed = !state.collapsed;
      }
      save(KEYS.collapsed, state.collapsed);
      $('shell').classList.toggle('collapsed', state.collapsed);
    };
    $('mobileNavBtn').onclick = () => { $('sidebar').classList.add('mobile-open'); $('sbBackdrop').classList.remove('hidden'); };
    $('sbBackdrop').onclick = () => { $('sidebar').classList.remove('mobile-open'); $('sbBackdrop').classList.add('hidden'); };

    $('sbSearchBtn').onclick = openCmd;
    $('cmdBackdrop').onclick = (e) => { if (e.target === $('cmdBackdrop')) closeCmd(); };
    $('cmdInput').oninput = () => { state.cmdIdx = 0; renderCmd(); };
    document.addEventListener('keydown', (e) => {
      const inInput = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '');
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openCmd(); return; }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'l') { e.preventDefault(); applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'); return; }
      if (e.altKey && e.key.toLowerCase() === 'f') { e.preventDefault(); toggleToolFullscreen(); return; }
      if (e.altKey && e.key.toLowerCase() === 'h') { e.preventDefault(); navigate('#/'); return; }
      if (e.altKey && e.key.toLowerCase() === 'b') { e.preventDefault(); navigate('#/hub'); return; }
      if (e.key === '?' && !inInput) { e.preventDefault(); if ($('kbBackdrop').classList.contains('hidden')) openKb(); else closeKb(); return; }
      if (e.key === 'Escape') {
        const hadOverlay = !$('cmdBackdrop').classList.contains('hidden') || !$('kbBackdrop').classList.contains('hidden') || !$('langPopover').classList.contains('hidden') || !$('localPopover').classList.contains('hidden') || !!document.querySelector('.pro-modal-bg,.ped-modal-backdrop,.is-expanded');
        closeCmd(); closeKb(); $('langPopover').classList.add('hidden'); $('localPopover').classList.add('hidden');
        if (!hadOverlay && toolFullscreen) toggleToolFullscreen(false);
        return;
      }
      if ($('cmdBackdrop').classList.contains('hidden')) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); state.cmdIdx = Math.min(state.cmdItems.length - 1, state.cmdIdx + 1); renderCmd(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); state.cmdIdx = Math.max(0, state.cmdIdx - 1); renderCmd(); }
      else if (e.key === 'Enter' && state.cmdItems[state.cmdIdx]) {
        e.preventDefault();
        const it = state.cmdItems[state.cmdIdx]; closeCmd();
        if (it.kind === 'action') it.run(); else navigate(`#/tool/${it.tool.id}`);
      }
    });

    // Global drag & drop Universal Router
    let dragDepth = 0;
    window.addEventListener('dragenter', (e) => { if (e.dataTransfer?.types?.includes('Files')) { dragDepth++; $('dropOverlay').classList.remove('hidden'); } });
    window.addEventListener('dragover', (e) => { if (e.dataTransfer?.types?.includes('Files')) e.preventDefault(); });
    window.addEventListener('dragleave', () => { dragDepth = Math.max(0, dragDepth - 1); if (dragDepth === 0) $('dropOverlay').classList.add('hidden'); });
    window.addEventListener('drop', (e) => {
      dragDepth = 0; $('dropOverlay').classList.add('hidden');
      const f = e.dataTransfer?.files?.[0];
      if (f) { e.preventDefault(); routeFileToTool(f); }
    });

    const cmdLbl = $('cmdCountLabel'); if (cmdLbl) cmdLbl.textContent = `${D.TOOLS.length} tools · runs locally`;
    const sbCta = $('sbBrowseCta'); if (sbCta && sbCta.lastChild) sbCta.lastChild.textContent = ` Browse ${D.TOOLS.length} tools`;
    window.addEventListener('hashchange', renderRoute);
    applyTheme(state.theme);
    applyLang(state.lang, false);
    renderRoute();
  }

  init();
})();
