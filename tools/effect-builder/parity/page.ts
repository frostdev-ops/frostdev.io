// The engine without the page: shoot.mjs drives it through window.eb. Not part of the site.
import { createStage, thumbnails } from '../../../src/lib/effect-builder/engine/index.ts';
import { placeAt, type Part } from '../../../src/lib/effect-builder/engine/rules.ts';
import { degrees, minus, plus, times, towards, turned, type V3 } from '../../../src/lib/effect-builder/engine/turn.ts';
import { withStage } from '../../../src/lib/effect-builder/model/staging.ts';
import type { Library, Project, Setup, Step } from '../../../src/lib/effect-builder/types.ts';

const step = (use: string, more: Partial<Step> = {}): Step => ({
  id: use, use, tint: null, size: 1, speed: 1, brightness: 1, count: 1, at: 0, for: null, in: 0, out: 0, up: 0, ahead: 0, side: 0, yaw: 0, pitch: 0, spin: 0, along: null, fly: null, arc: 0, ...more,
});
/** look: what is otherwise than usual on the stage, { sky: 'day' } */
const project = (steps: Step[], look: Partial<Setup> = {}): Project => withStage({ format: 1, name: 'test', steps, own: {} }, look);
const canvas = document.querySelector('canvas')!;
const library = (await (await fetch('assets/library.json')).json()) as Library;
const stage = await createStage(canvas, library, { assets: 'assets', pixelRatio: 1 });
const frame = (): Promise<number> => new Promise((r) => requestAnimationFrame(r));
/** Until it stands still: it has caught up with its moment and the camera is where it goes. */
const settled = async (): Promise<void> => { for (let i = 0; i < 2000; i++) { await frame(); if (!(stage as unknown as { asked: number }).asked) return; } };
/** pose: { target, az, el, distance } */
const camera = (pose: object): void => { const c = (stage as unknown as { camera: { goal: object; now: object; touched: boolean } }).camera; c.goal = { ...c.goal, ...pose }; c.now = { ...c.goal }; c.touched = true; stage.resize(); };
/** The camera of a film of the first effect: eye and target stand to it as they did to the effect in the film, which was turned by yaw there. null: the page's own. */
const film = (f: { eye: V3; target: V3; fov: number; at: V3; yaw: number; grow?: number; middle?: number } | null): void => {
  const inside = stage as unknown as { camera: { view?: () => object }; parts: Part[]; time: number };
  delete inside.camera.view;
  if (!f) return;
  inside.camera.view = () => {
    const p = placeAt(inside.parts[0], inside.time - inside.parts[0].step.at / 1000), about = plus(p.position, turned(p.rotation, [0, 0, f.middle ?? 0]));
    const there = (v: V3): V3 => plus(about, turned(degrees(-f.yaw, 0), times(minus(v, f.at), f.grow ?? 1))), eye = there(f.eye), target = there(f.target);
    return { eye, turn: towards(minus(target, eye)), fov: f.fov, distance: Math.hypot(...minus(eye, target)) };
  };
  stage.resize();
};
Object.assign(window, { eb: { stage, step, project, library, frame, canvas, settled, camera, film, createStage, small: thumbnails(library, { assets: 'assets' }) } });
document.title = 'ready';
