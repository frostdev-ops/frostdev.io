// The rows of the time line that say what the caster and the target do: a bar for each movement, with the slopes it comes in and goes out by, the
// rounds of one that repeats, the part where it only holds its last pose, and its moments. Everything can be pulled, and goes with the keys, too.
import type { Actor, BodyRow } from '../types.ts';
import { gapsOf, marksOf, type Span } from '../model/moves.ts';
import type { End } from '../model/staging.ts';
import { clamp, round } from '../model/values.ts';
import { ENDS_NAMED, ROWS_NAMED, type Grip } from './acting.ts';
import { attributes, drag, fill, h, s, vars } from './dom.ts';
import type { Studio } from './state.ts';

/** What the time line has for its rows. */
export interface Scale {
  /** points of the screen for a second */
  readonly per: number;
  /** seconds there is room for */
  readonly span: number;
  /** what is near something holds there. without: movements in the hand */
  hold(time: number, free: boolean, without: { end: End; ids: ReadonlySet<string> }): { time: number; at: boolean };
  snap(time: number | null): void;
  /** something is in the hand, so the scale stays as it is */
  pulling(on: boolean): void;
  /** the row of something new is brought to where one sees it */
  reveal(node: HTMLElement): void;
  /** the next bar of the rows of the effects, for the arrow keys: first or last */
  effects(from: 'above' | 'below'): HTMLElement | null;
}
export interface MoveRows {
  node: HTMLElement;
  update(): void;
  /** its first or last bar */
  bar(which: 'first' | 'last'): HTMLElement | null;
}
interface Bar {
  node: HTMLElement;
  span: Span;
  drawn: string;
  art: SVGSVGElement;
  name: HTMLElement;
  grips: Record<'in' | 'out', HTMLElement>;
}

export function moveRows(studio: Studio, end: End, o: Scale): MoveRows {
  const { acting } = studio, { name, color } = ENDS_NAMED[end], bars = new Map<string, Bar>();
  const link = (word: string, tip: string, which: 'all' | 'sets') => h('button', { type: 'button', class: 'eb-more-moves', 'aria-label': `${word.slice(2)} for the ${end}`, 'data-tip': tip, on: { click: () => studio.openList({ end, which, instead: null }) } }, word);
  const head = h('div', { class: 'eb-cast-head' }, h('div', { class: 'eb-who' }, h('h3', {}, name)), h('div', { class: 'eb-cast-links' }, link('+ Movement', 'Every movement of this figure, one by one', 'all'), link('+ Sequence', 'Movements that belong together: a cast’s start, its hold and its end', 'sets')));
  const lines = h('div', { class: 'eb-cast-rows' });
  const node = h('section', { class: 'eb-cast', 'data-end': end, 'aria-label': `What the ${end} does`, vars: { '--c': color } }, head, lines);
  interface Row { node: HTMLElement; lane: HTMLElement; stance: HTMLButtonElement | null; ties: HTMLElement }
  const rows = new Map<BodyRow, Row>();
  /** what was picked when the rows were drawn last */
  let picked = '';

  function makeRow(row: BodyRow): Row {
    const { name: word, about } = ROWS_NAMED[row], ties = h('div', { class: 'eb-ties', 'aria-hidden': 'true' });
    // only its name is a button: a press beside it moves the marker, as on every row
    const stance = row === 'body' ? h('button', { type: 'button', class: 'eb-stance', 'data-tip': 'How they stand before, between and after. Press to pick another stance', on: { click: () => studio.openList({ end, which: 'stances', instead: null }) } }) : null;
    const lane = h('div', { class: 'eb-lane' }, row === 'body' ? h('i', { class: 'eb-stands', 'aria-hidden': 'true' }) : null, stance, ties);
    return { node: h('div', { class: 'eb-row eb-move-row', 'data-row': row }, h('div', { class: 'eb-who', 'data-tip': `${about}. Right-click for more` }, h('span', { class: 'eb-row-name' }, word)), lane), lane, stance, ties };
  }
  function makeBar(id: string): Bar {
    const now = () => bars.get(id)!.span;
    const art = s('svg', { class: 'eb-move-art', 'aria-hidden': 'true' }), called = h('span', { class: 'eb-move-name', 'aria-hidden': 'true' });
    const left = h('u', { class: 'eb-end eb-left' }), right = h('u', { class: 'eb-end eb-rightend' });
    const grips = { in: h('i', { class: 'eb-fade-knob', 'data-tip': 'Goes into it' }), out: h('i', { class: 'eb-fade-knob', 'data-tip': 'Goes out of it' }) };
    const bar = h('div', { class: 'eb-span eb-move', role: 'slider', tabindex: 0, 'aria-valuemin': 0, 'data-move': id }, art, called, left, right, grips.in, grips.out);
    const pull = (target: Element, grip: Grip) =>
      drag(target, (e) => {
        const touch = e.pointerType === 'touch', from: { actor: Actor; span: Span } = { actor: acting.actor(end)!, span: now() };
        // a finger there may want to scroll, so it picks when it is let go
        if (!touch) acting.choose(end, id);
        const { move } = from.span, along = grip === 'right' ? acting.followers(end, id) : new Set<string>();
        const ids = new Set([id, ...along, ...(grip === 'whole' && move.set !== null ? (from.actor.moves ?? []).filter((m) => m.set === move.set).map((m) => m.id) : [])]);
        o.pulling(true);
        bar.classList.add('eb-pulled');
        let far = false;
        e.preventDefault();
        bar.focus({ preventScroll: true });
        return {
          move(m) {
            if (!far && Math.abs(m.clientX - e.clientX) > (touch ? 8 : 3)) {
              far = true;
              acting.choose(end, id);
            }
            // Alt: this part alone, and nothing holds it
            if (far) o.snap(acting.pull(end, from, grip, (m.clientX - e.clientX) / o.per, m.altKey, (t) => o.hold(t, m.altKey, { end, ids: m.altKey ? new Set([id]) : ids })));
          },
          end(_, cancelled) {
            if (touch && !cancelled) acting.choose(end, id);
            bar.classList.remove('eb-pulled');
            o.snap(null);
            o.pulling(false);
            studio.settle();
          },
        };
      });
    pull(bar, 'whole');
    pull(left, 'left');
    pull(right, 'right');
    pull(grips.in, 'in');
    pull(grips.out, 'out');
    bar.addEventListener('focus', () => bar.matches(':focus-visible') && acting.choose(end, id));
    bar.addEventListener('keydown', (e) => {
      // (after one step back nothing is picked, though the focus is still here)
      if (e.key === 'Delete' || e.key === 'Backspace') acting.choose(end, id);
      const way = { ArrowLeft: -1, ArrowRight: 1 }[e.key], much = e.shiftKey ? 250 : 50;
      if (way) acting.nudge(end, id, way * much, e.ctrlKey || e.metaKey ? 'longer' : 'move', e.altKey);
      else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        const all = [...bars.values()].map((b) => b.node), next = all[all.indexOf(bar) + (e.key === 'ArrowUp' ? -1 : 1)] ?? o.effects(e.key === 'ArrowUp' ? 'above' : 'below');
        next?.focus();
      } else if (e.key === 'Home') acting.nudge(end, id, -now().from, 'move', false);
      else if (e.key === 'Delete' || e.key === 'Backspace') acting.remove();
      else if (e.key === 'Enter') studio.openList({ end, which: 'ones', instead: id });
      else return;
      e.preventDefault();
      e.stopPropagation();
    });
    // the moment under the pointer says its name, else the bar says its own
    bar.addEventListener('pointermove', (e) => {
      if (e.buttons || e.target !== bar) return;
      const span = now(), entry = acting.list(end)(span.move.clip), x = e.clientX - bar.getBoundingClientRect().left;
      const mark = entry && marksOf(span.move, entry).find((m) => Math.abs(((m.at - span.from) / 1000) * o.per - x) < 6), full = acting.nameOf(end, span.move);
      const tip = mark?.name ?? `${full}. Pull it, or its ends${span.move.set === null ? '' : '. Alt takes this part alone'}`;
      if (bar.getAttribute('data-tip') !== tip) bar.setAttribute('data-tip', tip);
    });
    return { node: bar, span: null!, drawn: '', art, name: called, grips };
  }

  function drawBar(it: Bar, span: Span): void {
    it.span = span;
    const { per } = o, { move } = span, on = acting.pick?.id === move.id && acting.pick.end === end, x = (ms: number): number => ((ms - span.from) / 1000) * per;
    const wide = Math.max(x(span.to), 4), gone = Math.max(x(span.until), wide), up = clamp(x(span.from + span.fadeIn), 0, wide), high = it.node.clientHeight || 24;
    vars(it.node, { left: `${(span.from / 1000) * per}px`, width: `${wide}px` });
    it.node.classList.toggle('eb-picked', on);
    it.node.classList.toggle('eb-lost', span.lost);
    const short = acting.shortName(end, move), full = acting.nameOf(end, move), entry = acting.list(end)(move.clip), marks = entry ? marksOf(move, entry) : [];
    if (it.name.textContent !== short) it.name.textContent = short;
    vars(it.name, { left: `${Math.min(up + 4, Math.max(wide - 24, 8))}px` });
    it.name.hidden = wide < 26;
    vars(it.grips.in, { left: `${up}px` });
    vars(it.grips.out, { left: `${gone}px` });
    it.grips.in.hidden = it.grips.out.hidden = !on || span.lost;
    const drawn = [wide, gone, up, high, span.round, span.heldFrom, ...marks.map((m) => x(m.at))].join();
    if (it.drawn !== drawn) {
      it.drawn = drawn;
      const top = 0.5, low = high - 0.5, rounds: string[] = [], held: string[] = [], every = span.round === null ? 0 : (span.round / 1000) * per;
      if (every > 5) for (let k = 1; k < 400 && every * k < wide - 3; k++) rounds.push(`M${round(every * k, 1)} 3V${high - 3}`);
      // from here on nothing moves any more
      if (span.heldFrom !== null) for (let t = Math.max(x(span.heldFrom), 0) - high; t < wide; t += 7) { const a = Math.max(t, x(span.heldFrom), 0), b = Math.min(t + high, wide); if (b > a) held.push(`M${round(a, 1)} ${round(high - (a - t), 1)}L${round(b, 1)} ${round(high - (b - t), 1)}`); }
      attributes(it.art, { width: Math.ceil(gone) + 1, height: high });
      fill(it.art, s('path', { class: 'eb-move-shape', d: `M.5 ${low}L${Math.max(up, 0.5)} ${top}H${wide - 0.5}L${gone - 0.5} ${low}Z` }), held.length ? s('path', { class: 'eb-move-held', d: held.join('') }) : null, rounds.length ? s('path', { class: 'eb-move-round', d: rounds.join('') }) : null,
        marks.map((m) => { const at = round(clamp(x(m.at), 0, wide), 1); return [s('path', { class: 'eb-move-at', d: `M${at} 0V${high}` }), s('path', { class: 'eb-move-mark', d: `M${at - 3.5} -1h7l-3.5 5Z` })]; }));
    }
    const part = acting.partOf(end, move);
    attributes(it.node, {
      'aria-label': `${full}, ${part ? `${part.part} of ${part.set}, ` : ''}${ROWS_NAMED[span.row].name.toLowerCase()}, start`, 'aria-valuenow': round(span.from / 1000, 2), 'aria-valuemax': round(o.span, 1),
      'aria-valuetext': `starts at ${round(span.from / 1000, 2)} seconds, lasts ${round((span.to - span.from) / 1000, 2)} seconds${span.lost ? '. Only Glimmer for desktop shows it' : ''}`,
    });
  }
  /** The name of the stance stands where nothing lies over it: at the first place wide enough, or at the widest. */
  function drawStance(row: Row, spans: readonly Span[]): void {
    const { per, span } = o, word = acting.stanceName(end), button = row.stance!;
    if (button.textContent !== word) button.textContent = word;
    attributes(button, { 'aria-label': `Stance of the ${end}: ${word}` });
    const need = word.length * 6.2 + 20, free = gapsOf(spans.map((x) => ({ ...x, lost: false })), 'body', span * 1000).map(([a, b]) => [(a / 1000) * per, (b / 1000) * per]);
    const best = free.reduce((a: number[] | null, b) => (a && a[1] - a[0] >= Math.min(need, b[1] - b[0]) ? a : b), null);
    button.hidden = !best || best[1] - best[0] < 34;
    if (best) vars(button, { left: `${best[0]}px`, 'max-width': `${Math.max(best[1] - best[0], 0)}px` });
  }
  /** What belongs together stands on one line. */
  function drawTies(row: Row, spans: readonly Span[]): void {
    const sets = new Map<string, Span[]>();
    for (const x of spans) if (x.move.set !== null) sets.set(x.move.set, [...(sets.get(x.move.set) ?? []), x]);
    fill(row.ties, [...sets.values()].filter((all) => all.length > 1).map((all) => {
      const from = Math.min(...all.map((x) => x.from)), to = Math.max(...all.map((x) => x.to));
      return h('i', { vars: { left: `${(from / 1000) * o.per}px`, width: `${((to - from) / 1000) * o.per}px` } });
    }));
  }

  return {
    node,
    update() {
      const there = acting.actor(end) !== null, spans = acting.spans(end), wanted = acting.rows(end);
      node.hidden = !there || studio.opened;
      if (node.hidden) return;
      for (const [row, it] of rows) if (!wanted.includes(row)) (it.node.remove(), rows.delete(row));
      wanted.forEach((row, i) => {
        let it = rows.get(row);
        if (!it) rows.set(row, (it = makeRow(row)));
        if (lines.children[i] !== it.node) lines.insertBefore(it.node, lines.children[i] ?? null);
      });
      for (const [id, it] of bars) if (!spans.some((x) => x.move.id === id)) (it.node.remove(), bars.delete(id));
      for (const span of spans) {
        const { id } = span.move, { lane, ties } = rows.get(span.row)!;
        let it = bars.get(id);
        if (!it) bars.set(id, (it = makeBar(id)));
        // (never taken out and put in again while it is in somebody's hand: it would lose the pointer)
        if (it.node.parentElement !== lane) lane.insertBefore(it.node, ties);
        drawBar(it, span);
      }
      // the arrow keys and Tab go through them in the order of time
      const order = spans.map((x) => [x.move.id, bars.get(x.move.id)!] as const);
      bars.clear();
      for (const [id, it] of order) bars.set(id, it);
      for (const [row, it] of rows) {
        const own = spans.filter((x) => x.row === row);
        if (it.stance) drawStance(it, own);
        drawTies(it, own);
      }
      const now = acting.pick?.end === end ? acting.pick.id : '';
      if (now && now !== picked) o.reveal(bars.get(now)!.node.closest<HTMLElement>('.eb-row')!);
      picked = now;
    },
    bar(which) { const all = [...bars.values()]; return (which === 'first' ? all[0] : all.at(-1))?.node ?? null; },
  };
}
