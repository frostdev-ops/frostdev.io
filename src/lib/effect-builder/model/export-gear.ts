// The item compiler starts with a right-handed axe. Anything it cannot express goes through GlimmerFX.
import { strToU8, zipSync } from 'fflate';
import type { Library, Project, Spot, Step } from '../types.ts';
import { withFile, GEAR_RANGE, GUARD_KILN, GUARD_RANGE, MOMENTS_RANGE } from './export-library.ts';
import { baked, filesOf, keyedModules, later, libraryFiles, make, type Load, type Made, type Taken } from './export-own.ts';
import { blockFile, inline, pretty } from './format.ts';
import { ITEM_TYPES, kindOf, socketsOf, weaponOf, type GearType } from './gear.ts';
import { answersGuard } from './moments.ts';
import { isName, slugOf } from './names.ts';
import { prepare } from './prepare.ts';
import { stageOf } from './staging.ts';
import { round, same } from './values.ts';

export const GEAR_TYPES = { ...ITEM_TYPES, weapon: 'Right-hand weapon', daggers: 'Dagger or paired daggers' };
export const COPY_FILES = 'Copy the files into your mod, beside kiln.mod.json or your project file (.csproj).';
const NEXT_STEP = "Next, install your mod and GlimmerFX on the server and on each player's PC. Start the server and use the item. If nothing shows, the server's log says why. As an admin, type /fx worn to see the names and IDs of what you wear.";
export const PROJECT_FILES = '<None Update="glimmer/**" CopyToOutputDirectory="PreserveNewest" />';
export const projectDependency = (id: string, range = GEAR_RANGE) => `<KilnDependency Include="${id}" Version="${range}" />`;

export function itemType(project: Project): GearType {
  const on = project.steps.find((s) => !s.off && s.on)?.on, actor = stageOf(project).caster;
  if (on === 'back' && actor?.holds.some(([, id]) => id === 'plain:glider')) return 'glider';
  if (on && on !== 'weapon') return kindOf(on);
  const at = socketsOf('weapon', actor), item = weaponOf(actor);
  if (at.length === 2 || item === 'dagger') return 'daggers';
  return at[0] === 'left_hand' ? item === 'heavy' ? 'heavy' : 'bow' : 'weapon';
}

export interface GearExport {
  range: string;
  /** The Kiln this needs beyond what GlimmerFX asks for itself. */
  kiln: string | null;
  slug: string;
  blocks: { path: string; text: string } | null;
  file: { path: string; text: string } | null;
  taken: Taken[];
  vfx: { name: string; offset: Spot } | null;
  why: string;
  csharp: string;
  readme: string;
}

const at = (s: Step): Spot => [s.side, s.up, s.ahead];
/** A fixed layer has to supply the common origin. Moving it would replace its shader or change its orbit. */
const fixed = (m: Made) => m.block.light || m.block.particles?.some((l) => l.shader) || m.layers?.some(({ keys }) => keys?.around || keys?.vary);

function oneBlock(library: Library, project: Project, kind: GearType): Made | string {
  if (kind !== 'weapon') return 'Kiln can put one effect on a weapon in the right hand only.';
  const { steps, problems } = prepare(library, project), all = baked(steps, problems);
  if (!all.length) return 'Add a visible effect first.';
  for (const m of all) {
    const s = m.steps[0].step;
    if (s.on !== 'weapon') return "The item's own effect can only sit on the weapon.";
    if (s.keys || s.yaw || s.pitch || s.spin) return "The item's own effect can't turn or play step keys.";
    if (s.in || s.out || s.for !== null) return 'A step with its own fade or end needs GlimmerFX.';
    if (Object.keys(m.parameters).length) return "A layer needs settings that the item's own effect can't take.";
    if (s.at && m.block.light) return "A light on the item can't start late.";
  }
  const origin = at((all.find(fixed) ?? all[0]).steps[0].step);
  for (const m of all) {
    const part = m.steps[0], s = part.step, pos = at(s);
    if (!same(pos, origin)) {
      if (fixed(m)) return 'Two lights or layers with their own motion need different places.';
      const by = pos.map((n, i) => round(n - origin[i]));
      for (const l of m.layers ?? []) {
        const keys = l.keys ?? {}, track = keys.place ?? [{ at: 0, to: [0, 0, 0] }];
        const place = track.map((k) => ({ ...k, to: k.to.map((v, i) => round(v + by[i])) as Spot }));
        if (place.some((k) => k.to.some((v) => Math.abs(v) > 64))) return 'These layers sit too far apart for one effect.';
        l.keys = { ...keys, place };
      }
    }
    m.steps = [{ ...part, info: undefined, step: { ...s, side: origin[0], up: origin[1], ahead: origin[2] } }];
    if (all.length === 1 && s.at && m.block.particles) m.block.particles = m.block.particles.map((layer) => later(layer, s.at));
  }
  const { made, why } = make(all, slugOf(project.name), false);
  return made.length === 1 ? made[0] : why;
}

/** The page has no game catalog. Leave exact keys and the item of another mod alone, and mark a name as the one players see. */
export function gameKey(text: string): string {
  const s = text.trim();
  return !s || s.startsWith('game:') || /^(?:\d+|0[xX][\da-fA-F]+|[a-z\d-]+:\S+)$/.test(s) || (s.includes('_') && !/\s/.test(s)) ? s : 'game:' + s;
}

/** The files in a mod and the lines the author adds. Keep these texts in step with glimmer-doc/gear.rs. */
export function exportGear(library: Library, project: Project, name: string, kind = itemType(project),
  { pieces = [], need = null, game }: { pieces?: string[]; need?: number | null; game?: string } = {}): GearExport | string {
  const prefix = kind === 'set' || kind === 'type' ? kind + ':' : '';
  name = name.trim();
  if (prefix && name.startsWith(prefix)) name = name.slice(prefix.length);
  const bad = (s: string) => !s.trim() || new TextEncoder().encode(s).length > 256 || /[\p{Cc}"\\/;>]/u.test(s);
  if (bad(name) || (prefix && !isName(name))) return "Give the item's name in the mod, such as ember-blade.";
  if (!prefix && /^(set|type):/.test(name)) return 'Choose A whole set or A type of armor and enter its name.';
  if (name.startsWith('slot:') && !/^slot:(head|chest|hands|legs|feet|weapon|shield|glider)$/.test(name)) return 'Choose a place like slot:chest or slot:glider.';
  if (kind === 'set' && (!pieces.length || (need !== null && (!Number.isInteger(need) || need < 1 || need > pieces.length)))) return 'List the pieces in the set and choose how many you need.';
  if (prefix && pieces.some(bad)) return 'Give each piece a name, such as swan-coat.';
  const item = prefix + name, slug = slugOf(project.name), steps = project.steps.filter((s) => !s.off);
  const title = prefix ? undefined : game;
  const newer = !!prefix || kind === 'glider' || item.includes('*') || item.startsWith('slot:') || item.startsWith('game:') || steps.some((s) => s.moment);
  const guard = answersGuard(steps), kiln = guard ? `>=${GUARD_KILN}` : null;
  const range = guard ? GUARD_RANGE : newer ? MOMENTS_RANGE : GEAR_RANGE;
  if (!steps.some((s) => s.on)) return 'Choose what the effect sits on first.';
  if (steps.some((s) => !s.on)) return 'Choose Sits on for each step, or switch the other steps off.';
  const made = newer ? `This effect needs GlimmerFX ${range.slice(1)}${guard ? ` and Kiln ${GUARD_KILN}` : ''}.` : title !== undefined ? 'A game item needs GlimmerFX.' : oneBlock(library, project, kind);
  if (typeof made !== 'string') {
    const offset = at(made.steps[0].step);
    // Zero would leave the axe's light 80 cm up.
    if (!offset[1]) offset[1] = 0.000001;
    const vfx = { name: slug, offset }, modules: Taken[] = [];
    keyedModules(library, [made], modules);
    const { files: taken, missing } = filesOf(library, project, [made.block], modules);
    if (missing.length) return `Add ${missing[0]} to the project before exporting.`;
    const blocks = { path: `blocks/${slug}.json`, text: blockFile({ [slug]: made.block }, `${project.name}: made with Glimmer.`) };
    const why = 'This should work with Kiln alone.';
    const readme = `${why}
${COPY_FILES} Keep the license.
Add vfx to the visual of ${item} and keep its other fields.
${inline({ visual: { vfx } })}
`;
    return { slug, range, kiln, blocks, taken, vfx, file: null, why, csharp: '', readme };
  }
  const out = withFile(library, project, 'my-mod', item), error = out.problems.find((p) => p.level === 'error');
  if (error || !out.files) return error?.message ?? out.csharp.note;
  const { path, text, blocks, taken } = out.files;
  const data = JSON.parse(text), sequence = Object.keys(data.sequences ?? {})[0];
  if (!sequence) return 'There is no play to put on this item.';
  data.gear ??= { [item]: sequence };
  if (kind === 'set') data.sets = { [name]: need === null ? pieces : { pieces, need } };
  if (kind === 'type' && pieces.length) data.types = { [name]: pieces };
  const file = { path, text: pretty(data) + '\n' };
  const csharp = `Fx.AddFile("${path}");` + (newer ? '' : `\nFx.Wear("${item}", "${sequence}");`);
  const about = title === undefined ? '' : item.startsWith('game:') ? `For every piece named ${title}.\n`
    : item === title ? `For ${item}.\n` : `For ${title} (${item}).\n`;
  const readme = `${about}${made}
${COPY_FILES} Keep any license.
In kiln.mod.json add "${library.id}": "${range}"${kiln ? ` and "kiln": "${kiln}"` : ''} under dependencies. If your mod has no kiln.mod.json, add this to an ItemGroup of your project file instead:
${projectDependency(library.id, range)}${kiln ? '\n' + projectDependency('kiln', kiln) : ''}
Every project file also needs this line in an ItemGroup, so that the build takes the files along:
${PROJECT_FILES}
The gear entry should play the effect without code.${newer ? '\n' + NEXT_STEP : ' To register it by hand instead, omit gear and use\n' + csharp}
`;
  return { slug, range, kiln, blocks, file, taken, vfx: null, why: made, csharp, readme };
}

export async function zipGear(out: GearExport, load: Load): Promise<{ name: string; bytes: Uint8Array }> {
  const entries = await libraryFiles(out.taken, load);
  for (const file of [out.file, out.blocks]) if (file) entries[file.path] = strToU8(file.text);
  entries['README.txt'] = strToU8(out.readme);
  return { name: `${out.slug}.zip`, bytes: zipSync(entries) };
}
