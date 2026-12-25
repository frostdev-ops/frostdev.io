// Starts the Effect Builder in an element of a page. The page says where the library's files are ("data-assets") and, if it has one, where
// to read how a mod plays an effect ("data-guide") and where people get the library ("data-library-page"). While the library has no
// release, the page says where its source is instead ("data-library-source"), and the export tells people so. "data-desktop": the page of the
// program for the desktop. Everything else is in here.
import type { Library, Motion, Picture } from '../types.ts';
import { app } from './app.ts';
import { fill, h, icon } from './dom.ts';
import type { Data, Switch } from './state.ts';

async function load(assets: string): Promise<Data> {
  const [answer, motions, pictures, switches] = await Promise.all([fetch(`${assets}/library.json`), import('../data/motions.json'), import('../data/pictures.json'), import('../data/switches.json')]);
  if (!answer.ok) throw new Error(`library.json: ${answer.status}`);
  return { library: (await answer.json()) as Library, motions: motions.default as unknown as Motion[], pictures: pictures.default as unknown as Picture[], switches: switches.default as unknown as Switch[] };
}

/** Words in place of the tool. The button loads the whole page: only that brings another address of the files, when the site has changed them. */
const say = (first: HTMLElement, title: string, text: string, button: string) =>
  fill(first, h('div', { class: 'eb-card-say', role: 'alert' }, icon('warn'), h('h2', {}, title), h('p', {}, text), h('button', { type: 'button', class: 'eb-btn eb-light', on: { click: () => location.reload() } }, button)));

export async function start(root: HTMLElement): Promise<void> {
  const assets = (root.dataset.assets ?? '').replace(/\/$/, ''), guide = root.dataset.guide || null, source = root.dataset.librarySource || null, page = root.dataset.libraryPage || null, desktop = root.dataset.desktop || null;
  const first = root.querySelector<HTMLElement>('.eb-first') ?? h('div', { class: 'eb-first' });
  if (!first.isConnected) root.append(first);
  let data: Data;
  try {
    data = await load(assets);
  } catch (error) {
    console.error(error);
    say(first, 'The effects did not load', 'Look at your connection and try again.', 'Try again');
    return;
  }
  const bar = root.querySelector('.eb-bar')?.cloneNode(true);
  try {
    await app(root, data, { assets, guide, source, page, desktop });
  } catch (error) {
    console.error(error);
    say(first, 'The Effect Builder did not start', 'Load the page again. If it stays like this, update the browser.', 'Load the page again');
    delete root.dataset.pane;
    root.replaceChildren(...(bar ? [bar] : []), first);
  }
}
