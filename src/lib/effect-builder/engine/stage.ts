// The stage of the page: shows a project, plays it, and lets somebody walk round it.
import type { Texture } from 'three';
import type { CreateStage, Library, OwnPicture, Project, Spot, Stage, StageEvents, StageLook, StageOptions, StageStats, Where } from '../types.ts';
import { decodePicture } from '../model/import-picture.ts';
import { valueAt } from '../model/keys.ts';
import { Camera } from './camera.ts';
import { GLOW } from './numbers.ts';
import { Picture, type View } from './picture.ts';
import { boxOf, castOf, frameOf, known, lengthOf, moved, partOf, placeAt, wordsAt, within, type Cast, type Known, type Part } from './rules.ts';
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
  private cast: Cast = { first: [0, 0, 0], second: false };
  private setup: StageLook = { sky: 'day', figure: 'person', ground: true, turn: false };
  private shown = 0;
  private plays = true;
  private tick = 0;
  private rest = 0;
  private last = 0;
  private asked = 0;
  private long = 0.5;
  private endless = false;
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
    this.picture.set(this.setup, this.cast);
    this.resize();
  }

  // ---- what is shown ----
  async show(project: Project): Promise<void> {
    const mine = ++this.shown, all = project.steps.filter((s) => !s.off).map((s) => partOf(s, project, this.library)).filter((p): p is Part => p !== null);
    const parts = within(all, project, this.library);
    const layers = parts.flatMap((p) => p.layers.map((i) => p.numbers.layers[i])), wanted = new Set(layers.map((l) => l.texture).filter((t): t is string => t !== null && t !== GLOW));
    const pictures = [...wanted].map((name) => this.load(name, project.pictures && Object.hasOwn(project.pictures, name) ? project.pictures[name] : null));
    await learn(layers);
    if (mine !== this.shown || this.gone) return;
    const same = parts.length === this.parts.length && parts.every((p, i) => p.id === this.parts[i].id && p.effect === this.parts[i].effect), began = !this.parts.length;
    this.parts = parts;
    this.score.set(parts);
    ({ seconds: this.long, endless: this.endless, steady: this.steady } = lengthOf(parts));
    const cast = castOf(parts);
    if (JSON.stringify(cast) !== JSON.stringify(this.cast)) this.picture.set(this.setup, (this.cast = cast));
    if (this.only.step !== null && !parts.some((p) => p.id === this.only.step)) this.only = { step: null, layer: null };
    if (began) this.stats.peak = this.tick = 0;
    if ((!same || this.fresh) && !this.camera.touched) this.aim(this.fresh);
    if (parts.length) this.fresh = false;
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
  look(change: Partial<StageLook>): void {
    this.setup = { ...this.setup, ...change };
    this.picture.set(this.setup, this.cast);
    this.wake();
  }
  solo(step: string | null, layer: number | null = null): void {
    this.only = { step, layer };
    this.wake();
  }
  frame(): void {
    this.aim(false);
  }
  private aim(now: boolean): void {
    const points: V3[] = this.parts.flatMap((p) => boxOf(p)).map(([x, y, z]) => [x, Math.max(y, 0), z]);
    if (this.setup.figure !== 'none') {
      const [x, , z] = this.cast.first;
      points.push([x - 0.45, 0, z], [x + 0.45, 1.85, z]);
      if (this.cast.second) points.push([-0.4, 0, 10.85], [0.4, 1.85, 10.85]);
    }
    // an empty stage: whoever stands there is seen whole, with room round them
    if (!this.parts.length) for (const [x, z] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) points.push([x, 0, z], [x, 2.7, z]);
    // what goes from one to the other is seen from the side, and so is what comes out of a hand; the rest from ahead
    const kinds = this.parts.map((p) => p.where), side = this.cast.second || (kinds.length > 0 && kinds.every((k) => k === 'cone' || k === 'cast'));
    const high = Math.max(...(kinds.length ? kinds.map((k) => HIGH[k] ?? 10) : [10]));
    this.camera.frame(points, side ? 74 : 205, this.cast.second ? Math.min(high, 12) : high, now);
  }

  // ---- a step in the picture ----
  private find(step: string): { part: Part; at: V3; project: (p: V3) => [number, number] | null; view: View } | null {
    const part = this.parts.find((p) => p.id === step), w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!part || !w || !h) return null;
    const view = this.camera.view(), [right, up, ahead] = axes(view.turn), k = h / 2 / Math.tan((view.fov * Math.PI) / 360);
    return {
      part, view, at: placeAt(part, Math.max(this.tick / RATE - part.step.at / 1000, 0)).position,
      project: (p) => { const d = minus(p, view.eye), z = dot(d, ahead); return z > 0.05 ? [w / 2 + (dot(d, right) / z) * k, h / 2 - (dot(d, up) / z) * k] : null; },
    };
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
    return f && by ? moved(f.part, by, upright) : null;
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

  // ---- the way of the keys ----
  /** A step's way, or that of a sprite of one of its layers born at the effect's place: the points in the world at a time of the keys, and where
      the keys are. */
  private course(part: Part, layer: number | null): { keys: { at: number; to: Spot }[]; at: (t: number) => V3; world: (to: Spot, at: number) => V3; local: (by: V3, at: number) => V3 } | null {
    const now = Math.max(this.tick / RATE - part.step.at / 1000, 0);
    if (layer === null) {
      const own = part.step.keys;
      if (!own?.place) return null;
      // once through, without beginning again
      const once: Part = { ...part, step: { ...part.step, keys: { ...own, loop: false } } }, speed = clamp(part.step.speed, 0.05, 16);
      const at = (ms: number): V3 => placeAt(once, ms / 1000 / speed).position;
      const [x, y, z, w] = frameOf(part);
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
    if (this.setup.turn) this.camera.round(since * 7);
    this.paint(!behind);
    const drawn = performance.now();
    this.measure(now, since, simulated - began, drawn - simulated);
    this.tell('time', this.time);
    if ((this.plays && this.parts.length) || behind || work || moving || this.setup.turn || this.waiting.length || this.dirty) {
      if (!this.asked) this.asked = requestAnimationFrame(this.next);
    } else {
      this.last = 0;
      this.statsAt = now;
      this.tell('stats', { ...this.stats });
    }
  };
  private advance(now: number, since: number): void {
    if (!this.plays || this.behind || !this.parts.length) return;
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
    this.picture.resize(w, h, this.ratio);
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
