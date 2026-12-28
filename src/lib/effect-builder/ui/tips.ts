// One small box that says what a sign means, for the pointer and for the keyboard. Screen readers have the same words as the label.
import { h, vars } from './dom.ts';

export function tips(root: HTMLElement): void {
  const box = h('div', { class: 'eb-tip', role: 'presentation', hidden: true });
  root.append(box);
  let over: Element | null = null;
  let wait = 0;
  let byPointer = false;
  /** shown for the focus: it goes along when that scrolls into view */
  let again: (() => void) | null = null;
  const show = (target: Element, text = target.getAttribute('data-tip')) => {
    if (!text) return;
    // a dialog is above everything else on the page, so the box goes into it
    (target.closest('dialog') ?? root).append(box);
    box.textContent = text;
    box.hidden = false;
    const at = target.getBoundingClientRect(), size = box.getBoundingClientRect();
    // beside a menu, or it would lie over the next line
    const menu = target.closest('.eb-menu')?.getBoundingClientRect();
    if (menu) {
      const right = menu.right + 6;
      return vars(box, { left: `${Math.round(right + size.width <= innerWidth - 6 ? right : Math.max(6, menu.left - size.width - 6))}px`, top: `${Math.round(at.top + (at.height - size.height) / 2)}px` });
    }
    const below = at.bottom + 8 + size.height < innerHeight;
    vars(box, {
      left: `${Math.round(Math.max(6, Math.min(innerWidth - size.width - 6, at.left + at.width / 2 - size.width / 2)))}px`,
      top: `${Math.round(below ? at.bottom + 8 : at.top - size.height - 8)}px`,
    });
  };
  const hide = () => {
    clearTimeout(wait);
    over = again = null;
    box.hidden = true;
  };
  const seek = (target: EventTarget | null) => (target instanceof Element ? target.closest('[data-tip]') : null);
  root.addEventListener('pointerover', (e) => {
    // nothing while something is pulled
    if (e.pointerType === 'touch' || e.buttons) return;
    const target = seek(e.target);
    if (target === over) return;
    const quick = !box.hidden;
    hide();
    over = target;
    if (target) wait = window.setTimeout(() => target.isConnected && show(target), quick ? 0 : 350);
  });
  root.addEventListener('pointerleave', hide);
  root.addEventListener('pointerdown', () => ((byPointer = true), hide()), true);
  root.addEventListener('keydown', () => (byPointer = false), true);
  root.addEventListener('scroll', () => (again ? again() : hide()), true);
  root.addEventListener('focusin', (e) => {
    const target = e.target as Element, own = seek(target);
    if (byPointer || !target.matches(':focus-visible')) return;
    // the words for a slider or a field stand at its name
    const text = own ? undefined : (target.closest('.eb-knob, .eb-named')?.querySelector('[data-tip]')?.getAttribute('data-tip') ?? null);
    again = () => show(own ?? target, text);
    again();
  });
  root.addEventListener('focusout', hide);
  root.addEventListener('keydown', (e) => e.key === 'Escape' && hide());
}
