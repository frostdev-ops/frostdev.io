// The project as a file and as a link. Both come from anybody: every field and range is checked, what is too long is cut, and no
// name becomes a path.
import { deflateSync, Inflate, strFromU8, strToU8 } from 'fflate';
import type { Library, OwnEffect, Project, Where } from '../types.ts';
import { checkEffect, LIMITS, type Problem } from './block.ts';
import { effectNamed } from './library.ts';
import { cleanName, isName } from './names.ts';
import { freeEffectName, layerNames, makeStep, newProject, PLAIN } from './project.ts';
import { isObject, same } from './values.ts';

export const MAX_FILE = 1 << 20;
/** A longer link breaks in chats and mail programs; the project is then shared as a file. */
export const MAX_LINK = 8000;
const MAX_UNPACKED = 2 << 20;
const MOST_STEPS = 200;
const MOST_OWN = 64;
export const WHERES: readonly Where[] = ['aura', 'beam', 'blast', 'bolt', 'cast', 'cloud', 'column', 'cone', 'ground', 'hit', 'hole', 'orb', 'sky', 'wave'];

export const toFile = (project: Project): string => JSON.stringify(project, null, 1) + '\n';

/** The same project without what is as usual, so that a link stays short. */
function small(project: Project): unknown {
  const steps = project.steps.map((step) => Object.fromEntries(Object.entries(step).filter(([k, v]) => !(k in PLAIN && same(v, PLAIN[k as keyof typeof PLAIN])))));
  return { ...project, steps };
}

const base64 = (bytes: Uint8Array): string => btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join('')).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
const bytesOf = (text: string): Uint8Array => Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));

/** What goes after "#" in a link, or null when the project is too big for one. */
export function toLink(project: Project): string | null {
  const link = 'p=' + base64(deflateSync(strToU8(JSON.stringify(small(project))), { level: 9 }));
  return link.length <= MAX_LINK ? link : null;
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

/** Makes a project of whatever was read. */
export function readProject(library: Library, value: unknown): Read {
  if (!isObject(value) || value.format === undefined) return refused('This is not a project of the Effect Builder.');
  if (value.format !== 1) return refused('This project was made by a newer Effect Builder.');
  const problems: Problem[] = [];
  const warn = (message: string) => void (problems.length < 100 && problems.push({ level: 'warn', message }));
  let project = newProject(typeof value.name === 'string' ? value.name.slice(0, 200) : undefined);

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
  return { project, problems };
}

export function fromFile(library: Library, text: string): Read {
  if (text.length > MAX_FILE) return refused('This file is too big to be a project.');
  try {
    return readProject(library, JSON.parse(text));
  } catch {
    return refused('This file is damaged, or it is not a project.');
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
