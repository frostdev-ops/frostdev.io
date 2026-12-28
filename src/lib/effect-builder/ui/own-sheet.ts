// About one of somebody's own pictures: what it is called, what it costs, what uses it, and what can be done with it.
import type { Project } from '../types.ts';
import { decodePicture, memoryOf } from '../model/import-picture.ts';
import { effectFromPicture, pictureOf, removePicture, renamePicture, usesOfPicture } from '../model/project.ts';
import { fill, h, icon } from './dom.ts';
import { film, groundChoice } from './film.ts';
import { memoryText, stem, takeInto } from './import-sheet.ts';
import { sheet, type Sheet } from './sheet.ts';
import type { Studio } from './state.ts';

/** "my-slash, layer blade" for every place that shows a picture */
export function placesOf(project: Project, path: string): string[] {
  return usesOfPicture(project, path).map(({ effect, layer }) => `${effect}, layer ${project.own[effect].names?.[layer] ?? layer + 1}`);
}

export function removeOwnPicture(studio: Studio, path: string): void {
  const used = usesOfPicture(studio.project, path).length > 0;
  studio.settle();
  studio.change(removePicture(studio.project, studio.library, path));
  studio.settle();
  studio.note({ text: `${stem(path)} is gone.${used ? ' What used it shows soft dots now.' : ''}`, action: studio.back() });
}

export function ownSheet(root: HTMLElement, studio: Studio, o: { begin(project: Project, name: string): void; used(): void; replace(path: string): void }): Omit<Sheet, 'open'> & { open(path: string): void } {
  let path = '';
  const reel = film('Your picture'), grounds = groundChoice((next) => (reel.ground(next), grounds.set(next)));
  const name = h('input', { type: 'text', maxlength: 40, spellcheck: 'false', autocomplete: 'off', on: { change: () => rename(), keydown: (e) => e.key === 'Enter' && name.blur() } });
  const about = h('p', { class: 'eb-hint' }), uses = h('div', { class: 'eb-uses' });
  const act = (sign: Parameters<typeof icon>[0], word: string, work: () => void, kind = 'eb-box') => h('button', { type: 'button', class: `eb-btn ${kind}`, on: { click: work } }, icon(sign), h('span', {}, word));
  const into = act('layers', 'Use in this layer', () => {
    const picture = pictureOf(studio.project, path);
    it.close();
    if (picture) takeInto(studio, picture, stem(path), path);
    o.used();
  });
  const fresh = act('plus', 'New effect', () => {
    const { project, name: called } = effectFromPicture(studio.project, studio.library, path);
    it.close();
    if (called) o.begin(project, called);
  }, 'eb-main');
  const away = act('trash', 'Remove', () => {
    it.close();
    removeOwnPicture(studio, path);
  });
  const it = sheet(root, 'Your picture', 'eb-owning', h('div', { class: 'eb-own-in' },
    h('div', { class: 'eb-bring-see' }, h('div', { class: 'eb-bring-both' }, h('figure', { class: 'eb-comes-out' }, reel.node)), h('div', { class: 'eb-bring-under' }, grounds.node)),
    h('div', { class: 'eb-own-about' }, h('label', { class: 'eb-mod' }, h('span', {}, 'Name'), name), about, uses, h('div', { class: 'eb-own-acts' }, into, fresh, act('folder', 'Replace', () => (it.close(), o.replace(path))), away))));

  function rename(): void {
    const next = renamePicture(studio.project, studio.library, path, name.value);
    studio.settle();
    studio.change(next.project);
    studio.settle();
    path = next.path;
    draw();
  }
  function draw(): void {
    const picture = pictureOf(studio.project, path);
    if (!picture) return it.close();
    name.value = stem(path);
    const f = picture.frames;
    fill(about, `${picture.width} × ${picture.height} points${f ? `, ${f.columns * f.rows} frames` : ''}, ${memoryText(memoryOf(picture))} of the memory that all mods share for effect pictures. In your mod it is `, h('code', {}, path), '.');
    const places = placesOf(studio.project, path);
    fill(uses, h('h3', {}, places.length ? 'Used by' : 'Not used yet'), places.length ? h('ul', {}, places.slice(0, 8).map((x) => h('li', {}, x)), places.length > 8 ? h('li', {}, `and ${places.length - 8} more`) : null) : h('p', { class: 'eb-hint' }, 'A picture nothing uses does not go into your mod.'));
    // not where it is already; and whoever is in a layer most likely wants it there
    const layer = studio.opened && studio.layer !== null && studio.layer.texture !== path;
    into.hidden = !layer;
    into.classList.toggle('eb-main', layer);
    fresh.classList.toggle('eb-main', !layer);
    fresh.classList.toggle('eb-box', layer);
  }
  it.node.addEventListener('close', () => (reel.run(false), reel.show(null)));
  reel.ground('dark');
  grounds.set('dark');
  return {
    node: it.node,
    close: it.close,
    open(which) {
      path = which;
      const picture = pictureOf(studio.project, path);
      if (!picture) return;
      draw();
      try {
        reel.show({ picture: decodePicture(picture), frames: picture.frames, blend: picture.blend });
      } catch {
        reel.show(null);
      }
      it.open();
      reel.run(true);
      (into.hidden ? fresh : into).focus({ preventScroll: true });
    },
  };
}
