// The project for a mod that uses the library: its words, C# with and without the DLL, a block file's line and the chat command.
// The rules are the ones of the library's own gallery (gallery/src/text.js).
import type { Library, LibraryEffect, Project, Step } from '../types.ts';
import { LIMITS, type Problem } from './block.ts';
import { countOf } from './advice.ts';
import { bareColor, contractClass, crosses, effectNamed, isFlying, kilnNeeded, onBody, reachOf, tintWord } from './library.ts';
import { modIdOf, slugOf } from './names.ts';
import { effectOf, newProject } from './project.ts';
import { num, round } from './values.ts';
import { fromText, stepWords, toLines } from './words.ts';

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
}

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
  const lost = [step.at && 'the start', step.along !== null && step.fly === null && 'the place on the way', (step.yaw || step.pitch || step.spin) && 'the turn', (step.in || step.out) && 'the fades', step.fly !== null && 'the flight'].filter((x) => typeof x === 'string');
  if (lost.length) notes.push(`This line leaves out ${lost.length > 1 ? `${lost.slice(0, -1).join(', ')} and ` : ''}${lost.at(-1)}: a block file has no word for that.`);
  if (info.where === 'beam') notes.push('In a block file a line keeps its 10 meters and points where the block points.');
  if (info.pitch) notes.push('A block file cannot turn an effect, so this one would stand upright there.');
  if (info.seconds === 0 && step.for === null) notes.push('This one runs until it is stopped: add "seconds", except on a status, which ends it.');
  if (num(count) !== num(step.count)) notes.push('"count" follows the speed, so that the loop keeps its density.');
  return { code: [{ title: 'In a block file', code: fill('"vfx": { ', parts, ' }', '         ') }], note: notes.join(' ') };
}

export function exportLibrary(library: Library, project: Project, modId = 'my-mod'): LibraryExport {
  const { steps: named, problems } = toLines(library, project);
  const reach = reachOf(named.map((step) => ({ where: effectNamed(library, step.use)!.where, step })));
  // where all stand at one end, that is the one place there is
  const steps = reach === 'start' || reach === 'far' ? named.map((s) => ({ ...s, along: null })) : named;
  const lines = steps.map((s) => stepWords(library, s.use, s));
  const range = versionRange(library.version);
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

  const where = steps.map((s) => effectNamed(library, s.use)!.where);
  const many = steps.length > 1;
  const kind: Kind = !many && where[0] === 'bolt' && isFlying(where[0], named[0]) ? 'fly' : reach === 'both' ? 'line' : reach === 'pair' ? 'pair'
    : (many ? where.some(onBody) : where[0] === 'aura' || where[0] === 'cast') ? 'who' : 'at';
  const way = WAYS[kind];
  // in a play with others a bolt has to be told to fly
  const all = lines.map((line, i) => (many && where[i] === 'bolt' && named[i].along === null && named[i].fly === null ? `${line} fly=20` : line));
  const short = many ? shortFor(library, steps) : null;
  const play = short ?? all.join('; ');
  const flies = kind === 'fly' && !play.includes('fly=') ? ' fly=20' : '';

  const mine = `${modIdOf(modId)}:${slugOf(project.name)}`;
  const csharpNote = `${reach === 'far' ? `Everything here stands at the target: give it the target as "${way.takes}". ` : ''}${way.hint} Write "using ${library.name};" at the top of the file. Your project needs ${library.name}.dll: take it out of the library's package and put it in a folder "lib". In kiln.mod.json, under dependencies: ${needs.dependency}`;
  const add = many && !short;
  const projectFile = {
    title: 'Your project file',
    code: `<PropertyGroup>\n  <KilnServices>Vfx;World</KilnServices>\n</PropertyGroup>\n<ItemGroup>\n  <KilnDependency Include="${library.id}" Version="${range}" />\n  <Reference Include="lib/${library.name}.dll" Private="false" />\n</ItemGroup>`,
  };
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
    note: short ? `${library.name} has it under this name. ${csharpNote}` : csharpNote,
  };

  const member = `${library.id}:server.${way.member}`;
  const uses = {
    id: member, major: 1, range: '^1.0', kind: 'call', role: 'authority', thread: 'serverTick', scope: 'world', effect: 'query',
    input: { fields: MEMBERS[way.member] }, output: 'i32', units: 'playNumber',
  };
  const Member = way.member[0].toUpperCase() + way.member.slice(1);
  const contract: Way = {
    code: [
      {
        title: 'kiln.mod.json',
        code: `"apiVersion": "${CONTRACT_API}",\n"gate": 1,\n"dependencies": {"kiln": ">=${needs.kiln}", ${needs.dependency}},\n"libraries": {"format": 1, "binding": 1, "uses": [\n  ${JSON.stringify(uses)}\n]}`,
      },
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
  const game: Way =
    new TextEncoder().encode(typed).length > CHAT
      ? none(`As a chat command this is longer than the ${CHAT} letters the game's chat takes.`)
      : { code: [{ title: "In the game's chat", code: typed }], note: `For admins. Only you see it.${apart ? ' Both ends are in front of you here, at the height of your chest.' : ''}` };
  return { text: play, csharp, contract, block, game, needs, problems };
}
