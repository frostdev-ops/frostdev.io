// The document and how it changes. A change gives a new project and leaves the old one as it was, so that undo is a list.
import type { Effect, Layer, LayerKeys, Library, Light, OwnEffect, OwnPicture, Project, Step, StepKeys, Where } from '../types.ts';
import { PICTURE_LIMITS } from './import-picture.ts';
import { checkLayerKeys, checkStepKeys, stayOn } from './keys.ts';
import { effectNamed } from './library.ts';
import { isPart } from './gear.ts';
import { readMoment } from './moments.ts';
import { cleanName, freeName, titleOf } from './names.ts';
import { clamp, clone, parseHex, round, toHex } from './values.ts';

export type StepChange = Partial<Omit<Step, 'id' | 'use'>>;

/** What a step is like when nothing is different. */
export const PLAIN: Readonly<Omit<Step, 'id' | 'use'>> = {
  tint: null, size: 1, speed: 1, brightness: 1, count: 1, at: 0, for: null, in: 0, out: 0, up: 0, ahead: 0, side: 0,
  yaw: 0, pitch: 0, spin: 0, along: null, fly: null, arc: 0,
};
/** The least and the most of every number of a step. */
export const STEP_RANGE = {
  size: [0.01, 16], speed: [0.05, 16], brightness: [0, 16], count: [0, 16], at: [0, 600000], for: [1, 600000], in: [0, 60000], out: [0, 60000],
  up: [-64, 64], ahead: [-64, 64], side: [-64, 64], yaw: [-3600, 3600], pitch: [-3600, 3600], spin: [-3600, 3600], along: [0, 1], fly: [0.01, 200], arc: [-64, 64],
} as const;

/** A step with every field in its range, whatever it is made from. */
export function makeStep(id: string, use: string, change: Record<string, unknown> = {}): Step {
  const step: Step = { id, use, ...PLAIN };
  for (const [key, [low, high]] of Object.entries(STEP_RANGE) as [keyof typeof STEP_RANGE, readonly [number, number]][]) {
    const value = change[key];
    if (typeof value === 'number' && Number.isFinite(value)) step[key] = clamp(value, low, high);
  }
  const tint = parseHex(change.tint);
  step.tint = tint ? toHex(tint) : null;
  if (isPart(change.on)) {
    step.on = change.on;
    step.along = step.fly = null;
    step.arc = 0;
  }
  if (change.moment != null) {
    const moment = readMoment(change.moment);
    if (typeof moment !== 'string') step.moment = moment;
  }
  const keys = checkStepKeys(change.keys);
  if (keys) step.keys = keys;
  if (change.off === true) step.off = true;
  return step;
}

export const newProject = (name = 'My effect'): Project => ({ format: 1, name: titleOf(name), steps: [], own: {} });
export const renameProject = (project: Project, name: string): Project => ({ ...project, name: titleOf(name) });

export function freeStepId(steps: readonly Step[]): string {
  const used = new Set(steps.map((s) => s.id));
  for (let i = 1; ; i++) if (!used.has(`s${i}`)) return `s${i}`;
}

export function addStep(project: Project, use: string, change: StepChange = {}, index = project.steps.length): { project: Project; id: string } {
  const step = makeStep(freeStepId(project.steps), use, change);
  return { project: formed({ ...project, steps: project.steps.toSpliced(clamp(index, 0, project.steps.length), 0, step) }), id: step.id };
}

export function updateStep(project: Project, id: string, change: StepChange & { use?: string }): Project {
  return formed({ ...project, steps: project.steps.map((s) => (s.id === id ? makeStep(id, change.use ?? s.use, { ...s, ...change }) : s)) });
}

/** Sets or takes away (null) the keyframes of a step: the motion of a whole effect on the time line. */
export const setStepKeys = (project: Project, id: string, keys: StepKeys | null): Project => updateStep(project, id, { keys: keys ?? undefined });

export function copyStep(project: Project, id: string): { project: Project; id: string } {
  const at = project.steps.findIndex((s) => s.id === id);
  if (at < 0) return { project, id };
  const step = { ...project.steps[at], id: freeStepId(project.steps) };
  return { project: { ...project, steps: project.steps.toSpliced(at + 1, 0, step) }, id: step.id };
}

/** Puts a step at another place in the list. The list is the order of the time line's rows, not of time. */
export function moveStep(project: Project, id: string, index: number): Project {
  const step = project.steps.find((s) => s.id === id);
  if (!step) return project;
  const rest = project.steps.filter((s) => s !== step);
  return { ...project, steps: rest.toSpliced(clamp(index, 0, rest.length), 0, step) };
}

export const removeStep = (project: Project, id: string): Project => formed({ ...project, steps: project.steps.filter((s) => s.id !== id) });

// ---- effects of one's own ------------------------------------------------------------------------------------------------
export interface Used {
  block: Effect;
  where: Where;
  fire: boolean;
  /** the library's effect it is, or was made from */
  from: string | null;
  own: boolean;
  names: string[];
  off: number[];
  /** the keyframes of each layer; null: none */
  keys: (LayerKeys | null)[];
}

export const ownOf = (project: Project, use: string): OwnEffect | undefined => (Object.hasOwn(project.own, use) ? project.own[use] : undefined);

/** What a step's "use" stands for. */
export function effectOf(project: Project, library: Library, use: string): Used | undefined {
  const own = ownOf(project, use);
  const none = (block: Effect): null[] => (block.particles ?? []).map(() => null);
  if (own) {
    const keys = none(own.block).map((_, i) => own.keys?.[i] ?? null);
    return { block: own.block, where: own.where, fire: own.fire, from: own.from, own: true, names: own.names ?? layerNames(own.block), off: own.off ?? [], keys };
  }
  const found = effectNamed(library, use);
  return found && { block: found.block, where: found.where, fire: found.fire, from: found.name, own: false, names: layerNames(found.block), off: [], keys: none(found.block) };
}

/** A name for each layer: its picture's. */
export function layerNames(block: Effect): string[] {
  const names: string[] = [];
  for (const layer of block.particles ?? []) names.push(freeName(cleanName(layer.texture?.split('/').pop()?.replace(/\.png$/, ''), 'dots'), names));
  return names;
}

/** A name that no effect of the project or of the library has. */
export function freeEffectName(project: Project, library: Library, wanted: string): string {
  const taken = [...Object.keys(project.own), ...library.effects.map((e) => e.name), ...library.sequences.map((s) => s.name)];
  return freeName(cleanName(wanted, 'my-effect'), taken);
}

const withOwn = (project: Project, name: string, own: OwnEffect): Project => formed({ ...project, own: { ...project.own, [name]: own } });

/** Takes an effect (the library's or an own one) into a new one of one's own. */
export function openEffect(project: Project, library: Library, use: string, wanted = `my-${use}`): { project: Project; name: string } {
  const used = effectOf(project, library, use);
  if (!used) return { project, name: use };
  const name = freeEffectName(project, library, wanted);
  const own: OwnEffect = { from: used.from, where: used.where, fire: used.fire, block: clone(used.block), names: [...used.names] };
  if (used.off.length) own.off = [...used.off];
  if (used.keys.some(Boolean)) own.keys = clone(used.keys);
  return { project: withOwn(project, name, own), name };
}

/** Opens the effect of a step so that its layers can be changed. A step that has one of its own keeps it. */
export function openStep(project: Project, library: Library, id: string): { project: Project; name: string } {
  const step = project.steps.find((s) => s.id === id);
  if (!step || ownOf(project, step.use) || !effectNamed(library, step.use)) return { project, name: step?.use ?? '' };
  const opened = openEffect(project, library, step.use);
  const copy = step.on ? carry(opened.project, opened.name) : opened.project;
  return { project: updateStep(copy, id, { use: opened.name }), name: opened.name };
}

/** New layers and copies on an item move with it. Never change an existing library effect. */
export function carry(project: Project, name: string): Project {
  if (!ownOf(project, name)?.block.particles?.length) return project;
  return changeLayers(project, name, (rows) => rows.map((r) => ({ ...r, keys: stayOn(r.layer, r.keys) })));
}

/** The layer a new effect starts with: a small burst of glowing points. It has no motion of the library, so it needs none of its numbers. */
export function newLayer(library: Library): Layer {
  const picture = Object.hasOwn(library.files, 'vfx/glow.png') ? { texture: 'vfx/glow.png' } : {};
  return { burst: 24, lifetime: [0.4, 0.8], speed: [1, 3], spread: 'sphere', drag: 2, size: { linear: [0.25, 0] }, color: '#ffffff', blend: 'additive', ...picture };
}

export function newEffect(project: Project, library: Library, wanted = 'my-effect', where: Where = 'hit'): { project: Project; name: string } {
  const name = freeEffectName(project, library, wanted);
  const block: Effect = { particles: [newLayer(library)] };
  return { project: withOwn(project, name, { from: null, where, fire: false, block, names: layerNames(block) }), name };
}

export function renameEffect(project: Project, library: Library, name: string, to: string): { project: Project; name: string } {
  const own = ownOf(project, name);
  if (!own || cleanName(to, name) === name) return { project, name };
  const { [name]: _, ...rest } = project.own;
  const next = freeEffectName({ ...project, own: rest }, library, cleanName(to, name));
  const steps = project.steps.map((s) => (s.use === name ? { ...s, use: next } : s));
  return { project: { ...project, steps, own: { ...rest, [next]: own } }, name: next };
}

/** Removes an own effect and the steps that play it. */
export function removeEffect(project: Project, name: string): Project {
  const { [name]: _, ...own } = project.own;
  return formed({ ...project, steps: project.steps.filter((s) => s.use !== name), own });
}

// ---- layers of an own effect ----------------------------------------------------------------------------------------------
export interface Row {
  layer: Layer;
  name: string;
  on: boolean;
  /** its keyframes; they go wherever the layer goes */
  keys?: LayerKeys;
}

export function layersOf(used: Pick<Used, 'block' | 'names' | 'off'> & { keys?: (LayerKeys | null)[] } | OwnEffect): Row[] {
  const names = used.names ?? layerNames(used.block);
  return (used.block.particles ?? []).map((layer, i) => {
    const keys = used.keys?.[i];
    return { layer, name: names[i] ?? `layer-${i + 1}`, on: !used.off?.includes(i), ...(keys ? { keys } : {}) };
  });
}

/** Changes the list of layers of an own effect; names and switched off layers go along. */
function changeLayers(project: Project, name: string, change: (rows: Row[]) => Row[]): Project {
  const own = ownOf(project, name);
  if (!own) return project;
  const rows = change(layersOf(own));
  const next: OwnEffect = { from: own.from, where: own.where, fire: own.fire, block: { ...own.block, particles: rows.map((r) => r.layer) }, names: rows.map((r) => r.name) };
  const off = rows.flatMap((r, i) => (r.on ? [] : [i]));
  if (off.length) next.off = off;
  if (rows.some((r) => r.keys)) next.keys = rows.map((r) => r.keys ?? null);
  return withOwn(project, name, next);
}
const free = (rows: Row[], name: string): string => freeName(name, rows.map((r) => r.name));

export function addLayer(project: Project, name: string, layer: Layer, index = Infinity, called = 'layer'): Project {
  const keys = project.steps.some((s) => s.use === name && s.on) ? stayOn(layer) : undefined;
  return changeLayers(project, name, (rows) => rows.toSpliced(clamp(index, 0, rows.length), 0, { layer: clone(layer), name: free(rows, cleanName(called, 'layer')), on: true, keys }));
}
export function copyLayer(project: Project, name: string, index: number): Project {
  return changeLayers(project, name, (rows) => (rows[index] ? rows.toSpliced(index + 1, 0, { ...rows[index], layer: clone(rows[index].layer), name: free(rows, rows[index].name) }) : rows));
}
export function moveLayer(project: Project, name: string, index: number, to: number): Project {
  return changeLayers(project, name, (rows) => (rows[index] ? rows.toSpliced(index, 1).toSpliced(clamp(to, 0, rows.length - 1), 0, rows[index]) : rows));
}
export const removeLayer = (project: Project, name: string, index: number): Project => changeLayers(project, name, (rows) => rows.filter((_, i) => i !== index));
/** A layer has a motion of the library or keyframes of its own, never both: one that is given a motion loses its keys (keysLostBy says so
    before). */
export const setLayer = (project: Project, name: string, index: number, layer: Layer): Project =>
  changeLayers(project, name, (rows) => rows.map((r, i) => (i === index ? withoutClash({ ...r, layer }) : r)));
function withoutClash(row: Row): Row {
  if (!row.layer.shader || !row.keys) return row;
  const { keys: _, ...rest } = row;
  return rest;
}
export const layerKeysOf = (project: Project, name: string, index: number): LayerKeys | null => ownOf(project, name)?.keys?.[index] ?? null;
/** The keyframes that setLayer would take away. */
export const keysLostBy = (project: Project, name: string, index: number, layer: Layer): LayerKeys | null => (layer.shader ? layerKeysOf(project, name, index) : null);

/** Sets or takes away (null) the keyframes of a layer of an own effect. lost: the motion of the library that had to go for them. */
export function setLayerKeys(project: Project, name: string, index: number, keys: LayerKeys | null): { project: Project; lost: NonNullable<Layer['shader']> | null } {
  const clean = checkLayerKeys(keys);
  const had = ownOf(project, name)?.block.particles?.[index]?.shader;
  const next = changeLayers(project, name, (rows) =>
    rows.map((r, i) => {
      if (i !== index) return r;
      const { keys: _, ...rest } = r;
      if (!clean) return rest;
      const { shader: __, ...layer } = r.layer;
      return { ...rest, layer, keys: clean };
    }),
  );
  return { project: next, lost: clean && had ? had : null };
}
export const renameLayer = (project: Project, name: string, index: number, called: string): Project =>
  changeLayers(project, name, (rows) => rows.map((r, i) => (i === index ? { ...r, name: free(rows.filter((x) => x !== r), cleanName(called, r.name)) } : r)));
export const switchLayer = (project: Project, name: string, index: number, on: boolean): Project =>
  changeLayers(project, name, (rows) => rows.map((r, i) => (i === index ? { ...r, on } : r)));

export function setLight(project: Project, name: string, light: Light | null): Project {
  const own = ownOf(project, name);
  if (!own) return project;
  const { light: _, ...block } = own.block;
  return withOwn(project, name, { ...own, block: light ? { ...block, light: clone(light) } : block });
}

/** Puts layers of one effect into an own one. All of them (indices null) bring the light too, when the other has none. */
export function takeLayers(project: Project, library: Library, from: string, indices: readonly number[] | null, into: string): Project {
  const source = effectOf(project, library, from);
  if (!source || !ownOf(project, into)) return project;
  const rows = layersOf(source).filter((_, i) => indices === null || indices.includes(i));
  const held = project.steps.some((s) => s.use === into && s.on);
  let next = changeLayers(project, into, (have) => rows.reduce((all, r) => [...all, {
    ...r, layer: clone(r.layer), name: free(all, r.name), keys: held ? stayOn(r.layer, r.keys) : r.keys,
  }], have));
  if (indices === null && source.block.light && !ownOf(next, into)!.block.light) next = setLight(next, into, source.block.light);
  return next;
}

// ---- pictures one brought along -----------------------------------------------------------------------------------------
/** The bytes of a picture's PNG. */
export const pngBytes = (picture: OwnPicture): number => Math.floor((picture.png.length * 3) / 4) - (picture.png.endsWith('==') ? 2 : picture.png.endsWith('=') ? 1 : 0);
export const pictureOf = (project: Project, path: string | undefined): OwnPicture | undefined =>
  path !== undefined && project.pictures && Object.hasOwn(project.pictures, path) ? project.pictures[path] : undefined;

/** Use the oldest format that can show everything in it. */
export function formed(project: Project): Project {
  const { pictures, ...rest } = project;
  const has = !!pictures && Object.keys(pictures).length > 0;
  const keyed = project.steps.some((s) => s.keys) || Object.values(project.own).some((o) => o.keys?.some(Boolean));
  const held = project.steps.some((s) => s.on) || Object.values(project.own).some((o) => o.keys?.some((k) => k?.stay || k?.rise));
  const format = project.steps.some((s) => s.moment) ? 4 : held ? 3 : has || keyed ? 2 : 1;
  if (format === project.format && has === (pictures !== undefined)) return project;
  return has ? { ...rest, format, pictures } : { ...rest, format };
}

/** A path for a picture that no picture of the project or of the library has: "vfx/my-slash.png". */
export function freePicturePath(project: Project, library: Library, wanted: string): string {
  const stem = (path: string): string => path.slice(path.lastIndexOf('/') + 1, -4);
  const taken = [...Object.keys(library.files), ...Object.keys(project.pictures ?? {})].filter((p) => p.endsWith('.png')).map(stem);
  return `vfx/${freeName(cleanName(wanted.replace(/\.[A-Za-z0-9]{1,5}$/, ''), 'picture').toLowerCase(), taken)}.png`;
}

export interface Added {
  project: Project;
  /** null: it was not taken, and problem says why */
  path: string | null;
  problem: string | null;
}
function room(project: Project, picture: OwnPicture, instead?: string): string | null {
  const others = Object.entries(project.pictures ?? {}).filter(([path]) => path !== instead);
  if (others.length >= PICTURE_LIMITS.pictures) return `A project holds ${PICTURE_LIMITS.pictures} pictures at most. Remove one you do not use.`;
  const bytes = others.reduce((sum, [, one]) => sum + pngBytes(one), pngBytes(picture));
  if (bytes > PICTURE_LIMITS.bytes) return `The pictures of a project can be ${PICTURE_LIMITS.bytes >> 20} MB together. Make this one smaller, or remove one.`;
  return null;
}

export function addPicture(project: Project, library: Library, wanted: string, picture: OwnPicture): Added {
  const problem = room(project, picture);
  if (problem) return { project, path: null, problem };
  const path = freePicturePath(project, library, wanted);
  return { project: formed({ ...project, pictures: { ...project.pictures, [path]: picture } }), path, problem: null };
}

/** Another picture under the same name. The layers that use it take over its grid and keep everything else. */
export function replacePicture(project: Project, path: string, picture: OwnPicture): Added {
  if (!pictureOf(project, path)) return { project, path: null, problem: 'There is no such picture.' };
  const problem = room(project, picture, path);
  if (problem) return { project, path: null, problem };
  const next = changePictureUsers({ ...project, pictures: { ...project.pictures, [path]: picture } }, path, (layer) => withFrames(layer, picture));
  return { project: formed(next), path, problem: null };
}

export function renamePicture(project: Project, library: Library, path: string, to: string): { project: Project; path: string } {
  const picture = pictureOf(project, path);
  if (!picture || `vfx/${cleanName(to, '').toLowerCase()}.png` === path) return { project, path };
  const { [path]: _, ...rest } = project.pictures!;
  const next = freePicturePath({ ...project, pictures: rest }, library, to);
  // the order of the pictures stays
  const pictures = Object.fromEntries(Object.entries(project.pictures!).map(([p, one]) => [p === path ? next : p, one]));
  return { project: changePictureUsers({ ...project, pictures }, path, (layer) => ({ ...layer, texture: next })), path: next };
}

/** Which layers of which effects use a picture. */
export function usesOfPicture(project: Project, path: string): { effect: string; layer: number }[] {
  return Object.entries(project.own).flatMap(([effect, own]) => (own.block.particles ?? []).flatMap((l, layer) => (l.texture === path ? [{ effect, layer }] : [])));
}

/** Removes a picture. The layers that used it show the usual soft dots instead. */
export function removePicture(project: Project, library: Library, path: string): Project {
  if (!pictureOf(project, path)) return project;
  const { [path]: _, ...pictures } = project.pictures!;
  const instead = Object.hasOwn(library.files, 'vfx/glow.png') ? 'vfx/glow.png' : undefined;
  return formed(
    changePictureUsers({ ...project, pictures }, path, (layer) => {
      const { texture: __, flipbook: ___, ...rest } = layer;
      return instead ? { ...rest, texture: instead } : rest;
    }),
  );
}

function changePictureUsers(project: Project, path: string, change: (layer: Layer) => Layer): Project {
  let own = project.own;
  for (const { effect, layer } of usesOfPicture(project, path)) {
    const one = own[effect];
    own = { ...own, [effect]: { ...one, block: { ...one.block, particles: one.block.particles!.map((l, i) => (i === layer ? change(l) : l)) } } };
  }
  return own === project.own ? project : { ...project, own };
}

const withFrames = (layer: Layer, picture: OwnPicture): Layer => {
  const { flipbook: _, ...rest } = layer;
  return picture.frames ? { ...rest, flipbook: { ...picture.frames } } : rest;
};
/** A layer that shows this picture: its path, its grid and the way it is blended. */
export const withPicture = (layer: Layer, path: string, picture: OwnPicture): Layer => ({ ...withFrames(layer, picture), texture: path, blend: picture.blend });

/** "New effect from this picture": one sprite that shows it once, large enough to see, with its own colors. */
export function effectFromPicture(project: Project, library: Library, path: string, wanted?: string): { project: Project; name: string } {
  const picture = pictureOf(project, path);
  if (!picture) return { project, name: '' };
  const stem = path.slice(path.lastIndexOf('/') + 1, -4);
  const name = freeEffectName(project, library, wanted ?? (stem.startsWith('my-') ? stem : `my-${stem}`));
  const frames = picture.frames ? picture.frames.columns * picture.frames.rows : 1;
  // long enough for all of its frames at their own pace
  const lifetime = picture.frames?.fps ? round(clamp(frames / picture.frames.fps, 0.1, 30), 3) : frames > 1 ? round(clamp(frames / 16, 0.4, 8), 3) : 1.2;
  const layer: Layer = withPicture({ burst: 1, lifetime, speed: 0, size: 1.5, alpha: frames > 1 ? 1 : { keys: [[0, 0], [0.1, 1], [0.7, 1], [1, 0]] }, color: '#ffffff' }, path, picture);
  return { project: withOwn(project, name, { from: null, where: 'hit', fire: false, block: { particles: [layer] }, names: [stem] }), name };
}

// ---- undo and redo ------------------------------------------------------------------------------------------------------
export class History<T = Project> {
  #past: T[] = [];
  #future: T[] = [];
  #now: T;
  #merging: string | null = null;
  #most: number;

  constructor(start: T, most = 200) {
    this.#now = start;
    this.#most = most;
  }
  get value(): T {
    return this.#now;
  }
  get canUndo(): boolean {
    return this.#past.length > 0;
  }
  /** what undo brings back */
  get before(): T | undefined {
    return this.#past.at(-1);
  }
  get canRedo(): boolean {
    return this.#future.length > 0;
  }
  /** Changes with the same key, one right after the other, are one step back: a slider being dragged, a name being typed. */
  set(next: T, key: string | null = null): T {
    if (next === this.#now) return next;
    if (key === null || key !== this.#merging) this.#past.push(this.#now);
    if (this.#past.length > this.#most) this.#past.shift();
    this.#now = next;
    this.#future = [];
    this.#merging = key;
    return next;
  }
  /** The next change is a step of its own, whatever its key: call it when a drag ends. */
  close(): void {
    this.#merging = null;
  }
  undo(): T {
    if (this.canUndo) {
      this.#future.push(this.#now);
      this.#now = this.#past.pop()!;
      this.#merging = null;
    }
    return this.#now;
  }
  redo(): T {
    if (this.canRedo) {
      this.#past.push(this.#now);
      this.#now = this.#future.pop()!;
      this.#merging = null;
    }
    return this.#now;
  }
  /** Another project altogether: nothing to go back to. */
  reset(next: T): T {
    this.#past = [];
    this.#future = [];
    this.#merging = null;
    return (this.#now = next);
  }
}
