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

// ---- the document -------------------------------------------------------------------------------------------------------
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
}
export interface Project {
  format: 1;
  name: string;
  steps: Step[];
  own: Record<string, OwnEffect>;
}

// ---- what plays it ------------------------------------------------------------------------------------------------------
export interface StageLook {
  sky: 'day' | 'night' | 'black';
  figure: 'person' | 'animal' | 'none';
  ground: boolean;
  /** the camera goes round slowly by itself */
  turn: boolean;
}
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
  /** Shows a project. Called again with a changed one it keeps the time and rebuilds only what changed. Resolves when its pictures are there. */
  show(project: Project): Promise<void>;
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
  look(change: Partial<StageLook>): void;
  /** Moves the camera to where it sees everything. */
  frame(): void;
  /** Shows only one step, or one layer of it. */
  solo(step: string | null, layer?: number | null): void;
  /** Where a step is in the picture just now, in points of the canvas from its upper left corner, and the edges of what it shows (left, top, right,
      bottom). null: it is behind the camera. A stage without a picture has neither this nor drag. */
  spot?(step: string): { x: number; y: number; box: [number, number, number, number] } | null;
  /** The words that bring a step's place under a point of the canvas: along the ground, or only up and down. null: there is no such place (the sky). */
  drag?(step: string, x: number, y: number, upright?: boolean): Pick<Step, 'side' | 'up' | 'ahead'> | null;
  on<K extends keyof StageEvents>(event: K, listener: (value: StageEvents[K]) => void): () => void;
  /** A still picture (PNG). */
  still(width: number, height: number): Promise<Blob>;
  resize(): void;
  dispose(): void;
}
export type CreateStage = (canvas: HTMLCanvasElement, library: Library, options: StageOptions) => Promise<Stage>;
/** Small pictures of effects for the shelf, drawn one after the other when there is time. Gives an address for an <img>. */
export type Thumbnail = (effect: string, options?: { size?: number; tint?: string | null }) => Promise<string>;
