// node --test src/palette/palette.test.mjs (npm run test:palette): the command palette's search ranking, question
// detection, Markdown safety and Kiln AI's stream reader. No browser, no network.
import { kilnWikiSections } from '../data/kiln.ts';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { groupHits, matchName, memberAnchor, normalize, SearchIndex, TIER } from './search.ts';
import { isQuestion } from './question.ts';
import { escapeHtml, highlight, renderMarkdown, safeHref } from './markdown.ts';
import { ask, ChatError, modelInfo, modelLine, OWNER_HINT, ownerModels, SseParser, status } from './chat.ts';

// ---- a small index in the published formats ------------------------------------------------------------------------
const WIKI = { v: 1, pages: [
  { t: 'Your first mod', u: '/kiln/wiki/first-mod', d: 'Make a mod from a template and test it.', s: 'Modding', st: 'works',
    h: [['What you need', 'what-you-need', 2, 'The .NET 10 SDK and a test server.'], ['1. Make the mod', '1-make-the-mod', 2, 'kiln new mod MyMod']], api: ['Kiln.Api'] },
  { t: 'Hooks', u: '/kiln/wiki/hooks', d: 'Run your code when the game calls a function.', s: 'Modding', h: [['Overriding a native', 'overriding-a-native', 2, 'Replace a game function.']], api: ['Kiln.Hooks'] },
  { t: 'Build edits', u: '/kiln/wiki/build-edits', d: 'Change what players build.', s: 'Gameplay', h: [], api: ['Kiln.Build'] },
] };
const API = {
  v: 1, release: '0.2.0-dev.32.35', asm: ['Kiln.Build', 'Kiln.Hooks', 'Kiln.Game'], ns: [['Kiln', 'Kiln.html'], ['Kiln.Registry', 'Kiln.Registry.html']],
  t: [
    ['Build', 'Kiln.Build.html', 'c', 0, 0, 'static class Build', 'Changes the world the way the game saves it.', 0],
    ['BuildingBlockTable', 'Kiln.BuildingBlockTable.html', 'c', 2, 0, 'class BuildingBlockTable', 'keen::BuildingBlockTable', 1],
    ['Hooks', 'Kiln.Hooks.html', 'c', 1, 0, 'static class Hooks', 'Hook game functions.', 0],
    ['Registry', 'Kiln.Registry.Registry.html', 'c', 0, 1, 'class Registry', 'A registry of definitions.', 0],
    ['HTTPServerOptions', 'Kiln.HTTPServerOptions.html', 'c', 0, 0, 'class HTTPServerOptions', 'Options.', 0],
  ],
  m: [[0, 'BlockAt', 'm', '', 2], [0, 'PlaceOnce', 'm', '', 1], [0, 'PlacementCapability', 'f', '=', 1], [2, 'Before', 'm', '#Kiln_Hooks_Before__1', 1], [1, 'Rows', 'f', '=', 1]],
  g: [['API reference overview', 'api/index.html', 'o', '', 'Every assembly.'], ['Kiln.Build', 'api/services/Kiln.Build.html', 'a', '', 'Blocks and props.'],
    ['Hooks', 'modding/hooks.html', 'g', '', 'Hook any game function.'], ['Overriding a native', 'modding/hooks.html#overriding-a-native', 'h', 'Hooks', 'Override a native.']],
};
const MEMBERS = { v: 1, n: 5, m: [
  ['static BlockQueryResult BlockAt(WorldPosition position)', 'The block at a position.'], ['static bool PlaceOnce(string key)', 'Places once per world.'],
  ['const string PlacementCapability = "build.placement"', 'The placement capability.'], ['static void Before(string name)', 'Runs before.'], ['int Rows', ''],
] };
const make = () => {
  const ix = new SearchIndex();
  ix.addWiki(WIKI);
  ix.addApi(API, '/kiln/api/');
  ix.addMembers(MEMBERS);
  ix.addCommands([{ id: 'download', title: 'Download the Kiln Launcher', summary: 'Get Kiln.', keywords: 'install launcher', url: '/kiln/download', icon: 'download' }]);
  return ix;
};
const top = (ix, q, site = 'api', n = 1) => ix.search(q, site).slice(0, n).map((h) => `${h.item.kind}:${h.item.title}`);

test('exact beats prefix beats a word start beats initials beats inside beats fuzzy beats a typo', () => {
  const it = (title) => ({ id: title, kind: 'type', group: 'api', title, l: title.toLowerCase(), q: '', t: '', sub: '', summary: '', sig: '', url: '', badge: '', code: '', boost: 0, dup: 0, ti: -1, mi: -1, ml: 0, mq: 0, mt: 0 });
  const s = (title, q) => matchName(it(title), q)?.s ?? -1;
  const exact = s('Block', 'block'), prefix = s('BlockAt', 'block'), word = s('GetBlock', 'block'), initials = s('BlockAt', 'ba');
  const inside = s('Unblocked', 'block'), fuzzy = s('Unblocked', 'ubk'), typo = s('Registry', 'regsitry');
  assert.ok(exact >= TIER.exact && exact > prefix, `exact ${exact} > prefix ${prefix}`);
  assert.ok(prefix >= TIER.prefix && prefix > word, `prefix ${prefix} > word ${word}`);
  assert.ok(word >= TIER.word && word > initials, `word ${word} > initials ${initials}`);
  assert.ok(initials >= TIER.initials && initials > inside, `initials ${initials} > inside ${inside}`);
  assert.ok(inside >= TIER.inside && inside > fuzzy, `inside ${inside} > fuzzy ${fuzzy}`);
  assert.ok(fuzzy >= TIER.fuzzy && fuzzy > typo, `fuzzy ${fuzzy} > typo ${typo}`);
  assert.ok(typo >= TIER.typo, `typo ${typo}`);
  assert.equal(s('Registry', 'xyz'), -1);
  // the best tier wins whatever the kind or site adds (at most 60, the tiers are 150+ apart)
  assert.ok(TIER.exact - (TIER.prefix + 99) > 60 && TIER.prefix - (TIER.word + 99) > 60);
});

test('the search finds exact names first, then prefixes, and marks what matched', () => {
  const ix = make();
  assert.deepEqual(top(ix, 'build', 'api', 2), ['type:Build', 'service:Kiln.Build']);
  const hits = ix.search('blockat', 'api');
  assert.equal(hits[0].item.title, 'BlockAt');
  assert.deepEqual(hits[0].ranges, [0, 7]);
  assert.equal(hits[0].item.url, '/kiln/api/api/Kiln.Build.html#Kiln_Build_BlockAt_');
  assert.equal(ix.search('plac', 'api')[0].item.title, 'PlaceOnce');
  assert.equal(ix.search('placeonce', 'api')[0].item.sig, 'static bool PlaceOnce(string key)');
});

test('API entries rank above wiki pages on the API reference, and the other way round on the wiki', () => {
  const ix = make();
  assert.deepEqual(top(ix, 'hooks', 'api'), ['type:Hooks']);
  assert.deepEqual(top(ix, 'hooks', 'wiki'), ['page:Hooks']);
  // but a better match wins on either site
  assert.deepEqual(top(ix, 'build edits', 'api'), ['page:Build edits']);
  assert.deepEqual(top(ix, 'buildingblocktable', 'wiki'), ['type:BuildingBlockTable']);
});

test('qualified names, camel humps, initials, typos and phrases', () => {
  const ix = make();
  assert.deepEqual(top(ix, 'Build.BlockAt'), ['member:BlockAt']);
  assert.deepEqual(top(ix, 'build.blockat()'), ['member:BlockAt']);
  assert.deepEqual(top(ix, 'Kiln.Build', 'api', 2).sort(), ['service:Kiln.Build', 'type:Build']);
  assert.deepEqual(top(ix, 'Kiln.Registry.Registry'), ['type:Registry']);
  assert.deepEqual(top(ix, 'server'), ['type:HTTPServerOptions']);
  assert.deepEqual(top(ix, 'pc'), ['member:PlacementCapability']);
  assert.deepEqual(top(ix, 'blokat'), ['member:BlockAt']);
  assert.deepEqual(top(ix, 'regsitry'), ['type:Registry']);
  assert.deepEqual(top(ix, 'first mod', 'wiki'), ['page:Your first mod']);
  assert.deepEqual(top(ix, 'overriding native', 'wiki'), ['section:Overriding a native']);
  assert.deepEqual(top(ix, 'launcher', 'wiki'), ['command:Download the Kiln Launcher']);
  // words of the summary count for less than the name
  assert.ok(ix.search('block position', 'api').some((h) => h.item.title === 'BlockAt'));
  // one letter: only word starts, and no members
  assert.ok(ix.search('b', 'api').every((h) => h.item.kind !== 'member' && h.score >= TIER.initials));
  assert.deepEqual(ix.search('zzzzqqq', 'api'), []);
  assert.equal(normalize('  Kiln.Build.BlockAt(WorldPosition)  '), 'kiln.build.blockat');
});

test('generated game types rank below Kiln\'s own', () => {
  const ix = make();
  const hits = ix.search('buil', 'api').map((h) => h.item.title);
  assert.ok(hits.indexOf('Build') < hits.indexOf('BuildingBlockTable'));
});

test('member anchors match DocFX ids, and member details arrive from palette-members.json', () => {
  assert.equal(memberAnchor('Kiln.Build.html', 'BlockAt', ''), 'Kiln_Build_BlockAt_');
  assert.equal(memberAnchor('Kiln.Build.html', 'Grid', '='), 'Kiln_Build_Grid');
  assert.equal(memberAnchor('Kiln.Hooks.html', 'Before', '#Kiln_Hooks_Before__1'), 'Kiln_Hooks_Before__1');
  assert.equal(memberAnchor('Kiln.Build.html', 'Place', '_System_String_'), 'Kiln_Build_System_String_');
  const ix = new SearchIndex();
  ix.addApi(API, '/kiln/api/');
  assert.equal(ix.addMembers({ ...MEMBERS, n: 4 }), false, 'a file for another index is ignored');
  assert.equal(ix.member(0).sig, '');
  assert.equal(ix.addMembers(MEMBERS), true);
  assert.equal(ix.member(0).summary, 'The block at a position.');
  assert.ok(ix.search('position', 'api').some((h) => h.item.title === 'BlockAt'));
  assert.deepEqual(ix.membersOfType.get(0), [0, 1, 2]);
});

test('results come in groups, the best group first, cut to a few each with a count of the rest', () => {
  const ix = new SearchIndex();
  ix.addApi({ ...API, t: Array.from({ length: 12 }, (_, i) => [`Thing${i}`, `Kiln.Thing${i}.html`, 'c', 0, 0, '', '', 0]), m: [] }, '/kiln/api/');
  ix.addWiki({ v: 1, pages: [{ t: 'Things', u: '/kiln/wiki/things', d: '', s: 'Players', h: [] }] });
  const groups = groupHits(ix.search('thing', 'wiki'));
  assert.equal(groups[0].group, 'wiki');
  assert.equal(groups[1].group, 'api');
  assert.equal(groups[1].hits.length, 6);
  assert.equal(groups[1].more, 6);
  assert.equal(groupHits(ix.search('thing', 'wiki'), new Set(['api']))[1].hits.length, 12);
});

test('the index loads in batches without changing the result', async () => {
  const a = new SearchIndex(), b = new SearchIndex();
  a.addApi(API, '/x/');
  let pauses = 0;
  await b.addApiAsync(API, '/x/', async () => { pauses++; });
  assert.ok(pauses >= 3);
  assert.deepEqual(a.items.map((i) => i.id), b.items.map((i) => i.id));
  assert.throws(() => new SearchIndex().addApi({ v: 2 }, '/'), /API index/);
  assert.throws(() => new SearchIndex().addWiki({ v: 1 }), /wiki index/);
});

// The real indexes, when they are built here: every query stays fast.
const DOCS = process.env.KP_API_SITE;
test('the real API reference index: the top hits and the time per keystroke', { skip: !DOCS || !existsSync(`${DOCS}/palette-index.json`) }, () => {
  const ix = new SearchIndex();
  ix.addApi(JSON.parse(readFileSync(`${DOCS}/palette-index.json`, 'utf8')), '/kiln/api/');
  ix.addMembers(JSON.parse(readFileSync(`${DOCS}/palette-members.json`, 'utf8')));
  assert.equal(ix.search('Build.BlockAt', 'api')[0].item.title, 'BlockAt');
  assert.equal(ix.search('build', 'api')[0].item.title, 'Build');
  for (const q of ['b', 'bu', 'build', 'blockat', 'blokat', 'player inventory', 'onload', 'registr']) {
    const t = performance.now();
    ix.search(q, 'api');
    assert.ok(performance.now() - t < 120, `${q} took ${performance.now() - t} ms`);
  }
});

// ---- question detection ------------------------------------------------------------------------------------------
test('questions go to Kiln AI first; names and short phrases stay searches', () => {
  for (const q of ['How do I add a new item?', 'how to install kiln', 'what is a data pack', 'can I run a server on linux',
    'Why does my mod crash on load', 'explain hooks', 'is there a way to spawn creatures', 'make a mod that adds a sword',
    "I want to change the loot in my world", 'difference between data packs and code mods', 'does kiln work with emf mods',
    'where are the logs?', 'spawn creatures near the player when it rains at night']) assert.equal(isQuestion(q), true, q);
  for (const q of ['Build.BlockAt', 'OnLoad()', 'first mod', 'hooks', 'loot rules', 'how', 'spawn creature', '/kiln/wiki',
    'ItemDefinition', 'Kiln.Registry.Registry', 'help', 'build edits', 'what', '??', 'new items and recipes']) assert.equal(isQuestion(q), false, q);
});

// ---- Markdown safety -------------------------------------------------------------------------------------------------
const TAGS = new Set(['p', 'a', 'code', 'pre', 'strong', 'em', 'del', 'ul', 'ol', 'li', 'h4', 'h5', 'blockquote', 'hr', 'br', 'div', 'span', 'button', 'table', 'thead', 'tbody', 'tr', 'th', 'td']);
const ATTRS = new Set(['href', 'class', 'title', 'data-cite', 'data-lang', 'data-copy-code', 'type', 'aria-label', 'start']);
const assertSafe = (html) => {
  for (const [, tag, attrs] of html.matchAll(/<\/?([a-z0-9]+)([^>]*)>/g)) {
    assert.ok(TAGS.has(tag), `tag ${tag} in ${html}`);
    for (const [, name] of attrs.matchAll(/\s([^\s=]+)(?:="[^"]*")?/g)) assert.ok(ATTRS.has(name), `attribute ${name} in ${html}`);
    for (const [, value] of attrs.matchAll(/href="([^"]*)"/g)) assert.match(value, /^(\/kiln(\/|$)|#)/, `href ${value}`);
  }
  // raw HTML only ever as text (escaped): no tag but the renderer's own, no event handler or script URL in a tag
  assert.doesNotMatch(html, /<(?:script|img|iframe|svg|style|object|embed)/i);
  for (const [tag] of html.matchAll(/<[^>]+>/g)) assert.doesNotMatch(tag, /\son\w+=|javascript:/i, tag);
};

test('Markdown: everything is escaped, and only links to this site\'s Kiln pages stay links', () => {
  const evil = [
    '<script>alert(1)</script>', '<img src=x onerror=alert(1)>', '[x](javascript:alert(1))', '[x](JaVaScRiPt:alert(1))', '[x](https://evil.example/)',
    '[x](//evil.example/kiln/)', '[x](/\\evil.example)', '[x](/kiln/x"onmouseover="alert(1))', '[x](/privacy)', '[x](data:text/html,hi)',
    '<https://evil.example>', '**<b>bold</b>**', '`<script>`', '```html\n<script>alert(1)</script>\n```', '[a [b] c](/kiln/wiki "t")',
    '| a | <i>b</i> |\n|---|---|\n| <x> | [y](https://evil.example) |', '> <iframe src=x>', '[x](https://frostdev.io.evil.example/kiln/)',
    '[x](https://user:pw@frostdev.io/kiln/)', '<svg onload=alert(1)>', '[1](/kiln/x) [2]', '![img](/kiln/x.png)',
  ];
  for (const md of evil) assertSafe(renderMarkdown(md, { origin: 'https://frostdev.io', cite: (n) => (n === 1 ? { url: '/kiln/wiki/hooks', title: 'Hooks' } : null) }));
  const html = renderMarkdown('See [Hooks](/kiln/wiki/hooks), [the API](https://frostdev.io/kiln/api/api/Kiln.Hooks.html#x) and [bad](https://evil.example).', { origin: 'https://frostdev.io' });
  assert.match(html, /<a href="\/kiln\/wiki\/hooks">Hooks<\/a>/);
  assert.match(html, /<a href="\/kiln\/api\/api\/Kiln.Hooks.html#x">the API<\/a>/);
  assert.match(html, /<span class="kp-unlinked">bad<\/span>/);
  assert.equal(safeHref('/kiln/wiki/hooks#a', 'http://127.0.0.1:4390'), '/kiln/wiki/hooks#a');
  assert.equal(safeHref('http://127.0.0.1:4390/kiln/x', 'http://127.0.0.1:4390'), '/kiln/x');
  assert.equal(safeHref('/kilnx/evil'), null);
  assert.equal(safeHref('https://evil.example/kiln/'), null);
  assert.equal(escapeHtml('<a href="x">\'&'), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;');
});

test('Markdown: code blocks, inline code, lists, emphasis, tables and citations', () => {
  const md = [
    'Use `Build.BlockAt` **first**, then *read* it.', '', '1. One', '2. Two', '   - nested `x`', '', '- a', '- b', '',
    '```csharp', 'var x = "s"; // note', 'public class A {}', '```', '', '| A | B |', '|:-|-:|', '| 1 | 2 |', '', 'Cited [1] and [1, 2] but not [3].', '', '> quoted', '', '---',
  ].join('\n');
  const cite = (n) => (n <= 2 ? { url: `/kiln/wiki/p${n}`, title: `Page ${n}` } : null);
  const html = renderMarkdown(md, { cite });
  assertSafe(html);
  assert.match(html, /<code>Build.BlockAt<\/code> <strong>first<\/strong>, then <em>read<\/em>/);
  assert.match(html, /<ol><li>One<\/li><li>Two<ul><li>nested <code>x<\/code><\/li><\/ul><\/li><\/ol>/);
  assert.match(html, /<ul><li>a<\/li><li>b<\/li><\/ul>/);
  assert.match(html, /<div class="kp-code"><div class="kp-code-bar"><span>C#<\/span><button type="button" class="kp-copy" data-copy-code/);
  assert.match(html, /<span class="tk">var<\/span> x = <span class="ts">&quot;s&quot;<\/span>; <span class="tc">\/\/ note<\/span>/);
  assert.match(html, /<th class="kp-left">|<th>A<\/th>/);
  assert.match(html, /<td class="kp-right">2<\/td>/);
  assert.match(html, /<a class="kp-cite" href="\/kiln\/wiki\/p1" data-cite="1" title="Page 1">1<\/a> and <a class="kp-cite"[^>]*>1<\/a><a class="kp-cite" href="\/kiln\/wiki\/p2"/);
  assert.match(html, /not \[3\]\./);
  assert.match(html, /<blockquote><p>quoted<\/p><\/blockquote><hr>/);
  // snake_case and spaced-out stars stay as they are
  assert.equal(renderMarkdown('my_mod_name and 2 * 3 * 4'), '<p>my_mod_name and 2 * 3 * 4</p>');
});

test('Markdown: a half-streamed answer renders (an open fence is code up to the end)', () => {
  const html = renderMarkdown('Steps:\n\n```json\n{ "format": 1,\n  "items"');
  assertSafe(html);
  assert.match(html, /<pre><code data-lang="json">\{ <span class="tt">&quot;format&quot;<\/span>: <span class="tn">1<\/span>,\n  <span class="ts">&quot;items&quot;<\/span><\/code><\/pre>/);
  assert.equal(renderMarkdown('**bo'), '<p>**bo</p>');
  assert.equal(renderMarkdown('[Hoo'), '<p>[Hoo</p>');
  assert.equal(highlight('<b>', 'unknown'), '&lt;b&gt;');
});

// ---- the stream ------------------------------------------------------------------------------------------------------
test('the event-stream reader handles any chunking, CRLF, comments and multi-line data', () => {
  const text = ': ping\r\n\r\nevent: meta\r\ndata: {"left":3}\r\n\r\nevent: delta\ndata: {"text":"a"}\n\nevent: delta\ndata: line1\ndata: line2\n\n';
  for (const size of [1, 2, 3, 7, 1000]) {
    const p = new SseParser();
    const out = [];
    for (let i = 0; i < text.length; i += size) out.push(...p.feed(text.slice(i, i + size)));
    assert.deepEqual(out, [{ event: 'meta', data: '{"left":3}' }, { event: 'delta', data: '{"text":"a"}' }, { event: 'delta', data: 'line1\nline2' }], `chunks of ${size}`);
  }
});

const sse = (events, { split = 5 } = {}) => {
  const text = events.map(([e, d]) => `event: ${e}\ndata: ${JSON.stringify(d)}\n\n`).join('');
  const bytes = new TextEncoder().encode(text);
  return new ReadableStream({ start(c) { for (let i = 0; i < bytes.length; i += split) c.enqueue(bytes.slice(i, i + split)); c.close(); } });
};
const withFetch = async (impl, f) => {
  const was = globalThis.fetch;
  globalThis.fetch = impl;
  try { return await f(); } finally { globalThis.fetch = was; }
};

test('ask(): posts the conversation without credentials and hands each event to its handler', async () => {
  let sent;
  const got = { deltas: '', sources: null, meta: null, done: null };
  await withFetch(async (url, init) => {
    sent = { url, init };
    return new Response(sse([['meta', { left: 4, perDay: 25 }], ['sources', { sources: [{ n: 1, title: 'Hooks', page: 'Hooks', url: '/kiln/wiki/hooks', kind: 'wiki' }, { bad: 1 }] }],
      ['delta', { text: 'Use ' }], ['delta', { text: 'hooks [1].' }], ['done', { finish: 'stop', left: 4 }]]), { headers: { 'content-type': 'text/event-stream; charset=utf-8' } });
  }, () => ask('/kiln/ai/chat', { messages: [{ role: 'user', content: 'How do hooks work?' }], page: '/kiln/wiki/hooks' }, {
    meta: (m) => { got.meta = m; }, sources: (s) => { got.sources = s; }, delta: (t) => { got.deltas += t; }, done: (d) => { got.done = d; },
  }));
  assert.equal(sent.url, '/kiln/ai/chat');
  assert.equal(sent.init.method, 'POST');
  assert.equal(sent.init.credentials, 'omit');
  assert.deepEqual(JSON.parse(sent.init.body), { messages: [{ role: 'user', content: 'How do hooks work?' }], page: '/kiln/wiki/hooks' });
  assert.deepEqual(got.meta, { left: 4, perDay: 25 });
  assert.equal(sent.init.headers['x-csrf-token'], undefined);
  assert.equal(got.sources.length, 1);
  assert.equal(got.deltas, 'Use hooks [1].');
  assert.deepEqual(got.done, { finish: 'stop', left: 4 });
});

test('ask(): a refusal, a stopped stream and a cut-off stream are ChatErrors with the server\'s words', async () => {
  const refused = await withFetch(async () => Response.json({ error: 'limit', message: "You've asked all the questions you can today.", resets: '2026-12-11T00:00:00.000Z' }, { status: 429 }),
    () => ask('/c', { messages: [] }, {}).catch((e) => e));
  assert.ok(refused instanceof ChatError);
  assert.equal(refused.code, 'limit');
  assert.equal(refused.status, 429);
  assert.equal(refused.resets, '2026-12-11T00:00:00.000Z');
  const stopped = await withFetch(async () => new Response(sse([['delta', { text: 'Half' }], ['error', { error: 'timeout', message: 'That answer took too long.' }]]), { headers: { 'content-type': 'text/event-stream' } }),
    () => ask('/c', { messages: [] }, {}).catch((e) => e));
  assert.equal(stopped.code, 'timeout');
  assert.equal(stopped.message, 'That answer took too long.');
  const cut = await withFetch(async () => new Response(sse([['delta', { text: 'Half' }]]), { headers: { 'content-type': 'text/event-stream' } }),
    () => ask('/c', { messages: [] }, {}).catch((e) => e));
  assert.equal(cut.code, 'broken');
  const offline = await withFetch(async () => { throw new TypeError('Failed to fetch'); }, () => ask('/c', { messages: [] }, {}).catch((e) => e));
  assert.equal(offline.code, 'network');
  const ac = new AbortController();
  ac.abort();
  const aborted = await withFetch(async (_, init) => { init.signal.throwIfAborted(); }, () => ask('/c', { messages: [] }, {}, ac.signal).catch((e) => e));
  assert.equal(aborted.name, 'AbortError');
});

test('the model that answers: the meta event and the status name it, and the footer says so in plain text', async () => {
  const model = { name: 'Gemma 4 26B A4B', maker: 'Google', via: 'Cloudflare Workers AI' };
  let meta;
  await withFetch(async () => new Response(sse([['meta', { left: 3, perDay: 25, model: { ...model, extra: 'x' } }], ['done', { finish: 'stop', left: 3 }]]), { headers: { 'content-type': 'text/event-stream' } }),
    () => ask('/c', { messages: [] }, { meta: (m) => { meta = m; } }));
  assert.deepEqual(meta, { left: 3, perDay: 25, model });
  assert.equal(modelLine(model), 'Kiln AI uses Gemma 4 26B A4B from Google via Cloudflare Workers AI.');
  assert.equal(modelLine(undefined), 'Kiln AI answers with an AI model.');
  // control characters go, long names are cut, and a model without a name or provider is no model
  assert.deepEqual(modelInfo({ name: 'A\u0000B\nC', maker: 'M', via: 'OpenRouter' }), { name: 'ABC', maker: 'M', via: 'OpenRouter' });
  assert.equal([...modelInfo({ name: 'x'.repeat(500), via: 'v' }).name].length, 80);
  for (const bad of [null, 'GLM', {}, { name: 'x' }, { via: 'v' }, { name: 5, via: 'v' }]) assert.equal(modelInfo(bad), undefined);
  const s = await withFetch(async () => Response.json({ enabled: true, left: 1, perDay: 2, resets: '', maxChars: 600, maxTurns: 10, model: { name: 'GLM-5.3 Flash', maker: 'Z.ai', via: 'OpenRouter' } }), () => status('/c'));
  assert.deepEqual(s.model, { name: 'GLM-5.3 Flash', maker: 'Z.ai', via: 'OpenRouter' });
});

test('the owner\'s picker: shown only when HQ answers with the owner\'s list; test questions go through HQ with its cookie and token', async () => {
  const overview = { csrf: 'tok', current: { id: 'openrouter:z-ai/glm-5.3-flash', provider: 'openrouter', name: 'GLM-5.3 Flash', maker: 'Z.ai', via: 'OpenRouter' },
    envDefault: { id: 'openrouter:z-ai/glm-5.3-flash', provider: 'openrouter', name: 'GLM-5.3 Flash', maker: 'Z.ai', via: 'OpenRouter' },
    pinned: [{ id: 'cloudflare:@cf/google/gemma-4-26b-a4b-it', provider: 'cloudflare', name: 'Gemma 4 26B A4B', maker: 'Google', via: 'Cloudflare Workers AI' }, { id: 5 }] };
  let seen;
  // without HQ's hint in this browser, nothing is asked at all
  const store = new Map();
  globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
  let asked = 0;
  assert.equal(await withFetch(async () => { asked++; return Response.json(overview); }, () => ownerModels('/hq/api/kiln-ai')), null);
  assert.equal(asked, 0);
  store.set(OWNER_HINT, '1');
  const o = await withFetch(async (url, init) => { seen = { url, init }; return Response.json(overview); }, () => ownerModels('/hq/api/kiln-ai'));
  assert.equal(seen.url, '/hq/api/kiln-ai');
  assert.equal(seen.init.credentials, 'same-origin');
  assert.deepEqual(o, { csrf: 'tok', current: 'openrouter:z-ai/glm-5.3-flash', models: [
    { id: 'openrouter:z-ai/glm-5.3-flash', label: 'GLM-5.3 Flash · OpenRouter (public)' }, { id: 'cloudflare:@cf/google/gemma-4-26b-a4b-it', label: 'Gemma 4 26B A4B · Cloudflare' }] });
  // everyone else: signed out (401), a member (403), another admin (404), HQ's sign-in page, or anything that isn't the list
  for (const r of [() => Response.json({ error: 'Sign in to continue.' }, { status: 401 }), () => Response.json({ error: 'Not available for your account.' }, { status: 403 }),
    () => Response.json({ error: 'Not found.' }, { status: 404 }), () => new Response('<html>', { headers: { 'content-type': 'text/html' } }), () => Response.json({ csrf: 'x' }),
    () => { throw new TypeError('offline'); }]) {
    store.set(OWNER_HINT, '1');
    assert.equal(await withFetch(async () => r(), () => ownerModels('/hq/api/kiln-ai')), null);
    // a refusal forgets the hint, so the next chat doesn't ask again
    assert.equal(store.has(OWNER_HINT), false);
  }
  delete globalThis.localStorage;
  // a test question: HQ's endpoint, the picked model, HQ's cookie and CSRF token
  let sent;
  await withFetch(async (url, init) => { sent = { url, init }; return new Response(sse([['done', { finish: 'stop', left: 1 }]]), { headers: { 'content-type': 'text/event-stream' } }); },
    () => ask('/hq/api/kiln-ai/chat', { messages: [{ role: 'user', content: 'Q?' }], model: 'cloudflare:@cf/google/gemma-4-26b-a4b-it' }, {}, undefined, { csrf: 'tok' }));
  assert.equal(sent.url, '/hq/api/kiln-ai/chat');
  assert.equal(sent.init.credentials, 'same-origin');
  assert.equal(sent.init.headers['x-csrf-token'], 'tok');
  assert.equal(JSON.parse(sent.init.body).model, 'cloudflare:@cf/google/gemma-4-26b-a4b-it');
  // HQ refusing it (the sign-in ended): an owner error, so the picker goes
  for (const st of [401, 403, 404]) {
    const e = await withFetch(async () => Response.json({ error: 'Sign in to continue.' }, { status: st }), () => ask('/hq/api/kiln-ai/chat', { messages: [] }, {}, undefined, { csrf: 'tok' }).catch((x) => x));
    assert.equal(e.code, 'owner');
  }
  // Kiln AI's own refusals through HQ keep their words
  const model = await withFetch(async () => Response.json({ error: 'model', message: 'That model is not on the list. Pick one from the list.' }, { status: 400 }),
    () => ask('/hq/api/kiln-ai/chat', { messages: [] }, {}, undefined, { csrf: 'tok' }).catch((x) => x));
  assert.equal(model.code, 'model');
});

test('wiki pages and headings group by audience with independent expansion', () => {
  const ix = new SearchIndex();
  ix.addWiki({ v: 1, pages: ['Players', 'Server admins', 'Crucible modpacks', 'Modding', 'Gameplay'].map((s, i) => ({
    t: 'Server ' + i, u: '/kiln/wiki/server-' + i, d: '', s, h: [['Server requirements', 'requires', 2, '']],
  })) });
  const hits = ix.search('server', 'wiki');
  const grouped = groupHits(hits, new Set(), 'wiki');
  assert.deepEqual(grouped.map((g) => g.label).sort(), ['Mod authors', 'Modpack makers', 'Players', 'Server admins']);
  assert.ok(grouped.every((g) => g.hits.length === 2));
  assert.equal(grouped.find((g) => g.group === 'authors').more, 2);
  const expanded = groupHits(hits, new Set(['authors']), 'wiki');
  assert.equal(expanded.find((g) => g.group === 'authors').hits.length, 4);
  assert.ok(hits.every((hit) => hit.item.group === 'wiki'));
  // addWiki tells the audiences apart by these section titles
  for (const title of ['Players', 'Server admins', 'Crucible modpacks']) assert.ok(kilnWikiSections.some((s) => s.title === title), title);
});
