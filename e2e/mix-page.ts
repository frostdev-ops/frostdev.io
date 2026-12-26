// A page without the Effect Builder round it (effect-mix.spec.ts builds it): puts chosen sprites before the engine's own drawing code and reads the picture
// as it is before bloom and tone curve.
import { BufferAttribute, BufferGeometry, Color, DataTexture, DataUtils, DoubleSide, GLSL3, LinearFilter, LinearSRGBColorSpace, Mesh, NoBlending, RawShaderMaterial, RGBAFormat, SRGBColorSpace, UnsignedByteType, type Scene, type Texture, type WebGLRenderTarget } from 'three';
import { DRAW, GLOW, KS, Words, type LayerNumbers } from '../src/lib/effect-builder/engine/numbers.ts';
import { Picture, type View } from '../src/lib/effect-builder/engine/picture.ts';
import { DRAWN, Sprites } from '../src/lib/effect-builder/engine/sim.ts';

export type Color3 = [number, number, number];
export interface Piece {
  /** meters: right, up and ahead of the eye */
  at: Color3;
  width: number;
  /** height and the third side, which is not drawn: as the width where not said */
  height?: number;
  third?: number;
  /** linear, before the alpha */
  color: Color3;
  alpha?: number;
  glow?: boolean;
  /** a soft round spot in place of a square */
  soft?: boolean;
  /** a picture of thin white lines, a few of its points apart */
  lines?: boolean;
  /** lies level, width by height, in place of facing the eye */
  flat?: boolean;
  /** a picture of one color, red green blue from 0 to 255 */
  picture?: Color3;
}
export interface Shown {
  pieces: Piece[];
  /** how bright the empty scene behind is */
  behind?: number;
  /** a solid gray shape 6 m ahead: the left of the picture, with a slanting edge */
  wall?: boolean;
  /** solid gray level ground 1 m below the eye */
  floor?: boolean;
  /** black and solid, far off, each point of the picture at another depth, as trees and hills are */
  jagged?: boolean;
  /** the picture's size in place of 320 x 180, for ratio 1 */
  size?: [number, number];
  /** 1: the scene is smoothed at its edges, 2: it is not, and the picture has twice the points each way */
  ratio?: 1 | 2;
}

export const view: View = { eye: [0, 0, 0], turn: [0, 0, 0, 1], fov: 60, distance: 8 };
const canvas = document.querySelector('canvas')!, picture = new Picture(canvas), renderer = picture.renderer;
const inside = picture as unknown as { canvases: { light: WebGLRenderTarget; width: number; height: number }; drawn: string; land: Scene };
picture.set({ sky: 'black', ground: 'none' });

// what stands in for a scene: an empty one of any brightness, and a shape with an edge
let behind = 0;
const clear = renderer.setClearColor.bind(renderer);
renderer.setClearColor = ((color: number, alpha = 1) => clear(alpha === 1 && behind ? new Color().setRGB(behind, behind, behind, LinearSRGBColorSpace) : color, alpha)) as typeof renderer.setClearColor;
const corners = new BufferGeometry();
corners.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 0.3, -1, 0, -0.2, 1, 0, -1, -1, 0, -0.2, 1, 0, -1, 1, 0]), 3));
const wall = new Mesh(corners, new RawShaderMaterial({
  glslVersion: GLSL3, side: DoubleSide, blending: NoBlending,
  // (a depth of 1 - near / meters, as the engine's own shaders make it)
  vertexShader: 'in vec3 position; void main() { gl_Position = vec4(position.xy, 1.0 - 0.2 / 6.0, 1.0); }',
  fragmentShader: 'precision highp float; out vec4 color; void main() { color = vec4(0.25, 0.25, 0.25, 1); }',
}));
wall.frustumCulled = false;
inside.land.add(wall);
// level ground 1 m below the eye: each point gets the depth at which the way through it meets that
const floor = new Mesh(new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), new RawShaderMaterial({
  glslVersion: GLSL3, side: DoubleSide, blending: NoBlending,
  vertexShader: 'in vec3 position; out float up; void main() { up = position.y; gl_Position = vec4(position.xy, 0, 1); }',
  // (60 degrees high: the top of the picture rises by tan(30) per metre ahead)
  fragmentShader: 'precision highp float; in float up; out vec4 color; void main() { if (up > -0.01) discard; gl_FragDepth = 1.0 - 0.1 * -up / 1.7320508; color = vec4(0.25, 0.25, 0.25, 1); }',
}));
floor.frustumCulled = false;
inside.land.add(floor);
// a black scene 20 to 30 m off, where no two points next to each other are as deep
const jagged = new Mesh(floor.geometry, new RawShaderMaterial({
  glslVersion: GLSL3, side: DoubleSide, blending: NoBlending,
  vertexShader: 'in vec3 position; void main() { gl_Position = vec4(position.xy, 0, 1); }',
  fragmentShader: 'precision highp float; out vec4 color; void main() { gl_FragDepth = 1.0 - 0.1 / (20.0 + mod(floor(gl_FragCoord.x) * 7.0 + floor(gl_FragCoord.y) * 3.0, 11.0)); color = vec4(0, 0, 0, 1); }',
}));
jagged.frustumCulled = false;
inside.land.add(jagged);

const pictures = new Map<string, Texture>();
function one([r, g, b]: Color3): string {
  const name = `${r},${g},${b}`;
  if (!pictures.has(name)) {
    const t = new DataTexture(new Uint8Array([r, g, b, 255]), 1, 1, RGBAFormat, UnsignedByteType);
    Object.assign(t, { colorSpace: SRGBColorSpace, needsUpdate: true });
    pictures.set(name, t);
  }
  return name;
}
const stripes = new DataTexture(Uint8Array.from({ length: 64 * 64 * 4 }, (_, i) => (i % 4 < 3 || Math.floor(i / 4) % 8 === 0 || Math.floor(i / 256) % 8 === 0 ? 255 : 0)), 64, 64, RGBAFormat, UnsignedByteType);
Object.assign(stripes, { colorSpace: SRGBColorSpace, magFilter: LinearFilter, minFilter: LinearFilter, needsUpdate: true });
pictures.set('lines', stripes);

function sprites(pieces: Piece[]): [Sprites, LayerNumbers[]] {
  const list = new Sprites(), layers: LayerNumbers[] = [];
  list.room(pieces.length);
  pieces.forEach((p, i) => {
    list.data.set([...p.at, ...view.turn, p.width, p.height ?? p.width, ...p.color, p.alpha ?? 1, 0, p.third ?? p.width], i * DRAWN);
    list.layer[list.count++] = i;
    const sprite = new Words(KS.words);
    sprite.u32[KS.drawFlags] = p.glow ? DRAW.additive : 0;
    layers.push({ sprite, texture: p.soft ? GLOW : p.lines ? 'lines' : p.picture ? one(p.picture) : null, flat: !!p.flat } as unknown as LayerNumbers);
  });
  return [list, layers];
}
function put({ pieces, behind: bright = 0, wall: there = false, floor: ground = false, jagged: far = false, size = [320, 180], ratio = 1 }: Shown): void {
  [behind, wall.visible, floor.visible, jagged.visible] = [bright, there, ground, far];
  picture.resize(ratio === 1 ? size[0] : 160, ratio === 1 ? size[1] : 90, ratio);
  // the land is kept between pictures from the same place; here it changes
  inside.drawn = '';
  picture.sprites(...sprites(pieces), view, (name) => pictures.get(name) ?? null);
}

/** The whole picture, red green blue of each point, the lowest row first. */
function draw(shown: Shown): { width: number; height: number; points: number[] } {
  put(shown);
  picture.draw(view, []);
  const { light, width, height } = inside.canvases, raw = new Uint16Array(width * height * 4);
  renderer.readRenderTargetPixels(light, 0, 0, width, height, raw);
  return { width, height, points: Array.from({ length: width * height * 3 }, (_, i) => DataUtils.fromHalfFloat(raw[Math.floor(i / 3) * 4 + (i % 3)])) };
}
/** The point in the middle of a picture saved at its own size: the screen's numbers, after the tone curve. */
function saved(shown: Shown, width: number, height: number): number[] {
  put(shown);
  const points = picture.still(view, [], width, height), at = ((height >> 1) * width + (width >> 1)) * 4;
  return [...points.subarray(at, at + 3)];
}

Object.assign(window, { mix: { draw, saved } });
document.title = 'ready';
