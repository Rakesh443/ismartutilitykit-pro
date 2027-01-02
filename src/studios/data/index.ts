import type { ToolContext } from '../../types/globals';
import {
  buildPivot,
  inferColumnType,
  maskPiiValue,
  performJoin,
  profileSheet,
  renderChartSvg,
  svgStringToPngBlob,
} from './analytics';
import './data.css';
import { exportXlsxBytes, formatTextExport, importDataFile } from './excel';
import { colToLetter, isFormula, SheetEvaluator } from './formula';
import {
  buildSampleSqlQueries,
  exportWorkbookAsSqlite,
  runSqlQuery,
} from './sqlite';
import { loadWorkbook, saveWorkbook } from './storage';
import {
  createSampleWorkbook,
  type ChartConfig,
  type ChartKind,
  type ChartPalette,
  type JoinKind,
  type PivotAgg,
  type Sheet,
  type SqlQueryResult,
  type TextExportFormat,
} from './types';

type TabId = 'grid' | 'sql' | 'pivot' | 'charts' | 'profile' | 'transform' | 'export';

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function cloneSheets(sheets: Sheet[]): Sheet[] {
  return sheets.map((s) => ({
    id: s.id,
    name: s.name,
    headers: [...s.headers],
    rows: s.rows.map((r) => [...r]),
  }));
}

export function mountDataStudioPro(box: HTMLElement, ctx: ToolContext): void {
  const esc = ctx.esc || ((s: unknown) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'));

  let sheets: Sheet[] = createSampleWorkbook('sales');
  let activeSheetId = sheets[0].id;
  let tab: TabId = 'grid';
  let undoStack: Array<{ sheets: Sheet[]; activeSheetId: string }> = [];
  let redoStack: Array<{ sheets: Sheet[]; activeSheetId: string }> = [];
  let sqlHistory: string[] = [];

  // Grid state
  let searchQ = '';
  let sortCol = -1;
  let sortAsc = true;
  let pageSize = 50;
  let page = 0;
  let selRow = 0;
  let selCol = 0;
  let showRawFormulas = false;

  // SQL state
  let sqlText = `SELECT Region, COUNT(*) AS orders, SUM(Total) AS revenue\nFROM "Orders"\nGROUP BY Region\nORDER BY revenue DESC;`;
  let sqlResult: SqlQueryResult | null = null;
  let sqlBusy = false;

  // Pivot state
  let pivRow = 2;
  let pivCol = 3;
  let pivVal = 7;
  let pivAgg: PivotAgg = 'sum';
  let pivHeatmap = true;

  // Chart state
  let chartCfg: ChartConfig = {
    kind: 'bar',
    xCol: 2,
    yCol: 7,
    palette: 'cobalt',
    limit: 12,
    sortDesc: true,
    agg: 'sum',
  };

  // Export state
  let expFmt: TextExportFormat = 'csv';
  let expEval = true;
  let xlFreeze = true;
  let xlFilter = true;
  let xlFormulas = true;
  let xlStyle = true;
  let xlAllSheets = true;

  let statusMsg = 'Ready · SQLite WASM & ExcelJS load on demand';
  let saveTimer: ReturnType<typeof setTimeout> | null = null;

  const getActive = (): Sheet => sheets.find((s) => s.id === activeSheetId) || sheets[0];

  const scheduleSave = () => {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      void saveWorkbook({ sheets, activeSheetId, sqlHistory });
    }, 350);
  };

  const pushUndo = () => {
    undoStack.push({ sheets: cloneSheets(sheets), activeSheetId });
    if (undoStack.length > 30) undoStack.shift();
    redoStack = [];
  };

  const setStatus = (msg: string) => {
    statusMsg = msg;
    const el = box.querySelector('#dspStatusMsg');
    if (el) el.textContent = msg;
  };

  const toast = (msg: string) => {
    if (ctx.toast) ctx.toast(msg);
    setStatus(msg);
  };

  const syncColBounds = () => {
    const s = getActive();
    const maxC = Math.max(0, s.headers.length - 1);
    pivRow = Math.min(pivRow, maxC);
    pivCol = pivCol < 0 ? -1 : Math.min(pivCol, maxC);
    pivVal = Math.min(pivVal, maxC);
    chartCfg.xCol = Math.min(chartCfg.xCol, maxC);
    chartCfg.yCol = Math.min(chartCfg.yCol, maxC);
    selCol = Math.min(selCol, maxC);
    selRow = Math.min(selRow, Math.max(0, s.rows.length - 1));
  };

  const suggestDefaults = () => {
    const s = getActive();
    const evalM = new SheetEvaluator(s).evalAll();
    const types = s.headers.map((_, c) => inferColumnType(s.rows.map((r) => r[c] ?? ''), evalM.map((r) => r[c] ?? '')));
    const firstText = types.findIndex((t) => t === 'text');
    const secondText = types.findIndex((t, i) => t === 'text' && i > firstText);
    const numCols = types.map((t, i) => (t === 'number' || t === 'formula' ? i : -1)).filter((i) => i >= 0);
    const metric = numCols.length ? numCols[numCols.length - 1] : Math.max(0, s.headers.length - 1);
    pivRow = firstText >= 0 ? Math.max(0, secondText >= 0 && s.headers[firstText]?.toLowerCase().includes('id') ? secondText : firstText) : 0;
    pivCol = secondText >= 0 && secondText !== pivRow ? secondText : -1;
    pivVal = metric;
    chartCfg.xCol = pivRow;
    chartCfg.yCol = metric;
    selRow = 0;
    selCol = 0;
    page = 0;
    sortCol = -1;
    const samples = buildSampleSqlQueries(sheets);
    if (samples[1]) sqlText = samples[1].sql;
    else if (samples[0]) sqlText = samples[0].sql;
  };

  const renderShell = () => {
    box.innerHTML = `
      <div class="dsp-shell" id="dspRoot">
        <div class="dsp-topbar">
          <div class="dsp-group">
            <span class="dsp-v5-badge">DATA v5</span>
            <label class="btn btn-sm btn-yellow" style="cursor:pointer">
              Import XLSX / CSV / JSON / SQLite
              <input type="file" id="dspFileInput" class="sr-only" accept=".xlsx,.csv,.tsv,.txt,.json,.ndjson,.jsonl,.sqlite,.db,.sqlite3" />
            </label>
            <select class="select" id="dspSampleSel" style="width:auto;padding:4px 8px;font-size:12px">
              <option value="">Load Sample…</option>
              <option value="sales">Sales Orders + Regions (2 sheets)</option>
              <option value="crm">CRM Employees + Budgets (2 sheets)</option>
              <option value="web">Web Analytics Traffic</option>
            </select>
            <button type="button" class="wb-btn" id="dspUndoBtn" title="Undo (Ctrl+Z)">↩ Undo</button>
            <button type="button" class="wb-btn" id="dspRedoBtn" title="Redo">↪ Redo</button>
          </div>
          <div class="dsp-group">
            <input class="input" id="dspSearch" value="${esc(searchQ)}" placeholder="Search sheet…" style="width:155px;padding:4px 8px;font-size:12px" />
            <button type="button" class="wb-btn" id="dspAddRowBtn">+ Row</button>
            <button type="button" class="wb-btn" id="dspAddColBtn">+ Col</button>
            <button type="button" class="btn btn-sm btn-dark" id="dspQuickXlsx">↓ .xlsx</button>
          </div>
        </div>
        <div class="dsp-tabs" id="dspTabs"></div>
        <div id="dspFxWrap"></div>
        <div class="dsp-body" id="dspBody"></div>
        <div class="dsp-sheetbar" id="dspSheetBar"></div>
        <div class="dsp-statusbar">
          <span id="dspStatusMsg">${esc(statusMsg)}</span>
          <span id="dspDimStat"></span>
        </div>
      </div>`;

    const fileInput = box.querySelector('#dspFileInput') as HTMLInputElement;
    fileInput.onchange = async () => {
      const f = fileInput.files?.[0];
      if (!f) return;
      try {
        setStatus(`Importing ${f.name}…`);
        const imported = await importDataFile(f);
        pushUndo();
        if (imported.length > 1) {
          sheets = [...sheets, ...imported];
        } else {
          sheets = [...sheets, imported[0]];
        }
        activeSheetId = imported[0].id;
        suggestDefaults();
        sqlResult = null;
        scheduleSave();
        render();
        toast(`Imported ${imported.length} sheet(s) from ${f.name}`);
      } catch (err) {
        toast(`Import failed: ${err instanceof Error ? err.message : String(err)}`);
      } finally {
        fileInput.value = '';
      }
    };

    (box.querySelector('#dspSampleSel') as HTMLSelectElement).onchange = (e) => {
      const sel = e.target as HTMLSelectElement;
      const v = sel.value as '' | 'sales' | 'crm' | 'web';
      if (!v) return;
      pushUndo();
      sheets = createSampleWorkbook(v);
      activeSheetId = sheets[0].id;
      sqlResult = null;
      suggestDefaults();
      scheduleSave();
      render();
      toast(`Loaded sample workbook: ${v.toUpperCase()}`);
      sel.value = '';
    };

    (box.querySelector('#dspUndoBtn') as HTMLButtonElement).onclick = () => {
      if (!undoStack.length) { toast('Nothing to undo'); return; }
      redoStack.push({ sheets: cloneSheets(sheets), activeSheetId });
      const prev = undoStack.pop()!;
      sheets = prev.sheets;
      activeSheetId = prev.activeSheetId;
      syncColBounds();
      scheduleSave();
      render();
      toast('Undid last change');
    };

    (box.querySelector('#dspRedoBtn') as HTMLButtonElement).onclick = () => {
      if (!redoStack.length) { toast('Nothing to redo'); return; }
      undoStack.push({ sheets: cloneSheets(sheets), activeSheetId });
      const next = redoStack.pop()!;
      sheets = next.sheets;
      activeSheetId = next.activeSheetId;
      syncColBounds();
      scheduleSave();
      render();
      toast('Redid change');
    };

    (box.querySelector('#dspSearch') as HTMLInputElement).oninput = (e) => {
      searchQ = (e.target as HTMLInputElement).value;
      page = 0;
      if (tab === 'grid') renderGrid();
    };

    (box.querySelector('#dspAddRowBtn') as HTMLButtonElement).onclick = () => {
      pushUndo();
      const s = getActive();
      s.rows.push(s.headers.map(() => ''));
      selRow = s.rows.length - 1;
      page = Math.floor(Math.max(0, s.rows.length - 1) / pageSize);
      scheduleSave();
      render();
      toast('Added new row');
    };

    (box.querySelector('#dspAddColBtn') as HTMLButtonElement).onclick = () => {
      const name = window.prompt('New column name:', `Column_${getActive().headers.length + 1}`);
      if (!name?.trim()) return;
      pushUndo();
      const s = getActive();
      s.headers.push(name.trim());
      s.rows.forEach((r) => r.push(''));
      scheduleSave();
      render();
      toast(`Added column "${name.trim()}"`);
    };

    (box.querySelector('#dspQuickXlsx') as HTMLButtonElement).onclick = async () => {
      try {
        setStatus('Building styled .xlsx workbook…');
        const bytes = await exportXlsxBytes({
          sheets,
          freezeHeader: true,
          autoFilter: true,
          preserveFormulas: true,
          styleHeader: true,
        });
        downloadBlob(
          new Blob([bytes.buffer as ArrayBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
          `ismartkit-workbook.xlsx`,
        );
        toast(`Exported ${sheets.length} sheet(s) to ismartkit-workbook.xlsx`);
      } catch (err) {
        toast(`XLSX export failed: ${err instanceof Error ? err.message : String(err)}`);
      }
    };
  };

  const renderTabs = () => {
    const tabs: Array<[TabId, string]> = [
      ['grid', '⊞ Spreadsheet Grid'],
      ['sql', '⚡ SQL Lab (SQLite)'],
      ['pivot', '▦ Pivot & Heatmap'],
      ['charts', '📊 Charts (7 SVG)'],
      ['profile', '◈ Profile & Quality'],
      ['transform', '✂ Transform & Join'],
      ['export', '↓ Export (13 Formats)'],
    ];
    const el = box.querySelector('#dspTabs')!;
    el.innerHTML = tabs
      .map(([id, lbl]) => `<button type="button" class="dsp-tab${tab === id ? ' active' : ''}" data-tab="${id}">${lbl}</button>`)
      .join('');
    el.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((btn) => {
      btn.onclick = () => {
        tab = btn.dataset.tab as TabId;
        render();
      };
    });
  };

  const renderSheetBar = () => {
    const bar = box.querySelector('#dspSheetBar')!;
    bar.innerHTML = sheets
      .map(
        (s) => `<button type="button" class="dsp-sheet-pill${s.id === activeSheetId ? ' active' : ''}" data-sid="${esc(s.id)}" title="Click to switch · Double-click to rename">
          <span>${esc(s.name)}</span>
          <span class="small muted">${s.rows.length}</span>
        </button>`,
      )
      .join('') +
      `<button type="button" class="dsp-chip" id="dspNewSheetBtn">+ Sheet</button>
       <button type="button" class="dsp-chip" id="dspDupSheetBtn">Duplicate</button>
       <button type="button" class="dsp-chip" id="dspRenSheetBtn">Rename</button>
       ${sheets.length > 1 ? '<button type="button" class="dsp-chip" id="dspDelSheetBtn" style="color:#dc2626">Delete</button>' : ''}`;

    bar.querySelectorAll<HTMLButtonElement>('[data-sid]').forEach((btn) => {
      btn.onclick = () => {
        activeSheetId = btn.dataset.sid!;
        syncColBounds();
        suggestDefaults();
        scheduleSave();
        render();
      };
      btn.ondblclick = () => {
        const s = getActive();
        const name = window.prompt('Rename sheet:', s.name);
        if (!name?.trim()) return;
        pushUndo();
        s.name = name.trim();
        scheduleSave();
        render();
      };
    });

    const newBtn = bar.querySelector('#dspNewSheetBtn') as HTMLButtonElement;
    newBtn.onclick = () => {
      pushUndo();
      const id = `sheet_${Date.now()}`;
      sheets.push({
        id,
        name: `Sheet${sheets.length + 1}`,
        headers: ['A', 'B', 'C', 'D'],
        rows: [['', '', '', ''], ['', '', '', '']],
      });
      activeSheetId = id;
      suggestDefaults();
      scheduleSave();
      render();
      toast('Created blank sheet');
    };

    (bar.querySelector('#dspDupSheetBtn') as HTMLButtonElement).onclick = () => {
      pushUndo();
      const s = getActive();
      const copy: Sheet = {
        id: `sheet_${Date.now()}`,
        name: `${s.name}_copy`,
        headers: [...s.headers],
        rows: s.rows.map((r) => [...r]),
      };
      sheets.push(copy);
      activeSheetId = copy.id;
      scheduleSave();
      render();
      toast(`Duplicated ${s.name}`);
    };

    (bar.querySelector('#dspRenSheetBtn') as HTMLButtonElement).onclick = () => {
      const s = getActive();
      const name = window.prompt('Rename sheet:', s.name);
      if (!name?.trim()) return;
      pushUndo();
      s.name = name.trim();
      scheduleSave();
      render();
    };

    const delBtn = bar.querySelector('#dspDelSheetBtn') as HTMLButtonElement | null;
    if (delBtn) {
      delBtn.onclick = () => {
        if (sheets.length <= 1) return;
        const s = getActive();
        pushUndo();
        sheets = sheets.filter((x) => x.id !== s.id);
        activeSheetId = sheets[0].id;
        syncColBounds();
        suggestDefaults();
        scheduleSave();
        render();
        toast(`Deleted sheet ${s.name}`);
      };
    }

    const active = getActive();
    const dim = box.querySelector('#dspDimStat');
    if (dim) {
      const fCount = active.rows.reduce((acc, r) => acc + r.filter((c) => isFormula(c)).length, 0);
      dim.textContent = `${sheets.length} sheet(s) · ${active.rows.length} rows × ${active.headers.length} cols${fCount ? ` · ${fCount} fx` : ''} · IndexedDB saved`;
    }
  };

  const renderFxBar = () => {
    const wrap = box.querySelector('#dspFxWrap')!;
    if (tab !== 'grid') {
      wrap.innerHTML = '';
      return;
    }
    const s = getActive();
    const ref = `${colToLetter(selCol)}${selRow + 2}`;
    const raw = s.rows[selRow]?.[selCol] ?? '';
    const evalVal = new SheetEvaluator(s).evalCell(selRow, selCol);
    wrap.innerHTML = `
      <div class="dsp-fxbar">
        <span class="dsp-cell-ref" id="dspCellRef">${esc(ref)}</span>
        <span class="dsp-fx-label">fx</span>
        <input type="text" class="dsp-fx-input" id="dspFxInput" value="${esc(raw)}" placeholder="Enter value or formula like =SUM(F2:F11), =F2*G2, =IF(G2>10000,&quot;High&quot;,&quot;Std&quot;)" />
        ${isFormula(raw) ? `<span class="dsp-fx-eval" title="Evaluated value">= ${esc(evalVal)}</span>` : ''}
        <button type="button" class="dsp-chip" id="dspToggleRawBtn">${showRawFormulas ? 'Show Values' : 'Show Formulas'}</button>
      </div>`;

    const fxInput = wrap.querySelector('#dspFxInput') as HTMLInputElement;
    const commitFx = () => {
      if (!s.rows[selRow]) return;
      if (s.rows[selRow][selCol] === fxInput.value) return;
      pushUndo();
      s.rows[selRow][selCol] = fxInput.value;
      scheduleSave();
      renderGrid();
      renderFxBar();
    };
    fxInput.onkeydown = (e) => {
      if (e.key === 'Enter') {
        commitFx();
        selRow = Math.min(s.rows.length - 1, selRow + 1);
        renderGrid();
        renderFxBar();
      }
    };
    fxInput.onblur = commitFx;
    (wrap.querySelector('#dspToggleRawBtn') as HTMLButtonElement).onclick = () => {
      showRawFormulas = !showRawFormulas;
      renderGrid();
      renderFxBar();
    };
  };

  const renderGrid = () => {
    const body = box.querySelector('#dspBody')!;
    const s = getActive();
    const evaluator = new SheetEvaluator(s);
    const evalMatrix = evaluator.evalAll();
    const colTypes = s.headers.map((_, c) => inferColumnType(s.rows.map((r) => r[c] ?? ''), evalMatrix.map((r) => r[c] ?? '')));

    let indices = s.rows.map((_, i) => i);
    const q = searchQ.trim().toLowerCase();
    if (q) {
      indices = indices.filter((ri) =>
        s.headers.some((_, ci) =>
          (evalMatrix[ri]?.[ci] ?? '').toLowerCase().includes(q) ||
          (s.rows[ri]?.[ci] ?? '').toLowerCase().includes(q),
        ),
      );
    }

    if (sortCol >= 0 && sortCol < s.headers.length) {
      indices.sort((a, b) => {
        const av = evalMatrix[a]?.[sortCol] ?? '';
        const bv = evalMatrix[b]?.[sortCol] ?? '';
        const an = Number(String(av).replace(/,/g, ''));
        const bn = Number(String(bv).replace(/,/g, ''));
        const bothNum = av !== '' && bv !== '' && Number.isFinite(an) && Number.isFinite(bn);
        const cmp = bothNum ? an - bn : String(av).localeCompare(String(bv), undefined, { numeric: true });
        return sortAsc ? cmp : -cmp;
      });
    }

    const totalFiltered = indices.length;
    const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize));
    if (page >= totalPages) page = totalPages - 1;
    const slice = indices.slice(page * pageSize, (page + 1) * pageSize);

    const ths = s.headers
      .map((h, ci) => {
        const t = colTypes[ci];
        const arrow = sortCol === ci ? (sortAsc ? ' ▲' : ' ▼') : '';
        return `<th data-sort="${ci}" title="Click to sort · Double-click to rename">
          <div class="dsp-hdr-inner">
            <span class="dsp-col-let">${colToLetter(ci)}</span>
            <span>${esc(h)}${arrow}</span>
            <span class="dsp-type-pill dsp-type-${t}">${t === 'number' ? 'num' : t === 'boolean' ? 'bool' : t === 'formula' ? 'fx' : t === 'empty' ? '—' : t}</span>
          </div>
        </th>`;
      })
      .join('');

    const trs = slice
      .map((ri) => {
        const row = s.rows[ri];
        const tds = s.headers
          .map((_, ci) => {
            const raw = row[ci] ?? '';
            const ev = evalMatrix[ri]?.[ci] ?? '';
            const display = showRawFormulas ? raw : ev;
            const isSel = ri === selRow && ci === selCol;
            const isErr = ev.startsWith('#') && ev.endsWith('!');
            const isNum = colTypes[ci] === 'number' || (isFormula(raw) && Number.isFinite(Number(ev)));
            const cls = `dsp-cell-input${isNum ? ' is-num' : ''}${isErr ? ' is-err' : ''}${isFormula(raw) ? ' is-formula' : ''}`;
            return `<td class="${isSel ? 'dsp-cell-selected' : ''}">
              <input class="${cls}" data-r="${ri}" data-c="${ci}" value="${esc(display)}" title="${isFormula(raw) ? esc(`${raw} → ${ev}`) : ''}" />
            </td>`;
          })
          .join('');
        return `<tr>
          <td class="dsp-rn">${ri + 2}<button type="button" class="dsp-row-del" data-delr="${ri}" title="Delete row">×</button></td>
          ${tds}
        </tr>`;
      })
      .join('');

    body.innerHTML = `
      <div class="dsp-grid-wrap">
        <table class="dsp-table">
          <thead><tr><th class="dsp-rn-hdr">#</th>${ths}</tr></thead>
          <tbody>${trs || `<tr><td colspan="${s.headers.length + 1}" style="padding:28px;text-align:center;color:var(--muted)">No rows match current filter.</td></tr>`}</tbody>
        </table>
      </div>
      <div class="dsp-pager">
        <span>Showing ${totalFiltered ? page * pageSize + 1 : 0}–${Math.min(totalFiltered, (page + 1) * pageSize)} of ${totalFiltered} row(s)${q ? ` (filtered from ${s.rows.length})` : ''}</span>
        <div class="dsp-group">
          <select class="select" id="dspPageSize" style="width:auto;padding:2px 6px;font-size:11.5px">
            ${[50, 100, 250, 1000].map((n) => `<option value="${n}"${pageSize === n ? ' selected' : ''}>${n} / page</option>`).join('')}
          </select>
          <button type="button" class="dsp-chip" id="dspPrevPg"${page <= 0 ? ' disabled' : ''}>← Prev</button>
          <span>${page + 1} / ${totalPages}</span>
          <button type="button" class="dsp-chip" id="dspNextPg"${page >= totalPages - 1 ? ' disabled' : ''}>Next →</button>
        </div>
      </div>`;

    body.querySelectorAll<HTMLElement>('th[data-sort]').forEach((th) => {
      const ci = Number(th.dataset.sort);
      th.onclick = () => {
        if (sortCol === ci) sortAsc = !sortAsc;
        else { sortCol = ci; sortAsc = true; }
        renderGrid();
      };
      th.ondblclick = (e) => {
        e.stopPropagation();
        const next = window.prompt('Rename column (leave blank to cancel):', s.headers[ci]);
        if (!next?.trim()) return;
        pushUndo();
        s.headers[ci] = next.trim();
        scheduleSave();
        renderGrid();
      };
    });

    body.querySelectorAll<HTMLInputElement>('.dsp-cell-input').forEach((inp) => {
      const r = Number(inp.dataset.r);
      const c = Number(inp.dataset.c);
      inp.onfocus = () => {
        selRow = r;
        selCol = c;
        inp.value = s.rows[r]?.[c] ?? '';
        const refEl = box.querySelector('#dspCellRef');
        if (refEl) refEl.textContent = `${colToLetter(c)}${r + 2}`;
        const fxEl = box.querySelector('#dspFxInput') as HTMLInputElement | null;
        if (fxEl) fxEl.value = s.rows[r]?.[c] ?? '';
        body.querySelectorAll('.dsp-cell-selected').forEach((td) => td.classList.remove('dsp-cell-selected'));
        inp.parentElement?.classList.add('dsp-cell-selected');
      };
      inp.onchange = () => {
        if (s.rows[r][c] === inp.value) return;
        pushUndo();
        s.rows[r][c] = inp.value;
        scheduleSave();
        renderGrid();
        renderFxBar();
        renderSheetBar();
      };
      inp.onblur = () => {
        if (!showRawFormulas && isFormula(s.rows[r]?.[c] ?? '')) {
          inp.value = new SheetEvaluator(s).evalCell(r, c);
        }
      };
    });

    body.querySelectorAll<HTMLButtonElement>('[data-delr]').forEach((btn) => {
      btn.onclick = () => {
        const r = Number(btn.dataset.delr);
        pushUndo();
        s.rows.splice(r, 1);
        syncColBounds();
        scheduleSave();
        render();
        toast('Deleted row');
      };
    });

    (body.querySelector('#dspPageSize') as HTMLSelectElement).onchange = (e) => {
      pageSize = Number((e.target as HTMLSelectElement).value) || 50;
      page = 0;
      renderGrid();
    };
    (body.querySelector('#dspPrevPg') as HTMLButtonElement).onclick = () => {
      if (page > 0) { page--; renderGrid(); }
    };
    (body.querySelector('#dspNextPg') as HTMLButtonElement).onclick = () => {
      if (page < totalPages - 1) { page++; renderGrid(); }
    };
  };

  const renderSql = () => {
    const body = box.querySelector('#dspBody')!;
    const samples = buildSampleSqlQueries(sheets);
    const tablesHtml = sqlResult?.tables?.length
      ? sqlResult.tables
          .map(
            (t) => `<div class="dsp-schema-tbl">
              <button type="button" class="dsp-schema-tbl-btn" data-ins="${esc(`"${t.name}"`)}">
                <span>🗄 ${esc(t.name)}</span>
                <span class="small muted">${t.rowCount}</span>
              </button>
              ${t.columns.map((c) => `<button type="button" class="dsp-schema-col" data-ins="${esc(`"${c.name}"`)}"><span>${esc(c.name)}</span><span>${esc(c.type)}</span></button>`).join('')}
            </div>`,
          )
          .join('')
      : sheets
          .map(
            (s) => `<div class="dsp-schema-tbl">
              <button type="button" class="dsp-schema-tbl-btn" data-ins="${esc(`"${s.name}"`)}">
                <span>🗄 ${esc(s.name)}</span>
                <span class="small muted">${s.rows.length}</span>
              </button>
              ${s.headers.map((h) => `<button type="button" class="dsp-schema-col" data-ins="${esc(`"${h}"`)}"><span>${esc(h)}</span><span>auto</span></button>`).join('')}
            </div>`,
          )
          .join('');

    let resultHtml = `<div style="padding:20px;color:var(--muted);font-size:12.5px">Click <strong>Run Query (Ctrl+Enter)</strong> to execute real SQLite 3.x WASM (<code>sql.js</code>) across all workbook sheets — CTEs (<code>WITH</code>), window functions (<code>RANK() OVER</code>), and multi-sheet <code>JOIN</code>s supported.</div>`;
    if (sqlBusy) {
      resultHtml = `<div style="padding:24px;text-align:center"><strong>Running SQLite WASM query…</strong></div>`;
    } else if (sqlResult?.error) {
      resultHtml = `<div style="padding:10px"><div class="dsp-err-box">SQL Error: ${esc(sqlResult.error)}</div></div>`;
    } else if (sqlResult) {
      if (sqlResult.isMutation) {
        resultHtml = `<div style="padding:18px;font-size:12.5px">Statement executed in <strong>${sqlResult.elapsedMs} ms</strong> (${sqlResult.rowCount} row(s) affected).</div>`;
      } else {
        const hdr = sqlResult.columns.map((c) => `<th>${esc(c)}</th>`).join('');
        const rows = sqlResult.rows
          .slice(0, 500)
          .map((r) => `<tr>${r.map((v) => `<td style="padding:5px 8px">${esc(v)}</td>`).join('')}</tr>`)
          .join('');
        resultHtml = `<table class="dsp-table"><thead><tr>${hdr}</tr></thead><tbody>${rows || `<tr><td colspan="${Math.max(1, sqlResult.columns.length)}" style="padding:16px;color:var(--muted)">Query returned 0 rows.</td></tr>`}</tbody></table>`;
      }
    }

    body.innerHTML = `
      <div class="dsp-sql-layout">
        <aside class="dsp-sql-schema">
          <div style="font-size:11px;font-weight:800;letter-spacing:0.04em;color:var(--muted)">SQLITE SCHEMA (CLICK TO INSERT)</div>
          ${tablesHtml}
          <button type="button" class="wb-btn" id="dspExportDbBtn" style="margin-top:4px">↓ Download .sqlite DB</button>
          ${sqlHistory.length ? `<div style="font-size:11px;font-weight:800;color:var(--muted);margin-top:6px">RECENT</div>${sqlHistory.slice(0, 5).map((q, i) => `<button type="button" class="dsp-schema-col" data-hist="${i}" title="${esc(q)}"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(q.replace(/\s+/g, ' ').slice(0, 26))}…</span></button>`).join('')}` : ''}
        </aside>
        <div class="dsp-sql-main">
          <div class="dsp-group">
            ${samples.map((sm, i) => `<button type="button" class="dsp-chip" data-sample="${i}">${esc(sm.label)}</button>`).join('')}
          </div>
          <textarea class="dsp-sql-editor" id="dspSqlEditor" spellcheck="false">${esc(sqlText)}</textarea>
          <div class="dsp-group" style="justify-content:space-between">
            <div class="dsp-group">
              <button type="button" class="btn btn-sm btn-dark" id="dspSqlRunBtn">▶ Run Query (Ctrl+Enter)</button>
              <button type="button" class="wb-btn" id="dspSqlPushBtn"${sqlResult && sqlResult.columns.length ? '' : ' disabled'}>+ Push Result to Sheet</button>
              <button type="button" class="wb-btn" id="dspSqlCsvBtn"${sqlResult && sqlResult.columns.length ? '' : ' disabled'}>↓ Result CSV</button>
            </div>
            ${sqlResult && !sqlResult.error ? `<span class="small mono muted">${sqlResult.elapsedMs} ms · ${sqlResult.rowCount} row(s)</span>` : ''}
          </div>
          <div class="dsp-sql-res">${resultHtml}</div>
        </div>
      </div>`;

    const ed = body.querySelector('#dspSqlEditor') as HTMLTextAreaElement;
    ed.oninput = () => { sqlText = ed.value; };
    ed.onkeydown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        void executeSql();
      }
    };

    const executeSql = async () => {
      sqlText = ed.value;
      sqlBusy = true;
      renderSql();
      setStatus('Executing SQLite WASM query…');
      const res = await runSqlQuery(sheets, sqlText);
      sqlBusy = false;
      sqlResult = res;
      if (!res.error) {
        sqlHistory = [sqlText.trim(), ...sqlHistory.filter((q) => q !== sqlText.trim())].slice(0, 12);
        scheduleSave();
        setStatus(`SQL OK · ${res.rowCount} row(s) in ${res.elapsedMs} ms`);
      } else {
        setStatus(`SQL error: ${res.error}`);
      }
      renderSql();
    };

    (body.querySelector('#dspSqlRunBtn') as HTMLButtonElement).onclick = () => { void executeSql(); };

    body.querySelectorAll<HTMLButtonElement>('[data-ins]').forEach((btn) => {
      btn.onclick = () => {
        const txt = btn.dataset.ins || '';
        const start = ed.selectionStart;
        ed.value = ed.value.slice(0, start) + txt + ed.value.slice(ed.selectionEnd);
        sqlText = ed.value;
        ed.focus();
      };
    });

    body.querySelectorAll<HTMLButtonElement>('[data-sample]').forEach((btn) => {
      btn.onclick = () => {
        const sm = samples[Number(btn.dataset.sample)];
        if (!sm) return;
        sqlText = sm.sql;
        ed.value = sm.sql;
        void executeSql();
      };
    });

    body.querySelectorAll<HTMLButtonElement>('[data-hist]').forEach((btn) => {
      btn.onclick = () => {
        sqlText = sqlHistory[Number(btn.dataset.hist)] || sqlText;
        ed.value = sqlText;
      };
    });

    const pushBtn = body.querySelector('#dspSqlPushBtn') as HTMLButtonElement;
    pushBtn.onclick = () => {
      if (!sqlResult || !sqlResult.columns.length) return;
      pushUndo();
      const ns: Sheet = {
        id: `sheet_q_${Date.now()}`,
        name: `Query_${sheets.length + 1}`,
        headers: [...sqlResult.columns],
        rows: sqlResult.rows.map((r) => [...r]),
      };
      sheets.push(ns);
      activeSheetId = ns.id;
      tab = 'grid';
      suggestDefaults();
      scheduleSave();
      render();
      toast(`Created sheet "${ns.name}" with ${ns.rows.length} row(s)`);
    };

    const csvBtn = body.querySelector('#dspSqlCsvBtn') as HTMLButtonElement;
    csvBtn.onclick = () => {
      if (!sqlResult || !sqlResult.columns.length) return;
      const tmp: Sheet = { id: 'tmp', name: 'query_result', headers: sqlResult.columns, rows: sqlResult.rows };
      downloadBlob(new Blob([formatTextExport(tmp, 'csv', false)], { type: 'text/csv;charset=utf-8' }), 'sql-result.csv');
      toast('Exported sql-result.csv');
    };

    (body.querySelector('#dspExportDbBtn') as HTMLButtonElement).onclick = async () => {
      try {
        setStatus('Building SQLite binary database…');
        const bytes = await exportWorkbookAsSqlite(sheets);
        downloadBlob(new Blob([bytes.buffer as ArrayBuffer], { type: 'application/x-sqlite3' }), 'ismartkit-workbook.sqlite');
        toast(`Exported ${sheets.length} table(s) to ismartkit-workbook.sqlite`);
      } catch (err) {
        toast(`SQLite export failed: ${err instanceof Error ? err.message : String(err)}`);
      }
    };
  };

  const renderPivot = () => {
    const body = box.querySelector('#dspBody')!;
    const s = getActive();
    const res = buildPivot(s, pivRow, pivCol, pivVal, pivAgg);
    const colOpts = s.headers.map((h, i) => `<option value="${i}">${esc(h)}</option>`).join('');
    const heatBg = (v: number): string => {
      if (!pivHeatmap || res.maxCell <= res.minCell) return '';
      const frac = Math.max(0, Math.min(1, (v - res.minCell) / (res.maxCell - res.minCell)));
      return `background: rgba(37, 99, 235, ${(frac * 0.42).toFixed(2)});`;
    };

    const showRowTotals = pivCol >= 0;
    const colHdrs = pivCol >= 0
      ? res.colKeys.map((ck) => `<th>${esc(ck)}</th>`).join('')
      : `<th>${esc(`${pivAgg.toUpperCase()}(${s.headers[pivVal] || 'Value'})`)}</th>`;
    const thead = `<tr><th>${esc(s.headers[pivRow] || 'Row')}</th>${colHdrs}${showRowTotals ? '<th>Total</th>' : ''}</tr>`;
    const tbody = res.rowKeys
      .map(
        (rk, ri) =>
          `<tr><td>${esc(rk)}</td>${res.matrix[ri].map((v) => `<td style="${heatBg(v)}">${v.toLocaleString()}</td>`).join('')}${showRowTotals ? `<td><strong>${res.rowTotals[ri].toLocaleString()}</strong></td>` : ''}</tr>`,
      )
      .join('') +
      `<tr style="font-weight:800;background:var(--surface)"><td>Grand Total</td>${res.colTotals.map((t) => `<td>${t.toLocaleString()}</td>`).join('')}${showRowTotals ? `<td>${res.grandTotal.toLocaleString()}</td>` : ''}</tr>`;

    body.innerHTML = `
      <div class="dsp-pane">
        <div class="dsp-card">
          <div class="dsp-group">
            <label class="small muted">Rows <select class="select" id="pivRow" style="width:auto">${colOpts}</select></label>
            <label class="small muted">Columns <select class="select" id="pivCol" style="width:auto"><option value="-1">(None)</option>${colOpts}</select></label>
            <label class="small muted">Values <select class="select" id="pivVal" style="width:auto">${colOpts}</select></label>
            <label class="small muted">Agg
              <select class="select" id="pivAgg" style="width:auto">
                ${(['sum', 'avg', 'count', 'min', 'max', 'median', 'distinct'] as PivotAgg[]).map((a) => `<option value="${a}"${pivAgg === a ? ' selected' : ''}>${a.toUpperCase()}</option>`).join('')}
              </select>
            </label>
            <label class="small" style="display:flex;align-items:center;gap:4px"><input type="checkbox" id="pivHeat"${pivHeatmap ? ' checked' : ''}/> Heatmap</label>
            <button type="button" class="wb-btn" id="pivPushBtn">+ Push to Sheet</button>
            <button type="button" class="wb-btn" id="pivCsvBtn">↓ CSV</button>
          </div>
        </div>
        <div class="dsp-card" style="overflow:auto">
          <table class="dsp-pivot-table"><thead>${thead}</thead><tbody>${tbody}</tbody></table>
        </div>
      </div>`;

    (body.querySelector('#pivRow') as HTMLSelectElement).value = String(pivRow);
    (body.querySelector('#pivCol') as HTMLSelectElement).value = String(pivCol);
    (body.querySelector('#pivVal') as HTMLSelectElement).value = String(pivVal);
    (body.querySelector('#pivRow') as HTMLSelectElement).onchange = (e) => { pivRow = Number((e.target as HTMLSelectElement).value); renderPivot(); };
    (body.querySelector('#pivCol') as HTMLSelectElement).onchange = (e) => { pivCol = Number((e.target as HTMLSelectElement).value); renderPivot(); };
    (body.querySelector('#pivVal') as HTMLSelectElement).onchange = (e) => { pivVal = Number((e.target as HTMLSelectElement).value); renderPivot(); };
    (body.querySelector('#pivAgg') as HTMLSelectElement).onchange = (e) => { pivAgg = (e.target as HTMLSelectElement).value as PivotAgg; renderPivot(); };
    (body.querySelector('#pivHeat') as HTMLInputElement).onchange = (e) => { pivHeatmap = (e.target as HTMLInputElement).checked; renderPivot(); };

    const asSheet = (): Sheet => ({
      id: `sheet_piv_${Date.now()}`,
      name: `Pivot_${s.name}`,
      headers: [s.headers[pivRow] || 'Row', ...res.colKeys, 'Total'],
      rows: res.rowKeys.map((rk, ri) => [rk, ...res.matrix[ri].map(String), String(res.rowTotals[ri])]),
    });

    (body.querySelector('#pivPushBtn') as HTMLButtonElement).onclick = () => {
      pushUndo();
      const ns = asSheet();
      sheets.push(ns);
      activeSheetId = ns.id;
      tab = 'grid';
      scheduleSave();
      render();
      toast(`Created pivot sheet "${ns.name}"`);
    };
    (body.querySelector('#pivCsvBtn') as HTMLButtonElement).onclick = () => {
      downloadBlob(new Blob([formatTextExport(asSheet(), 'csv', false)], { type: 'text/csv;charset=utf-8' }), `pivot-${s.name}.csv`);
      toast('Exported pivot CSV');
    };
  };

  const renderCharts = () => {
    const body = box.querySelector('#dspBody')!;
    const s = getActive();
    const colOpts = s.headers.map((h, i) => `<option value="${i}">${esc(h)}</option>`).join('');
    const svg = renderChartSvg(s, chartCfg);
    const kinds: Array<[ChartKind, string]> = [
      ['bar', 'Bar'],
      ['hbar', 'H-Bar'],
      ['line', 'Line'],
      ['area', 'Area'],
      ['donut', 'Donut'],
      ['scatter', 'Scatter'],
      ['histogram', 'Histogram'],
    ];
    body.innerHTML = `
      <div class="dsp-pane">
        <div class="dsp-card">
          <div class="dsp-group">
            ${kinds.map(([k, l]) => `<button type="button" class="dsp-chip" data-ck="${k}" style="${chartCfg.kind === k ? 'background:#2563eb;color:#fff;border-color:#2563eb' : ''}">${l}</button>`).join('')}
          </div>
          <div class="dsp-group">
            <label class="small muted">X / Group <select class="select" id="chX" style="width:auto">${colOpts}</select></label>
            <label class="small muted">Y / Metric <select class="select" id="chY" style="width:auto">${colOpts}</select></label>
            <label class="small muted">Agg
              <select class="select" id="chAgg" style="width:auto">
                <option value="sum"${chartCfg.agg === 'sum' ? ' selected' : ''}>SUM</option>
                <option value="avg"${chartCfg.agg === 'avg' ? ' selected' : ''}>AVG</option>
                <option value="count"${chartCfg.agg === 'count' ? ' selected' : ''}>COUNT</option>
              </select>
            </label>
            <label class="small muted">Palette
              <select class="select" id="chPal" style="width:auto">
                ${(['cobalt', 'emerald', 'sunset', 'slate'] as ChartPalette[]).map((p) => `<option value="${p}"${chartCfg.palette === p ? ' selected' : ''}>${p}</option>`).join('')}
              </select>
            </label>
            <label class="small muted">Top <input type="number" min="2" max="50" id="chLim" class="input" value="${chartCfg.limit}" style="width:62px;padding:3px 6px" /></label>
            <label class="small" style="display:flex;align-items:center;gap:4px"><input type="checkbox" id="chSort"${chartCfg.sortDesc ? ' checked' : ''}/> Sort ↓</label>
            <button type="button" class="wb-btn" id="chSvgBtn">↓ SVG</button>
            <button type="button" class="btn btn-sm btn-dark" id="chPngBtn">↓ PNG (2×)</button>
          </div>
        </div>
        <div class="dsp-chart-stage" id="chStage">${svg}</div>
      </div>`;

    (body.querySelector('#chX') as HTMLSelectElement).value = String(chartCfg.xCol);
    (body.querySelector('#chY') as HTMLSelectElement).value = String(chartCfg.yCol);
    body.querySelectorAll<HTMLButtonElement>('[data-ck]').forEach((b) => {
      b.onclick = () => { chartCfg.kind = b.dataset.ck as ChartKind; renderCharts(); };
    });
    (body.querySelector('#chX') as HTMLSelectElement).onchange = (e) => { chartCfg.xCol = Number((e.target as HTMLSelectElement).value); renderCharts(); };
    (body.querySelector('#chY') as HTMLSelectElement).onchange = (e) => { chartCfg.yCol = Number((e.target as HTMLSelectElement).value); renderCharts(); };
    (body.querySelector('#chAgg') as HTMLSelectElement).onchange = (e) => { chartCfg.agg = (e.target as HTMLSelectElement).value as ChartConfig['agg']; renderCharts(); };
    (body.querySelector('#chPal') as HTMLSelectElement).onchange = (e) => { chartCfg.palette = (e.target as HTMLSelectElement).value as ChartPalette; renderCharts(); };
    (body.querySelector('#chLim') as HTMLInputElement).onchange = (e) => { chartCfg.limit = Math.max(2, Math.min(50, Number((e.target as HTMLInputElement).value) || 12)); renderCharts(); };
    (body.querySelector('#chSort') as HTMLInputElement).onchange = (e) => { chartCfg.sortDesc = (e.target as HTMLInputElement).checked; renderCharts(); };
    (body.querySelector('#chSvgBtn') as HTMLButtonElement).onclick = () => {
      downloadBlob(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), `chart-${s.name}-${chartCfg.kind}.svg`);
      toast('Downloaded SVG chart');
    };
    (body.querySelector('#chPngBtn') as HTMLButtonElement).onclick = async () => {
      try {
        const blob = await svgStringToPngBlob(svg, 2);
        downloadBlob(blob, `chart-${s.name}-${chartCfg.kind}.png`);
        toast('Downloaded 2× PNG chart');
      } catch (err) {
        toast(`PNG export failed: ${err instanceof Error ? err.message : String(err)}`);
      }
    };
  };

  const renderProfile = () => {
    const body = box.querySelector('#dspBody')!;
    const s = getActive();
    const { profiles, duplicateRows, completeness } = profileSheet(s);
    const totalOutliers = profiles.reduce((a, p) => a + (p.outlierCount ?? 0), 0);

    const cards = profiles
      .map((p) => {
        const numStats =
          p.numMin !== undefined
            ? `<div class="small mono" style="display:grid;grid-template-columns:1fr 1fr;gap:3px 10px;background:var(--paper);padding:7px 9px;border-radius:6px;border:1px solid var(--edge)">
                <span>Min: <strong>${p.numMin}</strong></span><span>Max: <strong>${p.numMax}</strong></span>
                <span>Mean: <strong>${p.numMean}</strong></span><span>Median: <strong>${p.numMedian}</strong></span>
                <span>StdDev: <strong>${p.numStd}</strong></span><span>IQR: <strong>${p.q1}–${p.q3}</strong></span>
                ${p.outlierCount ? `<span style="color:#d97706;grid-column:span 2">⚠ ${p.outlierCount} outlier(s) (1.5×IQR)</span>` : ''}
              </div>`
            : '';
        const invalidBadge = p.invalidCount ? `<span class="dsp-type-pill" style="background:rgba(220,38,38,0.14);color:#dc2626">${p.invalidCount} invalid</span>` : '';
        const bars = p.topValues
          .map(
            (tv) => `<div class="dsp-bar-row">
              <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${esc(tv.value)}">${esc(tv.value)}</span>
              <div class="dsp-bar-track"><div class="dsp-bar-fill" style="width:${Math.max(4, tv.pct)}%"></div></div>
              <span class="mono muted" style="text-align:right">${tv.count} (${tv.pct}%)</span>
            </div>`,
          )
          .join('');
        return `<div class="dsp-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
            <strong>${esc(p.name)}</strong>
            <div class="dsp-group">
              <span class="dsp-type-pill dsp-type-${p.type}">${p.type}</span>
              ${invalidBadge}
            </div>
          </div>
          <div class="small muted">Nulls: <strong>${p.nullCount}</strong> (${p.nullPct}%) · Unique: <strong>${p.uniqueCount}</strong> · Len: ${p.minLen}–${p.maxLen}</div>
          ${numStats}
          <div style="display:flex;flex-direction:column;gap:4px">${bars || '<span class="small muted">All empty</span>'}</div>
        </div>`;
      })
      .join('');

    body.innerHTML = `
      <div class="dsp-pane">
        <div class="dsp-kpi-grid">
          <div class="dsp-kpi"><div class="dsp-kpi-val">${s.rows.length}</div><div class="dsp-kpi-lbl">Total Rows</div></div>
          <div class="dsp-kpi"><div class="dsp-kpi-val">${s.headers.length}</div><div class="dsp-kpi-lbl">Columns</div></div>
          <div class="dsp-kpi"><div class="dsp-kpi-val">${completeness}%</div><div class="dsp-kpi-lbl">Completeness</div></div>
          <div class="dsp-kpi"><div class="dsp-kpi-val" style="${duplicateRows ? 'color:#d97706' : ''}">${duplicateRows}</div><div class="dsp-kpi-lbl">Duplicate Rows</div></div>
          <div class="dsp-kpi"><div class="dsp-kpi-val" style="${totalOutliers ? 'color:#d97706' : ''}">${totalOutliers}</div><div class="dsp-kpi-lbl">IQR Outliers</div></div>
        </div>
        <div class="dsp-prof-grid">${cards}</div>
      </div>`;
  };

  const renderTransform = () => {
    const body = box.querySelector('#dspBody')!;
    const s = getActive();
    const colOpts = s.headers.map((h, i) => `<option value="${i}">${esc(h)}</option>`).join('');
    const sheetOpts = sheets.map((sh) => `<option value="${esc(sh.id)}">${esc(sh.name)}</option>`).join('');
    const rightDefault = sheets.find((sh) => sh.id !== s.id) || s;

    body.innerHTML = `
      <div class="dsp-pane">
        <div class="dsp-card">
          <strong>Quick Clean &amp; Anonymize (Active Sheet: ${esc(s.name)})</strong>
          <div class="dsp-group">
            <button type="button" class="wb-btn" id="trTrim">Trim Whitespace</button>
            <button type="button" class="wb-btn" id="trDedupe">Remove Duplicates</button>
            <button type="button" class="wb-btn" id="trDropEmpty">Drop Blank Rows</button>
            <button type="button" class="wb-btn" id="trFillDown">Fill Down Blanks</button>
            <button type="button" class="wb-btn" id="trTranspose">Transpose Sheet</button>
            <button type="button" class="wb-btn" id="trMaskPii">🛡 Mask PII (Email/IP/Phone)</button>
            <button type="button" class="wb-btn" id="trUpper">UPPER Active Col</button>
            <button type="button" class="wb-btn" id="trLower">lower Active Col</button>
          </div>
        </div>

        <div class="dsp-two-col">
          <div class="dsp-card">
            <strong>Find &amp; Replace</strong>
            <input class="input" id="trFind" placeholder="Find text or regex…" />
            <input class="input" id="trRep" placeholder="Replace with…" />
            <div class="dsp-group">
              <label class="small" style="display:flex;align-items:center;gap:4px"><input type="checkbox" id="trRegex" /> Regex</label>
              <button type="button" class="btn btn-sm btn-dark" id="trReplaceBtn">Replace All</button>
            </div>
          </div>

          <div class="dsp-card">
            <strong>Split / Merge Columns</strong>
            <div class="dsp-group">
              <select class="select" id="trSplitCol" style="width:auto">${colOpts}</select>
              <input class="input" id="trSplitDelim" value=" " style="width:60px" title="Delimiter" />
              <button type="button" class="wb-btn" id="trSplitBtn">Split Column</button>
            </div>
            <div class="dsp-group">
              <select class="select" id="trM1" style="width:auto">${colOpts}</select>
              <span>+</span>
              <select class="select" id="trM2" style="width:auto">${colOpts}</select>
              <input class="input" id="trMSep" value=" - " style="width:64px" title="Separator" />
              <button type="button" class="wb-btn" id="trMergeBtn">Merge</button>
            </div>
          </div>
        </div>

        <div class="dsp-card">
          <strong>Multi-Sheet Join (Creates New Sheet)</strong>
          <div class="dsp-group">
            <label class="small muted">Left <select class="select" id="jnL" style="width:auto">${sheetOpts}</select></label>
            <label class="small muted">Key <select class="select" id="jnLK" style="width:auto"></select></label>
            <select class="select" id="jnKind" style="width:auto">
              <option value="left">LEFT JOIN</option>
              <option value="inner">INNER JOIN</option>
              <option value="right">RIGHT JOIN</option>
              <option value="full">FULL OUTER JOIN</option>
            </select>
            <label class="small muted">Right <select class="select" id="jnR" style="width:auto">${sheetOpts}</select></label>
            <label class="small muted">Key <select class="select" id="jnRK" style="width:auto"></select></label>
            <button type="button" class="btn btn-sm btn-dark" id="jnRunBtn">Execute Join</button>
          </div>
        </div>
      </div>`;

    const applyMut = (label: string, fn: () => void) => {
      pushUndo();
      fn();
      syncColBounds();
      scheduleSave();
      render();
      toast(label);
    };

    (body.querySelector('#trTrim') as HTMLButtonElement).onclick = () =>
      applyMut('Trimmed whitespace on all cells', () => {
        s.headers = s.headers.map((h) => h.trim());
        s.rows = s.rows.map((r) => r.map((c) => (isFormula(c) ? c : c.trim())));
      });

    (body.querySelector('#trDedupe') as HTMLButtonElement).onclick = () => {
      const before = s.rows.length;
      applyMut('Removed duplicate rows', () => {
        const seen = new Set<string>();
        s.rows = s.rows.filter((r) => {
          const k = JSON.stringify(r);
          if (seen.has(k)) return false;
          seen.add(k);
          return true;
        });
      });
      toast(`Removed ${before - s.rows.length} duplicate row(s)`);
    };

    (body.querySelector('#trDropEmpty') as HTMLButtonElement).onclick = () =>
      applyMut('Dropped empty rows', () => {
        s.rows = s.rows.filter((r) => r.some((c) => String(c ?? '').trim() !== ''));
      });

    (body.querySelector('#trFillDown') as HTMLButtonElement).onclick = () =>
      applyMut('Filled blank cells downward', () => {
        for (let c = 0; c < s.headers.length; c++) {
          let last = '';
          for (let r = 0; r < s.rows.length; r++) {
            const v = (s.rows[r][c] ?? '').trim();
            if (v) last = s.rows[r][c];
            else if (last) s.rows[r][c] = last;
          }
        }
      });

    (body.querySelector('#trTranspose') as HTMLButtonElement).onclick = () =>
      applyMut('Transposed sheet', () => {
        const matrix = [s.headers, ...s.rows];
        const rows = matrix.length;
        const cols = s.headers.length;
        const next: string[][] = [];
        for (let c = 0; c < cols; c++) {
          next.push(Array.from({ length: rows }, (_, r) => matrix[r]?.[c] ?? ''));
        }
        s.headers = next[0] || ['col1'];
        s.rows = next.slice(1);
      });

    (body.querySelector('#trMaskPii') as HTMLButtonElement).onclick = () =>
      applyMut('Masked detected PII (email, IP, phone/card)', () => {
        s.rows = s.rows.map((r) => r.map((c) => (isFormula(c) ? c : maskPiiValue(c))));
      });

    (body.querySelector('#trUpper') as HTMLButtonElement).onclick = () =>
      applyMut(`Uppercased column "${s.headers[selCol]}"`, () => {
        s.rows.forEach((r) => { if (!isFormula(r[selCol] ?? '')) r[selCol] = (r[selCol] ?? '').toUpperCase(); });
      });

    (body.querySelector('#trLower') as HTMLButtonElement).onclick = () =>
      applyMut(`Lowercased column "${s.headers[selCol]}"`, () => {
        s.rows.forEach((r) => { if (!isFormula(r[selCol] ?? '')) r[selCol] = (r[selCol] ?? '').toLowerCase(); });
      });

    (body.querySelector('#trReplaceBtn') as HTMLButtonElement).onclick = () => {
      const find = (body.querySelector('#trFind') as HTMLInputElement).value;
      const rep = (body.querySelector('#trRep') as HTMLInputElement).value;
      const isRx = (body.querySelector('#trRegex') as HTMLInputElement).checked;
      if (!find) return;
      try {
        const re = isRx ? new RegExp(find, 'g') : null;
        let count = 0;
        applyMut('Applied Find & Replace', () => {
          s.rows = s.rows.map((r) =>
            r.map((c) => {
              if (isFormula(c)) return c;
              const next = re ? c.replace(re, rep) : c.split(find).join(rep);
              if (next !== c) count++;
              return next;
            }),
          );
        });
        toast(`Updated ${count} cell(s)`);
      } catch (err) {
        toast(`Invalid regex: ${err instanceof Error ? err.message : String(err)}`);
      }
    };

    (body.querySelector('#trSplitBtn') as HTMLButtonElement).onclick = () => {
      const ci = Number((body.querySelector('#trSplitCol') as HTMLSelectElement).value);
      const delim = (body.querySelector('#trSplitDelim') as HTMLInputElement).value || ' ';
      const base = s.headers[ci];
      applyMut(`Split "${base}" on "${delim}"`, () => {
        s.headers.splice(ci + 1, 0, `${base}_part2`);
        s.rows.forEach((r) => {
          const val = r[ci] ?? '';
          const idx = val.indexOf(delim);
          if (idx >= 0) {
            r[ci] = val.slice(0, idx).trim();
            r.splice(ci + 1, 0, val.slice(idx + delim.length).trim());
          } else {
            r.splice(ci + 1, 0, '');
          }
        });
      });
    };

    (body.querySelector('#trMergeBtn') as HTMLButtonElement).onclick = () => {
      const c1 = Number((body.querySelector('#trM1') as HTMLSelectElement).value);
      const c2 = Number((body.querySelector('#trM2') as HTMLSelectElement).value);
      const sep = (body.querySelector('#trMSep') as HTMLInputElement).value;
      applyMut(`Merged "${s.headers[c1]}" + "${s.headers[c2]}"`, () => {
        s.headers.push(`${s.headers[c1]}_${s.headers[c2]}`);
        s.rows.forEach((r) => r.push(`${r[c1] ?? ''}${sep}${r[c2] ?? ''}`));
      });
    };

    const jnL = body.querySelector('#jnL') as HTMLSelectElement;
    const jnR = body.querySelector('#jnR') as HTMLSelectElement;
    const jnLK = body.querySelector('#jnLK') as HTMLSelectElement;
    const jnRK = body.querySelector('#jnRK') as HTMLSelectElement;
    jnL.value = s.id;
    jnR.value = rightDefault.id;

    const fillKeys = () => {
      const ls = sheets.find((x) => x.id === jnL.value) || s;
      const rs = sheets.find((x) => x.id === jnR.value) || s;
      jnLK.innerHTML = ls.headers.map((h, i) => `<option value="${i}">${esc(h)}</option>`).join('');
      jnRK.innerHTML = rs.headers.map((h, i) => `<option value="${i}">${esc(h)}</option>`).join('');
      const matchL = ls.headers.findIndex((h) => rs.headers.some((rh) => rh.toLowerCase() === h.toLowerCase()));
      if (matchL >= 0) {
        jnLK.value = String(matchL);
        const matchR = rs.headers.findIndex((rh) => rh.toLowerCase() === ls.headers[matchL].toLowerCase());
        if (matchR >= 0) jnRK.value = String(matchR);
      }
    };
    fillKeys();
    jnL.onchange = fillKeys;
    jnR.onchange = fillKeys;

    (body.querySelector('#jnRunBtn') as HTMLButtonElement).onclick = () => {
      const ls = sheets.find((x) => x.id === jnL.value) || s;
      const rs = sheets.find((x) => x.id === jnR.value) || s;
      const kind = (body.querySelector('#jnKind') as HTMLSelectElement).value as JoinKind;
      const joined = performJoin(ls, rs, {
        leftSheetId: ls.id,
        rightSheetId: rs.id,
        leftKey: Number(jnLK.value),
        rightKey: Number(jnRK.value),
        kind,
        caseInsensitive: true,
        outputName: `${ls.name}_${kind}_${rs.name}`,
      });
      pushUndo();
      sheets.push(joined);
      activeSheetId = joined.id;
      tab = 'grid';
      suggestDefaults();
      scheduleSave();
      render();
      toast(`Joined into "${joined.name}" (${joined.rows.length} rows)`);
    };
  };

  const renderExport = () => {
    const body = box.querySelector('#dspBody')!;
    const s = getActive();
    const formats: Array<[TextExportFormat, string, string]> = [
      ['csv', 'CSV', 'text/csv;charset=utf-8'],
      ['tsv', 'TSV', 'text/tab-separated-values;charset=utf-8'],
      ['json', 'JSON Array', 'application/json;charset=utf-8'],
      ['json-keyed', 'JSON Keyed', 'application/json;charset=utf-8'],
      ['ndjson', 'NDJSON', 'application/x-ndjson;charset=utf-8'],
      ['sql-insert', 'SQL INSERT', 'text/sql;charset=utf-8'],
      ['markdown', 'Markdown', 'text/markdown;charset=utf-8'],
      ['html', 'HTML Table', 'text/html;charset=utf-8'],
      ['xml', 'XML', 'application/xml;charset=utf-8'],
      ['yaml', 'YAML', 'text/yaml;charset=utf-8'],
      ['latex', 'LaTeX', 'text/plain;charset=utf-8'],
    ];
    const preview = formatTextExport(s, expFmt, expEval);
    const meta = formats.find((f) => f[0] === expFmt)!;

    body.innerHTML = `
      <div class="dsp-pane">
        <div class="dsp-two-col">
          <div class="dsp-card">
            <strong>Excel Workbook (.xlsx via ExcelJS)</strong>
            <div class="dsp-group">
              <label class="small"><input type="checkbox" id="xlAll"${xlAllSheets ? ' checked' : ''}/> All ${sheets.length} sheet(s)</label>
              <label class="small"><input type="checkbox" id="xlFrz"${xlFreeze ? ' checked' : ''}/> Freeze header</label>
              <label class="small"><input type="checkbox" id="xlFlt"${xlFilter ? ' checked' : ''}/> Auto-filter</label>
              <label class="small"><input type="checkbox" id="xlFrm"${xlFormulas ? ' checked' : ''}/> Live Excel formulas</label>
              <label class="small"><input type="checkbox" id="xlSty"${xlStyle ? ' checked' : ''}/> Styled theme</label>
            </div>
            <button type="button" class="btn btn-sm btn-dark" id="expXlsxBtn">↓ Download Styled .xlsx</button>
          </div>

          <div class="dsp-card">
            <strong>SQLite 3 Database (.sqlite via sql.js WASM)</strong>
            <p class="small muted" style="margin:0">Packs all ${sheets.length} sheet(s) as typed relational tables (<code>INTEGER</code>, <code>REAL</code>, <code>TEXT</code>) ready for DB Browser, Python <code>sqlite3</code>, or re-import here.</p>
            <button type="button" class="btn btn-sm btn-dark" id="expSqlBtn">↓ Download .sqlite Database</button>
          </div>
        </div>

        <div class="dsp-card">
          <div class="dsp-group" style="justify-content:space-between">
            <div class="dsp-group">
              ${formats.map(([id, lbl]) => `<button type="button" class="dsp-chip" data-ef="${id}" style="${expFmt === id ? 'background:#2563eb;color:#fff;border-color:#2563eb' : ''}">${lbl}</button>`).join('')}
            </div>
            <div class="dsp-group">
              <label class="small"><input type="checkbox" id="expEval"${expEval ? ' checked' : ''}/> Evaluate formulas</label>
              <button type="button" class="wb-btn" id="expCopyBtn">Copy</button>
              <button type="button" class="btn btn-sm btn-dark" id="expDlBtn">↓ Download ${meta[1]}</button>
            </div>
          </div>
          <textarea class="dsp-code-out" id="expOut" readonly>${esc(preview)}</textarea>
        </div>
      </div>`;

    (body.querySelector('#xlAll') as HTMLInputElement).onchange = (e) => { xlAllSheets = (e.target as HTMLInputElement).checked; };
    (body.querySelector('#xlFrz') as HTMLInputElement).onchange = (e) => { xlFreeze = (e.target as HTMLInputElement).checked; };
    (body.querySelector('#xlFlt') as HTMLInputElement).onchange = (e) => { xlFilter = (e.target as HTMLInputElement).checked; };
    (body.querySelector('#xlFrm') as HTMLInputElement).onchange = (e) => { xlFormulas = (e.target as HTMLInputElement).checked; };
    (body.querySelector('#xlSty') as HTMLInputElement).onchange = (e) => { xlStyle = (e.target as HTMLInputElement).checked; };

    (body.querySelector('#expXlsxBtn') as HTMLButtonElement).onclick = async () => {
      try {
        setStatus('Generating styled .xlsx workbook…');
        const target = xlAllSheets ? sheets : [s];
        const bytes = await exportXlsxBytes({
          sheets: target,
          freezeHeader: xlFreeze,
          autoFilter: xlFilter,
          preserveFormulas: xlFormulas,
          styleHeader: xlStyle,
        });
        downloadBlob(
          new Blob([bytes.buffer as ArrayBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
          xlAllSheets ? 'ismartkit-workbook.xlsx' : `${s.name}.xlsx`,
        );
        toast(`Exported ${target.length} sheet(s) to .xlsx`);
      } catch (err) {
        toast(`XLSX export failed: ${err instanceof Error ? err.message : String(err)}`);
      }
    };

    (body.querySelector('#expSqlBtn') as HTMLButtonElement).onclick = async () => {
      try {
        const bytes = await exportWorkbookAsSqlite(sheets);
        downloadBlob(new Blob([bytes.buffer as ArrayBuffer], { type: 'application/x-sqlite3' }), 'ismartkit-workbook.sqlite');
        toast(`Exported ${sheets.length} table(s) to .sqlite`);
      } catch (err) {
        toast(`SQLite export failed: ${err instanceof Error ? err.message : String(err)}`);
      }
    };

    body.querySelectorAll<HTMLButtonElement>('[data-ef]').forEach((b) => {
      b.onclick = () => { expFmt = b.dataset.ef as TextExportFormat; renderExport(); };
    });
    (body.querySelector('#expEval') as HTMLInputElement).onchange = (e) => { expEval = (e.target as HTMLInputElement).checked; renderExport(); };
    (body.querySelector('#expCopyBtn') as HTMLButtonElement).onclick = async () => {
      try {
        await navigator.clipboard.writeText(preview);
        toast(`Copied ${meta[1]} to clipboard`);
      } catch {
        toast('Clipboard permission unavailable');
      }
    };
    (body.querySelector('#expDlBtn') as HTMLButtonElement).onclick = () => {
      const extMap: Record<TextExportFormat, string> = {
        csv: 'csv', tsv: 'tsv', json: 'json', 'json-keyed': 'json',
        ndjson: 'ndjson', 'sql-insert': 'sql', markdown: 'md',
        html: 'html', xml: 'xml', yaml: 'yaml', latex: 'tex',
      };
      downloadBlob(new Blob([preview], { type: meta[2] }), `${s.name}.${extMap[expFmt]}`);
      toast(`Downloaded ${s.name}.${extMap[expFmt]}`);
    };
  };

  const render = () => {
    renderTabs();
    renderFxBar();
    if (tab === 'grid') renderGrid();
    else if (tab === 'sql') renderSql();
    else if (tab === 'pivot') renderPivot();
    else if (tab === 'charts') renderCharts();
    else if (tab === 'profile') renderProfile();
    else if (tab === 'transform') renderTransform();
    else if (tab === 'export') renderExport();
    renderSheetBar();
  };

  // Mount shell immediately with sample data, then restore IndexedDB draft if saved
  renderShell();
  suggestDefaults();
  render();

  void loadWorkbook().then((saved) => {
    if (!saved || !saved.sheets?.length) return;
    if (!box.querySelector('#dspRoot')) return; // unmounted
    sheets = saved.sheets;
    activeSheetId = saved.sheets.some((s) => s.id === saved.activeSheetId) ? saved.activeSheetId : saved.sheets[0].id;
    sqlHistory = Array.isArray(saved.sqlHistory) ? saved.sqlHistory : [];
    syncColBounds();
    render();
    setStatus(`Restored saved workbook (${sheets.length} sheet(s)) from IndexedDB`);
  });
}
