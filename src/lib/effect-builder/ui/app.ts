// The page put together: shelf, stage with its time line, knobs, the bar above and the two sheets.
import type { Library, Project, Stage } from '../types.ts';
import { thumbnails } from '../engine/small.ts';
import { fromLink, linkFor, projectFile, whyNoLink } from '../model/share.ts';
import { isUsualView, needsDesktop, stageOf, withStage } from '../model/staging.ts';
import { carry, newProject, pictureOf } from '../model/project.ts';
import { bar } from './bar.ts';
import { FIRST } from './choices.ts';
import { CopiedEffect } from './copied.ts';
import { desktopLine } from './desktop-line.ts';
import { h, icon, pressed, typing } from './dom.ts';
import { exportSheet, linkOf } from './export-sheet.ts';
import { gearSheet } from './gear.ts';
import { here } from './here.ts';
import type { IconName } from './icons.ts';
import { importSheet, picturesIn } from './import-sheet.ts';
import { inHand } from './in-hand.ts';
import { canKeep, isUrgent, keepProject, keptLater, keptProject, leaveProject, unread, withOldLook } from './keep.ts';
import { rowOf } from './keying.ts';
import { keys } from './keys.ts';
import { knobs } from './knobs.ts';
import { menus, type Menus } from './menus.ts';
import { moveList } from './move-list.ts';
import { onStage } from './on-stage.ts';
import { onWay } from './on-way.ts';
import { openSheet } from './open-sheet.ts';
import { ownSheet } from './own-sheet.ts';
import { pictures } from './pictures.ts';
import { player } from './player.ts';
import { puller, pulling } from './pull.ts';
import { quietStage } from './quiet-stage.ts';
import { bestMoment } from './scene.ts';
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
  /** the page of the program for the desktop */
  desktop: string | null;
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
  const mine = keptProject(library), begun = mine ?? firstProject(library);
  const studio = new Studio(data, unread ? begun : withOldLook(begun));
  const small = pictures(library, data.pictures, place.assets, thumbnails(library, { assets: place.assets }), (path) => pictureOf(studio.project, path));

  // ---- the parts ------------------------------------------------------------------------------------------------------------
  let isLarge = false, scrolled = 0;
  const large = (on: boolean) => {
    isLarge = on;
    if (on) scrolled = scrollY;
    root.classList.toggle('eb-large', on);
    // the page round it changes as well. A class and no :has(), which has the browser look through the whole page again with every row drawn.
    document.documentElement.classList.toggle('eb-over', on);
    view.large(on);
    if (on) view.canvas.focus({ preventScroll: true });
    // without the tool in it the page was shorter, and may have moved
    else scrollTo({ top: scrolled, behavior: 'instant' });
  };
  // what one sees on the time line, for those who hear the page
  const spoken = h('p', { class: 'eb-off-screen', role: 'status' });
  const add = (name: string, at?: number) => {
    const to = spot.take(name, at), from = studio.add(name, to.at, undefined, to.change);
    if (from === null) return;
    play.introduce(from);
    spoken.textContent = `${name} added, starts at ${from / 1000} seconds`;
  };
  /** An effect made from somebody's own picture: on the stage, open, with its keyframes there to be set. */
  const begin = (project: Project, name: string) => {
    // before the chest and not in it, where half of it would be hidden
    const on = project.steps.some((s) => s.on), to = spot.take(name, undefined, project);
    const from = studio.add(name, to.at, on ? carry(project, name) : project, on ? to.change : { ahead: 0.8, ...to.change }), step = studio.chosen!;
    if (from === null) return;
    studio.open(step);
    studio.keying.open(rowOf(step, 0));
    turnTo('time');
    play.introduce(from, bestMoment(library, studio.project, step));
    spoken.textContent = `${name} added, starts at ${from / 1000} seconds. Its keyframes are open.`;
    studio.note({ text: `${name} is on the stage. Pick a motion below to move it.`, action: studio.back() });
  };
  const bring = importSheet(root, studio, { begin, used: () => turnTo('knobs') });
  const about = ownSheet(root, studio, { begin, used: () => turnTo('knobs'), replace: (path) => bring.open([], path) });
  const view = stageView(studio, { add, large, desktop: place.desktop });
  let line: Timeline, under: Transport, more: Menus;
  const play = player(studio, { view, bar: () => under, time: () => line, still });
  under = transport(studio, { toggle: () => play.toggle(), zoom: (times) => line.zoom(times), back: () => studio.close() });
  line = timeline(studio, small, { seek: (seconds) => play.seek(seconds), by: (seconds) => play.by(seconds), length: () => play.length, zoomed: (times) => under.zoomed(times) });
  // the later one lies under the other: a point of a way is above the ring of its effect
  const ways = onWay(studio, view, { seek: (seconds) => play.seek(seconds) }), holds = onStage(studio, view);
  const hand = inHand(studio, view), spot = here(studio, view, () => line), copied = new CopiedEffect(studio);
  const takeHold = (stage: Stage) => (holds(stage), ways(stage), hand.bind(stage), spot.bind(stage));
  // what somebody can do, over the shelf while it is open
  let paneBefore: Pane = 'time';
  const drops = { time: () => line, stage: view.node, drop: add };
  const list = moveList(studio, {
    attempt: (end, actor) => play.attempt(end, actor),
    pull: pulling(root, drops),
    at: () => spot.moment,
    put(at) {
      if (at === null) return;
      spot.drop();
      play.introduce(at);
      spoken.textContent = `The movement starts at ${at / 1000} seconds`;
    },
    opened(on) {
      goods.node.classList.toggle('eb-shelf-moves', on);
      if (on) paneBefore = root.dataset.pane as Pane;
      turnTo(on ? 'shelf' : paneBefore);
    },
  });
  const goods = shelf(studio, small, { more: [desktopLine(place.desktop), list.node], tab: mine ? 'all' : FIRST.shelf, mine: { bring: () => bring.open(), about: about.open, menu: (name, button) => more.card(name, button) }, add, pull: puller(root, drops) });
  const right = knobs(studio, small, {
    shelf: (tab) => (goods.part(tab), turnTo('shelf')), unfolded: () => turnTo('time'),
    look: (id) => play.focus(id),
    tryIt: () => play.tryIt(),
    swing: () => {
      studio.trying = null;
      studio.swing = !studio.swing;
      studio.touched();
      if (!studio.swing) return;
      under.repeat();
      play.seek(0);
      if (!studio.clock.playing) play.toggle();
    },
  });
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
  const load = originals(library, place.assets);
  const out = exportSheet(root, studio, { save: () => saveProject(), stage: () => play.stage, load, guide: place.guide, source: place.source, page: place.page });
  const open = openSheet(root, studio, load);
  goods.node.querySelector('.eb-brings')!.prepend(gearSheet(root, studio, place, () => {
    turnTo('knobs');
    play.introduce(0, studio.chosen ? bestMoment(library, studio.project, studio.chosen) : undefined);
    right.scrollTop = 0;
    if (studio.chosen) play.focus(studio.chosen);
  }));
  /** The project as one sees it: with where one looks from, when somebody turned the camera. That is no step to take back. */
  const seen = (): Project => {
    const { stage } = play;
    return stage ? withStage(studio.project, { ...(stage.turned ? { camera: stage.view() } : {}), turn: stage.turn }) : studio.project;
  };
  const saveProject = () => {
    const { name, bytes, type } = projectFile(seen());
    download(name, bytes, type);
  };
  const share = async () => {
    const { code, without } = linkFor(studio.project);
    if (!code) return studio.note({ kind: 'warn', text: whyNoLink(studio.project) ?? 'There is no link for this project. Send the file instead.', action: { label: 'Download the file', run: saveProject } });
    const link = linkOf(code);
    if (await copyText(link)) studio.note({ text: `The link is copied. The whole project is in it, nothing is stored on a server.${without ? ` ${without}` : ''}` });
    else out.open('project');
  };
  const fresh = () => {
    studio.replace(newProject());
    studio.note({ text: 'A new project.', action: studio.back() });
  };
  const top = bar(root.querySelector<HTMLElement>('.eb-bar')!, studio, { fresh, open: open.open, share: () => void share(), out: () => out.open() });

  root.querySelector('.eb-first')?.remove();
  root.append(goods.node, middle, right, panes, spoken);
  tips(root);
  turnTo('shelf');
  const size = { on: () => isLarge, set: large };
  more = menus(root, studio, { play, line, view, here: spot, copied, knobs: right, large: size, turnTo, search: goods.search, about: about.open, add, begin });
  keys(root, studio, play, { large: size, hand: hand.key, close: view.close, copied });

  // ---- what stays -----------------------------------------------------------------------------------------------------------
  let later = 0, told = false, lost = false;
  const kept = (yes: boolean) => {
    top.kept(yes);
    lost = !yes;
    if (yes) return void (told = false);
    if (told) return;
    told = true;
    studio.note({ kind: 'warn', text: 'This browser does not keep your project. Take the file with you before you leave.', action: { label: 'Download the file', run: saveProject } });
  };
  let kepts = 0;
  const keep = () => {
    clearTimeout(later);
    if (later) {
      const mine = ++kepts;
      // one with pictures is on its way for a moment, and only then it is known whether it got there
      if (!keepProject(seen())) kept(false);
      else void keptLater().then((yes) => mine === kepts && kept(yes));
    }
    later = 0;
  };
  studio.on('project', () => {
    clearTimeout(later);
    later = window.setTimeout(keep, isUrgent(studio.project) ? 0 : 300);
  });
  // the look that stood beside the project is only in it now
  if (studio.project !== begun) later = window.setTimeout(keep, 300);
  if (!canKeep()) kept(false);
  else if (unread) studio.note({ kind: 'warn', text: 'Your last project is in this browser, but the browser did not hand it over. Load the page again before you change anything.', action: { label: 'Load the page again', run: () => location.reload() } });
  const leave = () => (keep(), leaveProject(seen()));
  addEventListener('pagehide', leave);
  // the browser asks whether one really wants to go
  addEventListener('beforeunload', (e) => {
    leave();
    if (lost && studio.canUndo) e.preventDefault();
  });
  document.addEventListener('visibilitychange', () => document.hidden && leave());

  // what only the desktop can show is named once, when it comes
  const elsewhere = (project: Project) => {
    if (needsDesktop(project)) studio.note({ text: 'Some of this comes from your game. Glimmer for desktop shows it, and here plain figures stand in. Nothing of it is lost.', action: place.desktop ? { label: 'See Glimmer', run: () => void window.open(place.desktop!, '_blank', 'noopener') } : undefined });
  };
  /** A project that says where one looks from is seen from there. */
  const lookFrom = (project: Project) => { const { camera } = stageOf(project); if (!isUsualView(camera)) play.stage?.from(camera); };
  studio.on('arrived', (project) => {
    lookFrom(project);
    // after whatever is said about its coming
    setTimeout(() => studio.project === project && elsewhere(project));
  });

  /** A project that came with the address takes the place of the one that is here, and one step back brings that one again. */
  const fromAddress = () => {
    if (!location.hash.startsWith('#p=')) return;
    const { project, problems } = fromLink(library, location.hash);
    history.replaceState(history.state, '', location.pathname + location.search);
    if (!project) return studio.note({ kind: 'warn', text: problems[0]?.message ?? 'This link has no project in it.' });
    studio.replace(project);
    studio.note({ text: `${project.name} came with the link.`, action: mine ? studio.back('Back to mine') : undefined });
  };
  fromAddress();
  addEventListener('hashchange', fromAddress);

  // files can be dropped everywhere
  let over = 0;
  root.addEventListener('dragover', (e) => {
    if (!e.dataTransfer?.types.includes('Files')) return;
    e.preventDefault();
    root.classList.toggle('eb-picture-over', [...e.dataTransfer.items].some((x) => x.type.startsWith('image/')));
    root.classList.add('eb-file-over');
    clearTimeout(over);
    over = window.setTimeout(() => root.classList.remove('eb-file-over'), 200);
  });
  root.addEventListener('drop', (e) => {
    const files = [...(e.dataTransfer?.files ?? [])], images = picturesIn(files);
    root.classList.remove('eb-file-over');
    if (!files.length || e.defaultPrevented) return;
    e.preventDefault();
    if (images.length || bring.node.open) bring.open(images.length ? images : files, bring.instead());
    else void open.take(files[0]);
  });
  // a picture can be pasted wherever one is, and copied effects, movements and keys where the marker stands
  document.addEventListener('copy', (e) => {
    if (copied.words && getSelection()?.isCollapsed !== false && !typing(e.target)) {
      // or a picture that was copied before them would come back in their place
      e.clipboardData?.setData('text/plain', copied.words);
      e.preventDefault();
    }
  });
  document.addEventListener('paste', (e) => {
    const other = document.querySelector('dialog[open]');
    if (e.defaultPrevented || (other && other !== bring.node)) return;
    // a table or a paragraph is copied as text and as a picture of it: in a field it is the text that is meant
    const field = typing(e.target), images = field && e.clipboardData?.types.includes('text/plain') ? [] : picturesIn(e.clipboardData?.files ?? []);
    if (images.length) bring.open(images, bring.instead());
    else if (other || field || !(studio.acting.paste() || studio.keying.paste() || copied.paste())) return;
    e.preventDefault();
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
    lookFrom(studio.project);
  } catch (error) {
    console.error(error);
    without('The stage did not start', 'Load the page again. If it stays like this, update the browser. Everything else on this page works.');
  }
}
