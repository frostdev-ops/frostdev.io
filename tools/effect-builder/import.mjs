// SPDX-License-Identifier: MIT
// Brings the effect library into the site.
//
//   node tools/effect-builder/import.mjs <library folder> [--commit <id>] [--only data,shaders,pictures] [--part 1/3]
//
// Writes public/projects/kiln/effect-builder/ (library.json, the pictures, and what an exported mod takes along) and the hook shaders as
// JavaScript in src/lib/effect-builder/shaders/. All of it is committed: the site's own build needs neither the library nor a shader tool.
// data and shaders take seconds (data plays every effect once to see how much room it takes). pictures takes a minute or two for all of them, keeps what is there already, and --part lets some run side by side.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { translate } from './shaders/translate.mjs';

const root = resolve(import.meta.dirname, '../..');
const assets = join(root, 'public/projects/kiln/effect-builder'), code = join(root, 'src/lib/effect-builder');
const args = process.argv.slice(2), option = (name) => { const i = args.indexOf(`--${name}`); return i < 0 ? null : args.splice(i, 2)[1]; };
const commitSaid = option('commit'), only = (option('only') ?? 'pictures,data,shaders').split(','), [part, parts] = (option('part') ?? '1/1').split('/').map(Number);
const library = args[0] && resolve(args[0]);
if (!library || !existsSync(join(library, 'mod/fx.json'))) { console.error('usage: import.mjs <library folder> [--commit id] [--only data,shaders,pictures] [--part 1/3]'); process.exit(2); }
const mod = join(library, 'mod');
const read = (path) => readFileSync(join(mod, path), 'utf8');
/** JSON as Kiln writes it: with comments, and a comma before a closing bracket. */
const relaxed = (text) => JSON.parse(text.replace(/"(?:[^"\\]|\\.)*"|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (m) => (m[0] === '"' ? m : '')).replace(/"(?:[^"\\]|\\.)*"|,(?=\s*[}\]])/g, (m) => (m === ',' ? '' : m)));
const save = (path, data) => { mkdirSync(dirname(path), { recursive: true }); if (!existsSync(path) || !readFileSync(path).equals(Buffer.from(data))) writeFileSync(path, data); };

const fx = relaxed(read('fx.json'));
const blocks = Object.fromEntries(readdirSync(join(mod, 'blocks')).filter((n) => n.endsWith('.json')).flatMap((n) => Object.entries(relaxed(read(`blocks/${n}`)).vfx ?? {})));
const layers = Object.values(blocks).flatMap((b) => b.particles ?? []);
const pictures = readdirSync(join(mod, 'vfx')).filter((n) => n.endsWith('.png')).sort();

// ---- the shaders -----------------------------------------------------------------------------------------------------------
if (only.includes('shaders')) {
  const said = existsSync(join(code, 'data/motions.json')) ? JSON.parse(readFileSync(join(code, 'data/motions.json'), 'utf8')) : [];
  const files = [...new Set(layers.map((l) => l.shader?.file).filter(Boolean))].sort(), folder = join(code, 'shaders'), kept = new Set(['index.ts']);
  const lines = [];
  for (const file of files) {
    const wanted = new Set([...layers.filter((l) => l.shader?.file === file).map((l) => Math.floor(l.shader.constants[0])), ...said.filter((m) => m.shader === file).map((m) => m.mode)]);
    const { source } = translate(join(mod, file), [...wanted].sort((a, b) => a - b)), name = file.replace(/^.*\//, '').replace(/\.spv$/, '.ts');
    save(join(folder, name), `// @ts-nocheck\n// Written by tools/effect-builder/import.mjs from the library's ${file}. Do not edit.\n${source.replace('export const motions=', 'export const motions: Record<number, any> = ')}`);
    kept.add(name);
    lines.push(`  '${file}': () => import('./${name}'),`);
    console.log(`${file}: ${wanted.size} motions, ${Math.round(source.length / 1000)} KB`);
  }
  save(join(folder, 'index.ts'), `// Written by tools/effect-builder/import.mjs. Do not edit.
import type { Hooks } from '../engine/sim.ts';
/** The library's hook modules by the name a layer gives them: for each motion what a sprite does when it is born, as time goes on, and how it looks. */
export const SHADERS: Record<string, () => Promise<{ motions: Record<number, Hooks> }>> = {\n${lines.join('\n')}\n};\n`);
  for (const old of readdirSync(folder)) if (!kept.has(old)) rmSync(join(folder, old));
}

// ---- the pictures ----------------------------------------------------------------------------------------------------------
// Two sets. "show" is what the page draws with: lossy, and pictures over 1024 across at half their size. "original" is for the mod somebody
// exports: lossless webp with the colour under transparent pixels kept, from which engine/original.ts makes the PNG again, pixel for pixel.
const WIDEST = 1024;
const shown = (name) => `show/${name.replace(/\.png$/, '.webp')}`, original = (name) => `original/${name.replace(/\.png$/, '.webp')}`;
if (only.includes('pictures')) {
  const { default: sharp } = await import('sharp');
  sharp.concurrency(1);
  const pixels = (from) => sharp(from).ensureAlpha().raw().toBuffer();
  for (const set of ['show', 'original']) for (const n of existsSync(join(assets, set)) ? readdirSync(join(assets, set)) : []) if (!pictures.includes(n.replace(/\.webp$/, '.png'))) rmSync(join(assets, set, n));
  for (const [i, name] of pictures.entries()) {
    if (i % parts !== part - 1) continue;
    const raw = readFileSync(join(mod, 'vfx', name));
    // what is there already and has the same pixels stays
    if (existsSync(join(assets, shown(name))) && existsSync(join(assets, original(name))) && (await pixels(raw)).equals(await pixels(join(assets, original(name))))) continue;
    console.log(name);
    const { width, height, channels } = await sharp(raw).metadata();
    save(join(assets, original(name)), await sharp(raw).webp({ lossless: true, exact: true, effort: 4 }).toBuffer());
    const scale = Math.min(1, WIDEST / Math.max(width, height)), size = [Math.round(width * scale), Math.round(height * scale)];
    let small = sharp(raw);
    if (scale < 1) {
      // colour and alpha each by itself: together, the colour under what is transparent would be lost
      const rgb = await sharp(raw).removeAlpha().resize(...size).raw().toBuffer();
      small = sharp(rgb, { raw: { width: size[0], height: size[1], channels: 3 } });
      if (channels === 4) small = small.joinChannel(await sharp(raw).extractChannel(3).resize(...size).raw().toBuffer(), { raw: { width: size[0], height: size[1], channels: 1 } });
    }
    save(join(assets, shown(name)), await small.webp({ quality: 85, alphaQuality: 90, exact: true, effort: 5 }).toBuffer());
  }
}

// ---- the data --------------------------------------------------------------------------------------------------------------
if (only.includes('data')) {
  const manifest = relaxed(read('kiln.mod.json')), motionless = [];
  let commit = commitSaid;
  if (!commit) {
    const git = (...a) => execFileSync('git', ['-C', library, ...a], { encoding: 'utf8' }).trim();
    if (resolve(git('rev-parse', '--show-toplevel')) !== library) throw new Error('the folder is no checkout of the library: say --commit <id>');
    commit = git('rev-parse', '--short=10', 'HEAD') + (git('status', '--porcelain', '--', 'mod') ? '+' : '');
  }
  // where an effect belongs on somebody, metres over the feet, when its entry does not say (mod/src/Show.cs, Belongs)
  const heights = { aura: 1, orb: 1, hit: 1.05, bolt: 1.05, beam: 1.15, cone: 1.15, cast: 1.3 };
  const effects = Object.entries(fx.effects).map(([name, e]) => {
    if (!blocks[name]) motionless.push(name);
    return { name, ...e, up: e.up ?? heights[e.where] ?? 0, fade: e.fade ?? 0, fire: !!e.fire, good: e.good ?? [], tags: e.tags ?? [], adjust: e.adjust ?? {}, block: blocks[name] };
  });
  if (motionless.length) throw new Error(`no block for ${motionless.join(', ')}`);
  const { measure } = await import('./shaders/measure.mjs');
  for (const e of effects) Object.assign(e, await measure(e));
  const sequences = Object.entries(fx.sequences ?? {}).map(([name, s]) => ({ name, about: s.about, class: s.class, steps: s.steps }));
  const tints = Object.fromEntries([...read('src/FxTint.cs').matchAll(/Add\("(\w+)", 0x([0-9a-f]{6})\)/gi)].map(([, name, hex]) => [name, `#${hex.toLowerCase()}`]));
  const files = {};
  for (const name of pictures) {
    if (!existsSync(join(assets, original(name)))) throw new Error(`${name} is not there yet: run --only pictures first`);
    files[`vfx/${name}`] = { show: shown(name), original: original(name), bytes: statSync(join(assets, original(name))).size };
  }
  const take = (path, from) => { const data = readFileSync(from); save(join(assets, 'files', path), data); files[path] = { original: `files/${path}`, bytes: data.length }; };
  for (const n of readdirSync(join(mod, 'shaders')).filter((x) => x.endsWith('.hlsl')).sort()) take(`shaders/${n}`, join(mod, 'shaders', n));
  for (const n of readdirSync(join(mod, 'shaders/build')).filter((x) => x.endsWith('.spv')).sort()) take(`shaders/build/${n}`, join(mod, 'shaders/build', n));
  take('LICENSE', join(library, 'LICENSE'));
  // the small pictures are taken in a browser (parity/small.mjs): those that are there stay
  const small = existsSync(join(assets, 'library.json')) ? JSON.parse(readFileSync(join(assets, 'library.json'), 'utf8')).small : undefined;
  const out = { commit, id: manifest.id, name: manifest.name, version: manifest.version, needs: manifest.dependencies?.kiln ?? '', effects, sequences, tints, files, small };
  save(join(assets, 'library.json'), JSON.stringify(out).replace(/(\{"name":)/g, '\n$1') + '\n');
  console.log(`${effects.length} effects, ${sequences.length} sequences, ${Object.keys(files).length} files, ${Object.keys(tints).length} tints, from ${commit}`);
}
