// What the panels on the right share.
import type { LibraryEffect } from '../types.ts';
import { renameEffect } from '../model/project.ts';
import type { Control } from './controls/slider.ts';
import { h } from './dom.ts';
import type { Studio } from './state.ts';

/** A panel: its elements, and how it takes new values without losing the focus. */
export interface Panel {
  nodes: (Node | null)[];
  refresh(): void;
}
export type Binder = ReturnType<typeof binder>;
/** Collects controls with where their values come from. */
export function binder() {
  const all: (() => void)[] = [];
  return {
    bind<T>(control: Control<T>, value: () => T): HTMLElement {
      all.push(() => control.set(value()));
      return control.node;
    },
    also: (work: () => void) => void all.push(work),
    refresh: () => all.forEach((x) => x()),
  };
}

export interface Limits {
  good: readonly [number, number] | null;
  only?: readonly number[];
  why?: string;
}
const USUAL = [0.5, 2] as const;
/** What the library says about one word of an effect. */
export function limitsOf(info: LibraryEffect | undefined, word: 'size' | 'speed' | 'brightness' | 'count' | 'tint'): Limits {
  const said = info?.adjust[word] as undefined | string | [number, number] | { only?: number[]; no?: string };
  if (Array.isArray(said)) return { good: said };
  if (typeof said === 'object' && said.only) return { good: null, only: said.only };
  if (typeof said === 'object' && said.no) return { good: USUAL, why: `Not all of it follows: ${said.no}.` };
  return { good: USUAL };
}

/** The name of an effect of one's own, to be changed on the spot. */
export function ownName(studio: Studio, name: string): HTMLElement {
  const input = h('input', { type: 'text', value: name, class: 'eb-own-name', 'aria-label': 'Name of your effect', maxlength: 48, spellcheck: 'false', autocomplete: 'off' });
  input.addEventListener('change', () => {
    const { project, name: next } = renameEffect(studio.project, studio.library, name, input.value);
    if (next === name) input.value = name;
    studio.change(project);
  });
  input.addEventListener('keydown', (e) => e.key === 'Enter' && input.blur());
  return h('h2', {}, input);
}
