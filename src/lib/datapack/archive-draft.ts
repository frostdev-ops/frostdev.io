import type { Settings } from './content.ts';

export interface ArchiveDraft {
  active: string;
  edits: [string, string][];
  settings: Settings;
  icon?: File | null;
}

let database: Promise<IDBDatabase> | undefined;
function connect(): Promise<IDBDatabase> {
  database ??= new Promise((resolve, reject) => {
    const open = indexedDB.open('kiln-data-pack-archive', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('draft');
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error);
    open.onblocked = () => reject(new Error('Browser storage is busy.'));
  });
  return database;
}

export async function readArchiveDraft(): Promise<{ source: File; draft: ArchiveDraft } | undefined> {
  const db = await connect();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('draft', 'readonly');
    const store = tx.objectStore('draft');
    const source = store.get('source');
    const draft = store.get('state');
    tx.oncomplete = () => resolve(source.result && draft.result ? { source: source.result, draft: draft.result } : undefined);
    tx.onabort = () => reject(tx.error);
  });
}

export async function saveArchiveDraft(draft: ArchiveDraft, source?: File): Promise<void> {
  const db = await connect();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('draft', 'readwrite');
    const store = tx.objectStore('draft');
    if (source) store.put(source, 'source');
    store.put(draft, 'state');
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
  });
}

export async function clearArchiveDraft(): Promise<void> {
  const db = await connect();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('draft', 'readwrite');
    tx.objectStore('draft').clear();
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
  });
}
