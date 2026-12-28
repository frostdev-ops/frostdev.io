// The shelf: everything one can take. The effects and the ready sequences, by kind and by element; and one step deeper pictures, motions and layers.
import type { Where } from '../types.ts';
import { stem } from './import-sheet.ts';
import { placesOf } from './own-sheet.ts';
import { faceOf } from './rows.ts';
import { layerNames, newEffect } from '../model/project.ts';
import { drawing, fill, h, icon, perFrame, pressed, vars } from './dom.ts';
import { cards, type Card } from './cards.ts';
import { closeness, finds, nameOf } from './choices.ts';
import type { IconName } from './icons.ts';
import { partsShelf, type PartsTab } from './parts-shelf.ts';
import type { Pictures } from './pictures.ts';
import { hasSign, KINDS, SIGNS, signTip, type Sign } from './signs.ts';
import type { Studio } from './state.ts';

type Tab = 'all' | 'ready' | 'own' | Where;
/** What the shelves do with somebody's own pictures. */
export interface Mine {
  bring(): void;
  about(path: string): void;
  /** everything one can do with an effect of one's own, under the button that asks for it */
  menu(name: string, button: HTMLElement): void;
}
export interface Shelf {
  node: HTMLElement;
  /** opens the pictures or the motions, for the tiles of a layer */
  part(tab: PartsTab): void;
  search(): void;
}
export function shelf(studio: Studio, pictures: Pictures, o: { /** what stands under everything else, and what may lie over it */ more: readonly HTMLElement[]; tab: Tab; mine: Mine; add(name: string, at?: number): void; pull(card: Card, event: PointerEvent, node: HTMLElement): void }): Shelf {
  const { library } = studio;
  let tab: Tab = o.tab;
  let sign: Sign | null = null;

  const railButton = (id: string, name: IconName, word: string, tip: string, click: () => void) => h('button', { type: 'button', 'data-tab': id, 'data-tip': tip, on: { click } }, icon(name), h('span', {}, word));
  const turnTo = (next: Tab) => {
    tab = next;
    draw();
  };
  const rail = h('div', { class: 'eb-rail', role: 'group', 'aria-label': 'What to look through' },
    railButton('all', 'all', 'All', 'All effects', () => turnTo('all')), railButton('ready', 'time', 'Ready', 'Several effects that belong together', () => turnTo('ready')), railButton('own', 'layers', 'Yours', 'Your own effects and pictures, and a blank effect', () => turnTo('own')), h('hr', {}),
    KINDS.filter((k) => library.effects.some((e) => e.where === k.id)).map((k) => railButton(k.id, k.id, k.id[0].toUpperCase() + k.id.slice(1), k.about, () => turnTo(k.id))));

  const find = h('input', { type: 'search', placeholder: 'Search', 'aria-label': 'Search effects', autocomplete: 'off', spellcheck: 'false', on: { input: () => draw(), keydown: (e) => e.key === 'Escape' && find.value && ((find.value = ''), draw(), e.stopPropagation()) } });
  const signs = h('div', { class: 'eb-signs', role: 'group', 'aria-label': 'Element' }, SIGNS.filter((x) => library.effects.some((e) => hasSign(e, x))).map((x) =>
    h('button', { type: 'button', 'aria-label': signTip(x), 'data-tip': signTip(x), 'data-sign': x.id, vars: { '--c': x.color }, on: { click: () => ((sign = sign === x ? null : x), draw()) } }, drawing(x.path))));
  const bring = h('button', { type: 'button', class: 'eb-bring-in', 'aria-label': 'Use your own picture', 'data-tip': 'A drawing, a sprite sheet, a GIF. You can also drop it anywhere, or paste it', on: { click: () => o.mine.bring() } }, icon('picture'), h('span', {}, 'Use your own picture'), h('span', { class: 'eb-short' }, 'Own picture'));
  const count = h('p', { class: 'eb-found', role: 'status' });
  const field = cards({ label: 'Effects', columns: 2, verb: 'Look at', pull: o.pull });
  const wide = cards({ label: 'Ready sequences', columns: 1, verb: 'Look at', pull: o.pull });
  const effects = h('div', { class: 'eb-goods' }, h('div', { class: 'eb-top eb-brings' }, h('label', { class: 'eb-search' }, icon('search'), find), bring, signs, count), field.node, wide.node);
  const parts = partsShelf(studio, pictures, o.mine);
  const node = h('aside', { class: 'eb-shelf', 'aria-label': 'Shelf' }, rail, effects, parts.rail, parts.node, ...o.more);

  const looksAt = (name: string) => (studio.preview?.name === name ? studio.endPreview() : studio.look(name));
  const effectCard = (name: string, about: string): Card => ({ id: name, name: nameOf(name), about, picture: () => pictures.effect(name), on: false, press: () => looksAt(name), add: { label: `Add ${name}`, run: () => o.add(name) }, pulls: true });

  function draw(): void {
    const query = find.value;
    for (const b of rail.querySelectorAll('button')) pressed(b, b.dataset.tab === tab);
    for (const b of signs.querySelectorAll('button')) pressed(b, b.dataset.sign === sign?.id);
    const ready = tab === 'ready', own = tab === 'own';
    signs.hidden = ready || own;
    field.node.hidden = ready;
    wide.node.hidden = !ready;
    if (ready) {
      const list = library.sequences.filter((x) => finds(x, query)).sort((a, b) => closeness(a.name, query) - closeness(b.name, query));
      wide.show(list.map((x) => ({ id: x.name, name: nameOf(x.name), about: x.about, note: `${x.steps.length} effects`, picture: () => pictures.sequence(x.name), on: false, press: () => looksAt(x.name), add: { label: `Add ${x.name}`, run: () => o.add(x.name) }, pulls: true })), nothing(query));
      say(list.length, 'ready sequence');
    } else if (own) {
      const names = Object.keys(studio.project.own).filter((n) => !query || n.includes(query.toLowerCase()));
      const blank: Card = { id: ' blank', name: 'blank effect', about: 'Starts with one soft glow. Open it and build from there.', picture: () => h('span', { class: 'eb-shot eb-blank' }, icon('plus')), press: startBlank };
      const face = (n: string) => () => { const node = h('span', { class: 'eb-face' }); pictures.row(node, faceOf(studio, n, null)); return node; };
      const files = Object.entries(studio.project.pictures ?? {}).filter(([path]) => !query || path.includes(query.toLowerCase()));
      field.show([...(query ? [] : [blank]), ...names.map((n): Card => ({ ...effectCard(n, `Your own effect with ${layerNames(studio.project.own[n].block).length} layers`), picture: face(n), on: undefined, press: () => o.add(n), more: { label: `Copy, rename or delete ${n}`, run: (button) => o.mine.menu(n, button) } })),
        ...files.map(([path]): Card => ({ id: path, name: stem(path), note: 'picture', about: `Your own picture. ${placesOf(studio.project, path).length ? `Used by ${placesOf(studio.project, path).join(' and ')}` : 'Not used yet'}`, picture: () => pictures.file(path), press: () => o.mine.about(path), add: { label: `Rename, replace or remove ${stem(path)}`, run: () => o.mine.about(path), sign: 'more' } }))], nothing(query));
      fill(count, h('span', {}, `${names.length} ${names.length === 1 ? 'effect' : 'effects'}, ${files.length} ${files.length === 1 ? 'picture' : 'pictures'}`));
    } else {
      const list = library.effects.filter((e) => (tab === 'all' || e.where === tab) && (!sign || hasSign(e, sign)) && finds(e, query)).sort((a, b) => closeness(a.name, query) - closeness(b.name, query));
      field.show(list.map((e) => effectCard(e.name, e.about)), nothing(query));
      say(list.length, 'effect');
    }
    mark();
  }
  const say = (n: number, one: string, many = `${one}s`) => {
    const clear = sign && !signs.hidden ? h('button', { type: 'button', class: 'eb-tag', 'aria-label': `${sign.name}, remove the filter`, vars: { '--c': sign.color }, on: { click: () => ((sign = null), draw()) } }, drawing(sign.path), sign.name, icon('close')) : null;
    fill(count, h('span', {}, `${n} ${n === 1 ? one : many}`), clear);
  };
  const nothing = (query: string) =>
    h('div', {}, h('p', {}, query ? `Nothing here for “${query.slice(0, 30)}”.` : 'Nothing here with this sign.'), h('button', { type: 'button', class: 'eb-btn eb-box', on: { click: () => ((find.value = ''), (sign = null), (tab = 'all'), draw()) } }, 'Show all effects'));
  function startBlank(): void {
    const { project, name } = newEffect(studio.project, library);
    studio.settle();
    studio.change(project);
    o.add(name);
    studio.open();
  }

  const mark = () => {
    field.mark(studio.preview?.name ?? null);
    wide.mark(studio.preview?.name ?? null);
  };
  const deeper = () => {
    rail.hidden = effects.hidden = studio.opened;
    parts.rail.hidden = parts.node.hidden = !studio.opened;
    if (studio.opened) parts.refresh();
  };
  studio.on('preview', mark);
  studio.on('choice', perFrame(deeper));
  let owned = '';
  studio.on('project', () => {
    const now = [...Object.keys(studio.project.own), ...Object.keys(studio.project.pictures ?? {})].join();
    if (tab === 'own' && now !== owned) draw();
    owned = now;
  });
  draw();
  deeper();
  return {
    node,
    part: (next) => parts.turnTo(next),
    search: () => (studio.opened ? parts.search() : find.focus()),
  };
}
