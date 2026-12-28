// What a right click opens: for everything one can press, what one can do with it, the likeliest first. Every line calls what the buttons and the
// keys call, so undo, sharing and saving know nothing of menus. How a menu looks and behaves is menu.ts.
import type { Spot } from '../types.ts';
import { effectNamed, sequenceNamed } from '../model/library.ts';
import { addLayer, carry, effectFromPicture, newLayer, openEffect, pictureOf, removeEffect, renameEffect, renamePicture } from '../model/project.ts';
import { ENDS, type End } from '../model/staging.ts';
import { round } from '../model/values.ts';
import type { CopiedEffect } from './copied.ts';
import { spoken, type Value } from './controls/value.ts';
import { h, isMac, isRight, typing } from './dom.ts';
import { onGround, type Here, type Place } from './here.ts';
import { stem, takeInto } from './import-sheet.ts';
import { rowOf } from './keying.ts';
import { forTool, lookFrom } from './keys.ts';
import { menu, type Entry } from './menu.ts';
import { effectAt } from './on-stage.ts';
import { removeOwnPicture } from './own-sheet.ts';
import type { Player } from './player.ts';
import { copyPart, layerRows, removePart, stepRows } from './rows.ts';
import { copyText } from './sheet.ts';
import type { StageView } from './stage-view.ts';
import type { Studio } from './state.ts';
import type { Timeline } from './timeline.ts';
import { EASES, keyAt, listOf, TRACKS, valueOn, type Picked, type TrackId } from './tracks.ts';

/** What a menu is about. row: the key of a row of the time line, of an effect, a layer or the light */
type On =
  | { is: 'row'; row: string }
  | { is: 'keys'; row: string; picks: readonly Picked[] }
  | { is: 'lane'; row: string; track: TrackId; at: number }
  | { is: 'track'; row: string; track: TrackId }
  | { is: 'move'; end: End; id: string }
  /** an empty place on the time line: ms of its rows, and whose rows when it is among movements */
  | { is: 'time'; at: number; end: End | null }
  | { is: 'stage'; ground: Spot | null }
  | { is: 'actor'; end: End }
  | { is: 'card'; id: string }
  | { is: 'value'; node: Element; value: Value };

export interface Menus {
  /** the menu of a card under a button of it */
  card(id: string, button: HTMLElement): void;
}
const NOTHING = 'Copy an effect, a movement or keys first';
/** Where a finger that stays down opens a menu. What it can pull along keeps that for itself. */
const FOR_FINGERS = '.eb-card, .eb-who, .eb-key-who, .eb-who-button, .eb-knob-name, .eb-chip';
/** They lie on the stage and are pulled with the left button. For the right one they are not there. */
const GRIPS = '.eb-holds, .eb-courses';
const ABOUT = { row: 'this row', keys: 'these keys', lane: 'this moment', track: 'this track', move: 'this movement', time: 'this moment', stage: 'the stage', card: 'this card' };
const entry = (text: string, run: () => void, more: Partial<Entry> = {}): Entry => ({ text, run, ...more });

export function menus(root: HTMLElement, studio: Studio, o: {
  play: Player; line: Timeline; view: StageView; here: Here; copied: CopiedEffect; knobs: HTMLElement;
  large: { on(): boolean; set(on: boolean): void };
  turnTo(pane: 'shelf' | 'knobs'): void;
  search(): void;
  about(path: string): void;
  add(name: string): void;
  begin(project: Studio['project'], name: string): void;
}): Menus {
  const { library, keying, acting } = studio, { play, view, copied, here } = o, { canvas } = view, list = menu(root);
  const clock = (): number => studio.clock.time;
  const settled = (work: () => void): void => (studio.settle(), work(), studio.settle());
  const copy = (work: () => boolean): void => void (work() && copyText(copied.words!));

  // ---- what it is about -------------------------------------------------------------------------------------------------------------
  /** What tells a row from any other that could take its place. null: it is not there. */
  function rowSign(row: string): string | null {
    const [id, part] = row.split('/'), step = studio.project.steps.find((s) => s.id === id);
    if (!step || (part !== undefined) !== studio.opened) return null;
    if (part === undefined) return step.use;
    if (studio.chosen !== id) return null;
    if (part === 'light') return studio.light && 'light';
    // another one can have its number a moment later
    const all = studio.rows, one = all[Number(part)];
    return one ? `${one.name} of ${all.length}` : null;
  }
  function sign(on: On): string | null {
    switch (on.is) {
      case 'row': case 'lane': case 'track': return rowSign(on.row);
      case 'keys': return keying.picksOf(on.row).length === on.picks.length && on.picks.every((p) => keying.isPicked(on.row, p.track, p.at)) ? rowSign(on.row) : null;
      case 'move': return acting.span(on.end, on.id)?.move.clip ?? null;
      case 'time': case 'stage': return `${studio.opened} ${studio.preview?.name}`;
      case 'actor': return acting.actor(on.end)?.model ?? null;
      case 'card': return isCard(on.id) ? '' : null;
      case 'value': return on.node.isConnected ? '' : null;
    }
  }
  const label = (on: On): string => `What to do with ${on.is === 'actor' ? `the ${on.end}` : on.is === 'value' ? on.value.label : ABOUT[on.is]}`;
  const isCard = (id: string): boolean => !!pictureOf(studio.project, id) || (!studio.opened && (studio.isOwn(id) || !!effectNamed(library, id) || !!sequenceNamed(library, id)));

  /** What isn't chosen is chosen first. */
  function choose(on: On): void {
    if (on.is === 'move') return acting.choose(on.end, on.id);
    if (on.is !== 'row' && on.is !== 'keys' && on.is !== 'lane' && on.is !== 'track') return;
    const [id, part] = on.row.split('/');
    if (part === undefined) studio.choose(id);
    else studio.choosePart(part === 'light' ? part : Number(part));
    // the menu of an effect is about all of it
    if (on.is === 'row') keying.clear();
    if (on.is === 'keys') keying.pick(on.row, on.picks);
  }
  function open(on: On, x: number, y: number, key = false): void {
    choose(on);
    const was = sign(on), entries = was === null ? [] : entriesOf(on);
    if (entries.length) list.open({ label: label(on), entries, x, y, key, there: () => sign(on) === was });
  }
  for (const event of ['project', 'choice', 'preview'] as const) studio.on(event, () => list.look());

  function entriesOf(on: On): Entry[] {
    switch (on.is) {
      case 'row': return rowMenu(on.row);
      case 'keys': return keysMenu(on.row, on.picks);
      case 'lane': return laneMenu(on.row, on.track, on.at);
      case 'track': return trackMenu(on.row, on.track);
      case 'move': return moveMenu(on.end, on.id);
      case 'time': return timeMenu(on.at, on.end);
      case 'stage': return stageMenu(on.ground);
      case 'actor': return actorMenu(on.end);
      case 'card': return cardMenu(on.id);
      case 'value': return valueMenu(on.node, on.value);
    }
  }

  // ---- on the time line -------------------------------------------------------------------------------------------------------------
  /** Opens one of the lists of the settings. */
  function openPicker(name: string): void {
    if (o.large.on()) o.large.set(false);
    o.turnTo('knobs');
    requestAnimationFrame(() => {
      const select = o.knobs.querySelector<HTMLSelectElement>(`select[aria-label="${name}"]`);
      select?.scrollIntoView({ block: 'nearest' });
      select?.focus({ preventScroll: true });
      try {
        select?.showPicker?.();
      } catch {
        // it has the focus, so the next key or press opens it
      }
    });
  }
  function rowMenu(key: string): Entry[] {
    const row = (studio.opened ? layerRows(studio) : stepRows(studio)).find((r) => r.key === key), step = studio.step;
    if (!row || !step) return [];
    const only = entry(!row.alone ? 'Show only this' : studio.opened ? 'Show all of it' : 'Show the others again', row.only), turn = entry(row.on ? 'Turn it off' : 'Turn it on', () => row.switch(!row.on));
    if (studio.part === 'light' && studio.opened) return [only, entry('Delete', () => removePart(studio), { key: 'Del', gap: true })];
    if (studio.opened) return [only, turn, entry('Duplicate', () => copyPart(studio), { key: 'Ctrl+D', gap: true }), entry('Delete', () => removePart(studio), { key: 'Del' })];
    const { id, moment: m } = step, stop = !!studio.trying && !m?.for && (!m?.when || !!m.until);
    return [
      entry('Open it up', () => studio.open(id), { key: 'Enter' }),
      ...(step.on || !play.stage ? [] : [entry('Look at it', () => play.stage?.frame(id), { key: 'F' })]),
      only, turn,
      ...(step.on ? [entry(stop ? 'Stop' : 'Try it', () => play.tryIt(), { gap: true, why: !!step.off && 'Turn it on first' }), entry('When it plays', () => openPicker('Plays'))] : []),
      ...(studio.project.steps.some((s) => s.on) ? [entry('What it sits on', () => openPicker('Sits on'))] : []),
      entry('Copy', () => copy(() => copied.copy()), { key: 'Ctrl+C', gap: true }), entry('Duplicate', () => studio.copy(id), { key: 'Ctrl+D' }),
      ...(step.on ? [] : [entry('Move to the marker', () => settled(() => row.move(round(clock(), 3))), { why: Math.abs(step.at / 1000 - clock()) < 0.001 && 'It begins there already' })]),
      entry('Delete', () => studio.remove(id), { key: 'Del', gap: true }),
    ];
  }
  function keysMenu(row: string, picks: readonly Picked[]): Entry[] {
    const it = keying.of(row);
    if (!it) return [];
    // the last key of a track goes nowhere
    const goes = picks.flatMap((p) => { const all = listOf(it.keys, p.track), k = all.find((x) => x.at === p.at); return k && k !== all.at(-1) ? [k.ease ?? 'line'] : []; });
    const first = Math.min(...picks.map((p) => p.at)), there = Math.abs(keying.moment(it) - first) <= (it.kind === 'step' ? 8 : 0.004);
    return [
      entry('Copy', () => copy(() => keying.copy()), { key: 'Ctrl+C' }), entry('Duplicate at the marker', () => keying.double(), { key: 'Ctrl+D', why: there && 'The marker is where they are. Move it first' }),
      ...(goes.length ? EASES.map((e, i) => entry(e.name[0].toUpperCase() + e.name.slice(1), () => keying.ease(e.id), { ease: e.id, on: goes.every((x) => x === e.id), gap: !i })) : []),
      entry('Delete', () => keying.removePicked(), { key: 'Del', gap: true }),
    ];
  }
  /** Does it as if the marker stood at this second of the project. */
  function there(second: number, work: () => void): void {
    const was = studio.clock;
    studio.clock = { playing: was.playing, time: second };
    work();
    studio.clock = was;
  }
  function laneMenu(row: string, id: TrackId, at: number): Entry[] {
    const it = keying.of(row);
    if (!it) return [];
    const second = keying.secondOf(it, at), seek = () => play.seek(second);
    return [
      entry('Set a key here', () => {
        keying.set(it, id, at, valueOn(it.kind, it.keys, id, at));
        const made = keyAt(it.kind, keying.of(row)?.keys, id, at);
        if (made) (keying.pick(row, [{ track: id, at: made.at }]), seek());
      }),
      entry('Paste keys here', () => there(it.layer ? it.step.at / 1000 + second / it.step.speed : second, () => keying.paste()), { why: keying.clip?.kind !== it.kind && 'Copy some keys first' }),
      entry('Put the marker here', seek),
    ];
  }
  function keyEntry(row: string, id: TrackId, gap = false): Entry {
    const has = (): boolean => { const it = keying.of(row); return !!it && !!keyAt(it.kind, it.keys, id, keying.moment(it)); }, was = has();
    return entry(was ? 'Delete the key at the marker' : 'Set a key at the marker', () => { if (has() === was) (keying.open(row), keying.toggle(keying.of(row)!, id)); }, { gap });
  }
  function trackMenu(row: string, id: TrackId): Entry[] {
    const picks = listOf(keying.of(row)?.keys, id).map((k): Picked => ({ track: id, at: k.at })), why = !picks.length && 'It has no keys';
    return [keyEntry(row, id), entry('Choose all its keys', () => keying.pick(row, picks), { why }), entry('Delete its keys', () => (keying.pick(row, picks), keying.removePicked()), { why, gap: true })];
  }
  function moveMenu(end: End, id: string): Entry[] {
    const span = acting.span(end, id);
    if (!span) return [];
    return [
      entry('Replace it', () => studio.openList({ end, which: 'ones', instead: id }), { key: 'Enter' }),
      entry('Copy', () => copy(() => acting.copy()), { key: 'Ctrl+C', gap: true }), entry('Duplicate', () => acting.paste(true), { key: 'Ctrl+D' }),
      entry('Move to the marker', () => settled(() => acting.nudge(end, id, Math.round(clock() * 1000) - span.from, 'move', false)), { why: Math.abs(span.from / 1000 - clock()) < 0.001 && 'It begins there already' }),
      ...(span.move.set === null ? [] : [entry('Take it apart', () => acting.apart())]),
      entry('Delete', () => acting.remove(), { key: 'Del', gap: true }),
    ];
  }
  /** What was copied last, at the marker. ground: an effect goes there. */
  function paste(ground: Spot | null = null): void {
    const { step } = copied;
    if (acting.paste() || keying.paste() || !step) return;
    const { id: _, use, ...rest } = step;
    copied.paste(ground && !step.on && studio.usedBy(step) ? onGround(studio, play.stage, ground, use, studio.project, rest) : {});
  }
  function timeMenu(at: number, end: End | null): Entry[] {
    const marker = entry('Put the marker here', () => (studio.endPreview(), play.seek(at / 1000)));
    if (studio.opened) return [entry('Add a blank layer', () => studio.editOwn((p, name) => addLayer(p, name, newLayer(library), Infinity, 'glow'), undefined, studio.rows.length)), marker, entry('Back to all effects', () => studio.close(), { key: 'Esc', gap: true })];
    return [
      end ? entry('Add a movement here', () => (studio.openList({ end, which: 'all', instead: null }), here.hold({ end, second: at / 1000 }))) : entry('Add an effect here', () => pick({ second: at / 1000 })),
      entry('Paste here', () => {
        // to whoever's rows these are
        const was = acting.pick;
        if (acting.copiedLast && end) acting.pick = { end, id: '' };
        there(at / 1000, paste);
        if (acting.pick?.id === '') acting.pick = was;
      }, { why: !copied.any && NOTHING }),
      marker,
    ];
  }
  /** Somebody said "here" and picks the effect now. */
  function pick(place: Place): void {
    const go = (): void => {
      if (o.large.on()) o.large.set(false);
      o.turnTo('shelf');
      // (on a phone the field would bring up the keyboard over the shelf)
      if (!matchMedia('(pointer: coarse)').matches) o.search();
      const { second, ground } = place, beside = getComputedStyle(root.querySelector('.eb-panes')!).display === 'none';
      here.hold(place, `Pick an effect${beside ? ' on the left' : ''}.${second !== undefined ? ` It goes in at ${round(second, 2)} s.` : ground ? ' It goes where the ring is.' : ''}`);
    };
    if (!acting.open) return go();
    studio.openList(null);
    // the shelf is back in the next picture
    requestAnimationFrame(go);
  }

  // ---- on the stage -----------------------------------------------------------------------------------------------------------------
  function stageMenu(ground: Spot | null): Entry[] {
    const { preview } = studio, big = o.large.on(), side = (text: string, key: string, gap = false) => entry(text, () => lookFrom(play, key), { key, gap });
    return [
      ...(preview ? [entry('Add it', () => o.add(preview.name)), entry('Back to your effect', () => studio.endPreview(), { key: 'Esc' })]
        : studio.opened ? [entry('Back to all effects', () => studio.close(), { key: 'Esc' })]
        : [entry(ground ? 'Add an effect here' : 'Add an effect', () => pick(ground ? { ground } : {})), entry(ground ? 'Paste here' : 'Paste', () => paste(ground), { key: ground ? undefined : 'Ctrl+V', why: !copied.any && NOTHING })]),
      ...(play.stage ? [side('From ahead', '1', true), side('From the side', '3'), side('From above', '7'), entry('Show everything', () => play.stage?.frame(), { key: 'A' })] : []),
      entry(big ? 'Back to the tools' : 'Larger stage', () => o.large.set(!big), { gap: true }),
    ];
  }
  const actorMenu = (end: End): Entry[] => [
    entry('Choose a movement', () => studio.openList({ end, which: 'all', instead: null })), entry('Somebody else', () => view.who(end)),
    ...(play.stage ? [entry('Look at them', () => play.stage?.lookAt?.(end), { gap: true })] : []),
    entry('Take them away', () => acting.stand(end, null), { gap: true }),
  ];

  // ---- on the shelf -----------------------------------------------------------------------------------------------------------------
  function cardMenu(id: string): Entry[] {
    const { project } = studio, picture = pictureOf(project, id), name = entry('Rename', () => rename(id));
    if (picture) return [
      ...(studio.opened && studio.layer && studio.layer.texture !== id ? [entry('Use it in this layer', () => (takeInto(studio, picture, stem(id), id), o.turnTo('knobs')))] : []),
      entry('Make an effect of it', () => { const made = effectFromPicture(studio.project, library, id); if (made.name) o.begin(made.project, made.name); }),
      entry('Look closer', () => o.about(id)), name, entry('Delete', () => removeOwnPicture(studio, id), { gap: true }),
    ];
    // where the page decides itself, the marker is not named
    const add = entry(studio.clock.playing || studio.preview || !project.steps.length ? 'Add it' : 'Add it at the marker', () => o.add(id));
    if (studio.isOwn(id)) return [add, entry('Duplicate', () => {
      const { project, name } = openEffect(studio.project, library, id, id);
      settled(() => studio.change(project) && studio.note({ text: `${name} is there, too.`, action: studio.back() }));
    }), name, entry('Delete', () => {
      const used = studio.project.steps.some((s) => s.use === id);
      settled(() => studio.change(removeEffect(studio.project, id)) && studio.note({ text: `${id} is gone${used ? ', also from the time line' : ''}.`, action: studio.back() }));
    }, { gap: true })];
    const looks = studio.preview?.name === id;
    return [add, entry(looks ? 'Back to your effect' : 'Look closer', () => (looks ? studio.endPreview() : studio.look(id))), ...(effectNamed(library, id) ? [entry('Make my own copy', () => ownCopy(id))] : [])];
  }
  /** An effect of one's own like this one: on the time line and open. */
  function ownCopy(use: string): void {
    const was = clock(), { project, name } = openEffect(studio.project, library, use), from = studio.add(name, undefined, project.steps.some((s) => s.on) ? carry(project, name) : project);
    if (from === null) return;
    studio.open();
    play.introduce(from, was);
    studio.note({ text: `This is your own effect now, ${name}. It is under Yours.`, action: studio.back() });
  }
  const cardOf = (id: string): HTMLElement | null => [...root.querySelectorAll<HTMLElement>(`.eb-card[data-id="${CSS.escape(id)}"]`)].find((c) => c.checkVisibility?.() ?? true) ?? null;
  /** A field over the name of a card. */
  function rename(id: string): void {
    const card = cardOf(id), picture = !!pictureOf(studio.project, id), was = picture ? stem(id) : id;
    if (!card) return;
    const field = h('input', { type: 'text', class: 'eb-card-name', value: was, maxlength: picture ? 40 : 48, spellcheck: 'false', autocomplete: 'off', 'aria-label': `Name of ${was}` });
    let over = false;
    const end = (keep: boolean, back: boolean): void => {
      if (over) return;
      over = true;
      const to = field.value.trim();
      field.remove();
      let now = id;
      if (keep && to) settled(() => {
        const next = picture ? renamePicture(studio.project, library, id, to) : renameEffect(studio.project, library, id, to);
        now = 'path' in next ? next.path : next.name;
        studio.change(next.project);
      });
      if (back) cardOf(now)?.querySelector<HTMLElement>('.eb-pic')?.focus({ preventScroll: true });
    };
    field.addEventListener('blur', () => end(true, false));
    field.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === 'Escape') (e.preventDefault(), end(e.key === 'Enter', true));
      e.stopPropagation();
    });
    // the card under it is not pressed or pulled
    for (const type of ['pointerdown', 'click', 'dblclick'] as const) field.addEventListener(type, (e) => e.stopPropagation());
    card.append(field);
    field.focus();
    field.select();
  }

  // ---- in the settings --------------------------------------------------------------------------------------------------------------
  /** A value copied here a moment ago. It needs nobody's leave to read the clipboard. */
  let words: string | null = null;
  addEventListener('blur', () => (words = null));
  document.addEventListener('copy', () => (words = null));
  function valueMenu(node: Element, v: Value): Entry[] {
    const now = v.now(), { made, usual } = v, it = node.closest('.eb-knobs') && !acting.pick ? keying.subject : null, track = it && TRACKS[it.kind].find((t) => t.name === v.label || t.fields.some((f) => f.label === v.label));
    const first = made ? [entry('As it was made', () => (studio.settle(), made.again()), { why: made.is() && 'It is as it was made' })] : usual !== undefined ? [entry('Back to the usual value', () => (studio.settle(), v.read(usual)), { why: now === usual && 'It has it already' })] : [];
    return [...first, entry('Copy', () => void copyText(now).then((done) => (words = done ? now : null)), { gap: true, why: !now && 'There is no value yet' }), entry('Paste', () => void pasteValue(node, v)), ...(it && track ? [keyEntry(it.row, track.id, true)] : [])];
  }
  async function pasteValue(node: Element, v: Value): Promise<void> {
    let text = words;
    try {
      text ??= await navigator.clipboard.readText();
    } catch {
      return studio.note({ kind: 'warn', text: `The browser keeps the clipboard to itself. Press ${isMac() ? '⌘V' : 'Ctrl+V'} in the field instead.` });
    }
    if (!node.isConnected) return;
    studio.settle();
    if (!v.read(text)) studio.note({ kind: 'warn', text: v.kind === 'color' ? 'What you copied is no color. One looks like #ff8800.' : 'What you copied is no number.' });
  }

  // ---- what lies under the pointer --------------------------------------------------------------------------------------------------
  function thingAt(target: Element, x: number, y: number): On | null {
    const near = (what: string): HTMLElement | null => target.closest<HTMLElement>(what), value = spoken(target), card = near('.eb-card')?.dataset.id, who = near('.eb-who-button')?.dataset.end as End | undefined;
    if (value) return { is: 'value', ...value };
    if (card !== undefined) return isCard(card) ? { is: 'card', id: card } : null;
    if (who) return acting.actor(who) ? { is: 'actor', end: who } : null;
    if (!near('.eb-time-scroll') || near('.eb-corner')) return null;
    const end = near('.eb-cast')?.dataset.end as End | undefined, move = near('.eb-move')?.dataset.move, row = near('.eb-item')?.dataset.row, tracked = near('.eb-key-row');
    if (end && move) return { is: 'move', end, id: move };
    if (end && near('.eb-who, .eb-cast-links, .eb-stance')) return { is: 'actor', end };
    if (row && tracked) {
      const lane = tracked.querySelector<HTMLElement>('.eb-key-lane')!, track = lane.dataset.track as TrackId;
      if (near('.eb-key-who')) return { is: 'track', row, track };
      const keys = [...lane.querySelectorAll('.eb-key')], far = keys.map((k) => { const b = k.getBoundingClientRect(); return Math.abs((b.left + b.right) / 2 - x); }), closest = far.indexOf(Math.min(...far));
      const i = near('.eb-key') ? keys.indexOf(near('.eb-key')!) : far[closest] <= 9 ? closest : -1, key = listOf(keying.of(row)?.keys, track)[i], at = o.line.momentAt(row, x);
      // on one of several picked keys it is about all of them
      if (key) return { is: 'keys', row, picks: keying.isPicked(row, track, key.at) ? keying.picksOf(row) : [{ track, at: key.at }] };
      return at === null ? null : { is: 'lane', row, track, at };
    }
    if (row && near('.eb-who, .eb-span, .eb-key-rows')) return { is: 'row', row };
    const at = o.line.timeAt(x, y);
    return at === null ? null : { is: 'time', at, end: end ?? null };
  }
  /** An effect, somebody, or the ground. */
  function onCanvas(clientX: number, clientY: number): On {
    const { left, top } = canvas.getBoundingClientRect(), x = clientX - left, y = clientY - top, { stage } = play, effect = stage && effectAt(studio, stage, x, y, true);
    let best: { on: On; far: number } | null = effect && { on: { is: 'row', row: rowOf(effect.id, null) }, far: effect.far };
    for (const end of studio.preview ? [] : ENDS) {
      const box = acting.actor(end) && stage?.body?.(end);
      if (!box || x < box[0] || x > box[2] || y < box[1] || y > box[3]) continue;
      // the same measure as for effects: a small one before a large one is reached
      const far = Math.hypot(x - (box[0] + box[2]) / 2, y - (box[1] + box[3]) / 2) + 0.35 * Math.hypot(box[2] - box[0], box[3] - box[1]);
      if (!best || far < best.far) best = { on: { is: 'actor', end }, far };
    }
    return best?.on ?? { is: 'stage', ground: stage?.ground?.(x, y) ?? null };
  }

  // the right button also moves the camera, so on the stage it is known only at its end whether it was a click
  let press: { id: number; x: number; y: number } | null = null, finger: number | null = null;
  root.addEventListener('pointerdown', (e) => ((press = null), (finger = e.pointerType === 'touch' ? e.pointerId : null)), true);
  canvas.addEventListener('pointerdown', (e) => { if (isRight(e)) press = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  // (from here on also what lies on it: the end can come to the ring that was pressed)
  // (without a button it is no pull, see camera.ts)
  view.node.addEventListener('pointermove', (e) => { if (press?.id === e.pointerId && e.buttons && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 4) press = null; });
  view.node.addEventListener('pointercancel', () => (press = null));
  view.node.addEventListener('pointerup', (e) => {
    const was = press;
    press = null;
    if (was && !e.shiftKey) open(onCanvas(was.x, was.y), was.x, was.y);
  });
  view.node.addEventListener('pointerdown', (e) => {
    if (!isRight(e) || !(e.target as Element).closest(GRIPS)) return;
    e.stopPropagation();
    canvas.dispatchEvent(new PointerEvent('pointerdown', e));
  }, true);
  root.addEventListener('contextmenu', (e) => {
    const target = e.target as Element, held = finger === null && e.buttons & 1 && !(e.ctrlKey && isMac());
    // a field keeps the browser's own menu, for its words
    if (typing(target) || target.closest('a[href], dialog')) return;
    if (e.timeStamp - byKey < 150) return e.preventDefault();
    if (e.shiftKey) return;
    if (held) return e.preventDefault();
    if (target === canvas || target.closest(GRIPS)) {
      e.preventDefault();
      if (finger === null || target !== canvas) return;
      // the finger is still down, and is not to turn the camera or choose something when it goes
      canvas.dispatchEvent(new PointerEvent('pointercancel', { pointerId: finger, pointerType: 'touch', bubbles: true }));
      return open(onCanvas(e.clientX, e.clientY), e.clientX, e.clientY);
    }
    const on = finger !== null && !target.closest(FOR_FINGERS) ? null : thingAt(target, e.clientX, e.clientY);
    if (!on) return;
    e.preventDefault();
    open(on, e.clientX, e.clientY);
  });

  // ---- without a mouse --------------------------------------------------------------------------------------------------------------
  const isKey = (e: KeyboardEvent): boolean => e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey);
  /** when the key went down or up: some browsers ask for their menu once more then */
  let byKey = -Infinity;
  for (const type of ['keydown', 'keyup'] as const) document.addEventListener(type, (e) => { if (isKey(e)) byKey = e.timeStamp; }, true);
  document.addEventListener('keydown', (e) => {
    const target = e.target as Element | null;
    if (!isKey(e) || e.defaultPrevented || !forTool(root, target) || target?.closest('a[href]')) return;
    e.preventDefault();
    const own = target && root.contains(target) ? ofFocus(target) : null, { on, node } = own ?? chosenThing(), at = node?.getBoundingClientRect(), stage = canvas.getBoundingClientRect();
    if (at?.width) open(on, Math.max(at.left, 0) + 12, Math.min(at.bottom, at.top + 60, innerHeight), true);
    else open(on, stage.left + stage.width / 2, stage.top + stage.height / 2, true);
  });
  function ofFocus(target: Element): { on: On; node: Element | null } | null {
    if (target === canvas) return { on: { is: 'stage', ground: null }, node: null };
    if (target.matches('.eb-ruler')) return { on: { is: 'time', at: Number(target.getAttribute('aria-valuenow')) * 1000, end: null }, node: root.querySelector('.eb-marker-top') };
    const { left, top } = target.getBoundingClientRect(), on = thingAt(target, left, top);
    return on && { on, node: target };
  }
  /** What the key is about while nothing that has a menu has the focus. */
  function chosenThing(): { on: On; node: Element | null } {
    const find = (what: string): Element | null => root.querySelector(`.eb-time-scroll ${what}`), { step, preview, opened, part } = studio, it = keying.subject, stage: On = { is: 'stage', ground: null };
    if (preview) return { on: stage, node: null };
    if (acting.pick) return { on: { is: 'move', ...acting.pick }, node: find(`.eb-move[data-move="${CSS.escape(acting.pick.id)}"]`) };
    if (it && keying.picks.length) return { on: { is: 'keys', row: it.row, picks: keying.picks }, node: find('.eb-key[aria-pressed=true]') };
    const row = step && (opened ? `${step.id}/${part}` : step.id);
    return row && rowSign(row) !== null ? { on: { is: 'row', row }, node: find(`.eb-item[data-row="${CSS.escape(row)}"] .eb-row-name`) } : { on: stage, node: null };
  }

  return {
    card(id, button) {
      const { left, bottom } = button.getBoundingClientRect();
      open({ is: 'card', id }, left, bottom, button.matches(':focus-visible'));
    },
  };
}
