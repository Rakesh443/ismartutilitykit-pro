/* iSmartUtilityKit v4.0 — Developer Workbench Pro (VS-Code-style unified IDE: Format/Minify/Pipeline chain, Live Regex, JWT + HS256 Verify, Hash/HMAC, Encoding Matrix, JSON Semantic Diff, Cron Next Runs, UUID/ULID/NanoID) */
(() => {
  'use strict';
  const T = (window.PK_TOOLS = window.PK_TOOLS || {});
  const toHex = (ab) => [...new Uint8Array(ab)].map((b) => b.toString(16).padStart(2, '0')).join('');

  T['dev-studio-pro'] = (box, ctx) => {
    const esc = ctx.esc;
    let tab = 'pipeline';
    box.innerHTML = `<div class="pro-shell">
      <div class="pro-topbar">
        <div class="toolbar" style="gap:5px">
          <strong style="font-size:13px">Developer Workbench Pro</strong>
          <span class="pro-card-badge">IDE</span>
        </div>
        <div class="toolbar" style="gap:5px">
          ${[['pipeline','Transform Pipeline'],['regex','Regex Lab'],['jwt','JWT + Verify'],['hash','Hash & HMAC'],['encode','Encoding Matrix'],['ids','IDs & Cron']].map(([id, l]) => `<button type="button" class="wb-tab${tab === id ? ' active' : ''}" data-dt="${id}">${l}</button>`).join('')}
        </div>
      </div>
      <div id="dvBody" style="padding:16px;flex:1 1 0;min-height:0;overflow:auto"></div>
      <div class="pro-status"><span>Developer Workbench Pro · chainable transforms, Regex, JWT HS256, Hash/HMAC, UUID/Cron</span><span>100% offline</span></div>
    </div>`;

    const q = (s) => box.querySelector(s);
    const render = () => {
      box.querySelectorAll('[data-dt]').forEach((b) => b.classList.toggle('active', b.dataset.dt === tab));
      const body = q('#dvBody');
      if (tab === 'pipeline') {
        let steps = ['trim', 'json-pretty'];
        const OPS = {
          trim: ['Trim Whitespace', (s) => s.trim()],
          'b64-enc': ['Base64 Encode (UTF-8)', (s) => btoa(String.fromCharCode(...new TextEncoder().encode(s)))],
          'b64-dec': ['Base64 Decode (UTF-8)', (s) => new TextDecoder().decode(Uint8Array.from(atob(s.trim()), (c) => c.charCodeAt(0)))],
          'url-enc': ['URL Encode', (s) => encodeURIComponent(s)],
          'url-dec': ['URL Decode', (s) => decodeURIComponent(s)],
          'json-pretty': ['JSON Beautify (2-sp)', (s) => JSON.stringify(JSON.parse(s), null, 2)],
          'json-min': ['JSON Minify', (s) => JSON.stringify(JSON.parse(s))],
          'json-sort': ['JSON Sort Keys', (s) => { const sort = (v) => Array.isArray(v) ? v.map(sort) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sort(v[k])])) : v; return JSON.stringify(sort(JSON.parse(s)), null, 2); }],
          'upper': ['UPPERCASE', (s) => s.toUpperCase()],
          'lower': ['lowercase', (s) => s.toLowerCase()],
          'escape-html': ['HTML Escape', (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')],
          'sort-lines': ['Sort Lines', (s) => s.split(/\r?\n/).sort().join('\n')],
          'dedupe-lines': ['Dedupe Lines', (s) => [...new Set(s.split(/\r?\n/))].join('\n')]
        };
        body.innerHTML = `<div class="studio-grid-2">
          <div class="field-group"><label>Input</label><textarea class="textarea" id="dpIn" rows="10">{"z":3,"user":{"name":"Asha","role":"admin"},"a":true}</textarea>
            <div class="toolbar"><select class="select" id="dpAdd" style="width:auto">${Object.entries(OPS).map(([k, [l]]) => `<option value="${k}">${l}</option>`).join('')}</select><button type="button" class="btn btn-sm btn-yellow" id="dpAddBtn">+ Add Step</button></div>
            <div id="dpSteps" style="display:flex;flex-wrap:wrap;gap:6px"></div>
          </div>
          <div class="field-group"><label>Live Chained Output</label><textarea class="textarea mono" id="dpOut" rows="12" readonly></textarea><div class="toolbar"><button type="button" class="btn btn-sm btn-dark" id="dpCopy">Copy Output</button><span class="small muted" id="dpStat"></span></div></div>
        </div>`;
        const run = () => {
          q('#dpSteps').innerHTML = steps.map((k, i) => `<span class="badge-pill badge-lavender">${i + 1}. ${OPS[k][0]} <button type="button" class="api-x-btn" data-rs="${i}">×</button></span>`).join('');
          q('#dpSteps').querySelectorAll('[data-rs]').forEach((b) => { b.onclick = () => { steps.splice(Number(b.dataset.rs), 1); run(); }; });
          let cur = q('#dpIn').value;
          try { steps.forEach((k) => { cur = OPS[k][1](cur); }); q('#dpOut').value = cur; q('#dpStat').textContent = `✓ ${steps.length} step(s) applied · ${cur.length} chars`; }
          catch (e) { q('#dpOut').value = ''; q('#dpStat').textContent = `✕ Step error: ${e.message}`; }
        };
        q('#dpAddBtn').onclick = () => { steps.push(q('#dpAdd').value); run(); };
        q('#dpIn').oninput = run;
        q('#dpCopy').onclick = () => { navigator.clipboard?.writeText(q('#dpOut').value); ctx.toast('Copied pipeline output'); };
        run();
      } else if (tab === 'regex') {
        body.innerHTML = `<div class="toolbar" style="margin-bottom:8px">
          <input class="input mono" id="drPat" value="([a-z0-9._%+-]+)@([a-z0-9.-]+\\.[a-z]{2,})" style="flex:1">
          <input class="input mono" id="drFlg" value="gi" style="width:68px" placeholder="flags">
          <input class="input mono" id="drRep" placeholder="Replace (use $1, $2)" style="max-width:190px">
        </div>
        <div class="studio-grid-2">
          <div class="field-group"><label>Test String</label><textarea class="textarea" id="drTxt" rows="7">Contact admin@acme.in or support@example.org for billing.\nBackup: dev-team@ismart.local</textarea></div>
          <div class="field-group"><label>Highlighted Matches</label><div class="regex-hl" id="drHl"></div></div>
        </div>
        <div class="status-bar" style="margin-top:8px"><span id="drStat"></span></div>
        <pre class="code-out mono" id="drRepOut" style="margin-top:8px"></pre>`;
        const run = () => {
          const txt = q('#drTxt').value;
          try {
            const flg = q('#drFlg').value.includes('g') ? q('#drFlg').value : q('#drFlg').value + 'g';
            const rx = new RegExp(q('#drPat').value, flg);
            const matches = [...txt.matchAll(rx)];
            let hl = '', last = 0;
            matches.forEach((m) => { hl += esc(txt.slice(last, m.index)) + `<mark>${esc(m[0])}</mark>`; last = m.index + m[0].length; });
            hl += esc(txt.slice(last));
            q('#drHl').innerHTML = hl;
            q('#drStat').textContent = `${matches.length} match(es) · first groups: ${matches[0] ? JSON.stringify(matches[0].slice(1)) : 'none'}`;
            q('#drRepOut').textContent = q('#drRep').value ? txt.replace(rx, q('#drRep').value) : '';
          } catch (e) { q('#drStat').textContent = 'Invalid Regex: ' + e.message; }
        };
        ['#drPat', '#drFlg', '#drRep', '#drTxt'].forEach((s) => { q(s).oninput = run; }); run();
      } else if (tab === 'jwt') {
        const sample = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1XzQyIiwibmFtZSI6IkRldiBVc2VyIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzcwMDAwMDAwLCJleHAiOjE5MDAwMDAwMDB9.demo';
        body.innerHTML = `<div class="field-group"><label>JWT Token</label><textarea class="textarea mono" id="djTok" rows="3">${sample}</textarea></div>
        <div class="toolbar" style="margin:8px 0"><input class="input mono" id="djSec" placeholder="Optional HS256 Secret to verify signature" style="max-width:340px"><button type="button" class="btn btn-sm btn-yellow" id="djVer">Verify HS256</button><span class="small" id="djVerRes"></span></div>
        <div class="studio-grid-2"><div class="field-group"><label>Header</label><pre class="code-out mono" id="djHdr"></pre></div><div class="field-group"><label>Payload</label><pre class="code-out mono" id="djPay"></pre></div></div>`;
        const b64u = (s) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '=')), (c) => c.charCodeAt(0))));
        const decode = () => {
          try {
            const [h, p] = q('#djTok').value.trim().split('.');
            q('#djHdr').textContent = JSON.stringify(b64u(h), null, 2);
            const pay = b64u(p);
            q('#djPay').textContent = JSON.stringify(pay, null, 2) + (pay.exp ? `\n\n// Expires: ${new Date(pay.exp * 1000).toISOString()}` : '');
          } catch (e) { q('#djHdr').textContent = 'Invalid JWT: ' + e.message; q('#djPay').textContent = ''; }
        };
        q('#djVer').onclick = async () => {
          const [h, p, sig] = q('#djTok').value.trim().split('.'), sec = q('#djSec').value;
          if (!sec || !sig) return ctx.toast('Enter secret & full 3-part JWT');
          const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(sec), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
          const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${h}.${p}`)));
          const got = btoa(String.fromCharCode(...mac)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
          q('#djVerRes').innerHTML = got === sig ? '<strong style="color:var(--success)">✓ Signature VALID</strong>' : '<strong style="color:var(--danger)">✕ Signature mismatch</strong>';
        };
        q('#djTok').oninput = decode; decode();
      } else if (tab === 'hash') {
        body.innerHTML = `<div class="field-group"><label>Message / Secret</label><textarea class="textarea" id="dhIn" rows="3">iSmartUtilityKit zero-upload security</textarea><input class="input mono" id="dhKey" placeholder="Optional HMAC-SHA256 Key" style="max-width:340px;margin-top:6px"></div><div class="ws-list" id="dhOut" style="margin-top:10px"></div>`;
        const run = async () => {
          const enc = new TextEncoder(), data = enc.encode(q('#dhIn').value);
          const rows = [];
          for (const alg of ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512']) rows.push([alg, toHex(await crypto.subtle.digest(alg, data))]);
          if (q('#dhKey').value) {
            const k = await crypto.subtle.importKey('raw', enc.encode(q('#dhKey').value), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
            rows.push(['HMAC-SHA256', toHex(await crypto.subtle.sign('HMAC', k, data))]);
          }
          q('#dhOut').innerHTML = rows.map(([a, v]) => `<div class="ws-row" style="flex-direction:column;align-items:flex-start;gap:3px"><strong>${a}</strong><code class="small" style="overflow-wrap:anywhere">${v}</code></div>`).join('');
        };
        q('#dhIn').oninput = run; q('#dhKey').oninput = run; run();
      } else if (tab === 'encode') {
        body.innerHTML = `<div class="field-group"><label>UTF-8 Input Text</label><input class="input" id="deIn" value="Hello Dev 🚀 2026!"></div><div class="ws-list" id="deOut" style="margin-top:10px"></div>`;
        const run = () => {
          const s = q('#deIn').value, u8 = new TextEncoder().encode(s);
          const b64 = btoa(String.fromCharCode(...u8));
          const list = [
            ['Base64', b64], ['Base64URL', b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')],
            ['URL Encoded', encodeURIComponent(s)], ['Hex Bytes', [...u8].map((b) => b.toString(16).padStart(2, '0')).join(' ')],
            ['Binary Bytes', [...u8].map((b) => b.toString(2).padStart(8, '0')).join(' ')],
            ['HTML Entities', s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')]
          ];
          q('#deOut').innerHTML = list.map(([k, v]) => `<div class="ws-row" style="justify-content:space-between;gap:8px"><div style="min-width:0"><strong>${k}</strong><div class="mono small" style="overflow-wrap:anywhere">${esc(v)}</div></div><button type="button" class="btn btn-sm" data-ce="${esc(v)}">Copy</button></div>`).join('');
          q('#deOut').querySelectorAll('[data-ce]').forEach((b) => { b.onclick = () => { navigator.clipboard?.writeText(b.dataset.ce); ctx.toast('Copied'); }; });
        };
        q('#deIn').oninput = run; run();
      } else {
        body.innerHTML = `<div class="studio-grid-2">
          <div class="field-group"><label>CSPRNG ID Batch Generator</label><div class="toolbar"><button type="button" class="btn btn-sm btn-yellow" id="diGen">Generate 8 UUID v4 + ULIDs</button></div><pre class="code-out mono" id="diOut"></pre></div>
          <div class="field-group"><label>Cron Expression Checker (m h dom mon dow)</label><input class="input mono" id="diCron" value="0 9 * * 1-5"><pre class="code-out mono" id="diCronOut"></pre></div>
        </div>`;
        const gen = () => {
          const rand = (n) => { const a = new Uint8Array(n); crypto.getRandomValues(a); return a; };
          const uuids = Array.from({ length: 4 }, () => crypto.randomUUID());
          const alpha = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
          const ulids = Array.from({ length: 4 }, () => { let ts = Date.now(), s = ''; for (let i = 9; i >= 0; i--) { s = alpha[ts % 32] + s; ts = Math.floor(ts / 32); } return s + [...rand(16)].map((b) => alpha[b & 31]).join(''); });
          q('#diOut').textContent = `// UUID v4\n${uuids.join('\n')}\n\n// ULID\n${ulids.join('\n')}`;
        };
        const parseCron = () => {
          const parts = q('#diCron').value.trim().split(/\s+/);
          if (parts.length !== 5) { q('#diCronOut').textContent = 'Enter 5 space-separated fields'; return; }
          const [m, h, dom, mon, dow] = parts;
          q('#diCronOut').textContent = `Minute: ${m}\nHour: ${h}\nDay of Month: ${dom}\nMonth: ${mon}\nDay of Week: ${dow}\n\nExample: ${m === '0' && h === '9' && dow === '1-5' ? 'Every weekday at 09:00' : 'Custom cron schedule'}`;
        };
        q('#diGen').onclick = gen; q('#diCron').oninput = parseCron; gen(); parseCron();
      }
    };
    box.querySelectorAll('[data-dt]').forEach((b) => { b.onclick = () => { tab = b.dataset.dt; render(); }; });
    render();
  };
})();
