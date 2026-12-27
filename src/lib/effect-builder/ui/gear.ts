// The short way in, and the same choices on an existing step.
import type { On, Step } from '../types.ts';
import { forItem, groupOf, ITEM_TYPES, PARTS, wear, weaponOf, WEAPONS, type GearType, type Item } from '../model/gear.ts';
import { readProject } from '../model/share.ts';
import { addStep, newProject } from '../model/project.ts';
import { plays } from './moments.ts';
import { itemFields, newTarget } from './item.ts';
import { fitStarter, spread, startOf } from '../model/spread.ts';
import { stageOf, withStage } from '../model/staging.ts';
import { round } from '../model/values.ts';
import { slider } from './controls/slider.ts';
import { fill, h, icon, pressed } from './dom.ts';
import type { Binder } from './panel.ts';
import { sheet } from './sheet.ts';
import type { Studio } from './state.ts';

const blades = ['Flame Blade', 'Frost Blade', 'Storm Blade', 'Venom Blade', 'Holy Blade', 'Shadow Blade'];
const starters = { weapon: [...blades, 'Arcane Staff'], shield: ['Radiant Shield'], helmet: ['Frost Crown'], chest: ['Ember Chest'], gloves: ['Storm Gloves'], legs: ['Flame'], boots: ['Wind Boots'], glider: ['Feathers'] };
const colors = ['#ff8845', '#75dbff', '#959aff', '#9fdf57', '#ffe58d', '#c593ff', '#f68ada', '#ffc86b', '#94e8ff', '#ff7743', '#80aaff', '#ff8845', '#82f1ca', '#87e2dc'];
const names = [...new Set(Object.values(starters).flat())];
const weapons = { sword: 'Sword', dagger: 'Dagger', axe: 'Axe', staff: 'Staff' };

export const options = (labels: Record<string, string>) => Object.entries(labels).map(([value, label]) => h('option', { value }, label));
export function gearSheet(root: HTMLElement, studio: Studio, place: { assets: string; desktop: string | null }, ready: () => void) {
  const kind = h('select', { 'aria-label': 'What is it?' }, options(ITEM_TYPES)), model = h('select', { 'aria-label': 'Plain model' });
  const list = h('div', { class: 'eb-starters' }), error = h('p', { class: 'eb-why', role: 'alert' });
  const title = 'For weapons, armor, gliders';
  let target = newTarget();
  const fields = h('div', { class: 'eb-gear-fields eb-target' });
  const panel = sheet(root, title, 'eb-gear-sheet', h('div', { class: 'eb-gear-in' },
    h('div', { class: 'eb-gear-fields' }, h('label', {}, 'What is it?', kind), h('label', {}, 'Plain model', model)),
    fields,
    h('p', { class: 'eb-why' }, 'To use your own model or one from the game, open this project in ', place.desktop ? h('a', { href: place.desktop, target: '_blank', rel: 'noopener' }, 'Glimmer for desktop') : 'Glimmer for desktop', '.'),
    h('h3', {}, 'Pick a starter'), list, h('p', { class: 'eb-why' }, 'This opens a new project. Undo brings you back.'), error));
  let ticket = 0;
  panel.node.addEventListener('close', () => { ++ticket; fill(fields); });

  async function start(name: string) {
    const mine = ++ticket, item = model.value as Item, type = kind.value as GearType;
    const on = type === 'glider' ? 'back' : wear[groupOf(type)];
    if (target.item.game) target.kind = type;
    const { sky, ground } = stageOf(studio.project);
    if (type === 'glider') {
      const glide = addStep(newProject('Feathers'), 'aura-feathers', { on, moment: { while: 'gliding' } });
      const next = forItem(withStage(glide.project, { sky, ground }), item);
      studio.replace(spread(next, studio.library, glide.id), target);
      panel.close();
      ready();
      return;
    }
    error.textContent = 'Loading…';
    try {
      const path = name === 'Flame' ? 'flame-blade' : name.toLowerCase().replaceAll(' ', '-');
      const answer = await fetch(`${place.assets}/starters/${path}.json`);
      if (!answer.ok) throw new Error();
      const { project } = readProject(studio.library, await answer.json());
      if (!project?.steps.length) throw new Error();
      if (mine !== ticket || !panel.node.open) return;
      let next = fitStarter(project, item, on);
      if (name === 'Flame') {
        const [first] = next.steps;
        next = spread({ ...next, name, steps: [first], own: { [first.use]: next.own[first.use] } }, studio.library, first.id);
      }
      studio.replace(forItem(withStage(next, { sky, ground }), item), target);
      panel.close();
      ready();
    } catch {
      if (mine === ticket) error.textContent = 'This starter did not load. Try it again.';
    }
  }
  const show = () => {
    ++ticket;
    error.textContent = '';
    const choices = [...starters[kind.value === 'glider' ? 'glider' : groupOf(kind.value as GearType)]];
    if (model.value === 'staff') choices.unshift(choices.pop()!);
    fill(list, choices.map((name) => h('button', { type: 'button', vars: { '--c': colors[names.indexOf(name)] }, on: { click: () => void start(name) } },
      h('span', { class: 'eb-gear-sign' }, icon(blades.includes(name) ? 'sword' : 'aura')), name === 'Feathers' ? 'Feathers while I glide' : name)));
  };
  const choose = () => {
    const k = kind.value as GearType;
    target.kind = k === 'set' || k === 'type' || k === 'glider' ? k : undefined;
    itemFields(fields, target, k);
    fill(model, options(k === 'weapon' ? weapons : k === 'type' || k === 'set' ? { chest: 'Chest' } : { [k]: k === 'heavy' ? 'Two-handed axe' : ITEM_TYPES[k] }));
    show();
  };
  kind.addEventListener('change', choose);
  model.addEventListener('change', show);
  return h('button', { type: 'button', class: 'eb-start-gear', on: { click: () => { target = newTarget(); choose(); panel.open(); } } }, icon('sword'), title, icon('next'));
}

export interface GearActions { swing(): void; look(id: string): void; tryIt(): void }
export function gearControls(studio: Studio, all: Binder, step: () => Step, actions: GearActions): HTMLElement {
  const { id, on } = step();
  const sits = h('select', { 'aria-label': 'Sits on' }, options({ '': 'Usual place', ...PARTS }));
  sits.value = on ?? '';
  sits.addEventListener('change', () => studio.editStep({ on: (sits.value || undefined) as On | undefined }, undefined, id));
  const panel = h('section', { class: 'eb-part eb-gear' }, h('label', {}, 'Sits on', sits));
  if (!on) {
    if (step().moment) panel.append(plays(studio, all, step, actions.tryIt));
    return panel;
  }
  const item = WEAPONS[weaponOf(stageOf(studio.project).caster)];
  const swing = h('button', { type: 'button', class: 'eb-btn eb-box', on: { click: actions.swing } }, icon('acts'), 'Swing it');
  all.also(() => pressed(swing, !!studio.swing));
  panel.append(h('div', { class: 'eb-gear-acts' }, studio.itemKind !== 'glider' && swing, h('button', { type: 'button', class: 'eb-btn eb-box', on: { click: () => actions.look(id) } }, icon('fit'), 'Look at it')));
  if (on === 'weapon') {
    const dial = slider({ label: 'Along the weapon', min: 0, max: 100, step: 1, unit: '%', change: (v) => studio.editStep({ up: round(item.tip * v / 100, 6) }, 'up', id), done: () => studio.settle() });
    panel.append(all.bind(dial, () => round(step().up / item.tip * 100, 1)), h('div', { class: 'eb-grip' }, h('span', {}, 'Grip'), h('span', {}, 'Tip')));
  }
  const percent = (label: string, value: number) => h('input', { type: 'number', min: 0, max: 100, step: 1, value, 'aria-label': label });
  const from = percent('From', Math.round(100 * startOf(studio.project))), to = percent('To', 100);
  const apply = () => {
    const lo = from.valueAsNumber, hi = to.valueAsNumber;
    if (on === 'weapon' && !(lo >= 0 && hi <= 100 && lo < hi)) return studio.note({ kind: 'warn', text: 'Pick a start before the end, from 0 to 100%.' });
    if (studio.change(spread(studio.project, studio.library, id, lo / 100, hi / 100))) studio.note({ text: 'The layers now fit the item.', action: studio.back() });
  };
  panel.append(h('div', { class: 'eb-spread' }, h('button', { type: 'button', class: 'eb-btn eb-box', on: { click: apply } }, on === 'weapon' || studio.itemKind === 'glider' ? 'Spread along it' : 'Spread over it'),
    on === 'weapon' && h('span', {}, h('label', {}, 'From', from), h('label', {}, 'to', to), '%')));
  panel.append(plays(studio, all, step, actions.tryIt));
  return panel;
}
