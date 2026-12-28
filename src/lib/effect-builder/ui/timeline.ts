// The time line: one row per effect, or per layer when an effect is open. Rows can be pulled along, their ends make them shorter, and the
// marker scrubs. Everything works with the arrow keys too.
import { attributes, drag, fill, h, icon, perFrame, pressed, relabel, signButton, vars } from './dom.ts';
import { drawGlow } from './glow.ts';
import { keyBar } from './key-bar.ts';
import { keyRows, type KeyRows } from './key-rows.ts';
import { clamp, round } from '../model/values.ts';
import { ENDS } from '../model/staging.ts';
import { moveRows, type MoveRows } from './move-rows.ts';
import { layerRows, stepRows, type TimeRow } from './rows.ts';
import type { Pictures } from './pictures.ts';
import type { Studio } from './state.ts';

export interface Timeline {
  node: HTMLElement;
  tick(time: number, running: boolean): void;
  /** the time under the pointer when it is over the rows, in milliseconds */
  timeAt(x: number, y: number): number | null;
  /** the moment under the pointer in the time of a row's keyframes; null: they are folded */
  momentAt(row: string, x: number): number | null;
  /** shows where something would land; null takes the mark away */
  mark(milliseconds: number | null): void;
  zoom(times: number): void;
  resize(): void;
}
const RIGHT = 22;
const seconds = (v: number): string => `${round(v, 2)} seconds`;

export function timeline(studio: Studio, pictures: Pictures, o: { seek(seconds: number): void; by(seconds: number): void; length(): number; zoomed(times: number): void }): Timeline {
  const ruler = h('div', { class: 'eb-ruler', role: 'slider', tabindex: 0, 'aria-label': 'Time marker', 'aria-valuemin': 0 });
  const list = h('div', { class: 'eb-rows', role: 'list' });
  const marker = h('div', { class: 'eb-marker', 'aria-hidden': 'true' }), top = h('i', { class: 'eb-marker-top', 'aria-hidden': 'true' });
  const land = h('div', { class: 'eb-land', 'aria-hidden': 'true', hidden: true });
  const snapLine = h('div', { class: 'eb-snap', 'aria-hidden': 'true', hidden: true });
  // where the bar above has no room for its slider
  const less = signButton('minus', 'Show more of the time', () => zoomTo(zoomed / 2)), more = signButton('plus', 'Show the time larger', () => zoomTo(zoomed * 2));
  const inner = h('div', { class: 'eb-time-in' }, h('div', { class: 'eb-ruler-row' }, h('div', { class: 'eb-corner' }, less, more), ruler), list, land, snapLine, marker);
  list.setAttribute('aria-label', 'Effects on the time line');
  const node = h('div', { class: 'eb-time-scroll' }, inner), whole = h('section', { class: 'eb-time', 'aria-label': 'Time line' }, node, keyBar(studio));

  let zoomed = 1;
  let span = 5;
  let perSecond = 100;
  let names = 216;
  let now = 0;
  let pulling = false;
  interface Shown {
    row: TimeRow;
    /** the row with its keyframes under it */
    node: HTMLElement;
    line: HTMLElement;
    keys: KeyRows | null;
    unfold: HTMLButtonElement;
    bar: HTMLElement;
    canvas: HTMLCanvasElement;
    drawn: string;
    only: HTMLButtonElement;
    eye: HTMLButtonElement;
    name: HTMLButtonElement;
    picture: HTMLElement;
    fades: { in: HTMLElement; out: HTMLElement; inKnob: HTMLElement; outKnob: HTMLElement };
  }
  const shown = new Map<string, Shown>();

  // ---- the scale -------------------------------------------------------------------------------------------------------------
  const end = (row: TimeRow) => (row.ends === Infinity ? row.from + 2 : row.ends);
  const most = (row: TimeRow) => Math.max(end(row), row.keys?.last ?? 0);
  function measure(rows: readonly TimeRow[]): void {
    names = parseFloat(getComputedStyle(node).getPropertyValue('--eb-names')) || 216;
    if (!pulling) span = Math.max(1.2, o.length(), studio.opened ? 0 : studio.acting.ends, ...rows.map(most)) * 1.07;
    perSecond = Math.max(4, ((node.clientWidth - names - RIGHT) / span) * zoomed);
    vars(inner, { width: `${Math.ceil(names + span * perSecond + RIGHT)}px` });
  }
  function rule(): void {
    const steps = [0.05, 0.1, 0.25, 0.5, 1, 2, 5, 10, 30, 60];
    const every = steps.find((x) => x * perSecond >= 52) ?? 120;
    const between = every >= 1 ? every / 2 : every / 5;
    const ticks: HTMLElement[] = [];
    for (let i = 0; i * between <= span + 1e-6 && i < 1000; i++) {
      const t = round(i * between, 3), big = Math.abs(t / every - Math.round(t / every)) < 1e-6;
      ticks.push(h('i', { class: big ? 'eb-big' : undefined, vars: { left: `${t * perSecond}px` } }));
      if (big) ticks.push(h('span', { vars: { left: `${t * perSecond}px` } }, t === 0 ? '0 s' : String(t)));
    }
    fill(ruler, ticks, top);
    attributes(ruler, { 'aria-valuemax': round(o.length(), 2) });
  }

  // ---- the rows --------------------------------------------------------------------------------------------------------------
  const rowsNow = (): TimeRow[] => (studio.opened ? layerRows(studio) : stepRows(studio));
  function make(row: TimeRow): Shown {
    const at = () => shown.get(row.key)!.row;
    const picture = h('span', { class: 'eb-row-pic' });
    const name = h('button', { type: 'button', class: 'eb-row-name', on: { click: () => at().choose() } });
    const only = signButton('only', 'Only this', () => at().only());
    const eye = signButton('eye', 'Switch off', () => at().switch(!at().on));
    const unfold = signButton('key', 'Keyframes', () => at().keys?.toggle(), { class: 'eb-unfold' });
    const who = h('div', { class: 'eb-who' }, picture, name, h('span', { class: 'eb-acts' }, unfold, only, eye));
    const canvas = h('canvas', { 'aria-hidden': 'true' });
    const fades = { in: h('i', { class: 'eb-fade eb-fade-in' }), out: h('i', { class: 'eb-fade eb-fade-out' }), inKnob: h('i', { class: 'eb-fade-knob', 'data-tip': 'Fade in' }), outKnob: h('i', { class: 'eb-fade-knob', 'data-tip': 'Fade out' }) };
    const left = h('u', { class: 'eb-end eb-left' }), right = h('u', { class: 'eb-end eb-rightend' });
    const bar = h('div', { class: 'eb-span', role: 'slider', tabindex: 0, 'aria-valuemin': 0 }, canvas, fades.in, fades.out, left, right, fades.inKnob, fades.outKnob);
    const line = h('div', { class: 'eb-row' }, who, h('div', { class: 'eb-lane' }, bar));
    const it: Shown = { row, node: h('div', { class: 'eb-item', role: 'listitem', 'data-row': row.key }, line), line, keys: null, unfold, bar, canvas, drawn: '', only, eye, name, picture, fades };

    const pull = (target: Element, how: (row: TimeRow, moved: number, free: boolean) => void) =>
      drag(target, (e) => {
        const from = at(), touch = e.pointerType === 'touch';
        // a finger there may want to scroll, so it chooses when it is let go
        if (!touch) from.choose();
        pulling = true;
        bar.classList.add('eb-pulled');
        let far = false;
        e.preventDefault();
        bar.focus({ preventScroll: true });
        return {
          move(m) {
            if (!far && Math.abs(m.clientX - e.clientX) > (touch ? 8 : 3)) {
              far = true;
              from.choose();
            }
            if (far) how(from, (m.clientX - e.clientX) / perSecond, m.altKey);
          },
          end(_, cancelled) {
            if (touch && !cancelled) from.choose();
            pulling = false;
            snapLine.hidden = true;
            bar.classList.remove('eb-pulled');
            studio.settle();
            draw();
          },
        };
      });
    pull(bar, (was, by, free) => {
      const first = hold(was.from + by, was.key, free), last = was.ends === Infinity ? null : hold(was.ends + by, was.key, free);
      const shift = last !== null && !first.at && last.at ? last.time - was.ends : first.time - was.from;
      showSnap(first.at ? first.time : (last?.at ? last.time : null));
      at().move(Math.max(0, round(was.from + shift, 3)));
    });
    pull(right, (was, by, free) => {
      const to = hold(end(was) + by, was.key, free);
      showSnap(to.at ? to.time : null);
      at().lasts(Math.max(0.05, round(to.time - was.from, 3)));
    });
    pull(left, (was, by, free) => {
      const to = hold(was.from + by, was.key, free);
      const from = clamp(to.time, 0, end(was) - 0.05);
      showSnap(to.at ? to.time : null);
      at().begin(round(from, 3), round(end(was) - from, 3));
    });
    pull(fades.inKnob, (was, by) => at().fade?.('in', clamp(round(was.fadeIn + by, 2), 0, end(was) - was.from)));
    pull(fades.outKnob, (was, by) => at().fade?.('out', clamp(round(was.fadeOut - by, 2), 0, end(was) - was.from)));
    bar.addEventListener('dblclick', () => at().open?.());
    bar.addEventListener('focus', () => bar.matches(':focus-visible') && at().choose());
    bar.addEventListener('keydown', (e) => {
      const r = at(), much = e.shiftKey ? 0.25 : 0.05, way = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (way && (e.ctrlKey || e.metaKey)) r.lasts(Math.max(0.05, round(end(r) - r.from + way * much, 3)));
      else if (way) r.move(Math.max(0, round(r.from + way * much, 3)));
      else if (e.key === 'Home') r.move(0);
      else if (e.key === 'Delete' || e.key === 'Backspace') r.remove();
      else if (e.key === 'Enter') r.open?.();
      else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        if (e.altKey) r.order(e.key === 'ArrowUp' ? -1 : 1);
        else {
          const all = [...shown.values()], next = all[all.indexOf(shown.get(row.key)!) + (e.key === 'ArrowUp' ? -1 : 1)];
          next?.row.choose();
          (next?.bar ?? (e.key === 'ArrowUp' ? cast[0].bar('last') : cast[1].bar('first')))?.focus();
        }
      } else return;
      e.preventDefault();
      e.stopPropagation();
    });
    reorder(who, () => at());
    // a press is held by the whole field, so a double click arrives there and not at the name
    who.addEventListener('dblclick', (e) => (e.target as Element).closest('.eb-acts') || at().open?.());
    return it;
  }
  /** Pulling a name up or down changes the order. */
  function reorder(who: HTMLElement, at: () => TimeRow): void {
    drag(who, (e) => {
      if (e.pointerType === 'touch' || (e.target as Element).closest('.eb-acts')) return null;
      const start = e.clientY;
      const line = who.closest<HTMLElement>('.eb-item')!, all = [...shown.values()].map((x) => x.node), mine = all.indexOf(line), high = all.map((x) => x.offsetHeight);
      let moved = 0;
      return {
        move(m) {
          // over as many others as it has gone past the middle of; an unfolded one is higher
          const far = m.clientY - start, way = Math.sign(far);
          let by = 0;
          for (let i = mine + way, past = 0; way && high[i] !== undefined; past += high[i], i += way) if (Math.abs(far) > past + high[i] / 2) by += way;
          if (Math.abs(m.clientY - start) > 6) line.classList.add('eb-lifted');
          vars(line, { translate: line.classList.contains('eb-lifted') ? `0 ${m.clientY - start}px` : null });
          moved = by;
        },
        end(_, cancelled) {
          const lifted = line.classList.contains('eb-lifted');
          line.classList.remove('eb-lifted');
          vars(line, { translate: null });
          if (lifted && moved && !cancelled) at().order(moved);
          else if (!lifted) at().choose();
        },
      };
    });
  }

  // ends of other rows, the marker and the beginning hold what comes near them
  function hold(time: number, key: string, free: boolean, without?: Parameters<typeof studio.acting.edges>): { time: number; at: boolean } {
    if (!free) {
      const near = 6 / perSecond;
      const places = [0, now, ...[...shown.values()].filter((x) => x.row.key !== key).flatMap((x) => (x.row.ends === Infinity ? [x.row.from] : [x.row.from, x.row.ends])), ...(studio.opened ? [] : studio.acting.edges(...(without ?? [])))];
      const best = places.reduce((a, b) => (Math.abs(b - time) < Math.abs(a - time) ? b : a));
      if (Math.abs(best - time) < near) return { time: round(best, 3), at: true };
    }
    const grid = perSecond > 260 ? 0.01 : 0.05;
    return { time: free ? round(time, 2) : round(Math.round(time / grid) * grid, 2), at: false };
  }
  const showSnap = (time: number | null) => {
    snapLine.hidden = time === null;
    if (time !== null) vars(snapLine, { left: `${names + time * perSecond}px` });
  };

  function update(it: Shown, row: TimeRow): void {
    it.row = row;
    const { line, bar } = it;
    line.classList.toggle('eb-on', row.chosen);
    line.classList.toggle('eb-off', !row.on);
    line.classList.toggle('eb-alone', row.alone);
    vars(line, { '--c': row.color });
    const tip = `${row.group ? `${row.group}. ` : ''}Right-click for more`;
    if (it.name.dataset.tip !== tip || it.name.firstChild?.textContent !== row.name) {
      fill(it.name, row.group ? [h('span', {}, row.name), h('small', {}, row.group)] : row.name);
      it.name.dataset.tip = tip;
    }
    attributes(it.name, { 'aria-current': row.chosen ? 'true' : null });
    pictures.row(it.picture, row.picture);
    pressed(it.only, row.alone);
    relabel(it.only, row.alone ? 'Show the others again' : `Only ${row.name}`);
    if (it.eye.dataset.on !== String(row.on)) {
      it.eye.dataset.on = String(row.on);
      fill(it.eye, icon(row.on ? 'eye' : 'eyeoff'));
    }
    relabel(it.eye, row.on ? `Switch ${row.name} off` : `Switch ${row.name} on`);
    it.unfold.hidden = !row.keys;
    if (row.keys) {
      const { count, open } = row.keys;
      relabel(it.unfold, `${open ? 'Fold' : 'Unfold'} the keyframes of ${row.name}${count ? `, ${count} ${count === 1 ? 'key' : 'keys'}` : ''}`);
      attributes(it.unfold, { 'aria-expanded': String(open) });
      it.unfold.classList.toggle('eb-has-keys', count > 0);
    }
    const endless = row.ends === Infinity, until = endless ? Math.max(span, row.from + 0.5) : row.ends, wide = Math.max(3, (until - row.from) * perSecond), high = bar.clientHeight || 30;
    vars(bar, { left: `${row.from * perSecond}px`, width: `${wide}px` });
    bar.classList.toggle('eb-endless', endless);
    const long = Math.max(until - row.from, 0.01);
    const glow = row.glow(long), drawn = `${row.color}|${Math.round(wide)}|${high}`;
    if (it.drawn !== drawn || shownGlow.get(it.canvas) !== glow) {
      drawGlow(it.canvas, glow, row.color, wide, high);
      it.drawn = drawn;
      shownGlow.set(it.canvas, glow);
    }
    const { fades } = it;
    vars(fades.in, { width: `${(row.fadeIn / long) * 100}%` });
    vars(fades.out, { width: `${(row.fadeOut / long) * 100}%` });
    vars(fades.inKnob, { left: `${clamp(row.fadeIn / long, 0, 1) * 100}%` });
    vars(fades.outKnob, { left: `${100 - clamp(row.fadeOut / long, 0, 1) * 100}%` });
    fades.inKnob.hidden = !row.fade || !row.chosen;
    fades.outKnob.hidden = !row.fade || !row.chosen || endless;
    attributes(bar, {
      'aria-label': `${row.name}, start`, 'aria-valuenow': round(row.from, 2), 'aria-valuemax': round(span, 1),
      'aria-valuetext': `starts at ${seconds(row.from)}, ${endless ? 'runs until it is stopped' : `lasts ${seconds(long)}`}${row.on ? '' : ', switched off'}`,
    });
  }
  const shownGlow = new WeakMap<HTMLCanvasElement, Float32Array>();
  function updateKeys(it: Shown, row: TimeRow): void {
    const open = row.keys?.open ?? false;
    it.node.classList.toggle('eb-unfolded', open);
    if (!open) {
      it.keys?.node.remove();
      it.keys = null;
      return;
    }
    const fresh = !it.keys;
    it.keys ??= keyRows(studio, row.key, { seek: o.seek, pulling: (on) => ((pulling = on), on || draw()) });
    if (fresh) it.node.append(it.keys.node);
    it.keys.update({ perSecond, names, wide: node.clientWidth, from: row.from, ends: row.ends, span });
    if (fresh && row.chosen) reveal(it.node);
  }
  /** Brings an unfolded row to where one sees all of it, or its beginning. */
  function reveal(it: HTMLElement): void {
    requestAnimationFrame(() => {
      const head = ruler.offsetHeight, from = it.offsetTop - head, ends = it.offsetTop + it.offsetHeight + 4;
      if (ends > node.scrollTop + node.clientHeight || from < node.scrollTop) node.scrollTop = Math.min(from, ends - node.clientHeight > from ? from : ends - node.clientHeight);
    });
  }

  // ---- what the two on the stage do --------------------------------------------------------------------------------------------
  const cast: MoveRows[] = ENDS.map((end): MoveRows => moveRows(studio, end, {
    get per() { return perSecond; },
    get span() { return span; },
    hold: (time, free, { end: whose, ids }) => hold(time, '', free, [whose, ids]),
    snap: showSnap,
    pulling: (on) => ((pulling = on), on || draw()),
    reveal,
    effects: (from) => {
      const bars = [...shown.values()].map((x) => x.bar), other = cast[end === 'caster' ? 1 : 0];
      return (from === 'below') === (end === 'caster') ? (from === 'below' ? bars[0] : bars.at(-1)) ?? other.bar(from === 'below' ? 'first' : 'last') : null;
    },
  }));
  list.before(cast[0].node);
  list.after(cast[1].node);

  const empty = h('p', { class: 'eb-row-empty' });
  function draw(): void {
    const rows = rowsNow();
    measure(rows);
    rule();
    for (const [key, it] of shown) if (!rows.some((r) => r.key === key)) (it.node.remove(), shown.delete(key));
    rows.forEach((row, i) => {
      let it = shown.get(row.key);
      if (!it) shown.set(row.key, (it = make(row)));
      if (list.children[i] !== it.node) list.insertBefore(it.node, list.children[i] ?? null);
      update(it, row);
      updateKeys(it, row);
    });
    // the map keeps the order of the rows, which the arrow keys follow
    const order = rows.map((r) => [r.key, shown.get(r.key)!] as const);
    shown.clear();
    for (const [k, v] of order) shown.set(k, v);
    empty.textContent = studio.opened ? 'This effect has no layers yet. Take a picture or a whole layer from the left.' : rows.length ? 'Drag an effect here' : 'Nothing here yet. Press + on an effect, or drag it here.';
    empty.hidden = studio.opened && rows.length > 0;
    const keyed = rows.some((r) => r.keys?.open);
    whole.classList.toggle('eb-keyed', keyed);
    whole.closest('.eb')?.classList.toggle('eb-keying', keyed);
    whole.classList.toggle('eb-recording', studio.keying.recording);
    if (list.lastElementChild !== empty) list.append(empty);
    for (const c of cast) c.update();
    place();
    showLand();
  }
  let landing: number | null = null;
  const showLand = () => {
    land.hidden = landing === null;
    if (landing !== null) vars(land, { left: `${names + (landing / 1000) * perSecond}px` });
  };
  const place = () => {
    vars(marker, { left: `${names + now * perSecond}px` });
    vars(top, { left: `${now * perSecond}px` });
    marker.hidden = top.hidden = studio.preview !== null || !(studio.project.steps.length || studio.acting.busy);
  };

  // ---- the marker -------------------------------------------------------------------------------------------------------------
  const timeOf = (x: number) => clamp((x - inner.getBoundingClientRect().left - names) / perSecond, 0, span);
  drag(ruler, (e) => {
    studio.endPreview();
    o.seek(timeOf(e.clientX));
    ruler.focus({ preventScroll: true });
    return { move: (m) => o.seek(timeOf(m.clientX)) };
  });
  // a press on an empty place of a lane moves the marker there as well
  for (const rows of [list, ...cast.map((c) => c.node)]) drag(rows, (e) => {
    if (!(e.target as Element).matches('.eb-lane')) return null;
    // a finger there may want to scroll
    if (e.pointerType === 'touch') return { move() {}, end: (up, cancelled) => cancelled || Math.hypot(up.clientX - e.clientX, up.clientY - e.clientY) > 8 || o.seek(timeOf(up.clientX)) };
    o.seek(timeOf(e.clientX));
    return { move: (m) => o.seek(timeOf(m.clientX)) };
  });
  ruler.addEventListener('focus', () => tell());
  ruler.addEventListener('keydown', (e) => {
    asked = true;
    const way = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: -1, ArrowUp: 1 }[e.key];
    // from where the stage is: "now" is a picture behind, and keys can come faster
    if (way) o.by(way * (e.shiftKey ? 0.5 : 0.05));
    else if (e.key === 'Home') o.seek(0);
    else if (e.key === 'End') o.seek(o.length());
    else return;
    e.preventDefault();
    e.stopPropagation();
  });
  node.addEventListener('wheel', (e) => {
    if (!e.ctrlKey) return;
    e.preventDefault();
    const at = timeOf(e.clientX), left = e.clientX - inner.getBoundingClientRect().left - node.scrollLeft;
    zoomed = clamp(zoomed * 1.0025 ** -e.deltaY, 1, 12);
    o.zoomed(zoomed);
    draw();
    node.scrollLeft = names + at * perSecond - left;
  }, { passive: false });

  /** the marker stays in the middle */
  function zoomTo(times: number): void {
    zoomed = clamp(times, 1, 12);
    o.zoomed(zoomed);
    draw();
    node.scrollLeft = Math.max(0, now * perSecond - (node.clientWidth - names) / 2);
  }
  /** What the marker says of itself. While it plays that would change sixty times a second under somebody's screen reader. */
  let asked = false;
  const tell = () => {
    asked = false;
    attributes(ruler, { 'aria-valuenow': round(now, 2), 'aria-valuetext': seconds(now) });
  };

  const later = perFrame(draw);
  studio.on('project', later);
  studio.on('choice', later);
  studio.on('preview', () => {
    whole.classList.toggle('eb-waiting', studio.preview !== null);
    later();
  });
  new ResizeObserver(later).observe(node);
  return {
    node: whole,
    tick(time, running) {
      now = time;
      place();
      for (const it of shown.values()) it.keys?.tick();
      if (asked || !running) tell();
    },
    timeAt(x, y) {
      const box = node.getBoundingClientRect();
      if (x < box.left || x > box.right || y < box.top || y > box.bottom) return null;
      return hold(timeOf(Math.max(x, box.left + names)), '', false).time * 1000;
    },
    momentAt: (row, x) => shown.get(row)?.keys?.momentAt(x) ?? null,
    mark(milliseconds) {
      landing = milliseconds;
      showLand();
    },
    zoom: zoomTo,
    resize: later,
  };
}
