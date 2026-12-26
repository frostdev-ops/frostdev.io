// Takes pictures of the engine in a browser with a graphics chip. Runs on the machine that has one, in a folder that pack.mjs made:
//
//   node shoot.mjs <list.json> <out folder>
//
// Beside a film of the same effect ("film" in the list), places, sizes, colors and timing compare. Where see-through sprites lie over each other the two
// differ on purpose: the film tool sorts them far to near, the game and this engine mix them.
//
// SOFT=1: without a graphics chip, the browser works the picture out itself (slow, and good enough to see that everything is there).
//
// list.json: [{ name, steps: [[use, {step fields}]], at: seconds, look: the project's stage ({ sky, ground, caster }), width, height, camera: { target, az, el, distance }, film: see page.ts }]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { open } from './browser.mjs';

const list = JSON.parse(readFileSync(process.argv[2], 'utf8')), out = process.argv[3], [width, height] = list[0].viewport ?? (process.env.SOFT ? [480, 270] : [960, 540]);
mkdirSync(out, { recursive: true });
const { page, said, close } = await open({ width, height });
let rc = 0;
try {
  said.push(`chip: ${await page.evaluate(() => { const g = window.eb.canvas.getContext('webgl2'), x = g.getExtension('WEBGL_debug_renderer_info'); return x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : '?'; })}`);
  for (const shot of list) {
    const began = Date.now();
    const got = await page.evaluate(async (s) => {
      const { stage, step, project, frame, settled, camera, film } = window.eb;
      film(null);
      stage.pause();
      await stage.show(project([]));
      await stage.show(project(s.steps.map(([use, more], i) => step(use, { id: `${i}${use}`, ...more })), s.look));
      stage.seek(s.at);
      // it stands still once it has caught up with the moment
      await settled();
      stage.frame();
      if (s.camera) camera(s.camera);
      if (s.film) film(s.film);
      let stats;
      const off = stage.on('stats', (x) => { stats = x; });
      for (let i = 0; i < 20; i++) await frame();
      await settled();
      off();
      const blob = await stage.still(s.width ?? 640, s.height ?? 360);
      const bytes = new Uint8Array(await blob.arrayBuffer());
      let text = '';
      for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192));
      return { png: btoa(text), time: stage.time, length: stage.length, stats };
    }, shot);
    writeFileSync(join(out, `${shot.name}.png`), Buffer.from(got.png, 'base64'));
    said.push(`${shot.name}: at ${got.time.toFixed(2)} of ${got.length.toFixed(2)} s, ${JSON.stringify(got.stats)}, ${Date.now() - began} ms`);
  }
} catch (e) { said.push(`failed: ${e.stack ?? e}`); rc = 1; }
writeFileSync(join(out, 'said.txt'), said.join('\n') + '\n');
console.log(said.join('\n'));
await close();
process.exitCode = rc && !process.env.KEEP_GOING ? 1 : 0;
