// The bar under the time line while the chosen row shows its keyframes. With nothing picked it offers motions to start from; with a key picked
// it is about that key: when, how much, and how it goes on from there.
import type { Ease } from '../types.ts';
import { eased } from '../model/keys.ts';
import { round } from '../model/values.ts';
import { colorField } from './controls/color.ts';
import { namedNumber } from './controls/number.ts';
import { fill, h, icon, perFrame, pressed, s, signButton } from './dom.ts';
import type { Subject } from './keying.ts';
import { binder } from './panel.ts';
import { presetPicture } from './preset-picture.ts';
import { PRESETS } from './presets.ts';
import type { Studio } from './state.ts';
import { EASES, listOf, numbersOf, trackOf, type Value } from './tracks.ts';

/** The way from one key to the next as a small picture. */
export function easePicture(ease: Ease): SVGSVGElement {
  const X = (u: number) => 4 + u * 18, Y = (v: number) => 17 - v * 12;
  const d = ease === 'hold' ? `M${X(0)} ${Y(0)}H${X(0.75)}V${Y(1)}H${X(1)}` : Array.from({ length: 17 }, (_, i) => `${i ? 'L' : 'M'}${round(X(i / 16), 1)} ${round(Y(eased(ease, i / 16)), 1)}`).join('');
  return s('svg', { class: 'eb-ease', viewBox: '0 0 26 22', 'aria-hidden': 'true' }, s('path', { d }), s('circle', { cx: X(0), cy: Y(0), r: 1.9 }), s('circle', { cx: X(1), cy: Y(1), r: 1.9 }));
}

export function presetTiles(studio: Studio, named: boolean): HTMLElement {
  return h('div', { class: named ? 'eb-presets' : 'eb-presets eb-presets-small', role: 'group', 'aria-label': 'Motions to start from' },
    PRESETS.map((p) => h('button', { type: 'button', 'aria-label': `${p.name}: ${p.about}`, 'data-tip': named ? p.about : `${p.name}: ${p.about.charAt(0).toLowerCase()}${p.about.slice(1)}`, on: { click: () => studio.keying.preset(p) } }, presetPicture(p), named ? h('span', { 'aria-hidden': 'true' }, p.name) : null)));
}

export function keyBar(studio: Studio): HTMLElement {
  const { keying } = studio;
  // where the bar above has no room for it
  const record = recordButton(studio);
  const node = h('div', { class: 'eb-key-bar', role: 'toolbar', 'aria-label': 'Keyframes', hidden: true });
  const several = signButton('several', 'Pick several keys: touch them one after the other, or pull over them', () => {
    keying.several = !keying.several;
    studio.touched();
  }, { class: 'eb-key-act eb-for-fingers' });
  let refresh = () => {};
  let last = '';

  const subject = (): Subject => keying.subject!;
  const act = (name: 'copy' | 'trash' | 'paste', label: string, work: () => void) => signButton(name, label, work, { class: 'eb-key-act' });
  function nothingPicked(): (Node | null)[] {
    const paste = keying.clip?.kind === subject().kind ? act('paste', 'Paste the copied keys at the marker', () => keying.paste()) : null;
    return [h('span', { class: 'eb-key-title' }, 'Start with'), presetTiles(studio, false), h('span', { class: 'eb-key-acts' }, paste, several, record)];
  }
  function picked(): (Node | null)[] {
    const { bind, also, refresh: again } = binder();
    const it = subject(), one = keying.picks.length === 1 ? keying.picks[0] : null;
    const eases = EASES.map((e) => ({ id: e.id, button: h('button', { type: 'button', 'aria-label': e.about, 'data-tip': e.about, on: { click: () => keying.ease(e.id) } }, easePicture(e.id)) }));
    const all = () => keying.picks.flatMap((p) => {
      const list = listOf(keying.of(it.row)?.keys, p.track), i = list.findIndex((k) => k.at === p.at);
      return i < 0 ? [] : [{ key: list[i], last: i === list.length - 1 }];
    });
    also(() => {
      const now = all(), rest = now.filter((x) => !x.last), said = new Set((rest.length ? rest : now).map((x) => x.key.ease ?? 'line'));
      for (const { id, button } of eases) {
        pressed(button, rest.length > 0 && said.size === 1 && said.has(id));
        button.disabled = !rest.length;
      }
    });
    const fields: (Node | null)[] = [];
    if (one) {
      const t = trackOf(it.kind, one.track), here = () => all()[0]?.key;
      const set = (to: Value, key: string) => {
        const now = keying.of(it.row), pick = keying.picks[0];
        if (now && pick) keying.set(now, pick.track, pick.at, to, key);
      };
      const done = () => studio.settle();
      const by = it.kind === 'step' ? 1000 : 0.01;
      fields.push(bind(namedNumber({ label: 'At', tip: it.kind === 'step' ? 'Seconds after the effect began' : 'How far through its life the sprite is', unit: it.kind === 'step' ? 's' : '%', step: it.kind === 'step' ? 0.05 : 1, min: 0, max: it.kind === 'step' ? 600 : 100, done,
        change(v) {
          const now = keying.of(it.row), pick = keying.picks[0];
          if (now && pick) keying.move({ it: now, picks: [pick] }, v * by - pick.at, 'at');
        } }), () => round((here()?.at ?? 0) / by, 3)));
      if (!t.fields.length) fields.push(bind(colorField({ label: 'Color of this key', change: (hex) => set(hex, 'color'), done }), () => String(here()?.to ?? '#ffffff')));
      t.fields.forEach((f, i) => {
        const much = f.by ?? 1;
        fields.push(bind(namedNumber({ label: f.label, tip: f.tip, unit: f.unit === '×' ? '×' : f.unit, step: f.step, min: f.min * much, max: Math.min(f.max * much, 3600), done, change(v) {
          const now = numbersOf(here()?.to ?? t.usual);
          set(t.fields.length > 1 ? now.map((x, k) => (k === i ? v / much : x)) : v / much, f.label);
        } }), () => round((numbersOf(here()?.to ?? t.usual)[i] ?? 0) * much, 3)));
      });
    }
    refresh = again;
    const title = one ? trackOf(it.kind, one.track).name : `${keying.picks.length} keys`;
    return [h('b', { class: 'eb-key-title' }, title), fields.length ? h('div', { class: 'eb-key-fields' }, fields) : null, h('div', { class: 'eb-eases', role: 'group', 'aria-label': 'How it goes on to the next key' }, eases.map((e) => e.button)),
      h('span', { class: 'eb-key-acts' }, act('copy', one ? 'The same key again at the marker' : 'The same keys again at the marker', () => keying.double()), act('trash', one ? 'Remove this key' : 'Remove these keys', () => keying.removePicked()), several)];
  }

  const draw = () => {
    const it = keying.subject, there = it !== null && keying.isOpen(it.row) && !studio.preview;
    node.hidden = !there;
    if (!there) return void (last = '');
    const picks = keying.picksOf(it.row), say = [it.row, picks.length, picks.length === 1 ? picks[0].track : '', keying.clip?.kind].join('|');
    pressed(several, keying.several);
    if (say !== last) {
      const held = node.contains(document.activeElement) ? document.activeElement!.getAttribute('aria-label') : null;
      last = say;
      refresh = () => {};
      fill(node, picks.length ? picked() : nothingPicked());
      if (held) node.querySelector<HTMLElement>(`[aria-label="${CSS.escape(held)}"]`)?.focus({ preventScroll: true });
    }
    refresh();
  };
  const later = perFrame(draw);
  studio.on('project', later);
  studio.on('choice', later);
  studio.on('preview', later);
  return node;
}
/** "Record": what one moves or turns becomes a key at the marker. */
export function recordButton(studio: Studio): HTMLButtonElement {
  const button = h('button', { type: 'button', class: 'eb-record', 'aria-label': 'Record', 'aria-pressed': 'false', 'aria-keyshortcuts': 'K', 'data-tip': 'Record: what you move or change now becomes a key at the marker', on: { click: () => studio.keying.record(!studio.keying.recording) } }, icon('record'), h('span', {}, 'Record'));
  studio.on('choice', () => pressed(button, studio.keying.recording));
  return button;
}
