// The same phrases and field order as Glimmer's glimmer-doc.
import type { Moment, Step } from '../types.ts';
import type { GearType } from './gear.ts';
import WORDS from '../data/moments.json' with { type: 'json' };
import { isObject } from './values.ts';

export { WORDS };
export const listOfWords = (word?: string | string[]): string[] => word === undefined ? [] : typeof word === 'string' ? [word] : word;
export const shortWords = (words: string[]) => words.length === 1 ? words[0] : words.length ? words : undefined;
export const takesDamage = (m: Moment) => listOfWords(m.when).some((w) => w === 'hit' || w === 'strike');
/** A blocked hit and a parry came later than the other moments, with a newer Kiln. */
export const answersGuard = (steps: readonly Step[]): boolean => steps.some(({ off, moment }) => !off &&
  [...listOfWords(moment?.when), ...listOfWords(moment?.until)].some((w) => w === 'blocked' || w === 'parry'));
export const customWord = (s: string) => s.length <= 200 && /^[a-z0-9_.-]+:[a-z0-9_.-]+$/i.test(s);
export function phrase(kind: GearType, word: string): string {
  const byItem = WORDS.byItem as Record<string, Record<string, string>>;
  const when = WORDS.when as Record<string, string>, states = WORDS.states as Record<string, string[]>;
  if (byItem[kind] && Object.hasOwn(byItem[kind], word)) return byItem[kind][word];
  if (Object.hasOwn(when, word)) return when[word];
  const column = word.startsWith('not ') ? 3 : word.endsWith('-start') ? 1 : word.endsWith('-end') ? 2 : 0;
  const base = column === 3 ? word.slice(4) : word.replace(/-(start|end)$/, '');
  const n = base.split('<')[1], text = states[base.replace(/<\d+$/, '<30')]?.[column];
  if (text) return text.replace('30%', n + '%');
  const title = (base.split(':')[1] ?? 'your condition').replace(/[-_]/g, ' ');
  return title + ['', ' begins', ' ends', ' is off'][column];
}
export function momentLabel(kind: GearType, m?: Moment): string {
  if (m?.when) return 'When ' + listOfWords(m.when).map((word) => phrase(kind, word)).join(' or ');
  if (m?.while) return 'While ' + listOfWords(m.while).map((word) => phrase(kind, word)).join(' and ');
  return 'All the time';
}

/** Explain combinations that cannot happen without losing the author's work in progress. */
export function momentWarning(kind: GearType, m: Moment): string | undefined {
  const states = listOfWords(m.while), has = (s: string) => states.includes(s);
  const open = kind === 'glider' && has('worn');
  if (has('not worn')) return `This item has to be shown. Choose When ${phrase(kind, 'unequip')} instead.`;
  if (open && has('not gliding')) return 'The wing can’t be open with your feet on the ground. Remove one of these conditions.';
  for (const word of states) {
    if (!word.startsWith('not ')) continue;
    const other = word.slice(4);
    if (has(other)) return `You can’t have both “${phrase(kind, word)}” and “${phrase(kind, other)}”. Remove one.`;
    const [what, low] = other.split('<');
    if (low && states.some((s) => s.startsWith(what + '<') && Number(s.split('<')[1]) <= Number(low)))
      return `These limits leave no room for ${what}. Raise the upper limit.`;
  }
  for (const event of listOfWords(m.when)) {
    if ((event === 'land' && (open || has('gliding') || has('airborne') || has('falling'))) ||
        (event === 'unequip' && has('worn')) || (event === 'gliding-end' && open) ||
        (event.endsWith('-end') && has(event.slice(0, -4))) || (event.endsWith('-start') && has('not ' + event.slice(0, -6))))
      return `This can’t play when ${phrase(kind, event)}. Change or clear Only while.`;
  }
}

const state = (s: string) => Object.hasOwn(WORDS.states, s) || /^(health|stamina|mana)<[1-9]\d?$/.test(s) || customWord(s);
function event(s: string): boolean {
  if (Object.hasOwn(WORDS.when, s) || customWord(s)) return true;
  const base = s.replace(/-(start|end)$/, '');
  return base !== s && base !== 'worn' && state(base);
}
const fields = ['while', 'when', 'for', 'until', 'cooldown', 'min', 'damage'] as const;
export function readMoment(value: unknown): Moment | string {
  if (!isObject(value) || Object.keys(value).some((k) => !fields.some((f) => f === k))) return 'Choose when this step should play.';
  const out: Moment = {};
  for (const key of fields) {
    const v = value[key];
    if (v === undefined) continue;
    if (key === 'for' || key === 'cooldown' || key === 'min') {
      if (v === null) continue;
      if (typeof v !== 'number' || !Number.isInteger(v) || v < 0 || v > 2147483647) return 'Use whole numbers from 0 through 2147483647 for times and damage.';
      if (key === 'for' && (v < 100 || v > 600000)) return 'Choose a time from 100 to 600000 milliseconds.';
      out[key] = v;
    } else {
      const words = Array.isArray(v) ? v : [v];
      if (!words.length || !words.every((s) => typeof s === 'string')) return 'Choose at least one word.';
      for (const word of words) {
        if (key === 'while') {
          if (!state(word.replace(/^not /, ''))) return 'Choose a state like gliding or a threshold from 1 to 99%.';
        } else if (key === 'damage') {
          if (!Object.hasOwn(WORDS.damage, word)) return 'Choose a damage type like fire, ice or cut.';
        } else if (!event(word)) return 'Choose a moment like hit, equip or gliding-start.';
      }
      out[key] = shortWords(words);
    }
  }
  if (!out.when && (out.for !== undefined || out.until || out.cooldown !== undefined)) return 'Choose when to start before setting a time or an end.';
  if (!takesDamage(out) && (out.min !== undefined || out.damage)) return 'Choose hit or strike to filter damage.';
  return out;
}

/** Only the key ignores order and repetition. The first row supplies the spelling in the file. */
export function momentKey(step: Step): string {
  const m = step.moment;
  if (!m) return '';
  return JSON.stringify(fields.map((k) => {
    const v = m[k];
    return typeof v === 'number' ? v : [...new Set(listOfWords(v))].sort();
  }));
}

/** Indices keep the original rows alongside their resolved blocks, layers and motions. */
export function momentGroups(steps: readonly Step[]): number[][] {
  const groups = new Map<string, number[]>();
  steps.forEach((s, i) => {
    const key = momentKey(s), rows = groups.get(key);
    if (rows) rows.push(i);
    else groups.set(key, [i]);
  });
  return [...groups.values()];
}
