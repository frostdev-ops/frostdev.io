// What the rows of the time line are of: the effects of the project, or the layers of the one that is open.
import type { Layer, Project, Step } from '../types.ts';
import { bareColor, METRES } from '../model/library.ts';
import { momentKey, momentLabel } from '../model/moments.ts';
import { copyLayer, moveLayer, moveStep, ownOf, removeLayer, setLayer, setLight, switchLayer, type StepChange } from '../model/project.ts';
import { nameOf } from './choices.ts';
import { flightOf, layerRowGlow, layerSpan, lightRowGlow, most, spanOf, stepGlow } from './light.ts';
import { stopsOf, tinted } from './controls/ramp.ts';
import { rowOf } from './keying.ts';
import type { Part, Studio } from './state.ts';
import { allKeys, countKeys, type Kind } from './tracks.ts';

export type RowPicture = { effect: string; tint: string | null } | { file: string } | { light: string } | null;
export interface TimeRow {
  key: string;
  name: string;
  group?: string;
  color: string;
  picture: RowPicture;
  /** seconds; ends is Infinity for what runs until it is stopped */
  from: number;
  ends: number;
  fadeIn: number;
  fadeOut: number;
  on: boolean;
  chosen: boolean;
  alone: boolean;
  glow(seconds: number): Float32Array;
  choose(): void;
  open?(): void;
  only(): void;
  switch(on: boolean): void;
  move(from: number): void;
  /** begins later and still ends at the same moment */
  begin(from: number, lasts: number): void;
  lasts(seconds: number): void;
  fade?(which: 'in' | 'out', seconds: number): void;
  order(by: number): void;
  remove(): void;
  /** its keyframes; the light has none */
  keys?: RowKeys;
}
export interface RowKeys {
  count: number;
  open: boolean;
  /** the second of the rows of its last key, when that lies on the time line */
  last: number;
  toggle(): void;
}
function keysOf(studio: Studio, kind: Kind, row: string, choose: () => void): RowKeys {
  const { keying } = studio, it = keying.of(row), open = keying.isOpen(row);
  return {
    count: countKeys(kind, it?.keys), open, last: it && kind === 'step' ? keying.secondOf(it, Math.max(0, ...allKeys(kind, it.keys).map((k) => k.at))) : 0,
    toggle() {
      choose();
      keying.open(row, !open);
    },
  };
}

const ms = (seconds: number): number => Math.round(seconds * 1000);
/** The color a step is seen in. */
export function colorOf(studio: Studio, step: Step): string {
  return step.tint ?? bareColor(studio.library, studio.usedBy(step)?.fire ?? false);
}

/** Another time for a step. What flies arrives sooner or later: it gets another speed. As long as it lasts by itself needs no "for". */
export function lasting(step: Step, natural: number, seconds: number): StepChange {
  if (flightOf(step) !== null) return { fly: Math.round((METRES / Math.max(seconds, 0.05)) * 10) / 10 };
  return { for: seconds <= 0 || seconds >= natural - 0.01 ? null : ms(seconds) };
}

/** What an effect looks like in small. One that was not made from an effect of the library is known by the picture of its first layer. */
export function faceOf(studio: Studio, use: string, tint: string | null): RowPicture {
  const own = ownOf(studio.project, use);
  if (!own) return { effect: use, tint };
  if (own.from !== null) return { effect: own.from, tint };
  const file = own.block.particles?.find((l) => l.texture)?.texture;
  return file ? { file } : null;
}

export function stepRows(studio: Studio): TimeRow[] {
  const { project, library } = studio;
  // Number matching rows without reordering them. Row order also decides how the effects blend.
  const groups = new Map<string, string>();
  if (project.steps.some((s) => s.moment)) for (const s of project.steps) {
    const key = momentKey(s);
    if (!groups.has(key)) groups.set(key, `${groups.size + 1} · ${momentLabel(studio.itemKind, s.moment)}`);
  }
  return project.steps.map((step, index): TimeRow => {
    const used = studio.usedBy(step);
    const span = spanOf(library, project, step);
    const chosen = step.id === studio.chosen, choose = () => studio.chosen !== step.id && studio.choose(step.id);
    return {
      key: step.id, name: nameOf(step.use), color: colorOf(studio, step), picture: faceOf(studio, step.use, step.tint), from: span.from, ends: span.ends, fadeIn: step.in / 1000, fadeOut: step.out / 1000,
      group: groups.size ? groups.get(momentKey(step)) : undefined,
      on: !step.off, chosen, alone: chosen && studio.alone === 'step',
      glow: (seconds) => (used ? stepGlow(used, step, seconds) : new Float32Array(97)),
      choose,
      keys: keysOf(studio, 'step', step.id, choose),
      open: () => studio.open(step.id),
      only() {
        const on = !(chosen && studio.alone === 'step');
        studio.choose(step.id);
        studio.show(on ? 'step' : 'all');
      },
      switch: (on) => studio.editStep({ off: !on }, undefined, step.id),
      move: (from) => studio.editStep({ at: ms(from) }, 'at', step.id),
      begin: (from, lasts) => studio.editStep({ at: ms(from), ...lasting(step, span.natural, lasts) }, 'begin', step.id),
      lasts: (seconds) => studio.editStep(lasting(step, span.natural, seconds), 'for', step.id),
      fade: (which, seconds) => studio.editStep({ [which]: ms(seconds) }, which, step.id),
      order: (by) => studio.change(moveStep(project, step.id, index + by)),
      remove: () => studio.remove(step.id),
    };
  });
}

/** Another length for a layer: what sends out for a while sends for longer, everything else lives longer. */
export function withLength(layer: Layer, seconds: number): Partial<Layer> {
  const life = most(layer.lifetime);
  if (layer.loop) return layer.duration === undefined ? {} : { duration: Math.max(0.05, Math.round(seconds * 100) / 100) };
  if (layer.rate) return { duration: Math.max(0.05, Math.round((seconds - life) * 100) / 100) };
  const by = seconds / Math.max(life, 0.01), scaled = (v: number) => Math.max(0.02, Math.round(v * by * 100) / 100);
  return { lifetime: Array.isArray(layer.lifetime) ? [scaled(layer.lifetime[0]), scaled(layer.lifetime[1])] : scaled(layer.lifetime ?? 1) };
}

export function layerRows(studio: Studio): TimeRow[] {
  const { step, light } = studio;
  if (!step) return [];
  const tint = colorOf(studio, step);
  const only = (part: Part, alone: boolean) => () => {
    studio.choosePart(part);
    studio.show(alone ? 'step' : 'part');
  };
  const rows = studio.rows.map((r, i): TimeRow => {
    const { layer } = r, span = layerSpan(layer), chosen = studio.part === i, alone = chosen && studio.alone === 'part', choose = () => studio.part !== i && studio.choosePart(i);
    const stops = stopsOf(layer.color), color = tinted(stops[Math.floor((stops.length - 1) / 2)][1], tint);
    return {
      key: rowOf(step.id, i), name: r.name, color: lifted(color), picture: layer.texture ? { file: layer.texture } : null, from: span.from, ends: span.ends, fadeIn: 0, fadeOut: 0, on: r.on, chosen, alone,
      glow: (seconds) => layerRowGlow(layer, seconds),
      choose,
      keys: keysOf(studio, 'layer', rowOf(step.id, i), choose),
      only: only(i, alone),
      switch: (on) => studio.editOwn((p, name) => switchLayer(p, name, i, on), undefined, i),
      move: (from) => studio.editOwn((p, name) => change(p, name, i, { delay: from ? Math.round(from * 100) / 100 : undefined }), `${i}:delay`, i),
      begin: (from, lasts) => studio.editOwn((p, name) => change(p, name, i, { delay: from ? Math.round(from * 100) / 100 : undefined, ...withLength(layer, lasts) }), `${i}:begin`),
      lasts: (seconds) => studio.editOwn((p, name) => change(p, name, i, withLength(layer, seconds)), `${i}:lasts`),
      order: (by) => studio.editOwn((p, name) => moveLayer(p, name, i, i + by), undefined, Math.max(0, Math.min(studio.rows.length - 1, i + by))),
      remove: () => studio.editOwn((p, name) => removeLayer(p, name, i)),
    };
  });
  if (light) {
    const chosen = studio.part === 'light', alone = chosen && studio.alone === 'part', ends = light.lifetime || Infinity;
    rows.push({
      key: `${step.id}/light`, name: 'light', color: lifted(tinted(light.color ?? '#ffffff', tint)), picture: { light: tint }, from: 0, ends, fadeIn: light.fadeIn ?? 0, fadeOut: light.fadeOut ?? 0, on: true, chosen, alone,
      glow: (seconds) => lightRowGlow(light, seconds),
      choose: () => !chosen && studio.choosePart('light'),
      only: only('light', alone),
      switch: () => studio.editOwn((p, name) => setLight(p, name, null)),
      move: () => {},
      begin: () => {},
      lasts: (seconds) => studio.editLight({ lifetime: Math.round(seconds * 100) / 100 }, 'lifetime'),
      fade: (which, seconds) => studio.editLight({ [which === 'in' ? 'fadeIn' : 'fadeOut']: seconds }, which),
      order: () => {},
      remove: () => studio.editOwn((p, name) => setLight(p, name, null)),
    });
  }
  return rows;
}
function change(project: Project, name: string, index: number, fields: Partial<Layer>): Project {
  const layer = ownOf(project, name)?.block.particles?.[index];
  if (!layer) return project;
  const next = { ...layer, ...fields };
  for (const k of Object.keys(fields) as (keyof Layer)[]) if (fields[k] === undefined) delete next[k];
  return setLayer(project, name, index, next);
}
/** A row has to be seen on the dark page even when its layer is black smoke. */
function lifted(hex: string): string {
  const parts = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), top = Math.max(...parts);
  if (top >= 120) return hex;
  return '#' + parts.map((c) => Math.round(top ? c * (120 / top) * 0.75 + 30 : 110).toString(16).padStart(2, '0')).join('');
}
export const copyPart = (studio: Studio): void => {
  const { part } = studio;
  if (typeof part === 'number') studio.editOwn((p, name) => copyLayer(p, name, part), undefined, part + 1);
};
export const removePart = (studio: Studio): void => {
  const { part } = studio;
  studio.editOwn((p, name) => (part === 'light' ? setLight(p, name, null) : removeLayer(p, name, part)));
};
