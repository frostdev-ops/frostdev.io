// The elements as signs. The library's tags share a few of them; search and tooltips still know every tag.
import type { LibraryEffect, Where } from '../types.ts';

export interface Sign {
  id: string;
  name: string;
  /** the color its effects are shown in on the shelf */
  color: string;
  tags: readonly string[];
  path: string;
}
export const SIGNS: readonly Sign[] = [
  { id: 'fire', name: 'Fire', color: '#ff7a2e', tags: ['fire'], path: 'M12 3c1 4 5.5 6 5.5 11a5.5 5.5 0 0 1-11 0c0-2 1-3.5 2-4.5.3 1.5 1 2.3 2 2.5C10 9 10.5 5.5 12 3Z' },
  { id: 'frost', name: 'Frost', color: '#8fd9ff', tags: ['frost'], path: 'M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5' },
  { id: 'lightning', name: 'Lightning', color: '#8ab8ff', tags: ['lightning', 'thunder'], path: 'M13.5 3 6 13.5h5L10 21l8-11h-5.5z' },
  { id: 'water', name: 'Water', color: '#4fb0ff', tags: ['water'], path: 'M12 3.5c3.5 4.5 5.5 7.3 5.5 10.5a5.5 5.5 0 0 1-11 0c0-3.2 2-6 5.5-10.5ZM9.5 14.5a2.5 2.5 0 0 0 2 2.3' },
  { id: 'light', name: 'Light', color: '#ffd27a', tags: ['light', 'holy'], path: 'M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7ZM12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4' },
  { id: 'nature', name: 'Nature', color: '#7fe08a', tags: ['nature', 'life'], path: 'M5 19C4 10 9 4.5 19.5 4.5 20 14 15 19.5 7.5 17.5M5 20.5c1-4 4-7.5 8.5-9.5' },
  { id: 'poison', name: 'Poison', color: '#a9e34b', tags: ['poison'], path: 'M12 3.5a7 7 0 0 0-4.5 12.3V19h9v-3.2A7 7 0 0 0 12 3.5ZM9.3 10.5h.2M14.5 10.5h.2M10.5 19v-2M13.5 19v-2' },
  { id: 'blood', name: 'Blood', color: '#f2476a', tags: ['blood'], path: 'M9.5 4.5c2.5 3.5 4 5.6 4 8a4 4 0 0 1-8 0c0-2.4 1.5-4.5 4-8ZM17 12.5c1.5 2 2.3 3.3 2.3 4.7a2.3 2.3 0 0 1-4.6 0c0-1.4.8-2.7 2.3-4.7Z' },
  { id: 'earth', name: 'Earth', color: '#cda56e', tags: ['earth'], path: 'M2.5 19.5 9 7.5l4 7 2.5-4 6 9zM7.3 10.7l1.7 1.3 1.7-1.3' },
  { id: 'wind', name: 'Wind', color: '#cdeee6', tags: ['wind'], path: 'M3 9.5h11a2.7 2.7 0 1 0-2.5-3.7M3 13.5h15.5a2.7 2.7 0 1 1-2.5 3.7M3 17.5h7.5' },
  { id: 'arcane', name: 'Arcane', color: '#a58bff', tags: ['arcane', 'force'], path: 'M12 3.5l2.2 5.9 6.3.3-4.9 3.9 1.7 6.1-5.3-3.5-5.3 3.5 1.7-6.1-4.9-3.9 6.3-.3z' },
  { id: 'shadow', name: 'Shadow', color: '#9a5cff', tags: ['shadow'], path: 'M18.5 15A7.5 7.5 0 0 1 9 5.5a7.5 7.5 0 1 0 9.5 9.5Z' },
  { id: 'metal', name: 'Metal', color: '#cfd9ea', tags: ['metal'], path: 'M19.5 4.5 10 14M19.5 4.5H16L8.5 12M19.5 4.5V8L12 15.5M6.5 11.5l6 6M9 15l-4.5 4.5' },
  { id: 'smoke', name: 'Smoke', color: '#a8a19a', tags: ['smoke'], path: 'M8 20a3.5 3.5 0 0 1-.5-7 4.5 4.5 0 0 1 8.7-1.5A3.8 3.8 0 0 1 16.5 19q-1.5 1.5-3.5 0-2 2-5 1ZM12 7.5c-2-2 1-3 0-4.5M15.5 7.5c-1-1.3.7-2 0-3.5' },
];

export const signTip = (sign: Sign): string => (sign.tags.length > 1 ? `${sign.name}: ${sign.tags.join(', ')}` : sign.name);
export const hasSign = (effect: LibraryEffect, sign: Sign): boolean => effect.tags.some((t) => sign.tags.includes(t));
/** The library's color for the element of an effect. None for what burns: it has the colors of real fire while it has no tint. */
export function elementTint(tints: Record<string, string>, effect: Pick<LibraryEffect, 'fire' | 'tags'>): string | null {
  const sign = effect.fire ? undefined : SIGNS.find((s) => s.tags.includes(effect.tags[0]));
  return sign ? (tints[sign.id === 'light' ? 'holy' : sign.id] ?? sign.color) : null;
}

export const KINDS: readonly { id: Where; about: string }[] = [
  { id: 'aura', about: 'Round a body' },
  { id: 'hit', about: 'Where something hits' },
  { id: 'blast', about: 'Bursts out of the ground' },
  { id: 'ground', about: 'Lies on the ground' },
  { id: 'wave', about: 'Runs outward over the ground' },
  { id: 'bolt', about: 'Flies to a target' },
  { id: 'beam', about: 'A line between two places' },
  { id: 'cast', about: 'In the hand that casts' },
  { id: 'cone', about: 'Breath or spray in one direction' },
  { id: 'cloud', about: 'Hangs over a place' },
  { id: 'column', about: 'Stands from the ground up' },
  { id: 'orb', about: 'Floats in the air' },
  { id: 'sky', about: 'Falls from above' },
  { id: 'hole', about: 'Pulls things in' },
];
