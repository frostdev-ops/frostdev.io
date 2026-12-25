// What the browser keeps, so that nothing is lost on a reload: the project and how the stage is set. Nothing is sent anywhere.
import type { Library, Project, Sky } from '../types.ts';
import { actorOf, ANIMAL, PERSON, SKIES, withStage } from '../model/staging.ts';
import { modIdOf } from '../model/names.ts';
import { fromFile, readProject, toFile } from '../model/share.ts';

const PROJECT = 'effect-builder:project';
/** how the stage was set before it was a part of the project */
const LOOK = 'effect-builder:look';
// A project with pictures of one's own does not fit localStorage. It is kept in IndexedDB (database "effect-builder", store "draft",
// key "project"), and under PROJECT stands only this word that says so, or the word and what was changed right before the page was left.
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
const elsewhere = (text: string | null): boolean => text?.startsWith(ELSEWHERE) ?? false;
// Read before the page starts, so that keptProject can answer at once. undefined: it could not be read; null: there is none any more.
const early: unknown = elsewhere(read(PROJECT)) ? await soon(draft('readonly', (s) => s.get(DRAFT)).then((kept: unknown) => kept ?? null)).catch(() => undefined) : null;
/** There may be a draft in IndexedDB that could not be read: nothing is written over the word that points to it. */
export const unread = early === undefined;

let writing: Promise<boolean> = Promise.resolve(true), failed = false;
/** whether IndexedDB may hold a draft, and the number of the last keepProject */
let drafted = elsewhere(read(PROJECT)), latest = 0;
/** the last project that is in IndexedDB for certain */
let there: Project | null = null;

/** Keeps the project. false: this browser did not (keptLater says it for what goes to IndexedDB, which takes a moment). */
export function keepProject(project: Project): boolean {
  if (unread) return false;
  const mine = ++latest;
  if (!Object.keys(project.pictures ?? {}).length) {
    const kept = write(PROJECT, toFile(project));
    // behind a write that is under way; the draft is not read any more, so it does not matter if it stays
    if (kept && drafted) {
      drafted = false;
      there = null;
      writing = writing.then(() => draft('readwrite', (s) => s.delete(DRAFT))).then(() => true, () => true);
    }
    failed = false;
    return kept;
  }
  drafted = true;
  writing = writing
    .then(() => draft('readwrite', (s) => s.put(project, DRAFT)))
    .then(() => void (there = project))
    // The word only once the draft is there: until then the last one without pictures stays. Not when something newer was kept since.
    .then(() => mine !== latest || write(PROJECT, ELSEWHERE), () => false)
    .then((kept) => ((failed = !kept), kept));
  return !failed;
}
/** Whether the last keepProject got there. */
export const keptLater = (): Promise<boolean> => writing;

const hasNewPicture = (project: Project): boolean => Object.entries(project.pictures ?? {}).some(([path, p]) => there?.pictures?.[path]?.png !== p.png);
/** A picture that is not in IndexedDB yet is lost when the page is left before it got there: such a project is kept without waiting for more. */
export const isUrgent = (project: Project): boolean => !failed && hasNewPicture(project);
/** The page may be gone before IndexedDB is done. The pictures are there since the last time, so all else is written beside the word, at once. */
export function leaveProject(project: Project): void {
  const own = Object.entries(project.pictures ?? {});
  if (unread || !own.length || project === there || hasNewPicture(project)) return;
  write(PROJECT, ELSEWHERE + JSON.stringify({ ...project, pictures: Object.fromEntries(own.map(([path, p]) => [path, { ...p, png: p.png.length }])) }));
}
/** What was changed last, with the pictures of the draft. Only the draft when they do not belong together: another tab may have written it. */
function lastOf(kept: unknown, changed: string): unknown {
  if (!changed) return kept;
  try {
    const last = JSON.parse(changed), had = (kept as Project).pictures ?? {};
    for (const [path, p] of Object.entries<{ png: unknown }>(last.pictures)) {
      if (!Object.hasOwn(had, path) || had[path].png.length !== p.png) return kept;
      p.png = had[path].png;
    }
    return last;
  } catch {
    return kept;
  }
}
export function keptProject(library: Library): Project | null {
  const text = read(PROJECT);
  if (!text) return null;
  if (!elsewhere(text)) return fromFile(library, text).project;
  return early ? (there = readProject(library, lastOf(early, text.slice(ELSEWHERE.length))).project) : null;
}

/** The sky and the figure somebody chose while these were kept beside the project: they go into it, once. */
export function withOldLook(project: Project): Project {
  const text = read(LOOK);
  if (text === null) return project;
  try {
    localStorage.removeItem(LOOK);
    if (project.stage) return project;
    const { sky, figure } = JSON.parse(text) as Record<string, string>, model = { person: PERSON, animal: ANIMAL }[figure];
    return withStage(project, { ...(SKIES.includes(sky as Sky) ? { sky: sky as Sky } : {}), ...(model ? { caster: actorOf(model) } : figure === 'none' ? { caster: null } : {}) });
  } catch {
    // somebody else wrote it
    return project;
  }
}
const NO_DESKTOP = 'effect-builder:no-desktop';
/** Whether the line about the program for the desktop was sent away. */
export const desktopSentAway = (): boolean => read(NO_DESKTOP) !== null;
export const sendDesktopAway = (): void => void write(NO_DESKTOP, '1');

const MOD = 'effect-builder:mod';
/** The id somebody gave their mod, for the code of the export. */
export const keepMod = (id: string): void => void write(MOD, id);
export const keptMod = (): string => modIdOf(read(MOD) ?? '');
