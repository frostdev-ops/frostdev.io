// The project as a file and as a link. Both come from anybody: every field and range is checked, what is too long is cut, and no
// name becomes a path. Without pictures of one's own the file is JSON; with them it is a zip of project.json and vfx/*.png.
import { deflateSync, strFromU8, strToU8, zipSync, type Zippable } from 'fflate';
import type { Library, OwnEffect, OwnPicture, Project, Where } from '../types.ts';
import { checkEffect, LIMITS, type Problem } from './block.ts';
import { fromBase64, PICTURE_LIMITS, toBase64 } from './import-picture.ts';
import { checkLayerKeys } from './keys.ts';
import { effectNamed } from './library.ts';
import { readMoment } from './moments.ts';
import { cleanName, isName, slugOf } from './names.ts';
import { pngSize, soundPng } from './png.ts';
import { formed, freeEffectName, freePicturePath, layerNames, makeStep, newProject, PLAIN, pngBytes } from './project.ts';
import { readStage, stageForLink } from './staging.ts';
import { inflated, unzipped } from './unpack.ts';
import { isObject, same } from './values.ts';

/** A block file, as text. */
export const MAX_FILE = 1 << 20;
/** A project's JSON: keyframes on many steps take more room than a block file. */
export const MAX_PROJECT = 4 << 20;
/** A project that is packed with its pictures. */
export const MAX_PACKED = 32 << 20;
/** A project as text with its pictures in it, which are a third longer there. */
export const MAX_TEXT = (MAX_PACKED / 2) * 3;
/** Values in a larger text. Each takes many times its two bytes in memory; a picture is one of them, however long it is. */
const MOST_VALUES = 2 << 20;
/** A longer link breaks in chats and mail programs; the project is then shared as a file. */
export const MAX_LINK = 8000;
const MAX_UNPACKED = 2 << 20;
export const MOST_STEPS = 200;
export const MOST_OWN = 64;
export const WHERES: readonly Where[] = ['aura', 'beam', 'blast', 'bolt', 'cast', 'cloud', 'column', 'cone', 'ground', 'hit', 'hole', 'orb', 'sky', 'wave'];

/** The project as JSON, pictures and all. What is saved to disk is projectFile's. */
export function toFile(project: Project): string {
  const { stage, ...rest } = formed(project), text = JSON.stringify(rest, null, 1);
  // the stage in one line at the end, as Glimmer for desktop writes it
  return stage ? `${text.slice(0, -2)},\n "stage": ${JSON.stringify(stage)}\n}\n` : `${text}\n`;
}

const PICTURE_PATH = /^vfx\/[A-Za-z0-9_-][A-Za-z0-9_.-]{0,47}\.png$/;
export interface SavedFile {
  name: string;
  type: string;
  bytes: string | Uint8Array<ArrayBuffer>;
}
/** The file to save: JSON, or with pictures of one's own a zip that "Open" takes back. */
export function projectFile(project: Project): SavedFile {
  const pictures = Object.entries(project.pictures ?? {});
  const stem = slugOf(project.name);
  if (!pictures.length) return { name: `${stem}.effect.json`, type: 'application/json', bytes: toFile(project) };
  const bare = Object.fromEntries(pictures.map(([path, { png: _, ...about }]) => [path, about]));
  // a PNG is packed already
  const { stage, ...rest } = formed(project);
  const entries: Zippable = { 'project.json': strToU8(JSON.stringify({ ...rest, pictures: bare, ...(stage ? { stage } : {}) }, null, 1) + '\n') };
  for (const [path, picture] of pictures) entries[path] = [fromBase64(picture.png), { level: 0 }];
  return { name: `${stem}.effect.zip`, type: 'application/zip', bytes: zipSync(entries) };
}

/** The same project without what is as usual, so that a link stays short. */
function small(project: Project): unknown {
  const steps = project.steps.map((step) => Object.fromEntries(Object.entries(step).filter(([k, v]) => !(k in PLAIN && same(v, PLAIN[k as keyof typeof PLAIN])))));
  return { ...project, steps };
}

const base64 = (bytes: Uint8Array): string => btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join('')).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
const bytesOf = (text: string): Uint8Array => Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));

const usesPictures = (project: Project): boolean =>
  Object.values(project.own).some((own) => (own.block.particles ?? []).some((l) => l.texture !== undefined && Object.hasOwn(project.pictures ?? {}, l.texture)));

const OWN_STAYS = 'Your own characters and models are not in it: a plain person stands there instead.';
const NO_ROOM = 'The stage and its movements are too much for a link and are not in it. Send the project file to share them.';
/** What goes after "#" in a link, or null when the project cannot go in one (whyNoLink says why). Keyframes go along, and what the figures of the
    stage do as far as there is room; pictures cannot. without: what had to stay out, to be said. */
export function linkFor(project: Project): { code: string | null; without?: string } {
  if (usesPictures(project)) return { code: null };
  const { pictures: _, stage: __, ...rest } = project, value = small(formed(rest)) as object;
  const packed = (v: object): string | null => { const link = 'p=' + base64(deflateSync(strToU8(JSON.stringify(v)), { level: 9 })); return link.length <= MAX_LINK ? link : null; };
  const bare = packed(value), { stage, without } = stageForLink(project), own = without ? { without: OWN_STAYS } : {};
  if (!bare || !stage) return { code: bare, ...(bare ? own : {}) };
  const whole = packed({ ...value, stage });
  return whole ? { code: whole, ...own } : { code: bare, without: NO_ROOM };
}
export const toLink = (project: Project): string | null => linkFor(project).code;
/** null: there is a link. */
export function whyNoLink(project: Project): string | null {
  if (usesPictures(project)) return 'A link cannot carry your own pictures. Send the project file instead.';
  return toLink(project) === null ? 'This project is too large for a link. Send the file instead.' : null;
}

export interface Read {
  project: Project | null;
  problems: Problem[];
}
const refused = (message: string): Read => ({ project: null, problems: [{ level: 'error', message }] });

const power = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 4 && n <= PICTURE_LIMITS.side && (n & (n - 1)) === 0;

/** A picture of a project file, or why it is not taken. */
export function readPicture(one: unknown): OwnPicture | string {
  if (!isObject(one) || typeof one.png !== 'string') return 'is missing';
  if (one.png.length > (PICTURE_LIMITS.bytes * 4) / 3 + 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(one.png) || one.png.length % 4) return 'is damaged';
  let width: number, height: number;
  try {
    const bytes = fromBase64(one.png);
    const size = pngSize(bytes);
    if (!size) return 'is not a PNG';
    ({ width, height } = size);
    if (!power(width) || !power(height)) return `is ${width} × ${height} points. Its sides have to be powers of two, ${PICTURE_LIMITS.side} at most`;
    if (!soundPng(bytes, PICTURE_LIMITS.side)) return 'is damaged';
  } catch {
    return 'is damaged';
  }
  const picture: OwnPicture = { width, height, blend: one.blend === 'additive' ? 'additive' : 'alpha', png: one.png };
  const grid = one.frames;
  if (isObject(grid)) {
    const count = (n: unknown, side: number): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 1 && side % n === 0;
    if (count(grid.columns, width) && count(grid.rows, height)) {
      const fps = typeof grid.fps === 'number' && grid.fps > 0 && grid.fps <= 1000 ? { fps: grid.fps } : {};
      picture.frames = { columns: grid.columns, rows: grid.rows, ...fps };
    }
  }
  return picture;
}

/** Whether a picture from elsewhere can have its path in this project. Capitals do not tell two files apart on Windows. */
export function canStay(project: Project, library: Library, path: string): boolean {
  const low = path.toLowerCase();
  return PICTURE_PATH.test(path) && isName(path.slice(4, -4)) && ![...Object.keys(library.files), ...Object.keys(project.pictures ?? {})].some((p) => p.toLowerCase() === low);
}

/** Makes a project of whatever was read. */
export function readProject(library: Library, value: unknown): Read {
  if (!isObject(value) || value.format === undefined) return refused('This is not a project of the Effect Builder.');
  if (value.format !== 1 && value.format !== 2 && value.format !== 3 && value.format !== 4) return refused('This project was made by a newer Effect Builder.');
  const problems: Problem[] = [];
  const warn = (message: string) => void (problems.length < 100 && problems.push({ level: 'warn', message }));
  let project = newProject(typeof value.name === 'string' ? value.name.slice(0, 200) : undefined);

  // pictures first: the effects name them. A path that is taken or odd gets another one.
  const moved = new Map<string, string>();
  const pictures = isObject(value.pictures) ? Object.entries(value.pictures) : [];
  if (pictures.length > PICTURE_LIMITS.pictures) warn(`A project holds ${PICTURE_LIMITS.pictures} pictures at most, so the rest is left out.`);
  let bytes = 0;
  for (const [key, one] of pictures.slice(0, PICTURE_LIMITS.pictures)) {
    const called = `The picture "${key.slice(0, 60)}"`;
    const picture = readPicture(one);
    if (typeof picture === 'string') {
      warn(`${called} ${picture}, so it is left out.`);
      continue;
    }
    bytes += pngBytes(picture);
    if (bytes > PICTURE_LIMITS.bytes) {
      warn(`The pictures of a project can be ${PICTURE_LIMITS.bytes >> 20} MB together, so the rest is left out.`);
      break;
    }
    const path = canStay(project, library, key) ? key : freePicturePath(project, library, key.slice(key.lastIndexOf('/') + 1, 200));
    moved.set(key, path);
    project = { ...project, pictures: { ...project.pictures, [path]: picture } };
  }

  const renamed = new Map<string, string>();
  const own = isObject(value.own) ? Object.entries(value.own) : [];
  if (own.length > MOST_OWN) warn(`A project holds ${MOST_OWN} effects of its own at most, so the rest is left out.`);
  for (const [key, one] of own.slice(0, MOST_OWN)) {
    if (!isObject(one)) {
      warn('One of the own effects is not readable, so it is left out.');
      continue;
    }
    const name = freeEffectName(project, library, isName(key) ? key : cleanName(key.slice(0, 200), 'my-effect'));
    renamed.set(key, name);
    const checked = checkEffect(one.block);
    for (const p of checked.problems) if (p.level !== 'error') warn(`"${name}": ${p.message}`);
    const layers = checked.effect.particles?.length ?? 0;
    const given = Array.isArray(one.names) ? one.names : [];
    const usual = layerNames(checked.effect);
    const effect: OwnEffect = {
      from: typeof one.from === 'string' && effectNamed(library, one.from) ? one.from : null,
      where: WHERES.includes(one.where as Where) ? (one.where as Where) : 'hit',
      fire: one.fire === true,
      block: checked.effect,
      names: checked.from.map((i, at) => cleanName(typeof given[i] === 'string' ? (given[i] as string).slice(0, 200) : null, usual[at])),
    };
    const off = Array.isArray(one.off) ? checked.from.flatMap((i, at) => ((one.off as unknown[]).includes(i) ? [at] : [])) : [];
    if (off.length && layers) effect.off = off;
    const keyed = Array.isArray(one.keys) ? one.keys : [];
    const keys = checked.from.map((i) => checkLayerKeys(keyed[i]) ?? null);
    if (keys.some(Boolean)) effect.keys = keys;
    for (const [at, layer] of (effect.block.particles ?? []).entries()) {
      if (layer.texture !== undefined && moved.has(layer.texture)) layer.texture = moved.get(layer.texture);
      if (keys[at] && layer.shader) {
        warn(`"${name}": layer ${at + 1} has keyframes and a motion of the library. It can only have one, so the motion is left out.`);
        delete layer.shader;
      }
    }
    project = { ...project, own: { ...project.own, [name]: effect } };
  }

  const steps = Array.isArray(value.steps) ? value.steps : [];
  if (steps.length > MOST_STEPS) warn(`A project holds ${MOST_STEPS} steps at most, so the rest is left out.`);
  const ids = new Set<string>();
  for (const one of steps.slice(0, MOST_STEPS)) {
    if (!isObject(one) || typeof one.use !== 'string') {
      warn('One of the steps is not readable, so it is left out.');
      continue;
    }
    const use = renamed.get(one.use) ?? (effectNamed(library, one.use) ? one.use : null);
    if (!use) {
      warn(`There is no effect "${one.use.slice(0, 60)}", so its step is left out.`);
      continue;
    }
    let id = typeof one.id === 'string' && /^[A-Za-z0-9_-]{1,32}$/.test(one.id) && !ids.has(one.id) ? one.id : '';
    for (let i = 1; !id; i++) if (!ids.has(`s${i}`)) id = `s${i}`;
    ids.add(id);
    const step = makeStep(id, use, one);
    // Never turn a condition we cannot read into a play that runs all the time.
    if (one.moment != null && !step.moment) {
      warn(`${readMoment(one.moment)} Step ${id} was left out.`);
      continue;
    }
    if (one.on === 'wing') {
      warn(`Use Back to put the effect under the glider. Step ${id} was left out.`);
      continue;
    }
    if (one.on != null && !step.on) warn(`"${use}" names an unknown part, so it sits where it usually does.`);
    if (step.on && (one.along != null || one.fly != null || one.arc)) warn(`"${use}" stays on the item, so its flight and place on the way are left out.`);
    project.steps.push(step);
  }
  if (project.steps.length > LIMITS.plays) warn(`The library plays ${LIMITS.plays} effects at once at most.`);
  const stage = readStage(value.stage, problems);
  return { project: formed(stage ? { ...project, stage } : project), problems };
}

/** project.json of a packed project, with its pictures put back into it. */
function fromZip(data: Uint8Array): unknown {
  let entries = 0;
  const files = unzipped(data, (name) => {
    const most = name === 'project.json' ? MAX_PROJECT : PICTURE_PATH.test(name) ? PICTURE_LIMITS.bytes : 0;
    if (most && ++entries > PICTURE_LIMITS.pictures + 1) throw new Error('too big');
    return most;
  }, MAX_PACKED);
  const project = files.get('project.json');
  if (!project) throw new Error('no project');
  const value = JSON.parse(strFromU8(project)) as unknown;
  if (isObject(value) && isObject(value.pictures)) {
    for (const [path, about] of Object.entries(value.pictures)) if (isObject(about) && files.has(path)) about.png = toBase64(files.get(path)!);
  }
  return value;
}

/** Whether a large text has more values in it than its pictures can account for. */
function tooMany(text: string): boolean {
  let n = 0;
  for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); if (c === 44 || c === 91 || c === 123) n++; }
  return n > MOST_VALUES;
}
/** A project file: its text, or its bytes, which may be a zip with pictures. */
export function fromFile(library: Library, data: string | Uint8Array): Read {
  const packed = typeof data !== 'string' && data[0] === 0x50 && data[1] === 0x4b;
  if (data.length > (packed ? MAX_PACKED : MAX_TEXT)) return refused('This file is too big to be a project.');
  try {
    if (packed) return readProject(library, fromZip(data));
    const text = typeof data === 'string' ? data : strFromU8(data);
    if (text.length > MAX_PROJECT && tooMany(text)) throw new Error('too big');
    return readProject(library, JSON.parse(text));
  } catch (error) {
    return refused(error instanceof Error && error.message === 'too big' ? 'This file is too big to be a project.' : 'This file is damaged, or it is not a project.');
  }
}

/** Takes the part after "#" of a link, or the whole link. */
export function fromLink(library: Library, link: string): Read {
  const code = /(?:^|#|&)p=([A-Za-z0-9_-]*)/.exec(link.slice(0, MAX_LINK * 4))?.[1];
  if (!code) return refused('There is no project in this link.');
  try {
    return readProject(library, JSON.parse(strFromU8(inflated(bytesOf(code), MAX_UNPACKED))));
  } catch {
    return refused('This link is damaged or cut off.');
  }
}
