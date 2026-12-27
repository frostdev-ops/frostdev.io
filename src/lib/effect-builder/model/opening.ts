// What a mod or an export holds, as a project again: a zip from "Export", a mod's .kiln, and GlimmerFX's own glimmer/*.json. All of it comes from
// anybody, so nothing of it becomes a path, and every size has a limit. (The desktop's opening.rs reads them the same way.)
import type { LayerKeys, Library, Project, StepKeys, Where } from '../types.ts';
import { lengthOf, type Problem } from './block.ts';
import { effectsOf, missingFile, ownFrom, readBlockFile, readJson } from './blockfile.ts';
import type { Load } from './export-own.ts';
import { PICTURE_LIMITS, toBase64 } from './import-picture.ts';
import { checkStepKeys, HOLD_TEMPLATE, KEYS_TEMPLATE, readModule } from './keys.ts';
import { readPng } from './png.ts';
import { readMoment } from './moments.ts';
import { addStep, formed, freeEffectName, freePicturePath, newProject, ownOf } from './project.ts';
import { canStay, fromFile, MAX_FILE, MAX_PACKED, MOST_OWN, MOST_STEPS, readPicture, WHERES, type Read } from './share.ts';
import { unzipped } from './unpack.ts';
import { clone, isObject } from './values.ts';
import { addText } from './words.ts';

/** The files of a zip that can say something about effects, by their place in the mod: "blocks/x.json". */
type Files = Map<string, Uint8Array<ArrayBuffer>>;
type Say = (level: Problem['level'], message: string) => void;
const NO_EFFECT = 'There is no project and no effect in it.', SPIRV = 256 << 10;

const refused = (message: string): Read => ({ project: null, problems: [{ level: 'error', message }] });
export function stem(name: string): string {
  const file = name.slice(Math.max(name.lastIndexOf('/'), name.lastIndexOf('\\')) + 1), dot = file.lastIndexOf('.');
  return dot > 0 ? file.slice(0, dot) : file;
}
const textOf = (bytes: Uint8Array): string => new TextDecoder().decode(bytes);

/** The most bytes a file of a zip may have, by its place; 0: it is not looked at. */
function most(path: string): number {
  if (path === 'kiln.mod.json' || (path.endsWith('.json') && /^(glimmer|blocks)\//.test(path))) return MAX_FILE;
  if (path.startsWith('vfx/') && path.endsWith('.png')) return PICTURE_LIMITS.bytes;
  return path.startsWith('shaders/') && path.endsWith('.spv') ? SPIRV : 0;
}
/** Somebody may have packed the folder of the mod instead of what is in it. */
function inside(path: string): string {
  const cut = path.indexOf('/'), rest = path.slice(cut + 1);
  return cut >= 0 && !most(path) && most(rest) ? rest : path;
}

/** A zip: a project with its pictures, a download of the exports, or a mod. */
export async function fromZipFile(library: Library, data: Uint8Array, load: Load): Promise<Read> {
  let entries = 0, saved = false;
  try {
    const files = unzipped(data, (name) => {
      saved ||= name === 'project.json';
      const room = most(inside(name));
      return room && ++entries > 400 ? 0 : room;
    }, MAX_PACKED);
    if (!saved) return await fromFiles(library, new Map([...files].map(([name, bytes]) => [inside(name), bytes])), null, load);
  } catch (error) {
    if (!saved) return refused(error instanceof Error && error.message === 'too big' ? 'This file is too big to open.' : 'This file is damaged, or it is not a zip.');
  }
  return fromFile(library, data);
}
/** GlimmerFX's own file by itself: its lines are read, the layers of its own effects are elsewhere. */
export const fromLibraryFile = (library: Library, text: string, name: string, load: Load): Promise<Read> =>
  fromFiles(library, new Map([['glimmer/file.json', new TextEncoder().encode(text)]]), stem(name), load);

/** An export or a mod: the library's file of a mod that uses GlimmerFX, or its block files. */
async function fromFiles(library: Library, files: Files, called: string | null, load: Load): Promise<Read> {
  const named = (folder: string): string[] => [...files.keys()].filter((p) => p.startsWith(folder) && p.endsWith('.json')).sort();
  const glimmer = named('glimmer/'), blocks = named('blocks/'), about = files.has('kiln.mod.json') ? readJson(textOf(files.get('kiln.mod.json')!)) : null;
  const first = glimmer[0] ?? blocks[0], manifest = about && 'value' in about && isObject(about.value) && typeof about.value.name === 'string' ? about.value.name : '';
  const problems: Problem[] = [], say: Say = (level, message) => void (problems.length < 100 && !problems.some((p) => p.message === message) && problems.push({ level, message }));
  const unsay = (message: string): void => { const i = problems.findIndex((p) => p.message === message); if (i >= 0) problems.splice(i, 1); };
  let project = newProject(called ?? (first ? stem(first) : manifest));
  const used = await pictures(library, files, blocks, project, load, say), text = (path: string): string => used.renamed(textOf(files.get(path)!));
  project = used.project;

  if (!glimmer.length) {
    if (!blocks.length) return refused(NO_EFFECT);
    const names: string[] = [];
    for (const path of blocks) {
      if (Object.keys(project.own).length >= MOST_OWN) {
        say('warn', `A project holds ${MOST_OWN} effects of its own at most, so the rest is left out.`);
        break;
      }
      const got = readBlockFile(library, project, text(path));
      project = got.project;
      names.push(...got.names);
      for (const p of got.problems) say(p.level, p.message);
    }
    project = oneAfterAnother(await keyframes(library, files, project, load, say, unsay), names);
    if (names.length) say('note', 'A block file holds the effects, not the time line: each effect is put after the one before it.');
  } else {
    const own = new Map<string, unknown>();
    for (const path of blocks) {
      const read = readJson(text(path));
      if ('why' in read) say('warn', `${path}: ${read.why}`);
      else for (const [key, block] of effectsOf(read.value)) own.set(key, block);
    }
    for (const path of glimmer) {
      const read = readJson(text(path));
      if ('why' in read) say('warn', `${path}: ${read.why}`);
      else project = libraryFile(library, read.value, own, project, say);
    }
    project = await keyframes(library, files, project, load, say, unsay);
  }
  const empty = !project.steps.length && !Object.keys(project.own).length;
  if (empty && !problems.some((p) => p.level !== 'note')) problems.push({ level: 'error', message: NO_EFFECT });
  return { project: empty ? null : formed(project), problems };
}

/** The pictures the block files name that the library has not (or has another one under the name), as pictures of the project; and a block file's text
    with the paths they have there. */
async function pictures(library: Library, files: Files, blocks: readonly string[], project: Project, load: Load, say: Say): Promise<{ project: Project; renamed(text: string): string }> {
  // how the first layer that shows a picture plays it: its grid and its blending
  const wanted = new Map<string, { blend: unknown; frames: unknown }>(), moved: [string, string][] = [];
  for (const path of blocks) {
    const read = readJson(textOf(files.get(path)!));
    if ('why' in read) continue;
    for (const [, effect] of effectsOf(read.value))
      for (const layer of isObject(effect) && Array.isArray(effect.particles) ? (effect.particles as unknown[]) : [])
        if (isObject(layer) && typeof layer.texture === 'string' && !wanted.has(layer.texture)) wanted.set(layer.texture, { blend: layer.blend, frames: layer.flipbook });
  }
  let bytes = 0;
  for (const path of [...wanted.keys()].sort()) {
    const png = files.get(path);
    if (!png || (await isTheirs(library, path, png, load))) continue;
    const picture = readPicture({ ...wanted.get(path), png: toBase64(png) });
    if (typeof picture === 'string') {
      say('warn', `The picture "${path.slice(0, 60)}" ${picture}, so it is left out.`);
      continue;
    }
    bytes += png.length;
    if (Object.keys(project.pictures ?? {}).length >= PICTURE_LIMITS.pictures || bytes > PICTURE_LIMITS.bytes) {
      say('warn', 'It has more pictures than a project holds, so the rest is left out.');
      break;
    }
    const to = canStay(project, library, path) ? path : freePicturePath(project, library, stem(path));
    if (to !== path) moved.push([path, to]);
    project = { ...project, pictures: { ...project.pictures, [to]: picture } };
  }
  // the last one first: the new path of one can be the old path of a later one
  return { project, renamed: (text) => moved.reduceRight((all, [old, to]) => all.replaceAll(JSON.stringify(old), () => JSON.stringify(to)), text) };
}
/** Whether a file is the library's own picture of that name. The same points are the same picture, whoever packed them. */
async function isTheirs(library: Library, path: string, png: Uint8Array, load: Load): Promise<boolean> {
  if (!Object.hasOwn(library.files, path)) return false;
  try {
    const theirs = await load(path);
    if (theirs.length === png.length && theirs.every((v, i) => v === png[i])) return true;
    const a = readPng(theirs, PICTURE_LIMITS.side), b = readPng(png, PICTURE_LIMITS.side);
    return a.width === b.width && a.height === b.height && a.data.every((v, i) => v === b.data[i]);
  } catch {
    return false;
  }
}

/** A layer whose motion is a copy of the keyframe module gets its keys back from the numbers in it. */
async function keyframes(library: Library, files: Files, project: Project, load: Load, say: Say, unsay: (message: string) => void): Promise<Project> {
  const copy = (file: string | undefined): Uint8Array | undefined => (file && !Object.hasOwn(library.files, file) ? files.get(file) : undefined);
  if (!Object.values(project.own).some((own) => own.block.particles?.some((l) => copy(l.shader?.file)))) return project;
  const template = await load(KEYS_TEMPLATE).catch(() => null);
  const hold = library.files[HOLD_TEMPLATE] && await load(HOLD_TEMPLATE).catch(() => null);
  if (!template) return project;
  const own = { ...project.own };
  for (const [name, effect] of Object.entries(own)) {
    const block = clone(effect.block), keys = (block.particles ?? []).map((layer, i): LayerKeys | null => {
      const module = copy(layer.shader?.file), found = module && (readModule(template, module) ?? (hold && readModule(hold, module, layer.shader!.constants)));
      if (!found) return null;
      unsay(missingFile(name, i, layer.shader!.file));
      delete layer.shader;
      say('note', `"${name}", layer ${i + 1}: its keyframes are read from the mod's copy of the keyframe module.`);
      return found;
    });
    if (keys.some(Boolean)) own[name] = { ...effect, block, keys };
  }
  return { ...project, own };
}

/** Each effect as a step of its own, one after another, so that all of them can be seen. */
export function oneAfterAnother(project: Project, names: readonly string[]): Project {
  let at = 0;
  for (const name of names) {
    project = addStep(project, name, { at: Math.round(at * 1000) }).project;
    const own = ownOf(project, name), long = own ? lengthOf({ ...own.block, particles: own.block.particles?.filter((_, i) => !own.off?.includes(i)) }) : 1;
    at += Number.isFinite(long) ? long : 2;
  }
  return project;
}

/** GlimmerFX's own file: effects of the mod (their layers are in its block files), motions, and sequences of lines. */
function libraryFile(library: Library, value: unknown, blocks: ReadonlyMap<string, unknown>, project: Project, say: Say): Project {
  if (!isObject(value) || value.glimmerfx !== 1) {
    say('error', 'This page cannot read this file of GlimmerFX: it has to say "glimmerfx": 1.');
    return project;
  }
  const section = (key: string): [string, unknown][] => (isObject(value[key]) ? Object.entries(value[key]) : []);

  // the names of the file may be the library's too: in its lines the file's own win
  const renamed = new Map<string, string>();
  for (const [name, meta] of section('effects')) {
    if (Object.keys(project.own).length >= MOST_OWN) {
      say('warn', `A project holds ${MOST_OWN} effects of its own at most, so the rest is left out.`);
      break;
    }
    if (!blocks.has(name)) {
      say('warn', `The layers of "${name.slice(0, 60)}" are not here (they are in the mod's blocks folder), so it is left out.`);
      continue;
    }
    const to = freeEffectName(project, library, name), own = ownFrom(library, project, to, name, blocks.get(name), say), about = isObject(meta) ? meta : {};
    if (WHERES.includes(about.where as Where)) own.where = about.where as Where;
    own.fire = about.fire === true;
    project = { ...project, own: { ...project.own, [to]: own } };
    renamed.set(name, to);
  }
  const motions = new Map(section('motions').flatMap(([name, v]): [string, StepKeys][] => { const keys = checkStepKeys(v); return keys ? [[name, keys]] : []; })), used = new Set<string>();
  const give = (id: string, keys: StepKeys): void => { project = { ...project, steps: project.steps.map((s) => (s.id === id ? { ...s, keys: clone(keys) } : s)) }; };

  // Each sequence in an item export has one trigger. Keep it when opening a downloaded zip.
  const triggers = new Map<string, ReturnType<typeof readMoment>>();
  for (const [, gear] of section('gear')) {
    for (const entry of Array.isArray(gear) ? gear : [gear]) {
      if (!isObject(entry) || typeof entry.play !== 'string') continue;
      const { play, ...moment } = entry;
      triggers.set(play, readMoment(moment));
    }
  }
  read: for (const [name, lines] of section('sequences').slice(0, triggers.size ? MOST_STEPS : 64)) {
    const moment = triggers.get(name);
    if (typeof moment === 'string') {
      say('warn', moment);
      continue;
    }
    for (const line of (Array.isArray(lines) ? (lines as unknown[]) : []).filter((l) => typeof l === 'string').slice(0, 64)) {
      // a line's "motion=name" is of the file, not of the words; the file's names become the project's
      const motion: string[] = [], words = line.split(' ').flatMap((word) => {
        if (!word.startsWith('motion=')) return [renamed.get(word) ?? word];
        motion.push(word.slice(7).replace(/[;>,]+$/, ''));
        return [];
      });
      const next = addText(library, project, words.join(' '));
      if (next.project.steps.length > MOST_STEPS) {
        say('warn', `A project holds ${MOST_STEPS} steps at most, so the rest is left out.`);
        break read;
      }
      project = next.project;
      if (moment) project = { ...project, steps: project.steps.map((s) => next.ids.includes(s.id) ? { ...s, moment } : s) };
      for (const p of next.problems) if (p.level !== 'note') say(p.level, p.message);
      next.ids.slice(0, motion.length).forEach((id, i) => {
        const keys = motions.get(motion[i]);
        if (keys) (used.add(motion[i]), give(id, keys));
      });
    }
  }
  // a file of one effect has no line for it: its play stands in the C#
  if (!project.steps.length) {
    project = oneAfterAnother(project, [...renamed.values()].sort());
    for (const [motion, keys] of motions) {
      const step = used.has(motion) ? undefined : project.steps.find((s) => motion.startsWith(`${s.use}-motion`) && !s.keys);
      if (step) give(step.id, keys);
    }
  }
  return project;
}
