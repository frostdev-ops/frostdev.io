// One quiet line about the program for the desktop, under the shelf. Sent away once, it stays away.
import { h, signButton } from './dom.ts';
import { desktopSentAway, sendDesktopAway } from './keep.ts';

export function desktopLine(page: string | null): HTMLElement {
  const node = h('p', { class: 'eb-desktop', hidden: !page || desktopSentAway() }, h('span', {}, h('a', { href: page ?? '' }, 'Glimmer for desktop'), ' is faster and shows your own character.'), signButton('close', 'Don’t show this again', () => (sendDesktopAway(), (node.hidden = true))));
  return node;
}
