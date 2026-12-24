// The project as a file and as a link. Both come from anybody: every field and range is checked, what is too long is cut, and no
// name becomes a path. Without pictures of one's own the file is JSON; with them it is a zip of project.json and vfx/*.png.
import { deflateSync, Inflate, strFromU8, strToU8, unzipSync, zipSync, type Zippable } from 'fflate';
import type { Library, OwnEffect, OwnPicture, Project, Where } from '../types.ts';
import { checkEffect, LIMITS, type Problem } from './block.ts';
import { fromBase64, PICTURE_LIMITS, toBase64 } from './import-picture.ts';
import { checkLayerKeys } from './keys.ts';
import { effectNamed } from './library.ts';
import { cleanName, isName, slugOf } from './names.ts';
import { pngSize, readPng } from './png.ts';
import { formed, freeEffectName, freePicturePath, layerNames, makeStep, newProject, PLAIN, pngBytes } from './project.ts';
import { isObject, same } from './values.ts';

/** A block file, as text. */
export const MAX_FILE = 1 << 20;
/** A project's JSON: keyframes on many steps take more room than a block file. */
export const MAX_PROJECT = 4 << 20;
/** A project that is packed with its pictures. */
export const MAX_PACKED = 32 << 20;
/** A longer link breaks in chats and mail programs; the project is then shared as a file. */
export const MAX_LINK = 8000;
const MAX_UNPACKED = 2 << 20;
const MOST_STEPS = 200;
const MOST_OWN = 64;
export const WHERES: readonly Where[] = ['aura', 'beam', 'blast', 'bolt', 'cast', 'cloud', 'column', 'cone', 'ground', 'hit', 'hole', 'orb', 'sky', 'wave'];

/** The project as JSON, pictures and all. What is saved to disk is projectFile's. */
export const toFile = (project: Project): string => JSON.stringify(formed(project), null, 1) + '\n';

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
  const entries: Zippable = { 'project.json': strToU8(JSON.stringify({ ...formed(project), pictures: bare }, null, 1) + '\n') };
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

/** What goes after "#" in a link, or null when the project cannot go in one (whyNoLink says why). Keyframes go along, pictures cannot. */
export function toLink(project: Project): string | null {
  if (usesPictures(project)) return null;
  const { pictures: _, ...rest } = project;
  const link = 'p=' + base64(deflateSync(strToU8(JSON.stringify(small(formed(rest)))), { level: 9 }));
  return link.length <= MAX_LINK ? link : null;
}
/** null: there is a link. */
export function whyNoLink(project: Project): string | null {
  if (usesPictures(project)) return 'A link cannot carry your own pictures. Send the project file instead.';
  return toLink(project) === null ? 'This project is too large for a link. Send the file instead.' : null;
}

function unpack(data: Uint8Array): string {
  const parts: Uint8Array[] = [];
  let length = 0;
  const inflate = new Inflate((part) => {
    length += part.length;
    if (length > MAX_UNPACKED) throw new Error('too big');
    parts.push(part);
  });
  // in small pieces, so that a bomb is stopped before it has unpacked much
  for (let at = 0; at < data.length; at += 512) inflate.push(data.subarray(at, at + 512), at + 512 >= data.length);
  const all = new Uint8Array(length);
  parts.reduce((at, part) => (all.set(part, at), at + part.length), 0);
  return strFromU8(all);
}

export interface Read {
  project: Project | null;
  problems: Problem[];
}
const refused = (message: string): Read => ({ project: null, problems: [{ level: 'error', message }] });

const power = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 4 && n <= PICTURE_LIMITS.side && (n & (n - 1)) === 0;

/** A picture of a project file, or why it is not taken. */
function readPicture(one: unknown): OwnPicture | string {
  if (!isObject(one) || typeof one.png !== 'string') return 'is missing';
  if (one.png.length > (PICTURE_LIMITS.bytes * 4) / 3 + 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(one.png) || one.png.length % 4) return 'is damaged';
  let width: number, height: number;
  try {
    const bytes = fromBase64(one.png);
    const size = pngSize(bytes);
    if (!size) return 'is not a PNG';
    ({ width, height } = size);
    if (!power(width) || !power(height)) return `is ${width} × ${height} points. Its sides have to be powers of two, ${PICTURE_LIMITS.side} at most`;
    readPng(bytes, PICTURE_LIMITS.side);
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

/** Makes a project of whatever was read. */
export function readProject(library: Library, value: unknown): Read {
  if (!isObject(value) || value.format === undefined) return refused('This is not a project of the Effect Builder.');
  if (value.format !== 1 && value.format !== 2) return refused('This project was made by a newer Effect Builder.');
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
    const free = PICTURE_PATH.test(key) && isName(key.slice(4, -4)) && !Object.hasOwn(library.files, key) && !Object.hasOwn(project.pictures ?? {}, key);
    const path = free ? key : freePicturePath(project, library, key.slice(key.lastIndexOf('/') + 1, 200));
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
    project.steps.push(makeStep(id, use, one));
  }
  if (project.steps.length > LIMITS.plays) warn(`The library plays ${LIMITS.plays} effects at once at most.`);
  return { project: formed(project), problems };
}

/** project.json of a packed project, with its pictures put back into it. */
function unzipped(data: Uint8Array): unknown {
  let total = 0, entries = 0;
  const files = unzipSync(data, {
    filter: (file) => {
      if (file.name !== 'project.json' && !PICTURE_PATH.test(file.name)) return false;
      // refused by what the zip says of them, before anything is unpacked: fflate never writes past what is said
      total += Math.max(file.size, file.originalSize);
      if (++entries > PICTURE_LIMITS.pictures + 1 || total > MAX_PACKED || (file.name === 'project.json' && file.originalSize > MAX_PROJECT)) throw new Error('too big');
      return true;
    },
  });
  if (!Object.hasOwn(files, 'project.json')) throw new Error('no project');
  const value = JSON.parse(strFromU8(files['project.json'])) as unknown;
  if (isObject(value) && isObject(value.pictures)) {
    for (const [path, about] of Object.entries(value.pictures)) if (isObject(about) && Object.hasOwn(files, path)) about.png = toBase64(files[path]);
  }
  return value;
}

/** A project file: its text, or its bytes, which may be a zip with pictures. */
export function fromFile(library: Library, data: string | Uint8Array): Read {
  const packed = typeof data !== 'string' && data[0] === 0x50 && data[1] === 0x4b;
  if (data.length > (packed ? MAX_PACKED : MAX_PROJECT)) return refused('This file is too big to be a project.');
  try {
    return readProject(library, packed ? unzipped(data) : JSON.parse(typeof data === 'string' ? data : strFromU8(data)));
  } catch (error) {
    return refused(error instanceof Error && error.message === 'too big' ? 'This file is too big to be a project.' : 'This file is damaged, or it is not a project.');
  }
}

/** Takes the part after "#" of a link, or the whole link. */
export function fromLink(library: Library, link: string): Read {
  const code = /(?:^|#|&)p=([A-Za-z0-9_-]*)/.exec(link.slice(0, MAX_LINK * 4))?.[1];
  if (!code) return refused('There is no project in this link.');
  try {
    return readProject(library, JSON.parse(unpack(bytesOf(code))));
  } catch {
    return refused('This link is damaged or cut off.');
  }
}
