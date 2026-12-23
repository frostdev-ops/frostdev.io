// Puts the engine and its test page into a folder that needs nothing else but node: node pack.mjs <folder>
import { build } from 'esbuild';
import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const here = import.meta.dirname, root = resolve(here, '../../..'), out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const made = await build({ entryPoints: [join(here, 'page.ts')], outdir: out, bundle: true, splitting: true, format: 'esm', minify: true, target: 'es2022', metafile: true, absWorkingDir: root });
for (const f of ['page.html', 'page.css', 'browser.mjs', 'shoot.mjs', 'live.mjs']) cpSync(join(here, f), join(out, f));
const assets = join(root, 'public/projects/kiln/effect-builder');
cpSync(join(assets, 'library.json'), join(out, 'assets/library.json'));
for (const f of ['small.webp']) if (existsSync(join(assets, f))) cpSync(join(assets, f), join(out, 'assets', f));
cpSync(join(assets, 'show'), join(out, 'assets/show'), { recursive: true });
cpSync(join(root, 'node_modules/playwright-core'), join(out, 'node_modules/playwright-core'), { recursive: true });
console.log(Object.entries(made.metafile.outputs).map(([n, o]) => `${n.replace(/^.*\//, '')} ${Math.round(o.bytes / 1024)} KB`).join('\n'));
