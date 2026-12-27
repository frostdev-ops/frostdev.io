// Draws one moment: land and figures, the sprites over them, bloom and the tone curve. The passes are the film tool's (stage.py, film_render.py), but for
// the sprites: those are mixed as the game mixes them.
import {
  AddEquation, BufferAttribute, BufferGeometry, ClampToEdgeWrapping, CustomBlending, DataTexture, DepthTexture, DoubleSide, FloatType, GLSL3, HalfFloatType, InstancedBufferAttribute,
  InstancedBufferGeometry, LinearFilter, LinearMipmapLinearFilter, LinearSRGBColorSpace, Matrix3, Mesh, NearestFilter, NoBlending, OneFactor, OneMinusSrcAlphaFactor, OrthographicCamera,
  RawShaderMaterial, RedFormat, RepeatWrapping, RGBAFormat, Scene, SRGBColorSpace, SrcAlphaFactor, Texture, UnsignedByteType, UnsignedIntType, Vector2, Vector3, Vector4, WebGLRenderer, WebGLRenderTarget,
  type IUniform,
} from 'three';
import { around, held, joined, large, reaches, seenIn, type Ball, type Box } from './box.ts';
import * as glsl from './glsl.ts';
import { FOOT, HIPS, left, person, SHIN, type Body } from './figure.ts';
import { country, groundNet, noisePicture, NOISE_SIDE, solids, type Tile } from './land.ts';
import { DRAW, GLOW, KS, type LayerNumbers } from './numbers.ts';
import { inside, type Frame } from './rig.ts';
import { DRAWN, type LightNow, type Sprites } from './sim.ts';
import { skinOf, type Skin } from './skin.ts';
import { itemSkin } from './items.ts';
import { plainItem, WEAPONS } from '../model/gear.ts';
import { axes, type Q, type V3 } from './turn.ts';
import type { Actor, Ground, Setup, Sky } from '../types.ts';

/** Where the picture is taken from. fov: up and down, degrees. */
export interface View {
  eye: V3;
  turn: Q;
  fov: number;
  /** metres to what it looks at: from far off the haze is thinned, or it would wash a large effect out */
  distance: number;
}
interface Light { sun: V3; power: number; color: V3; haze: number; ambient: V3; fog: V3; zenith: V3; /** clouds, stars, the disc of sun or moon, a weak light from where one looks */ air: [number, number, number, number] }
const DAY: Light = { sun: [0.45, 0.62, -0.38], power: 1.55, color: [1, 0.93, 0.8], haze: 0.0017, ambient: [0.42, 0.47, 0.55], fog: [0.52, 0.53, 0.52], zenith: [0.24, 0.36, 0.56], air: [0.7, 0, 1, 0] };
// the skies of Glimmer for desktop (glimmer-render, light.rs)
const SKIES: Record<Sky, Light> = {
  day: DAY,
  dusk: { sun: [-0.62, 0.2, 0.52], power: 1.25, color: [1, 0.56, 0.28], haze: 0.0032, ambient: [0.155, 0.155, 0.215], fog: [0.4, 0.235, 0.165], zenith: [0.06, 0.085, 0.185], air: [1, 0.15, 1.6, 0.05] },
  night: { sun: [-0.52, 0.66, -0.42], power: 0.45, color: [0.58, 0.72, 1], haze: 0.0014, ambient: [0.125, 0.155, 0.215], fog: [0.03, 0.038, 0.056], zenith: [0.008, 0.011, 0.022], air: [0.7, 1, 1.3, 0.13] },
  // thick, cold and without a sun
  shroud: { sun: [0.15, 0.95, -0.25], power: 0.1, color: [0.62, 0.82, 0.9], haze: 0.04, ambient: [0.06, 0.085, 0.1], fog: [0.05, 0.078, 0.092], zenith: [0.022, 0.036, 0.046], air: [0, 0, 0, 0.08] },
  // a dark room: nothing but the effect and who stands in it
  black: { ...DAY, power: 0.9, ambient: [0.16, 0.17, 0.19], haze: 0, fog: [0, 0, 0], zenith: [0, 0, 0], air: [0, 0, 0, 0] },
};
const GROUND: Record<Ground, number> = { grass: 0, stone: 1, grid: 2, none: 3 };
/** Somebody in the picture: whose skin, and where every joint is. */
export interface Standing { body: Body; joints: readonly Frame[]; holds?: Actor['holds'] }
type Surface = Mesh<BufferGeometry, RawShaderMaterial>;
interface Person { skin: Surface; shade: Surface; gear?: { key: string; mesh: Surface; far: Float32Array } }

function surface({ position, normal, color, joints, weights, index }: Skin): BufferGeometry {
  const g = new BufferGeometry();
  for (const [name, data, size, whole] of [['position', position, 3, false], ['normal', normal, 3, false], ['tone', color, 3, true], ['joint', joints, 4, false], ['weight', weights, 4, true]] as const) g.setAttribute(name, new BufferAttribute(data, size, whole));
  g.setIndex(new BufferAttribute(index, 1));
  return g;
}
const NEAR = 0.1, LEVELS = 6, FILM = 720, MOST_PIXELS = 3.7e6, ROW = 256;
/** How many times over the sprites may cover the whole picture. The library's fullest effects do it 20 times, and some hundred when somebody stands in
    them. A graphics chip that gets much more is taken away from the page. */
const COVERED = 700;

/** Everything whose size is the picture's. */
class Canvases {
  readonly land: WebGLRenderTarget;
  readonly light: WebGLRenderTarget;
  readonly mips: WebGLRenderTarget[] = [];
  /** so many steps down come before the film's six, on a picture larger than the films were */
  readonly before: number;
  readonly width: number;
  readonly height: number;
  /** the sums of the small sprites and of the large ones (at half the size), from the first one there is of each */
  private readonly groups: (WebGLRenderTarget | undefined)[] = [];
  constructor(width: number, height: number, samples: number) {
    this.width = width;
    this.height = height;
    const half = { type: HalfFloatType, format: RGBAFormat, colorSpace: LinearSRGBColorSpace, generateMipmaps: false, stencilBuffer: false } as const;
    this.land = new WebGLRenderTarget(width, height, { ...half, samples, minFilter: NearestFilter, magFilter: NearestFilter, depthBuffer: true, depthTexture: new DepthTexture(width, height, UnsignedIntType) });
    this.light = new WebGLRenderTarget(width, height, { ...half, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter });
    this.before = Math.max(0, Math.round(Math.log2(height / FILM)));
    for (let i = 0, w = width, h = height; i < LEVELS + this.before; i++) {
      w = Math.max(w >> 1, 2);
      h = Math.max(h >> 1, 2);
      this.mips.push(new WebGLRenderTarget(w, h, { ...half, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter }));
    }
  }
  /** 0: the small sprites', 1: the large ones'. Its textures: the sums, and how much is left of what is behind. */
  group(which: 0 | 1): WebGLRenderTarget {
    let t = this.groups[which];
    if (!t) {
      t = this.groups[which] = new WebGLRenderTarget(Math.ceil(this.width / (which + 1)), Math.ceil(this.height / (which + 1)),
        { count: 2, type: HalfFloatType, format: RGBAFormat, colorSpace: LinearSRGBColorSpace, generateMipmaps: false, stencilBuffer: false, depthBuffer: false, minFilter: NearestFilter, magFilter: NearestFilter });
      t.textures[1].format = RedFormat;
    }
    return t;
  }
  dispose(): void {
    this.land.depthTexture?.dispose();
    for (const t of [this.land, this.light, ...this.mips, ...this.groups]) t?.dispose();
  }
}

/** Sprites drawn in one go: of one group (0 small, 1 large), with pictures that fit together. */
interface Batch { from: number; count: number; large: number; pictures: Texture[] }
/** Somebody in one pose: what tells it from others, and balls (place, how wide) round all that is drawn of them. */
interface Placed { pose: string; balls: Ball[] }

export class Picture {
  readonly renderer: WebGLRenderer;
  private canvases: Canvases | null = null;
  private readonly camera = new OrthographicCamera();
  private readonly frame: Record<string, IUniform> = {
    eye: { value: new Vector3() }, axes: { value: new Matrix3() }, lens: { value: new Vector4() }, sun: { value: new Vector4() }, sunColor: { value: new Vector4() }, ambient: { value: new Vector3() },
    hazeColor: { value: new Vector3() }, zenith: { value: new Vector3() }, lightCount: { value: 0 }, lightPos: { value: Array.from({ length: 16 }, () => new Vector4()) },
    lightColor: { value: Array.from({ length: 16 }, () => new Vector3()) }, noise: { value: null }, clearing: { value: 0 }, air: { value: new Vector4() }, ground: { value: 0 }, dark: { value: 0 },
  };
  private readonly land = new Scene();
  private readonly screen = new Scene();
  /** the sky, the ground, and what stands on it */
  private readonly ground: [sky: Mesh, field: Mesh, ...things: Mesh[]];
  private readonly tiles: readonly Tile[];
  private readonly persons: Person[] = [];
  /** the skins of the figures that were asked for, and those that are still being made */
  private readonly skins = new Map<Body | number, BufferGeometry | Generator<void, Skin>>();
  /** how far each joint of a figure carries its skin */
  private readonly far = new Map<Body | number, Float32Array>();
  /** who stands there now, in words and in balls that hold all of them, and who did in the land as it was drawn last */
  private now: Placed[] = [];
  private before: Placed[] = [];
  private readonly flat = new BufferGeometry();
  private readonly copy: RawShaderMaterial;
  private readonly down: RawShaderMaterial;
  private readonly up: RawShaderMaterial;
  private readonly final: RawShaderMaterial;
  private readonly mix: RawShaderMaterial;
  private readonly full: Mesh;
  private readonly spriteScene = new Scene();
  private readonly spriteMeshes: Mesh<BufferGeometry, RawShaderMaterial>[] = [];
  private records: DataTexture;
  private batches: Batch[] = [];
  private look: Pick<Setup, 'sky' | 'ground'> = { sky: 'night', ground: 'grass' };
  /** the land as it was drawn last: with the same camera and no lights only what is round the figures has to be drawn again */
  private drawn = '';
  /** what sprites() was given last: a picture of another shape tells small from large anew */
  private given: [list: Sprites, layers: LayerNumbers[], view: View, picture: (name: string) => Texture | null] | null = null;
  /** for each sprite that is drawn: its number in the list, how much of the picture it covers, and whether it is large */
  private kept = new Uint32Array(0);
  private cover = new Float32Array(0);
  private big = new Uint8Array(0);
  /** metres from the eye up to which a large sprite of the last list can be, or fade by something solid */
  private farthest = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    this.renderer.autoClear = false;
    this.renderer.sortObjects = false;
    this.renderer.outputColorSpace = LinearSRGBColorSpace;      // the last pass writes the screen's own colours
    this.renderer.info.autoReset = false;
    // the sprites' sums go past one, so the chip has to draw into numbers like that. A page where it can't says that the stage did not start
    if (!['EXT_color_buffer_float', 'EXT_color_buffer_half_float'].some((name) => this.renderer.extensions.has(name))) {
      this.renderer.dispose();
      this.renderer.forceContextLoss();
      throw new Error('this graphics chip cannot draw into half floats');
    }

    const noise = new DataTexture(noisePicture(), NOISE_SIDE, NOISE_SIDE, RedFormat, UnsignedByteType);
    Object.assign(noise, { wrapS: RepeatWrapping, wrapT: RepeatWrapping, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true, needsUpdate: true });
    this.frame.noise.value = noise;

    const solid = (vertexShader: string, fragmentShader: string, defines = {}): RawShaderMaterial => new RawShaderMaterial({ glslVersion: GLSL3, vertexShader, fragmentShader, defines, uniforms: this.frame, side: DoubleSide, blending: NoBlending });
    const triangle = new BufferGeometry();
    triangle.setDrawRange(0, 3);
    const add = (scene: Scene, geometry: BufferGeometry, material: RawShaderMaterial | RawShaderMaterial[]): Mesh => {
      const m = new Mesh(geometry, material);
      m.frustumCulled = false;
      m.matrixAutoUpdate = false;
      scene.add(m);
      return m;
    };
    const sky = add(this.land, triangle, new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: glsl.FULL_VS, fragmentShader: glsl.SKY_FS, uniforms: this.frame, depthTest: false, depthWrite: false, blending: NoBlending }));
    const net = groundNet(), field = new BufferGeometry(), inOne = (g: BufferGeometry, points: Float32Array): void => {
      const split = (at: number): Float32Array => Float32Array.from({ length: points.length / 2 }, (_, i) => points[Math.floor(i / 3) * 6 + at + (i % 3)]);
      g.setAttribute('position', new BufferAttribute(split(0), 3));
      g.setAttribute('normal', new BufferAttribute(split(3), 3));
    };
    inOne(field, net.points);
    field.setIndex(new BufferAttribute(net.index, 1));
    this.tiles = net.tiles;
    const shape = solids(), thing = solid(glsl.THING_VS, glsl.THING_FS), standing = (from: number, count: number): InstancedBufferGeometry => {
      const g = new InstancedBufferGeometry();
      inOne(g, shape.points.subarray(from * 6, (from + count) * 6));
      return g;
    };
    const wild = country(), boxes = standing(0, shape.box), cones = standing(shape.box, shape.cone);
    this.fill(boxes, wild.boxes);
    this.fill(cones, wild.cones);
    // each tile that is seen becomes a group of the net, and its kind of ground the group's material
    this.ground = [sky, add(this.land, field, [GROUND.grass, GROUND.stone, GROUND.grid].map((KIND) => solid(glsl.GROUND_VS, glsl.GROUND_FS, { KIND }))), add(this.land, boxes, thing), add(this.land, cones, thing)];
    this.flat.setAttribute('position', new BufferAttribute(new Float32Array([-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, -1, -1, 0, -1]), 3));

    const pass = (fragmentShader: string, more: Record<string, IUniform> = {}): RawShaderMaterial =>
      new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: glsl.FULL_VS, fragmentShader, uniforms: { source: { value: null }, texel: { value: new Vector2() }, ...more }, depthTest: false, depthWrite: false, blending: NoBlending });
    this.copy = pass(glsl.COPY_FS);
    this.down = pass(glsl.DOWN_FS);
    this.up = pass(glsl.UP_FS);
    Object.assign(this.up, { blending: CustomBlending, blendEquation: AddEquation, blendSrc: SrcAlphaFactor, blendDst: OneMinusSrcAlphaFactor });
    this.final = pass(glsl.FINAL_FS, { bloom: { value: null }, grain: { value: 1 / 255 } });
    this.mix = pass(glsl.MIX_FS, { sceneDepth: { value: null }, small: { value: null }, smallGone: { value: null }, large: { value: null }, largeGone: { value: null }, groups: { value: 0 }, near: { value: NEAR }, farthest: { value: 0 } });
    this.full = add(this.screen, triangle, this.copy);
    this.records = this.recordsFor(ROW);
  }

  private fill(g: InstancedBufferGeometry, things: number[][]): void {
    const part = (from: number): InstancedBufferAttribute => new InstancedBufferAttribute(new Float32Array(things.flatMap((t) => t.slice(from, from + 4))), 4);
    g.dispose();
    g.setAttribute('place', part(0));
    g.setAttribute('size', part(4));
    g.instanceCount = things.length;
  }
  private recordsFor(n: number): DataTexture {
    const rows = Math.ceil(n / ROW), t = new DataTexture(new Float32Array(ROW * 4 * rows * 4), ROW * 4, rows, RGBAFormat, FloatType);
    Object.assign(t, { minFilter: NearestFilter, magFilter: NearestFilter, wrapS: ClampToEdgeWrapping, wrapT: ClampToEdgeWrapping, generateMipmaps: false });
    return t;
  }

  /** What is round the stage. */
  set({ sky, ground }: Pick<Setup, 'sky' | 'ground'>): void {
    // a dark room has no ground but the grid
    this.look = { sky, ground: sky === 'black' && ground !== 'grid' ? 'none' : ground };
  }
  /** Who stands there, and how. */
  stand(all: readonly Standing[]): void {
    this.now = all.map(({ body, joints, holds }, i) => {
      // Only four hands to keep, however many different weapons the person tries.
      let grip = 0;
      if (body === person && holds) for (const [where, id] of holds) {
        const item = plainItem(id);
        if (item === 'shield' || (item && Object.hasOwn(WEAPONS, item))) grip |= where === 'right_hand' ? 1 : 2;
      }
      const shape = grip || body;
      const p = (this.persons[i] ??= this.person()), geometry = this.skins.get(shape) ?? skinOf(body, grip), rows = p.skin.material.uniforms.bones.value as Float32Array;
      if (!this.skins.has(shape)) this.skins.set(shape, geometry);
      // Keep the body on stage while its fingers close around a new handle.
      const ready = geometry instanceof BufferGeometry ? shape : body;
      const shown = this.skins.get(ready);
      p.skin.visible = shown instanceof BufferGeometry;
      if (shown instanceof BufferGeometry) p.skin.geometry = shown;
      joints.forEach(([x, y, z, at], k) => {
        // from where the joint is at rest to where it is now
        const [a, b, c] = body.rest[k];
        for (let r = 0; r < 3; r++) rows.set([x[r], y[r], z[r], at[r] - (x[r] * a + y[r] * b + z[r] * c)], (k * 3 + r) * 4);
      });
      const wide = Math.hypot(...joints[0][0]), ball = (joint: number, r: number): number[] => [...joints[joint][3], r * wide];
      const balls = body === person ? [ball(FOOT, 0.13), ball(left(FOOT), 0.13), ball(13, 0.09), ball(left(13), 0.09), ball(SHIN, 0.14), ball(left(SHIN), 0.14), ball(3, 0.24), ball(HIPS, 0.24)]
        : [ball(9, 0.09), ball(12, 0.09), ball(15, 0.09), ball(18, 0.09), ball(3, 0.26), ball(1, 0.24), ball(4, 0.2), [...inside(joints[2], [0, 0, 0.1]), 0.26 * wide]];
      (p.shade.material.uniforms.balls.value as Float32Array).set(balls.flat());
      const [x, , z] = balls[7], round = held(joints, this.far.get(ready));
      const key = holds?.length && body === person ? JSON.stringify(holds) : '';
      if (p.gear && key !== p.gear.key) {
        this.land.remove(p.gear.mesh);
        p.gear.mesh.geometry.dispose();
        delete p.gear;
      }
      if (key && !p.gear) {
        const skin = itemSkin(holds!), mesh = new Mesh(surface(skin), p.skin.material);
        mesh.matrixAutoUpdate = mesh.frustumCulled = false;
        this.land.add(mesh);
        p.gear = { key, mesh, far: reaches(body, skin) };
      }
      if (p.gear) {
        p.gear.mesh.visible = true;
        round.push(...held(joints, p.gear.far).filter((b) => b[3]));
      }
      // the shade under them reaches this far
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) round.push([x + a * glsl.SHADE, 0.012, z + b * glsl.SHADE, 0.01]);
      return { pose: `${p.skin.visible && p.skin.geometry.id} ${rows.join()}${key}`, balls: round };
    });
    this.persons.forEach((p, i) => {
      p.shade.visible = i < all.length && this.look.ground !== 'none';
      if (i >= all.length) {
        p.skin.visible = false;
        if (p.gear) p.gear.mesh.visible = false;
      }
    });
  }
  private person(): Person {
    const make = (vertexShader: string, fragmentShader: string, own: Record<string, IUniform>, more: object, geometry: BufferGeometry): Mesh<BufferGeometry, RawShaderMaterial> => {
      const m = new Mesh(geometry, new RawShaderMaterial({ glslVersion: GLSL3, vertexShader, fragmentShader, uniforms: { ...this.frame, ...own }, side: DoubleSide, ...more }));
      m.frustumCulled = false;
      m.matrixAutoUpdate = false;
      this.land.add(m);
      return m;
    };
    const shade = make(glsl.SHADE_VS, glsl.SHADE_FS, { balls: { value: new Float32Array(32) } }, { depthWrite: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: SrcAlphaFactor, blendDst: OneMinusSrcAlphaFactor }, this.flat);
    return { shade, skin: make(glsl.BODY_VS, glsl.BODY_FS, { bones: { value: new Float32Array(66 * 4) } }, { blending: NoBlending }, new BufferGeometry()) };
  }
  /** Goes on with the skins that are not there yet, until so many milliseconds are over. true: there is more to do. */
  grow(budget: number): boolean {
    const until = performance.now() + budget;
    for (const [body, skin] of this.skins) {
      if (skin instanceof BufferGeometry) continue;
      for (let step = skin.next(); ; step = skin.next()) {
        if (step.done) {
          this.skins.set(body, surface(step.value));
          this.far.set(body, reaches(typeof body === 'number' ? person : body, step.value));
          return true;
        }
        if (performance.now() > until) return true;
      }
    }
    return false;
  }
  /** Whether it changed: then the picture is empty and has to be drawn again. */
  resize(width: number, height: number, ratio: number): boolean {
    const r = Math.min(ratio, Math.sqrt(MOST_PIXELS / Math.max(width * height, 1)));
    const w = Math.max(Math.round(width * r), 2), h = Math.max(Math.round(height * r), 2);
    if (this.canvases?.width === w && this.canvases.height === h) return false;
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(w, h, false);
    this.canvases?.dispose();
    // edges are smoothed where the screen's points are large
    this.canvases = new Canvases(w, h, r < 1.75 ? 4 : 0);
    this.drawn = '';
    return true;
  }

  /** A library picture, not yet on the graphics chip. */
  static texture(image: HTMLImageElement): Texture {
    const t = new Texture(image);
    Object.assign(t, { flipY: false, premultiplyAlpha: false, colorSpace: SRGBColorSpace, wrapS: ClampToEdgeWrapping, wrapT: ClampToEdgeWrapping, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true, needsUpdate: true });
    return t;
  }

  /** A picture somebody brought, from its points (straight alpha), with the same smaller copies made of it as of the library's. */
  static data({ data, width, height }: { data: Uint8ClampedArray; width: number; height: number }): Texture {
    const t = new DataTexture(new Uint8Array(data.buffer, data.byteOffset, data.length), width, height, RGBAFormat, UnsignedByteType);
    Object.assign(t, { flipY: false, premultiplyAlpha: false, colorSpace: SRGBColorSpace, wrapS: ClampToEdgeWrapping, wrapT: ClampToEdgeWrapping, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true, needsUpdate: true });
    return t;
  }

  /** Writes down what the shader reads: the small sprites, then the large ones, those with the same picture together. How many there are.
      picture: a layer's, null when it is not there yet. */
  sprites(list: Sprites, layers: LayerNumbers[], view: View, picture: (name: string) => Texture | null): number {
    this.given = [list, layers, view, picture];
    return this.arrange(this.canvases ? this.canvases.width / this.canvases.height : 1);
  }
  /** aspect: width by height of the picture that is drawn. By it a sprite is small or large. */
  private arrange(aspect: number): number {
    const [list, layers, { eye, turn, fov }, picture] = this.given!;
    const n = list.count, D = list.data, f = 1 / Math.tan((fov * Math.PI) / 360), [right, up, ahead] = axes(turn);
    if (this.kept.length < n) {
      const room = Math.ceil((n * 1.5) / ROW) * ROW;
      [this.kept, this.cover, this.big] = [new Uint32Array(room), new Float32Array(room), new Uint8Array(room)];
    }
    if (this.records.image.height * ROW < n) {
      this.records.dispose();
      this.records = this.recordsFor(this.kept.length);
    }
    // a draw call can choose from so many pictures: those of the layers come in sets of that size
    const pictures: Texture[] = [];
    const what = layers.map((l) => {
      const flags = l.sprite.u32[KS.drawFlags], flip = l.sprite.u32[KS.flipbook], glow = l.texture === GLOW, t = l.texture && !glow ? picture(l.texture) : undefined;
      if (t === null) return null;
      if (t && !pictures.includes(t)) pictures.push(t);
      const at = t ? pictures.indexOf(t) : -1;
      return { code: (flags & DRAW.additive ? 1 : 0) | (flags & DRAW.lit ? 2 : 0) | (l.flat ? 4 : 0) | (glow ? 8 : 0) | (((flip & 0xffff) || 1) << 9) | (((flip >>> 16) || 1) << 15) | ((t ? at % glsl.UNITS : 31) << 4), set: t ? Math.floor(at / glsl.UNITS) : 0, fade: l.sprite.f32[KS.depthFade] };
    });
    const { kept, cover, big } = this;
    let m = 0, covered = 0;
    this.farthest = 0;
    for (let i = 0; i < n; i++) {
      const w = what[list.layer[i]];
      if (!w) continue;
      const k = i * DRAWN, x = D[k] - eye[0], y = D[k + 1] - eye[1], z = D[k + 2] - eye[2], d = Math.hypot(x, y, z) + 1e-6;
      const deep = x * ahead[0] + y * ahead[1] + z * ahead[2], longest = Math.max(D[k + 7], D[k + 8], D[k + 14]);
      kept[m] = i;
      big[m] = large(x * right[0] + y * right[1] + z * right[2], x * up[0] + y * up[1] + z * up[2], deep, longest, f / aspect, f) ? 1 : 0;
      if (big[m]) this.farthest = Math.max(this.farthest, deep + Math.SQRT1_2 * longest + w.fade);
      cover[m] = Math.min((D[k + 7] * f) / (2 * d * aspect), 1) * Math.min((D[k + 8] * f) / (2 * d), 1);
      // a large one is drawn at half the size: a quarter of the points
      covered += cover[m] * (big[m] ? 0.25 : 1);
      m++;
    }
    if (covered > COVERED) {
      // evenly out of all that are not tiny
      const share = COVERED / covered, all = m;
      m = 0;
      for (let j = 0, sum = 0; j < all; j++) {
        if (cover[j] > 0.001) {
          sum += share;
          if (sum < 1) continue;
          sum -= 1;
        }
        [kept[m], big[m]] = [kept[j], big[j]];
        m++;
      }
    }
    // where each set of each group begins: in any order within one, the picture is the same
    const sets = Math.max(Math.ceil(pictures.length / glsl.UNITS), 1), counts = new Uint32Array(2 * sets), next = new Uint32Array(2 * sets);
    for (let j = 0; j < m; j++) counts[big[j] * sets + what[list.layer[kept[j]]]!.set]++;
    this.batches = [];
    for (let key = 0, from = 0; key < counts.length; from += counts[key++]) {
      next[key] = from;
      const first = (key % sets) * glsl.UNITS;
      if (counts[key]) this.batches.push({ from, count: counts[key], large: key < sets ? 0 : 1, pictures: pictures.slice(first, first + glsl.UNITS) });
    }
    const out = this.records.image.data as unknown as Float32Array;
    for (let j = 0; j < m; j++) {
      const s = kept[j], k = s * DRAWN, w = what[list.layer[s]]!, o = next[big[j] * sets + w.set]++ * 16;
      out[o] = D[k]; out[o + 1] = D[k + 1]; out[o + 2] = D[k + 2]; out[o + 3] = D[k + 7];
      out[o + 4] = D[k + 3]; out[o + 5] = D[k + 4]; out[o + 6] = D[k + 5]; out[o + 7] = D[k + 6];
      out[o + 8] = D[k + 9]; out[o + 9] = D[k + 10]; out[o + 10] = D[k + 11]; out[o + 11] = D[k + 12];
      out[o + 12] = D[k + 8]; out[o + 13] = D[k + 13]; out[o + 14] = w.code; out[o + 15] = w.fade;
    }
    if (m) this.records.needsUpdate = true;
    return m;
  }

  /** The picture on the canvas, or in a canvas of its own (still). */
  draw(view: View, lights: LightNow[], into: Canvases | null = this.canvases, target: WebGLRenderTarget | null = null): void {
    if (!into) return;
    const { renderer, frame } = this, sky = SKIES[this.look.sky], [right, up, ahead] = axes(view.turn), lens = 1 / Math.tan((view.fov * Math.PI) / 360), aspect = into.width / into.height;
    const l = Math.hypot(...sky.sun);
    frame.eye.value.set(...view.eye);
    (frame.axes.value as Matrix3).set(right[0], up[0], ahead[0], right[1], up[1], ahead[1], right[2], up[2], ahead[2]);
    frame.lens.value.set(lens / aspect, lens, NEAR, aspect);
    frame.sun.value.set(sky.sun[0] / l, sky.sun[1] / l, sky.sun[2] / l, sky.power);
    frame.sunColor.value.set(...sky.color, view.distance > 40 ? (sky.haze * 40) / view.distance : sky.haze);
    frame.ambient.value.set(...sky.ambient);
    frame.hazeColor.value.set(...sky.fog);
    frame.zenith.value.set(...sky.zenith);
    frame.clearing.value = view.distance > 24 ? Math.max(view.distance * 1.25, Math.hypot(view.eye[0], view.eye[2]) + 6) : 0;
    const bright = lights.map((x) => ({ x, power: Math.max(...x.color) * x.radius })).sort((a, b) => b.power - a.power).slice(0, 16);
    frame.lightCount.value = bright.length;
    bright.forEach(({ x }, i) => {
      frame.lightPos.value[i].set(...x.position, x.radius);
      frame.lightColor.value[i].set(...x.color);
    });

    frame.air.value.set(...sky.air);
    frame.ground.value = GROUND[this.look.ground];
    frame.dark.value = this.look.sky === 'black' ? 1 : 0;
    const [heaven, field, ...things] = this.ground;
    heaven.visible = this.look.sky !== 'black';
    field.visible = this.look.ground !== 'none';
    for (const g of things) g.visible = this.look.ground === 'grass' || this.look.ground === 'stone';
    const key = bright.length || into !== this.canvases ? '' : JSON.stringify([view, this.look]), whole: Box = [0, 0, into.width, into.height];
    renderer.setClearColor(0x000000, 1);
    // drawing the ground costs the most of all. Where only the figures moved, it is drawn where they were and where they are
    for (const [left, bottom, right, top] of key && key === this.drawn ? this.changed(view, into) : [whole]) {
      into.land.scissor.set(left, bottom, right - left, top - bottom);
      into.land.scissorTest = true;
      field.geometry.clearGroups();
      for (const { from, count } of seenIn([left, bottom, right, top], this.tiles, view, NEAR, into.width, into.height)) field.geometry.addGroup(from, count, frame.ground.value);
      renderer.setRenderTarget(into.land);
      renderer.clear(true, true, false);
      renderer.render(this.land, this.camera);
    }
    if (into === this.canvases) [this.drawn, this.before] = [key, this.now];
    if (this.batches.length) this.sprinkle(into);
    else this.pass(this.copy, into.land.texture, into.light);
    let from = into.light;
    for (const m of into.mips) {
      this.pass(this.down, from.texture, m, from);
      from = m;
    }
    for (let i = into.mips.length - 1; i > into.before; i--) this.pass(this.up, into.mips[i].texture, into.mips[i - 1], into.mips[i]);
    this.final.uniforms.bloom.value = into.mips[into.before].texture;
    this.pass(this.final, into.light.texture, target);
  }
  /** The sprites on the land: each group adds up in its own target, and both are laid over the land in one pass. */
  private sprinkle(into: Canvases): void {
    const { renderer } = this, u = this.mix.uniforms;
    this.batches.forEach((b, i) => {
      const m = (this.spriteMeshes[i] ??= this.spriteMesh());
      m.geometry.setDrawRange(b.from * 6, b.count * 6);
      const own = m.material.uniforms;
      own.sprites.value = this.records;
      own.sceneDepth.value = into.land.depthTexture;
      own.every.value = b.large + 1;
      own.pictures.value = Array.from({ length: glsl.UNITS }, (_, k) => b.pictures[k] ?? b.pictures[0] ?? this.frame.noise.value);
    });
    // sums begin with nothing
    renderer.setClearColor(0x000000, 0);
    let groups = 0;
    for (const which of [0, 1] as const) {
      // a group without sprites costs nothing
      const target = this.batches.some((b) => b.large === which) ? into.group(which) : null;
      [u[which ? 'large' : 'small'].value, u[which ? 'largeGone' : 'smallGone'].value] = target?.textures ?? [null, null];
      if (!target) continue;
      groups |= 1 << which;
      this.spriteMeshes.forEach((m, i) => { m.visible = this.batches[i]?.large === which; });
      renderer.setRenderTarget(target);
      renderer.clear(true, false, false);
      renderer.render(this.spriteScene, this.camera);
    }
    renderer.setClearColor(0x000000, 1);
    u.groups.value = groups;
    u.sceneDepth.value = into.land.depthTexture;
    u.farthest.value = this.farthest;
    this.pass(this.mix, into.land.texture, into.light);
  }
  /** The parts of the picture in which somebody stands otherwise than when it was drawn last. */
  private changed(view: View, { width, height }: Canvases): Box[] {
    const all: Box[] = [];
    for (let i = 0; i < Math.max(this.now.length, this.before.length); i++) {
      const a = this.now[i], b = this.before[i];
      if (a?.pose === b?.pose) continue;
      const box = around([...(a?.balls ?? []), ...(b?.balls ?? [])], view, NEAR, width, height);
      if (box[0] < box[2] && box[1] < box[3]) all.push(box);
    }
    return joined(all);
  }
  private spriteMesh(): Mesh<BufferGeometry, RawShaderMaterial> {
    const material = new RawShaderMaterial({
      glslVersion: GLSL3, vertexShader: glsl.SPRITE_VS, fragmentShader: glsl.SPRITE_FS, side: DoubleSide, depthTest: false, depthWrite: false,
      uniforms: { ...this.frame, sprites: { value: null }, sceneDepth: { value: null }, pictures: { value: [] }, every: { value: 1 } },
      // all add up, so no sprite has to come before another
      blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor,
    });
    const m = new Mesh(new BufferGeometry(), material);
    m.frustumCulled = false;
    m.matrixAutoUpdate = false;
    this.spriteScene.add(m);
    return m;
  }
  private pass(material: RawShaderMaterial, source: Texture, target: WebGLRenderTarget | null, size?: WebGLRenderTarget): void {
    this.full.material = material;
    material.uniforms.source.value = source;
    if (size) material.uniforms.texel.value.set(1 / size.width, 1 / size.height);
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.screen, this.camera);
  }

  /** The same moment as points of any size, row 0 at the top. */
  still(view: View, lights: LightNow[], width: number, height: number): Uint8ClampedArray<ArrayBuffer> {
    const canvases = new Canvases(width, height, 4), target = new WebGLRenderTarget(width, height, { depthBuffer: false, minFilter: NearestFilter, magFilter: NearestFilter, generateMipmaps: false });
    try {
      if (this.given) this.arrange(width / height);
      this.draw(view, lights, canvases, target);
      const upside = new Uint8Array(width * height * 4), out = new Uint8ClampedArray(width * height * 4), row = width * 4;
      this.renderer.readRenderTargetPixels(target, 0, 0, width, height, upside);
      for (let y = 0; y < height; y++) out.set(upside.subarray(y * row, y * row + row), (height - 1 - y) * row);
      return out;
    } finally {
      this.renderer.setRenderTarget(null);
      canvases.dispose();
      target.dispose();
      this.drawn = '';
    }
  }
  /** Lets go of all that is on the graphics chip. What is drawn after comes there again by itself: so it is when the chip went away. */
  release(): void {
    for (const scene of [this.land, this.spriteScene, this.screen]) scene.traverse((o) => { if (o instanceof Mesh) { o.geometry.dispose(); for (const m of [o.material as RawShaderMaterial | RawShaderMaterial[]].flat()) m.dispose(); } });
    for (const m of [this.copy, this.down, this.up, this.final, this.mix]) m.dispose();
    this.canvases?.dispose();
    this.records.dispose();
    this.frame.noise.value?.dispose();
    this.drawn = '';
  }
  dispose(): void {
    this.release();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
