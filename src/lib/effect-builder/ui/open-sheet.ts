// Bringing something in: a project file, a block file of a mod, a link, or a line of text from somebody's code.
import type { Project } from '../types.ts';
import type { Problem } from '../model/block.ts';
import { readBlockFile } from '../model/blockfile.ts';
import { addStep, newProject } from '../model/project.ts';
import { fromFile, fromLink, MAX_PACKED, MAX_PROJECT } from '../model/share.ts';
import { fromText } from '../model/words.ts';
import { fill, h, icon } from './dom.ts';
import { spanOf } from './light.ts';
import { sheet, type Sheet } from './sheet.ts';
import type { Studio } from './state.ts';

interface Got {
  project: Project | null;
  problems: Problem[];
}
/** Whatever it is, by looking at it. */
export function readAnything(studio: Studio, text: string, name = ''): Got {
  const { library } = studio;
  const trimmed = text.trim();
  if (!trimmed) return { project: null, problems: [{ level: 'error', message: 'There is nothing in it.' }] };
  if (/^\S*#p=|^p=/.test(trimmed)) return fromLink(library, trimmed);
  if (/^[{[/]/.test(trimmed) && !/^\/fx\b/i.test(trimmed)) {
    if (/"format"\s*:/.test(trimmed) && /"steps"\s*:/.test(trimmed)) return fromFile(library, trimmed);
    const start = newProject(name.replace(/\.[^.]*$/, '') || 'my-effect');
    const { project, names, problems } = readBlockFile(library, start, trimmed);
    // its effects come one after the other, so that all of them can be seen
    let whole = project;
    let at = 0;
    for (const use of names) {
      const { project: next, id } = addStep(whole, use, { at: Math.round(at * 1000) });
      const { ends } = spanOf(library, (whole = next), next.steps.find((s) => s.id === id)!);
      at = ends === Infinity ? at + 2 : ends;
    }
    return { project: names.length ? whole : null, problems };
  }
  const { project, problems } = fromText(library, trimmed);
  return { project: project.steps.length ? project : null, problems };
}

/** A project with pictures of its own is a zip. */
const isZip = (bytes: Uint8Array): boolean => bytes[0] === 0x50 && bytes[1] === 0x4b;

export function openSheet(root: HTMLElement, studio: Studio): Sheet & { take(file: File): Promise<void> } {
  const said = h('div', { class: 'eb-said', role: 'status' });
  const file = h('input', { type: 'file', accept: '.json,.jsonc,.zip,application/json,application/zip', class: 'eb-off-screen', on: { change: () => { const f = file.files?.[0]; if (f) void take(f); file.value = ''; } } });
  const drop = h('label', { class: 'eb-drop' }, icon('folder'), h('b', {}, 'Choose a file, or drop it here'), h('span', {}, 'A project from this page, or a block file of a mod'), file);
  const text = h('textarea', { rows: 3, spellcheck: 'false', placeholder: `hit-star tint=frost; hit-spark at=150`, 'aria-label': 'A line of text, lines of C# or a link' });
  const body = h('div', { class: 'eb-open-in' }, drop, h('div', { class: 'eb-paste' }, h('h3', {}, 'Or paste something'), h('p', { class: 'eb-hint' }, 'A line of effects, the Fx lines of somebody’s code, or a link to a project.'), text, h('button', { type: 'button', class: 'eb-btn eb-light', on: { click: () => finish(readAnything(studio, text.value)) } }, 'Open it')), said);
  const it = sheet(root, 'Open', 'eb-opening', body);

  function finish({ project, problems }: Got): void {
    const seen = [...new Set(problems.map((p) => p.message))];
    fill(said, project && seen.length ? h('p', { class: 'eb-ok' }, icon('check'), 'It is open. Good to know:') : null, seen.slice(0, 12).map((m) => h('p', {}, icon('warn'), h('span', {}, m))), seen.length > 12 ? h('p', { class: 'eb-hint' }, `And ${seen.length - 12} more.`) : null);
    if (!project) return void (seen.length || fill(said, h('p', {}, icon('warn'), 'There is no effect in it.')));
    studio.replace(project);
    text.value = '';
    if (!seen.length) {
      it.close();
      studio.note({ text: `${project.name} is open.`, action: { label: 'Undo', run: () => studio.undo() } });
    }
  }
  async function take(f: File): Promise<void> {
    it.open();
    try {
      const big: Got = { project: null, problems: [{ level: 'error', message: 'This file is too big to be a project or a block file.' }] };
      if (f.size > MAX_PACKED) return finish(big);
      const bytes = new Uint8Array(await f.arrayBuffer());
      if (isZip(bytes)) finish(fromFile(studio.library, bytes));
      else finish(f.size > MAX_PROJECT ? big : readAnything(studio, new TextDecoder().decode(bytes), f.name));
    } catch {
      finish({ project: null, problems: [{ level: 'error', message: 'The browser could not read this file.' }] });
    }
  }
  for (const type of ['dragover', 'drop'] as const)
    it.node.addEventListener(type, (e) => {
      if (!e.dataTransfer?.types.includes('Files')) return;
      e.preventDefault();
      const f = type === 'drop' ? e.dataTransfer.files[0] : null;
      if (f) void take(f);
    });
  return { ...it, take, open: () => (fill(said), it.open()) };
}
