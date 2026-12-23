// Starts the Effect Builder in an element of a page. The page says where the library's files are ("data-assets") and, if it has one, where
// to read how a mod plays an effect ("data-guide"). While the library has no release, the page also says where its source is
// ("data-library-source"), and the export tells people so. Everything else is in here.
import type { Library, Motion, Picture } from '../types.ts';
import { app } from './app.ts';
import { fill, h, icon } from './dom.ts';
import type { Data, Switch } from './state.ts';

async function load(assets: string): Promise<Data> {
  const [answer, motions, pictures, switches] = await Promise.all([fetch(`${assets}/library.json`), import('../data/motions.json'), import('../data/pictures.json'), import('../data/switches.json')]);
  if (!answer.ok) throw new Error(`library.json: ${answer.status}`);
  return { library: (await answer.json()) as Library, motions: motions.default as unknown as Motion[], pictures: pictures.default as unknown as Picture[], switches: switches.default as unknown as Switch[] };
}

export async function start(root: HTMLElement): Promise<void> {
  const assets = (root.dataset.assets ?? '').replace(/\/$/, ''), guide = root.dataset.guide || null, source = root.dataset.librarySource || null;
  const first = root.querySelector<HTMLElement>('.eb-first') ?? h('div', { class: 'eb-first' });
  if (!first.isConnected) root.append(first);
  let data: Data;
  try {
    data = await load(assets);
  } catch (error) {
    console.error(error);
    const again = h('button', { type: 'button', class: 'eb-btn eb-light', on: { click: () => (fill(first, h('p', { role: 'status' }, 'Loading the effects')), void start(root)) } }, 'Try again');
    fill(first, h('div', { class: 'eb-card-say', role: 'alert' }, icon('warn'), h('h2', {}, 'The effects did not load'), h('p', {}, 'Look at your connection and try again.'), again));
    return;
  }
  const bar = root.querySelector('.eb-bar')?.cloneNode(true);
  try {
    await app(root, data, { assets, guide, source });
  } catch (error) {
    console.error(error);
    const again = h('button', { type: 'button', class: 'eb-btn eb-light', on: { click: () => location.reload() } }, 'Load the page again');
    fill(first, h('div', { class: 'eb-card-say', role: 'alert' }, icon('warn'), h('h2', {}, 'The Effect Builder did not start'), h('p', {}, 'Load the page again. If it stays like this, update the browser.'), again));
    root.replaceChildren(...(bar ? [bar] : []), first);
  }
}
