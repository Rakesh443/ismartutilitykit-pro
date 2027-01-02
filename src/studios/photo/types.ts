export type BlendMode =
  | 'source-over'
  | 'multiply'
  | 'screen'
  | 'overlay'
  | 'darken'
  | 'lighten'
  | 'color-dodge'
  | 'color-burn'
  | 'hard-light'
  | 'soft-light'
  | 'difference'
  | 'exclusion'
  | 'hue'
  | 'saturation'
  | 'color'
  | 'luminosity';

export const BLEND_MODES: BlendMode[] = [
  'source-over', 'multiply', 'screen', 'overlay', 'darken', 'lighten',
  'color-dodge', 'color-burn', 'hard-light', 'soft-light', 'difference',
  'exclusion', 'hue', 'saturation', 'color', 'luminosity',
];

export const BLEND_LABEL: Record<BlendMode, string> = {
  'source-over': 'Normal', multiply: 'Multiply', screen: 'Screen', overlay: 'Overlay',
  darken: 'Darken', lighten: 'Lighten', 'color-dodge': 'Color Dodge', 'color-burn': 'Color Burn',
  'hard-light': 'Hard Light', 'soft-light': 'Soft Light', difference: 'Difference',
  exclusion: 'Exclusion', hue: 'Hue', saturation: 'Saturation', color: 'Color', luminosity: 'Luminosity',
};

export type FxMode = 'none' | 'bw' | 'sepia' | 'invert' | 'duotone' | 'sketch' | 'pixel' | 'posterize';
export type CurveChannel = 'master' | 'r' | 'g' | 'b';
export type HslBandKey = 'red' | 'orange' | 'yellow' | 'green' | 'aqua' | 'blue' | 'purple' | 'magenta';

export interface HslBandAdj {
  h: number; // -100..100
  s: number; // -100..100
  l: number; // -100..100
}

export interface ColorWheel {
  r: number; // -100..100
  g: number;
  b: number;
  lum: number; // -100..100
}

export interface Lut3D {
  name: string;
  size: number;
  data: Float32Array; // size^3 * 3 RGB values in [0,1]
}

export interface Adjustments {
  exposure: number;
  brightness: number;
  contrast: number;
  saturation: number;
  vibrance: number;
  temp: number;
  tint: number;
  hue: number;
  shadows: number;
  highlights: number;
  clarity: number;
  sharpness: number;
  blur: number;
  vignette: number;
  grain: number;
  fade: number;
  fx: FxMode;
  duo1: string;
  duo2: string;
  posterize: number;
  pixelate: number;
  // RGB + Master 5-point curves
  curves: {
    master: number[];
    r: number[];
    g: number[];
    b: number[];
  };
  // Levels
  levels: {
    black: number; // 0..253
    gamma: number; // 0.2..3.0
    white: number; // 2..255
    outBlack: number; // 0..255
    outWhite: number; // 0..255
  };
  // 8-band HSL mixer
  hsl: Record<HslBandKey, HslBandAdj>;
  // 3-way color wheels (Lift / Gamma / Gain)
  wheels: {
    shadows: ColorWheel;
    midtones: ColorWheel;
    highlights: ColorWheel;
  };
  // Optional .cube 3D LUT strength (0..100)
  lutStrength: number;
}

export const HSL_BANDS: { key: HslBandKey; label: string; center: number; color: string }[] = [
  { key: 'red', label: 'Red', center: 0, color: '#ef4444' },
  { key: 'orange', label: 'Orange', center: 30, color: '#f97316' },
  { key: 'yellow', label: 'Yellow', center: 60, color: '#eab308' },
  { key: 'green', label: 'Green', center: 120, color: '#22c55e' },
  { key: 'aqua', label: 'Aqua', center: 180, color: '#06b6d4' },
  { key: 'blue', label: 'Blue', center: 225, color: '#3b82f6' },
  { key: 'purple', label: 'Purple', center: 270, color: '#8b5cf6' },
  { key: 'magenta', label: 'Magenta', center: 315, color: '#ec4899' },
];

export interface LayerStyle {
  shadowOn?: boolean;
  shadowColor?: string;
  shadowBlur?: number;
  shadowX?: number;
  shadowY?: number;
  strokeOn?: boolean;
  strokeColor?: string;
  strokeSize?: number;
  glowOn?: boolean;
  glowColor?: string;
  glowBlur?: number;
}

export type LayerType = 'raster' | 'text' | 'shape' | 'fill' | 'group' | 'adjustment';

export interface Layer {
  id: string;
  name: string;
  type: LayerType;
  visible: boolean;
  locked: boolean;
  opacity: number; // 0..1
  blend: BlendMode;
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number; // degrees
  flipH?: boolean;
  flipV?: boolean;
  // Grouping & clipping
  parentId?: string | null;
  expanded?: boolean;
  clipped?: boolean; // clip to layer directly below
  // Optional grayscale pixel mask (white = visible, black = hidden)
  mask?: HTMLCanvasElement | null;
  maskEnabled?: boolean;
  maskInverted?: boolean;
  // Layer styles
  style?: LayerStyle;
  // Smart Object (non-destructive source + live filters)
  isSmartObject?: boolean;
  smartSource?: HTMLCanvasElement;
  smartFilter?: { blur?: number; grayscale?: boolean };
  // Raster payload
  canvas?: HTMLCanvasElement;
  // Text payload
  text?: string;
  font?: string;
  size?: number;
  color?: string;
  bold?: boolean;
  italic?: boolean;
  align?: CanvasTextAlign;
  letterSpacing?: number;
  lineHeight?: number;
  textArc?: number; // -100..100 curve warp %
  // Shape payload
  shape?: 'rect' | 'ellipse' | 'arrow' | 'roundrect';
  fill?: string;
  stroke?: string;
  sw?: number;
  fillOn?: boolean;
  radius?: number;
  // Adjustment layer payload (partial overrides applied non-destructively to layers below)
  adjData?: Partial<Adjustments>;
}

export const RAW_EXT_RE = /\.(dng|cr2|cr3|nef|nrw|arw|sr2|srf|raf|orf|ori|rw2|rwl|pef|ptx|srw|3fr|iiq|erf|mef|mos|gpr)$/i;

export type ToolId =
  | 'move'
  | 'marquee-rect'
  | 'marquee-ellipse'
  | 'lasso'
  | 'wand'
  | 'crop'
  | 'brush'
  | 'eraser'
  | 'clone'
  | 'heal'
  | 'dodge'
  | 'burn'
  | 'sponge'
  | 'smudge'
  | 'blurbrush'
  | 'gradient'
  | 'bucket'
  | 'text'
  | 'rect'
  | 'ellipse'
  | 'arrow'
  | 'pixelbox'
  | 'dropper'
  | 'pen'
  | 'sam';

export interface BrushState {
  size: number;
  color: string;
  bgColor: string;
  opacity: number; // 0.05..1
  hardness: number; // 0..1
  wandTol: number;
  wandContiguous: boolean;
  feather: number;
  gradientType: 'linear' | 'radial' | 'conic';
  retouchStrength: number; // 0.05..1
  font: string;
  fontSize: number;
  cloneSrc: { x: number; y: number } | null;
}

export interface WatermarkConfig {
  on: boolean;
  text: string;
  pos: 'br' | 'bl' | 'tr' | 'tl' | 'tile';
  opacity: number;
  color: string;
  size: number;
}

export type BgMode = 'transparent' | 'white' | 'dark';
export type MockupMode = 'none' | 'macos' | 'phone';
export type PanelTab = 'adjust' | 'color' | 'layers' | 'fx' | 'ai' | 'transform';

export interface DocMeta {
  filename?: string;
  format?: string;
  exif?: Record<string, unknown> | null;
}

export interface HistoryEntry {
  label: string;
  docW: number;
  docH: number;
  bgMode: BgMode;
  adj: Adjustments;
  selId: string | null;
  layers: SerializedLayer[];
}

export interface SerializedLayer extends Omit<Layer, 'canvas' | 'mask' | 'smartSource'> {
  canvasBlob?: Blob | null;
  maskBlob?: Blob | null;
  smartSourceBlob?: Blob | null;
  dataUrl?: string;
  maskDataUrl?: string;
  smartSourceDataUrl?: string;
}

export function createDefaultHsl(): Record<HslBandKey, HslBandAdj> {
  return {
    red: { h: 0, s: 0, l: 0 },
    orange: { h: 0, s: 0, l: 0 },
    yellow: { h: 0, s: 0, l: 0 },
    green: { h: 0, s: 0, l: 0 },
    aqua: { h: 0, s: 0, l: 0 },
    blue: { h: 0, s: 0, l: 0 },
    purple: { h: 0, s: 0, l: 0 },
    magenta: { h: 0, s: 0, l: 0 },
  };
}

export function defaultAdjustments(): Adjustments {
  return {
    exposure: 0,
    brightness: 0,
    contrast: 0,
    saturation: 0,
    vibrance: 0,
    temp: 0,
    tint: 0,
    hue: 0,
    shadows: 0,
    highlights: 0,
    clarity: 0,
    sharpness: 0,
    blur: 0,
    vignette: 0,
    grain: 0,
    fade: 0,
    fx: 'none',
    duo1: '#1e1b4b',
    duo2: '#facc15',
    posterize: 6,
    pixelate: 10,
    curves: {
      master: [0, 64, 128, 192, 255],
      r: [0, 64, 128, 192, 255],
      g: [0, 64, 128, 192, 255],
      b: [0, 64, 128, 192, 255],
    },
    levels: {
      black: 0,
      gamma: 1,
      white: 255,
      outBlack: 0,
      outWhite: 255,
    },
    hsl: createDefaultHsl(),
    wheels: {
      shadows: { r: 0, g: 0, b: 0, lum: 0 },
      midtones: { r: 0, g: 0, b: 0, lum: 0 },
      highlights: { r: 0, g: 0, b: 0, lum: 0 },
    },
    lutStrength: 100,
  };
}

export const PRESETS: Record<string, Partial<Adjustments>> = {
  Natural: {},
  'Auto Vivid': { contrast: 14, vibrance: 24, shadows: 14, clarity: 18, sharpness: 15 },
  Cinematic: { contrast: 18, temp: -14, shadows: -10, highlights: -16, vignette: 35, fade: 12 },
  'Teal & Orange': {
    contrast: 16,
    shadows: -6,
    wheels: {
      shadows: { r: -18, g: 6, b: 22, lum: -4 },
      midtones: { r: 6, g: 0, b: -4, lum: 0 },
      highlights: { r: 22, g: 8, b: -16, lum: 4 },
    },
  },
  'Warm Film': { temp: 26, tint: 6, saturation: -8, fade: 22, grain: 14, vignette: 24 },
  'Moody B&W': { fx: 'bw', contrast: 28, shadows: -14, clarity: 22, vignette: 30, grain: 12 },
  Vintage: { fx: 'sepia', fade: 24, contrast: -6, vignette: 38, grain: 18 },
  Cyberpunk: { fx: 'duotone', duo1: '#1e1b4b', duo2: '#ec4899', contrast: 20 },
  Blueprint: { fx: 'sketch', contrast: 12 },
  Retro8Bit: { fx: 'pixel', pixelate: 8, posterize: 5 },
};

export function uid(prefix = 'L'): string {
  return prefix + Math.random().toString(36).slice(2, 9);
}

export function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export function cloneAdj(a: Adjustments): Adjustments {
  return JSON.parse(JSON.stringify(a));
}
