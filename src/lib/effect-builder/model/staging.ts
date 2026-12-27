// Who stands on the stage and what they do, as a project keeps it: the same words as Glimmer for desktop. Like the rest of a file it comes from
// anybody. What this page has no figure or movement for stays in the project as it is; the page shows Glimmer's own figure for it.
import type { Actor, BodyRow, Ground, Move, Project, Setup, Sky, Socket, View } from '../types.ts';
import type { Problem } from './block.ts';
import { clamp, isObject, same } from './values.ts';

export const SKIES: readonly Sky[] = ['day', 'dusk', 'night', 'shroud', 'black'];
export const GROUNDS: readonly Ground[] = ['grass', 'stone', 'grid', 'none'];
export const SOCKETS: readonly Socket[] = ['feet', 'chest', 'head', 'mouth', 'right_hand', 'left_hand', 'back', 'hips', 'right_knee', 'left_knee', 'right_foot', 'left_foot', 'left_arm', 'glider'];
export const BODY_ROWS: readonly BodyRow[] = ['body', 'upper', 'over'];
export const PERSON = 'plain:person', ANIMAL = 'plain:animal';
/** Of one figure. More is no time line anybody made. */
export const MOST_MOVES = 500;
/** ms either way: ten minutes. */
const LONG = 600_000, FADE_MOST = 60_000;
export const DISTANCE: readonly [number, number] = [0.5, 60];
export const SCALE: readonly [number, number] = [0.01, 100];
export const SPEED: readonly [number, number] = [0.01, 100];

export const actorOf = (model: string): Actor => ({ model, holds: [], scale: 1 });
const VIEW: View = { at: [0, 1, 0], yaw: 150, pitch: 12, distance: 6, fov: 40 };
export const usualStage = (): Setup => ({ sky: 'night', ground: 'grass', caster: actorOf(PERSON), target: null, distance: 10, camera: { ...VIEW, at: [...VIEW.at] }, turn: false, on_joints: true });
const USUAL = usualStage();
/** The stage of a project, whether it says something about it or not. */
export const stageOf = (project: Project): Setup => project.stage ?? USUAL;
export const isUsualView = (view: View): boolean => same(view, VIEW);

/** The project with another stage. One that is as usual is left out, so that nothing else changes in the file. */
export function withStage(project: Project, change: Partial<Setup>): Project {
  const { stage: _, ...rest } = project, stage = { ...stageOf(project), ...change };
  if (same(stage, stageOf(project))) return project;
  return same(stage, USUAL) ? rest : { ...rest, stage };
}
export type End = 'caster' | 'target';
export const ENDS: readonly End[] = ['caster', 'target'];
export function withActor(project: Project, end: End, change: (actor: Actor) => Actor | null): Project {
  const actor = stageOf(project)[end];
  return actor ? withStage(project, { [end]: change(actor) }) : project;
}

const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
/** null and what is left out are one thing. undefined: it cannot be read */
const orNull = <T>(v: unknown, fits: (v: unknown) => v is T): T | null | undefined => (v === undefined || v === null ? null : fits(v) ? v : undefined);
const isText = (v: unknown): v is string => typeof v === 'string';
const isRow = (v: unknown): v is BodyRow => BODY_ROWS.includes(v as BodyRow);
const isYes = (v: unknown): v is boolean => typeof v === 'boolean';
const oneOf = <T>(list: readonly T[], v: unknown): v is T => list.includes(v as T);

/** A movement with every number in its bounds. null: there is none in it. lost is called for a word that cannot be read; it costs only itself. */
function readMove(one: unknown, lost: () => void): Move | null {
  if (!isObject(one) || !isText(one.clip) || !finite(one.at)) return null;
  const told = <T>(v: T | null | undefined): T | null => (v === undefined ? (lost(), null) : v);
  const number = (v: unknown, usual: number, least: number, most: number): number => (v === undefined ? usual : finite(v) ? clamp(v, least, most) : (lost(), usual));
  // what makes no sense is as if nothing was said
  const time = (v: unknown, most: number): number | null => { const t = told(orNull(v, finite)); return t === null || t < 0 ? null : Math.min(t, most); };
  const travel = told(orNull(one.travel, isYes)), set = told(orNull(one.set, isText));
  if (one.id !== undefined && !isText(one.id)) lost();
  return {
    id: isText(one.id) ? one.id : '', clip: one.clip, at: clamp(one.at, -LONG, LONG), for: time(one.for, LONG), skip: number(one.skip, 0, 0, LONG), speed: number(one.speed, 1, ...SPEED),
    in: time(one.in, FADE_MOST), out: time(one.out, FADE_MOST), row: told(orNull(one.row, isRow)), ...(travel === null ? {} : { travel }), set: set !== null && new TextEncoder().encode(set).length > 64 ? null : set,
  };
}

/** The one movement of the first builds ("clip", "clip_at", "clip_speed", "clip_loop"): one that repeats was what the figure did all the time. */
function oldMovement(actor: Actor, saved: Record<string, unknown>): Actor {
  const { clip } = saved;
  if (!isText(clip) || actor.moves || actor.stance !== undefined) return actor;
  if (saved.clip_loop === true) return { ...actor, stance: clip };
  const at = finite(saved.clip_at) ? clamp(saved.clip_at, -LONG, LONG) : 0, speed = finite(saved.clip_speed) ? clamp(saved.clip_speed, ...SPEED) : 1;
  // one that began before the time line has that much behind it
  return { ...actor, moves: [{ id: '', clip, at: Math.max(at, 0), for: null, skip: Math.max(-at, 0) * speed, speed, in: null, out: null, row: null, set: null }] };
}
function readActor(saved: unknown, lost: () => void, warn: (message: string) => void): Actor | null {
  if (!isObject(saved) || !isText(saved.model)) return null;
  const holds: Actor['holds'] = [], moves: Move[] = [];
  if (Array.isArray(saved.holds)) for (const h of saved.holds) Array.isArray(h) && h.length === 2 && oneOf(SOCKETS, h[0]) && isText(h[1]) ? holds.length < 8 && holds.push([h[0], h[1]]) : lost();
  else if (saved.holds !== undefined) lost();
  if (Array.isArray(saved.moves)) {
    for (const one of saved.moves) {
      if (moves.length === MOST_MOVES) {
        warn(`Somebody on the stage has more movements than this page takes, so only the first ${MOST_MOVES} are kept.`);
        break;
      }
      const move = readMove(one, lost);
      move ? moves.push(move) : lost();
    }
  } else if (saved.moves !== undefined) lost();
  const stance = orNull(saved.stance, isText);
  if (stance === undefined) lost();
  if (saved.scale !== undefined && !finite(saved.scale)) lost();
  return { model: saved.model, ...(stance ? { stance } : {}), ...(moves.length ? { moves } : {}), holds, scale: finite(saved.scale) ? clamp(saved.scale, ...SCALE) : 1 };
}
function readView(saved: unknown): View | null {
  if (!isObject(saved)) return null;
  const all = { ...VIEW, ...saved }, { at } = all;
  if (!Array.isArray(at) || at.length !== 3 || ![...at, all.yaw, all.pitch, all.distance, all.fov].every(finite)) return null;
  // the desktop has these numbers in 32 bits, where one that is larger is none: it takes the usual view and says nothing
  if (![...at, all.yaw, all.pitch, all.distance, all.fov].every((v) => Number.isFinite(Math.fround(v)))) return { ...VIEW, at: [...VIEW.at] };
  return { at: at.map((v) => clamp(v, -1000, 1000)) as View['at'], yaw: clamp(all.yaw, -36_000, 36_000), pitch: clamp(all.pitch, -90, 90), distance: clamp(all.distance, 0.05, 1000), fov: clamp(all.fov, 1, 150) };
}

/** Every movement has an id of its own: undo and the rows go by it. */
function ownIds(stage: Setup): Setup {
  const all = ENDS.flatMap((end) => stage[end]?.moves ?? []), written = new Set(all.map((m) => m.id)), given = new Set<string>();
  let n = 0;
  const sound = (m: Move): Move => {
    let { id } = m;
    if (!id || new TextEncoder().encode(id).length > 64 || given.has(id)) do id = `m${++n}`; while (written.has(id) || given.has(id));
    given.add(id);
    return id === m.id ? m : { ...m, id };
  };
  const actor = (a: Actor | null): Actor | null => (a?.moves ? { ...a, moves: a.moves.map(sound) } : a);
  return { ...stage, caster: actor(stage.caster), target: actor(stage.target) };
}
export function freeMoveId(project: Project): string {
  const stage = stageOf(project), used = new Set(ENDS.flatMap((end) => stage[end]?.moves?.map((m) => m.id) ?? []));
  for (let i = 1; ; i++) if (!used.has(`m${i}`)) return `m${i}`;
}

/** Whoever reads a file of another computer tells that computer who asks: such a name is not even kept. */
const isFar = (id: string): boolean => /^file:[\\/]{2}/.test(id);
function near(stage: Setup, warn: (message: string) => void): Setup {
  let movements = 0;
  const actor = (a: Actor | null): Actor | null => {
    if (!a) return a;
    const far = [...a.holds.map((h) => h[1]), a.model].filter(isFar);
    for (const id of far) warn(`The model "${id.slice(5, 85)}" is on another computer, so it is left out.`);
    const moves = a.moves?.filter((m) => !isFar(m.clip)), gone = (a.moves?.length ?? 0) - (moves?.length ?? 0) + (a.stance && isFar(a.stance) ? 1 : 0);
    if (!far.length && !gone) return a;
    movements += gone;
    const { stance, moves: _, ...rest } = a;
    return { ...rest, model: isFar(a.model) ? PERSON : a.model, holds: a.holds.filter((h) => !isFar(h[1])), ...(stance && !isFar(stance) ? { stance } : {}), ...(moves?.length ? { moves } : {}) };
  };
  const next = { ...stage, caster: actor(stage.caster), target: actor(stage.target) };
  if (movements) warn('A movement is on another computer, so it is left out.');
  return next;
}

/** The stage of a project file or a link, word by word: one that this page does not know, or one damaged movement, costs only itself. */
export function readStage(saved: unknown, problems: Problem[]): Setup | undefined {
  if (!isObject(saved)) return undefined;
  const warn = (message: string): void => void (problems.length < 100 && problems.push({ level: 'warn', message }));
  // what is wrong with all of it is said after what is wrong with a word
  const late: string[] = [], stage = usualStage();
  const take = <K extends keyof Setup>(key: K, value: Setup[K] | null): void => { value === null ? warn(`This page cannot read "${key}" of this project's stage, so it is as usual.`) : (stage[key] = value); };
  const someone = (end: End, saved: unknown): void => {
    let lost = false;
    const actor = saved === null ? null : readActor(saved, () => (lost = true), (m) => late.push(m));
    if (saved === null) stage[end] = null;
    else {
      take(end, actor);
      if (actor && lost) warn(`This page cannot read all that the ${end} does in this project, so a part of it is left out.`);
      if (isObject(saved) && stage[end]) stage[end] = oldMovement(stage[end], saved);
    }
  };
  for (const [key, v] of Object.entries(saved)) {
    if (key === 'caster' || key === 'target') someone(key, v);
    else if (key === 'sky') take(key, oneOf(SKIES, v) ? v : null);
    else if (key === 'ground') take(key, oneOf(GROUNDS, v) ? v : null);
    else if (key === 'distance') take(key, finite(v) ? clamp(v, ...DISTANCE) : null);
    else if (key === 'camera') take(key, readView(v));
    else if (key === 'turn' || key === 'on_joints') take(key, isYes(v) ? v : null);
  }
  late.forEach(warn);
  const sound = near(ownIds(stage), warn);
  return same(sound, USUAL) ? undefined : sound;
}

// ---- in a link -------------------------------------------------------------------------------------------------------------------
const known = (id: string, ...kinds: string[]): boolean => kinds.some((k) => id.startsWith(k) && /^[A-Za-z0-9+\-_@*.:]{0,200}$/.test(id.slice(k.length)));
const model = (id: string): boolean => known(id, 'plain:', 'game:', 'look:');
const movement = (id: string): boolean => known(id, 'plain:', 'clip:');
/** What a link carries of the stage (undefined: nothing), and whether something of somebody's own had to stay out. A link is public, so only names that
    everybody has get through: Glimmer's and the game's. Where one looks from is not in it either. */
export function stageForLink(project: Project): { stage?: Record<string, unknown>; without: boolean } {
  let without = false;
  const actor = (a: Actor | null): unknown => {
    if (!a) return a;
    const holds = a.holds.filter((h) => model(h[1])), moves = (a.moves ?? []).filter((m) => movement(m.clip)), stance = a.stance !== undefined && movement(a.stance) ? a.stance : undefined;
    without ||= !model(a.model) || holds.length !== a.holds.length || moves.length !== (a.moves?.length ?? 0) || stance !== a.stance;
    // the words of sequences could be anything, too
    const words = [...new Set(moves.map((m) => m.set).filter((s) => s !== null))];
    return {
      model: model(a.model) ? a.model : PERSON, ...(stance ? { stance } : {}),
      ...(moves.length ? { moves: moves.map(({ id: _, set, ...m }) => Object.fromEntries(Object.entries({ ...m, set: set === null ? null : `s${words.indexOf(set) + 1}` }).filter(([k, v]) => v !== null && !(k === 'skip' && v === 0) && !(k === 'speed' && v === 1)))) } : {}),
      ...(holds.length ? { holds } : {}), ...(a.scale !== 1 ? { scale: a.scale } : {}),
    };
  };
  const all = stageOf(project), stage: Record<string, unknown> = {};
  for (const key of Object.keys(all) as (keyof Setup)[]) if (key !== 'camera' && key !== 'turn' && !same(all[key], USUAL[key])) stage[key] = key === 'caster' || key === 'target' ? actor(all[key]) : all[key];
  // Glimmer's own figure stands there anyway
  if (same(stage.caster, { model: PERSON })) delete stage.caster;
  return Object.keys(stage).length ? { stage, without } : { without };
}

// ---- what only Glimmer for desktop can show --------------------------------------------------------------------------------------
const mine = (id: string): boolean => id.startsWith('plain:');
/** A model or movement that is none of the page's own. */
export const isElsewhere = (id: string): boolean => !mine(id);
/** Whether something stands or moves on this stage that the page has no figure or movement for. */
export const needsDesktop = (project: Project): boolean =>
  ENDS.some((end) => { const a = stageOf(project)[end]; return !!a && [a.model, a.stance ?? 'plain:', ...(a.moves ?? []).map((m) => m.clip), ...a.holds.map((h) => h[1])].some(isElsewhere); });
