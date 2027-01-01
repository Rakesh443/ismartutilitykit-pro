/* iSmartUtilityKit v4.0 — HTML File Editor & Visual Studio (Upload .html/.htm, Split/Visual/Code views, sandboxed click-to-edit DOM inspector, double-click inline text edit, live CSS & :root variables, global color swap, 44-component injector, Find/Replace, Image/Link asset manager, SEO/A11y audit, Beautify/Minify, Drafts, Export .html/.ZIP) */
(() => {
  'use strict';
  const T = (window.PK_TOOLS = window.PK_TOOLS || {});
  const DRAFTS_KEY = 'isk_html_editor_drafts_v1';

  const getShared = () => window.PK_HTML_SHARED;
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const slugify = (s) => String(s || 'edited-page').toLowerCase().replace(/\.html?$/i, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'edited-page';

  const INSPECT_STYLE = `
    [data-isk-id] { transition: outline-color .08s; }
    .isk-hover-el { outline: 1.5px dashed #0ea5e9 !important; outline-offset: 1px !important; cursor: crosshair !important; }
    .isk-sel-el { outline: 2px solid #3554f5 !important; outline-offset: 1px !important; }
    [data-isk-hidden="1"] { opacity: 0.28 !important; }
  `;

  function beautifyHtml(raw) {
    const voidTags = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
    const keepRaw = [];
    const masked = String(raw || '').replace(/<(pre|style|script|textarea)\b[^>]*>[\s\S]*?<\/\1>/gi, (m) => {
      keepRaw.push(m);
      return `<!--__RAW_${keepRaw.length - 1}__-->`;
    });
    const tokens = masked.replace(/>\s+</g, '><').match(/<!--[\s\S]*?-->|<![^>]*>|<\/?[a-zA-Z0-9:-]+(?:\s[^>]*)?\/?>|[^<]+/g) || [];
    let indent = 0;
    const out = [];
    for (const tok of tokens) {
      const t = tok.trim(); if (!t) continue;
      if (/^<\//.test(t)) { indent = Math.max(0, indent - 1); out.push('  '.repeat(indent) + t); }
      else if (/^<!--/.test(t) || /^<!/.test(t) || /\/>$/.test(t)) { out.push('  '.repeat(indent) + t); }
      else if (/^<([a-zA-Z0-9:-]+)/.test(t)) {
        const tag = RegExp.$1.toLowerCase();
        out.push('  '.repeat(indent) + t);
        if (!voidTags.has(tag)) indent++;
      } else {
        out.push('  '.repeat(indent) + t);
      }
    }
    return out.join('\n').replace(/<!--__RAW_(\d+)__-->/g, (_, i) => keepRaw[Number(i)] || '') + '\n';
  }

  function minifyHtml(raw) {
    const keepRaw = [];
    const masked = String(raw || '').replace(/<(pre|textarea|script)\b[^>]*>[\s\S]*?<\/\1>/gi, (m) => {
      keepRaw.push(m);
      return `<!--__RAW_${keepRaw.length - 1}__-->`;
    });
    return masked
      .replace(/<!--(?!__RAW_)[\s\S]*?-->/g, '')
      .replace(/<style\b([^>]*)>([\s\S]*?)<\/style>/gi, (_, attrs, css) => `<style${attrs}>${css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/\s*([{}:;,])\s*/g, '$1').trim()}</style>`)
      .replace(/>\s+</g, '><')
      .replace(/\s{2,}/g, ' ')
      .trim()
      .replace(/<!--__RAW_(\d+)__-->/g, (_, i) => keepRaw[Number(i)] || '');
  }

  function expandHex3(h) {
    if (h.length === 4) return '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3];
    return h.toLowerCase();
  }

  function extractHexColors(html) {
    const hits = new Set();
    const re = /#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g;
    let m; while ((m = re.exec(html)) !== null) hits.add(expandHex3(m[0]));
    return [...hits].slice(0, 28);
  }

  function extractCssVars(doc) {
    const vars = [];
    const seen = new Set();
    doc.querySelectorAll('style').forEach((st) => {
      if (st.id === 'isk-inspect-style') return;
      const re = /(--[a-zA-Z0-9_-]+)\s*:\s*([^;{}]+);/g;
      let m;
      while ((m = re.exec(st.textContent || '')) !== null) {
        if (!seen.has(m[1])) { seen.add(m[1]); vars.push({ name: m[1], val: m[2].trim() }); }
      }
    });
    return vars.slice(0, 24);
  }

  function rgbToHex(rgb) {
    const m = String(rgb || '').match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (!m) return '';
    return '#' + [1, 2, 3].map((i) => Math.max(0, Math.min(255, Number(m[i]))).toString(16).padStart(2, '0')).join('');
  }

  function starterHtml() {
    const S = getShared();
    if (S?.makeTemplate && S?.compileExport) {
      const tpl = S.makeTemplate('saas');
      return S.compileExport({ layout: tpl.layout, freeHeight: tpl.freeHeight, page: Object.assign({ desc: 'Editable HTML document', lang: 'en', faviconEmoji: '✎', font: S.FONTS[0][1], maxWidth: 1120, includeReset: true, responsive: true, cssMode: 'classes', minifyCss: false }, tpl.page), nodes: tpl.nodes }, 'single').singleHtml;
    }
    return `<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8" />\n  <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n  <title>Editable Page</title>\n  <style>\n    :root { --primary: #3554f5; --bg: #f8fafc; --text: #0f172a; }\n    body { font-family: system-ui, sans-serif; background: var(--bg); color: var(--text); margin: 0; padding: 32px; }\n    .card { max-width: 680px; margin: 0 auto; background: #fff; padding: 32px; border-radius: 16px; border: 1px solid #e2e8f0; }\n    .btn { display: inline-block; background: var(--primary); color: #fff; padding: 10px 20px; border-radius: 10px; text-decoration: none; font-weight: 700; }\n  </style>\n</head>\n<body>\n  <main class="card">\n    <h1>Upload or edit any HTML file</h1>\n    <p>Click any element in the live preview to change its text, colors, typography, spacing, images, or inject new components.</p>\n    <a class="btn" href="#start">Get Started →</a>\n  </main>\n</body>\n</html>\n`;
  }

  // ==================== Tool Mount ====================
  T['html-editor'] = (box, ctx) => {
    const S = getShared();
    const state = {
      filename: 'index.html',
      html: ctx.handoff?.html || starterHtml(),
      viewMode: 'split', // 'split' | 'visual' | 'code'
      codeTab: 'full',   // 'full' | 'body' | 'css' | 'head'
      leftTab: 'dom',    // 'dom' | 'insert' | 'css' | 'assets'
      viewport: 'desktop',
      inspectOn: true,
      selectedId: null,
      insertPos: 'after', // 'before' | 'after' | 'inside'
      insertQuery: '',
      history: [],
      future: [],
      scriptMap: new Map(),
      scriptCount: 0,
      inlineHandlersRemoved: 0
    };
    if (ctx.handoff?.name) state.filename = ctx.handoff.name;

    const pushHistory = () => {
      state.history.push(state.html);
      if (state.history.length > 35) state.history.shift();
      state.future = [];
      updateUndoBtns();
    };
    const loadDrafts = () => { try { return JSON.parse(localStorage.getItem(DRAFTS_KEY) || '[]'); } catch { return []; } };
    const saveDrafts = (arr) => { try { localStorage.setItem(DRAFTS_KEY, JSON.stringify(arr)); } catch {} };

    box.innerHTML = `<div class="pro-shell he-shell">
      <div class="pro-topbar">
        <div class="toolbar" style="gap:6px">
          <strong style="font-size:13px">HTML File Editor</strong>
          <span class="pro-card-badge">VISUAL + CODE</span>
          <label class="btn btn-sm btn-yellow" style="cursor:pointer" title="Upload .html, .htm, or .txt file">
            ↑ Upload HTML
            <input type="file" id="heFileInp" accept=".html,.htm,.xhtml,.txt,text/html" class="sr-only">
          </label>
          <div class="hb-seg" role="group" aria-label="Editor view mode">
            <button type="button" data-vm="split" class="active">Split</button>
            <button type="button" data-vm="visual">Visual</button>
            <button type="button" data-vm="code">Code</button>
          </div>
          <div class="hb-seg" role="group" aria-label="Viewport width">
            <button type="button" data-evp="desktop" class="active" title="Desktop">🖥</button>
            <button type="button" data-evp="tablet" title="Tablet 768px">▭</button>
            <button type="button" data-evp="mobile" title="Mobile 375px">▯</button>
          </div>
        </div>
        <div class="toolbar" style="gap:5px">
          <select class="select" id="heTplSel" style="width:auto;padding:5px 7px;font-size:11.5px" title="Load template">
            <option value="">Templates…</option>
            ${(S?.TEMPLATE_LIST || []).map(([k, l]) => `<option value="${k}">${esc(l)}</option>`).join('')}
          </select>
          <button type="button" class="wb-btn active" id="heInspectBtn" title="Toggle click-to-select in preview">⌖ Inspect</button>
          <button type="button" class="wb-btn" id="heUndo" title="Undo (Ctrl+Z)" disabled>↶</button>
          <button type="button" class="wb-btn" id="heRedo" title="Redo (Ctrl+Y)" disabled>↷</button>
          <button type="button" class="btn btn-sm" id="heToBuilder" title="Open Canvas Generator">⊞ Builder</button>
          <button type="button" class="btn btn-sm" id="heExpandBtn" title="Expand studio (Esc exits)">⛶ Expand</button>
          <button type="button" class="btn btn-sm" id="heDraftsBtn">Drafts</button>
          <button type="button" class="btn btn-sm" id="heZipBtn">.ZIP</button>
          <button type="button" class="btn btn-sm btn-yellow" id="heExportBtn">Export .html</button>
        </div>
      </div>

      <div class="he-work vm-split" id="heWork">
        <!-- Left Multi-Tool Rail -->
        <aside class="he-left">
          <div class="pro-panel-tabs">
            <button type="button" class="pro-ptab active" data-ltab="dom">DOM</button>
            <button type="button" class="pro-ptab" data-ltab="insert">Insert</button>
            <button type="button" class="pro-ptab" data-ltab="css">CSS</button>
            <button type="button" class="pro-ptab" data-ltab="assets">SEO</button>
          </div>
          <div id="heLeftBody" class="he-scroll-body"></div>
        </aside>

        <!-- Center Code + Visual Preview -->
        <div class="he-center" id="heCenter">
          <div class="he-code-pane" id="heCodePane">
            <div class="he-pane-bar">
              <div class="hb-seg">
                <button type="button" data-ctab="full" class="active">Full</button>
                <button type="button" data-ctab="body">Body</button>
                <button type="button" data-ctab="css">CSS</button>
                <button type="button" data-ctab="head">Head</button>
              </div>
              <div class="toolbar" style="gap:4px">
                <button type="button" class="wb-btn" id="heFormatBtn" title="Format / Beautify HTML">Format</button>
                <button type="button" class="wb-btn" id="heMinifyBtn" title="Minify HTML & CSS">Minify</button>
                <button type="button" class="wb-btn" id="heCopyBtn" title="Copy current code">Copy</button>
              </div>
            </div>
            <div class="he-editor-wrap">
              <div class="he-gutter mono" id="heGutter" aria-hidden="true">1</div>
              <textarea class="he-code-ta mono" id="heCodeTa" spellcheck="false" aria-label="HTML source code"></textarea>
            </div>
          </div>

          <div class="he-preview-pane" id="hePreviewPane">
            <div class="he-pane-bar">
              <span class="small"><strong>Live Preview</strong> <span class="muted" id="heScriptNote">· sandboxed</span></span>
              <span class="small muted">Click to inspect · Dbl-click text</span>
            </div>
            <div class="he-pv-scroll">
              <div class="he-pv-frame vp-desktop" id="hePvWrap">
                <iframe id="heFrame" sandbox="allow-same-origin" title="Editable HTML preview"></iframe>
              </div>
            </div>
          </div>
        </div>

        <!-- Right Element Inspector -->
        <aside class="pro-panel" aria-label="Element Inspector">
          <div class="he-ins-title"><span>Element Inspector</span><span class="small mono muted" id="heSelTag">none</span></div>
          <div id="heRightBody" class="he-scroll-body"></div>
        </aside>
      </div>

      <div class="pro-status">
        <span id="heStatusLeft">${esc(state.filename)} · Ready</span>
        <span id="heStatusRight" class="mono">0 KB</span>
      </div>
    </div>`;

    const q = (s) => box.querySelector(s);
    const frame = q('#heFrame');
    const codeTa = q('#heCodeTa');
    const gutter = q('#heGutter');

    const updateUndoBtns = () => {
      if (q('#heUndo')) q('#heUndo').disabled = !state.history.length;
      if (q('#heRedo')) q('#heRedo').disabled = !state.future.length;
    };

    const updateGutter = () => {
      const lines = (codeTa.value.match(/\n/g) || []).length + 1;
      gutter.textContent = Array.from({ length: Math.min(lines, 4000) }, (_, i) => i + 1).join('\n');
    };

    // Safely strip scripts/handlers for live preview while preserving exact original blocks for export
    function preparePreviewSrcdoc(rawHtml) {
      state.scriptMap = new Map();
      state.scriptCount = 0;
      state.inlineHandlersRemoved = 0;
      let idx = 0;
      // Preserve <script> blocks via unique comment placeholders
      const doc = new DOMParser().parseFromString(String(rawHtml || ''), 'text/html');
      doc.querySelectorAll('script').forEach((sc) => {
        const key = `ISK_SCRIPT_${idx++}`;
        state.scriptMap.set(key, sc.outerHTML);
        sc.replaceWith(doc.createComment(key));
      });
      state.scriptCount = idx;
      // Strip inline event handlers on preview DOM
      doc.querySelectorAll('*').forEach((el) => {
        for (const attr of [...el.attributes]) {
          if (attr.name.toLowerCase().startsWith('on')) { el.removeAttribute(attr.name); state.inlineHandlersRemoved++; }
          if ((attr.name === 'href' || attr.name === 'src') && /^\s*javascript:/i.test(attr.value || '')) {
            el.setAttribute(attr.name, '#');
          }
        }
      });
      // Inject inspector helper CSS
      const st = doc.createElement('style');
      st.id = 'isk-inspect-style';
      st.textContent = INSPECT_STYLE;
      (doc.head || doc.documentElement).appendChild(st);
      // Tag all body elements with stable preview IDs
      let elSeq = 1;
      if (doc.body) {
        doc.body.setAttribute('data-isk-id', 'el_body');
        doc.body.querySelectorAll('*').forEach((el) => el.setAttribute('data-isk-id', `el_${elSeq++}`));
      }
      return '<!DOCTYPE html>\n' + doc.documentElement.outerHTML;
    }

    function serializeCleanHtmlFromIframe() {
      const idoc = frame.contentDocument;
      if (!idoc?.documentElement) return state.html;
      const cloneDoc = idoc.documentElement.cloneNode(true);
      cloneDoc.querySelector('#isk-inspect-style')?.remove();
      cloneDoc.querySelectorAll('[data-isk-id],[contenteditable],[data-isk-hidden]').forEach((el) => {
        el.removeAttribute('data-isk-id');
        el.removeAttribute('contenteditable');
        el.removeAttribute('data-isk-hidden');
        el.classList.remove('isk-hover-el', 'isk-sel-el');
        if (!el.getAttribute('class')?.trim()) el.removeAttribute('class');
      });
      let out = '<!DOCTYPE html>\n' + cloneDoc.outerHTML;
      // Restore preserved original <script> tags in exact position
      state.scriptMap.forEach((origTag, key) => {
        out = out.replace(`<!--${key}-->`, origTag);
      });
      return out + '\n';
    }

    function getIframeDoc() {
      try { return frame.contentDocument; } catch { return null; }
    }

    function getSelectedEl() {
      const idoc = getIframeDoc();
      if (!idoc || !state.selectedId) return null;
      return idoc.querySelector(`[data-isk-id="${state.selectedId}"]`);
    }

    function updateCodeEditorView() {
      const idoc = getIframeDoc();
      if (state.codeTab === 'full') codeTa.value = state.html;
      else if (state.codeTab === 'body' && idoc?.body) {
        const b = idoc.body.cloneNode(true);
        b.querySelectorAll('[data-isk-id],[contenteditable]').forEach((x) => { x.removeAttribute('data-isk-id'); x.removeAttribute('contenteditable'); x.classList.remove('isk-hover-el', 'isk-sel-el'); });
        codeTa.value = b.innerHTML.trim();
      } else if (state.codeTab === 'css' && idoc) {
        const cssParts = [];
        idoc.querySelectorAll('style').forEach((s) => { if (s.id !== 'isk-inspect-style') cssParts.push(`/* ${s.id ? '#' + s.id : 'inline <style>'} */\n${(s.textContent || '').trim()}`); });
        codeTa.value = cssParts.join('\n\n');
      } else if (state.codeTab === 'head' && idoc?.head) {
        const h = idoc.head.cloneNode(true);
        h.querySelector('#isk-inspect-style')?.remove();
        codeTa.value = h.innerHTML.trim();
      }
      updateGutter();
    }

    function updateStatus() {
      const idoc = getIframeDoc();
      const count = idoc?.body ? idoc.body.querySelectorAll('*').length : 0;
      const kb = (new Blob([state.html]).size / 1024).toFixed(1);
      q('#heStatusLeft').textContent = `${state.filename} · ${count} DOM nodes${state.scriptCount ? ` · ${state.scriptCount} script(s) kept on export` : ''}`;
      q('#heStatusRight').textContent = `${kb} KB`;
      q('#heScriptNote').textContent = state.scriptCount ? `· ${state.scriptCount} script(s) paused safely` : '· sandboxed';
    }

    function commitFromIframe(refreshLeft = false) {
      state.html = serializeCleanHtmlFromIframe();
      updateCodeEditorView();
      updateStatus();
      if (refreshLeft) renderLeftPanel();
    }

    function selectElById(id, scroll = false) {
      const idoc = getIframeDoc(); if (!idoc) return;
      idoc.querySelectorAll('.isk-sel-el').forEach((x) => x.classList.remove('isk-sel-el'));
      state.selectedId = id;
      const el = getSelectedEl();
      if (el) {
        el.classList.add('isk-sel-el');
        if (scroll) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      renderInspector();
      if (state.leftTab === 'dom') renderLeftPanel();
    }

    function bindIframeEvents() {
      const idoc = getIframeDoc();
      if (!idoc?.body) return;
      idoc.querySelectorAll('a').forEach((a) => a.addEventListener('click', (e) => e.preventDefault()));
      idoc.querySelectorAll('form').forEach((f) => f.addEventListener('submit', (e) => e.preventDefault()));

      idoc.body.addEventListener('mouseover', (e) => {
        if (!state.inspectOn) return;
        const target = e.target.closest('[data-isk-id]');
        idoc.querySelectorAll('.isk-hover-el').forEach((x) => x.classList.remove('isk-hover-el'));
        if (target && target !== idoc.body) target.classList.add('isk-hover-el');
      });
      idoc.body.addEventListener('mouseleave', () => {
        idoc.querySelectorAll('.isk-hover-el').forEach((x) => x.classList.remove('isk-hover-el'));
      });
      idoc.body.addEventListener('click', (e) => {
        if (!state.inspectOn) return;
        const target = e.target.closest('[data-isk-id]');
        if (!target) return;
        e.preventDefault(); e.stopPropagation();
        selectElById(target.dataset.iskId, false);
      });
      idoc.body.addEventListener('dblclick', (e) => {
        const target = e.target.closest('[data-isk-id]');
        if (!target || /^(IMG|INPUT|SELECT|TEXTAREA|HR|BR|SVG|PATH)$/i.test(target.tagName)) return;
        e.preventDefault(); e.stopPropagation();
        selectElById(target.dataset.iskId, false);
        target.setAttribute('contenteditable', 'true');
        target.focus();
        const finish = () => {
          target.removeAttribute('contenteditable');
          pushHistory();
          commitFromIframe(true);
          renderInspector();
        };
        target.onblur = finish;
        target.onkeydown = (ke) => {
          if (ke.key === 'Escape') { target.blur(); }
        };
      });
    }

    function loadHtmlIntoPreview(keepSelected = false) {
      const prevId = keepSelected ? state.selectedId : null;
      frame.onload = () => {
        bindIframeEvents();
        if (prevId && getIframeDoc()?.querySelector(`[data-isk-id="${prevId}"]`)) selectElById(prevId, false);
        else { state.selectedId = null; renderInspector(); }
        updateCodeEditorView();
        renderLeftPanel();
        updateStatus();
      };
      frame.srcdoc = preparePreviewSrcdoc(state.html);
    }

    // ==================== Left Rail (DOM / Insert / CSS / SEO & Assets) ====================
    function renderLeftPanel() {
      box.querySelectorAll('[data-ltab]').forEach((b) => b.classList.toggle('active', b.dataset.ltab === state.leftTab));
      const body = q('#heLeftBody');
      const idoc = getIframeDoc();

      if (state.leftTab === 'dom') {
        if (!idoc?.body) { body.innerHTML = '<div class="small muted" style="padding:10px">Loading preview DOM…</div>'; return; }
        const rows = [];
        const walk = (el, depth) => {
          if (rows.length > 220) return;
          const id = el.dataset?.iskId; if (!id) return;
          const tag = el.tagName.toLowerCase();
          const cls = typeof el.className === 'string' ? el.className.split(/\s+/).filter((c) => c && !c.startsWith('isk-')).slice(0, 2).map((c) => '.' + c).join('') : '';
          const txt = el.children.length === 0 ? (el.textContent || '').trim().slice(0, 22) : '';
          rows.push(`<div class="he-dom-row${state.selectedId === id ? ' active' : ''}" data-dom-id="${id}" style="padding-left:${8 + depth * 11}px"><span class="he-dom-tag">&lt;${tag}&gt;</span><span class="he-dom-meta">${esc(el.id ? '#' + el.id : cls || txt)}</span></div>`);
          [...el.children].forEach((ch) => walk(ch, depth + 1));
        };
        walk(idoc.body, 0);
        body.innerHTML = `<div class="pro-sec" style="padding:6px 8px"><div class="pro-sec-head"><span>DOM Tree (${rows.length})</span><button type="button" class="wb-btn" id="heDomRef" style="font-size:10px">↻</button></div><div class="he-dom-list">${rows.join('')}</div></div>`;
        body.querySelectorAll('[data-dom-id]').forEach((r) => { r.onclick = () => selectElById(r.dataset.domId, true); });
        q('#heDomRef').onclick = renderLeftPanel;
        return;
      }

      if (state.leftTab === 'insert') {
        const groups = S?.PALETTE_GROUPS || [];
        const term = state.insertQuery.toLowerCase().trim();
        body.innerHTML = `<div class="pro-sec" style="padding:8px">
          <div class="pro-sec-head"><span>Inject Component (44)</span></div>
          <div class="hb-seg" style="width:100%"><button type="button" data-ipos="before" class="${state.insertPos === 'before' ? 'active' : ''}" style="flex:1">Before</button><button type="button" data-ipos="after" class="${state.insertPos === 'after' ? 'active' : ''}" style="flex:1">After</button><button type="button" data-ipos="inside" class="${state.insertPos === 'inside' ? 'active' : ''}" style="flex:1">Inside</button></div>
          <input class="input" id="heInsQ" placeholder="Search blocks…" value="${esc(state.insertQuery)}" style="padding:5px 8px;font-size:11.5px">
          <div class="small muted">Target: <strong>${esc(getSelectedEl()?.tagName.toLowerCase() || 'body (append)')}</strong></div>
        </div>
        <div style="padding:0 8px 12px;display:flex;flex-direction:column;gap:8px">${groups.map((g) => {
          const items = g.items.filter((it) => !term || it.label.toLowerCase().includes(term) || it.type.includes(term));
          if (!items.length) return '';
          return `<div><div class="hb-pal-head">${esc(g.name)}</div><div class="hb-pal-grid">${items.map((it) => `<button type="button" class="hb-pal-item" data-inj="${it.type}"><span class="hb-pal-ico">${esc(it.icon)}</span><span>${esc(it.label)}</span></button>`).join('')}</div></div>`;
        }).join('')}</div>`;
        body.querySelectorAll('[data-ipos]').forEach((b) => { b.onclick = () => { state.insertPos = b.dataset.ipos; renderLeftPanel(); }; });
        const sq = q('#heInsQ');
        sq.oninput = (e) => { state.insertQuery = e.target.value; const pos = sq.selectionStart; renderLeftPanel(); const nq = q('#heInsQ'); nq.focus(); nq.setSelectionRange(pos, pos); };
        body.querySelectorAll('[data-inj]').forEach((b) => { b.onclick = () => injectComponent(b.dataset.inj); });
        return;
      }

      if (state.leftTab === 'css') {
        const vars = idoc ? extractCssVars(idoc) : [];
        const colors = extractHexColors(state.html);
        const customCss = idoc?.querySelector('#isk-custom-css')?.textContent || '';
        body.innerHTML = `<div class="pro-sec"><div class="pro-sec-head"><span>:root CSS Variables (${vars.length})</span></div>
          ${vars.length ? vars.map((v) => {
            const isHex = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(v.val);
            return `<label class="he-var-row"><span class="mono small" title="${esc(v.name)}">${esc(v.name)}</span>${isHex ? `<input type="color" data-cvar="${esc(v.name)}" value="${expandHex3(v.val)}">` : `<input class="input" data-cvar="${esc(v.name)}" value="${esc(v.val)}" style="padding:3px 6px;font-size:11px">`}</label>`;
          }).join('') : '<div class="small muted">No :root variables found.</div>'}
        </div>
        <div class="pro-sec"><div class="pro-sec-head"><span>Global Color Swap (${colors.length})</span></div>
          <div class="small muted">Click any swatch to replace every occurrence across the file:</div>
          <div class="he-swatch-grid">${colors.map((c) => `<label class="he-swatch" title="Replace ${c} globally"><span style="background:${c}"></span><input type="color" data-gcol="${c}" value="${c}" class="sr-only"><code class="mono">${c}</code></label>`).join('')}</div>
        </div>
        <div class="pro-sec"><div class="pro-sec-head"><span>Custom CSS Override</span></div>
          <textarea class="textarea mono" id="heCustCss" rows="6" placeholder="h1 { color: #e11d48; }" style="font-size:11px">${esc(customCss)}</textarea>
          <button type="button" class="btn btn-sm btn-yellow" id="heApplyCustCss">Apply CSS Override</button>
        </div>`;
        body.querySelectorAll('[data-cvar]').forEach((inp) => {
          inp.oninput = () => {
            const vname = inp.dataset.cvar, val = inp.value;
            const d = getIframeDoc(); if (!d) return;
            d.querySelectorAll('style').forEach((st) => {
              if (st.id === 'isk-inspect-style') return;
              const re = new RegExp(`(${vname.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*:\\s*)([^;{}]+)(;)`, 'g');
              if (re.test(st.textContent)) st.textContent = st.textContent.replace(re, `$1${val}$3`);
            });
            commitFromIframe(false);
          };
        });
        body.querySelectorAll('[data-gcol]').forEach((inp) => {
          inp.onchange = () => {
            const oldHex = inp.dataset.gcol, newHex = inp.value;
            if (!oldHex || oldHex.toLowerCase() === newHex.toLowerCase()) return;
            pushHistory();
            const short = oldHex[1] === oldHex[2] && oldHex[3] === oldHex[4] && oldHex[5] === oldHex[6] ? `#${oldHex[1]}${oldHex[3]}${oldHex[5]}` : null;
            let next = state.html.replace(new RegExp(oldHex, 'gi'), newHex);
            if (short) next = next.replace(new RegExp(`${short}\\b`, 'gi'), newHex);
            state.html = next;
            loadHtmlIntoPreview(true);
            ctx.toast(`Replaced ${oldHex} → ${newHex}`);
          };
        });
        q('#heApplyCustCss').onclick = () => {
          const d = getIframeDoc(); if (!d) return;
          pushHistory();
          let st = d.querySelector('#isk-custom-css');
          if (!st) { st = d.createElement('style'); st.id = 'isk-custom-css'; (d.head || d.documentElement).appendChild(st); }
          st.textContent = q('#heCustCss').value;
          commitFromIframe(false);
          ctx.toast('Applied custom CSS override');
        };
        return;
      }

      // ASSETS / FIND / SEO TAB
      const title = idoc?.title || '';
      const metaDesc = idoc?.querySelector('meta[name="description"]')?.getAttribute('content') || '';
      const lang = idoc?.documentElement?.getAttribute('lang') || '';
      const imgs = idoc ? [...idoc.querySelectorAll('img')] : [];
      const links = idoc ? [...idoc.querySelectorAll('a')] : [];
      const h1Count = idoc ? idoc.querySelectorAll('h1').length : 0;
      const missAlt = imgs.filter((i) => !i.getAttribute('alt')?.trim()).length;
      const emptyLinks = links.filter((a) => !(a.getAttribute('href') || '').trim() || a.getAttribute('href') === '#').length;
      const checks = [
        [!!title.trim(), `Title (${title.length} chars)`],
        [!!metaDesc.trim(), `Meta description (${metaDesc.length} chars)`],
        [!!idoc?.querySelector('meta[name="viewport"]'), 'Mobile viewport tag'],
        [!!lang.trim(), `HTML lang="${lang || 'missing'}"`],
        [h1Count === 1, `Single <h1> (${h1Count} found)`],
        [missAlt === 0, `Image alt text (${missAlt} missing)`],
        [emptyLinks === 0, `Links (${emptyLinks} placeholder #)`]
      ];
      body.innerHTML = `<div class="pro-sec"><div class="pro-sec-head"><span>Find &amp; Replace</span></div>
          <input class="input" id="heFind" placeholder="Find text or regex…" style="font-size:11.5px">
          <input class="input" id="heRep" placeholder="Replace with…" style="font-size:11.5px">
          <div class="toolbar" style="justify-content:space-between"><label class="check-row small"><input type="checkbox" id="heFindRx">Regex</label><button type="button" class="btn btn-sm btn-yellow" id="heRepAll">Replace All</button></div>
        </div>
        <div class="pro-sec"><div class="pro-sec-head"><span>Head &amp; SEO Audit</span></div>
          <label class="small">Title<input class="input" id="heSeoTitle" value="${esc(title)}"></label>
          <label class="small">Description<textarea class="textarea" id="heSeoDesc" rows="2">${esc(metaDesc)}</textarea></label>
          <label class="small">Lang<input class="input" id="heSeoLang" value="${esc(lang || 'en')}"></label>
          <div class="he-audit">${checks.map(([ok, txt]) => `<div class="small" style="color:${ok ? '#15803d' : '#b45309'}">${ok ? '✓' : '⚠'} ${esc(txt)}</div>`).join('')}</div>
        </div>
        <div class="pro-sec"><div class="pro-sec-head"><span>Images (${imgs.length})</span></div>
          ${imgs.slice(0, 12).map((im, i) => `<div class="he-asset-row"><img src="${esc(im.getAttribute('src') || '')}" alt=""><div style="flex:1;min-width:0"><input class="input" data-imgalt="${i}" value="${esc(im.getAttribute('alt') || '')}" placeholder="Alt text" style="padding:3px 6px;font-size:11px"><label class="btn btn-sm" style="margin-top:3px;padding:3px 7px;font-size:10px">Swap File<input type="file" accept="image/*" class="sr-only" data-imgswap="${i}"></label></div></div>`).join('') || '<div class="small muted">No images found.</div>'}
        </div>`;
      q('#heRepAll').onclick = () => {
        const needle = q('#heFind').value, rep = q('#heRep').value;
        if (!needle) return;
        pushHistory();
        try {
          const rx = q('#heFindRx').checked ? new RegExp(needle, 'g') : new RegExp(needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
          const matches = (state.html.match(rx) || []).length;
          if (!matches) return ctx.toast('No matches found');
          state.html = state.html.replace(rx, rep);
          loadHtmlIntoPreview(false);
          ctx.toast(`Replaced ${matches} occurrence(s)`);
        } catch (e) { ctx.toast('Invalid regex: ' + e.message); }
      };
      q('#heSeoTitle').oninput = (e) => { const d = getIframeDoc(); if (d) { d.title = e.target.value; commitFromIframe(false); } };
      q('#heSeoDesc').oninput = (e) => {
        const d = getIframeDoc(); if (!d) return;
        let m = d.querySelector('meta[name="description"]');
        if (!m) { m = d.createElement('meta'); m.setAttribute('name', 'description'); (d.head || d.documentElement).appendChild(m); }
        m.setAttribute('content', e.target.value); commitFromIframe(false);
      };
      q('#heSeoLang').oninput = (e) => { const d = getIframeDoc(); if (d?.documentElement) { d.documentElement.setAttribute('lang', e.target.value); commitFromIframe(false); } };
      body.querySelectorAll('[data-imgalt]').forEach((inp) => { inp.oninput = () => { const im = imgs[Number(inp.dataset.imgalt)]; if (im) { im.setAttribute('alt', inp.value); commitFromIframe(false); } }; });
      body.querySelectorAll('[data-imgswap]').forEach((fi) => {
        fi.onchange = (e) => {
          const f = e.target.files?.[0], im = imgs[Number(fi.dataset.imgswap)]; if (!f || !im) return;
          const r = new FileReader();
          r.onload = () => { pushHistory(); im.setAttribute('src', String(r.result)); commitFromIframe(true); ctx.toast(`Swapped image with ${f.name}`); };
          r.readAsDataURL(f);
        };
      });
    }

    function injectComponent(type) {
      const idoc = getIframeDoc(); if (!idoc || !S) return;
      pushHistory();
      // Ensure shared component CSS exists once inside <head> without overriding host body styles
      if (!idoc.querySelector('#isk-injected-css')) {
        const st = idoc.createElement('style');
        st.id = 'isk-injected-css';
        const scopedLines = S.buildBaseCss({ page: { bg: '#f8fafc', text: '#0f172a', primary: '#3554f5', includeReset: false, responsive: true }, freeHeight: 680 })
          .filter((rule) => !/^body\s*\{/.test(rule.trim()));
        st.textContent = scopedLines.join('\n');
        (idoc.head || idoc.documentElement).appendChild(st);
      }
      const node = S.createNode(type);
      const decls = S.buildStyleDecls(node, false);
      if (!decls.some((d) => /^margin\s*:/.test(d))) decls.push('margin: 16px 0');
      const inner = S.renderNodeInnerHtml(node, { forCanvas: false, renderChildList: () => '' });
      const wrap = idoc.createElement('div');
      if (decls.length) wrap.setAttribute('style', decls.join('; '));
      wrap.innerHTML = inner;
      const newId = `el_inj_${Date.now().toString(36)}`;
      wrap.setAttribute('data-isk-id', newId);
      let seq = 1;
      wrap.querySelectorAll('*').forEach((c) => c.setAttribute('data-isk-id', `${newId}_${seq++}`));

      const target = getSelectedEl();
      if (target && target !== idoc.body) {
        if (state.insertPos === 'before') target.before(wrap);
        else if (state.insertPos === 'inside') target.appendChild(wrap);
        else target.after(wrap);
      } else {
        idoc.body.appendChild(wrap);
      }
      commitFromIframe(false);
      selectElById(newId, true);
      ctx.toast(`Injected ${node.label}`);
    }

    // ==================== Right Element Inspector ====================
    function renderInspector() {
      const body = q('#heRightBody');
      const el = getSelectedEl();
      const idoc = getIframeDoc();
      if (!el || !idoc) {
        q('#heSelTag').textContent = 'none';
        body.innerHTML = `<div class="pro-sec"><div class="small muted">Click any element inside the Live Preview (or DOM tree) to edit its text, attributes, classes, and CSS styles live.</div><div class="pro-grid-2" style="margin-top:8px"><button type="button" class="btn btn-sm" id="heQuickIns">Insert Block</button><button type="button" class="btn btn-sm" id="heQuickCss">CSS Vars</button></div></div>`;
        q('#heQuickIns').onclick = () => { state.leftTab = 'insert'; renderLeftPanel(); };
        q('#heQuickCss').onclick = () => { state.leftTab = 'css'; renderLeftPanel(); };
        return;
      }
      const tag = el.tagName.toLowerCase();
      q('#heSelTag').textContent = `<${tag}>`;
      const cs = frame.contentWindow?.getComputedStyle(el) || {};
      const cleanClasses = (typeof el.className === 'string' ? el.className : '').split(/\s+/).filter((c) => c && !c.startsWith('isk-')).join(' ');
      const isImg = tag === 'img', isLink = tag === 'a', isInput = tag === 'input' || tag === 'textarea';
      const hasChildren = el.children.length > 0;
      const curColor = rgbToHex(cs.color) || '#0f172a';
      const curBg = rgbToHex(cs.backgroundColor) || '#ffffff';

      body.innerHTML = `<div class="pro-sec">
          <div class="pro-sec-head"><span>Node · &lt;${tag}&gt;</span></div>
          <div class="pro-grid-4">
            <button type="button" class="btn btn-sm" id="heElUp" title="Move before previous sibling">↑</button>
            <button type="button" class="btn btn-sm" id="heElDown" title="Move after next sibling">↓</button>
            <button type="button" class="btn btn-sm" id="heElDup" title="Duplicate element">⧉</button>
            <button type="button" class="btn btn-sm btn-danger" id="heElDel" title="Delete element">✕</button>
          </div>
          <div class="pro-grid-2">
            <label class="small">Tag<select class="select" id="heElTag">${['div', 'section', 'article', 'header', 'footer', 'nav', 'h1', 'h2', 'h3', 'h4', 'p', 'span', 'a', 'button'].map((t) => `<option value="${t}"${t === tag ? ' selected' : ''}>&lt;${t}&gt;</option>`).join('')}</select></label>
            <label class="small">ID<input class="input" id="heElId" value="${esc(el.id || '')}" placeholder="hero-id"></label>
          </div>
          <label class="small">Classes<input class="input mono" id="heElCls" value="${esc(cleanClasses)}" style="font-size:11px"></label>
        </div>
        <div class="pro-sec"><div class="pro-sec-head"><span>Text &amp; Attributes</span></div>
          ${!isImg && !isInput ? `<label class="small">${hasChildren ? 'Inner HTML' : 'Text Content'}<textarea class="textarea${hasChildren ? ' mono' : ''}" id="heElText" rows="${hasChildren ? 4 : 3}" style="font-size:11.5px">${esc(hasChildren ? el.innerHTML : el.textContent)}</textarea></label>` : ''}
          ${isLink ? `<label class="small">href URL<input class="input" id="heElHref" value="${esc(el.getAttribute('href') || '')}"></label>` : ''}
          ${isImg ? `<label class="small">Image src<input class="input" id="heElSrc" value="${esc(el.getAttribute('src') || '')}"></label><label class="btn btn-sm" style="justify-content:center">Replace with Local File<input type="file" accept="image/*" id="heElImgFile" class="sr-only"></label><label class="small">Alt text<input class="input" id="heElAlt" value="${esc(el.getAttribute('alt') || '')}"></label>` : ''}
          ${isInput ? `<label class="small">Placeholder<input class="input" id="heElPh" value="${esc(el.getAttribute('placeholder') || '')}"></label>` : ''}
        </div>
        <div class="pro-sec"><div class="pro-sec-head"><span>Inline CSS Style</span><button type="button" class="wb-btn" id="heClrStyle" style="font-size:10px">Clear</button></div>
          <div class="pro-grid-3">
            <label class="small">Text<input type="color" data-es="color" value="${curColor}" style="width:100%;height:26px"></label>
            <label class="small">Bg<input type="color" data-es="backgroundColor" value="${curBg}" style="width:100%;height:26px"></label>
            <label class="small">Border<input type="color" data-es="borderColor" value="#cbd5e1" style="width:100%;height:26px"></label>
          </div>
          <div class="pro-grid-3">
            <label class="small">Size<input class="input" data-es="fontSize" placeholder="16px" value="${esc(el.style.fontSize || cs.fontSize || '')}"></label>
            <label class="small">Weight<select class="select" data-es="fontWeight">${[['', 'Auto'], ['400', '400'], ['600', '600'], ['700', '700'], ['800', '800']].map(([v, l]) => `<option value="${v}"${(el.style.fontWeight || '') === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
            <label class="small">Radius<input class="input" data-es="borderRadius" placeholder="8px" value="${esc(el.style.borderRadius || '')}"></label>
          </div>
          <div class="pro-grid-2">
            <label class="small">Padding<input class="input" data-es="padding" placeholder="12px 16px" value="${esc(el.style.padding || '')}"></label>
            <label class="small">Margin<input class="input" data-es="margin" placeholder="0 auto" value="${esc(el.style.margin || '')}"></label>
          </div>
          <div class="pro-grid-2">
            <label class="small">Display<select class="select" data-es="display">${[['', 'Auto'], ['block', 'block'], ['flex', 'flex'], ['grid', 'grid'], ['inline-block', 'inline-block'], ['none', 'none']].map(([v, l]) => `<option value="${v}"${(el.style.display || '') === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
            <label class="small">Align<select class="select" data-es="textAlign">${[['', 'Auto'], ['left', 'left'], ['center', 'center'], ['right', 'right']].map(([v, l]) => `<option value="${v}"${(el.style.textAlign || '') === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
          </div>
          <label class="small">Opacity<input type="range" id="heElOp" min="0.1" max="1" step="0.05" value="${el.style.opacity || 1}"></label>
          <label class="small">Raw style=""<textarea class="textarea mono" id="heElRawStyle" rows="2" style="font-size:10.5px">${esc(el.getAttribute('style') || '')}</textarea></label>
        </div>`;

      q('#heElUp').onclick = () => { if (el.previousElementSibling) { pushHistory(); el.previousElementSibling.before(el); commitFromIframe(true); } };
      q('#heElDown').onclick = () => { if (el.nextElementSibling) { pushHistory(); el.nextElementSibling.after(el); commitFromIframe(true); } };
      q('#heElDup').onclick = () => {
        pushHistory();
        const copy = el.cloneNode(true);
        const nid = `el_dup_${Date.now().toString(36)}`;
        copy.setAttribute('data-isk-id', nid); copy.classList.remove('isk-sel-el', 'isk-hover-el');
        let k = 1; copy.querySelectorAll('*').forEach((c) => c.setAttribute('data-isk-id', `${nid}_${k++}`));
        el.after(copy); commitFromIframe(true); selectElById(nid, true);
      };
      q('#heElDel').onclick = () => { if (el === idoc.body) return ctx.toast('Cannot delete <body>'); pushHistory(); el.remove(); state.selectedId = null; commitFromIframe(true); renderInspector(); };

      q('#heElTag').onchange = (e) => {
        const nt = e.target.value; if (el === idoc.body || nt === tag) return;
        pushHistory();
        const neu = idoc.createElement(nt);
        for (const a of el.attributes) neu.setAttribute(a.name, a.value);
        neu.innerHTML = el.innerHTML;
        el.replaceWith(neu); commitFromIframe(true); selectElById(neu.dataset.iskId, false);
      };
      q('#heElId').oninput = (e) => { if (e.target.value.trim()) el.id = e.target.value.trim(); else el.removeAttribute('id'); commitFromIframe(false); };
      q('#heElCls').oninput = (e) => { el.className = `${e.target.value.trim()} isk-sel-el`.trim(); commitFromIframe(false); };
      const tx = q('#heElText');
      if (tx) tx.oninput = () => { if (hasChildren) el.innerHTML = S ? S.sanitizePreviewHtml(tx.value) : tx.value; else el.textContent = tx.value; commitFromIframe(false); };
      if (q('#heElHref')) q('#heElHref').oninput = (e) => { el.setAttribute('href', S ? S.safeUrl(e.target.value) : e.target.value); commitFromIframe(false); };
      if (q('#heElSrc')) q('#heElSrc').oninput = (e) => { el.setAttribute('src', S ? S.safeUrl(e.target.value) : e.target.value); commitFromIframe(false); };
      if (q('#heElAlt')) q('#heElAlt').oninput = (e) => { el.setAttribute('alt', e.target.value); commitFromIframe(false); };
      if (q('#heElPh')) q('#heElPh').oninput = (e) => { el.setAttribute('placeholder', e.target.value); commitFromIframe(false); };
      if (q('#heElImgFile')) q('#heElImgFile').onchange = (e) => {
        const f = e.target.files?.[0]; if (!f) return;
        const r = new FileReader(); r.onload = () => { pushHistory(); el.setAttribute('src', String(r.result)); if (q('#heElSrc')) q('#heElSrc').value = String(r.result); commitFromIframe(true); ctx.toast(`Embedded ${f.name}`); }; r.readAsDataURL(f);
      };
      body.querySelectorAll('[data-es]').forEach((inp) => {
        const ev = inp.tagName === 'SELECT' ? 'change' : 'input';
        inp.addEventListener(ev, () => {
          el.style[inp.dataset.es] = inp.value;
          q('#heElRawStyle').value = el.getAttribute('style') || '';
          commitFromIframe(false);
        });
      });
      q('#heElOp').oninput = (e) => { el.style.opacity = e.target.value; q('#heElRawStyle').value = el.getAttribute('style') || ''; commitFromIframe(false); };
      q('#heElRawStyle').onchange = (e) => { el.setAttribute('style', e.target.value); commitFromIframe(false); };
      q('#heClrStyle').onclick = () => { pushHistory(); el.removeAttribute('style'); q('#heElRawStyle').value = ''; commitFromIframe(false); renderInspector(); };
    }

    // ==================== Code Editor Sync ====================
    let codeTimer = null;
    codeTa.addEventListener('input', () => {
      updateGutter();
      clearTimeout(codeTimer);
      codeTimer = setTimeout(() => {
        const idoc = getIframeDoc();
        if (state.codeTab === 'full') { state.html = codeTa.value; loadHtmlIntoPreview(true); }
        else if (state.codeTab === 'body' && idoc?.body) {
          idoc.body.innerHTML = codeTa.value;
          let seq = 1; idoc.body.querySelectorAll('*').forEach((c) => c.setAttribute('data-isk-id', `el_b_${seq++}`));
          bindIframeEvents(); state.html = serializeCleanHtmlFromIframe(); renderLeftPanel(); updateStatus();
        } else if (state.codeTab === 'css' && idoc) {
          const st = idoc.querySelector('style:not(#isk-inspect-style)') || (() => { const s = idoc.createElement('style'); (idoc.head || idoc.documentElement).appendChild(s); return s; })();
          idoc.querySelectorAll('style').forEach((s) => { if (s !== st && s.id !== 'isk-inspect-style') s.remove(); });
          st.textContent = codeTa.value.replace(/\/\* #(?:[\w-]+) \*\/|\/\* inline <style> \*\//g, '').trim();
          state.html = serializeCleanHtmlFromIframe(); updateStatus();
        } else if (state.codeTab === 'head' && idoc?.head) {
          const helper = idoc.querySelector('#isk-inspect-style');
          idoc.head.innerHTML = codeTa.value;
          if (helper) idoc.head.appendChild(helper);
          state.html = serializeCleanHtmlFromIframe(); updateStatus();
        }
      }, 240);
    });
    codeTa.addEventListener('scroll', () => { gutter.scrollTop = codeTa.scrollTop; });
    codeTa.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        const s = codeTa.selectionStart, en = codeTa.selectionEnd;
        codeTa.value = codeTa.value.slice(0, s) + '  ' + codeTa.value.slice(en);
        codeTa.selectionStart = codeTa.selectionEnd = s + 2;
      }
    });

    // ==================== Shell Controls & Upload ====================
    const readFile = async (f) => {
      if (!f) return;
      pushHistory();
      state.filename = f.name;
      state.html = await f.text();
      loadHtmlIntoPreview(false);
      ctx.toast(`Loaded ${f.name}`);
    };
    q('#heFileInp').onchange = (e) => { readFile(e.target.files?.[0]); e.target.value = ''; };
    if (ctx.droppedFile && /\.(html?|xhtml|txt)$/i.test(ctx.droppedFile.name)) {
      readFile(ctx.droppedFile);
    }

    box.querySelectorAll('[data-vm]').forEach((b) => {
      b.onclick = () => {
        state.viewMode = b.dataset.vm;
        box.querySelectorAll('[data-vm]').forEach((x) => x.classList.toggle('active', x === b));
        q('#heWork').className = `he-work vm-${state.viewMode}`;
      };
    });
    box.querySelectorAll('[data-evp]').forEach((b) => {
      b.onclick = () => {
        state.viewport = b.dataset.evp;
        box.querySelectorAll('[data-evp]').forEach((x) => x.classList.toggle('active', x === b));
        q('#hePvWrap').className = `he-pv-frame vp-${state.viewport}`;
      };
    });
    box.querySelectorAll('[data-ctab]').forEach((b) => {
      b.onclick = () => { state.codeTab = b.dataset.ctab; box.querySelectorAll('[data-ctab]').forEach((x) => x.classList.toggle('active', x === b)); updateCodeEditorView(); };
    });
    box.querySelectorAll('[data-ltab]').forEach((b) => { b.onclick = () => { state.leftTab = b.dataset.ltab; renderLeftPanel(); }; });

    q('#heInspectBtn').onclick = (e) => { state.inspectOn = !state.inspectOn; e.currentTarget.classList.toggle('active', state.inspectOn); ctx.toast(state.inspectOn ? 'Inspect ON' : 'Inspect OFF'); };
    q('#heFormatBtn').onclick = () => { pushHistory(); state.html = beautifyHtml(state.html); state.codeTab = 'full'; box.querySelectorAll('[data-ctab]').forEach((x) => x.classList.toggle('active', x.dataset.ctab === 'full')); loadHtmlIntoPreview(false); ctx.toast('Formatted HTML'); };
    q('#heMinifyBtn').onclick = () => { pushHistory(); state.html = minifyHtml(state.html); state.codeTab = 'full'; box.querySelectorAll('[data-ctab]').forEach((x) => x.classList.toggle('active', x.dataset.ctab === 'full')); loadHtmlIntoPreview(false); ctx.toast('Minified HTML'); };
    q('#heCopyBtn').onclick = () => { navigator.clipboard?.writeText(codeTa.value); ctx.toast('Copied code'); };
    q('#heTplSel').onchange = (e) => {
      const k = e.target.value; e.target.value = ''; if (!k || !S) return;
      pushHistory();
      const tpl = S.makeTemplate(k);
      state.filename = `${k}.html`;
      state.html = S.compileExport({ layout: tpl.layout, freeHeight: tpl.freeHeight, page: Object.assign({ desc: 'Editable template', lang: 'en', faviconEmoji: '⚡', font: S.FONTS[0][1], maxWidth: tpl.page.maxWidth || 1120, includeReset: true, responsive: true, cssMode: 'classes', minifyCss: false }, tpl.page), nodes: tpl.nodes }, 'single').singleHtml;
      loadHtmlIntoPreview(false); ctx.toast(`Loaded ${k} template`);
    };
    q('#heUndo').onclick = () => { if (!state.history.length) return; state.future.push(state.html); state.html = state.history.pop(); loadHtmlIntoPreview(false); updateUndoBtns(); };
    q('#heRedo').onclick = () => { if (!state.future.length) return; state.history.push(state.html); state.html = state.future.pop(); loadHtmlIntoPreview(false); updateUndoBtns(); };
    q('#heToBuilder').onclick = () => ctx.navigate('#/tool/html-builder');
    q('#heExportBtn').onclick = () => ctx.downloadText(state.html, `${slugify(state.filename)}.html`, 'text/html;charset=utf-8');
    q('#heZipBtn').onclick = async () => {
      if (typeof JSZip === 'undefined') return ctx.downloadText(state.html, `${slugify(state.filename)}.html`, 'text/html;charset=utf-8');
      const doc = new DOMParser().parseFromString(state.html, 'text/html');
      const cssParts = [];
      doc.querySelectorAll('style').forEach((s) => { cssParts.push((s.textContent || '').trim()); s.remove(); });
      if (cssParts.length) {
        const lk = doc.createElement('link'); lk.rel = 'stylesheet'; lk.href = 'styles.css'; (doc.head || doc.documentElement).appendChild(lk);
      }
      const z = new JSZip();
      z.file('index.html', '<!DOCTYPE html>\n' + doc.documentElement.outerHTML);
      if (cssParts.length) z.file('styles.css', cssParts.join('\n\n'));
      ctx.downloadBlob(await z.generateAsync({ type: 'blob' }), `${slugify(state.filename)}-edited.zip`);
    };
    q('#heDraftsBtn').onclick = () => {
      const bg = document.createElement('div'); bg.className = 'pro-modal-bg';
      bg.innerHTML = `<div class="pro-modal"><div style="display:flex;justify-content:space-between;align-items:center"><strong>HTML Editor Drafts</strong><button type="button" class="btn btn-sm" data-close>Close</button></div><div class="toolbar" style="gap:6px"><input class="input" id="heDrName" value="${esc(state.filename)}" style="flex:1"><button type="button" class="btn btn-sm btn-yellow" id="heDrSave">Save</button></div><div id="heDrList" style="display:flex;flex-direction:column;gap:6px;max-height:46vh;overflow-y:auto"></div></div>`;
      bg.onclick = (e) => { if (e.target === bg) bg.remove(); };
      document.body.appendChild(bg);
      bg.querySelector('[data-close]').onclick = () => bg.remove();
      const draw = () => {
        const list = loadDrafts();
        bg.querySelector('#heDrList').innerHTML = list.map((d, i) => `<div class="ws-row" style="gap:8px"><div style="flex:1"><strong>${esc(d.name)}</strong><div class="small muted">${(d.html.length / 1024).toFixed(1)} KB · ${new Date(d.ts).toLocaleString()}</div></div><button type="button" class="btn btn-sm" data-dl="${i}">Load</button><button type="button" class="btn btn-sm btn-danger" data-dd="${i}">Delete</button></div>`).join('') || '<div class="empty-striped">No saved HTML drafts yet.</div>';
        bg.querySelectorAll('[data-dl]').forEach((b) => { b.onclick = () => { const d = loadDrafts()[Number(b.dataset.dl)]; if (d) { pushHistory(); state.filename = d.name; state.html = d.html; loadHtmlIntoPreview(false); bg.remove(); ctx.toast(`Loaded "${d.name}"`); } }; });
        bg.querySelectorAll('[data-dd]').forEach((b) => { b.onclick = () => { const a = loadDrafts(); a.splice(Number(b.dataset.dd), 1); saveDrafts(a); draw(); }; });
      };
      bg.querySelector('#heDrSave').onclick = () => { const n = (bg.querySelector('#heDrName').value || 'page.html').trim(); const a = loadDrafts(); a.unshift({ name: n, ts: Date.now(), html: state.html }); saveDrafts(a.slice(0, 15)); draw(); ctx.toast(`Saved "${n}"`); };
      draw();
    };

    const shellEl = q('.he-shell');
    const toggleExpand = (force) => { const next = typeof force === 'boolean' ? force : !shellEl.classList.contains('is-expanded'); shellEl.classList.toggle('is-expanded', next); q('#heExpandBtn').textContent = next ? '⤢ Exit Full' : '⛶ Expand'; };
    q('#heExpandBtn').onclick = () => toggleExpand();
    const onKey = (e) => {
      if (!box.isConnected) { document.removeEventListener('keydown', onKey); return; }
      if (e.key === 'Escape' && shellEl.classList.contains('is-expanded') && !document.querySelector('.pro-modal-bg')) { toggleExpand(false); return; }
      const ae = document.activeElement; if (ae && (/INPUT|TEXTAREA|SELECT/.test(ae.tagName) || ae.isContentEditable)) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); q('#heUndo')?.click(); }
      else if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))) { e.preventDefault(); q('#heRedo')?.click(); }
    };
    document.addEventListener('keydown', onKey);

    loadHtmlIntoPreview(false);
    updateUndoBtns();
  };
})();
