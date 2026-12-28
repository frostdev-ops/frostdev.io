// Keys that work everywhere on the page, as long as nobody writes in a field and no sheet is open.
import type { CopiedEffect } from './copied.ts';
import { typing } from './dom.ts';
import type { Player } from './player.ts';
import { copyPart, removePart } from './rows.ts';
import type { Studio } from './state.ts';

/** Where 1, 3, 7 and 0 look from: degrees round and up. */
const SIDES: Record<string, readonly [number, number]> = { 1: [180, 8], 3: [-90, 6], 7: [0, 89], 0: [12, 14] };

/** Looks at the stage from where the key with this number does. */
export function lookFrom({ stage }: Player, key: string): void {
  const [yaw, pitch] = SIDES[key];
  stage?.from({ ...stage.view(), yaw, pitch });
}
/** Whether a key that was pressed here is meant for the tool. */
export function forTool(root: HTMLElement, target: Element | null): boolean {
  const page = target === document.body || target === null || target.id === 'main';
  if (!(page || root.contains(target)) || document.querySelector('dialog[open]') || typing(target)) return false;
  // somebody who reads what stands under the tool scrolls with these keys
  return !page || root.getBoundingClientRect().bottom >= innerHeight / 3;
}

export function keys(root: HTMLElement, studio: Studio, player: Player, o: {
  large: { on(): boolean; set(on: boolean): void };
  /** what one does with an effect on the stage. true: the key was meant for that */
  hand(e: KeyboardEvent): boolean;
  /** closes a small window over the stage. true: one was open */
  close(): boolean;
  copied: CopiedEffect;
}): void {
  const { large } = o;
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
    if (e.defaultPrevented || e.isComposing || !forTool(root, target)) return;
    const press = target?.closest('button, a, summary, input, select');
    const done = () => e.preventDefault();
    const { keying, acting } = studio;
    if (o.hand(e)) {
      if (e.key === ' ') swallow = true;
      return done();
    }
    if (e.ctrlKey || e.metaKey) {
      const key = e.key.toLowerCase();
      // not kept from the browser: its own copy goes on, and app.ts writes on the clipboard that these are keys
      if (key === 'c' && !e.altKey && getSelection()?.isCollapsed !== false && (keying.copy() || acting.copy() || o.copied.copy())) return;
      if (e.altKey) return;
      if (key === 'd' && !studio.preview) {
        // whatever is picked, once more
        if (keying.picks.length) keying.double();
        else if (acting.pick) acting.paste(true);
        else if (studio.opened) copyPart(studio);
        else studio.copy();
        return done();
      }
      if (key !== 'z' && key !== 'y') return;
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
      if (o.close()) return done();
      if (acting.open) studio.openList(null);
      else if (studio.preview) studio.endPreview();
      else if (keying.picks.length) keying.clear();
      else if (acting.pick) acting.drop();
      else if (keying.recording) keying.record(false);
      else if (large.on()) large.set(false);
      else if (studio.opened) studio.close();
      else return;
      return done();
    }
    const plain = e.key.toLowerCase();
    if (plain === 'k' && !studio.preview) {
      keying.record(!keying.recording);
      return done();
    }
    if (plain === 'f' || plain === 'a') {
      player.stage?.frame(plain === 'f' ? (studio.step?.id ?? undefined) : undefined);
      return done();
    }
    if (Object.hasOwn(SIDES, e.key) && player.stage) {
      lookFrom(player, e.key);
      return done();
    }
    const field = target?.matches('input, select');
    if ((e.key === 'Delete' || e.key === 'Backspace') && !studio.preview && !field && (keying.removePicked() || acting.remove())) return done();
    if (field || target?.matches('[role=slider], canvas')) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') player.by((e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 0.5 : 0.05));
    else if (e.key === 'Home') player.seek(0);
    else if (e.key === 'End') player.seek(player.length);
    else if (e.key === 'Delete' && !studio.preview) studio.opened ? removePart(studio) : studio.remove();
    else return;
    done();
  });
}
