// Bringing something in: a project file, a block file of a mod, a link, or a line of text from somebody's code.
import type { Project } from '../types.ts';
import type { Problem } from '../model/block.ts';
import { readBlockFile } from '../model/blockfile.ts';
import type { Load } from '../model/export-own.ts';
import { fromLibraryFile, fromZipFile, oneAfterAnother, stem } from '../model/opening.ts';
import { newProject } from '../model/project.ts';
import { fromFile, fromLink, MAX_PACKED, MAX_PROJECT, MAX_TEXT } from '../model/share.ts';
import { fromText } from '../model/words.ts';
import { fill, h, icon } from './dom.ts';
import { sheet, type Sheet } from './sheet.ts';
import type { Studio } from './state.ts';

interface Got {
  project: Project | null;
  problems: Problem[];
}
/** Whatever it is, by looking at it. */
export async function readAnything({ library }: Studio, text: string, load: Load, name = ''): Promise<Got> {
  const trimmed = text.trim();
  if (!trimmed) return { project: null, problems: [{ level: 'error', message: 'There is nothing in it.' }] };
  if (/^\S*#p=|^p=/.test(trimmed)) return fromLink(library, trimmed);
  if (/^[{[/]/.test(trimmed) && !/^\/fx\b/i.test(trimmed)) {
    if (/"format"\s*:/.test(trimmed) && /"steps"\s*:/.test(trimmed)) return fromFile(library, trimmed);
    if (/"glimmerfx"\s*:/.test(trimmed) && trimmed.length <= MAX_PROJECT) return fromLibraryFile(library, trimmed, name, load);
    const { project, names, problems } = readBlockFile(library, newProject(stem(name) || 'my-effect'), trimmed);
    // its effects come one after the other, so that all of them can be seen
    return { project: names.length ? oneAfterAnother(project, names) : null, problems };
  }
  const { project, problems } = fromText(library, trimmed);
  return { project: project.steps.length ? project : null, problems };
}

/** A project with pictures of its own is a zip, and so are the exports and a .kiln. */
const isZip = (bytes: Uint8Array): boolean => bytes[0] === 0x50 && bytes[1] === 0x4b;

export function openSheet(root: HTMLElement, studio: Studio, load: Load): Sheet & { take(file: File): Promise<void> } {
  const said = h('div', { class: 'eb-said', role: 'status' });
  const file = h('input', { type: 'file', accept: '.json,.jsonc,.zip,.kiln,application/json,application/zip', class: 'eb-off-screen', on: { change: () => { const f = file.files?.[0]; if (f) void take(f); file.value = ''; } } });
  const drop = h('label', { class: 'eb-drop' }, icon('folder'), h('b', {}, 'Choose a file, or drop it here'), h('span', {}, 'A project, a zip from Export, a mod as a .kiln, or a block file'), file);
  const text = h('textarea', { rows: 3, spellcheck: 'false', placeholder: `hit-star tint=frost; hit-spark at=150`, 'aria-label': 'A line of text, lines of C# or a link' });
  const body = h('div', { class: 'eb-open-in' }, drop, h('div', { class: 'eb-paste' }, h('h3', {}, 'Or paste something'), h('p', { class: 'eb-hint' }, 'A line of effects, the Fx lines of somebody’s code, or a link to a project.'), text, h('button', { type: 'button', class: 'eb-btn eb-light', on: { click: async () => finish(await readAnything(studio, text.value, load)) } }, 'Open it')), said);
  const it = sheet(root, 'Open', 'eb-opening', body);

  function finish({ project, problems }: Got): void {
    const seen = [...new Set(problems.map((p) => p.message))], good = new Set(problems.filter((p) => p.level === 'note').map((p) => p.message));
    fill(said, project && seen.length ? h('p', { class: 'eb-ok' }, icon('check'), 'It is open. Good to know:') : null, seen.slice(0, 12).map((m) => h('p', {}, icon(good.has(m) ? 'check' : 'warn'), h('span', {}, m))), seen.length > 12 ? h('p', { class: 'eb-hint' }, `And ${seen.length - 12} more.`) : null);
    if (!project) return void (seen.length || fill(said, h('p', {}, icon('warn'), 'There is no effect in it.')));
    studio.replace(project);
    text.value = '';
    if (!seen.length) {
      it.close();
      studio.note({ text: `${project.name} is open.`, action: studio.back() });
    }
  }
  async function take(f: File): Promise<void> {
    it.open();
    try {
      const big: Got = { project: null, problems: [{ level: 'error', message: 'This file is too big to be a project or a block file.' }] };
      if (f.size > MAX_PACKED) return finish(big);
      const bytes = new Uint8Array(await f.arrayBuffer());
      if (isZip(bytes)) finish(await fromZipFile(studio.library, bytes, load));
      else finish(f.size > MAX_TEXT ? big : await readAnything(studio, new TextDecoder().decode(bytes), load, f.name));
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
