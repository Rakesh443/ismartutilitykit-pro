/* iSmartUtilityKit v3.4 — Data Pro Pack (7 offline tools: CSV Pivot, CSV Join, Table Transposer, Column Anonymizer, Descriptive Stats, Random Sample Picker, GeoJSON Map Preview) */
(() => {
  'use strict';
  const T = (window.PK_TOOLS = window.PK_TOOLS || {});
  const csvEsc = (v) => { const s = String(v ?? ''); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };

  function detectDelim(text) {
    const first = String(text || '').split(/\r?\n/)[0] || '';
    const counts = { ',': (first.match(/,/g) || []).length, '\t': (first.match(/\t/g) || []).length, ';': (first.match(/;/g) || []).length };
    return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
  }
  function parseCsv(text, delim) {
    const d = delim || detectDelim(text), rows = []; let row = [], cur = '', q = false;
    const s = String(text || '').trim();
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (ch === '"') { if (q && s[i + 1] === '"') { cur += '"'; i++; } else q = !q; }
      else if (ch === d && !q) { row.push(cur.trim()); cur = ''; }
      else if ((ch === '\n' || ch === '\r') && !q) {
        if (ch === '\r' && s[i + 1] === '\n') i++;
        row.push(cur.trim()); if (row.some((c) => c !== '')) rows.push(row); row = []; cur = '';
      } else cur += ch;
    }
    row.push(cur.trim()); if (row.some((c) => c !== '')) rows.push(row);
    const hdr = rows[0] || [], data = rows.slice(1).map((r) => Object.fromEntries(hdr.map((k, i) => [k || `col_${i + 1}`, r[i] ?? ''])));
    return { hdr, rows, data, delim: d };
  }
  const toCsv = (hdr, objs) => [hdr.map(csvEsc).join(','), ...objs.map((o) => hdr.map((k) => csvEsc(o[k])).join(','))].join('\n');

  const DEMO_SALES = `Region,Category,Quarter,Units,Revenue
North,Software,Q1,12,48000
North,Hardware,Q1,5,25000
South,Software,Q1,18,72000
South,Hardware,Q2,8,40000
East,Software,Q2,10,42000
West,Hardware,Q1,9,45000
North,Software,Q2,15,60000
West,Software,Q2,14,56000`;

  // ==================== 1. CSV PIVOT TABLE ====================
  T['csv-pivot'] = (box, ctx) => {
    box.innerHTML = `<div class="studio-card">
      <div class="field-group"><label>CSV / TSV Data</label><textarea class="textarea" id="pvIn" rows="6">${DEMO_SALES}</textarea></div>
      <div class="toolbar">
        <label class="btn btn-sm" style="cursor:pointer">Upload CSV<input type="file" accept=".csv,.tsv,text/csv" id="pvFile" class="sr-only"></label>
        <label class="small">Row <select class="select" id="pvR" style="width:auto"></select></label>
        <label class="small">Col <select class="select" id="pvC" style="width:auto"></select></label>
        <label class="small">Value <select class="select" id="pvV" style="width:auto"></select></label>
        <label class="small">Agg <select class="select" id="pvA" style="width:auto"><option value="sum">Sum</option><option value="count">Count</option><option value="avg">Average</option><option value="min">Min</option><option value="max">Max</option></select></label>
        <label class="check-row small"><input type="checkbox" id="pvHeat" checked>Heatmap</label>
        <button type="button" class="btn btn-sm btn-dark" id="pvExp">Export CSV</button>
      </div>
      <div class="data-table-wrap"><table class="data-table" id="pvOut"></table></div>
    </div>`;
    let lastCsv = '';
    const q = (s) => box.querySelector(s);
    const syncCols = () => {
      const { hdr } = parseCsv(q('#pvIn').value);
      ['#pvR', '#pvC', '#pvV'].forEach((id, i) => {
        const el = q(id), prev = el.value;
        el.innerHTML = hdr.map((h) => `<option value="${ctx.esc(h)}">${ctx.esc(h)}</option>`).join('');
        el.value = hdr.includes(prev) ? prev : (hdr[i === 2 ? hdr.length - 1 : i] || hdr[0] || '');
      });
      render();
    };
    const render = () => {
      const { data } = parseCsv(q('#pvIn').value);
      const rk = q('#pvR').value, ck = q('#pvC').value, vk = q('#pvV').value, agg = q('#pvA').value;
      const rVals = [...new Set(data.map((d) => d[rk]))], cVals = [...new Set(data.map((d) => d[ck]))];
      const cell = (rv, cv) => {
        const sub = data.filter((d) => d[rk] === rv && d[ck] === cv);
        if (!sub.length) return null;
        if (agg === 'count') return sub.length;
        const nums = sub.map((d) => Number(String(d[vk]).replace(/[^0-9.\-]/g, ''))).filter((n) => !Number.isNaN(n));
        if (!nums.length) return null;
        if (agg === 'sum') return nums.reduce((a, b) => a + b, 0);
        if (agg === 'avg') return nums.reduce((a, b) => a + b, 0) / nums.length;
        if (agg === 'min') return Math.min(...nums);
        return Math.max(...nums);
      };
      const matrix = rVals.map((rv) => cVals.map((cv) => cell(rv, cv)));
      const flat = matrix.flat().filter((v) => v !== null), maxV = Math.max(1, ...flat.map(Math.abs));
      const fmt = (v) => v === null ? '—' : (Number.isInteger(v) ? v.toLocaleString() : v.toFixed(2));
      const heat = q('#pvHeat').checked;
      q('#pvOut').innerHTML = `<thead><tr><th>${ctx.esc(rk)} \\ ${ctx.esc(ck)}</th>${cVals.map((c) => `<th>${ctx.esc(c)}</th>`).join('')}<th>Row Total</th></tr></thead>
        <tbody>${rVals.map((rv, ri) => {
          const vals = matrix[ri], rt = vals.filter((v) => v !== null).reduce((a, b) => a + b, 0);
          return `<tr><td><strong>${ctx.esc(rv)}</strong></td>${vals.map((v) => {
            const bg = heat && v !== null ? `background:rgba(53,84,245,${(Math.abs(v) / maxV * 0.28).toFixed(2)})` : '';
            return `<td class="mono" style="${bg}">${fmt(v)}</td>`;
          }).join('')}<td class="mono"><strong>${fmt(rt)}</strong></td></tr>`;
        }).join('')}</tbody>`;
      lastCsv = [[`${rk}\\${ck}`, ...cVals, 'Row Total'].map(csvEsc).join(','), ...rVals.map((rv, ri) => { const rt = matrix[ri].filter((v) => v !== null).reduce((a, b) => a + b, 0); return [rv, ...matrix[ri].map((v) => v ?? ''), rt].map(csvEsc).join(','); })].join('\n');
    };
    q('#pvIn').oninput = syncCols;
    q('#pvFile').onchange = async (e) => { const f = e.target.files?.[0]; if (f) { q('#pvIn').value = await f.text(); syncCols(); } };
    ['#pvR', '#pvC', '#pvV', '#pvA', '#pvHeat'].forEach((s) => { q(s).onchange = render; });
    q('#pvExp').onclick = () => lastCsv && ctx.downloadText(lastCsv, 'pivot-table.csv', 'text/csv');
    syncCols();
  };

  // ==================== 2. CSV TABLE JOIN / LOOKUP ====================
  T['csv-join'] = (box, ctx) => {
    const leftDemo = `id,name,dept_id\n1,Anita,D1\n2,Rohan,D2\n3,Meera,D1\n4,Kabir,D9`;
    const rightDemo = `dept_id,department,lead\nD1,Engineering,Priya\nD2,Design,Dev\nD3,Sales,Neha`;
    box.innerHTML = `<div class="studio-card">
      <div class="studio-grid-2">
        <div class="field-group"><label>Left Table (A)</label><textarea class="textarea" id="jnA" rows="5">${leftDemo}</textarea></div>
        <div class="field-group"><label>Right Table (B)</label><textarea class="textarea" id="jnB" rows="5">${rightDemo}</textarea></div>
      </div>
      <div class="toolbar">
        <label class="small">Key A <select class="select" id="jnKA" style="width:auto"></select></label>
        <label class="small">Key B <select class="select" id="jnKB" style="width:auto"></select></label>
        <label class="small">Join <select class="select" id="jnType" style="width:auto"><option value="inner">Inner Join</option><option value="left" selected>Left Join</option><option value="right">Right Join</option><option value="full">Full Outer</option></select></label>
        <label class="check-row small"><input type="checkbox" id="jnCi" checked>Ignore case/spaces</label>
        <button type="button" class="btn btn-sm btn-dark" id="jnExp">Export CSV</button>
      </div>
      <div class="status-bar"><span id="jnStat"></span></div>
      <div class="data-table-wrap"><table class="data-table" id="jnOut"></table></div>
    </div>`;
    let outHdr = [], outData = [];
    const q = (s) => box.querySelector(s);
    const norm = (v) => (q('#jnCi').checked ? String(v ?? '').trim().toLowerCase() : String(v ?? ''));
    const sync = () => {
      const a = parseCsv(q('#jnA').value), b = parseCsv(q('#jnB').value);
      q('#jnKA').innerHTML = a.hdr.map((h) => `<option value="${ctx.esc(h)}">${ctx.esc(h)}</option>`).join('');
      q('#jnKB').innerHTML = b.hdr.map((h) => `<option value="${ctx.esc(h)}">${ctx.esc(h)}</option>`).join('');
      const common = a.hdr.find((h) => b.hdr.includes(h));
      if (common) { q('#jnKA').value = common; q('#jnKB').value = common; }
      run();
    };
    const run = () => {
      const a = parseCsv(q('#jnA').value), b = parseCsv(q('#jnB').value);
      const ka = q('#jnKA').value, kb = q('#jnKB').value, kind = q('#jnType').value;
      const bCols = b.hdr.filter((h) => h !== kb).map((h) => (a.hdr.includes(h) ? `B_${h}` : h));
      outHdr = [...a.hdr, ...bCols];
      const bMap = new Map();
      b.data.forEach((r) => { const k = norm(r[kb]); if (!bMap.has(k)) bMap.set(k, []); bMap.get(k).push(r); });
      const matchedB = new Set(); outData = [];
      const mergeRow = (ra, rb) => {
        const o = {}; a.hdr.forEach((h) => { o[h] = ra ? ra[h] : ''; });
        b.hdr.filter((h) => h !== kb).forEach((h, i) => { o[bCols[i]] = rb ? rb[h] : ''; });
        if (!ra && rb && !o[ka]) o[ka] = rb[kb];
        return o;
      };
      a.data.forEach((ra) => {
        const k = norm(ra[ka]), hits = bMap.get(k) || [];
        if (hits.length) { matchedB.add(k); hits.forEach((rb) => outData.push(mergeRow(ra, rb))); }
        else if (kind === 'left' || kind === 'full') outData.push(mergeRow(ra, null));
      });
      if (kind === 'right' || kind === 'full') {
        b.data.forEach((rb) => { if (!matchedB.has(norm(rb[kb]))) outData.push(mergeRow(null, rb)); });
      }
      q('#jnStat').textContent = `${outData.length} row(s) · ${outHdr.length} column(s) · ${matchedB.size} matched key(s)`;
      q('#jnOut').innerHTML = `<thead><tr>${outHdr.map((h) => `<th>${ctx.esc(h)}</th>`).join('')}</tr></thead><tbody>${outData.slice(0, 80).map((r) => `<tr>${outHdr.map((h) => `<td>${ctx.esc(r[h])}</td>`).join('')}</tr>`).join('')}</tbody>`;
    };
    ['#jnA', '#jnB'].forEach((s) => { q(s).oninput = sync; });
    ['#jnKA', '#jnKB', '#jnType', '#jnCi'].forEach((s) => { q(s).onchange = run; });
    q('#jnExp').onclick = () => ctx.downloadText(toCsv(outHdr, outData), 'joined.csv', 'text/csv');
    sync();
  };

  // ==================== 3. TABLE TRANSPOSER ====================
  T['table-transposer'] = (box, ctx) => {
    box.innerHTML = `<div class="studio-card">
      <div class="toolbar">
        <select class="select" id="trFmt" style="width:auto"><option value="csv">Output CSV</option><option value="tsv">Output TSV</option><option value="md">Output Markdown</option></select>
        <button type="button" class="btn btn-sm btn-dark" id="trCopy">Copy Result</button>
        <button type="button" class="btn btn-sm" id="trDl">Download</button>
      </div>
      <div class="studio-grid-2">
        <div class="field-group"><label>Input (CSV / TSV)</label><textarea class="textarea" id="trIn" rows="8">Metric,Q1,Q2,Q3,Q4
Revenue,120,145,162,190
Cost,80,88,94,101
Profit,40,57,68,89</textarea></div>
        <div class="field-group"><label>Transposed Output</label><textarea class="textarea" id="trOut" rows="8" readonly></textarea></div>
      </div>
    </div>`;
    const q = (s) => box.querySelector(s);
    const run = () => {
      const { rows } = parseCsv(q('#trIn').value);
      const maxC = Math.max(0, ...rows.map((r) => r.length));
      const t = Array.from({ length: maxC }, (_, c) => rows.map((r) => r[c] ?? ''));
      const fmt = q('#trFmt').value;
      if (fmt === 'md') {
        q('#trOut').value = t.length ? [`| ${t[0].join(' | ')} |`, `| ${t[0].map(() => '---').join(' | ')} |`, ...t.slice(1).map((r) => `| ${r.join(' | ')} |`)].join('\n') : '';
      } else {
        const sep = fmt === 'tsv' ? '\t' : ',';
        q('#trOut').value = t.map((r) => r.map((v) => fmt === 'csv' ? csvEsc(v) : v).join(sep)).join('\n');
      }
    };
    q('#trIn').oninput = run; q('#trFmt').onchange = run;
    q('#trCopy').onclick = () => { navigator.clipboard?.writeText(q('#trOut').value); ctx.toast('Copied transposed table'); };
    q('#trDl').onclick = () => ctx.downloadText(q('#trOut').value, `transposed.${q('#trFmt').value}`, 'text/plain');
    run();
  };

  // ==================== 4. COLUMN ANONYMIZER ====================
  T['column-anonymizer'] = (box, ctx) => {
    const demo = `id,full_name,email,phone,city\n101,Asha Nair,asha@example.com,+91-9876543210,Kochi\n102,Vikram Rao,vikram@example.com,+91-9123456789,Pune\n103,Zara Khan,zara@example.com,+91-9988776655,Delhi`;
    const NAMES = ['Alex Morgan', 'Jordan Lee', 'Taylor Brooks', 'Sam Patel', 'Casey Chen', 'Riley Kim', 'Morgan Das'];
    box.innerHTML = `<div class="studio-card">
      <div class="field-group"><label>Input CSV</label><textarea class="textarea" id="anIn" rows="5">${demo}</textarea></div>
      <div class="toolbar" id="anCols"></div>
      <div class="toolbar"><button type="button" class="btn btn-sm btn-dark" id="anDl">Download Anonymized CSV</button></div>
      <div class="data-table-wrap"><table class="data-table" id="anOut"></table></div>
    </div>`;
    let policies = {}, outCsv = '';
    const q = (s) => box.querySelector(s);
    const simpleHash = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16).padStart(8, '0'); };
    const sync = () => {
      const { hdr } = parseCsv(q('#anIn').value);
      q('#anCols').innerHTML = hdr.map((h) => {
        if (!policies[h]) policies[h] = /email/i.test(h) ? 'mask' : /phone|ssn|card/i.test(h) ? 'redact' : /name/i.test(h) ? 'fake' : 'keep';
        return `<label class="small" style="display:flex;align-items:center;gap:4px;background:var(--surface-2);padding:4px 8px;border-radius:7px"><strong>${ctx.esc(h)}</strong>
          <select class="select" data-col="${ctx.esc(h)}" style="width:auto;padding:2px 4px;font-size:11px">
            <option value="keep"${policies[h] === 'keep' ? ' selected' : ''}>Keep</option>
            <option value="mask"${policies[h] === 'mask' ? ' selected' : ''}>Mask *</option>
            <option value="hash"${policies[h] === 'hash' ? ' selected' : ''}>Hash ID</option>
            <option value="fake"${policies[h] === 'fake' ? ' selected' : ''}>Fake Name</option>
            <option value="redact"${policies[h] === 'redact' ? ' selected' : ''}>[REDACTED]</option>
            <option value="drop"${policies[h] === 'drop' ? ' selected' : ''}>Drop</option>
          </select></label>`;
      }).join('');
      q('#anCols').querySelectorAll('[data-col]').forEach((sel) => { sel.onchange = () => { policies[sel.dataset.col] = sel.value; run(); }; });
      run();
    };
    const run = () => {
      const { hdr, data } = parseCsv(q('#anIn').value);
      const keepHdr = hdr.filter((h) => policies[h] !== 'drop');
      const out = data.map((r, ri) => {
        const o = {};
        keepHdr.forEach((h) => {
          const p = policies[h] || 'keep', v = String(r[h] ?? '');
          if (p === 'mask') o[h] = v.length > 3 ? v.slice(0, 2) + '*'.repeat(Math.min(6, v.length - 3)) + v.slice(-1) : '***';
          else if (p === 'hash') o[h] = 'h_' + simpleHash(v);
          else if (p === 'fake') o[h] = NAMES[ri % NAMES.length];
          else if (p === 'redact') o[h] = '[REDACTED]';
          else o[h] = v;
        });
        return o;
      });
      outCsv = toCsv(keepHdr, out);
      q('#anOut').innerHTML = `<thead><tr>${keepHdr.map((h) => `<th>${ctx.esc(h)}</th>`).join('')}</tr></thead><tbody>${out.map((r) => `<tr>${keepHdr.map((h) => `<td class="mono small">${ctx.esc(r[h])}</td>`).join('')}</tr>`).join('')}</tbody>`;
    };
    q('#anIn').oninput = sync;
    q('#anDl').onclick = () => ctx.downloadText(outCsv, 'anonymized.csv', 'text/csv');
    sync();
  };

  // ==================== 5. DESCRIPTIVE STATISTICS ====================
  T['descriptive-stats'] = (box, ctx) => {
    box.innerHTML = `<div class="studio-card">
      <div class="field-group"><label>Numbers (comma, space, or newline separated)</label><textarea class="textarea" id="dsIn" rows="3">12, 15, 14, 18, 22, 19, 17, 15, 24, 21, 16, 48, 19, 15, 20</textarea></div>
      <div class="studio-grid-2" id="dsGrid"></div>
      <div id="dsChart" class="preview-box" style="min-height:140px"></div>
    </div>`;
    const q = (s) => box.querySelector(s);
    const quantile = (sorted, p) => { const pos = (sorted.length - 1) * p, base = Math.floor(pos), rest = pos - base; return sorted[base + 1] !== undefined ? sorted[base] + rest * (sorted[base + 1] - sorted[base]) : sorted[base]; };
    const run = () => {
      const nums = (q('#dsIn').value.match(/-?\d+(\.\d+)?/g) || []).map(Number);
      if (!nums.length) { q('#dsGrid').innerHTML = '<span class="muted">Enter at least one number.</span>'; return; }
      const s = [...nums].sort((a, b) => a - b), n = s.length;
      const sum = s.reduce((a, b) => a + b, 0), mean = sum / n;
      const variance = n > 1 ? s.reduce((a, v) => a + (v - mean) ** 2, 0) / (n - 1) : 0;
      const sd = Math.sqrt(variance);
      const q1 = quantile(s, 0.25), q2 = quantile(s, 0.5), q3 = quantile(s, 0.75), iqr = q3 - q1;
      const freq = new Map(); s.forEach((v) => freq.set(v, (freq.get(v) || 0) + 1));
      const maxF = Math.max(...freq.values()), modes = [...freq.entries()].filter(([, f]) => f === maxF).map(([v]) => v);
      const outliers = s.filter((v) => v < q1 - 1.5 * iqr || v > q3 + 1.5 * iqr);
      const skew = sd && n > 2 ? (n / ((n - 1) * (n - 2))) * s.reduce((a, v) => a + ((v - mean) / sd) ** 3, 0) : 0;
      const stats = [
        ['Count', n], ['Sum', sum.toFixed(2)], ['Mean', mean.toFixed(3)], ['Median (Q2)', q2.toFixed(3)],
        ['Mode', maxF > 1 ? modes.join(', ') : 'None'], ['Std Dev (sample)', sd.toFixed(3)], ['Variance', variance.toFixed(3)], ['Min / Max', `${s[0]} / ${s[n - 1]}`],
        ['Q1 / Q3 / IQR', `${q1.toFixed(2)} / ${q3.toFixed(2)} / ${iqr.toFixed(2)}`], ['Skewness', skew.toFixed(3)], ['Outliers (1.5×IQR)', outliers.length ? outliers.join(', ') : 'None']
      ];
      q('#dsGrid').innerHTML = `<div class="data-table-wrap"><table class="data-table"><tbody>${stats.slice(0, 6).map(([k, v]) => `<tr><td><strong>${k}</strong></td><td class="mono">${ctx.esc(String(v))}</td></tr>`).join('')}</tbody></table></div>
        <div class="data-table-wrap"><table class="data-table"><tbody>${stats.slice(6).map(([k, v]) => `<tr><td><strong>${k}</strong></td><td class="mono">${ctx.esc(String(v))}</td></tr>`).join('')}</tbody></table></div>`;
      // Histogram + Box plot SVG
      const bins = 8, mn = s[0], mx = s[n - 1], bw = Math.max(0.001, (mx - mn) / bins);
      const hist = Array(bins).fill(0); s.forEach((v) => hist[Math.min(bins - 1, Math.floor((v - mn) / bw))]++);
      const hm = Math.max(1, ...hist);
      const xOf = (v) => 30 + ((v - mn) / Math.max(0.001, mx - mn)) * 460;
      q('#dsChart').innerHTML = `<svg viewBox="0 0 520 155" width="520" style="max-width:100%">
        ${hist.map((c, i) => { const h = (c / hm) * 72; return `<rect x="${30 + i * 57.5}" y="${84 - h}" width="52" height="${h}" rx="4" fill="#3554f5" opacity="0.8"/><text x="${56 + i * 57.5}" y="98" font-size="9" text-anchor="middle" fill="#64748b">${(mn + i * bw).toFixed(0)}</text>`; }).join('')}
        <line x1="${xOf(s[0])}" y1="128" x2="${xOf(s[n - 1])}" y2="128" stroke="#475569" stroke-width="2"/>
        <rect x="${xOf(q1)}" y="116" width="${Math.max(2, xOf(q3) - xOf(q1))}" height="24" fill="#f6dc84" stroke="#1e293b" stroke-width="1.5"/>
        <line x1="${xOf(q2)}" y1="116" x2="${xOf(q2)}" y2="140" stroke="#dc2626" stroke-width="2.5"/>
        <text x="260" y="152" font-size="10" text-anchor="middle" fill="#475569">Box Plot (Min ${s[0]} · Q1 ${q1.toFixed(1)} · Median ${q2.toFixed(1)} · Q3 ${q3.toFixed(1)} · Max ${s[n - 1]})</text>
      </svg>`;
    };
    q('#dsIn').oninput = run; run();
  };

  // ==================== 6. RANDOM SAMPLE PICKER ====================
  T['random-sample'] = (box, ctx) => {
    box.innerHTML = `<div class="studio-card">
      <div class="field-group"><label>Items / Rows (one per line)</label><textarea class="textarea" id="rsIn" rows="6">Aarav\nBhavna\nChetan\nDivya\nEshan\nFarah\nGaurav\nHina\nIshaan\nJaya</textarea></div>
      <div class="toolbar">
        <label class="small">Sample Size <input type="number" class="input" id="rsK" min="1" value="3" style="width:72px"></label>
        <label class="check-row small"><input type="checkbox" id="rsRep">Allow replacement</label>
        <label class="small">Seed (optional) <input class="input mono" id="rsSeed" placeholder="CSPRNG" style="width:110px"></label>
        <button type="button" class="btn btn-yellow" id="rsPick">Pick Sample</button>
        <button type="button" class="btn btn-sm" id="rsShuf">Shuffle All</button>
        <button type="button" class="btn btn-sm" id="rsCopy">Copy</button>
      </div>
      <pre class="code-out" id="rsOut"></pre>
    </div>`;
    const q = (s) => box.querySelector(s);
    const makeRng = (seedStr) => {
      if (!seedStr) return () => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 4294967296; };
      let s = 0; for (let i = 0; i < seedStr.length; i++) s = (s * 31 + seedStr.charCodeAt(i)) >>> 0;
      return () => { s = (Math.imul(1664525, s) + 1013904223) >>> 0; return s / 4294967296; };
    };
    const pick = (all = false) => {
      const list = q('#rsIn').value.split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
      if (!list.length) return;
      const rng = makeRng(q('#rsSeed').value.trim()), rep = !all && q('#rsRep').checked;
      const k = all ? list.length : Math.max(1, Number(q('#rsK').value) || 1);
      const out = [];
      if (rep) for (let i = 0; i < k; i++) out.push(list[Math.floor(rng() * list.length)]);
      else {
        const pool = [...list];
        for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
        out.push(...pool.slice(0, Math.min(k, pool.length)));
      }
      q('#rsOut').textContent = out.join('\n');
    };
    q('#rsPick').onclick = () => pick(false);
    q('#rsShuf').onclick = () => pick(true);
    q('#rsCopy').onclick = () => { navigator.clipboard?.writeText(q('#rsOut').textContent); ctx.toast('Copied sample'); };
    pick(false);
  };

  // ==================== 7. GEOJSON MAP PREVIEW ====================
  T['geojson-preview'] = (box, ctx) => {
    const demo = JSON.stringify({
      type: 'FeatureCollection',
      features: [
        { type: 'Feature', properties: { name: 'India Golden Triangle' }, geometry: { type: 'Polygon', coordinates: [[[77.21, 28.61], [75.79, 26.91], [78.01, 27.18], [77.21, 28.61]]] } },
        { type: 'Feature', properties: { name: 'Delhi → Mumbai Route' }, geometry: { type: 'LineString', coordinates: [[77.21, 28.61], [72.88, 19.08]] } },
        { type: 'Feature', properties: { name: 'New Delhi' }, geometry: { type: 'Point', coordinates: [77.21, 28.61] } },
        { type: 'Feature', properties: { name: 'Mumbai' }, geometry: { type: 'Point', coordinates: [72.88, 19.08] } },
        { type: 'Feature', properties: { name: 'Bengaluru' }, geometry: { type: 'Point', coordinates: [77.59, 12.97] } },
        { type: 'Feature', properties: { name: 'Chennai' }, geometry: { type: 'Point', coordinates: [80.27, 13.08] } }
      ]
    }, null, 2);
    box.innerHTML = `<div class="studio-card">
      <div class="studio-grid-2">
        <div class="field-group"><label>GeoJSON Input</label><textarea class="textarea" id="gjIn" rows="12">${demo}</textarea>
          <div class="toolbar"><label class="btn btn-sm" style="cursor:pointer">Upload .geojson<input type="file" accept=".geojson,.json" id="gjFile" class="sr-only"></label><button type="button" class="btn btn-sm btn-dark" id="gjSvg">Export SVG</button></div>
        </div>
        <div class="field-group"><label>Vector Preview (Offline Projection)</label><div class="preview-box" id="gjView" style="min-height:280px;background:#f8fafc"></div><div class="status-bar"><span id="gjStat"></span></div></div>
      </div>
    </div>`;
    let svgText = '';
    const q = (s) => box.querySelector(s);
    const render = () => {
      try {
        const gj = JSON.parse(q('#gjIn').value);
        const feats = gj.type === 'FeatureCollection' ? gj.features : gj.type === 'Feature' ? [gj] : [{ type: 'Feature', properties: {}, geometry: gj }];
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        const visit = (c) => { if (typeof c[0] === 'number') { minX = Math.min(minX, c[0]); maxX = Math.max(maxX, c[0]); minY = Math.min(minY, c[1]); maxY = Math.max(maxY, c[1]); } else c.forEach(visit); };
        feats.forEach((f) => f.geometry?.coordinates && visit(f.geometry.coordinates));
        if (!Number.isFinite(minX)) throw new Error('No coordinates found');
        const padX = Math.max(0.5, (maxX - minX) * 0.14), padY = Math.max(0.5, (maxY - minY) * 0.14);
        minX -= padX; maxX += padX; minY -= padY; maxY += padY;
        const W = 520, H = 340;
        const proj = ([lon, lat]) => [((lon - minX) / (maxX - minX)) * W, H - ((lat - minY) / (maxY - minY)) * H];
        const pathOf = (coords) => coords.map((pt, i) => { const [x, y] = proj(pt); return `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`; }).join(' ');
        const elems = [];
        feats.forEach((f) => {
          const g = f.geometry || {}, lbl = ctx.esc(f.properties?.name || '');
          if (g.type === 'Point') { const [x, y] = proj(g.coordinates); elems.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" fill="#dc2626" stroke="#fff" stroke-width="2"><title>${lbl}</title></circle>${lbl ? `<text x="${(x + 9).toFixed(1)}" y="${(y + 4).toFixed(1)}" font-size="11" font-weight="700" fill="#1e293b">${lbl}</text>` : ''}`); }
          else if (g.type === 'LineString') elems.push(`<path d="${pathOf(g.coordinates)}" fill="none" stroke="#3554f5" stroke-width="2.5"><title>${lbl}</title></path>`);
          else if (g.type === 'Polygon') elems.push(`<path d="${pathOf(g.coordinates[0])} Z" fill="rgba(53,84,245,0.18)" stroke="#3554f5" stroke-width="2"><title>${lbl}</title></path>`);
          else if (g.type === 'MultiPolygon') g.coordinates.forEach((poly) => elems.push(`<path d="${pathOf(poly[0])} Z" fill="rgba(16,185,129,0.22)" stroke="#059669" stroke-width="1.5"><title>${lbl}</title></path>`));
        });
        svgText = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" style="max-height:320px;background:#f8fafc;border-radius:8px">${elems.join('')}</svg>`;
        q('#gjView').innerHTML = svgText;
        q('#gjStat').textContent = `${feats.length} feature(s) · BBox [${minX.toFixed(2)}, ${minY.toFixed(2)}, ${maxX.toFixed(2)}, ${maxY.toFixed(2)}]`;
      } catch (e) { q('#gjStat').textContent = 'Invalid GeoJSON: ' + e.message; }
    };
    q('#gjIn').oninput = render;
    q('#gjFile').onchange = async (e) => { const f = e.target.files?.[0]; if (f) { q('#gjIn').value = await f.text(); render(); } };
    q('#gjSvg').onclick = () => svgText && ctx.downloadText(svgText, 'map-preview.svg', 'image/svg+xml');
    render();
  };
})();
