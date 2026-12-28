// The stage of the page: shows a project, plays it, and lets somebody walk round it.
import type { Texture } from 'three';
import type { Actor, CreateStage, Library, OwnPicture, Project, Setup, Spot, Stage, StageEvents, StageOptions, StageStats, Step, View as Looking, Where } from '../types.ts';
import { decodePicture } from '../model/import-picture.ts';
import { valueAt } from '../model/keys.ts';
import { given } from '../model/library.ts';
import { dressed, socketsOf, weaponOf, WEAPONS } from '../model/gear.ts';
import { listOf } from '../model/figures.ts';
import { endOf } from '../model/moves.ts';
import { ENDS, stageOf, type End } from '../model/staging.ts';
import { Camera } from './camera.ts';
import { carriedTick, Crew } from './crew.ts';
import { animal } from './figure.ts';
import { GLOW } from './numbers.ts';
import { Picture, type View } from './picture.ts';
import { BEHIND, boxOf, castOf, frameOf, known, lengthOf, moved, partOf, placeAt, wordsAt, within, type Known, type Part } from './rules.ts';
import { learn, Score } from './score.ts';
import { Sprites } from './sim.ts';
import { axes, clamp, dot, long, minus, plus, times, turned, type V3 } from './turn.ts';

const RATE = 60, MOST_AT_ONCE = 4, PICTURES_KEPT = 48, AGAIN = 5000, SEGMENT = 16;
/** Degrees from which each kind is seen: what lies on the ground from above, what is in the sky from below. */
const HIGH: Partial<Record<Where, number>> = { ground: 27, wave: 22, blast: 15, cloud: 14, cone: 13, column: 7, sky: -4 };

class Theatre implements Stage {
  private readonly canvas: HTMLCanvasElement;
  private readonly library: Known;
  private readonly options: StageOptions;
  private readonly picture: Picture;
  private readonly camera: Camera;
  private readonly score = new Score();
  private readonly sprites = new Sprites();
  private readonly listeners: { [K in keyof StageEvents]: Set<(value: StageEvents[K]) => void> } = { time: new Set(), stats: new Set(), state: new Set(), context: new Set(), missing: new Set() };
  private readonly off = new AbortController();
  private readonly watchers: (ResizeObserver | IntersectionObserver)[] = [];
  /** failed: when it did not come. It is asked for again with a later change, not before some seconds have gone */
  /** source: the PNG of a picture somebody brought, null for the library's */
  private readonly textures = new Map<string, { texture: Texture | null; source: string | null; ready: boolean; done: Promise<void>; failed: number }>();
  private unpacking: Promise<void> = Promise.resolve();
  /** pictures that are decoded and wait for their turn to go to the graphics chip, one in a frame */
  private readonly waiting: { texture: Texture; ready: () => void }[] = [];

  private parts: Part[] = [];
  private followed: string | null = null;
  private setup: Setup = stageOf({ format: 1, name: '', steps: [], own: {} });
  private readonly crew = new Crew(this.setup);
  /** an effect goes to somebody, so somebody has to be there */
  private second = false;
  /** ms at which the movements are over, and the same as far as they count for how long all of it is */
  private busy = 0;
  private acted = 0;
  /** how far apart the two are, and how far they go */
  private reach = '';
  private painted = false;
  /** somebody who shows a movement instead of what they do, since a moment */
  private trying: { end: End; who: ReturnType<Crew['instead']>; round: number; since: number; /** one moment of it, for less motion */ still: number | null } | null = null;
  private round = false;
  private shown = 0;
  private plays = true;
  private tick = 0;
  private rest = 0;
  private last = 0;
  private asked = 0;
  private long = 0.5;
  private steady = false;
  private dirty = true;
  private fresh = true;
  private behind = false;
  /** the time line does not start before its first pictures are there */
  private holdUntil = 0;
  private loading = false;
  private visible = true;
  private lost = false;
  private gone = false;
  private only: { step: string | null; layer: number | null } = { step: null, layer: null };
  private stats: StageStats = { sprites: 0, peak: 0, layers: 0, simMs: 0, drawMs: 0 };
  private statsAt = 0;
  private ratio: number;
  private slow = 0;
  /** seconds spent on pictures that took very long, and whether they were too many: then nobody breathes any more */
  private heavy = 0;
  private calm = false;
  loop = true;
  rate = 1;

  constructor(canvas: HTMLCanvasElement, library: Library, options: StageOptions) {
    this.canvas = canvas;
    this.library = known(library);
    this.options = options;
    this.ratio = Math.min(options.pixelRatio ?? window.devicePixelRatio ?? 1, 2);
    this.picture = new Picture(canvas);
    this.camera = new Camera(canvas, () => this.wake());
    this.camera.still = !!options.reducedMotion;
    this.plays = !options.reducedMotion;
    const signal = this.off.signal;
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.lost = true;
      this.picture.release();
      for (const t of this.textures.values()) t.texture?.dispose();
      this.tell('context', false);
    }, { signal });
    canvas.addEventListener('webglcontextrestored', () => {
      this.lost = false;
      this.tell('context', true);
      this.wake();
    }, { signal });
    document.addEventListener('visibilitychange', () => this.wake(), { signal });
    this.watchers.push(new ResizeObserver(() => this.resize()), new IntersectionObserver((seen) => {
      this.visible = seen[seen.length - 1].isIntersecting;
      this.wake();
    }));
    for (const w of this.watchers) w.observe(canvas);
    this.picture.set(this.setup);
    this.resize();
  }

  // ---- what is shown ----
  async show(project: Project, origin = 0, whole = project): Promise<void> {
    const mine = ++this.shown, partsOf = (from: Project): Part[] => from.steps.filter((s) => !s.off).map((s) => partOf(s, from, this.library)).filter((p): p is Part => p !== null);
    const all = partsOf(project), setup = dressed(project);
    // who goes along with whom is a matter of the whole project: so its exports decide it
    const goes = given(whole === project ? all : partsOf(whole)), playing = within(all, project, this.library);
    const layers = playing.flatMap((p) => p.layers.map((i) => p.numbers.layers[i])), wanted = new Set(layers.map((l) => l.texture).filter((t): t is string => t !== null && t !== GLOW));
    const pictures = [...wanted].map((name) => this.load(name, project.pictures && Object.hasOwn(project.pictures, name) ? project.pictures[name] : null));
    await learn(layers);
    if (mine !== this.shown || this.gone) return;
    const began = !this.plentiful, others = ENDS.some((end) => setup[end]?.model !== this.setup[end]?.model || setup[end]?.scale !== this.setup[end]?.scale);
    this.crew.set(setup, origin * 1000);
    this.setup = setup;
    this.picture.set(setup);
    const parts = within(this.crew.give(playing, goes), project, this.library);
    this.busy = Math.max(...ENDS.map((end) => { const a = setup[end]; return a ? endOf(a, listOf(a)) - origin * 1000 : 0; }));
    // what the two do belongs to the whole of it, not to one step
    this.acted = whole === project ? this.busy : 0;
    const same = !others && parts.length === this.parts.length && parts.every((p, i) => p.id === this.parts[i].id && p.effect === this.parts[i].effect);
    this.parts = parts;
    if (this.followed && !parts.some((p) => p.id === this.followed && p.carrier)) {
      this.followed = parts.find((p) => p.carrier)?.id ?? null;
      if (!this.followed) this.camera.touched = false;
    }
    this.score.set(parts);
    const lasts = lengthOf(parts), { second } = castOf(parts);
    this.long = Math.max(parts.length ? lasts.seconds : 0.5, this.acted / 1000);
    const stance = setup.caster?.stance;
    if (stance && setup.caster && parts.some((p) => p.carrier)) {
      const attack = listOf(setup.caster)(stance);
      if (attack && !attack.loops) this.long = Math.ceil(this.long / attack.seconds) * attack.seconds;
    }
    // loops run on instead of beginning again; not under somebody who does something
    this.steady = lasts.steady && this.acted <= 0;
    this.second = second;
    if (this.only.step !== null && !parts.some((p) => p.id === this.only.step)) this.only = { step: null, layer: null };
    if (began) this.stats.peak = this.tick = 0;
    // somebody who goes further than before is still seen on all of the way
    const way = JSON.stringify([setup.target && setup.distance, ...ENDS.map((end) => Math.round(this.crew.gone(end, this.long * 1000) * 4))]), other = way !== this.reach;
    this.reach = way;
    if ((!same || other || this.fresh) && !this.camera.touched) this.aim(this.fresh);
    if (this.plentiful) this.fresh = false;
    if (this.tick === 0) this.holdUntil = performance.now() + 2500;
    this.tidy(wanted, project);
    this.said();
    this.wake();
    await Promise.all(pictures);
  }
  /** A picture once: one somebody brought, or the library's. What cannot be loaded leaves its layer out. */
  private load(name: string, own: OwnPicture | null): Promise<void> {
    const source = own?.png ?? null, had = this.textures.get(name);
    if (had && had.source === source && !(had.failed && performance.now() - had.failed > AGAIN)) return had.done;
    had?.texture?.dispose();
    const files = this.library.library.files, file = Object.hasOwn(files, name) ? files[name] : null;
    const entry = { texture: null as Texture | null, source, ready: false, done: Promise.resolve(), failed: 0 };
    this.textures.set(name, entry);
    if (!file && !own) {
      entry.ready = true;
      return entry.done;
    }
    entry.done = (async () => {
      try {
        let texture: Texture;
        if (own) {
          // one at a time, so that the page answers in between: a large one takes a tenth of a second
          await (this.unpacking = this.unpacking.then(() => new Promise((next) => setTimeout(next))));
          if (this.gone || this.textures.get(name) !== entry) return;
          texture = Picture.data(decodePicture(own));
        }
        else {
          const image = new Image();
          image.decoding = 'async';
          image.src = `${this.options.assets.replace(/\/$/, '')}/${file!.show ?? file!.original}`;
          await image.decode();
          texture = Picture.texture(image);
        }
        if (this.gone || this.textures.get(name) !== entry) return texture.dispose();
        await new Promise<void>((ready) => {
          this.waiting.push({ texture, ready });
          this.wake();
          // nobody looks: it goes to the chip when it is drawn first
          if (!this.awake) ready();
        });
        // another picture has taken its name meanwhile
        if (this.textures.get(name) !== entry) return texture.dispose();
        entry.texture = texture;
      } catch {
        // not there: the layer stays out
        entry.failed = performance.now();
        if (!this.gone) this.tell('missing', name);
      }
      entry.ready = true;
      this.said();
      this.wake();
    })();
    return entry.done;
  }
  private tidy(wanted: Set<string>, project: Project): void {
    for (const [name, t] of this.textures) {
      if (wanted.has(name) || !t.ready) continue;
      // one that somebody brought and took away again goes at once: it can be large
      const gone = t.source !== null && project.pictures?.[name]?.png !== t.source;
      if (!gone && this.textures.size <= PICTURES_KEPT) continue;
      t.texture?.dispose();
      this.textures.delete(name);
    }
  }
  /** Whether there is anything to play. */
  private get plentiful(): boolean {
    return this.parts.length > 0 || this.acted > 0;
  }
  get turn(): boolean {
    return this.round;
  }
  set turn(on: boolean) {
    this.round = on;
    this.wake();
  }
  view(): Looking {
    return this.camera.looking();
  }
  from(view: Looking): void {
    this.followed = null;
    this.camera.look(view);
    this.fresh = false;
  }
  get turned(): boolean {
    return this.camera.touched;
  }
  /** Somebody shows what they would do, again and again; null: they go on with what they do. */
  attempt(end: End, actor: Actor | null): void {
    const long = actor ? endOf(actor, listOf(actor)) : 0;
    this.trying = actor && { end, who: this.crew.instead(end, actor), round: long ? long + 350 : Infinity, since: performance.now(), still: this.options.reducedMotion ? long / 2 : null };
    this.wake();
  }
  solo(step: string | null, layer: number | null = null): void {
    this.only = { step, layer };
    this.wake();
  }
  frame(step?: string): void {
    const part = this.parts.find((p) => p.id === step);
    this.followed = part?.carrier ? part.id : null;
    if (part?.carrier) {
      this.lookAtItem(part, true);
      return;
    }
    // one effect fills the picture, seen from where one looks now
    if (part) {
      const { az, el } = this.camera.side;
      this.camera.frame(boxOf(part).map(([x, y, z]) => [x, Math.max(y, 0), z]), az, el, false);
      this.camera.touched = true;
    } else this.aim(false);
  }
  /** The marker and the camera use the very pose the sprites were given, including a start between ticks. */
  private age(part: Part): number {
    if (!part.carrier) return Math.max(this.tick / RATE - part.step.at / 1000, 0);
    return Math.max(0, (carriedTick(this.tick) - Math.ceil(part.step.at * RATE / 1000 - 1e-6)) / RATE);
  }
  private lookAtItem(part: Part, start: boolean): void {
    const age = this.age(part);
    const frame = part.carrier!(age), pair = this.parts.find((p) => p.id === part.id + ':left')?.carrier?.(age);
    const item = weaponOf(this.setup.caster), on = part.step.on;
    const tip = on === 'weapon' ? WEAPONS[item].tip : 0;
    const middle = item === 'bow' ? 0 : item === 'staff' ? tip * 0.16 : tip * 0.45;
    const center = (f: typeof frame) => plus(f.position, turned(f.rotation, [0, middle * f.scale, 0]));
    const at = pair ? times(plus(center(frame), center(pair)), 0.5) : center(frame);
    const glider = on === 'back' && this.setup.caster?.holds.some(([where]) => where === 'glider');
    const size = glider ? 3.45 : pair ? (on === 'feet' || on === 'knees' ? 0.95 : 1.4)
      : tip ? (item === 'bow' ? 1.8 : item === 'staff' ? 2.35 : tip + 0.56)
      : on === 'offhand' || on === 'chest' ? 1.05 : 0.7;
    // Leave room above the tip for the stage controls on a short screen.
    if (this.canvas.clientHeight < 300) at[1] += 0.12 * size * frame.scale;
    if (start) {
      const left = on === 'offhand' || on?.startsWith('left') || (on === 'weapon' && socketsOf(on, this.setup.caster)[0] === 'left_hand');
      const behind = on === 'back' || (on === 'chest' && part.step.ahead < 0);
      const yaw = pair ? 180 : behind ? -25 : on === 'offhand' ? 119 : left ? (item === 'bow' ? 128 : 138) : -165;
      this.camera.look({ at, yaw, pitch: glider ? 23 : 10, distance: size * frame.scale * 1.55 / Math.min(1, this.camera.aspect), fov: 40 });
    } else this.camera.follow(at);
  }
  /** Everybody's place on the way they go, in the picture whole. */
  private people(): V3[] {
    return ENDS.flatMap((end) => {
      const who = this.setup[end] || (end === 'target' && this.second) ? this.crew.somebody(end) : null;
      if (!who) return [];
      const glider = this.setup[end]?.holds.some(([where]) => where === 'glider');
      const z = end === 'caster' ? 0 : this.setup.distance + BEHIND, k = who.scale, [wide, high, deep] = who.body === animal ? [0.3 * k, 1.45 * k, 0.9 * k] : glider ? [1.6 * k, 2.65 * k, 0.8 * k] : [0.45 * k, 1.85 * k, 0];
      const times = who.goes ? Array.from({ length: 13 }, (_, i) => (this.long * 1000 * i) / 12) : [0];
      return times.flatMap((t): V3[] => { const at = z + this.crew.gone(end, t); return [[-wide, 0, at - deep], [wide, high, at + deep]]; });
    });
  }
  private aim(now: boolean): void {
    const points: V3[] = [...this.parts.flatMap((p) => boxOf(p)).map(([x, y, z]): V3 => [x, Math.max(y, 0), z]), ...this.people()], second = this.second || this.setup.target !== null;
    // an empty stage: whoever stands there is seen whole, with room round them
    if (!this.parts.length) for (const [x, z] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) points.push([x, 0, z], [x, 2.7, z]);
    // what goes from one to the other is seen from the side, and so is what comes out of a hand; the rest from ahead
    const kinds = this.parts.map((p) => p.where), side = second || (kinds.length > 0 && kinds.every((k) => k === 'cone' || k === 'cast'));
    const high = Math.max(...(kinds.length ? kinds.map((k) => HIGH[k] ?? 10) : [10]));
    this.camera.frame(points, side ? 74 : 205, second ? Math.min(high, 12) : high, now);
  }

  // ---- a step in the picture ----
  private lens(): { view: View; project: (p: V3) => [number, number] | null } | null {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return null;
    const view = this.camera.view(), [right, up, ahead] = axes(view.turn), k = h / 2 / Math.tan((view.fov * Math.PI) / 360);
    return { view, project: (p) => { const d = minus(p, view.eye), z = dot(d, ahead); return z > 0.05 ? [w / 2 + (dot(d, right) / z) * k, h / 2 - (dot(d, up) / z) * k] : null; } };
  }
  private find(step: string): { part: Part; at: V3; project: (p: V3) => [number, number] | null; view: View } | null {
    const part = this.parts.find((p) => p.id === step), lens = part && this.lens();
    return part && lens ? { part, ...lens, at: placeAt(part, this.age(part)).position } : null;
  }
  spot(step: string): { x: number; y: number; box: [number, number, number, number] } | null {
    const f = this.find(step), at = f?.project(f.at);
    if (!f || !at) return null;
    const r = (f.part.metres / 2) * f.part.step.size;
    const around = f.part.flight === null ? boxOf(f.part) : [-r, r].flatMap((x) => [-r, r].flatMap((y) => [-r, r].map((z) => plus(f.at, [x, y, z])))), seen = around.map(f.project).filter((p) => p !== null);
    const xs = [at[0], ...seen.map((p) => p[0])], ys = [at[1], ...seen.map((p) => p[1])];
    return { x: at[0], y: at[1], box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] };
  }
  drag(step: string, x: number, y: number, upright = false): { side: number; up: number; ahead: number } | null {
    const f = this.find(step), by = f && this.pointed(f.view, f.at, x, y, upright);
    return f && by ? moved(f.part, by, upright, this.age(f.part)) : null;
  }
  /** How far a point of the picture has to go to be under the pointer: along the ground at its height, or only up and down. */
  private pointed(view: View, from: V3, x: number, y: number, upright: boolean): V3 | null {
    const { eye, turn, fov } = view, k = Math.tan((fov * Math.PI) / 360) / (this.canvas.clientHeight / 2);
    const way = turned(turn, [(x - this.canvas.clientWidth / 2) * k, (this.canvas.clientHeight / 2 - y) * k, 1]), to = minus(from, eye);
    // along the ground it follows the pointer on the level it is on. Seen flat from the side that level is no more than a line, so it only goes across
    const level = !upright && Math.abs(to[1]) > 0.17 * long(to);
    const [, , ahead] = axes(turn), wall: V3 = level ? [0, 1, 0] : [ahead[0], 0, ahead[2]], far = dot(to, wall) / dot(way, wall);
    if (!(far > 0 && far * long(way) < 80)) return null;
    const [dx, dy, dz] = minus(times(way, far), to);
    return upright ? [0, dy, 0] : [dx, 0, dz];
  }

  // ---- the ground, and who stands on it ----
  ground(x: number, y: number): Spot | null {
    const lens = this.lens(), at = lens && this.pointed(lens.view, [0, 0, 0], x, y, false);
    return at && [at[0], 0, at[2]];
  }
  onGround(step: Step, project: Project, ground: Spot): Pick<Step, 'side' | 'ahead'> | null {
    const part = step.on ? null : partOf(step, project, this.library);
    if (!part) return null;
    const [mine] = this.crew.give([part], given([part])), at = placeAt(mine, 0).position, { side, ahead } = moved(mine, [ground[0] - at[0], 0, ground[2] - at[2]], false);
    return { side, ahead };
  }
  seen(at: Spot): [number, number] | null {
    return this.lens()?.project([at[0], at[1], at[2]]) ?? null;
  }
  /** Round one of the two as they stand now. */
  private around(end: End): V3[] | null {
    const who = this.setup[end] && this.crew.somebody(end);
    if (!who) return null;
    const k = who.scale, [wide, high, deep] = who.body === animal ? [0.3 * k, 1.45 * k, 0.9 * k] : [0.4 * k, 1.85 * k, 0.3 * k];
    const at = (end === 'caster' ? 0 : this.setup.distance + BEHIND) + this.crew.gone(end, (this.tick * 1000) / RATE);
    return [-wide, wide].flatMap((x) => [0, high].flatMap((y) => [at - deep, at + deep].map((z): V3 => [x, y, z])));
  }
  body(end: End): [number, number, number, number] | null {
    const project = this.lens()?.project, seen = project && this.around(end)?.map(project).filter((p) => p !== null);
    if (!seen?.length) return null;
    const xs = seen.map((p) => p[0]), ys = seen.map((p) => p[1]);
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  }
  lookAt(end: End): void {
    const points = this.around(end), { az, el } = this.camera.side;
    if (!points) return;
    this.followed = null;
    this.camera.frame(points, az, el, false);
    this.camera.touched = true;
  }

  // ---- the way of the keys ----
  /** A step's way, or that of a sprite of one of its layers born at the effect's place: the points in the world at a time of the keys, and where
      the keys are. */
  private course(part: Part, layer: number | null): { keys: { at: number; to: Spot }[]; at: (t: number) => V3; world: (to: Spot, at: number) => V3; local: (by: V3, at: number) => V3 } | null {
    const now = this.age(part);
    if (layer === null) {
      const own = part.step.keys;
      if (!own?.place) return null;
      // once through, without beginning again
      const once: Part = { ...part, step: { ...part.step, keys: { ...own, loop: false } } }, speed = clamp(part.step.speed, 0.05, 16);
      const at = (ms: number): V3 => placeAt(once, ms / 1000 / speed).position;
      const [x, y, z, w] = frameOf(part, now);
      // (the place of a key is where it is at its own time: what else moves it, a flight say, is in there)
      return { keys: own.place, at, world: (_, ms) => at(ms), local: (by) => turned([-x, -y, -z, w], by) };
    }
    const keys = part.layerKeys[layer];
    if (!keys?.place) return null;
    const place = placeAt(part, now), size = Math.max(place.scale * wordsAt(part, now).size, 1e-3), [x, y, z, w] = place.rotation;
    const world = (to: Spot): V3 => plus(place.position, turned(place.rotation, times(to, size)));
    return { keys: keys.place, at: (t) => world(valueAt(keys.place, t, keys.curved)!), world, local: (by) => times(turned([-x, -y, -z, w], by), 1 / size) };
  }
  way(step: string, layer: number | null = null): { line: [number, number][]; keys: { x: number; y: number }[] } | null {
    const f = this.find(step), c = f && this.course(f.part, layer);
    if (!f || !c) return null;
    const line: [number, number][] = [], points: { x: number; y: number }[] = [];
    for (let i = 0; i < c.keys.length; i++) {
      const key = c.keys[i], next = c.keys[i + 1], seen = f.project(c.world(key.to, key.at));
      // the pointer finds a key by its number, so all of them have to be in the picture
      if (!seen) return null;
      points.push({ x: seen[0], y: seen[1] });
      for (let k = 0; k <= (next ? SEGMENT - 1 : 0); k++) {
        const p = f.project(c.at(key.at + (next ? (next.at - key.at) * (k / SEGMENT) : 0)));
        // as many points between any two keys: the page finds a moment on the line by counting
        line.push(p ?? line.at(-1) ?? seen);
      }
    }
    return { line, keys: points };
  }
  dragKey(step: string, layer: number | null, key: number, x: number, y: number, upright = false): Spot | null {
    const f = this.find(step), c = f && this.course(f.part, layer), k = c?.keys[key];
    if (!f || !c || !k) return null;
    const by = this.pointed(f.view, c.world(k.to, k.at), x, y, upright);
    if (!by) return null;
    const d = c.local(by, k.at);
    return k.to.map((v, i) => Math.round(clamp(v + d[i], -64, 64) * 100) / 100 + 0) as Spot;
  }

  // ---- time ----
  get playing(): boolean {
    return this.plays;
  }
  get length(): number {
    return this.long;
  }
  get time(): number {
    const t = this.tick / RATE;
    return this.steady && this.loop ? t % this.long : Math.min(t, this.long);
  }
  play(): void {
    if (!this.steady && this.tick / RATE >= this.long - 1e-6) this.tick = 0;
    this.plays = true;
    this.last = 0;
    this.said();
    this.wake();
  }
  pause(): void {
    this.plays = false;
    this.said();
    this.wake();
  }
  seek(seconds: number): void {
    this.tick = Math.round(Math.min(Math.max(seconds, 0), this.long) * RATE);
    this.rest = 0;
    this.holdUntil = 0;
    this.wake();
  }
  private get awake(): boolean {
    return this.visible && !document.hidden && !this.lost && !this.gone;
  }
  private wake(): void {
    this.dirty = true;
    if (!this.asked && this.awake) this.asked = requestAnimationFrame(this.next);
  }
  private readonly next = (now: number): void => {
    this.asked = 0;
    if (!this.awake) {
      this.last = 0;
      return;
    }
    const since = this.last ? (now - this.last) / 1000 : 0;
    this.last = now;
    this.dirty = false;
    const upload = this.waiting.shift();
    if (upload) {
      this.picture.renderer.initTexture(upload.texture);
      upload.ready();
    }
    this.advance(now, Math.min(since, 0.25));
    const began = performance.now(), { behind, work } = this.score.to(this.tick, this.behind ? 14 : 8), simulated = performance.now();
    this.behind = behind;
    const moving = this.camera.step(since || 1 / RATE);
    const follow = this.followed && this.parts.find((p) => p.id === this.followed);
    if (follow && !behind) this.lookAtItem(follow, false);
    if (this.round) this.camera.round(since * 7);
    if (!behind || !this.parts.some((p) => p.carrier)) this.stand(now);
    this.paint(!behind);
    this.painted = true;
    // where a picture takes long anyway there are few of them, so each does more
    const grows = this.picture.grow(Math.min(Math.max(behind || work ? 3 : 7, since * 350), 70));
    const drawn = performance.now();
    this.measure(now, since, simulated - began, drawn - simulated);
    this.tell('time', this.time);
    if ((this.plays && this.plentiful) || behind || work || moving || grows || this.round || this.trying || this.waiting.length || this.dirty) {
      if (!this.asked) this.asked = requestAnimationFrame(this.next);
    } else {
      this.last = 0;
      this.statsAt = now;
      this.tell('stats', { ...this.stats });
    }
  };
  private advance(now: number, since: number): void {
    if (!this.plays || this.behind || !this.plentiful) return;
    if (this.tick === 0 && this.loading && now < this.holdUntil) return;
    this.rest += since * this.rate * RATE;
    const most = Math.max(MOST_AT_ONCE, Math.ceil(MOST_AT_ONCE * this.rate)), n = Math.min(Math.floor(this.rest), most);
    this.rest = n === most ? 0 : this.rest - n;
    this.tick += n;
    if (this.tick / RATE < this.long) return;
    if (this.loop && this.steady) return;
    if (this.loop) this.tick = 0;
    else {
      this.tick = Math.round(this.long * RATE);
      this.plays = false;
      this.said();
    }
  }
  /** Everybody as they stand at this moment. */
  private stand(now: number): void {
    // breathing needs no more than thirty poses a second, and for each one a part of the land is drawn anew
    const worn = this.parts.some((p) => p.carrier);
    const exact = (worn ? carriedTick(this.tick) : this.tick) * 1000 / RATE, quiet = !worn && exact >= this.busy, ms = !quiet ? exact : this.calm ? Math.max(this.busy, 0) : Math.floor(exact / 33.4) * 33.4, { trying } = this;
    const all = this.crew.standing(ms, this.second || trying?.end === 'target').map(({ end, who, joints }) => {
      const holds = this.setup[end]?.holds;
      return trying?.end === end ? { body: trying.who.body, joints: trying.who.joints(trying.still ?? (now - trying.since) % trying.round), holds } : { body: who.body, joints, holds };
    });
    this.picture.stand(all);
  }
  private lights: ReturnType<Score['collect']> = [];
  /** collect: the sprites are all of one moment. Otherwise those drawn last stay. */
  private paint(collect: boolean): void {
    const view = this.camera.view();
    if (collect) this.lights = this.score.collect(this.sprites, view.turn, this.only.step, this.only.layer);
    this.stats.sprites = this.picture.sprites(this.sprites, this.score.table, view, (name) => this.textures.get(name)?.texture ?? null);
    this.stats.peak = Math.max(this.stats.peak, this.stats.sprites);
    this.stats.layers = this.score.table.length;
    this.picture.draw(view, this.lights);
  }
  private measure(now: number, since: number, sim: number, draw: number): void {
    this.stats.simMs += (sim - this.stats.simMs) * 0.1;
    this.stats.drawMs += (draw - this.stats.drawMs) * 0.1;
    if (now - this.statsAt > 250) {
      this.statsAt = now;
      this.tell('stats', { ...this.stats });
    }
    // a graphics chip that cannot keep up gets fewer points
    this.slow = since > 0.024 && since < 0.2 ? this.slow + 1 : Math.max(this.slow - 2, 0);
    if (this.slow > 50 && this.ratio > 0.75) {
      this.ratio = Math.max(this.ratio * 0.75, 0.75);
      this.slow = 0;
      this.resize();
    }
    // and one that needs more than a tenth of a second for a picture draws no land for somebody's breath
    if (this.plays) this.heavy = since > 0.1 ? this.heavy + Math.min(since, 0.5) : Math.max(this.heavy - since, 0);
    if (this.heavy > 3) this.calm = true;
  }

  // ---- the rest ----
  private said(): void {
    this.loading = [...this.textures.values()].some((t) => !t.ready);
    this.tell('state', { playing: this.plays, loading: this.loading });
  }
  private tell<K extends keyof StageEvents>(event: K, value: StageEvents[K]): void {
    for (const l of this.listeners[event]) l(value);
  }
  on<K extends keyof StageEvents>(event: K, listener: (value: StageEvents[K]) => void): () => void {
    this.listeners[event].add(listener);
    return () => { this.listeners[event].delete(listener); };
  }
  async still(width: number, height: number): Promise<Blob> {
    this.stand(performance.now());
    this.paint(!this.behind);
    const points = this.picture.still(this.camera.view(), this.lights, width, height), paper = document.createElement('canvas');
    this.wake();
    [paper.width, paper.height] = [width, height];
    paper.getContext('2d')!.putImageData(new ImageData(points, width, height), 0, 0);
    return new Promise((done, failed) => paper.toBlob((b) => (b ? done(b) : failed(new Error('no picture'))), 'image/png'));
  }
  resize(): void {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.camera.aspect = w / h;
    // drawn at once: until the next picture it would be empty, which flashes
    if (this.picture.resize(w, h, this.ratio) && this.painted && !this.lost) this.paint(false);
    this.wake();
  }
  dispose(): void {
    if (this.gone) return;
    this.gone = true;
    cancelAnimationFrame(this.asked);
    this.off.abort();
    this.camera.dispose();
    for (const w of this.watchers) w.disconnect();
    for (const w of this.waiting) w.ready();
    for (const t of this.textures.values()) t.texture?.dispose();
    this.textures.clear();
    this.picture.dispose();
  }
}

export const createStage: CreateStage = async (canvas, library, options) => new Theatre(canvas, library, options);
