// The way of the keyframes on the stage: a line with a point for every key, to be pulled over the ground, or up and down with Shift or by the
// arrows over the picked one. A small ring shows where on it the marker is. The keyboard has the bar under the time line for the same.
import type { Spot, Stage } from '../types.ts';
import { round } from '../model/values.ts';
import { attributes, drag, h, icon, s, vars } from './dom.ts';
import type { StageView } from './stage-view.ts';
import type { Studio } from './state.ts';
import { listOf } from './tracks.ts';

export const snapSpot = (to: Spot, free: boolean): Spot => (free ? to : (to.map((v) => (Math.abs(v) < 0.04 ? 0 : round(Math.round(v * 20) / 20, 2))) as Spot));

export function onWay(studio: Studio, view: StageView, o: { seek(seconds: number): void }): (stage: Stage) => void {
  const { keying } = studio;
  let stage: Stage | null = null;
  const under = s('path'), line = s('path'), svg = s('svg', { class: 'eb-course' }, under, line);
  const points = h('div'), now = h('div', { class: 'eb-course-now' }), up = h('div', { class: 'eb-course-up', 'data-tip': 'Pull it up and down' }, icon('updown'));
  const node = h('div', { class: 'eb-courses', 'aria-hidden': 'true', hidden: true }, svg, points, now, up);
  view.canvas.after(node);
  const put = (one: HTMLElement, x: number, y: number) => vars(one, { translate: `${round(x, 1)}px ${round(y, 1)}px` });

  /** The row whose way is shown. */
  const subject = () => {
    const it = keying.subject;
    return it && !studio.preview && !it.step.off && (keying.isOpen(it.row) || keying.recording) ? it : null;
  };
  function place(): void {
    const it = stage && subject(), way = it && stage!.way?.(it.step.id, it.index);
    node.hidden = !it || (!way && !(keying.recording && it.layer));
    if (!it || node.hidden) return;
    const keys = listOf(it.keys, 'place'), at = keying.moment(it);
    const d = (way?.line ?? []).map(([x, y], i) => `${i ? 'L' : 'M'}${round(x, 1)} ${round(y, 1)}`).join('');
    attributes(line, { d });
    attributes(under, { d });
    const seen = way?.keys ?? [];
    while (points.childElementCount > seen.length) points.lastElementChild!.remove();
    while (points.childElementCount < seen.length) points.append(point(points.childElementCount));
    let picked: { x: number; y: number } | null = null;
    seen.forEach((p, i) => {
      const one = points.children[i] as HTMLElement, on = keys[i] !== undefined && keying.isPicked(it.row, 'place', keys[i].at);
      put(one, p.x, p.y);
      one.classList.toggle('eb-on', on);
      if (on) picked = p;
    });
    up.hidden = picked === null || keying.picks.length !== 1;
    if (picked) put(up, (picked as { x: number }).x, (picked as { y: number }).y);
    // the stage gives as many points between two keys as between any other two
    const here = marked(way, keys.map((k) => k.at), at, it.step.id);
    now.hidden = !here;
    if (here) put(now, here[0], here[1]);
    now.classList.toggle('eb-course-pull', keying.recording && it.layer !== null);
  }
  function marked(way: ReturnType<NonNullable<Stage['way']>> | undefined, times: number[], at: number, step: string): [number, number] | null {
    if (!way) {
      const spot = stage?.spot?.(step);
      return spot ? [spot.x, spot.y] : null;
    }
    const last = way.keys.length - 1, i = Math.min(times.findLastIndex((t) => t <= at), last);
    if (i < 0) return [way.keys[0].x, way.keys[0].y];
    if (i === last) return [way.keys[last].x, way.keys[last].y];
    const each = (way.line.length - 1) / last, place = (i + (at - times[i]) / Math.max(times[i + 1] - times[i], 1e-6)) * each, a = way.line[Math.floor(place)], b = way.line[Math.ceil(place)];
    if (!a || !b) return null;
    const u = place % 1;
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  }

  /** Pulls one key of the way. */
  function pull(e: PointerEvent, at: { x: number; y: number }, index: () => number, target: HTMLElement, upright: boolean) {
    const it = subject();
    if (!it || !stage?.dragKey) return null;
    e.preventDefault();
    target.classList.add('eb-held');
    const off = [at.x - e.clientX, at.y - e.clientY];
    let far = false, key = -1;
    return {
      move(m: PointerEvent) {
        if (!far && Math.hypot(m.clientX - e.clientX, m.clientY - e.clientY) < 3) return;
        if (!far) key = index();
        far = true;
        const to = key < 0 ? null : stage!.dragKey!(it.step.id, it.index, key, m.clientX + off[0], m.clientY + off[1], upright || m.shiftKey);
        if (to) keying.setPlace(it.row, key, snapSpot(to, m.altKey), 'way');
      },
      end() {
        target.classList.remove('eb-held');
        studio.settle();
      },
    };
  }
  const spotOf = (i: number) => {
    const it = subject();
    return (it && stage?.way?.(it.step.id, it.index)?.keys[i]) ?? null;
  };
  function point(i: number): HTMLElement {
    const one = h('div', { class: 'eb-course-key', 'data-tip': 'Pull it over the ground. With Shift: up and down' }, h('i'));
    drag(one, (e) => {
      const it = subject(), at = spotOf(i), key = it && listOf(it.keys, 'place')[i];
      if (!it || !at || !key) return null;
      studio.rest();
      keying.open(it.row);
      keying.pick(it.row, [{ track: 'place', at: key.at }]);
      o.seek(keying.secondOf(it, key.at));
      return pull(e, at, () => i, one, false);
    });
    return one;
  }
  drag(up, (e) => {
    const it = subject(), pick = keying.picks[0], i = it && pick ? listOf(it.keys, 'place').findIndex((k) => k.at === pick.at) : -1, at = i < 0 ? null : spotOf(i);
    return at && pull(e, at, () => i, up, true);
  });
  // while "Record" is on, the sprite itself is pulled, and gets a key where the marker is
  drag(now, (e) => {
    const it = subject(), spot = it && marked(stage?.way?.(it.step.id, it.index) ?? undefined, listOf(it.keys, 'place').map((k) => k.at), keying.moment(it), it.step.id);
    if (!it?.layer || !keying.recording || !spot) return null;
    return pull(e, { x: spot[0], y: spot[1] }, () => keying.placeKey(it).index, now, false);
  });

  for (const event of ['choice', 'preview', 'project'] as const) studio.on(event, place);
  return (next) => {
    stage = next;
    next.on('time', place);
  };
}
