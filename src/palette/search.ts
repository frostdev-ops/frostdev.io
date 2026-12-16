// The palette's search: one in-memory list of everything it can open (wiki pages and their sections, the API
// reference's namespaces, types, members, service pages and modder's guide, and commands), ranked per keystroke.
//
// Ranking, best first: the whole name exactly > the name starts with it > a word or camel hump in the name starts with
// it > its initials (ba → BlockAt) > anywhere in the name > the letters in order (fuzzy) > one or two typos. Tiers are
// 150 to 200 points apart; inside a tier a closer, shorter match scores up to 99 more and the kind of entry adds at most
// 60, so a better tier always wins. The site the palette is on adds 20 to its own entries (the API reference prefers
// types and members, the wiki its pages). A member name that many types share ("Loot" on 50 of them) is no precise hit
// and drops up to a tier (60 × log2 of the count from 3 copies, at most 220), so "loot" opens with the loot pages and
// Loot* types, not 50 identical properties. Several words must each match the name or, for less, its context and summary.
// "Type.Member" and "Kiln.Type" match qualified names.
//
// Index files (all built with the sites, fetched once per page):
//   /kiln/palette/wiki.json           src/pages/kiln/palette/wiki.json.ts: wiki pages, their sections, their API services
//   <api>/palette-index.json          Kiln's tools/docs-site/palette_index.py: namespaces, types, members, guide pages
//   <api>/palette-members.json        the same tool: each member's declaration and summary, in palette-index.json's order

export type Kind = 'page' | 'section' | 'namespace' | 'type' | 'member' | 'service' | 'guide' | 'heading' | 'command' | 'ask';
type Audience = 'players' | 'servers' | 'packs' | 'authors';
export type Group = Audience | 'ask' | 'wiki' | 'api' | 'members' | 'guide' | 'commands';
export type Site = 'wiki' | 'api';

export interface Item {
  id: string;
  kind: Kind;
  group: Group;
  audience?: Audience;
  title: string;
  /** the title in lower case */
  l: string;
  /** the qualified name in lower case (kiln.build for the type Build, build.blockat for its member BlockAt), or '' */
  q: string;
  /** context, summary and keywords in lower case, for several-word queries */
  t: string;
  /** what the entry belongs to: the page of a section, the namespace of a type, the type of a member */
  sub: string;
  summary: string;
  sig: string;
  url: string;
  /** a short kind label: class, method, guide… */
  badge: string;
  /** a type's or member's single-letter kind code (c, s, m, p…), for its icon */
  code: string;
  /** added to every match (generated types are lower) */
  boost: number;
  /** taken off every match, outside the kind limit: a member name many types share */
  dup: number;
  /** palette-index.json's type index (types and members) */
  ti: number;
  /** palette-index.json's member index (members), -1 otherwise */
  mi: number;
  /** a wiki page's headings [text, id, depth, snippet], for the preview */
  headings?: WikiHeading[];
  /** a wiki page's section title, or a command's or page's extra data */
  meta?: string;
  /** camel-hump and word initials in lower case (BlockAt → ba), computed on first use */
  ini?: string;
  /** the title's words in lower case with their offsets, computed on first use */
  words?: [string, number][];
  /** which letters the title, the qualified name and the text contain (maskOf), to skip entries that can't match */
  ml: number;
  mq: number;
  mt: number;
}

export interface Hit { item: Item; score: number; ranges: number[] }

export type WikiHeading = [text: string, id: string, depth: number, snippet: string];
export interface WikiPage { t: string; u: string; d: string; s: string; st?: string; h: WikiHeading[]; api?: string[] }
export interface WikiDoc { v: 1; pages: WikiPage[] }

export interface ApiDoc {
  v: 1; release?: string; asm: string[]; ns: ([string, string] | string)[];
  t: [name: string, page: string, kind: string, asm: number, ns: number, sig: string, summary: string, gen: number][];
  m: [type: number, name: string, kind: string, anchor: string, overloads: number, sig?: string, summary?: string][];
  g: [title: string, href: string, kind: string, page: string, text: string][];
}
export interface MembersDoc { v: 1; n: number; m: [sig: string, summary: string][] }

export interface Command {
  id: string; title: string; summary: string; keywords?: string; url?: string; icon: string; hint?: string;
  /** an action instead of a link: copy (meta: the text), chat (open Kiln AI), clear (forget recents) */
  action?: 'copy' | 'chat' | 'clear';
  meta?: string;
  /** opens in a new tab (other sites) */
  external?: boolean;
}

export const TYPE_KIND: Record<string, string> = { c: 'class', s: 'struct', e: 'enum', i: 'interface', d: 'delegate' };
export const MEMBER_KIND: Record<string, string> = { m: 'method', p: 'property', f: 'field', v: 'event', k: 'constructor', o: 'operator' };

/** DocFX's element id for a uid (\W as _), and a member's anchor on its type's page from its code in the index. */
export const hid = (s: string) => s.replace(/\W/g, '_');
export function memberAnchor(page: string, name: string, code: string): string {
  const own = hid(page.replace(/\.html$/, ''));
  if (code === '') return `${own}_${hid(name)}_`;
  if (code === '=') return `${own}_${hid(name)}`;
  return code.startsWith('#') ? code.slice(1) : own + code;
}

/** A bit per letter a–z, one for any digit, one for '.' and one for '_': a term can only be inside a string whose mask
 *  has all of the term's bits. */
export function maskOf(s: string): number {
  let m = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c >= 97 && c <= 122) m |= 1 << (c - 97);
    else if (c >= 48 && c <= 57) m |= 1 << 26;
    else if (c === 46) m |= 1 << 27;
    else if (c === 95) m |= 1 << 28;
  }
  return m;
}
const bits = (m: number) => { let n = 0; for (; m; m &= m - 1) n++; return n; };

const isUpper = (c: number) => c >= 65 && c <= 90;
const isLower = (c: number) => c >= 97 && c <= 122;
const isDigit = (c: number) => c >= 48 && c <= 57;
const isAlnum = (c: number) => isUpper(c) || isLower(c) || isDigit(c);

/** Whether a word or camel hump starts at i: after a non-letter, at a lower→upper step, or at the last capital of an
 *  acronym before a lower-case letter (HTTPServer: S). */
export function boundary(s: string, i: number): boolean {
  if (i <= 0) return true;
  const p = s.charCodeAt(i - 1), c = s.charCodeAt(i);
  if (!isAlnum(p)) return isAlnum(c);
  if (isUpper(c)) return !isUpper(p) || isLower(s.charCodeAt(i + 1));
  return isDigit(c) && !isDigit(p);
}

function wordsOf(item: Item): [string, number][] {
  if (item.words) return item.words;
  const out: [string, number][] = [];
  const s = item.title;
  let start = -1;
  for (let i = 0; i <= s.length; i++) {
    const at = i < s.length && isAlnum(s.charCodeAt(i));
    if (at && start >= 0 && boundary(s, i)) { out.push([s.slice(start, i).toLowerCase(), start]); start = i; }
    else if (at && start < 0) start = i;
    else if (!at && start >= 0) { out.push([s.slice(start, i).toLowerCase(), start]); start = -1; }
  }
  return (item.words = out);
}
const initials = (item: Item) => (item.ini ??= wordsOf(item).map(([w]) => w[0]).join(''));

/** Restricted Damerau–Levenshtein distance, stopping early above max. */
export function typoDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const m = a.length, n = b.length;
  let prev2 = new Array<number>(n + 1).fill(0), prev = Array.from({ length: n + 1 }, (_, j) => j), cur = new Array<number>(n + 1).fill(0);
  for (let i = 1; i <= m; i++) {
    cur[0] = i;
    let low = cur[0];
    for (let j = 1; j <= n; j++) {
      const cost = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a.charCodeAt(i - 1) === b.charCodeAt(j - 2) && a.charCodeAt(i - 2) === b.charCodeAt(j - 1)) v = Math.min(v, prev2[j - 2] + 1);
      cur[j] = v;
      if (v < low) low = v;
    }
    if (low > max) return max + 1;
    [prev2, prev, cur] = [prev, cur, prev2];
  }
  return prev[n];
}

export const TIER = { exact: 1000, prefix: 800, word: 600, initials: 550, inside: 400, fuzzy: 200, typo: 50 } as const;

interface NameHit { s: number; r: number[] }

/** One term against an item's title (or, for a dotted term, its qualified name): the best tier it reaches. depth 0 stops
 *  at "anywhere in the name", 1 adds the letters in order, 2 adds typos. */
export function matchName(item: Item, term: string, depth = 2): NameHit | null {
  const dotted = term.includes('.') && item.q;
  const l = dotted ? item.q : item.l;
  const name = dotted ? '' : item.title;
  const len = term.length;
  // ranges on the title only: a dotted match marks the part of the title it covers
  const mark = (start: number, end: number) => {
    if (!dotted) return [start, end];
    const off = l.length - item.l.length;
    const s = Math.max(0, start - off), e = end - off;
    return e > 0 ? [s, e] : [];
  };
  if (l === term) return { s: TIER.exact + 99, r: mark(0, len) };
  // "Kiln.Build" (a service page, a namespace) is also just "Build", one step below the type itself
  if (!dotted && l.startsWith('kiln.') && !term.startsWith('kiln')) {
    const short = l.slice(5);
    if (short === term) return { s: TIER.exact + 90, r: [5, 5 + len] };
    if (short.startsWith(term)) return { s: TIER.prefix + 90 - Math.min(90, (short.length - len) * 3), r: [5, 5 + len] };
  }
  if (l.startsWith(term)) return { s: TIER.prefix + 99 - Math.min(99, (l.length - len) * 3), r: mark(0, len) };
  if (dotted && l.endsWith(term) && l[l.length - len - 1] === '.') return { s: TIER.prefix + 90, r: mark(l.length - len, l.length) };
  let inside = -1;
  for (let i = l.indexOf(term, 1); i >= 0; i = l.indexOf(term, i + 1)) {
    if (dotted ? l[i - 1] === '.' : boundary(name, i)) return { s: TIER.word + 99 - Math.min(99, i * 2 + (l.length - len)), r: mark(i, i + len) };
    if (inside < 0) inside = i;
  }
  if (dotted) return inside >= 0 ? { s: TIER.inside + 60 - Math.min(60, inside), r: mark(inside, inside + len) } : null;
  if (len >= 2 && len <= 8 && /^[a-z0-9]+$/.test(term)) {
    const ini = initials(item);
    if (ini.length >= len && ini.startsWith(term)) {
      const ws = wordsOf(item), r: number[] = [];
      for (let k = 0; k < len; k++) r.push(ws[k][1], ws[k][1] + 1);
      return { s: TIER.initials + 99 - Math.min(99, (ini.length - len) * 10), r };
    }
  }
  if (inside >= 0) return { s: TIER.inside + 99 - Math.min(99, inside * 2 + (l.length - len)), r: [inside, inside + len] };
  if (depth < 1) return null;
  if (len >= 3) {
    // the letters in order, close together: each next letter at the nearest word start, else the nearest letter. At most
    // half of them may be loose (neither a word start nor right after the one before), or "dokcer" finds the d, o, k, c,
    // e and r scattered through headLookAtActiveSource before the typo pass finds Docker.
    const r: number[] = [];
    let at = 0, gaps = 0, hits = 0, first = -1, last = -1, loose = 0;
    for (let k = 0; k < len; k++) {
      const ch = term[k];
      let i = l.indexOf(ch, at);
      if (i < 0) return depth > 1 ? fuzzyTypo(item, term) : null;
      for (let j = i; j >= 0 && j < l.length && j - i < 12; j = l.indexOf(ch, j + 1)) if (boundary(name, j)) { i = j; hits++; break; }
      if (!boundary(name, i) && !(last >= 0 && i === last + 1)) loose++;
      if (first < 0) first = i;
      else gaps += i - last - 1;
      last = i;
      if (r.length && r[r.length - 1] === i) r[r.length - 1] = i + 1;
      else r.push(i, i + 1);
      at = i + 1;
    }
    if (last - first + 1 <= len * 3 && loose <= Math.ceil(len / 2)) return { s: TIER.fuzzy + 99 - Math.min(99, gaps * 6 + first + (len - hits) * 2), r };
  }
  return depth > 1 ? fuzzyTypo(item, term) : null;
}

export function fuzzyTypo(item: Item, term: string): NameHit | null {
  const len = term.length;
  if (len < 4 || !/^[a-z0-9]+$/.test(term)) return null;
  const max = len >= 8 ? 2 : 1;
  let best: NameHit | null = null;
  const ws = wordsOf(item);
  // a word of the title, or (for one-word queries against two-word names: "blockat") the title without spaces
  const tries: [string, number][] = ws.length > 1 ? [...ws, [item.l.replace(/[^a-z0-9]/g, ''), 0]] : ws;
  for (const [w, at] of tries) {
    if (w.length + max < len) continue;
    if (w.charCodeAt(0) !== term.charCodeAt(0) && w.charCodeAt(1) !== term.charCodeAt(1)) continue;
    let d = max + 1;
    for (const n of [len - 1, len, len + 1]) if (n > 0 && n <= w.length) d = Math.min(d, typoDistance(term, w.slice(0, n), max));
    if (d <= max) {
      const s = TIER.typo + 99 - d * 40 - Math.min(40, at + Math.max(0, w.length - len) * 2);
      if (!best || s > best.s) best = { s, r: [at, at + Math.min(w.length, len)] };
    }
  }
  return best;
}

/** A term somewhere in the context, summary or keywords: at a word start, or (3+ letters) anywhere. */
function matchText(item: Item, term: string): number {
  const t = item.t;
  for (let i = t.indexOf(term); i >= 0; i = t.indexOf(term, i + 1)) if (i === 0 || !isAlnum(t.charCodeAt(i - 1))) return 120;
  return term.length >= 3 && t.includes(term) ? 60 : -1;
}

const KIND_BONUS: Record<Kind, number> = { page: 40, command: 34, type: 36, namespace: 30, service: 32, guide: 32, section: 22, heading: 20, member: 24, ask: 0 };

/** The query as the index sees it: trimmed, lower case, "Kiln." kept (tried both ways), a call's parentheses dropped. */
export function normalize(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, ' ').replace(/\(.*$/, '').replace(/[`'"]/g, '').trim();
}

// Words a question is made of but no page is about ("how do I add a new item with a recipe" → "item recipe").
const STOP = new Set(('a an and any are as at be been but by can could did do does doing for from get got has have how i if in into is it its '
  + 'just kiln like make me my need of on or our please should so some tell than that the their them then there these this those to '
  + 'use using want was way we were what when where which while who why will with without work works would you your add new set '
  + 'there\'s what\'s it\'s i\'m can\'t don\'t doesn\'t explain difference between about anything something possible able').split(' '));

/** A question's searchable words, without the words every question has. */
export function keywords(raw: string): string[] {
  return normalize(raw).replace(/[?!.,;:]+/g, ' ').split(' ').filter((w) => w.length >= 3 && !STOP.has(w)).slice(0, 6);
}

export class SearchIndex {
  items: Item[] = [];
  /** API types' members (indices into items), for previews */
  membersOfType = new Map<number, number[]>();
  private typeItems: Item[] = [];
  private memberItems: Item[] = [];
  private pageBySlug = new Map<string, Item>();
  release = '';

  addCommands(commands: Command[]): Item[] {
    this.items = this.items.filter((i) => i.kind !== 'command');
    const out: Item[] = [];
    for (const c of commands) {
      out.push(item({
        id: `cmd:${c.id}`, kind: 'command', group: 'commands', title: c.title, summary: c.summary, url: c.url ?? '',
        badge: c.hint ?? '', t: `${c.keywords ?? ''} ${c.summary}`, meta: c.id,
      }));
    }
    this.items.push(...out);
    return out;
  }

  addWiki(doc: WikiDoc): void {
    if (!doc || doc.v !== 1 || !Array.isArray(doc.pages)) throw new Error('wiki index');
    for (const p of doc.pages) {
      // Keep wiki as the source for scoring. A heading belongs to the same audience as its page.
      const audience = p.s === 'Players' ? 'players' : p.s === 'Server admins' ? 'servers'
        : p.s === 'Crucible modpacks' ? 'packs' : 'authors';
      const page = item({
        audience, id: `wiki:${p.u}`, kind: 'page', group: 'wiki', title: p.t, sub: p.s, summary: p.d, url: p.u, badge: 'wiki',
        t: `${p.s} ${p.d} ${(p.api ?? []).join(' ')}`, headings: p.h, meta: (p.api ?? []).join(' '), boost: p.st === 'pending' ? -4 : 0,
      });
      this.items.push(page);
      this.pageBySlug.set(p.u, page);
      for (const [text, id, depth, snippet] of p.h) {
        this.items.push(item({
          audience, id: `wiki:${p.u}#${id}`, kind: 'section', group: 'wiki', title: text, sub: p.t, summary: snippet, url: `${p.u}#${id}`,
          badge: 'section', t: `${p.t} ${snippet}`, boost: depth > 2 ? -6 : 0,
        }));
      }
    }
  }

  /** Wiki pages that cover an API service (assembly), for "read about it in the wiki": the pages about it first
   *  (it comes first in their list), then pages about fewer services. */
  wikiFor(assembly: string): Item[] {
    const rank = (p: Item) => {
      const list = (p.meta ?? '').split(' ');
      const at = list.indexOf(assembly);
      return at < 0 ? -1 : at * 10 + list.length;
    };
    return [...this.pageBySlug.values()].filter((p) => rank(p) >= 0).sort((a, b) => rank(a) - rank(b));
  }
  wikiPage(path: string): Item | undefined { return this.pageBySlug.get(path); }

  /** palette-index.json's entries, all at once (tests, and small indexes). */
  addApi(doc: ApiDoc, base: string): void {
    for (const _ of this.apiSteps(doc, base)) { /* every batch at once */ }
  }

  /** The same, a batch at a time with a pause between (await pause()), so a page never stalls while 50 000 entries go in. */
  async addApiAsync(doc: ApiDoc, base: string, pause: () => Promise<void>): Promise<void> {
    for (const _ of this.apiSteps(doc, base)) await pause();
  }

  private *apiSteps(doc: ApiDoc, base: string): Generator<void> {
    if (!doc || doc.v !== 1 || !Array.isArray(doc.t) || !Array.isArray(doc.m)) throw new Error('API index');
    this.release = doc.release ?? '';
    const ns = (doc.ns ?? []).map((n) => (Array.isArray(n) ? n : [n, '']));
    for (const [name, page] of ns) {
      if (!name) continue;
      this.items.push(item({
        id: `ns:${name}`, kind: 'namespace', group: 'api', title: name, q: name.toLowerCase(), sub: 'Namespace',
        url: page ? `${base}api/${page}` : '', badge: 'namespace', t: 'namespace',
      }));
    }
    yield;
    this.typeItems = doc.t.map(([name, page, kind, ai, ni, sig, summary, gen], ti) => {
      const n = ns[ni]?.[0] ?? '';
      const it = item({
        id: `t:${page}`, kind: 'type', group: 'api', title: name, q: `${n ? `${n}.` : ''}${name}`.toLowerCase(), sub: n || doc.asm[ai] || '',
        summary, sig, url: `${base}api/${page}`, badge: TYPE_KIND[kind] ?? 'type', code: kind, boost: gen ? -30 : 0, ti,
        t: `${n} ${doc.asm[ai] ?? ''} ${summary}`, meta: doc.asm[ai] ?? '',
      });
      this.items.push(it);
      return it;
    });
    yield;
    this.memberItems = [];
    for (let mi = 0; mi < doc.m.length; mi++) {
      if (mi && mi % 6000 === 0) yield;
      const [ti, name, kind, code, overloads, sig, summary] = doc.m[mi];
      const t = doc.t[ti];
      const type = this.typeItems[ti];
      if (!t || !type || typeof name !== 'string') { this.memberItems.push(null as unknown as Item); continue; }
      const it = item({
        id: `m:${t[1]}#${name}`, kind: 'member', group: 'members', title: name, q: `${t[0]}.${name}`.toLowerCase(),
        sub: overloads > 1 ? `${t[0]} · ${overloads} overloads` : t[0], summary: summary ?? '', sig: sig ?? '',
        url: `${base}api/${t[1]}#${memberAnchor(t[1], name, code)}`, badge: MEMBER_KIND[kind] ?? 'member', code: kind,
        boost: t[7] ? -30 : 0, ti, mi, t: `${t[0]} ${summary ?? ''}`,
      });
      this.items.push(it);
      let list = this.membersOfType.get(ti);
      if (!list) this.membersOfType.set(ti, (list = []));
      list.push(mi);
      this.memberItems.push(it);
    }
    const copies = new Map<string, number>();
    for (const it of this.memberItems) if (it) copies.set(it.l, (copies.get(it.l) ?? 0) + 1);
    for (const it of this.memberItems) {
      const n = it ? copies.get(it.l) ?? 1 : 1;
      if (n >= 3) it.dup = Math.min(220, Math.round(60 * Math.log2(n)));
    }
    yield;
    for (const [title, href, kind, page, text] of doc.g ?? []) {
      const k: Kind = kind === 'h' ? 'heading' : kind === 'g' ? 'guide' : 'service';
      this.items.push(item({
        id: `g:${href}`, kind: k, group: k === 'service' ? 'api' : 'guide', title, sub: k === 'heading' ? page : k === 'guide' ? "Modder's guide" : 'API service',
        summary: text, url: `${base}${href}`, badge: k === 'heading' ? 'section' : k === 'guide' ? 'guide' : kind === 'o' ? 'overview' : 'service',
        q: k === 'service' ? title.toLowerCase() : '', t: `${page} ${text}`,
      }));
    }
  }

  /** palette-members.json: each member's declaration and summary, once it arrives. */
  addMembers(doc: MembersDoc): boolean {
    if (!doc || doc.v !== 1 || !Array.isArray(doc.m) || doc.n !== this.memberItems.length || doc.m.length !== doc.n) return false;
    doc.m.forEach(([sig, summary], i) => {
      const it = this.memberItems[i];
      if (!it) return;
      it.sig = sig || it.sig;
      if (summary) { it.summary = summary; it.t = `${it.t} ${summary.toLowerCase()}`; it.mt = maskOf(it.t); }
    });
    return true;
  }

  type(ti: number): Item | undefined { return this.typeItems[ti]; }
  member(mi: number): Item | undefined { return this.memberItems[mi]; }

  /** Entries about a question's words: all of them if anything has all of them, else the best with one word left out. */
  related(raw: string, site: Site): Hit[] {
    const words = keywords(raw);
    if (!words.length) return [];
    let hits = this.search(words.join(' '), site, 60);
    if (hits.length || words.length < 2) return hits;
    for (let i = 0; i < words.length; i++) {
      const fewer = this.search(words.filter((_, j) => j !== i).join(' '), site, 60);
      if (fewer.length && (!hits.length || fewer[0].score > hits[0].score)) hits = fewer;
    }
    return hits;
  }

  search(raw: string, site: Site, limit = 400): Hit[] {
    const query = normalize(raw);
    if (!query) return [];
    const short = query.startsWith('kiln.') && query.length > 5 ? query.slice(5) : '';
    const terms = query.split(' ').filter(Boolean).slice(0, 8);
    const hits: Hit[] = [];
    const add = (it: Item, best: NameHit) => {
      const own = site === 'api' ? it.group !== 'wiki' : it.group === 'wiki';
      const bonus = KIND_BONUS[it.kind] + (own ? 20 : 0) + it.boost + (it.summary || it.kind === 'command' ? 0 : -8);
      hits.push({ item: it, score: best.s + Math.max(-60, Math.min(60, bonus)) - it.dup, ranges: mergeRanges(best.r) });
    };
    if (terms.length === 1) {
      const dotted = query.includes('.');
      const masks = [query, short].filter(Boolean).map((t) => [t, maskOf(t)] as const);
      const seen = new Set<Item>();
      for (const it of this.items) {
        // one letter only matches at the start of a word, and never a member (every type has an A or an X)
        if (query.length === 1 && it.kind === 'member') continue;
        let best: NameHit | null = null;
        for (const [t, m] of masks) {
          const mask = dotted && it.q ? it.mq : it.ml;
          if ((mask & m) !== m) continue;
          const b = matchName(it, t, 1);
          if (b && (!best || b.s > best.s)) best = b;
        }
        if (best && query.length === 1 && best.s < TIER.initials) best = null;
        // a word of the summary or context ("position" finds BlockAt, "the block at a position"), for much less
        if (!best && query.length >= 4 && !dotted && (it.mt & masks[0][1]) === masks[0][1]) {
          const t = matchText(it, query);
          if (t > 60) best = { s: t, r: [] };
        }
        if (best) { add(it, best); seen.add(it); }
      }
      // typos only when the names hardly match: "blokat", "registery"
      if (query.length >= 4 && !dotted && hits.filter((h) => h.score >= TIER.inside).length < 8) {
        const m = maskOf(query), max = query.length >= 8 ? 2 : 1;
        for (const it of this.items) {
          if (seen.has(it) || bits(m & ~it.ml) > max) continue;
          const b = fuzzyTypo(it, query);
          if (b) add(it, b);
        }
      }
    } else {
      const masks = terms.map(maskOf);
      const phraseMask = maskOf(query.replace(/ /g, ''));
      for (const it of this.items) {
        let best: NameHit | null = null;
        // the whole phrase in the title first ("first mod" in "Your first mod"), else word by word
        if ((it.ml & phraseMask) === phraseMask) {
          const phrase = matchName(it, query, 0);
          if (phrase) best = { s: phrase.s + 40, r: phrase.r };
        }
        if (!best) {
          let sum = 0, named = 0;
          const r: number[] = [];
          for (let k = 0; k < terms.length; k++) {
            const term = terms[k], m = masks[k];
            // whole words only: scattered letters of several words light up half of every title
            const h = (it.ml & m) === m ? matchName(it, term, 0) : null;
            if (h) { sum += h.s; named++; r.push(...h.r); continue; }
            const t = (it.mt & m) === m ? matchText(it, term) : -1;
            if (t < 0) { sum = -1; break; }
            sum += t;
          }
          if (sum < 0) continue;
          best = { s: Math.round(sum / terms.length) - (named ? 0 : 20), r };
        }
        add(it, best);
      }
    }
    hits.sort((a, b) => b.score - a.score || a.item.title.length - b.item.title.length || (a.item.title < b.item.title ? -1 : a.item.title > b.item.title ? 1 : 0));
    return hits.length > limit ? hits.slice(0, limit) : hits;
  }
}

function mergeRanges(r: number[]): number[] {
  if (r.length <= 2) return r;
  const pairs: [number, number][] = [];
  for (let i = 0; i < r.length; i += 2) if (r[i + 1] > r[i]) pairs.push([r[i], r[i + 1]]);
  pairs.sort((a, b) => a[0] - b[0]);
  const out: number[] = [];
  for (const [s, e] of pairs) {
    if (out.length && s <= out[out.length - 1]) out[out.length - 1] = Math.max(out[out.length - 1], e);
    else out.push(s, e);
  }
  return out;
}

function item(p: Partial<Item> & Pick<Item, 'id' | 'kind' | 'group' | 'title'>): Item {
  const it: Item = {
    l: p.title.toLowerCase(), q: '', sub: '', summary: '', sig: '', url: '', badge: '', code: '', boost: 0, dup: 0, ti: -1, mi: -1,
    ...p, t: (p.t ?? '').toLowerCase(), ml: 0, mq: 0, mt: 0,
  };
  it.ml = maskOf(it.l);
  it.mq = maskOf(it.q);
  it.mt = maskOf(it.t);
  return it;
}

export interface GroupView { group: Group; label: string; hits: Hit[]; more: number }

export const GROUP_LABEL: Record<Group, string> = {
  players: 'Players', servers: 'Server admins', packs: 'Modpack makers', authors: 'Mod authors',
  ask: 'Kiln AI', wiki: 'Wiki', api: 'API reference', members: 'Members', guide: "Modder's guide", commands: 'Commands',
};
const GROUP_LIMIT: Record<Group, number> = { players: 2, servers: 2, packs: 2, authors: 2, ask: 1, wiki: 6, api: 6, members: 6, guide: 4, commands: 4 };

/** Hits in groups, the group with the best hit first; each group cut to its limit unless expanded. */
export function groupHits(hits: Hit[], expanded: ReadonlySet<Group> = new Set(), docs?: Site): GroupView[] {
  const by = new Map<Group, Hit[]>();
  for (const h of hits) {
    const group = docs && h.item.audience ? h.item.audience : h.item.group;
    let list = by.get(group);
    if (!list) by.set(group, (list = []));
    list.push(h);
  }
  // Leave room for the reading groups on the wiki, even when a prefix also matches many types.
  const mixed = docs === 'wiki' && hits.some((hit) => hit.item.audience);
  const groups = [...by.entries()].map(([group, list]) => {
    const compact = mixed && (group === 'api' || group === 'members');
    const limit = expanded.has(group) ? 50 : compact ? 2 : GROUP_LIMIT[group];
    return { group, label: GROUP_LABEL[group], hits: list.slice(0, limit), more: Math.max(0, Math.min(list.length, 50) - limit), top: list[0].score };
  });
  groups.sort((a, b) => b.top - a.top);
  return groups.map(({ top: _top, ...g }) => g);
}
