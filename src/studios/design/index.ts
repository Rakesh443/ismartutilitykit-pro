import type { ToolContext } from '../../types/globals';
import {
  apcaLc,
  exportDesignTokens,
  generateHarmony,
  generateOklchScale,
  inspectColor,
  simulateCvd,
  wcagRatio,
  type HarmonyKind,
} from './colorScience';
import './design.css';

type TabId = 'palette' | 'motion' | 'svg' | 'export';
type SurfaceMode = 'elevated' | 'glass' | 'neu' | 'brutal' | 'clay';

const BEZIER_PRESETS: Record<string, [number, number, number, number]> = {
  'Ease Out Expo': [0.16, 1, 0.3, 1],
  'Spring Pop': [0.34, 1.56, 0.64, 1],
  'Material Std': [0.4, 0, 0.2, 1],
  'Snappy UI': [0.2, 0.9, 0.25, 1],
};

export function mountDesignStudioPro(box: HTMLElement, ctx: ToolContext): void {
  const esc = ctx.esc || ((s: unknown) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'));

  let tab: TabId = 'palette';
  let tok = {
    primary: '#3554f5',
    accent: '#ec4899',
    bg: '#f1f5f9',
    surface: '#ffffff',
    text: '#0f172a',
    radius: 14,
    blur: 14,
    surfaceMode: 'elevated' as SurfaceMode,
    fontScale: 1.25,
  };
  let dark = false;
  let harmony: HarmonyKind = 'triadic';
  let bez: [number, number, number, number] = [0.34, 1.56, 0.64, 1];
  let gradAngle = 135;
  let gradC1 = '#3554f5';
  let gradC2 = '#ec4899';
  let gradC3 = '#0ea5e9';
  let svgKind: 'wave' | 'blob' | 'grid' = 'wave';
  let svgColor = '#6366f1';
  let svgWaves = 3;
  let expFmt: 'css' | 'tw4' | 'tw3' | 'scss' | 'json' = 'tw4';
  let statusMsg = 'Ready · culori v4 OKLCH, Display-P3, APCA Lc & Tailwind v4 @theme';

  const setStatus = (m: string) => {
    statusMsg = m;
    const el = box.querySelector('#dcpStatus');
    if (el) el.textContent = m;
  };
  const toast = (m: string) => { ctx.toast?.(m); setStatus(m); };
  const copy = async (t: string, label: string) => {
    try { await navigator.clipboard.writeText(t); toast(`Copied ${label}`); }
    catch { toast('Clipboard unavailable'); }
  };

  box.innerHTML = `
    <div class="dcp-shell" id="dcpRoot">
      <div class="dcp-topbar">
        <div class="dcp-group">
          <span class="dcp-v5-badge">DESIGN v5</span>
          <strong style="font-size:13px">Design &amp; CSS Studio Pro</strong>
          <span class="small muted">OKLCH · Display-P3 · APCA Lc · CVD · Tailwind v4</span>
        </div>
        <div class="dcp-group">
          <button type="button" class="wb-btn" id="dcpThemeBtn">◐ Toggle Stage</button>
          <button type="button" class="btn btn-sm btn-dark" id="dcpCopyTw4">Copy Tailwind v4</button>
        </div>
      </div>
      <div class="dcp-tabs" id="dcpTabs"></div>
      <div class="dcp-body" id="dcpBody"></div>
      <div class="dcp-statusbar">
        <span id="dcpStatus">${esc(statusMsg)}</span>
        <span>culori v4 · wide-gamut CSS</span>
      </div>
    </div>`;

  (box.querySelector('#dcpThemeBtn') as HTMLButtonElement).onclick = () => {
    dark = !dark;
    tok.bg = dark ? '#0b1220' : '#f1f5f9';
    tok.surface = dark ? '#111c32' : '#ffffff';
    tok.text = dark ? '#f8fafc' : '#0f172a';
    render();
  };
  (box.querySelector('#dcpCopyTw4') as HTMLButtonElement).onclick = () => {
    const scale = generateOklchScale(tok.primary);
    void copy(exportDesignTokens('tw4', tok, scale), 'Tailwind v4 @theme OKLCH');
  };

  const renderTabs = () => {
    const defs: Array<[TabId, string]> = [
      ['palette', '🎨 OKLCH, APCA & Stage'],
      ['motion', '✨ Motion, Gradient & Type'],
      ['svg', '〰 SVG Wave, Blob & Grid'],
      ['export', '{ } Export Tokens'],
    ];
    const el = box.querySelector('#dcpTabs')!;
    el.innerHTML = defs.map(([id, l]) => `<button type="button" class="dcp-tab${tab === id ? ' active' : ''}" data-t="${id}">${l}</button>`).join('');
    el.querySelectorAll<HTMLButtonElement>('[data-t]').forEach((b) => {
      b.onclick = () => { tab = b.dataset.t as TabId; render(); };
    });
  };

  const surfaceStyle = (): string => {
    const r = tok.radius;
    if (tok.surfaceMode === 'glass') {
      return `border-radius:${r}px;background:${dark ? 'rgba(15,23,42,0.55)' : 'rgba(255,255,255,0.55)'};backdrop-filter:blur(${tok.blur}px);border:1px solid ${dark ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.75)'};box-shadow:0 16px 40px rgba(15,23,42,0.16);color:${tok.text};`;
    }
    if (tok.surfaceMode === 'neu') {
      return `border-radius:${r}px;background:${tok.bg};box-shadow:${dark ? '10px 10px 22px #05080f, -10px -10px 22px #142038' : '10px 10px 22px #cbd5e1, -10px -10px 22px #ffffff'};color:${tok.text};`;
    }
    if (tok.surfaceMode === 'brutal') {
      return `border-radius:${Math.min(r, 8)}px;background:${tok.surface};border:3px solid ${dark ? '#f8fafc' : '#0f172a'};box-shadow:6px 6px 0 ${dark ? tok.accent : '#0f172a'};color:${tok.text};`;
    }
    if (tok.surfaceMode === 'clay') {
      return `border-radius:${Math.max(r, 18)}px;background:${tok.surface};box-shadow:inset 0 -6px 12px rgba(15,23,42,0.08), inset 0 6px 12px rgba(255,255,255,0.6), 0 18px 34px rgba(15,23,42,0.16);color:${tok.text};`;
    }
    return `border-radius:${r}px;background:${tok.surface};border:1px solid rgba(148,163,184,0.28);box-shadow:0 12px 32px rgba(15,23,42,0.12);color:${tok.text};`;
  };

  const renderPalette = () => {
    const body = box.querySelector('#dcpBody')!;
    const sp = inspectColor(tok.primary);
    const scale = generateOklchScale(tok.primary);
    const wcagBtn = wcagRatio('#ffffff', tok.primary);
    const apcaBtn = apcaLc('#ffffff', tok.primary);
    const wcagTxt = wcagRatio(tok.text, tok.surface);
    const apcaTxt = apcaLc(tok.text, tok.surface);
    const harm = generateHarmony(tok.primary, harmony);
    const cvd = simulateCvd(tok.primary);

    body.innerHTML = `
      <div class="dcp-work">
        <div class="dcp-stage" style="background:linear-gradient(135deg, ${dark ? '#0b1220, #1e1b4b' : `${tok.bg}, #fdf2f8`})">
          <div style="width:min(540px,100%);padding:24px;display:flex;flex-direction:column;gap:14px;${surfaceStyle()}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
              <strong style="font-size:${Math.round(16 * tok.fontScale)}px;letter-spacing:-0.02em">Perceptual UI Stage</strong>
              <span style="padding:3px 10px;border-radius:999px;font-size:11px;font-weight:800;background:${tok.accent};color:#fff">APCA Lc ${apcaBtn}</span>
            </div>
            <p style="margin:0;font-size:13px;line-height:1.55;opacity:0.86">Text/Surface: <strong>WCAG ${wcagTxt}:1</strong> (${wcagTxt >= 7 ? 'AAA' : wcagTxt >= 4.5 ? 'AA' : 'Low'}) · <strong>APCA Lc ${apcaTxt}</strong></p>
            <div style="display:flex;gap:8px">
              <input placeholder="you@company.com" style="flex:1;padding:8px 11px;border-radius:${Math.max(4, tok.radius - 4)}px;border:1px solid rgba(100,116,139,0.4);background:transparent;color:inherit" />
              <button type="button" style="padding:8px 16px;border:0;border-radius:${Math.max(4, tok.radius - 4)}px;background:${tok.primary};color:#fff;font-weight:700;cursor:pointer">Btn (${wcagBtn}:1)</button>
            </div>
          </div>

          <div class="dcp-scale-bar">
            ${scale.map((s) => `<button type="button" class="dcp-swatch" data-hex="${s.hex}" style="background:${s.hex};color:${Number(s.step) >= 500 ? '#fff' : '#0f172a'}" title="Click to copy ${s.oklch}">${s.step}</button>`).join('')}
          </div>

          <div class="dcp-card" style="width:min(540px,100%)">
            <div class="small mono">
              <div><strong>OKLCH:</strong> ${esc(sp.oklch)}</div>
              <div><strong>Display-P3:</strong> ${esc(sp.p3)}</div>
              <div><strong>OKLAB:</strong> ${esc(sp.oklab)} · <strong>HSL:</strong> ${esc(sp.hsl)}</div>
            </div>
          </div>
        </div>

        <aside class="dcp-panel">
          <strong class="small">Color Tokens</strong>
          <div class="dcp-group" style="justify-content:space-between">
            <label class="small">Primary <input type="color" id="dcPri" value="${tok.primary}" /></label>
            <label class="small">Accent <input type="color" id="dcAcc" value="${tok.accent}" /></label>
            <label class="small">Text <input type="color" id="dcTxt" value="${tok.text}" /></label>
          </div>
          <label class="small muted">Surface Mode
            <select class="select" id="dcSurf" style="width:100%">
              ${(['elevated', 'glass', 'neu', 'brutal', 'clay'] as SurfaceMode[]).map((m) => `<option value="${m}"${tok.surfaceMode === m ? ' selected' : ''}>${m}</option>`).join('')}
            </select>
          </label>
          <label class="small muted">Radius: <strong>${tok.radius}px</strong> <input type="range" id="dcRad" min="0" max="28" value="${tok.radius}" /></label>
          <label class="small muted">Type Scale: <strong>${tok.fontScale}</strong> <input type="range" id="dcFsc" min="110" max="150" value="${Math.round(tok.fontScale * 100)}" /></label>
          <strong class="small" style="margin-top:4px">Color Harmony</strong>
          <select class="select" id="dcHarm" style="width:100%">
            ${(['complementary', 'analogous', 'triadic', 'split', 'tetradic'] as HarmonyKind[]).map((h) => `<option value="${h}"${harmony === h ? ' selected' : ''}>${h}</option>`).join('')}
          </select>
          <div class="dcp-group">${harm.map((h) => `<button type="button" data-hex="${h}" style="width:36px;height:28px;border-radius:6px;border:1px solid rgba(0,0,0,0.18);background:${h};cursor:pointer" title="Copy ${h}"></button>`).join('')}</div>
          <strong class="small" style="margin-top:4px">Color-Blindness Sim (CVD)</strong>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
            ${cvd.map((c) => `<div style="display:flex;align-items:center;gap:6px;font-size:11px"><span style="width:20px;height:20px;border-radius:4px;background:${c.hex};border:1px solid rgba(0,0,0,0.15)"></span><span>${c.label}</span></div>`).join('')}
          </div>
        </aside>
      </div>`;

    body.querySelectorAll<HTMLButtonElement>('[data-hex]').forEach((b) => {
      b.onclick = () => { void copy(b.dataset.hex!, b.dataset.hex!); };
    });
    (body.querySelector('#dcPri') as HTMLInputElement).oninput = (e) => { tok.primary = (e.target as HTMLInputElement).value; renderPalette(); };
    (body.querySelector('#dcAcc') as HTMLInputElement).oninput = (e) => { tok.accent = (e.target as HTMLInputElement).value; renderPalette(); };
    (body.querySelector('#dcTxt') as HTMLInputElement).oninput = (e) => { tok.text = (e.target as HTMLInputElement).value; renderPalette(); };
    (body.querySelector('#dcSurf') as HTMLSelectElement).onchange = (e) => { tok.surfaceMode = (e.target as HTMLSelectElement).value as SurfaceMode; renderPalette(); };
    (body.querySelector('#dcRad') as HTMLInputElement).oninput = (e) => { tok.radius = Number((e.target as HTMLInputElement).value); renderPalette(); };
    (body.querySelector('#dcFsc') as HTMLInputElement).oninput = (e) => { tok.fontScale = Number((e.target as HTMLInputElement).value) / 100; renderPalette(); };
    (body.querySelector('#dcHarm') as HTMLSelectElement).onchange = (e) => { harmony = (e.target as HTMLSelectElement).value as HarmonyKind; renderPalette(); };
  };

  const renderMotion = () => {
    const body = box.querySelector('#dcpBody')!;
    const bezCss = `cubic-bezier(${bez.join(', ')})`;
    const gradCss = `linear-gradient(${gradAngle}deg, ${gradC1}, ${gradC2}, ${gradC3})`;
    const clampCss = `clamp(1.25rem, 1rem + ${(tok.fontScale * 2.2).toFixed(2)}vw, ${(tok.fontScale * 2.6).toFixed(2)}rem)`;
    body.innerHTML = `
      <div class="dcp-two-col">
        <div class="dcp-card">
          <strong>Cubic-Bezier Easing Lab</strong>
          <div class="dcp-group">
            ${Object.keys(BEZIER_PRESETS).map((k) => `<button type="button" class="dcp-chip" data-bz="${esc(k)}">${esc(k)}</button>`).join('')}
          </div>
          <div class="dcp-track"><div class="dcp-ball" id="dcBall"></div></div>
          <div class="dcp-group">
            <button type="button" class="btn btn-sm btn-dark" id="dcPlayBz">▶ Preview Easing</button>
            <button type="button" class="dcp-chip" id="dcCopyBz">Copy CSS</button>
          </div>
          <code class="small">${esc(bezCss)}</code>
        </div>

        <div class="dcp-card">
          <strong>3-Stop Gradient Builder</strong>
          <div style="height:84px;border-radius:10px;background:${gradCss};border:1px solid var(--edge)"></div>
          <div class="dcp-group">
            <input type="color" id="dcG1" value="${gradC1}" />
            <input type="color" id="dcG2" value="${gradC2}" />
            <input type="color" id="dcG3" value="${gradC3}" />
            <label class="small">Angle ${gradAngle}° <input type="range" id="dcGA" min="0" max="360" value="${gradAngle}" style="width:90px" /></label>
            <button type="button" class="dcp-chip" id="dcCopyGrad">Copy CSS</button>
          </div>
        </div>
      </div>

      <div class="dcp-card">
        <strong>Fluid <code>clamp()</code> Typography Scale</strong>
        <div style="font-size:${clampCss};font-weight:800;line-height:1.15;letter-spacing:-0.02em">The quick brown fox jumps over the lazy dog</div>
        <div class="dcp-group">
          <code class="small">font-size: ${esc(clampCss)};</code>
          <button type="button" class="dcp-chip" id="dcCopyClamp">Copy clamp()</button>
        </div>
      </div>`;

    body.querySelectorAll<HTMLButtonElement>('[data-bz]').forEach((b) => {
      b.onclick = () => { bez = [...BEZIER_PRESETS[b.dataset.bz!]] as [number, number, number, number]; renderMotion(); };
    });
    (body.querySelector('#dcPlayBz') as HTMLButtonElement).onclick = () => {
      const ball = body.querySelector('#dcBall') as HTMLElement;
      ball.style.transition = 'none';
      ball.style.transform = 'translateX(0px)';
      requestAnimationFrame(() => requestAnimationFrame(() => {
        ball.style.transition = `transform 850ms ${bezCss}`;
        ball.style.transform = 'translateX(calc(100% + 260px))';
      }));
    };
    (body.querySelector('#dcCopyBz') as HTMLButtonElement).onclick = () => { void copy(`transition: all 400ms ${bezCss};`, 'easing CSS'); };
    (body.querySelector('#dcG1') as HTMLInputElement).oninput = (e) => { gradC1 = (e.target as HTMLInputElement).value; renderMotion(); };
    (body.querySelector('#dcG2') as HTMLInputElement).oninput = (e) => { gradC2 = (e.target as HTMLInputElement).value; renderMotion(); };
    (body.querySelector('#dcG3') as HTMLInputElement).oninput = (e) => { gradC3 = (e.target as HTMLInputElement).value; renderMotion(); };
    (body.querySelector('#dcGA') as HTMLInputElement).oninput = (e) => { gradAngle = Number((e.target as HTMLInputElement).value); renderMotion(); };
    (body.querySelector('#dcCopyGrad') as HTMLButtonElement).onclick = () => { void copy(`background: ${gradCss};`, 'gradient CSS'); };
    (body.querySelector('#dcCopyClamp') as HTMLButtonElement).onclick = () => { void copy(`font-size: ${clampCss};`, 'fluid clamp()'); };
  };

  const makeSvg = (): string => {
    if (svgKind === 'blob') {
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 320" width="400" height="320"><path fill="${svgColor}" d="M292,55Q348,110,336,182Q324,254,256,278Q188,302,126,270Q64,238,54,166Q44,94,106,52Q168,10,236,32Q304,54,292,55Z"/></svg>`;
    }
    if (svgKind === 'grid') {
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180" width="320" height="180"><defs><pattern id="g" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M 24 0 L 0 0 0 24" fill="none" stroke="${svgColor}" stroke-opacity="0.45" stroke-width="1"/></pattern></defs><rect width="320" height="180" fill="url(#g)"/></svg>`;
    }
    const layers = Array.from({ length: svgWaves }, (_, i) => {
      const y = 70 + i * 28;
      const op = (0.35 + (i / Math.max(1, svgWaves)) * 0.65).toFixed(2);
      return `<path fill="${svgColor}" fill-opacity="${op}" d="M0,${y} C220,${y - 45} 520,${y + 45} 800,${y} L800,180 L0,180 Z"/>`;
    }).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 180" width="800" height="180">${layers}</svg>`;
  };

  const renderSvg = () => {
    const body = box.querySelector('#dcpBody')!;
    const svg = makeSvg();
    body.innerHTML = `
      <div class="dcp-card">
        <div class="dcp-group">
          ${(['wave', 'blob', 'grid'] as const).map((k) => `<button type="button" class="dcp-chip${svgKind === k ? ' active' : ''}" data-sk="${k}">${k}</button>`).join('')}
          <input type="color" id="dcSvgC" value="${svgColor}" />
          ${svgKind === 'wave' ? `<label class="small muted">Layers <input type="number" id="dcSvgN" min="1" max="5" value="${svgWaves}" class="input" style="width:52px;padding:3px 6px" /></label>` : ''}
          <button type="button" class="wb-btn" id="dcSvgCopy">Copy SVG</button>
          <button type="button" class="wb-btn" id="dcSvgUri">Copy CSS Data-URI</button>
        </div>
        <div style="border:1px solid var(--edge);border-radius:9px;background:#fff;padding:12px;display:flex;justify-content:center">${svg}</div>
      </div>`;

    body.querySelectorAll<HTMLButtonElement>('[data-sk]').forEach((b) => {
      b.onclick = () => { svgKind = b.dataset.sk as typeof svgKind; renderSvg(); };
    });
    (body.querySelector('#dcSvgC') as HTMLInputElement).oninput = (e) => { svgColor = (e.target as HTMLInputElement).value; renderSvg(); };
    const nEl = body.querySelector('#dcSvgN') as HTMLInputElement | null;
    if (nEl) nEl.oninput = () => { svgWaves = Math.max(1, Math.min(5, Number(nEl.value) || 3)); renderSvg(); };
    (body.querySelector('#dcSvgCopy') as HTMLButtonElement).onclick = () => { void copy(svg, 'SVG markup'); };
    (body.querySelector('#dcSvgUri') as HTMLButtonElement).onclick = () => { void copy(`background-image: url("data:image/svg+xml,${encodeURIComponent(svg)}");`, 'SVG Data-URI CSS'); };
  };

  const renderExport = () => {
    const body = box.querySelector('#dcpBody')!;
    const scale = generateOklchScale(tok.primary);
    const code = exportDesignTokens(expFmt, tok, scale);
    const fmts: Array<[typeof expFmt, string]> = [
      ['tw4', 'Tailwind v4 @theme (OKLCH)'],
      ['css', 'CSS :root Vars'],
      ['tw3', 'Tailwind v3 Config'],
      ['scss', 'SCSS Vars'],
      ['json', 'W3C Design Tokens JSON'],
    ];
    body.innerHTML = `
      <div class="dcp-card">
        <div class="dcp-group" style="justify-content:space-between">
          <div class="dcp-group">${fmts.map(([id, l]) => `<button type="button" class="dcp-chip${expFmt === id ? ' active' : ''}" data-ef="${id}">${l}</button>`).join('')}</div>
          <button type="button" class="btn btn-sm btn-dark" id="dcExpCopy">Copy Tokens</button>
        </div>
        <textarea class="dcp-code" readonly>${esc(code)}</textarea>
      </div>`;

    body.querySelectorAll<HTMLButtonElement>('[data-ef]').forEach((b) => {
      b.onclick = () => { expFmt = b.dataset.ef as typeof expFmt; renderExport(); };
    });
    (body.querySelector('#dcExpCopy') as HTMLButtonElement).onclick = () => { void copy(code, expFmt.toUpperCase()); };
  };

  const render = () => {
    renderTabs();
    if (tab === 'palette') renderPalette();
    else if (tab === 'motion') renderMotion();
    else if (tab === 'svg') renderSvg();
    else renderExport();
  };

  render();
}
