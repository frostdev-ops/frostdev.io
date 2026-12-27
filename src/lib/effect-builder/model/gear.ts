// The item names in a project belong to the stage. Only the part a step sits on goes into its play.
import type { Actor, On, Project, Setup, Socket } from '../types.ts';
import { actorOf, ANIMAL, PERSON, stageOf, withStage } from './staging.ts';

export const PARTS: Record<On, string> = {
  weapon: 'Weapon', offhand: 'Shield or left hand', head: 'Helmet', chest: 'Chest', back: 'Back', hips: 'Hips', hands: 'Gloves', knees: 'Knees', feet: 'Boots',
  'right-hand': 'Right hand', 'left-hand': 'Left hand', 'right-knee': 'Right knee', 'left-knee': 'Left knee', 'right-foot': 'Right foot', 'left-foot': 'Left foot',
};
export const isPart = (on: unknown): on is On => typeof on === 'string' && Object.hasOwn(PARTS, on);
export const KINDS = { weapon: 'Weapon', shield: 'Shield', helmet: 'Helmet', chest: 'Chest', gloves: 'Gloves', legs: 'Legs', boots: 'Boots' };
export type GearKind = keyof typeof KINDS;
export const WEAPONS = {
  sword: { name: 'Sword', tip: 0.94, start: 0.12, width: 0.075, depth: 0.022 },
  dagger: { name: 'Dagger', tip: 0.35, start: 0.075, width: 0.055, depth: 0.018 },
  greatsword: { name: 'Greatsword', tip: 1.5, start: 0.17, width: 0.11, depth: 0.035 },
  axe: { name: 'Axe', tip: 0.78, start: 0.5, width: 0.36, depth: 0.055 },
  staff: { name: 'Staff', tip: 1.2, start: 0.08, width: 0.045, depth: 0.045 },
  bow: { name: 'Bow', tip: 0.75, start: 0.07, width: 0.04, depth: 0.04 },
};
export type Weapon = keyof typeof WEAPONS;
export type Item = Weapon | 'daggers' | Exclude<GearKind, 'weapon'>;
export const wear: Record<GearKind, On> = { weapon: 'weapon', shield: 'offhand', helmet: 'head', chest: 'chest', gloves: 'hands', legs: 'knees', boots: 'feet' };
export function kindOf(on: On): GearKind {
  if (on.endsWith('hand') && on !== 'offhand') return 'gloves';
  if (on.endsWith('knee')) return 'legs';
  if (on.endsWith('foot')) return 'boots';
  return (Object.keys(wear) as GearKind[]).find((k) => wear[k] === on) ?? (on === 'hips' ? 'legs' : 'chest');
}

const ARMOR: Record<Exclude<GearKind, 'weapon'>, Socket[]> = {
  shield: ['left_arm'], helmet: ['head'], chest: ['chest'], gloves: ['right_hand', 'left_hand'], legs: ['right_knee', 'left_knee'], boots: ['right_foot', 'left_foot'],
};
export const plainItem = (id: string): Exclude<Item, 'daggers'> | null => {
  const name = id.slice(6);
  return id.startsWith('plain:') && (Object.hasOwn(WEAPONS, name) || Object.hasOwn(ARMOR, name)) ? name as Exclude<Item, 'daggers'> : null;
};
export function holds(item: Item): Actor['holds'] {
  const sockets: Socket[] = item === 'daggers' ? ['right_hand', 'left_hand'] : item === 'bow' ? ['left_hand'] : Object.hasOwn(WEAPONS, item) ? ['right_hand'] : ARMOR[item as keyof typeof ARMOR];
  return sockets.map((s) => [s, 'plain:' + (item === 'daggers' ? 'dagger' : item)]);
}
export function weaponOf(actor?: Actor | null): Weapon {
  const items = actor?.holds.map(([, id]) => plainItem(id)) ?? [];
  return items.find((item): item is Weapon => !!item && Object.hasOwn(WEAPONS, item)) ?? 'sword';
}
export function socketsOf(on: On, actor: Actor | null): Socket[] {
  const held = (s: Socket) => actor?.holds.find(([where, id]) => where === s && id !== 'plain:gloves')?.[1];
  if (on === 'weapon') {
    const l = held('left_hand'), r = held('right_hand');
    if (r && r === l) return ['right_hand', 'left_hand'];
    return !r && l && l !== 'plain:shield' ? ['left_hand'] : ['right_hand'];
  }
  if (on === 'offhand') return [held('left_arm') ? 'left_arm' : 'left_hand'];
  if (on === 'back' || on === 'hips') return [on];
  if (on.includes('-')) return [on.replace('-', '_') as Socket];
  return ARMOR[kindOf(on) as keyof typeof ARMOR];
}

/** Dress the plain stand-in without changing a model or a file name that belongs to the desktop. */
export function forItem(project: Project, item: Item): Project {
  const old = stageOf(project).caster, caster = old && old.model !== ANIMAL ? old : actorOf(PERSON);
  const next = holds(item), rest = caster.holds.filter(([s, id]) => !next.some(([at]) => s === at) && !(plainItem(id) && ['right_hand', 'left_hand', 'left_arm'].includes(s) && next.some(([at]) => at === 'right_hand' || at === 'left_hand')));
  return withStage(project, { caster: { ...caster, holds: [...rest, ...next] } });
}

/** A file can name a part without dressing the figure. In that case only the preview supplies a model. */
export function dressed(project: Project): Setup {
  const setup = stageOf(project), parts = new Set(project.steps.map((s) => s.on).filter((p): p is On => !!p));
  if (!parts.size) return setup;
  const old = setup.caster, caster = old && old.model !== ANIMAL ? old : actorOf(PERSON);
  const items = caster.holds.filter(([, id]) => plainItem(id));
  for (const on of parts) {
    const kind = kindOf(on);
    if (on === 'back' || on === 'hips' || on.includes('-')) continue;
    if (kind === 'weapon' && items.some(([, id]) => Object.hasOwn(WEAPONS, plainItem(id)!))) continue;
    if (kind === 'shield' && items.some(([s]) => s === 'left_arm' || s === 'left_hand')) continue;
    for (const h of holds(kind === 'weapon' ? 'sword' : kind)) if (!items.some(([s, id]) => s === h[0] && id === h[1])) items.push(h);
  }
  return { ...setup, caster: { ...caster, holds: items } };
}
