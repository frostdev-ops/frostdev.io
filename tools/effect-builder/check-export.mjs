// Unpacks what the two exports give into mod folders and lets Kiln's own reader judge them.
//
//   KILN_VFXCOOK=<kiln-vfxcook> node --experimental-strip-types tools/effect-builder/check-export.mjs [--keep]
//
// KILN_BLOCKS_SCHEMA=<schema/kiln-blocks.schema.json of the same Kiln> also checks the block files, the "vfx" lines and the
// manifests against Kiln's schemas. The other schemas have to lie beside that file.
// EFFECT_LIBRARY=<folder> reads a library's source folder instead of what the importer wrote below public/.
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { parse } from 'jsonc-parser';
import { unzipSync } from 'fflate';
import * as m from '../../src/lib/effect-builder/model/index.ts';
import { library, load } from '../../src/lib/effect-builder/model/testlib.mjs';

const cook = process.env.KILN_VFXCOOK;
if (!cook || !library) {
  console.error(!cook ? 'name the reader in KILN_VFXCOOK' : 'there is no library: import one, or name its folder in EFFECT_LIBRARY');
  process.exit(2);
}

// ---- the projects ----------------------------------------------------------------------------------------------------------
const cases = [];
const add = (name, project) => cases.push([name, m.renameProject(project, name)]);
const words = (name, text) => add(name, m.fromText(library, text).project);
for (const effect of library.effects) words(effect.name, effect.name);
// with every number changed, so that they are written into the layers
for (const effect of library.effects) words(`${effect.name}-frost`, `${effect.name} tint=frost size=1.7 speed=0.6 brightness=1.4 count=0.4`);
for (const effect of library.effects) words(`${effect.name}-fire`, `${effect.name} tint=fire count=3`);
for (const sequence of library.sequences) {
  words(`${sequence.name}-ready`, sequence.name);
  words(`${sequence.name}-poison`, `${sequence.name} tint=poison size=2`);
}
words('together', 'ground-smoke; ground-frost at=200; ground-thorns at=900');
words('apart', 'ground-sigil; hit-star at=300 up=2; bolt-flame fly=15 arc=2 at=400 > blast-flame; aura-motes for=3000');

// from nothing: an effect of one's own with every kind of value a layer can have
{
  let p = m.newEffect(m.newProject(), library, 'nothing').project;
  p = m.addStep(p, 'nothing').project;
  add('from-nothing', p);
  const curve = { keys: [[0, 0], [0.5, 1], [1, 0]] };
  const shapes = ['point', { sphere: 1 }, { shell: 1 }, { hemisphere: 2, inner: 1 }, { box: [1, 2, 3] }, { disc: 2, inner: 0.5 }, { ring: 1 }, { line: 3 }];
  for (const [i, shape] of shapes.entries()) {
    p = m.addLayer(p, 'nothing', {
      rate: 20, maxCount: 400, delay: 0.1 * i, duration: 1, loop: true, lifetime: [0.2, 1], speed: [-1, 2], spread: { cone: 30 }, shape,
      gravity: -2, drag: 1, acceleration: [0, 1, 0], size: curve, alpha: { linear: [1, 0] }, color: { keys: [[0, '#fff'], [1, '#ff0000']] },
      intensity: 2, emissive: 0.5, lit: i % 2 === 0, blend: i % 2 ? 'alpha' : 'additive', texture: 'vfx/glow.png', sampler: 'clamp',
      flipbook: { columns: 2, rows: 2, fps: 12 }, mesh: 'quad', faceCamera: true, align: 'velocity', stretch: 0.1, roll: [0, 6], spin: [-1, 1], depthFade: 0.3,
    });
  }
  p = m.addLayer(p, 'nothing', { burst: 5, size: [1, 2, 0.5], color: ['#112233', '#445566'], mesh: 'quad-xz', spawnRadius: 2, spread: 'outward' });
  p = m.setLight(p, 'nothing', { color: '#ffaa00', radius: 6, brightness: 3, lifetime: 2, fadeIn: 0.1, fadeOut: 0.5, fog: 0.5, flicker: 0.3, offset: [0, 1, 0] });
  add('from-nothing-full', p);
  add('from-nothing-changed', m.updateStep(p, p.steps[0].id, { tint: '#40ffa0', size: 2, speed: 3, count: 1.5, brightness: 0.5, at: 500 }));
}

// ---- unpacked ----------------------------------------------------------------------------------------------------------------
const root = mkdtempSync(join(tmpdir(), 'effects-check-'));
const write = (folder, path, data) => {
  mkdirSync(dirname(join(folder, path)), { recursive: true });
  writeFileSync(join(folder, path), data);
};
const manifest = (id) => JSON.stringify({ id, name: id, version: '1.0.0', apiVersion: '0.2', side: 'both', clients: 'mod', dependencies: { kiln: `>=${m.kilnNeeded(library)}` } });

// The pictures are big and the same in every zip: the zips get a stand-in, and each file is read once, after all of them.
const standIn = async () => new Uint8Array(1);
const from = new Map();

const failed = [];
// Kiln's schemas of a block file and of a manifest, when they are named. Each points into others that lie beside it.
let schema = null;
if (process.env.KILN_BLOCKS_SCHEMA) {
  const { default: Ajv } = await import('ajv/dist/2020.js');
  const ajv = new Ajv({ strict: false, allErrors: false, validateFormats: false });
  const read = (file) => JSON.parse(readFileSync(join(dirname(process.env.KILN_BLOCKS_SCHEMA), file), 'utf8'));
  const seen = new Set();
  const beside = (value) => {
    for (const [, file] of JSON.stringify(value).matchAll(/"\$ref":"([\w.-]+\.schema\.json)/g)) {
      if (seen.has(file)) continue;
      seen.add(file);
      const other = read(file);
      beside(other);
      ajv.addSchema(other, other.$id ? undefined : file);
    }
  };
  const compile = (file) => {
    const main = read(file);
    seen.add(main.$id);
    beside(main);
    return ajv.compile(main);
  };
  schema = { blocks: compile('kiln-blocks.schema.json'), manifest: compile('kiln.mod.schema.json') };
}
const valid = (name, what, kind, value) => {
  const judge = schema?.[kind];
  if (judge && !judge(value)) failed.push(`${name}: ${what} is not what the schema says: ${judge.errors[0].instancePath} ${judge.errors[0].message}`);
};
/** A "vfx" line as an export writes it, where a block file would have it. */
const inStatus = (line) => ({ format: 1, statuses: { s: { name: 'S', seconds: 5, kind: 'buff', ...parse(`{${line}}`) } } });

/** For each kind of export, every file it wrote, by path. */
const unpacked = { own: new Map(), try: new Map() };
const count = { own: 0, try: 0 };
for (const [name, project] of cases) {
  const own = m.exportOwn(library, project);
  if (!own) {
    // a color can leave nothing to draw: the export says so
    if (!m.advise(library, project).length && !name.endsWith('-fire')) failed.push(`${name}: nothing to export`);
    continue;
  }
  for (const file of own.files) from.set(file.path, file.from);
  for (const [path, data] of Object.entries(unzipSync((await m.zipOwn(own, standIn)).bytes))) unpacked.own.set(path, data);
  valid(name, own.blocks.path, 'blocks', parse(own.blocks.text));
  for (const ref of own.refs) valid(name, 'a "vfx" line of the export on its own', 'blocks', inStatus(ref.code));
  for (const line of m.exportLibrary(library, project).block.code) valid(name, 'the "vfx" line with the library', 'blocks', inStatus(line.code));
  count.own++;
  const plan = m.planTry(library, project);
  if (!plan) {
    failed.push(`${name}: no mod to try it`);
    continue;
  }
  const files = unzipSync((await m.zipTry(plan, standIn)).bytes);
  for (const [path, data] of Object.entries(files)) if (path !== 'kiln.mod.json') unpacked.try.set(path, data);
  valid(name, plan.blocks.path, 'blocks', parse(plan.blocks.text));
  valid(name, 'kiln.mod.json of the mod to try it', 'manifest', JSON.parse(plan.manifest));
  count.try++;
}

const bytes = new Map();
for (const files of Object.values(unpacked)) {
  for (const path of files.keys()) {
    if (!from.has(path)) continue;
    if (!bytes.has(path)) bytes.set(path, await load(from.get(path)));
    files.set(path, bytes.get(path));
  }
}

// ---- judged ------------------------------------------------------------------------------------------------------------------
// One mod can only register so many effects beside the game's own, so the block files are shared out over a few mods.
const MOST = 300;
const decoder = new TextDecoder();
for (const [kind, files] of Object.entries(unpacked)) {
  const batches = [{ blocks: [], effects: 0 }];
  const rest = [];
  for (const [path, data] of files) {
    if (!path.startsWith('blocks/')) {
      rest.push([path, data]);
      continue;
    }
    const effects = Object.keys(parse(decoder.decode(data)).vfx ?? {}).length;
    if (batches.at(-1).effects + effects > MOST) batches.push({ blocks: [], effects: 0 });
    batches.at(-1).blocks.push([path, data]);
    batches.at(-1).effects += effects;
  }
  for (const [i, batch] of batches.entries()) {
    const folder = join(root, `${kind}-${i + 1}`);
    for (const [path, data] of [...rest, ...batch.blocks]) write(folder, path, data);
    write(folder, 'kiln.mod.json', manifest(`check-${kind}`));
    const run = spawnSync(cook, ['check', '--mod', folder], { encoding: 'utf8', maxBuffer: 1 << 28 });
    const said = (run.stderr ?? '').split('\n').filter((line) => /^(error|refused|warning):/.test(line) || (run.status !== 0 && line));
    const report = run.stdout ? JSON.parse(run.stdout) : null;
    console.log(`${kind} ${i + 1}/${batches.length}: ${batch.effects} effects in ${batch.blocks.length} block files; the reader says ${run.status === 0 ? 'fine' : `NOT fine (${run.status})`}, ${said.length} complaints`);
    for (const line of said.slice(0, 20)) console.log('  ' + line);
    if (report) console.log(`  report: ${Object.entries(report).map(([k, v]) => `${k} ${Array.isArray(v) ? v.length : typeof v === 'object' ? Object.keys(v).length : v}`).join(', ')}`);
    if (run.status !== 0 || said.length) failed.push(`${kind} ${i + 1}: ${run.error?.message ?? `${said.length} complaints from the reader`}`);
    else if (report && report.blocks?.length !== undefined && report.blocks.length !== batch.effects) failed.push(`${kind} ${i + 1}: the reader took ${report.blocks.length} of ${batch.effects} effects`);
  }
  console.log(`${kind}: ${count[kind]} exports`);
}

if (process.argv.includes('--keep')) console.log(`kept in ${root}`);
else rmSync(root, { recursive: true, force: true });
for (const line of failed.slice(0, 40)) console.log('FAILED ' + line);
console.log(failed.length ? `${failed.length} things failed` : `all fine: ${cases.length} projects${schema ? ', and what they write for blocks and manifests against the schemas' : ''}`);
process.exit(failed.length ? 1 : 0);
