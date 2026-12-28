// The panel on the right: what one can turn on the chosen effect. One step deeper it is about the chosen layer (layer-knobs.ts).
import type { Step } from '../types.ts';
import { advise } from '../model/advice.ts';
import { effectNamed } from '../model/library.ts';
import { STEP_RANGE } from '../model/project.ts';
import { colorField, tintSwatches } from './controls/color.ts';
import { namedNumber } from './controls/number.ts';
import { placeMaps } from './controls/place.ts';
import { slider } from './controls/slider.ts';
import { fold, part, segments } from './controls/small.ts';
import { movePanel, moveShape } from './move-knobs.ts';
import { NEW_BOLT } from './choices.ts';
import { gearControls, type GearActions } from './gear.ts';
import { fill, h, icon, perFrame, signButton } from './dom.ts';
import { lengthOfUsed, spanOf } from './light.ts';
import { keysPart, marksOf, recordingLine } from './keys-part.ts';
import { layerKnobs } from './layer-knobs.ts';
import type { Pictures } from './pictures.ts';
import { binder, limitsOf, ownName, type Panel } from './panel.ts';
import type { PartsTab } from './parts-shelf.ts';
import { colorOf, faceOf, lasting } from './rows.ts';
import type { Studio } from './state.ts';

function stepPanel(studio: Studio, pictures: Pictures, first: Step, unfolded: () => void, gear: GearActions): Panel {
  const { library } = studio;
  const all = binder(), { bind, also, refresh } = all;
  const id = first.id;
  const bare = () => studio.project.steps.find((s) => s.id === id) ?? first;
  // while "Record" is on the settings are those of the moment at the marker
  const step = () => studio.keying.seen(bare());
  const mark = marksOf(studio, all, bare);
  const used = studio.usedBy(first);
  const info = used?.from ? effectNamed(library, used.from) : undefined;
  const own = used?.own ?? false;
  const done = () => studio.settle();
  const edit = (change: Partial<Step>, key: string) => studio.editStep(change, key, id);

  // what it is
  const shot = h('span', { class: 'eb-head-pic' });
  also(() => pictures.row(shot, faceOf(studio, first.use, step().tint)));
  const layers = used?.block.particles?.length ?? 0;
  const head = h('header', { class: 'eb-head' }, shot, h('div', {}, own ? ownName(studio, first.use) : h('h2', {}, first.use), h('p', {}, own ? `Your own effect${used?.from ? `, made from ${used.from}` : ''}. Your mod takes its files along.` : (info?.about ?? ''))));
  const acts = h('div', { class: 'eb-acts3' }, h('button', { type: 'button', class: 'eb-open', on: { click: () => studio.open(id) } }, icon('layers'), h('b', {}, 'Open it up'), h('span', {}, `${layers} ${layers === 1 ? 'layer' : 'layers'}`)), signButton('copy', 'Duplicate', () => studio.copy(id), { class: 'eb-square' }), signButton('trash', 'Remove', () => studio.remove(id), { class: 'eb-square' }));

  // color
  const any = colorField({ label: 'Color', made: { is: () => step().tint === null, again: () => (edit({ tint: null }, 'swatch'), done()) }, change: (tint) => edit({ tint }, 'tint'), done });
  const swatches = tintSwatches({ tints: library.tints, bare: '', change: (tint) => (edit({ tint }, 'swatch'), done()) });
  const why = limitsOf(info, 'tint').why;
  const color = part([mark(h('span', {}, 'Color'), 'tint'), bind(any, () => colorOf(studio, step()))], bind(swatches, () => step().tint), why ? h('p', { class: 'eb-why' }, why) : null);

  // the four sliders
  const dial = (label: string, word: 'size' | 'speed' | 'brightness' | 'count', tip: string) =>
    bind(slider({ label, tip, min: 0.25, max: 4, least: STEP_RANGE[word][0], most: 16, step: 0.01, scale: 'double', usual: 1, ...limitsOf(info, word), change: (v) => edit({ [word]: v }, word), done }), () => step()[word]);
  const dials = part(null, mark(dial('Size', 'size', 'The whole effect larger or smaller'), 'size'), dial('Speed', 'speed', '2 plays twice as fast'), mark(dial('Brightness', 'brightness', 'The sprites and the light on the ground'), 'brightness'), mark(dial('Amount', 'count', 'How many sprites'), 'count'));

  // place
  const range = (word: keyof typeof STEP_RANGE) => ({ min: STEP_RANGE[word][0], max: STEP_RANGE[word][1] });
  const number = (label: string, word: 'side' | 'ahead' | 'up' | 'yaw' | 'pitch' | 'spin' | 'arc', unit: string, by: number, tip: string) => bind(namedNumber({ label, tip, unit, step: by, ...range(word), usual: 0, change: (v) => edit({ [word]: v }, word), done }), () => step()[word]);
  const where = used?.where ?? 'hit', flat = where === 'ground' || where === 'wave', line = where === 'beam';
  const maps = placeMaps({ change: (spot) => edit(spot, 'place'), done });
  also(() => {
    const now = step();
    maps.set({ side: now.side, ahead: now.ahead, up: now.up, yaw: now.yaw, radius: Math.max(0.15, ((info?.metres ?? 2) / 2) * now.size), base: now.on || flat ? 0 : (info?.up ?? 1), flat, points: where === 'cone' || line || where === 'bolt', color: colorOf(studio, now) });
  });
  // who it is for, where one looks first. What goes from one to the other has no such place
  const stood = () => step().along ?? 0;
  // a press on the one that is on changes nothing, so it is no step to take back
  const stand = (at: number) => at !== stood() && (edit({ along: at || null }, 'end'), done());
  const end = bind(segments<number>({ label: 'Stands at', choices: [{ value: 0, label: 'Caster', tip: 'Where the play starts' }, { value: 1, label: 'Target', tip: 'At the other end' }], change: stand }), stood);
  const whose = h('div', { class: 'eb-knob eb-knob-end' }, h('span', { class: 'eb-knob-name' }, 'Stands at'), end);
  also(() => void (whose.hidden = !!first.on || line || where === 'bolt' || Boolean(step().fly)));
  const place = part(mark(h('span', {}, 'Place'), 'place'), whose, maps.node, h('div', { class: 'eb-four' }, number('Side', 'side', 'm', 0.1, 'Meters to the right'), number('Ahead', 'ahead', 'm', 0.1, 'Meters ahead'), number('Up', 'up', 'm', 0.1, first.on ? 'Meters up from the item' : 'Meters over the feet. 0 leaves it where it belongs'), mark(number('Turned', 'yaw', '°', 5, 'Degrees to the right'), 'turn')));

  // time, in seconds; the project holds milliseconds
  const time = (label: string, tip: string, value: () => number | null, change: (seconds: number) => void, empty?: string) => bind(namedNumber({ label, tip, unit: 's', step: 0.05, min: 0, max: 600, empty, change, done }), value);
  const natural = () => spanOf(library, studio.project, step()).natural;
  const until = h('p', { class: 'eb-why' });
  also(() => {
    until.textContent = step().fly ? 'It ends when it arrives. With less time it flies faster.' : 'It runs until it is stopped. Give it a time under Lasts, or pull its end.';
    until.hidden = !step().fly && (!used || lengthOfUsed(library, used) !== Infinity);
  });
  const times = part('Time', h('div', { class: 'eb-four' },
    time('Starts', 'Seconds after the beginning', () => step().at / 1000, (v) => edit({ at: Math.round(v * 1000) }, 'at')),
    time('Lasts', 'Seconds until it ends', () => { const now = step(); return now.for !== null && !now.fly ? now.for / 1000 : natural() === Infinity ? null : Math.round(natural() * 1000) / 1000; }, (v) => edit(lasting(step(), natural(), v), 'for'), '∞'),
    time('Fade in', 'Seconds it takes to come up', () => step().in / 1000, (v) => edit({ in: Math.round(v * 1000) }, 'in')),
    time('Fade out', 'Seconds it takes to go, before its end', () => step().out / 1000, (v) => edit({ out: Math.round(v * 1000) }, 'out'))),
    until);

  const maybe = (label: string, word: 'along' | 'fly', unit: string, by: number, tip: string) =>
    bind(namedNumber({ label, tip, unit, step: by, ...range(word), min: 0, empty: 'no', change: (v) => edit({ [word]: v || (word === 'along' ? 0 : null) }, word), done }), () => step()[word]);
  const more = first.on ? fold('Tilt and spin', '', h('div', { class: 'eb-four' }, number('Tilted', 'pitch', '°', 5, 'Degrees up'), number('Spins', 'spin', '°', 10, 'Degrees a second'))) : fold('Spin and flight', '', h('div', { class: 'eb-four' }, number('Tilted', 'pitch', '°', 5, 'Degrees up'), number('Spins', 'spin', '°', 10, 'Degrees a second. With a place to the side or ahead it circles'), maybe('Flies', 'fly', 'm/s', 1, 'Flies to the target, this fast. 0: it does not'), number('Arc', 'arc', 'm', 0.1, 'How high the flight goes up in the middle')),
    h('div', { class: 'eb-four' }, maybe('Along', 'along', '', 0.05, 'Where between the two ends it stands: 0 the caster, 1 the target')));

  // what is good to know about it
  const advice = h('div', { class: 'eb-advice' });
  also(() => {
    const said = [...new Set(advise(library, studio.project).filter((p) => p.step === id && p.layer === undefined && p.level !== 'note' && !/was seen to look right|does not do all/.test(p.message)).map((p) => p.message))];
    const flight = !first.on && where === 'bolt' ? NEW_BOLT : null, stands = flight && !step().fly && step().along === null;
    fill(advice,
      stands ? h('p', {}, icon('warn'), h('span', {}, 'This one is made to fly. Standing still it shows little. ', h('button', { type: 'button', on: { click: () => (edit({ fly: flight }, 'fly'), done()) } }, 'Let it fly'))) : null,
      said.map((text) => h('p', {}, icon('warn'), h('span', {}, text))));
  });
  return { nodes: [recordingLine(studio, all), head, acts, gearControls(studio, all, step, gear), color, dials, place, keysPart(studio, all, unfolded), times, more, advice], refresh };
}

function emptyPanel(studio: Studio): Panel {
  const { library } = studio;
  return {
    nodes: [h('div', { class: 'eb-hello' }, h('h2', {}, 'Nothing chosen'), h('p', {}, 'Pick an effect on the left. Click a picture to look at it, press + to use it.'), h('p', { class: 'eb-faint' }, `${library.effects.length} effects, ${library.sequences.length} ready sequences.`))],
    refresh() {},
  };
}

export function knobs(studio: Studio, pictures: Pictures, o: GearActions & { shelf(tab: PartsTab): void; unfolded(): void }): HTMLElement {
  const node = h('aside', { class: 'eb-knobs', 'aria-label': 'Settings' });
  let panel: Panel | null = null;
  let shown: string | null = null;
  let last = '';
  const draw = () => {
    shown = studio.chosen;
    const { step, opened, part: at, acting } = studio, moves = moveShape(studio);
    const used = step && studio.usedBy(step);
    const shaderOf = studio.layer?.shader;
    // another thing, or the same one with other knobs: build anew. Everything else only gets new values.
    const m = step?.moment;
    const now = moves ?? (!step ? '' : opened ? JSON.stringify([step.id, step.use, at, used?.own, shaderOf?.file, Math.floor(shaderOf?.constants[0] ?? -1), studio.rows.length, Boolean(studio.layer?.flipbook), studio.layer?.loop]) : JSON.stringify([step.id, step.use, used?.own, used?.block.particles?.length, step.on, studio.project.stage?.caster?.holds,
      studio.itemKind, m?.while, m?.when, m?.until, m?.damage]));
    if (now !== last || !panel) {
      const held = node.contains(document.activeElement) ? (document.activeElement as HTMLElement).getAttribute('aria-label') : null;
      const sameThing = last && now && JSON.parse(last)[0] === JSON.parse(now)[0];
      const top = node.scrollTop;
      last = now;
      panel = moves ? movePanel(studio, acting.pick!.end, acting.pick!.id) : !step ? emptyPanel(studio) : opened ? layerKnobs(studio, pictures, o) : stepPanel(studio, pictures, step, o.unfolded, o);
      fill(node, panel.nodes);
      node.scrollTop = sameThing ? top : 0;
      if (held) (node.querySelector(`[aria-label="${CSS.escape(held)}"]`) as HTMLElement | null)?.focus({ preventScroll: true });
    }
    panel.refresh();
  };
  const later = perFrame(draw);
  studio.on('project', later);
  studio.on('preview', later);
  // An edit just after Duplicate must already address the copy, even on a slow frame.
  studio.on('choice', () => shown === studio.chosen ? later() : draw());
  // what the settings are goes along with the marker
  studio.on('time', () => studio.keying.recording && later());
  draw();
  return node;
}
