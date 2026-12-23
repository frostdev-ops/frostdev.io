// The switches of a layer: the part after the point of the number that names its motion.
//
// A picture of real fire comes as two layers in the library. One has the picture's own colors and shows only when the effect has the color of fire
// ("real"), the other is gray and shows in every other color ("cold"). A layer that has only one of the two is not there in half of all colors.
import type { Layer } from '../types.ts';
import { linear, round } from '../model/values.ts';
import type { Switch } from './state.ts';

const motionNumber = (layer: Layer): number => layer.shader?.constants[0] ?? 0;
export const switchesFor = (all: readonly Switch[], layer: Layer): Switch[] => all.filter((x) => x.shaders.includes(layer.shader?.file ?? ''));
export function isOn(all: readonly Switch[], layer: Layer, which: Switch): boolean {
  const unit = 1 / Math.min(...switchesFor(all, layer).map((x) => x.value));
  return (Math.round((motionNumber(layer) % 1) * unit) & Math.round(which.value * unit)) !== 0;
}
/** The shader of the layer with one switch turned. */
export function turned(all: readonly Switch[], layer: Layer, which: Switch, on: boolean): Layer['shader'] {
  const { shader } = layer;
  if (!shader || isOn(all, layer, which) === on) return shader;
  const [first, ...rest] = shader.constants;
  return { file: shader.file, constants: [round(first + (on ? which.value : -which.value), 6), ...rest] };
}

const twins = (all: readonly Switch[], layer: Layer): Switch[] => switchesFor(all, layer).filter((x) => (x.id === 'real' || x.id === 'cold') && isOn(all, layer, x));
const isWarm = (color: string): boolean => {
  const [r, g, b] = linear(color);
  return r > g && g > b && r > 2.5 * b;
};
/** Why nothing of this layer is seen when its effect has this color. null: it is seen. */
export function unseen(all: readonly Switch[], layer: Layer, color: string): 'only warm' | 'never warm' | null {
  const warm = isWarm(color), has = (id: string) => twins(all, layer).some((x) => x.id === id);
  return has('real') && !warm ? 'only warm' : has('cold') && warm ? 'never warm' : null;
}
/** The same layer, seen in every color. */
export const alwaysSeen = (all: readonly Switch[], layer: Layer): Layer => twins(all, layer).reduce((l, x) => ({ ...l, shader: turned(all, l, x, false) }), layer);
