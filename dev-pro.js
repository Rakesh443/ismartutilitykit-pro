/* iSmartUtilityKit v3.4 — Developer Pro Pack (6 offline tools: HTML/CSS/JS Minifier & Beautifier, HTTPie Generator, Semver Tester, Text<->Binary/Hex/Octal/ASCII, UTM Cleaner, JSON Structural Diff) */
(() => {
  'use strict';
  const T = (window.PK_TOOLS = window.PK_TOOLS || {});

  // ==================== 1. HTML / CSS / JS MINIFIER & BEAUTIFIER ====================
  T['code-minifier'] = (box, ctx) => {
    const SAMPLES = {
      js: `// Calculate discounted total\nfunction calcTotal(items, taxRate = 0.18) {\n  const sub = items.reduce((s, x) => s + x.price * x.qty, 0);\n  return Number((sub * (1 + taxRate)).toFixed(2));\n}`,
      css: `/* Primary button */\n.btn-primary {\n  display: inline-flex;\n  padding: 10px 16px;\n  color: #111111;\n  background: #f6dc84;\n}`,
      html: `<!-- Main card -->\n<div class="card">\n  <h2>Hello World</h2>\n  <p>Zero runtime dependencies.</p>\n</div>`
    };
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <select class="select" id="cmLang" style="width:auto"><option value="js">JavaScript</option><option value="css">CSS</option><option value="html">HTML</option></select>
        <button type="button" class="btn btn-sm btn-yellow" id="cmMin">Minify</button>
        <button type="button" class="btn btn-sm btn-dark" id="cmFmt">Beautify</button>
        <button type="button" class="btn btn-sm" id="cmCopy">Copy Output</button>
        <span class="badge-pill badge-mint" id="cmStat">0%</span>
      </div>
      <div class="studio-grid-2">
        <div class="field-group"><label>Input Code</label><textarea class="textarea" id="cmIn" rows="10">${ctx.esc(SAMPLES.js)}</textarea></div>
        <div class="field-group"><label>Output</label><textarea class="textarea" id="cmOut" rows="10" readonly></textarea></div>
      </div>
    </div>`;
    const q = (s) => box.querySelector(s);
    const stripJs = (code) => {
      let out = '', i = 0;
      while (i < code.length) {
        const c = code[i], n = code[i + 1];
        if (c === '"' || c === "'" || c === '`') {
          const qt = c; out += c; i++;
          while (i < code.length) { out += code[i]; if (code[i] === '\\') { out += code[++i] || ''; } else if (code[i] === qt) { i++; break; } i++; }
        } else if (c === '/' && n === '/') { while (i < code.length && code[i] !== '\n') i++; }
        else if (c === '/' && n === '*') { i += 2; while (i < code.length && !(code[i] === '*' && code[i + 1] === '/')) i++; i += 2; }
        else { out += c; i++; }
      }
      return out.replace(/\s+/g, ' ').replace(/\s*([{};:,()=+\-*<>?&|!])\s*/g, '$1').trim();
    };
    const fmtBrace = (code) => {
      let out = '', ind = 0;
      for (const ch of code) {
        if (ch === '{') { ind++; out += ' {\n' + '  '.repeat(ind); }
        else if (ch === '}') { ind = Math.max(0, ind - 1); out = out.replace(/[ \t]+$/, '') + '\n' + '  '.repeat(ind) + '}\n' + '  '.repeat(ind); }
        else if (ch === ';') out += ';\n' + '  '.repeat(ind);
        else out += ch;
      }
      return out.replace(/\n\s*\n/g, '\n').trim();
    };
    const showStat = (a, b) => {
      const pct = a.length ? (((a.length - b.length) / a.length) * 100).toFixed(1) : '0.0';
      q('#cmStat').textContent = `${a.length} → ${b.length} chars (${pct}% saved)`;
    };
    q('#cmLang').onchange = () => { q('#cmIn').value = SAMPLES[q('#cmLang').value]; q('#cmMin').click(); };
    q('#cmMin').onclick = () => {
      const lang = q('#cmLang').value, raw = q('#cmIn').value;
      const res = lang === 'html' ? raw.replace(/<!--[\s\S]*?-->/g, '').replace(/>\s+</g, '><').replace(/\s+/g, ' ').trim()
        : lang === 'css' ? raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/\s*([{}:;,>])\s*/g, '$1').replace(/;}/g, '}').trim()
          : stripJs(raw);
      q('#cmOut').value = res; showStat(raw, res);
    };
    q('#cmFmt').onclick = () => {
      const lang = q('#cmLang').value, raw = q('#cmIn').value;
      let res = raw;
      if (lang === 'html') {
        let ind = 0;
        res = raw.replace(/>\s*</g, '>\n<').split('\n').map((ln) => {
          const t = ln.trim();
          if (/^<\//.test(t)) ind = Math.max(0, ind - 1);
          const line = '  '.repeat(ind) + t;
          if (/^<[^/!][^>]*[^/]>$/.test(t) && !/<\/.+>/.test(t) && !/^<(img|br|hr|input|meta|link)\b/i.test(t)) ind++;
          return line;
        }).join('\n');
      } else res = fmtBrace(raw.replace(/\s+/g, ' '));
      q('#cmOut').value = res; showStat(raw, res);
    };
    q('#cmCopy').onclick = () => { navigator.clipboard?.writeText(q('#cmOut').value); ctx.toast('Copied code'); };
    q('#cmMin').click();
  };

  // ==================== 2. HTTPIE CODE GENERATOR ====================
  T['httpie-generator'] = (box, ctx) => {
    box.innerHTML = `<div class="studio-card">
      <div class="studio-grid-2">
        <div class="field-group"><label>Method</label><select class="select" id="hpMeth"><option>GET</option><option selected>POST</option><option>PUT</option><option>PATCH</option><option>DELETE</option></select></div>
        <div class="field-group"><label>URL</label><input class="input mono" id="hpUrl" value="https://api.example.com/v1/orders"></div>
        <div class="field-group"><label>Headers (one Key: Value per line)</label><textarea class="textarea" id="hpHdr" rows="3">Authorization: Bearer token_123\nX-Tenant: acme</textarea></div>
        <div class="field-group"><label>JSON Body (optional)</label><textarea class="textarea" id="hpBody" rows="3">{"item":"Pro Plan","qty":2,"active":true}</textarea></div>
      </div>
      <div class="toolbar">
        <label class="check-row small"><input type="checkbox" id="hpFlag" checked>Include <code>--print=hb</code> headers</label>
        <button type="button" class="btn btn-sm btn-yellow" id="hpCopy">Copy HTTPie</button>
        <button type="button" class="btn btn-sm" id="hpCopyCurl">Copy cURL</button>
      </div>
      <pre class="code-out mono" id="hpOut"></pre>
    </div>`;
    const q = (s) => box.querySelector(s);
    const build = () => {
      const m = q('#hpMeth').value, url = q('#hpUrl').value.trim();
      const hdrs = q('#hpHdr').value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const parts = [`http${q('#hpFlag').checked ? ' --print=hb' : ''} ${m} '${url}'`];
      hdrs.forEach((h) => parts.push(`  '${h}'`));
      const bStr = q('#hpBody').value.trim();
      if (bStr && m !== 'GET') {
        try {
          const obj = JSON.parse(bStr);
          Object.entries(obj).forEach(([k, v]) => parts.push(typeof v === 'string' ? `  ${k}='${v}'` : `  ${k}:=${JSON.stringify(v)}`));
        } catch { parts.push(`  <<< '${bStr}'`); }
      }
      q('#hpOut').textContent = parts.join(' \\\n');
    };
    ['#hpMeth', '#hpUrl', '#hpHdr', '#hpBody', '#hpFlag'].forEach((s) => { q(s).oninput = build; });
    q('#hpCopy').onclick = () => { navigator.clipboard?.writeText(q('#hpOut').textContent); ctx.toast('Copied HTTPie command'); };
    q('#hpCopyCurl').onclick = () => {
      const m = q('#hpMeth').value, url = q('#hpUrl').value.trim();
      const hdrs = q('#hpHdr').value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((h) => `-H '${h}'`).join(' ');
      const bStr = q('#hpBody').value.trim();
      navigator.clipboard?.writeText(`curl -X ${m} '${url}' ${hdrs}${bStr && m !== 'GET' ? ` -H 'Content-Type: application/json' -d '${bStr}'` : ''}`);
      ctx.toast('Copied equivalent cURL');
    };
    build();
  };

  // ==================== 3. SEMVER PARSER & RANGE TESTER ====================
  T['semver-tester'] = (box, ctx) => {
    box.innerHTML = `<div class="studio-card">
      <div class="studio-grid-2">
        <div class="field-group"><label>Version</label><input class="input mono" id="svV" value="2.4.1-beta.1+build.42"></div>
        <div class="field-group"><label>Test Range (supports ^ ~ >= > <= < = * ||)</label><input class="input mono" id="svR" value="^2.1.0 || >=3.0.0"></div>
      </div>
      <div class="toolbar">
        <button type="button" class="btn btn-sm" data-b="patch">Bump Patch</button>
        <button type="button" class="btn btn-sm" data-b="minor">Bump Minor</button>
        <button type="button" class="btn btn-sm" data-b="major">Bump Major</button>
        <button type="button" class="btn btn-sm" data-b="release">Drop Prerelease</button>
      </div>
      <div class="status-bar"><span id="svMatch"></span></div>
      <pre class="code-out mono" id="svOut"></pre>
    </div>`;
    const q = (s) => box.querySelector(s);
    const parse = (v) => {
      const m = String(v).trim().replace(/^v/, '').match(/^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+([0-9A-Za-z.-]+))?$/);
      return m ? { major: +m[1], minor: +m[2], patch: +m[3], pre: m[4] || '', build: m[5] || '' } : null;
    };
    const cmp = (a, b) => {
      for (const k of ['major', 'minor', 'patch']) if (a[k] !== b[k]) return a[k] > b[k] ? 1 : -1;
      if (!a.pre && b.pre) return 1; if (a.pre && !b.pre) return -1;
      return a.pre === b.pre ? 0 : (a.pre > b.pre ? 1 : -1);
    };
    const satisfiesOne = (ver, tok) => {
      tok = tok.trim(); if (!tok || tok === '*' || tok === 'x') return true;
      if (tok.startsWith('^')) {
        const b = parse(tok.slice(1)); if (!b) return false;
        const max = b.major > 0 ? { major: b.major + 1, minor: 0, patch: 0, pre: '' } : b.minor > 0 ? { major: 0, minor: b.minor + 1, patch: 0, pre: '' } : { major: 0, minor: 0, patch: b.patch + 1, pre: '' };
        return cmp(ver, b) >= 0 && cmp(ver, max) < 0;
      }
      if (tok.startsWith('~')) {
        const b = parse(tok.slice(1)); if (!b) return false;
        return cmp(ver, b) >= 0 && cmp(ver, { major: b.major, minor: b.minor + 1, patch: 0, pre: '' }) < 0;
      }
      const op = tok.match(/^(>=|<=|>|<|=)?\s*(.+)$/); if (!op) return false;
      const b = parse(op[2]); if (!b) return false;
      const c = cmp(ver, b);
      return op[1] === '>=' ? c >= 0 : op[1] === '<=' ? c <= 0 : op[1] === '>' ? c > 0 : op[1] === '<' ? c < 0 : c === 0;
    };
    const run = () => {
      const p = parse(q('#svV').value);
      if (!p) { q('#svMatch').textContent = '✕ Invalid SemVer'; q('#svOut').textContent = ''; return; }
      const ok = q('#svR').value.split('||').some((grp) => grp.trim().split(/\s+/).every((t) => satisfiesOne(p, t)));
      q('#svMatch').innerHTML = ok ? `<strong style="color:var(--success)">✓ ${ctx.esc(q('#svV').value)} satisfies ${ctx.esc(q('#svR').value)}</strong>` : `<strong style="color:var(--danger)">✕ Does NOT satisfy ${ctx.esc(q('#svR').value)}</strong>`;
      q('#svOut').textContent = JSON.stringify(p, null, 2);
    };
    box.querySelectorAll('[data-b]').forEach((b) => {
      b.onclick = () => {
        const p = parse(q('#svV').value); if (!p) return;
        const k = b.dataset.b;
        if (k === 'major') q('#svV').value = `${p.major + 1}.0.0`;
        else if (k === 'minor') q('#svV').value = `${p.major}.${p.minor + 1}.0`;
        else if (k === 'patch') q('#svV').value = `${p.major}.${p.minor}.${p.patch + 1}`;
        else q('#svV').value = `${p.major}.${p.minor}.${p.patch}`;
        run();
      };
    });
    q('#svV').oninput = run; q('#svR').oninput = run; run();
  };

  // ==================== 4. TEXT <-> BINARY / HEX / OCTAL / ASCII ====================
  T['base-converter'] = (box, ctx) => {
    box.innerHTML = `<div class="studio-card">
      <div class="studio-grid-2">
        <div class="field-group"><label>UTF-8 Text</label><textarea class="textarea" id="bcTxt" rows="3">Hello!</textarea></div>
        <div class="field-group"><label>Hexadecimal (space-separated bytes)</label><textarea class="textarea mono" id="bcHex" rows="3"></textarea></div>
        <div class="field-group"><label>Binary (8-bit bytes)</label><textarea class="textarea mono" id="bcBin" rows="3"></textarea></div>
        <div class="field-group"><label>Octal &amp; Decimal ASCII</label><textarea class="textarea mono" id="bcOct" rows="3"></textarea></div>
      </div>
      <div class="status-bar"><span id="bcDec"></span></div>
    </div>`;
    const q = (s) => box.querySelector(s), enc = new TextEncoder(), dec = new TextDecoder();
    const fromBytes = (u8, skip) => {
      if (skip !== 'txt') q('#bcTxt').value = dec.decode(u8);
      if (skip !== 'hex') q('#bcHex').value = [...u8].map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' ');
      if (skip !== 'bin') q('#bcBin').value = [...u8].map((b) => b.toString(2).padStart(8, '0')).join(' ');
      if (skip !== 'oct') q('#bcOct').value = [...u8].map((b) => b.toString(8).padStart(3, '0')).join(' ');
      q('#bcDec').textContent = `Decimal bytes (${u8.length}): ${[...u8].join(' ')}`;
    };
    q('#bcTxt').oninput = () => fromBytes(enc.encode(q('#bcTxt').value), 'txt');
    q('#bcHex').oninput = () => { const m = q('#bcHex').value.replace(/0x/gi, '').match(/[0-9a-f]{1,2}/gi) || []; fromBytes(new Uint8Array(m.map((x) => parseInt(x, 16))), 'hex'); };
    q('#bcBin').oninput = () => { const m = q('#bcBin').value.match(/[01]{1,8}/g) || []; fromBytes(new Uint8Array(m.map((x) => parseInt(x, 2))), 'bin'); };
    q('#bcOct').oninput = () => { const m = q('#bcOct').value.match(/[0-7]{1,3}/g) || []; fromBytes(new Uint8Array(m.map((x) => parseInt(x, 8) & 255)), 'oct'); };
    fromBytes(enc.encode('Hello!'), '');
  };

  // ==================== 5. UTM & TRACKING PARAM REMOVER ====================
  T['utm-cleaner'] = (box, ctx) => {
    const BAD = /^(utm_|fbclid|gclid|gclsrc|dclid|msclkid|yclid|mc_eid|mc_cid|igshid|ref_src|_ga|_gl)/i;
    box.innerHTML = `<div class="studio-card">
      <div class="field-group"><label>Paste URLs (one per line)</label><textarea class="textarea" id="utIn" rows="5">https://example.com/product?id=42&utm_source=newsletter&utm_medium=email&fbclid=IwAR123\nhttps://blog.example.org/post?gclid=abc&ref_src=twsrc&page=2</textarea></div>
      <div class="toolbar"><label class="small">Extra params to strip <input class="input" id="utExtra" placeholder="e.g. ref, si" style="width:160px"></label><button type="button" class="btn btn-sm btn-yellow" id="utCopy">Copy Clean URLs</button><span class="badge-pill badge-mint" id="utStat"></span></div>
      <pre class="code-out mono" id="utOut"></pre>
    </div>`;
    const q = (s) => box.querySelector(s);
    const run = () => {
      let removed = 0;
      const extra = q('#utExtra').value.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
      const out = q('#utIn').value.split(/\r?\n/).map((line) => {
        const t = line.trim(); if (!t) return '';
        try {
          const u = new URL(t);
          for (const k of [...u.searchParams.keys()]) {
            if (BAD.test(k) || extra.includes(k.toLowerCase())) { u.searchParams.delete(k); removed++; }
          }
          return u.toString();
        } catch { return t; }
      }).filter(Boolean);
      q('#utOut').textContent = out.join('\n');
      q('#utStat').textContent = `Stripped ${removed} tracking param(s)`;
    };
    q('#utIn').oninput = run; q('#utExtra').oninput = run;
    q('#utCopy').onclick = () => { navigator.clipboard?.writeText(q('#utOut').textContent); ctx.toast('Copied clean URLs'); };
    run();
  };

  // ==================== 6. JSON STRUCTURAL & WEBHOOK DIFF ====================
  T['json-diff'] = (box, ctx) => {
    const leftD = JSON.stringify({ event: 'payment.captured', amount: 1499, currency: 'INR', customer: { id: 'c_1', plan: 'starter' }, tags: ['web'] }, null, 2);
    const rightD = JSON.stringify({ currency: 'INR', event: 'payment.captured', amount: 1999, customer: { id: 'c_1', plan: 'pro', verified: true }, tags: ['web', 'renewal'] }, null, 2);
    box.innerHTML = `<div class="studio-card">
      <div class="studio-grid-2">
        <div class="field-group"><label>JSON A (Before / Left)</label><textarea class="textarea" id="jdA" rows="8">${leftD}</textarea></div>
        <div class="field-group"><label>JSON B (After / Right)</label><textarea class="textarea" id="jdB" rows="8">${rightD}</textarea></div>
      </div>
      <div class="toolbar"><button type="button" class="btn btn-sm btn-dark" id="jdExp">Export Diff JSON</button><span class="small muted" id="jdStat"></span></div>
      <div class="data-table-wrap"><table class="data-table"><thead><tr><th>Path</th><th>Status</th><th>Before (A)</th><th>After (B)</th></tr></thead><tbody id="jdBody"></tbody></table></div>
    </div>`;
    let diffs = [];
    const q = (s) => box.querySelector(s);
    const walk = (a, b, path) => {
      if (a === b) return;
      if (typeof a !== 'object' || a === null || typeof b !== 'object' || b === null || Array.isArray(a) !== Array.isArray(b)) {
        diffs.push({ path: path || '$', status: 'changed', a, b }); return;
      }
      const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
      keys.forEach((k) => {
        const p = Array.isArray(a) ? `${path}[${k}]` : `${path ? path + '.' : ''}${k}`;
        if (!(k in a)) diffs.push({ path: p, status: 'added', a: undefined, b: b[k] });
        else if (!(k in b)) diffs.push({ path: p, status: 'removed', a: a[k], b: undefined });
        else walk(a[k], b[k], p);
      });
    };
    const run = () => {
      diffs = [];
      try {
        walk(JSON.parse(q('#jdA').value), JSON.parse(q('#jdB').value), '');
        q('#jdStat').textContent = diffs.length ? `${diffs.length} semantic difference(s) (key order ignored)` : 'Semantically identical!';
        q('#jdBody').innerHTML = diffs.length ? diffs.map((d) => {
          const badge = d.status === 'added' ? 'badge-mint' : d.status === 'removed' ? 'badge-coral' : 'badge-yellow';
          return `<tr><td class="mono small">${ctx.esc(d.path)}</td><td><span class="badge-pill ${badge}">${d.status}</span></td><td class="mono small">${ctx.esc(d.a === undefined ? '—' : JSON.stringify(d.a))}</td><td class="mono small">${ctx.esc(d.b === undefined ? '—' : JSON.stringify(d.b))}</td></tr>`;
        }).join('') : '<tr><td colspan="4" class="muted">No differences found.</td></tr>';
      } catch (e) { q('#jdStat').textContent = 'Invalid JSON: ' + e.message; q('#jdBody').innerHTML = ''; }
    };
    q('#jdA').oninput = run; q('#jdB').oninput = run;
    q('#jdExp').onclick = () => ctx.downloadText(JSON.stringify(diffs, null, 2), 'json-diff.json', 'application/json');
    run();
  };
})();
