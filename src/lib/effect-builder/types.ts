// The contract between the parts of the Effect Builder: the document (model/), what plays it (engine/) and the page (ui/).
// Change it only together with everyone who uses it.

// ---- an effect, as Kiln reads it in blocks/*.json ("vfx") ---------------------------------------------------------------
export type Curve = number | number[] | { linear: [number, number] } | { keys: [number, number][] };
export type Gradient = string | string[] | { keys: [number, string][] };
export type Range = number | [number, number];
export type Shape =
  | 'point'
  | { sphere: number; inner?: number }
  | { shell: number }
  | { hemisphere: number; inner?: number }
  | { box: [number, number, number] }
  | { disc: number }
  | { ring: number }
  | { line: number };

export interface Layer {
  burst?: number;
  rate?: number;
  maxCount?: number;
  delay?: number;
  duration?: number;
  loop?: boolean;
  lifetime?: Range;
  speed?: Range;
  spread?: 'up' | 'sphere' | 'outward' | { cone: number };
  shape?: Shape;
  spawnRadius?: number;
  gravity?: number;
  drag?: number;
  acceleration?: [number, number, number];
  size?: Curve;
  alpha?: Curve;
  color?: Gradient;
  intensity?: number;
  emissive?: number;
  lit?: boolean;
  blend?: 'alpha' | 'additive';
  /** "vfx/glow.png" */
  texture?: string;
  sampler?: 'wrap' | 'mirror' | 'clamp' | 'clampToZero';
  flipbook?: { columns: number; rows: number; fps?: number };
  mesh?: 'quad' | 'quad-xz';
  faceCamera?: boolean;
  align?: 'camera' | 'velocity';
  stretch?: number;
  roll?: Range;
  spin?: Range;
  depthFade?: number;
  /** file: "shaders/build/motion.spv". constants[0]: the motion's number plus its flags, 1..7: its knobs. See Motion. */
  shader?: { file: string; constants: number[] };
}
export interface Light {
  color?: string;
  radius?: number;
  brightness?: number;
  lifetime?: number;
  fadeIn?: number;
  fadeOut?: number;
  fog?: number;
  flicker?: number;
  offset?: [number, number, number];
}
export interface Effect {
  particles?: Layer[];
  light?: Light;
  cullDistance?: number | [number, number];
}

// ---- the library --------------------------------------------------------------------------------------------------------
export type Where =
  | 'aura' | 'beam' | 'blast' | 'bolt' | 'cast' | 'cloud' | 'column' | 'cone' | 'ground' | 'hit' | 'hole' | 'orb' | 'sky' | 'wave';
/** One effect of the library: its entry in mod/fx.json with its name, and its block. */
export interface LibraryEffect {
  name: string;
  about: string;
  where: Where;
  class: string;
  tags: string[];
  metres: number;
  /** 0: it runs until it is stopped */
  seconds: number;
  fade: number;
  /** metres above the feet where it sits on a body (what is cast sits in the right hand) */
  up: number;
  /** has the colours of real fire while it has no tint */
  fire: boolean;
  /** degrees up the library turns it when it plays it (a few stand upright in a block) */
  pitch?: number;
  /** it lies along a line of 10 metres, from its own place ahead */
  line?: boolean;
  /** the room it takes round its own place while it looks along z: two corners in metres, y up. Measured by the importer; what flies has none. */
  box?: [[number, number, number], [number, number, number]];
  /** seconds after its start when it shows best */
  best?: number;
  good: string[];
  /** the library's own limits: "ok", [from, to], { only } or { no } */
  adjust: Record<string, unknown>;
  block: Effect;
}
export interface LibrarySequence {
  name: string;
  about: string;
  class: string;
  steps: string[];
}
/** What the importer writes. files: where a path of the library ("vfx/glow.png") lies below the page's asset folder. */
export interface Library {
  commit: string;
  /** the mod's id and name, from its kiln.mod.json; its DLL and C# namespace have the name */
  id: string;
  name: string;
  version: string;
  /** the Kiln it needs, as its kiln.mod.json says it: ">=0.2.0-dev.33.27" */
  needs: string;
  effects: LibraryEffect[];
  sequences: LibrarySequence[];
  tints: Record<string, string>;
  files: Record<string, { show?: string; original: string; bytes: number }>;
  /** the shelf's small pictures: square ones in one file below the asset folder, so many beside each other, in the order of these names */
  small?: { file: string; side: number; across: number; names: string[] };
}
/** A picture layers can use. frames: how its flipbook is cut. words: to find it by. */
export interface Picture {
  file: string;
  width: number;
  height: number;
  frames?: { columns: number; rows: number };
  blend: 'alpha' | 'additive';
  about: string;
  words: string[];
}
/** One motion of one shader, and what the seven numbers behind its own number mean. */
export interface Motion {
  shader: string;
  mode: number;
  id: string;
  name: string;
  about: string;
  knobs: Knob[];
  /** which of the switches this shader knows, by id */
  flags: string[];
  /** what a layer must have for it to work */
  needs?: Partial<Layer>;
  /** it lies along a line of 10 metres */
  line?: boolean;
}
export interface Knob {
  /** 1..7: the place in constants */
  index: number;
  id: string;
  name: string;
  about: string;
  unit?: 'm' | 's' | 'm/s' | 'rad/s' | 'turns' | 'share' | 'count' | 'deg' | '';
  min: number;
  max: number;
  step: number;
  choices?: { value: number; name: string }[];
}

// ---- keyframes ----------------------------------------------------------------------------------------------------------
/** How a value goes on from its key to the next one. soft: starts and ends gently; in: starts gently; out: ends gently; hold: stays, then jumps. */
export type Ease = 'line' | 'soft' | 'in' | 'out' | 'hold';
/** at: in a step's track milliseconds after the step began (at speed 1), in a layer's track how far through its life a sprite is, 0 to 1.
    ease: 'line' when left out. Before its first key a track has that key's value, after its last one the last. Keys are sorted, no two at one time. */
export interface Key<T> {
  at: number;
  to: T;
  ease?: Ease;
}
/** Metres to the right, up and ahead. */
export type Spot = [side: number, up: number, ahead: number];
/** The motion of a whole effect on the time line. place is added to the step's own side, up and ahead, turn to its yaw and pitch; size, brightness and
    count are factors on the step's own; tint takes the place of its tint. At most KEYS.step keys in a track. */
export interface StepKeys {
  place?: Key<Spot>[];
  /** the way goes through its keys in a curve, not in straight lines */
  curved?: boolean;
  turn?: Key<[yaw: number, pitch: number]>[];
  size?: Key<number>[];
  brightness?: Key<number>[];
  count?: Key<number>[];
  tint?: Key<string>[];
  /** begins again after its last key */
  loop?: boolean;
}
/** The motion of every sprite of a layer over its life, on top of what the layer's own numbers do. It lives in a hook module of its own
    (shaders/build/keys.spv with the keys written into it), so a layer has either this or a motion of the library. At most KEYS.layer keys in a track. */
export interface LayerKeys {
  /** from where the sprite was born, in the effect's space */
  place?: Key<Spot>[];
  curved?: boolean;
  /** degrees, in the picture */
  roll?: Key<number>[];
  /** factors on the layer's size and alpha */
  size?: Key<number>[];
  alpha?: Key<number>[];
  /** multiplied with the layer's color */
  color?: Key<string>[];
  /** the sprites of a burst go their way turned evenly round the effect's up axis */
  around?: boolean;
  /** 0 to 1: how much one sprite differs from the next in way, size and roll */
  vary?: number;
  /** Share of the sprite's life carried by the moving effect, and meters per second up in the world. */
  stay?: number;
  rise?: number;
}
export const KEYS = { step: 32, layer: 16 } as const;

/** A picture somebody brought along. Its key in Project.pictures is the path it has in their mod: "vfx/my-slash.png". Sides are powers of two. */
export interface OwnPicture {
  width: number;
  height: number;
  /** a grid that divides the picture evenly. Kiln plays all of its cells, so the importer fills the last row */
  frames?: { columns: number; rows: number; fps?: number };
  blend: 'alpha' | 'additive';
  /** the PNG itself, base64. Straight alpha: the color under transparent pixels is kept */
  png: string;
}

// ---- the document -------------------------------------------------------------------------------------------------------
export type On = 'weapon' | 'offhand' | 'head' | 'chest' | 'back' | 'hips' | 'hands' | 'knees' | 'feet'
  | 'right-hand' | 'left-hand' | 'right-knee' | 'left-knee' | 'right-foot' | 'left-foot';
export interface Moment {
  while?: string | string[];
  when?: string | string[];
  for?: number;
  until?: string | string[];
  cooldown?: number;
  min?: number;
  damage?: string | string[];
}
/** One effect on the time line. The words are the library's own (docs/adjust.md and docs/sequences.md there). at, for, in and out in
    milliseconds, places in metres, turns in degrees. */
export interface Step {
  /** stays the same for the life of the step */
  id: string;
  /** a name of the library, or a key of Project.own */
  use: string;
  /** null: as it was made (what burns has the colours of fire) */
  tint: string | null;
  size: number;
  speed: number;
  brightness: number;
  count: number;
  at: number;
  for: number | null;
  in: number;
  out: number;
  up: number;
  ahead: number;
  side: number;
  yaw: number;
  pitch: number;
  spin: number;
  along: number | null;
  fly: number | null;
  arc: number;
  /** The item or body part that carries both the place and the turn. */
  on?: On;
  /** What starts and stops the group. Its clock is separate from the step's own timing. */
  moment?: Moment;
  keys?: StepKeys;
  /** muted on the page and left out of what is exported */
  off?: boolean;
}
/** An effect somebody opened or built on the page. */
export interface OwnEffect {
  /** the library's effect it was made from */
  from: string | null;
  where: Where;
  fire: boolean;
  block: Effect;
  /** names of the layers, and which of them are switched off */
  names?: string[];
  off?: number[];
  /** the keyframes of each layer, in the order of the layers; null: none */
  keys?: (LayerKeys | null)[];
}
export interface Project {
  /** 2 for keyframes or own pictures, 3 for an effect on an item, 4 for moments. */
  format: 1 | 2 | 3 | 4;
  name: string;
  steps: Step[];
  own: Record<string, OwnEffect>;
  pictures?: Record<string, OwnPicture>;
  /** who stands on the stage and what they do. Saved with the project, never exported. Left out when it is as usual (model/staging.ts) */
  stage?: Setup;
}

// ---- who stands on the stage: the same words as Glimmer for desktop writes ---------------------------------------------------
export type Sky = 'day' | 'dusk' | 'night' | 'shroud' | 'black';
export type Ground = 'grass' | 'stone' | 'grid' | 'none';
/** The places of a body where things hang and effects sit. */
export type Socket = 'feet' | 'chest' | 'head' | 'mouth' | 'right_hand' | 'left_hand' | 'back' | 'hips' | 'right_knee' | 'left_knee' | 'right_foot' | 'left_foot' | 'left_arm' | 'glider';
/** Which part of a body a movement has, from the lowest to the highest. upper: from the hips up, the legs go on with what is below. over: added to
    whatever plays below. */
export type BodyRow = 'body' | 'upper' | 'over';
/** A movement on the time line. Two of one row that lie over each other go over into one another; where one ends without another, the figure goes
    back into its stance. at, for, skip, in and out in milliseconds. */
export interface Move {
  id: string;
  /** "plain:cast" is Glimmer's own; "clip:..." comes from the game and "file:..." out of a model, which only Glimmer for desktop can show */
  clip: string;
  at: number;
  /** null: once, as long as it is. Longer than that: one that repeats goes round, another holds its last pose */
  for: number | null;
  /** of the movement itself, left out at its start */
  skip: number;
  speed: number;
  /** null: as the movement itself has it */
  in: number | null;
  out: number | null;
  row: BodyRow | null;
  /** whether it carries them over the ground. Left out: one that plays once does, one that repeats stays on the spot */
  travel?: boolean;
  /** the movements of one sequence share a word: they move together, and a longer hold pushes the end on */
  set: string | null;
}
export interface Actor {
  /** "plain:person", "plain:animal"; "game:...", "look:...", "my:..." and "file:..." need Glimmer for desktop */
  model: string;
  /** how they stand while no movement plays. Left out: as usual */
  stance?: string;
  moves?: Move[];
  holds: [Socket, string][];
  scale: number;
}
/** Looks at "at" from so many metres away. yaw 0: from behind the caster; degrees. pitch: down is positive. */
export interface View {
  at: [number, number, number];
  yaw: number;
  pitch: number;
  distance: number;
  fov: number;
}
/** The caster stands at the origin and looks ahead, the target stands "distance" ahead and looks back. */
export interface Setup {
  sky: Sky;
  ground: Ground;
  caster: Actor | null;
  /** null: somebody stands there only when an effect goes there */
  target: Actor | null;
  distance: number;
  camera: View;
  turn: boolean;
  /** effects sit in the real hand, on the chest and at the feet and go along with them, not at the usual places */
  on_joints: boolean;
}

// ---- what plays it ------------------------------------------------------------------------------------------------------
export interface StageOptions {
  /** where the page keeps the library's files; never written into the shared code */
  assets: string;
  reducedMotion?: boolean;
  pixelRatio?: number;
}
export interface StageStats {
  sprites: number;
  peak: number;
  layers: number;
  simMs: number;
  drawMs: number;
}
export interface StageEvents {
  time: number;
  stats: StageStats;
  state: { playing: boolean; loading: boolean };
  /** the graphics chip went away (false) or came back (true) */
  context: boolean;
  /** a picture of the library did not load, and its layer is left out */
  missing: string;
}
export interface Stage {
  /** Shows a project. Called again with a changed one it keeps the time and rebuilds only what changed. Resolves when its pictures are there.
      origin: the second of the project at which the stage begins; whole: the project it is a part of, when it is not all of it. */
  show(project: Project, origin?: number, whole?: Project): Promise<void>;
  play(): void;
  pause(): void;
  readonly playing: boolean;
  seek(seconds: number): void;
  readonly time: number;
  /** Seconds until everything is over. With a loop that has no end: how long one round on the page lasts. */
  readonly length: number;
  loop: boolean;
  /** Slower or faster to look at. Not part of the project. */
  rate: number;
  /** The camera goes round slowly by itself. */
  turn: boolean;
  /** Moves the camera to where it sees everything, or to one step. */
  frame(step?: string): void;
  /** Where one looks from, as a project keeps it. */
  view(): View;
  /** Looks from there. */
  from(view: View): void;
  /** Somebody shows what they would do, again and again. null: they go on with what they do. */
  attempt(end: 'caster' | 'target', actor: Actor | null): void;
  /** Whether somebody turned the camera themselves since it was last put somewhere. */
  readonly turned: boolean;
  /** Shows only one step, or one layer of it. */
  solo(step: string | null, layer?: number | null): void;
  /** Where a step is in the picture just now, in points of the canvas from its upper left corner, and the edges of what it shows (left, top, right,
      bottom). null: it is behind the camera. A stage without a picture has neither this nor drag. */
  spot?(step: string): { x: number; y: number; box: [number, number, number, number] } | null;
  /** The words that bring a step's place under a point of the canvas: along the ground, or only up and down. null: there is no such place (the sky). */
  drag?(step: string, x: number, y: number, upright?: boolean): Pick<Step, 'side' | 'up' | 'ahead'> | null;
  /** The way of a step's keyframes (or of a layer's, for a sprite born at the effect's place) in points of the canvas: the line, and where its place keys are.
      null: it has none, or it is behind the camera. */
  way?(step: string, layer?: number | null): { line: [x: number, y: number][]; keys: { x: number; y: number }[] } | null;
  /** The value that brings a place key under a point of the canvas: along the ground at its height, or only up and down. */
  dragKey?(step: string, layer: number | null, key: number, x: number, y: number, upright?: boolean): Spot | null;
  /** The place on the ground under a point of the canvas. null: the sky. */
  ground?(x: number, y: number): Spot | null;
  /** The words that put a step on a place of the ground. It need not be in the project yet. */
  onGround?(step: Step, project: Project, ground: Spot): Pick<Step, 'side' | 'ahead'> | null;
  /** Where a place of the world is in the picture. null: behind the camera. */
  seen?(at: Spot): [x: number, y: number] | null;
  /** The edges of one of the two in the picture, as they stand now (left, top, right, bottom). null: nobody is there, or behind the camera. */
  body?(end: 'caster' | 'target'): [number, number, number, number] | null;
  /** Moves the camera to one of the two. */
  lookAt?(end: 'caster' | 'target'): void;
  on<K extends keyof StageEvents>(event: K, listener: (value: StageEvents[K]) => void): () => void;
  /** A still picture (PNG). */
  still(width: number, height: number): Promise<Blob>;
  resize(): void;
  dispose(): void;
}
export type CreateStage = (canvas: HTMLCanvasElement, library: Library, options: StageOptions) => Promise<Stage>;
/** Small pictures of effects for the shelf, drawn one after the other when there is time. Gives an address for an <img>. */
export type Thumbnail = (effect: string, options?: { size?: number; tint?: string | null }) => Promise<string>;
