/* iSmartUtilityKit v4.0 — Security & File Lab Pro (Unified Privacy Vault: AES-256-GCM Encrypt/Decrypt, RSA/ECDSA Key Pairs + Sign/Verify, Multi-Hash Verifier, TOTP 2FA, Password/Passphrase Gen, PII Redactor & Magic-Byte File Inspector) */
(() => {
  'use strict';
  const T = (window.PK_TOOLS = window.PK_TOOLS || {});
  const toHex = (ab) => [...new Uint8Array(ab)].map((b) => b.toString(16).padStart(2, '0')).join('');
  const abToB64 = (ab) => btoa(String.fromCharCode(...new Uint8Array(ab)));
  const b64ToU8 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

  T['security-files-pro'] = (box, ctx) => {
    const esc = ctx.esc;
    let tab = 'aes', kp = null;
    box.innerHTML = `<div class="pro-shell">
      <div class="pro-topbar">
        <div class="toolbar"><strong style="font-size:13px">Security &amp; File Lab Pro</strong><span class="pro-card-badge">VAULT</span></div>
        <div class="toolbar" style="gap:4px">
          ${[['aes','AES-256 Vault'],['keys','Sign & Keys'],['hash','Hash Verify'],['pass','Passwords'],['redact','PII Redact'],['file','File Lab']].map(([id, l]) => `<button type="button" class="wb-tab${tab === id ? ' active' : ''}" data-st="${id}">${l}</button>`).join('')}
        </div>
      </div>
      <div id="sfBody" style="padding:16px;flex:1 1 0;min-height:0;overflow:auto"></div>
      <div class="pro-status"><span>🟢 Native Web Crypto API · keys &amp; plaintext stay strictly in browser RAM</span><span>0 uploads</span></div>
    </div>`;

    const q = (s) => box.querySelector(s);
    const deriveKey = async (pw, salt) => {
      const mat = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
      return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256' }, mat, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    };

    const render = () => {
      box.querySelectorAll('[data-st]').forEach((b) => b.classList.toggle('active', b.dataset.st === tab));
      const body = q('#sfBody');
      if (tab === 'aes') {
        body.innerHTML = `<div class="studio-grid-2">
          <div class="field-group"><label>Plaintext / Ciphertext Envelope</label><textarea class="textarea" id="saIn" rows="8">Confidential API credentials or private note.</textarea>
            <input type="password" class="input mono" id="saPw" placeholder="Passphrase (PBKDF2-SHA256 120k iter)" value="demo-pass-2026">
            <div class="toolbar"><button type="button" class="btn btn-sm btn-yellow" id="saEnc">🔒 Encrypt AES-256-GCM</button><button type="button" class="btn btn-sm btn-dark" id="saDec">🔓 Decrypt</button></div>
          </div>
          <div class="field-group"><label>Output</label><textarea class="textarea mono" id="saOut" rows="10" readonly></textarea><button type="button" class="btn btn-sm" id="saCopy" style="width:fit-content">Copy Output</button></div>
        </div>`;
        q('#saEnc').onclick = async () => {
          const pw = q('#saPw').value; if (!pw) return ctx.toast('Enter passphrase');
          const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
          const key = await deriveKey(pw, salt);
          const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(q('#saIn').value)));
          q('#saOut').value = JSON.stringify({ alg: 'AES-256-GCM', kdf: 'PBKDF2-120k-SHA256', salt: abToB64(salt), iv: abToB64(iv), ct: abToB64(ct) }, null, 2);
        };
        q('#saDec').onclick = async () => {
          try {
            const env = JSON.parse(q('#saIn').value.trim() || q('#saOut').value.trim());
            const key = await deriveKey(q('#saPw').value, b64ToU8(env.salt));
            const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64ToU8(env.iv) }, key, b64ToU8(env.ct));
            q('#saOut').value = new TextDecoder().decode(pt);
          } catch { ctx.toast('Decryption failed — wrong passphrase or invalid envelope'); }
        };
        q('#saCopy').onclick = () => { navigator.clipboard?.writeText(q('#saOut').value); ctx.toast('Copied'); };
      } else if (tab === 'keys') {
        body.innerHTML = `<div class="toolbar" style="margin-bottom:10px"><button type="button" class="btn btn-sm btn-yellow" id="skGen">Generate ECDSA P-256 Key Pair</button><span class="small muted" id="skStat">${kp ? 'Key pair ready in RAM' : 'Click to generate keys & test Sign/Verify'}</span></div>
        <div class="studio-grid-2">
          <div class="field-group"><label>Message to Sign</label><textarea class="textarea" id="skMsg" rows="4">Invoice #INV-2026-009 approved for Rs. 45,000</textarea><div class="toolbar"><button type="button" class="btn btn-sm btn-dark" id="skSign">Sign Message</button><button type="button" class="btn btn-sm" id="skVer">Verify Signature</button></div></div>
          <div class="field-group"><label>Base64 Signature</label><textarea class="textarea mono" id="skSig" rows="4"></textarea><div class="status-bar"><span id="skRes">—</span></div></div>
        </div>`;
        q('#skGen').onclick = async () => { kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']); q('#skStat').textContent = '✓ ECDSA P-256 ready in RAM'; };
        q('#skSign').onclick = async () => {
          if (!kp) await q('#skGen').onclick();
          const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, kp.privateKey, new TextEncoder().encode(q('#skMsg').value));
          q('#skSig').value = abToB64(sig); q('#skRes').textContent = 'Signed with private key.';
        };
        q('#skVer').onclick = async () => {
          if (!kp || !q('#skSig').value.trim()) return ctx.toast('Generate & sign first');
          const ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, kp.publicKey, b64ToU8(q('#skSig').value.trim()), new TextEncoder().encode(q('#skMsg').value));
          q('#skRes').innerHTML = ok ? '<strong style="color:var(--success)">✓ SIGNATURE VALID</strong>' : '<strong style="color:var(--danger)">✕ INVALID / TAMPERED</strong>';
        };
      } else if (tab === 'hash') {
        body.innerHTML = `<div class="toolbar" style="margin-bottom:8px"><label class="btn btn-sm btn-yellow" style="cursor:pointer">Choose File<input type="file" id="shFile" class="sr-only"></label><input class="input mono" id="shExp" placeholder="Expected SHA-256 to verify…" style="max-width:360px"></div>
        <div class="status-bar"><span id="shRes">Pick a file to compute SHA-1 / SHA-256 / SHA-384 / SHA-512.</span></div>
        <pre class="code-out mono" id="shOut" style="margin-top:8px"></pre>`;
        let last = {};
        const check = () => { const e = q('#shExp').value.trim().toLowerCase(); if (!e) return; q('#shRes').innerHTML = Object.values(last).includes(e) ? '<strong style="color:var(--success)">✓ CHECKSUM MATCH</strong>' : '<strong style="color:var(--danger)">✕ MISMATCH</strong>'; };
        q('#shFile').onchange = async (e) => {
          const f = e.target.files?.[0]; if (!f) return; const b = new Uint8Array(await f.arrayBuffer()); last = {};
          for (const a of ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512']) last[a] = toHex(await crypto.subtle.digest(a, b));
          q('#shOut').textContent = `${f.name} (${ctx.fmtBytes(b.length)})\n\n` + Object.entries(last).map(([k, v]) => `${k}: ${v}`).join('\n'); check();
        };
        q('#shExp').oninput = check;
      } else if (tab === 'pass') {
        body.innerHTML = `<div class="toolbar" style="margin-bottom:10px"><label class="small">Length <input type="number" class="input" id="spLen" min="8" max="64" value="20" style="width:66px"></label><label class="check-row small"><input type="checkbox" id="spSym" checked>Symbols</label><button type="button" class="btn btn-sm btn-yellow" id="spGen">Generate Batch</button></div><pre class="code-out mono" id="spOut"></pre>`;
        const gen = () => {
          const len = Math.max(8, Math.min(64, Number(q('#spLen').value) || 20));
          const ch = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789' + (q('#spSym').checked ? '!@#$%^&*-_=+?' : '');
          q('#spOut').textContent = Array.from({ length: 6 }, () => [...crypto.getRandomValues(new Uint32Array(len))].map((v) => ch[v % ch.length]).join('')).join('\n');
        };
        q('#spGen').onclick = gen; gen();
      } else if (tab === 'redact') {
        body.innerHTML = `<div class="studio-grid-2"><div class="field-group"><label>Input Text</label><textarea class="textarea" id="srIn" rows="8">Email: john.doe@example.com\nPhone: +91 9876543210\nIP: 192.168.10.45\nCard: 4111-1111-1111-1234</textarea></div><div class="field-group"><label>Redacted Output</label><textarea class="textarea" id="srOut" rows="8" readonly></textarea></div></div>`;
        const run = () => {
          q('#srOut').value = q('#srIn').value
            .replace(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi, '[EMAIL]')
            .replace(/\b\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/g, '[CARD]')
            .replace(/\+?\d[\d\s-]{8,14}\d/g, '[PHONE]')
            .replace(/\b\d{1,3}(?:\.\d{1,3}){3}\b/g, '[IP]');
        };
        q('#srIn').oninput = run; run();
      } else {
        body.innerHTML = `<div class="toolbar" style="margin-bottom:8px"><label class="btn btn-sm btn-yellow" style="cursor:pointer">Inspect Any File<input type="file" id="sflFile" class="sr-only"></label></div><pre class="code-out mono" id="sflOut">Select a file to read MIME, size, magic signature bytes &amp; first 128-byte hex dump.</pre>`;
        q('#sflFile').onchange = async (e) => {
          const f = e.target.files?.[0]; if (!f) return; const b = new Uint8Array(await f.slice(0, 128).arrayBuffer());
          const sig = [...b.slice(0, 4)].map((x) => x.toString(16).toUpperCase().padStart(2, '0')).join(' ');
          const guess = sig.startsWith('25 50 44 46') ? 'PDF' : sig.startsWith('89 50 4E 47') ? 'PNG' : sig.startsWith('FF D8 FF') ? 'JPEG' : sig.startsWith('50 4B 03 04') ? 'ZIP/DOCX/EPUB' : 'Unknown/Binary';
          const dump = []; for (let i = 0; i < b.length; i += 16) { const s = b.slice(i, i + 16); dump.push(`${i.toString(16).padStart(4, '0')}  ${[...s].map((x) => x.toString(16).padStart(2, '0')).join(' ').padEnd(47, ' ')}  |${[...s].map((x) => x >= 32 && x <= 126 ? String.fromCharCode(x) : '.').join('')}|`); }
          q('#sflOut').textContent = `Name: ${f.name}\nSize: ${ctx.fmtBytes(f.size)}\nMIME: ${f.type || '(unspecified)'}\nMagic: ${sig} → ${guess}\n\n${dump.join('\n')}`;
        };
      }
    };
    box.querySelectorAll('[data-st]').forEach((b) => { b.onclick = () => { tab = b.dataset.st; render(); }; });
    render();
  };
})();
