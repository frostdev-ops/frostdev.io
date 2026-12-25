// The library for the tests: a library's source folder named by EFFECT_LIBRARY, or else what the importer wrote below public/.
// load() gives the files as the page's loader must: the library's own bytes, pictures as PNG.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'jsonc-parser';
import { pngOf } from '../engine/original.ts';

const PUBLIC = fileURLToPath(new URL('../../../../public/', import.meta.url));
const json = (file) => parse(fs.readFileSync(file, 'utf8'));

// as the importer resolves where an effect sits on a body
const HEIGHTS = { aura: 1, orb: 1, hit: 1.05, bolt: 1.05, beam: 1.15, cone: 1.15, cast: 1.3 };

function fromSource(root) {
  const mod = path.join(root, 'mod');
  const fx = json(path.join(mod, 'fx.json'));
  const blocks = {};
  for (const file of fs.readdirSync(path.join(mod, 'blocks'))) Object.assign(blocks, json(path.join(mod, 'blocks', file)).vfx);
  const tints = {};
  for (const [, name, rgb] of fs.readFileSync(path.join(mod, 'src/FxTint.cs'), 'utf8').matchAll(/Add\("(\w+)", 0x([0-9a-f]{6})\)/g)) tints[name] = `#${rgb}`;
  const manifest = json(path.join(mod, 'kiln.mod.json'));
  const files = {};
  const where = {};
  const add = (name, file) => {
    files[name] = { original: name, bytes: fs.statSync(file).size };
    where[name] = file;
  };
  for (const file of fs.readdirSync(path.join(mod, 'vfx'))) add(`vfx/${file}`, path.join(mod, 'vfx', file));
  for (const file of fs.readdirSync(path.join(mod, 'shaders'))) if (file.endsWith('.hlsl')) add(`shaders/${file}`, path.join(mod, 'shaders', file));
  for (const file of fs.readdirSync(path.join(mod, 'shaders/build'))) add(`shaders/build/${file}`, path.join(mod, 'shaders/build', file));
  add('LICENSE', path.join(root, 'LICENSE'));
  const library = {
    commit: 'test',
    id: manifest.id,
    name: manifest.name,
    version: manifest.version,
    needs: manifest.dependencies.kiln,
    effects: Object.entries(fx.effects).map(([name, e]) => ({
      name, about: e.about, where: e.where, class: e.class, tags: e.tags ?? [], metres: e.metres, seconds: e.seconds, fade: e.fade,
      up: e.up ?? HEIGHTS[e.where] ?? 0, ...(e.pitch === undefined ? {} : { pitch: e.pitch }),
      fire: e.fire === true, good: e.good, adjust: e.adjust ?? {}, block: blocks[name],
    })),
    sequences: Object.entries(fx.sequences).map(([name, s]) => ({ name, about: s.about, class: s.class, steps: s.steps })),
    tints,
    files,
  };
  return { library, manifest, load: async (name) => new Uint8Array(fs.readFileSync(where[name])) };
}

/** The imported library's folder below public/: each site has its own name for it. */
const [listed] = fs.globSync('**/effect-builder/library.json', { cwd: PUBLIC });
export const importedAt = listed && path.join(PUBLIC, path.dirname(listed));

function imported() {
  if (!importedAt) return null;
  const folder = importedAt;
  const library = JSON.parse(fs.readFileSync(path.join(folder, 'library.json'), 'utf8'));
  // as the page does it: the pictures are kept as lossless webp and become PNGs again here
  const load = async (name) => {
    const data = new Uint8Array(fs.readFileSync(path.join(folder, library.files[name].original)));
    return name.endsWith('.png') && library.files[name].original.endsWith('.webp') ? pngOf(data) : data;
  };
  return { library, load };
}

const found = process.env.EFFECT_LIBRARY ? fromSource(process.env.EFFECT_LIBRARY) : imported();
/** For node:test: { skip } when there is no library to test with. */
export const needsLibrary = { skip: found ? false : 'no library: import one, or name its source folder in EFFECT_LIBRARY' };
export const library = found?.library;
export const load = found?.load;
/** The library's kiln.mod.json; only a source folder has it. */
export const manifest = found?.manifest;
