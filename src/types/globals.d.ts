export interface ToolContext {
  toast: (msg: string) => void;
  downloadBlob: (blob: Blob, filename: string) => void;
  downloadText: (text: string, filename: string, mime?: string) => void;
  esc: (s: unknown) => string;
  fmtBytes: (n: number) => string;
  droppedFile: File | null;
  handoff: unknown;
  sendTo: (targetToolId: string, data: unknown) => void;
  navigate: (hash: string) => void;
  toggleFullscreen: (force?: boolean) => void;
}

export type ToolRunner = (container: HTMLElement, ctx: ToolContext) => void | Promise<void>;

declare global {
  interface Window {
    PK_TOOLS: Record<string, ToolRunner>;
    PK_SHELL?: {
      toggleToolFullscreen: (force?: boolean) => void;
      isFullscreen: () => boolean;
    };
    JSZip?: new () => {
      file: (name: string, data: Blob | ArrayBuffer | Uint8Array | string) => void;
      generateAsync: (opts: { type: 'blob' }) => Promise<Blob>;
    };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    PDFLib?: any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    pdfjsLib?: any;
  }
}
