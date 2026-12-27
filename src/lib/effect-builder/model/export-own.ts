// The project for a mod without the library: its effects as blocks with everything written into them, the pictures and shaders
// they name, the library's license, a few lines of help, the C# that plays it and a block file's "vfx".
import { strToU8, zipSync, type Zippable } from 'fflate';
import type { Effect, Layer, LayerKeys, Library, Project } from '../types.ts';
import { bake, type Baked } from './bake.ts';
import { lengthOf, LIMITS, safePath, tidyNumbers, type Problem } from './block.ts';
import { blockFile, inline } from './format.ts';
import { fromBase64 } from './import-picture.ts';
import { keyedLayer, keysModule, KEYS_TEMPLATE, templateOf } from './keys.ts';
import { bodyHeight, crosses, given, isFlying, kilnNeeded, METRES, reachOf } from './library.ts';
import { countAtStart, motionField, motionHelpers, moves } from './motion-code.ts';
import { cleanName, freeName, modIdOf, slugOf } from './names.ts';
import { flight, prepare, type Prepared } from './prepare.ts';
import { pictureOf, pngBytes } from './project.ts';
import { parseHex, round, same } from './values.ts';
import type { Code } from './export-library.ts';

/** Seconds a loop plays in the examples, where the project does not say when it ends. */
export const DEMO = 10;
type Offset = [number, number, number];

export interface Made {
  name: string;
  block: Effect;
  parameters: Baked['parameters'];
  /** the steps it is made of */
  steps: Prepared[];
  /** for each layer of the block, its name and its keyframes (null: none) */
  layers?: { name: string; keys: LayerKeys | null }[];
}
/** A file that goes along. from: its path in the library, or among the project's pictures. */
export interface Taken {
  path: string;
  from: string;
  bytes: number;
  /** somebody's own picture: the file itself */
  data?: Uint8Array;
  /** a copy of the keyframe module with these keys written into it */
  keys?: LayerKeys;
}

export interface OwnExport {
  title: string;
  slug: string;
  effects: Made[];
  /** true: several steps are one effect. why says it in one sentence either way. */
  combined: boolean;
  why: string;
  blocks: { path: string; text: string };
  csharp: Code;
  /** a "vfx" for a block file of the same mod, one for each effect */
  refs: Code[];
  readme: string;
  /** what comes along: from the library, somebody's own pictures, and the modules of keyed layers */
  files: Taken[];
  summary: { pictures: number; shaders: number; bytes: number };
  notes: string[];
  problems: Problem[];
}

/** Whom the C# takes: one place, somebody, two places, or somebody and their target. */
type Takes = 'at' | 'who' | 'ends' | 'pair';
const TAKES: Record<Takes, string> = { at: 'WorldPosition at', who: 'EntityId who', ends: 'WorldPosition from, WorldPosition to', pair: 'EntityId who, EntityId target' };

/** Where a step sits: on somebody it has the height of its kind unless it says one. */
export function placeOf(step: Prepared, somebody: boolean): { hand: boolean; offset: Offset } {
  const { up, side, ahead } = step.step;
  if (!somebody || up !== 0) return { hand: false, offset: [side, up, ahead] };
  if (step.where === 'cast') return { hand: true, offset: [side, 0, ahead] };
  return { hand: false, offset: [side, step.info?.up ?? bodyHeight(step.where), ahead] };
}

const turnOf = (step: Prepared): [number, number] => [step.step.yaw, round((step.info?.pitch ?? 0) + step.step.pitch)];
const playOf = (s: Prepared) => ({ tint: s.worn, size: s.step.size, speed: s.step.speed, brightness: s.step.brightness, count: s.count });

/** Why these cannot be one effect; null when they can. */
function apart(made: Made[], somebody: boolean): string | null {
  const steps = made.map((m) => m.steps[0]);
  const all = (of: (s: Prepared) => unknown) => steps.every((s) => same(of(s), of(steps[0])));
  if (steps.some((s) => s.step.keys)) return 'some have keyframes of their own, which move one play at a time';
  if (steps.some((s) => crosses(s.where, s.step))) return 'some of them fly, run along a line or stand along the way, and one block cannot do that';
  if (!all((s) => [s.step.along ?? 0, placeOf(s, somebody), turnOf(s)])) return 'they do not all sit at the same place and point the same way';
  if (!made.every((m) => same(m.parameters, made[0].parameters))) return 'they are played with different numbers, and one effect has each number once';
  if (steps.some((s) => s.step.for !== null || s.step.in || s.step.out)) return 'some have their own end or fade';
  const layers = made.reduce((n, m) => n + (m.block.particles?.length ?? 0), 0);
  if (layers > LIMITS.layers) return `together they have ${layers} layers, and one effect takes ${LIMITS.layers}`;
  const lit = made.filter((m) => m.block.light);
  if (lit.length > 1) return `they have ${lit.length} lights, and an effect has one`;
  if (lit[0]?.steps[0].step.at) return 'a light comes later than the start, and a light cannot wait';
  // a light without an end of its own is on until its effect is over
  const over = (m: Made) => m.steps[0].step.at / 1000 + lengthOf(m.block);
  if (lit[0] && !lit[0].block.light!.lifetime && made.some((m) => over(m) > over(lit[0]) + 0.05)) return 'the light of a short one would stay for as long as the others run';
  return null;
}

export const later = (layer: Layer, ms: number): Layer => (ms ? { ...layer, delay: round((layer.delay ?? 0) + ms / 1000) } : layer);
const farthest = (effects: Effect[]) => {
  const all = effects.flatMap((e) => (e.cullDistance === undefined ? [] : [Array.isArray(e.cullDistance) ? e.cullDistance : [(e.cullDistance * 2) / 3, e.cullDistance]]));
  return all.length ? (all.reduce((a, b) => [Math.max(a[0], b[0]), Math.max(a[1], b[1])]) as [number, number]) : undefined;
};

/** The steps as effects, one each, without those that show nothing. */
export function baked(steps: Prepared[], problems: Problem[]): Made[] {
  const made: Made[] = [];
  for (const step of steps) {
    const { block, parameters, layers } = bakedStep(step);
    if (!block.particles?.length && !block.light) {
      problems.push({ level: 'warn', step: step.step.id, message: `"${step.step.use}" shows nothing in this color, so it is left out.` });
      continue;
    }
    made.push({ name: '', block: tidyNumbers(block), parameters, steps: [step], layers });
  }
  return made;
}

/** A step's numbers written into its effect, as far as they can be. A step whose keys change the color keeps the color a parameter; a
    layer's way grows with a size that is written into its numbers, as it does with a size of the play. */
export function bakedStep(step: Prepared, count = step.count): { block: Effect; parameters: Baked['parameters']; layers: NonNullable<Made['layers']> } {
  const play = { ...playOf(step), count };
  const { block, parameters, from } = bake(step.block, play, { keepColor: step.step.keys?.tint !== undefined });
  const written = parameters.size === undefined && play.size !== 1;
  const layers = from.map((i) => {
    const keys = step.keys[i];
    const grown = keys?.place && written ? { ...keys, place: keys.place.map((k) => ({ ...k, to: k.to.map((v) => round(v * play.size)) as [number, number, number] })) } : keys;
    return { name: step.names[i], keys: grown };
  });
  return { block, parameters, layers };
}

/** Puts a copy of the keyframe module on each keyed layer and says which files that takes. taken: the names that are used already. */
export function keyedModules(library: Library, effects: { name: string; block: Effect; layers?: Made['layers'] }[], taken: Taken[]): void {
  // a module takes no name of the library's motions: a layer beside it may play that one
  const names = Object.keys(library.files).flatMap((path) => /^shaders\/build\/(.+)\.spv$/.exec(path)?.[1] ?? []);
  const done = new Map<string, Effect>();
  for (const effect of effects) {
    // two steps that came out the same share a block, so they share its modules too
    const twin = done.get(effect.name);
    if (twin) {
      effect.block = twin;
      continue;
    }
    done.set(effect.name, effect.block);
    for (const [i, layer] of (effect.block.particles ?? []).entries()) {
      const keys = effect.layers?.[i]?.keys;
      if (!keys) continue;
      const name = freeName(cleanName(`${effect.name}-${effect.layers![i].name}`, effect.name), names);
      names.push(name);
      const path = `shaders/build/${name}.spv`;
      const from = templateOf(keys);
      effect.block.particles![i] = keyedLayer(layer, path, keys);
      taken.push({ path, from, bytes: library.files[from]?.bytes ?? 0, keys });
    }
  }
}

/** One effect of them all where that can be, or one each, with their names. */
export function make(shown: Made[], slug: string, somebody: boolean) {
  let made = shown;
  let combined = false;
  let why = 'It is one effect, because there is one step.';
  if (made.length > 1) {
    const reason = apart(made, somebody);
    if (reason) why = `Each step is an effect of its own here, because ${reason}.`;
    else {
      const particles = made.flatMap((m) => (m.block.particles ?? []).map((l) => later(l, m.steps[0].step.at)));
      const light = made.find((m) => m.block.light)?.block.light;
      const cull = farthest(made.map((m) => m.block));
      const block: Effect = { ...(particles.length ? { particles } : {}), ...(light ? { light } : {}), ...(cull ? { cullDistance: cull } : {}) };
      why = `The ${made.length} steps are one effect here: they play at the same place, fit into ${LIMITS.layers} layers and need one light at most.`;
      made = [{ name: slug, block: tidyNumbers(block), parameters: made[0].parameters, steps: made.map((m) => m.steps[0]), layers: made.flatMap((m) => m.layers ?? []) }];
      combined = true;
    }
  }
  const names: string[] = [];
  for (const m of made) {
    if (made.length === 1) m.name = slug;
    else {
      // two steps that came out the same share a block
      const twin = made.find((other) => other.name && same([other.block, other.parameters, other.layers?.map((l) => l.keys)], [m.block, m.parameters, m.layers?.map((l) => l.keys)]));
      m.name = twin?.name ?? freeName(cleanName(`${slug}-${m.steps[0].step.use}`, slug).toLowerCase(), names);
    }
    names.push(m.name);
  }
  return { made, combined, why };
}

/** Names of two words that the code itself uses. */
const USED = ['VfxId', 'VfxParams', 'VfxHandle', 'WorldPosition', 'EntityId', 'TimeSpan', 'MathF', 'Vector3', 'ClientItems', 'VfxMoveResult'];
/** "ember-gate" -> "EmberGate". One word alone gets "Effect" behind it: Kiln and .NET have hundreds of those (World, Blink, Task), and a class of the
    same name would hide theirs in the whole mod. */
export function className(slug: string): string {
  const words = slug.split(/[^A-Za-z0-9]+/).filter(Boolean).map((p) => p[0].toUpperCase() + p.slice(1));
  const name = words.join('') || 'MyEffect';
  const full = words.length === 1 || USED.some((u) => u.toLowerCase() === name.toLowerCase()) ? `${name}Effect` : name;
  return /^[0-9]/.test(full) ? `Fx${full}` : full;
}

const f = (n: number): string => `${round(n)}f`;
const vector = (v: Offset): string => `new Vector3(${v.map(f).join(', ')})`;
const rotation = ([yaw, pitch]: [number, number]): string => `Quaternion.CreateFromYawPitchRoll(${f((yaw * Math.PI) / 180)}, ${f((-pitch * Math.PI) / 180)}, 0f)`;

function paramsText(p: Baked['parameters']): string {
  let text = '';
  if (p.color) text += `.Set("color", new Color(${parseHex(p.color)!.map((c) => Math.round(c * 255)).join(', ')}))`;
  for (const key of ['size', 'speed', 'brightness', 'count'] as const) if (p[key] !== undefined) text += `.Set("${key}", ${f(p[key]!)})`;
  return text && `new VfxParams()${text}`;
}

/** How long a play lasts when somebody says it, and why. */
function lifetime(steps: Prepared[]): { ms: number | null; loop: boolean } {
  const own = steps.length === 1 ? steps[0].step.for : null;
  const loop = steps.some((s) => s.seconds === Infinity && s.step.for === null);
  return { ms: own ?? (loop ? DEMO * 1000 : null), loop };
}
/** What plays once ends by itself at a place, as long after its start as at speed 1. On somebody it goes on until it is stopped, and when it is
    slower the library's motions stretch the life of its sprites: then it has to be told, with half a second for the last wisps (the library's Painter). */
function toldEnd(m: Made, body: boolean): number | null {
  const speed = Math.min(1, m.parameters.speed ?? 1);
  return body || speed < 1 ? Math.ceil(((lengthOf(m.block) + 0.5) / speed) * 10) * 100 : null;
}

function code(title: string, slug: string, made: Made[], takes: Takes, modId: string): string {
  const ends = takes === 'ends', somebody = takes === 'who' || takes === 'pair';
  const calls = made
    .map((m) => ({ m, at: made.length === 1 && m.steps.length > 1 ? 0 : m.steps[0].step.at }))
    .sort((a, b) => a.at - b.at);
  const body: string[] = [];
  const fields: string[] = [];
  const need = { numerics: false, fly: false, moved: false, between: false, motion: false, beside: false };
  let now = 0;
  if (ends) {
    body.push(
      'var way = new Vector3((float)(to.X - from.X), (float)(to.Y - from.Y), (float)(to.Z - from.Z));',
      'var distance = MathF.Max(way.Length(), 0.05f);',
      'var facing = Quaternion.CreateFromYawPitchRoll(MathF.Atan2(way.X, way.Z), -MathF.Asin(Math.Clamp(way.Y / distance, -1f, 1f)), 0f);',
    );
    need.numerics = true;
  }
  let handles = 0;
  for (const { m, at } of calls) {
    if (at > now) {
      body.push(`await Task.Delay(${Math.round(at - now)});`);
      now = at;
    }
    const step = m.steps[0];
    const keys = m.steps.length === 1 ? step.step.keys : undefined;
    const id = `VfxId.Named(Mod, "${m.name}")`;
    const given = { ...m.parameters };
    if (keys) {
      const count = countAtStart(keys, given.count ?? 1);
      if (keys.count && count !== 1) given.count = round(count);
    }
    const params = paramsText(given);
    const life = lifetime(m.steps);
    const flies = ends && isFlying(step.where, step.step);
    const line = step.line && !flies;
    const moving = keys !== undefined && moves(keys);
    const args: string[] = [];
    const turn = turnOf(step);
    const turned = turn[0] !== 0 || turn[1] !== 0;
    const { hand, offset } = placeOf(step, somebody);
    const shifted = offset.some((v) => v !== 0);
    const forever = life.loop && !flies ? `   // it loops and stops here after ${DEMO} s. For your own end: lifetime: Vfx.UntilStopped, then Vfx.Stop` : '';
    // where a moved play is, so long after its start
    let where = '';
    // what a keyed play on a body moves cannot be attached to it
    const carried = moving && somebody;
    let call: string;
    if (flies) args.push(id, 'from', 'facing');
    else if (ends) {
      const along = line ? 0 : (step.step.along ?? 0);
      let place = along <= 0 ? 'from' : along >= 1 ? 'to' : `Between(from, to, ${round(along)})`;
      need.between ||= along > 0 && along < 1;
      if (shifted) {
        place = `Moved(${place}, Vector3.Transform(${vector(offset)}, facing))`;
        need.moved = true;
      }
      where = `_ => (${place}, facing)`;
      args.push(id, place, turned ? `facing * ${rotation(turn)}` : 'facing');
      if (line) args.push(`scale: distance / ${METRES}f`);
    } else if (carried) {
      const who = takes === 'pair' && (step.step.along ?? 0) >= 1 ? 'target' : 'who';
      // what sits in a hand stays at the height of the hand, in front: a play that is moved cannot be held by it
      const above: Offset = hand ? [offset[0], step.info?.up || 1.3, offset[2] + 0.3] : offset;
      where = `_ => Beside(${who}, ${vector(above)})`;
      need.beside = need.numerics = true;
      body.push(`if (Where(${who}) is not { } feet${handles + 1}) return;`);
      args.push(id, `feet${handles + 1}`);
    } else if (somebody) {
      need.numerics ||= shifted || turned;
      args.push(id, takes === 'pair' && (step.step.along ?? 0) >= 1 ? 'target' : 'who', hand ? 'Slot.HandR' : 'Slot.Root');
      if (turned) args.push(`new Offset(${vector(offset)}, default, ${rotation(turn)})`);
      else if (shifted) args.push(`new Offset(${vector(offset)})`);
    } else {
      const [x, y, z] = offset.map((v) => round(v));
      const plus = (axis: string, v: number) => (v ? `at.${axis} ${v < 0 ? '-' : '+'} ${Math.abs(v)}` : `at.${axis}`);
      const place = shifted ? `new WorldPosition(${plus('X', x)}, ${plus('Y', y)}, ${plus('Z', z)})` : 'at';
      where = `_ => (${place}, Quaternion.Identity)`;
      args.push(id, place);
      if (turned) args.push(`rotation: ${rotation(turn)}`);
      need.numerics ||= turned;
    }
    if (params) args.push(`parameters: ${params}`);
    const seconds = flies ? flight(step.step) : 0;
    let ms: number | null = null;
    if (flies) args.push(`lifetime: TimeSpan.FromSeconds(${round(seconds + 0.5, 2)})`);
    else {
      // what is moved is played at a place, where only a slowed one has to be told its end
      ms = life.ms ?? toldEnd(m, somebody && !carried);
      if (ms !== null) args.push(`lifetime: TimeSpan.FromMilliseconds(${Math.round(ms)})`);
    }
    call = `Vfx.${somebody && !carried ? 'PlayOn' : 'PlayAt'}(${args.join(', ')});`;
    if (keys) {
      const number = ++handles, play = `play${number}`;
      const [yaw, pitch] = turn;
      fields.push(motionField(`Motion${number}`, step.step.use, { keys, speed: step.step.speed, yaw, pitch, base: { size: given.size ?? 1, brightness: given.brightness ?? 1, count: m.parameters.count ?? 1 } }));
      need.motion = need.numerics = true;
      // as long as the play lasts
      const lasts = flies ? seconds : ms !== null ? ms / 1000 : lengthOf(m.block) / Math.min(1, m.parameters.speed ?? 1) + 0.5;
      if (flies) {
        where = `passed => { var t = Math.Min(1, passed / ${round(seconds, 3)}); var p = Between(from, to, t); return (new WorldPosition(p.X, p.Y + ${f(step.step.arc)} * 4 * t * (1 - t), p.Z), facing); }`;
        need.between = true;
      }
      const run = `Animate(${play}, Motion${number}, ${round(Number.isFinite(lasts) ? lasts : DEMO, 3)}${moving || flies ? `, ${where}` : ''})`;
      need.moved ||= moving || flies;
      body.push(`var ${play} = ${call}${forever}`);
      body.push(flies ? `_ = ${run}.ContinueWith(_ => Vfx.Stop(${play}), TaskScheduler.FromCurrentSynchronizationContext());` : `_ = ${run};`);
    } else if (flies) {
      const bolt = `bolt${++handles}`;
      body.push(`var ${bolt} = ${call}`, `_ = Fly(${bolt}, from, to, facing, ${round(seconds, 3)}, ${f(step.step.arc)});`);
      need.fly = need.between = true;
    } else body.push(call + forever);
  }

  const waits = body.some((l) => l.startsWith('await '));
  const helpers: string[] = [];
  if (need.between)
    helpers.push('private static WorldPosition Between(WorldPosition a, WorldPosition b, double t) =>\n        new(a.X + (b.X - a.X) * t, a.Y + (b.Y - a.Y) * t, a.Z + (b.Z - a.Z) * t);');
  if (need.moved || need.motion) helpers.push('private static WorldPosition Moved(WorldPosition p, Vector3 by) => new(p.X + by.X, p.Y + by.Y, p.Z + by.Z);');
  if (need.fly)
    helpers.push(`private static async Task Fly(VfxHandle bolt, WorldPosition from, WorldPosition to, Quaternion facing, double seconds, float arc)
    {
        var start = Environment.TickCount64;
        double t;
        do
        {
            await Task.Delay(16);
            t = Math.Min(1, (Environment.TickCount64 - start) / (seconds * 1000));
            var p = Between(from, to, t);
            Vfx.Move(bolt, new WorldPosition(p.X, p.Y + arc * 4 * t * (1 - t), p.Z), facing);
        } while (t < 1);
        Vfx.Stop(bolt);
    }`);
  if (need.motion) helpers.push(...motionHelpers(need.beside));
  const usings = ['using System;', ...(need.numerics ? ['using System.Numerics;'] : []), ...(waits || need.fly || need.motion ? ['using System.Threading.Tasks;'] : []), 'using Kiln;'];
  const services = need.beside ? 'Vfx;World;Client;Items' : 'Vfx;World';
  return `// Plays "${title}". In your project file: <KilnServices>${services}</KilnServices>
${usings.join('\n')}

/// <summary>Call ${className(slug)}.Play from the server's tick (everybody near sees it) or from a client's.</summary>
internal static class ${className(slug)}
{
    private const string Mod = "${modId}";   // your mod's id
${fields.map((field) => `\n    ${field}\n`).join('')}
    internal static ${waits ? 'async Task' : 'void'} Play(${TAKES[takes]})
    {
        ${body.join('\n        ')}
    }${helpers.map((h) => `\n\n    ${h}`).join('')}
}
`;
}

/** A "vfx" as a block writes it (a status, a spell's hit, an area): on somebody, at the height of its kind. */
export function vfxOf(m: Made, more: Record<string, unknown> = {}): Record<string, unknown> {
  const step = m.steps[0];
  const { hand, offset } = placeOf(step, true);
  const { color, size, ...parameters } = m.parameters;
  const life = lifetime(m.steps);
  return {
    name: m.name,
    ...(hand ? { slot: 'rightHand' } : {}),
    ...(offset.some((v) => v !== 0) ? { offset: offset.map((v) => round(v)) } : {}),
    ...(color ? { tint: color } : {}),
    ...(size === undefined ? {} : { size }),
    ...(life.ms === null ? {} : { seconds: round(life.ms / 1000) }),
    ...(Object.keys(parameters).length ? { parameters } : {}),
    ...more,
  };
}

/** The files these effects name, the library's license first: the library's and somebody's own pictures. The keyed modules are in
    "made" already. */
export function filesOf(library: Library, project: Project, effects: Effect[], made: Taken[] = []) {
  const files: Taken[] = [];
  const missing: string[] = [];
  const seen = new Set<string>(made.map((x) => x.path));
  const add = (from: string, path = from, need = true) => {
    if (seen.has(path)) return;
    seen.add(path);
    const picture = pictureOf(project, from);
    if (picture) files.push({ path, from, bytes: pngBytes(picture), data: fromBase64(picture.png) });
    else if (Object.hasOwn(library.files, from)) files.push({ path, from, bytes: library.files[from].bytes });
    else if (need) missing.push(from);
  };
  add('LICENSE', `LICENSE-${cleanName(library.name, 'library')}.txt`);
  for (const layer of effects.flatMap((e) => e.particles ?? [])) {
    if (layer.texture && safePath(layer.texture, '.png')) add(layer.texture);
    const shader = layer.shader && safePath(layer.shader.file, '.spv');
    if (shader && !made.some((x) => x.path === shader)) {
      add(shader);
      add(shader.replace('/build/', '/').replace(/\.spv$/, '.hlsl'), undefined, false);
    }
  }
  // the source of the keyed modules, as of the others
  for (const { from } of made) add(from.replace('/build/', '/').replace(/\.spv$/, '.hlsl'), undefined, false);
  files.push(...made);
  return { files, missing };
}

/** What both exports say when the page has no keyframe module to copy. */
export const NO_MODULE = 'This page has no keyframe module yet, so layers with keyframes are exported without their motion.';

export function exportOwn(library: Library, project: Project, options: { modId?: string } = {}): OwnExport | null {
  if (project.steps.some((s) => !s.off && (s.on || s.moment))) return null;
  const modId = modIdOf(options.modId);
  const { steps: all, problems } = prepare(library, project);
  // what shows nothing has no say in where the rest stands
  const shown = baked(all, problems), steps = shown.map((m) => m.steps[0]);
  if (!shown.length) return null;
  const slug = slugOf(project.name);
  const reach = reachOf(steps);
  const takes: Takes = ({ ends: 'ends', pair: 'pair', somebody: 'who', place: 'at' } as const)[given(steps)];
  const ends = takes === 'ends', somebody = takes === 'who' || takes === 'pair';
  const { made, combined, why } = make(shown, slug, somebody);

  const modules: Taken[] = [];
  const keyed = made.some((m) => m.layers?.some((l) => l.keys));
  if (keyed && Object.hasOwn(library.files, KEYS_TEMPLATE)) keyedModules(library, made, modules);
  else if (keyed) problems.push({ level: 'error', message: NO_MODULE });

  const effects = Object.fromEntries(made.map((m) => [m.name, m.block]));
  const notes: string[] = [];
  if (steps.some((s) => s.step.in || s.step.out)) notes.push('Fade in and fade out are not in this export.');
  if (steps.some((s) => s.step.spin)) notes.push('"spin" is not in this export.');
  if (steps.some((s) => s.step.keys)) notes.push('The keyframes of a whole effect are in the C# only, because a block file has no word for them: play it with the C#, or give its layers keyframes instead.');
  if (reach === 'far') notes.push(`Everything here stands at the target: give Play the target as "${takes}".`);
  if (ends && steps.some((s) => s.where === 'bolt' && s.step.fly === null && s.step.along === null)) notes.push('What flies without a speed of its own goes 20 meters a second (fly=20).');
  const { files, missing } = filesOf(library, project, Object.values(effects), modules);
  for (const file of missing) notes.push(`"${file}" is not from the library: add it to your mod yourself.`);
  const pictures = files.filter((x) => x.path.endsWith('.png')).length;
  const shaders = files.filter((x) => x.path.endsWith('.spv')).length;

  const unique = made.filter((m, i) => made.findIndex((o) => o.name === m.name) === i);
  const refs = unique.map((m) => ({ title: m.name, code: `"vfx": ${inline(vfxOf(m))}` }));
  const csharp = { title: `${className(slug)}.cs`, code: code(project.name, slug, made, takes, modId) };
  const from = `from effects of ${library.name} ${library.version}`;
  const blocks = { path: `blocks/${slug}.json`, text: blockFile(effects, `${project.name}: made with Glimmer ${from}.`) };
  const readme = `${project.name}

Made with Glimmer, ${from}. Your mod does not need ${library.name}.
The license of ${library.name} is in LICENSE-${cleanName(library.name, 'library')}.txt. Keep it with these files.

Where the files go
Copy the folders blocks${pictures ? (shaders ? ', vfx' : ' and vfx') : ''}${shaders ? ' and shaders' : ''} into your mod, beside kiln.mod.json.
Your kiln.mod.json needs "side": "both", "clients": "mod" and under "dependencies": "kiln": ">=${kilnNeeded(library)}".
${shaders ? 'The shaders need no line of their own.\n' : ''}
From C#
Copy ${csharp.title} into your project and call ${className(slug)}.Play(...). Write your mod's id where it says "${modId}".

From a block file (a status, a spell, an area)
${refs.map((r) => r.code).join('\n')}
A block plays one "vfx" at once and cannot wait or fly. For that, use the C#.

${why}
${notes.length ? '\n' + notes.join('\n') + '\n' : ''}`;
  const bytes = files.reduce((n, x) => n + x.bytes, 0) + blocks.text.length + csharp.code.length + readme.length;
  return { title: project.name, slug, effects: made, combined, why, blocks, csharp, refs, readme, files, summary: { pictures, shaders, bytes }, notes, problems };
}

/** Gives the bytes of a library's file as the library has it (a picture as PNG). */
export type Load = (path: string) => Promise<Uint8Array>;

export async function libraryFiles(files: OwnExport['files'], load: Load): Promise<Zippable> {
  const entries: Zippable = {};
  // pictures and compiled shaders are packed already
  for (const file of files) {
    const bytes = file.data ?? (file.keys ? keysModule(await load(file.from), file.keys) : await load(file.from));
    entries[file.path] = [bytes, { level: file.path.endsWith('.png') ? 0 : 6 }];
  }
  return entries;
}

export async function zipOwn(out: OwnExport, load: Load): Promise<{ name: string; bytes: Uint8Array }> {
  const entries = await libraryFiles(out.files, load);
  entries[out.blocks.path] = strToU8(out.blocks.text);
  entries[out.csharp.title] = strToU8(out.csharp.code);
  entries['README.txt'] = strToU8(out.readme);
  return { name: `${out.slug}.zip`, bytes: zipSync(entries) };
}
