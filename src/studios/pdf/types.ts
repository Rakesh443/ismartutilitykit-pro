export type PdfToolId =
  | 'select'
  | 'text'
  | 'highlight'
  | 'redact'
  | 'rect'
  | 'ink'
  | 'sign'
  | 'form-text'
  | 'form-check'
  | 'form-select';

export type PdfTabId = 'edit' | 'forms' | 'ocr' | 'sec' | 'opt' | 'info';

export interface PdfPageRef {
  id: string;
  /** Index into sources[] array (or -1 for inserted blank page) */
  sourceIdx: number;
  /** 0-based page index inside that source PDF */
  srcPageIdx: number;
  /** Additional user rotation in degrees (0, 90, 180, 270) */
  rotate: number;
  widthPt: number;
  heightPt: number;
  isBlank?: boolean;
}

export interface PdfAnnotation {
  id: string;
  pageId: string;
  kind: 'text' | 'highlight' | 'redact' | 'rect' | 'ink' | 'sign';
  /** Normalized 0..1 coordinates relative to displayed page box */
  x: number;
  y: number;
  w: number;
  h: number;
  text?: string;
  color: string;
  size?: number;
  opacity?: number;
  lineWidth?: number;
  dataUrl?: string;
  points?: { x: number; y: number }[];
}

export interface PdfFormField {
  id: string;
  pageId: string;
  kind: 'text' | 'checkbox' | 'dropdown';
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  defaultVal: string;
  options: string[];
  required: boolean;
}

export interface PdfMetaState {
  title: string;
  author: string;
  subject: string;
  keywords: string;
  scrubMeta: boolean;
}

export interface PdfStampConfig {
  headerOn: boolean;
  headerText: string;
  footerPageNums: boolean;
  batesPrefix: string;
  batesStart: number;
  watermarkText: string;
  watermarkOpacity: number;
}

export interface PdfOcrOverlayLine {
  pageId: string;
  text: string;
  /** Normalized 0..1 box */
  x: number;
  y: number;
  w: number;
  h: number;
}

export function puid(prefix = 'p'): string {
  return prefix + Math.random().toString(36).slice(2, 9);
}

export function hexToRgb01(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h.padEnd(6, '0');
  return [
    parseInt(full.slice(0, 2), 16) / 255,
    parseInt(full.slice(2, 4), 16) / 255,
    parseInt(full.slice(4, 6), 16) / 255,
  ];
}
