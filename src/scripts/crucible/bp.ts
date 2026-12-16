// Crucible's blueprint pages: the Blueprint object from the public API (/kiln/crucible/api/v1/blueprints; the Crucible
// repository's Blueprints API), the card both lists use, and the owner's controls (who can open it, remove it).
// Everything from the API is put on the page as text (textContent, attributes), never as HTML.
import { api, ApiError, fmtNum, fmtWhen, h, plural, say } from './api.ts';
import { blueprintPath, bpErrorText, sizeText, visibilityText } from '../../lib/crucibleBlueprints.ts';

export interface Author { id: string; name: string; avatarUrl: string | null }
export interface Blueprint {
  type: 'blueprint'; code: string; name: string; description: string; author: Author; tags: string[];
  size: number[]; cells: number; propCount: number; bytes: number; sha256: string; visibility: 'link' | 'public';
  downloads: number; upvotes: number; comments: number; created: string; updated: string;
  url: string; thumbnail: string; file: string; index?: string;
  // with a session
  upvoted?: boolean; mine?: boolean;
  // the owner's view
  state?: 'link' | 'public' | 'hidden' | 'removed'; underReview?: boolean; expiresAt?: string;
}

export const bpPath = (b: Pick<Blueprint, 'code'>) => blueprintPath(b.code);
export const byline = (b: Pick<Blueprint, 'author'>) => `by ${b.author?.name || 'Anonymous'}`;

/** A blueprint card for a list (the whole card is the blueprint's link). */
export function blueprintCard(b: Blueprint, { extra }: { extra?: Node } = {}) {
  const stats = h('ul', { class: 'c-stats' },
    h('li', { text: `▲ ${fmtNum(b.upvotes)}`, title: plural(b.upvotes, 'upvote') }),
    h('li', { text: plural(b.downloads, 'download') }),
    h('li', { text: plural(b.propCount, 'object') }),
    b.comments ? h('li', { text: plural(b.comments, 'comment') }) : null);
  return h('li', {},
    h('article', { class: 'c-card', 'data-glimmer': '' },
      h('div', { class: 'c-card-media' },
        h('img', { class: 'cover bp', src: b.thumbnail, width: 640, height: 400, alt: '', loading: 'lazy' })),
      h('div', { class: 'body' },
        h('h3', {}, h('a', { href: bpPath(b), text: b.name })),
        h('p', { class: 'by', text: `${byline(b)} · ${fmtWhen(b.created)}` }),
        h('p', { class: 'c-size', text: sizeText(b.size) }),
        b.tags.length ? h('p', { class: 'by', text: b.tags.join(' · ') }) : null,
        stats,
        extra ?? null)));
}

/** The owner's controls: who can open it (listed for everyone, or only by code) and Remove. `changed` gets the new
 *  blueprint, or null once it is removed. */
export function ownerControls(b: Blueprint, changed: (b: Blueprint | null) => void, { eligible = true } = {}) {
  const msg = h('p', { class: 'muted c-status', role: 'status', 'aria-live': 'polite' });
  const state = b.state ?? b.visibility;
  const box = h('div', { class: 'c-owner-box' }, h('p', { class: 'muted', text: visibilityText(state) }));
  const row = h('div', { class: 'c-mine-actions' });
  const run = async (button: HTMLButtonElement, work: () => Promise<void>) => {
    button.disabled = true;
    try { await work(); } catch (e) { say(msg, e instanceof ApiError ? bpErrorText(e) : "That didn't work. Try again in a minute."); } finally { button.disabled = false; }
  };
  if (state === 'removed') {
    box.append(h('p', { class: 'c-note warn', text: 'The Kiln team took this blueprint down. Its code no longer works for anyone.' }));
  } else if (state === 'hidden') {
    box.append(h('p', { class: 'c-note warn', text: 'Hidden while the Kiln team looks at reports about it. Only you can see it until then.' }));
  } else {
    const toPublic = state !== 'public';
    const toggle = h('button', { class: 'c-btn secondary small', type: 'button', text: toPublic ? 'List it for everyone' : 'Only people with the code' });
    toggle.addEventListener('click', () => run(toggle, async () => {
      const r = await api<{ blueprint: Blueprint }>('PATCH', `/blueprints/${encodeURIComponent(b.code)}`, { visibility: toPublic ? 'public' : 'link' });
      changed(r.blueprint);
    }));
    if (toPublic && !eligible) {
      toggle.disabled = true;
      box.append(h('p', { class: 'muted' }, h('a', { href: '/kiln/discord', text: 'Join the Kiln Discord' }), ' to list builds for everyone. Your Discord account also needs to be at least 3 days old.'));
    }
    row.append(toggle);
  }
  const remove = h('button', { class: 'c-btn ghost small', type: 'button', text: 'Remove from Crucible' });
  remove.addEventListener('click', () => run(remove, async () => {
    if (!confirm(`Remove “${b.name}” from Crucible? Its code stops working. Copies people saved keep working for them. This can't be undone.`)) return;
    await api('DELETE', `/blueprints/${encodeURIComponent(b.code)}`);
    changed(null);
  }));
  row.append(remove);
  box.append(row, msg);
  return box;
}
