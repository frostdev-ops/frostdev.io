// Words in, words out: the library's text for a play, as its Words.cs and Catalog.cs read it and its gallery writes it.
// What comes one after the other (">") becomes times, so that every step of the project has a time of its own.
import type { Library, On, Project, Step } from '../types.ts';
import { isPart } from './gear.ts';
import type { Problem } from './block.ts';
import { effectNamed, isLine, METRES, sequenceNamed, tintOf, tintWord } from './library.ts';
import { addStep, effectOf, newProject, ownOf, type StepChange } from './project.ts';
import { num, same } from './values.ts';

/** A step as somebody wrote it: only what was said. */
export interface Said {
  name: string;
  on?: On;
  tint?: string;
  /** the color a sequence gave it; it holds until a tint is asked for */
  own?: string;
  size?: number;
  speed?: number;
  brightness?: number;
  count?: number;
  up?: number;
  ahead?: number;
  side?: number;
  yaw?: number;
  pitch?: number;
  spin?: number;
  at?: number;
  for?: number;
  in?: number;
  out?: number;
  along?: number;
  fly?: number;
  arc?: number;
}
type Numbered = Exclude<keyof Said, 'name' | 'tint' | 'own' | 'on'>;

const ANY = -Infinity;
/** word -> [the least it can be, what it wants] */
const NUMBERS: Record<Numbered, [number, string]> = {
  size: [0, 'a number, 1 is natural'],
  speed: [0, 'a number, 0.5 takes twice as long'],
  brightness: [0, 'a number, 1 is as it was made'],
  count: [0, 'a number, 1 is as it was made'],
  at: [0, 'milliseconds'],
  for: [0, 'milliseconds'],
  in: [0, 'milliseconds'],
  out: [0, 'milliseconds'],
  up: [ANY, 'metres'],
  ahead: [ANY, 'metres'],
  side: [ANY, 'metres to the right'],
  yaw: [ANY, 'degrees to the right'],
  pitch: [ANY, 'degrees up'],
  spin: [ANY, 'degrees a second'],
  along: [0, 'from 0, the start, to 1, the end'],
  fly: [0.01, 'metres a second'],
  arc: [ANY, 'metres'],
};
/** what people write first, and what it is called here */
const MEANT = new Map(Object.entries({
  color: 'tint', colour: 'tint', scale: 'size', thickness: 'size', amount: 'count', number: 'count', sprites: 'count', delay: 'at', start: 'at',
  wait: 'at', length: 'for', duration: 'for', lifetime: 'for', time: 'for', seconds: 'for', light: 'brightness', bright: 'brightness',
  glow: 'brightness', turn: 'yaw', rotate: 'yaw', rotation: 'yaw', roll: 'spin', height: 'up', y: 'up', forward: 'ahead', front: 'ahead',
  z: 'ahead', right: 'side', left: 'side', x: 'side', fadein: 'in', fadeout: 'out', fade: 'out', velocity: 'fly',
}));
const MOST_TEXT = 20000;
const MOST_STEPS = 64;

const warn = (problems: Problem[], message: string, level: Problem['level'] = 'warn'): void => {
  if (problems.length < 100) problems.push({ level, message });
};
const short = (text: string): string => (text.length > 60 ? text.slice(0, 60) + '...' : text);

function readStep(library: Library, line: string, problems: Problem[]): Said | null {
  const [first, ...words] = line.trim().split(/\s+/);
  if (!first) return null;
  if (first.includes('=')) {
    warn(problems, `"${short(line.trim())}" has no name. Write the effect first, then what is different: "hit-star size=0.8".`);
    return null;
  }
  const said: Said = { name: first.startsWith(`${library.id}:`) ? first.slice(library.id.length + 1) : first };
  for (const part of words) {
    const cut = part.indexOf('=');
    const word = (cut < 0 ? part : part.slice(0, cut)).toLowerCase();
    const value = cut < 0 ? '' : part.slice(cut + 1);
    const wrong = (why: string) => warn(problems, `"${short(`${said.name} ${part}`)}": ${why}`);
    if (word === 'on') {
      if (isPart(value)) said.on = value;
      else if (value === 'wing') {
        wrong('use on=back to put the effect under the glider.');
        return null;
      } else wrong('choose a part such as on=weapon or on=head.');
    } else if (word === 'tint') {
      const tint = tintOf(library, value);
      if (tint) said.tint = tint;
      else wrong(`there is no color "${short(value)}". Write one like #40a0ff, or a name such as frost, holy or shadow.`);
    } else if (Object.hasOwn(NUMBERS, word)) {
      const [least, wants] = NUMBERS[word as Numbered];
      const n = /^[+-]?(\d+(\.\d*)?|\.\d+)(e[+-]?\d+)?$/i.test(value) ? Number(value) : NaN;
      if (!Number.isFinite(n)) wrong(`${word} has to be ${wants}.`);
      else if (n < least) wrong(`${word} has to be ${wants}, not below ${least}.`);
      else {
        if (['size', 'speed', 'brightness', 'count'].includes(word) && n > 16) wrong(`${word} goes up to 16.`);
        said[word as Numbered] = word === 'along' ? Math.min(n, 1) : n;
      }
    } else if (word === 'slot' || word === 'radius') wrong(`this page cannot show "${word}", so it is left out.`);
    else if (word === 'motion') wrong('a line of text cannot bring its keyframes along, so it is left out. Open the project file instead.');
    else if (MEANT.has(word)) wrong(`there is no "${word}". Write ${MEANT.get(word)}= instead.`);
    else wrong(`there is no "${short(word)}". There are on, tint, ${Object.keys(NUMBERS).join(', ')}.`);
  }
  return said;
}

/** Groups that come one after the other (">"), each with effects side by side (";"). */
function readGroups(library: Library, text: string, problems: Problem[]): Said[][] {
  const groups: Said[][] = [];
  for (const part of text.split('>')) {
    const before = problems.length;
    const steps = part.split(/[;\n]/).map((line) => readStep(library, line, problems)).filter((s) => s !== null);
    if (steps.length) groups.push(steps);
    else if (problems.length === before) warn(problems, text.trim() ? 'There is nothing on one side of a ">".' : 'No effect is named.');
  }
  return groups;
}

const times = (a?: number, b?: number): number | undefined => (a === undefined ? b : b === undefined ? a : a * b);
const plus = (a?: number, b?: number): number | undefined => (a === undefined ? b : b === undefined ? a : a + b);
const defined = (s: Said): Said => Object.fromEntries(Object.entries(s).filter(([, v]) => v !== undefined)) as unknown as Said;

/** A step inside something played with "outer" (FxStep.In). */
function inside(step: Said, outer: Said): Said {
  const speed = outer.speed || 1;
  // offsets grow with the whole play's size
  const scaled = (v?: number) => (v === undefined ? undefined : v * (outer.size ?? 1));
  return defined({
    name: step.name,
    on: step.on ?? outer.on,
    own: step.own,
    tint: step.tint ?? outer.tint,
    size: times(step.size, outer.size),
    speed: times(step.speed, outer.speed),
    brightness: times(step.brightness, outer.brightness),
    count: times(step.count, outer.count),
    up: plus(scaled(step.up), outer.up),
    ahead: plus(scaled(step.ahead), outer.ahead),
    side: plus(scaled(step.side), outer.side),
    yaw: plus(step.yaw, outer.yaw),
    pitch: plus(step.pitch, outer.pitch),
    spin: plus(step.spin, outer.spin),
    at: step.at === undefined && outer.at === undefined ? undefined : (outer.at ?? 0) + (step.at ?? 0) / speed,
    for: step.for === undefined ? outer.for : step.for / speed,
    in: step.in ?? outer.in,
    out: step.out ?? outer.out,
    along: step.along ?? outer.along,
    fly: step.fly ?? outer.fly,
    arc: step.arc ?? outer.arc,
  });
}

/** Milliseconds a part lasts, on the clock of a play at speed 1; Infinity for what runs until it is stopped. */
function lasts(library: Library, step: Said, clock = 1): number {
  if (step.fly !== undefined) return (METRES / step.fly) * 1000 * clock;
  if (step.for !== undefined) return step.for;
  const info = effectNamed(library, step.name);
  if (!info) return 0;
  return info.seconds === 0 ? Infinity : (info.seconds * 1000) / Math.max(step.speed ?? 1, 0.05);
}

const crosses = (library: Library, s: Said): boolean => {
  if (s.on) return false;
  const info = effectNamed(library, s.name);
  return s.fly !== undefined || (info !== undefined && isLine(info.where));
};

/** The steps of a text, each with its own time. "known": names that are no effect of the library but can stand in the text. "added": it is what
    Fx.Add was given, where the words of a line are that line's alone, also when it is the only one. */
export function readSteps(library: Library, text: string, problems: Problem[], known: (name: string) => boolean = () => false, added = false, depth = 0): Said[] {
  if (text.length > MOST_TEXT) {
    warn(problems, 'The text is too long.', 'error');
    return [];
  }
  const groups = readGroups(library, text, problems);
  if (!groups.length) return [];
  // the words of the only effect before the first ">" hold for the whole text; its times are its own when something comes after it
  let play: Said = { name: '' };
  if (groups[0].length === 1 && !(added && groups.length === 1)) {
    const { name, at, for: lifetime, in: fadeIn, out, along, fly, arc, on, ...look } = groups[0][0];
    const timing = { at, for: lifetime, in: fadeIn, out };
    const alone = groups.length === 1;
    play = defined({ ...look, ...(alone ? timing : {}), name: '' });
    groups[0] = [defined({ name, along, fly, arc, on, ...(alone ? {} : timing) })];
  }

  const expanded = groups.map((group) =>
    group.flatMap((step) => {
      const whole = sequenceNamed(library, step.name);
      if (whole && depth < 4) {
        const parts = readSteps(library, whole.steps.join('; '), problems, known, false, depth + 1);
        // in a sequence with a name, a part's tint is only its default color
        return parts.map(({ tint, ...p }) => inside(tint ? { ...p, own: tint } : p, step));
      }
      if (effectNamed(library, step.name) || known(step.name)) return [step];
      warn(problems, `There is no effect "${short(step.name)}".${closeTo(library, step.name)}`, 'error');
      return [];
    }),
  );

  const flat: Said[] = [];
  let start = 0;
  let arrived = false;
  for (const [g, group] of expanded.entries()) {
    let end = start;
    for (const step of group) {
      const s = { ...step };
      if (start || s.at !== undefined) s.at = start + (s.at ?? 0);
      if (s.on && (s.along !== undefined || s.fly !== undefined || s.arc)) {
        warn(problems, `"${s.name}" stays on the item, so its flight and place on the way are left out.`);
        delete s.along;
        delete s.fly;
        delete s.arc;
      }
      if (!s.on && arrived && s.along === undefined && !crosses(library, s)) s.along = 1;
      let long = lasts(library, s, play.speed ?? 1);
      if (long === Infinity && g < expanded.length - 1) {
        warn(problems, `"${s.name}" runs until it is stopped, so nothing can come after it. It gets 2 seconds here (for=2000).`);
        s.for = long = 2000;
      }
      end = Math.max(end, (s.at ?? 0) + long);
      flat.push(s);
    }
    arrived ||= group.some((s) => crosses(library, s));
    start = end;
  }

  const { for: cut, ...outer } = play;
  let steps = flat.map((s) => inside(s, outer));
  if (cut !== undefined) {
    // "for" on the whole play: everything is over then
    const until = (outer.at ?? 0) + cut;
    steps = steps.filter((s) => (s.at ?? 0) < until || (warn(problems, `"${s.name}" would start after the whole play is over, so it is left out.`), false));
    for (const s of steps) if ((s.at ?? 0) + lasts(library, { ...s, fly: undefined }) > until) s.for = until - (s.at ?? 0);
  }
  if (steps.length > MOST_STEPS && depth === 0) {
    warn(problems, `${steps.length} effects in one play: the library plays ${MOST_STEPS} at most, so the rest is left out.`);
    steps = steps.slice(0, MOST_STEPS);
  }
  return steps;
}

function closeTo(library: Library, name: string): string {
  const parts = name.toLowerCase().split(/[-:]/);
  const shared = (n: string) => n.split('-').filter((p) => parts.includes(p)).length;
  const close = [...library.effects, ...library.sequences].map((e) => e.name).filter(shared).sort((a, b) => shared(b) - shared(a)).slice(0, 5);
  return close.length ? ` Close to it: ${close.join(', ')}.` : '';
}

/** What a step of the project takes from a step somebody wrote. */
export function changeOf(said: Said): StepChange {
  const { name: _, tint, own, ...rest } = said;
  // a height that is said is from the feet, also 0. In a step, 0 stands for none.
  return { ...rest, ...(said.up === 0 && !said.on ? { up: 0.01 } : {}), ...(tint || own ? { tint: tint ?? own } : {}) };
}

/** A C# string literal's text. */
const literals = (code: string): string[] => [...code.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1].replace(/\\(.)/g, '$1'));

/** Takes the play's text out of what somebody pasted: the text itself, lines of C#, the contract call or the /fx command. */
export function playText(input: string): { text: string; name: string | null; added?: boolean } {
  const trimmed = input.trim();
  if (/\bFx\s*\.\s*Add\s*\(/.test(trimmed)) {
    const [name, ...steps] = literals(trimmed.slice(trimmed.search(/\bFx\s*\.\s*Add\s*\(/)).split(/\)\s*;/)[0]);
    return { text: steps.join('; '), name: name?.split(':').pop() ?? null, added: true };
  }
  const call = /\b(?:Fx\s*\.\s*(?:Play|PlayOn|Line|Fly)\s*\(|TryCall\s*\()/.exec(trimmed);
  if (call) {
    const [first] = literals(trimmed.slice(call.index));
    const then = [...trimmed.matchAll(/\.\s*Then\s*\(\s*(?:\w+\s*=>\s*Fx\s*\.\s*\w+\s*\(\s*)?"([^"\\]*)"/g)].map((m) => m[1]);
    return { text: [first ?? '', ...then].join(' > '), name: null };
  }
  if (/^\/fx\s/i.test(trimmed)) return { text: trimmed.replace(/^\/fx\s+(play\s+)?/i, '').replace(/\s+(on\s+me|line)(?=\s|$)/gi, ''), name: null };
  return { text: trimmed.replace(/^["']+|["',;]+$/g, ''), name: null };
}

/** A new project from a line of text, the name of a sequence or lines of C#. */
export function fromText(library: Library, input: string): { project: Project; problems: Problem[] } {
  const problems: Problem[] = [];
  const { text, name, added } = playText(input.slice(0, MOST_TEXT + 1));
  // a sequence or the text of an Fx.Add gives the project its name
  let project = newProject(name ?? (sequenceNamed(library, text) ? `My ${text.replaceAll('-', ' ')}` : undefined));
  for (const said of readSteps(library, text, problems, undefined, added)) project = addStep(project, said.name, changeOf(said)).project;
  return { project, problems };
}

/** Adds the effects of a text to a project, "at" milliseconds later. */
export function addText(library: Library, project: Project, input: string, at = 0): { project: Project; ids: string[]; problems: Problem[] } {
  const problems: Problem[] = [];
  const ids: string[] = [];
  const play = playText(input);
  for (const said of readSteps(library, play.text, problems, (name) => ownOf(project, name) !== undefined, play.added)) {
    const change = changeOf(said);
    const added = addStep(project, said.name, at ? { ...change, at: (change.at ?? 0) + at } : change);
    project = added.project;
    ids.push(added.id);
  }
  return { project, ids, problems };
}

// ---- words out -----------------------------------------------------------------------------------------------------------

/** The library's effect that a step can be written as: its own name, or the one it was opened from and never changed. */
export function libraryName(library: Library, project: Project, use: string): string | null {
  if (!ownOf(project, use)) return effectNamed(library, use) ? use : null;
  const used = effectOf(project, library, use)!;
  const from = used.from === null ? undefined : effectNamed(library, used.from);
  return from && !used.off.length && !used.keys.some(Boolean) && used.where === from.where && used.fire === from.fire && same(used.block, from.block) ? from.name : null;
}

/** The words that differ from the effect as it was made, in the gallery's order. */
export function stepWords(library: Library, name: string, step: Step): string {
  const out = [name];
  if (step.on) out.push(`on=${step.on}`);
  if (step.tint) out.push(`tint=${tintWord(library, step.tint)}`);
  for (const k of ['size', 'speed', 'brightness', 'count'] as const) if (num(step[k]) !== '1') out.push(`${k}=${num(step[k])}`);
  for (const k of ['up', 'ahead', 'side'] as const) if (num(step[k]) !== '0') out.push(`${k}=${num(step[k])}`);
  if (step.along !== null) out.push(`along=${num(step.along)}`);
  if (step.at) out.push(`at=${Math.round(step.at)}`);
  if (step.for !== null) out.push(`for=${Math.round(step.for)}`);
  for (const k of ['yaw', 'pitch', 'spin'] as const) if (num(step[k]) !== '0') out.push(`${k}=${num(step[k])}`);
  for (const k of ['in', 'out'] as const) if (step[k]) out.push(`${k}=${Math.round(step[k])}`);
  if (step.fly !== null) out.push(`fly=${num(step.fly)}`);
  if (step.arc) out.push(`arc=${num(step.arc)}`);
  return out.join(' ');
}

export interface Play {
  /** the steps the words are of, with the library's names */
  steps: Step[];
  /** one line of words for each */
  lines: string[];
  problems: Problem[];
}

/** The project as words: what is switched on and can be named to the library. */
export function toLines(library: Library, project: Project): Play {
  const problems: Problem[] = [];
  const steps: Step[] = [];
  for (const step of project.steps) {
    if (step.off) continue;
    const name = libraryName(library, project, step.use);
    if (name) steps.push({ ...step, use: name });
    else problems.push({ level: 'warn', step: step.id, message: `The library does not have "${step.use}", so these words leave it out. Export "on its own" to keep it.` });
  }
  // a line has no place on the way, and where nothing goes from one end to the other, all stand at the start anyway. A bolt has to say it, or it flies
  const line = steps.length > 1 && steps.some((s) => s.fly !== null || isLine(effectNamed(library, s.use)!.where));
  const tidy = steps.map((s) => {
    const { where } = effectNamed(library, s.use)!;
    return s.along !== null && (isLine(where) || (s.along <= 0 && !line && (where !== 'bolt' || s.fly !== null))) ? { ...s, along: null } : s;
  });
  return { steps: tidy, lines: tidy.map((s) => stepWords(library, s.use, s)), problems };
}

export const toText = (library: Library, project: Project): string => toLines(library, project).lines.join('; ');
