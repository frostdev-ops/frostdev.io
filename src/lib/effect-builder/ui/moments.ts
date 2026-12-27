import type { Moment, Step } from '../types.ts';
import { WORDS, customWord, listOfWords, momentLabel, momentWarning, phrase, shortWords, takesDamage } from '../model/moments.ts';
import { h, pressed, signButton } from './dom.ts';
import { spanOf } from './light.ts';
import type { Binder } from './panel.ts';
import type { Studio } from './state.ts';

type List = 'while' | 'when' | 'until' | 'damage';
const states = Object.keys(WORDS.states), changes = states.filter((s) => s !== 'worn');
const conditions = [...states, ...changes.map((s) => 'not ' + s)];
const events = [...Object.keys(WORDS.when), ...changes.flatMap((s) => [s + '-start', s + '-end'])];
const option = (value: string, title: string) => h('option', { value }, title);

export function plays(studio: Studio, all: Binder, step: () => Step, tryIt: () => void): HTMLElement {
  const { id, moment: m = {} } = step(), kind = studio.itemKind, glider = kind === 'glider';
  const mode = h('select', { 'aria-label': 'Plays' }, option('', 'All the time'), option('while', 'While…'), option('when', 'When…'));
  mode.value = m.when ? 'when' : m.while ? 'while' : '';
  mode.addEventListener('change', () => {
    const moment = mode.value === 'while' ? { while: glider ? 'gliding' : 'combat' }
      : mode.value === 'when' ? glider ? { when: 'gliding-start' } : { when: 'hit', for: 3000 } : undefined;
    studio.editStep({ moment }, undefined, id);
  });
  const play = h('button', { type: 'button', class: 'eb-btn eb-box', on: { click: tryIt } });
  all.also(() => {
    const stop = studio.trying && !step().moment?.for && (!m.when || !!m.until);
    play.textContent = stop ? 'Stop' : 'Try it';
    play.disabled = !!step().off;
    pressed(play, !!studio.trying);
  });
  const panel = h('div', { class: 'eb-plays' }, h('div', { class: 'eb-mode' }, h('label', {}, 'Plays', mode), play));
  const edit = (change: Moment) => {
    const moment = { ...step().moment, ...change };
    if (!takesDamage(moment)) {
      delete moment.damage;
      delete moment.min;
    }
    studio.editStep({ moment }, undefined, id);
  };

  function choice(key: List, label: string, empty?: string) {
    const words = listOfWords(m[key]), state = key === 'while', damage = key === 'damage';
    const list = damage ? Object.keys(WORDS.damage) : state ? conditions : events;
    const show = (word: string) => damage ? WORDS.damage[word as keyof typeof WORDS.damage] : phrase(kind, word);
    const put = (i: number, word: string) => edit({ [key]: shortWords(words.toSpliced(i, 1, ...word ? [word] : [])) });
    const row = (i: number, word: string) => {
      const title = i ? label + ' ' + (i + 1) : label;
      const select = h('select', { 'aria-label': title },
        (empty || words.length > 1) && option('', words.length > 1 ? 'Remove' : empty!),
        list.map((w) => option(w, show(w))), word && word !== 'not worn' && !list.includes(word) && option(word, show(word)),
        !damage && option('+', 'From my mod…'));
      select.value = word;
      const more = h('div', { class: 'eb-extra' });
      const custom = (initial: string) => {
        const field = h('input', { 'aria-label': title + ' from my mod', value: initial, placeholder: 'my-mod:frenzy', spellcheck: 'false' });
        const apply = () => {
          const next = field.value.trim();
          if (customWord(state ? next.replace(/^not /, '') : next)) put(i, next);
          else studio.note({ kind: 'warn', text: 'Give the mod and the name, like my-mod:frenzy.' });
        };
        field.addEventListener('keydown', (e) => { if (e.key === 'Enter') apply(); });
        more.replaceChildren(field, h('button', { type: 'button', class: 'eb-btn eb-box', on: { click: apply } }, 'Use'));
        if (!initial) field.focus();
      };
      select.addEventListener('change', () => {
        if (select.value === '+') custom('');
        else put(i, select.value);
      });
      const next = list.find((w) => !words.includes(w));
      const add = word && i === words.length - 1 && next && signButton('plus', 'Add another ' + label.toLowerCase(), () => put(words.length, next), { class: 'eb-btn eb-box' });
      panel.append(h('div', { class: 'eb-condition' }, h('label', {}, i ? state ? 'and' : 'or' : label, select), add), more);
      if (word.includes(':')) custom(word);
      const threshold = /(health|mana|stamina)<(\d+)/.exec(word);
      if (threshold) {
        const percent = h('input', { type: 'number', min: 1, max: 99, value: threshold[2], 'aria-label': title + ' percent' });
        percent.addEventListener('keydown', (e) => { if (e.key === 'Enter') percent.blur(); });
        percent.addEventListener('change', () => {
          if (percent.checkValidity() && percent.value) put(i, word.replace(/<\d+/, '<' + percent.valueAsNumber));
          else percent.value = threshold[2];
        });
        more.append(h('label', {}, threshold[1], percent, '%'));
      }
    };
    if (!words.length) row(0, '');
    else words.forEach((word, i) => row(i, word));
  }
  function number(key: 'for' | 'cooldown' | 'min', label: string, empty: () => string) {
    const time = key !== 'min', by = time ? 1000 : 1;
    const field = h('input', { type: 'number', min: 0, max: key === 'for' ? 600 : 2147483647 / by, step: 1 / by,
      'aria-label': label + (time ? ', seconds' : ', damage') });
    const sync = () => {
      const v = step().moment?.[key];
      field.value = v === undefined ? '' : String(v / by);
      field.placeholder = empty();
    };
    all.also(() => { if (document.activeElement !== field) sync(); });
    field.addEventListener('change', () => {
      if (!field.checkValidity()) { sync(); return; }
      const n = Math.round(field.valueAsNumber * by);
      edit({ [key]: !field.value || (!n && key !== 'cooldown') ? undefined : key === 'for' ? Math.max(n, 100) : n });
      sync();
    });
    field.addEventListener('keydown', (e) => { if (e.key === 'Enter') field.blur(); });
    return h('label', {}, label, h('span', {}, field, time ? 's' : 'damage'));
  }
  if (m.when) {
    choice('when', 'When');
    const hit = takesDamage(m);
    // an effect without an end stops after three seconds
    const once = () => m.until ? 'Until' : spanOf(studio.library, studio.project, step()).ends === Infinity ? '3' : 'Once';
    panel.append(h('div', { class: 'eb-duration' }, number('for', 'For', once), number('cooldown', 'At most every', () => hit ? '0.2' : 'No wait')));
    if (hit) {
      panel.append(h('div', { class: 'eb-duration eb-min' }, number('min', 'At least', () => 'Any')));
      choice('damage', 'Damage', 'Any');
    }
    choice('until', 'Until', 'No other end');
    choice('while', 'Only while', 'Any time');
  } else if (m.while) choice('while', 'While');
  if (m.while || m.when) panel.append(h('p', { class: 'eb-why' }, momentLabel(kind, m)));
  const warning = momentWarning(kind, m);
  if (warning) panel.append(h('p', { class: 'eb-hint', role: 'status' }, warning));
  return panel;
}
