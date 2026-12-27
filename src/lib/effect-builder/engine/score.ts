// The time line: every step's play at the same moment, forward tick by tick and back to any other moment. No graphics here.
//
// A step's play is a matter of its own numbers and the ticks since it began, so any moment can be made again: from the nearest one kept (once
// a second, later more seldom) and on from there. A step that changed gets a second play, brought to the present in slices while the first one stays in the picture.
import type { Sprites, Hooks, LightNow, Saved } from './sim.ts';
import { Play, TICK } from './sim.ts';
import { SHADERS } from '../shaders/index.ts';
import { keysHooks } from './keys.ts';
import { HOLD_TEMPLATE } from '../model/keys.ts';
import { KS, type LayerNumbers } from './numbers.ts';
import { fades, lifeOf, moves, placeAt, wordsAt, type Part } from './rules.ts';

const RATE = 60, KEPT_EVERY = 60, KEPT_MOST = 40;

const modules = new Map<string, Record<number, Hooks>>();
/** The shaders these need, loaded once. A shader the library does not have is left out: its layer moves and looks as its other numbers say. */
export async function learn(layers: LayerNumbers[]): Promise<void> {
  const files = new Set(layers.map((l) => l.shader).filter((f): f is string => f !== null && f in SHADERS && !modules.has(f)));
  await Promise.all([...files].map(async (f) => { modules.set(f, (await SHADERS[f]()).motions); }));
}
export const hooksOf = (l: LayerNumbers): Hooks | null => (l.keys ? keysHooks(l.keys, l.shader === HOLD_TEMPLATE) : l.shader ? modules.get(l.shader)?.[Math.floor(l.sprite.f32[KS.user])] ?? null : null);

const seedOf = (text: string): number => {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  return (h ^ (h >>> 13)) | 0;
};

/** A step's play from its start. */
export function playOf({ numbers, layers, id }: Part): Play {
  const mine = layers.map((i) => numbers.layers[i]);
  return new Play({ ...numbers, layers: mine }, mine.map(hooksOf), layers.map((i) => seedOf(`${id} ${i}`)));
}

class Actor {
  /** ticks since it began, whether they were worked out or left out */
  tick = 0;
  private play: Play;
  private readonly saved = new Map<number, Saved>();
  private readonly part: Part;
  private words: Part;
  /** so many ticks were left out at the start: a loop that has run for long looks the same from a later start */
  private skipped = 0;
  private readonly window: number;
  /** ticks from one kept moment to the next: more when it plays for long */
  private every = KEPT_EVERY;

  constructor(part: Part) {
    this.part = this.words = part;
    this.window = part.loops ? Math.ceil((Math.min(lifeOf(part), 10) / Math.min(part.step.speed || 1, 1) + 2) * RATE) : Infinity;
    this.play = playOf(part);
  }
  /** The new tint, size and so on at once, until the play that was made with them is there. */
  repaint(part: Part): void {
    this.words = part;
    this.play.words(wordsAt(part, Math.max(this.tick - 1, 0) / RATE));
  }
  /** On (or back) to a tick, as far as there is time. */
  to(tick: number, deadline: number): boolean {
    if (tick < this.tick) this.back(tick);
    // what is seen after it was stopped comes from the time before that
    const from = Math.min(tick, Math.floor(this.part.stop * RATE)) - this.window;
    if (from - this.tick > this.window) {
      this.play = playOf(this.part);
      this.tick = this.skipped = from;
    }
    while (this.tick < tick) {
      this.step();
      if (performance.now() > deadline) break;
    }
    return this.tick >= tick;
  }
  private back(tick: number): void {
    let best = -1;
    for (const k of this.saved.keys()) if (k <= tick && k > best) best = k;
    if (best < 0) this.play = playOf(this.part);
    else this.play.load(this.saved.get(best)!);
    this.tick = Math.max(best, 0);
    this.skipped = 0;
  }
  private step(): void {
    const { part, play, tick } = this, t = tick / RATE;
    if (!play.over) {
      if (tick === this.skipped || moves(part)) play.place(placeAt(part, t));
      if (tick === this.skipped || fades(this.words)) play.words(wordsAt(this.words, t));
      if (t + 1e-6 >= part.stop && play.active) play.stop();
      play.tick(TICK);
    }
    this.tick++;
    if (this.skipped === 0 && this.tick % this.every === 0 && !this.saved.has(this.tick)) {
      if (this.saved.size >= KEPT_MOST) {
        this.every *= 2;
        for (const k of this.saved.keys()) if (k % this.every) this.saved.delete(k);
      }
      if (this.tick % this.every === 0) this.saved.set(this.tick, play.save());
    }
  }
  private get shown(): boolean {
    return this.tick > 0 && this.tick / RATE <= this.part.cut;
  }
  draw(out: Sprites, camera: ArrayLike<number>, first: number, only: number | null): void {
    if (!this.shown) return;
    const k = only === null ? null : this.part.layers.indexOf(only);
    if (k !== -1) this.play.draw(out, camera, first, k);
  }
  light(): LightNow | null {
    return this.shown ? this.play.lit() : null;
  }
  get numbers(): LayerNumbers[] {
    return this.part.layers.map((i) => this.part.numbers.layers[i]);
  }
}

interface Slot {
  part: Part;
  now: Actor | null;
  next: Actor | null;
  /** changed since next was begun */
  stale: boolean;
}

export class Score {
  private slots = new Map<string, Slot>();
  /** which layer a sprite's number stands for, since the last collect */
  readonly table: LayerNumbers[] = [];

  /** The steps to play. Their shaders have to be there (learn). true: something is to be worked out again. */
  set(parts: Part[]): boolean {
    const slots = new Map<string, Slot>();
    let work = false;
    for (const part of parts) {
      const had = this.slots.get(part.id);
      if (!had) slots.set(part.id, { part, now: null, next: null, stale: true });
      else {
        if (had.part.key !== part.key) {
          had.stale = true;
          had.now?.repaint(part);
        }
        had.part = part;
        slots.set(part.id, had);
      }
      work ||= slots.get(part.id)!.stale;
    }
    this.slots = slots;
    return work;
  }
  /** Brings all to a tick of the time line, for so many milliseconds. behind: what is in the picture is not there yet, and collect would give a
      mixture of moments. work: a changed step is still being worked out, the old one stands in for it. */
  to(tick: number, budget: number): { behind: boolean; work: boolean } {
    const deadline = performance.now() + budget;
    let behind = false, work = false;
    for (const s of this.slots.values()) {
      const local = Math.max(tick - Math.ceil((s.part.step.at / 1000) * RATE - 1e-6), 0);
      if (s.now && !s.now.to(local, deadline)) behind = true;
    }
    for (const s of this.slots.values()) {
      if (s.stale && !s.next) {
        s.next = new Actor(s.part);
        s.stale = false;
      }
      if (!s.next) continue;
      const local = Math.max(tick - Math.ceil((s.part.step.at / 1000) * RATE - 1e-6), 0);
      if (s.next.to(local, deadline)) {
        s.now = s.next;
        s.next = null;
        if (s.stale) {
          s.now.repaint(s.part);
          work = true;
        }
      } else work = true;
    }
    return { behind, work };
  }
  /** Writes down all sprites and gives back the lights. */
  collect(out: Sprites, camera: ArrayLike<number>, step: string | null, layer: number | null): LightNow[] {
    out.count = 0;
    this.table.length = 0;
    const lights: LightNow[] = [];
    for (const s of this.slots.values()) {
      if (!s.now || (step !== null && step !== s.part.step.id)) continue;
      s.now.draw(out, camera, this.table.length, step === null ? null : layer);
      this.table.push(...s.now.numbers);
      const l = step !== null && layer !== null ? null : s.now.light();
      if (l) lights.push(l);
    }
    return lights;
  }
}
