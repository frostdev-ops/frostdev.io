// Small pictures: of effects, made when they come into view, and of the library's own picture files.
import type { Library, OwnPicture, Picture, Thumbnail } from '../types.ts';
import { effectNamed, sequenceNamed } from '../model/library.ts';
import { fromText } from '../model/words.ts';
import { drawing, fill, h, icon, vars } from './dom.ts';
import { shelfTint } from './choices.ts';
import { addressOf } from './film.ts';
import type { RowPicture } from './rows.ts';
import { SIGNS } from './signs.ts';

export interface Pictures {
  /** without a tint: as it is on the shelf; null: as it plays while nobody has given it a color */
  effect(name: string, tint?: string | null): HTMLElement;
  sequence(name: string): HTMLElement;
  file(file: string): HTMLElement;
  row(holder: HTMLElement, picture: RowPicture): void;
}

/** The first three different things in a ready sequence, each in the color it has there. */
export function sequencePictures(library: Library, name: string): [effect: string, tint: string | null][] {
  const seen = new Map<string, [string, string | null]>();
  for (const { use, tint } of sequenceNamed(library, name) ? fromText(library, name).project.steps : []) seen.set(`${use} ${tint}`, [use, tint]);
  return [...seen.values()].slice(0, 3);
}

export function pictures(library: Library, known: readonly Picture[], assets: string, draw: Thumbnail, mine: (path: string) => OwnPicture | undefined = () => undefined): Pictures {
  const done = new Map<string, Promise<string>>();
  const key = (name: string, tint: string | null) => `${name}|${tint ?? ''}`;

  const load = (name: string, tint: string | null): Promise<string> => {
    const k = key(name, tint);
    let found = done.get(k);
    if (!found) {
      if (done.size > 600) done.delete(done.keys().next().value!);
      done.set(k, (found = draw(name, { size: 160, tint })));
      found.catch(() => done.delete(k));
    }
    return found;
  };
  const show = (it: { image: HTMLImageElement; holder: HTMLElement; name: string; tint: string | null }) => {
    load(it.name, it.tint).then(
      (address) => {
        it.image.src = address;
        it.holder.classList.add('eb-there');
      },
      () => it.holder.classList.add('eb-missing'),
    );
  };
  const waiting = new WeakMap<Element, () => void>();
  const seen = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      seen.unobserve(e.target);
      waiting.get(e.target)?.();
      waiting.delete(e.target);
    }
  }, { rootMargin: '160px' });

  const stand = (name: string) => {
    // until the picture is there: the sign of its element, very quiet
    const effect = effectNamed(library, name), sign = effect && SIGNS.find((x) => x.tags.includes(effect.tags[0]));
    return sign ? drawing(sign.path, 'eb-i eb-stand') : null;
  };
  const fire = library.tints.fire ?? '#ff7a2e';
  function effect(name: string, tint?: string | null): HTMLElement {
    const info = effectNamed(library, name);
    // white hides the layers of real fire, so what burns is always shown in the color of fire
    const color = tint ?? (info?.fire ? fire : tint === undefined && info ? shelfTint(library, info) : null);
    const image = h('img', { alt: '', decoding: 'async', draggable: 'false' });
    const holder = h('span', { class: 'eb-shot', vars: { '--c': color } }, stand(name), image);
    waiting.set(holder, () => show({ image, holder, name, tint: color }));
    seen.observe(holder);
    return holder;
  }
  return {
    effect,
    sequence(name) {
      return h('span', { class: 'eb-mosaic' }, sequencePictures(library, name).map(([one, tint]) => effect(one, tint)));
    },
    file(file) {
      const own = mine(file), picture = own ?? known.find((p) => p.file === file), place = library.files[file]?.show ?? library.files[file]?.original;
      const holder = h('span', { class: `eb-shot eb-file${picture?.blend === 'alpha' ? ' eb-alpha' : ''}` });
      if (!place && !own) return holder;
      const { columns, rows } = picture?.frames ?? { columns: 1, rows: 1 };
      const frame = Math.floor((columns * rows) / 3), x = frame % columns, y = Math.floor(frame / columns);
      const image = h('span', { class: 'eb-film' });
      const wide = picture ? picture.width / columns : 1, high = picture ? picture.height / rows : 1, most = Math.max(wide, high);
      vars(image, { width: `${(wide / most) * 100}cqmin`, height: `${(high / most) * 100}cqmin`, 'background-size': `${columns * 100}% ${rows * 100}%`, 'background-position': `${columns > 1 ? (x / (columns - 1)) * 100 : 0}% ${rows > 1 ? (y / (rows - 1)) * 100 : 0}%` });
      waiting.set(holder, () => {
        vars(image, { 'background-image': `url("${own ? addressOf(own) : `${assets}/${place}`}")` });
        holder.classList.add('eb-there');
      });
      seen.observe(holder);
      holder.append(image);
      return holder;
    },
    row(holder, picture) {
      const own = picture && 'file' in picture ? mine(picture.file) : undefined, say = JSON.stringify(picture) + (own ? ` ${own.png.length} ${own.png.slice(-24)}` : '');
      if (holder.dataset.of === say) return;
      holder.dataset.of = say;
      if (!picture) fill(holder, icon('only'));
      else if ('effect' in picture) fill(holder, effect(picture.effect, picture.tint));
      else if ('file' in picture) fill(holder, this.file(picture.file));
      else fill(holder, h('span', { class: 'eb-lamp' }, icon('lamp')));
    },
  };
}
