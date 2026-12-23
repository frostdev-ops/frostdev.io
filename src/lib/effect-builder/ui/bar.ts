// The bar above everything: what the project is called, a step back and forward, and the ways in and out.
import { attributes, fill, h, icon, signButton } from './dom.ts';
import { renameProject } from '../model/project.ts';
import type { IconName } from './icons.ts';
import type { Studio } from './state.ts';

export interface Bar {
  /** whether the browser keeps the project */
  kept(yes: boolean): void;
}
export function bar(node: HTMLElement, studio: Studio, o: { fresh(): void; open(): void; share(): void; out(): void }): Bar {
  const name = h('input', { type: 'text', class: 'eb-project', maxlength: 64, spellcheck: 'false', autocomplete: 'off', 'aria-label': 'Name of the project' });
  const write = () => {
    name.value = studio.project.name;
    name.size = Math.max(4, name.value.length);
  };
  name.addEventListener('change', () => {
    studio.settle();
    studio.change(renameProject(studio.project, name.value));
    write();
  });
  name.addEventListener('input', () => (name.size = Math.max(4, name.value.length)));
  name.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') write();
    if (e.key === 'Enter' || e.key === 'Escape') name.blur();
  });
  const kept = h('span', { class: 'eb-kept', role: 'status' }, 'kept in this browser');
  const undo = signButton('undo', 'Undo', () => studio.undo(), { class: 'eb-btn eb-only', 'aria-keyshortcuts': 'Control+Z' });
  const redo = signButton('redo', 'Redo', () => studio.redo(), { class: 'eb-btn eb-only', 'aria-keyshortcuts': 'Control+Shift+Z' });
  const button = (sign: IconName, word: string, tip: string, click: () => void, main = false) =>
    h('button', { type: 'button', class: `eb-btn${main ? ' eb-main' : ''}`, 'aria-label': word, 'data-tip': tip, on: { click } }, icon(sign), h('span', {}, word));
  node.append(
    h('span', { class: 'eb-with' }, `made with ${studio.library.name}`),
    h('div', { class: 'eb-name' }, name, kept),
    h('div', { class: 'eb-bar-acts' }, undo, redo, h('i', { class: 'eb-gap', 'aria-hidden': 'true' }), button('file', 'New', 'Start with nothing. Undo brings this one back', o.fresh), button('folder', 'Open', 'Open a file, a link or a line of text', o.open), button('link', 'Share', 'Copy a link to this project', o.share), button('out', 'Export', 'Take it into your mod', o.out, true)),
  );
  const draw = () => {
    // first what can be used, then what cannot: a button that goes out of use hands the focus to the other one
    const both = [[undo, studio.canUndo, redo], [redo, studio.canRedo, undo]] as const;
    for (const [b, can] of both) if (can) attributes(b, { disabled: null });
    for (const [b, can, other] of both) {
      if (can) continue;
      if (document.activeElement === b) other.focus();
      attributes(b, { disabled: true });
    }
    if (document.activeElement !== name) write();
  };
  studio.on('project', draw);
  draw();
  return { kept: (yes) => void (kept.textContent === (yes ? 'kept in this browser' : 'not kept') || fill(kept, yes ? 'kept in this browser' : 'not kept')) };
}
