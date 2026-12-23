// Written by tools/effect-builder/import.mjs. Do not edit.
import type { Hooks } from '../engine/sim.ts';
/** The library's hook modules by the name a layer gives them: for each motion what a sprite does when it is born, as time goes on, and how it looks. */
export const SHADERS: Record<string, () => Promise<{ motions: Record<number, Hooks> }>> = {
  'shaders/build/motion-bodies.spv': () => import('./motion-bodies.ts'),
  'shaders/build/motion-fields.spv': () => import('./motion-fields.ts'),
  'shaders/build/motion-flow.spv': () => import('./motion-flow.ts'),
  'shaders/build/motion-lines.spv': () => import('./motion-lines.ts'),
  'shaders/build/motion-shapes.spv': () => import('./motion-shapes.ts'),
  'shaders/build/motion-steps.spv': () => import('./motion-steps.ts'),
  'shaders/build/motion-zones.spv': () => import('./motion-zones.ts'),
  'shaders/build/motion.spv': () => import('./motion.ts'),
};
