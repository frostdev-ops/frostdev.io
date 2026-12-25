// Bringing a picture: it is guessed what it is, everything about it can be changed while one sees what comes out, and it ends as an effect
// on the stage, in the layer one is in, or in the place of another picture.
import type { OwnPicture, Project } from '../types.ts';
import { blank, calledOf, defaultChoices, encodePicture, gridOf, makePicture, memoryOf, removeBackground, whitened, type Background, type Choices, type MadePicture, type Raw, type Source } from '../model/import-picture.ts';
import { addPicture, effectFromPicture, ownOf, replacePicture, setLayer, withPicture } from '../model/project.ts';
import { PICTURE_FILES, PictureError, readPictureFiles } from '../model/read-picture.ts';
import { numberField } from './controls/number.ts';
import { slider } from './controls/slider.ts';
import { fold, toggle } from './controls/small.ts';
import { fill, h, icon, pressed, signButton, vars } from './dom.ts';
import { film, groundChoice, paint, type Ground } from './film.ts';
import { sheet, type Sheet } from './sheet.ts';
import type { Studio } from './state.ts';
import { alwaysSeen } from './switches.ts';

type Kind = 'one' | 'sheet' | 'frames';
export interface Bring extends Omit<Sheet, 'open'> {
  /** With files it shows them at once, without it asks for some. instead: the picture of the project they take the place of. */
  open(files?: readonly File[], instead?: string): void;
  /** the picture it is about to replace, while it is open for that */
  instead(): string | undefined;
}
/** The picture files among some files, by what the browser says of them or by their names. */
export const picturesIn = (files: Iterable<File>): File[] => [...files].filter((f) => PICTURE_FILES.split(',').includes(f.type) || (!f.type && /\.(png|jpe?g|webp|gif)$/i.test(f.name)));
/** "0.3 MB" */
export const memoryText = (bytes: number): string => `${(bytes / (1 << 20)).toFixed(bytes < 1 << 20 ? 2 : 1)} MB`;
const LOT = 5 << 20;

interface Look<T> {
  value: T;
  name: string;
  about: string;
  draw(from: Raw): Raw;
  adds?: boolean;
  half?: boolean;
}
const third = ([r, g, b]: number[], from: Raw, out: Raw, part: number) => {
  for (let y = 0; y < from.height; y++) for (let x = Math.floor((from.width * part) / 3); x < Math.floor((from.width * (part + 1)) / 3); x++) {
    const i = (y * from.width + x) * 4;
    out.data[i] = (from.data[i] * r) / 255;
    out.data[i + 1] = (from.data[i + 1] * g) / 255;
    out.data[i + 2] = (from.data[i + 2] * b) / 255;
    out.data[i + 3] = from.data[i + 3];
  }
};
/** One picture in three colors: what a white copy is for. */
const threeColors = (from: Raw): Raw => {
  const [white] = whitened([from]), out = blank(from.width, from.height);
  [[255, 138, 60], [90, 220, 160], [150, 120, 255]].forEach((c, i) => third(c, white, out, i));
  return out;
};

/** A choice one makes by looking: each button is the picture as it would be. */
function looks<T>(label: string, list: readonly Look<T>[], change: (value: T) => void) {
  const all = list.map((x) => {
    const canvas = h('canvas', { class: x.adds ? 'eb-adds' : undefined, 'aria-hidden': 'true' });
    const button = h('button', { type: 'button', 'aria-label': `${x.name}: ${x.about}`, 'data-tip': x.about, on: { click: () => change(x.value) } }, h('span', { class: `eb-reel${x.half ? ' eb-half' : ''}`, 'data-ground': 'checker' }, canvas), h('span', { 'aria-hidden': 'true' }, x.name));
    return { ...x, canvas, button };
  });
  return {
    node: h('div', { class: 'eb-looks', role: 'group', 'aria-label': label }, h('h3', {}, label), h('div', {}, all.map((x) => x.button))),
    set: (value: T) => all.forEach((x) => pressed(x.button, x.value === value)),
    draw: (from: (x: Look<T>) => Raw) => all.forEach((x) => paint(x.canvas, from(x))),
  };
}

export function importSheet(root: HTMLElement, studio: Studio, o: { begin(project: Project, name: string): void; used(): void }): Bring {
  let source: Source | null = null, choices: Choices | null = null, made: MadePicture | null = null, kind: Kind = 'one';
  let instead: string | null = null, sized = false, turn = 0;

  // ---- choosing files -------------------------------------------------------------------------------------------------------------
  const file = h('input', { type: 'file', accept: PICTURE_FILES, multiple: true, class: 'eb-off-screen', 'aria-label': 'Choose pictures', on: { change: () => { const list = [...(file.files ?? [])]; file.value = ''; if (list.length) void take(list); } } });
  const wrong = h('p', { class: 'eb-bring-wrong', role: 'alert' });
  const ask = h('div', { class: 'eb-bring-ask' }, h('label', { class: 'eb-drop' }, icon('picture'), h('b', {}, 'Choose a picture, or drop it here'), h('span', {}, 'PNG, JPG, WebP or GIF. A sheet of frames or several files work too, and Ctrl+V pastes one.'), file), wrong);

  // ---- what one sees ----------------------------------------------------------------------------------------------------------------
  const from = h('canvas', { role: 'img', 'aria-label': 'Your picture as it came' }), cut = h('div', { class: 'eb-cut', 'aria-hidden': 'true' }), cell = h('i', { class: 'eb-cut-now' });
  const whole = h('div', { class: 'eb-reel eb-whole', 'data-ground': 'checker' }, h('div', { class: 'eb-whole-in' }, from, cut, cell));
  const strip = h('div', { class: 'eb-strip', role: 'img', 'aria-label': 'Your frames' });
  const came = h('figure', { class: 'eb-came' }, whole, strip, h('figcaption', {}, 'What you brought'));
  const reel = film('How it looks in the game'), says = h('figcaption', {});
  const result = h('figure', { class: 'eb-comes-out' }, reel.node, says);
  let ground: Ground = 'dark';
  const grounds = groundChoice((next) => (reel.ground((ground = next)), grounds.set(next)));
  const see = h('div', { class: 'eb-bring-see' }, h('div', { class: 'eb-bring-both' }, came, result), h('div', { class: 'eb-bring-under' }, grounds.node, h('button', { type: 'button', class: 'eb-btn', on: { click: () => file.click() } }, icon('folder'), 'Another picture')));
  reel.onframe = (frame, of) => {
    const grid = kind === 'sheet' ? choices?.grid : null;
    cell.hidden = !grid;
    if (!grid || !made) return;
    // the sheet that comes out has a grid of its own: back to the cell this frame came from
    const at = Math.floor((frame * made.used) / of);
    vars(cell, { left: `${((at % grid.columns) / grid.columns) * 100}%`, top: `${(Math.floor(at / grid.columns) / grid.rows) * 100}%`, width: `${100 / grid.columns}%`, height: `${100 / grid.rows}%` });
  };

  // ---- what one chooses -----------------------------------------------------------------------------------------------------------
  const kinds = ([['one', 'One picture', 'It is one still picture'], ['sheet', 'Sprite sheet', 'One picture with many frames side by side'], ['frames', 'Frames', 'Several files, or a GIF: one picture for each frame']] as const).map(([id, name, about]) =>
    h('button', { type: 'button', 'data-kind': id, 'data-tip': about, on: { click: () => turnInto(id) } }, name));
  const stepper = (name: string, word: 'columns' | 'rows') => {
    const set = (to: number) => {
      if (!choices?.grid || !source) return;
      const most = Math.min(64, word === 'columns' ? source.frames[0].width : source.frames[0].height);
      change({ grid: { ...choices.grid, [word]: Math.min(most, Math.max(1, Math.round(to))) } });
    };
    const field = numberField({ label: name, min: 1, max: 64, step: 1, change: set, done() {} });
    return { node: h('div', { class: 'eb-stepper' }, h('span', {}, name), signButton('minus', `Fewer ${word}`, () => set((choices?.grid?.[word] ?? 1) - 1)), field.node, signButton('plus', `More ${word}`, () => set((choices?.grid?.[word] ?? 1) + 1))), set: field.set };
  };
  const columns = stepper('Columns', 'columns'), rows = stepper('Rows', 'rows');
  const grid = h('div', { class: 'eb-grid-of' }, columns.node, rows.node);
  const once = h('button', { type: 'button', 'data-tip': 'All frames once, from the birth of a sprite to its end', on: { click: () => change({ fps: null }) } }, 'Once in its life');
  const own = h('button', { type: 'button', 'data-tip': 'So many frames a second, again and again', on: { click: () => change({ fps: choices?.fps ?? source?.fps ?? 16 }) } }, 'At its own speed');
  const pace = slider({ label: 'Speed', tip: 'Frames a second', min: 1, max: 60, most: 120, step: 1, unit: '/s', change: (fps) => change({ fps }), done() {} });
  const speed = h('div', { class: 'eb-bring-speed' }, h('h3', {}, 'The frames play'), h('div', { class: 'eb-seg', role: 'group', 'aria-label': 'The frames play' }, once, own), pace.node);

  const background = looks<Background>('Background', [
    { value: 'keep', name: 'Keep it', about: 'The picture stays as it is', draw: (x) => x },
    { value: 'black', name: 'Black goes', about: 'What is black becomes see-through. For glows and fire on black', draw: (x) => removeBackground(x, 'black') },
    { value: 'white', name: 'White goes', about: 'What is white becomes see-through. For drawings on white', draw: (x) => removeBackground(x, 'white') },
  ], (value) => change({ background: value, ...(value === 'black' ? { blend: 'additive' as const } : {}) }));
  const colors = looks<boolean>('Colors', [
    { value: false, name: 'Its own', about: 'The picture keeps its colors', draw: (x) => x },
    { value: true, name: 'Any color', about: 'A white copy. It takes the color you give the effect', draw: threeColors },
  ], (white) => change({ white }));
  const blends = looks<Choices['blend']>('Drawn as', [
    { value: 'additive', name: 'Light', about: 'It shines: it makes what is behind it brighter. For magic, fire and glows', draw: (x) => x, adds: true, half: true },
    { value: 'alpha', name: 'Matter', about: 'It covers what is behind it. For smoke, leaves, blades and drawings', draw: (x) => x, half: true },
  ], (blend) => change({ blend }));

  const sizes = [64, 128, 256, 512, 1024, 2048].map((size) => h('button', { type: 'button', 'data-size': size, 'aria-label': `At most ${size} points`, on: { click: () => ((sized = true), change({ size })) } }, String(size)));
  const cost = h('p', { class: 'eb-cost' });
  const size = h('div', { class: 'eb-bring-size' }, h('h3', { 'data-tip': 'The longest side the finished picture may have, in points' }, 'Size, at most'), h('div', { class: 'eb-seg', role: 'group', 'aria-label': 'Longest side, at most' }, sizes), cost);
  const trim = toggle({ label: 'Cut the empty edge off', tip: 'The same for all frames, so nothing jumps', change: (on) => change({ trim: on }) });
  const fits = toggle({ label: 'Fill the room', tip: 'The picture is scaled to be as large as its square. Off: every point stays as it came, with an empty edge around', change: (on) => change({ fit: on ? 'scale' : 'pad' }) });
  const notes = h('div', { class: 'eb-bring-notes', role: 'status' });
  const choose = h('div', { class: 'eb-bring-choose' }, h('div', { class: 'eb-bring-kind' }, h('h3', {}, 'What is it?'), h('div', { class: 'eb-seg', role: 'group', 'aria-label': 'What is it?' }, kinds), grid), speed, background.node, colors.node, blends.node, size, fold('Edges', 'cut off, fill', trim.node, fits.node), notes);

  // ---- the ways on ----------------------------------------------------------------------------------------------------------------
  const name = h('input', { type: 'text', maxlength: 40, spellcheck: 'false', autocomplete: 'off', on: { keydown: (e) => e.key === 'Enter' && void finish(instead ? 'instead' : into.hidden ? 'effect' : 'layer') } });
  const problem = h('p', { class: 'eb-bring-wrong', role: 'alert' });
  const into = h('button', { type: 'button', class: 'eb-btn eb-box', on: { click: () => void finish('layer') } }), fresh = h('button', { type: 'button', class: 'eb-btn eb-main', on: { click: () => void finish('effect') } }, icon('plus'), 'New effect');
  const swap = h('button', { type: 'button', class: 'eb-btn eb-main', on: { click: () => void finish('instead') } }, icon('check'), 'Use this one');
  const foot = h('footer', { class: 'eb-bring-foot' }, h('label', { class: 'eb-mod' }, h('span', {}, 'Name'), name), problem, h('div', {}, into, fresh, swap));
  const body = h('div', { class: 'eb-bring' }, ask, see, choose, foot);
  const it = sheet(root, 'Your picture', 'eb-bringing', body);
  const title = it.node.querySelector('h2')!;

  // ---- work ------------------------------------------------------------------------------------------------------------------------
  /** What goes into the picture: one picture out of several frames is the first of them. */
  const taken = (): Source => (kind === 'one' && source!.frames.length > 1 ? { ...source!, frames: [source!.frames[0]] } : source!);
  let soon = 0;
  function change(part: Partial<Choices>): void {
    if (!choices) return;
    choices = { ...choices, ...part };
    fill(problem);
    draw();
    // large sheets take a moment: the buttons answer first
    clearTimeout(soon);
    made = null;
    result.classList.add('eb-working');
    soon = window.setTimeout(make, source!.frames[0].width * source!.frames[0].height > 1 << 20 ? 120 : 16);
  }
  function make(): void {
    clearTimeout(soon);
    if (!source || !choices) return;
    try {
      made = makePicture(taken(), choices);
    } catch {
      // no memory left for it
      fill(problem, icon('warn'), h('span', {}, 'This is too much for the browser. Choose a smaller size, or bring a smaller picture.'));
      return;
    } finally {
      result.classList.remove('eb-working');
    }
    fits.set(made.fit === 'scale');
    reel.show(made);
    const { width, height } = made.picture, bytes = memoryOf(made.picture), f = made.frames;
    says.textContent = f ? `${made.used} frames, ${Math.round(width / f.columns)} × ${Math.round(height / f.rows)} each` : 'In the game';
    fill(cost, h('b', {}, `${width} × ${height}`), ` points, ${memoryText(bytes)} of the memory that all mods share for effect pictures.`, bytes >= LOT ? ' That is a lot for one picture.' : null);
    cost.classList.toggle('eb-a-lot', bytes >= LOT);
    fill(notes, made.notes.map((n) => h('p', { class: n.level === 'note' ? undefined : 'eb-warned' }, icon(n.level === 'note' ? 'check' : 'warn'), h('span', {}, n.message))));
  }
  function turnInto(next: Kind): void {
    if (!source || !choices) return;
    // frames that are not there yet have to be brought
    if (next === 'frames' && source.frames.length < 2) return file.click();
    kind = next;
    change({ grid: next === 'sheet' ? (choices.grid ?? gridOf(source) ?? { columns: 4, rows: 4 }) : null, ...(sized ? {} : { size: next === 'one' ? 512 : 1024 }) });
  }

  /** A small copy of one frame, for the choices one makes by looking. */
  function sample(): Raw {
    const all = kind === 'frames' ? source!.frames : [source!.frames[0]], raw = all[Math.floor(all.length / 3)], g = kind === 'sheet' ? choices!.grid! : { columns: 1, rows: 1 };
    const w = raw.width / g.columns, high = raw.height / g.rows, frame = Math.floor((g.columns * g.rows) / 3), by = Math.min(1, 96 / Math.max(w, high));
    const small = h('canvas', { width: Math.max(1, Math.round(w * by)), height: Math.max(1, Math.round(high * by)) }), c = small.getContext('2d', { willReadFrequently: true })!;
    c.imageSmoothingQuality = 'high';
    c.drawImage(raw === source!.frames[0] ? from : paint(h('canvas'), raw), (frame % g.columns) * w, Math.floor(frame / g.columns) * high, w, high, 0, 0, small.width, small.height);
    return c.getImageData(0, 0, small.width, small.height);
  }
  function drawLooks(): void {
    const was = sample(), clean = removeBackground(was, choices!.background), colored = choices!.white ? whitened([clean])[0] : clean;
    background.draw((x) => x.draw(was));
    colors.draw((x) => x.draw(clean));
    blends.draw(() => colored);
  }
  function draw(): void {
    if (!source || !choices) return;
    for (const b of kinds) pressed(b, b.dataset.kind === kind);
    grid.hidden = kind !== 'sheet';
    came.hidden = kind === 'one';
    whole.hidden = kind !== 'sheet';
    strip.hidden = kind !== 'frames';
    speed.hidden = kind === 'one';
    see.classList.toggle('eb-two', kind !== 'one');
    if (choices.grid) {
      columns.set(choices.grid.columns);
      rows.set(choices.grid.rows);
      vars(cut, { 'background-size': `${100 / choices.grid.columns}% ${100 / choices.grid.rows}%` });
    }
    pressed(once, choices.fps === null);
    pressed(own, choices.fps !== null);
    pace.node.hidden = choices.fps === null;
    pace.set(choices.fps ?? 16);
    background.set(choices.background);
    colors.set(choices.white);
    blends.set(choices.blend);
    for (const b of sizes) pressed(b, Number(b.dataset.size) === choices.size);
    trim.set(choices.trim);
    drawLooks();
  }
  /** The sheet about these files, or about none. */
  function show(next: Source | null): void {
    source = next;
    made = null;
    fill(problem);
    ask.hidden = next !== null;
    see.hidden = choose.hidden = foot.hidden = next === null;
    it.node.classList.toggle('eb-empty', next === null);
    if (!next) return reel.show(null);
    choices = defaultChoices(next);
    sized = false;
    kind = next.frames.length > 1 ? 'frames' : choices.grid ? 'sheet' : 'one';
    paint(from, next.frames[0]);
    vars(whole, { '--wide': String(next.frames[0].width / next.frames[0].height) });
    fill(strip, next.frames.slice(0, 24).map((f) => paint(h('canvas'), f)), next.frames.length > 24 ? h('span', {}, `and ${next.frames.length - 24} more`) : null);
    if (!instead) name.value = calledOf(next);
    draw();
    make();
  }
  function foots(): void {
    const layer = !instead && studio.opened && studio.layer !== null, called = layer ? studio.rows[studio.part as number].name : '';
    title.textContent = instead ? `Another picture for ${stem(instead)}` : 'Your picture';
    it.node.setAttribute('aria-label', title.textContent);
    name.closest('label')!.hidden = instead !== null;
    into.hidden = !layer;
    fill(into, icon('layers'), h('span', {}, `Use in ${called}`));
    // whoever is in a layer most likely wants it there
    into.classList.toggle('eb-main', layer);
    into.classList.toggle('eb-box', !layer);
    fresh.classList.toggle('eb-main', !layer);
    fresh.classList.toggle('eb-box', layer);
    fresh.hidden = instead !== null;
    swap.hidden = instead === null;
  }
  async function take(files: readonly File[]): Promise<void> {
    const mine = ++turn;
    it.open();
    reel.run(true);
    fill(wrong);
    fill(problem);
    body.setAttribute('aria-busy', 'true');
    try {
      const next = await readPictureFiles(files);
      if (mine !== turn) return;
      show(next);
      (instead ? swap : into.hidden ? fresh : into).focus({ preventScroll: true });
    } catch (error) {
      if (mine !== turn) return;
      const known = error instanceof PictureError;
      // read, but the browser could not show it: nothing half done stays
      if (!known) show(null);
      // what was there before stays
      fill(source ? problem : wrong, icon('warn'), h('span', {}, known ? error.message : 'This picture is too much for the browser. Make it smaller first.'));
    } finally {
      if (mine === turn) body.removeAttribute('aria-busy');
    }
  }

  async function finish(way: 'effect' | 'layer' | 'instead'): Promise<void> {
    if (!source) return;
    if (!made) make();
    const buttons = [into, fresh, swap], mine = turn;
    for (const b of buttons) b.disabled = true;
    let picture: OwnPicture;
    try {
      picture = await encodePicture(made!);
    } catch {
      return void fill(problem, icon('warn'), h('span', {}, 'This picture could not be packed. Try a smaller size.'));
    } finally {
      for (const b of buttons) b.disabled = false;
    }
    if (mine !== turn || !it.node.open) return;
    const no = (text: string) => fill(problem, icon('warn'), h('span', {}, text));
    const wanted = name.value.trim() || calledOf(source);
    if (way === 'instead') {
      const next = replacePicture(studio.project, instead!, picture);
      if (!next.path) return void no(next.problem!);
      studio.settle();
      studio.change(next.project);
      studio.settle();
      it.close();
      return studio.note({ text: `${stem(instead!)} has another picture now, everywhere it is used.`, action: { label: 'Undo', run: () => studio.undo() } });
    }
    const next = addPicture(studio.project, studio.library, wanted, picture);
    if (!next.path) return void no(next.problem!);
    it.close();
    if (way === 'effect') {
      const { project, name: called } = effectFromPicture(next.project, studio.library, next.path);
      return o.begin(project, called);
    }
    takeInto(studio, picture, wanted);
    o.used();
  }
  it.node.addEventListener('close', () => {
    turn++;
    reel.run(false);
    // the points of a large picture are not kept for nothing
    source = choices = made = null;
    reel.show(null);
    from.width = from.height = 1;
    fill(strip);
  });
  reel.ground(ground);
  grounds.set(ground);
  // the buttons have their names from the start
  foots();
  return {
    node: it.node,
    close: it.close,
    instead: () => (it.node.open && instead) || undefined,
    open(files, path) {
      instead = path ?? null;
      if (!it.node.open) show(null);
      foots();
      fill(wrong);
      it.open();
      reel.run(true);
      if (files?.length) void take(files);
    },
  };
}

/** "vfx/my-slash.png" as one calls it */
export const stem = (path: string): string => path.slice(path.lastIndexOf('/') + 1).replace(/\.png$/, '');

/** Gives the chosen layer a picture of one's own: a new one, or one the project has. */
export function takeInto(studio: Studio, picture: OwnPicture, wanted: string, path?: string): void {
  const at = studio.part;
  if (typeof at !== 'number') return;
  studio.settle();
  studio.editOwn((project, name) => {
    const added = path ? { project, path } : addPicture(project, studio.library, wanted, picture), layer = ownOf(added.project, name)?.block.particles?.[at];
    if (!added.path || !layer) return project;
    // how the last picture was cut and lit was about that picture
    const { sampler: _, lit: __, ...rest } = layer, { shader } = alwaysSeen(studio.data.switches, layer);
    return setLayer(added.project, name, at, withPicture({ ...rest, ...(layer.emissive === undefined ? {} : { emissive: 1 }), ...(shader ? { shader } : {}) }, added.path, picture));
  });
  studio.settle();
}
