// The stage with what lies on top of it: sky, figure and camera, what is shown alone, what is only looked at, and one line of news.
import type { Stage, StageLook } from '../types.ts';
import { fill, h, icon, pressed, relabel, signButton } from './dom.ts';
import { segments, type Choice } from './controls/small.ts';
import { keepLook, keptLook } from './keep.ts';
import type { Alone, Note, Studio } from './state.ts';
import { momentText } from './tracks.ts';

export type Hold =
  | { kind: 'loading' }
  | { kind: 'flash'; play: () => void }
  | { kind: 'play'; play: () => void }
  | { kind: 'none' }
  | { kind: 'broken'; title: string; text: string; again?: () => void };
export interface StageView {
  node: HTMLElement;
  canvas: HTMLCanvasElement;
  bind(stage: Stage): void;
  /** what stands in the middle instead of a playing effect */
  hold(what: Hold): void;
  loading(on: boolean): void;
  flashes(on: boolean): void;
  large(on: boolean): void;
}

export function stageView(studio: Studio, o: { add(name: string): void; large(on: boolean): void }): StageView {
  let stage: Stage | null = null;
  const canvas = h('canvas', { class: 'eb-canvas', tabindex: 0, 'aria-label': 'Stage. Arrow keys turn the camera, plus and minus come closer and go back', role: 'application' });
  const look: StageLook = { ...keptLook(), ground: true, turn: false };

  const sky = segments<StageLook['sky']>({ label: 'Sky', choices: [{ value: 'day', label: 'Day', icon: 'sun' }, { value: 'night', label: 'Night', icon: 'moon' }, { value: 'black', label: 'Black', icon: 'black' }], change: (value) => set({ sky: value }) });
  const figure = segments<StageLook['figure']>({ label: 'Figure for scale', choices: [{ value: 'person', label: 'Person', icon: 'person' }, { value: 'animal', label: 'Animal', icon: 'animal' }, { value: 'none', label: 'Nobody', icon: 'nobody' }], change: (value) => set({ figure: value }) });
  const turn = signButton('turn', 'Turn slowly', () => set({ turn: !look.turn }), { 'data-turn': '' });
  const bigger = signButton('bigger', 'Larger stage', () => o.large(!isLarge));
  let isLarge = false;
  const set = (change: Partial<StageLook>) => {
    Object.assign(look, change);
    sky.set(look.sky);
    figure.set(look.figure);
    pressed(turn, look.turn);
    stage?.look(change);
    if (change.sky || change.figure) keepLook(look);
  };
  const tools = h('div', { class: 'eb-look' }, sky.node, figure.node, h('div', { class: 'eb-seg', role: 'group', 'aria-label': 'Camera' }, signButton('fit', 'Show everything', () => stage?.frame()), turn, bigger));

  // left above: what is shown
  const which = h('div', { class: 'eb-which' });
  const showWhich = () => {
    const { preview, opened, step } = studio;
    if (preview) {
      fill(which, h('div', { class: 'eb-looking' }, h('span', {}, h('small', {}, 'Looking at'), h('b', {}, preview.name)),
        h('button', { type: 'button', class: 'eb-btn eb-light', on: { click: () => o.add(preview.name) } }, icon('plus'), 'Add'),
        signButton('close', 'Back to your effect', () => studio.endPreview(), { class: 'eb-btn eb-only' })));
    } else if (opened && step) {
      const part = studio.part === 'light' ? 'light' : (studio.rows[studio.part]?.name ?? 'layer');
      const choices: Choice<Alone>[] = [{ value: 'part', label: `Only the layer ${part}`, text: part }, { value: 'step', label: `Only ${step.use}`, text: step.use }, { value: 'all', label: 'Everything', text: 'everything' }];
      const seg = segments<Alone>({ label: 'What the stage shows', choices, change: (alone) => studio.show(alone) });
      seg.set(studio.alone);
      seg.node.classList.add('eb-words');
      fill(which, seg.node);
    } else if (studio.alone === 'step' && step) {
      fill(which, h('div', { class: 'eb-looking' }, h('span', {}, h('small', {}, 'Only'), h('b', {}, step.use)), h('button', { type: 'button', class: 'eb-btn eb-light', on: { click: () => studio.show('all') } }, 'Show everything')));
    } else fill(which);
  };
  studio.on('choice', showWhich);
  studio.on('preview', showWhich);
  studio.on('project', showWhich);

  // the middle
  const middle = h('div', { class: 'eb-middle-say', hidden: true });
  const busy = h('div', { class: 'eb-busy', hidden: true, role: 'status' }, h('i', { 'aria-hidden': 'true' }), 'Loading pictures');
  const warn = h('div', { class: 'eb-flash', hidden: true, role: 'status' }, icon('warn'), 'Flashes more than three times a second');

  // one line of news, with a way back
  const news = h('div', { class: 'eb-news', role: 'status', 'aria-live': 'polite' });
  let away = 0, told: Note | null = null;
  const tell = (note: Note | null) => {
    clearTimeout(away);
    told = note;
    if (!note) return void fill(news);
    const action = note.action && h('button', { type: 'button', on: { click: () => (tell(null), note.action!.run()) } }, note.action.label);
    fill(news, h('p', { class: note.kind === 'warn' ? 'eb-warned' : undefined }, note.kind === 'warn' ? icon('warn') : null, h('span', {}, note.text), action, signButton('close', 'Close', () => tell(null))));
    away = window.setTimeout(() => (news.matches(':hover, :focus-within') ? void (away = window.setTimeout(() => tell(null), 4000)) : tell(null)), 9000);
  };
  studio.on('note', tell);
  studio.on('project', () => told?.action?.to && told.action.to !== studio.before && tell(null));

  // while "Record" is on nobody should wonder why things get keys
  const when = h('span'), recording = h('div', { class: 'eb-rec-line', hidden: true }, h('div', { class: 'eb-rec-say' }, when, h('button', { type: 'button', on: { click: () => studio.keying.record(false) } }, 'Stop')));
  const said = h('p', { class: 'eb-off-screen', role: 'status' });
  const showRecording = () => {
    const { keying } = studio, it = keying.subject, on = keying.recording && !studio.preview;
    node.classList.toggle('eb-rec', on);
    recording.hidden = !on;
    const text = keying.recording ? 'Recording is on: what you move or change becomes a key at the marker.' : said.textContent ? 'Recording is off.' : '';
    if (said.textContent !== text) said.textContent = text;
    if (on) when.textContent = !it ? 'Recording. Choose something first' : `Recording at ${momentText(it.kind, keying.moment(it))}`;
  };
  studio.on('choice', showRecording);
  studio.on('preview', showRecording);
  studio.on('time', showRecording);
  const node = h('section', { class: 'eb-stage', 'aria-label': 'Stage' }, canvas, middle, h('div', { class: 'eb-above' }, which, tools), said, h('div', { class: 'eb-below' }, recording, news, h('span', { class: 'eb-signs-below' }, busy, warn)));
  set({});
  return {
    node,
    canvas,
    bind(next) {
      stage = next;
      next.look(look);
    },
    hold(what) {
      middle.hidden = what.kind === 'none';
      node.classList.toggle('eb-no-stage', what.kind === 'broken');
      if (what.kind === 'none') fill(middle);
      else if (what.kind === 'loading') fill(middle, h('p', { class: 'eb-wait', role: 'status' }, h('i', { 'aria-hidden': 'true' }), 'Setting the stage'));
      else if (what.kind === 'play') fill(middle, h('button', { type: 'button', class: 'eb-bigplay', 'aria-label': 'Play', on: { click: what.play } }, icon('play')));
      else if (what.kind === 'flash')
        fill(middle, h('div', { class: 'eb-card-say', role: 'alert' }, icon('warn'), h('h3', {}, 'This flashes fast'), h('p', {}, 'More than three flashes a second. That can harm people with photosensitive epilepsy.'), h('button', { type: 'button', class: 'eb-btn eb-light', on: { click: what.play } }, 'Play it')));
      else fill(middle, h('div', { class: 'eb-card-say', role: 'alert' }, icon('warn'), h('h3', {}, what.title), h('p', {}, what.text), what.again ? h('button', { type: 'button', class: 'eb-btn eb-light', on: { click: what.again } }, 'Try again') : null));
    },
    loading: (on) => void (busy.hidden = !on),
    flashes: (on) => void (warn.hidden = !on),
    large(on) {
      isLarge = on;
      fill(bigger, icon(on ? 'smaller' : 'bigger'));
      relabel(bigger, on ? 'Back to the tools' : 'Larger stage');
      pressed(bigger, on);
    },
  };
}
