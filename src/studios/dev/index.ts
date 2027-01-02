import type { ToolContext } from '../../types/globals';
import {
  b64ToUtf8,
  decodeJwt,
  digestAll,
  encodingMatrix,
  genNanoId,
  genUlid,
  genUuidV4,
  genUuidV7,
  nextCronRuns,
  signJwt,
  utf8ToB64,
  utf8ToB64Url,
  verifyJwt,
} from './cryptoDev';
import './dev.css';
import {
  FORMAT_SAMPLES,
  formatCode,
  jsonToGoStruct,
  jsonToSqlCreate,
  jsonToTypeScript,
  jsonToYaml,
  minifyCode,
  sortJsonKeysDeep,
  yamlToJson,
  type FormatLang,
  type FormatOptions,
} from './formatter';
import {
  inferJsonSchema,
  runDiff,
  validateJsonWithSchema,
  type DiffMode,
} from './schemaDiff';

type TabId = 'format' | 'diff' | 'schema' | 'pipeline' | 'regex' | 'jwt' | 'encode';

function downloadText(text: string, filename: string, mime = 'text/plain;charset=utf-8'): void {
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1200);
}

const REGEX_PRESETS: Array<[string, string, string]> = [
  ['Email', '([a-z0-9._%+-]+)@([a-z0-9.-]+\\.[a-z]{2,})', 'gi'],
  ['URL', 'https?:\\/\\/[^\\s"\'<>]+', 'gi'],
  ['IPv4', '\\b(?:(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)\\.){3}(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)\\b', 'g'],
  ['UUID', '\\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\b', 'gi'],
  ['ISO Date', '\\b\\d{4}-\\d{2}-\\d{2}\\b', 'g'],
  ['SemVer', '\\b\\d+\\.\\d+\\.\\d+(?:-[0-9A-Za-z.-]+)?\\b', 'g'],
  ['Hex Color', '#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\\b', 'g'],
  ['GSTIN (IN)', '\\b[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]\\b', 'g'],
];

const PIPELINE_OPS: Record<string, [string, (s: string) => string]> = {
  trim: ['Trim', (s) => s.trim()],
  'json-pretty': ['JSON Pretty', (s) => JSON.stringify(JSON.parse(s), null, 2)],
  'json-min': ['JSON Minify', (s) => JSON.stringify(JSON.parse(s))],
  'json-sort': ['JSON Sort Keys', (s) => JSON.stringify(sortJsonKeysDeep(JSON.parse(s)), null, 2)],
  'json-esc': ['JSON Stringify', (s) => JSON.stringify(s)],
  'json-unesc': ['JSON Unescape', (s) => String(JSON.parse(s))],
  'b64-enc': ['Base64 Enc', utf8ToB64],
  'b64-dec': ['Base64 Dec', b64ToUtf8],
  'b64url-enc': ['Base64URL Enc', utf8ToB64Url],
  'url-enc': ['URL Enc', (s) => encodeURIComponent(s)],
  'url-dec': ['URL Dec', (s) => decodeURIComponent(s)],
  'html-enc': ['HTML Esc', (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')],
  upper: ['UPPER', (s) => s.toUpperCase()],
  lower: ['lower', (s) => s.toLowerCase()],
  snake: ['snake_case', (s) => s.trim().replace(/([a-z0-9])([A-Z])/g, '$1_$2').replace(/[\s-]+/g, '_').toLowerCase()],
  kebab: ['kebab-case', (s) => s.trim().replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/[\s_]+/g, '-').toLowerCase()],
  'sort-lines': ['Sort Lines', (s) => s.split(/\r?\n/).sort().join('\n')],
  'dedupe-lines': ['Dedupe Lines', (s) => [...new Set(s.split(/\r?\n/))].join('\n')],
  'rev-lines': ['Reverse Lines', (s) => s.split(/\r?\n/).reverse().join('\n')],
  'strip-blank': ['Strip Blanks', (s) => s.split(/\r?\n/).filter((l) => l.trim() !== '').join('\n')],
};

export function mountDevStudioPro(box: HTMLElement, ctx: ToolContext): void {
  const esc = ctx.esc || ((s: unknown) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'));

  let tab: TabId = 'format';
  let statusMsg = 'Ready · Prettier v3.10, AJV 8, diff v10 & WebCrypto JWT load on demand';

  // Formatter state
  let fmtLang: FormatLang = 'json';
  let fmtIn = FORMAT_SAMPLES.json;
  let fmtOut = '';
  let fmtOpts: FormatOptions = {
    tabWidth: 2,
    singleQuote: true,
    semi: true,
    printWidth: 80,
    trailingComma: 'es5',
  };

  // Diff state
  let diffLeft = `{\n  "name": "iSmartUtilityKit",\n  "version": "4.1.0",\n  "offlineOnly": true,\n  "studios": ["photo", "pdf"]\n}`;
  let diffRight = `{\n  "name": "iSmartUtilityKit Pro",\n  "version": "5.0.0",\n  "offlineOnly": false,\n  "studios": ["photo", "pdf", "data", "dev"]\n}`;
  let diffMode: DiffMode = 'json';

  // Schema state
  let schemaData = `{\n  "id": "usr_101",\n  "email": "asha@acme.test",\n  "age": 29,\n  "roles": ["admin", "builder"]\n}`;
  let schemaDef = `{\n  "$schema": "https://json-schema.org/draft/2020-12/schema",\n  "type": "object",\n  "required": ["id", "email", "age"],\n  "properties": {\n    "id": { "type": "string", "minLength": 3 },\n    "email": { "type": "string", "pattern": "^[^\\\\s@]+@[^\\\\s@]+\\\\.[^\\\\s@]+$" },\n    "age": { "type": "integer", "minimum": 18 },\n    "roles": { "type": "array", "items": { "type": "string" } }\n  }\n}`;

  // Pipeline state
  let pipeInput = `{"z":3,"user":{"name":"Asha","role":"admin"},"a":true}`;
  let pipeSteps = ['trim', 'json-sort'];

  // Regex state
  let rxPat = REGEX_PRESETS[0][1];
  let rxFlg = REGEX_PRESETS[0][2];
  let rxRep = '';
  let rxText = `Contact admin@acme.in or support@example.org for billing.\nBackup: dev-team@ismart.local · UUID 550e8400-e29b-41d4-a716-446655440000 · Date 2027-01-02`;

  // JWT & Crypto state
  let jwtToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c3JfMTAxIiwibmFtZSI6IkFzaGEgUmFvIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzAwMDAwMDAwLCJleHAiOjE5MDAwMDAwMDB9.invalid_demo_sig_click_sign';
  let jwtSecret = 'dev-super-secret-key';
  let jwtAlg: 'HS256' | 'HS384' | 'HS512' = 'HS256';
  let hashIn = 'hello world';
  let hashSecret = 'my-hmac-key';

  // Encode / IDs / Cron
  let encIn = 'iSmartUtilityKit Pro v5 — नमस्ते!';
  let cronExpr = '0 9 * * 1-5';

  const setStatus = (msg: string) => {
    statusMsg = msg;
    const el = box.querySelector('#dvpStatus');
    if (el) el.textContent = msg;
  };
  const toast = (msg: string) => {
    ctx.toast?.(msg);
    setStatus(msg);
  };
  const copy = async (txt: string, label: string) => {
    try {
      await navigator.clipboard.writeText(txt);
      toast(`Copied ${label}`);
    } catch {
      toast('Clipboard unavailable');
    }
  };

  box.innerHTML = `
    <div class="dvp-shell" id="dvpRoot">
      <div class="dvp-topbar">
        <div class="dvp-group">
          <span class="dvp-v5-badge">DEV v5</span>
          <strong style="font-size:13px">Developer Workbench Pro</strong>
          <span class="small muted">Prettier v3 · AJV 8 · diff v10 · WebCrypto JWT · UUIDv7/ULID/Cron</span>
        </div>
      </div>
      <div class="dvp-tabs" id="dvpTabs"></div>
      <div class="dvp-body" id="dvpBody"></div>
      <div class="dvp-statusbar">
        <span id="dvpStatus">${esc(statusMsg)}</span>
        <span>100% client-side · zero telemetry</span>
      </div>
    </div>`;

  const renderTabs = () => {
    const defs: Array<[TabId, string]> = [
      ['format', '⚡ Prettier & Codegen'],
      ['diff', '⇶ Diff & Patch'],
      ['schema', '✓ JSON Schema (AJV)'],
      ['pipeline', '⛓ Pipeline (20 Ops)'],
      ['regex', '.* Regex Lab'],
      ['jwt', '🔑 JWT & Hash/HMAC'],
      ['encode', '⇆ Encode / IDs / Cron'],
    ];
    const el = box.querySelector('#dvpTabs')!;
    el.innerHTML = defs.map(([id, l]) => `<button type="button" class="dvp-tab${tab === id ? ' active' : ''}" data-t="${id}">${l}</button>`).join('');
    el.querySelectorAll<HTMLButtonElement>('[data-t]').forEach((b) => {
      b.onclick = () => { tab = b.dataset.t as TabId; render(); };
    });
  };

  const renderFormat = () => {
    const body = box.querySelector('#dvpBody')!;
    const langs: Array<[FormatLang, string]> = [
      ['json', 'JSON'], ['javascript', 'JavaScript'], ['typescript', 'TypeScript'],
      ['html', 'HTML'], ['css', 'CSS'], ['scss', 'SCSS'], ['yaml', 'YAML'],
      ['markdown', 'Markdown'], ['sql', 'SQL'],
    ];
    body.innerHTML = `
      <div class="dvp-card" style="flex:0 0 auto">
        <div class="dvp-group" style="justify-content:space-between">
          <div class="dvp-group">
            <select class="select" id="dvFmtLang" style="width:auto">
              ${langs.map(([id, l]) => `<option value="${id}"${fmtLang === id ? ' selected' : ''}>${l}</option>`).join('')}
            </select>
            <select class="select" id="dvFmtTab" style="width:auto">
              <option value="2"${fmtOpts.tabWidth === 2 ? ' selected' : ''}>2 spaces</option>
              <option value="4"${fmtOpts.tabWidth === 4 ? ' selected' : ''}>4 spaces</option>
            </select>
            <label class="small"><input type="checkbox" id="dvFmtSq"${fmtOpts.singleQuote ? ' checked' : ''}/> Single quotes</label>
            <label class="small"><input type="checkbox" id="dvFmtSemi"${fmtOpts.semi ? ' checked' : ''}/> Semicolons</label>
            <button type="button" class="btn btn-sm btn-dark" id="dvFmtRun">✨ Format (Prettier)</button>
            <button type="button" class="wb-btn" id="dvFmtMin">Minify</button>
          </div>
          <div class="dvp-group">
            <button type="button" class="dvp-chip" id="dvJsonSort">Sort Keys</button>
            <button type="button" class="dvp-chip" id="dvToYaml">JSON → YAML</button>
            <button type="button" class="dvp-chip" id="dvToJson">YAML → JSON</button>
            <button type="button" class="dvp-chip" id="dvToTs">→ TS Interface</button>
            <button type="button" class="dvp-chip" id="dvToGo">→ Go Struct</button>
            <button type="button" class="dvp-chip" id="dvToSql">→ SQL Table</button>
          </div>
        </div>
      </div>
      <div class="dvp-split">
        <div class="dvp-card">
          <div class="dvp-group" style="justify-content:space-between">
            <strong class="small">INPUT (${fmtLang.toUpperCase()})</strong>
            <button type="button" class="dvp-chip" id="dvLoadSample">Load Sample</button>
          </div>
          <textarea class="dvp-code" id="dvFmtIn" spellcheck="false">${esc(fmtIn)}</textarea>
        </div>
        <div class="dvp-card">
          <div class="dvp-group" style="justify-content:space-between">
            <strong class="small">OUTPUT</strong>
            <div class="dvp-group">
              <button type="button" class="dvp-chip" id="dvFmtCopy">Copy</button>
              <button type="button" class="dvp-chip" id="dvFmtDl">↓ Download</button>
            </div>
          </div>
          <textarea class="dvp-code" id="dvFmtOut" readonly spellcheck="false">${esc(fmtOut)}</textarea>
        </div>
      </div>`;

    const inEl = body.querySelector('#dvFmtIn') as HTMLTextAreaElement;
    const outEl = body.querySelector('#dvFmtOut') as HTMLTextAreaElement;
    inEl.oninput = () => { fmtIn = inEl.value; };
    const setOut = (txt: string, msg: string) => { fmtOut = txt; outEl.value = txt; setStatus(msg); };
    const runWrap = async (fn: () => Promise<string> | string, okMsg: string) => {
      try { setOut(await fn(), okMsg); }
      catch (err) { setStatus(`Error: ${err instanceof Error ? err.message : String(err)}`); toast(`Error: ${err instanceof Error ? err.message : String(err)}`); }
    };

    (body.querySelector('#dvFmtLang') as HTMLSelectElement).onchange = (e) => {
      fmtLang = (e.target as HTMLSelectElement).value as FormatLang;
      renderFormat();
    };
    (body.querySelector('#dvFmtTab') as HTMLSelectElement).onchange = (e) => { fmtOpts.tabWidth = Number((e.target as HTMLSelectElement).value) as 2 | 4; };
    (body.querySelector('#dvFmtSq') as HTMLInputElement).onchange = (e) => { fmtOpts.singleQuote = (e.target as HTMLInputElement).checked; };
    (body.querySelector('#dvFmtSemi') as HTMLInputElement).onchange = (e) => { fmtOpts.semi = (e.target as HTMLInputElement).checked; };
    (body.querySelector('#dvLoadSample') as HTMLButtonElement).onclick = () => { fmtIn = FORMAT_SAMPLES[fmtLang]; inEl.value = fmtIn; setStatus(`Loaded ${fmtLang} sample`); };
    (body.querySelector('#dvFmtRun') as HTMLButtonElement).onclick = () => { void runWrap(() => formatCode(inEl.value, fmtLang, fmtOpts), `Formatted ${fmtLang} with Prettier`); };
    (body.querySelector('#dvFmtMin') as HTMLButtonElement).onclick = () => { void runWrap(() => minifyCode(inEl.value, fmtLang), `Minified ${fmtLang}`); };
    (body.querySelector('#dvJsonSort') as HTMLButtonElement).onclick = () => { void runWrap(() => JSON.stringify(sortJsonKeysDeep(JSON.parse(inEl.value)), null, fmtOpts.tabWidth), 'Sorted JSON keys recursively'); };
    (body.querySelector('#dvToYaml') as HTMLButtonElement).onclick = () => { void runWrap(() => jsonToYaml(inEl.value), 'Converted JSON → YAML'); };
    (body.querySelector('#dvToJson') as HTMLButtonElement).onclick = () => { void runWrap(() => yamlToJson(inEl.value, fmtOpts.tabWidth), 'Converted YAML → JSON'); };
    (body.querySelector('#dvToTs') as HTMLButtonElement).onclick = () => { void runWrap(() => jsonToTypeScript(inEl.value), 'Generated TypeScript interfaces'); };
    (body.querySelector('#dvToGo') as HTMLButtonElement).onclick = () => { void runWrap(() => jsonToGoStruct(inEl.value), 'Generated Go structs'); };
    (body.querySelector('#dvToSql') as HTMLButtonElement).onclick = () => { void runWrap(() => jsonToSqlCreate(inEl.value), 'Generated SQL CREATE TABLE'); };
    (body.querySelector('#dvFmtCopy') as HTMLButtonElement).onclick = () => { void copy(outEl.value, 'output'); };
    (body.querySelector('#dvFmtDl') as HTMLButtonElement).onclick = () => { downloadText(outEl.value, `formatted.${fmtLang === 'javascript' ? 'js' : fmtLang === 'typescript' ? 'ts' : fmtLang}`); };
  };

  const renderDiff = () => {
    const body = box.querySelector('#dvpBody')!;
    body.innerHTML = `
      <div class="dvp-card" style="flex:0 0 auto">
        <div class="dvp-group" style="justify-content:space-between">
          <div class="dvp-group">
            ${(['json', 'lines', 'words'] as DiffMode[]).map((m) => `<button type="button" class="dvp-chip${diffMode === m ? ' active' : ''}" data-dm="${m}">${m === 'json' ? 'JSON Semantic' : m === 'lines' ? 'Line Diff' : 'Word Diff'}</button>`).join('')}
            <button type="button" class="btn btn-sm btn-dark" id="dvDiffRun">⇶ Compute Diff</button>
            <button type="button" class="wb-btn" id="dvDiffPatch">↓ .patch File</button>
          </div>
          <span class="small mono" id="dvDiffStat"></span>
        </div>
      </div>
      <div class="dvp-split" style="flex:0 0 210px;min-height:170px">
        <div class="dvp-card"><strong class="small">BEFORE / LEFT</strong><textarea class="dvp-code" id="dvDiffL" style="min-height:125px" spellcheck="false">${esc(diffLeft)}</textarea></div>
        <div class="dvp-card"><strong class="small">AFTER / RIGHT</strong><textarea class="dvp-code" id="dvDiffR" style="min-height:125px" spellcheck="false">${esc(diffRight)}</textarea></div>
      </div>
      <div class="dvp-card" style="flex:1;min-height:160px">
        <div class="dvp-group" style="justify-content:space-between">
          <strong class="small">DIFF OUTPUT</strong>
          <span class="small muted" id="dvSemNote"></span>
        </div>
        <div class="dvp-diff-view" id="dvDiffView">Click "Compute Diff" to compare.</div>
      </div>`;

    let lastPatch = '';
    const lEl = body.querySelector('#dvDiffL') as HTMLTextAreaElement;
    const rEl = body.querySelector('#dvDiffR') as HTMLTextAreaElement;
    lEl.oninput = () => { diffLeft = lEl.value; };
    rEl.oninput = () => { diffRight = rEl.value; };

    const exec = async () => {
      try {
        const res = await runDiff(lEl.value, rEl.value, diffMode);
        lastPatch = res.patch;
        const stat = body.querySelector('#dvDiffStat')!;
        stat.innerHTML = `<span style="color:#059669">+${res.addedCount}</span> / <span style="color:#dc2626">-${res.removedCount}</span>`;
        const view = body.querySelector('#dvDiffView')!;
        view.innerHTML = res.parts
          .map((p) => {
            const safe = esc(p.value);
            if (p.added) return `<span class="dvp-diff-add">${safe}</span>`;
            if (p.removed) return `<span class="dvp-diff-del">${safe}</span>`;
            return safe;
          })
          .join('');
        const sem = body.querySelector('#dvSemNote')!;
        sem.textContent = res.semanticSummary ? `${res.semanticSummary.length} semantic change(s)` : '';
        setStatus(`Diff computed (${diffMode}) · +${res.addedCount} / -${res.removedCount}`);
      } catch (err) {
        body.querySelector('#dvDiffView')!.textContent = `Diff error: ${err instanceof Error ? err.message : String(err)}`;
        setStatus(`Diff error`);
      }
    };

    body.querySelectorAll<HTMLButtonElement>('[data-dm]').forEach((b) => {
      b.onclick = () => { diffMode = b.dataset.dm as DiffMode; renderDiff(); };
    });
    (body.querySelector('#dvDiffRun') as HTMLButtonElement).onclick = () => { void exec(); };
    (body.querySelector('#dvDiffPatch') as HTMLButtonElement).onclick = () => {
      if (!lastPatch) { toast('Run Compute Diff first'); return; }
      downloadText(lastPatch, 'changes.patch', 'text/x-diff;charset=utf-8');
    };
    void exec();
  };

  const renderSchema = () => {
    const body = box.querySelector('#dvpBody')!;
    body.innerHTML = `
      <div class="dvp-card" style="flex:0 0 auto">
        <div class="dvp-group" style="justify-content:space-between">
          <div class="dvp-group">
            <button type="button" class="btn btn-sm btn-dark" id="dvSchVal">✓ Validate (AJV 8)</button>
            <button type="button" class="wb-btn" id="dvSchInfer">⚡ Infer Schema from JSON</button>
          </div>
          <span id="dvSchBadge"></span>
        </div>
      </div>
      <div class="dvp-split">
        <div class="dvp-card"><strong class="small">JSON PAYLOAD</strong><textarea class="dvp-code" id="dvSchData" spellcheck="false">${esc(schemaData)}</textarea></div>
        <div class="dvp-card"><strong class="small">JSON SCHEMA (DRAFT 2020-12 / 07)</strong><textarea class="dvp-code" id="dvSchDef" spellcheck="false">${esc(schemaDef)}</textarea></div>
      </div>
      <div class="dvp-card" style="flex:0 0 auto">
        <strong class="small">VALIDATION REPORT</strong>
        <div id="dvSchOut" class="small muted">Click "Validate (AJV 8)" to verify payload against schema.</div>
      </div>`;

    const dEl = body.querySelector('#dvSchData') as HTMLTextAreaElement;
    const sEl = body.querySelector('#dvSchDef') as HTMLTextAreaElement;
    dEl.oninput = () => { schemaData = dEl.value; };
    sEl.oninput = () => { schemaDef = sEl.value; };

    const validate = async () => {
      const res = await validateJsonWithSchema(dEl.value, sEl.value);
      const badge = body.querySelector('#dvSchBadge')!;
      const out = body.querySelector('#dvSchOut')!;
      if (res.error) {
        badge.innerHTML = `<span class="dvp-badge-err">✕ Error</span>`;
        out.innerHTML = `<span style="color:#dc2626">${esc(res.error)}</span>`;
        return;
      }
      if (res.valid) {
        badge.innerHTML = `<span class="dvp-badge-ok">✓ VALID</span>`;
        out.innerHTML = `<span style="color:#059669;font-weight:700">Payload conforms to JSON Schema with 0 errors.</span>`;
        setStatus('AJV validation passed');
      } else {
        badge.innerHTML = `<span class="dvp-badge-err">✕ ${res.errors.length} Error(s)</span>`;
        out.innerHTML = `<table class="dvp-kv-table"><thead><tr><th>Path</th><th>Keyword</th><th>Message</th><th>Params</th></tr></thead><tbody>${res.errors.map((e) => `<tr><td class="mono-cell">${esc(e.path)}</td><td class="mono-cell">${esc(e.keyword)}</td><td>${esc(e.message)}</td><td class="mono-cell muted">${esc(e.params)}</td></tr>`).join('')}</tbody></table>`;
        setStatus(`AJV found ${res.errors.length} validation error(s)`);
      }
    };

    (body.querySelector('#dvSchVal') as HTMLButtonElement).onclick = () => { void validate(); };
    (body.querySelector('#dvSchInfer') as HTMLButtonElement).onclick = () => {
      try {
        schemaDef = inferJsonSchema(dEl.value);
        sEl.value = schemaDef;
        toast('Inferred JSON Schema from payload');
        void validate();
      } catch (err) {
        toast(`Schema infer failed: ${err instanceof Error ? err.message : String(err)}`);
      }
    };
    void validate();
  };

  const renderPipeline = () => {
    const body = box.querySelector('#dvpBody')!;
    body.innerHTML = `
      <div class="dvp-card" style="flex:0 0 auto">
        <div class="dvp-group">
          <select class="select" id="dvPipeSel" style="width:auto">
            ${Object.entries(PIPELINE_OPS).map(([k, [lbl]]) => `<option value="${k}">${lbl}</option>`).join('')}
          </select>
          <button type="button" class="btn btn-sm btn-yellow" id="dvPipeAdd">+ Add Step</button>
          <button type="button" class="wb-btn" id="dvPipeClear">Clear Steps</button>
        </div>
        <div class="dvp-group" id="dvPipeChips"></div>
      </div>
      <div class="dvp-split">
        <div class="dvp-card"><strong class="small">INPUT</strong><textarea class="dvp-code" id="dvPipeIn" spellcheck="false">${esc(pipeInput)}</textarea></div>
        <div class="dvp-card">
          <div class="dvp-group" style="justify-content:space-between">
            <strong class="small">LIVE CHAINED OUTPUT</strong>
            <button type="button" class="dvp-chip" id="dvPipeCopy">Copy</button>
          </div>
          <textarea class="dvp-code" id="dvPipeOut" readonly spellcheck="false"></textarea>
        </div>
      </div>`;

    const inEl = body.querySelector('#dvPipeIn') as HTMLTextAreaElement;
    const outEl = body.querySelector('#dvPipeOut') as HTMLTextAreaElement;
    const chips = body.querySelector('#dvPipeChips')!;

    const run = () => {
      pipeInput = inEl.value;
      chips.innerHTML = pipeSteps.length
        ? pipeSteps.map((k, i) => `<span class="dvp-step-pill">${i + 1}. ${esc(PIPELINE_OPS[k][0])}
            ${i > 0 ? `<button type="button" data-mv="${i}:-1" title="Move left">←</button>` : ''}
            ${i < pipeSteps.length - 1 ? `<button type="button" data-mv="${i}:1" title="Move right">→</button>` : ''}
            <button type="button" data-rm="${i}" title="Remove">×</button></span>`).join('')
        : `<span class="small muted">No steps — output mirrors input.</span>`;
      chips.querySelectorAll<HTMLButtonElement>('[data-rm]').forEach((b) => {
        b.onclick = () => { pipeSteps.splice(Number(b.dataset.rm), 1); run(); };
      });
      chips.querySelectorAll<HTMLButtonElement>('[data-mv]').forEach((b) => {
        b.onclick = () => {
          const [idxS, deltaS] = b.dataset.mv!.split(':');
          const i = Number(idxS);
          const j = i + Number(deltaS);
          [pipeSteps[i], pipeSteps[j]] = [pipeSteps[j], pipeSteps[i]];
          run();
        };
      });
      let cur = pipeInput;
      try {
        for (const k of pipeSteps) cur = PIPELINE_OPS[k][1](cur);
        outEl.value = cur;
        setStatus(`Pipeline OK · ${pipeSteps.length} step(s) · ${cur.length} chars`);
      } catch (err) {
        outEl.value = '';
        setStatus(`Pipeline error: ${err instanceof Error ? err.message : String(err)}`);
      }
    };

    inEl.oninput = run;
    (body.querySelector('#dvPipeAdd') as HTMLButtonElement).onclick = () => { pipeSteps.push((body.querySelector('#dvPipeSel') as HTMLSelectElement).value); run(); };
    (body.querySelector('#dvPipeClear') as HTMLButtonElement).onclick = () => { pipeSteps = []; run(); };
    (body.querySelector('#dvPipeCopy') as HTMLButtonElement).onclick = () => { void copy(outEl.value, 'pipeline output'); };
    run();
  };

  const renderRegex = () => {
    const body = box.querySelector('#dvpBody')!;
    body.innerHTML = `
      <div class="dvp-card" style="flex:0 0 auto">
        <div class="dvp-group">
          <input class="input mono" id="dvRxPat" value="${esc(rxPat)}" style="flex:1;min-width:220px" placeholder="Pattern…" />
          <input class="input mono" id="dvRxFlg" value="${esc(rxFlg)}" style="width:74px" placeholder="gims" />
          <input class="input mono" id="dvRxRep" value="${esc(rxRep)}" style="max-width:200px" placeholder="Replace ($1, $2…)" />
        </div>
        <div class="dvp-group">
          ${REGEX_PRESETS.map(([l], i) => `<button type="button" class="dvp-chip" data-rxp="${i}">${l}</button>`).join('')}
        </div>
      </div>
      <div class="dvp-split">
        <div class="dvp-card"><strong class="small">TEST TEXT</strong><textarea class="dvp-code" id="dvRxTxt" spellcheck="false">${esc(rxText)}</textarea></div>
        <div class="dvp-card">
          <strong class="small" id="dvRxStat">MATCHES</strong>
          <div class="dvp-rx-hl" id="dvRxHl"></div>
          <div class="small mono muted" id="dvRxRepOut" style="white-space:pre-wrap"></div>
        </div>
      </div>`;

    const patEl = body.querySelector('#dvRxPat') as HTMLInputElement;
    const flgEl = body.querySelector('#dvRxFlg') as HTMLInputElement;
    const repEl = body.querySelector('#dvRxRep') as HTMLInputElement;
    const txtEl = body.querySelector('#dvRxTxt') as HTMLTextAreaElement;

    const run = () => {
      rxPat = patEl.value;
      rxFlg = flgEl.value;
      rxRep = repEl.value;
      rxText = txtEl.value;
      try {
        const flags = rxFlg.includes('g') ? rxFlg : `${rxFlg}g`;
        const rx = new RegExp(rxPat, flags);
        const matches = [...rxText.matchAll(rx)];
        let hl = '';
        let last = 0;
        for (const m of matches) {
          const idx = m.index ?? 0;
          hl += esc(rxText.slice(last, idx)) + `<mark>${esc(m[0])}</mark>`;
          last = idx + m[0].length;
        }
        hl += esc(rxText.slice(last));
        body.querySelector('#dvRxHl')!.innerHTML = hl;
        body.querySelector('#dvRxStat')!.textContent = `MATCHES (${matches.length})`;
        body.querySelector('#dvRxRepOut')!.textContent = rxRep ? `Replace preview:\n${rxText.replace(rx, rxRep)}` : '';
        setStatus(`Regex matched ${matches.length} occurrence(s)`);
      } catch (err) {
        body.querySelector('#dvRxStat')!.textContent = `INVALID REGEX`;
        body.querySelector('#dvRxHl')!.textContent = err instanceof Error ? err.message : String(err);
      }
    };

    [patEl, flgEl, repEl, txtEl].forEach((el) => { el.oninput = run; });
    body.querySelectorAll<HTMLButtonElement>('[data-rxp]').forEach((b) => {
      b.onclick = () => {
        const p = REGEX_PRESETS[Number(b.dataset.rxp)];
        patEl.value = p[1];
        flgEl.value = p[2];
        run();
      };
    });
    run();
  };

  const renderJwt = () => {
    const body = box.querySelector('#dvpBody')!;
    body.innerHTML = `
      <div class="dvp-split">
        <div class="dvp-card">
          <strong class="small">JWT DECODE · VERIFY · SIGN</strong>
          <textarea class="dvp-code" id="dvJwtTok" style="min-height:92px;flex:0 0 auto" spellcheck="false">${esc(jwtToken)}</textarea>
          <div class="dvp-group">
            <input class="input mono" id="dvJwtSec" value="${esc(jwtSecret)}" style="flex:1" placeholder="HMAC Secret…" />
            <select class="select" id="dvJwtAlg" style="width:auto">
              <option value="HS256"${jwtAlg === 'HS256' ? ' selected' : ''}>HS256</option>
              <option value="HS384"${jwtAlg === 'HS384' ? ' selected' : ''}>HS384</option>
              <option value="HS512"${jwtAlg === 'HS512' ? ' selected' : ''}>HS512</option>
            </select>
            <button type="button" class="wb-btn" id="dvJwtVerify">Verify</button>
            <button type="button" class="btn btn-sm btn-dark" id="dvJwtSign">Sign / Mint</button>
          </div>
          <div id="dvJwtStatus" class="small"></div>
          <pre id="dvJwtOut" class="dvp-diff-view" style="min-height:150px"></pre>
        </div>
        <div class="dvp-card">
          <strong class="small">HASH &amp; HMAC MATRIX (WEBCRYPTO)</strong>
          <input class="input mono" id="dvHashIn" value="${esc(hashIn)}" placeholder="Text to hash…" />
          <input class="input mono" id="dvHashSec" value="${esc(hashSecret)}" placeholder="Optional HMAC secret…" />
          <div id="dvHashOut" style="overflow:auto"></div>
        </div>
      </div>`;

    const tokEl = body.querySelector('#dvJwtTok') as HTMLTextAreaElement;
    const secEl = body.querySelector('#dvJwtSec') as HTMLInputElement;
    const algEl = body.querySelector('#dvJwtAlg') as HTMLSelectElement;
    const jwtSt = body.querySelector('#dvJwtStatus')!;
    const jwtOut = body.querySelector('#dvJwtOut')!;

    const showDecoded = () => {
      jwtToken = tokEl.value;
      try {
        const d = decodeJwt(jwtToken);
        jwtOut.textContent = `HEADER:\n${JSON.stringify(d.header, null, 2)}\n\nPAYLOAD:\n${JSON.stringify(d.payload, null, 2)}${d.timeNotes.length ? `\n\nTIMESTAMPS:\n${d.timeNotes.join('\n')}` : ''}`;
      } catch (err) {
        jwtOut.textContent = err instanceof Error ? err.message : String(err);
      }
    };

    const runHash = async () => {
      hashIn = (body.querySelector('#dvHashIn') as HTMLInputElement).value;
      hashSecret = (body.querySelector('#dvHashSec') as HTMLInputElement).value;
      const d = await digestAll(hashIn, hashSecret);
      const rows: Array<[string, string]> = [
        ['CRC32', d.crc32],
        ['SHA-1', d.sha1],
        ['SHA-256', d.sha256],
        ['SHA-384', d.sha384],
        ['SHA-512', d.sha512],
      ];
      if (d.hmac256) rows.push(['HMAC-SHA256', d.hmac256]);
      if (d.hmac512) rows.push(['HMAC-SHA512', d.hmac512]);
      body.querySelector('#dvHashOut')!.innerHTML = `<table class="dvp-kv-table"><tbody>${rows.map(([k, v]) => `<tr><th style="width:110px">${k}</th><td class="mono-cell">${esc(v)}</td></tr>`).join('')}</tbody></table>`;
    };

    tokEl.oninput = showDecoded;
    secEl.oninput = () => { jwtSecret = secEl.value; };
    algEl.onchange = () => { jwtAlg = algEl.value as 'HS256' | 'HS384' | 'HS512'; };
    (body.querySelector('#dvJwtVerify') as HTMLButtonElement).onclick = async () => {
      try {
        const res = await verifyJwt(tokEl.value, secEl.value);
        jwtSt.innerHTML = res.ok ? `<span class="dvp-badge-ok">✓ ${esc(res.reason)}</span>` : `<span class="dvp-badge-err">✕ ${esc(res.reason)}</span>`;
      } catch (err) {
        jwtSt.innerHTML = `<span class="dvp-badge-err">✕ ${esc(err instanceof Error ? err.message : String(err))}</span>`;
      }
    };
    (body.querySelector('#dvJwtSign') as HTMLButtonElement).onclick = async () => {
      try {
        const dec = decodeJwt(tokEl.value);
        const minted = await signJwt(dec.header, dec.payload, secEl.value, jwtAlg);
        tokEl.value = minted;
        jwtToken = minted;
        showDecoded();
        jwtSt.innerHTML = `<span class="dvp-badge-ok">✓ Minted &amp; signed (${jwtAlg})</span>`;
        toast(`Signed new ${jwtAlg} JWT`);
      } catch (err) {
        jwtSt.innerHTML = `<span class="dvp-badge-err">✕ ${esc(err instanceof Error ? err.message : String(err))}</span>`;
      }
    };

    (body.querySelector('#dvHashIn') as HTMLInputElement).oninput = () => { void runHash(); };
    (body.querySelector('#dvHashSec') as HTMLInputElement).oninput = () => { void runHash(); };
    showDecoded();
    void runHash();
  };

  const renderEncode = () => {
    const body = box.querySelector('#dvpBody')!;
    body.innerHTML = `
      <div class="dvp-split">
        <div class="dvp-card">
          <strong class="small">8-WAY ENCODING MATRIX</strong>
          <input class="input" id="dvEncIn" value="${esc(encIn)}" />
          <div id="dvEncOut" style="overflow:auto"></div>
        </div>
        <div class="dvp-card">
          <strong class="small">CSPRNG IDs (UUID v4 / v7 · ULID · NanoID)</strong>
          <div class="dvp-group">
            <button type="button" class="dvp-chip" id="dvIdV4">UUID v4</button>
            <button type="button" class="dvp-chip" id="dvIdV7">UUID v7 (RFC 9562)</button>
            <button type="button" class="dvp-chip" id="dvIdUlid">ULID</button>
            <button type="button" class="dvp-chip" id="dvIdNano">NanoID (21)</button>
          </div>
          <textarea class="dvp-code" id="dvIdOut" style="min-height:110px;flex:0 0 auto" readonly></textarea>
          <strong class="small" style="margin-top:4px">CRON NEXT 8 RUNS (UTC)</strong>
          <div class="dvp-group">
            <input class="input mono" id="dvCronIn" value="${esc(cronExpr)}" style="flex:1" />
            <button type="button" class="btn btn-sm btn-dark" id="dvCronRun">Parse</button>
          </div>
          <div id="dvCronOut" class="small mono" style="line-height:1.6"></div>
        </div>
      </div>`;

    const drawEnc = () => {
      encIn = (body.querySelector('#dvEncIn') as HTMLInputElement).value;
      const rows = encodingMatrix(encIn);
      body.querySelector('#dvEncOut')!.innerHTML = `<table class="dvp-kv-table"><tbody>${rows.map(([k, v]) => `<tr><th style="width:128px">${k}</th><td class="mono-cell">${esc(v)}</td></tr>`).join('')}</tbody></table>`;
    };
    const gen = (fn: () => string, label: string) => {
      const list = Array.from({ length: 5 }, fn).join('\n');
      (body.querySelector('#dvIdOut') as HTMLTextAreaElement).value = list;
      setStatus(`Generated 5 ${label} identifiers`);
    };
    const drawCron = () => {
      cronExpr = (body.querySelector('#dvCronIn') as HTMLInputElement).value;
      const res = nextCronRuns(cronExpr, 8);
      body.querySelector('#dvCronOut')!.innerHTML = res.error
        ? `<span style="color:#dc2626">${esc(res.error)}</span>`
        : res.runs.map((r) => `<div>• ${esc(r)}</div>`).join('');
    };

    (body.querySelector('#dvEncIn') as HTMLInputElement).oninput = drawEnc;
    (body.querySelector('#dvIdV4') as HTMLButtonElement).onclick = () => gen(genUuidV4, 'UUID v4');
    (body.querySelector('#dvIdV7') as HTMLButtonElement).onclick = () => gen(genUuidV7, 'UUID v7');
    (body.querySelector('#dvIdUlid') as HTMLButtonElement).onclick = () => gen(genUlid, 'ULID');
    (body.querySelector('#dvIdNano') as HTMLButtonElement).onclick = () => gen(() => genNanoId(21), 'NanoID');
    (body.querySelector('#dvCronRun') as HTMLButtonElement).onclick = drawCron;
    drawEnc();
    gen(genUuidV7, 'UUID v7');
    drawCron();
  };

  const render = () => {
    renderTabs();
    if (tab === 'format') renderFormat();
    else if (tab === 'diff') renderDiff();
    else if (tab === 'schema') renderSchema();
    else if (tab === 'pipeline') renderPipeline();
    else if (tab === 'regex') renderRegex();
    else if (tab === 'jwt') renderJwt();
    else renderEncode();
  };

  render();
}
