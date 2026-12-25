// What the browser keeps, so that nothing is lost on a reload: the project and how the stage is set. Nothing is sent anywhere.
import type { Library, Project, StageLook } from '../types.ts';
import { modIdOf } from '../model/names.ts';
import { fromFile, readProject, toFile } from '../model/share.ts';

const PROJECT = 'effect-builder:project';
const LOOK = 'effect-builder:look';
// A project with pictures of one's own does not fit localStorage. It is kept in IndexedDB (database "effect-builder", store "draft",
// key "project"), and under PROJECT stands only this word that says so.
const ELSEWHERE = 'indexeddb';
const DATABASE = 'effect-builder', STORE = 'draft', DRAFT = 'project';

const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string, value: string): boolean => {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    // full, or the browser does not allow it
    return false;
  }
};

/** Whether this browser keeps anything at all: some do not in a private window. */
export function canKeep(): boolean {
  const key = 'effect-builder:try';
  if (!write(key, '1')) return false;
  localStorage.removeItem(key);
  return true;
}
/** One request on the draft's store. Resolves when it is done for good. */
function draft<T>(mode: IDBTransactionMode, use: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(DATABASE, 1);
    open.onupgradeneeded = () => open.result.createObjectStore(STORE);
    open.onerror = open.onblocked = () => reject(open.error);
    open.onsuccess = () => {
      const base = open.result;
      // what is thrown in here would reach nobody, and whoever waits would wait forever
      try {
        const work = base.transaction(STORE, mode), request = use(work.objectStore(STORE));
        work.oncomplete = () => (base.close(), resolve(request.result));
        work.onerror = work.onabort = () => (base.close(), reject(work.error));
      } catch (error) {
        base.close();
        reject(error);
      }
    };
  });
}
const soon = <T>(value: Promise<T>): Promise<T | undefined> => Promise.race([value, new Promise<undefined>((done) => setTimeout(done, 4000))]);
// Read before the page starts, so that keptProject can answer at once. undefined: it could not be read; null: there is none any more.
const early: unknown = read(PROJECT) === ELSEWHERE ? await soon(draft('readonly', (s) => s.get(DRAFT)).then((kept: unknown) => kept ?? null)).catch(() => undefined) : null;
/** There may be a draft in IndexedDB that could not be read: nothing is written over the word that points to it. */
export const unread = early === undefined;

let writing: Promise<boolean> = Promise.resolve(true), failed = false;
/** whether IndexedDB may hold a draft, and the number of the last keepProject */
let drafted = read(PROJECT) === ELSEWHERE, latest = 0;

/** Keeps the project. false: this browser did not (keptLater says it for what goes to IndexedDB, which takes a moment). */
export function keepProject(project: Project): boolean {
  if (unread) return false;
  const mine = ++latest;
  if (!Object.keys(project.pictures ?? {}).length) {
    const kept = write(PROJECT, toFile(project));
    // behind a write that is under way; the draft is not read any more, so it does not matter if it stays
    if (kept && drafted) {
      drafted = false;
      writing = writing.then(() => draft('readwrite', (s) => s.delete(DRAFT))).then(() => true, () => true);
    }
    failed = false;
    return kept;
  }
  if (typeof indexedDB === 'undefined') return false;
  drafted = true;
  writing = writing
    .then(() => draft('readwrite', (s) => s.put(project, DRAFT)))
    // The word only once the draft is there: until then the last one without pictures stays. Not when something newer was kept since.
    .then(() => mine !== latest || write(PROJECT, ELSEWHERE), () => false)
    .then((kept) => ((failed = !kept), kept));
  return !failed;
}
/** Whether the last keepProject got there. */
export const keptLater = (): Promise<boolean> => writing;

export function keptProject(library: Library): Project | null {
  const text = read(PROJECT);
  if (text === ELSEWHERE) return early ? readProject(library, early).project : null;
  return text ? fromFile(library, text).project : null;
}

const SKIES: readonly string[] = ['day', 'night', 'black'], FIGURES: readonly string[] = ['person', 'animal', 'none'];
export const keepLook = (look: Pick<StageLook, 'sky' | 'figure'>): void => void write(LOOK, JSON.stringify({ sky: look.sky, figure: look.figure }));
export function keptLook(): Pick<StageLook, 'sky' | 'figure'> {
  const look = { sky: 'night', figure: 'person' } as Pick<StageLook, 'sky' | 'figure'>;
  try {
    const kept = JSON.parse(read(LOOK) ?? '{}') as Record<string, string>;
    if (SKIES.includes(kept.sky)) look.sky = kept.sky as StageLook['sky'];
    if (FIGURES.includes(kept.figure)) look.figure = kept.figure as StageLook['figure'];
  } catch {
    // somebody else wrote it
  }
  return look;
}

const MOD = 'effect-builder:mod';
/** The id somebody gave their mod, for the code of the export. */
export const keepMod = (id: string): void => void write(MOD, id);
export const keptMod = (): string => modIdOf(read(MOD) ?? '');
