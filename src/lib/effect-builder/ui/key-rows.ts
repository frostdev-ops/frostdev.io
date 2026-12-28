// The tracks of one row of the time line, unfolded under it: a line for everything that can have keyframes, with a diamond for each key. Those of an
// effect lie on the time line itself. Those of a layer lie on the life of one sprite, which has a ruler and a marker of its own.
import { keysLength, keyTime } from '../model/keys.ts';
import { clamp, round } from '../model/values.ts';
import type { StepKeys } from '../types.ts';
import { attributes, drag, fill, h, pressed, relabel, s, signButton, vars } from './dom.ts';
import { lifeOf, type Subject } from './keying.ts';
import type { Studio } from './state.ts';
import { keyAt, keyWords, listOf, numbersOf, TRACKS, valueOn, valueText, type Kind, type Picked, type Track, type TrackId } from './tracks.ts';

export interface KeyRows {
  node: HTMLElement;
  update(scale: Scale): void;
  /** the marker went on */
  tick(): void;
  /** the moment under the pointer, held by what is near */
  momentAt(x: number): number;
}
export interface Scale {
  /** points for one second of the time line, and the width of the names and of the part one sees */
  perSecond: number;
  names: number;
  wide: number;
  /** seconds of the time line when the row begins and ends, and where the lanes end */
  from: number;
  ends: number;
  span: number;
}
// a lane begins a little left of the time line's, so that a key at the very beginning is whole
const PAD = 14, HIGH = 26, LEFT = 8;
const count = (x: number | [number, number] | undefined): string => (Array.isArray(x) && x[0] !== x[1] ? `${round(Math.min(...x), 2)}–${round(Math.max(...x), 2)}` : `${round(Array.isArray(x) ? x[0] : (x ?? 1), 2)}`);

export function keyRows(studio: Studio, row: string, o: { seek(seconds: number): void; pulling(on: boolean): void }): KeyRows {
  const { keying } = studio;
  const kind: Kind = row.includes('/') ? 'layer' : 'step';
  let scale: Scale = { perSecond: 100, names: 216, wide: 400, from: 0, ends: 1, span: 5 };
  let subject: Subject = keying.of(row)!;
  /** the key that has the focus, or had it when the keys changed under it */
  let lead: Picked | null = null;
  let held = false;

  // ---- where a moment is, in points from the left end of the lanes -------------------------------------------------------------------
  const life = () => Math.max(60, scale.wide - scale.names - 2 * PAD - 2);
  const xOf = (at: number): number => (kind === 'layer' ? PAD + at * life() : LEFT + keying.secondOf(subject, at) * scale.perSecond);
  const atOf = (x: number): number => (kind === 'layer' ? clamp((x - PAD) / life(), 0, 1) : Math.max(0, ((x - LEFT) / scale.perSecond - subject.step.at / 1000) * subject.step.speed * 1000));

  // ---- the lines ---------------------------------------------------------------------------------------------------------------------
  interface Line {
    track: Track;
    node: HTMLElement;
    lane: HTMLElement;
    keys: HTMLElement;
    set: HTMLButtonElement;
    value: HTMLElement;
    room: HTMLElement;
    curve: SVGSVGElement;
    drawn: string;
    list: unknown;
  }
  const lines: Line[] = TRACKS[kind].map((track) => {
    const name = h('button', { type: 'button', class: 'eb-key-name', 'data-tip': track.about, 'aria-label': `${track.name}: pick all its keys`, on: { click: () => pickAll(track.id) } }, track.name);
    const value = h('span', { class: 'eb-key-value' });
    const set = signButton('key', '', () => (choose(), keying.toggle(keying.of(row)!, track.id)), { class: 'eb-key-set' });
    const curve = s('svg', { class: 'eb-key-curve', 'aria-hidden': 'true' }), room = h('i', { class: 'eb-key-room' }), keys = h('div', { class: 'eb-keys' });
    const lane = h('div', { class: 'eb-key-lane', 'data-track': track.id }, room, curve, keys);
    return { track, lane, keys, set, value, room, curve, drawn: '', list: null, node: h('div', { class: 'eb-key-row', role: 'group', 'aria-label': track.name }, h('div', { class: 'eb-key-who' }, name, value, set), lane) };
  });
  const snapLine = h('i', { class: 'eb-key-snap', 'aria-hidden': 'true', hidden: true });
  const band = h('i', { class: 'eb-key-band', 'aria-hidden': 'true', hidden: true });
  const body = h('div', { class: 'eb-key-body' }, lines.map((l) => l.node), snapLine, band);

  // the life of one sprite has its own ruler and marker
  const now = h('i', { class: 'eb-life-now', 'aria-hidden': 'true' }), how = h('small');
  const ruler = h('div', { class: 'eb-life-ruler', role: 'slider', tabindex: 0, 'aria-label': 'Moment in the life of a sprite', 'aria-valuemin': 0, 'aria-valuemax': 100 });
  const node = h('div', { class: `eb-key-rows eb-of-${kind}`, role: 'group' }, kind === 'layer' ? h('div', { class: 'eb-life-head' }, h('div', { class: 'eb-key-who' }, h('span', {}, 'One sprite ', how)), ruler) : null, body, kind === 'layer' ? now : null);

  const choose = () => {
    const { step, index } = subject;
    if (index === null) studio.chosen !== step.id && studio.choose(step.id);
    else if (studio.part !== index) studio.choosePart(index);
  };
  const seek = (at: number) => o.seek(keying.secondOf(subject, at));
  const pickAll = (id: TrackId) => {
    choose();
    keying.pick(row, listOf(subject.keys, id).map((k) => ({ track: id, at: k.at })));
  };
  const lineOf = (id: TrackId): Line => lines.find((l) => l.track.id === id)!;
  const nodeOf = (p: Picked): HTMLElement | null => {
    const i = listOf(keying.of(row)?.keys, p.track).findIndex((k) => k.at === p.at);
    return i < 0 ? null : (lineOf(p.track).keys.children[i] as HTMLElement);
  };

  // ---- pulling ------------------------------------------------------------------------------------------------------------------------
  /** Holds what comes near the marker, another key, the ends, and else a grid. */
  function hold(at: number, moving: readonly Picked[], free: boolean): { at: number; to: boolean } {
    if (free) return { at: keyTime(kind, at), to: false };
    const others = TRACKS[kind].flatMap((t) => listOf(subject.keys, t.id).filter((k) => !moving.some((p) => p.track === t.id && p.at === k.at)).map((k) => k.at));
    const ends = kind === 'layer' ? [0, 0.25, 0.5, 0.75, 1] : [0, ...(scale.ends === Infinity ? [] : [(scale.ends - scale.from) * subject.step.speed * 1000])];
    const best = [keying.moment(subject), ...ends, ...others].reduce((a, b) => (Math.abs(b - at) < Math.abs(a - at) ? b : a));
    if (Math.abs(xOf(best) - xOf(at)) < 6) return { at: keyTime(kind, best), to: true };
    const grid = kind === 'layer' ? 0.01 : scale.perSecond > 260 ? 10 : 50;
    return { at: keyTime(kind, Math.round(at / grid) * grid), to: false };
  }
  const showSnap = (at: number | null) => {
    snapLine.hidden = at === null;
    if (at !== null) vars(snapLine, { left: `${scale.names - LEFT + xOf(at)}px` });
  };
  drag(body, (e) => {
    const lane = (e.target as Element).closest<HTMLElement>('.eb-key-lane');
    if (!lane) return null;
    subject = keying.of(row)!;
    const id = lane.dataset.track as TrackId, touch = e.pointerType === 'touch', box = lane.getBoundingClientRect(), x = e.clientX - box.left;
    const list = listOf(subject.keys, id), near = list.map((k) => Math.abs(xOf(k.at) - x)), first = near.indexOf(Math.min(...near));
    const many = e.shiftKey || e.ctrlKey || e.metaKey || keying.several;
    const key = near[first] <= (touch ? 22 : 9) ? { track: id, at: list[first].at } : null;
    // a finger on an empty place may want to scroll
    if (!key && touch && !keying.several) return { move() {}, end: (up, cancelled) => cancelled || Math.hypot(up.clientX - e.clientX, up.clientY - e.clientY) > 8 || (choose(), keying.clear(), seek(atOf(x))) };
    e.preventDefault();
    choose();
    return key ? pullKeys(e, key, many) : pullBand(e, atOf(x), many);
  });
  function pullKeys(e: PointerEvent, key: Picked, many: boolean) {
    const was = keying.isPicked(row, key.track, key.at), before = keying.picksOf(row);
    if (many) keying.pick(row, was ? before.filter((p) => p.track !== key.track || p.at !== key.at) : [...before, key]);
    else if (!was) keying.pick(row, [key]);
    lead = key;
    nodeOf(key)?.focus({ preventScroll: true });
    const start = { it: subject, picks: keying.picksOf(row) }, from = xOf(key.at), which = start.picks.findIndex((p) => p.track === key.track && p.at === key.at);
    let far = false;
    return {
      move(m: PointerEvent) {
        const by = m.clientX - e.clientX;
        if (!far && Math.abs(by) < (e.pointerType === 'touch' ? 6 : 3)) return;
        if (many && was) return;
        if (!far) {
          far = held = true;
          o.pulling(true);
          body.classList.add('eb-pulled');
        }
        const to = hold(atOf(from + by), start.picks, m.altKey);
        showSnap(to.to ? to.at : null);
        keying.move(start, to.at - key.at, 'move');
        lead = keying.picksOf(row)[which] ?? key;
      },
      end(_: PointerEvent, cancelled: boolean) {
        showSnap(null);
        body.classList.remove('eb-pulled');
        held = false;
        if (far) {
          o.pulling(false);
          studio.settle();
          studio.touched();
        } else if (!many && !cancelled) {
          keying.pick(row, [key]);
          seek(key.at);
        }
      },
    };
  }
  function pullBand(e: PointerEvent, at: number, many: boolean) {
    const box = body.getBoundingClientRect(), before = many ? keying.picksOf(row) : [];
    let far = false;
    return {
      move(m: PointerEvent) {
        far ||= Math.hypot(m.clientX - e.clientX, m.clientY - e.clientY) > 4;
        if (!far) return;
        const [left, right] = [e.clientX, m.clientX].sort((a, b) => a - b), [top, bottom] = [e.clientY, m.clientY].sort((a, b) => a - b);
        band.hidden = false;
        vars(band, { left: `${left - box.left}px`, width: `${right - left}px`, top: `${Math.max(0, top - box.top)}px`, height: `${Math.min(bottom, box.bottom) - Math.max(top, box.top)}px` });
        const found = lines.flatMap(({ track, lane }) => {
          const b = lane.getBoundingClientRect();
          return b.bottom < top || b.top > bottom ? [] : listOf(subject.keys, track.id).filter((k) => b.left + xOf(k.at) >= left - 4 && b.left + xOf(k.at) <= right + 4).map((k) => ({ track: track.id, at: k.at }));
        });
        keying.pick(row, [...before, ...found.filter((p) => !before.some((q) => q.track === p.track && q.at === p.at))]);
      },
      end(_: PointerEvent, cancelled: boolean) {
        band.hidden = true;
        if (far || cancelled) return;
        if (!many) keying.clear();
        seek(at);
      },
    };
  }
  body.addEventListener('dblclick', (e) => {
    const lane = (e.target as Element).closest<HTMLElement>('.eb-key-lane');
    if (!lane || (e.target as Element).closest('.eb-key')) return;
    const id = lane.dataset.track as TrackId, { at } = hold(atOf(e.clientX - lane.getBoundingClientRect().left), [], e.altKey);
    keying.set(subject, id, at, valueOn(kind, subject.keys, id, at));
    if (!keyAt(kind, keying.of(row)?.keys, id, at)) return;
    lead = { track: id, at };
    keying.pick(row, [lead]);
    seek(at);
  });

  // ---- keys of the keyboard -------------------------------------------------------------------------------------------------------------
  const go = (to: Picked, more: boolean) => {
    lead = to;
    keying.pick(row, more ? [...keying.picksOf(row).filter((p) => p.track !== to.track || p.at !== to.at), to] : [to]);
    nodeOf(to)?.focus();
    seek(to.at);
  };
  const diamondAt = (target: EventTarget | null): Picked | null => {
    const key = (target as Element | null)?.closest<HTMLElement>('.eb-key'), id = key?.closest<HTMLElement>('.eb-key-lane')?.dataset.track as TrackId | undefined;
    const k = key && id && listOf(subject.keys, id)[[...key.parentElement!.children].indexOf(key)];
    return k ? { track: id!, at: k.at } : null;
  };
  // Enter and Space press the button; the mouse has done its work already
  body.addEventListener('click', (e) => {
    const key = e.detail === 0 && diamondAt(e.target);
    if (key) (choose(), go(key, e.shiftKey));
  });
  body.addEventListener('focusin', (e) => {
    const key = diamondAt(e.target);
    if (key) lead = key;
  });
  body.addEventListener('keydown', (e) => {
    const key = diamondAt(e.target);
    if (!key) return;
    const list = listOf(subject.keys, key.track), at = list.findIndex((k) => k.at === key.at), way = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!keying.isPicked(row, key.track, key.at) && (way || e.key === 'Delete' || e.key === 'Backspace')) keying.pick(row, [key]);
    if (way && (e.ctrlKey || e.metaKey)) {
      const next = list[at + way];
      if (next) go({ track: key.track, at: next.at }, e.shiftKey);
    } else if (way) {
      const by = way * (kind === 'layer' ? (e.shiftKey ? 0.05 : 0.01) : e.shiftKey ? 250 : 50), start = { it: subject, picks: keying.picksOf(row) };
      const which = start.picks.findIndex((p) => p.track === key.track && p.at === key.at);
      keying.move(start, by, 'nudge');
      lead = keying.picksOf(row)[which] ?? key;
    } else if (e.key === 'Home' || e.key === 'End') go({ track: key.track, at: (e.key === 'Home' ? list[0] : list.at(-1)!).at }, false);
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      const all = lines.filter((l) => listOf(subject.keys, l.track.id).length), next = all[all.findIndex((l) => l.track.id === key.track) + (e.key === 'ArrowUp' ? -1 : 1)];
      const near = next && listOf(subject.keys, next.track.id).reduce((a, b) => (Math.abs(b.at - key.at) < Math.abs(a.at - key.at) ? b : a));
      if (near) go({ track: next.track.id, at: near.at }, false);
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      const next = list[at + 1] ?? list[at - 1];
      lead = next ? { track: key.track, at: next.at } : null;
      if (!next) lineOf(key.track).set.focus();
      keying.removePicked();
    } else return;
    e.preventDefault();
    e.stopPropagation();
  });
  // a row of moves with the arrow keys is one step back
  body.addEventListener('keyup', (e) => /^Arrow/.test(e.key) && studio.settle());

  // ---- the ruler of a life ---------------------------------------------------------------------------------------------------------------
  drag(ruler, (e) => {
    const left = ruler.getBoundingClientRect().left;
    e.preventDefault();
    choose();
    studio.rest();
    ruler.focus({ preventScroll: true });
    seek(atOf(e.clientX - left));
    return { move: (m) => seek(atOf(m.clientX - left)) };
  });
  ruler.addEventListener('keydown', (e) => {
    const way = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key], at = keying.moment(subject);
    if (way) seek(clamp(at + way * (e.shiftKey ? 0.1 : 0.01), 0, 1));
    else if (e.key === 'Home' || e.key === 'End') seek(e.key === 'Home' ? 0 : 1);
    else return;
    studio.rest();
    e.preventDefault();
    e.stopPropagation();
  });
  function rule(): void {
    if (kind !== 'layer') return;
    // words only as many as fit beside each other
    const wide = xOf(1) - xOf(0), said = [0, 0.25, 0.5, 0.75, 1].filter((t) => t % 1 === 0 || wide >= (t === 0.5 ? 100 : 170));
    fill(ruler, said.map((t) => h('span', { class: t === 0 ? 'eb-first-word' : t === 1 ? 'eb-last-word' : undefined, vars: { left: `${xOf(t)}px` } }, t === 0 ? 'birth' : t === 1 ? 'end' : `${t * 100} %`)), Array.from({ length: 21 }, (_, i) => h('i', { class: i % 5 ? undefined : 'eb-big', vars: { left: `${xOf(i / 20)}px` } })));
    how.textContent = `${count(subject.layer!.lifetime)} s`;
  }

  // ---- drawing ---------------------------------------------------------------------------------------------------------------------------
  /** The values between the keys, faint behind them. */
  function drawCurve(line: Line): void {
    const { track, curve, room } = line, list = listOf(subject.keys, track.id);
    const from = xOf(0), to = kind === 'layer' ? xOf(1) : Math.max(from + 4, LEFT + (scale.ends === Infinity ? scale.span : scale.ends) * scale.perSecond);
    const say = [from, to, scale.perSecond, kind === 'step' && (subject.keys as StepKeys | undefined)?.loop, subject.keys?.curved].join('|');
    if (say === line.drawn && line.list === list) return;
    line.drawn = say;
    line.list = list;
    vars(room, { left: `${from}px`, width: `${to - from}px`, 'background-image': null });
    if (!list.length) return void fill(curve);
    const keys = subject.keys as StepKeys, long = kind === 'step' && keys.loop ? keysLength(keys) : 0, wrap = (at: number) => (long && at > long ? at % long : at);
    // keys can come after the end of the row
    const end = Math.max(to, xOf(list.at(-1)!.at)), step = Math.max(4, (end - from) / 600);
    const places = [...Array.from({ length: Math.ceil((end - from) / step) }, (_, i) => from + i * step), ...list.map((k) => xOf(k.at)), end].sort((a, b) => a - b);
    const values = places.map((x) => valueOn(kind, subject.keys, track.id, wrap(atOf(x))));
    if (typeof values[0] === 'string') {
      const every = Math.max(1, Math.floor(places.length / 60));
      vars(room, { 'background-image': `linear-gradient(90deg, ${values.flatMap((v, i) => (i % every && i < values.length - 1 ? [] : [`${v} ${round(places[i] - from, 1)}px`])).join(', ')})` });
      return void fill(curve);
    }
    const all = values.map(numbersOf), flat = all.flat(), low = Math.min(...flat), high = Math.max(...flat), y = (v: number) => (high - low < 1e-6 ? HIGH / 2 : HIGH - 5 - ((v - low) / (high - low)) * (HIGH - 10));
    fill(curve, all[0].map((_, c) => s('path', { d: all.map((v, i) => `${i ? 'L' : 'M'}${round(places[i], 1)} ${round(y(v[c]), 1)}`).join('') })));
  }
  function drawKeys(line: Line): void {
    const { track, keys } = line, list = listOf(subject.keys, track.id), picks = keying.picksOf(row);
    while (keys.childElementCount > list.length) keys.lastElementChild!.remove();
    while (keys.childElementCount < list.length) keys.append(h('button', { type: 'button', class: 'eb-key', 'data-ease': 'line' }, h('i')));
    const stop = list.find((k) => lead?.track === track.id && lead.at === k.at) ?? list.find((k) => picks.some((p) => p.track === track.id && p.at === k.at)) ?? list[0];
    list.forEach((k, i) => {
      const one = keys.children[i] as HTMLElement;
      vars(one, { left: `${xOf(k.at)}px`, '--c': typeof k.to === 'string' ? k.to : null });
      pressed(one, picks.some((p) => p.track === track.id && p.at === k.at));
      attributes(one, { 'aria-label': keyWords(kind, track.id, k, i, list.length), tabindex: k === stop ? 0 : -1, 'data-ease': k.ease ?? 'line' });
    });
  }
  function update(next: Scale): void {
    const it = keying.of(row);
    if (!it) return;
    subject = it;
    scale = next;
    const focused = !held && body.contains(document.activeElement) && document.activeElement!.matches('.eb-key');
    vars(node, { '--wide': `${scale.wide}px` });
    attributes(node, { 'aria-label': kind === 'layer' ? 'Keyframes over the life of a sprite, from birth to end' : `Keyframes of ${it.step.use}` });
    rule();
    for (const line of lines) {
      drawCurve(line);
      drawKeys(line);
      line.node.classList.toggle('eb-has-keys', listOf(it.keys, line.track.id).length > 0);
    }
    if (focused && lead) nodeOf(lead)?.focus({ preventScroll: true });
    tick();
  }
  function tick(): void {
    const it = keying.of(row);
    if (!it) return;
    const at = keying.moment(it), chosen = keying.subject?.row === row;
    for (const { track, value, set } of lines) {
      const there = keyAt(kind, it.keys, track.id, at), said = valueText(kind, track.id, valueOn(kind, it.keys, track.id, at)), color = said.startsWith('#');
      if (value.textContent !== said) {
        value.textContent = said;
        value.classList.toggle('eb-is-color', color);
        vars(value, { '--c': color ? said : null });
      }
      if (set.getAttribute('aria-pressed') !== String(Boolean(there))) pressed(set, Boolean(there));
      relabel(set, `${there ? 'Remove the key' : 'Set a key'} for ${track.name.toLowerCase()} at the marker`);
    }
    if (kind !== 'layer') return;
    vars(now, { left: `${scale.names - LEFT + xOf(at)}px` });
    now.hidden = !chosen;
    if (studio.clock.playing) return;
    attributes(ruler, { 'aria-valuenow': Math.round(at * 100), 'aria-valuetext': `${Math.round(at * 100)} percent of its life, ${round(at * lifeOf(it.layer!), 2)} seconds after its birth` });
  }
  return { node, update, tick, momentAt: (x) => hold(atOf(x - lines[0].lane.getBoundingClientRect().left), [], false).at };
}
