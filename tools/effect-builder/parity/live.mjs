// What somebody does with the stage, in a browser: node live.mjs in a folder that pack.mjs made. SOFT=1 as for shoot.mjs. Exit 1 when something is not right.
import { open } from './browser.mjs';

const { page, said, sent, close } = await open({ width: 480, height: 270 }, { hasTouch: true });
const results = [];
const check = async (name, f, arg) => {
  const began = Date.now();
  let why;
  try { why = await f(arg); } catch (e) { why = String(e.stack ?? e).slice(0, 600); }
  results.push(!why);
  console.log(`${why ? 'WRONG' : 'ok   '} ${name}${why ? `: ${why}` : ''} (${Date.now() - began} ms)`);
};
const inPage = (name, f, arg) => check(name, () => page.evaluate(f, arg));

await page.evaluate(() => {
  const { stage, frame, settled } = window.eb;
  Object.assign(window.eb, {
    view: () => JSON.stringify(stage.camera.view()),
    /** the picture as points, small */
    points: async () => { await settled(); const c = document.createElement('canvas'); c.width = 96; c.height = 54; const x = c.getContext('2d'); x.drawImage(await createImageBitmap(await stage.still(96, 54)), 0, 0); return x.getImageData(0, 0, 96, 54).data; },
    apart: (a, b) => { let most = 0; for (let i = 0; i < a.length; i++) most = Math.max(most, Math.abs(a[i] - b[i])); return most; },
    wait: (ms) => new Promise((r) => setTimeout(r, ms)),
    frames: async (n) => { for (let i = 0; i < n; i++) await frame(); },
  });
});

await inPage('it plays, and the time goes on', async () => {
  const { stage, step, project, wait } = window.eb;
  await stage.show(project([step('hit-frost'), step('aura-swords', { at: 200 })]));
  const at = stage.time;
  await wait(700);
  return stage.playing && stage.time !== at ? '' : `playing ${stage.playing}, ${at} to ${stage.time}`;
});
await inPage('heavy ones together', async () => {
  const { stage, step, project, wait, settled } = window.eb;
  await stage.show(project(['aura-swords', 'aura-guardians', 'cloud-heavy', 'blast-dusk', 'hit-ash', 'aura-chain', 'ground-silk', 'sky-rain', 'blast-glass'].map((n) => step(n))));
  stage.seek(0);
  stage.play();
  let frames = 0, longest = 0, last = performance.now();
  const off = stage.on('time', () => { frames++; const now = performance.now(); if (frames > 5) longest = Math.max(longest, now - last); last = now; }), began = performance.now();
  await wait(3000);
  off();
  const { peak, simMs, drawMs } = stage.stats;
  console.log(`heavy: up to ${peak} sprites, ${simMs.toFixed(1)} ms to move and ${drawMs.toFixed(1)} ms to draw a picture, ${Math.round((frames * 1000) / (performance.now() - began))} pictures a second, longest wait ${Math.round(longest)} ms`);
  stage.pause();
  await settled();
  return peak > 1000 ? '' : `${peak}`;
});
await inPage('a slider keeps the time, never empties the picture, and back is as before', async () => {
  const { stage, step, project, points, apart, frame, settled } = window.eb, make = (size, tint = null) => project([step('aura-swords', { size, tint }), step('ground-sigil')]);
  stage.pause();
  await stage.show(make(1));
  stage.seek(1.2);
  const before = await points();
  let least = Infinity, longest = 0, last = performance.now();
  for (let i = 1; i <= 40; i++) {
    void stage.show(make(1 + i / 40, i % 2 ? '#40a0ff' : '#ff4040'));
    await frame();
    longest = Math.max(longest, performance.now() - last);
    last = performance.now();
    if (i > 2) least = Math.min(least, stage.stats.sprites);
  }
  await settled();
  const other = await points();
  await stage.show(make(1));
  const again = await points();
  console.log(`slider: least ${least} sprites, longest frame ${Math.round(longest)} ms`);
  return least > 50 && Math.abs(stage.time - 1.2) < 0.02 && apart(before, other) > 40 && apart(before, again) <= 1 ? '' : `least ${least}, time ${stage.time}, other ${apart(before, other)}, again ${apart(before, again)}`;
});
await inPage('any moment, there and back', async () => {
  const { stage, points, apart } = window.eb;
  stage.seek(0.6);
  const a = await points();
  stage.seek(3);
  const b = await points();
  stage.seek(0.6);
  const c = await points();
  return apart(a, b) > 20 && apart(a, c) <= 1 ? '' : `${apart(a, b)} ${apart(a, c)}`;
});
await inPage('alone: one step, one layer, all again', async () => {
  const { stage, settled } = window.eb, count = async () => { await settled(); return stage.stats.sprites; }, all = await count();
  stage.solo('aura-swords');
  const one = await count();
  stage.solo('aura-swords', 0);
  const layer = await count();
  stage.solo(null);
  const back = await count();
  return all > one && one > layer && layer > 0 && back === all ? '' : [all, one, layer, back].join(' ');
});
await inPage('without a loop it ends and stands still', async () => {
  const { stage, step, project, wait } = window.eb, said = [];
  stage.loop = false;
  await stage.show(project([step('cast-gather')]));
  stage.rate = 4;
  stage.seek(0);
  const off = stage.on('state', (s) => said.push(s.playing));
  stage.play();
  for (let i = 0; i < 60 && stage.playing; i++) await wait(100);
  off();
  const end = stage.time, length = stage.length;
  stage.rate = 1;
  stage.loop = true;
  return !stage.playing && Math.abs(end - length) < 0.02 && said.at(-1) === false ? '' : `${end} of ${length}, ${said}`;
});
await inPage('it rests while nothing changes', async () => {
  const { stage, settled, wait } = window.eb;
  stage.pause();
  await settled();
  let n = 0;
  const off = stage.on('time', () => n++);
  await wait(500);
  off();
  return n === 0 ? '' : `${n} pictures in half a second`;
});
await inPage('it rests while nobody can see it, and goes on after', async () => {
  const { stage, canvas, wait } = window.eb;
  let n = 0, away = 1;
  const off = stage.on('time', () => n++), began = performance.now();
  stage.play();
  for (let i = 0; i < 100 && n < 5; i++) await wait(50);
  // the browser says that it is out of sight with one of its next pictures; it rests once there is none for as long as five would take
  const five = performance.now() - began;
  canvas.style.marginTop = '3000px';
  for (let i = 0; i < 10 && away; i++) { n = 0; await wait(Math.max(400, five)); away = n; }
  n = 0;
  canvas.style.marginTop = '';
  for (let i = 0; i < 50 && n <= 2; i++) await wait(100);      // a slow machine takes its time
  off();
  stage.pause();
  return away === 0 && n > 2 ? '' : `${away} pictures while away, ${n} after`;
});
const view = () => page.evaluate(async () => { await window.eb.settled(); return window.eb.view(); });
await inPage('it rests in a hidden tab, and goes on after', async () => {
  const { stage, wait } = window.eb;
  stage.play();
  const hide = (hidden) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden }); document.dispatchEvent(new Event('visibilitychange')); };
  hide(true);
  await wait(100);
  let n = 0;
  const off = stage.on('time', () => n++), before = stage.time;
  await wait(400);
  const away = n, slept = Math.abs(stage.time - before);
  hide(false);
  for (let i = 0; i < 50 && n <= 2; i++) await wait(100);      // a slow machine takes its time
  off();
  delete document.hidden;
  stage.pause();
  return away === 0 && slept === 0 && n > 2 ? '' : `${away} pictures while hidden, ${n} after`;
});
await check('the mouse turns, moves and goes nearer; the keys too', async () => {
  await page.evaluate(() => { window.eb.stage.pause(); window.eb.stage.frame(); });
  const seen = [await view()], wrong = [];
  const different = async (name) => { const v = await view(); if (v === seen.at(-1)) wrong.push(name); seen.push(v); };
  await page.mouse.move(200, 120);
  await page.mouse.down(); await page.mouse.move(260, 140, { steps: 4 }); await page.mouse.up(); await different('drag');
  await page.mouse.down({ button: 'right' }); await page.mouse.move(200, 100, { steps: 4 }); await page.mouse.up({ button: 'right' }); await different('right drag');
  await page.mouse.wheel(0, -240); await different('wheel');
  await page.focus('canvas');
  for (const k of ['ArrowLeft', 'ArrowUp', '+', 'Shift+ArrowLeft']) { await page.keyboard.press(k); await different(k); }
  return wrong.join(', ');
});
await check('one finger turns, two go nearer', async () => {
  const cdp = await page.context().newCDPSession(page), touch = (type, ...points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) });
  const a = JSON.parse(await view());
  await touch('touchStart', [200, 120]); await touch('touchMove', [230, 125]); await touch('touchMove', [260, 130]); await touch('touchEnd');
  const b = JSON.parse(await view());
  await touch('touchStart', [200, 130], [260, 130]); await touch('touchMove', [180, 130], [280, 130]); await touch('touchMove', [150, 130], [310, 130]); await touch('touchEnd');
  const c = JSON.parse(await view());
  return JSON.stringify(a.turn) !== JSON.stringify(b.turn) && c.distance < b.distance * 0.8 ? '' : `${a.turn} ${b.turn}, ${b.distance} ${c.distance}`;
});
await inPage('a step is where it says, and goes where it is dragged', async () => {
  const { stage, step, project, settled } = window.eb;
  let words = {};
  const show = () => stage.show(project([step('ground-sigil', { id: 'a', size: 0.5, ...words })]));
  await show();
  stage.frame();
  await settled();
  const a = stage.spot('a');
  words = stage.drag('a', a.x + 60, a.y + 25);
  await show();
  await settled();
  const b = stage.spot('a');
  words = { ...words, ...stage.drag('a', b.x, b.y - 50, true) };
  await show();
  await settled();
  // seen from above, straight up leans a little in the picture
  const c = stage.spot('a'), inside = a.box[0] < a.x && a.x < a.box[2] && a.box[0] > 0 && a.box[2] < 480;
  return inside && Math.hypot(b.x - a.x - 60, b.y - a.y - 25) < 3 && Math.abs(c.y - b.y + 50) < 3 && Math.abs(c.x - b.x) < 15 && stage.spot('nobody') === null ? '' : JSON.stringify([a, b, c, words]);
});
await inPage('the graphics chip goes away and comes back', async () => {
  const { stage, points, apart, canvas, wait } = window.eb, said = [];
  const off = stage.on('context', (there) => said.push(there)), before = await points(), x = canvas.getContext('webgl2').getExtension('WEBGL_lose_context');
  x.loseContext();
  await wait(200);
  x.restoreContext();
  await wait(400);
  const after = await points();
  off();
  return said.join() === 'false,true' && apart(before, after) <= 1 ? '' : `${said}, ${apart(before, after)} apart`;
});
await inPage('looks: day, night, animal, nobody, no ground, black', async () => {
  const { stage, step, project, points, apart } = window.eb, seen = [];
  const animal = { model: 'plain:animal', holds: [], scale: 1 };
  let look = {};
  for (const other of [{ sky: 'day' }, { sky: 'night' }, { caster: animal }, { caster: null }, { ground: 'none' }, { sky: 'black' }]) {
    await stage.show(project([step('aura-heal')], (look = { ...look, ...other })));
    stage.seek(0.6);
    seen.push(await points());
  }
  const same = seen.slice(1).map((p, i) => apart(p, seen[i])).filter((d) => d < 8);
  return same.length ? `${same.length} looks change nothing` : '';
});
await inPage('small pictures, tinted, from one file', async () => {
  const { small } = window.eb, mean = async (address) => { const i = new Image(); i.src = address; await i.decode(); const c = document.createElement('canvas'); c.width = c.height = i.width; const x = c.getContext('2d'); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, i.width, i.width).data, s = [0, 0, 0]; d.forEach((v, k) => { if (k % 4 < 3) s[k % 4] += v; }); return [i.width, ...s]; };
  const [w, r, , b] = await mean(await small('orb-sun', { size: 120 })), [, r2, , b2] = await mean(await small('orb-sun', { tint: '#40a0ff' }));
  let refused = false;
  await small('nobody').catch(() => { refused = true; });
  return w === 120 && r > 2 * b && b2 > 2 * r2 && refused ? '' : [w, r, b, r2, b2, refused].join(' ');
});
await inPage('another stage beside it, standing still, and both given back', async () => {
  const { createStage, library, stage, step, project, canvas, wait } = window.eb, c = document.createElement('canvas');
  c.style.cssText = 'width:200px;height:120px';
  document.body.append(c);
  const second = await createStage(c, library, { assets: 'assets', reducedMotion: true });
  await second.show(project([step('aura-heal')]));
  const still = !second.playing;
  second.dispose();
  second.dispose();
  stage.dispose();
  await stage.show(project([step('aura-heal')]));
  stage.play();
  await wait(100);
  return still && c.getContext('webgl2').isContextLost() && canvas.getContext('webgl2').isContextLost() ? '' : `${still}`;
});
const wrong = said.filter((s) => /^(error|warning)/.test(s) && !/GL Driver Message|CONTEXT_LOST|Context Lost|GPU stall/i.test(s));
await check('the console has nothing to complain about', () => wrong.join('\n').slice(0, 1500));
console.log(said.filter((s) => s.startsWith('log')).join('\n'));
const bytes = Object.entries(sent), sum = (re) => Math.round(bytes.filter(([n]) => re.test(n)).reduce((s, [, b]) => s + b, 0) / 1024);
console.log(`sent, KB unpacked: scripts ${sum(/\.js$/)}, library.json ${sum(/library\.json/)}, small pictures ${sum(/small\.webp/)}, pictures of the effects shown ${sum(/\/show\//)}`);
await close();
process.exitCode = results.every(Boolean) ? 0 : 1;
