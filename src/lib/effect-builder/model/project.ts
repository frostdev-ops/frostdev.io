// The document and how it changes. A change gives a new project and leaves the old one as it was, so that undo is a list.
import type { Effect, Layer, Library, Light, OwnEffect, Project, Step, Where } from '../types.ts';
import { effectNamed } from './library.ts';
import { cleanName, freeName, titleOf } from './names.ts';
import { clamp, clone, parseHex, toHex } from './values.ts';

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
  return { project: { ...project, steps: project.steps.toSpliced(clamp(index, 0, project.steps.length), 0, step) }, id: step.id };
}

export function updateStep(project: Project, id: string, change: StepChange & { use?: string }): Project {
  return { ...project, steps: project.steps.map((s) => (s.id === id ? makeStep(id, change.use ?? s.use, { ...s, ...change }) : s)) };
}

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

export const removeStep = (project: Project, id: string): Project => ({ ...project, steps: project.steps.filter((s) => s.id !== id) });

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
}

export const ownOf = (project: Project, use: string): OwnEffect | undefined => (Object.hasOwn(project.own, use) ? project.own[use] : undefined);

/** What a step's "use" stands for. */
export function effectOf(project: Project, library: Library, use: string): Used | undefined {
  const own = ownOf(project, use);
  if (own) return { block: own.block, where: own.where, fire: own.fire, from: own.from, own: true, names: own.names ?? layerNames(own.block), off: own.off ?? [] };
  const found = effectNamed(library, use);
  return found && { block: found.block, where: found.where, fire: found.fire, from: found.name, own: false, names: layerNames(found.block), off: [] };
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

const withOwn = (project: Project, name: string, own: OwnEffect): Project => ({ ...project, own: { ...project.own, [name]: own } });

/** Takes an effect (the library's or an own one) into a new one of one's own. */
export function openEffect(project: Project, library: Library, use: string, wanted = `my-${use}`): { project: Project; name: string } {
  const used = effectOf(project, library, use);
  if (!used) return { project, name: use };
  const name = freeEffectName(project, library, wanted);
  const own: OwnEffect = { from: used.from, where: used.where, fire: used.fire, block: clone(used.block), names: [...used.names] };
  if (used.off.length) own.off = [...used.off];
  return { project: withOwn(project, name, own), name };
}

/** Opens the effect of a step so that its layers can be changed. A step that has one of its own keeps it. */
export function openStep(project: Project, library: Library, id: string): { project: Project; name: string } {
  const step = project.steps.find((s) => s.id === id);
  if (!step || ownOf(project, step.use) || !effectNamed(library, step.use)) return { project, name: step?.use ?? '' };
  const opened = openEffect(project, library, step.use);
  return { project: updateStep(opened.project, id, { use: opened.name }), name: opened.name };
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
  return { ...project, steps: project.steps.filter((s) => s.use !== name), own };
}

// ---- layers of an own effect ----------------------------------------------------------------------------------------------
export interface Row {
  layer: Layer;
  name: string;
  on: boolean;
}

export function layersOf(used: Pick<Used, 'block' | 'names' | 'off'> | OwnEffect): Row[] {
  const names = used.names ?? layerNames(used.block);
  return (used.block.particles ?? []).map((layer, i) => ({ layer, name: names[i] ?? `layer-${i + 1}`, on: !used.off?.includes(i) }));
}

/** Changes the list of layers of an own effect; names and switched off layers go along. */
function changeLayers(project: Project, name: string, change: (rows: Row[]) => Row[]): Project {
  const own = ownOf(project, name);
  if (!own) return project;
  const rows = change(layersOf(own));
  const next: OwnEffect = { from: own.from, where: own.where, fire: own.fire, block: { ...own.block, particles: rows.map((r) => r.layer) }, names: rows.map((r) => r.name) };
  const off = rows.flatMap((r, i) => (r.on ? [] : [i]));
  if (off.length) next.off = off;
  return withOwn(project, name, next);
}
const free = (rows: Row[], name: string): string => freeName(name, rows.map((r) => r.name));

export function addLayer(project: Project, name: string, layer: Layer, index = Infinity, called = 'layer'): Project {
  return changeLayers(project, name, (rows) => rows.toSpliced(clamp(index, 0, rows.length), 0, { layer: clone(layer), name: free(rows, cleanName(called, 'layer')), on: true }));
}
export function copyLayer(project: Project, name: string, index: number): Project {
  return changeLayers(project, name, (rows) => (rows[index] ? rows.toSpliced(index + 1, 0, { ...rows[index], layer: clone(rows[index].layer), name: free(rows, rows[index].name) }) : rows));
}
export function moveLayer(project: Project, name: string, index: number, to: number): Project {
  return changeLayers(project, name, (rows) => (rows[index] ? rows.toSpliced(index, 1).toSpliced(clamp(to, 0, rows.length - 1), 0, rows[index]) : rows));
}
export const removeLayer = (project: Project, name: string, index: number): Project => changeLayers(project, name, (rows) => rows.filter((_, i) => i !== index));
export const setLayer = (project: Project, name: string, index: number, layer: Layer): Project =>
  changeLayers(project, name, (rows) => rows.map((r, i) => (i === index ? { ...r, layer } : r)));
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
  let next = changeLayers(project, into, (have) => rows.reduce((all, r) => [...all, { layer: clone(r.layer), name: free(all, r.name), on: r.on }], have));
  if (indices === null && source.block.light && !ownOf(next, into)!.block.light) next = setLight(next, into, source.block.light);
  return next;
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
