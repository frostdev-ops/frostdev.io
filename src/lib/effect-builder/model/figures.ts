// The page's own figures and what they can do: the same as in Glimmer for desktop. engine/figure.ts moves them.
import type { Actor, BodyRow } from '../types.ts';
import type { End } from './staging.ts';
import { ANIMAL, PERSON } from './staging.ts';

/** One line of the list of movements. */
export interface ClipEntry {
  id: string;
  name: string;
  seconds: number;
  loops: boolean;
  words: readonly string[];
  /** the row it goes on when nobody chose one. Left out: the whole body */
  row?: BodyRow;
  /** ms to go into it. Left out: 100 */
  fade?: number;
  /** meters it goes ahead */
  ahead?: number;
  /** moments that matter, in seconds of the movement: where a cast lets go, where a blow lands */
  marks: readonly { at: number; name: string }[];
}
/** Movements that belong together: a cast's start, its hold and its end, over the stance it is played from. */
export interface MoveSet {
  id: string;
  name: string;
  group: string;
  words: readonly string[];
  stance: string | null;
  /** one after another. holds: the part that lasts as long as one wants */
  parts: readonly { name: string; clip: ClipEntry; holds: boolean }[];
}
export interface Figure {
  id: string;
  name: string;
  height: number;
  clips: readonly ClipEntry[];
  sets: readonly MoveSet[];
}

const clip = (id: string, name: string, seconds: number, words: string, more: Partial<ClipEntry> = {}): ClipEntry => ({ id: `plain:${id}`, name, seconds, loops: true, words: words.split(' '), marks: [], ...more });
const once = { loops: false } as const, added = { row: 'over' } as const;
const CLIPS: readonly ClipEntry[] = [
  clip('hold', 'Idle, a hand held out', 4, 'idle stance'),
  clip('stand', 'Idle, standing', 4, 'idle stance'),
  clip('walk', 'Walk', 1.1, 'walk stance'),
  clip('cast', 'Cast', 1.4, 'cast', { ...once, marks: [{ at: 0.56, name: 'Release' }] }),
  clip('roll', 'Roll ahead', 1, 'roll dodge evade', { ...once, ahead: 4.2 }),
  clip('swing', 'Swing', 1.2, 'attack', { ...once, marks: [{ at: 0.55, name: 'Hit' }] }),
  clip('hit', 'Be hit', 0.8, 'hurt', { ...once, marks: [{ at: 0.09, name: 'Hit' }] }),
  clip('raise', 'Raise the hands', 0.4, 'cast channel start', { ...once, ...added }),
  clip('channel', 'Hold the hands ahead', 1.2, 'cast channel loop hold', added),
  clip('release', 'Let go', 0.6, 'cast channel end', { ...once, ...added, marks: [{ at: 0.2, name: 'Release' }] }),
  clip('flinch', 'Flinch', 0.45, 'hurt hit', { ...once, ...added, marks: [{ at: 0.08, name: 'Hit' }] }),
  clip('ready', 'Weapon ready', 4, 'weapon stance'),
  clip('draw', 'Draw and shoot', 1.6, 'bow attack', { ...once, marks: [{ at: 0.89, name: 'Release' }] }),
  clip('block', 'Raise the shield', 1.3, 'shield block', once),
  clip('chop', 'Overhead chop', 1.55, 'two-handed axe attack', { ...once, marks: [{ at: 0.76, name: 'Hit' }] }),
  clip('glide', 'Glide', 4, 'gliding stance'),
  clip('jump', 'Jump', 0.84, 'jump', once),
  clip('land', 'Land', 0.36, 'landing', once),
];
const byId = (id: string): ClipEntry => CLIPS.find((c) => c.id === id)!;
export const FIGURES: readonly Figure[] = [
  {
    id: PERSON, name: 'Plain person', height: 1.8, clips: CLIPS,
    sets: [{
      id: 'plain:channel-ahead', name: 'Channel ahead', group: 'Cast', words: ['cast', 'channel', 'spell', 'beam'], stance: 'plain:stand',
      parts: [{ name: 'Start', clip: byId('plain:raise'), holds: false }, { name: 'Hold', clip: byId('plain:channel'), holds: true }, { name: 'End', clip: byId('plain:release'), holds: false }],
    }],
  },
  { id: ANIMAL, name: 'Plain animal', height: 1.35, clips: [clip('animal-idle', 'Idle', 6, 'idle stance')], sets: [] },
];
export const figureNamed = (id: string): Figure | undefined => FIGURES.find((f) => f.id === id);
const NONE: readonly ClipEntry[] = [];
/** What this figure can do. Nothing for one that only Glimmer for desktop has: a plain figure stands in for it and keeps still. */
export const clipsOf = (model: string): readonly ClipEntry[] => figureNamed(model)?.clips ?? NONE;
export const listOf = (actor: Pick<Actor, 'model'>) => (id: string): ClipEntry | undefined => clipsOf(actor.model).find((c) => c.id === id);
/** What a figure does when nobody chose: the caster holds a hand out, the target just stands. */
export const idleOf = (model: string, end: End): string => (model === ANIMAL ? 'plain:animal-idle' : end === 'caster' ? 'plain:hold' : 'plain:stand');
/** A movement that fits the row Body and goes round: one can stand in it. */
export const isStance = (c: ClipEntry): boolean => c.loops && (c.row ?? 'body') === 'body';
