// G, R or S: the chosen effect follows the pointer until a press or Enter, as in Glimmer for desktop and in Blender. X, Y and Z (up) keep it to one
// way, and a typed number says how far. The ring and the arrow on the stage do the same by pulling.
import type { Spot, Stage, Step } from '../types.ts';
import { clamp, round } from '../model/values.ts';
import { fill, h } from './dom.ts';
import { snapSpot } from './on-way.ts';
import type { StageView } from './stage-view.ts';
import type { Studio } from './state.ts';

type What = 'move' | 'turn' | 'size';
const KEYS: Record<string, What> = { g: 'move', r: 'turn', s: 'size' };
/** As Blender counts: Z is up. */
const AXES: Record<string, 0 | 1 | 2> = { x: 0, y: 2, z: 1 };
interface Held {
  what: What;
  axis: 0 | 1 | 2 | null;
  from: { x: number; y: number };
  /** where the effect was in the picture */
  spot: { x: number; y: number };
  base: Step;
  typed: string;
  moved: boolean;
  /** while "Record" is on: the key that is pulled, and where it was */
  key: { index: number; was: Spot } | null;
}
export interface InHand {
  bind(stage: Stage): void;
  /** Looks at a key before everybody else. true: it was meant for this. */
  key(e: KeyboardEvent): boolean;
}
export function inHand(studio: Studio, view: StageView): InHand {
  let stage: Stage | null = null, held: Held | null = null, pointer: { x: number; y: number } | null = null, fine = false;
  const does = h('b'), how = h('span'), card = h('div', { class: 'eb-in-hand', role: 'status', hidden: true }, does, how);
  view.node.append(card);
  const inside = (e: PointerEvent) => { const box = view.canvas.getBoundingClientRect(); return { x: e.clientX - box.left, y: e.clientY - box.top, over: e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom }; };

  function take(what: What): void {
    const { step } = studio;
    if (!stage?.spot || !stage.drag || !step || step.off || studio.opened || studio.preview) return;
    studio.settle();
    studio.rest();
    const spot = stage.spot(step.id);
    if (!spot) return;
    held = { what, axis: null, from: pointer ?? { x: spot.x + 90, y: spot.y }, spot: { x: spot.x, y: spot.y }, base: studio.keying.seen(step), typed: '', moved: false, key: null };
    pointer = held.from;
    draw();
  }
  function letGo(back: boolean): void {
    const was = held;
    held = null;
    card.hidden = true;
    studio.settle();
    if (back && was?.moved) studio.undo();
  }
  function draw(): void {
    if (!held || !stage) return;
    const h0 = held, { what, axis, base, from, spot } = h0, { keying } = studio, now = pointer ?? from, slow = fine ? 0.1 : 1, d = { x: (now.x - from.x) * slow, y: (now.y - from.y) * slow };
    if (studio.step?.id !== base.id) return letGo(false);
    const number = Number(h0.typed), typed = h0.typed !== '' && h0.typed !== '-' && Number.isFinite(number) ? number : null, still = typed === null && !d.x && !d.y;
    const change: Partial<Step> = {}, said: string[] = [];
    const put = (word: 'side' | 'up' | 'ahead' | 'yaw' | 'pitch' | 'size', name: string, value: number, unit: string) => ((change[word] = value), said.push(`${name} ${round(value, 2)}${unit}`));
    if (what === 'move') {
      const up = axis === 1, to: Spot = [base.side, base.up, base.ahead];
      if (typed !== null) to[axis ?? 0] += typed;
      else if (!still && !(keying.recording && stage.dragKey)) {
        const there = stage.drag!(base.id, spot.x + d.x, spot.y + d.y, up);
        if (there) up ? (to[1] = there.up) : ([to[0], to[2]] = [axis === 2 ? base.side : there.side, axis === 0 ? base.ahead : there.ahead]);
      } else if (!still) {
        // a key at the marker is pulled in its place
        const row = keying.of(base.id)!;
        if (!h0.key) { const { index } = keying.placeKey(row), was = keying.of(base.id)?.step.keys?.place?.[index]?.to; h0.key = was ? { index, was } : null; h0.moved = true; }
        const { key } = h0, there = key && stage.dragKey!(base.id, null, key.index, spot.x + d.x, spot.y + d.y, up);
        if (key && there) {
          const next: Spot = [axis === 2 || up ? key.was[0] : there[0], up ? there[1] : key.was[1], axis === 0 || up ? key.was[2] : there[2]];
          keying.setPlace(base.id, key.index, snapSpot(next, fine), 'hand');
          for (const k of [0, 1, 2] as const) to[k] += next[k] - key.was[k];
        }
      }
      const at = snapSpot(to, fine || typed !== null), show = (k: 0 | 1 | 2, word: 'side' | 'up' | 'ahead', name: string) => put(word, name, round(k === 1 && at[1] === 0 && !still ? 0.01 : at[k], 2), ' m');
      if (up) show(1, 'up', 'Up');
      else { if (axis !== 2) show(0, 'side', 'Side'); if (axis !== 0) show(2, 'ahead', 'Ahead'); }
    } else if (what === 'turn') {
      const angle = (x: number, y: number) => (Math.atan2(y, x) * 180) / Math.PI, start = { x: from.x - spot.x, y: from.y - spot.y };
      let by = typed ?? angle(start.x + d.x, start.y + d.y) - angle(start.x, start.y);
      if (typed === null) by = ((((by + 180) % 360) + 360) % 360) - 180;
      const whole = (v: number) => (fine || typed !== null ? round(v, 1) : Math.round(v));
      axis === 0 ? put('pitch', 'Tilted', whole(base.pitch + by), '°') : put('yaw', 'Turned', whole(base.yaw + by), '°');
    } else {
      const start = Math.max(Math.hypot(from.x - spot.x, from.y - spot.y), 8), by = typed ?? Math.hypot(from.x + d.x - spot.x, from.y + d.y - spot.y) / start;
      put('size', 'to', round(clamp(base.size * by, 0.05, 16), 2), '');
    }
    const same = Object.entries(change).every(([k, v]) => v === base[k as keyof Step]);
    if (!h0.key && (!same || h0.moved) && !still) {
      h0.moved = true;
      studio.editStep(change, 'hand', base.id);
    }
    const name = what === 'move' ? ['Move to the side', 'Move up', 'Move ahead'][axis ?? -1] ?? 'Move' : what === 'turn' ? (axis === 0 ? 'Tilt' : 'Turn') : 'Size';
    fill(does, `${name}  ${said.join('  ')}`);
    fill(how, `${{ move: 'X, Y, Z: one way only', turn: 'X tilts, Z turns', size: 'Type 2 for twice as large' }[what]} · Shift: fine · Enter keeps · Esc takes back`);
    card.hidden = false;
  }
  addEventListener('pointermove', (e) => {
    const at = inside(e);
    fine = e.shiftKey;
    // where it was last over the stage: the effect starts to follow from there
    if (held || at.over) pointer = { x: at.x, y: at.y };
    else pointer = null;
    if (held) draw();
  });
  // nothing else gets the pointer meanwhile
  let swallow = false;
  for (const type of ['pointerdown', 'pointerup', 'click', 'contextmenu'] as const)
    addEventListener(type, (e) => {
      if (type === 'pointerdown') swallow = held !== null;
      if (!swallow) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (type === 'pointerdown' && held) letGo((e as PointerEvent).button === 2);
    }, true);
  addEventListener('blur', () => held && letGo(false));

  return {
    bind: (next) => void (stage = next),
    key(e) {
      const key = e.key.toLowerCase();
      if (!held) {
        if (e.ctrlKey || e.metaKey || e.altKey || !Object.hasOwn(KEYS, key) || studio.acting.pick || !studio.step) return false;
        take(KEYS[key]);
        return true;
      }
      // all keys belong to it now
      if (key === 'enter' || key === ' ') letGo(false);
      else if (key === 'escape') letGo(true);
      else if (e.ctrlKey || e.metaKey) return true;
      else if (key === 'backspace') held.typed = held.typed.slice(0, -1);
      else if (/^[0-9]$/.test(key) || ((key === '.' || key === ',') && !held.typed.includes('.'))) held.typed += key === ',' ? '.' : key;
      else if (key === '-') held.typed = held.typed.startsWith('-') ? held.typed.slice(1) : `-${held.typed}`;
      else if (Object.hasOwn(AXES, key)) held.axis = held.axis === AXES[key] ? null : AXES[key];
      else if (Object.hasOwn(KEYS, key)) held.what = KEYS[key];
      else if (key === 'shift') fine = true;
      draw();
      return true;
    },
  };
}
