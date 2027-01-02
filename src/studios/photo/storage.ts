import { Adjustments, BgMode, HistoryEntry, Layer, SerializedLayer } from './types';

const DB_NAME = 'isk_photo_studio_pro_v5';
const DB_VER = 1;
const STORE = 'autosave';
const KEY_CURRENT = 'current_doc';

export interface SavedDocRecord {
  version: 5;
  savedAt: number;
  docW: number;
  docH: number;
  bgMode: BgMode;
  adj: Adjustments;
  selId: string | null;
  layers: SerializedLayer[];
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VER);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function canvasToBlob(c: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => c.toBlob((b) => resolve(b), 'image/png'));
}

export async function blobToCanvas(blob: Blob): Promise<HTMLCanvasElement> {
  if (typeof createImageBitmap === 'function') {
    const bmp = await createImageBitmap(blob);
    const c = document.createElement('canvas');
    c.width = bmp.width; c.height = bmp.height;
    c.getContext('2d')!.drawImage(bmp, 0, 0);
    bmp.close?.();
    return c;
  }
  const url = URL.createObjectURL(blob);
  const im = await new Promise<HTMLImageElement>((res, rej) => {
    const el = new Image();
    el.onload = () => res(el);
    el.onerror = rej;
    el.src = url;
  });
  const c = document.createElement('canvas');
  c.width = im.naturalWidth; c.height = im.naturalHeight;
  c.getContext('2d')!.drawImage(im, 0, 0);
  URL.revokeObjectURL(url);
  return c;
}

export async function dataUrlToCanvas(dataUrl: string): Promise<HTMLCanvasElement> {
  const im = await new Promise<HTMLImageElement>((res, rej) => {
    const el = new Image();
    el.onload = () => res(el);
    el.onerror = rej;
    el.src = dataUrl;
  });
  const c = document.createElement('canvas');
  c.width = im.naturalWidth; c.height = im.naturalHeight;
  c.getContext('2d')!.drawImage(im, 0, 0);
  return c;
}

/** Serialize layers with binary Blobs (much faster & smaller than base64 PNG strings) */
export async function serializeLayersAsBlobs(layers: Layer[]): Promise<SerializedLayer[]> {
  const out: SerializedLayer[] = [];
  for (const l of layers) {
    const { canvas, mask, smartSource, ...rest } = l;
    const item: SerializedLayer = { ...rest };
    if (canvas) item.canvasBlob = await canvasToBlob(canvas);
    if (mask) item.maskBlob = await canvasToBlob(mask);
    if (smartSource) item.smartSourceBlob = await canvasToBlob(smartSource);
    out.push(item);
  }
  return out;
}

export async function deserializeLayers(serialized: SerializedLayer[]): Promise<Layer[]> {
  const out: Layer[] = [];
  for (const s of serialized) {
    const { canvasBlob, maskBlob, smartSourceBlob, dataUrl, maskDataUrl, smartSourceDataUrl, ...rest } = s;
    const l: Layer = { ...rest };
    if (canvasBlob) l.canvas = await blobToCanvas(canvasBlob);
    else if (dataUrl) l.canvas = await dataUrlToCanvas(dataUrl);
    if (maskBlob) l.mask = await blobToCanvas(maskBlob);
    else if (maskDataUrl) l.mask = await dataUrlToCanvas(maskDataUrl);
    if (smartSourceBlob) l.smartSource = await blobToCanvas(smartSourceBlob);
    else if (smartSourceDataUrl) l.smartSource = await dataUrlToCanvas(smartSourceDataUrl);
    out.push(l);
  }
  return out;
}

export async function snapshotToHistory(
  label: string,
  docW: number,
  docH: number,
  bgMode: BgMode,
  adj: Adjustments,
  selId: string | null,
  layers: Layer[],
): Promise<HistoryEntry> {
  return {
    label,
    docW,
    docH,
    bgMode,
    adj: JSON.parse(JSON.stringify(adj)),
    selId,
    layers: await serializeLayersAsBlobs(layers),
  };
}

export async function autosaveDocument(rec: SavedDocRecord): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(rec, KEY_CURRENT);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Gracefully skip if IndexedDB is blocked in private mode
  }
}

export async function loadAutosavedDocument(): Promise<SavedDocRecord | null> {
  try {
    const db = await openDB();
    const rec = await new Promise<SavedDocRecord | null>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).get(KEY_CURRENT);
      req.onsuccess = () => resolve((req.result as SavedDocRecord) || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return rec;
  } catch {
    return null;
  }
}

export async function clearAutosavedDocument(): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).delete(KEY_CURRENT);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {}
}
