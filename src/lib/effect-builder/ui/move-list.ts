// The list of what somebody can do. It takes the place of the shelf while it is open, stays open for one movement after another, and shows each on
// the stage as soon as the pointer or the keyboard is on it.
import type { Actor } from '../types.ts';
import { ANIMAL, isElsewhere, PERSON, type End } from '../model/staging.ts';
import { round } from '../model/values.ts';
import { elsewhereText, ENDS_NAMED, nameOfPut, noteOf, type Put, type Which } from './acting.ts';
import { segments } from './controls/small.ts';
import { attributes, fill, h, icon, perFrame, signButton, vars } from './dom.ts';
import type { Pulled } from './pull.ts';
import type { Studio } from './state.ts';

const WHICH: readonly { value: Which; label: string }[] = [{ value: 'all', label: 'All' }, { value: 'sets', label: 'Sequences' }, { value: 'stances', label: 'Stances' }, { value: 'ones', label: 'Movements' }];

export interface MoveList {
  node: HTMLElement;
}
const touch = (): boolean => matchMedia('(pointer: coarse)').matches;
export function moveList(studio: Studio, o: { /** where the next one goes in, when somebody said so (ms) */ at(): number | null; attempt(end: End, actor: Actor | null): void; pull(what: Pulled, event: PointerEvent): void; put(at: number | null): void; opened(on: boolean): void }): MoveList {
  const { acting } = studio;
  let shown = '', trying: { end: End } | null = null, asked: Element | null = null;
  const find = h('input', { type: 'search', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Search movements', on: { input: () => draw(), keydown: (e) => {
    if (e.key === 'ArrowDown') lines()[0]?.focus();
    else if (e.key !== 'Escape') return;
    else if (find.value) ((find.value = ''), draw());
    else studio.openList(null);
    e.preventDefault();
    e.stopPropagation();
  } } });
  const title = h('h2', { tabindex: -1 }), where = h('p', { class: 'eb-found', role: 'status' });
  const which = segments<Which>({ label: 'What to show', choices: WHICH.map((w) => ({ ...w, text: w.label })), change: (value) => studio.openList({ ...acting.open!, which: value }) });
  which.node.classList.add('eb-which-moves');
  const field = h('div', { class: 'eb-move-lines' });
  const node = h('div', { class: 'eb-moves', role: 'region', 'aria-label': 'Movements', hidden: true }, h('header', {}, title, signButton('close', 'Close the list', () => studio.openList(null), { class: 'eb-btn eb-only' })), h('div', { class: 'eb-top' }, h('label', { class: 'eb-search' }, icon('search'), find), which.node, where), field);
  const lines = (): HTMLButtonElement[] => [...field.querySelectorAll<HTMLButtonElement>('.eb-move-line')];

  const attempt = (end: End, what: Put | null): void => {
    if (!what && !trying) return;
    trying = what && { end };
    o.attempt(end, what && acting.showing(end, what));
  };
  function lineOf(end: End, what: Put, instead: string | null): HTMLButtonElement {
    const name = nameOfPut(what), note = noteOf(what, acting.actor(end)?.scale ?? 1), stance = acting.actor(end)?.stance;
    const on = what.kind === 'stance' && (what.clip?.id ?? undefined) === stance;
    // how many parts it has, and which of them can be pulled longer
    const parts = what.kind === 'set' ? h('span', { class: 'eb-move-parts', 'aria-hidden': 'true' }, what.set.parts.map((p) => h('i', { class: p.holds ? 'eb-holds-on' : undefined }))) : null;
    const take = (): void => {
      if (what.kind === 'move' && instead) {
        acting.replace(end, instead, what.clip);
        studio.openList(null);
      } else o.put(acting.put(end, what, o.at()));
    };
    const line = h('button', { type: 'button', class: 'eb-move-line', tabindex: -1, 'aria-label': `${what.kind === 'stance' ? 'Stand like this: ' : instead ? 'Replace with ' : 'Add '}${name}${note ? `, ${note}` : ''}`, 'aria-pressed': what.kind === 'stance' ? String(on) : null }, h('span', {}, name), parts, note ? h('small', {}, note) : null);
    let pulled = false;
    line.addEventListener('click', () => (pulled ? (pulled = false) : take()));
    line.addEventListener('pointerenter', (e) => e.pointerType !== 'touch' && !e.buttons && attempt(end, what));
    line.addEventListener('pointerleave', () => attempt(end, null));
    line.addEventListener('focus', () => line.matches(':focus-visible') && attempt(end, what));
    line.addEventListener('blur', () => attempt(end, null));
    if (what.kind !== 'stance' && !instead)
      line.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || e.pointerType === 'touch') return;
        const move = (m: PointerEvent) => {
          if (Math.hypot(m.clientX - e.clientX, m.clientY - e.clientY) < 7) return;
          stop();
          pulled = true;
          setTimeout(() => addEventListener('pointerup', () => setTimeout(() => (pulled = false)), { once: true }));
          attempt(end, null);
          o.pull({ name, face: h('span', { class: 'eb-move-face', vars: { '--c': ENDS_NAMED[end].color } }, icon('acts')), drop: (at) => o.put(acting.put(end, what, at ?? null)) }, m);
        };
        const stop = () => (removeEventListener('pointermove', move), removeEventListener('pointerup', stop));
        addEventListener('pointermove', move);
        addEventListener('pointerup', stop);
      });
    return line;
  }
  field.addEventListener('keydown', (e) => {
    const all = lines(), at = all.indexOf(document.activeElement as HTMLButtonElement), to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: all.length - 1, PageDown: Math.min(at + 10, all.length - 1), PageUp: Math.max(at - 10, 0) }[e.key];
    if (to === undefined) return;
    if (to < 0) find.focus();
    else all[to]?.focus();
    e.preventDefault();
    e.stopPropagation();
  });

  function say(end: End): void {
    const { open } = acting, last = acting.last(end), at = o.at();
    where.textContent = !open || open.instead ? 'Takes the place of the picked movement.' : open.which === 'stances' ? 'How they stand before, between and after their movements.' : at !== null ? `Goes in at ${round(at / 1000, 2)} s` : last ? `Goes in at ${round(last.at, 2)} s, after ${last.name}` : `Goes in at the ${studio.clock.playing ? 'beginning' : 'marker'}${touch() ? '' : ', or where you drag it'}`;
  }
  function draw(): void {
    const { open } = acting;
    if (!open) return;
    const { end, instead } = open, actor = acting.actor(end), query = find.value, kind = instead ? 'ones' : open.which;
    title.textContent = instead ? 'Replace with' : `What the ${end} does`;
    find.placeholder = end === 'caster' ? 'cast, raise, walk' : 'hit, flinch, roll';
    which.set(open.which);
    which.node.hidden = instead !== null;
    const away = actor && isElsewhere(actor.model), all = away ? [] : acting.lines(end, kind, query);
    fill(field, all.map((l) => ('title' in l ? h('h3', {}, l.title) : lineOf(end, l.put, instead))),
      away ? h('div', { class: 'eb-none' }, h('p', {}, elsewhereText(actor.model)), h('p', {}, 'Its movements are kept as they are. Here a plain figure stands in for it.'), h('button', { type: 'button', class: 'eb-btn eb-box', on: { click: () => acting.stand(end, PERSON) } }, 'Use the plain person')) : null,
      !away && !all.length ? h('div', { class: 'eb-none', role: 'status' }, query ? 'Nothing has these words.' : actor?.model === ANIMAL ? h('div', {}, h('p', {}, 'The plain animal only stands. The plain person can do more.'), h('button', { type: 'button', class: 'eb-btn eb-box', on: { click: () => acting.stand(end, PERSON) } }, 'Use the plain person')) : 'There are none.') : null);
    // one stop of the Tab key, and the arrow keys from there
    const first = lines()[0];
    if (first) first.tabIndex = 0;
    vars(node, { '--c': ENDS_NAMED[end].color });
    say(end);
  }

  const follow = perFrame(() => {
    const { open } = acting, actor = open && acting.actor(open.end), now = open ? JSON.stringify([open, actor?.model, actor?.stance, actor?.scale]) : '', was = shown;
    if (open && now === was) return say(open.end);
    shown = now;
    if (!open) {
      if (!was) return;
      if (trying) attempt(trying.end, null);
      const inside = node.contains(document.activeElement);
      node.hidden = true;
      o.opened(false);
      // the focus goes back to what opened the list
      if (inside && asked instanceof HTMLElement && asked.isConnected) asked.focus({ preventScroll: true });
      return;
    }
    const before = was ? JSON.parse(was)[0] : null, again = before?.end === open.end && before?.which === open.which && before?.instead === open.instead;
    if (!was) (asked = document.activeElement), (find.value = '');
    // on a phone all of it scrolls
    const scrolls = getComputedStyle(field).overflowY === 'visible' ? node : field, top = scrolls.scrollTop, held = lines().indexOf(document.activeElement as HTMLButtonElement);
    node.hidden = false;
    draw();
    scrolls.scrollTop = again ? top : 0;
    if (again && held >= 0) lines()[held]?.focus({ preventScroll: true });
    if (was) return;
    o.opened(true);
    // (on a phone the field would bring up the keyboard over the list)
    (touch() ? title : find).focus({ preventScroll: true });
  });
  studio.on('choice', follow);
  studio.on('time', () => { if (acting.open && !node.hidden && !acting.last(acting.open.end)) say(acting.open.end); });
  attributes(field, { role: 'group', 'aria-label': 'Movements' });
  return { node };
}
