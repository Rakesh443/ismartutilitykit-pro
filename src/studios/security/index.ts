import type { ToolContext } from '../../types/globals';
import {
  decryptAesGcm,
  decryptXChaChaArgon2,
  deriveX25519SharedDemo,
  detectMagicSignature,
  encryptAesGcm,
  encryptXChaChaArgon2,
  estimatePasswordEntropy,
  formatHexDump,
  genEd25519Pair,
  genPassphrase,
  genPassword,
  hashBytesAll,
  redactSecretsAndPii,
  shannonEntropy,
  signEd25519,
  verifyEd25519,
} from './cryptoEngine';
import './security.css';

type TabId = 'vault' | 'keys' | 'hash' | 'pass' | 'redact' | 'file';

export function mountSecurityStudioPro(box: HTMLElement, ctx: ToolContext): void {
  const esc = ctx.esc || ((s: unknown) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'));

  let tab: TabId = 'vault';
  let cipherMode: 'xchacha' | 'aes' = 'xchacha';
  let vaultIn = 'Confidential API credentials or private recovery note.';
  let vaultPw = 'correct-horse-battery-staple';
  let vaultOut = '';

  let edPair: { privHex: string; pubHex: string } | null = null;
  let edMsg = 'Signed release artifact v5.0.0 — iSmartUtilityKit Pro';
  let edSig = '';

  let hashText = 'iSmartUtilityKit Pro v5';
  let hashExpect = '';
  let hashFileBytes: Uint8Array | null = null;
  let hashFileName = '';

  let pwLen = 20;
  let pwOut = genPassword(20, true, true, true);
  let phraseOut = genPassphrase(5);

  let redactIn = 'Email alice@acme.test, IP 192.168.1.42, AWS AKIAIOSFODNN7EXAMPLE, token ghp_1234567890abcdefghijklmnop, PAN ABCDE1234F.';
  let fileInfo: { name: string; size: number; sig: string; entropy: number; dump: string; zipEntries?: string[] } | null = null;
  let statusMsg = 'Ready · @noble Argon2id + XChaCha20-Poly1305, Ed25519, X25519, BLAKE3, SHA3';

  const setStatus = (m: string) => {
    statusMsg = m;
    const el = box.querySelector('#sfpStatus');
    if (el) el.textContent = m;
  };
  const toast = (m: string) => { ctx.toast?.(m); setStatus(m); };
  const copy = async (t: string, l: string) => {
    try { await navigator.clipboard.writeText(t); toast(`Copied ${l}`); }
    catch { toast('Clipboard unavailable'); }
  };

  box.innerHTML = `
    <div class="sfp-shell" id="sfpRoot">
      <div class="sfp-topbar">
        <div class="sfp-group">
          <span class="sfp-v5-badge">SECURITY v5</span>
          <strong style="font-size:13px">Security &amp; File Lab Pro</strong>
          <span class="small muted">Argon2id · XChaCha20 · Ed25519/X25519 · BLAKE3 · SHA3 · Archives</span>
        </div>
      </div>
      <div class="sfp-tabs" id="sfpTabs"></div>
      <div class="sfp-body" id="sfpBody"></div>
      <div class="sfp-statusbar">
        <span id="sfpStatus">${esc(statusMsg)}</span>
        <span>0 uploads · keys stay in RAM</span>
      </div>
    </div>`;

  const renderTabs = () => {
    const defs: Array<[TabId, string]> = [
      ['vault', '🔐 XChaCha20 & AES Vault'],
      ['keys', '🗝 Ed25519 & X25519'],
      ['hash', '# BLAKE3 / SHA3 / SHA2'],
      ['pass', '🔑 Passwords & Entropy'],
      ['redact', '🛡 Secret & PII Redact'],
      ['file', '📦 Magic Hex & Archives'],
    ];
    const el = box.querySelector('#sfpTabs')!;
    el.innerHTML = defs.map(([id, l]) => `<button type="button" class="sfp-tab${tab === id ? ' active' : ''}" data-t="${id}">${l}</button>`).join('');
    el.querySelectorAll<HTMLButtonElement>('[data-t]').forEach((b) => {
      b.onclick = () => { tab = b.dataset.t as TabId; render(); };
    });
  };

  const renderVault = () => {
    const body = box.querySelector('#sfpBody')!;
    body.innerHTML = `
      <div class="sfp-card">
        <div class="sfp-group">
          <button type="button" class="sfp-chip${cipherMode === 'xchacha' ? ' active' : ''}" data-cm="xchacha">Argon2id + XChaCha20-Poly1305 (Modern)</button>
          <button type="button" class="sfp-chip${cipherMode === 'aes' ? ' active' : ''}" data-cm="aes">PBKDF2 (200k) + AES-256-GCM (WebCrypto)</button>
        </div>
      </div>
      <div class="sfp-two-col">
        <div class="sfp-card">
          <strong class="small">Plaintext or Encrypted JSON Envelope</strong>
          <textarea class="sfp-code" id="svIn">${esc(vaultIn)}</textarea>
          <input type="password" class="input mono" id="svPw" value="${esc(vaultPw)}" placeholder="Passphrase…" />
          <div class="sfp-group">
            <button type="button" class="btn btn-sm btn-yellow" id="svEnc">🔒 Encrypt</button>
            <button type="button" class="btn btn-sm btn-dark" id="svDec">🔓 Decrypt</button>
          </div>
        </div>
        <div class="sfp-card">
          <div class="sfp-group" style="justify-content:space-between">
            <strong class="small">Output</strong>
            <button type="button" class="sfp-chip" id="svCopy">Copy</button>
          </div>
          <textarea class="sfp-code" id="svOut" readonly>${esc(vaultOut)}</textarea>
        </div>
      </div>`;

    body.querySelectorAll<HTMLButtonElement>('[data-cm]').forEach((b) => {
      b.onclick = () => { cipherMode = b.dataset.cm as typeof cipherMode; renderVault(); };
    });
    const inEl = body.querySelector('#svIn') as HTMLTextAreaElement;
    const pwEl = body.querySelector('#svPw') as HTMLInputElement;
    const outEl = body.querySelector('#svOut') as HTMLTextAreaElement;
    inEl.oninput = () => { vaultIn = inEl.value; };
    pwEl.oninput = () => { vaultPw = pwEl.value; };

    (body.querySelector('#svEnc') as HTMLButtonElement).onclick = async () => {
      if (!pwEl.value) { toast('Enter a passphrase'); return; }
      try {
        vaultOut = cipherMode === 'xchacha'
          ? encryptXChaChaArgon2(inEl.value, pwEl.value)
          : await encryptAesGcm(inEl.value, pwEl.value);
        outEl.value = vaultOut;
        toast(`Encrypted with ${cipherMode === 'xchacha' ? 'Argon2id + XChaCha20-Poly1305' : 'AES-256-GCM'}`);
      } catch (err) {
        toast(`Encrypt failed: ${err instanceof Error ? err.message : String(err)}`);
      }
    };
    (body.querySelector('#svDec') as HTMLButtonElement).onclick = async () => {
      if (!pwEl.value) { toast('Enter a passphrase'); return; }
      try {
        const src = inEl.value.trim().startsWith('{') ? inEl.value : outEl.value;
        const parsed = JSON.parse(src) as { alg?: string };
        vaultOut = parsed.alg === 'XChaCha20-Poly1305'
          ? decryptXChaChaArgon2(src, pwEl.value)
          : await decryptAesGcm(src, pwEl.value);
        outEl.value = vaultOut;
        toast('Decrypted successfully (integrity tag verified)');
      } catch (err) {
        toast(`Decrypt failed: wrong passphrase or tampered ciphertext (${err instanceof Error ? err.message : String(err)})`);
      }
    };
    (body.querySelector('#svCopy') as HTMLButtonElement).onclick = () => { void copy(outEl.value, 'vault output'); };
  };

  const renderKeys = () => {
    const body = box.querySelector('#sfpBody')!;
    body.innerHTML = `
      <div class="sfp-two-col">
        <div class="sfp-card">
          <div class="sfp-group" style="justify-content:space-between">
            <strong class="small">Ed25519 Digital Signatures (RFC 8032)</strong>
            <button type="button" class="btn btn-sm btn-yellow" id="skGen">Generate Keypair</button>
          </div>
          <label class="small muted">Public Key (hex) <input class="input mono" id="skPub" value="${esc(edPair?.pubHex || '')}" /></label>
          <label class="small muted">Private Key (hex) <input class="input mono" id="skPriv" value="${esc(edPair?.privHex || '')}" /></label>
          <textarea class="sfp-code" id="skMsg" style="min-height:70px">${esc(edMsg)}</textarea>
          <div class="sfp-group">
            <button type="button" class="btn btn-sm btn-dark" id="skSign">✍ Sign</button>
            <button type="button" class="wb-btn" id="skVer">✓ Verify Signature</button>
            <span id="skRes"></span>
          </div>
          <textarea class="sfp-code" id="skSig" style="min-height:60px" placeholder="Signature hex…">${esc(edSig)}</textarea>
        </div>
        <div class="sfp-card">
          <strong class="small">X25519 ECDH Key Exchange (RFC 7748)</strong>
          <p class="small muted" style="margin:0">Generates ephemeral Alice &amp; Bob keypairs and derives identical shared secrets without transmitting private keys.</p>
          <button type="button" class="btn btn-sm btn-dark" id="skDhBtn">Run X25519 Handshake</button>
          <div id="skDhOut" class="small mono" style="word-break:break-all;line-height:1.6"></div>
        </div>
      </div>`;

    if (!edPair) {
      edPair = genEd25519Pair();
      (body.querySelector('#skPub') as HTMLInputElement).value = edPair.pubHex;
      (body.querySelector('#skPriv') as HTMLInputElement).value = edPair.privHex;
    }

    (body.querySelector('#skGen') as HTMLButtonElement).onclick = () => {
      edPair = genEd25519Pair();
      edSig = '';
      renderKeys();
      toast('Generated new Ed25519 keypair');
    };
    (body.querySelector('#skSign') as HTMLButtonElement).onclick = () => {
      edMsg = (body.querySelector('#skMsg') as HTMLTextAreaElement).value;
      const priv = (body.querySelector('#skPriv') as HTMLInputElement).value;
      try {
        edSig = signEd25519(edMsg, priv);
        (body.querySelector('#skSig') as HTMLTextAreaElement).value = edSig;
        toast('Signed message with Ed25519');
      } catch (err) {
        toast(`Sign error: ${err instanceof Error ? err.message : String(err)}`);
      }
    };
    (body.querySelector('#skVer') as HTMLButtonElement).onclick = () => {
      edMsg = (body.querySelector('#skMsg') as HTMLTextAreaElement).value;
      const pub = (body.querySelector('#skPub') as HTMLInputElement).value;
      const sig = (body.querySelector('#skSig') as HTMLTextAreaElement).value;
      const resEl = body.querySelector('#skRes')!;
      try {
        const ok = verifyEd25519(edMsg, sig, pub);
        resEl.innerHTML = ok ? `<span class="sfp-badge-ok">✓ VALID</span>` : `<span class="sfp-badge-err">✕ INVALID</span>`;
        setStatus(ok ? 'Ed25519 signature valid' : 'Ed25519 signature invalid');
      } catch (err) {
        resEl.innerHTML = `<span class="sfp-badge-err">✕ ${esc(err instanceof Error ? err.message : String(err))}</span>`;
      }
    };
    (body.querySelector('#skDhBtn') as HTMLButtonElement).onclick = () => {
      const dh = deriveX25519SharedDemo();
      body.querySelector('#skDhOut')!.innerHTML = `
        <div><strong>Alice Pub:</strong> ${dh.alicePub}</div>
        <div><strong>Bob Pub:</strong> ${dh.bobPub}</div>
        <div><strong>Shared Secret:</strong> ${dh.sharedHex}</div>
        <div style="margin-top:4px"><span class="sfp-badge-ok">${dh.sharedMatch ? '✓ Alice & Bob derived identical 32-byte key' : 'Mismatch'}</span></div>`;
      toast('X25519 shared secret derived');
    };
  };

  const renderHash = () => {
    const body = box.querySelector('#sfpBody')!;
    const bytes = hashFileBytes || new TextEncoder().encode(hashText);
    const digests = hashBytesAll(bytes);
    const normExp = hashExpect.trim().toLowerCase();
    const matched = normExp ? digests.find(([, v]) => v.toLowerCase() === normExp) : undefined;

    body.innerHTML = `
      <div class="sfp-card">
        <div class="sfp-group">
          <label class="btn btn-sm btn-yellow" style="cursor:pointer">Hash Any File<input type="file" id="shFile" class="sr-only" /></label>
          ${hashFileName ? `<span class="small mono">File: <strong>${esc(hashFileName)}</strong> (${bytes.length} B)</span><button type="button" class="sfp-chip" id="shClr">Use Text</button>` : ''}
        </div>
        ${!hashFileBytes ? `<textarea class="sfp-code" id="shTxt" style="min-height:80px">${esc(hashText)}</textarea>` : ''}
        <div class="sfp-group">
          <input class="input mono" id="shExp" value="${esc(hashExpect)}" style="flex:1" placeholder="Optional: paste expected checksum to verify…" />
          ${normExp ? (matched ? `<span class="sfp-badge-ok">✓ Matches ${esc(matched[0])}</span>` : `<span class="sfp-badge-err">✕ No match</span>`) : ''}
        </div>
        <table class="sfp-kv"><tbody>
          ${digests.map(([k, v]) => `<tr><th style="width:140px">${k}</th><td class="mono-cell">${v}</td><td><button type="button" class="sfp-chip" data-cp="${v}">Copy</button></td></tr>`).join('')}
        </tbody></table>
      </div>`;

    (body.querySelector('#shFile') as HTMLInputElement).onchange = async (e) => {
      const f = (e.target as HTMLInputElement).files?.[0];
      if (!f) return;
      hashFileBytes = new Uint8Array(await f.arrayBuffer());
      hashFileName = f.name;
      renderHash();
      toast(`Computed 5 digests for ${f.name}`);
    };
    const clr = body.querySelector('#shClr') as HTMLButtonElement | null;
    if (clr) clr.onclick = () => { hashFileBytes = null; hashFileName = ''; renderHash(); };
    const tEl = body.querySelector('#shTxt') as HTMLTextAreaElement | null;
    if (tEl) tEl.oninput = () => { hashText = tEl.value; renderHash(); };
    (body.querySelector('#shExp') as HTMLInputElement).oninput = (e) => { hashExpect = (e.target as HTMLInputElement).value; renderHash(); };
    body.querySelectorAll<HTMLButtonElement>('[data-cp]').forEach((b) => {
      b.onclick = () => { void copy(b.dataset.cp!, 'digest'); };
    });
  };

  const renderPass = () => {
    const body = box.querySelector('#sfpBody')!;
    const ent = estimatePasswordEntropy(pwOut);
    const pEnt = estimatePasswordEntropy(phraseOut);
    body.innerHTML = `
      <div class="sfp-two-col">
        <div class="sfp-card">
          <strong class="small">CSPRNG Password Generator</strong>
          <input class="input mono" id="spOut" value="${esc(pwOut)}" style="font-size:15px;font-weight:700" />
          <div class="sfp-group">
            <label class="small muted">Len <strong>${pwLen}</strong> <input type="range" id="spLen" min="8" max="64" value="${pwLen}" /></label>
            <button type="button" class="btn btn-sm btn-dark" id="spGen">Regenerate</button>
            <button type="button" class="sfp-chip" id="spCp">Copy</button>
          </div>
          <div class="small mono">Entropy: <strong>${ent.bits} bits</strong> · <span class="sfp-badge-ok">${ent.label}</span> · GPU crack: <strong>${ent.crackTime}</strong></div>
        </div>
        <div class="sfp-card">
          <strong class="small">Diceware-Style Passphrase (5 words)</strong>
          <input class="input mono" id="spPh" value="${esc(phraseOut)}" style="font-size:15px;font-weight:700" />
          <div class="sfp-group">
            <button type="button" class="btn btn-sm btn-dark" id="spPhGen">New Passphrase</button>
            <button type="button" class="sfp-chip" id="spPhCp">Copy</button>
          </div>
          <div class="small mono">Entropy: <strong>${pEnt.bits} bits</strong> · GPU crack: <strong>${pEnt.crackTime}</strong></div>
        </div>
      </div>`;

    (body.querySelector('#spLen') as HTMLInputElement).oninput = (e) => {
      pwLen = Number((e.target as HTMLInputElement).value);
      pwOut = genPassword(pwLen, true, true, true);
      renderPass();
    };
    (body.querySelector('#spGen') as HTMLButtonElement).onclick = () => { pwOut = genPassword(pwLen, true, true, true); renderPass(); };
    (body.querySelector('#spCp') as HTMLButtonElement).onclick = () => { void copy(pwOut, 'password'); };
    (body.querySelector('#spPhGen') as HTMLButtonElement).onclick = () => { phraseOut = genPassphrase(5); renderPass(); };
    (body.querySelector('#spPhCp') as HTMLButtonElement).onclick = () => { void copy(phraseOut, 'passphrase'); };
  };

  const renderRedact = () => {
    const body = box.querySelector('#sfpBody')!;
    const res = redactSecretsAndPii(redactIn);
    body.innerHTML = `
      <div class="sfp-two-col">
        <div class="sfp-card">
          <strong class="small">Input Logs / Config / Text</strong>
          <textarea class="sfp-code" id="srIn">${esc(redactIn)}</textarea>
          <div class="sfp-group">${res.findings.map((f) => `<span class="sfp-badge-err">${esc(f.kind)}: ${f.count}</span>`).join('') || '<span class="sfp-badge-ok">No secrets/PII detected</span>'}</div>
        </div>
        <div class="sfp-card">
          <div class="sfp-group" style="justify-content:space-between">
            <strong class="small">Redacted Safe Output</strong>
            <button type="button" class="sfp-chip" id="srCp">Copy</button>
          </div>
          <textarea class="sfp-code" readonly>${esc(res.redacted)}</textarea>
        </div>
      </div>`;

    (body.querySelector('#srIn') as HTMLTextAreaElement).oninput = (e) => {
      redactIn = (e.target as HTMLTextAreaElement).value;
      renderRedact();
    };
    (body.querySelector('#srCp') as HTMLButtonElement).onclick = () => { void copy(res.redacted, 'redacted text'); };
  };

  const renderFile = () => {
    const body = box.querySelector('#sfpBody')!;
    body.innerHTML = `
      <div class="sfp-card">
        <div class="sfp-group">
          <label class="btn btn-sm btn-yellow" style="cursor:pointer">
            Inspect File / Archive (ZIP · 7z · RAR · GZ · PDF · WASM · EXE)
            <input type="file" id="sfpFileIn" class="sr-only" />
          </label>
        </div>
        ${fileInfo ? `
          <div class="small mono">
            <strong>${esc(fileInfo.name)}</strong> · ${fileInfo.size.toLocaleString()} bytes ·
            Detected: <strong>${esc(fileInfo.sig)}</strong> ·
            Shannon Entropy: <strong>${fileInfo.entropy} / 8.000 bits/byte</strong>
            ${fileInfo.entropy > 7.5 ? ' (likely encrypted/compressed)' : ''}
          </div>
          <pre class="sfp-code" style="min-height:170px;margin:0">${esc(fileInfo.dump)}</pre>
          ${fileInfo.zipEntries?.length ? `<div class="small"><strong>ZIP Archive Contents (${fileInfo.zipEntries.length}):</strong><div class="small mono muted" style="max-height:120px;overflow:auto">${fileInfo.zipEntries.slice(0, 60).map(esc).join('<br/>')}</div></div>` : ''}
        ` : `<p class="small muted" style="margin:0">Drop or choose any file to inspect its true magic-byte signature (21+ formats), Shannon byte entropy, first-256B hex+ASCII dump, and browse ZIP archive contents locally.</p>`}
      </div>`;

    (body.querySelector('#sfpFileIn') as HTMLInputElement).onchange = async (e) => {
      const f = (e.target as HTMLInputElement).files?.[0];
      if (!f) return;
      const bytes = new Uint8Array(await f.arrayBuffer());
      const sig = detectMagicSignature(bytes);
      const entropy = shannonEntropy(bytes);
      const dump = formatHexDump(bytes, 256);
      let zipEntries: string[] | undefined;
      const jszip = (window as unknown as { JSZip?: { loadAsync?: (d: Uint8Array) => Promise<{ files: Record<string, unknown> }> } }).JSZip;
      if (sig.startsWith('ZIP') && jszip?.loadAsync) {
        try {
          const z = await jszip.loadAsync(bytes);
          zipEntries = Object.keys(z.files);
        } catch { /* ignore */ }
      }
      fileInfo = { name: f.name, size: f.size, sig, entropy, dump, zipEntries };
      renderFile();
      toast(`Inspected ${f.name}: ${sig}`);
    };
  };

  const render = () => {
    renderTabs();
    if (tab === 'vault') renderVault();
    else if (tab === 'keys') renderKeys();
    else if (tab === 'hash') renderHash();
    else if (tab === 'pass') renderPass();
    else if (tab === 'redact') renderRedact();
    else renderFile();
  };

  render();
}
