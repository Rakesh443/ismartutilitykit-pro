/* iSmartUtilityKit v3.4 — Text & Files Pro Pack (6 offline tools: Word Frequency, Case Converter Suite, Line Tools, EPUB Reader, Bulk File Renamer, Hex Viewer) */
(() => {
  'use strict';
  const T = (window.PK_TOOLS = window.PK_TOOLS || {});
  const csvEsc = (v) => { const s = String(v ?? ''); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };

  // ==================== 1. WORD FREQUENCY & KEYWORD DENSITY ====================
  T['word-frequency'] = (box, ctx) => {
    const STOP = new Set(['the','a','an','and','or','but','in','on','at','to','for','of','with','by','is','are','was','were','be','been','it','this','that','as','from','your','you','we','our','can','will','all','not','no','have','has']);
    box.innerHTML = `<div class="studio-card">
      <div class="field-group"><label>Text Input</label><textarea class="textarea" id="wfIn" rows="5">Browser tools keep your files private. Fast browser tools process local files with zero uploads. Private local tools run offline directly in your browser tab.</textarea></div>
      <div class="toolbar">
        <label class="small">N-gram <select class="select" id="wfN" style="width:auto"><option value="1">1-word</option><option value="2">2-word phrases</option><option value="3">3-word phrases</option></select></label>
        <label class="small">Min length <input type="number" class="input" id="wfMin" min="1" max="15" value="3" style="width:60px"></label>
        <label class="check-row small"><input type="checkbox" id="wfStop" checked>Ignore stopwords</label>
        <button type="button" class="btn btn-sm btn-dark" id="wfCsv">Export CSV</button>
        <span class="small muted" id="wfStat"></span>
      </div>
      <div class="data-table-wrap"><table class="data-table"><thead><tr><th>Term</th><th>Count</th><th>Density %</th><th style="width:40%">Bar</th></tr></thead><tbody id="wfBody"></tbody></table></div>
    </div>`;
    let rows = [];
    const q = (s) => box.querySelector(s);
    const run = () => {
      const n = Number(q('#wfN').value) || 1, mn = Number(q('#wfMin').value) || 1, stop = q('#wfStop').checked;
      const words = (q('#wfIn').value.toLowerCase().match(/[a-z0-9']+/g) || []).filter((w) => w.length >= mn && (!stop || n > 1 || !STOP.has(w)));
      const map = new Map();
      for (let i = 0; i <= words.length - n; i++) {
        const key = words.slice(i, i + n).join(' ');
        map.set(key, (map.get(key) || 0) + 1);
      }
      const total = Math.max(1, words.length - n + 1);
      rows = [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, 40);
      const maxC = rows[0]?.[1] || 1;
      q('#wfStat').textContent = `${words.length} counted tokens · ${map.size} unique`;
      q('#wfBody').innerHTML = rows.map(([w, c]) => `<tr><td><strong>${ctx.esc(w)}</strong></td><td class="mono">${c}</td><td class="mono">${((c / total) * 100).toFixed(2)}%</td><td><div style="height:10px;border-radius:5px;background:var(--accent);width:${Math.round((c / maxC) * 100)}%"></div></td></tr>`).join('');
    };
    ['#wfIn', '#wfN', '#wfMin', '#wfStop'].forEach((s) => { q(s).oninput = run; });
    q('#wfCsv').onclick = () => ctx.downloadText(['Term,Count', ...rows.map(([w, c]) => `${csvEsc(w)},${c}`)].join('\n'), 'word-frequency.csv', 'text/csv');
    run();
  };

  // ==================== 2. CASE CONVERTER SUITE ====================
  T['case-converter'] = (box, ctx) => {
    box.innerHTML = `<div class="studio-card">
      <div class="field-group"><label>Input Phrase</label><input class="input" id="ccIn" value="iSmartUtilityKit offline PDF studio v3" style="font-size:15px;font-weight:600"></div>
      <div class="studio-grid-2" id="ccGrid"></div>
    </div>`;
    const q = (s) => box.querySelector(s);
    const wordsOf = (s) => String(s || '').replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[_\-./]+/g, ' ').trim().split(/\s+/).filter(Boolean);
    const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
    const FORMS = [
      ['camelCase', (ws) => ws.map((w, i) => (i ? cap(w) : w.toLowerCase())).join('')],
      ['PascalCase', (ws) => ws.map(cap).join('')],
      ['snake_case', (ws) => ws.map((w) => w.toLowerCase()).join('_')],
      ['SCREAMING_SNAKE_CASE', (ws) => ws.map((w) => w.toUpperCase()).join('_')],
      ['kebab-case', (ws) => ws.map((w) => w.toLowerCase()).join('-')],
      ['COBOL-CASE', (ws) => ws.map((w) => w.toUpperCase()).join('-')],
      ['Title Case', (ws) => ws.map(cap).join(' ')],
      ['Sentence case', (ws) => ws.map((w, i) => (i ? w.toLowerCase() : cap(w))).join(' ')],
      ['dot.case', (ws) => ws.map((w) => w.toLowerCase()).join('.')],
      ['path/case', (ws) => ws.map((w) => w.toLowerCase()).join('/')],
      ['URL slug', (ws) => ws.map((w) => w.toLowerCase().replace(/[^a-z0-9]+/g, '')).filter(Boolean).join('-')],
      ['UPPERCASE', (ws, raw) => raw.toUpperCase()],
      ['lowercase', (ws, raw) => raw.toLowerCase()],
      ['aLtErNaTiNg', (ws, raw) => [...raw].map((c, i) => (i % 2 ? c.toUpperCase() : c.toLowerCase())).join('')]
    ];
    const run = () => {
      const raw = q('#ccIn').value, ws = wordsOf(raw);
      q('#ccGrid').innerHTML = FORMS.map(([lbl, fn], i) => {
        const val = fn(ws, raw);
        return `<div class="ws-row" style="justify-content:space-between;gap:8px;padding:8px 10px">
          <div style="min-width:0"><div class="small muted">${lbl}</div><div class="mono" style="font-size:12.5px;overflow-wrap:anywhere">${ctx.esc(val)}</div></div>
          <button type="button" class="btn btn-sm" data-cp="${i}">Copy</button>
        </div>`;
      }).join('');
      q('#ccGrid').querySelectorAll('[data-cp]').forEach((b) => { b.onclick = () => { const val = FORMS[Number(b.dataset.cp)][1](ws, raw); navigator.clipboard?.writeText(val); ctx.toast('Copied ' + FORMS[Number(b.dataset.cp)][0]); }; });
    };
    q('#ccIn').oninput = run; run();
  };

  // ==================== 3. LINE TOOLS STUDIO ====================
  T['line-tools'] = (box, ctx) => {
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <button type="button" class="btn btn-sm" data-op="rev">Reverse Order</button>
        <button type="button" class="btn btn-sm" data-op="shuf">Shuffle</button>
        <button type="button" class="btn btn-sm" data-op="num">Number Lines</button>
        <button type="button" class="btn btn-sm" data-op="trim">Trim</button>
        <button type="button" class="btn btn-sm" data-op="uniq">Dedupe</button>
        <button type="button" class="btn btn-sm" data-op="blank">Remove Blanks</button>
        <button type="button" class="btn btn-sm" data-op="sort">Sort A→Z</button>
      </div>
      <div class="toolbar">
        <input class="input" id="ltPre" placeholder="Prefix" style="max-width:120px">
        <input class="input" id="ltSuf" placeholder="Suffix" style="max-width:120px">
        <button type="button" class="btn btn-sm btn-yellow" id="ltAffix">Add Prefix/Suffix</button>
        <input class="input" id="ltFilt" placeholder="Filter contains…" style="max-width:160px">
        <button type="button" class="btn btn-sm" id="ltKeep">Keep Matching</button>
        <button type="button" class="btn btn-sm" id="ltDrop">Remove Matching</button>
        <button type="button" class="btn btn-sm btn-dark" id="ltCopy">Copy</button>
      </div>
      <textarea class="textarea" id="ltTxt" rows="10">mango\napple\nbanana\napple\n\ncherry\n  date  \nelderberry</textarea>
      <div class="status-bar"><span id="ltStat"></span></div>
    </div>`;
    const q = (s) => box.querySelector(s);
    const get = () => q('#ltTxt').value.split(/\r?\n/);
    const set = (arr) => { q('#ltTxt').value = arr.join('\n'); q('#ltStat').textContent = `${arr.length} line(s) · ${q('#ltTxt').value.length} chars`; };
    box.querySelectorAll('[data-op]').forEach((b) => {
      b.onclick = () => {
        const op = b.dataset.op; let lines = get();
        if (op === 'rev') lines.reverse();
        else if (op === 'shuf') for (let i = lines.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [lines[i], lines[j]] = [lines[j], lines[i]]; }
        else if (op === 'num') lines = lines.map((l, i) => `${i + 1}. ${l}`);
        else if (op === 'trim') lines = lines.map((l) => l.trim());
        else if (op === 'uniq') lines = [...new Set(lines)];
        else if (op === 'blank') lines = lines.filter((l) => l.trim() !== '');
        else if (op === 'sort') lines.sort((a, b) => a.localeCompare(b));
        set(lines);
      };
    });
    q('#ltAffix').onclick = () => { const p = q('#ltPre').value, s = q('#ltSuf').value; set(get().map((l) => `${p}${l}${s}`)); };
    q('#ltKeep').onclick = () => { const f = q('#ltFilt').value.toLowerCase(); if (f) set(get().filter((l) => l.toLowerCase().includes(f))); };
    q('#ltDrop').onclick = () => { const f = q('#ltFilt').value.toLowerCase(); if (f) set(get().filter((l) => !l.toLowerCase().includes(f))); };
    q('#ltCopy').onclick = () => { navigator.clipboard?.writeText(q('#ltTxt').value); ctx.toast('Copied lines'); };
    set(get());
  };

  // ==================== 4. EPUB READER (OFFLINE VIA JSZIP) ====================
  T['epub-reader'] = (box, ctx) => {
    let chapters = [], chIdx = 0, bookTitle = '', fs = 16;
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <label class="btn btn-sm btn-yellow" style="cursor:pointer">Open .epub<input type="file" accept=".epub,application/epub+zip" id="epFile" class="sr-only"></label>
        <button type="button" class="btn btn-sm" id="epDemo">Load Demo eBook</button>
        <button type="button" class="btn btn-sm" id="epPrev">‹ Prev</button>
        <button type="button" class="btn btn-sm" id="epNext">Next ›</button>
        <button type="button" class="btn btn-sm" id="epFm">A−</button>
        <button type="button" class="btn btn-sm" id="epFp">A+</button>
        <span class="small muted" id="epTitle">No book loaded</span>
      </div>
      <div class="np-layout" style="grid-template-columns:220px minmax(0,1fr)">
        <div class="np-sidebar" id="epToc" style="max-height:520px"></div>
        <article id="epView" class="md-preview" style="min-height:460px;max-height:520px;overflow-y:auto;padding:24px 32px;line-height:1.75;font-family:Georgia,serif"></article>
      </div>
    </div>`;
    const q = (s) => box.querySelector(s);
    const sanitizeHtml = (html) => {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      doc.querySelectorAll('script,style,iframe,object,embed,link,meta').forEach((n) => n.remove());
      doc.querySelectorAll('*').forEach((el) => {
        [...el.attributes].forEach((a) => {
          if (/^on/i.test(a.name) || (/^(href|src)$/i.test(a.name) && /^javascript:/i.test(a.value))) el.removeAttribute(a.name);
        });
      });
      return doc.body ? doc.body.innerHTML : '';
    };
    const render = () => {
      q('#epTitle').textContent = chapters.length ? `${bookTitle} · Chapter ${chIdx + 1}/${chapters.length}` : 'No book loaded';
      q('#epToc').innerHTML = chapters.map((c, i) => `<button type="button" class="ws-row${i === chIdx ? ' active' : ''}" data-c="${i}" style="cursor:pointer;text-align:left;border-color:${i === chIdx ? 'var(--accent)' : 'var(--edge)'}"><strong>${ctx.esc(c.title)}</strong></button>`).join('');
      q('#epToc').querySelectorAll('[data-c]').forEach((b) => { b.onclick = () => { chIdx = Number(b.dataset.c); render(); }; });
      q('#epView').style.fontSize = `${fs}px`;
      q('#epView').innerHTML = chapters[chIdx]?.html || '<p class="muted">Open any DRM-free .epub file or click Load Demo eBook.</p>';
    };
    const openEpub = async (buf) => {
      if (!window.JSZip) return ctx.toast('JSZip required');
      const zip = await window.JSZip.loadAsync(buf);
      const contXml = await zip.file('META-INF/container.xml')?.async('string');
      if (!contXml) throw new Error('Invalid EPUB: missing container.xml');
      const contDoc = new DOMParser().parseFromString(contXml, 'application/xml');
      const opfPath = contDoc.querySelector('rootfile')?.getAttribute('full-path');
      const opfDir = opfPath.includes('/') ? opfPath.slice(0, opfPath.lastIndexOf('/') + 1) : '';
      const opfXml = await zip.file(opfPath)?.async('string');
      const opfDoc = new DOMParser().parseFromString(opfXml, 'application/xml');
      bookTitle = opfDoc.querySelector('title')?.textContent || 'EPUB Book';
      const manifest = new Map();
      opfDoc.querySelectorAll('manifest > item').forEach((it) => manifest.set(it.getAttribute('id'), it.getAttribute('href')));
      const spine = [...opfDoc.querySelectorAll('spine > itemref')].map((ir) => ir.getAttribute('idref'));
      chapters = [];
      for (let i = 0; i < spine.length; i++) {
        const href = manifest.get(spine[i]); if (!href) continue;
        const full = opfDir + href.split('#')[0];
        const raw = await zip.file(full)?.async('string'); if (!raw) continue;
        const doc = new DOMParser().parseFromString(raw, 'text/html');
        const t = doc.querySelector('h1,h2,title')?.textContent?.trim() || `Chapter ${i + 1}`;
        chapters.push({ title: t, html: sanitizeHtml(raw) });
      }
      chIdx = 0; render();
    };
    const makeDemoEpub = async () => {
      const z = new window.JSZip();
      z.file('mimetype', 'application/epub+zip');
      z.file('META-INF/container.xml', `<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`);
      z.file('OEBPS/content.opf', `<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>Offline Browser Handbook</dc:title></metadata><manifest><item id="c1" href="ch1.xhtml" media-type="application/xhtml+xml"/><item id="c2" href="ch2.xhtml" media-type="application/xhtml+xml"/><item id="c3" href="ch3.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="c1"/><itemref idref="c2"/><itemref idref="c3"/></spine></package>`);
      z.file('OEBPS/ch1.xhtml', `<html><body><h1>1. Local-First Tools</h1><p>This demo EPUB archive was generated dynamically inside your browser RAM using <b>JSZip</b> and opened directly by the offline EPUB reader.</p><p>No files are uploaded anywhere, and chapter HTML is sanitized before rendering.</p></body></html>`);
      z.file('OEBPS/ch2.xhtml', `<html><body><h1>2. Reading Comfort</h1><p>Use the <b>A−</b> and <b>A+</b> buttons above to resize typography, or click any chapter title in the Table of Contents rail on the left.</p></body></html>`);
      z.file('OEBPS/ch3.xhtml', `<html><body><h1>3. Bring Your Own Books</h1><p>Drop or select any DRM-free <code>.epub</code> file to read chapters instantly offline inside iSmartUtilityKit.</p></body></html>`);
      return z.generateAsync({ type: 'arraybuffer' });
    };
    q('#epFile').onchange = async (e) => { const f = e.target.files?.[0]; if (f) try { await openEpub(await f.arrayBuffer()); } catch (err) { ctx.toast(err.message); } };
    q('#epDemo').onclick = async () => openEpub(await makeDemoEpub());
    q('#epPrev').onclick = () => { if (chIdx > 0) { chIdx--; render(); } };
    q('#epNext').onclick = () => { if (chIdx < chapters.length - 1) { chIdx++; render(); } };
    q('#epFm').onclick = () => { fs = Math.max(12, fs - 2); render(); };
    q('#epFp').onclick = () => { fs = Math.min(28, fs + 2); render(); };
    q('#epDemo').click();
  };

  // ==================== 5. BULK FILE RENAMER -> ZIP ====================
  T['bulk-renamer'] = (box, ctx) => {
    let files = [];
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <label class="btn btn-sm btn-yellow" style="cursor:pointer">Add Files<input type="file" multiple id="brFile" class="sr-only"></label>
        <button type="button" class="btn btn-sm" id="brDemo">Load 4 Sample Files</button>
        <button type="button" class="btn btn-sm btn-dark" id="brZip">Download Renamed .zip</button>
      </div>
      <div class="studio-grid-2">
        <div class="field-group"><label>Find (plain or regex)</label><input class="input mono" id="brFind" placeholder="e.g. IMG_"></div>
        <div class="field-group"><label>Replace With</label><input class="input mono" id="brRep" placeholder="e.g. vacation-"></div>
        <div class="field-group"><label>Prefix</label><input class="input mono" id="brPre" placeholder="2026-"></div>
        <div class="field-group"><label>Suffix (before extension)</label><input class="input mono" id="brSuf" placeholder="-final"></div>
      </div>
      <div class="toolbar">
        <label class="check-row small"><input type="checkbox" id="brSeq" checked>Append sequence number</label>
        <label class="small">Start <input type="number" class="input" id="brStart" value="1" style="width:60px"></label>
        <label class="small">Pad <input type="number" class="input" id="brPad" min="1" max="6" value="3" style="width:54px"></label>
        <select class="select" id="brCase" style="width:auto"><option value="keep">Keep case</option><option value="lower">lowercase</option><option value="slug">slug-case</option></select>
      </div>
      <div class="data-table-wrap"><table class="data-table"><thead><tr><th>Original Name</th><th>New Name</th><th>Size</th></tr></thead><tbody id="brBody"></tbody></table></div>
    </div>`;
    const q = (s) => box.querySelector(s);
    const rename = (name, idx) => {
      const dot = name.lastIndexOf('.'), ext = dot > 0 ? name.slice(dot) : '', base = dot > 0 ? name.slice(0, dot) : name;
      let stem = base;
      const find = q('#brFind').value, rep = q('#brRep').value;
      if (find) { try { stem = stem.replace(new RegExp(find, 'g'), rep); } catch { stem = stem.split(find).join(rep); } }
      stem = q('#brPre').value + stem + q('#brSuf').value;
      if (q('#brSeq').checked) {
        const start = Number(q('#brStart').value) || 1, pad = Number(q('#brPad').value) || 3;
        stem += '_' + String(start + idx).padStart(pad, '0');
      }
      const cs = q('#brCase').value;
      if (cs === 'lower') stem = stem.toLowerCase();
      else if (cs === 'slug') stem = stem.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      return stem + (cs === 'lower' || cs === 'slug' ? ext.toLowerCase() : ext);
    };
    const render = () => {
      q('#brBody').innerHTML = files.length ? files.map((f, i) => `<tr><td class="mono small">${ctx.esc(f.name)}</td><td class="mono small"><strong>${ctx.esc(rename(f.name, i))}</strong></td><td class="small muted">${ctx.fmtBytes(f.bytes.length)}</td></tr>`).join('') : '<tr><td colspan="3" class="muted">Add files or click Load 4 Sample Files.</td></tr>';
    };
    q('#brFile').onchange = async (e) => {
      for (const f of [...(e.target.files || [])]) files.push({ name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) });
      render(); e.target.value = '';
    };
    q('#brDemo').onclick = () => {
      const enc = new TextEncoder();
      files = ['IMG_0101.txt', 'IMG_0102.txt', 'Screenshot Draft.md', 'Notes Final.csv'].map((name) => ({ name, bytes: enc.encode(`Sample file: ${name}`) }));
      render();
    };
    ['#brFind', '#brRep', '#brPre', '#brSuf', '#brSeq', '#brStart', '#brPad', '#brCase'].forEach((s) => { q(s).oninput = render; q(s).onchange = render; });
    q('#brZip').onclick = async () => {
      if (!files.length || !window.JSZip) return;
      const z = new window.JSZip(); files.forEach((f, i) => z.file(rename(f.name, i), f.bytes));
      ctx.downloadBlob(await z.generateAsync({ type: 'blob' }), 'renamed-files.zip');
    };
    q('#brDemo').click();
  };

  // ==================== 6. STANDALONE WINDOWED HEX VIEWER ====================
  T['hex-viewer'] = (box, ctx) => {
    let bytes = new Uint8Array(0), offset = 0, name = 'sample.bin';
    const PAGE = 256;
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <label class="btn btn-sm btn-yellow" style="cursor:pointer">Open File<input type="file" id="hxFile" class="sr-only"></label>
        <button type="button" class="btn btn-sm" id="hxDemo">Sample Binary</button>
        <button type="button" class="btn btn-sm" id="hxPrev">‹ Prev 256B</button>
        <button type="button" class="btn btn-sm" id="hxNext">Next 256B ›</button>
        <label class="small">Jump hex <input class="input mono" id="hxJump" value="0" style="width:90px"></label>
        <span class="small muted" id="hxInfo"></span>
      </div>
      <pre class="code-out mono" id="hxOut" style="font-size:11.5px;line-height:1.55;overflow-x:auto;white-space:pre"></pre>
      <div class="status-bar"><span id="hxInsp" class="mono small"></span></div>
    </div>`;
    const q = (s) => box.querySelector(s);
    const render = () => {
      offset = Math.max(0, Math.min(Math.max(0, Math.floor((bytes.length - 1) / 16) * 16), offset));
      q('#hxInfo').textContent = `${name} · ${ctx.fmtBytes(bytes.length)} · Offset 0x${offset.toString(16).toUpperCase()}`;
      const lines = [];
      for (let i = offset; i < Math.min(bytes.length, offset + PAGE); i += 16) {
        const slice = bytes.slice(i, i + 16);
        const hex = [...slice].map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' ').padEnd(47, ' ');
        const asc = [...slice].map((b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : '.')).join('');
        lines.push(`${i.toString(16).toUpperCase().padStart(8, '0')}  ${hex}  |${asc}|`);
      }
      q('#hxOut').textContent = lines.join('\n') || '(empty)';
      if (bytes.length >= offset + 4) {
        const dv = new DataView(bytes.buffer, bytes.byteOffset + offset, Math.min(8, bytes.length - offset));
        q('#hxInsp').textContent = `At 0x${offset.toString(16)}: u8=${dv.getUint8(0)} · u16LE=${dv.getUint16(0, true)} · u32LE=${dv.getUint32(0, true)} · u32BE=${dv.getUint32(0, false)}`;
      } else q('#hxInsp').textContent = '';
    };
    q('#hxFile').onchange = async (e) => { const f = e.target.files?.[0]; if (f) { bytes = new Uint8Array(await f.arrayBuffer()); name = f.name; offset = 0; render(); } };
    q('#hxDemo').onclick = () => {
      const hdr = new TextEncoder().encode('%PDF-1.7\n%\xE2\xE3\xCF\xD3\niSmartUtilityKit Binary Inspector Sample — 100% Local Memory View!\n');
      bytes = new Uint8Array(320); bytes.set(hdr); for (let i = hdr.length; i < 320; i++) bytes[i] = (i * 7 + 13) & 255;
      name = 'sample-header.bin'; offset = 0; render();
    };
    q('#hxPrev').onclick = () => { offset = Math.max(0, offset - PAGE); render(); };
    q('#hxNext').onclick = () => { if (offset + PAGE < bytes.length) offset += PAGE; render(); };
    q('#hxJump').onchange = () => { const v = parseInt(q('#hxJump').value.replace(/^0x/i, ''), 16); if (!Number.isNaN(v)) { offset = Math.floor(v / 16) * 16; render(); } };
    q('#hxDemo').click();
  };
})();
