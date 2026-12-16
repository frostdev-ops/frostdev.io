// The palette itself (loaded by src/palette/boot.ts on first use, or when the browser is idle): <kiln-palette>, a modal
// dialog in a shadow root with search over the wiki, the API reference and commands, a preview of the active result, and
// Kiln AI's chat. One instance per page; boot.ts calls open(), close() and prefetch().
//
// Accessibility: a native modal <dialog> (focus stays in it, the page behind is inert, focus returns to where it was),
// the search field is an ARIA combobox driving a listbox of grouped options (aria-activedescendant), result counts and
// chat progress go to a polite live region, the conversation is a log.
import css from './palette.css?inline';
import { icon } from './icons.ts';
import {
  SearchIndex, groupHits, GROUP_LABEL, type ApiDoc, type Command, type Group, type Item, type MembersDoc, type Site, type WikiDoc,
} from './search.ts';
import { isQuestion } from './question.ts';
import { escapeHtml as esc, highlight, renderMarkdown, safeHref } from './markdown.ts';
import { ask, ChatError, modelLine, ownerModels, status as fetchStatus, type Message, type ModelInfo, type OwnerModels, type Source, type Status } from './chat.ts';
import { commands, EXAMPLES } from './commands.ts';

// ownerUrl and ownerChatUrl: HQ's Kiln AI endpoints, which answer only the owner's HQ session (the model picker).
export interface Context { site: Site; apiBase: string; wikiUrl: string; chatUrl: string; ownerUrl: string; ownerChatUrl: string; page: string; assembly: string }
export interface OpenOptions { query?: string; chat?: boolean | string; returnFocus?: Element | null }

type Load = 'idle' | 'loading' | 'ready' | 'error' | 'missing';
interface Entry { key: string; item: Item; ranges: number[]; act?: 'more' | 'ask' | 'continue'; more?: Group; question?: string }
interface Section { label: string; note?: string; entries: Entry[] }
interface Turn {
  q: string; a: string; sources: Source[]; state: 'waiting' | 'streaming' | 'done' | 'stopped' | 'error';
  finish?: string; error?: { code: string; message: string; resets: string };
}

const RECENT_KEY = 'kiln-palette:recent';
const CHAT_KEY = 'kiln-palette:chat';
const RECENT_MAX = 6;
const MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
const MOD = MAC ? '⌘' : 'Ctrl';
const LETTER: Record<string, string> = { c: 'C', s: 'S', e: 'E', i: 'I', d: 'D', m: 'M', p: 'P', f: 'F', v: 'Ev', k: 'C', o: 'Op' };
const KIND_ICON: Record<string, string> = { page: 'page', section: 'hash', namespace: 'braces', service: 'plug', guide: 'guide', heading: 'hash', ask: 'spark' };
const SOURCE_ICON: Record<string, string> = { wiki: 'page', api: 'braces', guide: 'guide' };
const SOURCE_KIND: Record<string, string> = { wiki: 'Wiki', api: 'API reference', guide: "Modder's guide" };

export function context(): Context {
  const rel = document.querySelector<HTMLMetaElement>('meta[name="kiln:rel"]');
  const asm = document.querySelector<HTMLMetaElement>('meta[name="kiln:asm"]')?.content ?? '';
  const path = location.pathname.replace(/(.)\/$/, '$1');
  const page = path.length <= 200 && /^\/kiln\/[\w\-./%]*$/.test(path) ? path : '';
  return {
    site: rel ? 'api' : 'wiki', apiBase: rel ? new URL(rel.content || './', location.href).pathname : '/kiln/api/',
    wikiUrl: '/kiln/palette/wiki.json', chatUrl: '/kiln/ai/chat', ownerUrl: '/hq/api/kiln-ai', ownerChatUrl: '/hq/api/kiln-ai/chat', page, assembly: asm,
  };
}

const store = {
  get<T>(s: Storage | null, key: string, fallback: T): T {
    try { const v = s?.getItem(key); return v ? JSON.parse(v) as T : fallback; } catch { return fallback; }
  },
  set(s: Storage | null, key: string, value: unknown): void {
    try { if (value === null) s?.removeItem(key); else s?.setItem(key, JSON.stringify(value)); } catch { /* storage off or full */ }
  },
};
const local = (() => { try { return window.localStorage; } catch { return null; } })();
const session = (() => { try { return window.sessionStorage; } catch { return null; } })();

const pause = () => new Promise<void>((r) => setTimeout(r, 0));

async function getJson<T>(url: string): Promise<T> {
  const r = await fetch(url, { credentials: 'same-origin', headers: { accept: 'application/json' } });
  if (r.status === 404) throw Object.assign(new Error('missing'), { missing: true });
  if (!r.ok) throw new Error(String(r.status));
  return await r.json() as T;
}

/** The title with the matched characters in <mark>. */
function marked(title: string, ranges: number[]): string {
  if (!ranges.length) return esc(title);
  let out = '', at = 0;
  for (let i = 0; i < ranges.length; i += 2) {
    const s = Math.max(at, ranges[i]), e = Math.min(title.length, ranges[i + 1]);
    if (e <= s) continue;
    out += esc(title.slice(at, s)) + `<mark>${esc(title.slice(s, e))}</mark>`;
    at = e;
  }
  return out + esc(title.slice(at));
}

function iconFor(it: Item): string {
  if ((it.kind === 'type' || it.kind === 'member') && it.code) return `<span class="kp-ic" data-k="${it.kind}" aria-hidden="true">${LETTER[it.code] ?? '•'}</span>`;
  const name = it.kind === 'command' ? (it.meta ? COMMAND_ICON.get(it.meta) : '') || 'arrow' : KIND_ICON[it.kind] ?? 'page';
  return `<span class="kp-ic" data-k="${it.kind}">${icon(name)}</span>`;
}
const COMMAND_ICON = new Map<string, string>();
const AUDIENCES = new Set<Group>(['players', 'servers', 'packs', 'authors']);

function synthetic(p: Partial<Item> & Pick<Item, 'id' | 'kind' | 'group' | 'title'>): Item {
  return { l: p.title.toLowerCase(), q: '', t: '', sub: '', summary: '', sig: '', url: '', badge: '', code: '', boost: 0, dup: 0, ti: -1, mi: -1, ml: 0, mq: 0, mt: 0, ...p };
}

class Palette extends HTMLElement {
  ctx!: Context;
  private root!: ShadowRoot;
  private dialog!: HTMLDialogElement;
  private panel!: HTMLElement;
  private input!: HTMLInputElement;
  private list!: HTMLElement;
  private notice!: HTMLElement;
  private preview!: HTMLElement;
  private spin!: HTMLElement;
  private live!: HTMLElement;
  private searchView!: HTMLElement;
  private chatView!: HTMLElement;
  private log!: HTMLElement;
  private ta!: HTMLTextAreaElement;
  private send!: HTMLButtonElement;
  private stopBtn!: HTMLButtonElement;
  private count!: HTMLElement;
  private leftNote!: HTMLElement;
  private modelNote!: HTMLElement;
  private picker!: HTMLSelectElement;
  private foot!: HTMLElement;

  index = new SearchIndex();
  private wiki: Load = 'idle';
  private api: Load = 'idle';
  private members: Load = 'idle';
  private commands = new Map<string, Command>();
  private commandItems = new Map<string, Item>();
  private warmed = false;
  private view: 'search' | 'chat' = 'search';
  private entries: Entry[] = [];
  private active = 0;
  /** the reader moved the selection with the keyboard since the query changed: a late index keeps it on that entry */
  private chosen = false;
  private expanded = new Set<Group>();
  private lastQuery = '';
  private returnTo: Element | null = null;
  private frame = 0;
  private previewFrame = 0;
  private announceTimer = 0;
  private scrollLock: { overflow: string; gutter: string } | null = null;

  private turns: Turn[] = [];
  private status: Status | null = null;
  // the model the last answer or the status named (the footer says it)
  private model: ModelInfo | undefined;
  // the owner's picker (ownerModels): null for everyone else; asked once a page, when the chat first opens
  private owner: OwnerModels | null = null;
  private ownerLoading: Promise<void> | null = null;
  private statusLoading: Promise<void> | null = null;
  /** questions left as the last answer or refusal said (it only goes down until the reset), over an older status reply */
  private known: { left: number; resets: string } | null = null;
  private controller: AbortController | null = null;
  private stick = true;
  private streamFrame = 0;

  private get docs(): boolean {
    return this.ctx.site === 'api' || /^\/kiln\/wiki(?:\/|$)/.test(this.ctx.page);
  }

  init(ctx: Context): void {
    this.ctx = ctx;
    this.root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = css;
    this.root.append(style);
    const wrap = document.createElement('div');
    wrap.className = this.docs ? 'kp-theme kp-docs' : 'kp-theme';
    wrap.innerHTML = this.template();
    this.root.append(wrap);
    const $ = <T extends HTMLElement>(sel: string) => wrap.querySelector(sel) as T;
    this.dialog = $('dialog');
    this.panel = $('.kp-panel');
    this.input = $('.kp-input');
    this.list = $('.kp-list');
    this.notice = $('.kp-notice');
    this.preview = $('.kp-preview');
    this.spin = $('.kp-spin');
    this.live = $('#kp-live');
    this.searchView = $('.kp-search-view');
    this.chatView = $('.kp-chat-view');
    this.log = $('.kp-log');
    this.ta = $('.kp-ta');
    this.send = $('.kp-send');
    this.stopBtn = $('.kp-stop');
    this.count = $('.kp-count');
    this.leftNote = $('.kp-left');
    this.modelNote = $('.kp-model-line');
    this.picker = $('.kp-model');
    this.foot = $('.kp-foot');
    this.setCommands();
    this.turns = this.restoreChat();
    this.bind();
  }

  private template(): string {
    return `<dialog aria-labelledby="kp-title" aria-describedby="kp-help">
  <div class="kp-panel">
    <h2 class="kp-sr" id="kp-title">Search the Kiln docs</h2>
    <p class="kp-sr" id="kp-help">Type to search the wiki and the API reference, or ask Kiln AI a question. Arrow keys move through the results, Enter opens one, Tab jumps to the next group, Escape closes.</p>
    <div class="kp-search-view">
      ${this.docs ? '<strong class="kp-heading">Search wiki and API</strong>' : ''}
      <div class="kp-bar">
        ${icon('search')}
        <input class="kp-input" type="text" role="combobox" aria-label="Search the Kiln wiki and API reference, or ask a question" aria-expanded="true" aria-controls="kp-list" aria-autocomplete="list" aria-haspopup="listbox" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" maxlength="600" placeholder="Search the wiki and API, or ask a question…">
        <span class="kp-spin" hidden></span>
        <button class="kp-btn kp-x" type="button" data-close aria-label="Close"><kbd>Esc</kbd>${icon('close')}</button>
      </div>
      <div class="kp-body">
        <div class="kp-results">
          <div class="kp-list" id="kp-list" role="listbox" aria-label="Results"></div>
          <div class="kp-notice" hidden></div>
        </div>
        <aside class="kp-preview" aria-hidden="true"></aside>
      </div>
    </div>
    <div class="kp-chat-view" hidden>
      <div class="kp-bar">
        <button class="kp-btn kp-icon" type="button" data-back aria-label="Back to search">${icon('back')}</button>
        <div class="kp-chat-title">${icon('spark')}<strong>Kiln AI</strong><span class="kp-chip">Beta</span><select class="kp-model" hidden aria-label="Model for your test questions (HQ owner only)"></select></div>
        <button class="kp-btn kp-new" type="button" data-new aria-label="New chat">${icon('plus')}<span>New chat</span></button>
        <button class="kp-btn kp-x" type="button" data-close aria-label="Close"><kbd>Esc</kbd>${icon('close')}</button>
      </div>
      <div class="kp-log" role="log" aria-label="Conversation with Kiln AI" tabindex="-1"></div>
      <form class="kp-compose">
        <div class="kp-box">
          <textarea class="kp-ta" rows="1" aria-label="Ask Kiln AI" placeholder="Ask about Kiln, mods or the API…" enterkeyhint="send" maxlength="2000"></textarea>
          <span class="kp-count" hidden></span>
          <button class="kp-send" type="submit" aria-label="Send question" disabled>${icon('send')}</button>
          <button class="kp-stop" type="button" hidden>${icon('stop')}Stop</button>
        </div>
        <p class="kp-note"><span><span class="kp-model-line">${esc(modelLine(undefined))}</span> It answers from these docs only and can be wrong. Don't share personal info. <a href="/kiln/privacy#kiln-ai">Privacy</a></span><span class="kp-left"></span></p>
      </form>
    </div>
    <footer class="kp-foot" aria-hidden="true"></footer>
    <div class="kp-sr" id="kp-live" aria-live="polite" aria-atomic="true"></div>
  </div>
</dialog>`;
  }

  // ---- open / close --------------------------------------------------------------------------------------------------

  isOpen(): boolean { return this.dialog.open; }

  open(o: OpenOptions = {}): void {
    if (!this.dialog.open) {
      this.returnTo = o.returnFocus ?? deepActive();
      this.applyTheme();
      this.input.placeholder = matchMedia('(max-width: 640px)').matches ? 'Search or ask a question…' : 'Search the wiki and API, or ask a question…';
      this.lockScroll(true);
      this.dialog.showModal();
      this.load();
    }
    if (o.chat) {
      this.showChat();
      if (typeof o.chat === 'string' && o.chat.trim()) this.ask(o.chat);
      return;
    }
    this.showSearch(o.query);
  }

  close(restore = true): void {
    if (!this.dialog.open) return;
    this.dialog.close();
    this.lockScroll(false);
    this.saveChat();
    const to = this.returnTo;
    this.returnTo = null;
    if (restore && to && (to as HTMLElement).isConnected) (to as HTMLElement).focus?.({ preventScroll: true });
    // opened from the page itself (nothing focused), the browser can leave focus on the closed input: keys would type there
    (this.root.activeElement as HTMLElement | null)?.blur();
  }

  /** Load what the first search needs while the browser is idle: the wiki's index (and, on the API reference, its own). */
  prefetch(intent = false): void {
    void this.loadWiki();
    if (this.ctx.site === 'api' || intent) void this.loadApi(intent && this.ctx.site !== 'api');
  }

  private load(): void {
    if (this.wiki === 'error') this.wiki = 'idle';
    if (this.api === 'error') this.api = 'idle';
    void this.loadWiki();
    void this.loadApi();
  }

  private applyTheme(): void {
    const html = document.documentElement;
    let theme = html.dataset.theme;
    if (theme !== 'light' && theme !== 'dark') {
      const scheme = getComputedStyle(html).colorScheme || '';
      theme = /\blight\b/.test(scheme) && !/\bdark\b/.test(scheme) ? 'light'
        : /\bdark\b/.test(scheme) && !/\blight\b/.test(scheme) ? 'dark'
          : matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    }
    (this.root.querySelector('.kp-theme') as HTMLElement).dataset.theme = theme;
    this.dialog.classList.toggle('kp-light', theme === 'light');
  }

  private lockScroll(on: boolean): void {
    const html = document.documentElement;
    if (on && !this.scrollLock) {
      this.scrollLock = { overflow: html.style.overflow, gutter: html.style.scrollbarGutter };
      if (window.innerWidth > html.clientWidth) html.style.scrollbarGutter = 'stable';
      html.style.overflow = 'hidden';
    } else if (!on && this.scrollLock) {
      html.style.overflow = this.scrollLock.overflow;
      html.style.scrollbarGutter = this.scrollLock.gutter;
      this.scrollLock = null;
    }
  }

  // ---- the indexes ---------------------------------------------------------------------------------------------------

  private async loadWiki(): Promise<void> {
    if (this.wiki !== 'idle') return;
    this.wiki = 'loading';
    this.refresh();
    try {
      this.index.addWiki(await getJson<WikiDoc>(this.ctx.wikiUrl));
      this.wiki = 'ready';
    } catch (e) {
      this.wiki = (e as { missing?: boolean }).missing ? 'missing' : 'error';
    }
    this.refresh();
  }

  /** The API reference's index; warm only fetches it into the HTTP cache (the wiki, on intent to open). */
  private async loadApi(warm = false): Promise<void> {
    if (warm) {
      if (this.api === 'idle' && !this.warmed) {
        this.warmed = true;
        fetch(`${this.ctx.apiBase}palette-index.json`, { credentials: 'same-origin' }).then((r) => r.arrayBuffer()).catch(() => {});
      }
      return;
    }
    if (this.api !== 'idle') return;
    this.api = 'loading';
    this.refresh();
    try {
      const doc = await getJson<ApiDoc>(`${this.ctx.apiBase}palette-index.json`);
      await this.index.addApiAsync(doc, this.ctx.apiBase, pause);
      this.api = 'ready';
    } catch (e) {
      this.api = (e as { missing?: boolean }).missing ? 'missing' : 'error';
    }
    this.refresh();
    if (this.api !== 'ready' || this.members !== 'idle') return;
    this.members = 'loading';
    try {
      this.members = this.index.addMembers(await getJson<MembersDoc>(`${this.ctx.apiBase}palette-members.json`)) ? 'ready' : 'missing';
    } catch (e) {
      this.members = (e as { missing?: boolean }).missing ? 'missing' : 'error';
    }
    this.refresh();
  }

  private setCommands(): void {
    const list = commands(this.ctx.site, this.recents().length > 0);
    this.commands = new Map(list.map((c) => [c.id, c]));
    for (const c of list) COMMAND_ICON.set(c.id, c.icon);
    this.commandItems = new Map(this.index.addCommands(list).map((it) => [it.meta ?? '', it]));
  }

  // ---- search --------------------------------------------------------------------------------------------------------

  private showSearch(query?: string): void {
    this.view = 'search';
    this.searchView.hidden = false;
    this.chatView.hidden = true;
    this.renderFoot();
    if (query !== undefined) this.input.value = query;
    this.runSearch(true);
    this.input.focus({ preventScroll: true });
    if (query === undefined) this.input.select();
    else this.input.setSelectionRange(this.input.value.length, this.input.value.length);
  }

  /** Search again once something loaded, keeping the active entry where it can. */
  private refresh(): void {
    if (!this.dialog?.open || this.view !== 'search' || this.frame) return;
    this.frame = requestAnimationFrame(() => { this.frame = 0; this.runSearch(false); });
  }

  private runSearch(reset: boolean): void {
    const q = this.input.value;
    if (reset) this.chosen = false;
    // until the reader picks something, a late index (the wiki, the API reference) puts the best entry first
    const keep = !reset && this.chosen && this.entries[this.active]?.key;
    if (q !== this.lastQuery) { this.expanded.clear(); this.lastQuery = q; }
    const sections = q.trim() ? this.results(q) : this.suggestions();
    this.entries = sections.flatMap((s) => s.entries);
    const again = keep ? this.entries.findIndex((e) => e.key === keep) : -1;
    this.active = again >= 0 ? again : 0;
    this.renderList(sections, !!q.trim());
    this.renderNotice(!!q.trim());
    this.spin.hidden = !(this.wiki === 'loading' || this.api === 'loading' || (q.trim() !== '' && this.members === 'loading'));
    const found = this.entries.filter((e) => !e.act).length;
    if (q.trim()) this.announce(found ? `${found} results` : 'No results. Ask Kiln AI instead');
  }

  private results(q: string): Section[] {
    const asking = isQuestion(q);
    let hits = this.index.search(q, this.ctx.site);
    let related = false;
    // a question rarely matches a name as a whole: show what its words are about
    if (asking && hits.length < 3) {
      const more = this.index.related(q, this.ctx.site);
      if (more.length) { hits = more; related = true; }
    }
    const groups = groupHits(hits, this.expanded, this.docs ? this.ctx.site : undefined);
    const sections: Section[] = groups.map((g, n) => {
      const entries: Entry[] = g.hits.map((h) => ({ key: h.item.id, item: h.item, ranges: h.ranges }));
      if (g.more > 0) {
        entries.push({
          key: `more:${g.group}`, act: 'more', more: g.group, ranges: [],
          item: synthetic({ id: `more:${g.group}`, kind: 'heading', group: g.group, title: `Show ${g.more} more ${AUDIENCES.has(g.group) ? 'for ' : ''}${g.label.toLowerCase()}` }),
        });
      }
      return { label: g.label, note: related && n === 0 ? 'related to your question' : undefined, entries };
    });
    const question = q.trim();
    const askItem = synthetic({ id: 'ask', kind: 'ask', group: 'ask', title: question, summary: 'Answers from the wiki and API reference, with sources' });
    const askSection: Section = { label: GROUP_LABEL.ask, entries: [{ key: 'ask', item: askItem, ranges: [], act: 'ask', question }] };
    return asking ? [askSection, ...sections] : [...sections, askSection];
  }

  private suggestions(): Section[] {
    const out: Section[] = [];
    if (this.turns.length) {
      const last = this.turns[this.turns.length - 1];
      out.push({ label: 'Kiln AI', entries: [{ key: 'continue', act: 'continue', ranges: [], item: synthetic({ id: 'continue', kind: 'ask', group: 'ask', title: 'Continue your Kiln AI chat', summary: last.q }) }] });
    }
    const recent = this.recents().map((r) => ({ key: `recent:${r.id}`, item: synthetic({ ...r, id: r.id }), ranges: [] }));
    if (recent.length) out.push({ label: 'Recent', entries: recent });
    const here = this.contextual();
    if (here.length) out.push({ label: this.ctx.site === 'wiki' ? 'For this page' : 'In the wiki', entries: here });
    const start: Entry[] = [];
    const add = (id: string, kind: Item['kind'], title: string, sub: string, url: string, badge = '') => {
      if (!recent.some((r) => r.item.url === url) && !here.some((h) => h.item.url === url)) start.push({ key: `s:${id}`, ranges: [], item: synthetic({ id, kind, group: 'wiki', title, sub, url, badge }) });
    };
    if (this.ctx.site === 'api') {
      add('s-guide', 'guide', "Modder's guide", 'Start here: concepts, data packs and examples', `${this.ctx.apiBase}modding/README.html`, 'guide');
      add('s-overview', 'service', 'API reference overview', 'Every assembly, what it is and its guide', `${this.ctx.apiBase}api/index.html`, 'overview');
      add('s-first', 'page', 'Your first mod', 'Wiki · Make a mod from a template and test it', '/kiln/wiki/first-mod', 'wiki');
    } else {
      add('s-first', 'page', 'Your first mod', 'Modding · Make a mod from a template and test it', '/kiln/wiki/first-mod', 'wiki');
      add('s-install', 'page', 'Install Kiln', 'Players · The launcher, a profile and your first start', '/kiln/wiki/install', 'wiki');
      add('s-servers', 'page', 'Run a server', 'Server admins · A Kiln server for you and your friends', '/kiln/wiki/servers', 'wiki');
    }
    if (start.length) out.push({ label: 'Get started', entries: start.slice(0, 3) });
    out.push({
      label: 'Ask Kiln AI', entries: EXAMPLES.map((q, i) => ({
        key: `ex:${i}`, act: 'ask' as const, question: q, ranges: [], item: synthetic({ id: `ex:${i}`, kind: 'ask', group: 'ask', title: q, summary: 'Ask Kiln AI' }),
      })),
    });
    const cmds = [...this.commands.values()].filter((c) => c.id !== 'ask' && c.id !== 'clear').slice(0, 6);
    out.push({ label: 'Commands', entries: cmds.map((c) => ({ key: `cmd:${c.id}`, ranges: [], item: this.commandItems.get(c.id)! })).filter((e) => e.item) });
    return out;
  }

  /** On a wiki page: its API services. On the API reference: the wiki pages about the page's assembly. */
  private contextual(): Entry[] {
    if (this.ctx.site === 'wiki') {
      const page = this.index.wikiPage(this.ctx.page);
      const services = page?.meta ? page.meta.split(' ').filter(Boolean)
        : [...document.querySelectorAll<HTMLAnchorElement>('.kiln-doc-api a[href*="/services/"]')].map((a) => a.textContent?.trim() ?? '').filter(Boolean);
      return [...new Set(services)].slice(0, 4).map((s) => ({
        key: `ctx:${s}`, ranges: [], item: synthetic({ id: `ctx:${s}`, kind: 'service', group: 'api', title: s, sub: 'API reference for this page', url: `${this.ctx.apiBase}api/services/${s}.html`, badge: 'service' }),
      }));
    }
    if (!this.ctx.assembly) return [];
    return this.index.wikiFor(this.ctx.assembly).slice(0, 4).map((p) => ({ key: `ctx:${p.id}`, ranges: [], item: { ...p, sub: `Wiki · ${p.sub}` } }));
  }

  private renderList(sections: Section[], searching: boolean): void {
    let i = 0, html = '';
    sections.forEach((s, g) => {
      if (!s.entries.length) return;
      html += `<div class="kp-group" role="group" aria-labelledby="kp-g${g}"><div class="kp-glabel" id="kp-g${g}">${esc(s.label)}${s.note ? `<span>${esc(s.note)}</span>` : ''}</div>`;
      for (const e of s.entries) html += this.row(e, i++);
      html += '</div>';
    });
    if (searching && this.entries.length <= 1 && this.wiki !== 'loading' && this.api !== 'loading') {
      // a question with nothing to show but Kiln AI needs no "no match"
      if (!isQuestion(this.input.value)) html = `<p class="kp-empty" role="presentation">No pages or API entries match <strong>${esc(this.input.value.trim())}</strong>.</p>` + html;
    } else if (searching && this.entries.length <= 1) {
      html = `<div role="presentation">${'<div class="kp-skel"><i></i><span><i></i><i></i></span></div>'.repeat(3)}</div>` + html;
    }
    this.list.innerHTML = html;
    this.list.scrollTop = 0;
    this.setActive(this.active, true);
  }

  private row(e: Entry, i: number): string {
    const it = e.item;
    const cmd = it.kind === 'command' ? this.commands.get(it.meta ?? '') : undefined;
    const external = !!cmd?.external;
    const link = it.url && !e.act && !cmd?.action;
    const tag = link ? 'a' : 'div';
    const attrs = link ? ` href="${esc(it.url)}"${external ? ' target="_blank" rel="noopener"' : ''}` : '';
    if (e.act === 'more') {
      return `<div class="kp-row kp-more" role="option" id="kp-o${i}" data-i="${i}" aria-selected="false"><span class="kp-ic">${icon('plus')}</span><span class="kp-title">${esc(it.title)}</span></div>`;
    }
    let title: string, sub: string;
    if (e.act === 'ask' && e.key === 'ask') {
      title = `Ask Kiln AI: <span class="kp-q">${esc(e.question ?? '')}</span>`;
      sub = this.askNote();
    } else if (e.act === 'ask') {
      title = esc(it.title);
      sub = 'Ask Kiln AI';
    } else {
      title = marked(it.title, e.ranges);
      sub = this.subline(it);
    }
    const badge = e.act ? '' : it.badge;
    return `<${tag} class="kp-row" role="option" id="kp-o${i}" data-i="${i}" aria-selected="false" tabindex="-1"${attrs}>${iconFor(it)}`
      + `<span class="kp-main"><span class="kp-title">${title}</span>${sub ? `<span class="kp-sub">${sub}</span>` : ''}</span>`
      + `<span class="kp-meta">${badge ? `<span class="kp-badge">${esc(badge)}</span>` : ''}<span class="kp-go">${icon(external ? 'external' : e.act === 'ask' ? 'arrow' : 'enter')}</span></span></${tag}>`;
  }

  private subline(it: Item): string {
    const join = (a: string, b: string) => (a && b ? `<b>${esc(a)}</b> · ${esc(b)}` : a ? `<b>${esc(a)}</b>` : esc(b));
    switch (it.kind) {
      case 'page': return join(it.sub, it.summary);
      case 'section': case 'heading': return join(it.sub, it.summary);
      case 'type': case 'member': return join(it.sub, it.summary || it.sig);
      case 'command': return esc(it.summary);
      case 'ask': return esc(it.summary);
      default: return join(it.sub, it.summary);
    }
  }

  private askNote(): string {
    if (this.status && !this.status.enabled) return 'Kiln AI is switched off right now';
    if (this.status && this.status.left <= 0) return 'No questions left today; back after midnight UTC';
    return 'Answers from the wiki and API reference, with sources';
  }

  private renderNotice(searching: boolean): void {
    const parts: string[] = [];
    if (this.wiki === 'loading' || this.api === 'loading') parts.push(`<span class="kp-spin"></span>Loading ${this.wiki === 'loading' && this.api === 'loading' ? 'the wiki and the API reference' : this.wiki === 'loading' ? 'the wiki' : 'the API reference'}…`);
    else if (searching && this.members === 'loading') parts.push('<span class="kp-spin"></span>Loading member details…');
    if (this.wiki === 'error' || this.api === 'error') parts.push(`${icon('alert')}<span>${this.wiki === 'error' && this.api === 'error' ? 'The search index' : this.wiki === 'error' ? 'The wiki index' : 'The API reference index'} didn't load. <button type="button" data-retry>Try again</button></span>`);
    else if (this.api === 'missing' && searching) parts.push(this.ctx.site === 'api'
      ? '<span>This copy of the API reference has no search index for the palette; its own search box still works.</span>'
      : '<span>API reference search is not available yet; the wiki is searched.</span>');
    this.notice.innerHTML = parts.join(' ');
    this.notice.hidden = !parts.length;
  }

  private setActive(i: number, scroll: boolean): void {
    const n = this.entries.length;
    if (!n) { this.input.removeAttribute('aria-activedescendant'); this.renderPreview(); return; }
    this.active = ((i % n) + n) % n;
    this.list.querySelector('[aria-selected="true"]')?.setAttribute('aria-selected', 'false');
    const el = this.list.querySelector<HTMLElement>(`#kp-o${this.active}`);
    if (el) {
      el.setAttribute('aria-selected', 'true');
      this.input.setAttribute('aria-activedescendant', el.id);
      if (scroll) {
        // the group's label stays in view above its first entry
        const first = el.parentElement?.querySelector('.kp-row') === el;
        (first ? el.parentElement! : el).scrollIntoView({ block: 'nearest' });
      }
    }
    if (!this.previewFrame) this.previewFrame = requestAnimationFrame(() => { this.previewFrame = 0; this.renderPreview(); });
  }

  private moveGroup(by: number): void {
    const groups = [...this.list.querySelectorAll('.kp-group')];
    if (!groups.length) return;
    const current = groups.findIndex((g) => g.contains(this.list.querySelector(`#kp-o${this.active}`)));
    const next = groups[(current + by + groups.length) % groups.length];
    const row = next.querySelector<HTMLElement>('.kp-row');
    if (row) this.setActive(Number(row.dataset.i), true);
  }

  private activate(i: number, newTab = false): void {
    const e = this.entries[i];
    if (!e) return;
    if (e.act === 'more' && e.more) {
      this.expanded.add(e.more);
      const keepKey = e.key;
      this.chosen = true;
      this.runSearch(false);
      const at = this.entries.findIndex((x) => x.key === keepKey);
      this.setActive(at >= 0 ? at : i, true);
      return;
    }
    if (e.act === 'ask') return void this.open({ chat: e.question || true });
    if (e.act === 'continue') return void this.open({ chat: true });
    const it = e.item;
    if (it.kind === 'command') return this.run(it, newTab);
    if (it.url) {
      this.remember(it);
      this.go(it.url, newTab);
    }
  }

  private run(it: Item, newTab: boolean): void {
    const c = this.commands.get(it.meta ?? '');
    if (!c) return;
    if (c.action === 'chat') return void this.open({ chat: true });
    if (c.action === 'clear') {
      store.set(local, RECENT_KEY, null);
      this.setCommands();
      this.input.value = '';
      this.runSearch(true);
      this.announce('Recent pages cleared');
      return;
    }
    if (c.action === 'copy' && c.meta) {
      const text = c.meta;
      this.close();
      copyText(text).then((ok) => this.toast(ok ? `Copied: ${c.title.replace(/^Copy (the )?/, '')}` : "Couldn't copy. Your browser blocked the clipboard."));
      return;
    }
    if (c.url) this.go(c.url, newTab || !!c.external, !!c.external);
  }

  private go(url: string, newTab: boolean, external = false): void {
    if (newTab || external) {
      window.open(url, '_blank', 'noopener');
      if (external && !newTab) this.close();
      return;
    }
    const u = new URL(url, location.href);
    this.close(false);
    // a heading on this page: stay on it, and in the wiki's reading path (?path=)
    if (u.origin === location.origin && u.pathname === location.pathname && (!u.search || u.search === location.search) && u.hash) location.hash = u.hash;
    else location.assign(u.href);
  }

  private recents(): Item[] {
    const list = store.get<Partial<Item>[]>(local, RECENT_KEY, []);
    return (Array.isArray(list) ? list : []).filter((r) => r && typeof r.title === 'string' && typeof r.url === 'string' && safeHref(r.url, location.origin) !== null)
      .slice(0, RECENT_MAX).map((r) => synthetic({ id: String(r.id), kind: r.kind ?? 'page', group: r.group ?? 'wiki', title: r.title!, sub: r.sub ?? '', url: r.url!, badge: r.badge ?? '', code: r.code ?? '', summary: '' }));
  }

  private remember(it: Item): void {
    if (it.kind === 'command' || it.kind === 'ask' || !it.url) return;
    const keep = { id: it.id, kind: it.kind, group: it.group, title: it.title, sub: it.sub, url: it.url, badge: it.badge, code: it.code };
    const list = [keep, ...store.get<{ id: string }[]>(local, RECENT_KEY, []).filter((r) => r && r.id !== it.id)].slice(0, RECENT_MAX);
    store.set(local, RECENT_KEY, list);
  }

  // ---- preview -------------------------------------------------------------------------------------------------------

  private renderPreview(): void {
    if (this.view !== 'search' || !this.preview || getComputedStyle(this.preview).display === 'none') return;
    const e = this.entries[this.active];
    if (!e) { this.preview.innerHTML = `<div class="kp-pv-blank">${icon('search')}<br>Nothing selected</div>`; return; }
    const it = e.item;
    const kind = (label: string) => `<div class="kp-pv-kind">${iconFor(it)}<span>${esc(label)}</span></div>`;
    const title = (t: string) => `<h3 class="kp-pv-title">${esc(t)}</h3>`;
    const open = (what = 'open') => `<p class="kp-pv-hint"><kbd>↵</kbd> to ${what}${it.url ? ` · <kbd>${MOD}</kbd><kbd>↵</kbd> new tab` : ''}</p>`;
    let html = '';
    if (e.act === 'more') {
      html = `<div class="kp-pv-blank">Show every match ${AUDIENCES.has(e.more!) ? 'for' : 'in'} ${esc(GROUP_LABEL[e.more!] ?? 'this group')}.</div>`;
    } else if (e.act === 'ask' || e.act === 'continue') {
      const q = e.act === 'continue' ? it.summary : e.question ?? '';
      html = `${kind('Kiln AI')}${title(e.act === 'continue' ? 'Continue the chat' : 'Ask Kiln AI')}`
        + `<p class="kp-pv-sum">${esc(q)}</p>`
        + `<p class="kp-pv-sum">Kiln AI reads the wiki and the API reference and answers with links to its sources. It uses Z.ai's GLM via OpenRouter and can be wrong. Don't share personal info.</p>`
        + (this.status ? `<p class="kp-pv-path">${this.status.enabled ? `${this.status.left} of ${this.status.perDay} questions left today` : 'Switched off right now'}</p>` : '')
        + open('ask');
    } else switch (it.kind) {
      case 'type': {
        const members = (this.index.membersOfType.get(it.ti) ?? []).map((mi) => this.index.member(mi)).filter((m): m is Item => !!m);
        html = `${kind(`${it.badge} · ${it.meta || 'Kiln'}`)}${title(it.title)}<p class="kp-pv-path">${esc(it.sub)}</p>`
          + (it.sig ? `<pre class="kp-pv-sig"><code>${highlight(it.sig, 'cs')}</code></pre>` : '')
          + (it.summary ? `<p class="kp-pv-sum">${esc(it.summary)}</p>` : '')
          + (members.length ? `<h4 class="kp-pv-h">Members · ${members.length}</h4><ul class="kp-pv-list">${members.slice(0, 10).map((m) => `<li><a href="${esc(m.url)}" tabindex="-1"><code>${esc(m.title)}</code><span>${esc(m.badge)}</span></a></li>`).join('')}</ul>` : '')
          + open();
        break;
      }
      case 'member':
        html = `${kind(it.badge)}${title(it.title)}<p class="kp-pv-path">${esc(it.sub)}</p>`
          + (it.sig ? `<pre class="kp-pv-sig"><code>${highlight(it.sig, 'cs')}</code></pre>` : this.members === 'loading' ? '<p class="kp-pv-path">Loading the declaration…</p>' : '')
          + (it.summary ? `<p class="kp-pv-sum">${esc(it.summary)}</p>` : '') + open();
        break;
      case 'page': {
        const hs = (it.headings ?? []).filter((h) => h[2] === 2);
        // the wiki's section, once (the "In the wiki" suggestions already start with it)
        const where = it.sub.replace(/^Wiki · /, '');
        html = `${kind(where ? `Wiki · ${where}` : 'Wiki')}${title(it.title)}`
          + (it.summary ? `<p class="kp-pv-sum">${esc(it.summary)}</p>` : '')
          + (hs.length ? `<h4 class="kp-pv-h">On this page</h4><ul class="kp-pv-list">${hs.slice(0, 9).map(([t, id]) => `<li><a href="${esc(`${it.url}#${id}`)}" tabindex="-1"><span>${esc(t)}</span></a></li>`).join('')}</ul>` : '')
          + open();
        break;
      }
      case 'command': {
        const c = this.commands.get(it.meta ?? '');
        html = `${kind('Command')}${title(it.title)}<p class="kp-pv-sum">${esc(it.summary)}</p>`
          + (c?.action === 'copy' && c.meta ? `<pre class="kp-pv-code">${highlight(c.meta, 'sh')}</pre>` : '')
          + (c?.url ? `<p class="kp-pv-path">${esc(c.external ? new URL(c.url).host : c.url)}</p>` : '')
          + open(c?.action === 'copy' ? 'copy' : c?.action === 'chat' ? 'start' : c?.external ? 'open in a new tab' : 'open');
        break;
      }
      default:
        html = `${kind(it.badge || it.kind)}${title(it.title)}${it.sub ? `<p class="kp-pv-path">${esc(it.sub)}</p>` : ''}`
          + (it.summary ? `<p class="kp-pv-sum">${esc(it.summary)}</p>` : '') + open();
    }
    this.preview.innerHTML = html;
    this.preview.scrollTop = 0;
  }

  private renderFoot(): void {
    const k = (s: string) => `<kbd>${s}</kbd>`;
    this.foot.innerHTML = this.view === 'search'
      ? `<span>${k('↑')}${k('↓')} move</span><span>${k('↵')} open</span><span>${k(MOD)}${k('↵')} new tab</span><span>${k('Tab')} next group</span><span>${k('Esc')} close</span><span class="kp-end">${icon('spark')}Ask anything</span>`
      : `<span>${k('↵')} send</span><span>${k('Shift')}${k('↵')} new line</span><span>${k('Esc')} back to search</span><span class="kp-end">${icon('spark')}Kiln AI</span>`;
  }

  // ---- events --------------------------------------------------------------------------------------------------------

  private bind(): void {
    this.input.addEventListener('input', () => {
      if (this.frame) cancelAnimationFrame(this.frame);
      this.frame = requestAnimationFrame(() => { this.frame = 0; this.runSearch(true); });
    });
    this.input.addEventListener('keydown', (e) => {
      if (e.isComposing) return;
      const page = Math.max(3, Math.floor(this.list.clientHeight / 52));
      if (/^(Arrow(Up|Down)|Page(Up|Down)|Home|End|Tab)$/.test(e.key)) this.chosen = true;
      switch (e.key) {
        case 'ArrowDown': e.preventDefault(); this.setActive(this.active + 1, true); break;
        case 'ArrowUp': e.preventDefault(); this.setActive(this.active - 1, true); break;
        case 'PageDown': e.preventDefault(); this.setActive(Math.min(this.entries.length - 1, this.active + page), true); break;
        case 'PageUp': e.preventDefault(); this.setActive(Math.max(0, this.active - page), true); break;
        case 'Home': if (e.ctrlKey || e.metaKey) { e.preventDefault(); this.setActive(0, true); } break;
        case 'End': if (e.ctrlKey || e.metaKey) { e.preventDefault(); this.setActive(this.entries.length - 1, true); } break;
        case 'Tab': e.preventDefault(); this.moveGroup(e.shiftKey ? -1 : 1); break;
        case 'Enter': e.preventDefault(); this.activate(this.active, e.ctrlKey || e.metaKey || e.shiftKey); break;
      }
    });
    this.list.addEventListener('pointermove', (e) => {
      const row = (e.target as Element).closest<HTMLElement>('.kp-row');
      if (row && Number(row.dataset.i) !== this.active) this.setActive(Number(row.dataset.i), false);
    });
    this.list.addEventListener('mousedown', (e) => { if ((e.target as Element).closest('.kp-row')) e.preventDefault(); });
    this.list.addEventListener('click', (e) => {
      const row = (e.target as Element).closest<HTMLElement>('.kp-row');
      if (!row) return;
      const i = Number(row.dataset.i);
      const modified = e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0;
      if (row.tagName === 'A' && modified) { const it = this.entries[i]?.item; if (it) this.remember(it); return; }
      e.preventDefault();
      this.activate(i, modified);
    });
    this.list.addEventListener('auxclick', (e) => {
      const row = (e.target as Element).closest<HTMLElement>('a.kp-row');
      if (row && e.button === 1) { const it = this.entries[Number(row.dataset.i)]?.item; if (it) this.remember(it); }
    });
    this.preview.addEventListener('click', (e) => {
      const a = (e.target as Element).closest<HTMLAnchorElement>('a[href]');
      if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      const it = this.entries[this.active]?.item;
      if (it) this.remember(it);
      this.go(a.getAttribute('href')!, false);
    });
    this.notice.addEventListener('click', (e) => {
      if (!(e.target as Element).closest('[data-retry]')) return;
      this.load();
      this.input.focus();
    });
    this.dialog.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !e.isComposing) {
        e.preventDefault();
        e.stopPropagation();
        if (this.view === 'chat') this.showSearch();
        else this.close();
      }
    });
    this.dialog.addEventListener('cancel', (e) => {
      e.preventDefault();
      if (this.view === 'chat') this.showSearch();
      else this.close();
    });
    this.dialog.addEventListener('close', () => this.lockScroll(false));
    this.dialog.addEventListener('click', (e) => {
      if (e.target === this.dialog) this.close();
      if ((e.target as Element).closest('[data-close]')) this.close();
    });
    this.root.querySelector('[data-back]')!.addEventListener('click', () => this.showSearch());
    this.root.querySelector('[data-new]')!.addEventListener('click', () => this.newChat());
    this.ta.addEventListener('input', () => this.onCompose());
    this.ta.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        this.submit();
      }
    });
    this.root.querySelector('.kp-compose')!.addEventListener('submit', (e) => { e.preventDefault(); this.submit(); });
    this.stopBtn.addEventListener('click', () => this.stop());
    this.log.addEventListener('scroll', () => { this.stick = this.log.scrollHeight - this.log.scrollTop - this.log.clientHeight < 40; }, { passive: true });
    this.log.addEventListener('click', (e) => this.onLogClick(e));
  }

  // ---- chat ----------------------------------------------------------------------------------------------------------

  private showChat(): void {
    this.view = 'chat';
    this.searchView.hidden = true;
    this.chatView.hidden = false;
    this.renderFoot();
    this.renderLog();
    this.onCompose();
    void this.loadStatus();
    void this.loadOwner();
    requestAnimationFrame(() => { this.log.scrollTop = this.log.scrollHeight; });
    this.ta.focus({ preventScroll: true });
  }

  private loadStatus(): Promise<void> {
    return (this.statusLoading ??= fetchStatus(this.ctx.chatUrl).then((s) => {
      // the count an answer gave holds until its own reset
      if (s && this.known && (!this.known.resets || Date.parse(s.resets) <= Date.parse(this.known.resets))) s.left = Math.min(s.left, this.known.left);
      if (s) this.status = s;
      if (s?.model) this.setModel(s.model);
      this.renderLeft();
      if (this.view === 'chat' && !this.turns.length) this.renderLog();
      this.onCompose();
    }).finally(() => { setTimeout(() => { this.statusLoading = null; }, 60e3); }));
  }

  private setModel(m: ModelInfo | undefined): void {
    if (!m) return;
    this.model = m;
    this.modelNote.textContent = modelLine(m);
  }

  // The owner's model picker: shown only when HQ answers with the owner's list (anyone else gets no picker, and the
  // server refuses a model from anyone else anyway).
  private loadOwner(): Promise<void> {
    return (this.ownerLoading ??= ownerModels(this.ctx.ownerUrl).then((o) => {
      this.owner = o && o.models.length ? o : null;
      this.renderPicker();
    }));
  }

  private renderPicker(): void {
    const o = this.owner;
    this.picker.hidden = !o;
    if (!o) { this.picker.replaceChildren(); return; }
    const was = this.picker.value || o.current;
    this.picker.replaceChildren(...o.models.map((m) => {
      const opt = document.createElement('option');
      opt.value = m.id;
      opt.textContent = m.label;
      return opt;
    }));
    this.picker.value = o.models.some((m) => m.id === was) ? was : o.current;
  }

  private renderLeft(): void {
    const s = this.status;
    this.leftNote.textContent = s?.enabled ? `${s.left} of ${s.perDay} questions left today` : '';
  }

  private onCompose(): void {
    const max = this.status?.maxChars ?? 600;
    const n = [...this.ta.value].length;
    this.count.hidden = n < max * 0.8;
    this.count.textContent = `${n}/${max}`;
    this.count.toggleAttribute('data-over', n > max);
    const busy = !!this.controller;
    const answered = this.turns.filter((t) => t.state === 'done' || (t.state === 'stopped' && t.a)).length;
    const full = answered >= (this.status?.maxTurns ?? 10);
    const none = !!this.status?.enabled && this.status.left <= 0;
    this.send.disabled = busy || !this.ta.value.trim() || n > max || full || none || this.status?.enabled === false;
    this.send.hidden = busy;
    this.stopBtn.hidden = !busy;
    this.ta.placeholder = none ? `No questions left today. Kiln AI is back ${backAt(this.status?.resets ?? '') || 'tomorrow'}.`
      : this.status?.enabled === false ? 'Kiln AI is switched off right now.'
      : full ? 'This chat is full. Start a new one to keep asking.' : this.turns.length ? 'Ask a follow-up…' : 'Ask about Kiln, mods or the API…';
    this.ta.disabled = full || none || this.status?.enabled === false;
    if (!('fieldSizing' in this.ta.style)) {
      this.ta.style.height = 'auto';
      this.ta.style.height = `${Math.min(this.ta.scrollHeight, 136)}px`;
    }
  }

  private submit(): void {
    const q = this.ta.value.trim();
    if (!q || this.send.disabled) return;
    this.ta.value = '';
    this.ask(q);
  }

  private ask(question: string): void {
    if (this.controller) return;
    const q = question.trim().replace(/\r\n?/g, '\n');
    if (!q) return;
    const history: Message[] = this.turns
      .filter((t) => t.state === 'done' || (t.state === 'stopped' && t.a))
      .flatMap((t) => [{ role: 'user' as const, content: t.q }, { role: 'assistant' as const, content: t.a }]);
    const turn: Turn = { q, a: '', sources: [], state: 'waiting' };
    this.turns.push(turn);
    const max = this.status?.maxChars ?? 600;
    if ([...q].length > max) {
      turn.state = 'error';
      turn.error = { code: 'long', message: `Questions can be up to ${max} characters. Try a shorter one.`, resets: '' };
      this.renderLog();
      return;
    }
    const controller = new AbortController();
    this.controller = controller;
    this.stick = true;
    this.renderLog();
    this.onCompose();
    this.log.setAttribute('aria-busy', 'true');
    this.announce('Kiln AI is answering');
    const index = this.turns.length - 1;
    // the owner's test questions go through HQ with the picked model; everyone else's to the public endpoint
    const owner = this.owner && !this.picker.hidden ? this.owner : null;
    const body = { messages: [...history, { role: 'user' as const, content: q }], ...(this.ctx.page && { page: this.ctx.page }), ...(owner && { model: this.picker.value || owner.current }) };
    ask(owner ? this.ctx.ownerChatUrl : this.ctx.chatUrl, body, {
      meta: ({ left, perDay, model }) => { this.setModel(model); this.known = { left, resets: this.status?.resets ?? '' }; if (this.status) Object.assign(this.status, { left, perDay }); else this.status = { enabled: true, left, perDay, resets: '', maxChars: 600, maxTurns: 10 }; this.renderLeft(); },
      sources: (s) => { turn.sources = s.map((x) => ({ ...x, url: safeHref(x.url, location.origin) ?? '' })).filter((x) => x.url); this.paintTurn(index); },
      delta: (text) => { turn.a += text; turn.state = 'streaming'; this.paintTurn(index); },
      done: ({ finish, left }) => { turn.finish = finish; this.known = { left, resets: this.status?.resets ?? '' }; if (this.status) this.status.left = left; this.renderLeft(); },
    }, controller.signal, owner ? { csrf: owner.csrf } : undefined).then(() => {
      turn.state = 'done';
      this.announce(`Kiln AI answered${turn.sources.length ? ` with ${turn.sources.length} sources` : ''}.`);
    }, (e: unknown) => {
      if ((e as Error)?.name === 'AbortError') { turn.state = 'stopped'; this.announce('Stopped'); return; }
      const err = e instanceof ChatError ? e : new ChatError('upstream', "Kiln AI couldn't answer just now. Try again in a moment.");
      turn.state = turn.a && err.code !== 'provider' ? 'stopped' : 'error';
      turn.error = { code: err.code, message: err.message, resets: err.resets };
      if (err.code === 'limit') {
        this.known = { left: 0, resets: err.resets || this.status?.resets || '' };
        if (this.status) Object.assign(this.status, { left: 0, ...(err.resets && { resets: err.resets }) });
      }
      if (err.code === 'off' && this.status && !owner) this.status.enabled = false;
      // HQ's sign-in ended: the picker goes, and the next question is a public one
      if (err.code === 'owner') { this.owner = null; this.renderPicker(); }
      this.announce(err.message);
    }).finally(() => {
      if (this.controller === controller) this.controller = null;
      this.log.setAttribute('aria-busy', 'false');
      this.saveChat();
      this.renderLog();
      this.onCompose();
      this.renderLeft();
      if (this.view === 'chat' && this.dialog.open && !this.ta.disabled) this.ta.focus({ preventScroll: true });
    });
  }

  private stop(): void {
    this.controller?.abort();
  }

  private newChat(): void {
    this.controller?.abort();
    this.controller = null;
    this.turns = [];
    store.set(session, CHAT_KEY, null);
    this.renderLog();
    this.onCompose();
    this.ta.value = '';
    this.ta.focus();
    this.announce('New chat');
  }

  private renderLog(): void {
    if (!this.turns.length) {
      const off = this.status && !this.status.enabled;
      this.log.innerHTML = `<div class="kp-hello"><h3>${off ? 'Kiln AI is switched off' : 'Ask Kiln AI'}</h3>`
        + `<p>${off ? 'Search still works: press Esc to go back.' : 'Questions about Kiln, the launcher, servers, mods and the modding API. Answers come from the wiki and the API reference, with links to the pages they use.'}</p>`
        + (off ? '' : `<div class="kp-ex">${EXAMPLES.map((q) => `<button type="button" data-example="${esc(q)}">${esc(q)}</button>`).join('')}</div>`) + '</div>';
      return;
    }
    this.log.innerHTML = this.turns.map((t, i) => `<section class="kp-turn" data-turn="${i}" aria-label="Question ${i + 1}">${this.turnHtml(t, i)}</section>`).join('');
    if (this.stick) this.log.scrollTop = this.log.scrollHeight;
  }

  private paintTurn(i: number): void {
    if (this.streamFrame) return;
    this.streamFrame = requestAnimationFrame(() => {
      this.streamFrame = 0;
      const el = this.log.querySelector<HTMLElement>(`[data-turn="${i}"]`);
      const t = this.turns[i];
      if (!el || !t) return;
      el.innerHTML = this.turnHtml(t, i);
      if (this.stick) this.log.scrollTop = this.log.scrollHeight;
    });
  }

  private turnHtml(t: Turn, i: number): string {
    const cite = (n: number) => { const s = t.sources.find((x) => x.n === n); return s ? { url: s.url, title: s.title } : null; };
    const live = t.state === 'waiting' || t.state === 'streaming';
    let html = `<div class="kp-ask"><p><span class="kp-sr">You asked: </span>${esc(t.q)}</p></div><div class="kp-answer">`
      + `<div class="kp-a-head">${icon('spark')}<strong>Kiln AI</strong>${live ? '<span>· answering</span>' : ''}</div>`;
    if (t.state === 'waiting') {
      html += `<div class="kp-wait"><span class="kp-dots" aria-hidden="true"><i></i><i></i><i></i></span>${t.sources.length ? `Reading ${t.sources.length} pages of the docs…` : 'Looking through the docs…'}</div>`;
      if (t.sources.length) html += `<div class="kp-reading" aria-hidden="true">${t.sources.slice(0, 6).map((s) => `<span>${esc(s.title)}</span>`).join('')}</div>`;
    }
    if (t.a) html += `<div class="kp-md">${renderMarkdown(t.a, { cite, origin: location.origin })}${t.state === 'streaming' ? '<span class="kp-cursor" aria-hidden="true"></span>' : ''}</div>`;
    if (!live && t.a) {
      const cited = new Set([...t.a.matchAll(/\[(\d{1,2}(?:\s*,\s*\d{1,2})*)\](?!\()/g)].flatMap((m) => m[1].split(/\s*,\s*/).map(Number)));
      const shown = t.sources.filter((s) => cited.has(s.n));
      const list = shown.length ? shown : t.sources.slice(0, 3);
      if (list.length) {
        html += `<div class="kp-sources"><h3>${shown.length ? 'Sources' : 'Related pages'}</h3><ul class="kp-cards">${list.map((s) => `<li><a class="kp-card" href="${esc(s.url)}">`
          + `<span class="kp-ic" data-k="${s.kind === 'wiki' ? 'page' : s.kind === 'guide' ? 'guide' : 'type'}">${icon(SOURCE_ICON[s.kind] ?? 'page')}</span>`
          + `<span><strong>${shown.length ? `<span class="kp-n">${s.n}</span>` : ''}${esc(s.title)}</strong><small>${esc(SOURCE_KIND[s.kind] ?? 'Docs')}${s.page && s.page !== s.title ? ` · ${esc(s.page)}` : ''}</small></span></a></li>`).join('')}</ul></div>`;
      }
      if (t.finish === 'length') html += '<p class="kp-a-tools">The answer reached its length limit. Ask a follow-up for the rest.</p>';
      if (t.state === 'stopped' && !t.error) html += '<p class="kp-a-tools">Stopped.</p>';
      html += `<div class="kp-a-tools"><button class="kp-btn" type="button" data-copy-answer="${i}">${icon('copy')}Copy answer</button></div>`;
    }
    if (t.error) html += this.alertHtml(t.error, i);
    return html + '</div>';
  }

  private alertHtml(err: NonNullable<Turn['error']>, i: number): string {
    const back = `<button class="kp-btn" type="button" data-back-search>${icon('search')}Back to search</button>`;
    const retry = `<button class="kp-btn" type="button" data-retry-turn="${i}">${icon('retry')}Try again</button>`;
    const at = localTime(err.resets);
    switch (err.code) {
      case 'limit':
        return `<div class="kp-alert" role="status">${icon('clock')}<strong>That's all the questions for today</strong><p>${esc(err.message)}${at ? ` That's ${esc(at)} your time.` : ''}</p><div class="kp-actions">${back}</div></div>`;
      case 'busy':
        return `<div class="kp-alert" role="status">${icon('clock')}<strong>Kiln AI is resting until tomorrow</strong><p>${esc(err.message)}${at ? ` That's ${esc(at)} your time.` : ''}</p><div class="kp-actions">${back}</div></div>`;
      case 'off':
        return `<div class="kp-alert" role="status">${icon('alert')}<strong>Kiln AI is switched off</strong><p>${esc(err.message)}</p><div class="kp-actions">${back}</div></div>`;
      case 'turns': case 'size':
        return `<div class="kp-alert" role="status">${icon('alert')}<strong>This chat is full</strong><p>${esc(err.message)}</p><div class="kp-actions"><button class="kp-btn" type="button" data-new-chat>${icon('plus')}New chat</button></div></div>`;
      case 'long': case 'empty': case 'invalid':
        return `<div class="kp-alert" data-kind="error" role="status">${icon('alert')}<strong>That question can't be sent</strong><p>${esc(err.message)}</p></div>`;
      default:
        return `<div class="kp-alert" data-kind="error" role="status">${icon('alert')}<strong>${err.code === 'slow' ? 'One moment' : 'No answer this time'}</strong><p>${esc(err.message)}</p><div class="kp-actions">${retry}</div></div>`;
    }
  }

  private onLogClick(e: MouseEvent): void {
    const t = e.target as Element;
    const ex = t.closest<HTMLElement>('[data-example]');
    if (ex) return void this.ask(ex.dataset.example!);
    const copy = t.closest<HTMLButtonElement>('[data-copy-code]');
    if (copy) {
      const code = copy.closest('.kp-code')?.querySelector('code')?.textContent ?? '';
      void copyText(code).then((ok) => flash(copy, ok ? 'Copied' : 'Copy failed'));
      return;
    }
    const answer = t.closest<HTMLButtonElement>('[data-copy-answer]');
    if (answer) {
      const turn = this.turns[Number(answer.dataset.copyAnswer)];
      if (turn) void copyText(turn.a).then((ok) => flash(answer, ok ? 'Copied' : 'Copy failed', true));
      return;
    }
    const retry = t.closest<HTMLElement>('[data-retry-turn]');
    if (retry) {
      const i = Number(retry.dataset.retryTurn);
      const turn = this.turns[i];
      if (turn && !this.controller) { this.turns.splice(i, 1); this.ask(turn.q); }
      return;
    }
    if (t.closest('[data-back-search]')) return void this.showSearch();
    if (t.closest('[data-new-chat]')) return void this.newChat();
    const a = t.closest<HTMLAnchorElement>('a[href]');
    if (a && !(e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0)) {
      e.preventDefault();
      this.saveChat();
      this.go(a.getAttribute('href')!, false);
    }
  }

  private saveChat(): void {
    const turns = this.turns.map(({ q, a, sources, state, finish, error }) => ({ q, a, sources, state: state === 'waiting' || state === 'streaming' ? 'stopped' : state, finish, error }));
    store.set(session, CHAT_KEY, turns.length ? { v: 1, turns } : null);
  }

  private restoreChat(): Turn[] {
    const saved = store.get<{ v?: number; turns?: Turn[] }>(session, CHAT_KEY, {});
    if (saved.v !== 1 || !Array.isArray(saved.turns)) return [];
    return saved.turns.filter((t) => t && typeof t.q === 'string' && typeof t.a === 'string').slice(-20).map((t) => ({
      q: t.q, a: t.a, state: (['done', 'stopped', 'error'] as const).includes(t.state as 'done') ? t.state : 'stopped', finish: t.finish, error: t.error,
      sources: (Array.isArray(t.sources) ? t.sources : []).filter((s) => s && typeof s.url === 'string' && safeHref(s.url, location.origin) === s.url),
    }));
  }

  // ---- little things -------------------------------------------------------------------------------------------------

  private announce(text: string): void {
    clearTimeout(this.announceTimer);
    this.announceTimer = window.setTimeout(() => { this.live.textContent = text; }, 350);
  }

  private toast(text: string): void {
    const el = document.createElement('div');
    el.className = 'kp-toast';
    el.setAttribute('role', 'status');
    el.innerHTML = `${icon('check')}<span>${esc(text)}</span>`;
    (this.root.querySelector('.kp-theme') as HTMLElement).append(el);
    setTimeout(() => el.remove(), 2600);
  }
}

function deepActive(): Element | null {
  let a: Element | null = document.activeElement;
  while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
  return a;
}

async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* not allowed: the old way */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:-100px;opacity:0';
    document.body.append(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch { return false; }
}

function flash(btn: HTMLElement, text: string, keepIcon = false): void {
  const was = btn.innerHTML;
  btn.innerHTML = keepIcon ? `${icon('check')}${esc(text)}` : esc(text);
  btn.setAttribute('data-done', '');
  setTimeout(() => { btn.innerHTML = was; btn.removeAttribute('data-done'); }, 1600);
}

let instance: Palette | null = null;
function palette(): Palette {
  if (!instance) {
    if (!customElements.get('kiln-palette')) customElements.define('kiln-palette', Palette);
    instance = document.createElement('kiln-palette') as Palette;
    instance.init(context());
    document.body.append(instance);
  }
  return instance;
}

export function open(o?: OpenOptions): void { palette().open(o); }
export function close(): void { instance?.close(); }
export function isOpen(): boolean { return !!instance?.isOpen(); }
export function prefetch(intent = false): void { palette().prefetch(intent); }

/** An ISO time as the reader's own clock time ("7:00 PM"), or '' */
function localTime(iso: string): string {
  const when = iso ? new Date(iso) : null;
  return when && !Number.isNaN(when.getTime()) ? when.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '';
}

/** "at 7:00 PM" for a reset time, or '' */
function backAt(iso: string): string {
  const t = localTime(iso);
  return t ? `at ${t}` : '';
}
