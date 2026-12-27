// What the two on the stage do, as the page works with it: which movement is picked, what the list has for whom, and every change of it. How the
// movements lie on the time line and hold together is model/moves.ts; the project itself is changed by state.ts.
import type { Actor, BodyRow, Move, Setup } from '../types.ts';
import { clipsOf, figureNamed, isStance, listOf, type ClipEntry, type MoveSet } from '../model/figures.ts';
import { behind, editMove, endOf, followersOf, marksOf, movement, putCopies, putMove, putSet, shiftMove, spansOf, takeMove, withModel, type List, type Span } from '../model/moves.ts';
import { actorOf, ENDS, isElsewhere, MOST_MOVES, PERSON, stageOf, withActor, withStage, type End } from '../model/staging.ts';
import { clamp, round } from '../model/values.ts';
import type { Studio } from './state.ts';

/** Something out of the list of movements. */
export type Put = { kind: 'move'; clip: ClipEntry } | { kind: 'set'; set: MoveSet } | { kind: 'stance'; clip: ClipEntry | null };
export type Which = 'all' | 'sets' | 'stances' | 'ones';
export interface ListOpen {
  end: End;
  which: Which;
  /** the movement whose place the next one takes */
  instead: string | null;
}
export type Line = { title: string } | { put: Put };
export type Grip = 'whole' | 'left' | 'right' | 'in' | 'out';

export const ENDS_NAMED: Record<End, { name: string; the: string; who: string; color: string }> = {
  caster: { name: 'Caster', the: 'The caster', who: 'Who casts', color: '#e8b04a' },
  target: { name: 'Target', the: 'The target', who: 'Who is hit', color: '#e2707f' },
};
export const ROWS_NAMED: Record<BodyRow, { name: string; about: string }> = {
  body: { name: 'Body', about: 'The whole body' },
  upper: { name: 'Upper body', about: 'From the hips up. The legs go on with what is below' },
  over: { name: 'On top', about: 'Added to whatever is below, as the game’s casts and hits are' },
};
/** Meters from which a movement counts as going somewhere. */
const GOES = 0.1;
/** One line for what only the desktop has. */
export const FROM_GAME = 'This one comes from your game. Glimmer for desktop shows it.';
export const FROM_FILE = 'This one is a model of your own. Glimmer for desktop shows it.';
export const elsewhereText = (id: string): string => (/^(my|file):/.test(id) ? FROM_FILE : FROM_GAME);

export const nameOfPut = (put: Put): string => (put.kind === 'set' ? put.set.name : put.clip?.name ?? 'Stands');
/** Seconds, and meters for one that goes somewhere. */
export function noteOf(put: Put, scale: number): string {
  if (put.kind === 'stance') return '';
  if (put.kind === 'set') return `${put.set.parts.reduce((sum, p) => sum + (p.holds ? Math.max(p.clip.seconds, 1) : p.clip.seconds), 0).toFixed(1)} s`;
  const { seconds, loops, ahead = 0 } = put.clip, far = loops ? 0 : ahead * scale;
  return `${seconds.toFixed(1)} s${far >= GOES ? `, ${far.toFixed(1)} m` : ''}`;
}
/** Casting comes first for whoever casts, and being hit for whoever is hit; of these what is done once before what goes on and on. */
function likely(end: End, c: ClipEntry): number {
  const name = c.name.toLowerCase(), words = [...name.split(/[^a-z0-9]+/), ...c.words], has = (...all: string[]): boolean => words.some((w) => all.includes(w));
  const k = end === 'caster' ? (/cast|spell/.test(name) ? 0 : has('cast', 'staff', 'wand', 'throw', 'throwing') ? 1 : 2) : has('hurt', 'hit', 'impact', 'stagger', 'knock', 'stun') ? 0 : has('die', 'death', 'dead') ? 1 : 2;
  return k * 2 + (k < 2 && c.loops ? 1 : 0);
}
/** What tells the names of a sequence's parts apart: "Cast start" and "Cast end" are "Start" and "End". */
function shortNames(names: readonly string[]): string[] {
  const words = names.map((n) => n.split(/\s+/)), differs = words[0].findIndex((w, i) => words.some((o) => o[i] !== w)), same = words.length < 2 ? 0 : differs < 0 ? words[0].length : differs;
  return words.map((w) => { const rest = w.slice(Math.min(same, w.length - 1)).join(' '); return rest.charAt(0).toUpperCase() + rest.slice(1); });
}

export class Acting {
  readonly #studio: Studio;
  /** the picked movement */
  pick: { end: End; id: string } | null = null;
  open: ListOpen | null = null;
  #copied: readonly Move[] = [];
  /** the last thing copied was a movement, not keyframes */
  copiedLast = false;
  #spans: Partial<Record<End, { actor: Actor; spans: Span[] }>> = {};

  constructor(studio: Studio) { this.#studio = studio; }

  // ---- who is there -----------------------------------------------------------------------------------------------------------
  get stage(): Setup { return stageOf(this.#studio.project); }
  actor(end: End): Actor | null { return this.stage[end]; }
  list(end: End): List { const a = this.actor(end); return listOf(a ?? { model: PERSON }); }
  spans(end: End): readonly Span[] {
    const actor = this.actor(end), had = this.#spans[end];
    if (!actor) return [];
    if (had?.actor === actor) return had.spans;
    const spans = spansOf(actor.moves ?? [], listOf(actor));
    this.#spans[end] = { actor, spans };
    return spans;
  }
  span(end: End, id: string): Span | undefined { return this.spans(end).find((s) => s.move.id === id); }
  /** Seconds until all movements are over. */
  get ends(): number { return Math.max(0, ...ENDS.flatMap((end) => this.spans(end).map((s) => s.until))) / 1000; }
  /** The rows of one of the two. What lies on top lies on something. */
  rows(end: End): BodyRow[] {
    const spans = this.spans(end), used = (['body', 'upper', 'over'] as const).filter((r) => spans.some((s) => s.row === r) || (r === 'body' && this.actor(end)?.stance !== undefined));
    return used.length && used[0] !== 'body' ? ['body', ...used] : used;
  }
  /** Seconds where bars and their marks are, for other things to hold on to. without: ids that are in the hand. */
  edges(end: End | null = null, without: ReadonlySet<string> = new Set()): number[] {
    return ENDS.flatMap((e) => this.spans(e).filter((s) => e !== end || !without.has(s.move.id)).flatMap((s) => [s.from, s.to].map((ms) => ms / 1000)));
  }

  /** What goes along when the end of a movement does. */
  followers(end: End, id: string): Set<string> { return followersOf(this.actor(end)?.moves ?? [], id, this.list(end)); }

  // ---- names --------------------------------------------------------------------------------------------------------------------
  /** Its whole name. One that the page does not know says so. */
  nameOf(end: End, move: Move): string { return this.list(end)(move.clip)?.name ?? (isElsewhere(move.clip) && move.clip.startsWith('clip:') ? 'From your game' : 'Not there any more'); }
  #mates(end: End, move: Move): Span[] { return move.set === null ? [] : this.spans(end).filter((s) => s.move.set === move.set); }
  /** The sequence a movement is of, and what it is there: "Channel ahead", "Hold". */
  partOf(end: End, move: Move): { set: string; part: string } | null {
    const mates = this.#mates(end, move), at = mates.findIndex((s) => s.move.id === move.id), sets = figureNamed(this.actor(end)?.model ?? '')?.sets ?? [];
    const set = sets.find((x) => x.parts.length === mates.length && x.parts.every((p, k) => p.clip.id === mates[k].move.clip));
    return set ? { set: set.name, part: set.parts[at].name } : null;
  }
  /** What stands on its bar: a part of a sequence is called what it is in it. */
  shortName(end: End, move: Move): string {
    const mates = this.#mates(end, move), at = mates.findIndex((s) => s.move.id === move.id);
    return this.partOf(end, move)?.part ?? (mates.length > 1 ? shortNames(mates.map((s) => this.nameOf(end, s.move)))[at] : this.nameOf(end, move));
  }
  stanceName(end: End): string {
    const stance = this.actor(end)?.stance;
    return stance === undefined ? 'Stands' : this.list(end)(stance)?.name ?? 'From your game';
  }

  // ---- changing it ------------------------------------------------------------------------------------------------------------
  /** Changes with the same key, one after the other, are one step back. */
  set(change: Partial<Setup>, key: string | null = null): void { this.#studio.change(withStage(this.#studio.project, change), key && `stage:${key}`); }
  change(end: End, edit: (actor: Actor) => Actor | null, key: string | null = null): void {
    if (end === 'caster') this.#studio.swing = false;
    const { project } = this.#studio, there = this.actor(end) ? project : withStage(project, { [end]: actorOf(PERSON) });
    this.#studio.change(withActor(there, end, edit), key && `${end}:${key}`);
  }
  /** Changes one movement; what takes over from it goes along when it gets longer or shorter. */
  edit(end: End, id: string, change: Partial<Move>, key: string): void { this.change(end, (a) => editMove(a, id, this.list(end), change), `${id}:${key}`); }
  choose(end: End, id: string): void {
    if (this.pick?.id === id && this.pick.end === end) return;
    this.pick = { end, id };
    this.#studio.letGo();
  }
  drop(): void {
    if (!this.pick) return;
    this.pick = null;
    this.#studio.touched();
  }
  /** After any change of the project: what is not there any more is not picked. */
  tidy(): void {
    if (this.pick && !this.span(this.pick.end, this.pick.id)) this.pick = null;
    if (this.open?.instead && !this.span(this.open.end, this.open.instead)) this.open = null;
  }
  /** Another figure. It goes on with the movements that it has too; what it can't do is taken out, and that is said. model null: nobody. */
  stand(end: End, model: string | null): void {
    const was = this.actor(end);
    if ((was?.model ?? null) === model) return;
    this.#studio.settle();
    if (model === null) this.set({ [end]: null });
    else {
      const fits = (id: string): boolean => clipsOf(model).some((c) => c.id === id), { actor, lost } = was ? withModel(was, model, fits) : { actor: actorOf(model), lost: 0 };
      this.set({ [end]: actor });
      if (lost) this.#studio.note({ text: `${figureNamed(model)?.name ?? 'This one'} doesn’t have ${lost === 1 ? 'one of the movements, so it was' : `${lost} of the movements, so they were`} taken out.`, action: this.#studio.back() });
    }
    this.#studio.settle();
  }

  // ---- out of the list --------------------------------------------------------------------------------------------------------
  /** What the list shows for these words. */
  lines(end: End, which: Which, query: string): Line[] {
    const model = this.actor(end)?.model ?? PERSON, words = query.toLowerCase().split(/\s+/).filter(Boolean), has = (...texts: string[]): boolean => { const all = texts.join(' ').toLowerCase(); return words.every((w) => all.includes(w)); };
    const out: Line[] = [], titled = (title: string, puts: Put[]): void => void (puts.length && out.push({ title }, ...puts.map((put) => ({ put })))), clips = clipsOf(model);
    if (which === 'all' || which === 'sets') {
      const sets = (figureNamed(model)?.sets ?? []).filter((s) => has(s.name, s.group, ...s.words));
      for (const group of new Set(sets.map((s) => s.group))) titled(group, sets.filter((s) => s.group === group).map((set) => ({ kind: 'set', set })));
    }
    if (which === 'all' || which === 'stances') titled('Stances', [...(words.length ? [] : [{ kind: 'stance', clip: null } as const]), ...clips.filter((c) => isStance(c) && c.words.includes('stance') && has(c.name, ...c.words)).map((clip) => ({ kind: 'stance', clip }) as const)]);
    if (which === 'all' || which === 'ones') titled('Movements', clips.filter((c) => has(c.name, ...c.words)).sort((a, b) => likely(end, a) - likely(end, b)).map((clip) => ({ kind: 'move', clip })));
    // one kind alone needs no title
    return which === 'all' ? out : out.filter((l) => 'put' in l);
  }
  /** What somebody does last, and when that ends: the next one goes in there. */
  last(end: End): { name: string; at: number } | null {
    const s = this.spans(end).reduce((a: Span | null, b) => (a && a.to >= b.to ? a : b), null);
    return s && { name: this.partOf(end, s.move)?.set ?? this.nameOf(end, s.move), at: s.to / 1000 };
  }
  /** Puts something on the time line. at: ms; null: after what is there, or at the marker when nothing is. Gives where it begins. */
  put(end: End, what: Put, at: number | null = null): number | null {
    const studio = this.#studio, now = this.actor(end), here = studio.preview || studio.clock.playing ? 0 : studio.clock.time * 1000, list = this.list(end);
    const to = Math.max(0, Math.round(at ?? (now && behind(now, list)) ?? here)), more = what.kind === 'set' ? what.set.parts.length : what.kind === 'move' ? 1 : 0;
    if (more && (now?.moves?.length ?? 0) + more > MOST_MOVES) return this.#full();
    studio.settle();
    let id = '';
    this.change(end, (a) => {
      if (what.kind === 'stance') {
        const { stance: _, ...rest } = a;
        return what.clip ? { ...a, stance: what.clip.id } : rest;
      }
      const put = what.kind === 'set' ? putSet(a, what.set, to) : putMove(a, what.clip.id, to);
      ({ id } = put);
      return put.actor;
    });
    studio.settle();
    if (id) this.choose(end, id);
    return id ? to : null;
  }
  #full(): null {
    this.#studio.note({ kind: 'warn', text: `Somebody has ${MOST_MOVES} movements at most.` });
    return null;
  }
  replace(end: End, id: string, clip: ClipEntry): void {
    this.#studio.settle();
    this.edit(end, id, { clip: clip.id, skip: 0 }, 'clip');
    this.#studio.settle();
  }
  /** Whoever shows something out of the list: this figure, doing only that. */
  showing(end: End, what: Put): Actor {
    const { moves: _, ...rest } = this.actor(end) ?? actorOf(PERSON), a: Actor = rest;
    if (what.kind === 'stance') { const { stance: __, ...none } = a; return what.clip ? { ...a, stance: what.clip.id } : none; }
    if (what.kind === 'set') return putSet(a, what.set, 0).actor;
    return { ...a, moves: [{ ...movement(what.clip.id, 0), row: what.clip.row ?? 'body' }] };
  }

  // ---- the picked one ---------------------------------------------------------------------------------------------------------
  remove(): boolean {
    if (!this.pick) return false;
    const { end, id } = this.pick;
    this.#studio.settle();
    this.change(end, (a) => takeMove(a, id, this.list(end)));
    this.#studio.settle();
    return true;
  }
  /** It, or the whole sequence it is a part of. */
  #picked(): Move[] {
    const { pick } = this, all = (pick && this.actor(pick.end)?.moves) ?? [], one = all.find((m) => m.id === pick?.id);
    return one ? all.filter((m) => m === one || (one.set !== null && m.set === one.set)) : [];
  }
  copy(): boolean {
    const all = this.#picked();
    if (!all.length) return false;
    [this.#copied, this.copiedLast] = [all, true];
    return true;
  }
  /** Copies go to the marker, or right behind the original. */
  paste(behindIt = false): boolean {
    const all = behindIt ? this.#picked() : this.#copied, end = this.pick?.end ?? 'caster', studio = this.#studio;
    if (!all.length || (!behindIt && !this.copiedLast)) return false;
    if ((this.actor(end)?.moves?.length ?? 0) + all.length > MOST_MOVES) return this.#full(), true;
    const at = behindIt ? Math.max(...all.map((m) => this.span(end, m.id)?.to ?? 0)) : studio.clock.time * 1000;
    let id = '';
    studio.settle();
    this.change(end, (a) => { const put = putCopies(a, all, Math.round(at)); ({ id } = put); return put.actor; });
    studio.settle();
    if (id) this.choose(end, id);
    return true;
  }
  /** A part of a sequence goes on by itself. */
  apart(): void {
    if (!this.pick) return;
    const { end, id } = this.pick;
    this.#studio.settle();
    this.change(end, (a) => alone(a, id));
    this.#studio.settle();
  }

  // ---- in the hand ------------------------------------------------------------------------------------------------------------
  /** Pulls a movement, one of its ends or one of its fades. from: how everybody was when it was taken; by: seconds from there; hold: what is near
      something holds there. Gives the second it holds on to. free: a part alone, and nothing holds it. */
  pull(end: End, from: { actor: Actor; span: Span }, grip: Grip, by: number, free: boolean, hold: (time: number) => { time: number; at: boolean }): number | null {
    const { actor, span } = from, { id } = span.move, list = listOf(actor), [first, last] = [span.from / 1000, span.to / 1000];
    let caught: number | null = null;
    const near = (t: number): number => { const h = hold(t); if (h.at) caught = h.time; return h.time; };
    let next = actor;
    if (grip === 'whole') {
      // what is closest to something holds: its ends, or a moment that matters
      const e = list(span.move.clip), own = [first, last, ...(e ? marksIn(span, e) : [])];
      const best = own.map((t) => ({ t, h: hold(t + by) })).filter((x) => x.h.at).sort((a, b) => Math.abs(a.h.time - a.t - by) - Math.abs(b.h.time - b.t - by))[0];
      if (best) caught = best.h.time;
      const go = best ? best.h.time - best.t : hold(first + by).time - first;
      next = shiftMove(free ? alone(actor, id) : actor, id, Math.round(Math.max(go, -first) * 1000));
    } else if (grip === 'right') next = editMove(actor, id, list, { for: Math.round(Math.max(near(last + by) - first, 0.03) * 1000) });
    else if (grip === 'left') {
      const at = Math.round(clamp(near(first + by), 0, Math.max(last - 0.03, 0)) * 1000);
      next = withMove(actor, id, (m) => ({ ...m, at, for: round(span.to - at, 3), skip: Math.max(Math.round(m.skip + (at - m.at) * m.speed), 0) }));
    } else {
      const long = Math.round(clamp((grip === 'in' ? span.fadeIn : span.fadeOut) + by * 1000, 0, grip === 'in' ? span.to - span.from : 5000));
      next = withMove(actor, id, (m) => ({ ...m, [grip]: long }));
    }
    this.change(end, () => next, `${id}:pull ${grip}`);
    return caught;
  }
  /** Moves it by so many ms, or makes it that much longer. */
  nudge(end: End, id: string, by: number, how: 'move' | 'longer', free: boolean): void {
    const s = this.span(end, id);
    if (!s) return;
    if (how === 'longer') this.edit(end, id, { for: Math.max(Math.round(s.to - s.from + by), 30) }, 'longer');
    else this.change(end, (a) => shiftMove(free ? alone(a, id) : a, id, Math.max(by, -s.from)), `${id}:nudge`);
  }
  /** Whether a part of it goes over the ground, and how. null: it does not go anywhere. */
  way(end: End, move: Move): { loops: boolean } | null {
    const e = this.list(end)(move.clip);
    return e && (e.ahead ?? 0) >= GOES && (!e.loops || move.travel !== undefined) ? { loops: e.loops } : null;
  }
  /** Whether anybody does anything. */
  get busy(): boolean { return ENDS.some((end) => { const a = this.actor(end); return a !== null && endOf(a, listOf(a)) > 0; }); }
}
const withMove = (actor: Actor, id: string, change: (m: Move) => Move): Actor => ({ ...actor, moves: actor.moves?.map((m) => (m.id === id ? change(m) : m)) });
const alone = (actor: Actor, id: string): Actor => withMove(actor, id, (m) => ({ ...m, set: null }));
/** Seconds of the time line at which its moments are. */
const marksIn = (span: Span, e: ClipEntry): number[] => marksOf(span.move, e).map((m) => m.at / 1000);
