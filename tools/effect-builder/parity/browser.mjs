// A folder that pack.mjs made, served as the site serves it, in a browser with or (SOFT=1) without a graphics chip.
import { createServer } from 'node:http';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright-core';

const here = import.meta.dirname, soft = !!process.env.SOFT;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp' };
// what the site allows, word for word
const POLICY = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'";

/** said: what the page's console said. sent: bytes by file. */
export async function open(viewport, more = {}) {
  const said = [], sent = {};
  const server = createServer((q, r) => {
    const path = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)), file = join(here, path);
    if (!file.startsWith(here) || !existsSync(file)) { r.writeHead(404).end(); return; }
    const data = readFileSync(file);
    sent[path] = data.length;
    r.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'content-security-policy': POLICY }).end(data);
  }).listen(0, '127.0.0.1');
  await new Promise((d) => server.once('listening', d));
  const browsers = process.env.PLAYWRIGHT_BROWSERS_PATH, app = 'Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing';
  const found = browsers && existsSync(browsers) ? readdirSync(browsers).filter((n) => /^chromium-\d+$/.test(n)).sort().reverse().flatMap((n) => ['chrome-mac-arm64', 'chrome-mac', 'chrome-linux64', 'chrome-linux'].flatMap((d) => [join(browsers, n, d, app), join(browsers, n, d, 'Chromium.app/Contents/MacOS/Chromium'), join(browsers, n, d, 'chrome')])).find(existsSync) : undefined;
  const browser = await chromium.launch({ executablePath: found, args: soft ? ['--headless=new', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--headless=new', '--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])] });
  const page = await browser.newPage({ viewport, ...more });
  page.on('console', (m) => { if (said.length < 40) said.push(`${m.type()}: ${m.text()}`.slice(0, 1500)); });
  page.on('pageerror', (e) => said.push(`error: ${e.stack ?? e}`));
  await page.goto(`http://127.0.0.1:${server.address().port}/page.html`);
  await page.waitForFunction(() => document.title === 'ready', null, { timeout: 20000 });
  return { page, said, sent, close: async () => { await browser.close(); server.close(); } };
}
