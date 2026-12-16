// A blueprint's page (/kiln/crucible/blueprints/<code>): the picture, who built it, its size, the Crucible code to open
// it in Kiln Shaper, the file, upvotes, reports and comments; to its owner also who can open it and Remove.
// API: the Crucible repository's Blueprints API (GET /blueprints/<code>, /upvote, /comments; POST /reports).
import { $, api, ApiError, avatar, fmtNum, fmtSize, h, linkified, pageData, say, timeEl } from './api.ts';
import { me } from './account.ts';
import { cannotTakePart, comments, needSignIn } from './comments.ts';
import { type Blueprint, byline, ownerControls } from './bp.ts';
import { BLUEPRINTS, BP_REPORT_REASONS, bpCommunity, bpErrorText, codeFromPath, sizeText, tagLabel, visibilityText } from '../../lib/crucibleBlueprints.ts';
import { move, sparks } from '../kiln/kiln-motion.ts';

interface Data { kind: 'blueprint'; blueprint: Blueprint }

let bp: Blueprint;
const path = () => `/blueprints/${encodeURIComponent(bp.code)}`;

async function start() {
  let d = pageData<Data>();
  if (!d || d.kind !== 'blueprint') {
    // Opened without the service's data (a cached shell): find the blueprint from the address.
    const code = codeFromPath(location.pathname);
    if (code) {
      try { d = { kind: 'blueprint', blueprint: (await api<{ blueprint: Blueprint }>('GET', `/blueprints/${code}`)).blueprint }; } catch { /* below */ }
    }
    if (!d) { gone("We couldn't find that blueprint. It may have been removed; copies people saved keep working for them."); return; }
  }
  bp = d.blueprint;
  render();
  wireCopy();
  wireUpvote();
  wireReport();
  $('c-bp').removeAttribute('aria-busy');
  $('c-side').removeAttribute('inert');
  move($('c-cover').closest('.c-cover-frame') ?? $('c-cover'), { opacity: 0, transform: 'translateY(12px)' }, 260);
  move($('c-side'), { opacity: 0, transform: 'translateY(14px)' }, 280, 60);
  const account = await me();
  if (account) {
    // The signed-in view: whether I upvoted, and whether it is mine.
    try { bp = { ...bp, ...(await api<{ blueprint: Blueprint }>('GET', path())).blueprint }; } catch { /* keep the public view */ }
    render(); // the owner's view may say more (hidden, who can open it); also whether I upvoted
    renderOwner(account.eligible);
  }
  if (bpCommunity(bp)) {
    const c = comments({ path: `${path()}/comments`, ownerId: bp.author.id, report: (id) => openReport('comment', id), noun: 'blueprint' });
    c.renderCompose();
    c.loadComments();
  } else {
    $('c-compose-area').replaceChildren(h('p', { class: 'muted', text: bp.state === 'removed'
      ? 'Comments are closed: the Kiln team took this blueprint down.'
      : 'Comments are closed while the Kiln team looks at reports about this blueprint.' }));
  }
}

function gone(text: string) {
  $('c-bp').removeAttribute('aria-busy');
  $('c-bp').replaceWith(h('section', { class: 'c-empty' },
    h('img', { src: '/projects/crucible/empty.webp', width: 480, height: 360, alt: '' }),
    h('h1', { text: 'This blueprint is not on Crucible' }),
    h('p', { text }),
    h('p', {}, h('a', { class: 'c-btn secondary', href: BLUEPRINTS, text: 'Browse blueprints' }))));
}

function render() {
  document.title = `${bp.name} · Blueprints · Crucible`;
  const cover = $<HTMLImageElement>('c-cover');
  cover.src = bp.thumbnail;
  cover.alt = `Picture of ${bp.name}`;
  say($('c-title'), bp.name);
  $('c-owner').replaceChildren(bp.author?.id ? avatar(bp.author, 28) : '', h('span', { text: byline(bp) }));
  $('c-when').replaceChildren(...(timeEl(bp.created) ? ['shared ', timeEl(bp.created)!] : []));
  $('c-tagsline').replaceChildren(...bp.tags.map((t) => h('li', {}, h('a', { class: 'c-chip', href: `${BLUEPRINTS}?tags=${encodeURIComponent(t)}`, text: tagLabel(t) }))));
  say($('c-code'), bp.code);
  const file = $<HTMLAnchorElement>('c-file');
  file.href = bp.file;
  file.setAttribute('download', `${bp.code}.kschem`);
  setUpvote(Boolean(bp.upvoted), bp.upvotes);
  // upvotes, comments and reports work on link-only blueprints too; not on a hidden or taken-down one (owner's view)
  const open = bpCommunity(bp);
  $('c-upvote').hidden = !open;
  $('c-report').hidden = !open;
  const facts: [string, Node | string][] = [
    ['Size', sizeText(bp.size)],
    ['Blocks', fmtNum(bp.cells)],
    ['Objects', fmtNum(bp.propCount)],
    ['File', fmtSize(bp.bytes)],
    ['Downloads', fmtNum(bp.downloads)],
    ['Updated', timeEl(bp.updated) ?? ''],
  ];
  if ((bp.state ?? bp.visibility) !== 'public') facts.push(['Who can open it', visibilityText(bp.state ?? bp.visibility)]);
  $('c-facts').replaceChildren(...facts.flatMap(([k, v]) => [h('dt', { text: k }), h('dd', {}, v)]));
  const body = $('c-body');
  body.replaceChildren();
  if (bp.description?.trim()) body.append(linkified(bp.description));
  else body.append(h('p', { class: 'muted', text: 'The builder has not written about this build.' }));
}

function renderOwner(eligible: boolean) {
  const area = $('c-owner-area');
  if (!bp.mine) { area.hidden = true; return; }
  area.hidden = false;
  area.replaceChildren(h('strong', { text: 'Your blueprint' }), ownerControls(bp, (next) => {
    if (!next) { gone('You removed this blueprint. Copies people saved keep working for them.'); return; }
    // listing changes what the page offers (upvotes, comments): load it again
    location.reload();
  }, { eligible }));
}

function wireCopy() {
  const msg = $('c-copied');
  const copy = async (text: string, done: string) => {
    try { await navigator.clipboard.writeText(text); say(msg, done); } catch { say(msg, `Copy this: ${text}`); }
  };
  const copyCodeBtn = $('c-copy-code');
  const copyLinkBtn = $('c-copy-link');
  copyCodeBtn.addEventListener('click', () => { sparks(copyCodeBtn); copy(bp.code, 'Crucible code copied. Paste it in Kiln Shaper under Blueprints.'); });
  copyLinkBtn.addEventListener('click', () => { sparks(copyLinkBtn); copy(new URL(`${BLUEPRINTS}/${bp.code}`, location.origin).href, 'Link copied.'); });
}

// ---- upvotes ------------------------------------------------------------------------------------------------------
function setUpvote(on: boolean, n: number) {
  const b = $('c-upvote');
  b.setAttribute('aria-pressed', String(on));
  b.title = on ? 'Take back your upvote' : 'Upvote this blueprint';
  say($('c-upvote-word'), on ? 'Upvoted' : 'Upvote');
  say($('c-upvotes'), fmtNum(n));
}

function wireUpvote() {
  const b = $<HTMLButtonElement>('c-upvote');
  b.addEventListener('click', async () => {
    const msg = $('c-upvote-msg');
    const a = await me();
    if (!a) return needSignIn(msg, 'upvote');
    const why = cannotTakePart(a);
    if (why) return msg.replaceChildren(...why);
    const on = b.getAttribute('aria-pressed') !== 'true';
    b.disabled = true;
    try {
      const r = await api<{ upvoted: boolean; upvotes: number }>(on ? 'POST' : 'DELETE', `${path()}/upvote`);
      setUpvote(r.upvoted, r.upvotes);
      if (r.upvoted) sparks(b);
      say(msg, r.upvoted ? 'Upvoted.' : 'Upvote taken back.');
    } catch (e) { say(msg, e instanceof ApiError ? bpErrorText(e) : "That didn't work. Try again in a minute."); } finally { b.disabled = false; }
  });
}

// ---- reports ------------------------------------------------------------------------------------------------------
let reportTarget: { type: 'blueprint' | 'comment'; id: string } = { type: 'blueprint', id: '' };
function openReport(type: 'blueprint' | 'comment', id: string) {
  reportTarget = { type, id };
  say($('c-report-title'), type === 'blueprint' ? 'Report this blueprint' : 'Report this comment');
  say($('c-report-error'), '');
  $<HTMLFormElement>('c-report-form').reset();
  $<HTMLDialogElement>('c-report-dialog').showModal();
}
function wireReport() {
  $('c-report-reasons').append(...BP_REPORT_REASONS.map(([value, label], i) =>
    h('label', {}, h('input', { type: 'radio', name: 'reason', value, required: i === 0 }), ` ${label}`)));
  $('c-report').addEventListener('click', async () => {
    if (!(await me())) return needSignIn($('c-upvote-msg'), 'report a blueprint');
    openReport('blueprint', bp.code);
  });
  $('c-report-send').addEventListener('click', async () => {
    const f = $<HTMLFormElement>('c-report-form');
    const fd = new FormData(f);
    const reason = String(fd.get('reason') ?? '');
    if (!reason) { say($('c-report-error'), 'Choose what is wrong.'); f.querySelector<HTMLInputElement>('input[name="reason"]')?.focus(); return; }
    try {
      const r = await api<{ duplicate: boolean; hidden: boolean }>('POST', '/reports', { target: reportTarget, reason, text: String(fd.get('text') ?? '') });
      $<HTMLDialogElement>('c-report-dialog').close();
      say($('c-upvote-msg'), r.duplicate ? 'You reported this already. The Kiln team will look at it.' : 'Thanks. The Kiln team will look at your report.');
    } catch (e) { say($('c-report-error'), e instanceof ApiError ? bpErrorText(e) : 'The report could not be sent.'); }
  });
}

start();
