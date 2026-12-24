// The page put together: shelf, stage with its time line, knobs, the bar above and the two sheets.
import type { Library, Stage } from '../types.ts';
import { thumbnails } from '../engine/small.ts';
import { newProject } from '../model/project.ts';
import { fromLink, toFile, toLink } from '../model/share.ts';
import { slugOf } from '../model/names.ts';
import { bar } from './bar.ts';
import { FIRST } from './choices.ts';
import { h, icon, pressed } from './dom.ts';
import { exportSheet, linkOf } from './export-sheet.ts';
import type { IconName } from './icons.ts';
import { canKeep, keepProject, keptProject } from './keep.ts';
import { keys } from './keys.ts';
import { knobs } from './knobs.ts';
import { onStage } from './on-stage.ts';
import { onWay } from './on-way.ts';
import { openSheet } from './open-sheet.ts';
import { pictures } from './pictures.ts';
import { player } from './player.ts';
import { puller } from './pull.ts';
import { quietStage } from './quiet-stage.ts';
import { copyText, download } from './sheet.ts';
import { shelf } from './shelf.ts';
import { stageView } from './stage-view.ts';
import { firstProject, Studio, type Data } from './state.ts';
import { timeline, type Timeline } from './timeline.ts';
import { tips } from './tips.ts';
import { transport, type Transport } from './transport.ts';

type Pane = 'shelf' | 'time' | 'knobs';
export interface Place {
  /** where the library's files are */
  assets: string;
  /** a page that says how a mod plays an effect */
  guide: string | null;
  /** where the library's source is, as long as the library is not released */
  source: string | null;
  /** where people get the library */
  page: string | null;
}

/** The library's files for a zip, exactly as the library has them. */
const originals = (library: Library, assets: string) => async (path: string): Promise<Uint8Array> => {
  const file = library.files[path];
  if (!file) throw new Error(`${path} is not in the library`);
  const answer = await fetch(`${assets}/${file.original}`);
  if (!answer.ok) throw new Error(`${path}: ${answer.status}`);
  const bytes = new Uint8Array(await answer.arrayBuffer());
  return path.endsWith('.png') ? (await import('../engine/original.ts')).pngOf(bytes) : bytes;
};

export async function app(root: HTMLElement, data: Data, place: Place): Promise<void> {
  const { library } = data;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mine = keptProject(library);
  const studio = new Studio(data, mine ?? firstProject(library));
  const small = pictures(library, data.pictures, place.assets, thumbnails(library, { assets: place.assets }));

  // ---- the parts ------------------------------------------------------------------------------------------------------------
  let isLarge = false, scrolled = 0;
  const large = (on: boolean) => {
    isLarge = on;
    if (on) scrolled = scrollY;
    root.classList.toggle('eb-large', on);
    view.large(on);
    if (on) view.canvas.focus({ preventScroll: true });
    // without the tool in it the page was shorter, and may have moved
    else scrollTo({ top: scrolled, behavior: 'instant' });
  };
  // what one sees on the time line, for those who hear the page
  const spoken = h('p', { class: 'eb-off-screen', role: 'status' });
  const add = (name: string, at?: number) => {
    const from = studio.add(name, at);
    play.introduce(from);
    spoken.textContent = `${name} added, starts at ${from / 1000} seconds`;
  };
  const view = stageView(studio, { add, large });
  let line: Timeline, under: Transport;
  const play = player(studio, { view, bar: () => under, time: () => line, still });
  under = transport(studio, { toggle: () => play.toggle(), zoom: (times) => line.zoom(times), back: () => studio.close() });
  line = timeline(studio, small, { seek: (seconds) => play.seek(seconds), length: () => play.length, zoomed: (times) => under.zoomed(times) });
  const holds = onStage(studio, view), ways = onWay(studio, view, { seek: (seconds) => play.seek(seconds) });
  const takeHold = (stage: Stage) => (holds(stage), ways(stage));
  const goods = shelf(studio, small, { tab: mine ? 'all' : FIRST.shelf, add, pull: puller(root, { time: () => line, stage: view.node, drop: add }) });
  const right = knobs(studio, small, { shelf: (tab) => (goods.part(tab), turnTo('shelf')), unfolded: () => turnTo('time') });
  const middle = h('div', { class: 'eb-middle' }, view.node, under.node, line.node);

  // on a small screen only one of the three is there at a time
  const paneButton = (id: Pane, sign: IconName, word: string) => h('button', { type: 'button', 'data-pane': id, on: { click: () => turnTo(id) } }, icon(sign), h('span', {}, word));
  const panes = h('nav', { class: 'eb-panes', 'aria-label': 'Parts of the builder' }, paneButton('shelf', 'all', 'Effects'), paneButton('time', 'time', 'Time line'), paneButton('knobs', 'knobs', 'Settings'));
  const turnTo = (pane: Pane) => {
    root.dataset.pane = pane;
    for (const b of panes.querySelectorAll('button')) pressed(b, b.dataset.pane === pane);
    line.resize();
  };

  // ---- in and out -----------------------------------------------------------------------------------------------------------
  const out = exportSheet(root, studio, { stage: () => play.stage, load: originals(library, place.assets), guide: place.guide, source: place.source, page: place.page });
  const open = openSheet(root, studio);
  const share = async () => {
    const code = toLink(studio.project);
    if (!code) return studio.note({ kind: 'warn', text: 'This project is too large for a link. Send it as a file.', action: { label: 'Download the file', run: () => download(`${slugOf(studio.project.name)}.effect.json`, toFile(studio.project), 'application/json') } });
    const link = linkOf(code);
    if (await copyText(link)) studio.note({ text: 'The link is copied. The whole project is in it, nothing is stored on a server.' });
    else out.open('project');
  };
  const fresh = () => {
    studio.replace(newProject());
    studio.note({ text: 'A new project.', action: { label: 'Undo', run: () => studio.undo() } });
  };
  const top = bar(root.querySelector<HTMLElement>('.eb-bar')!, studio, { fresh, open: open.open, share: () => void share(), out: () => out.open() });

  root.querySelector('.eb-first')?.remove();
  root.append(goods.node, middle, right, panes, spoken);
  tips(root);
  turnTo('shelf');
  keys(root, studio, play, { on: () => isLarge, set: large });

  // ---- what stays -----------------------------------------------------------------------------------------------------------
  let later = 0, told = false, lost = false;
  const kept = (yes: boolean) => {
    top.kept(yes);
    lost = !yes;
    if (yes || told) return;
    told = true;
    studio.note({ kind: 'warn', text: 'This browser does not keep your project. Take the file with you before you leave.', action: { label: 'Show me', run: () => out.open('project') } });
  };
  const keep = () => {
    clearTimeout(later);
    if (later) kept(keepProject(studio.project));
    later = 0;
  };
  studio.on('project', () => {
    clearTimeout(later);
    later = window.setTimeout(keep, 300);
  });
  if (!canKeep()) kept(false);
  addEventListener('pagehide', keep);
  // the browser asks whether one really wants to go
  addEventListener('beforeunload', (e) => {
    keep();
    if (lost && studio.canUndo) e.preventDefault();
  });
  document.addEventListener('visibilitychange', () => document.hidden && keep());

  /** A project that came with the address takes the place of the one that is here, and one step back brings that one again. */
  const fromAddress = () => {
    if (!location.hash.startsWith('#p=')) return;
    const { project, problems } = fromLink(library, location.hash);
    history.replaceState(history.state, '', location.pathname + location.search);
    if (!project) return studio.note({ kind: 'warn', text: problems[0]?.message ?? 'This link has no project in it.' });
    studio.replace(project);
    studio.note({ text: `${project.name} came with the link.`, action: mine ? { label: 'Back to mine', run: () => studio.undo() } : undefined });
  };
  fromAddress();
  addEventListener('hashchange', fromAddress);

  // files can be dropped everywhere
  let over = 0;
  root.addEventListener('dragover', (e) => {
    if (!e.dataTransfer?.types.includes('Files')) return;
    e.preventDefault();
    root.classList.add('eb-file-over');
    clearTimeout(over);
    over = window.setTimeout(() => root.classList.remove('eb-file-over'), 200);
  });
  root.addEventListener('drop', (e) => {
    const file = e.dataTransfer?.files[0];
    if (!file) return;
    e.preventDefault();
    root.classList.remove('eb-file-over');
    void open.take(file);
  });

  // ---- the stage comes last: it is the largest part to load -------------------------------------------------------------------
  const without = (title: string, text: string) => {
    play.bind(quietStage(library, still), false);
    root.classList.add('eb-told');
    view.hold({ kind: 'broken', title, text });
  };
  if (!document.createElement('canvas').getContext('webgl2')) {
    without('No 3D in this browser', 'The stage needs WebGL 2. Update the browser, or turn on graphics acceleration in its settings. Everything else works: read what the effects do, put them together and export them.');
    return;
  }
  view.hold({ kind: 'loading' });
  try {
    const engine = await import('../engine/index.ts');
    const stage = await engine.createStage(view.canvas, library, { assets: place.assets, reducedMotion: still });
    stage.pause();
    play.bind(stage, true);
    takeHold(stage);
  } catch (error) {
    console.error(error);
    without('The stage did not start', 'Load the page again. If it stays like this, update the browser. Everything else on this page works.');
  }
}
