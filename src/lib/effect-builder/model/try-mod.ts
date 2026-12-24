// A small mod without any code that shows the project in the game: an ability block, cast with a key or a chat command, whose
// effect blocks play the VFX. All of it starts at once, so each step's start is written into its layers as their delay.
import { strToU8, zipSync } from 'fflate';
import type { Effect, Library, Project } from '../types.ts';
import { tidyNumbers, type Problem } from './block.ts';
import { bakedStep, DEMO, exportOwn, filesOf, keyedModules, libraryFiles, placeOf, vfxOf, type Load, type Made, type OwnExport, type Taken } from './export-own.ts';
import { blockFile } from './format.ts';
import { KEYS_TEMPLATE } from './keys.ts';
import { isFlying, kilnNeeded, METRES, onBody } from './library.ts';
import { cleanName, freeName, slugOf } from './names.ts';
import { prepare } from './prepare.ts';
import { round } from './values.ts';

/** How far in front of the player what does not sit on a body appears, in metres. */
const AHEAD = 5;

export interface TryMod {
  /** "try-ember-gate.kiln" */
  name: string;
  id: string;
  key: string;
  /** typed in chat as "/<command>" */
  command: string;
  manifest: string;
  blocks: { path: string; text: string };
  readme: string;
  files: OwnExport['files'];
  notes: string[];
  problems: Problem[];
}

export function planTry(library: Library, project: Project, options: { key?: string } = {}): TryMod | null {
  const own = exportOwn(library, project);
  if (!own) return null;
  const { steps, problems } = prepare(library, project);
  const key = /^[A-Za-z0-9+]{1,30}$/.test(options.key ?? '') ? options.key! : 'F8';
  const slug = slugOf(project.name).replace(/[^a-z0-9-]+/g, '-');
  const id = `try-${slug}`.slice(0, 60);
  const notes: string[] = [];
  const effects: Record<string, Effect> = {};
  const layered: { name: string; block: Effect; layers: Made['layers'] }[] = [];
  const shows: Record<string, unknown>[] = [];

  if (steps.some((s) => s.step.keys)) notes.push('The keyframes of a whole effect are left out here: they take code.');
  for (const step of steps) {
    // without the code that would change its color, a step wears its own
    const { block, parameters, layers } = bakedStep({ ...step, step: { ...step.step, keys: undefined } });
    const at = step.step.at;
    if (at && block.light) {
      delete block.light;
      notes.push(`The light of "${step.step.use}" is left out here: a block cannot make a light wait.`);
    }
    if (!block.particles?.length && !block.light) continue;
    if (at) block.particles = block.particles!.map((l) => ({ ...l, delay: round((l.delay ?? 0) + at / 1000) }));
    const name = steps.length === 1 ? slug : freeName(cleanName(`${slug}-${step.step.use}`, slug).toLowerCase(), Object.keys(effects));
    effects[name] = tidyNumbers(block);
    layered.push({ name, block: effects[name], layers });
    const made: Made = { name, block, parameters, steps: [step] };
    const { offset } = placeOf(step, true);
    const body = onBody(step.where);
    const ahead = offset[2] + (body ? 0 : AHEAD) + (step.step.along ?? 0) * METRES;
    const shown = vfxOf(made);
    if (offset[0] || offset[1] || ahead) shown.offset = [offset[0], offset[1], ahead].map((v) => round(v));
    // what belongs on a body goes with it, the rest stays where it happened
    if (!body) shown.attach = false;
    if (shown.seconds !== undefined) shown.seconds = round((at + (step.step.for ?? DEMO * 1000)) / 1000);
    shows.push({ vfx: shown });
  }
  if (!shows.length) return null;
  if (steps.some((s) => s.line)) notes.push('A line keeps its 10 meters here and points where you look.');
  if (steps.some((s) => isFlying(s.where, s.step))) notes.push('Nothing flies here: that takes code.');

  const modules: Taken[] = [];
  if (Object.hasOwn(library.files, KEYS_TEMPLATE)) keyedModules(library, layered, modules);

  const title = project.name;
  const manifest =
    JSON.stringify(
      {
        id,
        name: `Try ${title}`,
        version: '1.0.0',
        description: `Shows the effect "${title}" when you press ${key} or type /${id} in the chat.`,
        apiVersion: '0.2',
        side: 'both',
        clients: 'mod',
        dependencies: { kiln: `>=${kilnNeeded(library)}` },
      },
      null,
      2,
    ) + '\n';
  const abilities = { show: { name: `Show ${title}`, key, command: id, cooldown: 1, delivery: { type: 'self', effects: shows } } };
  const blocks = { path: `blocks/${slug}.json`, text: blockFile(effects, `${title}: a mod to try the effect.`, { abilities }) };
  const license = `LICENSE-${cleanName(library.name, 'library')}.txt`;
  const readme = `Try ${title}

A mod without code that shows the effect. Install the .kiln file with the Kiln launcher, on the server too when you play on
one. In the game press ${key} or type /${id} in the chat.
${notes.length ? '\n' + notes.join('\n') + '\n' : ''}
The effects come from ${library.name} ${library.version}. Its license is in ${license}.
`;
  const { files: all } = filesOf(library, project, Object.values(effects), modules);
  const files = all.filter((f) => !f.path.endsWith('.hlsl'));
  return { name: `${id}.kiln`, id, key, command: id, manifest, blocks, readme, files, notes, problems };
}

export async function zipTry(plan: TryMod, load: Load): Promise<{ name: string; bytes: Uint8Array }> {
  const entries = await libraryFiles(plan.files, load);
  entries['kiln.mod.json'] = strToU8(plan.manifest);
  entries[plan.blocks.path] = strToU8(plan.blocks.text);
  entries['README.txt'] = strToU8(plan.readme);
  return { name: plan.name, bytes: zipSync(entries) };
}
