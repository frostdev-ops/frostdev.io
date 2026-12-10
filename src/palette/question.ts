// Whether what someone typed in the palette reads as a question for Kiln AI rather than a name to look up. A question
// puts "Ask Kiln AI: …" first in the results; anything else keeps it last. Names, identifiers (Build.BlockAt, OnLoad())
// and short phrases ("first mod", "loot rules") stay searches.

const ASK = new Set(('how what why when where which who whom whose can could should would will is are am was were does do did '
  + "has have had may might must shall isn't aren't doesn't don't didn't can't cannot won't wouldn't shouldn't couldn't").split(' '));
// "explain …", "tell me …": asking, phrased as a request
const REQUEST = new Set('explain tell show help describe compare recommend suggest'.split(' '));
// "make a mod that …", "add a recipe to …": a task, which Kiln AI can walk through
const TASK = new Set('make create add write build change remove replace give spawn set get let stop prevent disable enable fix install run use migrate port convert'.split(' '));
const OPENERS = [/^i(?:'m| am| want| need| have| get| keep| can't| cannot| tried)\b/, /^is there\b/, /^are there\b/, /^any (?:way|idea)\b/,
  /^difference between\b/, /^what's\b/, /^how's\b/, /^why's\b/, /^where's\b/, /^my\b/];

/** Words of a query: letters, digits and apostrophes, lower case. */
const words = (q: string) => q.toLowerCase().replace(/[’‘]/g, "'").match(/[a-z0-9']+/g) ?? [];

/** An identifier or a path: something to look up by name, never a question. */
const IDENT = /^[\w$]+(?:[.:][\w$]+)+(?:\(.*\))?$|^[\w$]+\(.*\)$|^\/[\w\-./#]*$/;

export function isQuestion(raw: string): boolean {
  const q = raw.trim().replace(/\s+/g, ' ');
  if (q.length < 4 || IDENT.test(q)) return false;
  const w = words(q);
  if (!w.length) return false;
  if (/\?\s*$/.test(q)) return w.length >= 1 && q.replace(/\?+\s*$/, '').trim().length >= 3;
  const lower = q.toLowerCase().replace(/[’‘]/g, "'");
  const first = w[0] ?? '';
  if (ASK.has(first) && w.length >= 3) return true;
  if (REQUEST.has(first) && w.length >= 2 && !(first === 'help' && w.length < 3)) return true;
  if (OPENERS.some((re) => re.test(lower)) && w.length >= 3) return true;
  if (TASK.has(first) && w.length >= 4) return true;
  // a sentence: long enough that no page or member is called that
  return w.length >= 7;
}
