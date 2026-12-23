// What the page says about a project: one plain sentence each. It never stops anybody. "error" is only for what Kiln refuses.
import type { Effect, Layer, Library, Project, Step } from '../types.ts';
import { aliveAtOnce, checkEffect, lengthOf, LIMITS, spawns, wantedAtOnce, type Problem } from './block.ts';
import { effectNamed, STEADY } from './library.ts';
import { effectOf, layersOf, type Used } from './project.ts';
import { linear, num, parseHex, same } from './values.ts';

/** Played three times a second or more, these flash more than three times a second (the library's docs/adjust.md). */
const FLASHY = ['aura-rise', 'aura-gather', 'aura-burst', 'aura-gather-beast', 'aura-burst-beast', 'aura-scatter-beast', 'beam-earth', 'beam-vine', 'sky-rain', 'wave-dust', 'fire-arrival'];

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
  for (const step of steps) {
    const used = effectOf(project, library, step.use);
    if (!used) {
      push('error', `There is no effect "${step.use}".`, step.id);
      continue;
    }
    rangeAdvice(library, used, step, (m) => push('warn', m, step.id));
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
        for (const file of [row.layer.texture, row.layer.shader?.file])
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

  if (sprites > LIMITS.stage) push('warn', `About ${sprites} sprites would be alive at once. This page shows ${LIMITS.stage} at most, and the game gets slow long before that.`);

  // flashes closer than a tenth of a second count as one
  const sorted = times.sort((a, b) => a - b).filter((t, i, all) => i === 0 || t - all[i - 1] > 0.1);
  flashy.sort((a, b) => a - b);
  if (sorted.some((t, i) => i >= 3 && t - sorted[i - 3] < 1) || flashy.some((t, i) => i >= 2 && t - flashy[i - 2] < 1)) push('warn', 'This flashes more than three times within one second. Some players get ill from that.');
  return problems;
}
