// Taking hold of an effect on the stage itself: a ring at its place pulls it over the ground, the arrow above it up and down, and a press
// on an effect chooses it. The keyboard has the maps in the panel for the same.
import type { Stage, Step } from '../types.ts';
import { round } from '../model/values.ts';
import { drag, h, icon, isRight, vars } from './dom.ts';
import { spanOf } from './light.ts';
import { snapSpot } from './on-way.ts';
import type { StageView } from './stage-view.ts';
import type { Studio } from './state.ts';

const snap = (v: number): number => (Math.abs(v) < 0.04 ? 0 : round(Math.round(v * 20) / 20, 2));

/** The effect under a point of the canvas, and how far it is from it. oval: not in the corners of its box, where one sees only the ground. */
export function effectAt(studio: Studio, stage: Stage, x: number, y: number, oval = false): { id: string; far: number } | null {
  if (studio.opened || studio.preview) return null;
  const now = stage.time;
  let best: { id: string; far: number } | null = null;
  for (const step of studio.project.steps) {
    const { from: begins, ends } = spanOf(studio.library, studio.project, step), spot = step.off || now < begins || now > ends ? null : stage.spot?.(step.id);
    if (!spot) continue;
    const [left, top, right, bottom] = spot.box, wide = (right - left) / 2 + 6, high = (bottom - top) / 2 + 6, off = [(x - (left + right) / 2) / wide, (y - (top + bottom) / 2) / high];
    if (oval ? Math.hypot(...off) > 0.8 : Math.abs(off[0]) > 1 || Math.abs(off[1]) > 1) continue;
    // the smaller one of two that lie over each other, or nobody could ever reach it
    const far = Math.hypot(x - spot.x, y - spot.y) + 0.35 * Math.hypot(right - left, bottom - top);
    if (!best || far < best.far) best = { id: step.id, far };
  }
  return best;
}

export function onStage(studio: Studio, view: StageView): (stage: Stage) => void {
  let stage: Stage | null = null;
  const ring = h('div', { class: 'eb-hold', 'data-tip': 'Pull it over the ground' }, h('i'));
  const upright = h('div', { class: 'eb-hold eb-hold-up', 'data-tip': 'Pull it up and down' }, icon('updown'));
  const node = h('div', { class: 'eb-holds', 'aria-hidden': 'true', hidden: true }, ring, upright);
  view.canvas.after(node);

  const place = () => {
    const step = studio.step, shown = stage && step && !step.off && !studio.opened && !studio.preview;
    const at = shown ? stage!.spot?.(step.id) : null;
    // a key of the way is under it, to be pulled itself. Not in the middle of a pull: what is hidden loses the pointer
    const covers = at && (studio.keying.isOpen(step!.id) || studio.keying.recording) && !node.classList.contains('eb-held') && stage!.way?.(step!.id)?.keys.some((k) => Math.hypot(k.x - at.x, k.y - at.y) < 16);
    const { clientWidth: w, clientHeight: high } = view.canvas;
    node.hidden = !at || !!covers || at.x < 0 || at.y < 0 || at.x > w || at.y > high;
    if (at && !node.hidden) vars(node, { translate: `${round(at.x, 1)}px ${round(at.y, 1)}px` });
  };
  for (const [target, up] of [[ring, false], [upright, true]] as const)
    drag(target, (e) => {
      const step = studio.step, at = step && stage?.spot?.(step.id);
      if (!stage?.drag || !step || !at) return null;
      e.preventDefault();
      node.classList.add('eb-held');
      const { id } = step, off = [at.x - e.clientX, at.y - e.clientY], { keying } = studio;
      let key: number | null = null;
      return {
        move(m) {
          // while "Record" is on, this makes a key at the marker and pulls that
          if (keying.recording && stage!.dragKey) {
            key ??= keying.placeKey(keying.of(id)!).index;
            if (key < 0) return;
            const spot = stage!.dragKey(id, null, key, m.clientX + off[0], m.clientY + off[1], up);
            if (spot) keying.setPlace(id, key, snapSpot(spot, m.altKey), 'record place');
            return;
          }
          const to = stage!.drag!(id, m.clientX + off[0], m.clientY + off[1], up);
          if (!to) return;
          const change: Partial<Step> = up ? { up: snap(to.up) || (to.up ? 0.01 : 0) } : { side: snap(to.side), ahead: snap(to.ahead) };
          studio.editStep(change, 'place', id);
        },
        end() {
          node.classList.remove('eb-held');
          studio.settle();
        },
      };
    });

  // a press that did not turn the camera
  let from: { x: number; y: number } | null = null;
  view.canvas.addEventListener('pointerdown', (e) => (from = e.button === 0 && e.isPrimary && !isRight(e) ? { x: e.clientX, y: e.clientY } : null));
  view.canvas.addEventListener('pointercancel', () => (from = null));
  view.canvas.addEventListener('pointerup', (e) => {
    if (!from || !stage || Math.hypot(e.clientX - from.x, e.clientY - from.y) > 4) return;
    const box = view.canvas.getBoundingClientRect(), found = effectAt(studio, stage, e.clientX - box.left, e.clientY - box.top);
    if (found) studio.choose(found.id);
  });

  studio.on('choice', place);
  studio.on('preview', place);
  return (next) => {
    stage = next;
    next.on('time', place);
  };
}
