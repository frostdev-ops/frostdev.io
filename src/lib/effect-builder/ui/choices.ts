// What the page decides for people, in one place.
//
// FIRST PART: words and numbers anybody can change. Change what stands between the quotes, or the number, and nothing else on the line.
// SECOND PART: small rules. Each says in one sentence what it decides.
import type { Library, LibraryEffect, LibrarySequence, Project, Step } from '../types.ts';
import { effectNamed } from '../model/library.ts';
import type { StepChange, Used } from '../model/project.ts';
import { elementTint } from './signs.ts';

// ---- first part: words and numbers --------------------------------------------------------------------------------------------------

/**
 * What the page shows somebody who comes for the first time.
 * shelf: what is open on the left. 'ready' are the ready sequences, 'all' all effects, 'own' one's own.
 * sequence: the ready sequence that plays on the stage. Any name from the list under "Ready" on the page.
 */
export const FIRST = { shelf: 'ready', sequence: 'portal-open' } as const;

/** How fast a new bolt flies, in meters a second. It shows nothing while it stands still. */
export const NEW_BOLT = 18;

// ---- second part: rules -------------------------------------------------------------------------------------------------------------

/** What an effect is called on the page: its real name, the one a modder types. */
export const nameOf = (name: string): string => name;

/** Where a press on "+" puts an effect, in milliseconds: at the time marker while paused, after the chosen effect while playing. */
export function placeForNew(at: { playing: boolean; time: number; chosen: { step: Step; ends: number } | null; project: Project }): number {
  if (!at.project.steps.length) return 0;
  if (!at.playing) return Math.round(at.time * 1000);
  if (!at.chosen) return 0;
  // nothing can come after what never ends, so it starts together with it
  return Math.round(at.chosen.ends === Infinity ? at.chosen.step.at : at.chosen.ends * 1000);
}

/** The color an effect has on the shelf, and comes in when it is used: that of its element. Without one, most of them are white. */
export const shelfTint = (library: Library, effect: LibraryEffect): string | null => elementTint(library.tints, effect);
/** What a new row starts with, beyond the usual. */
export function newRow(library: Library, used: Pick<Used, 'where' | 'from'> | undefined): StepChange {
  const effect = used?.from ? effectNamed(library, used.from) : undefined, tint = effect ? shelfTint(library, effect) : null;
  return { ...(used?.where === 'bolt' ? { fly: NEW_BOLT } : {}), ...(tint ? { tint } : {}) };
}

const words = (text: string): string[] => text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
/** Search knows the name with or without its dash, what it is about, its kind and every tag. */
export function finds(entry: LibraryEffect | LibrarySequence, query: string): boolean {
  const wanted = words(query);
  if (!wanted.length) return true;
  const more = 'where' in entry ? [entry.where, ...entry.tags, ...entry.tags.flatMap((t) => (t === 'holy' ? ['light'] : t === 'thunder' ? ['lightning'] : []))] : entry.steps.map((s) => s.split(' ')[0]);
  const text = words([entry.name, entry.about, ...more].join(' '));
  return wanted.every((w) => text.some((t) => t.startsWith(w)) || (w.length > 3 && entry.about.toLowerCase().includes(w)));
}
/** What is named like the question comes first. */
export function closeness(name: string, query: string): number {
  const q = words(query).join('-');
  return !q ? 0 : name === q ? 0 : name.startsWith(q) ? 1 : name.includes(q) ? 2 : 3;
}
