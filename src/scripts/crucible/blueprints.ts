// Blueprints on Crucible (/kiln/crucible/blueprints): browse and search listed blueprints (words, tags, sort; the query
// lives in the address so a search can be shared and Back works), share a build's file for everyone, and your own
// blueprints with who can open them. API: the Crucible repository's Blueprints API (GET/POST /blueprints, GET /me).
import { $, api, ApiError, h, pageData, say, signInUrl, skeletonCards } from './api.ts';
import { me } from './account.ts';
import { type Blueprint, blueprintCard, bpPath, ownerControls } from './bp.ts';
import { animateSwitch, bindGlimmer, move, sparks } from '../kiln/kiln-motion.ts';
import {
  BP_BEST, BP_FILTER_KEYS, BP_MAX_FILE, BP_MAX_PICTURE, BP_SORTS, BP_TAGS, bpCleanState, bpCountLine, bpEmpty, bpErrorText, bpSortSent, bpSortShown, isPng, readBlueprintFile, tagLabel, toBase64,
} from '../../lib/crucibleBlueprints.ts';

interface Results { blueprints: Blueprint[]; page: number; more: boolean; tags?: string[] }

const KEYS = BP_FILTER_KEYS;
type State = Record<(typeof KEYS)[number], string>;
const form = $<HTMLFormElement>('c-facets');
const list = $('c-results');
const more = $<HTMLButtonElement>('c-more');
const sort = $<HTMLSelectElement>('c-sort');
let page = 1;
let seq = 0;

// Best match: with words and no sort chosen, Crucible ranks the best matches first; the option hides without words
const best = h('option', { value: BP_BEST[0], text: BP_BEST[1] });
sort.append(best);
for (const [value, label] of BP_SORTS) sort.append(h('option', { value, text: label }));
const qIn = $<HTMLInputElement>('c-q');
let sortChosen = false; // a sort the person picked stays picked while the words change
function syncSort() {
  const q = qIn.value.trim();
  best.hidden = best.disabled = !q;
  if (!q && sort.value === BP_BEST[0]) sort.value = 'top';
  else if (q && !sortChosen) sort.value = BP_BEST[0];
}
const chip = (type: 'checkbox' | 'radio', name: string, value: string, label: string, extra: Record<string, unknown> = {}) =>
  h('label', {}, h('input', { type, name, value, ...extra }), h('span', { text: label }));
$('c-tags').append(...BP_TAGS.map((t) => chip('checkbox', 'tag', t, tagLabel(t))));

function readState(): State {
  // unknown values are left out, as Crucible does for the page (never a failed load)
  const p = new URL(location.href).searchParams;
  return bpCleanState(Object.fromEntries(KEYS.map((k) => [k, (p.get(k) ?? '').slice(0, 400)])));
}

function writeForm(s: State) {
  qIn.value = s.q;
  sortChosen = Boolean(s.sort);
  best.hidden = best.disabled = !s.q;
  sort.value = bpSortShown(s);
  const tags = new Set(s.tags.split(',').filter(Boolean));
  form.querySelectorAll<HTMLInputElement>('input[name="tag"]').forEach((i) => { i.checked = tags.has(i.value); });
}

function formState(): State {
  const fd = new FormData(form);
  return {
    q: qIn.value.trim().slice(0, 200),
    tags: fd.getAll('tag').map(String).slice(0, 8).join(','),
    sort: bpSortSent(sort.value, qIn.value.trim()),
  };
}

const query = (s: State, p = 1) => {
  const u = new URLSearchParams();
  for (const k of KEYS) if (s[k]) u.set(k, s[k]);
  if (p > 1) u.set('page', String(p));
  return u.toString();
};

let retry: () => void = () => {};
async function load(s: State, { append = false } = {}) {
  const my = ++seq;
  $('c-failed').hidden = true;
  if (!append) {
    page = 1;
    list.setAttribute('aria-busy', 'true');
    list.replaceChildren(...skeletonCards(6));
    $('c-empty').hidden = true;
    more.hidden = true;
    $('c-count').classList.remove('visually-hidden');
    say($('c-count'), 'Loading blueprints…');
  } else more.disabled = true;
  let r: Results;
  try {
    const qs = query(s, page);
    r = await api<Results>('GET', `/blueprints${qs ? `?${qs}` : ''}`);
  } catch (e) {
    if (my !== seq) return;
    list.removeAttribute('aria-busy');
    more.disabled = false;
    if (append) { page--; } else { list.replaceChildren(); say($('c-count'), ''); }
    say($('c-failed-text'), e instanceof ApiError ? bpErrorText(e) : "Blueprints couldn't be loaded. Try again in a minute.");
    $('c-failed').hidden = false;
    retry = () => load(s, { append });
    return;
  }
  if (my !== seq) return;
  more.disabled = false;
  show(r, s, append);
}

function show(r: Results, s: State, append: boolean) {
  list.removeAttribute('aria-busy');
  const firstNew = list.children.length;
  if (!append) list.replaceChildren();
  const added: HTMLElement[] = [];
  for (const b of r.blueprints) {
    const item = blueprintCard(b);
    list.append(item);
    added.push(item);
  }
  bindGlimmer(list);
  if (added.length) {
    if (append) {
      added.forEach((el, i) => move(el, { opacity: 0, transform: 'translateY(14px)' }, 230, Math.min(i, 10) * 24));
    } else {
      animateSwitch(added, 0, { duration: 240, stagger: 24, maxStaggerIndex: 12 });
    }
  }
  const n = list.children.length;
  $('c-empty').hidden = n > 0;
  if (!n) {
    const e = bpEmpty(s);
    say($('c-empty-title'), e.title);
    say($('c-empty-text'), e.text);
    $('c-empty-none').hidden = e.kind !== 'none';
    $('c-empty-nomatch').hidden = e.kind !== 'nomatch';
  }
  // the API serves 50 pages at most
  more.hidden = !r.more || page >= 50;
  say($('c-count'), bpCountLine(n, r.more, s));
  $('c-count').classList.toggle('visually-hidden', !n);
  if (append) list.children[firstNew]?.querySelector('a')?.focus();
}

function go() {
  syncSort();
  const s = formState();
  const qs = query(s);
  history.pushState(null, '', qs ? `?${qs}` : location.pathname);
  load(s);
}

// ---- your blueprints ----------------------------------------------------------------------------------------------
async function loadMine() {
  const a = await me();
  if (!a) return;
  let mine: Blueprint[];
  try { mine = (await api<{ blueprints: Blueprint[] }>('GET', '/blueprints/me')).blueprints; } catch (e) {
    $('c-mine').hidden = false;
    say($('c-mine-msg'), e instanceof ApiError ? bpErrorText(e) : "Your blueprints couldn't be loaded.");
    return;
  }
  $('c-mine').hidden = !mine.length;
  say($('c-mine-msg'), '');
  $('c-mine-list').replaceChildren(...mine.map((b) => blueprintCard(b, { extra: ownerControls(b, (next) => {
    say($('c-mine-msg'), next ? `“${b.name}”: ${next.visibility === 'public' ? 'listed for everyone' : 'only people with the code can open it'}.` : `“${b.name}” was removed.`);
    loadMine();
    if (next?.visibility !== b.visibility || !next) load(readState());
  }, { eligible: a.eligible }) })));
  bindGlimmer($('c-mine-list'));
  if (mine.length) animateSwitch($('c-mine-list').children, 0, { duration: 230, stagger: 24, maxStaggerIndex: 10 });
  if (location.hash === '#c-mine' && mine.length) $('c-mine').scrollIntoView();
}

// ---- share a file -------------------------------------------------------------------------------------------------
async function renderUpload() {
  const area = $('c-upload-area');
  const a = await me();
  if (!a) {
    area.replaceChildren(h('p', {}, h('a', { class: 'c-btn primary', href: signInUrl(), text: 'Sign in with Discord to share' })));
    return;
  }
  if (a.banned) { area.replaceChildren(h('p', { class: 'c-note', text: 'This account can no longer share on Crucible.' })); return; }

  const status = h('p', { class: 'c-status', role: 'status', 'aria-live': 'polite' });
  const problem = h('p', { class: 'c-error', role: 'alert' });
  const fileIn = h('input', { type: 'file', id: 'c-up-file', accept: '.kschem', required: true });
  const picIn = h('input', { type: 'file', id: 'c-up-pic', accept: 'image/png,.png' });
  const picImg = h('img', { alt: '', width: 640, height: 400, hidden: true });
  const picNote = h('p', { class: 'muted', text: 'Picks up the picture Shaper saved with the build. You can choose another PNG (512 KB at most).' });
  const name = h('input', { type: 'text', id: 'c-up-name', maxlength: 100, required: true, autocomplete: 'off' });
  const about = h('textarea', { id: 'c-up-about', maxlength: 2000, rows: 3 });
  const tags = h('fieldset', { class: 'c-picks' }, h('legend', { text: 'Kind of build (up to 8)' }), ...BP_TAGS.map((t) => chip('checkbox', 'uptag', t, tagLabel(t))));
  const vis = h('fieldset', { class: 'c-picks' }, h('legend', { text: 'Who can open it' }),
    chip('radio', 'visibility', 'public', 'Everyone: listed on Crucible', { checked: a.eligible, disabled: !a.eligible }),
    chip('radio', 'visibility', 'link', 'Only people with the code', { checked: !a.eligible }));
  const notEligible = a.eligible ? null : h('p', { class: 'muted' }, h('a', { href: '/kiln/discord', text: 'Join the Kiln Discord' }), ' to list builds for everyone. Your Discord account also needs to be at least 3 days old.');
  const consent = h('input', { type: 'checkbox', id: 'c-up-ok', required: true });
  const send = h('button', { class: 'c-btn primary', type: 'submit', text: 'Share on Crucible' });
  const done = h('div', { class: 'c-shared', hidden: true });
  const upload = h('form', { class: 'c-upload', novalidate: true },
    h('div', { class: 'c-files' },
      h('div', { class: 'c-file' }, h('label', { for: 'c-up-file', text: 'Saved build (.kschem, 8 MB at most)' }), fileIn),
      h('div', { class: 'c-file' }, h('label', { for: 'c-up-pic', text: 'Picture' }), picImg, picNote, picIn)),
    h('label', { for: 'c-up-name', text: 'Name' }), name,
    h('label', { for: 'c-up-about', text: 'About this build (optional)' }), about,
    tags, vis, notEligible,
    h('label', { class: 'c-consent', for: 'c-up-ok' }, consent, h('span', { text: 'I made this build, or I may share it, and I am fine with what is saved in it being public.' })),
    h('div', {}, send), problem, status);
  area.replaceChildren(upload, done);

  let file: Uint8Array | null = null;
  let picture: Uint8Array | null = null;
  const setPicture = (p: Uint8Array | null) => {
    picture = p;
    picImg.hidden = !p;
    // a data: address: the page's content security policy allows data: pictures, not blob: ones
    if (p) picImg.src = `data:image/png;base64,${toBase64(p)}`; else picImg.removeAttribute('src');
  };
  const bytesOf = async (f: File) => new Uint8Array(await f.arrayBuffer());

  fileIn.addEventListener('change', async () => {
    say(problem, ''); file = null;
    const f = fileIn.files?.[0];
    if (!f) return;
    if (f.size > BP_MAX_FILE) { say(problem, 'That build is bigger than 8 MB, which is the most Crucible takes.'); return; }
    const bytes = await bytesOf(f);
    const facts = readBlueprintFile(bytes);
    if ('problem' in facts) { say(problem, facts.problem); return; }
    file = bytes;
    if (!name.value.trim()) name.value = facts.name || f.name.replace(/\.kschem$/i, '').slice(0, 100);
    if (facts.tags.length && !tags.querySelector('input:checked')) tags.querySelectorAll<HTMLInputElement>('input').forEach((i) => { i.checked = facts.tags.includes(i.value); });
    if (facts.picture && !picIn.files?.length) setPicture(facts.picture);
  });
  picIn.addEventListener('change', async () => {
    say(problem, '');
    const f = picIn.files?.[0];
    if (!f) return;
    const bytes = f.size <= BP_MAX_PICTURE ? await bytesOf(f) : null;
    if (!bytes || !isPng(bytes)) { say(problem, 'Choose a PNG picture of 512 KB at most.'); picIn.value = ''; return; }
    setPicture(bytes);
  });
  tags.addEventListener('change', (e) => {
    const picked = tags.querySelectorAll('input:checked');
    if (picked.length > 8) { (e.target as HTMLInputElement).checked = false; say(problem, 'Choose up to 8 kinds.'); }
  });

  upload.addEventListener('submit', async (e) => {
    e.preventDefault();
    say(problem, '');
    if (!file) { say(problem, 'Choose the saved build first.'); fileIn.focus(); return; }
    if (!picture) { say(problem, "This build has no picture saved in it. Choose a PNG picture."); picIn.focus(); return; }
    if (!name.value.trim()) { say(problem, 'Give the build a name.'); name.focus(); return; }
    if (!consent.checked) { say(problem, 'Tick the box to say you may share this build.'); consent.focus(); return; }
    const visibility = (upload.querySelector<HTMLInputElement>('input[name="visibility"]:checked')?.value ?? 'link') as 'link' | 'public';
    send.disabled = true;
    say(status, 'Sharing…');
    try {
      const r = await api<{ blueprint: Blueprint }>('POST', '/blueprints', {
        name: name.value.trim(), description: about.value, visibility,
        tags: [...tags.querySelectorAll<HTMLInputElement>('input:checked')].map((i) => i.value),
        file: toBase64(file), thumbnail: toBase64(picture),
      });
      say(status, '');
      shared(r.blueprint);
    } catch (x) {
      say(status, '');
      const extra = x instanceof ApiError && Array.isArray(x.body.problems) ? ` ${(x.body.problems as unknown[]).slice(0, 5).map(String).join(' ')}` : '';
      say(problem, (x instanceof ApiError ? bpErrorText(x) : "The build couldn't be shared. Try again in a minute.") + extra);
    } finally { send.disabled = false; }
  });

  function shared(b: Blueprint) {
    upload.reset(); file = null; setPicture(null);
    const code = h('code', { text: b.code });
    const copied = h('span', { class: 'muted', role: 'status', 'aria-live': 'polite' });
    done.replaceChildren(
      h('p', { class: 'c-note good' }, h('strong', { text: 'Shared. ' }),
        b.visibility === 'public' ? 'It is listed on Crucible for everyone.' : 'Only people with its Crucible code can open it.'),
      h('p', {}, 'Crucible code ', code, ' ',
        h('button', { class: 'c-btn ghost small', type: 'button', text: 'Copy code', onclick: async (e: Event) => {
          sparks(e.currentTarget as Element);
          try { await navigator.clipboard.writeText(b.code); say(copied, 'Copied.'); } catch { say(copied, `Copy this code: ${b.code}`); }
        } }), ' ', copied),
      h('p', {}, h('a', { class: 'c-btn secondary', href: bpPath(b), text: 'Open its page' })));
    done.hidden = false;
    done.querySelector('a')?.focus();
    loadMine();
    if (b.visibility === 'public') load(readState());
  }
}

const initial = readState();
writeForm(initial);
const data = pageData<{ kind: string; results?: Results }>();
if (data?.kind === 'blueprints' && data.results && !location.search) show(data.results, initial, false);
else load(initial);
if (window.matchMedia('(max-width: 820px)').matches) $<HTMLDetailsElement>('c-filters').open = false;
renderUpload();
loadMine();

$<HTMLFormElement>('c-search').addEventListener('submit', (e) => { e.preventDefault(); go(); });
form.addEventListener('change', go);
form.addEventListener('reset', () => setTimeout(go));
sort.addEventListener('change', () => { sortChosen = sort.value !== BP_BEST[0]; go(); });
qIn.addEventListener('input', syncSort);
more.addEventListener('click', () => { page++; load(readState(), { append: true }); });
$('c-retry').addEventListener('click', () => retry());
$('c-empty-clear').addEventListener('click', () => {
  $<HTMLInputElement>('c-q').value = '';
  form.reset(); // the reset listener runs go()
  $<HTMLInputElement>('c-q').focus();
});
window.addEventListener('popstate', () => { const s = readState(); writeForm(s); load(s); });
