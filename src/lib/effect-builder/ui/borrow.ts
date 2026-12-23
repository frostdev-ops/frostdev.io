// How a layer gets another picture or another motion. The library's own layers are the examples: the numbers of a motion have no usual values,
// so they come from a layer that uses it, never from zero.
import type { Layer, Library, Motion, Picture } from '../types.ts';
import type { Switch } from './state.ts';
import { alwaysSeen } from './switches.ts';

const numberOf = (layer: Layer): number => Math.floor(layer.shader?.constants[0] ?? 0);
export const motionOf = (motions: readonly Motion[], layer: Layer): Motion | undefined => (layer.shader ? motions.find((m) => m.shader === layer.shader!.file && m.mode === numberOf(layer)) : undefined);
export const uses = (layer: Layer, motion: Motion): boolean => layer.shader?.file === motion.shader && numberOf(layer) === motion.mode;

const layersIn = (library: Library): Layer[] => library.effects.flatMap((e) => e.block.particles ?? []);
/** The library's layer that shows a motion best: the one with the most common picture among those that use it. */
export function exampleOf(library: Library, motion: Motion): Layer | undefined {
  const all = layersIn(library).filter((l) => uses(l, motion));
  const often = new Map<string, number>();
  for (const l of all) often.set(l.texture ?? '', (often.get(l.texture ?? '') ?? 0) + 1);
  return all.sort((a, b) => often.get(b.texture ?? '')! - often.get(a.texture ?? '')!)[0];
}

/** The same layer with another picture. How the picture is cut comes from a layer that uses it, best one with the same motion. */
export function withPicture({ library, pictures, switches }: { library: Library; pictures: readonly Picture[]; switches: readonly Switch[] }, layer: Layer, file: string): Partial<Layer> {
  const users = layersIn(library).filter((l) => l.texture === file);
  const like = users.find((l) => l.shader && layer.shader && l.shader.file === layer.shader.file && numberOf(l) === numberOf(layer)) ?? users[0];
  const picture = pictures.find((p) => p.file === file);
  return { texture: file, flipbook: like ? like.flipbook : picture?.frames && { ...picture.frames }, sampler: like?.sampler, blend: like?.blend ?? picture?.blend ?? 'alpha', lit: like?.lit, emissive: like ? like.emissive : 1, shader: alwaysSeen(switches, layer).shader };
}

const PICTURE = ['texture', 'flipbook', 'sampler', 'blend', 'color', 'lit', 'emissive', 'intensity', 'depthFade'] as const;
/** The same picture and colors with another motion: how it goes, how many, how large and how long come from the example. */
export function withMotion({ library, switches }: { library: Library; switches: readonly Switch[] }, layer: Layer, motion: Motion | null): Layer | null {
  if (!motion) {
    const { shader: _, align, stretch, ...rest } = layer;
    return { ...rest, speed: [1, 3], spread: 'sphere', drag: 2, ...(align === 'velocity' && stretch ? { align, stretch } : {}) };
  }
  const example = exampleOf(library, motion);
  if (!example) return null;
  const next: Layer = structuredClone(alwaysSeen(switches, example));
  // a motion that picks its frames itself needs the picture it was made for
  if (motion.needs?.flipbook && !layer.flipbook) return { ...next, ...(layer.color ? { color: layer.color } : {}) };
  for (const key of PICTURE) {
    delete next[key];
    if (layer[key] !== undefined) Object.assign(next, { [key]: structuredClone(layer[key]) });
  }
  if (layer.delay) next.delay = layer.delay;
  return next;
}

// ---- where a motion happens, to look through them -----------------------------------------------------------------------------
export const PLACES = ['On a body', 'Along a line', 'On the ground', 'In the air'] as const;
export function placeOf(motion: Motion): (typeof PLACES)[number] {
  const text = `${motion.name} ${motion.about}`.toLowerCase();
  if (motion.id.startsWith('bodies.') || /\bbody\b/.test(text)) return 'On a body';
  if (motion.line || /\bline\b|\bflight\b|\bfl(y|ies)\b/.test(text)) return 'Along a line';
  if (motion.needs?.mesh === 'quad-xz' || /\bground\b|\bfoot\b|\bzone\b|\bprints\b/.test(text)) return 'On the ground';
  return 'In the air';
}

/** Groups of pictures, by the words of their description. */
export const GROUPS: readonly { name: string; words: readonly string[] }[] = [
  { name: 'Light', words: ['glow', 'light', 'ray', 'rays', 'star', 'beam', 'energy', 'lightning', 'halo', 'sun', 'sparkle', 'flash'] },
  { name: 'Fire', words: ['fire', 'flame', 'ember', 'embers', 'heat', 'explosion', 'burn'] },
  { name: 'Smoke', words: ['smoke', 'dust', 'cloud', 'mist', 'haze', 'puff', 'ash', 'fog'] },
  { name: 'Water', words: ['water', 'splash', 'drop', 'liquid', 'wet', 'spray', 'venom', 'ice', 'frost', 'bubble'] },
  { name: 'Signs', words: ['runes', 'circle', 'magic', 'dial', 'clock', 'sigil', 'symbol', 'mark', 'ring', 'web'] },
  { name: 'Things', words: ['sword', 'weapon', 'plant', 'leaf', 'metal', 'rock', 'stone', 'animal', 'hand', 'feather', 'fruit', 'chain', 'plate', 'bone', 'crystal', 'thorns', 'paw', 'skull'] },
];
