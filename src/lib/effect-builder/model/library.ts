// What the model asks the library. The library's name and id are only ever taken from what the importer wrote.
import type { Library, LibraryEffect, LibrarySequence, Step, Where } from '../types.ts';
import { parseHex, toHex } from './values.ts';

/** Loops that show a fixed number of things at any speed (Show.Steady in the library). Every other slowed loop also thins out. */
export const STEADY: readonly string[] = ['aura-chain', 'aura-guardians', 'aura-swords', 'bolt-shard', 'ground-silk', 'orb-blade'];
/** How far away the far end is, when nothing says it (the length every line effect is made for). */
export const METRES = 10;

export const effectNamed = (library: Library, name: string): LibraryEffect | undefined => library.effects.find((e) => e.name === name);
export const sequenceNamed = (library: Library, name: string): LibrarySequence | undefined => library.sequences.find((s) => s.name === name);
export const isLine = (where: Where): boolean => where === 'beam';
/** Kinds that the library puts on somebody and not at a place. */
export const onBody = (where: Where): boolean => where === 'aura' || where === 'cast' || where === 'orb' || where === 'cone';

/** What was told to fly, and a bolt that was given no place to stand. */
export const isFlying = (where: Where, step: Pick<Step, 'fly' | 'along' | 'on'>): boolean => !step.on && (step.fly !== null || (where === 'bolt' && step.along === null));
/** What goes from one end to the other: a line, or what flies. */
export const crosses = (where: Where, step: Pick<Step, 'fly' | 'along' | 'on'>): boolean => !step.on && (isLine(where) || isFlying(where, step));
/** Whether the library plays it otherwise when it is the only effect of a text. Its words are the whole play's then: what turns the play turns side, up
    and ahead with it, and out= fades it before its own end even when for= asks for more time. Beside others a step keeps its words to itself, as the
    page shows it, and so it does in a sequence of one line. seconds: how long it lasts by itself; 0 or Infinity for a loop. */
export function differsAlone(where: Where, step: Step, seconds: number): boolean {
  if (isFlying(where, step)) return false;
  const aside = step.side || step.ahead, turns = !isLine(where) && (step.pitch ? aside || step.up : (step.yaw || step.spin) && aside);
  return Boolean(turns || (step.out && step.for !== null && seconds > 0 && seconds < Infinity && step.for / 1000 > seconds / step.speed));
}
/** The ends a play needs. "far": all of it stands at the target, so the one place it is given is the target. "pair": somebody and their target,
    because something of it belongs on a body and nothing flies or stands on the way. "both": two places. */
export function reachOf(steps: readonly { where: Where; step: Pick<Step, 'fly' | 'along' | 'on'> }[]): 'start' | 'far' | 'pair' | 'both' {
  if (steps.some((s) => crosses(s.where, s.step))) return 'both';
  const stands = steps.map((s) => s.step.along ?? 0);
  if (stands.every((a) => a <= 0)) return 'start';
  if (stands.every((a) => a >= 1)) return 'far';
  return steps.some((s) => s.step.on || onBody(s.where)) && stands.every((a) => a <= 0 || a >= 1) ? 'pair' : 'both';
}
/** What a play is given, and with it whether it goes along when somebody moves. The exports write it, and the stage asks it.
    "place": all of it stays where the play began. "somebody": they take all of it along, also a ring on the ground. "pair": somebody and their target,
    who each take along what stands at them. "ends": two ends; the library follows them when they are players, C# without it is given two places. */
export type Given = 'place' | 'somebody' | 'pair' | 'ends';
export function given(steps: readonly { where: Where; step: Pick<Step, 'fly' | 'along' | 'on'> }[]): Given {
  const reach = reachOf(steps);
  return reach === 'both' ? 'ends' : reach === 'pair' ? 'pair' : steps.some((s) => s.step.on || onBody(s.where)) ? 'somebody' : 'place';
}

const HEIGHTS: Partial<Record<Where, number>> = { aura: 1, orb: 1, hit: 1.05, bolt: 1.05, beam: 1.15, cone: 1.15 };
/** Metres over the feet where an effect of this kind sits on a body (mod/src/Show.cs, Belongs). What is cast goes into the right hand. */
export const bodyHeight = (where: Where): number => HEIGHTS[where] ?? 0;

/** The class Kiln's generator makes for a library's contracts (KilnLibraryKeys.OwnerName): Kiln.Contracts.<this>. */
export function contractClass(id: string): string {
  let name = /^[0-9]/.test(id) ? '_' : '';
  for (const c of id) {
    if (/^[A-Za-z0-9]$/.test(c)) name += name === '' ? c.toUpperCase() : c;
    else name += '_' + c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0');
  }
  return name;
}

const WHITE = '#ffffff';
/** What something is seen in when it has no tint: what burns has the colors of fire, everything else is white. */
export const bareColor = (library: Library, fire: boolean): string => (fire ? hexOf(library.tints.fire ?? '#ff7a2e') : WHITE);

const hexOf = (text: string): string => toHex(parseHex(text) ?? [1, 1, 1]);
/** The Kiln version the library needs, without the ">=". */
export const kilnNeeded = (library: Library): string => library.needs.replace(/^[>=\s]+/, '');

/** A tint by name ("frost") or written ("#8fd9ff"), as "#rrggbb"; null when it is neither. */
export function tintOf(library: Library, word: string): string | null {
  const name = word.toLowerCase();
  if (Object.hasOwn(library.tints, name)) return hexOf(library.tints[name]);
  return /^#[0-9a-f]{6}$/.test(name) ? name : null;
}
/** The library's name for a color, else the color itself. The first name in its list wins. */
export function tintWord(library: Library, hex: string): string {
  const wanted = hex.toLowerCase();
  return Object.keys(library.tints).find((name) => hexOf(library.tints[name]) === wanted) ?? wanted;
}
