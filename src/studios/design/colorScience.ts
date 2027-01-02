import * as culori from 'culori';

export interface ColorSpaces {
  hex: string;
  rgb: string;
  hsl: string;
  oklch: string;
  oklab: string;
  p3: string;
  lch: string;
}

const r = (n: number | undefined, d = 3): number => Math.round((n ?? 0) * Math.pow(10, d)) / Math.pow(10, d);

export function inspectColor(input: string): ColorSpaces {
  const parsed = culori.parse(input) || culori.parse('#2563eb')!;
  const hex = culori.formatHex(parsed) || '#2563eb';
  const rgb = culori.converter('rgb')(parsed);
  const hsl = culori.converter('hsl')(parsed);
  const oklch = culori.converter('oklch')(parsed);
  const oklab = culori.converter('oklab')(parsed);
  const p3 = culori.converter('p3')(parsed);
  const lch = culori.converter('lch')(parsed);

  return {
    hex,
    rgb: `rgb(${Math.round((rgb?.r ?? 0) * 255)}, ${Math.round((rgb?.g ?? 0) * 255)}, ${Math.round((rgb?.b ?? 0) * 255)})`,
    hsl: `hsl(${r(hsl?.h, 1)}deg ${r((hsl?.s ?? 0) * 100, 1)}% ${r((hsl?.l ?? 0) * 100, 1)}%)`,
    oklch: `oklch(${r((oklch?.l ?? 0) * 100, 2)}% ${r(oklch?.c, 4)} ${r(oklch?.h, 2)})`,
    oklab: `oklab(${r(oklab?.l, 3)} ${r(oklab?.a, 3)} ${r(oklab?.b, 3)})`,
    p3: `color(display-p3 ${r(p3?.r, 4)} ${r(p3?.g, 4)} ${r(p3?.b, 4)})`,
    lch: `lch(${r(lch?.l, 1)}% ${r(lch?.c, 1)} ${r(lch?.h, 1)})`,
  };
}

export function wcagRatio(fgHex: string, bgHex: string): number {
  return Math.round((culori.wcagContrast(fgHex, bgHex) || 1) * 100) / 100;
}

/** APCA-W3 0.0.98G-4g luminance contrast estimate (Lc). Positive = dark on light, Negative = light on dark. */
export function apcaLc(fgHex: string, bgHex: string): number {
  const f = culori.converter('rgb')(culori.parse(fgHex) || '#000000');
  const b = culori.converter('rgb')(culori.parse(bgHex) || '#ffffff');
  const toY = (c: { r?: number; g?: number; b?: number } | undefined) => {
    const lin = (v = 0) => Math.pow(Math.max(0, Math.min(1, v)), 2.4);
    let y = 0.2126729 * lin(c?.r) + 0.7151522 * lin(c?.g) + 0.072175 * lin(c?.b);
    if (y < 0.022) y += Math.pow(0.022 - y, 1.414);
    return y;
  };
  const yTxt = toY(f);
  const yBg = toY(b);
  const sapc = yBg > yTxt
    ? (Math.pow(yBg, 0.56) - Math.pow(yTxt, 0.57)) * 1.14
    : (Math.pow(yBg, 0.65) - Math.pow(yTxt, 0.62)) * 1.14;
  if (Math.abs(sapc) < 0.1) return 0;
  return Math.round((sapc > 0 ? sapc - 0.027 : sapc + 0.027) * 1000) / 10;
}

const SCALE_STOPS: Array<[string, number, number]> = [
  ['50', 0.97, 0.16],
  ['100', 0.93, 0.30],
  ['200', 0.86, 0.48],
  ['300', 0.77, 0.70],
  ['400', 0.66, 0.92],
  ['500', 0.56, 1.0],
  ['600', 0.48, 0.96],
  ['700', 0.40, 0.84],
  ['800', 0.32, 0.68],
  ['900', 0.24, 0.50],
  ['950', 0.16, 0.35],
];

export interface ScaleEntry {
  step: string;
  hex: string;
  oklch: string;
}

export function generateOklchScale(baseHex: string): ScaleEntry[] {
  const base = culori.converter('oklch')(culori.parse(baseHex) || '#2563eb');
  const h = base?.h ?? 255;
  const cBase = Math.max(0.02, base?.c ?? 0.16);
  const toHex = culori.formatHex;
  return SCALE_STOPS.map(([step, l, cMul]) => {
    const raw = { mode: 'oklch' as const, l, c: cBase * cMul, h };
    const clamped = culori.clampChroma(raw, 'oklch');
    const hex = toHex(clamped) || '#2563eb';
    return {
      step,
      hex,
      oklch: `oklch(${r(l * 100, 1)}% ${r(clamped.c, 4)} ${r(h, 1)})`,
    };
  });
}

export type HarmonyKind = 'complementary' | 'analogous' | 'triadic' | 'split' | 'tetradic';

export function generateHarmony(baseHex: string, kind: HarmonyKind): string[] {
  const base = culori.converter('oklch')(culori.parse(baseHex) || '#2563eb');
  const h = base?.h ?? 255;
  const l = base?.l ?? 0.56;
  const c = base?.c ?? 0.16;
  const offsets: Record<HarmonyKind, number[]> = {
    complementary: [0, 180],
    analogous: [-30, 0, 30],
    triadic: [0, 120, 240],
    split: [0, 150, 210],
    tetradic: [0, 90, 180, 270],
  };
  return offsets[kind].map((d) => {
    const col = culori.clampChroma({ mode: 'oklch' as const, l, c, h: (h + d + 360) % 360 }, 'oklch');
    return culori.formatHex(col) || baseHex;
  });
}

export function simulateCvd(hex: string): Array<{ label: string; hex: string }> {
  const parsed = culori.parse(hex) || culori.parse('#2563eb')!;
  const def = culori.filterDeficiencyDeuter(1)(parsed);
  const prot = culori.filterDeficiencyProt(1)(parsed);
  const trit = culori.filterDeficiencyTrit(1)(parsed);
  return [
    { label: 'Normal', hex: culori.formatHex(parsed) || hex },
    { label: 'Deuteranopia', hex: culori.formatHex(def) || hex },
    { label: 'Protanopia', hex: culori.formatHex(prot) || hex },
    { label: 'Tritanopia', hex: culori.formatHex(trit) || hex },
  ];
}

export function exportDesignTokens(
  format: 'css' | 'tw4' | 'tw3' | 'scss' | 'json',
  tokens: { primary: string; accent: string; bg: string; surface: string; text: string; radius: number; fontScale: number },
  scale: ScaleEntry[],
): string {
  const pOklch = inspectColor(tokens.primary).oklch;
  const aOklch = inspectColor(tokens.accent).oklch;
  if (format === 'tw4') {
    return `@import "tailwindcss";\n\n@theme {\n  --color-brand: ${pOklch};\n  --color-accent: ${aOklch};\n${scale.map((s) => `  --color-brand-${s.step}: ${s.oklch};`).join('\n')}\n  --radius-card: ${tokens.radius}px;\n}`;
  }
  if (format === 'tw3') {
    return `// tailwind.config.js\nexport default {\n  theme: {\n    extend: {\n      colors: {\n        brand: {\n${scale.map((s) => `          '${s.step}': '${s.hex}',`).join('\n')}\n        },\n        accent: '${tokens.accent}',\n      },\n      borderRadius: { card: '${tokens.radius}px' },\n    },\n  },\n};`;
  }
  if (format === 'scss') {
    return `$color-primary: ${tokens.primary};\n$color-accent: ${tokens.accent};\n$color-bg: ${tokens.bg};\n$color-surface: ${tokens.surface};\n$color-text: ${tokens.text};\n$radius-card: ${tokens.radius}px;\n${scale.map((s) => `$brand-${s.step}: ${s.hex};`).join('\n')}`;
  }
  if (format === 'json') {
    return JSON.stringify(
      {
        color: {
          brand: Object.fromEntries(scale.map((s) => [s.step, { $value: s.hex, $type: 'color', oklch: s.oklch }])),
          accent: { $value: tokens.accent, $type: 'color', oklch: aOklch },
          surface: { $value: tokens.surface, $type: 'color' },
          background: { $value: tokens.bg, $type: 'color' },
          text: { $value: tokens.text, $type: 'color' },
        },
        dimension: { radiusCard: { $value: `${tokens.radius}px`, $type: 'dimension' } },
        typography: { modularRatio: { $value: tokens.fontScale, $type: 'number' } },
      },
      null,
      2,
    );
  }
  return `:root {\n  --color-primary: ${tokens.primary};\n  --color-primary-oklch: ${pOklch};\n  --color-accent: ${tokens.accent};\n  --color-bg: ${tokens.bg};\n  --color-surface: ${tokens.surface};\n  --color-text: ${tokens.text};\n  --radius-card: ${tokens.radius}px;\n${scale.map((s) => `  --brand-${s.step}: ${s.oklch};`).join('\n')}\n}`;
}
