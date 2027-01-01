/* iSmartUtilityKit v4.0 — Design & CSS Studio Pro (unified live component stage: Color + WCAG + 50-950 scale, Gradient/Glass/Neu/Brutalism/Shadow, Radius/Type Scale, SVG Lab, Export CSS Vars & Tailwind Config) */
(() => {
  'use strict';
  const T = (window.PK_TOOLS = window.PK_TOOLS || {});
  const hexRgb = (h) => { const c = h.replace('#', ''); return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)]; };
  const lum = (h) => { const [r, g, b] = hexRgb(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contrast = (a, b) => { const la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); };
  const mix = (hex, target, amt) => {
    const a = hexRgb(hex), b = hexRgb(target);
    return '#' + [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * amt).toString(16).padStart(2, '0')).join('');
  };

  T['design-css-pro'] = (box, ctx) => {
    let tok = { primary: '#3554f5', accent: '#ec4899', bg: '#f8fafc', surface: '#ffffff', text: '#0f172a', radius: 14, blur: 12, shX: 0, shY: 12, shB: 32, shA: 0.14, surfaceMode: 'elevated', fontScale: 1.25 };
    let dark = false;

    box.innerHTML = `<div class="pro-shell">
      <div class="pro-topbar">
        <div class="toolbar"><strong style="font-size:13px">Design &amp; CSS Studio Pro</strong><span class="pro-card-badge">TOKENS</span></div>
        <div class="toolbar" style="gap:5px">
          <button type="button" class="wb-btn" id="dsDark">◐ Toggle Stage Theme</button>
          <button type="button" class="btn btn-sm" id="dsTw">Copy Tailwind</button>
          <button type="button" class="btn btn-sm btn-yellow" id="dsCss">Copy :root CSS</button>
        </div>
      </div>

      <div class="pro-work-2">
        <div id="dsStage" style="padding:32px;overflow:auto;min-height:0;display:flex;flex-direction:column;gap:20px;justify-content:center;align-items:center;background:linear-gradient(135deg,#eef2ff,#fdf2f8)">
          <div id="dsCard" style="width:min(540px,94%);padding:28px;display:flex;flex-direction:column;gap:16px">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <strong id="dsHead" style="font-size:22px;letter-spacing:-0.02em">Design System Card</strong>
              <span id="dsBadge" style="padding:3px 10px;border-radius:999px;font-size:11px;font-weight:800">WCAG</span>
            </div>
            <p id="dsCopy" style="margin:0;font-size:13.5px;line-height:1.55;opacity:0.86">Adjust color tokens, shadows, surface style, radius &amp; modular type scale on the right to preview live UI components and copy production CSS.</p>
            <div style="display:flex;gap:8px;align-items:center">
              <input id="dsInp" placeholder="you@company.com" style="flex:1;padding:9px 12px;border:1px solid rgba(100,116,139,0.35);font-size:13px">
              <button type="button" id="dsBtn" style="padding:9px 16px;border:0;font-weight:800;font-size:13px;cursor:pointer">Action →</button>
            </div>
          </div>
          <div style="width:min(540px,94%);display:flex;gap:0;border-radius:10px;overflow:hidden;border:1px solid rgba(0,0,0,0.12)" id="dsScale"></div>
          <pre class="code-out mono" id="dsOut" style="width:min(540px,94%);max-height:170px;font-size:11.5px"></pre>
        </div>

        <aside class="pro-panel">
          <div class="pro-sec"><div class="pro-sec-head"><span>Color Tokens</span></div>
            <div class="pro-grid-3">
              <label class="small">Primary<input type="color" id="dPri" value="${tok.primary}" style="width:100%;height:30px"></label>
              <label class="small">Accent<input type="color" id="dAcc" value="${tok.accent}" style="width:100%;height:30px"></label>
              <label class="small">Text<input type="color" id="dTxt" value="${tok.text}" style="width:100%;height:30px"></label>
            </div>
            <div class="small" id="dWcag"></div>
          </div>
          <div class="pro-sec"><div class="pro-sec-head"><span>Surface Style</span></div>
            <div class="pro-grid-2">
              ${[['elevated','Elevated'],['glass','Glassmorphism'],['neu','Neumorphism'],['brutal','Neo-Brutalism']].map(([v, l]) => `<button type="button" class="pro-chip${tok.surfaceMode === v ? ' active' : ''}" data-sm="${v}">${l}</button>`).join('')}
            </div>
          </div>
          <div class="pro-sec"><div class="pro-sec-head"><span>Shape, Blur &amp; Shadow</span></div>
            <div class="pro-sl-row"><span>Radius px</span><input type="range" id="dRad" min="0" max="32" value="${tok.radius}"><span class="mono" id="dRadV">${tok.radius}</span></div>
            <div class="pro-sl-row"><span>Blur px</span><input type="range" id="dBlur" min="0" max="28" value="${tok.blur}"><span class="mono" id="dBlurV">${tok.blur}</span></div>
            <div class="pro-sl-row"><span>Shadow Y</span><input type="range" id="dShY" min="0" max="36" value="${tok.shY}"><span class="mono" id="dShYV">${tok.shY}</span></div>
            <div class="pro-sl-row"><span>Shadow B</span><input type="range" id="dShB" min="0" max="60" value="${tok.shB}"><span class="mono" id="dShBV">${tok.shB}</span></div>
            <div class="pro-sl-row"><span>Type Ratio</span><input type="range" id="dTr" min="1.08" max="1.5" step="0.02" value="${tok.fontScale}"><span class="mono" id="dTrV">${tok.fontScale}</span></div>
          </div>
          <div class="pro-sec"><div class="pro-sec-head"><span>Presets</span></div>
            <div class="pro-grid-3">
              <button type="button" class="pro-chip" data-pr="#3554f5,#ec4899">Indigo</button>
              <button type="button" class="pro-chip" data-pr="#059669,#f59e0b">Emerald</button>
              <button type="button" class="pro-chip" data-pr="#dc2626,#f97316">Sunset</button>
            </div>
          </div>
        </aside>
      </div>
      <div class="pro-status"><span>Live CSS token stage · WCAG AA/AAA contrast &amp; 50–900 Tailwind scale</span><span>0 uploads</span></div>
    </div>`;

    const q = (s) => box.querySelector(s);
    const palette50_900 = (hex) => ({
      50: mix(hex, '#ffffff', 0.92), 100: mix(hex, '#ffffff', 0.80), 200: mix(hex, '#ffffff', 0.62),
      300: mix(hex, '#ffffff', 0.40), 400: mix(hex, '#ffffff', 0.20), 500: hex,
      600: mix(hex, '#000000', 0.14), 700: mix(hex, '#000000', 0.28), 800: mix(hex, '#000000', 0.44), 900: mix(hex, '#000000', 0.60)
    });
    const render = () => {
      const st = q('#dsStage'), card = q('#dsCard'), bgHex = dark ? '#0f172a' : '#f8fafc', surfHex = dark ? '#1e293b' : '#ffffff';
      const txtHex = dark ? '#f8fafc' : tok.text;
      st.style.background = tok.surfaceMode === 'glass' ? `linear-gradient(135deg, ${tok.primary}, ${tok.accent})` : tok.surfaceMode === 'neu' ? '#e5eaf0' : dark ? '#0b1120' : `linear-gradient(135deg, ${mix(tok.primary, '#fff', 0.9)}, ${mix(tok.accent, '#fff', 0.9)})`;
      let surfCss = '';
      if (tok.surfaceMode === 'glass') surfCss = `background:rgba(255,255,255,${dark ? 0.14 : 0.25});backdrop-filter:blur(${tok.blur}px);-webkit-backdrop-filter:blur(${tok.blur}px);border:1px solid rgba(255,255,255,0.38);color:#fff;`;
      else if (tok.surfaceMode === 'neu') surfCss = `background:#e5eaf0;box-shadow:${tok.shY}px ${tok.shY}px ${tok.shB}px #c3c8d0, -${tok.shY}px -${tok.shY}px ${tok.shB}px #fff;color:#0f172a;border:0;`;
      else if (tok.surfaceMode === 'brutal') surfCss = `background:${surfHex};border:3px solid #111;box-shadow:${Math.max(3, Math.round(tok.shY / 2))}px ${Math.max(3, Math.round(tok.shY / 2))}px 0 #111;color:${txtHex};`;
      else surfCss = `background:${surfHex};border:1px solid rgba(100,116,139,0.22);box-shadow:0 ${tok.shY}px ${tok.shB}px rgba(15,23,42,${dark ? 0.45 : tok.shA});color:${txtHex};`;
      card.setAttribute('style', `width:min(540px,94%);padding:28px;display:flex;flex-direction:column;gap:16px;border-radius:${tok.radius}px;${surfCss}`);
      q('#dsHead').style.fontSize = `${(16 * tok.fontScale * tok.fontScale).toFixed(1)}px`;
      q('#dsBtn').setAttribute('style', `padding:9px 16px;border:0;font-weight:800;font-size:13px;cursor:pointer;border-radius:${Math.max(2, tok.radius - 4)}px;background:${tok.primary};color:${contrast(tok.primary, '#ffffff') >= 4.5 ? '#ffffff' : '#111111'}`);
      q('#dsInp').style.borderRadius = `${Math.max(2, tok.radius - 4)}px`;
      const cr = contrast(tok.primary, '#ffffff');
      q('#dsBadge').textContent = `${cr >= 7 ? 'AAA' : cr >= 4.5 ? 'AA' : 'LOW'} ${cr.toFixed(2)}:1`;
      q('#dsBadge').style.background = tok.accent; q('#dsBadge').style.color = contrast(tok.accent, '#ffffff') >= 4.5 ? '#fff' : '#111';
      q('#dWcag').innerHTML = `Primary vs White: <strong>${cr.toFixed(2)}:1</strong> (${cr >= 4.5 ? '✓ AA Pass' : '⚠ Low'})`;
      const sc = palette50_900(tok.primary);
      q('#dsScale').innerHTML = Object.entries(sc).map(([k, v]) => `<div title="${k}: ${v}" style="flex:1;height:36px;background:${v};display:flex;align-items:flex-end;justify-content:center;font-size:8px;font-weight:700;padding-bottom:2px;color:${lum(v) > 0.4 ? '#111' : '#fff'}">${k}</div>`).join('');
      q('#dsOut').textContent = `:root {\n  --primary: ${tok.primary};\n  --accent: ${tok.accent};\n  --radius: ${tok.radius}px;\n  --font-ratio: ${tok.fontScale};\n}\n.card {\n  border-radius: ${tok.radius}px;\n  ${surfCss.replace(/;/g, ';\n  ').trim()}\n}`;
      box.querySelectorAll('[data-sm]').forEach((b) => b.classList.toggle('active', b.dataset.sm === tok.surfaceMode));
    };
    q('#dPri').oninput = (e) => { tok.primary = e.target.value; render(); };
    q('#dAcc').oninput = (e) => { tok.accent = e.target.value; render(); };
    q('#dTxt').oninput = (e) => { tok.text = e.target.value; render(); };
    [['#dRad','radius'],['#dBlur','blur'],['#dShY','shY'],['#dShB','shB'],['#dTr','fontScale']].forEach(([s, k]) => { q(s).oninput = (e) => { tok[k] = Number(e.target.value); q(s + 'V').textContent = e.target.value; render(); }; });
    box.querySelectorAll('[data-sm]').forEach((b) => { b.onclick = () => { tok.surfaceMode = b.dataset.sm; render(); }; });
    box.querySelectorAll('[data-pr]').forEach((b) => { b.onclick = () => { const [p, a] = b.dataset.pr.split(','); tok.primary = p; tok.accent = a; q('#dPri').value = p; q('#dAcc').value = a; render(); }; });
    q('#dsDark').onclick = () => { dark = !dark; render(); };
    q('#dsCss').onclick = () => { navigator.clipboard?.writeText(q('#dsOut').textContent); ctx.toast('Copied CSS tokens'); };
    q('#dsTw').onclick = () => {
      const cfg = { theme: { extend: { colors: { brand: palette50_900(tok.primary), accent: tok.accent }, borderRadius: { card: `${tok.radius}px` } } } };
      navigator.clipboard?.writeText(JSON.stringify(cfg, null, 2)); ctx.toast('Copied Tailwind config JSON');
    };
    render();
  };
})();
