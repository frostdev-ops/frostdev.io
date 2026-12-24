// The shelf one step deeper: pictures, motions and whole layers for the effect that is open.
import type { Layer } from '../types.ts';
import { addLayer, keysLostBy, layerNames, layersOf, newLayer, ownOf, pictureOf, setLayer, setLight } from '../model/project.ts';
import { effectNamed } from '../model/library.ts';
import { exampleOf, GROUPS, motionOf, placeOf, PLACES, withMotion, withPicture } from './borrow.ts';
import { cards, type Card } from './cards.ts';
import { closeness, finds } from './choices.ts';
import { fill, h, icon, pressed } from './dom.ts';
import type { IconName } from './icons.ts';
import { motionPicture } from './motion-picture.ts';
import { stem, takeInto } from './import-sheet.ts';
import type { Mine } from './shelf.ts';
import type { Pictures } from './pictures.ts';
import type { Studio } from './state.ts';

export type PartsTab = 'pictures' | 'motions' | 'layers';
export interface PartsShelf {
  rail: HTMLElement;
  node: HTMLElement;
  turnTo(tab: PartsTab): void;
  refresh(): void;
  search(): void;
}
export const pictureName = (file: string): string => file.replace(/^.*\//, '').replace(/\.png$/, '');
const matches = (text: string, query: string): boolean => {
  const have = text.toLowerCase();
  return query.toLowerCase().split(/\s+/).filter(Boolean).every((w) => have.includes(w));
};

export function partsShelf(studio: Studio, pictures: Pictures, mine: Mine): PartsShelf {
  const { library, motions } = studio.data;
  let tab: PartsTab = 'pictures';
  let group = 'All';
  /** the effect whose layers one looks through */
  let source: string | null = null;

  const button = (id: string, name: IconName, word: string, tip: string, click: () => void) => h('button', { type: 'button', 'data-tab': id, 'data-tip': tip, on: { click } }, icon(name), h('span', {}, word));
  const lamp = button('light', 'lamp', 'Light', 'Add a light that shines on the ground', () => {
    studio.editOwn((p, name) => setLight(p, name, { color: '#ffffff', radius: 6, brightness: 3, lifetime: 1.2, fadeIn: 0.1, fadeOut: 0.6, offset: [0, 1, 0] }), undefined, 'light');
  });
  const rail = h('div', { class: 'eb-rail', role: 'group', 'aria-label': 'What to look through' },
    button('pictures', 'picture', 'Pictures', 'What a sprite looks like', () => turnTo('pictures')), button('motions', 'motion', 'Motions', 'How the sprites move', () => turnTo('motions')), button('layers', 'layers', 'Layers', 'Whole layers of other effects', () => turnTo('layers')), h('hr', {}),
    button('blank', 'plus', 'Blank', 'Add a blank layer: a small burst of glowing points', () => studio.editOwn((p, name) => addLayer(p, name, newLayer(library), Infinity, 'glow'), undefined, studio.rows.length)), lamp);

  const find = h('input', { type: 'search', placeholder: 'Search', autocomplete: 'off', spellcheck: 'false', on: { input: () => draw() } });
  const groups = h('div', { class: 'eb-groups', role: 'group', 'aria-label': 'Group' });
  const count = h('p', { class: 'eb-found', role: 'status' });
  const small = cards({ label: 'Pictures', columns: 3, verb: 'Use the picture' });
  const two = cards({ label: 'Motions and layers', columns: 2, verb: 'Use' });
  const node = h('div', { class: 'eb-goods' }, h('div', { class: 'eb-top' }, h('label', { class: 'eb-search' }, icon('search'), find), groups, count), small.node, two.node);

  const at = () => (typeof studio.part === 'number' ? studio.part : 0);
  const edit = (change: (layer: Layer) => Layer | null) => {
    let lost = false;
    studio.editOwn((p, name) => {
      const layer = ownOf(p, name)?.block.particles?.[at()], next = layer && change(layer);
      lost = !!next && keysLostBy(p, name, at(), next) !== null;
      return next ? setLayer(p, name, at(), next) : p;
    });
    if (lost) studio.keysGone();
  };
  const taking = (layer: Layer, called: string) => () => {
    const place = studio.rows.length;
    studio.editOwn((p, name) => addLayer(p, name, layer, Infinity, called), undefined, place);
  };
  const strip = (layer: Layer): Layer => {
    const next = { ...layer };
    for (const k of Object.keys(next) as (keyof Layer)[]) if (next[k] === undefined) delete next[k];
    return next;
  };

  function draw(): void {
    const query = find.value;
    find.setAttribute('aria-label', `Search ${tab}`);
    for (const b of rail.querySelectorAll('button')) if (['pictures', 'motions', 'layers'].includes(b.dataset.tab!)) pressed(b, b.dataset.tab === tab);
    small.node.hidden = tab !== 'pictures';
    two.node.hidden = tab === 'pictures';
    const names = tab === 'pictures' ? ['All', 'Yours', ...GROUPS.map((g) => g.name)] : tab === 'motions' ? ['All', ...PLACES] : [];
    if (!names.includes(group)) group = 'All';
    groups.hidden = !names.length;
    fill(groups, names.map((name) => {
      const b = h('button', { type: 'button', on: { click: () => ((group = name), draw()) } }, name);
      pressed(b, group === name);
      return b;
    }));
    const layer = studio.layer;
    if (tab === 'pictures') {
      const words = GROUPS.find((g) => g.name === group)?.words;
      const own = Object.entries(studio.project.pictures ?? {}).filter(([path]) => (group === 'All' || group === 'Yours') && matches(`${path} your own`, query));
      const list = group === 'Yours' ? [] : studio.data.pictures.filter((p) => library.files[p.file] && (!words || p.words.some((w) => words.includes(w))) && matches(`${p.file} ${p.about} ${p.words.join(' ')}`, query));
      const bring: Card = { id: ' bring', name: 'your own', about: 'Bring a picture of your own: a drawing, a sprite sheet, a GIF', picture: () => h('span', { class: 'eb-shot eb-blank' }, icon('plus')), press: () => mine.bring() };
      const ours = own.map(([path, picture]): Card => ({ id: path, name: stem(path), about: `Your own picture${picture.frames ? `, ${picture.frames.columns * picture.frames.rows} frames` : ''}`, picture: () => pictures.file(path), on: false, press: () => (studio.layer?.texture === path ? undefined : takeInto(studio, pictureOf(studio.project, path) ?? picture, stem(path), path)), add: { label: `Rename, replace or remove ${stem(path)}`, run: () => mine.about(path), sign: 'more' } }));
      small.show([...(query || (group !== 'All' && group !== 'Yours') ? [] : [bring]), ...ours, ...list.map((p): Card => ({ id: p.file, name: pictureName(p.file), about: p.about, picture: () => pictures.file(p.file), on: false, press: () => edit((l) => strip({ ...l, ...withPicture(studio.data, l, p.file) })) }))], 'No such picture.');
      small.mark(layer?.texture ?? null);
      say(own.length + list.length, 'picture');
    } else if (tab === 'motions') {
      const list = motions.filter((m) => exampleOf(library, m) && (group === 'All' || placeOf(m) === group) && matches(`${m.name} ${m.about} ${m.id}`, query));
      const plain: Card = { id: 'plain', name: 'Fly and fall', about: 'Kiln’s own motion: sprites fly out, slow down and fall. No shader.', picture: () => motionPicture(studio.data, null), on: false, press: () => edit((l) => withMotion(studio.data, l, null)) };
      const withPlain = (group === 'All' || group === 'In the air') && matches(`${plain.name} ${plain.about}`, query);
      two.show([...(withPlain ? [plain] : []), ...list.map((m): Card => ({ id: m.id, name: m.name, about: m.about, picture: () => motionPicture(studio.data, m), on: false, press: () => takeMotion(m.id) }))], 'No such motion.');
      two.mark(layer ? (motionOf(motions, layer)?.id ?? 'plain') : null);
      say(list.length + Number(withPlain), 'motion');
    } else if (source) {
      const info = effectNamed(library, source)!, called = layerNames(info.block);
      const list = layersOf({ block: info.block, names: called, off: [] });
      two.show(list.map((r, i): Card => ({ id: String(i), name: r.name, about: motionOf(motions, r.layer)?.name ?? 'A layer', note: motionOf(motions, r.layer)?.name, picture: () => (r.layer.texture ? pictures.file(r.layer.texture) : h('span', { class: 'eb-shot' })), press: taking(r.layer, r.name), add: { label: `Add the layer ${r.name}`, run: taking(r.layer, r.name) } })));
      fill(count, h('button', { type: 'button', class: 'eb-tag', on: { click: () => ((source = null), draw()) } }, icon('back'), 'All effects'), h('b', {}, source));
    } else {
      const list = library.effects.filter((e) => finds(e, query)).sort((a, b) => closeness(a.name, query) - closeness(b.name, query));
      two.show(list.map((e): Card => ({ id: e.name, name: e.name, about: e.about, note: String(e.block.particles?.length ?? 0), picture: () => pictures.effect(e.name), press: () => ((source = e.name), draw()) })));
      say(list.length, 'effect');
      count.prepend('Take a layer out of one of ');
    }
    lamp.hidden = studio.light !== null;
  }
  const say = (n: number, one: string) => fill(count, h('span', {}, `${n} ${one}${n === 1 ? '' : 's'}`));
  function takeMotion(id: string): void {
    const motion = motions.find((m) => m.id === id)!;
    edit((l) => withMotion(studio.data, l, motion));
    // a clock hand and the edge of a circle are drawn standing up
    const step = studio.step;
    if (step && !step.pitch && ['shapes.clock-hand', 'shapes.rim'].includes(id)) {
      const from = studio.usedBy(step)?.from, pitch = from ? (effectNamed(library, from) as { pitch?: number } | undefined)?.pitch : 0;
      if (!pitch) studio.note({ text: 'This motion stands upright. To lay it flat, pitch the effect by -90.', action: { label: 'Lay it flat', run: () => studio.editStep({ pitch: -90 }) } });
    }
  }
  function turnTo(next: PartsTab): void {
    if (tab !== next) find.value = '';
    tab = next;
    source = null;
    draw();
  }
  let last = '';
  let had = studio.project.pictures;
  return {
    rail, node, turnTo,
    refresh() {
      const layer = studio.layer;
      const now = JSON.stringify([studio.chosen, studio.part]), same = studio.project.pictures === had;
      had = studio.project.pictures;
      if (!same || now !== last || !node.querySelector('.eb-card')) {
        last = now;
        draw();
      }
      small.mark(layer?.texture ?? null);
      if (tab === 'motions') two.mark(layer ? (motionOf(motions, layer)?.id ?? 'plain') : null);
      lamp.hidden = studio.light !== null;
    },
    search: () => find.focus(),
  };
}
