// The palette's test site (e2e/palette.spec.ts, and screenshots): the built site (dist/), a built Kiln API reference at
// /kiln/api/ (KP_API_SITE: tools/docs-site/build.sh's output in the Kiln repository) and Kiln AI at /kiln/ai/chat — the
// real gallery server and server/docs-chat.mjs on a temporary database, with OpenRouter replaced by a local mock that
// streams canned answers. Nothing leaves this computer and no model is called.
//   npm run build && KP_API_SITE=<docs-site> node e2e/serve.mjs [port]
// KP_PER_DAY sets Kiln AI's questions per day (default 50, as on the live site). A question with "slowly" in it streams
// slowly (for screenshots of an answer being written).
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gallery } from '../server/gallery.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = path.join(root, 'dist');
const apiSite = process.env.KP_API_SITE ? path.resolve(process.env.KP_API_SITE) : '';
const port = Number(process.argv[2] || process.env.KP_PORT || 4390);
const origin = `http://127.0.0.1:${port}`;
if (!existsSync(path.join(dist, 'kiln/palette/palette.js'))) throw new Error('build the site first (npm run build)');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- OpenRouter, mocked: canned answers that cite the sources the server sent ---------------------------------------
const ITEM_ANSWER = `A new item is a copy of an existing one (its **base**) with its own GUID, name and values, and a data pack can add it together with its recipe [1].

1. Generate a GUID once for the item and one for the recipe, and never change them after release: saves store ids made from them [1].
2. Add both to your pack's \`items\` and \`recipes\`:

\`\`\`json
{ "format": 1,
  "items": { "add": [ { "guid": "7d3e9b52-1c84-4f0a-a6d7-5e2b8c9f1a03",
    "name": "MyMod_Glacier", "base": "Weapon_T1_1H_SwordEpic_01",
    "texts": { "en": { "name": "Glacier" } } } ] },
  "recipes": { "add": [ { "guid": "84d38550-b3df-426d-a42d-5b1259156447",
    "name": "MyMod_Glacier_Recipe", "station": "hand",
    "inputs": [ { "item": "Material_T1_Twigs", "count": 2 } ],
    "outputs": [ { "item": "MyMod_Glacier", "count": 1 } ] } ] } }
\`\`\`

3. In code, register it in \`OnLoad\` with \`Content.Items.Register(new ItemDefinition { … })\`, before the save is read [2].

The [Data Pack Generator](/kiln/datapack-generator) builds the same file without code. Links elsewhere [are dropped](https://example.com/phish).`;

const generic = (q) => `Here is what the Kiln docs say about that [1].

- Start from the page in the sources; it has the steps and an example [1].
- The API reference lists every member it uses, with the thread and side each one is for [2].

\`\`\`csharp
public override void OnLoad()
{
    // ${q.replace(/[^\w ?.,'-]/g, '').slice(0, 60)}
}
\`\`\``;

const mock = http.createServer((req, res) => {
  let body = '';
  req.on('data', (d) => { body += d; });
  req.on('end', async () => {
    const j = JSON.parse(body || '{}');
    const last = String(j.messages?.at(-1)?.content ?? '');
    const q = (/\nQuestion: ([\s\S]*)$/.exec(last)?.[1] ?? last).trim();
    const text = /item|recipe/i.test(q) ? ITEM_ANSWER : generic(q);
    const step = /slowly/i.test(q) ? 220 : Number(process.env.KP_STREAM_MS || 40);
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    res.write(': OPENROUTER PROCESSING\n\n');
    await sleep(/slowly/i.test(q) ? 900 : 250);
    const chunk = (over) => `data: ${JSON.stringify({ id: 'gen-mock', provider: 'Z.AI', model: j.model, object: 'chat.completion.chunk', ...over })}\n\n`;
    for (let i = 0; i < text.length; i += 14) {
      if (res.destroyed) return;
      res.write(chunk({ choices: [{ index: 0, delta: { role: 'assistant', content: text.slice(i, i + 14) }, finish_reason: null }] }));
      await sleep(step);
    }
    res.write(chunk({ choices: [{ index: 0, delta: { content: '' }, finish_reason: 'stop' }], usage: { prompt_tokens: 3800, completion_tokens: 260, cost: 0.0102 } }));
    res.end('data: [DONE]\n\n');
  });
});
await new Promise((r) => mock.listen(0, '127.0.0.1', r));

// ---- the gallery with Kiln AI ------------------------------------------------------------------------------------
const tmp = mkdtempSync(path.join(os.tmpdir(), 'kiln-palette-e2e-'));
const g = gallery({
  db: path.join(tmp, 'gallery.db'), bundles: path.join(tmp, 'mods'), apiKey: 'mock-key', openrouter: `http://127.0.0.1:${mock.address().port}`,
  ipHeader: 'x-real-ip', siteOrigin: origin, docsChat: { source: origin, perDay: Number(process.env.KP_PER_DAY || 50) },
});
const galleryPort = (await g.listen(0, '127.0.0.1')).port;

// ---- the site ----------------------------------------------------------------------------------------------------
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.txt': 'text/plain', '.jpg': 'image/jpeg' };
const file = (base, rel) => {
  const p = path.join(base, decodeURIComponent(rel));
  if (!p.startsWith(base)) return null;
  for (const c of [p, path.join(p, 'index.html'), `${p}.html`]) if (existsSync(c) && statSync(c).isFile()) return c;
  return null;
};
const site = http.createServer((req, res) => {
  const url = new URL(req.url, origin);
  if (url.pathname === '/kiln/ai/chat') {
    const up = http.request({ host: '127.0.0.1', port: galleryPort, path: url.pathname, method: req.method,
      headers: { ...req.headers, host: 'frostdev.io', 'x-real-ip': req.headers['x-test-ip'] || '198.51.100.7' } }, (r) => {
      res.writeHead(r.statusCode, r.headers);
      r.pipe(res);
    });
    up.on('error', () => { if (!res.headersSent) res.writeHead(502); res.end(); });
    req.pipe(up);
    return;
  }
  let f = null;
  if (url.pathname.startsWith('/kiln/api/')) f = apiSite ? file(apiSite, url.pathname.slice('/kiln/api/'.length) || 'index.html') : null;
  else f = file(dist, url.pathname);
  if (!f) { res.writeHead(404, { 'content-type': 'text/plain' }); return res.end('not found'); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache' });
  res.end(readFileSync(f));
});
site.listen(port, '127.0.0.1', () => console.log(`palette test site: ${origin}/kiln/wiki (API reference: ${apiSite || 'none'})`));
const stop = async () => { site.close(); mock.close(); await g.close(); rmSync(tmp, { recursive: true, force: true }); process.exit(0); };
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
