// The item names in a project belong to the stage. Only the part a step sits on goes into its play.
import type { Actor, On, Project, Setup, Socket } from '../types.ts';
import { actorOf, ANIMAL, PERSON, stageOf, withStage } from './staging.ts';

export const PARTS: Record<On, string> = {
  weapon: 'Weapon', offhand: 'Shield or left hand', head: 'Helmet', chest: 'Chest', back: 'Back', hips: 'Hips', hands: 'Gloves', knees: 'Knees', feet: 'Boots',
  'right-hand': 'Right hand', 'left-hand': 'Left hand', 'right-knee': 'Right knee', 'left-knee': 'Left knee', 'right-foot': 'Right foot', 'left-foot': 'Left foot',
};
export const isPart = (on: unknown): on is On => typeof on === 'string' && Object.hasOwn(PARTS, on);
export const KINDS = { weapon: 'Weapon', shield: 'Shield', helmet: 'Helmet', chest: 'Chest', gloves: 'Gloves', legs: 'Legs', boots: 'Boots' };
export const ITEM_TYPES = { weapon: 'Weapon', bow: 'Bow', daggers: 'Pair of daggers', heavy: 'Two-handed axe or hammer', shield: 'Shield', helmet: 'Helmet', chest: 'Chest', gloves: 'Gloves', legs: 'Legs', boots: 'Boots',
  glider: 'Glider', set: 'A whole set', type: 'A type of armor' };
export type GearType = keyof typeof ITEM_TYPES;
export const groupOf = (kind: GearType): GearKind => kind === 'bow' || kind === 'heavy' || kind === 'daggers' ? 'weapon'
  : kind === 'set' || kind === 'type' || kind === 'glider' ? 'chest' : kind;
export type GearKind = keyof typeof KINDS;
export const WEAPONS = {
  sword: { name: 'Sword', tip: 0.94, start: 0.11, width: 0.086, depth: 0.032 },
  dagger: { name: 'Dagger', tip: 0.35, start: 0.11, width: 0.086, depth: 0.032 },
  axe: { name: 'Axe', tip: 0.78, start: 0.5, width: 0.36, depth: 0.055 },
  heavy: { name: 'Two-handed axe or hammer', tip: 1.05, start: 0.77, width: 0.36, depth: 0.055 },
  staff: { name: 'Staff', tip: 1.2, start: 0.08, width: 0.045, depth: 0.045 },
  bow: { name: 'Bow', tip: 0.76, start: 0.07, width: 0.04, depth: 0.04 },
};
export type Weapon = keyof typeof WEAPONS;
export type Item = Weapon | 'daggers' | 'glider' | Exclude<GearKind, 'weapon'>;
export const wear: Record<GearKind, On> = { weapon: 'weapon', shield: 'offhand', helmet: 'head', chest: 'chest', gloves: 'hands', legs: 'knees', boots: 'feet' };
export function kindOf(on: On): GearKind {
  if (on.endsWith('hand') && on !== 'offhand') return 'gloves';
  if (on.endsWith('knee')) return 'legs';
  if (on.endsWith('foot')) return 'boots';
  return (Object.keys(wear) as GearKind[]).find((k) => wear[k] === on) ?? (on === 'hips' ? 'legs' : 'chest');
}

const ARMOR: Record<Exclude<GearKind, 'weapon'> | 'glider', Socket[]> = {
  glider: ['glider'],
  shield: ['left_arm'], helmet: ['head'], chest: ['chest'], gloves: ['right_hand', 'left_hand'], legs: ['right_knee', 'left_knee'], boots: ['right_foot', 'left_foot'],
};
export const plainItem = (id: string): Exclude<Item, 'daggers'> | null => {
  const name = id.slice(6);
  return id.startsWith('plain:') && (Object.hasOwn(WEAPONS, name) || Object.hasOwn(ARMOR, name)) ? name as Weapon | keyof typeof ARMOR : null;
};
export function holds(item: Item): Actor['holds'] {
  const sockets: Socket[] = item === 'daggers' ? ['right_hand', 'left_hand'] : item === 'bow' || item === 'heavy' ? ['left_hand'] : Object.hasOwn(WEAPONS, item) ? ['right_hand'] : ARMOR[item as keyof typeof ARMOR];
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
  const hand = item === 'daggers' || Object.hasOwn(WEAPONS, item);
  if (item === 'glider') return withStage(project, { caster: { ...caster, stance: 'plain:glide',
    holds: [...caster.holds.filter(([s]) => s !== 'glider'), ...holds(item)] } });
  // Armor follows the body's own places. Only a held model needs a separate entry in the file.
  if (!hand && item !== 'shield') return withStage(project, { caster });
  const rest = caster.holds.filter(([s]) => hand ? s !== 'right_hand' && s !== 'left_hand' : s !== 'left_arm');
  return withStage(project, { caster: { ...caster, stance: caster.stance ?? 'plain:ready', holds: [...rest, ...holds(item)] } });
}

/** A file can name a part without dressing the figure. In that case only the preview supplies a model. */
export function dressed(project: Project): Setup {
  const setup = stageOf(project), parts = new Set(project.steps.map((s) => s.on).filter((p): p is On => !!p));
  if (!parts.size) return setup;
  const old = setup.caster, caster = old && old.model !== ANIMAL ? old : actorOf(PERSON);
  const items = caster.holds.filter(([, id]) => plainItem(id));
  // A left-handed weapon or a pair from the desktop must still play on the same hand(s).
  if (parts.has('weapon') && !items.some(([, id]) => Object.hasOwn(WEAPONS, plainItem(id)!))) {
    const where = socketsOf('weapon', caster);
    items.push(...holds(where.length === 2 ? 'daggers' : where[0] === 'left_hand' ? 'bow' : 'sword'));
  }
  for (const on of parts) {
    const kind = kindOf(on);
    if (kind === 'weapon' || on === 'back' || on === 'hips') continue;
    if (kind === 'shield' && items.some(([s, id]) => s === 'left_arm' || (s === 'left_hand' && id !== 'plain:gloves'))) continue;
    for (const h of holds(kind)) if (!items.some(([s, id]) => s === h[0] && id === h[1])) items.push(h);
  }
  const ready = parts.has('weapon') || parts.has('offhand');
  return { ...setup, caster: { ...caster, stance: caster.stance ?? (ready ? 'plain:ready' : 'plain:stand'), holds: items } };
}
