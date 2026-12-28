// Who stands on the stage, and what they stand on: two buttons for the caster and the target and one for the sky and the ground, each with a small
// window under it.
import type { Ground, Sky } from '../types.ts';
import { figureNamed } from '../model/figures.ts';
import { ANIMAL, isElsewhere, PERSON, type End } from '../model/staging.ts';
import { elsewhereText, ENDS_NAMED } from './acting.ts';
import { segments, toggle } from './controls/small.ts';
import { slider } from './controls/slider.ts';
import { attributes, fill, h, icon, signButton } from './dom.ts';
import type { IconName } from './icons.ts';
import { binder } from './panel.ts';
import type { Studio } from './state.ts';

type Open = End | 'scene';
const SKY: readonly { value: Sky; label: string; icon: IconName }[] = [{ value: 'day', label: 'Day', icon: 'sun' }, { value: 'dusk', label: 'Dusk', icon: 'dusk' }, { value: 'night', label: 'Night', icon: 'moon' }, { value: 'shroud', label: 'In the Shroud', icon: 'shroud' }, { value: 'black', label: 'Black', icon: 'black' }];
const GROUND: readonly { value: Ground; label: string }[] = [{ value: 'grass', label: 'Grass' }, { value: 'stone', label: 'Stone' }, { value: 'grid', label: 'Grid' }, { value: 'none', label: 'None' }];

export interface People {
  /** the buttons, for the row over the stage */
  tools: HTMLElement[];
  /** the small window */
  node: HTMLElement;
  /** true: one was open */
  close(): boolean;
  /** opens the window of one of the two */
  show(end: End): void;
}
export function people(studio: Studio, desktop: string | null): People {
  const { acting } = studio;
  let open: Open | null = null, refresh = (): void => {};
  const node = h('div', { class: 'eb-window', role: 'dialog', hidden: true });
  const done = () => studio.settle();

  const face = (end: End) => {
    const word = h('span', { class: 'eb-who-word' }), sign = h('span', { class: 'eb-who-sign' });
    const button = h('button', { type: 'button', class: 'eb-who-button', 'data-end': end, 'aria-haspopup': 'dialog', 'data-tip': end === 'caster' ? 'Who casts, and what they do' : 'Who is hit. Without anybody, one stands there when an effect flies', on: { click: () => turnTo(end) } }, sign, word, icon('down'));
    return { button, draw() {
      const actor = acting.actor(end), name = !actor ? 'Nobody' : isElsewhere(actor.model) ? 'From your game' : actor.model === ANIMAL ? 'Animal' : 'Person';
      if (word.textContent !== name) (word.textContent = name), fill(sign, icon(!actor ? 'nobody' : actor.model === ANIMAL ? 'animal' : 'person'));
      button.classList.toggle('eb-nobody', !actor);
      attributes(button, { 'aria-label': `${ENDS_NAMED[end].name}: ${name}`, 'aria-expanded': String(open === end) });
    } };
  };
  const [caster, target] = [face('caster'), face('target')];
  const scene = h('button', { type: 'button', 'aria-haspopup': 'dialog', 'data-tip': 'Sky and ground', on: { click: () => turnTo('scene') } });
  let sky = '';
  const buttons = () => {
    caster.draw();
    target.draw();
    const now = SKY.find((x) => x.value === acting.stage.sky)!;
    if (sky !== now.value) (sky = now.value), fill(scene, icon(now.icon), icon('down'));
    attributes(scene, { 'aria-label': `Sky and ground: ${now.label}`, 'aria-expanded': String(open === 'scene') });
  };

  /** A line that leads to the list. */
  const leads = (label: string, tip: string, text: () => string, click: () => void) => {
    const word = h('span'), row = h('button', { type: 'button', class: 'eb-leads', 'data-tip': tip, on: { click } }, h('span', {}, label), word, icon('next'));
    return { row, draw() { const now = text(); if (word.textContent !== now) word.textContent = now; attributes(row, { 'aria-label': `${label}: ${now}` }); } };
  };
  function windowOf(end: End): Node[] {
    const all = binder(), { bind, also } = all, actor = () => acting.actor(end);
    const figure = bind(segments<string | null>({ label: ENDS_NAMED[end].who, choices: [{ value: PERSON, label: 'Person', text: 'Person', tip: figureNamed(PERSON)!.name }, { value: ANIMAL, label: 'Animal', text: 'Animal', tip: figureNamed(ANIMAL)!.name }, { value: null, label: 'Nobody', text: 'Nobody' }], change: (model) => acting.stand(end, model) }), () => actor()?.model ?? null);
    const away = h('p', { class: 'eb-why' });
    also(() => {
      const it = actor(), odd = it && [it.model, ...it.holds.map((x) => x[1])].find(isElsewhere);
      away.hidden = !odd;
      if (odd) fill(away, elsewhereText(odd), desktop ? [' ', h('a', { href: desktop }, 'See Glimmer')] : null);
    });
    const stance = leads('Stance', 'How they stand before, between and after their movements', () => acting.stanceName(end), () => (close(), studio.openList({ end, which: 'stances', instead: null })));
    const does = leads('Movements', 'They stand on the time line, one after another or over each other', () => {
      const moves = actor()?.moves ?? [];
      return !moves.length ? 'Pick what they do' : moves.length === 1 ? acting.nameOf(end, moves[0]) : `${acting.nameOf(end, moves[0])}, and ${moves.length - 1} more`;
    }, () => (close(), studio.openList({ end, which: 'all', instead: null })));
    const size = bind(slider({ label: 'Size', tip: 'How large they are', min: 0.25, max: 4, least: 0.05, most: 20, step: 0.01, scale: 'double', usual: 1, change: (scale) => acting.change(end, (a) => ({ ...a, scale }), 'size'), done }), () => actor()?.scale ?? 1);
    const there = h('div', { class: 'eb-window-more' }, stance.row, does.row, size);
    also(() => ((there.hidden = !actor()), stance.draw(), does.draw()));
    const far = bind(slider({ label: 'Distance', tip: 'Meters between the two', min: 1, max: 30, least: 0.5, most: 60, step: 0.1, unit: 'm', scale: 'fine', usual: 10, change: (distance) => acting.set({ distance }, 'distance'), done }), () => acting.stage.distance);
    const joints = bind(toggle({ label: 'Effects follow the body', tip: 'What sits in the hand, on the chest or at the feet moves with this figure', change: (on_joints) => (studio.settle(), acting.set({ on_joints }), done()) }), () => acting.stage.on_joints);
    ({ refresh } = all);
    return [figure, away, there, far, joints];
  }
  function windowOfScene(): Node[] {
    const all = binder(), change = <K extends 'sky' | 'ground'>(key: K, value: Sky | Ground) => (studio.settle(), acting.set({ [key]: value }), done());
    const skies = all.bind(segments<Sky>({ label: 'Sky', choices: SKY, change: (v) => change('sky', v) }), () => acting.stage.sky);
    skies.classList.add('eb-skies');
    const ground = all.bind(segments<Ground>({ label: 'Ground', choices: GROUND.map((g) => ({ ...g, text: g.label })), change: (v) => change('ground', v) }), () => acting.stage.ground);
    ({ refresh } = all);
    return [h('h3', {}, 'Sky'), skies, h('h3', {}, 'Ground'), ground];
  }
  function turnTo(next: Open): void {
    if (open === next) return void close();
    open = next;
    const name = next === 'scene' ? 'Sky and ground' : ENDS_NAMED[next].who;
    attributes(node, { 'aria-label': name });
    fill(node, h('header', {}, h('h2', {}, name), signButton('close', 'Close', () => close(), { class: 'eb-btn eb-only' })), next === 'scene' ? windowOfScene() : windowOf(next));
    refresh();
    node.hidden = false;
    buttons();
  }
  function close(): boolean {
    if (!open) return false;
    const button = open === 'scene' ? scene : (open === 'caster' ? caster : target).button, inside = node.contains(document.activeElement);
    open = null;
    node.hidden = true;
    buttons();
    if (inside) button.focus({ preventScroll: true });
    return true;
  }
  const row = h('div', { class: 'eb-seg eb-two-people', role: 'group', 'aria-label': 'Who stands on the stage' }, caster.button, h('span', { class: 'eb-to', 'aria-hidden': 'true' }, icon('next')), target.button), place = h('div', { class: 'eb-seg' }, scene);
  // a press beside it closes it, and still does what it is for
  document.addEventListener('pointerdown', (e) => {
    const at = e.target as Node;
    if (open && !node.contains(at) && !row.contains(at) && !place.contains(at)) close();
  }, true);
  studio.on('project', () => (buttons(), open && refresh()));
  buttons();
  return { tools: [row, place], node, close, show(end) {
    if (open !== end) turnTo(end);
    node.querySelector<HTMLElement>('[aria-pressed=true]')?.focus({ preventScroll: true });
  } };
}
