// "Add an effect here": where the next one goes in. It holds until one is picked, or the hand goes elsewhere than to where one picks it.
import type { Spot, Stage } from '../types.ts';
import { addStep, effectOf, type StepChange } from '../model/project.ts';
import type { End } from '../model/staging.ts';
import { round } from '../model/values.ts';
import { newRow } from './choices.ts';
import { attributes, h, s } from './dom.ts';
import type { StageView } from './stage-view.ts';
import type { Note, Studio } from './state.ts';
import type { Timeline } from './timeline.ts';

/** A second of the project, or a place on the ground. end: whose next movement it is about */
export interface Place { second?: number; ground?: Spot; end?: End }
export interface Here {
  bind(stage: Stage): void;
  /** hint: what is to be done now. It goes when that is done, or not wanted any more. */
  hold(place: Place, hint?: string): void;
  drop(): boolean;
  /** ms, for a movement out of the list */
  readonly moment: number | null;
  /** Where a new effect goes in and what puts it there. at: somebody knows better, because they pull it there. */
  take(name: string, at?: number, project?: Studio['project']): { at?: number; change: StepChange };
}
/** The words that put an effect on a place of the ground, before it is in the project. */
export function onGround(studio: Studio, stage: Stage | null, ground: Spot, name: string, project = studio.project, more: StepChange = newRow(studio.library, effectOf(project, studio.library, name))): StepChange {
  const added = addStep(project, name, more), step = added.project.steps.find((x) => x.id === added.id), to = step && stage?.onGround?.(step, added.project, ground);
  // there it stands on the ground, also where all others sit on an item
  return to ? { side: round(to.side, 2), ahead: round(to.ahead, 2), on: undefined } : {};
}

export function here(studio: Studio, view: StageView, line: () => Timeline): Here {
  let place: Place | null = null, stage: Stage | null = null, hint: Note | null = null, told: Note | null = null;
  studio.on('note', (note) => (told = note));
  const paths = [s('path'), s('path')], ring = h('div', { class: 'eb-here', 'aria-hidden': 'true', hidden: true }, s('svg', {}, paths));
  view.canvas.after(ring);
  const draw = (): void => {
    const at = place?.ground;
    ring.hidden = !at;
    if (!at) return;
    const points = Array.from({ length: 33 }, (_, i) => (i / 16) * Math.PI).map((a) => stage?.seen?.([at[0] + Math.cos(a) * 0.35, 0, at[2] + Math.sin(a) * 0.35])).filter((p) => !!p);
    for (const path of paths) attributes(path, { d: points.length ? `M${points.map(([x, y]) => `${round(x, 1)} ${round(y, 1)}`).join('L')}` : null });
  };
  const mark = (): void => line().mark(place?.second === undefined ? null : place.second * 1000);
  const drop = (): boolean => {
    if (!place) return false;
    place = null;
    if (hint && told === hint) studio.note(null);
    mark();
    draw();
    return true;
  };
  document.addEventListener('pointerdown', (e) => {
    if (place && !(e.target as Element).closest('.eb-shelf, .eb-panes, .eb-news, .eb-menu, dialog')) drop();
  }, true);
  // a card that was pulled and let go nowhere took the mark away
  addEventListener('pointerup', () => place && setTimeout(() => place && mark()));
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !place || document.querySelector('dialog[open]') || (e.target as HTMLInputElement).value) return;
    // the list of movements goes with it
    if (place.end) return;
    drop();
    e.preventDefault();
    e.stopPropagation();
  }, true);
  studio.on('choice', () => place && (place.end ? !studio.acting.open : studio.opened) && drop());
  studio.on('arrived', drop);
  return {
    bind(next) {
      stage = next;
      next.on('time', () => place?.ground && draw());
    },
    hold(next, text) {
      place = next;
      if (text) studio.note((hint = { text }));
      mark();
      draw();
    },
    drop,
    get moment() { return place?.end && place.second !== undefined ? Math.round(place.second * 1000) : null; },
    take(name, at, project) {
      const was = place;
      drop();
      if (!was || was.end || at !== undefined) return { at, change: {} };
      return { at: was.second === undefined ? undefined : Math.round(was.second * 1000), change: was.ground ? onGround(studio, stage, was.ground, name, project) : {} };
    },
  };
}
