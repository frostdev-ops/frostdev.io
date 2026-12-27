// The knobs of one layer: its picture and its motion, how many and how long, its curves and colors, what the motion itself can do, and the rest
// behind one step. And those of the effect's light.
import type { Knob, Layer, Range } from '../types.ts';
import { renameLayer } from '../model/project.ts';
import { riseOf } from '../model/keys.ts';
import { round } from '../model/values.ts';
import { motionOf } from './borrow.ts';
import { curveEditor } from './controls/curve.ts';
import { colorField } from './controls/color.ts';
import { namedNumber } from './controls/number.ts';
import { colorRamp, stopsOf, tinted } from './controls/ramp.ts';
import { rangeSlider, slider, type SliderOptions } from './controls/slider.ts';
import { fold, part, pick, toggle } from './controls/small.ts';
import { h, icon, signButton } from './dom.ts';
import { keysPart, recordingLine } from './keys-part.ts';
import { motionPicture } from './motion-picture.ts';
import { binder, ownName, type Binder, type Panel } from './panel.ts';
import { pictureName, type PartsTab } from './parts-shelf.ts';
import type { Pictures } from './pictures.ts';
import { colorOf, copyPart, removePart } from './rows.ts';
import type { Studio } from './state.ts';
import { alwaysSeen, isOn, switchesFor, turned, unseen } from './switches.ts';
import { numbersOf, trackOf, type TrackId } from './tracks.ts';

const pair = (r: Range | undefined, usual: number): [number, number] => (r === undefined ? [usual, usual] : Array.isArray(r) ? [Math.min(...r), Math.max(...r)] : [r, r]);
const range = (low: number, high: number): Range => (low === high ? low : [low, high]);
const TURN = 180 / Math.PI;

/** What a knob of a motion shows: radians as degrees. */
export function shownAs(knob: Knob): { unit: string; by: number } {
  if (knob.unit === 'rad/s') return { unit: '°/s', by: TURN };
  if (/radian/i.test(knob.about)) return { unit: '°', by: TURN };
  return { unit: ({ m: 'm', s: 's', 'm/s': 'm/s', deg: '°' } as Record<string, string>)[knob.unit ?? ''] ?? '', by: 1 };
}

interface Ways {
  shelf(tab: PartsTab): void;
  unfolded(): void;
}
export function layerKnobs(studio: Studio, pictures: Pictures, o: Ways): Panel {
  return studio.part === 'light' ? lightPanel(studio) : studio.layer ? layerPanel(studio, pictures, o) : nothing(studio);
}
const title = (studio: Studio, name: Node | string, line: string): HTMLElement => h('header', { class: 'eb-head eb-head-layer' }, h('div', {}, h('h2', {}, name), h('p', {}, line)), h('div', { class: 'eb-acts3' }, studio.part === 'light' ? null : signButton('copy', 'Duplicate this layer', () => copyPart(studio), { class: 'eb-square' }), signButton('trash', studio.part === 'light' ? 'Remove the light' : 'Remove this layer', () => removePart(studio), { class: 'eb-square' })));

/** Which effect one is in: its name, to be changed when it is one's own. */
function whose(studio: Studio): HTMLElement | null {
  const step = studio.step;
  if (!step || !studio.isOwn(step.use)) return null;
  const others = studio.project.steps.filter((x) => x.use === step.use).length - 1;
  return h('div', { class: 'eb-whose' }, h('small', {}, 'Your effect'), ownName(studio, step.use), others ? h('p', { class: 'eb-why' }, `${others + 1} rows play it. A change here changes all of them.`) : null);
}

/** While "Record" is on: how the sprite is at the marker, in the place of its curves. A change makes a key. */
function atMarker(studio: Studio, { bind, also }: Binder): HTMLElement {
  const { keying } = studio, done = () => studio.settle();
  const value = (id: TrackId) => (keying.subject ? keying.value(keying.subject, id) : trackOf('layer', id).usual), set = (id: TrackId, to: number | string | number[], key: string) => keying.subject && keying.recordValue(keying.subject, id, to, key);
  const way = ['Side', 'Up', 'Ahead'].map((label, i) => bind(namedNumber({ label, tip: `Meters from where it was born${i === 0 ? ', to the right' : ''}`, unit: 'm', step: 0.1, min: -64, max: 64, done, change: (v) => set('place', numbersOf(value('place')).map((x, k) => (k === i ? v : x)), `place ${label}`) }), () => numbersOf(value('place'))[i]));
  const when = h('span');
  also(() => void (when.textContent = keying.subject ? `At ${Math.round(keying.moment(keying.subject) * 100)} % of its life` : ''));
  return part(when,
    bind(slider({ label: 'Size', tip: 'Times the size the layer has', min: 0, max: 4, most: 16, step: 0.01, scale: 'fine', usual: 1, change: (v) => set('size', v, 'size'), done }), () => value('size') as number),
    bind(slider({ label: 'Opacity', tip: '0 is not there', min: 0, max: 100, most: 1600, step: 1, unit: '%', change: (v) => set('alpha', v / 100, 'alpha'), done }), () => round((value('alpha') as number) * 100, 1)),
    bind(slider({ label: 'Roll', tip: 'Degrees the picture is turned', min: -360, max: 360, least: -3600, most: 3600, step: 5, unit: '°', change: (v) => set('roll', v, 'roll'), done }), () => value('roll') as number),
    h('div', { class: 'eb-knob eb-knob-end' }, h('span', { class: 'eb-knob-name' }, 'Color'), bind(colorField({ label: 'Color at the marker', change: (hex) => set('color', hex, 'color'), done }), () => String(value('color')))),
    h('div', { class: 'eb-four' }, way));
}

function layerPanel(studio: Studio, pictures: Pictures, { shelf, unfolded }: Ways): Panel {
  const all = binder(), { bind, also, refresh } = all;
  const { motions, switches } = studio.data;
  const at = studio.part as number;
  const first = studio.layer!;
  const layer = () => studio.layer ?? first;
  const motion = motionOf(motions, first);
  const edit = (change: Partial<Layer>, key: string) => studio.editLayer(change, key);
  const done = () => studio.settle();
  const name = studio.rows[at].name;
  const step = studio.step!;

  const called = h('input', { type: 'text', class: 'eb-own-name', value: name, 'aria-label': 'Name of this layer', maxlength: 48, spellcheck: 'false', autocomplete: 'off', on: { change: () => { studio.editOwn((p, own) => renameLayer(p, own, at, called.value)); studio.keying.renamed(step.id, name, studio.rows[at]?.name ?? name); }, keydown: (e) => e.key === 'Enter' && called.blur() } });
  const head = title(studio, called, `Layer ${at + 1} of ${step.use}`);

  // half of a pair for real fire: one would look for it on the stage in vain
  const why = h('span', {}), hint = h('div', { class: 'eb-advice' }, h('p', {}, icon('nobody'), h('span', {}, why, ' ', h('button', { type: 'button', on: { click: () => (edit({ shader: alwaysSeen(switches, layer()).shader }, 'constant 0'), done()) } }, 'Always show it'))));
  also(() => {
    const gone = unseen(switches, layer(), colorOf(studio, studio.step ?? step));
    hint.hidden = gone === null;
    why.textContent = gone === 'only warm' ? 'Not seen now: this layer shows only when the effect has the color of fire.' : 'Not seen now: this layer shows only when the effect has another color than fire.';
  });

  const see = h('span', { class: 'eb-tile-see' }), saw = h('b', {});
  also(() => {
    const file = layer().texture;
    pictures.row(see, file ? { file } : null);
    saw.textContent = file ? pictureName(file) : 'soft dot';
  });
  const moves = h('b', {});
  const tiles = h('div', { class: 'eb-two-tiles' },
    h('button', { type: 'button', class: 'eb-tile', 'data-tip': 'Take another picture', on: { click: () => shelf('pictures') } }, see, h('span', { class: 'eb-tile-name' }, h('span', {}, saw, h('small', {}, 'picture')), icon('next'))),
    h('button', { type: 'button', class: 'eb-tile', 'data-tip': motion?.about ?? 'Take another motion', on: { click: () => shelf('motions') } }, h('span', { class: 'eb-tile-see' }, motionPicture(studio.data, motion ?? null)), h('span', { class: 'eb-tile-name' }, h('span', {}, moves, h('small', {}, 'motion')), icon('next'))));
  const carried = () => studio.rows[at]?.keys;
  also(() => void (moves.textContent = carried()?.stay ? 'Stays on it' : carried() ? 'Your keyframes' : (motion?.name ?? (first.shader ? 'unknown' : 'Fly and fall'))));
  const stay = bind(slider({ label: 'Stays on it', tip: 'How much of its life each sprite moves with the effect before it breaks away', min: 0, max: 100, step: 1, unit: '%', done,
    change(v) {
      const it = studio.keying.subject;
      if (!it) return;
      const keys = carried(), rise = keys?.stay ? keys.rise : keys?.rise ?? riseOf(layer());
      studio.keying.say(it, { stay: v / 100, rise: v ? rise : undefined }, 'stay');
    },
  }), () => (carried()?.stay ?? 0) * 100);
  const rise = bind(slider({ label: 'Rises', tip: 'Meters per second straight up, even if the item points down', min: -8, max: 8, step: 0.01, unit: 'm/s', done,
    change(v) {
      const it = studio.keying.subject;
      if (it) studio.keying.say(it, { rise: v }, 'rise');
    },
  }), () => carried()?.rise ?? 0);
  const whyHeld = h('p', { class: 'eb-why' }, 'It moves with the item now. Use Rises or keyframes.');
  const holding = part(null, stay, rise, whyHeld);

  const one = (o: Omit<SliderOptions, 'change' | 'done'>, value: () => number, change: (v: number) => Partial<Layer>, key = o.label) => bind(slider({ ...o, change: (v) => edit(change(v), key), done }), value);
  const two = (o: Omit<SliderOptions, 'change' | 'done' | 'good' | 'only' | 'usual'>, value: () => [number, number], change: (r: Range) => Partial<Layer>) => bind(rangeSlider({ ...o, change: (a, b) => edit(change(range(a, b)), o.label), done }), value);
  /** more sprites need more room, or some do not appear */
  const room = (change: Partial<Layer>): Partial<Layer> => {
    const next = { ...layer(), ...change }, life = pair(next.lifetime, 1)[1];
    const rounds = next.loop && next.duration ? Math.max(1, Math.ceil(life / next.duration)) : 1;
    const needed = Math.ceil((next.burst ?? 0) * rounds + (next.rate ?? 0) * Math.min(life, next.loop ? life : (next.duration ?? life))) + 2;
    return next.maxCount !== undefined && needed > next.maxCount ? { ...change, maxCount: Math.min(4096, needed) } : change;
  };
  const burst = one({ label: 'At once', tip: 'Sprites that start together at the beginning', min: 0, max: 300, most: 4096, step: 1, scale: 'fine' }, () => layer().burst ?? 0, (v) => room({ burst: Math.round(v) || undefined }));
  const rate = one({ label: 'Per second', tip: 'Sprites that follow one after the other', min: 0, max: 400, most: 3840, step: 1, scale: 'fine' }, () => layer().rate ?? 0, (v) => room({ rate: v || undefined }));
  const sends = one({ label: 'Sends for', tip: 'How long new sprites follow. With “Repeat” it is one round', min: 0.05, max: 5, most: 60, step: 0.01, unit: 's', scale: 'fine' }, () => layer().duration ?? 5, (v) => room({ duration: v }));
  also(() => void (sends.hidden = !layer().rate && !layer().loop));
  const lives = two({ label: 'Life', tip: 'How long one sprite is there', min: 0.05, max: 6, least: 0.01, most: 120, step: 0.01, unit: 's', scale: 'fine' }, () => pair(layer().lifetime, 1), (lifetime) => room({ lifetime }));
  const bright = one({ label: 'Brightness', min: 0, max: 14, most: 64, step: 0.1, scale: 'fine' }, () => layer().intensity ?? 1, (v) => ({ intensity: v === 1 ? undefined : v }));
  const much = part(null, burst, rate, sends, lives, bright);

  const size = curveEditor({ label: 'Size', tip: 'How large a sprite is from its birth to its end. Pull a point; a double click adds one, Delete removes it', unit: 'm', most: 64, change: (v) => edit({ size: v }, 'size'), done });
  const alpha = curveEditor({ label: 'Opacity', tip: 'How solid a sprite is from its birth to its end', unit: '%', most: 1, change: (v) => edit({ alpha: v === 1 ? undefined : v }, 'alpha'), done });
  const ramp = colorRamp({ change: (color) => edit({ color }, 'color'), done });
  also(() => {
    const tint = colorOf(studio, studio.step ?? step), stops = stopsOf(layer().color);
    size.color(tinted(stops[Math.floor((stops.length - 1) / 2)][1], tint));
    alpha.color(tint);
    ramp.tint(tint);
  });
  const looks = part('From birth to end', h('div', { class: 'eb-curves' }, bind(size, () => layer().size), bind(alpha, () => layer().alpha)), bind(ramp, () => layer().color));

  // the curves are for the whole life; while "Record" is on it is about one moment of it
  const moment = atMarker(studio, all);
  also(() => {
    looks.hidden = studio.keying.recording;
    moment.hidden = !studio.keying.recording;
  });

  // ---- what the motion itself can do
  const constants = () => layer().shader?.constants ?? [];
  const setConstant = (index: number, value: number) => {
    const { shader } = layer();
    if (shader) edit({ shader: { file: shader.file, constants: Array.from({ length: Math.max(shader.constants.length, index + 1) }, (_, i) => (i === index ? round(value, 5) : (shader.constants[i] ?? 0))) } }, `constant ${index}`);
  };
  const knobOf = (k: Knob): HTMLElement => {
    if (k.choices) {
      const nearest = (v: number) => k.choices!.reduce((a, b) => (Math.abs(b.value - v) < Math.abs(a.value - v) ? b : a)).value;
      return bind(pick({ label: k.name, tip: k.about, choices: k.choices.map((c) => ({ value: String(c.value), label: c.name })), change: (v) => (setConstant(k.index, Number(v)), done()) }), () => String(nearest(constants()[k.index] ?? 0)));
    }
    const { unit, by } = shownAs(k), step = by === 1 ? k.step : 1;
    const small = k.min >= 0 && k.max / Math.max(k.step, 1e-6) > 300;
    return bind(slider({ label: k.name, tip: k.about, min: round(k.min * by, 3), max: round(k.max * by, 3), least: -1e5, most: 1e5, step, unit, scale: small ? 'fine' : 'even', change: (v) => setConstant(k.index, v / by), done }), () => round((constants()[k.index] ?? 0) * by, 4));
  };
  const mine = switchesFor(switches, first).filter((x) => motion?.flags.includes(x.id) ?? true);
  const flags = mine.map((x) => bind(toggle({ label: x.name, tip: x.about, change: (on) => (edit({ shader: turned(switches, layer(), x, on) }, 'constant 0'), done()) }), () => isOn(switches, layer(), x)));

  const own = motion
    ? part(motion.name, motion.knobs.length ? motion.knobs.map(knobOf) : h('p', { class: 'eb-why' }, 'This motion has no settings.'))
    : first.shader
      ? part('Motion', h('p', { class: 'eb-why' }, 'This shader is not part of the library, so its numbers have no names here.'))
      : part('Fly and fall', ...plainMotion());
  function plainMotion(): HTMLElement[] {
    const kindOf = () => { const { spread } = layer(); return typeof spread === 'object' ? 'cone' : (spread ?? 'up'); };
    const angle = one({ label: 'Cone', tip: 'How wide the cone is, in degrees', min: 0, max: 90, most: 180, step: 1, unit: '°' }, () => { const { spread } = layer(); return typeof spread === 'object' ? spread.cone : 25; }, (v) => ({ spread: { cone: v } }));
    also(() => void (angle.hidden = kindOf() !== 'cone'));
    return [
      two({ label: 'Speed', tip: 'How fast sprites start', min: 0, max: 20, most: 500, step: 0.1, unit: 'm/s', scale: 'fine' }, () => pair(layer().speed, 1), (speed) => ({ speed })),
      bind(pick({ label: 'Direction', choices: [{ value: 'up', label: 'up' }, { value: 'sphere', label: 'in all directions' }, { value: 'outward', label: 'away from the middle' }, { value: 'cone', label: 'in a cone' }], change: (v) => (edit({ spread: v === 'cone' ? { cone: 25 } : (v as 'up') }, 'spread'), done()) }), kindOf),
      angle,
      one({ label: 'Gravity', tip: 'How fast it falls more and more. Below 0 it rises', min: -10, max: 25, least: -100, most: 100, step: 0.1 }, () => layer().gravity ?? 0, (v) => ({ gravity: v || undefined })),
      one({ label: 'Air drag', tip: 'How fast the air stops it', min: 0, max: 10, most: 100, step: 0.1, scale: 'fine' }, () => layer().drag ?? 0, (v) => ({ drag: v || undefined })),
    ];
  }

  // ---- the rest
  const stretch = one({ label: 'Stretched', tip: 'How long it is pulled along its way, for each meter a second', min: 0, max: 0.5, most: 100, step: 0.001, scale: 'fine' }, () => (layer().align === 'velocity' ? (layer().stretch ?? 0) : 0), (v) => (motion?.needs?.align === 'velocity' || v ? { align: 'velocity', stretch: v } : { align: undefined, stretch: undefined }));
  also(() => {
    holding.hidden = !!layer().shader;
    const held = !!carried()?.stay;
    rise.hidden = !held && !carried()?.rise;
    whyHeld.hidden = !held;
    own.hidden = stretch.hidden = held;
  });
  const more = fold('More', 'blend, roll, delay, frames',
    first.shader ? null : one({ label: 'Starts within', tip: 'Sprites start somewhere in a ball this large', min: 0, max: 5, most: 100, step: 0.01, unit: 'm', scale: 'fine' }, () => layer().spawnRadius ?? 0, (v) => ({ spawnRadius: v || undefined })),
    bind(pick({ label: 'Drawn as', tip: 'Light brightens, matter covers. The game doesn’t sort sprites: it mixes those that overlap, near or far, and a big one lies over all small ones', choices: [{ value: 'additive', label: 'light' }, { value: 'alpha', label: 'matter' }], change: (v) => (edit({ blend: v as Layer['blend'] }, 'blend'), done()) }), () => layer().blend ?? 'alpha'),
    bind(toggle({ label: 'Lit by the sun', tip: 'It gets dark at night. For dust, stone and leaves', change: (on) => (edit({ lit: on || undefined }, 'lit'), done()) }), () => layer().lit ?? false),
    bind(toggle({ label: 'Repeat', tip: 'The layer runs until it is stopped', change: (on) => (edit(on ? { loop: true, duration: layer().duration ?? 1 } : { loop: undefined }, 'loop'), done()) }), () => layer().loop ?? false),
    one({ label: 'Delay', tip: 'Seconds until the layer begins', min: 0, max: 5, most: 60, step: 0.01, unit: 's', scale: 'fine' }, () => layer().delay ?? 0, (v) => ({ delay: v || undefined })),
    two({ label: 'Roll', tip: 'How it is turned at its birth', min: -180, max: 180, least: -3600, most: 3600, step: 5, unit: '°' }, () => pair(layer().roll, 0), (roll) => ({ roll: roll === 0 ? undefined : roll })),
    two({ label: 'Spins', tip: 'How fast it turns', min: -360, max: 360, least: -3600, most: 3600, step: 5, unit: '°/s' }, () => pair(layer().spin, 0), (spin) => ({ spin: spin === 0 ? undefined : spin })),
    stretch,
    one({ label: 'Soft edge', tip: 'How softly it goes into the ground', min: 0, max: 3, most: 100, step: 0.05, unit: 'm', scale: 'fine' }, () => layer().depthFade ?? 0, (v) => ({ depthFade: v || undefined })),
    first.flipbook ? one({ label: 'Film speed', tip: 'Pictures a second. 0: the film runs once over its life', min: 0, max: 60, most: 1000, step: 1 }, () => layer().flipbook?.fps ?? 0, (v) => { const { fps: _, ...book } = layer().flipbook!; return { flipbook: v ? { ...book, fps: v } : book }; }) : null,
    one({ label: 'At most', tip: 'The most sprites of this layer at once', min: 1, max: 1000, most: 4096, step: 1, scale: 'fine' }, () => layer().maxCount ?? 256, (v) => ({ maxCount: Math.round(v) })),
    flags.length ? h('div', { class: 'eb-flags' }, flags) : null);
  return { nodes: [recordingLine(studio, all), whose(studio), head, hint, tiles, holding, moment, much, looks, keysPart(studio, all, unfolded), own, more], refresh };
}

function lightPanel(studio: Studio): Panel {
  const { bind, also, refresh } = binder();
  const first = studio.light!;
  const light = () => studio.light ?? first;
  const done = () => studio.settle();
  const one = (label: string, key: 'radius' | 'brightness' | 'lifetime' | 'fadeIn' | 'fadeOut' | 'flicker' | 'fog', max: number, unit: string, tip: string, usual = 0) =>
    bind(slider({ label, tip, min: 0, max, most: key === 'flicker' ? 1 : 1000, step: 0.01, unit, scale: 'fine', change: (v) => studio.editLight({ [key]: v }, key), done }), () => light()[key] ?? usual);
  const ramp = colorRamp({ change: (color) => studio.editLight({ color: typeof color === 'string' ? color : Array.isArray(color) ? color[0] : undefined }, 'color'), done });
  ramp.node.classList.add('eb-ramp-one');
  also(() => ramp.tint(colorOf(studio, studio.step!)));
  const height = bind(slider({ label: 'Height', tip: 'Meters over the place of the effect', min: 0, max: 6, least: -50, most: 50, step: 0.05, unit: 'm', change: (v) => studio.editLight({ offset: [light().offset?.[0] ?? 0, v, light().offset?.[2] ?? 0] }, 'offset'), done }), () => light().offset?.[1] ?? 0);
  return {
    nodes: [whose(studio), title(studio, 'light', `Shines from ${studio.step!.use} on the ground and on people`),
      part(null, one('Brightness', 'brightness', 20, '', 'How strong it is', 1), one('Reach', 'radius', 30, 'm', 'How far it shines', 5), height, one('Flicker', 'flicker', 1, '', '0 is steady'), one('Haze', 'fog', 2, '', 'How much it lights the haze')),
      part('Color', bind(ramp, () => light().color)),
      part('Time', one('Lasts', 'lifetime', 10, 's', '0: until the effect ends'), one('Fade in', 'fadeIn', 3, 's', ''), one('Fade out', 'fadeOut', 3, 's', ''))],
    refresh,
  };
}

function nothing(studio: Studio): Panel {
  return { nodes: [whose(studio), h('div', { class: 'eb-hello' }, h('h2', {}, 'No layers yet'), h('p', {}, 'Press Blank for a first layer, or take a whole one from another effect under Layers.'))], refresh() {} };
}
