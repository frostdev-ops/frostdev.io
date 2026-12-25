// Pulling an effect from the shelf onto the time line: a small picture goes with the pointer, and a line says when it would begin.
import { h, vars } from './dom.ts';
import type { Card } from './cards.ts';
import type { Timeline } from './timeline.ts';

export interface Pulled {
  name: string;
  /** the small picture that goes with the pointer */
  face: HTMLElement;
  /** at: ms, when it was let go over the time line */
  drop(at?: number): void;
}
export function puller(root: HTMLElement, o: { time: () => Timeline; stage: HTMLElement; drop(name: string, at?: number): void }) {
  const pull = pulling(root, o);
  return (card: Card, event: PointerEvent, node: HTMLElement): void => pull({ name: card.name, face: node.querySelector('.eb-pic')!.firstElementChild!.cloneNode(true) as HTMLElement, drop: (at) => o.drop(card.id, at) }, event);
}
export function pulling(root: HTMLElement, o: { time: () => Timeline; stage: HTMLElement }) {
  return ({ name, face: picture, drop }: Pulled, event: PointerEvent): void => {
    const say = h('b', {}, name);
    const ghost = h('div', { class: 'eb-ghost', 'aria-hidden': 'true' }, picture, say);
    root.append(ghost);
    root.classList.add('eb-pulling');
    let at: number | null = null;
    let overStage = false;
    const move = (e: PointerEvent) => {
      vars(ghost, { translate: `${e.clientX + 12}px ${e.clientY + 10}px` });
      at = o.time().timeAt(e.clientX, e.clientY);
      overStage = at === null && o.stage.contains(document.elementFromPoint(e.clientX, e.clientY));
      o.time().mark(at);
      say.textContent = at === null ? name : `${(at / 1000).toFixed(2)} s`;
      ghost.classList.toggle('eb-lands', at !== null || overStage);
    };
    const stop = () => {
      ghost.remove();
      root.classList.remove('eb-pulling');
      o.time().mark(null);
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', stop);
      removeEventListener('keydown', key, true);
    };
    const up = () => {
      stop();
      if (at !== null) drop(at);
      else if (overStage) drop();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      stop();
    };
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', stop);
    addEventListener('keydown', key, true);
    move(event);
  };
}
