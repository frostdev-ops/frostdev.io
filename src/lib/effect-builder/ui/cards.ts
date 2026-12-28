// A field of cards that needs only one stop of the Tab key: arrow keys go from card to card, Enter takes the first action, + the second.
import { fill, h, icon, pressed } from './dom.ts';
import type { IconName } from './icons.ts';

export interface Card {
  id: string;
  name: string;
  /** the words behind the name, for the tooltip and the screen reader */
  about: string;
  picture: () => HTMLElement;
  note?: string;
  on?: boolean;
  press(): void;
  /** the round button that comes with the pointer */
  add?: { label: string; run(): void; sign?: IconName };
  /** a second one beside it, for everything else */
  more?: { label: string; run(button: HTMLElement): void };
  /** it can be pulled onto the time line */
  pulls?: boolean;
}
export interface Cards {
  node: HTMLElement;
  show(cards: readonly Card[], empty?: Node | string): void;
  mark(id: string | null): void;
}
export function cards(o: { label: string; columns: 1 | 2 | 3; verb: string; pull?(card: Card, event: PointerEvent, node: HTMLElement): void }): Cards {
  const node = h('div', { class: `eb-grid eb-by${o.columns}`, role: 'list', 'aria-label': o.label });
  let now: { card: Card; main: HTMLButtonElement; round: HTMLButtonElement[]; node: HTMLElement }[] = [];
  const reach = (at: number, focus = true) => {
    now.forEach((c, i) => {
      c.main.tabIndex = i === at ? 0 : -1;
      for (const b of c.round) b.tabIndex = i === at ? 0 : -1;
    });
    if (focus) now[at]?.main.focus();
  };
  const make = (card: Card, i: number) => {
    const main = h('button', { type: 'button', class: 'eb-pic', 'aria-label': `${o.verb} ${card.name}. ${card.about}`, 'data-tip': card.about, tabindex: i ? -1 : 0 }, card.picture());
    if (card.on !== undefined) pressed(main, card.on);
    const button = (name: string, label: string, sign: IconName, run: (button: HTMLElement) => void): HTMLButtonElement => {
      const node = h('button', { type: 'button', class: name, 'aria-label': label, 'data-tip': label, tabindex: i ? -1 : 0, on: { click: () => run(node) } }, icon(sign));
      return node;
    };
    const { add, more } = card, round = [...(add ? [button('eb-plus', add.label, add.sign ?? 'plus', () => add.run())] : []), ...(more ? [button('eb-plus eb-more', more.label, 'more', more.run)] : [])];
    const one = h('div', { class: more ? 'eb-card eb-has-more' : 'eb-card', role: 'listitem', 'data-id': card.id }, main, round, h('span', { class: 'eb-nm', 'aria-hidden': 'true' }, h('span', {}, card.name), card.note ? h('i', {}, card.note) : null), h('p', { class: 'eb-about', 'aria-hidden': 'true' }, card.about));
    let pulled = false;
    // the name and the words under the picture are pressed and pulled as the picture is
    const beside = (e: Event) => round.some((b) => b.contains(e.target as Node));
    one.addEventListener('click', (e) => { if (!beside(e)) pulled ? (pulled = false) : card.press(); });
    if (card.add && !card.add.sign) one.addEventListener('dblclick', (e) => beside(e) || card.add!.run());
    main.addEventListener('focus', () => reach(now.findIndex((c) => c.main === main), false));
    main.addEventListener('keydown', (e) => {
      const at = now.findIndex((c) => c.main === main), wide = columns();
      const to = { ArrowLeft: at - 1, ArrowRight: at + 1, ArrowUp: at - wide, ArrowDown: at + wide, Home: 0, End: now.length - 1 }[e.key];
      if (to !== undefined) {
        if (to >= 0 && to < now.length) reach(to);
      } else if (card.add && (e.key === '+' || e.key === 'Insert')) card.add.run();
      else return;
      e.preventDefault();
      e.stopPropagation();
    });
    if (card.pulls && o.pull)
      one.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || e.pointerType === 'touch' || beside(e)) return;
        const start = e;
        const move = (m: PointerEvent) => {
          if (Math.hypot(m.clientX - start.clientX, m.clientY - start.clientY) < 7) return;
          stop();
          pulled = true;
          setTimeout(() => addEventListener('pointerup', () => setTimeout(() => (pulled = false)), { once: true }));
          o.pull!(card, m, one);
        };
        const stop = () => {
          removeEventListener('pointermove', move);
          removeEventListener('pointerup', stop);
        };
        addEventListener('pointermove', move);
        addEventListener('pointerup', stop);
      });
    return { card, main, round, node: one };
  };
  const columns = () => {
    const top = now[0]?.node.offsetTop;
    const next = now.findIndex((c) => c.node.offsetTop !== top);
    return next < 1 ? 1 : next;
  };
  return {
    node,
    show(list, empty) {
      now = list.map(make);
      fill(node, now.map((c) => c.node), list.length ? null : h('div', { class: 'eb-none', role: 'status' }, empty ?? 'Nothing found.'));
      node.scrollTop = 0;
    },
    mark(id) {
      for (const c of now) {
        c.node.classList.toggle('eb-on', c.card.id === id);
        if (c.card.on !== undefined) pressed(c.main, c.card.id === id);
      }
    },
  };
}
