import type { WorkbookState } from './types';

const DB_NAME = 'isk-data-studio-v5';
const STORE_NAME = 'workspace';
const KEY_ACTIVE = 'active_workbook';

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE_NAME)) {
          req.result.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveWorkbook(state: WorkbookState): Promise<void> {
  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(state, KEY_ACTIVE);
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); resolve(); };
    } catch {
      db.close();
      resolve();
    }
  });
}

export async function loadWorkbook(): Promise<WorkbookState | null> {
  const db = await openDb();
  if (!db) return null;
  return await new Promise<WorkbookState | null>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(KEY_ACTIVE);
      req.onsuccess = () => {
        const res = req.result as WorkbookState | undefined;
        db.close();
        if (res && Array.isArray(res.sheets) && res.sheets.length > 0) resolve(res);
        else resolve(null);
      };
      req.onerror = () => { db.close(); resolve(null); };
    } catch {
      db.close();
      resolve(null);
    }
  });
}
