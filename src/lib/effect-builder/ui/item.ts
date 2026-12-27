// Identification belongs to the item being exported, never to the effect or the plain model on stage.
import { gameKey } from '../model/export-gear.ts';
import type { GearType } from '../model/gear.ts';
import { WORDS } from '../model/moments.ts';
import { fill, h, signButton } from './dom.ts';

interface Piece { game: boolean; name: string }
export interface Target {
  kind?: GearType;
  item: Piece;
  group: string;
  pieces: Piece[];
  need: string;
}
const blank = (): Piece => ({ game: false, name: '' });
export const newTarget = (): Target => ({ item: blank(), group: '', pieces: [blank()], need: '' });

export function itemOf(target: Target, kind: GearType) {
  const key = (p: Piece) => p.game ? gameKey(p.name) : p.name.trim();
  if (kind === 'set' || kind === 'type') {
    const pieces = target.pieces.map(key).filter(Boolean);
    return { name: target.group, pieces, need: kind === 'set' && target.need ? Number(target.need) : null };
  }
  const name = key(target.item);
  return { name, game: target.item.game ? target.item.name.trim().replace(/^game:/, '') : undefined };
}

/** Same fields on the way in and out. Each piece can come from a different place. */
export function itemFields(node: HTMLElement, target: Target, kind: GearType, changed = () => {}) {
  const set = kind === 'set', type = kind === 'type', group = set || type;
  const text = (value: string, placeholder: string) => h('input', { type: 'text', maxlength: 256, spellcheck: 'false', autocomplete: 'off', value, placeholder });
  const hint = h('p', { class: 'eb-why' });
  const explain = () => {
    const game = group ? target.pieces.some((p) => p.game) : target.item.game;
    hint.textContent = game ? 'Type the English name you see in the game, its internal name or its ID. Use /fx worn in the game to see all three in chat.'
      : type ? 'Pick a type or name your own. You can add pieces like swan-coat or swan-*.'
      : set ? 'Leave the number blank to require the whole set.' : 'Use a name, a pattern like swan-* or a place like slot:head.';
  };
  const update = () => { explain(); changed(); };
  function piece(p: Piece, i: number) {
    const source = h('select', { 'aria-label': group ? 'Source of piece ' + (i + 1) : 'Item source' },
      h('option', { value: 'mod' }, 'From my mod'), h('option', { value: 'game' }, 'From the game'));
    const name = text(p.name, ''), title = h('span');
    function label() {
      title.textContent = group ? 'Piece ' + (i + 1) + (p.game ? ' name or ID' : '') : p.game ? 'Name or ID' : 'Item name';
      name.placeholder = p.game ? 'Example Coat or 123456' : group ? 'swan-coat' : kind === 'glider' ? 'swan-glider' : 'ember-blade';
    }
    source.value = p.game ? 'game' : 'mod';
    label();
    source.addEventListener('change', () => { p.game = source.value === 'game'; label(); update(); });
    name.addEventListener('input', () => { p.name = name.value; changed(); });
    return h('div', { class: 'eb-piece' }, h('label', {}, 'Source', source), h('label', {}, title, name),
      group && signButton('trash', 'Remove piece ' + (i + 1), () => { target.pieces.splice(i, 1); draw(); update(); }, { class: 'eb-btn eb-box' }));
  }
  function draw() {
    if (!group) return void fill(node, piece(target.item, 0), hint);
    const name = text(target.group, set ? 'swan' : 'Healer');
    const types = h('datalist', { id: 'eb-types' }, WORDS.types.map((value) => h('option', { value })));
    if (type) name.setAttribute('list', types.id);
    name.addEventListener('input', () => { target.group = name.value; changed(); });
    const count = h('input', { type: 'number', min: 1, step: 1, placeholder: 'All', value: target.need });
    count.addEventListener('input', () => { target.need = count.value; changed(); });
    const add = h('button', { type: 'button', class: 'eb-btn eb-box', on: { click: () => {
      target.pieces.push(blank());
      draw();
      node.querySelector<HTMLInputElement>('.eb-piece:last-of-type input')?.focus();
    } } }, 'Add a piece');
    fill(node, h('label', {}, set ? 'Set name' : 'Armor type', name), set && h('label', {}, 'Pieces needed', count), type && types,
      h('b', {}, set ? 'Pieces in the set' : 'Your own pieces (optional)'), target.pieces.map(piece), add, hint);
  }
  draw();
  explain();
}
