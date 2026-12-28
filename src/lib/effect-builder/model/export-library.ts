// The project for a mod that uses the library: its words, C# with and without the DLL, a block file's line and the chat command.
// The rules are the ones of the library's own gallery (gallery/src/text.js).
import { strToU8, zipSync } from 'fflate';
import type { Effect, Library, LibraryEffect, Project, Step, StepKeys } from '../types.ts';
import { isSteady, lengthOf, LIMITS, tidyNumbers, type Problem } from './block.ts';
import { countOf } from './advice.ts';
import { filesOf, keyedModules, libraryFiles, NO_MODULE, type Load, type Made, type Taken } from './export-own.ts';
import { blockFile, pretty } from './format.ts';
import { KEYS_TEMPLATE } from './keys.ts';
import { bareColor, contractClass, crosses, differsAlone, effectNamed, given, isFlying, isLine, kilnNeeded, reachOf, tintWord, type Given } from './library.ts';
import { cleanName, freeName, modIdOf, slugOf } from './names.ts';
import { momentGroups } from './moments.ts';
import { prepare, type Prepared } from './prepare.ts';
import { effectOf, newProject, ownOf } from './project.ts';
import { num, round, same } from './values.ts';
import { fromText, libraryName, stepWords, toLines } from './words.ts';

export interface Code {
  title: string;
  code: string;
}
export interface Way {
  /** empty when this way cannot hold the project; then the note says why */
  code: Code[];
  note: string;
}
export interface LibraryExport {
  /** the text of the whole play, null when the library has none of its effects */
  text: string | null;
  csharp: Way;
  contract: Way;
  block: Way;
  game: Way;
  /** what a mod needs that uses one of these */
  needs: { kiln: string; library: string; dependency: string };
  problems: Problem[];
  /** only when words cannot hold the project: what has to go into the mod's folder */
  files?: LibraryFiles;
}
/** The library's own file, and the blocks of somebody's own effects with their pictures and shaders. */
export interface LibraryFiles {
  slug: string;
  /** where the library's file lies in the mod */
  path: string;
  text: string;
  /** null: every effect is the library's */
  blocks: { path: string; text: string } | null;
  taken: Taken[];
  readme: string;
  bytes: number;
}

/** The first version of the library that plays somebody's own effects and keyframes. */
export const OWN_VERSION = '0.1.1';
export const GEAR_RANGE = '^0.1.2';
export const MOMENTS_RANGE = '^0.1.3';
/** A blocked hit and a parry: the library reads them from this Kiln on. */
export const GUARD_RANGE = '^0.1.4', GUARD_KILN = '0.2.0-dev.33.42';
/** Kiln's build does not copy this folder into a mod by itself (the library's FxFile.CopyLine). */
export const COPY_LINE = '<None Update="glimmer/**" CopyToOutputDirectory="PreserveNewest" />';
const atLeast = (version: string, least: string): string => (version.localeCompare(least, undefined, { numeric: true }) < 0 ? least : version);

type Kind = 'at' | 'who' | 'pair' | 'line' | 'fly';
const WAYS = {
  at: { call: 'Play', takes: 'at', member: 'play', values: 'at.X, at.Y, at.Z', fx: '', hint: '"at" is a place, a player or a creature.' },
  who: { call: 'Play', takes: 'who', member: 'playOn', values: 'who.Value', fx: ' on me', hint: '"who" is a player or a creature.' },
  // the ends as bodies: with two places nothing would go into a hand or up to a chest
  pair: { call: 'Line', takes: 'who, target', member: 'between', values: 'who.Value, target.Value', fx: ' line', hint: '"who" and "target" are players or creatures.' },
  line: { call: 'Line', takes: 'from, to', member: 'line', values: 'from.X, from.Y, from.Z, to.X, to.Y, to.Z', fx: ' line', hint: '"from" and "to" are places, players or creatures.' },
  fly: { call: 'Fly', takes: 'from, to', member: 'line', values: 'from.X, from.Y, from.Z, to.X, to.Y, to.Z', fx: ' line', hint: 'It flies from one to the other. Add .Then("hit-star") for what comes when it arrives.' },
} as const;

/** What the game's chat takes in one line, in bytes. */
const CHAT = 256;

/** The mod API a mod has to name in its kiln.mod.json to call another mod through a contract (Kiln's binding 1). */
export const CONTRACT_API = '0.2.63';

const text = { name: 'effect', type: 'text', maxBytes: 4096 };
const places = (...names: string[]) => names.map((name) => ({ name, type: 'f64' }));
/** What the members of the library's contract take, as its kiln.mod.json says it. */
export const MEMBERS = {
  play: [text, ...places('x', 'y', 'z')],
  playOn: [text, { name: 'who', type: 'u32' }],
  between: [text, { name: 'who', type: 'u32' }, { name: 'whom', type: 'u32' }],
  line: [text, ...places('x', 'y', 'z', 'toX', 'toY', 'toZ')],
};

/** "^0.1" for version 0.1.0 */
export const versionRange = (version: string): string => `^${version.split('.').slice(0, 2).join('.')}`;
/** What asks for somebody's own effects or keyframes, or for a sequence of one line, in which a step on somebody only spins from 0.1.1 on: "^0.1.1" with
    all three numbers, because "^0.1" would take a 0.1.0 that cannot play them. */
export const ownRange = (version: string): string => (atLeast(version, OWN_VERSION) === OWN_VERSION || versionRange(version) === versionRange(OWN_VERSION) ? `^${OWN_VERSION}` : versionRange(version));

/** What flies ends when it arrives. A time of its own would end it on the way when it plays alone, and says nothing beside others. Whether it flies is
    asked of the step as it was: a bolt that stands at the one place there is has no "along" any more. */
const timed = (step: Step, where: LibraryEffect['where'], was: Step): Step => (step.for !== null && isFlying(where, was) ? { ...step, for: null } : step);

const withoutTint = (library: Library, step: Step): string => stepWords(library, step.use, { ...step, tint: null });

/** The library's own text for steps that differ from one of its sequences in nothing but the tint. */
function shortFor(library: Library, steps: readonly Step[]): string | null {
  for (const sequence of library.sequences) {
    const parts = toLines(library, fromText(library, sequence.name).project).steps;
    if (parts.length !== steps.length || !parts.every((p, i) => withoutTint(library, p) === withoutTint(library, steps[i]))) continue;
    if (parts.every((p, i) => p.tint === steps[i].tint)) return sequence.name;
    // a tint that is asked for takes the place of all of a sequence's colors
    const worn = new Set(steps.map((s) => s.tint ?? bareColor(library, effectNamed(library, s.use)!.fire)));
    if (worn.size === 1) return `${sequence.name} tint=${tintWord(library, [...worn][0])}`;
  }
  return null;
}

/** Puts parts beside each other, as many as fit in a line. */
function fill(head: string, parts: string[], tail: string, indent: string, most = 56): string {
  let out = head;
  let wide = head.length;
  parts.forEach((part, i) => {
    const piece = part + (i < parts.length - 1 ? ',' : '');
    if (i && wide + 1 + piece.length > most) {
      out += '\n' + indent;
      wide = indent.length;
    } else if (i) {
      out += ' ';
      wide++;
    }
    out += piece;
    wide += piece.length;
  });
  return out + tail;
}

function blockLine(library: Library, step: Step, info: LibraryEffect, count: number): Way {
  const worn = step.tint ?? bareColor(library, info.fire);
  const parts = [`"name": "${library.id}:${info.name}"`];
  // a block file goes straight to Kiln, which knows no fire: it says every color
  if (worn !== '#ffffff') parts.push(`"tint": "${worn}"`);
  if (num(step.size) !== '1') parts.push(`"size": ${num(step.size)}`);
  // a block file starts at the feet, so it says where an effect of this kind belongs on a body
  const cast = info.where === 'cast' && !step.up;
  if (cast) parts.push('"slot": "rightHand"');
  const up = step.up || (cast ? 0 : info.up);
  if (up || step.side || step.ahead) parts.push(`"offset": [${num(step.side)}, ${num(up)}, ${num(step.ahead)}]`);
  if (step.for !== null) parts.push(`"seconds": ${round(step.for / 1000, 3)}`);
  const more = ([['speed', step.speed], ['brightness', step.brightness], ['count', count]] as const).filter(([, v]) => num(v) !== '1');
  if (more.length) parts.push(`"parameters": { ${more.map(([k, v]) => `"${k}": ${num(v)}`).join(', ')} }`);
  const notes = ['For mods without code. It goes wherever a block takes a "vfx".'];
  const lost = [step.at && 'the start', step.along !== null && step.fly === null && 'the place on the way', (step.yaw || step.pitch || step.spin) && 'the turn', (step.in || step.out) && 'the fades', step.fly !== null && 'the flight', step.keys && 'the keyframes'].filter((x) => typeof x === 'string');
  if (lost.length) notes.push(`This line leaves out ${lost.length > 1 ? `${lost.slice(0, -1).join(', ')} and ` : ''}${lost.at(-1)}: a block file has no word for that.`);
  if (info.where === 'beam') notes.push('In a block file a line keeps its 10 meters and points where the block points.');
  if (info.pitch) notes.push('A block file cannot turn an effect, so this one would stand upright there.');
  if (info.seconds === 0 && step.for === null) notes.push('This one runs until it is stopped: add "seconds", except on a status, which ends it.');
  if (num(count) !== num(step.count)) notes.push('"count" follows the speed, so that the loop keeps its density.');
  return { code: [{ title: 'In a block file', code: fill('"vfx": { ', parts, ' }', '         ') }], note: notes.join(' ') };
}

const projectFileOf = (library: Library, range: string, more = ''): Code => ({
  title: 'Your project file',
  code: `<PropertyGroup>\n  <KilnServices>Vfx;World</KilnServices>\n</PropertyGroup>\n<ItemGroup>\n  <KilnDependency Include="${library.id}" Version="${range}" />\n  <Reference Include="lib/${library.name}.dll" Private="false" />${more && `\n  ${more}`}\n</ItemGroup>`,
});
/** One member of the library's contract, as a mod's kiln.mod.json names it. */
const useOf = (library: Library, member: string, input: object, output: string, units: string) => ({
  id: `${library.id}:server.${member}`, major: 1, range: '^1.0', kind: 'call', role: 'authority', thread: 'serverTick', scope: 'world', effect: 'query', input, output, units,
});
const manifestLines = (needs: LibraryExport['needs'], uses: object[]): Code => ({
  title: 'kiln.mod.json',
  code: `"apiVersion": "${CONTRACT_API}",\n"gate": 1,\n"dependencies": {"kiln": ">=${needs.kiln}", ${needs.dependency}},\n"libraries": {"format": 1, "binding": 1, "uses": [\n  ${uses.map((u) => JSON.stringify(u)).join(',\n  ')}\n]}`,
});
const memberName = (member: string): string => member[0].toUpperCase() + member.slice(1);
/** How the library is asked: one place, somebody, two ends, or a flight from one to the other. */
function kindOf(where: readonly LibraryEffect['where'][], to: Given, first: Step): Kind {
  const alone = where.length === 1;
  if (alone && where[0] === 'bolt' && isFlying(where[0], first)) return 'fly';
  if (to === 'ends') return 'line';
  if (to === 'pair') return 'pair';
  // an orb or a cone alone is at home at a place too, and "at" takes somebody as well
  return to === 'somebody' && !(alone && (where[0] === 'orb' || where[0] === 'cone')) ? 'who' : 'at';
}
const chatLine = (typed: string, note: string): Way =>
  new TextEncoder().encode(typed).length > CHAT
    ? { code: [], note: `As a chat command this is longer than the ${CHAT} letters the game's chat takes.` }
    : { code: [{ title: "In the game's chat", code: typed }], note };

/** What the library has to be told about somebody's own effect (FxEffect there). What it took over from one of the library's stays. */
function entryOf(library: Library, step: Prepared): Record<string, unknown> {
  const { used, block } = step;
  const from = used.from === null ? undefined : effectNamed(library, used.from);
  const kept = from && from.where === used.where ? from : undefined;
  const seconds = from && same(used.block, from.block) ? from.seconds : lengthOf(block);
  return {
    // 0: until it is stopped; an hour is the most the library takes
    seconds: Number.isFinite(seconds) ? round(Math.min(3600, seconds), 3) : 0,
    where: used.where,
    // what is cast has no height of its own: it sits in the hand
    ...(kept && kept.up && used.where !== 'cast' ? { up: kept.up } : {}),
    ...(used.fire ? { fire: true } : {}),
    ...(from?.line && used.where !== 'beam' ? { line: true } : {}),
    ...(from?.pitch ? { pitch: from.pitch } : {}),
    ...(kept && kept.metres !== 1 ? { metres: kept.metres } : {}),
    ...(kept?.fade ? { fade: kept.fade } : {}),
    ...(!Number.isFinite(seconds) && isSteady(from?.name ?? null, (block.particles ?? []).map((l, i) => (step.keys[i] ? { shader: true } : l))) ? { steady: true } : {}),
  };
}

/** A project with effects of the author's own, or with keyframes: words cannot hold those, so they go into a file the library reads and, for
    own effects, into blocks of the mod. */
export function withFile(library: Library, project: Project, mod: string, item?: string): LibraryExport {
  const { steps: all, problems } = prepare(library, project);
  const gear = all.some((s) => s.step.on);
  const groups = all.some((s) => s.step.moment) ? momentGroups(all.map((s) => s.step)) : null;
  const least = groups ? MOMENTS_RANGE : GEAR_RANGE;
  const version = atLeast(library.version, gear ? least.slice(1) : OWN_VERSION), range = gear ? least : ownRange(version);
  const needs = { kiln: kilnNeeded(library), library: library.name, dependency: `"${library.id}": "${range}"` };
  const none = (note: string): Way => ({ code: [], note });
  const names = all.map((s) => libraryName(library, project, s.step.use));
  // what the library draws itself needs no checking here
  const found = problems.filter((p) => !all.some((s, i) => names[i] !== null && s.step.id === p.step));
  const tooMany = groups ? groups.some((g) => g.length > LIMITS.plays) : all.length > LIMITS.plays;
  if (!all.length || tooMany) {
    const why = none(tooMany ? `${library.name} plays ${LIMITS.plays} effects at once at most, and this has ${all.length}. Switch some off, or export it "on its own".` : 'There is nothing to export yet. Add an effect.');
    return { text: null, csharp: why, contract: why, block: why, game: why, needs, problems: found };
  }

  // the author's own effects, each once, and the motions, each once
  const own = new Map<string, string>();      // the name in the project -> the name in the mod
  // in a line of the file a name of the file wins over the library's, so it takes none of those
  const theirs = [...library.effects, ...library.sequences].map((e) => e.name);
  const entries: Record<string, unknown> = {}, blocks: Record<string, Effect> = {};
  const layered: { name: string; block: Effect; layers: NonNullable<Made['layers']> }[] = [];
  const motions: Record<string, StepKeys> = {};
  const parts = all.map((s, i) => {
    let name = names[i];
    if (name === null) {
      name = own.get(s.step.use) ?? freeName(cleanName(s.step.use, 'effect').toLowerCase(), [...own.values(), ...theirs]);
      if (!own.has(s.step.use)) {
        own.set(s.step.use, name);
        entries[name] = entryOf(library, s);
        blocks[name] = structuredClone(tidyNumbers(s.block));
        layered.push({ name, block: blocks[name], layers: s.names.map((layer, k) => ({ name: layer, keys: s.keys[k] })) });
      }
    }
    let motion: string | null = null;
    if (s.step.keys) {
      motion = Object.keys(motions).find((k) => same(motions[k], s.step.keys)) ?? freeName(cleanName(`${name}-motion`, 'motion').toLowerCase(), Object.keys(motions));
      motions[motion] = s.step.keys;
    }
    return { name, own: names[i] === null, motion, where: names[i] === null ? s.where : effectNamed(library, names[i]!)!.where, step: s.step };
  });

  const placed = parts.map((p) => ({ where: p.where, step: p.step })), reach = reachOf(placed), to = given(placed);
  const many = parts.length > 1, lone = gear || (!many && differsAlone(parts[0].where, parts[0].step, all[0].seconds));
  // as toLines does it: a line has no place on the way, and at the start a step has no need to say it
  const line = many && parts.some((p) => p.step.fly !== null || isLine(p.where));
  const steps = parts.map((p) => {
    const { along, fly } = p.step;
    const idle = reach === 'start' || reach === 'far' || (along !== null && (isLine(p.where) || (along <= 0 && !line && (p.where !== 'bolt' || fly !== null))));
    return idle ? { ...p, step: { ...p.step, along: null } } : p;
  });
  // in code a name of the mod's own needs its id; in the file it does not, so the file holds for any id
  const mine = (name: string): string => `${mod}:${name}`, bare = (name: string): string => name;
  const words = (p: (typeof steps)[number], i: number, id: (name: string) => string) =>
    stepWords(library, p.own ? id(p.name) : p.name, timed(p.step, p.where, parts[i].step)) +
    (many && !p.step.on && p.where === 'bolt' && parts[i].step.along === null && p.step.fly === null ? ' fly=20' : '') + (p.motion ? ` motion=${id(p.motion)}` : '');

  const slug = slugOf(project.name);
  const sequence = freeName(slug, [...Object.keys(entries), ...theirs]);
  const kind = kindOf(steps.map((p) => p.where), to, parts[0].step);
  const way = WAYS[kind];
  const play = many || lone ? mine(sequence) : words(steps[0], 0, mine);
  const flies = kind === 'fly' && !play.includes('fly=') ? ' fly=20' : '';

  const path = `glimmer/${slug}.json`;
  const sequences: Record<string, string[]> = {};
  const plays = [];
  if (item && groups) {
    for (const rows of groups) {
      const name = freeName(slug, [...Object.keys(entries), ...theirs, ...Object.keys(sequences)]);
      const start = Math.min(...rows.map((i) => steps[i].step.at));
      sequences[name] = rows.map((i) => {
        const p = steps[i];
        return words({ ...p, step: { ...p.step, at: p.step.at - start } }, i, bare);
      });
      const { moment } = steps[rows[0]].step;
      plays.push(moment ? { play: name, ...moment } : name);
    }
  } else if (many || lone) sequences[sequence] = steps.map((p, i) => words(p, i, bare));
  const file = {
    glimmerfx: 1,
    ...(Object.keys(sequences).length ? { sequences } : {}),
    ...(item && groups ? { gear: { [item]: plays.length === 1 ? plays[0] : plays } } : {}),
    ...(Object.keys(motions).length ? { motions } : {}),
    ...(own.size ? { effects: entries } : {}),
  };
  const text = `${pretty(file)}\n`;

  const modules: Taken[] = [];
  if (layered.some((l) => l.layers.some((x) => x.keys))) {
    if (Object.hasOwn(library.files, KEYS_TEMPLATE)) keyedModules(library, layered, modules);
    else found.push({ level: 'error', message: NO_MODULE });
  }
  const { files: taken, missing } = own.size ? filesOf(library, project, Object.values(blocks), modules) : { files: [], missing: [] };
  for (const lost of missing) found.push({ level: 'warn', message: `"${lost}" is not from the library: add it to your mod yourself.` });
  const block = own.size ? { path: `blocks/${slug}.json`, text: blockFile(blocks, `${project.name}: made with Glimmer, played with ${library.name}.`) } : null;
  const folders = ['glimmer', ...(block ? ['blocks'] : []), ...(['vfx', 'shaders'] as const).filter((d) => taken.some((t) => t.path.startsWith(`${d}/`)))];
  const listed = folders.length > 1 ? `${folders.slice(0, -1).join(', ')} and ${folders.at(-1)}` : folders[0];
  // a step without keys that is the library's own comes here for the contract alone, and there is nothing to download
  const copy = own.size || Object.keys(motions).length
    ? `Copy the folder${folders.length > 1 ? 's' : ''} ${listed} into your mod, beside kiln.mod.json.`
    : `Save the last text here as ${path} in your mod, beside kiln.mod.json.`;
  const readme = `${project.name}

Made with Glimmer, to be played with ${library.name} ${range.slice(1)} or newer.
${copy}
In your project file, so that the build takes the file along:
  ${COPY_LINE}
In your mod, once when it loads: Fx.AddFile("${path}");
Where the C# says "${mod}", write your mod's id.
${block ? `The license of ${library.name} is in LICENSE-${cleanName(library.name, 'library')}.txt. Keep it with what was copied from it.\n` : ''}`;
  const files: LibraryFiles = {
    slug, path, text, blocks: block, taken, readme,
    bytes: taken.reduce((n, t) => n + t.bytes, 0) + (block?.text.length ?? 0) + text.length + readme.length,
  };

  const ends = reach === 'far' ? `Everything here stands at the target: give it the target as "${way.takes}". ` : '';
  const stands = play.includes(`${mod}:`) ? ` "${mod}" in the C# stands for your mod's id.` : '';
  const csharp: Way = {
    code: [
      { title: 'Once, when your mod loads', code: `Fx.AddFile("${path}");` },
      { title: 'Wherever it should appear', code: `Fx.${way.call}("${play}", ${way.takes});` },
      { title: `${path}, in your mod's folder`, code: text },
      projectFileOf(library, range, COPY_LINE),
    ],
    note: `${ends}${way.hint} Write "using ${library.name};" at the top of the file. Your project needs ${library.name}.dll from version ${range.slice(1)} on: take it out of the library's package and put it in a folder "lib". In kiln.mod.json, under dependencies: ${needs.dependency}. ${copy}${stands}`,
  };

  const Member = memberName(way.member), api = `Kiln.Contracts.${contractClass(library.id)}.Server`;
  const uses = [useOf(library, 'addFile', { type: 'text', maxBytes: 256 }, 'bool', 'allAdded'), useOf(library, way.member, { fields: MEMBERS[way.member] }, 'i32', 'playNumber')];
  const contract: Way = {
    code: [
      manifestLines(needs, uses),
      { title: 'Your project file', code: `<ItemGroup>\n  <KilnLibraryReference Include="${library.id}.contract.json" />\n  ${COPY_LINE}\n</ItemGroup>` },
      {
        title: 'C#',
        code: `// once, when your mod loads\nvar add = Context.Libraries.Bind(${api}.AddFile);\nvar play = Context.Libraries.Bind(${api}.${Member});\n\n// from your own server tick: the file before the first play, then play as often as you like\nadd.TryCall(Context.Libraries.World, "${path}");\nplay.TryCall(Context.Libraries.World,\n    ("${play}${flies}", ${way.values}));`,
      },
      { title: `${path}, in your mod's folder`, code: text },
    ],
    note: `Without the DLL. Take ${library.id}.contract.json out of the library's package: kiln library add ${library.id}-${version}.kiln --out ${library.id}.contract.json. Bind once, and call from your own tick, not from a command or an event. ${copy}${stands}`,
  };
  if (new TextEncoder().encode(play + flies).length > 4096) {
    contract.code = [];
    contract.note = 'This text is longer than the 4096 bytes a contract call takes. Use C# with the DLL.';
  }
  const blockWay = gear ? none('Choose the item export to put the effect on gear.') : own.size
    ? none('A block file plays your own effect without the library: export it "on its own".')
    : many
      ? none('A block file plays one effect and cannot wait, so it cannot hold a sequence. Use one of the others, or export it "on its own".')
      : blockLine(library, steps[0].step, effectNamed(library, steps[0].name)!, countOf(library, effectOf(newProject(), library, steps[0].name)!, steps[0].step));
  const game = chatLine(`/fx ${play}${way.fx}${flies}`, `For admins. Only you see it. It works once your mod has read ${path}.`);
  return { text: play, csharp, contract, block: blockWay, game, needs, problems: found, files };
}

/** Everything a mod takes along to play it with the library. */
export async function zipLibrary(files: LibraryFiles, load: Load): Promise<{ name: string; bytes: Uint8Array }> {
  const entries = await libraryFiles(files.taken, load);
  if (files.blocks) entries[files.blocks.path] = strToU8(files.blocks.text);
  entries[files.path] = strToU8(files.text);
  entries['README.txt'] = strToU8(files.readme);
  return { name: `${files.slug}-with-glimmerfx.zip`, bytes: zipSync(entries) };
}

export function exportLibrary(library: Library, project: Project, modId = 'my-mod'): LibraryExport {
  if (project.steps.some((s) => !s.off && (s.on || s.keys || (ownOf(project, s.use) && libraryName(library, project, s.use) === null)))) return withFile(library, project, modIdOf(modId));
  const { steps: named, problems } = toLines(library, project);
  const placed = named.map((step) => ({ where: effectNamed(library, step.use)!.where, step })), reach = reachOf(placed), to = given(placed);
  // where all stand at one end, that is the one place there is
  const steps = reach === 'start' || reach === 'far' ? named.map((s) => ({ ...s, along: null })) : named;
  const where = steps.map((s) => effectNamed(library, s.use)!.where);
  const many = steps.length > 1;
  const lone = steps.length === 1 && differsAlone(where[0], named[0], effectNamed(library, named[0].use)!.seconds);
  const lines = steps.map((s, i) => stepWords(library, s.use, timed(s, where[i], named[i])));
  const range = (lone ? ownRange : versionRange)(library.version);
  const needs = { kiln: kilnNeeded(library), library: library.name, dependency: `"${library.id}": "${range}"` };
  const none = (note: string): Way => ({ code: [], note });
  if (!steps.length) {
    const why = none(`There is nothing here that ${library.name} has. Export your own effects "on its own".`);
    return { text: null, csharp: why, contract: why, block: why, game: why, needs, problems };
  }

  if (steps.length > LIMITS.plays) {
    const why = none(`${library.name} plays ${LIMITS.plays} effects at once at most, and this has ${steps.length}. Switch some off, or export it "on its own".`);
    return { text: null, csharp: why, contract: why, block: why, game: why, needs, problems };
  }

  const kind = kindOf(where, to, named[0]);
  const way = WAYS[kind];
  // in a play with others a bolt has to be told to fly
  const all = lines.map((line, i) => (many && where[i] === 'bolt' && named[i].along === null && named[i].fly === null ? `${line} fly=20` : line));
  const short = many ? shortFor(library, steps) : null;
  const mine = `${modIdOf(modId)}:${slugOf(project.name)}`;
  const play = lone ? mine : short ?? all.join('; ');
  const flies = kind === 'fly' && !play.includes('fly=') ? ' fly=20' : '';

  const csharpNote = `${reach === 'far' ? `Everything here stands at the target: give it the target as "${way.takes}". ` : ''}${way.hint} Write "using ${library.name};" at the top of the file. Your project needs ${library.name}.dll: take it out of the library's package and put it in a folder "lib". In kiln.mod.json, under dependencies: ${needs.dependency}`;
  const add = lone || (many && !short);
  const projectFile = projectFileOf(library, range);
  const csharp: Way = {
    code: [
      ...(add
        ? [
            { title: 'Once, when your mod loads', code: `Fx.Add("${mine}",\n${all.map((l) => `    "${l}"`).join(',\n')});` },
            { title: 'Wherever it should appear', code: `Fx.${way.call}("${mine}", ${way.takes});` },
          ]
        : [{ title: 'Wherever it should appear', code: `Fx.${way.call}("${play}", ${way.takes});` }]),
      projectFile,
    ],
    note: short ? `${library.name} has it under this name. ${csharpNote}` : lone ? `Keep the Fx.Add: without it, this would not stand or fade in the game as it does here. ${csharpNote}` : csharpNote,
  };

  const Member = memberName(way.member);
  // the contract cannot add a sequence, but it can read a file with one
  const contract: Way = lone ? withFile(library, project, modIdOf(modId)).contract : {
    code: [
      manifestLines(needs, [useOf(library, way.member, { fields: MEMBERS[way.member] }, 'i32', 'playNumber')]),
      { title: 'Your project file', code: `<ItemGroup>\n  <KilnLibraryReference Include="${library.id}.contract.json" />\n</ItemGroup>` },
      {
        title: 'C#',
        code: `// once, when your mod loads\nvar play = Context.Libraries.Bind(Kiln.Contracts.${contractClass(library.id)}.Server.${Member});\n\n// from your own server tick\nplay.TryCall(Context.Libraries.World,\n    ("${play}${flies}", ${way.values}));`,
      },
    ],
    note: `Without the DLL. Take ${library.id}.contract.json out of the library's package: kiln library add ${library.id}-${library.version}.kiln --out ${library.id}.contract.json. Bind once, and call from your own tick, not from a command or an event.`,
  };
  if (new TextEncoder().encode(play + flies).length > 4096) {
    contract.code = [];
    contract.note = 'This text is longer than the 4096 bytes a contract call takes. Use C# with the DLL.';
  }

  const block: Way = many
    ? none('A block file plays one effect and cannot wait, so it cannot hold a sequence. Use one of the others, or export it "on its own".')
    : blockLine(library, steps[0], effectNamed(library, steps[0].use)!, countOf(library, effectOf(newProject(), library, steps[0].use)!, steps[0]));

  const typed = `/fx ${play}${way.fx}${flies}`;
  // the command knows no bodies for its two ends, only places in the air
  const apart = way.fx === ' line' && !steps.some((s, i) => crosses(where[i], s));
  const game = chatLine(typed, `For admins. Only you see it.${lone ? ' It works once your mod has added it.' : ''}${apart ? ' Both ends are in front of you here, at the height of your chest.' : ''}`);
  return { text: play, csharp, contract, block, game, needs, problems };
}
