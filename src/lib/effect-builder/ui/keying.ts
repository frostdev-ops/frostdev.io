// Keyframes as the page works with them: which rows show their tracks, which keys are picked, the moment the marker stands at, and "Record",
// which turns what one changes into keys at that moment. The project itself is changed by state.ts.
import { KEYS, type Ease, type Layer, type LayerKeys, type Spot, type Step, type StepKeys } from '../types.ts';
import { bareColor, effectNamed } from '../model/library.ts';
import { keysLength, stepAt } from '../model/keys.ts';
import { layerKeysOf, setLayerKeys, setStepKeys, type StepChange } from '../model/project.ts';
import { clamp, round } from '../model/values.ts';
import { flightOf, mean, spanOf } from './light.ts';
import { presetKeys, withPreset, type Preset } from './presets.ts';
import type { Studio } from './state.ts';
import { clipOf, countKeys, keyAt, LAST, listOf, trackOf, TRACKS, valueOn, withClip, withEase, withKey, withMoved, withoutKeys, type AnyKeys, type Clip, type Kind, type Picked, type TrackId, type Value } from './tracks.ts';

/** What has keys: an effect on the time line, or a layer of one. */
export interface Subject {
  kind: Kind;
  /** the key of its row on the time line */
  row: string;
  step: Step;
  /** which layer; null: the effect itself */
  index: number | null;
  layer: Layer | null;
  keys: AnyKeys | undefined;
}
export const rowOf = (step: string, index: number | null): string => (index === null ? step : `${step}/${index}`);

/** Seconds one sprite of a layer lives, about. */
export const lifeOf = (layer: Layer): number => Math.max(mean(layer.lifetime), 0.02);
/** How far through its life the sprite is that one follows, so many seconds after the layer's effect began. A burst is one sprite's life and then
    its end; what sends out again and again is followed from one sprite to the next. */
export function ageAt(layer: Layer, seconds: number): number {
  const life = lifeOf(layer), since = seconds - (layer.delay ?? 0);
  if (since <= life || (!layer.rate && !layer.loop)) return clamp(since / life, 0, 1);
  const round = Math.max(layer.duration ?? 1, 0.05), every = layer.loop && !layer.rate ? Math.ceil(life / round - 1e-6) * round : life;
  return clamp((since % every) / life, 0, 1);
}

export class Keying {
  recording = false;
  /** a touch adds to what is picked, and a pull over an empty place picks several: for fingers, which have no Shift */
  several = false;
  clip: Clip | null = null;
  /** the picked keys, all of one row */
  picks: readonly Picked[] = [];
  #of = '';
  #open = new Set<string>();
  #studio: Studio;

  constructor(studio: Studio) {
    this.#studio = studio;
  }

  // ---- what it is about -------------------------------------------------------------------------------------------------------
  /** The chosen effect or, one step deeper, the chosen layer. */
  get subject(): Subject | null {
    const { step, opened, part } = this.#studio;
    if (!step) return null;
    return opened ? (typeof part === 'number' ? this.of(rowOf(step.id, part)) : null) : this.of(step.id);
  }
  of(row: string): Subject | null {
    const [id, index] = row.split('/');
    const step = this.#studio.project.steps.find((s) => s.id === id);
    if (!step) return null;
    if (index === undefined) return { kind: 'step', row, step, index: null, layer: null, keys: step.keys };
    const used = this.#studio.usedBy(step), at = Number(index), layer = used?.block.particles?.[at];
    return layer ? { kind: 'layer', row, step, index: at, layer, keys: used!.keys[at] ?? undefined } : null;
  }
  // a layer is remembered by its name, so that it stays unfolded when it moves up or down
  #mark(row: string): string {
    const it = this.of(row);
    return !it || it.index === null ? row : `${it.step.id}/ ${this.#studio.usedBy(it.step)?.names[it.index] ?? it.index}`;
  }
  isOpen = (row: string): boolean => this.#open.has(this.#mark(row));
  open(row: string, on = true): void {
    if (this.isOpen(row) === on) return;
    if (on) this.#open.add(this.#mark(row));
    else {
      this.#open.delete(this.#mark(row));
      if (this.#of === row) this.picks = [];
    }
    this.#studio.touched();
  }
  renamed(step: string, from: string, to: string): void {
    if (this.#open.delete(`${step}/ ${from}`)) this.#open.add(`${step}/ ${to}`);
  }

  // ---- time ---------------------------------------------------------------------------------------------------------------------
  /** Where the marker is for a subject, in the time of its keys. */
  moment(it: Subject): number {
    const own = (this.#studio.clock.time - it.step.at / 1000) * it.step.speed;
    if (it.layer) return round(ageAt(it.layer, own), 4);
    const ms = Math.round(clamp(own * 1000, 0, LAST.step)), keys = it.keys as StepKeys | undefined, long = keys?.loop ? keysLength(keys) : 0;
    return long > 0 && ms > long ? ms % long : ms;
  }
  /** The second of the rows at which the marker stands at this moment. */
  secondOf(it: Subject, at: number): number {
    if (it.layer) return (it.layer.delay ?? 0) + at * lifeOf(it.layer);
    return it.step.at / 1000 + at / 1000 / it.step.speed;
  }

  // ---- values ---------------------------------------------------------------------------------------------------------------------
  value(it: Subject, id: TrackId, at = this.moment(it)): Value {
    return valueOn(it.kind, it.keys, id, at);
  }
  edit(it: Subject, keys: AnyKeys | undefined, key?: string): void {
    const studio = this.#studio;
    if (it.index === null) return void studio.change(setStepKeys(studio.project, it.step.id, (keys as StepKeys) ?? null), key ? `${it.step.id}:keys ${key}` : null);
    if (!keys && !it.keys) return;
    let lost = false;
    studio.editOwn((project, name) => {
      // A first edit of a library layer may have just put it on the item.
      const initial = project !== studio.project && key !== 'stay' ? layerKeysOf(project, name, it.index!) : null;
      const next = setLayerKeys(project, name, it.index!, initial ? { ...initial, ...keys } : (keys as LayerKeys) ?? null);
      lost = next.lost !== null;
      return next.project;
    }, key && `${it.index}:keys ${key}`);
    if (lost) studio.note({ text: 'Your keyframes take the place of the motion this layer had. A layer has one or the other.', action: studio.back() });
  }
  set(it: Subject, id: TrackId, at: number, to: Value, key?: string): void {
    if (this.#room(it, id, at)) this.edit(it, withKey(it.kind, it.keys, id, at, to), key);
  }
  /** Whether a track has a key at this moment or takes one more. When not, that is said. */
  #room(it: Subject, id: TrackId, at: number): boolean {
    const room = keyAt(it.kind, it.keys, id, at) !== undefined || listOf(it.keys, id).length < KEYS[it.kind];
    if (!room) this.#studio.note({ kind: 'warn', text: `${trackOf(it.kind, id).name} has ${KEYS[it.kind]} keys, as many as a track can hold. Take one away first.` });
    return room;
  }
  /** The diamond beside a track: a key at the marker with the value of now, or none any more. */
  toggle(it: Subject, id: TrackId): void {
    const at = this.moment(it), there = keyAt(it.kind, it.keys, id, at);
    if (there) this.#remove(it, [{ track: id, at: there.at }]);
    else {
      this.set(it, id, at, this.value(it, id, at));
      const now = this.of(it.row), made = now && keyAt(it.kind, now.keys, id, at);
      if (made) this.pick(it.row, [{ track: id, at: made.at }]);
    }
  }

  // ---- picked keys -----------------------------------------------------------------------------------------------------------------
  picksOf = (row: string): readonly Picked[] => (this.#of === row ? this.picks : []);
  isPicked = (row: string, track: TrackId, at: number): boolean => this.picksOf(row).some((p) => p.track === track && p.at === at);
  pick(row: string, picks: readonly Picked[]): void {
    this.#of = row;
    this.picks = picks;
    this.#studio.touched();
  }
  clear(): boolean {
    if (!this.picks.length) return false;
    this.pick('', []);
    return true;
  }
  /** Only what is still there stays picked, and only in the row one is in. */
  tidy(): void {
    if (!this.picks.length) return;
    const it = this.of(this.#of), now = this.subject;
    this.picks = it && now?.row === it.row && this.isOpen(it.row) ? this.picks.filter((p) => listOf(it.keys, p.track).some((k) => k.at === p.at)) : [];
  }
  #picked(): Subject | null {
    return this.picks.length ? this.of(this.#of) : null;
  }
  #remove(it: Subject, picks: readonly Picked[]): void {
    this.edit(it, withoutKeys(it.kind, it.keys!, picks));
  }
  removePicked(): boolean {
    const it = this.#picked();
    if (!it?.keys) return false;
    this.#remove(it, this.picks);
    this.clear();
    return true;
  }
  ease(ease: Ease): void {
    const it = this.#picked();
    if (it?.keys) this.edit(it, withEase(it.kind, it.keys, this.picks, ease));
  }
  /** Moves the picked keys from where they were when a pull began. */
  move(was: { it: Subject; picks: readonly Picked[] }, by: number, key?: string): void {
    if (!was.it.keys) return;
    const { keys, picks } = withMoved(was.it.kind, was.it.keys, was.picks, by);
    this.#of = was.it.row;
    this.picks = picks;
    this.edit(was.it, keys, key);
  }
  copy(): boolean {
    const it = this.#picked();
    if (!it?.keys) return false;
    this.clip = clipOf(it.kind, it.keys, this.picks);
    this.#studio.acting.copiedLast = false;
    this.#studio.note({ text: `${this.picks.length === 1 ? 'The key is' : `${this.picks.length} keys are`} copied. Ctrl+V or Paste puts ${this.picks.length === 1 ? 'it' : 'them'} down at the marker.` });
    this.#studio.touched();
    return true;
  }
  /** Puts the copied keys down with the first of them at the marker. */
  paste(): boolean {
    const it = this.subject, { clip } = this;
    if (!it || !clip) return false;
    if (clip.kind !== it.kind) {
      this.#studio.note({ kind: 'warn', text: clip.kind === 'step' ? 'These keys are of an effect. A layer has keys of its own, over the life of a sprite.' : 'These keys are of a layer. They go into another layer, not onto the time line.' });
      return true;
    }
    this.#put(it, clip);
    return true;
  }
  /** The same keys once more at the marker. */
  double(): void {
    const it = this.#picked();
    if (!it?.keys) return;
    this.#put(it, clipOf(it.kind, it.keys, this.picks));
  }
  #put(it: Subject, clip: Clip): void {
    const { keys, picks, late, full } = withClip(it.kind, it.keys, clip, this.moment(it)), s = (n: number) => (n === 1 ? 'key' : 'keys');
    this.open(it.row);
    if (picks.length) {
      this.edit(it, keys);
      this.pick(it.row, picks);
    }
    const why = [late ? `${late} ${s(late)} would come after the end` : '', full ? `there is no room for ${full} ${s(full)}, a track holds ${KEYS[it.kind]}` : ''].filter(Boolean).join(', and ');
    if (why) this.#studio.note({ kind: 'warn', text: `${picks.length ? 'Not all of them are here' : 'Nothing was put down'}: ${why}.${late ? ' Move the marker back and paste again.' : ''}` });
  }

  // ---- presets ---------------------------------------------------------------------------------------------------------------------
  /** One round of an effect that has no end, in seconds. */
  static readonly ROUND = 2;
  preset(preset: Preset, it = this.subject): void {
    if (!it) return;
    const { library, project } = this.#studio;
    let keys: AnyKeys;
    if (it.kind === 'layer') keys = presetKeys(preset, 'layer');
    else {
      const { from, ends } = spanOf(library, project, it.step), endless = ends === Infinity;
      keys = presetKeys(preset, 'step', endless ? Keying.ROUND : Math.max(0.1, (ends - from) * it.step.speed), endless);
    }
    this.picks = [];
    this.edit(it, withPreset(it.kind, it.keys, keys));
    this.open(it.row);
    this.#studio.playOnce();
  }
  removeAll(it = this.subject): void {
    if (!it?.keys) return;
    const count = countKeys(it.kind, it.keys);
    this.edit(it, undefined);
    this.#studio.note({ text: count === 1 ? 'The key is gone.' : `${count} keys are gone.`, action: this.#studio.back() });
  }
  /** curved, loop, around, vary: what is said of all keys together. */
  say(it: Subject, change: Record<string, boolean | number | undefined>, key?: string): void {
    const next = { ...it.keys, ...change } as Record<string, unknown>;
    for (const [name, value] of Object.entries(next)) if (value === undefined || value === false || value === 0) delete next[name];
    this.edit(it, Object.keys(next).length ? (next as AnyKeys) : undefined, key);
  }

  // ---- record ------------------------------------------------------------------------------------------------------------------------
  record(on: boolean): void {
    if (on === this.recording) return;
    this.recording = on;
    const it = this.subject;
    if (on) {
      this.#studio.rest();
      if (it) this.open(it.row);
    }
    this.#studio.touched();
  }
  /** A value for a moment. What had no key yet also gets one at the beginning, with how it was, or nothing would move. */
  #recorded(it: Subject, keys: AnyKeys | undefined, id: TrackId, at: number, to: Value, was: Value = trackOf(it.kind, id).usual): AnyKeys | undefined {
    const first = at > 0 && !listOf(keys, id).length;
    return withKey(it.kind, first ? withKey(it.kind, keys, id, 0, was) : keys, id, at, to);
  }
  /** Sets a value at the marker as "Record" does. */
  recordValue(it: Subject, id: TrackId, to: Value, key: string): void {
    this.#studio.rest();
    this.open(it.row);
    if (this.#room(it, id, this.moment(it))) this.edit(it, this.#recorded(it, it.keys, id, this.moment(it), to), `record ${key}`);
  }
  /** The place key at the marker, made when there is none, so that the stage can pull it. */
  placeKey(it: Subject): { index: number; at: number } {
    const at = this.moment(it);
    if (!keyAt(it.kind, it.keys, 'place', at)) this.recordValue(it, 'place', this.value(it, 'place', at), 'place');
    const list = listOf(this.of(it.row)?.keys, 'place'), index = list.findIndex((k) => Math.abs(k.at - at) <= (it.kind === 'step' ? 8 : 0.004));
    return { index, at: list[index]?.at ?? at };
  }
  setPlace(row: string, index: number, to: Spot, key: string): void {
    const it = this.of(row), had = it && listOf(it.keys, 'place')[index];
    if (it && had) this.set(it, 'place', had.at, to, key);
  }

  /** How high a step stands while nobody has said a height. A height that is said counts from the feet and takes the place of this one. */
  #height(step: Step): number {
    const used = this.#studio.usedBy(step), along = step.along ?? 0;
    if (!used || used.where === 'beam' || flightOf(step) !== null || (along > 0 && along < 1)) return 0;
    return (used.from === null ? undefined : effectNamed(this.#studio.library, used.from)?.up) ?? ({ aura: 1, orb: 1, hit: 1.05, bolt: 1.05, cone: 1.15, cast: 1.3 } as Record<string, number>)[used.where] ?? 0;
  }
  /** A step as it is at the marker. What the panel shows while "Record" is on. */
  seen(step: Step): Step {
    if (!this.recording || !step.keys) return step;
    const now = stepAt(step.keys, this.moment({ kind: 'step', row: step.id, step, index: null, layer: null, keys: step.keys })), r = (v: number) => round(v, 3);
    return {
      ...step, side: r(step.side + now.place[0]), up: now.place[1] ? r((step.up || this.#height(step)) + now.place[1]) : step.up, ahead: r(step.ahead + now.place[2]), yaw: r(step.yaw + now.turn[0]), pitch: r(step.pitch + now.turn[1]),
      size: r(step.size * now.size), brightness: r(step.brightness * now.brightness), count: r(step.count * now.count), tint: now.tint ?? step.tint,
    };
  }
  /** What a change of a step's settings is while "Record" is on: keys at the marker for all that can have some, the rest as it was asked for. */
  recorded(step: Step, change: StepChange): StepChange {
    const it: Subject = { kind: 'step', row: step.id, step, index: null, layer: null, keys: step.keys };
    const { side, up, ahead, yaw, pitch, size, brightness, count, tint, ...rest } = change, out: StepChange = rest, at = this.moment(it), now = this.seen(step);
    let keys: AnyKeys | undefined = step.keys;
    const put = (id: TrackId, to: Value, was?: Value) => void (this.#room({ ...it, keys }, id, at) && (keys = this.#recorded(it, keys, id, at, to, was)));
    if (side !== undefined || up !== undefined || ahead !== undefined) put('place', [(side ?? now.side) - step.side, up || now.up ? (up || now.up) - (step.up || this.#height(step)) : 0, (ahead ?? now.ahead) - step.ahead]);
    if (yaw !== undefined || pitch !== undefined) put('turn', [(yaw ?? now.yaw) - step.yaw, (pitch ?? now.pitch) - step.pitch]);
    for (const [id, to] of [['size', size], ['brightness', brightness], ['count', count]] as const) {
      if (to === undefined) continue;
      if (step[id] > 0) put(id, to / step[id]);
      // nothing times anything is nothing: the step takes the value, and was nothing before the key
      else (put(id, 1, 0), (out[id] = to));
    }
    if (tint !== undefined) {
      const bare = bareColor(this.#studio.library, this.#studio.usedBy(step)?.fire ?? false);
      put('tint', tint ?? bare, step.tint ?? bare);
    }
    if (keys !== step.keys) {
      this.#studio.rest();
      this.open(it.row);
      out.keys = keys as StepKeys | undefined;
    }
    return out;
  }
  /** Which knobs of the panel have keys, to mark them. */
  keyed = (step: Step, id: TrackId): boolean => TRACKS.step.some((t) => t.id === id) && listOf(step.keys, id).length > 0;
}
