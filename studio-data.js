/* iSmartUtilityKit v4.0 — Data & Spreadsheet Studio Pro (Universal CSV/TSV/JSON/NDJSON/SQL-table workbench: inline editable grid, sort/filter/dedupe, Undo/Redo, Pivot + heatmap, 5 SVG chart types, Column Profile & Box Plot, Join/Transpose/Anonymize, Convert to 10 formats) */
(() => {
  'use strict';
  const T = (window.PK_TOOLS = window.PK_TOOLS || {});
  const csvEsc = (v) => { const s = String(v ?? ''); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };

  const DATASETS = {
    sales: `OrderID,Date,Region,Category,Product,Units,Price,Paid\nORD-101,2026-01-05,North,SaaS,Team Plan,4,12000,true\nORD-102,2026-01-11,South,Hardware,Scanner Pro,2,18500,true\nORD-103,2026-01-19,West,SaaS,Starter Plan,10,2500,true\nORD-104,2026-02-02,North,Services,Onboarding,1,32000,false\nORD-105,2026-02-14,East,SaaS,Team Plan,6,12000,true\nORD-106,2026-02-22,South,Services,Custom Audit,2,22000,true\nORD-107,2026-03-04,West,Hardware,Thermal Printer,5,7400,false\nORD-108,2026-03-16,North,SaaS,Enterprise,1,85000,true`,
    crm: `ID,Name,Email,Department,Salary,City\n1,Anita Sharma,anita@acme.test,Engineering,145000,Bengaluru\n2,Rohan Verma,rohan@acme.test,Design,112000,Pune\n3,Meera Nair,meera@acme.test,Engineering,158000,Kochi\n4,Kabir Das,kabir@acme.test,Sales,98000,Delhi\n5,Zara Khan,zara@acme.test,Product,134000,Mumbai\n6,Dev Patel,dev@acme.test,Engineering,142000,Hyderabad`,
    web: `Day,Channel,Visitors,Signups,Revenue\nMon,Organic,1420,88,24000\nTue,Paid,1980,104,31500\nWed,Organic,1610,96,27200\nThu,Social,1290,52,14800\nFri,Email,860,74,29600\nSat,Social,1740,68,18900\nSun,Organic,1530,91,25400`
  };

  function parseAny(raw) {
    const t = String(raw || '').trim();
    if (!t) return { hdr: ['col1'], rows: [['']] };
    if (t.startsWith('[') || t.startsWith('{')) {
      try {
        const parsed = JSON.parse(t);
        const arr = Array.isArray(parsed) ? parsed : [parsed];
        const flat = arr.map((o) => {
          const out = {};
          const walk = (obj, pre) => Object.entries(obj || {}).forEach(([k, v]) => {
            const key = pre ? `${pre}.${k}` : k;
            if (v && typeof v === 'object' && !Array.isArray(v)) walk(v, key);
            else out[key] = Array.isArray(v) ? JSON.stringify(v) : v ?? '';
          });
          walk(o, ''); return out;
        });
        const hdr = [...new Set(flat.flatMap(Object.keys))];
        return { hdr, rows: flat.map((o) => hdr.map((k) => String(o[k] ?? ''))) };
      } catch {}
    }
    const first = t.split(/\r?\n/)[0] || '';
    const d = (first.match(/\t/g) || []).length > (first.match(/,/g) || []).length ? '\t' : (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : ',';
    const parsedRows = []; let row = [], cur = '', q = false;
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (c === '"') { if (q && t[i + 1] === '"') { cur += '"'; i++; } else q = !q; }
      else if (c === d && !q) { row.push(cur.trim()); cur = ''; }
      else if ((c === '\n' || c === '\r') && !q) { if (c === '\r' && t[i + 1] === '\n') i++; row.push(cur.trim()); if (row.some((x) => x !== '')) parsedRows.push(row); row = []; cur = ''; }
      else cur += c;
    }
    row.push(cur.trim()); if (row.some((x) => x !== '')) parsedRows.push(row);
    const hdr = parsedRows[0] || ['col1'];
    return { hdr, rows: parsedRows.slice(1).map((r) => hdr.map((_, i) => r[i] ?? '')) };
  }

  T['data-studio-pro'] = (box, ctx) => {
    const esc = ctx.esc;
    let hdr = [], rows = [], tab = 'grid', sortCol = -1, sortAsc = true, filterQ = '';
    let undo = [], chartType = 'bar', chartX = 0, chartY = 0;

    const pushUndo = () => { undo.push(JSON.stringify({ hdr, rows })); if (undo.length > 20) undo.shift(); };
    const loadRaw = (txt) => { const p = parseAny(txt); hdr = p.hdr; rows = p.rows; chartX = 0; chartY = Math.max(0, hdr.length - 1); undo = []; render(); };

    box.innerHTML = `<div class="pro-shell">
      <div class="pro-topbar">
        <div class="toolbar" style="gap:5px">
          <label class="btn btn-sm btn-yellow" style="cursor:pointer">Import CSV / JSON<input type="file" accept=".csv,.tsv,.json,.ndjson,.txt" id="dspFile" class="sr-only"></label>
          <select class="select" id="dspSample" style="width:auto;padding:4px 8px;font-size:12px">
            <option value="sales">Sample: Sales Orders</option>
            <option value="crm">Sample: CRM Employees</option>
            <option value="web">Sample: Web Analytics</option>
          </select>
          <button type="button" class="wb-btn" id="dspUndo">↩ Undo</button>
          <button type="button" class="wb-btn" id="dspDedupe">Dedupe</button>
          <button type="button" class="wb-btn" id="dspTrim">Trim All</button>
          <button type="button" class="wb-btn" id="dspTrans">Transpose</button>
        </div>
        <div class="toolbar" style="gap:5px">
          <input class="input" id="dspSearch" placeholder="Filter rows…" style="width:150px;padding:4px 8px;font-size:12px">
          <button type="button" class="btn btn-sm btn-dark" id="dspAddRow">+ Row</button>
          <button type="button" class="btn btn-sm" id="dspAddCol">+ Col</button>
        </div>
      </div>

      <div class="pro-subbar" id="dspTabs">
        ${[['grid','Spreadsheet Grid'],['pivot','Pivot & Heatmap'],['charts','Charts (SVG)'],['stats','Profile & Stats'],['transform','Mask / Join'],['export','Convert & Export (10)']].map(([id, l]) => `<button type="button" class="wb-tab${tab === id ? ' active' : ''}" data-tb="${id}">${l}</button>`).join('')}
        <span class="mono small muted" id="dspCount" style="margin-left:auto"></span>
      </div>

      <div id="dspBody" style="padding:12px;flex:1 1 0;min-height:0;overflow:auto;display:flex;flex-direction:column;gap:10px"></div>
      <div class="pro-status"><span>Excel-style offline grid · click headers to sort · edits stay strictly in RAM</span><span>0 uploads</span></div>
    </div>`;

    const q = (s) => box.querySelector(s);
    const filteredRows = () => {
      const f = filterQ.trim().toLowerCase();
      let list = rows.map((r, idx) => ({ r, idx })).filter(({ r }) => !f || r.some((c) => String(c).toLowerCase().includes(f)));
      if (sortCol >= 0) list.sort((a, b) => {
        const av = a.r[sortCol] ?? '', bv = b.r[sortCol] ?? '';
        const an = Number(av), bn = Number(bv);
        const cmp = (!Number.isNaN(an) && !Number.isNaN(bn) && av !== '' && bv !== '') ? an - bn : String(av).localeCompare(String(bv));
        return sortAsc ? cmp : -cmp;
      });
      return list;
    };

    const colType = (ci) => {
      const vals = rows.map((r) => String(r[ci] ?? '').trim()).filter(Boolean);
      if (!vals.length) return 'empty';
      if (vals.every((v) => !Number.isNaN(Number(v)))) return 'num';
      if (vals.every((v) => v === 'true' || v === 'false')) return 'bool';
      if (vals.every((v) => /^\d{4}-\d{2}-\d{2}/.test(v))) return 'date';
      return 'str';
    };

    function render() {
      const body = q('#dspBody');
      q('#dspCount').textContent = `${rows.length} row(s) × ${hdr.length} col(s)`;
      q('#dspUndo').disabled = !undo.length;
      box.querySelectorAll('[data-tb]').forEach((b) => b.classList.toggle('active', b.dataset.tb === tab));

      if (tab === 'grid') {
        const vis = filteredRows();
        body.innerHTML = `<div class="data-table-wrap" style="flex:1;min-height:0;overflow:auto">
          <table class="data-table">
            <thead><tr><th>#</th>${hdr.map((h, ci) => `<th data-sc="${ci}">${esc(h)} <span class="badge-pill" style="font-size:9px;padding:1px 4px">${colType(ci)}</span>${sortCol === ci ? (sortAsc ? ' ↑' : ' ↓') : ''}</th>`).join('')}<th></th></tr></thead>
            <tbody>${vis.map(({ r, idx }) => `<tr><td class="mono small muted">${idx + 1}</td>${hdr.map((_, ci) => `<td style="padding:0"><input class="pro-cell-inp" data-r="${idx}" data-c="${ci}" value="${esc(r[ci] ?? '')}"></td>`).join('')}<td><button type="button" class="api-x-btn" data-dr="${idx}">×</button></td></tr>`).join('')}</tbody>
          </table></div>`;
        body.querySelectorAll('[data-sc]').forEach((th) => { th.onclick = () => { const c = Number(th.dataset.sc); if (sortCol === c) sortAsc = !sortAsc; else { sortCol = c; sortAsc = true; } render(); }; });
        body.querySelectorAll('.pro-cell-inp').forEach((inp) => { inp.onchange = () => { pushUndo(); rows[Number(inp.dataset.r)][Number(inp.dataset.c)] = inp.value; }; });
        body.querySelectorAll('[data-dr]').forEach((btn) => { btn.onclick = () => { pushUndo(); rows.splice(Number(btn.dataset.dr), 1); render(); }; });
      } else if (tab === 'pivot') {
        const rOpt = hdr.map((h, i) => `<option value="${i}">${esc(h)}</option>`).join('');
        body.innerHTML = `<div class="toolbar" style="margin-bottom:10px">
          <label class="small">Row <select class="select" id="dpR" style="width:auto">${rOpt}</select></label>
          <label class="small">Col <select class="select" id="dpC" style="width:auto">${rOpt}</select></label>
          <label class="small">Value <select class="select" id="dpV" style="width:auto">${rOpt}</select></label>
          <label class="small">Agg <select class="select" id="dpA" style="width:auto"><option value="sum">Sum</option><option value="avg">Average</option><option value="count">Count</option><option value="min">Min</option><option value="max">Max</option></select></label>
          <button type="button" class="btn btn-sm btn-dark" id="dpExp">Export Pivot CSV</button>
        </div><div class="data-table-wrap"><table class="data-table" id="dpTbl"></table></div>`;
        q('#dpR').value = Math.min(2, hdr.length - 1); q('#dpC').value = Math.min(3, hdr.length - 1); q('#dpV').value = Math.max(0, hdr.findIndex((_, i) => colType(i) === 'num'));
        let lastCsv = '';
        const draw = () => {
          const ri = Number(q('#dpR').value), ci = Number(q('#dpC').value), vi = Number(q('#dpV').value), agg = q('#dpA').value;
          const rKeys = [...new Set(rows.map((r) => r[ri]))], cKeys = [...new Set(rows.map((r) => r[ci]))];
          const calc = (rk, ck) => {
            const sub = rows.filter((r) => r[ri] === rk && r[ci] === ck); if (!sub.length) return null;
            if (agg === 'count') return sub.length;
            const ns = sub.map((r) => Number(r[vi])).filter((n) => !Number.isNaN(n)); if (!ns.length) return null;
            return agg === 'sum' ? ns.reduce((a, b) => a + b, 0) : agg === 'avg' ? ns.reduce((a, b) => a + b, 0) / ns.length : agg === 'min' ? Math.min(...ns) : Math.max(...ns);
          };
          const mat = rKeys.map((rk) => cKeys.map((ck) => calc(rk, ck)));
          const mx = Math.max(1, ...mat.flat().filter((v) => v !== null).map(Math.abs));
          const fmt = (v) => v === null ? '—' : Number.isInteger(v) ? v.toLocaleString() : v.toFixed(2);
          q('#dpTbl').innerHTML = `<thead><tr><th>${esc(hdr[ri])} \\ ${esc(hdr[ci])}</th>${cKeys.map((c) => `<th>${esc(c)}</th>`).join('')}<th>Total</th></tr></thead><tbody>${rKeys.map((rk, i) => {
            const tot = mat[i].filter((v) => v !== null).reduce((a, b) => a + b, 0);
            return `<tr><td><strong>${esc(rk)}</strong></td>${mat[i].map((v) => `<td class="mono" style="${v !== null ? `background:rgba(53,84,245,${(Math.abs(v)/mx*0.26).toFixed(2)})` : ''}">${fmt(v)}</td>`).join('')}<td class="mono"><strong>${fmt(tot)}</strong></td></tr>`;
          }).join('')}</tbody>`;
          lastCsv = [[`${hdr[ri]}\\${hdr[ci]}`, ...cKeys, 'Total'].map(csvEsc).join(','), ...rKeys.map((rk, i) => [rk, ...mat[i].map((v) => v ?? ''), mat[i].filter((v) => v !== null).reduce((a, b) => a + b, 0)].map(csvEsc).join(','))].join('\n');
        };
        ['#dpR', '#dpC', '#dpV', '#dpA'].forEach((s) => { q(s).onchange = draw; });
        q('#dpExp').onclick = () => ctx.downloadText(lastCsv, 'pivot-export.csv', 'text/csv'); draw();
      } else if (tab === 'charts') {
        const opt = hdr.map((h, i) => `<option value="${i}">${esc(h)}</option>`).join('');
        body.innerHTML = `<div class="toolbar" style="margin-bottom:10px">
          <select class="select" id="dcType" style="width:auto"><option value="bar">Bar Chart</option><option value="line">Line Chart</option><option value="area">Area Chart</option><option value="pie">Donut / Pie</option><option value="scatter">Scatter Plot</option></select>
          <label class="small">Label/X <select class="select" id="dcX" style="width:auto">${opt}</select></label>
          <label class="small">Value/Y <select class="select" id="dcY" style="width:auto">${opt}</select></label>
          <button type="button" class="btn btn-sm btn-dark" id="dcSvg">Export SVG</button>
        </div><div class="preview-box" id="dcStage" style="min-height:320px;background:#fff"></div>`;
        q('#dcType').value = chartType; q('#dcX').value = chartX; q('#dcY').value = chartY >= 0 ? chartY : 0;
        let lastSvg = '';
        const draw = () => {
          chartType = q('#dcType').value; chartX = Number(q('#dcX').value); chartY = Number(q('#dcY').value);
          const pts = rows.slice(0, 32).map((r, i) => ({ lbl: String(r[chartX] || i), val: Number(r[chartY]) || 0, xv: Number(r[chartX]) || i }));
          const W = 680, H = 300, mx = Math.max(1, ...pts.map((p) => p.val));
          const COLS = ['#3554f5', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4', '#f97316'];
          let bodySvg = '';
          if (chartType === 'pie') {
            const sum = Math.max(0.01, pts.reduce((s, p) => s + Math.max(0, p.val), 0)); let ang = 0;
            bodySvg = pts.slice(0, 12).map((p, i) => {
              const a2 = ang + (Math.max(0, p.val) / sum) * Math.PI * 2;
              const x1 = 180 + Math.cos(ang) * 110, y1 = 150 + Math.sin(ang) * 110, x2 = 180 + Math.cos(a2) * 110, y2 = 150 + Math.sin(a2) * 110;
              const la = a2 - ang > Math.PI ? 1 : 0; const d = `M180,150 L${x1.toFixed(1)},${y1.toFixed(1)} A110,110 0 ${la} 1 ${x2.toFixed(1)},${y2.toFixed(1)} Z`; ang = a2;
              return `<path d="${d}" fill="${COLS[i % COLS.length]}" stroke="#fff" stroke-width="2"/><rect x="330" y="${26 + i * 21}" width="12" height="12" rx="3" fill="${COLS[i % COLS.length]}"/><text x="348" y="${36 + i * 21}" font-size="11" fill="#1e293b">${esc(p.lbl.slice(0, 20))} (${p.val.toLocaleString()})</text>`;
            }).join('') + `<circle cx="180" cy="150" r="46" fill="#fff"/>`;
          } else if (chartType === 'scatter') {
            const mxx = Math.max(1, ...pts.map((p) => p.xv));
            bodySvg = pts.map((p, i) => `<circle cx="${50 + (p.xv / mxx) * (W - 90)}" cy="${H - 40 - (p.val / mx) * (H - 70)}" r="7" fill="${COLS[i % COLS.length]}" opacity="0.82"><title>${esc(p.lbl)}: ${p.val}</title></circle>`).join('');
          } else if (chartType === 'line' || chartType === 'area') {
            const xy = pts.map((p, i) => [50 + (i / Math.max(1, pts.length - 1)) * (W - 80), H - 40 - (p.val / mx) * (H - 70)]);
            const path = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
            if (chartType === 'area') bodySvg += `<path d="${path} L${xy[xy.length - 1][0]},${H - 40} L50,${H - 40} Z" fill="rgba(53,84,245,0.18)"/>`;
            bodySvg += `<path d="${path}" fill="none" stroke="#3554f5" stroke-width="3"/>` + xy.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="4.5" fill="#fff" stroke="#3554f5" stroke-width="2"/><text x="${x}" y="${H - 22}" font-size="9" text-anchor="middle" fill="#64748b">${esc(pts[i].lbl.slice(0, 9))}</text>`).join('');
          } else {
            const bw = (W - 80) / Math.max(1, pts.length);
            bodySvg = pts.map((p, i) => { const h = Math.max(2, (p.val / mx) * (H - 70)); return `<rect x="${50 + i * bw + 3}" y="${H - 40 - h}" width="${Math.max(4, bw - 6)}" height="${h}" rx="4" fill="${COLS[i % COLS.length]}"/><text x="${50 + i * bw + bw / 2}" y="${H - 22}" font-size="9" text-anchor="middle" fill="#64748b">${esc(p.lbl.slice(0, 9))}</text>`; }).join('');
          }
          lastSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" style="max-width:100%">${bodySvg}</svg>`;
          q('#dcStage').innerHTML = lastSvg;
        };
        ['#dcType', '#dcX', '#dcY'].forEach((s) => { q(s).onchange = draw; });
        q('#dcSvg').onclick = () => ctx.downloadText(lastSvg, `chart-${chartType}.svg`, 'image/svg+xml'); draw();
      } else if (tab === 'stats') {
        body.innerHTML = `<div class="data-table-wrap"><table class="data-table"><thead><tr><th>Column</th><th>Type</th><th>Missing</th><th>Unique</th><th>Min</th><th>Max</th><th>Mean</th><th>Median</th></tr></thead><tbody>
          ${hdr.map((h, ci) => {
            const vals = rows.map((r) => String(r[ci] ?? '').trim());
            const non = vals.filter(Boolean), miss = vals.length - non.length, uniq = new Set(non).size;
            const ns = non.map(Number).filter((n) => !Number.isNaN(n)).sort((a, b) => a - b);
            const isNum = ns.length === non.length && non.length > 0;
            const mean = isNum ? (ns.reduce((a, b) => a + b, 0) / ns.length).toFixed(2) : '—';
            const med = isNum ? ns[Math.floor(ns.length / 2)].toFixed(2) : '—';
            return `<tr><td><strong>${esc(h)}</strong></td><td><span class="badge-pill">${colType(ci)}</span></td><td class="mono">${miss}</td><td class="mono">${uniq}</td><td class="mono">${isNum ? ns[0] : '—'}</td><td class="mono">${isNum ? ns[ns.length - 1] : '—'}</td><td class="mono">${mean}</td><td class="mono">${med}</td></tr>`;
          }).join('')}
        </tbody></table></div>`;
      } else if (tab === 'transform') {
        body.innerHTML = `<div class="studio-grid-2">
          <div class="field-group"><label>Mask / Anonymize a Column</label><div class="toolbar"><select class="select" id="dtCol" style="width:auto">${hdr.map((h, i) => `<option value="${i}">${esc(h)}</option>`).join('')}</select>
            <button type="button" class="btn btn-sm" id="dtMask">Mask ***</button><button type="button" class="btn btn-sm" id="dtDrop">Drop Col</button></div>
          </div>
          <div class="field-group"><label>Quick Left Join (paste CSV with matching key)</label><textarea class="textarea" id="dtJoin" rows="4" placeholder="Region,Manager\nNorth,Priya\nSouth,Dev"></textarea><button type="button" class="btn btn-sm btn-yellow" id="dtJoinGo" style="width:fit-content">Left Join Into Grid</button></div>
        </div>`;
        q('#dtMask').onclick = () => { const c = Number(q('#dtCol').value); pushUndo(); rows.forEach((r) => { const v = String(r[c] || ''); r[c] = v.length > 2 ? v[0] + '*'.repeat(Math.min(6, v.length - 2)) + v.slice(-1) : '***'; }); tab = 'grid'; render(); ctx.toast('Masked column'); };
        q('#dtDrop').onclick = () => { if (hdr.length <= 1) return; const c = Number(q('#dtCol').value); pushUndo(); hdr.splice(c, 1); rows.forEach((r) => r.splice(c, 1)); tab = 'grid'; render(); };
        q('#dtJoinGo').onclick = () => {
          const b = parseAny(q('#dtJoin').value); const key = hdr.find((h) => b.hdr.includes(h));
          if (!key) return ctx.toast('No shared key column found');
          pushUndo(); const ai = hdr.indexOf(key), bi = b.hdr.indexOf(key);
          const extra = b.hdr.map((h, i) => ({ h, i })).filter((x) => x.i !== bi);
          hdr.push(...extra.map((x) => x.h));
          rows.forEach((r) => { const m = b.rows.find((br) => br[bi] === r[ai]); r.push(...extra.map((x) => (m ? m[x.i] : ''))); });
          tab = 'grid'; render(); ctx.toast(`Joined on "${key}"`);
        };
      } else {
        const objs = rows.map((r) => Object.fromEntries(hdr.map((h, i) => [h, r[i] ?? ''])));
        const formats = {
          csv: { ext: 'csv', text: [hdr.map(csvEsc).join(','), ...rows.map((r) => r.map(csvEsc).join(','))].join('\n') },
          tsv: { ext: 'tsv', text: [hdr.join('\t'), ...rows.map((r) => r.join('\t'))].join('\n') },
          json: { ext: 'json', text: JSON.stringify(objs, null, 2) },
          ndjson: { ext: 'ndjson', text: objs.map((o) => JSON.stringify(o)).join('\n') },
          yaml: { ext: 'yaml', text: objs.map((o) => '- ' + Object.entries(o).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join('\n  ')).join('\n') },
          sql: { ext: 'sql', text: rows.map((r) => `INSERT INTO my_table (${hdr.join(', ')}) VALUES (${r.map((v) => `'${String(v).replace(/'/g, "''")}'`).join(', ')});`).join('\n') },
          md: { ext: 'md', text: [`| ${hdr.join(' | ')} |`, `| ${hdr.map(() => '---').join(' | ')} |`, ...rows.map((r) => `| ${r.join(' | ')} |`)].join('\n') },
          html: { ext: 'html', text: `<table>\n  <thead><tr>${hdr.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>\n  <tbody>\n${rows.map((r) => `    <tr>${r.map((v) => `<td>${esc(v)}</td>`).join('')}</tr>`).join('\n')}\n  </tbody>\n</table>` },
          xml: { ext: 'xml', text: `<rows>\n${objs.map((o) => `  <row>${Object.entries(o).map(([k, v]) => `<${k.replace(/\W/g, '_')}>${esc(v)}</${k.replace(/\W/g, '_')}>`).join('')}</row>`).join('\n')}\n</rows>` },
          ts: { ext: 'ts', text: `export interface RowRecord {\n${hdr.map((h, i) => `  ${h.replace(/\W/g, '_')}: ${colType(i) === 'num' ? 'number' : colType(i) === 'bool' ? 'boolean' : 'string'};`).join('\n')}\n}` }
        };
        body.innerHTML = `<div class="toolbar" style="margin-bottom:8px">
          <select class="select" id="dxFmt" style="width:auto">${Object.keys(formats).map((k) => `<option value="${k}">${k.toUpperCase()}</option>`).join('')}</select>
          <button type="button" class="btn btn-sm btn-yellow" id="dxCopy">Copy</button>
          <button type="button" class="btn btn-sm btn-dark" id="dxDl">Download File</button>
        </div><pre class="code-out mono" id="dxOut" style="max-height:420px;overflow:auto"></pre>`;
        const upd = () => { q('#dxOut').textContent = formats[q('#dxFmt').value].text; };
        q('#dxFmt').onchange = upd; upd();
        q('#dxCopy').onclick = () => { navigator.clipboard?.writeText(q('#dxOut').textContent); ctx.toast('Copied formatted export'); };
        q('#dxDl').onclick = () => { const f = formats[q('#dxFmt').value]; ctx.downloadText(f.text, `dataset-export.${f.ext}`, 'text/plain'); };
      }
    }

    q('#dspTabs').querySelectorAll('[data-tb]').forEach((b) => { b.onclick = () => { tab = b.dataset.tb; render(); }; });
    q('#dspSample').onchange = (e) => loadRaw(DATASETS[e.target.value]);
    q('#dspFile').onchange = async (e) => { const f = e.target.files?.[0]; if (f) loadRaw(await f.text()); e.target.value = ''; };
    q('#dspSearch').oninput = (e) => { filterQ = e.target.value; if (tab === 'grid') render(); };
    q('#dspUndo').onclick = () => { if (!undo.length) return; const s = JSON.parse(undo.pop()); hdr = s.hdr; rows = s.rows; render(); };
    q('#dspAddRow').onclick = () => { pushUndo(); rows.push(hdr.map(() => '')); tab = 'grid'; render(); };
    q('#dspAddCol').onclick = () => { pushUndo(); hdr.push(`Col${hdr.length + 1}`); rows.forEach((r) => r.push('')); tab = 'grid'; render(); };
    q('#dspDedupe').onclick = () => { pushUndo(); const seen = new Set(); rows = rows.filter((r) => { const k = JSON.stringify(r); if (seen.has(k)) return false; seen.add(k); return true; }); render(); ctx.toast('Removed duplicate rows'); };
    q('#dspTrim').onclick = () => { pushUndo(); rows = rows.map((r) => r.map((c) => String(c).trim())); render(); ctx.toast('Trimmed whitespace'); };
    q('#dspTrans').onclick = () => { pushUndo(); const all = [hdr, ...rows], mx = Math.max(...all.map((r) => r.length)); const t = Array.from({ length: mx }, (_, c) => all.map((r) => r[c] ?? '')); hdr = t[0]; rows = t.slice(1); render(); };
    loadRaw(DATASETS.sales);
  };
})();
