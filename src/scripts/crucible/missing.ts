// The not-found page: the bar, and words that fit what was asked for (a pack, a blueprint, or a creator's page).
import './account.ts';
import { say } from './api.ts';

const words = (title: string, heading: string, text: string, link?: [string, string]) => {
  document.title = title;
  say(document.getElementById('c-missing-h'), heading);
  say(document.getElementById('c-missing-text'), text);
  const a = document.querySelector<HTMLAnchorElement>('[data-page="missing"] .c-empty a.c-btn');
  if (a && link) { a.href = link[0]; say(a, link[1]); }
};

if (/^\/kiln\/crucible\/u\//.test(location.pathname)) {
  words('Creator not found · Crucible', 'This creator is not on Crucible', "We couldn't find this creator. The link may be wrong, or they deleted their packs.");
} else if (/^\/kiln\/crucible\/blueprints(\/|$)/.test(location.pathname)) {
  words('Blueprint not found · Crucible', 'This blueprint is not on Crucible',
    "We couldn't find that blueprint. Check the code: blueprint codes look like KS-7H2K-9M3P. A blueprint that was removed is gone from here, but copies people saved keep working for them.",
    ['/kiln/crucible/blueprints', 'Browse blueprints']);
}
