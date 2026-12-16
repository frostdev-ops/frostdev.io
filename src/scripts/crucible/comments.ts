// Comments on a Crucible page, a pack's or a blueprint's (DESIGN.md 7): one level of replies, edit and delete your own,
// report someone else's, and pin and hide for the page's owner. Posting and listing go to the page's own comments
// address (`/packs/<id>/comments`, `/blueprints/<code>/comments`); edit, delete, pin and hide are Crucible's shared
// `/comments/<id>` routes. Text from people is only ever set as text.
import { $, type Account, api, ApiError, avatar, type Comment, failed, h, linkified, say, signInUrl, timeEl } from './api.ts';
import { me } from './account.ts';
import { move } from '../kiln/kiln-motion.ts';

export function needSignIn(msgEl: HTMLElement, what: string) {
  msgEl.replaceChildren(h('a', { href: signInUrl(), text: 'Sign in with Discord' }), ` to ${what}.`);
}

/** Why a signed-in account can't upvote or comment (null when it can). */
export function cannotTakePart(a: Account): (Node | string)[] | null {
  if (a.banned) return ['This account can no longer upvote or comment on Crucible.'];
  if (!a.eligible) return [h('a', { href: '/kiln/discord', text: 'Join the Kiln Discord' }), ' to upvote and comment. Your Discord account also needs to be at least 3 days old.'];
  return null;
}

export interface CommentsOn {
  /** The page's comments address under the API, e.g. `/packs/<id>/comments`. */
  path: string;
  /** The page owner's account id (their comments say "creator"; they may pin and hide). */
  ownerId: string;
  /** Opens the report dialog for a comment. */
  report: (commentId: string) => void;
  /** What the page is, for the owner's Hide button: "pack" or "blueprint". */
  noun: string;
}

/** The comments section (#c-compose-area, #c-comments, #c-more-comments) for one page. */
export function comments({ path, ownerId, report, noun }: CommentsOn) {
  let commentsPage = 1;

  async function renderCompose() {
    const area = $('c-compose-area');
    const account = await me();
    if (!account) {
      area.replaceChildren(h('p', { class: 'muted' }, h('a', { href: signInUrl(), text: 'Sign in with Discord' }), ' to comment. Comments show your Discord name and avatar.'));
      return;
    }
    const why = cannotTakePart(account);
    if (why) {
      area.replaceChildren(h('p', { class: 'c-note' }, ...why));
      return;
    }
    area.replaceChildren(composer({ label: 'Write a comment', onSend: async (text) => { await api('POST', path, { text }); commentsPage = 1; await loadComments(); } }));
  }

  function composer({ label, initial = '', onSend, onCancel }: { label: string; initial?: string; onSend: (t: string) => Promise<void>; onCancel?: () => void }) {
    const id = `c-ta-${Math.random().toString(36).slice(2, 8)}`;
    const ta = h('textarea', { id, maxlength: 2000, rows: 3, 'aria-describedby': `${id}-n ${id}-e` });
    ta.value = initial;
    const count = h('span', { class: 'muted', id: `${id}-n`, text: `${initial.length} / 2000` });
    const err = h('p', { class: 'c-error', id: `${id}-e`, role: 'alert' });
    const send = h('button', { class: 'c-btn primary small', type: 'submit', text: 'Post' });
    ta.addEventListener('input', () => say(count, `${ta.value.length} / 2000`));
    const form = h('form', { class: 'c-compose' }, h('label', { for: id, text: label }), ta,
      h('div', { class: 'row' }, count, h('span', {}, onCancel ? h('button', { class: 'c-btn ghost small', type: 'button', text: 'Cancel', onclick: onCancel }) : null, ' ', send)), err);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!ta.value.trim()) { say(err, 'Write something first.'); ta.focus(); return; }
      send.disabled = true;
      try { await onSend(ta.value); ta.value = ''; say(count, '0 / 2000'); say(err, ''); } catch (x) { say(err, x instanceof ApiError ? x.message : 'Your comment could not be posted.'); } finally { send.disabled = false; }
    });
    return form;
  }

  async function loadComments() {
    const ol = $('c-comments');
    let r: { comments: Comment[]; more: boolean };
    try { r = await api('GET', `${path}?page=${commentsPage}`); } catch (e) {
      const box = h('li', { class: 'c-plain' }, failed(e instanceof ApiError ? e.message : "Comments couldn't be loaded.", () => { box.remove(); loadComments(); }));
      if (commentsPage === 1) ol.replaceChildren(box); else { commentsPage--; ol.append(box); }
      return;
    }
    const account = await me();
    const nodes = r.comments.map((c) => commentNode(c, account, false));
    if (commentsPage === 1) ol.replaceChildren(...nodes); else ol.append(...nodes);
    if (nodes.length) {
      nodes.forEach((node, i) => move(node, { opacity: 0, transform: 'translateY(10px)' }, 220, Math.min(i, 8) * 22));
    }
    if (commentsPage === 1 && !nodes.length) ol.replaceChildren(h('li', { class: 'muted c-plain', text: 'No comments yet.' }));
    const more = $<HTMLButtonElement>('c-more-comments');
    more.hidden = !r.more;
    more.onclick = () => { commentsPage++; loadComments(); };
  }

  function commentNode(c: Comment, account: Account | null, isReply: boolean): HTMLElement {
    const viewer = account?.id ?? null;
    const owner = viewer !== null && viewer === ownerId;
    const canWrite = Boolean(account && !cannotTakePart(account));
    const li = h('li', { class: `c-comment${c.pinned ? ' pinned' : ''}`, id: `comment-${c.id}` });
    const text = h('p', { class: 'text' });
    if (c.deleted) text.append(h('em', { class: 'muted', text: 'This comment was deleted.' }));
    else text.append(linkified(c.text ?? '', { paragraphs: false }));
    const actions = h('div', { class: 'actions' });
    const reload = async () => { await loadComments(); };
    const act = (label: string, fn: () => unknown, aria?: string) => actions.append(h('button', { type: 'button', text: label, 'aria-label': aria, onclick: fn }));
    const who = c.author?.name ?? 'someone';
    if (!c.deleted && viewer) {
      if (!isReply && canWrite) act('Reply', () => {
        const box = li.querySelector('.c-reply-box') ?? li.appendChild(h('div', { class: 'c-reply-box' }));
        const form = composer({ label: `Reply to ${who}`, onSend: async (t) => { await api('POST', path, { text: t, parent: c.id }); await reload(); }, onCancel: () => box.replaceChildren() });
        box.replaceChildren(form);
        form.querySelector('textarea')?.focus();
      }, `Reply to ${who}`);
      if (c.mine) {
        act('Edit', () => {
          const form = composer({ label: 'Edit your comment', initial: c.text ?? '', onSend: async (t) => { await api('PATCH', `/comments/${c.id}`, { text: t }); await reload(); }, onCancel: () => form.replaceWith(text) });
          text.replaceWith(form);
          form.querySelector('textarea')?.focus();
        });
        act('Delete', async () => { if (confirm('Delete your comment? This cannot be undone.')) { await api('DELETE', `/comments/${c.id}`).catch(() => {}); await reload(); } });
      } else act('Report', () => report(c.id), `Report the comment by ${who}`);
      if (owner) {
        if (!isReply) act(c.pinned ? 'Unpin' : 'Pin', async () => { await api('POST', `/comments/${c.id}/pin`, { pinned: !c.pinned }).catch(() => {}); await reload(); });
        act(c.hidden ? 'Show' : 'Hide', async () => { await api('POST', `/comments/${c.id}/hide`, { hidden: !c.hidden }).catch(() => {}); await reload(); }, c.hidden ? 'Show this comment to everyone' : `Hide this comment on your ${noun}`);
      }
    }
    li.append(
      h('div', { class: 'meta' }, c.author ? avatar(c.author, 26) : null, h('strong', { text: c.deleted ? 'deleted' : who }),
        c.author && c.author.id === ownerId ? h('span', { class: 'c-chip kiln', text: 'creator' }) : null,
        timeEl(c.created), c.edited ? h('span', { text: '(edited)' }) : null,
        c.pinned ? h('span', { class: 'c-chip warn', text: 'pinned' }) : null,
        c.hidden ? h('span', { class: 'c-chip', text: 'hidden from others' }) : null),
      text, actions);
    if (c.replies?.length) li.append(h('ol', { class: 'c-replies', 'aria-label': `Replies to ${who}` }, ...c.replies.map((r) => commentNode(r, account, true))));
    return li;
  }

  return { renderCompose, loadComments };
}
