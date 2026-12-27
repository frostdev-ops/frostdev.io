// The bar between the stage and the time line: play, the clock, again and again, slower, how many sprites, zoom.
import type { Stage } from '../types.ts';
import { fill, h, icon, pressed, relabel, signButton } from './dom.ts';
import { segments } from './controls/small.ts';
import { recordButton } from './key-bar.ts';
import type { Studio } from './state.ts';

export interface Transport {
  node: HTMLElement;
  /** the stage came, or another one took its place */
  bind(stage: Stage): void;
  tick(time: number, length: number): void;
  playing(on: boolean): void;
  repeat(on?: boolean): void;
  sprites(count: number): void;
  /** the time line got another zoom */
  zoomed(times: number): void;
}
export function transport(studio: Studio, o: { toggle(): void; zoom(times: number): void; back(): void }): Transport {
  let stage: Stage | null = null;
  const go = h('button', { type: 'button', class: 'eb-go', 'aria-label': 'Play', 'data-tip': 'Play', 'aria-keyshortcuts': 'Space', on: { click: o.toggle } }, icon('play'));
  const now = h('b', {}, '0.00'), total = h('span', {}, '');
  const clock = h('div', { class: 'eb-clock', role: 'timer', 'aria-label': 'Time', 'aria-live': 'off' }, now, total);
  const loop = signButton('loop', 'Repeat', () => {
    if (!stage) return;
    stage.loop = !stage.loop;
    pressed(loop, stage.loop);
  });
  pressed(loop, true);
  const pace = segments<number>({ label: 'Pace to look at. It is not part of the effect', choices: [{ value: 0.25, label: 'A quarter as fast', text: '¼' }, { value: 0.5, label: 'Half as fast', text: '½' }, { value: 1, label: 'As it is', text: '1×' }],
    change(rate) {
      if (stage) stage.rate = rate;
      pace.set(rate);
    } });
  pace.set(1);
  const sprites = h('span', { class: 'eb-count', 'data-tip': 'Sprites on the stage at this moment' });
  const zoom = h('input', { type: 'range', min: 0, max: 100, step: 1, value: 0, 'aria-label': 'Zoom of the time line', on: { input: () => o.zoom(12 ** (Number(zoom.value) / 100)) } });
  const back = h('button', { type: 'button', class: 'eb-btn eb-box eb-back', 'aria-label': 'All effects', on: { click: o.back } }, icon('back'), h('span', {}, 'All effects'));
  const node = h('div', { class: 'eb-transport' }, back, go, clock, h('div', { class: 'eb-seg' }, loop), pace.node, recordButton(studio), h('div', { class: 'eb-right' }, sprites, h('label', { class: 'eb-zoom', 'data-tip': 'Zoom of the time line' }, icon('wide'), zoom)));
  const opened = () => (back.hidden = !studio.opened);
  studio.on('choice', opened);
  opened();
  let on = false;
  return {
    node,
    repeat(on = true) {
      if (stage) stage.loop = on;
      pressed(loop, on);
    },
    bind(next) {
      const { loop: again, rate } = stage ?? { loop: true, rate: 1 };
      stage = next;
      stage.loop = again;
      stage.rate = rate;
    },
    tick(time, length) {
      now.textContent = time.toFixed(2);
      total.textContent = Number.isFinite(length) && length > 0 ? ` of ${length.toFixed(1)} s` : ' s';
    },
    playing(next) {
      if (next === on) return;
      on = next;
      fill(go, icon(on ? 'pause' : 'play'));
      relabel(go, on ? 'Pause' : 'Play');
    },
    zoomed(times) {
      const at = Math.round((Math.log(times) / Math.log(12)) * 100);
      if (Math.abs(Number(zoom.value) - at) > 1) zoom.value = String(at);
    },
    sprites: (count) => void (sprites.textContent = `${count.toLocaleString('en-US')} ${count === 1 ? 'sprite' : 'sprites'}`),
  };
}
