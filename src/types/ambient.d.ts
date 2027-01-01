declare module '*.css';

declare module 'utif2' {
  export interface IFD {
    width: number;
    height: number;
    [k: string]: unknown;
  }
  export function decode(buf: ArrayBuffer): IFD[];
  export function decodeImage(buf: ArrayBuffer, ifd: IFD): void;
  export function toRGBA8(ifd: IFD): Uint8Array;
  export function encodeImage(rgba: Uint8Array | Uint8ClampedArray, w: number, h: number): ArrayBuffer;
}

declare module 'libheif-js/libheif-wasm/libheif-bundle.mjs' {
  export interface HeifImage {
    get_width: () => number;
    get_height: () => number;
    display: (
      imageData: { data: Uint8ClampedArray; width: number; height: number },
      cb: (displayData: { data: Uint8ClampedArray } | null) => void,
    ) => void;
    free?: () => void;
  }
  export interface HeifDecoder {
    decode: (data: Uint8Array) => HeifImage[];
  }
  export interface LibHeifModule {
    HeifDecoder: new () => HeifDecoder;
  }
  export default function initLibHeif(): LibHeifModule;
}
