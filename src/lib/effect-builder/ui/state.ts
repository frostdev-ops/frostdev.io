// What the page is about at this moment: the project with its history, what is chosen, how deep one has gone, and what the stage shows.
import type { Layer, Library, Light, Motion, Picture, Project, Step } from '../types.ts';
import { effectNamed, sequenceNamed } from '../model/library.ts';
import type { GearType } from '../model/gear.ts';
import { newTarget, type Target } from './item.ts';
import type { Rehearsal } from './scene.ts';
import { itemType } from '../model/export-gear.ts';
import { addStep, copyStep, effectOf, History, keysLostBy, layersOf, newProject, openStep, ownOf, removeStep, renameProject, setLayer, setLight, updateStep, type Row, type StepChange, type Used } from '../model/project.ts';
import { MOST_OWN, MOST_STEPS } from '../model/share.ts';
import { addText, fromText } from '../model/words.ts';
import { Acting, type ListOpen } from './acting.ts';
import { FIRST, newRow, placeForNew } from './choices.ts';
import { Keying } from './keying.ts';
import { spanOf } from './light.ts';

/** A layer by its place, or the light of the effect. */
export type Part = number | 'light';
export type Alone = 'all' | 'step' | 'part';
export interface Preview {
  name: string;
  sequence: boolean;
  project: Project;
}
export interface Note {
  text: string;
  /** what the button beside it says and does */
  action?: { label: string; run: () => void; /** what it brings back: once undo brings back something else, the note goes */ to?: Project };
  kind?: 'warn';
}
export interface Switch {
  id: string;
  value: number;
  name: string;
  about: string;
  shaders: string[];
}
export interface Data {
  library: Library;
  motions: readonly Motion[];
  pictures: readonly Picture[];
  switches: readonly Switch[];
}
/** The clock of the stage, for what depends on the moment. */
export interface Clock {
  readonly playing: boolean;
  readonly time: number;
}
interface Events {
  /** the project changed */
  project: Project;
  /** something else is chosen, opened or shown alone */
  choice: null;
  preview: Preview | null;
  note: Note | null;
  /** the clock went on, or stands at another moment */
  time: null;
  /** the clock has to stand still: something is about this one moment */
  rest: null;
  /** the chosen effect got a new motion: it plays once when nothing runs */
  once: null;
  /** another project took the place of this one */
  arrived: Project;
}

export class Studio {
  readonly data: Data;
  readonly library: Library;
  readonly keying: Keying;
  readonly acting: Acting;
  clock: Clock = { playing: false, time: 0 };
  chosen: string | null = null;
  opened = false;
  part: Part = 0;
  alone: Alone = 'all';
  preview: Preview | null = null;
  /** Only a rehearsal. Leave the time line and the saved stance alone. */
  swing = false;
  trying: Rehearsal | null = null;
  // The export target is a choice for this visit. It stays out of files and links.
  #targets = new WeakMap<Project, Target>();
  get target(): Target {
    if (!this.#targets.has(this.project)) this.#targets.set(this.project, newTarget());
    return this.#targets.get(this.project)!;
  }
  get itemKind(): GearType { return this.target.kind ?? itemType(this.project); }
  #history: History;
  #heard: { [K in keyof Events]?: ((value: Events[K]) => void)[] } = {};

  constructor(data: Data, start?: Project) {
    this.data = data;
    this.library = data.library;
    this.#history = new History(start ?? newProject());
    this.chosen = this.project.steps[0]?.id ?? null;
    this.keying = new Keying(this);
    this.acting = new Acting(this);
  }

  on<K extends keyof Events>(event: K, listener: (value: Events[K]) => void): void {
    ((this.#heard[event] ??= []) as ((value: Events[K]) => void)[]).push(listener);
  }
  #tell<K extends keyof Events>(event: K, value: Events[K]): void {
    for (const listener of this.#heard[event] ?? []) listener(value);
  }
  note(note: Note | null): void {
    this.#tell('note', note);
  }
  tick(): void {
    this.#tell('time', null);
  }
  rest(): void {
    if (this.clock.playing) this.#tell('rest', null);
  }
  playOnce(): void {
    this.#tell('once', null);
  }
  /** Something else is chosen, unfolded or picked. */
  touched(): void {
    this.keying.tidy();
    this.#tell('choice', null);
  }

  // ---- the project ----------------------------------------------------------------------------------------------------------
  get project(): Project {
    return this.#history.value;
  }
  get canUndo(): boolean {
    return this.#history.canUndo;
  }
  get canRedo(): boolean {
    return this.#history.canRedo;
  }
  /** Changes with the same key, one after the other, are one step back. false: it was not taken, because a project has an end: what is over it would
      be gone when the project is opened again. */
  change(next: Project, key: string | null = null, target = this.target): boolean {
    if (next === this.project) return true;
    const full = tooMuch(this.project, next);
    if (full) {
      this.chosen = this.step?.id ?? this.project.steps.at(-1)?.id ?? null;
      this.note({ kind: 'warn', text: full });
      this.touched();
      return false;
    }
    this.#targets.set(next, target);
    this.#history.set(next, key);
    this.#changed();
    return true;
  }
  /** A drag is over: the next change is a step of its own. */
  settle(): void {
    this.#history.close();
  }
  /** The way back for a note about the last change. */
  back(label = 'Undo'): Note['action'] {
    return { label, run: () => this.undo(), to: this.#history.before };
  }
  get before(): Project | undefined {
    return this.#history.before;
  }
  undo(): void {
    if (!this.canUndo) return;
    this.#history.undo();
    this.#changed();
  }
  redo(): void {
    if (!this.canRedo) return;
    this.#history.redo();
    this.#changed();
  }
  #changed(): void {
    this.trying = null;
    this.#endPreview();
    const { steps } = this.project;
    if (!steps.some((s) => s.on)) this.swing = false;
    this.acting.tidy();
    // with a movement picked no effect is
    if (this.chosen === null ? !this.acting.pick : !steps.some((s) => s.id === this.chosen)) {
      this.chosen = steps.at(-1)?.id ?? null;
      this.opened = false;
      this.alone = 'all';
    }
    this.#holdPart();
    this.keying.tidy();
    this.#tell('project', this.project);
    this.touched();
  }
  /** Another project in the place of this one. Undo brings the old one back. */
  replace(project: Project, target = newTarget()): void {
    this.swing = false;
    this.chosen = project.steps[0]?.id ?? null;
    this.opened = false;
    this.alone = 'all';
    this.acting.pick = this.acting.open = null;
    this.#history.close();
    this.change(project, null, target);
    this.#history.close();
    this.#tell('arrived', project);
  }

  // ---- steps ----------------------------------------------------------------------------------------------------------------
  get step(): Step | null {
    return this.project.steps.find((s) => s.id === this.chosen) ?? null;
  }
  usedBy(step: Step): Used | undefined {
    return effectOf(this.project, this.library, step.use);
  }
  isOwn(use: string): boolean {
    return ownOf(this.project, use) !== undefined;
  }
  choose(id: string | null): void {
    this.#endPreview();
    this.acting.pick = null;
    if (id !== this.chosen) {
      this.trying = null;
      this.chosen = id;
      this.part = 0;
      if (!id) this.opened = false;
    }
    this.touched();
  }
  /** The list of movements, or null: none. */
  openList(list: ListOpen | null): void {
    this.#endPreview();
    this.acting.open = list;
    this.touched();
  }
  /** No effect is chosen: a movement is picked in its place. */
  letGo(): void {
    this.trying = null;
    this.#endPreview();
    this.chosen = null;
    this.opened = false;
    this.alone = 'all';
    this.part = 0;
    this.touched();
  }
  editStep(change: StepChange, key?: string, id = this.chosen): void {
    const step = this.project.steps.find((s) => s.id === id);
    if (!step) return;
    const now = this.keying.recording ? this.keying.recorded(step, change) : change;
    // a track that is full takes nothing, and nothing is no step back
    if (Object.keys(now).length) this.change(updateStep(this.project, step.id, now), key ? `${id}:${key}` : null);
  }
  /** Puts an effect or a ready sequence on the time line. Without "at" the page decides where. Gives back where it starts, in milliseconds; null: there was no room.
      base: the project it goes into when that is another one than now, so that both are one step back. */
  add(name: string, at?: number, base = this.project, change: StepChange = {}): number | null {
    const step = this.step;
    const place = at ?? placeForNew({ ...this.#now(), project: this.project, chosen: step && { step, ends: spanOf(this.library, this.project, step).ends } });
    const start = Math.max(0, Math.round(place));
    const on = step?.on ?? base.steps.find((s) => s.on)?.on;
    if (sequenceNamed(this.library, name)) {
      const added = addText(this.library, base, name, start), { ids } = added;
      const project = on ? ids.reduce((p, id) => updateStep(p, id, { on }), added.project) : added.project;
      if (!ids.length) return start;
      this.chosen = ids[0];
      // a project that begins with a ready sequence is called like it
      if (!this.#fresh(project.steps.length === ids.length && project.name === newProject().name ? renameProject(project, name) : project)) return null;
    } else {
      const { project, id } = addStep(base, name, { ...newRow(this.library, effectOf(base, this.library, name)), at: start, ...change, ...(on && !('on' in change) ? { on } : {}) });
      this.chosen = id;
      if (!this.#fresh(project)) return null;
    }
    return start;
  }
  #fresh(project: Project): boolean {
    this.opened = false;
    this.alone = 'all';
    this.part = 0;
    this.acting.pick = null;
    this.settle();
    const taken = this.change(project);
    this.settle();
    return taken;
  }
  #now(): Clock {
    // while something is only looked at, its clock says nothing about the project
    return this.preview ? { playing: false, time: 0 } : this.clock;
  }
  copy(id = this.chosen): void {
    if (!id) return;
    const copied = copyStep(this.project, id);
    this.acting.pick = null;
    this.chosen = copied.id;
    this.change(copied.project);
  }
  remove(id = this.chosen): void {
    if (!id) return;
    const { steps } = this.project;
    const at = steps.findIndex((s) => s.id === id);
    if (id === this.chosen) {
      this.chosen = (steps[at + 1] ?? steps[at - 1])?.id ?? null;
      this.opened = false;
    }
    if (this.alone !== 'all') this.alone = 'all';
    this.change(removeStep(this.project, id));
  }

  // ---- one step deeper --------------------------------------------------------------------------------------------------------
  open(id = this.chosen, part: Part = 0): void {
    if (!id) return;
    this.trying = null;
    this.#endPreview();
    this.acting.pick = null;
    this.chosen = id;
    this.opened = true;
    this.part = part;
    this.alone = 'step';
    this.#holdPart();
    this.touched();
  }
  close(): void {
    this.opened = false;
    this.alone = 'all';
    this.touched();
  }
  choosePart(part: Part): void {
    this.part = part;
    this.touched();
  }
  show(alone: Alone): void {
    this.alone = alone;
    this.touched();
  }
  get rows(): Row[] {
    const used = this.step && this.usedBy(this.step);
    return used ? layersOf(used) : [];
  }
  get layer(): Layer | null {
    return typeof this.part === 'number' ? (this.rows[this.part]?.layer ?? null) : null;
  }
  get light(): Light | null {
    return (this.step && this.usedBy(this.step)?.block.light) ?? null;
  }
  #holdPart(): void {
    const count = this.rows.length;
    if (this.part === 'light' ? !this.light : this.part >= count) this.part = count ? (this.part === 'light' ? 0 : count - 1) : this.light ? 'light' : 0;
  }
  /** Changes the layers of the chosen effect. The first change makes the library's effect one's own, and the page says so. */
  editOwn(change: (project: Project, name: string) => Project, key?: string, part?: Part): void {
    if (!this.chosen) return;
    const before = this.project;
    const { project, name } = openStep(before, this.library, this.chosen);
    const next = change(project, name);
    if (next === project) return;
    if (part !== undefined) this.part = part;
    if (project !== before) this.settle();
    if (!this.change(next, key ? `${name}:${key}` : null)) return;
    if (project !== before) this.note({ text: `This is now your own effect, ${name}. Your mod takes its files along.`, action: this.back() });
  }
  editLayer(change: Partial<Layer>, key?: string): void {
    const at = this.part;
    if (typeof at !== 'number') return;
    let lost = false;
    this.editOwn((project, name) => {
      const layer = ownOf(project, name)?.block.particles?.[at];
      if (!layer) return project;
      const next: Layer = { ...layer, ...change };
      for (const k of Object.keys(change) as (keyof Layer)[]) if (change[k] === undefined) delete next[k];
      lost = keysLostBy(project, name, at, next) !== null;
      return setLayer(project, name, at, next);
    }, key && `${at}:${key}`);
    if (lost) this.keysGone();
  }
  keysGone(): void {
    this.note({ text: 'This motion takes the place of your keyframes. A layer has one or the other.', action: this.back() });
  }
  editLight(change: Partial<Light>, key?: string): void {
    this.editOwn((project, name) => {
      const next: Light = { ...ownOf(project, name)?.block.light, ...change };
      for (const k of Object.keys(change) as (keyof Light)[]) if (change[k] === undefined) delete next[k];
      return setLight(project, name, next);
    }, key && `light:${key}`);
  }

  // ---- only looking ------------------------------------------------------------------------------------------------------------
  look(name: string): void {
    const sequence = sequenceNamed(this.library, name) !== undefined;
    if (!sequence && !effectNamed(this.library, name)) return;
    this.trying = null;
    const project = sequence ? fromText(this.library, name).project : addStep(newProject(name), name, newRow(this.library, effectOf(this.project, this.library, name))).project;
    const on = this.step?.on ?? this.project.steps.find((s) => s.on)?.on;
    this.preview = { name, sequence, project: on ? project.steps.reduce((p, s) => updateStep(p, s.id, { on }), project) : project };
    this.#tell('preview', this.preview);
  }
  endPreview(): void {
    this.#endPreview();
  }
  #endPreview(): void {
    if (!this.preview) return;
    this.preview = null;
    this.#tell('preview', null);
  }
}

/** What somebody sees who comes for the first time. */
export const firstProject = (library: Library): Project =>
  sequenceNamed(library, FIRST.sequence) ? fromText(library, FIRST.sequence).project : library.effects.length ? addStep(newProject(), library.effects[0].name).project : newProject();

/** What to say when a change would make a project larger than one can be. null: it has room. */
function tooMuch(now: Project, next: Project): string | null {
  const steps = next.steps.length, own = Object.keys(next.own).length;
  if (steps > MOST_STEPS && steps > now.steps.length) return `A project holds ${MOST_STEPS} effects on the time line at most, so this one was not added.`;
  return own > MOST_OWN && own > Object.keys(now.own).length ? `A project holds ${MOST_OWN} effects of its own at most, so this one was not made.` : null;
}
