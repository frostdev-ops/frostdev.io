// node --test server/docs-chat-providers.test.mjs (npm run test:gallery), from the repository root: Kiln AI's two providers
// (server/docs-chat.mjs) and the owner's HQ section for it (server/gallery-admin.mjs, server/hq-access.mjs OWNER), through a
// real gallery server on a temporary database. OpenRouter, Cloudflare's API and the docs site are one mock on 127.0.0.1;
// nothing leaves this computer, no model is called and no real token exists. Only placeholder emails appear here.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, afterEach, before, test } from 'node:test';
import { fromEnv, gallery } from './gallery.mjs';
import {
  CLOUDFLARE_PRICES, CORPUS_FILES, DOCS_CHAT_PATH, DOCS_CHAT_PRICE, buildMessages, estimateMicros, parseModelId, SUGGESTED_MODELS, UNKNOWN_PRICE, validModel,
} from './docs-chat.mjs';
import { ROUTES, OWNER as OWNER_SECTION } from './hq-access.mjs';

const ORIGIN = 'https://frostdev.io';
const ACCOUNT = '0123456789abcdef0123456789abcdef';
const CF_TOKEN = 'cf-test-token', OR_KEY = 'or-test-key';
const OWNER = 'owner@example.org', ADMIN = 'other-admin@example.org', MEMBER = 'member@example.org';
const tmp = mkdtempSync(path.join(os.tmpdir(), 'kiln-ai-providers-'));
after(() => rmSync(tmp, { recursive: true, force: true }));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sha = (v) => crypto.createHash('sha256').update(v).digest('base64url');

// ---- one mock for the docs site, OpenRouter and Cloudflare's API ---------------------------------------------------------
const WIKI = { v: 1, chunks: [
  { title: 'Build the mod', page: 'Your first mod', url: '/kiln/wiki/first-mod#build', text: 'Run `kiln build` in the folder of your first mod to build it. Kiln keeps the steps short so a first mod builds in a minute.' },
  { title: 'Data packs', page: 'Data packs', url: '/kiln/wiki/data-packs', text: 'A data pack changes game data without code: recipes, loot and item stats as JSON files, loaded the next time the game starts.' },
] };
const OR_CATALOG = { data: [
  { id: 'z-ai/glm-5.3-flash', name: 'Z.ai: GLM 5.3 Flash', pricing: { prompt: '0.00000015', completion: '0.0000005' }, architecture: { output_modalities: ['text'] } },
  { id: 'meta-llama/llama-4-scout', name: 'Meta: Llama 4 Scout', pricing: { prompt: '0.0000002', completion: '0.0000006' }, architecture: { output_modalities: ['text'] } },
  { id: 'mystery/no-price', name: 'Mystery: No Price', pricing: { prompt: '0', completion: '0' }, architecture: { output_modalities: ['text'] } },
  { id: 'openai/gpt-image-9', name: 'OpenAI: Image', pricing: { prompt: '0.000001', completion: '0.000001' }, architecture: { output_modalities: ['image'] } },
  { id: 'meta-llama/llama-4-scout:free', name: 'Meta: Llama 4 Scout (free)', pricing: { prompt: '0', completion: '0' } },
  { id: '../../etc/passwd', name: 'Bad', pricing: { prompt: '0.1', completion: '0.1' } },
] };
const CF_CATALOG = { success: true, errors: [], messages: [], result: [
  { name: '@cf/google/gemma-4-26b-a4b-it', task: { name: 'Text Generation' }, properties: [{ property_id: 'price', value: [{ unit: 'per M input tokens', price: 0.1, currency: 'USD' }, { unit: 'per M output tokens', price: 0.3, currency: 'USD' }] }] },
  { name: '@cf/meta/llama-4-scout-17b-16e-instruct', task: { name: 'Text Generation' }, properties: [] },
  { name: '@cf/newco/brand-new-model', task: { name: 'Text Generation' }, properties: [] },
  { name: '@cf/baai/bge-m3', task: { name: 'Text Embeddings' }, properties: [] },
  { name: '@cf/meta/../../evil', task: { name: 'Text Generation' } },
] };
const mock = { calls: [], plan: { openrouter: [], cloudflare: [] }, catalogs: 0 };
const orChunk = (over) => ({ id: 'gen-1', provider: 'Z.AI', model: 'z-ai/glm-5.3-flash-20260826', object: 'chat.completion.chunk', ...over });
const orAnswer = (texts, { model, provider, cost = 0.002 } = {}) => ({ chunks: [
  ...texts.map((t) => orChunk({ choices: [{ index: 0, delta: { content: t }, finish_reason: null }], ...(model && { model }), ...(provider && { provider }) })),
  orChunk({ choices: [{ index: 0, delta: { content: '' }, finish_reason: 'stop' }], usage: { prompt_tokens: 900, completion_tokens: 50, cost }, ...(model && { model }), ...(provider && { provider }) }),
] });
// Workers AI's OpenAI-compatible stream: no provider field; usage in a last chunk when stream_options asks for it
const cfChunk = (over) => ({ id: 'chatcmpl-1', object: 'chat.completion.chunk', created: 1, model: '@cf/zai-org/glm-5.3-flash', ...over });
const cfAnswer = (texts, { usage = { prompt_tokens: 2000, completion_tokens: 400, total_tokens: 2400 } } = {}) => ({ chunks: [
  ...texts.map((t) => cfChunk({ choices: [{ index: 0, delta: { role: 'assistant', content: t }, finish_reason: null }] })),
  cfChunk({ choices: [{ index: 0, delta: {}, finish_reason: 'stop' }] }),
  ...(usage ? [cfChunk({ choices: [], usage })] : []),
] });
const server = http.createServer((req, res) => {
  let b = '';
  req.on('data', (d) => { b += d; });
  req.on('end', async () => {
    const url = new URL(req.url, 'http://x');
    if (url.pathname === CORPUS_FILES.wiki) { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify(WIKI)); }
    if (Object.values(CORPUS_FILES).includes(url.pathname)) { res.writeHead(404); return res.end(); }
    mock.calls.push({ method: req.method, path: url.pathname, search: url.search, auth: req.headers.authorization, body: b ? JSON.parse(b) : null });
    if (url.pathname === '/v1/models') { mock.catalogs++; res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify(OR_CATALOG)); }
    if (url.pathname === `/client/v4/accounts/${ACCOUNT}/ai/models/search`) { mock.catalogs++; res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify(CF_CATALOG)); }
    const which = url.pathname === '/v1/chat/completions' ? 'openrouter' : url.pathname === `/client/v4/accounts/${ACCOUNT}/ai/v1/chat/completions` ? 'cloudflare' : '';
    if (!which) { res.writeHead(404); return res.end(); }
    const step = mock.plan[which].shift() || (which === 'openrouter' ? orAnswer(['Fine.']) : cfAnswer(['Fine.']));
    if (step.status) { res.writeHead(step.status, { 'content-type': 'application/json' }); return res.end('{"errors":[{"message":"no"}]}'); }
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    for (const c of step.chunks) { res.write(`data: ${typeof c === 'string' ? c : JSON.stringify(c)}${step.crlf ? '\r\n\r\n' : '\n\n'}`); await sleep(1); }
    res.end(step.noDone ? '' : 'data: [DONE]\n\n');
  });
});
let mockUrl;
before(async () => { await new Promise((r) => server.listen(0, '127.0.0.1', r)); mockUrl = `http://127.0.0.1:${server.address().port}`; });
after(() => { server.closeAllConnections(); server.close(); });

// ---- a gallery per test, with HQ sessions made straight in its database -------------------------------------------------
let g, base, dir, ipSeq = 0, logged = [];
const clock = Date.parse('2026-12-10T12:00:00Z');
const quietLog = { saved: null };
const start = async ({ chat = {}, cloudflare = { token: CF_TOKEN, account: ACCOUNT, base: '' }, owners = OWNER, keep = false, ...over } = {}) => {
  if (!keep) dir = mkdtempSync(path.join(tmp, 'g-'));
  mock.calls = []; mock.plan = { openrouter: [], cloudflare: [] }; mock.catalogs = 0; logged = [];
  g = gallery({ db: path.join(dir, 'gallery.db'), apiKey: OR_KEY, openrouter: mockUrl, ipHeader: 'x-real-ip', now: () => clock,
    // HQ is on only with Google's sign-in configured (no Google call is made: the sessions are written below)
    googleClientId: 'fake-client', googleClientSecret: 'fake-secret', adminEmails: `${OWNER},${ADMIN}`, hqMembers: `${MEMBER}=requests`, hqOwners: owners, hqWarn: () => {},
    cloudflareAi: cloudflare ? { ...cloudflare, base: cloudflare.base === '' ? mockUrl : cloudflare.base } : undefined,
    docsChat: { source: mockUrl, pingMs: 1000, timeout: 5000, ...chat }, ...over });
  base = `http://127.0.0.1:${(await g.listen(0, '127.0.0.1')).port}`;
};
before(() => { quietLog.saved = console.error; console.error = (...a) => { logged.push(a.map(String).join(' ')); }; });
after(() => { console.error = quietLog.saved; });
afterEach(async () => { await g?.close(); g = null; });
const session = (email) => {
  const cookie = crypto.randomBytes(32).toString('base64url'), csrf = crypto.randomBytes(16).toString('hex');
  g.db.prepare('INSERT INTO admin_sessions (token, email, csrf, expires, auth_provider, auth_identity) VALUES (?, ?, ?, ?, ?, ?)').run(sha(cookie), email, csrf, clock + 3600e3, 'google', email);
  return { cookie: `__Secure-fd_hq=${cookie}`, csrf };
};
// each from its own network: the burst limit (5 a minute) never refills under the tests' frozen clock
const hq = async (p, { who, method = 'GET', body, origin = ORIGIN, csrf = who?.csrf, cookie = who?.cookie } = {}) => {
  const r = await fetch(`${base}/hq${p}`, { method, redirect: 'manual', headers: { 'x-real-ip': `198.51.${100 + (++ipSeq % 100)}.${ipSeq % 250 + 1}`, ...(cookie && { cookie }), ...(method !== 'GET' && { origin, 'content-type': 'application/json', ...(csrf && { 'x-csrf-token': csrf }) }) },
    ...(body !== undefined && { body: JSON.stringify(body) }) });
  const text = await r.text();
  return { status: r.status, text, json: (() => { try { return JSON.parse(text); } catch { return null; } })(), type: r.headers.get('content-type') || '' };
};
const events = (text) => text.split('\n\n').filter((s) => s.trim() && !s.startsWith(':')).map((block) => ({ event: /^event: (.+)$/m.exec(block)?.[1], data: JSON.parse(/^data: (.+)$/m.exec(block)?.[1] || 'null') }));
const named = (evs, name) => evs.filter((e) => e.event === name).map((e) => e.data);
const ask = async (question, { body = {}, cookie, ip = `203.0.113.${++ipSeq % 250 + 1}` } = {}) => {
  const r = await fetch(`${base}${DOCS_CHAT_PATH}`, { method: 'POST', headers: { origin: ORIGIN, 'content-type': 'application/json', 'x-real-ip': ip, ...(cookie && { cookie }) },
    body: JSON.stringify({ messages: [{ role: 'user', content: question }], ...body }) });
  const text = await r.text();
  return { status: r.status, text, json: r.headers.get('content-type')?.startsWith('application/json') ? JSON.parse(text) : null, events: r.headers.get('content-type')?.startsWith('text/event-stream') ? events(text) : [] };
};
const ownerAsk = async (who, question, model, extra = {}) => {
  const r = await hq('/api/kiln-ai/chat', { who, method: 'POST', body: { messages: [{ role: 'user', content: question }], ...(model !== undefined && { model }) }, ...extra });
  return { ...r, events: r.type.startsWith('text/event-stream') ? events(r.text) : [] };
};
const byKey = (kind) => Object.fromEntries(g.db.prepare('SELECT key, SUM(n) n FROM quota WHERE kind = ? GROUP BY key').all(kind).map((r) => [r.key, r.n]));
const chatCalls = (which) => mock.calls.filter((c) => c.path === (which === 'openrouter' ? '/v1/chat/completions' : `/client/v4/accounts/${ACCOUNT}/ai/v1/chat/completions`));
const GLM_OR = { name: 'GLM-5.3 Flash', maker: 'Z.ai', via: 'OpenRouter' };

// ---- the providers ---------------------------------------------------------------------------------------------------------
test('the default stays OpenRouter → Z.ai, pinned to Z.ai; nothing is asked of Cloudflare', async () => {
  await start();
  const r = await ask('How do I build the mod?');
  assert.deepEqual(named(r.events, 'meta')[0].model, GLM_OR);
  assert.equal(chatCalls('openrouter').length, 1);
  assert.equal(chatCalls('cloudflare').length, 0);
  const { body, auth } = chatCalls('openrouter')[0];
  assert.equal(auth, `Bearer ${OR_KEY}`);
  assert.equal(body.model, 'z-ai/glm-5.3-flash');
  assert.deepEqual(body.provider, { only: ['z-ai'], allow_fallbacks: false, data_collection: 'deny' });
});

test('DOCS_CHAT_PROVIDER=cloudflare: Workers AI\'s OpenAI-compatible endpoint, the token as a bearer, the model only in the body', async () => {
  await start({ chat: { provider: 'cloudflare', model: '@cf/zai-org/glm-5.3-flash' } });
  const status = await (await fetch(`${base}${DOCS_CHAT_PATH}`, { headers: { 'x-real-ip': '198.51.100.1' } })).json();
  assert.deepEqual(status.model, { name: 'GLM-5.3 Flash', maker: 'Z.ai', via: 'Cloudflare Workers AI' });
  mock.plan.cloudflare.push(cfAnswer(['Run ', '`kiln build` [1].']));
  const r = await ask('How do I build the mod?');
  assert.deepEqual(r.events.map((e) => e.event), ['meta', 'sources', 'delta', 'delta', 'done']);
  assert.deepEqual(named(r.events, 'meta')[0].model, { name: 'GLM-5.3 Flash', maker: 'Z.ai', via: 'Cloudflare Workers AI' });
  assert.equal(named(r.events, 'delta').map((d) => d.text).join(''), 'Run `kiln build` [1].');
  assert.equal(chatCalls('openrouter').length, 0);
  const [call] = chatCalls('cloudflare');
  assert.equal(call.path, `/client/v4/accounts/${ACCOUNT}/ai/v1/chat/completions`);
  assert.equal(call.search, '');
  assert.equal(call.auth, `Bearer ${CF_TOKEN}`);
  assert.deepEqual(Object.keys(call.body).sort(), ['max_tokens', 'messages', 'model', 'reasoning_effort', 'stream', 'stream_options']);
  assert.equal(call.body.model, '@cf/zai-org/glm-5.3-flash');
  assert.deepEqual(call.body.stream_options, { include_usage: true });
  assert.equal(call.body.reasoning_effort, 'low');
  assert.equal(call.body.max_tokens, 9500);
  // the same system prompt and sources as OpenRouter gets
  assert.equal(call.body.messages[0].role, 'system');
  assert.match(call.body.messages[1].content, /^<sources-[0-9a-f]{24}>/);
  // the spend: Cloudflare's reported tokens at the model's price (2000 in at $0.15/M + 400 out at $0.50/M = $0.0005)
  assert.deepEqual(byKey('kiln-ai-usd-provider'), { cloudflare: 500 });
  assert.deepEqual(byKey('kiln-ai-usd'), { '': 500 });
  assert.deepEqual(byKey('kiln-ai-model'), { 'cloudflare:@cf/zai-org/glm-5.3-flash': 1 });
});

test('Cloudflare\'s stream: CRLF, its own /ai/run format, an error chunk, no usage, a refused or dropped request', async () => {
  await start({ chat: { provider: 'cloudflare', model: '@cf/meta/llama-4-scout-17b-16e-instruct' } });
  // CRLF line ends
  mock.plan.cloudflare.push({ ...cfAnswer(['CR', 'LF']), crlf: true });
  assert.equal(named((await ask('Docker?')).events, 'delta').map((d) => d.text).join(''), 'CRLF');
  // a model that doesn't think gets no reasoning_effort
  assert.equal(chatCalls('cloudflare')[0].body.reasoning_effort, undefined);
  // the /ai/run format ({ response }) is read too
  mock.plan.cloudflare.push({ chunks: [{ response: 'Native ' }, { response: 'format.' }, { response: '', usage: { prompt_tokens: 10, completion_tokens: 2 } }] });
  const native = await ask('Docker?');
  assert.equal(named(native.events, 'delta').map((d) => d.text).join(''), 'Native format.');
  assert.equal(named(native.events, 'done').length, 1);
  // an error chunk mid-stream: error upstream
  mock.plan.cloudflare.push({ chunks: [cfChunk({ choices: [{ index: 0, delta: { content: 'Half' } }] }), { errors: [{ code: 3040, message: 'Capacity temporarily exceeded' }] }] });
  assert.equal(named((await ask('Docker?')).events, 'error')[0].error, 'upstream');
  // no usage reported: the reservation stays the spend
  const before = byKey('kiln-ai-usd-provider').cloudflare;
  mock.plan.cloudflare.push(cfAnswer(['No usage.'], { usage: null }));
  await ask('Docker?');
  const reserved = estimateMicros(chatCalls('cloudflare').at(-1).body.messages, 9500, CLOUDFLARE_PRICES['@cf/meta/llama-4-scout-17b-16e-instruct']);
  assert.equal(byKey('kiln-ai-usd-provider').cloudflare - before, reserved);
  // a 429 is tried once more (before anything is billed); a 400 is not, and costs nothing
  mock.plan.cloudflare.push({ status: 429 }, cfAnswer(['Second try.']));
  const n = chatCalls('cloudflare').length;
  assert.equal(named((await ask('Docker?')).events, 'delta')[0].text, 'Second try.');
  assert.equal(chatCalls('cloudflare').length, n + 2);
  const spent = byKey('kiln-ai-usd-provider').cloudflare;
  mock.plan.cloudflare.push({ status: 400 });
  assert.equal(named((await ask('Docker?')).events, 'error')[0].error, 'upstream');
  assert.equal(byKey('kiln-ai-usd-provider').cloudflare, spent);
});

test('missing Cloudflare credentials: a line at start, the public default stays OpenRouter, its pinned models are left out', async () => {
  for (const cloudflare of [null, { token: '', account: ACCOUNT, base: '' }, { token: CF_TOKEN, account: 'not-an-account/../x', base: '' }]) {
    await start({ cloudflare, chat: { provider: 'cloudflare', model: '@cf/google/gemma-4-26b-a4b-it', models: ['cloudflare:@cf/meta/llama-4-scout-17b-16e-instruct', 'openrouter:z-ai/glm-5.3-flash'] } });
    assert.ok(logged.some((l) => /DOCS_CHAT_PROVIDER is cloudflare, but CLOUDFLARE_AI_TOKEN or CLOUDFLARE_ACCOUNT_ID is missing or invalid; the public default stays openrouter:z-ai\/glm-5\.3-flash/.test(l)), JSON.stringify(logged));
    assert.ok(logged.some((l) => /Cloudflare Workers AI is unavailable/.test(l)));
    const r = await ask('How do I build the mod?');
    assert.deepEqual(named(r.events, 'meta')[0].model, GLM_OR);
    assert.equal(chatCalls('cloudflare').length, 0);
    const owner = session(OWNER);
    const o = (await hq('/api/kiln-ai', { who: owner })).json;
    assert.equal(o.providers.cloudflare.available, false);
    assert.deepEqual(o.pinned.map((m) => m.id), ['openrouter:z-ai/glm-5.3-flash']);
    // the owner can't pick it either
    assert.equal((await hq('/api/kiln-ai/model', { who: owner, method: 'POST', body: { provider: 'cloudflare', model: '@cf/google/gemma-4-26b-a4b-it' } })).status, 400);
    assert.equal((await ownerAsk(owner, 'Docker?', 'cloudflare:@cf/meta/llama-4-scout-17b-16e-instruct')).status, 400);
    assert.equal(mock.calls.filter((c) => c.path.includes('/client/v4/')).length, 0);
    await g.close(); g = null;
  }
});

test('model ids are data: the grammar refuses paths, queries and free variants; the suggested list parses', () => {
  for (const id of ['openrouter:z-ai/glm-5.3-flash', 'openrouter:meta-llama/llama-4-scout', 'openrouter:openai/gpt-6-luna-pro:exacto', 'cloudflare:@cf/google/gemma-4-26b-a4b-it',
    'cloudflare:@cf/qwen/qwen3.8-27b']) assert.ok(parseModelId(id), id);
  for (const id of ['openrouter:../z-ai/glm', 'openrouter:z-ai/glm/../../x', 'openrouter:z-ai/glm?x=1', 'openrouter:z-ai/glm#x', 'openrouter:z-ai glm', 'openrouter:z-ai/glm-5.3-flash:free', 'openrouter:z-ai/glm-5.3-flash:online', 'openrouter:openai/gpt-6-luna-pro:ONLINE',
    'openrouter:/z-ai/glm', 'openrouter:z-ai/', 'cloudflare:@cf/meta/../evil', 'cloudflare:@cf/a/b/c', 'cloudflare:@cf/meta/llama%2f..', 'cloudflare:@hf/meta/llama', 'cloudflare:meta/llama',
    'cloudflare:@cf/meta/llama?x', 'workers:@cf/meta/llama', 'openrouter:', ':z-ai/glm', 'x'.repeat(300), 'cloudflare:@cf/meta/llama\nx']) assert.equal(parseModelId(id), null, id);
  assert.equal(validModel('openrouter', '@cf/meta/llama-3'), false);
  assert.equal(validModel('cloudflare', 'z-ai/glm-5.3-flash'), false);
  const suggested = SUGGESTED_MODELS.split(',').map(parseModelId);
  assert.ok(suggested.every(Boolean));
  for (const s of suggested.filter((x) => x.provider === 'cloudflare')) assert.ok(CLOUDFLARE_PRICES[s.model], `${s.model} has a price`);
  // fromEnv reads the new names
  const env = fromEnv({ DOCS_CHAT_PROVIDER: 'cloudflare', DOCS_CHAT_MODELS: SUGGESTED_MODELS, CLOUDFLARE_AI_TOKEN: 't', CLOUDFLARE_ACCOUNT_ID: ACCOUNT, HQ_OWNER_EMAILS: OWNER });
  assert.equal(env.docsChat.provider, 'cloudflare');
  assert.equal(env.docsChat.models.length, 5);
  assert.deepEqual(env.cloudflareAi, { token: 't', account: ACCOUNT, base: undefined });
  assert.equal(env.hqOwners, OWNER);
});

test('per-provider caps: Cloudflare\'s own cap turns it away while OpenRouter still answers; both count toward the day\'s', async () => {
  await start({ chat: { models: ['cloudflare:@cf/google/gemma-4-26b-a4b-it', 'cloudflare:@cf/newco/brand-new-model'], providerUsd: { openrouter: 3, cloudflare: 0.004 } } });
  const owner = session(OWNER);
  // Gemma's worst case: the prompt and 9500 output tokens at $0.10/$0.30 per M, about $0.003
  const r = await ownerAsk(owner, 'How do I build the mod?', 'cloudflare:@cf/google/gemma-4-26b-a4b-it');
  assert.equal(r.status, 200);
  const call = chatCalls('cloudflare')[0];
  assert.equal(call.body.model, '@cf/google/gemma-4-26b-a4b-it');
  assert.deepEqual(named(r.events, 'meta')[0].model, { name: 'Gemma 4 26B A4B', maker: 'Google', via: 'Cloudflare Workers AI' });
  const reserved = estimateMicros(call.body.messages, 9500, CLOUDFLARE_PRICES['@cf/google/gemma-4-26b-a4b-it']);
  assert.ok(reserved > 2800 && reserved < 3600, String(reserved));
  // settled at the reported tokens: 2000 × $0.10 + 400 × $0.30 per M = $0.00032
  assert.deepEqual(byKey('kiln-ai-usd-provider'), { cloudflare: 320 });
  // a model with no known price is reserved as a dear one ($1.50/$7 per M): far past the cap, so busy, and nothing is sent
  const unknown = await ownerAsk(owner, 'Docker?', 'cloudflare:@cf/newco/brand-new-model');
  assert.equal(unknown.status, 503);
  assert.equal(unknown.json.error, 'busy');
  assert.equal(chatCalls('cloudflare').length, 1);
  // more Gemma questions (each settled at $0.00032) until the next worst case no longer fits under $0.004: then busy
  for (let n = 0; ; n++) {
    assert.ok(n < 20);
    const spent = byKey('kiln-ai-usd-provider').cloudflare;
    const next = await ownerAsk(owner, 'How do I build the mod?', 'cloudflare:@cf/google/gemma-4-26b-a4b-it');
    if (spent + reserved <= 4000) { assert.equal(next.status, 200); continue; }
    assert.equal(next.status, 503);
    assert.equal(next.json.error, 'busy');
    assert.ok(n >= 2, String(n));
    break;
  }
  // OpenRouter's own cap is untouched: the public question answers
  assert.equal(named((await ask('Docker?')).events, 'done').length, 1);
  // and the day's spend is the two together
  const usd = byKey('kiln-ai-usd')[''];
  assert.equal(usd, byKey('kiln-ai-usd-provider').cloudflare + byKey('kiln-ai-usd-provider').openrouter);
  // the reservation per provider while a question is open, then settled: the unit (above) shows it for OpenRouter's default
  assert.equal(estimateMicros([{ role: 'user', content: 'x'.repeat(7000) }], 1500, UNKNOWN_PRICE.cloudflare), Math.ceil(2000 * 1.5 + 1500 * 7));
});

test('the day\'s cap still holds over every provider', async () => {
  await start({ chat: { dailyUsd: 0.006, providerUsd: { openrouter: 3, cloudflare: 3 } } });
  mock.plan.openrouter.push(orAnswer(['Pricey.'], { cost: 0.0055 }));
  assert.equal(named((await ask('Docker?')).events, 'done').length, 1);
  const busy = await ask('Docker?');
  assert.equal(busy.status, 503);
  assert.equal(busy.json.error, 'busy');
});

// ---- the owner's gate ----------------------------------------------------------------------------------------------------
const OWNER_PATHS = ROUTES.find((r) => r.section === OWNER_SECTION).sample;

test('the owner\'s section: 401 signed out or forged, 403 for a member, 404 for any other admin, and only the owner\'s page names it', async () => {
  await start();
  const owner = session(OWNER), admin = session(ADMIN), member = session(MEMBER);
  const forged = { cookie: `__Secure-fd_hq=${crypto.randomBytes(32).toString('base64url')}`, csrf: owner.csrf };
  const unknown = await hq('/api/not-a-route', { who: admin });
  assert.equal(unknown.status, 404);
  for (const p of OWNER_PATHS) {
    for (const method of ['GET', 'POST']) {
      const body = method === 'POST' ? { provider: 'openrouter', model: 'meta-llama/llama-4-scout', messages: [{ role: 'user', content: 'Docker?' }] } : undefined;
      assert.equal((await hq(p, { method, body })).status, 401, `signed out ${method} ${p}`);
      assert.equal((await hq(p, { method, body, ...forged })).status, 401, `forged ${method} ${p}`);
      // a cookie that is someone's session token's hash, or two cookies, is not a session either
      assert.equal((await hq(p, { method, body, cookie: `__Secure-fd_hq=${sha('x')}` })).status, 401);
      assert.equal((await hq(p, { method, body, cookie: `${owner.cookie}; ${admin.cookie}`, csrf: owner.csrf })).status, 401);
      assert.equal((await hq(p, { who: member, method, body })).status, 403, `member ${method} ${p}`);
      const other = await hq(p, { who: admin, method, body });
      assert.equal(other.status, 404, `admin ${method} ${p}`);
      assert.deepEqual(other.json, unknown.json, 'the same 404 as a route that does not exist');
    }
  }
  // the page and who-am-I: only the owner's mention it
  const page = (who) => hq('', { who }).then((r) => r.text);
  for (const who of [admin, member]) {
    const html = await page(who);
    assert.ok(!/kiln-ai|Kiln AI|owner/i.test(html), 'no trace in another account\'s page');
    assert.ok(!(await hq('/api/me', { who })).json.sections.includes('owner'));
  }
  const mine = await page(owner);
  assert.ok(mine.includes('/hq/kiln-ai.js') && mine.includes('id="nav-kiln-ai"') && mine.includes('id="view-kiln-ai"'));
  assert.ok((await hq('/api/me', { who: owner })).json.sections.includes('owner'));
  assert.equal((await hq('/kiln-ai.js', { who: owner })).status, 200);
  // the owner's own POSTs need HQ's Origin and CSRF token
  assert.equal((await hq('/api/kiln-ai/reset', { who: owner, method: 'POST', body: {}, csrf: 'wrong' })).status, 403);
  assert.equal((await hq('/api/kiln-ai/reset', { who: owner, method: 'POST', body: {}, csrf: '' })).status, 403);
  assert.equal((await hq('/api/kiln-ai/reset', { who: owner, method: 'POST', body: {}, origin: 'https://evil.example' })).status, 403);
  assert.equal((await ownerAsk(owner, 'Docker?', undefined, { csrf: admin.csrf })).status, 403);
  assert.equal((await ownerAsk(owner, 'Docker?', undefined, { origin: 'https://evil.example' })).status, 403);
  assert.equal(chatCalls('openrouter').length, 0);
});

test('another admin can\'t tell the owner\'s routes from missing ones: same status, body and headers for every method, CSRF or not', async () => {
  await start();
  const admin = session(ADMIN);
  const raw = async (p, method, { csrf = admin.csrf, origin = ORIGIN } = {}) => {
    const r = await fetch(`${base}/hq${p}`, { method, redirect: 'manual', headers: { 'x-real-ip': '198.51.100.7', cookie: admin.cookie,
      ...(method !== 'GET' && method !== 'HEAD' && { origin, 'content-type': 'application/json', ...(csrf && { 'x-csrf-token': csrf }) }) },
      ...(method !== 'GET' && method !== 'HEAD' && { body: '{"provider":"openrouter","model":"z-ai/glm-5.3-flash","messages":[{"role":"user","content":"Docker?"}]}' }) });
    const headers = Object.fromEntries([...r.headers].filter(([k]) => k !== 'date'));
    return { status: r.status, headers, text: await r.text() };
  };
  const missing = ['/api/kiln-ai-x', '/api/not-a-route', '/kiln-ai-x.js'];
  for (const [method, opts] of [['GET', {}], ['HEAD', {}], ['POST', {}], ['POST', { csrf: '' }], ['POST', { origin: 'https://evil.example' }], ['PUT', {}], ['DELETE', {}], ['PATCH', { csrf: '' }]]) {
    const want = await raw(missing[1], method, opts);
    for (const m of missing) assert.deepEqual(await raw(m, method, opts), want, `${method} ${m} ${JSON.stringify(opts)}`);
    for (const p of OWNER_PATHS) assert.deepEqual(await raw(p, method, opts), want, `${method} ${p} ${JSON.stringify(opts)}`);
  }
  assert.equal(mock.calls.length, 0, 'nothing reached a provider or a catalog');
});

test('HQ_OWNER_EMAILS unset, or naming someone who is not an admin: the section is nobody\'s', async () => {
  for (const owners of ['', MEMBER, 'stranger@example.org']) {
    await start({ owners });
    for (const email of [OWNER, ADMIN]) {
      const who = session(email);
      for (const p of OWNER_PATHS) assert.equal((await hq(p, { who })).status, 404, `${owners || 'unset'} ${email} ${p}`);
      assert.ok(!(await hq('', { who })).text.includes('kiln-ai'));
    }
    assert.equal((await hq('/api/kiln-ai', { who: session(MEMBER) })).status, 403);
    await g.close(); g = null;
  }
});

test('public questions never pick a model: body.model is ignored, with or without the owner\'s cookie', async () => {
  await start({ chat: { models: ['cloudflare:@cf/google/gemma-4-26b-a4b-it'] } });
  const owner = session(OWNER);
  for (const forged of [{ model: 'cloudflare:@cf/google/gemma-4-26b-a4b-it' }, { model: 'openrouter:meta-llama/llama-4-scout' }, { model: '../../x', provider: 'cloudflare' }, { owner: true }]) {
    const r = await ask('How do I build the mod?', { body: forged, cookie: owner.cookie });
    assert.equal(r.status, 200);
    assert.deepEqual(named(r.events, 'meta')[0].model, GLM_OR);
  }
  assert.equal(chatCalls('cloudflare').length, 0);
  assert.ok(chatCalls('openrouter').every((c) => c.body.model === 'z-ai/glm-5.3-flash'));
});

test('the owner\'s test questions: any pinned or catalog model; anything else is 400 model and nothing is sent', async () => {
  await start({ chat: { models: ['cloudflare:@cf/google/gemma-4-26b-a4b-it'] } });
  const owner = session(OWNER);
  // pinned
  assert.equal(named((await ownerAsk(owner, 'Docker?', 'cloudflare:@cf/google/gemma-4-26b-a4b-it')).events, 'done').length, 1);
  // without a model: the public one
  assert.deepEqual(named((await ownerAsk(owner, 'Docker?')).events, 'meta')[0].model, GLM_OR);
  // from the catalog (fetched once, then kept)
  mock.plan.openrouter.push(orAnswer(['Scout.'], { model: 'meta-llama/llama-4-scout-17b', provider: 'DeepInfra' }));
  const scout = await ownerAsk(owner, 'Docker?', 'openrouter:meta-llama/llama-4-scout');
  assert.equal(named(scout.events, 'delta')[0].text, 'Scout.');
  assert.deepEqual(named(scout.events, 'meta')[0].model, { name: 'Llama 4 Scout', maker: 'Meta', via: 'OpenRouter' });
  const sent = chatCalls('openrouter').at(-1).body;
  assert.equal(sent.model, 'meta-llama/llama-4-scout');
  // not Z.ai: any of its providers that keep nothing to train on
  assert.deepEqual(sent.provider, { data_collection: 'deny' });
  const calls = mock.calls.length;
  for (const model of ['openrouter:mystery/not-listed', 'cloudflare:@cf/meta/../evil', 'openrouter:meta-llama/llama-4-scout:free', 'openrouter:openai/gpt-image-9', 'nonsense', 42, null, ['x']]) {
    const r = await ownerAsk(owner, 'Docker?', model);
    assert.equal(r.status, 400, String(model));
    assert.equal(r.json.error, 'model');
  }
  assert.equal(chatCalls('openrouter').length + chatCalls('cloudflare').length, mock.calls.filter((c) => c.path.endsWith('/chat/completions')).length);
  assert.equal(mock.calls.slice(calls).filter((c) => c.path.endsWith('/chat/completions')).length, 0);
  assert.equal(mock.calls.filter((c) => c.path === '/v1/models').length, 1);
});

// ---- the public model, chosen in HQ ------------------------------------------------------------------------------------------
test('HQ: the catalogs, pinned first; saving a model answers public questions at once, survives a restart, and reset goes back', async () => {
  await start({ chat: { models: ['cloudflare:@cf/google/gemma-4-26b-a4b-it'] } });
  const owner = session(OWNER);
  const first = (await hq('/api/kiln-ai', { who: owner })).json;
  assert.equal(first.current.id, 'openrouter:z-ai/glm-5.3-flash');
  assert.equal(first.current.source, 'env');
  assert.equal(typeof first.csrf, 'string');
  assert.deepEqual(first.pinned.map((m) => m.id), ['cloudflare:@cf/google/gemma-4-26b-a4b-it']);
  assert.deepEqual(first.providers, { openrouter: { available: true, via: 'OpenRouter', dailyUsd: 3 }, cloudflare: { available: true, via: 'Cloudflare Workers AI', dailyUsd: 1 } });
  // OpenRouter's catalog: text models only, no :free, no bad ids; prices per million tokens; a zero price is unknown
  const or = (await hq('/api/kiln-ai/catalog?provider=openrouter', { who: owner })).json;
  assert.deepEqual(or.models.map((m) => m.model), ['meta-llama/llama-4-scout', 'mystery/no-price', 'z-ai/glm-5.3-flash']);
  assert.deepEqual(or.models[0].price, { input: 0.2, output: 0.6 });
  assert.equal(or.models[1].priced, 'estimate');
  assert.deepEqual(or.models[1].price, UNKNOWN_PRICE.openrouter);
  assert.equal(mock.calls.find((c) => c.path === '/v1/models').auth, `Bearer ${OR_KEY}`);
  // Workers AI's model search: text generation only, its price when it gives one, else the price table, else unknown
  const cf = (await hq('/api/kiln-ai/catalog?provider=cloudflare', { who: owner })).json;
  assert.deepEqual(cf.models.map((m) => [m.model, m.priced]), [['@cf/google/gemma-4-26b-a4b-it', 'catalog'], ['@cf/meta/llama-4-scout-17b-16e-instruct', 'table'], ['@cf/newco/brand-new-model', 'estimate']]);
  const search = mock.calls.find((c) => c.path.endsWith('/ai/models/search'));
  assert.equal(search.search, '?task=Text%20Generation&per_page=100&page=1');
  assert.equal(search.auth, `Bearer ${CF_TOKEN}`);
  assert.equal((await hq('/api/kiln-ai/catalog?provider=../x', { who: owner })).status, 400);
  // kept an hour: asking again fetches nothing
  const fetched = mock.catalogs;
  await hq('/api/kiln-ai/catalog?provider=openrouter', { who: owner });
  assert.equal(mock.catalogs, fetched);

  // save an OpenRouter model that isn't Z.ai's
  const saved = await hq('/api/kiln-ai/model', { who: owner, method: 'POST', body: { provider: 'openrouter', model: 'meta-llama/llama-4-scout' } });
  assert.equal(saved.status, 200);
  assert.equal(saved.json.current.id, 'openrouter:meta-llama/llama-4-scout');
  assert.equal(saved.json.current.source, 'hq');
  assert.ok(logged.includes('kiln-ai: the public model is now openrouter:meta-llama/llama-4-scout (set in HQ)'));
  assert.ok(logged.every((l) => !l.includes('@example.org')), 'no email in a log line');
  // public questions use it now; the provider check follows it: Meta's model from any provider that is named
  mock.plan.openrouter.push(orAnswer(['Llama.'], { model: 'meta-llama/llama-4-scout-17b-16e', provider: 'Groq' }));
  const pub = await ask('Docker?');
  assert.deepEqual(named(pub.events, 'meta')[0].model, { name: 'Llama 4 Scout', maker: 'Meta', via: 'OpenRouter' });
  assert.equal(named(pub.events, 'done').length, 1);
  assert.deepEqual(chatCalls('openrouter').at(-1).body.provider, { data_collection: 'deny' });
  const status = await (await fetch(`${base}${DOCS_CHAT_PATH}`, { headers: { 'x-real-ip': '198.51.100.9' } })).json();
  assert.deepEqual(status.model, { name: 'Llama 4 Scout', maker: 'Meta', via: 'OpenRouter' });
  // another maker's model in the stream, or a stream that names no provider, still stops it
  mock.plan.openrouter.push(orAnswer(['Swap.'], { model: 'z-ai/glm-5.3-flash' }));
  const swapped = await ask('Docker?');
  assert.deepEqual(named(swapped.events, 'error')[0], { error: 'provider', message: 'Kiln AI stopped this answer because it did not come from the chosen model. Try again in a moment.' });
  mock.plan.openrouter.push({ chunks: orAnswer(['Who?'], { model: 'meta-llama/llama-4-scout' }).chunks.map(({ provider, ...c }) => c) });
  assert.equal(named((await ask('Docker?')).events, 'error')[0].error, 'provider');

  // a restart keeps the choice (with its price), even before the catalog is fetched again
  await g.close(); g = null;
  await start({ keep: true, chat: { models: ['cloudflare:@cf/google/gemma-4-26b-a4b-it'] } });
  const again = (await hq('/api/kiln-ai', { who: session(OWNER) })).json;
  assert.equal(again.current.id, 'openrouter:meta-llama/llama-4-scout');
  assert.deepEqual(again.current.price, { input: 0.2, output: 0.6 });
  assert.equal(mock.catalogs, 0);
  mock.plan.openrouter.push(orAnswer(['Still llama.'], { model: 'meta-llama/llama-4-scout', provider: 'Groq' }));
  await ask('Docker?');
  assert.equal(chatCalls('openrouter').at(-1).body.model, 'meta-llama/llama-4-scout');

  // a model in neither the catalog nor the pinned list, an unknown provider or a malformed body: refused, nothing changes
  const o2 = session(OWNER);
  for (const body of [{ provider: 'openrouter', model: 'mystery/not-listed' }, { provider: 'openrouter', model: '../../v1/keys' }, { provider: 'anthropic', model: 'x/y' }, { provider: 'cloudflare' }, 'x', []]) {
    const r = await hq('/api/kiln-ai/model', { who: o2, method: 'POST', body });
    assert.equal(r.status, 400, JSON.stringify(body));
  }
  // a Cloudflare model from the pinned list
  const toCf = await hq('/api/kiln-ai/model', { who: o2, method: 'POST', body: { provider: 'cloudflare', model: '@cf/google/gemma-4-26b-a4b-it' } });
  assert.equal(toCf.json.current.via, 'Cloudflare Workers AI');
  await ask('Docker?');
  assert.equal(chatCalls('cloudflare').at(-1).body.model, '@cf/google/gemma-4-26b-a4b-it');
  // reset: the env default again, and a log line saying so
  const reset = await hq('/api/kiln-ai/reset', { who: o2, method: 'POST', body: {} });
  assert.equal(reset.json.current.id, 'openrouter:z-ai/glm-5.3-flash');
  assert.equal(reset.json.current.source, 'env');
  assert.ok(logged.includes('kiln-ai: the public model is back to the env default openrouter:z-ai/glm-5.3-flash (reset in HQ)'));
  assert.deepEqual(named((await ask('Docker?')).events, 'meta')[0].model, GLM_OR);
  assert.equal(g.db.prepare('SELECT COUNT(*) n FROM kiln_ai_model').get().n, 0);
});

test('a saved Cloudflare choice whose credentials are gone falls back to the env default, with a line at start', async () => {
  await start();
  await hq('/api/kiln-ai/model', { who: session(OWNER), method: 'POST', body: { provider: 'cloudflare', model: '@cf/meta/llama-4-scout-17b-16e-instruct' } });
  assert.equal(g.db.prepare('SELECT provider FROM kiln_ai_model').get().provider, 'cloudflare');
  await g.close(); g = null;
  await start({ keep: true, cloudflare: null });
  assert.ok(logged.includes('kiln-ai: the model chosen in HQ is unavailable now, so the env default answers'));
  assert.deepEqual(named((await ask('Docker?')).events, 'meta')[0].model, GLM_OR);
});

test('counters only: which provider and model answered, the spend per provider; no question, answer, address or email is kept or logged', async () => {
  const QUESTION = 'Where does the wombatquestion55e1 setting live?', ANSWER = 'In the platypusanswer77c2 file [1].';
  await start({ chat: { models: ['cloudflare:@cf/google/gemma-4-26b-a4b-it'] } });
  const owner = session(OWNER);
  mock.plan.openrouter.push(orAnswer([ANSWER]));
  await ask(QUESTION, { ip: '198.51.100.77' });
  mock.plan.cloudflare.push(cfAnswer([ANSWER]));
  await ownerAsk(owner, QUESTION, 'cloudflare:@cf/google/gemma-4-26b-a4b-it');
  await hq('/api/kiln-ai/model', { who: owner, method: 'POST', body: { provider: 'cloudflare', model: '@cf/google/gemma-4-26b-a4b-it' } });
  assert.deepEqual(byKey('kiln-ai-model'), { 'cloudflare:@cf/google/gemma-4-26b-a4b-it': 1, 'openrouter:z-ai/glm-5.3-flash': 1 });
  assert.deepEqual(Object.keys(byKey('kiln-ai-usd-provider')).sort(), ['cloudflare', 'openrouter']);
  const o = (await hq('/api/kiln-ai', { who: owner })).json;
  assert.equal(o.today.questions, 2);
  assert.deepEqual(o.today.answersByModel, byKey('kiln-ai-model'));
  const hay = [];
  for (const { name } of g.db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'admin_%'").all()) hay.push(JSON.stringify(g.db.prepare(`SELECT * FROM "${name}"`).all()));
  const files = (d) => readdirSync(d).flatMap((f) => { const p = path.join(d, f); return statSync(p).isDirectory() ? files(p) : [p]; });
  await g.close(); g = null;
  for (const f of files(dir)) hay.push(readFileSync(f).toString('latin1'));
  for (const needle of ['wombatquestion55e1', 'platypusanswer77c2', '198.51.100.77']) {
    for (const h of hay) assert.ok(!h.includes(needle), needle);
    for (const l of logged) assert.ok(!l.includes(needle), `${needle} in a log line`);
  }
  for (const l of logged) assert.ok(!l.includes('@example.org'), 'an email in a log line');
});

test('the reservation follows the model\'s price: the default\'s, a catalog\'s, the table\'s, or the dear estimate', () => {
  const messages = buildMessages({ question: 'Docker?', sources: [], marker: 'a'.repeat(24) });
  assert.equal(estimateMicros(messages, 9500), estimateMicros(messages, 9500, DOCS_CHAT_PRICE));
  assert.ok(estimateMicros(messages, 9500, UNKNOWN_PRICE.openrouter) > 100 * estimateMicros(messages, 9500, DOCS_CHAT_PRICE));
  // the suggested Workers AI models' worst cases stay under a cent and a half
  for (const m of SUGGESTED_MODELS.split(',').map(parseModelId).filter((x) => x.provider === 'cloudflare')) {
    assert.ok(estimateMicros(messages, 9500, CLOUDFLARE_PRICES[m.model]) < 15000, m.model);
  }
});

test('nginx: the owner\'s test chat streams through HQ with its cookie; the public chat still takes none; Docker stages the HQ script', () => {
  const conf = readFileSync('ops/public-site.nginx.conf', 'utf8');
  const body = conf.match(/location = \/hq\/api\/kiln-ai\/chat \{([\s\S]+?)\n\}/)?.[1];
  assert.ok(body);
  for (const text of ['access_log off;', 'error_log /dev/null;', 'client_max_body_size 64k;', 'client_body_buffer_size 64k;', 'proxy_pass http://127.0.0.1:8788;',
    'proxy_set_header X-Real-IP $remote_addr;', 'proxy_buffering off;', 'proxy_read_timeout 90s;', 'add_header Cache-Control "no-store" always;']) assert.ok(body.includes(text), text);
  assert.ok(!body.includes('Cookie'), 'HQ\'s cookie passes');
  // every method reaches the gallery, which answers a non-owner as it answers a path that doesn't exist
  assert.ok(!body.includes('limit_except'), 'no nginx-only refusal that would set this path apart');
  const pub = conf.match(/location = \/kiln\/ai\/chat \{([\s\S]+?)\n\}/)[1];
  assert.ok(pub.includes('proxy_set_header Cookie "";'));
  assert.match(readFileSync('server/Dockerfile', 'utf8'), /COPY admin admin\//);
  assert.match(readFileSync('server/Dockerfile', 'utf8'), /HQ_OWNER_EMAILS/);
  assert.match(readFileSync('server/Dockerfile', 'utf8'), /CLOUDFLARE_AI_TOKEN/);
  assert.match(readFileSync('package.json', 'utf8'), /"test:gallery": "[^"]*server\/docs-chat-providers\.test\.mjs/);
});
