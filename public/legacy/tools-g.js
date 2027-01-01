/* iSmartUtilityKit v3 Tools G — 8 new studios: Flowchart/Sequence, JSON->TS/Zod/Schema, CIDR/IPv6, Mind Map, Slide Deck, Kanban, Gantt, ATS Resume */
(() => {
  'use strict';
  const T = (window.PK_TOOLS = window.PK_TOOLS || {});

  // ==================== 1. CODE TO FLOWCHART & SEQUENCE DIAGRAM ====================
  T['mermaid-diagram'] = (box, ctx) => {
    const SAMPLES = {
      flow: `flowchart TD\nA([Start Order]) --> B[Validate Cart]\nB --> C{In Stock?}\nC -->|Yes| D[(Charge & Save DB)]\nC -->|No| E[Notify Out of Stock]\nD --> F([Send Receipt])`,
      seq: `sequenceDiagram\nUser->>WebApp: Click Pay\nWebApp->>API: POST /orders\nAPI->>DB: Insert Order\nDB-->>API: order_id\nAPI-->>WebApp: 201 Created\nWebApp-->>User: Show UPI Receipt`
    };
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <button type="button" class="btn btn-sm btn-yellow" id="mdFlow">Flowchart Sample</button>
        <button type="button" class="btn btn-sm" id="mdSeq">Sequence Sample</button>
        <button type="button" class="btn btn-sm" id="mdSvg" style="margin-left:auto">Download SVG</button>
        <button type="button" class="btn btn-sm btn-accent" id="mdPng">Download PNG</button>
      </div>
      <div class="studio-grid-2">
        <textarea class="textarea mono" id="mdIn" rows="11">${ctx.esc(SAMPLES.flow)}</textarea>
        <div class="preview-box" id="mdOut" style="overflow:auto;min-height:280px;background:#fff"></div>
      </div>
    </div>`;
    let lastSvg = '';
    const renderFlow = (lines) => {
      const nodes = new Map(), edges = [];
      const parseNode = (tok) => {
        tok = tok.trim();
        let m = tok.match(/^([A-Za-z0-9_]+)\s*\(\[([^\]]+)\]\)$/);
        if (m) return { id: m[1], label: m[2], shape: 'pill' };
        m = tok.match(/^([A-Za-z0-9_]+)\s*\[\(([^)]+)\)\]$/);
        if (m) return { id: m[1], label: m[2], shape: 'db' };
        m = tok.match(/^([A-Za-z0-9_]+)\s*\{([^}]+)\}$/);
        if (m) return { id: m[1], label: m[2], shape: 'diamond' };
        m = tok.match(/^([A-Za-z0-9_]+)\s*\[([^\]]+)\]$/);
        if (m) return { id: m[1], label: m[2], shape: 'rect' };
        m = tok.match(/^([A-Za-z0-9_]+)\s*\(([^)]+)\)$/);
        if (m) return { id: m[1], label: m[2], shape: 'round' };
        m = tok.match(/^([A-Za-z0-9_]+)$/);
        if (m) return { id: m[1], label: m[1], shape: 'rect' };
        return null;
      };
      lines.forEach((ln) => {
        const em = ln.match(/^(.+?)\s*-->\s*(?:\|([^|]+)\|)?\s*(.+)$/);
        if (!em) return;
        const a = parseNode(em[1]), b = parseNode(em[3]);
        if (!a || !b) return;
        if (!nodes.has(a.id)) nodes.set(a.id, { ...a, level: 0 });
        if (!nodes.has(b.id)) nodes.set(b.id, { ...b, level: 0 });
        edges.push({ from: a.id, to: b.id, label: (em[2] || '').trim() });
      });
      // Assign BFS levels
      for (let pass = 0; pass < nodes.size + 1; pass++) {
        edges.forEach((e) => {
          const u = nodes.get(e.from), v = nodes.get(e.to);
          if (v.level <= u.level) v.level = u.level + 1;
        });
      }
      const levels = [];
      nodes.forEach((n) => { (levels[n.level] = levels[n.level] || []).push(n); });
      const nw = 156, nh = 54, gapX = 50, gapY = 58, pad = 34;
      const maxCols = Math.max(1, ...levels.map((l) => l?.length || 0));
      const W = Math.max(460, maxCols * (nw + gapX) - gapX + pad * 2);
      const H = Math.max(220, levels.length * (nh + gapY) - gapY + pad * 2);
      levels.forEach((row, r) => {
        if (!row) return;
        const rw = row.length * (nw + gapX) - gapX;
        row.forEach((n, c) => { n.x = (W - rw) / 2 + c * (nw + gapX); n.y = pad + r * (nh + gapY); n.w = nw; n.h = nh; });
      });
      const els = [];
      edges.forEach((e) => {
        const a = nodes.get(e.from), b = nodes.get(e.to);
        const x1 = a.x + a.w / 2, y1 = a.y + a.h, x2 = b.x + b.w / 2, y2 = b.y;
        const my = (y1 + y2) / 2;
        els.push(`<path d="M${x1},${y1} C${x1},${my} ${x2},${my} ${x2},${y2}" fill="none" stroke="#475569" stroke-width="2" marker-end="url(#arw)"/>`);
        if (e.label) els.push(`<rect x="${(x1+x2)/2-22}" y="${my-10}" width="44" height="20" rx="4" fill="#fff"/><text x="${(x1+x2)/2}" y="${my+4}" font-size="11" font-weight="700" text-anchor="middle" fill="#3554f5">${ctx.esc(e.label)}</text>`);
      });
      nodes.forEach((n) => {
        if (n.shape === 'diamond') els.push(`<polygon points="${n.x+n.w/2},${n.y-6} ${n.x+n.w+6},${n.y+n.h/2} ${n.x+n.w/2},${n.y+n.h+6} ${n.x-6},${n.y+n.h/2}" fill="#fef08a" stroke="#a16207" stroke-width="2"/>`);
        else if (n.shape === 'db') els.push(`<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="12" fill="#e0e7ff" stroke="#4338ca" stroke-width="2"/><ellipse cx="${n.x+n.w/2}" cy="${n.y+8}" rx="${n.w/2}" ry="8" fill="#c7d2fe" stroke="#4338ca" stroke-width="1.5"/>`);
        else if (n.shape === 'pill') els.push(`<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="${n.h/2}" fill="#bbf7d0" stroke="#166534" stroke-width="2"/>`);
        else els.push(`<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="${n.shape==='round'?12:4}" fill="#dbeafe" stroke="#1d4ed8" stroke-width="2"/>`);
        els.push(`<text x="${n.x+n.w/2}" y="${n.y+n.h/2+4}" font-size="12.5" font-weight="700" font-family="system-ui,sans-serif" text-anchor="middle" fill="#0f172a">${ctx.esc(n.label)}</text>`);
      });
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs><marker id="arw" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#475569"/></marker></defs><rect width="${W}" height="${H}" fill="#fdfcf9"/>${els.join('')}</svg>`;
    };
    const renderSeq = (lines) => {
      const actors = [], msgs = [];
      const addA = (a) => { if (!actors.includes(a)) actors.push(a); };
      lines.forEach((ln) => {
        const m = ln.match(/^([A-Za-z0-9_ ]+?)\s*(-->>|->>|-->|->)\s*([A-Za-z0-9_ ]+?)\s*:\s*(.+)$/);
        if (!m) return;
        const a = m[1].trim(), b = m[3].trim(); addA(a); addA(b);
        msgs.push({ a, b, dashed: m[2].startsWith('--'), text: m[4].trim() });
      });
      const stepX = 148, pad = 40, topY = 56, rowH = 44;
      const W = Math.max(420, actors.length * stepX + pad * 2);
      const H = Math.max(220, topY + msgs.length * rowH + 64);
      const ax = (name) => pad + actors.indexOf(name) * stepX + stepX / 2;
      const els = actors.map((a) => {
        const x = ax(a);
        return `<rect x="${x-54}" y="14" width="108" height="32" rx="8" fill="#dbeafe" stroke="#1d4ed8" stroke-width="2"/><text x="${x}" y="34" font-size="12" font-weight="700" font-family="system-ui,sans-serif" text-anchor="middle" fill="#0f172a">${ctx.esc(a)}</text><line x1="${x}" y1="46" x2="${x}" y2="${H-20}" stroke="#94a3b8" stroke-dasharray="5 5"/>`;
      });
      msgs.forEach((m, i) => {
        const y = topY + 28 + i * rowH, x1 = ax(m.a), x2 = ax(m.b);
        els.push(`<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="${m.dashed?'#64748b':'#3554f5'}" stroke-width="2"${m.dashed?' stroke-dasharray="5 4"':''} marker-end="url(#arw)"/>`);
        els.push(`<rect x="${(x1+x2)/2-55}" y="${y-20}" width="110" height="16" rx="3" fill="#fdfcf9"/><text x="${(x1+x2)/2}" y="${y-8}" font-size="11" font-weight="600" font-family="system-ui,sans-serif" text-anchor="middle" fill="#0f172a">${ctx.esc(m.text)}</text>`);
      });
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs><marker id="arw" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#3554f5"/></marker></defs><rect width="${W}" height="${H}" fill="#fdfcf9"/>${els.join('')}</svg>`;
    };
    const render = () => {
      const raw = box.querySelector('#mdIn').value.trim().split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
      const isSeq = raw[0]?.toLowerCase().startsWith('sequence') || raw.some((l) => l.includes('->>'));
      lastSvg = isSeq ? renderSeq(raw) : renderFlow(raw);
      box.querySelector('#mdOut').innerHTML = lastSvg;
    };
    box.querySelector('#mdFlow').onclick = () => { box.querySelector('#mdIn').value = SAMPLES.flow; render(); };
    box.querySelector('#mdSeq').onclick = () => { box.querySelector('#mdIn').value = SAMPLES.seq; render(); };
    box.querySelector('#mdIn').oninput = render;
    box.querySelector('#mdSvg').onclick = () => ctx.downloadText(lastSvg, 'diagram.svg', 'image/svg+xml');
    box.querySelector('#mdPng').onclick = () => {
      const im = new Image();
      im.onload = () => {
        const c = document.createElement('canvas'); c.width = im.width * 2; c.height = im.height * 2;
        const g = c.getContext('2d'); g.scale(2, 2); g.drawImage(im, 0, 0);
        c.toBlob((b) => b && ctx.downloadBlob(b, 'diagram.png'));
      };
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(lastSvg);
    };
    render();
  };

  // ==================== 2. JSON -> TYPESCRIPT / ZOD / JSON SCHEMA / GO ====================
  T['json-schema-gen'] = (box, ctx) => {
    const SAMPLE = JSON.stringify({ id: 101, name: 'iSmartUtilityKit', active: true, tags: ['offline', 'v3'], owner: { email: 'admin@example.com', verified: true } }, null, 2);
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <input class="input" id="jsRoot" value="RootModel" style="max-width:160px" placeholder="Root name">
        <select class="select" id="jsTarget" style="width:auto"><option value="ts">TypeScript Interfaces</option><option value="zod">Zod Schema</option><option value="schema">JSON Schema (Draft-07)</option><option value="go">Go Structs</option><option value="py">Python Dataclass</option></select>
        <button type="button" class="btn btn-sm btn-accent" id="jsCopy" style="margin-left:auto">Copy Output</button>
      </div>
      <div class="studio-grid-2">
        <textarea class="textarea mono" id="jsIn" rows="12">${ctx.esc(SAMPLE)}</textarea>
        <pre class="code-out" id="jsOut" style="min-height:240px;margin:0"></pre>
      </div>
    </div>`;
    const cap = (s) => String(s || 'Item').replace(/[^a-zA-Z0-9]/g, ' ').trim().split(/\s+/).map((w) => w[0].toUpperCase() + w.slice(1)).join('') || 'Item';
    const toTs = (v, name, defs = []) => {
      if (v === null) return 'null';
      if (Array.isArray(v)) return `${v.length ? toTs(v[0], name + 'Item', defs) : 'unknown'}[]`;
      if (typeof v === 'object') {
        const lines = Object.entries(v).map(([k, val]) => `  ${k}: ${toTs(val, name + cap(k), defs)};`);
        defs.push(`export interface ${name} {\n${lines.join('\n')}\n}`);
        return name;
      }
      return typeof v;
    };
    const toZod = (v) => {
      if (v === null) return 'z.null()';
      if (Array.isArray(v)) return `z.array(${v.length ? toZod(v[0]) : 'z.any()'})`;
      if (typeof v === 'object') return `z.object({\n${Object.entries(v).map(([k, val]) => `  ${k}: ${toZod(val)},`).join('\n')}\n})`;
      if (typeof v === 'string') return 'z.string()';
      if (typeof v === 'number') return 'z.number()';
      if (typeof v === 'boolean') return 'z.boolean()';
      return 'z.any()';
    };
    const toJsonSchema = (v) => {
      if (v === null) return { type: 'null' };
      if (Array.isArray(v)) return { type: 'array', items: v.length ? toJsonSchema(v[0]) : {} };
      if (typeof v === 'object') {
        const props = {};
        Object.entries(v).forEach(([k, val]) => props[k] = toJsonSchema(val));
        return { type: 'object', properties: props, required: Object.keys(v) };
      }
      return { type: typeof v === 'number' && Number.isInteger(v) ? 'integer' : typeof v };
    };
    const toGo = (v, name, defs = []) => {
      if (v === null) return 'any';
      if (Array.isArray(v)) return `[]${v.length ? toGo(v[0], name + 'Item', defs) : 'any'}`;
      if (typeof v === 'object') {
        const lines = Object.entries(v).map(([k, val]) => `\t${cap(k)} ${toGo(val, name + cap(k), defs)} \`json:"${k}"\``);
        defs.push(`type ${name} struct {\n${lines.join('\n')}\n}`);
        return name;
      }
      if (typeof v === 'number') return Number.isInteger(v) ? 'int64' : 'float64';
      if (typeof v === 'boolean') return 'bool';
      return 'string';
    };
    const toPy = (v, name, defs = []) => {
      if (v === null) return 'None';
      if (Array.isArray(v)) return `list[${v.length ? toPy(v[0], name + 'Item', defs) : 'Any'}]`;
      if (typeof v === 'object') {
        const lines = Object.entries(v).map(([k, val]) => `    ${k}: ${toPy(val, name + cap(k), defs)}`);
        defs.push(`@dataclass\nclass ${name}:\n${lines.join('\n') || '    pass'}`);
        return name;
      }
      if (typeof v === 'number') return Number.isInteger(v) ? 'int' : 'float';
      if (typeof v === 'boolean') return 'bool';
      return 'str';
    };
    const render = () => {
      try {
        const obj = JSON.parse(box.querySelector('#jsIn').value);
        const root = cap(box.querySelector('#jsRoot').value || 'RootModel');
        const tgt = box.querySelector('#jsTarget').value;
        let out = '';
        if (tgt === 'ts') { const defs = []; toTs(obj, root, defs); out = defs.reverse().join('\n\n'); }
        else if (tgt === 'zod') out = `import { z } from 'zod';\n\nexport const ${root}Schema = ${toZod(obj)};`;
        else if (tgt === 'schema') out = JSON.stringify({ $schema: 'https://json-schema.org/draft-07/schema#', title: root, ...toJsonSchema(obj) }, null, 2);
        else if (tgt === 'go') { const defs = []; toGo(obj, root, defs); out = defs.reverse().join('\n\n'); }
        else { const defs = []; toPy(obj, root, defs); out = `from dataclasses import dataclass\n\n` + defs.reverse().join('\n\n'); }
        box.querySelector('#jsOut').textContent = out;
      } catch (e) { box.querySelector('#jsOut').textContent = `Invalid JSON: ${e.message}`; }
    };
    ['jsIn','jsRoot','jsTarget'].forEach((id) => box.querySelector(`#${id}`).oninput = render);
    box.querySelector('#jsCopy').onclick = () => { navigator.clipboard?.writeText(box.querySelector('#jsOut').textContent).catch(()=>{}); ctx.toast('Copied generated schema'); };
    render();
  };

  // ==================== 3. IP SUBNET & CIDR CALCULATOR ====================
  T['network-cidr'] = (box) => {
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <input class="input mono" id="ncIn" value="192.168.10.42/24" style="max-width:260px;font-weight:800">
        <button type="button" class="btn btn-sm" data-c="10.0.0.1/8">/8</button>
        <button type="button" class="btn btn-sm" data-c="172.16.4.0/20">/20</button>
        <button type="button" class="btn btn-sm" data-c="192.168.1.5/24">/24</button>
        <button type="button" class="btn btn-sm" data-c="192.168.1.10/28">/28</button>
      </div>
      <div id="ncOut" class="ws-list"></div>
    </div>`;
    const toInt = (ip) => ip.split('.').reduce((acc, o) => ((acc << 8) + (+o & 255)) >>> 0, 0);
    const toIp = (n) => [24, 16, 8, 0].map((s) => (n >>> s) & 255).join('.');
    const toBin = (n) => [24, 16, 8, 0].map((s) => ((n >>> s) & 255).toString(2).padStart(8, '0')).join('.');
    const render = () => {
      const m = box.querySelector('#ncIn').value.trim().match(/^(\d+\.\d+\.\d+\.\d+)(?:\/(\d+))?$/);
      if (!m) { box.querySelector('#ncOut').innerHTML = '<div class="empty-striped">Enter IPv4 CIDR like 192.168.1.0/24</div>'; return; }
      const pfx = Math.max(0, Math.min(32, m[2] !== undefined ? +m[2] : 24));
      const ip = toInt(m[1]);
      const mask = pfx === 0 ? 0 : (0xffffffff << (32 - pfx)) >>> 0;
      const wild = (~mask) >>> 0;
      const net = (ip & mask) >>> 0;
      const bcast = (net | wild) >>> 0;
      const total = Math.pow(2, 32 - pfx);
      const usable = pfx >= 31 ? total : Math.max(0, total - 2);
      const first = pfx >= 31 ? net : (net + 1) >>> 0;
      const last = pfx >= 31 ? bcast : (bcast - 1) >>> 0;
      const cls = (ip >>> 24) < 128 ? 'A' : (ip >>> 24) < 192 ? 'B' : (ip >>> 24) < 224 ? 'C' : 'D/E';
      const rows = [
        ['Network Address', toIp(net)],
        ['Broadcast Address', toIp(bcast)],
        ['Subnet Mask', `${toIp(mask)} (/${pfx})`],
        ['Wildcard Mask', toIp(wild)],
        ['Usable Host Range', `${toIp(first)} – ${toIp(last)}`],
        ['Total / Usable IPs', `${total.toLocaleString()} / ${usable.toLocaleString()} (Class ${cls})`],
        ['Binary Mask', toBin(mask)]
      ];
      box.querySelector('#ncOut').innerHTML = rows.map(([k, v]) => `<div class="ws-row"><strong>${k}</strong><span class="mono small" style="margin-left:auto">${v}</span></div>`).join('');
    };
    box.querySelectorAll('[data-c]').forEach((b) => b.onclick = () => { box.querySelector('#ncIn').value = b.dataset.c; render(); });
    box.querySelector('#ncIn').oninput = render; render();
  };

  // ==================== 4. OUTLINE TO MIND MAP STUDIO ====================
  T['mindmap-studio'] = (box, ctx) => {
    const SAMPLE = `iSmartUtilityKit v3\n  Whiteboard & Visio\n    Sticky Notes\n    Flowchart Stencils\n    Undo / Redo\n  Business & GST\n    Invoices & Quotes\n    Kanban & Gantt\n    ATS Resume PDF\n  Privacy & Offline\n    Zero Uploads\n    AES-256 & TOTP`;
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <span class="small muted">Indent lines with 2 spaces per level</span>
        <a href="#/tool/visual-mindmap" class="btn btn-sm btn-yellow" style="margin-left:auto">Open Visual Canvas →</a>
        <button type="button" class="btn btn-sm" id="mmSvg">Download SVG</button>
        <button type="button" class="btn btn-sm btn-accent" id="mmPng">Download PNG</button>
      </div>
      <div class="studio-grid-2">
        <textarea class="textarea mono" id="mmIn" rows="12">${ctx.esc(SAMPLE)}</textarea>
        <div class="preview-box" id="mmOut" style="overflow:auto;min-height:300px;background:#fdfcf9"></div>
      </div>
    </div>`;
    let lastSvg = '';
    const COLORS = ['#3554f5', '#0d9488', '#db2777', '#d97706', '#7c3aed', '#15803d'];
    const render = () => {
      const lines = box.querySelector('#mmIn').value.split(/\r?\n/).filter((l) => l.trim());
      if (!lines.length) return;
      const root = { label: lines[0].trim(), children: [], depth: 0 };
      const stack = [root];
      lines.slice(1).forEach((ln) => {
        const ind = ln.match(/^(\s*)/)[1].length;
        const depth = Math.max(1, Math.floor(ind / 2));
        const node = { label: ln.trim(), children: [], depth };
        while (stack.length > depth) stack.pop();
        stack[stack.length - 1].children.push(node);
        stack.push(node);
      });
      const countLeaves = (n) => n.children.length ? n.children.reduce((s, c) => s + countLeaves(c), 0) : 1;
      const leaves = countLeaves(root);
      const W = 760, H = Math.max(300, leaves * 44 + 40);
      const els = [];
      let yCur = 20;
      const layout = (n, col) => {
        const x = 36 + n.depth * 210;
        let y;
        if (!n.children.length) { y = yCur + 16; yCur += 42; }
        else {
          const ys = n.children.map((ch, idx) => layout(ch, n.depth === 0 ? COLORS[idx % COLORS.length] : col));
          y = (ys[0] + ys[ys.length - 1]) / 2;
        }
        n.x = x; n.y = y; n.col = col;
        n.children.forEach((ch) => {
          const mx = (n.x + 150 + ch.x) / 2;
          els.push(`<path d="M${n.x+150},${n.y} C${mx},${n.y} ${mx},${ch.y} ${ch.x},${ch.y}" fill="none" stroke="${ch.col}" stroke-width="2.2"/>`);
        });
        const bg = n.depth === 0 ? '#1d1c1a' : n.depth === 1 ? col : '#ffffff';
        const fg = n.depth <= 1 ? '#ffffff' : '#0f172a';
        els.push(`<rect x="${x}" y="${y-16}" width="150" height="32" rx="10" fill="${bg}" stroke="${col}" stroke-width="2"/>`);
        els.push(`<text x="${x+75}" y="${y+4}" font-size="12" font-weight="700" font-family="system-ui,sans-serif" text-anchor="middle" fill="${fg}">${ctx.esc(n.label.slice(0, 22))}</text>`);
        return y;
      };
      layout(root, '#3554f5');
      lastSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#fdfcf9"/>${els.join('')}</svg>`;
      box.querySelector('#mmOut').innerHTML = lastSvg;
    };
    box.querySelector('#mmIn').oninput = render;
    box.querySelector('#mmSvg').onclick = () => ctx.downloadText(lastSvg, 'mindmap.svg', 'image/svg+xml');
    box.querySelector('#mmPng').onclick = () => {
      const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.width * 2; c.height = im.height * 2; const g = c.getContext('2d'); g.scale(2, 2); g.drawImage(im, 0, 0); c.toBlob((b) => b && ctx.downloadBlob(b, 'mindmap.png')); };
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(lastSvg);
    };
    render();
  };

  // ==================== 5. MARKDOWN SLIDE DECK ====================
  T['markdown-slides'] = (box, ctx) => {
    const SAMPLE = `# iSmartUtilityKit v3\n96 offline-first browser tools\n\n---\n\n## What’s New\n- Vector Whiteboard & Visio Engine\n- Sticky Notes, Connectors & Undo/Redo\n- Flowchart, Kanban, Gantt & Resume PDF\n\n---\n\n## Privacy Guarantee\n- Zero server uploads\n- Zero external CDN calls\n- Export JSON backups anytime`;
    let idx = 0;
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <select class="select" id="msTheme" style="width:auto"><option value="paper">Editorial Paper</option><option value="dark">Studio Dark</option><option value="cobalt">Cobalt Pitch</option></select>
        <button type="button" class="btn btn-sm" id="msPrev">← Prev</button>
        <span class="mono small" id="msNum">1 / 3</span>
        <button type="button" class="btn btn-sm" id="msNext">Next →</button>
        <button type="button" class="btn btn-sm btn-accent" id="msHtml" style="margin-left:auto">Export HTML Deck</button>
      </div>
      <div class="studio-grid-2">
        <textarea class="textarea mono" id="msIn" rows="11">${ctx.esc(SAMPLE)}</textarea>
        <div id="msStage" class="slide-stage"></div>
      </div>
    </div>`;
    const mdToHtml = (s) => ctx.esc(s)
      .replace(/^# (.+)$/gm, '<h2 style="font-size:28px;margin:0 0 8px">$1</h2>')
      .replace(/^## (.+)$/gm, '<h3 style="font-size:22px;margin:0 0 10px">$1</h3>')
      .replace(/^- (.+)$/gm, '<div style="margin:5px 0">• $1</div>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\n/g, '<br>');
    const getSlides = () => box.querySelector('#msIn').value.split(/\n---+\n/).map((s) => s.trim()).filter(Boolean);
    const render = () => {
      const slides = getSlides();
      idx = Math.max(0, Math.min(slides.length - 1, idx));
      const th = box.querySelector('#msTheme').value;
      const st = box.querySelector('#msStage');
      st.style.background = th === 'dark' ? '#171614' : th === 'cobalt' ? '#1e3a8a' : '#fdfcf9';
      st.style.color = th === 'paper' ? '#171717' : '#f8fafc';
      st.innerHTML = mdToHtml(slides[idx] || '');
      box.querySelector('#msNum').textContent = `${slides.length ? idx + 1 : 0} / ${slides.length}`;
    };
    box.querySelector('#msPrev').onclick = () => { idx--; render(); };
    box.querySelector('#msNext').onclick = () => { idx++; render(); };
    box.querySelector('#msIn').oninput = render; box.querySelector('#msTheme').onchange = render;
    box.querySelector('#msHtml').onclick = () => {
      const slides = getSlides();
      const doc = `<!doctype html><html><body style="font-family:system-ui;margin:0;padding:24px">${slides.map((s) => `<section style="page-break-after:always;min-height:80vh;display:flex;flex-direction:column;justify-content:center;padding:48px;border:1px solid #ddd;border-radius:12px;margin-bottom:24px">${mdToHtml(s)}</section>`).join('')}</body></html>`;
      ctx.downloadText(doc, 'presentation-deck.html', 'text/html');
    };
    render();
  };

  // ==================== 6. KANBAN & TASK BOARD ====================
  T['kanban-board'] = (box, ctx) => {
    const KEY = 'isk_kanban_v1';
    const COLS = ['Backlog', 'To Do', 'In Progress', 'Done'];
    const load = () => {
      try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (Array.isArray(v) && v.length) return v; } catch {}
      return [
        { id: 'k1', col: 'To Do', title: 'Add custom client fields', pri: 'High', due: '2026-12-28' },
        { id: 'k2', col: 'In Progress', title: 'Design v3 Visio stencils', pri: 'High', due: '2026-12-26' },
        { id: 'k3', col: 'Backlog', title: 'Review mobile audio codecs', pri: 'Med', due: '2027-01-05' },
        { id: 'k4', col: 'Done', title: 'Fix static whiteboard WebM', pri: 'Low', due: '2026-12-24' }
      ];
    };
    let tasks = load();
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(tasks)); } catch {} };
    let dragId = null;

    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <input class="input" id="kbTitle" placeholder="New task title…" style="flex:1;min-width:180px">
        <select class="select" id="kbCol" style="width:auto">${COLS.map((c) => `<option>${c}</option>`).join('')}</select>
        <select class="select" id="kbPri" style="width:auto"><option>High</option><option selected>Med</option><option>Low</option></select>
        <button type="button" class="btn btn-sm btn-yellow" id="kbAdd">+ Add Task</button>
        <button type="button" class="btn btn-sm" id="kbEx">Export JSON</button>
      </div>
      <div class="kb-board" id="kbGrid"></div>
    </div>`;
    const render = () => {
      const priCol = { High: 'badge-coral', Med: 'badge-yellow', Low: 'badge-mint' };
      box.querySelector('#kbGrid').innerHTML = COLS.map((col) => {
        const list = tasks.filter((t) => t.col === col);
        return `<div class="kb-col" data-col="${col}">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><strong class="small">${col}</strong><span class="badge-pill">${list.length}</span></div>
          ${list.map((t) => `<div class="kb-card" draggable="true" data-id="${t.id}">
            <div style="display:flex;justify-content:space-between;gap:6px"><strong class="small">${ctx.esc(t.title)}</strong><button type="button" data-del="${t.id}" style="border:0;background:none;cursor:pointer;font-weight:900">×</button></div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px"><span class="badge-pill ${priCol[t.pri] || ''}">${t.pri}</span><span class="small muted">${t.due || ''}</span></div>
          </div>`).join('')}
        </div>`;
      }).join('');
      box.querySelectorAll('.kb-card').forEach((c) => {
        c.ondragstart = () => { dragId = c.dataset.id; };
      });
      box.querySelectorAll('.kb-col').forEach((colEl) => {
        colEl.ondragover = (e) => e.preventDefault();
        colEl.ondrop = () => {
          const t = tasks.find((x) => x.id === dragId);
          if (t) { t.col = colEl.dataset.col; save(); render(); }
          dragId = null;
        };
      });
      box.querySelectorAll('[data-del]').forEach((b) => b.onclick = () => { tasks = tasks.filter((x) => x.id !== b.dataset.del); save(); render(); });
    };
    box.querySelector('#kbAdd').onclick = () => {
      const title = box.querySelector('#kbTitle').value.trim(); if (!title) return;
      tasks.unshift({ id: 'k' + Date.now(), col: box.querySelector('#kbCol').value, title, pri: box.querySelector('#kbPri').value, due: new Date().toISOString().slice(0, 10) });
      box.querySelector('#kbTitle').value = ''; save(); render();
    };
    box.querySelector('#kbEx').onclick = () => ctx.downloadText(JSON.stringify(tasks, null, 2), 'kanban-board.json', 'application/json');
    render();
  };

  // ==================== 7. GANTT TIMELINE PLANNER ====================
  T['gantt-timeline'] = (box, ctx) => {
    const tasks = [
      { name: 'Discovery & Spec', start: 0, dur: 4, prog: 100, color: '#3554f5' },
      { name: 'Whiteboard Engine', start: 3, dur: 7, prog: 85, color: '#0d9488' },
      { name: 'QA & Packaging', start: 9, dur: 4, prog: 40, color: '#db2777' },
      { name: 'Launch v3.0', start: 12, dur: 2, prog: 0, color: '#ea580c' }
    ];
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <button type="button" class="btn btn-sm btn-yellow" id="gtAdd">+ Add Task</button>
        <button type="button" class="btn btn-sm" id="gtCsv">Export CSV</button>
        <button type="button" class="btn btn-sm btn-accent" id="gtSvg" style="margin-left:auto">Download SVG</button>
      </div>
      <div id="gtRows" style="display:flex;flex-direction:column;gap:6px"></div>
      <div class="preview-box" id="gtChart" style="overflow-x:auto;background:#fdfcf9"></div>
    </div>`;
    let lastSvg = '';
    const render = () => {
      box.querySelector('#gtRows').innerHTML = tasks.map((t, i) => `<div style="display:grid;grid-template-columns:2fr 0.7fr 0.7fr 0.7fr auto auto;gap:6px;align-items:center">
        <input class="input" data-i="${i}" data-f="name" value="${ctx.esc(t.name)}" style="padding:5px 7px;font-size:12px">
        <input type="number" class="input" data-i="${i}" data-f="start" value="${t.start}" min="0" title="Start day" style="padding:5px;font-size:12px">
        <input type="number" class="input" data-i="${i}" data-f="dur" value="${t.dur}" min="1" title="Duration (days)" style="padding:5px;font-size:12px">
        <input type="number" class="input" data-i="${i}" data-f="prog" value="${t.prog}" min="0" max="100" title="Progress %" style="padding:5px;font-size:12px">
        <input type="color" data-i="${i}" data-f="color" value="${t.color}" style="width:32px;height:28px;border:0;background:none">
        <button type="button" class="btn btn-sm btn-danger" data-x="${i}">×</button>
      </div>`).join('');
      box.querySelectorAll('#gtRows input').forEach((inp) => inp.oninput = () => {
        const f = inp.dataset.f; tasks[+inp.dataset.i][f] = ['start','dur','prog'].includes(f) ? (+inp.value || 0) : inp.value; renderChart();
      });
      box.querySelectorAll('[data-x]').forEach((b) => b.onclick = () => { if (tasks.length > 1) { tasks.splice(+b.dataset.x, 1); render(); } });
      renderChart();
    };
    const renderChart = () => {
      const maxD = Math.max(14, ...tasks.map((t) => t.start + t.dur + 2));
      const lx = 170, cw = 28, rh = 38, W = lx + maxD * cw + 24, H = 48 + tasks.length * rh;
      const els = [];
      for (let d = 0; d <= maxD; d++) {
        const x = lx + d * cw;
        els.push(`<line x1="${x}" y1="26" x2="${x}" y2="${H-10}" stroke="#e2e8f0"/><text x="${x+4}" y="18" font-size="10" fill="#64748b">D${d+1}</text>`);
      }
      tasks.forEach((t, i) => {
        const y = 38 + i * rh, bx = lx + t.start * cw, bw = Math.max(12, t.dur * cw);
        els.push(`<text x="12" y="${y+16}" font-size="12" font-weight="700" font-family="system-ui,sans-serif" fill="#0f172a">${ctx.esc(t.name.slice(0, 22))}</text>`);
        els.push(`<rect x="${bx}" y="${y+2}" width="${bw}" height="22" rx="6" fill="${t.color}" opacity="0.28"/>`);
        els.push(`<rect x="${bx}" y="${y+2}" width="${(bw * Math.max(0, Math.min(100, t.prog))) / 100}" height="22" rx="6" fill="${t.color}"/>`);
        els.push(`<text x="${bx+bw+6}" y="${y+16}" font-size="10" font-weight="700" fill="#334155">${t.prog}%</text>`);
      });
      lastSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#fdfcf9"/>${els.join('')}</svg>`;
      box.querySelector('#gtChart').innerHTML = lastSvg;
    };
    box.querySelector('#gtAdd').onclick = () => { tasks.push({ name: 'New Task', start: 2, dur: 4, prog: 25, color: '#6366f1' }); render(); };
    box.querySelector('#gtCsv').onclick = () => ctx.downloadText(['Task,StartDay,DurationDays,ProgressPct', ...tasks.map((t) => `"${t.name}",${t.start},${t.dur},${t.prog}`)].join('\n'), 'gantt-timeline.csv', 'text/csv');
    box.querySelector('#gtSvg').onclick = () => ctx.downloadText(lastSvg, 'gantt-timeline.svg', 'image/svg+xml');
    render();
  };

  // ==================== 8. ATS RESUME / CV BUILDER ====================
  T['resume-builder'] = (box, ctx) => {
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar" style="justify-content:space-between">
        <select class="select" id="rsTpl" style="width:auto"><option value="classic">Classic ATS</option><option value="modern">Modern Accent</option><option value="compact">Compact Editorial</option></select>
        <div class="toolbar">
          <button type="button" class="btn btn-sm" onclick="window.print()">Print</button>
          <button type="button" class="btn btn-sm btn-accent" id="rsPdf">Download A4 PDF</button>
        </div>
      </div>
      <div class="studio-grid-3">
        <div style="display:flex;flex-direction:column;gap:8px">
          <input class="input" id="rsName" value="Aarav Mehta" placeholder="Full Name">
          <input class="input" id="rsRole" value="Senior Full-Stack Engineer" placeholder="Headline / Role">
          <input class="input" id="rsMeta" value="Bengaluru, India · aarav@example.com · +91 98765 43210" placeholder="Location · Email · Phone">
          <div class="field-group"><label>Summary</label><textarea class="textarea" id="rsSum" rows="3">Product-focused engineer with 7+ years building fast, privacy-first web apps, developer tools, and scalable billing platforms.</textarea></div>
          <div class="field-group"><label>Experience (one block per line: Role | Company | Years | Highlight)</label><textarea class="textarea" id="rsExp" rows="4">Staff Engineer | Acme Cloud | 2023–Present | Led offline-first studio suite serving 120k monthly users\nSoftware Engineer | BrightApps | 2019–2023 | Built automated GST invoicing & payment reconciliation</textarea></div>
          <div class="field-group"><label>Education</label><input class="input" id="rsEdu" value="B.Tech Computer Science · NIT Surathkal (2015–2019)"></div>
          <div class="field-group"><label>Skills (comma-separated)</label><input class="input" id="rsSkills" value="JavaScript, TypeScript, React, Node.js, SQL, Canvas, Web Crypto"></div>
          <label class="small">Accent <input type="color" id="rsCol" value="#3554f5"></label>
        </div>
        <div id="rsPrev" class="inv-paper" style="grid-column:span 2;line-height:1.5"></div>
      </div>
    </div>`;
    const render = () => {
      const col = box.querySelector('#rsCol').value, tpl = box.querySelector('#rsTpl').value;
      const exps = box.querySelector('#rsExp').value.split(/\r?\n/).filter(Boolean).map((l) => l.split('|').map((s) => s.trim()));
      const skills = box.querySelector('#rsSkills').value.split(',').map((s) => s.trim()).filter(Boolean);
      const border = tpl === 'modern' ? `border-left:4px solid ${col};padding-left:12px` : '';
      box.querySelector('#rsPrev').innerHTML = `
        <div style="${border};border-bottom:2px solid ${col};padding-bottom:10px;margin-bottom:10px">
          <strong style="font-size:${tpl==='compact'?'20px':'24px'};color:${tpl==='classic'?'#111':col}">${ctx.esc(box.querySelector('#rsName').value)}</strong>
          <div style="font-weight:700;color:#334155">${ctx.esc(box.querySelector('#rsRole').value)}</div>
          <div class="small" style="color:#64748b">${ctx.esc(box.querySelector('#rsMeta').value)}</div>
        </div>
        <div style="margin-bottom:10px"><strong style="color:${col};font-size:11px;letter-spacing:.08em">SUMMARY</strong><div>${ctx.esc(box.querySelector('#rsSum').value)}</div></div>
        <div style="margin-bottom:10px"><strong style="color:${col};font-size:11px;letter-spacing:.08em">EXPERIENCE</strong>
          ${exps.map(([r, c, yr, d]) => `<div style="margin-top:6px"><div style="display:flex;justify-content:space-between"><strong>${ctx.esc(r || '')} · ${ctx.esc(c || '')}</strong><span class="small" style="color:#64748b">${ctx.esc(yr || '')}</span></div><div class="small">• ${ctx.esc(d || '')}</div></div>`).join('')}
        </div>
        <div style="margin-bottom:10px"><strong style="color:${col};font-size:11px;letter-spacing:.08em">EDUCATION</strong><div>${ctx.esc(box.querySelector('#rsEdu').value)}</div></div>
        <div><strong style="color:${col};font-size:11px;letter-spacing:.08em">SKILLS</strong><div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:4px">${skills.map((s) => `<span style="background:#f1f5f9;border:1px solid #cbd5e1;border-radius:5px;padding:2px 7px;font-size:11px;font-weight:600">${ctx.esc(s)}</span>`).join('')}</div></div>`;
    };
    box.querySelector('#rsPdf').onclick = async () => {
      try {
        const { PDFDocument, StandardFonts, rgb } = window.PDFLib;
        const d = await PDFDocument.create(), p = d.addPage([595, 842]);
        const f = await d.embedFont(StandardFonts.Helvetica), b = await d.embedFont(StandardFonts.HelveticaBold);
        const safe = (s) => String(s || '').replace(/·/g, '|').replace(/[–—]/g, '-').replace(/[^\x20-\x7E]/g, '');
        let y = 788;
        p.drawText(safe(box.querySelector('#rsName').value), { x: 40, y, size: 22, font: b }); y -= 18;
        p.drawText(safe(box.querySelector('#rsRole').value), { x: 40, y, size: 12, font: b, color: rgb(0.2, 0.3, 0.8) }); y -= 15;
        p.drawText(safe(box.querySelector('#rsMeta').value).slice(0, 90), { x: 40, y, size: 9, font: f, color: rgb(0.35, 0.35, 0.4) }); y -= 12;
        p.drawLine({ start: { x: 40, y }, end: { x: 555, y }, thickness: 1.5, color: rgb(0.2, 0.3, 0.8) }); y -= 22;
        const section = (title) => { p.drawText(title, { x: 40, y, size: 9.5, font: b, color: rgb(0.2, 0.3, 0.8) }); y -= 15; };
        section('SUMMARY');
        p.drawText(safe(box.querySelector('#rsSum').value).slice(0, 96), { x: 40, y, size: 9.5, font: f }); y -= 26;
        section('EXPERIENCE');
        box.querySelector('#rsExp').value.split(/\r?\n/).filter(Boolean).forEach((ln) => {
          const [r, c, yr, desc] = ln.split('|').map((s) => s.trim());
          p.drawText(safe(`${r || ''} - ${c || ''} (${yr || ''})`), { x: 40, y, size: 10, font: b }); y -= 13;
          if (desc) { p.drawText(safe(`- ${desc}`).slice(0, 96), { x: 48, y, size: 9, font: f }); y -= 16; }
        });
        y -= 10; section('EDUCATION');
        p.drawText(safe(box.querySelector('#rsEdu').value), { x: 40, y, size: 9.5, font: f }); y -= 24;
        section('SKILLS');
        p.drawText(safe(box.querySelector('#rsSkills').value).slice(0, 96), { x: 40, y, size: 9.5, font: f });
        ctx.downloadBlob(new Blob([await d.save()], { type: 'application/pdf' }), `${box.querySelector('#rsName').value.toLowerCase().replace(/\s+/g, '-') || 'resume'}.pdf`);
      } catch (e) { ctx.toast('PDF failed: ' + e.message); }
    };
    box.querySelectorAll('input,textarea,select').forEach((el) => el.oninput = render);
    render();
  };
})();
