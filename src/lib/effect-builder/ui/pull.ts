// Pulling an effect from the shelf onto the time line: a small picture goes with the pointer, and a line says when it would begin.
import { h, vars } from './dom.ts';
import type { Card } from './cards.ts';
import type { Timeline } from './timeline.ts';

export function puller(root: HTMLElement, o: { time: () => Timeline; stage: HTMLElement; drop(name: string, at?: number): void }) {
  return (card: Card, event: PointerEvent, node: HTMLElement): void => {
    const picture = node.querySelector('.eb-pic')!.firstElementChild!.cloneNode(true) as HTMLElement;
    const say = h('b', {}, card.name);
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
      say.textContent = at === null ? card.name : `${(at / 1000).toFixed(2)} s`;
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
      if (at !== null) o.drop(card.id, at);
      else if (overStage) o.drop(card.id);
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
