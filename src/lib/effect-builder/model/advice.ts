// What the page says about a project: one plain sentence each. It never stops anybody. "error" is only for what Kiln refuses.
import type { Effect, Layer, Library, OwnPicture, Project, Step } from '../types.ts';
import { aliveAtOnce, checkEffect, lengthOf, LIMITS, spawns, wantedAtOnce, type Problem } from './block.ts';
import { decodePicture, memoryOf } from './import-picture.ts';
import { looksAlong } from './keys.ts';
import { effectNamed, STEADY } from './library.ts';
import { effectOf, layersOf, pictureOf, type Used } from './project.ts';
import { linear, num, parseHex, round, same } from './values.ts';

/** Played three times a second or more, these flash more than three times a second (the library's docs/adjust.md). */
const FLASHY = ['aura-rise', 'aura-gather', 'aura-burst', 'aura-gather-beast', 'aura-burst-beast', 'aura-scatter-beast', 'beam-earth', 'beam-vine', 'sky-rain', 'wave-dust', 'fire-arrival'];

/** More of the pictures than this is worth a word: the game keeps all effect textures in one store that every mod shares. */
const MUCH_MEMORY = 16 << 20;
/** Keyed steps beyond this: without the library each of them sends its place to the players 30 times a second. */
const MANY_MOVING = 4;

/** What a sheet of a picture looks like to a layer that plays it: which of its places at the end are empty, and what its corners are. */
interface Seen {
  trailing: number;
  solid: boolean;
  corners: 'black' | 'white' | null;
}
const looked = new Map<string, Map<string, Seen>>();

function look(picture: OwnPicture, columns: number, rows: number, additive: boolean): Seen {
  let of = looked.get(picture.png);
  if (!of) {
    if (looked.size >= 32) looked.delete(looked.keys().next().value!);
    looked.set(picture.png, (of = new Map()));
  }
  const key = `${columns}x${rows}${additive ? '+' : ''}`;
  const known = of.get(key);
  if (known) return known;
  const { data, width, height } = decodePicture(picture);
  const across = Math.floor(width / columns), down = Math.floor(height / rows);
  let solid = true;
  for (let i = 3; i < data.length && solid; i += 4) solid = data[i] >= 250;
  // adding light, black shows nothing either
  const shows = (i: number): boolean => data[i + 3] > 8 && (!additive || Math.max(data[i], data[i + 1], data[i + 2]) > 4);
  const empty = (cell: number): boolean => {
    const left = (cell % columns) * across, top = Math.floor(cell / columns) * down;
    for (let y = 0; y < down; y++) for (let x = 0; x < across; x++) if (shows(((top + y) * width + left + x) * 4)) return false;
    return true;
  };
  let trailing = 0;
  while (trailing < columns * rows && empty(columns * rows - 1 - trailing)) trailing++;
  const corners = [0, across - 1, (down - 1) * width, (down - 1) * width + across - 1].map((at) => {
    const i = at * 4, low = Math.min(data[i], data[i + 1], data[i + 2]), high = Math.max(data[i], data[i + 1], data[i + 2]);
    return data[i + 3] < 250 ? null : high < 16 ? 'black' : low > 240 ? 'white' : null;
  });
  const seen: Seen = { trailing, solid, corners: corners.every((c) => c === corners[0]) ? corners[0] : null };
  of.set(key, seen);
  return seen;
}

const largestSize = (size: Layer['size']): number =>
  size === undefined ? 1 : typeof size === 'number' ? size : Array.isArray(size) ? Math.max(0, ...size) : 'linear' in size ? Math.max(...size.linear) : Math.max(0, ...size.keys.map((k) => k[1]));

function pictureAdvice(picture: OwnPicture, layer: Layer, say: (message: string, level?: Problem['level']) => void): void {
  const { columns = 1, rows = 1 } = layer.flipbook ?? {};
  const additive = layer.blend === 'additive';
  if (picture.frames && !layer.flipbook) say('its picture is a sheet of frames, and this layer shows all of them at once. Choose the picture again to play them.');
  const side = Math.max(picture.width / columns, picture.height / rows);
  const size = largestSize(layer.size);
  if (side > 256 && side > size * 1024) say(`${columns * rows > 1 ? 'each frame of its picture' : 'its picture'} is ${Math.round(side)} points across and its sprites are ${round(size, 2)} m at most. A picture half as large looks the same and takes a quarter of the memory.`);
  let seen: Seen;
  try {
    seen = look(picture, columns, rows, additive);
  } catch {
    say('its picture cannot be read. Bring it in again.', 'error');
    return;
  }
  if (seen.trailing === columns * rows) say('its picture is completely see-through, so nothing shows.');
  else if (seen.trailing) say(`the last ${seen.trailing > 1 ? `${seen.trailing} frames of its sheet are` : 'frame of its sheet is'} empty, and Kiln plays every frame: the sprite is gone for that long.`);
  if (!additive && seen.corners === 'black') say('its picture has a black background and this layer covers what is behind it, so black squares show. Let the layer add light, or bring the picture in again with black see-through.');
  else if (additive && seen.corners === 'white') say('its picture has a white background and this layer adds light, so white squares show. Bring the picture in again with white see-through.');
  else if (!additive && seen.solid) say('its picture has no see-through places, so every sprite is a square.');
}

/** A step's keyframes that nobody sees, because the effect is over by then. */
function lateKeys(library: Library, used: Used, step: Step): string | null {
  const keys = step.keys;
  if (!keys || keys.loop) return null;
  const last = Math.max(0, ...[keys.place, keys.turn, keys.size, keys.brightness, keys.count, keys.tint].map((track) => track?.at(-1)?.at ?? 0));
  const info = !used.own && used.from ? effectNamed(library, used.from) : undefined;
  const own = info ? (info.seconds === 0 ? Infinity : info.seconds) : lengthOf(used.block);
  // the keys count at speed 1, "for" in the time the play takes; it can only end an effect that has an end earlier
  const over = Math.min(own, step.for === null ? Infinity : (step.for / 1000) * step.speed);
  return last / 1000 > over + 0.05 ? `its keyframes go on for ${num(round(last / 1000, 2))} s and the effect is over after ${num(round(over, 2))} s, so the later ones are never seen.` : null;
}

/** The count a step's layers spawn with: a slowed loop also thins out, so that it does not pile up (the library's Crowd). Only the library's motions
    make a sprite live longer when it is slower, so a loop without them keeps its number. The engine has the same rule (rules.ts, steady). */
export function countOf(library: Library, used: Used, step: Step): number {
  const info = used.from ? effectNamed(library, used.from) : undefined;
  const on = (used.block.particles ?? []).filter((_, i) => !used.off.includes(i));
  const loops = used.own ? lengthOf({ ...used.block, particles: on }) === Infinity : info?.seconds === 0;
  const crowded = loops && (info ? !STEADY.includes(info.name) : on.some((l) => l.shader));
  return Math.min(16, step.count * (crowded ? step.speed : 1));
}

const lifeOf = (layer: Layer): number => (Array.isArray(layer.lifetime) ? layer.lifetime[1] : (layer.lifetime ?? 1));
const colors = (layer: Layer): string[] => {
  const c = layer.color ?? '#ffffff';
  return typeof c === 'string' ? [c] : Array.isArray(c) ? c : c.keys.map((k) => k[1]);
};

function layerAdvice(layer: Layer, count: number, say: (message: string, level?: Problem['level']) => void): void {
  const burst = Math.floor((layer.burst ?? 0) * count + 0.5);
  const rate = (layer.rate ?? 0) * count;
  if (rate > LIMITS.perTick * 60) say(`it asks for ${num(rate)} sprites a second. The game starts ${LIMITS.perTick} in a tick, ${LIMITS.perTick * 60} a second, at most.`);
  if (burst > 256) say(`a burst of ${burst} takes ${Math.ceil(burst / LIMITS.perTick)} ticks to appear, ${LIMITS.perTick} in each.${layer.loop ? ' In later rounds only 256 come.' : ''}`);
  const alive = wantedAtOnce(layer, count);
  if (alive > LIMITS.sprites) say(`about ${alive} sprites would be alive at once. A layer holds ${LIMITS.sprites} at most.`);
  else if (layer.maxCount !== undefined && alive > layer.maxCount) say(`maxCount ${layer.maxCount} is too small for the ${alive} sprites it starts, so some do not appear.`);
  if (layer.blend === 'additive') {
    const brightest = Math.max(...colors(layer).map((c) => Math.max(...linear(c)))) * (layer.intensity ?? 1);
    if (brightest < 0.15) say('it adds a dark color, which you will hardly see by day.');
  }
  if (!layer.texture && !layer.shader && !layer.flipbook) say('it has no picture, so it is drawn as a soft round glow.', 'note');
}

/** Seconds after the step's start at which it flashes. */
function flashes(block: Effect, brightness: number): number[] {
  const times: number[] = [];
  const { light } = block;
  if (light && (light.brightness ?? 1) * brightness >= 4 && (light.fadeIn ?? 0) < 0.15 && (light.lifetime ?? 99) <= 1.5) times.push(0);
  for (const layer of block.particles ?? []) {
    const size = typeof layer.size === 'number' ? layer.size : Array.isArray(layer.size) ? Math.max(...layer.size) : 0;
    if (layer.blend === 'additive' && layer.burst && (layer.intensity ?? 1) * brightness >= 3 && size >= 1.5 && lifeOf(layer) <= 0.5) {
      times.push(layer.delay ?? 0);
      // a loop flashes again and again
      if (layer.loop && layer.duration) for (let i = 1; i < 4; i++) times.push((layer.delay ?? 0) + i * layer.duration);
    }
  }
  return times;
}

function rangeAdvice(library: Library, used: Used, step: Step, say: (message: string) => void): void {
  const info = used.from ? effectNamed(library, used.from) : undefined;
  if (!info) return;
  for (const word of ['tint', 'size', 'speed', 'brightness', 'count'] as const) {
    const limit = info.adjust[word] as undefined | string | [number, number] | { only?: number[]; no?: string };
    const value = step[word];
    if (value === null || value === 1 || limit === undefined || limit === 'ok') continue;
    if (Array.isArray(limit)) {
      const n = value as number;
      if (n < limit[0] || n > limit[1]) say(`"${info.name}" was seen to look right with ${word} from ${num(limit[0])} to ${num(limit[1])}, not ${num(n)}.`);
    } else if (typeof limit === 'object' && limit.only) {
      if (!limit.only.includes(value as number)) say(`"${info.name}" works with ${word} ${limit.only.map(num).join(', ')}, not ${num(value as number)}.`);
    } else if (typeof limit === 'object' && limit.no) say(`${word} does not do all on "${info.name}": ${limit.no}.`);
  }
}

export function advise(library: Library, project: Project): Problem[] {
  const problems: Problem[] = [];
  const push = (level: Problem['level'], message: string, step?: string, layer?: number) => {
    const problem: Problem = { level, message, ...(step === undefined ? {} : { step }), ...(layer === undefined ? {} : { layer }) };
    if (!problems.some((p) => same(p, problem))) problems.push(problem);
  };
  const steps = project.steps.filter((s) => !s.off);
  if (!steps.length) push('note', 'There is nothing to play yet. Add an effect.');
  if (steps.length > LIMITS.plays) push('warn', `The library plays ${LIMITS.plays} effects at once at most. This has ${steps.length}.`);

  const times: number[] = [];
  const flashy: number[] = [];
  let sprites = 0;
  const seen = new Set<string>();
  const pictures = new Map<string, OwnPicture>();
  for (const step of steps) {
    const used = effectOf(project, library, step.use);
    if (!used) {
      push('error', `There is no effect "${step.use}".`, step.id);
      continue;
    }
    rangeAdvice(library, used, step, (m) => push('warn', m, step.id));
    const late = lateKeys(library, used, step);
    if (late) push('warn', `"${step.use}": ${late}`, step.id);
    const tint = parseHex(step.tint);
    if (tint && Math.max(...tint) < 0.65) push('warn', `The tint of "${step.use}" is dark. Most layers add light, so by day you will hardly see it.`, step.id);
    for (const t of flashes(used.block, step.brightness)) times.push(step.at / 1000 + t / step.speed);
    if (FLASHY.includes(used.from ?? '')) flashy.push(step.at / 1000);

    const rows = layersOf(used);
    const on = rows.filter((r) => r.on);
    if (rows.length && !on.length && !used.block.light) push('warn', `All layers of "${step.use}" are switched off.`, step.id);
    if (rows.length > LIMITS.layers) push('error', `"${step.use}" has ${rows.length} layers. Kiln takes ${LIMITS.layers} at most.`, step.id);
    const count = countOf(library, used, step);
    for (const [i, row] of rows.entries()) {
      if (!row.on) continue;
      sprites += aliveAtOnce(row.layer, count);
      const say = (m: string, level: Problem['level'] = 'warn') => push(level, `"${step.use}", layer "${row.name}": ${m}`, step.id, i);
      if (used.own) {
        layerAdvice(row.layer, count, say);
        // The module moves the sprite, but where the layer moves it too, Kiln turns and stretches it by the speed it knows
        if (row.keys?.place && row.layer.align === 'velocity' && !looksAlong(row.layer)) say('its sprites face the way the layer’s own speed takes them, not your keyed way, so on that way they may point wrong. Without speed and gravity they follow your keys.');
        const picture = row.layer.texture === undefined ? undefined : pictureOf(project, row.layer.texture);
        if (picture) {
          pictures.set(row.layer.texture!, picture);
          pictureAdvice(picture, row.layer, say);
        }
        for (const file of [picture ? undefined : row.layer.texture, row.layer.shader?.file])
          if (file && !Object.hasOwn(library.files, file)) say(`the library has no "${file}". Add it to your mod yourself.`);
      } else if (row.layer.maxCount !== undefined && Math.floor((row.layer.burst ?? 0) * count + 0.5) > row.layer.maxCount) {
        say(`with count=${num(step.count)} it starts more sprites than the ${row.layer.maxCount} it has room for, so some do not appear.`);
      }
      if (!spawns(row.layer)) say('it starts no sprites. Give it a burst or a rate.', 'error');
    }
    if (used.own && !seen.has(step.use)) {
      seen.add(step.use);
      // what Kiln refuses; the export leaves such a field out
      for (const p of checkEffect(used.block).problems) if (p.level !== 'note' && !p.message.endsWith('Give it a burst or a rate.')) push('warn', `"${step.use}": ${p.message}`, step.id, p.layer);
      if (!rows.length && !used.block.light) push('error', `"${step.use}" has nothing to draw. Add a layer or a light.`, step.id);
    }
  }

  const memory = [...pictures.values()].reduce((n, p) => n + memoryOf(p), 0);
  if (memory > MUCH_MEMORY) push('warn', `Your pictures take ${round(memory / (1 << 20), 1)} MB of graphics memory. The game and every mod share one store for these, and an effect that finds no room there stays invisible. Half the width and height takes a quarter.`);
  const moving = steps.filter((s) => s.keys).length;
  if (moving > MANY_MOVING) push('warn', `${moving} effects have keyframes of their own. Without the library each of them sends its place to the players 30 times a second; with it, only once.`);

  if (sprites > LIMITS.stage) push('warn', `About ${sprites} sprites would be alive at once. This page shows ${LIMITS.stage} at most, and the game gets slow long before that.`);

  // flashes closer than a tenth of a second count as one
  const sorted = times.sort((a, b) => a - b).filter((t, i, all) => i === 0 || t - all[i - 1] > 0.1);
  flashy.sort((a, b) => a - b);
  if (sorted.some((t, i) => i >= 3 && t - sorted[i - 3] < 1) || flashy.some((t, i) => i >= 2 && t - flashy[i - 2] < 1)) push('warn', 'This flashes more than three times within one second. Some players get ill from that.');
  return problems;
}
