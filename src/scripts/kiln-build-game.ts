// Slag Breaker: a small waiting game for /kiln/build. A spark drifts through the forge and breaks clinker into dust.
// Opened from the progress ring's percentage; nothing here runs until then.

type Vec = { x: number; y: number };
type Rock = Vec & { vx: number; vy: number; r: number; rot: number; spin: number; size: number; shape: number[]; heat: number };
type Shot = Vec & { vx: number; vy: number; life: number };
type Dust = Vec & { vx: number; vy: number; life: number; max: number; hot: boolean; r: number };

const W = 720;
const H = 460;
const TAU = Math.PI * 2;
const BEST = 'kiln-build-game-best';

export function mountGame(dialog: HTMLDialogElement, readPercent: () => string) {
  const canvas = dialog.querySelector<HTMLCanvasElement>('canvas')!;
  const ctx = canvas.getContext('2d')!;
  const $ = (s: string) => dialog.querySelector<HTMLElement>(s)!;
  const el = { score: $('[data-g-score]'), best: $('[data-g-best]'), lives: $('[data-g-lives]'), build: $('[data-g-build]'), msg: $('[data-g-msg]'), title: $('[data-g-title]'), sub: $('[data-g-sub]') };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let state: 'ready' | 'play' | 'over' = 'ready';
  let ship = { x: W / 2, y: H / 2, vx: 0, vy: 0, a: -Math.PI / 2, safe: 0, dead: 0 };
  let rocks: Rock[] = [];
  let shots: Shot[] = [];
  let dust: Dust[] = [];
  let score = 0;
  let lives = 3;
  let wave = 0;
  let cool = 0;
  let shake = 0;
  let best = Number(localStorage.getItem(BEST) || 0);
  let raf = 0;
  let last = 0;
  let t = 0;
  const keys = new Set<string>();
  const pointer = { on: false, follow: false, x: W / 2, y: H / 2 };

  const rnd = (a: number, b: number) => a + Math.random() * (b - a);
  const wrap = (o: Vec, pad = 0) => {
    if (o.x < -pad) o.x += W + pad * 2; else if (o.x > W + pad) o.x -= W + pad * 2;
    if (o.y < -pad) o.y += H + pad * 2; else if (o.y > H + pad) o.y -= H + pad * 2;
  };

  function rock(x: number, y: number, size: number): Rock {
    const n = 9 + Math.floor(rnd(0, 4));
    const speed = rnd(22, 46) * (1 + (3 - size) * 0.45) * (1 + wave * 0.05);
    const dir = rnd(0, TAU);
    return { x, y, vx: Math.cos(dir) * speed, vy: Math.sin(dir) * speed, r: [0, 13, 24, 40][size], rot: rnd(0, TAU), spin: rnd(-0.8, 0.8), size, shape: Array.from({ length: n }, () => rnd(0.72, 1.08)), heat: 0 };
  }

  function nextWave() {
    wave += 1;
    for (let i = 0; i < 2 + wave; i++) {
      let x = 0, y = 0;
      do { x = rnd(0, W); y = rnd(0, H); } while (Math.hypot(x - ship.x, y - ship.y) < 170);
      rocks.push(rock(x, y, 3));
    }
    flash(`Heat ${wave}`, '', 900);
  }

  function reset() {
    score = 0; lives = 3; wave = 0; rocks = []; shots = []; dust = [];
    ship = { x: W / 2, y: H / 2, vx: 0, vy: 0, a: -Math.PI / 2, safe: 2, dead: 0 };
    state = 'play';
    hud();
    nextWave();
  }

  let flashUntil = 0;
  function flash(title: string, sub: string, ms: number) {
    el.title.textContent = title; el.sub.textContent = sub;
    el.msg.dataset.show = 'true';
    flashUntil = ms ? performance.now() + ms : 0;
  }

  function hud() {
    el.score.textContent = String(score);
    el.best.textContent = String(Math.max(best, score));
    el.lives.textContent = '';
    for (let i = 0; i < 3; i++) { const s = document.createElement('i'); if (i >= lives) s.dataset.off = 'true'; el.lives.append(s); }
  }

  function puff(x: number, y: number, n: number, hot: boolean, power = 1) {
    const count = calm ? Math.ceil(n / 3) : n;
    for (let i = 0; i < count; i++) {
      const a = rnd(0, TAU); const s = rnd(20, 150) * power; const life = rnd(0.35, 0.9);
      dust.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life, max: life, hot, r: rnd(0.8, 2.4) });
    }
  }

  function fire() {
    if (cool > 0 || shots.length >= 6 || ship.dead > 0) return;
    cool = 0.2;
    shots.push({ x: ship.x + Math.cos(ship.a) * 14, y: ship.y + Math.sin(ship.a) * 14, vx: Math.cos(ship.a) * 430 + ship.vx, vy: Math.sin(ship.a) * 430 + ship.vy, life: 0.95 });
  }

  function step(dt: number) {
    t += dt;
    if (flashUntil && performance.now() > flashUntil) { el.msg.dataset.show = 'false'; flashUntil = 0; }
    cool = Math.max(0, cool - dt);
    shake = Math.max(0, shake - dt * 3);

    if (state === 'play' && ship.dead <= 0) {
      let turn = 0;
      if (keys.has('ArrowLeft') || keys.has('a')) turn -= 1;
      if (keys.has('ArrowRight') || keys.has('d')) turn += 1;
      let thrust = keys.has('ArrowUp') || keys.has('w');
      if (turn || thrust) pointer.follow = false; // the keys take over until the pointer moves again
      if (pointer.follow || pointer.on) {
        const want = Math.atan2(pointer.y - ship.y, pointer.x - ship.x);
        let d = ((want - ship.a + Math.PI) % TAU + TAU) % TAU - Math.PI;
        ship.a += Math.max(-5.5 * dt, Math.min(5.5 * dt, d));
        thrust = thrust || Math.hypot(pointer.x - ship.x, pointer.y - ship.y) > 60;
        if (pointer.on) fire();
      }
      ship.a += turn * 4.2 * dt;
      if (thrust) {
        ship.vx += Math.cos(ship.a) * 260 * dt; ship.vy += Math.sin(ship.a) * 260 * dt;
        if (Math.random() < (calm ? 0.25 : 0.8)) {
          const back = ship.a + Math.PI + rnd(-0.35, 0.35); const s = rnd(60, 140); const life = rnd(0.2, 0.45);
          dust.push({ x: ship.x - Math.cos(ship.a) * 9, y: ship.y - Math.sin(ship.a) * 9, vx: Math.cos(back) * s + ship.vx * 0.3, vy: Math.sin(back) * s + ship.vy * 0.3, life, max: life, hot: true, r: rnd(1, 2.2) });
        }
      }
      if (keys.has(' ')) fire();
      const drag = Math.pow(0.55, dt);
      ship.vx *= drag; ship.vy *= drag;
      const sp = Math.hypot(ship.vx, ship.vy);
      if (sp > 330) { ship.vx *= 330 / sp; ship.vy *= 330 / sp; }
      ship.x += ship.vx * dt; ship.y += ship.vy * dt; wrap(ship, 12);
      ship.safe = Math.max(0, ship.safe - dt);
    } else if (state === 'play') {
      ship.dead -= dt;
      if (ship.dead <= 0) {
        if (lives <= 0) {
          state = 'over';
          if (score > best) { best = score; localStorage.setItem(BEST, String(best)); }
          hud();
          flash(score >= best && score > 0 ? 'New best!' : 'Cooled off', `${score} points. Space, Enter or a tap to go again`, 0);
        } else ship = { x: W / 2, y: H / 2, vx: 0, vy: 0, a: -Math.PI / 2, safe: 2.2, dead: 0 };
      }
    }

    for (const s of shots) { s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; wrap(s); }
    shots = shots.filter((s) => s.life > 0);

    for (const r of rocks) { r.x += r.vx * dt; r.y += r.vy * dt; r.rot += r.spin * dt; r.heat = Math.max(0, r.heat - dt * 2); wrap(r, r.r); }

    const born: Rock[] = [];
    for (const r of rocks) {
      for (const s of shots) {
        if (s.life > 0 && Math.hypot(s.x - r.x, s.y - r.y) < r.r) {
          s.life = 0; r.size = -r.size; // marks it broken
          score += [0, 50, 25, 10][-r.size];
          puff(r.x, r.y, 10 + -r.size * 6, true);
          puff(r.x, r.y, 6, false, 0.6);
          shake = Math.min(1, shake + 0.25);
          if (-r.size > 1) for (let i = 0; i < 2; i++) { const c = rock(r.x, r.y, -r.size - 1); c.heat = 1; born.push(c); }
          hud();
          break;
        }
      }
    }
    rocks = rocks.filter((r) => r.size > 0).concat(born);

    if (state === 'play' && ship.dead <= 0 && ship.safe <= 0) {
      for (const r of rocks) {
        if (Math.hypot(r.x - ship.x, r.y - ship.y) < r.r + 7) {
          lives -= 1; ship.dead = 1.3; shake = 1;
          puff(ship.x, ship.y, 34, true, 1.3);
          hud();
          break;
        }
      }
    }
    if (state === 'play' && !rocks.length) nextWave();

    for (const d of dust) { d.x += d.vx * dt; d.y += d.vy * dt; d.vx *= Math.pow(0.2, dt); d.vy *= Math.pow(0.2, dt); d.life -= dt; }
    dust = dust.filter((d) => d.life > 0);
    if (dust.length > 420) dust.splice(0, dust.length - 420);
  }

  function draw() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) { canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr); }
    const k = canvas.width / W;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // the forge floor: a warm glow from below and a few slow motes
    const glow = ctx.createRadialGradient(W / 2, H * 1.15, 20, W / 2, H * 1.15, H * 1.1);
    glow.addColorStop(0, 'rgba(255,106,26,0.22)'); glow.addColorStop(1, 'rgba(255,106,26,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 26; i++) {
      const x = (i * 97.3 + t * (6 + (i % 5) * 3)) % W; const y = H - ((i * 53.7 + t * (9 + (i % 7) * 4)) % H);
      ctx.fillStyle = `rgba(249,199,79,${0.05 + (i % 4) * 0.035})`;
      ctx.beginPath(); ctx.arc(x, y, 1 + (i % 3) * 0.5, 0, TAU); ctx.fill();
    }

    if (shake > 0 && !calm) ctx.translate(rnd(-1, 1) * shake * 5, rnd(-1, 1) * shake * 5);

    for (const d of dust) {
      const a = d.life / d.max;
      ctx.fillStyle = d.hot ? `rgba(255,${150 + Math.floor(90 * a)},${60 + Math.floor(80 * a)},${a})` : `rgba(148,133,122,${a * 0.7})`;
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r * (0.5 + a * 0.5), 0, TAU); ctx.fill();
    }

    for (const r of rocks) {
      ctx.save(); ctx.translate(r.x, r.y); ctx.rotate(r.rot);
      ctx.beginPath();
      r.shape.forEach((m, i) => { const a = (i / r.shape.length) * TAU; const px = Math.cos(a) * r.r * m, py = Math.sin(a) * r.r * m; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
      ctx.closePath();
      const body = ctx.createRadialGradient(-r.r * 0.3, -r.r * 0.3, r.r * 0.1, 0, 0, r.r * 1.1);
      body.addColorStop(0, '#3a312c'); body.addColorStop(1, '#171413');
      ctx.fillStyle = body; ctx.fill();
      ctx.lineJoin = 'round'; ctx.lineWidth = 2;
      ctx.shadowColor = '#ff6a1a'; ctx.shadowBlur = 8 + r.heat * 14;
      ctx.strokeStyle = r.heat > 0 ? `rgba(255,${165 + Math.floor(70 * r.heat)},107,1)` : '#ff8540';
      ctx.stroke(); ctx.shadowBlur = 0;
      // glowing cracks
      ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(255,133,64,0.55)';
      ctx.beginPath(); ctx.moveTo(-r.r * 0.45, -r.r * 0.1); ctx.lineTo(-r.r * 0.05, r.r * 0.12); ctx.lineTo(r.r * 0.3, -r.r * 0.28);
      ctx.moveTo(-r.r * 0.05, r.r * 0.12); ctx.lineTo(r.r * 0.12, r.r * 0.5); ctx.stroke();
      ctx.restore();
    }

    for (const s of shots) {
      ctx.shadowColor = '#f9c74f'; ctx.shadowBlur = 10; ctx.fillStyle = '#ffe9a8';
      ctx.beginPath(); ctx.arc(s.x, s.y, 2.6, 0, TAU); ctx.fill(); ctx.shadowBlur = 0;
    }

    if ((state === 'play' && ship.dead <= 0 && (ship.safe <= 0 || Math.floor(t * 10) % 2 === 0))) {
      ctx.save(); ctx.translate(ship.x, ship.y); ctx.rotate(ship.a);
      ctx.shadowColor = '#ff6a1a'; ctx.shadowBlur = 16;
      const g = ctx.createLinearGradient(-12, 0, 14, 0);
      g.addColorStop(0, '#ff6a1a'); g.addColorStop(0.6, '#f9c74f'); g.addColorStop(1, '#fff6d6');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(15, 0); ctx.quadraticCurveTo(2, -9, -11, -6); ctx.quadraticCurveTo(-6, 0, -11, 6); ctx.quadraticCurveTo(2, 9, 15, 0); ctx.fill();
      ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath(); ctx.arc(5, 0, 2.2, 0, TAU); ctx.fill();
      ctx.restore();
    }
  }

  function frame(now: number) {
    const dt = Math.min(0.034, (now - last) / 1000 || 0);
    last = now;
    step(dt);
    draw();
    el.build.textContent = readPercent();
    raf = requestAnimationFrame(frame);
  }

  function begin() { if (state !== 'play') { el.msg.dataset.show = 'false'; reset(); } }

  function toWorld(e: PointerEvent) {
    const b = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - b.left) / b.width) * W; pointer.y = ((e.clientY - b.top) / b.height) * H;
    pointer.follow = true;
  }

  dialog.addEventListener('keydown', (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(k)) e.preventDefault();
    if ((k === ' ' || k === 'Enter') && state !== 'play') { begin(); return; }
    keys.add(k);
  });
  dialog.addEventListener('keyup', (e) => keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key));
  canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); toWorld(e); if (state !== 'play') begin(); else pointer.on = true; });
  canvas.addEventListener('pointermove', toWorld);
  const up = () => { pointer.on = false; };
  canvas.addEventListener('pointerup', (e) => { up(); if (e.pointerType !== 'mouse') pointer.follow = false; }); canvas.addEventListener('pointercancel', () => { up(); pointer.follow = false; });
  canvas.addEventListener('pointerleave', () => { if (!pointer.on) pointer.follow = false; });
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  dialog.querySelector('[data-g-close]')?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => { cancelAnimationFrame(raf); raf = 0; keys.clear(); pointer.on = false; pointer.follow = false; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) keys.clear(); });

  return {
    open() {
      if (dialog.open) return;
      state = 'ready'; rocks = []; shots = []; dust = []; wave = 0; score = 0; lives = 3;
      ship = { x: W / 2, y: H / 2, vx: 0, vy: 0, a: -Math.PI / 2, safe: 0, dead: 0 };
      for (let i = 0; i < 5; i++) rocks.push(rock(rnd(0, W), rnd(0, H), 2 + (i % 2)));
      hud();
      flash('Slag Breaker', 'Break the clinker while the build cooks. Space, Enter or a tap to start', 0);
      dialog.showModal();
      canvas.focus();
      last = performance.now();
      if (!raf) raf = requestAnimationFrame(frame);
    },
  };
}
