// A creator's packs: their public packs, and to the creator themself also the packs they shared by link.
import { $, api, h, packCard, pageData, type Pack, plural, say, type User, avatar, fmtWhen } from './api.ts';
import { me } from './account.ts';
import { animateSwitch, bindGlimmer } from '../kiln/kiln-motion.ts';

interface Data { kind: 'creator'; user: User; packs: Pack[] }

async function start() {
  let d = pageData<Data>();
  const id = /\/u\/(\d{17,20})\/?$/.exec(location.pathname)?.[1];
  if (!d && id) { try { d = { kind: 'creator', ...(await api<{ user: User; packs: Pack[] }>('GET', `/users/${id}/packs`)) }; } catch { /* below */ } }
  if (!d) { say($('c-creator-name'), 'This creator is not on Crucible'); $('c-results').closest('section')?.querySelector('h2')?.setAttribute('hidden', ''); return; }
  document.title = `Modpacks by ${d.user.name} · Crucible`;
  say($('c-creator-name'), d.user.name);
  $('c-avatar').replaceWith(Object.assign(avatar(d.user, 128), { id: 'c-avatar' }));
  const up = d.packs.reduce((n, p) => n + p.upvotes, 0), inst = d.packs.reduce((n, p) => n + p.installs, 0);
  say($('c-creator-stats'), `${plural(d.packs.length, 'public pack')} · ${plural(up, 'upvote')} · ${plural(inst, 'install')}`);
  const resultsList = $('c-results');
  resultsList.replaceChildren(...d.packs.map((p) => packCard(p)));
  bindGlimmer(resultsList);
  if (d.packs.length) animateSwitch(resultsList.children, 0, { duration: 240, stagger: 24, maxStaggerIndex: 12 });
  $('c-empty').hidden = d.packs.length > 0;
  const account = await me();
  if (account && account.id === d.user.id) {
    $('c-empty-own').hidden = false;
    $('c-empty-own-actions').hidden = false;
    try {
      const mine = (await api<{ packs: Pack[] }>('GET', '/me/packs')).packs.filter((p) => p.visibility !== 'public');
      if (mine.length) {
        $('c-mine').hidden = false;
        const mineList = $('c-mine-list');
        mineList.replaceChildren(...mine.map((p) => packCard(p, { extra: p.expiresAt ? h('p', { class: 'muted', text: `Deleted ${fmtWhen(p.expiresAt)} unless someone installs it or you update it.` }) : undefined })));
        bindGlimmer(mineList);
        animateSwitch(mineList.children, 0, { duration: 230, stagger: 24, maxStaggerIndex: 10 });
      }
    } catch { /* only the public list */ }
  }
}
start();
