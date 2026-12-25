// The panel on the right while a movement is picked: when it is, how it goes over into what is round it, and what of the body it moves.
import type { BodyRow } from '../types.ts';
import { marksOf } from '../model/moves.ts';
import { isElsewhere, type End } from '../model/staging.ts';
import { round } from '../model/values.ts';
import { elsewhereText, ENDS_NAMED, ROWS_NAMED } from './acting.ts';
import { namedNumber } from './controls/number.ts';
import { part, pick } from './controls/small.ts';
import { fill, h, icon, signButton } from './dom.ts';
import { binder, type Panel } from './panel.ts';
import type { Studio } from './state.ts';

/** What the panel is built for: with another one of these it is built anew. */
export function moveShape(studio: Studio): string | null {
  const { acting } = studio, { pick } = acting, span = pick && acting.span(pick.end, pick.id);
  if (!pick || !span) return null;
  return JSON.stringify([pick.id, pick.end, span.move.clip, span.move.set !== null, acting.way(pick.end, span.move), span.move.travel === true]);
}

export function movePanel(studio: Studio, end: End, id: string): Panel {
  const { acting } = studio, all = binder(), { bind, also, refresh } = all, done = () => studio.settle();
  const first = acting.span(end, id)!, now = () => acting.span(end, id) ?? first, { move } = first, entry = acting.list(end)(move.clip), name = acting.nameOf(end, move);
  const seconds = (label: string, tip: string, value: () => number, change: (ms: number) => void, min = 0, max = 60) => bind(namedNumber({ label, tip, unit: 's', step: 0.05, min, max, change: (v) => change(Math.round(v * 1000)), done }), () => round(value() / 1000, 3));

  const about = h('p');
  also(() => {
    const at = now(), of = acting.partOf(end, at.move);
    about.textContent = `${ENDS_NAMED[end].the}, ${ROWS_NAMED[at.row].name.toLowerCase()}${of ? `. ${of.part} of ${of.set}, whose parts move together` : at.move.set !== null ? '. Part of a sequence, whose parts move together' : ''}`;
  });
  const head = h('header', { class: 'eb-head eb-head-move' }, h('span', { class: 'eb-head-pic', vars: { '--c': ENDS_NAMED[end].color } }, icon('acts')), h('div', {}, h('h2', {}, name), about));
  const replace = h('button', { type: 'button', class: 'eb-open', 'data-tip': 'Another movement in its place', on: { click: () => studio.openList({ end, which: 'ones', instead: id }) } }, icon('acts'), h('b', {}, 'Replace with'));
  const acts = h('div', { class: 'eb-acts3' }, replace, signButton('copy', 'Duplicate', () => acting.paste(true), { class: 'eb-square' }), signButton('trash', 'Remove', () => acting.remove(), { class: 'eb-square' }));
  const lost = isElsewhere(move.clip) ? h('div', { class: 'eb-advice' }, h('p', {}, icon('warn'), h('span', {}, elsewhereText(move.clip)))) : null;

  const again = h('p', { class: 'eb-why' }), usual = h('button', { type: 'button', class: 'eb-own-fades', on: { click: () => (done(), acting.edit(end, id, { in: null, out: null }, 'fades'), done()) } }, 'Fade as in the game');
  also(() => {
    const at = now();
    again.hidden = at.round === null;
    if (at.round !== null) again.textContent = `It repeats every ${round(at.round / 1000, 2)} s. Pull its end on the time line to make it last longer.${acting.followers(end, id).size ? ' What comes after it moves along.' : ''}`;
    usual.hidden = at.move.in === null && at.move.out === null;
  });
  const time = part('Time',
    h('div', { class: 'eb-three' },
      seconds('At', 'Seconds on the time line', () => now().from, (ms) => acting.nudge(end, id, ms - now().from, 'move', false), 0, 600),
      seconds('Length', entry?.loops ? 'One that repeats goes round for as long as that' : 'Longer than the movement: it holds its last pose', () => now().to - now().from, (ms) => acting.edit(end, id, { for: ms }, 'long'), 0.03, 600),
      bind(namedNumber({ label: 'Speed', tip: '2 moves twice as fast', step: 0.05, min: 0.1, max: 8, change: (speed) => acting.edit(end, id, { speed }, 'speed'), done }), () => now().move.speed),
      seconds('In', 'Seconds to go into it', () => now().fadeIn, (ms) => acting.edit(end, id, { in: ms }, 'in')),
      seconds('Out', 'Seconds to go out of it', () => now().fadeOut, (ms) => acting.edit(end, id, { out: ms }, 'out')),
      seconds('Cut at the start', 'Seconds of the movement itself that are left out', () => now().move.skip, (ms) => acting.edit(end, id, { skip: ms }, 'skip'))),
    again, usual);

  const rows: (BodyRow | null)[] = [null, 'body', 'upper', 'over'];
  const which = bind(pick({ label: 'Body part', tip: 'What it moves. Upper body: the legs go on with what is below, so somebody casts while they walk. On top: added to whatever is below',
    choices: rows.map((r) => ({ value: r ?? '', label: r ? ROWS_NAMED[r].name : `As in the game: ${ROWS_NAMED[entry?.row ?? 'body'].name.toLowerCase()}` })), change: (v) => (done(), acting.edit(end, id, { row: (v || null) as BodyRow | null }, 'row'), done()) }), () => now().move.row ?? '');
  // only for one that goes somewhere. One that repeats stays on the spot; it goes only when somebody said so
  const way = acting.way(end, move), goes = way && bind(pick({ label: 'Across the ground', tip: 'Whether it takes them over the ground, as a roll does in the game',
    choices: [{ value: '', label: 'As in the game' }, { value: 'no', label: 'Stays on the spot' }, ...(way.loops && move.travel ? [{ value: 'yes', label: 'Goes on as it repeats' }] : [])],
    change: (v) => (done(), acting.edit(end, id, { travel: v === '' ? undefined : v === 'yes' }, 'way'), done()) }), () => ({ true: 'yes', false: 'no' })[String(now().move.travel)] ?? '');
  const stands = h('span'), stance = h('button', { type: 'button', class: 'eb-leads', 'data-tip': 'How they stand before, between and after their movements', on: { click: () => studio.openList({ end, which: 'stances', instead: null }) } }, h('span', {}, 'Stance'), stands, icon('next'));
  also(() => void (stands.textContent = acting.stanceName(end)));
  const apart = move.set === null ? null : h('button', { type: 'button', class: 'eb-btn eb-box', 'data-tip': 'This part goes on by itself', on: { click: () => acting.apart() } }, 'Take it apart');
  const marks = h('p', { class: 'eb-why' });
  also(() => fill(marks, entry ? marksOf(now().move, entry).map((m) => `${m.name} at ${round(m.at / 1000, 2)} s`).join(', ') : ''));
  return { nodes: [head, acts, lost, time, part('Moves', which, goes, stance, apart, marks)], refresh };
}
