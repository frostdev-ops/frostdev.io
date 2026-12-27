// Spread is an ordinary edit of an effect. The project keeps the numbers, never a recipe for the game.
import type { Key, Layer, Library, On, Project, Shape, Spot } from '../types.ts';
import { LIMITS } from './block.ts';
import { kindOf, weaponOf, WEAPONS, type GearKind, type Item } from './gear.ts';
import { carry, openEffect, ownOf, updateStep } from './project.ts';
import { stageOf } from './staging.ts';
import { clamp, round } from './values.ts';

const body: Record<Exclude<GearKind, 'weapon'>, Shape> = {
  helmet: { ring: 0.14 }, chest: { box: [0.4, 0.42, 0.28] }, shield: { box: [0.04, 0.64, 0.64] },
  gloves: { box: [0.13, 0.16, 0.12] }, legs: { box: [0.16, 0.2, 0.16] }, boots: { box: [0.15, 0.16, 0.28] },
};

const span = (shape: Shape | undefined, axis: number): number => typeof shape !== 'object' ? 0 : 'box' in shape ? shape.box[axis] : 'ring' in shape ? shape.ring * 2 : 0;
export const startOf = (project: Project) => ({ sword: 0.13, dagger: 0.22, axe: 0.64, heavy: 0.64, staff: 0.07, bow: 0 })[weaponOf(stageOf(project).caster)];
function density(layer: Layer, by: number): Layer {
  const life = Array.isArray(layer.lifetime) ? layer.lifetime[1] : (layer.lifetime ?? 1);
  const next = { ...layer };
  if (layer.maxCount) next.maxCount = clamp(Math.round(layer.maxCount * by), 1, LIMITS.sprites);
  if (layer.rate) next.rate = round(Math.min(layer.rate * by, LIMITS.sprites / Math.max(life, 0.001), LIMITS.perTick * 60));
  if (layer.burst) next.burst = clamp(Math.round(layer.burst * by), 1, LIMITS.perTick);
  return next;
}
function fill(layer: Layer, shape: Shape, axis: number): Layer {
  if (layer.maxCount === 1 || (!layer.rate && (layer.burst ?? 0) <= 1)) return layer;
  const { spawnRadius: _, ...rest } = layer;
  const was = span(layer.shape, axis), length = span(shape, axis), by = was ? length / was : Math.max(1, length / 0.35);
  return density({ ...rest, shape }, by);
}

export function spread(project: Project, library: Library, id: string, from?: number, to = 1): Project {
  const step = project.steps.find((s) => s.id === id);
  if (!step?.on) return project;
  const kind = kindOf(step.on), item = WEAPONS[weaponOf(stageOf(project).caster)];
  const lo = from ?? startOf(project), hi = to;
  if (!(lo >= 0 && hi <= 1 && hi > lo)) return project;
  // Other steps can still use the same original.
  if (!ownOf(project, step.use) || project.steps.some((s) => s !== step && s.use === step.use)) {
    const opened = openEffect(project, library, step.use);
    project = updateStep(opened.project, id, { use: opened.name });
  }
  const use = project.steps.find((s) => s.id === id)!.use, own = ownOf(project, use);
  if (!own) return project;
  const glider = step.on === 'back' && stageOf(project).caster?.holds.some(([s]) => s === 'glider');
  const shape: Shape = glider ? { box: [3.2, 0.08, 0.12] } : kind === 'weapon' ? { box: [0.045, round(item.tip * (hi - lo)), 0.022] }
    : step.on === 'back' ? { box: [0.4, 0.42, 0.08] } : step.on === 'hips' ? { box: [0.36, 0.2, 0.26] } : body[kind];
  const block = { ...own.block };
  if (block.particles) block.particles = block.particles.map((layer) => fill(layer, shape, glider ? 0 : 1));
  const change = kind === 'weapon' ? { up: round(item.tip * (lo + hi) / 2) }
    : { up: kind === 'helmet' ? 0.1 : 0, side: kind === 'shield' ? -0.09 : 0, ahead: kind === 'boots' ? 0.06 : 0 };
  return carry(updateStep({ ...project, own: { ...project.own, [use]: { ...own, block } } }, id, change), use);
}

export function fitStarter(project: Project, item: Item, on: On): Project {
  const model = item === 'daggers' ? 'dagger' : item;
  const out = { ...project, steps: project.steps.map((step) => ({ ...step, on })) };
  return on === 'weapon' && Object.hasOwn(WEAPONS, model) ? fitWeapon(out, WEAPONS[model as keyof typeof WEAPONS].tip) : out;
}

/** The hand and guard take the same space on a dagger as on a greatsword. Only the blade stretches. */
export function fitWeapon(project: Project, length: number): Project {
  if (!(length >= 0.01 && length <= 64)) return project;
  const staff = project.name === 'Arcane Staff', base = staff || length < 0.2 ? 0 : WEAPONS.sword.start;
  const by = (length - base) / ((staff ? WEAPONS.staff : WEAPONS.sword).tip - base);
  if (Math.abs(by - 1) < 0.0001) return project;
  const scale = (n: number) => round(n * by);
  const places = (track?: Key<Spot>[]) => { for (const k of track ?? []) k.to[1] = scale(k.to[1]); };
  const out = structuredClone(project);
  const done = new Set<string>();
  for (const step of out.steps) {
    if (step.on !== 'weapon') continue;
    step.up = round(base + (step.up - base) * by);
    places(step.keys?.place);
    const own = ownOf(out, step.use);
    if (!own || done.has(step.use)) continue;
    done.add(step.use);
    for (const keys of own.keys ?? []) places(keys?.place);
    if (own.block.particles) own.block.particles = own.block.particles.map((l) => {
      if (typeof l.shape !== 'object' || !('box' in l.shape)) return l;
      const length = l.shape.box[1];
      l.shape.box[1] = scale(length);
      return length > 0.2 && l.maxCount !== 1 ? density(l, by) : l;
    });
  }
  return out;
}
