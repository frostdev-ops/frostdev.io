// The names of the numbers (motions.json), the switches (switches.json) and the pictures (pictures.json), held against the library.
//
//   node --test src/lib/effect-builder/data/data.test.mjs
//
// The library is the importer's library.json below public/. EFFECT_LIBRARY=<a checkout of the library> reads that instead.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const here = (name) => fileURLToPath(new URL(name, import.meta.url));
const json = (name) => JSON.parse(readFileSync(here(name), 'utf8'));
const motions = json('./motions.json');
const switches = json('./switches.json');
const pictures = existsSync(here('./pictures.json')) ? json('./pictures.json') : null;

// Numbers the library sets that the motion does not read. They have no knob. shader, mode, place in constants.
const UNREAD = new Set([
  'motion-lines 9 3', // clods from the holes
]);

/** JSON with comments and trailing commas, as the library's blocks are written. */
function jsonc(text) {
  const bare = text.replace(/("(?:\\.|[^"\\])*")|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (all, string) => string ?? '');
  return JSON.parse(bare.replace(/("(?:\\.|[^"\\])*")|,(?=\s*[}\]])/g, (all, string) => string ?? ''));
}

/** Every effect of the library as { name, block }, and the paths of its pictures. */
function library() {
  const folder = process.env.EFFECT_LIBRARY;
  if (folder) {
    const mod = join(folder, 'mod');
    const effects = readdirSync(join(mod, 'blocks'))
      .filter((file) => file.endsWith('.json'))
      .flatMap((file) => Object.entries(jsonc(readFileSync(join(mod, 'blocks', file), 'utf8')).vfx ?? {}))
      .map(([name, block]) => ({ name, block }));
    return { effects, files: readdirSync(join(mod, 'vfx')).map((file) => `vfx/${file}`) };
  }
  const assets = here('../../../../public');
  const found = existsSync(assets) && readdirSync(assets, { recursive: true }).find((file) => /effect-builder[/\\]library\.json$/.test(file));
  if (!found) return null;
  const data = JSON.parse(readFileSync(join(assets, found), 'utf8'));
  return { effects: data.effects, files: Object.keys(data.files) };
}

const lib = library();
const without = lib ? false : 'no library: run the importer, or set EFFECT_LIBRARY';
const layers = lib ? lib.effects.flatMap((effect) => (effect.block.particles ?? []).map((layer, index) => ({ effect: effect.name, index, layer }))) : [];

const shortName = (file) => file.replace('shaders/build/', '').replace('.spv', '');
const motionOf = new Map(motions.map((m) => [`${m.shader} ${m.mode}`, m]));
const UNITS = ['m', 's', 'm/s', 'rad/s', 'turns', 'share', 'count', 'deg', ''];

function text(what, value, max) {
  assert.ok(typeof value === 'string' && value.trim() === value && value.length > 0, `${what}: empty or padded`);
  assert.ok(value.length <= max, `${what}: ${value.length} characters, ${max} at most: ${value}`);
  assert.ok(!/[–—!]/.test(value), `${what}: dash or exclamation mark: ${value}`);
}

test('motions are well formed', () => {
  const seen = new Set();
  const once = (key) => {
    assert.ok(!seen.has(key), `twice: ${key}`);
    seen.add(key);
  };
  for (const m of motions) {
    assert.match(m.shader, /^shaders\/build\/motion(-[a-z]+)?\.spv$/);
    assert.ok(Number.isInteger(m.mode) && m.mode >= 0, m.id);
    once(`id ${m.id}`);
    once(`mode ${m.shader} ${m.mode}`);
    once(`name ${m.shader} ${m.name}`);
    text(`${m.id} name`, m.name, 28);
    text(`${m.id} about`, m.about, 110);
    const places = new Set();
    const ids = new Set();
    for (const k of m.knobs) {
      const what = `${m.id}.${k.id}`;
      assert.ok(Number.isInteger(k.index) && k.index >= 1 && k.index <= 7, what);
      assert.ok(!places.has(k.index) && !ids.has(k.id), `${what}: twice`);
      places.add(k.index);
      ids.add(k.id);
      text(`${what} name`, k.name, 28);
      text(`${what} about`, k.about, 110);
      assert.ok(UNITS.includes(k.unit ?? ''), `${what}: unit ${k.unit}`);
      assert.ok(k.min < k.max && k.step > 0 && k.step <= k.max - k.min, `${what}: range`);
      for (const choice of k.choices ?? []) {
        text(`${what} choice`, choice.name, 28);
        assert.ok(choice.value >= k.min && choice.value <= k.max, `${what}: choice out of range`);
      }
    }
    for (const id of m.flags) assert.ok(switches.some((s) => s.id === id && s.shaders.includes(m.shader)), `${m.id}: switch ${id}`);
  }
});

test('switches are well formed and can be told apart', () => {
  const taken = new Set();
  for (const s of switches) {
    text(`switch ${s.id} name`, s.name, 28);
    text(`switch ${s.id} about`, s.about, 110);
    assert.ok([0.5, 0.25, 0.125, 0.0625, 0.03125].includes(s.value), s.id);
    for (const shader of s.shaders) {
      assert.ok(!taken.has(`${shader} ${s.value}`), `${shader}: two switches are ${s.value}`);
      taken.add(`${shader} ${s.value}`);
    }
  }
});

test('every motion and switch a layer uses has an entry', { skip: without }, () => {
  for (const { effect, index, layer } of layers) {
    if (!layer.shader) continue;
    const { file, constants } = layer.shader;
    const mode = Math.floor(constants[0]);
    const motion = motionOf.get(`${file} ${mode}`);
    assert.ok(motion, `${effect} layer ${index}: no motion ${shortName(file)} ${mode}`);
    let rest = constants[0] - mode;
    for (const s of switches.filter((s) => s.shaders.includes(file)).sort((a, b) => b.value - a.value)) {
      if (rest + 1e-4 < s.value) continue;
      assert.ok(motion.flags.includes(s.id), `${effect} layer ${index}: ${motion.id} does not list the switch ${s.id}`);
      rest -= s.value;
    }
    assert.ok(Math.abs(rest) < 1e-4, `${effect} layer ${index}: ${motion.id}: unknown switch in ${constants[0]}`);
  }
});

test('every number is inside its knob, and every number that is not 0 has a knob', { skip: without }, () => {
  const wrong = [];
  for (const { effect, index, layer } of layers) {
    if (!layer.shader) continue;
    const { file, constants } = layer.shader;
    const motion = motionOf.get(`${file} ${Math.floor(constants[0])}`);
    if (!motion) continue;
    for (let i = 1; i < 8; i++) {
      const value = constants[i] ?? 0;
      const knob = motion.knobs.find((k) => k.index === i);
      if (knob) {
        if (value < knob.min - 1e-6 || value > knob.max + 1e-6) wrong.push(`${effect} ${index} ${motion.id}.${knob.id}: ${value} outside ${knob.min}..${knob.max}`);
      } else if (value !== 0 && !UNREAD.has(`${shortName(file)} ${motion.mode} ${i}`)) {
        wrong.push(`${effect} ${index} ${motion.id}: number ${i} is ${value} and has no knob`);
      }
    }
  }
  assert.deepEqual(wrong, []);
});

test('every picture has an entry that says how it is cut', { skip: !pictures ? 'no pictures.json' : without }, () => {
  const byFile = new Map(pictures.map((p) => [p.file, p]));
  assert.equal(byFile.size, pictures.length, 'a picture twice');
  for (const p of pictures) {
    text(`${p.file} about`, p.about, 110);
    assert.ok(p.words.length >= 3 && p.words.length <= 6, `${p.file}: ${p.words.length} words`);
    for (const word of p.words) text(`${p.file} word`, word, 28);
    assert.ok(p.width > 0 && p.height > 0, p.file);
    assert.ok(p.blend === 'alpha' || p.blend === 'additive', p.file);
    if (p.frames) assert.ok(Number.isInteger(p.width / p.frames.columns) && Number.isInteger(p.height / p.frames.rows), `${p.file}: frames do not fit`);
  }
  for (const file of lib.files.filter((f) => f.startsWith('vfx/'))) assert.ok(byFile.has(file), `no entry for ${file}`);
  for (const file of byFile.keys()) assert.ok(lib.files.includes(file), `${file} is not in the library`);
  for (const { effect, index, layer } of layers) {
    if (!layer.texture) continue;
    const picture = byFile.get(layer.texture);
    assert.ok(picture, `${effect} layer ${index}: no entry for ${layer.texture}`);
    if (layer.flipbook) {
      const { columns, rows } = layer.flipbook;
      assert.deepEqual({ columns, rows }, picture.frames ?? { columns: 1, rows: 1 }, `${effect} layer ${index}: ${layer.texture} is cut another way`);
    }
  }
});
