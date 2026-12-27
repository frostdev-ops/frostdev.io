// Taking it home: with the library, on its own, or the project itself. Each way says what it needs.
import type { Stage } from '../types.ts';
import { advise } from '../model/advice.ts';
import type { Problem } from '../model/block.ts';
import { exportLibrary, MOMENTS_RANGE, zipLibrary, type Way } from '../model/export-library.ts';
import { COPY_FILES, exportGear, GEAR_TYPES, projectDependency, PROJECT_FILES, zipGear } from '../model/export-gear.ts';
import { WORDS } from '../model/moments.ts';
import type { GearType } from '../model/gear.ts';
import { inline } from '../model/format.ts';
import { options } from './gear.ts';
import { exportOwn, zipOwn, type Load, type Taken } from '../model/export-own.ts';
import { kilnNeeded } from '../model/library.ts';
import { modIdOf, slugOf } from '../model/names.ts';
import { pictureOf } from '../model/project.ts';
import { linkFor, whyNoLink } from '../model/share.ts';
import { planTry, zipTry } from '../model/try-mod.ts';
import { libraryName } from '../model/words.ts';
import { fill, h, icon, pressed, type Child } from './dom.ts';
import { addressOf } from './film.ts';
import type { IconName } from './icons.ts';
import { stem } from './import-sheet.ts';
import { keepMod, keptMod } from './keep.ts';
import { bigness, codeBlock, copyButton, download, sheet, tabs, type Sheet } from './sheet.ts';
import type { Studio } from './state.ts';

type WayId = 'gear' | 'library' | 'own' | 'project';
export function exportSheet(root: HTMLElement, studio: Studio, o: { /** hands the project over as a file */ save(): void; stage(): Stage | null; load: Load; guide: string | null; source: string | null; page: string | null }): Omit<Sheet, 'open'> & { open(way?: WayId): void } {
  const { library } = studio;
  let way: WayId = 'library';
  let mod = keptMod();
  const shot = h('img', { alt: 'Your effect at this moment' });
  const picture = h('div', { class: 'eb-shot-big' }, shot, h('button', { type: 'button', class: 'eb-btn', on: { click: (e) => void savePicture(e.currentTarget as HTMLButtonElement) } }, icon('camera'), h('span', { 'aria-live': 'polite' }, 'Save as picture')));
  const ways = h('div', { class: 'eb-ways', role: 'group', 'aria-label': 'How to take it' });
  // the field for the id stays where it is while the page under it is made anew, or whoever goes on with the Tab key would lose their place
  const head = h('div', { class: 'eb-what-head' }), page = h('div', { class: 'eb-what-page' });
  const what = h('div', { class: 'eb-what' }, head, page);
  const it = sheet(root, 'Take it into your mod', 'eb-export', h('div', { class: 'eb-export-in' }, ways, what));

  const line = (name: IconName, ...children: Child[]) => h('li', {}, icon(name), h('span', {}, children));
  const needs = (...lines: Child[]) => h('div', { class: 'eb-needs' }, h('h3', {}, 'What it needs'), h('ul', {}, lines));
  const kiln = () => line('check', `Kiln ${kilnNeeded(library)} or newer`);
  const warnings = (texts: readonly string[]) => (texts.length ? h('div', { class: 'eb-advice' }, [...new Set(texts)].map((t) => h('p', {}, icon('warn'), h('span', {}, t)))) : null);
  {
    const input = h('input', { type: 'text', value: mod, spellcheck: 'false', autocomplete: 'off', maxlength: 48, on: { change: () => ((mod = modIdOf(input.value)), keepMod(mod), (input.value = mod), drawPage()), keydown: (e) => e.key === 'Enter' && input.blur() } });
    head.append(h('label', { class: 'eb-mod' }, h('span', {}, 'Your mod’s id'), input));
  }
  async function savePicture(button: HTMLButtonElement): Promise<void> {
    const stage = o.stage(), word = button.lastElementChild!;
    if (!stage) return;
    button.disabled = true;
    try {
      download(`${slugOf(studio.project.name)}.png`, await stage.still(1920, 1080));
      word.textContent = 'Save as picture';
    } catch {
      word.textContent = 'That did not work. Try again';
    }
    button.disabled = false;
    button.focus();
  }

  /** The steps that are not in the library as they are: they go as files. */
  const ownSteps = () => [...new Set(studio.project.steps.filter((x) => !x.off && libraryName(library, studio.project, x.use) === null).map((x) => x.use))];
  const steps = () => studio.project.steps.filter((x) => !x.off).length;
  const moments = () => studio.project.steps.some((s) => !s.off && s.moment);
  const worn = () => studio.project.steps.some((s) => !s.off && (s.on || s.moment));
  /** What went wrong with the whole of it. What is wrong with one step stands beside the step. */
  const wrongs = (problems: readonly Problem[]) => problems.filter((p) => p.level !== 'note' && p.step === undefined).map((p) => p.message);
  /** Somebody's own pictures among the files, to be seen. */
  function brought(files: readonly Taken[]): Child {
    const mine = files.filter((f) => f.data);
    if (!mine.length) return null;
    return h('div', { class: 'eb-brought' }, h('h3', {}, mine.length === 1 ? 'Your picture goes along' : 'Your pictures go along'), h('ul', {}, mine.map((f) => {
      const picture = pictureOf(studio.project, f.from);
      return h('li', {}, h('span', { class: 'eb-reel', 'data-ground': 'checker' }, picture ? h('img', { src: addressOf(picture), alt: '' }) : null), h('span', {}, h('b', {}, stem(f.from)), h('small', {}, `${picture ? `${picture.width} × ${picture.height}, ` : ''}${bigness(f.bytes)}`)));
    })));
  }

  function withLibrary(): Child {
    const out = exportLibrary(library, studio.project, mod);
    const own = ownSteps(), { files } = out;
    const names = own.length > 1 ? `${own.slice(0, -1).join(', ')} and ${own.at(-1)}` : own[0];
    const pack = files && h('div', { class: 'eb-zip' }, h('div', {}, h('b', {}, 'First the files'), h('p', {}, `About ${bigness(files.bytes)}. ${own.length ? `${names} ${own.length === 1 ? 'is your own effect' : 'are your own effects'}, and ${library.name} plays ${own.length === 1 ? 'it' : 'them'} from these files.` : `Your keyframes are in them, and ${library.name} plays them from there.`} Copy the folders in the zip into your mod, beside kiln.mod.json.`)), saveButton('Download the zip', () => zipLibrary(files, o.load)));
    const lines = (w: Way, more?: Child): Child => [w.code.map((c) => codeBlock(c.title, c.code)), w.note ? h('p', { class: w.code.length ? 'eb-hint' : 'eb-cannot' }, w.code.length ? null : icon('warn'), w.note) : null, more];
    const plan = !worn() && planTry(library, studio.project);
    const tryIt = plan && h('div', { class: 'eb-try' }, h('div', {}, h('b', {}, 'As a small mod'), h('p', {}, `Install it in the Kiln launcher. In the game press ${plan.key} or type /${plan.command} in the chat. It needs nothing else.`), plan.notes.length ? h('p', { class: 'eb-hint' }, together(plan.notes)) : null), saveButton('Download', () => zipTry(plan, o.load), false));
    return [
      warnings(wrongs(out.problems)),
      pack,
      files && brought(files.taken),
      tabs(`With ${library.name}`, [
        { name: 'C#', make: () => lines(out.csharp) },
        { name: 'C# without the DLL', make: () => lines(out.contract) },
        { name: 'Block file', make: () => [out.block.code.length ? h('p', { class: 'eb-hint' }, 'A block file plays one effect at a time.') : null, lines(out.block)] },
        { name: 'Try it in the game', make: () => lines(out.game, tryIt) },
      ], lastTab, (to) => (lastTab = to)),
      needs(kiln(), line('server', o.page ? h('a', { href: o.page, target: '_blank', rel: 'noopener' }, library.name) : library.name, ' on the server and on every player’s PC', o.source ? h('span', { class: 'eb-not-yet' }, `${library.name} is not released yet. Until then, build it from `, h('a', { href: o.source }, 'its source'), ', or take the effect on its own.') : null), h('li', {}, icon('file'), h('span', {}, 'In your ', h('code', {}, 'kiln.mod.json'), ', under dependencies: ', h('code', {}, out.needs.dependency)), copyButton(() => out.needs.dependency))),
    ];
  }
  let lastTab = 0;

  /** A button that makes a file: it says so while it works, and says what went wrong. */
  function saveButton(label: string, make: () => Promise<{ name: string; bytes: Uint8Array }>, main = true): HTMLElement {
    const word = h('span', {}, label), wrong = h('span', { class: 'eb-went-wrong', role: 'alert' });
    const button = h('button', { type: 'button', class: `eb-btn ${main ? 'eb-main' : 'eb-box'}`, on: { click: () => void save() } }, icon('out'), word);
    const save = async () => {
      button.disabled = true;
      word.textContent = 'Packing';
      wrong.textContent = '';
      try {
        const { name, bytes } = await make();
        download(name, bytes, 'application/zip');
      } catch {
        wrong.textContent = 'A file did not load. Look at your connection and try again. If it stays like this, load the page again.';
      }
      button.disabled = false;
      word.textContent = label;
    };
    return h('span', { class: 'eb-save' }, button, wrong);
  }

  function onItsOwn(): Child {
    const out = exportOwn(library, studio.project, { modId: mod });
    if (!out) return h('p', { class: 'eb-cannot' }, icon('warn'), 'There is nothing to export yet. Add an effect.');
    const { pictures, shaders, bytes } = out.summary;
    return [
      warnings(wrongs(out.problems)),
      h('div', { class: 'eb-zip' }, h('div', {}, h('b', {}, `${out.slug}.zip`), h('p', {}, `About ${bigness(bytes)}. ${out.why}`)), saveButton('Download the zip', () => zipOwn(out, o.load))),
      out.notes.length ? h('p', { class: 'eb-hint' }, together(out.notes)) : null,
      brought(out.files),
      h('ul', { class: 'eb-inside' }, line('file', h('code', {}, out.blocks.path), ` with ${out.effects.length === 1 ? 'the effect' : `${out.effects.length} effects`}`), line('picture', `${pictures} ${pictures === 1 ? 'picture' : 'pictures'}${shaders ? ` and ${shaders} ${shaders === 1 ? 'shader' : 'shaders'}` : ''}, in the folders the file names`), line('book', 'A README with where each folder goes, and the license')),
      codeBlock(out.csharp.title, out.csharp.code),
      out.refs.map((r) => codeBlock(r.title, r.code)),
      needs(kiln(), line('box', 'Put the folders into your mod’s folder. Your mod needs no other mod.')),
    ];
  }

  function theProject(): Child {
    const { code: link, without } = linkFor(studio.project), mine = Object.keys(studio.project.pictures ?? {}).length;
    return [
      h('div', { class: 'eb-zip' }, h('div', {}, h('b', {}, 'As a file'), h('p', {}, `${mine ? `Your ${mine === 1 ? 'picture is' : 'pictures are'} in it. ` : ''}Open it here again to go on, on any computer.`)), h('button', { type: 'button', class: 'eb-btn eb-main', on: { click: o.save } }, icon('out'), 'Download')),
      h('div', { class: 'eb-zip' }, h('div', {}, h('b', {}, 'As a link'), h('p', {}, link ? `Everything is in the link itself. Nothing is stored on a server.${without ? ` ${without}` : ''}` : whyNoLink(studio.project))), link ? copyButton(() => linkOf(link), 'Copy the link') : null),
    ];
  }

  const item = h('input', { type: 'text', maxlength: 256, spellcheck: 'false', autocomplete: 'off', placeholder: 'ember-blade', 'aria-label': 'Item name' });
  const kind = h('select', { 'aria-label': 'Item type' }, options(GEAR_TYPES));
  const nameLabel = h('span'), example = h('p', { class: 'eb-why' });
  const suggested = h('datalist', { id: 'eb-types' }, WORDS.types.map((value) => h('option', { value })));
  const pieces = h('textarea', { rows: 2, spellcheck: 'false', placeholder: 'swan-hood, swan-coat, swan-boots' });
  const need = h('input', { type: 'number', min: 1, step: 1, placeholder: 'All' });
  const titles = h('span'), members = h('label', {}, titles, pieces), count = h('label', {}, 'Pieces needed', need);
  const fields = h('div', { class: 'eb-gear-fields' }, h('label', {}, nameLabel, item), h('label', {}, 'Item type', kind), members, count, example, suggested);
  head.append(fields);
  item.addEventListener('input', drawPage);
  for (const input of [pieces, need]) input.addEventListener('input', drawPage);
  kind.addEventListener('change', () => {
    studio.itemKind = kind.value as GearType;
    drawPage();
  });
  studio.on('arrived', () => { item.value = pieces.value = need.value = ''; });
  function forGear(): Child {
    const set = kind.value === 'set', type = kind.value === 'type';
    nameLabel.textContent = set ? 'Set name' : type ? 'Armor type' : 'Item name';
    item.setAttribute('aria-label', nameLabel.textContent);
    item.placeholder = set ? 'swan' : type ? 'Healer' : kind.value === 'glider' ? 'swan-glider' : 'ember-blade';
    if (type) item.setAttribute('list', suggested.id);
    else item.removeAttribute('list');
    members.hidden = !set && !type;
    count.hidden = !set;
    titles.textContent = set ? 'Pieces in the set' : 'Your own pieces (optional)';
    example.textContent = set ? 'Separate names with commas. Leave the number blank to require the whole set.'
      : type ? 'Pick a type or name your own. You can add pieces like swan-coat or swan-*.'
      : 'Use a name, a pattern like swan-* or a place like slot:head.';
    const out = exportGear(library, studio.project, item.value, kind.value as GearType, {
      pieces: pieces.value.split(/[,\n]/).map((s) => s.trim()).filter(Boolean), need: need.value ? need.valueAsNumber : null,
    });
    if (typeof out === 'string') return h('p', { class: 'eb-hint', role: 'status' }, out);
    return [
      h('div', { class: 'eb-zip' }, h('div', {}, h('b', {}, out.vfx ? 'Kiln alone' : 'With GlimmerFX'), h('p', {}, out.why)), saveButton('Download the zip', () => zipGear(out, o.load))),
      h('p', {}, COPY_FILES, out.vfx ? ' Keep the license.' : ' Keep any license.'),
      out.vfx ? [
        h('p', {}, 'Add vfx to the visual of ', h('code', {}, item.value.trim()), ' and keep its other fields.'),
        codeBlock('In the item’s block', `"visual": ${inline({ vfx: out.vfx })}`),
      ] : [
        codeBlock('Under dependencies in kiln.mod.json', `"${library.id}": "${out.range}"`),
        codeBlock('No kiln.mod.json? Use an ItemGroup in your .csproj instead', projectDependency(library.id, out.range), true),
        codeBlock('In every .csproj, add this to an ItemGroup to include the files', PROJECT_FILES, true),
        h('p', {}, 'The gear entry should play the effect without code.'),
        codeBlock(out.file!.path, out.file!.text),
        codeBlock(out.range === MOMENTS_RANGE ? 'If your mod loads the file in C#' : 'To register it by hand, leave out gear and use', out.csharp),
      ],
      out.blocks && codeBlock(out.blocks.path, out.blocks.text),
      brought(out.taken),
    ];
  }
  function draw(): void {
    const own = worn() ? null : exportOwn(library, studio.project, { modId: mod }), sum = own?.summary;
    const mine = ownSteps();
    const choice = (id: WayId, name: IconName, title: string, text: string) => {
      const b = h('button', { type: 'button', class: 'eb-way', on: { click: () => turnTo(id) } }, icon(name), h('span', {}, h('b', {}, title), h('span', {}, text)));
      pressed(b, way === id);
      return b;
    };
    fill(ways, picture,
      worn() && choice('gear', 'sword', 'For this item', 'Take the files for a weapon, glider or armor.'),
      !moments() && choice('library', 'book', `With ${library.name}`, `${mine.length || studio.project.steps.some((x) => !x.off && x.keys) ? 'A few files and one line that plays them.' : 'A few lines of text.'} Your players need ${library.name} too.`),
      !worn() && choice('own', 'box', 'On its own', sum ? `A zip of ${bigness(sum.bytes)} with a block file, ${sum.pictures} ${sum.pictures === 1 ? 'picture' : 'pictures'}${sum.shaders ? ` and ${sum.shaders} ${sum.shaders === 1 ? 'shader' : 'shaders'}` : ''}. Your mod needs nothing else.` : 'A zip with everything in it.'),
      choice('project', 'file', 'The project', 'A file or a link, to go on later or to share.'));
    drawPage();
    what.scrollTop = 0;
  }
  function drawPage(): void {
    head.hidden = way === 'project';
    fields.hidden = way !== 'gear';
    head.querySelector<HTMLElement>('.eb-mod')!.hidden = way === 'gear';
    if (way === 'gear') return void fill(page, forGear());
    const said = advise(library, studio.project).filter((p) => p.level !== 'note' && p.step === undefined).map((p) => p.message);
    fill(page, way === 'project' ? theProject() : [warnings(said), way === 'library' ? withLibrary() : onItsOwn()], o.guide && way !== 'project' ? h('p', { class: 'eb-hint' }, h('a', { href: o.guide }, 'How a mod plays an effect')) : null);
  }
  function turnTo(next: WayId): void {
    way = next;
    draw();
    // the buttons are new
    ways.querySelector<HTMLElement>('[aria-pressed=true]')?.focus();
  }

  let address = '';
  const close = () => {
    if (address) URL.revokeObjectURL(address);
    address = '';
  };
  it.node.addEventListener('close', close);
  return {
    ...it,
    open(wanted) {
      if (worn()) kind.value = studio.itemKind;
      if (wanted) way = wanted;
      else if (worn()) {
        way = 'gear';
      }
      else if (way === 'gear') way = 'library';
      else if (way === 'library' && steps() && ownSteps().length === new Set(studio.project.steps.map((x) => x.use)).size) way = 'own';
      draw();
      it.open();
      const stage = o.stage();
      picture.hidden = !stage;
      void stage?.still(720, 420).then((blob) => {
        close();
        if (it.node.open) shot.src = address = URL.createObjectURL(blob);
      }, () => (picture.hidden = true));
    },
  };
}
/** Notes that say the same of several things say it once: The light of "a", "b" and "c" is left out. */
export function together(notes: readonly string[]): string {
  const same = new Map<string, string[]>();
  for (const note of notes) {
    const [, name] = /"([^"]+)"/.exec(note) ?? [], key = name ? note.replace(`"${name}"`, '\0') : note;
    same.set(key, [...(same.get(key) ?? []), ...(name ? [`"${name}"`] : [])]);
  }
  return [...same].map(([text, all]) => text.replace('\0', () => { const names = [...new Set(all)]; return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : (names[0] ?? ''); })).join(' ');
}
/** The address of this page with a project in it. */
export const linkOf = (code: string): string => `${location.origin}${location.pathname}#${code}`;
