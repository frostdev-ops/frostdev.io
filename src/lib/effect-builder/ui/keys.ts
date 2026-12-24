// Keys that work everywhere on the page, as long as nobody writes in a field and no sheet is open.
import { typing } from './dom.ts';
import type { Player } from './player.ts';
import { removePart } from './rows.ts';
import type { Studio } from './state.ts';

export function keys(root: HTMLElement, studio: Studio, player: Player, large: { on(): boolean; set(on: boolean): void }): void {
  // a button that was pressed with the mouse keeps the focus; Space is meant for the stage then, not for that button again
  let pointer = false;
  root.addEventListener('pointerdown', () => (pointer = true), true);
  let swallow = false;
  document.addEventListener('keyup', (e) => {
    if (e.key === ' ' && swallow) e.preventDefault();
    swallow = false;
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') pointer = false;
    const target = e.target as Element | null;
    const here = target === document.body || target === null || root.contains(target) || target.id === 'main';
    if (!here || e.defaultPrevented || e.isComposing || document.querySelector('dialog[open]') || typing(target)) return;
    // somebody who reads what stands under the tool scrolls with these keys
    if ((target === document.body || target === null || target.id === 'main') && root.getBoundingClientRect().bottom < innerHeight / 3) return;
    const press = target?.closest('button, a, summary, input, select');
    const done = () => e.preventDefault();
    const { keying } = studio;
    if (e.ctrlKey || e.metaKey) {
      const key = e.key.toLowerCase();
      // not kept from the browser: its own copy goes on, and app.ts writes on the clipboard that these are keys
      if (key === 'c' && !e.altKey && getSelection()?.isCollapsed !== false && keying.copy()) return;
      if (e.altKey || (key !== 'z' && key !== 'y')) return;
      if (key === 'y' || e.shiftKey) studio.redo();
      else studio.undo();
      return done();
    }
    if (e.altKey) return;
    if (e.key === ' ') {
      if (press && !pointer) return;
      swallow = true;
      player.toggle();
      return done();
    }
    if (e.key === 'Escape') {
      if (studio.preview) studio.endPreview();
      else if (keying.picks.length) keying.clear();
      else if (keying.recording) keying.record(false);
      else if (large.on()) large.set(false);
      else if (studio.opened) studio.close();
      else return;
      return done();
    }
    if ((e.key === 'r' || e.key === 'R') && !studio.preview) {
      keying.record(!keying.recording);
      return done();
    }
    if ((e.key === 'Delete' || e.key === 'Backspace') && !studio.preview && keying.removePicked()) return done();
    if (target?.matches('input, select, [role=slider], canvas')) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') player.by((e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 0.5 : 0.05));
    else if (e.key === 'Home') player.seek(0);
    else if (e.key === 'End') player.seek(player.length);
    else if (e.key === 'Delete' && !studio.preview) studio.opened ? removePart(studio) : studio.remove();
    else return;
    done();
  });
}
