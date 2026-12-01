// The forge arcade on /kiln/build: three small waiting games behind the progress ring's percentage.
//   Slag Breaker  a spark drifts through the forge and breaks clinker into dust
//   Flue Runner   ride the rim of the chimney flue and stop the soot climbing up its lanes
//   Cinder Wyrm   a wyrm of live coals winds down through the slag; break it apart before it reaches you
// Nothing here runs until the percentage is clicked.

type Vec = { x: number; y: number };
type Dust = Vec & { vx: number; vy: number; life: number; max: number; hot: boolean; r: number };
type Game = { id: string; name: string; blurb: string; help: string; init(): void; begin(): void; respawn(): void; step(dt: number): void; draw(): void };

const W = 720;
const H = 460;
const TAU = Math.PI * 2;
const bestKey = (id: string) => `kiln-build-game-best-${id}`;

export function mountGame(dialog: HTMLDialogElement, readPercent: () => string) {
  const canvas = dialog.querySelector<HTMLCanvasElement>('canvas')!;
  const ctx = canvas.getContext('2d')!;
  const $ = (s: string) => dialog.querySelector<HTMLElement>(s)!;
  const el = {
    name: $('[data-g-name]'), score: $('[data-g-score]'), best: $('[data-g-best]'), lives: $('[data-g-lives]'), build: $('[data-g-build]'),
    msg: $('[data-g-msg]'), title: $('[data-g-title]'), sub: $('[data-g-sub]'), menu: $('[data-g-menu]'), help: $('[data-g-help]'), back: $('[data-g-back]'), stats: $('[data-g-stats]'),
  };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const old = localStorage.getItem('kiln-build-game-best');
  if (old && !localStorage.getItem(bestKey('slag'))) localStorage.setItem(bestKey('slag'), old);

  // ---- shared state -------------------------------------------------------------------------------------------------
  let mode: 'menu' | 'game' = 'menu';
  let state: 'ready' | 'play' | 'over' = 'ready';
  let game: Game | null = null;
  let score = 0, lives = 3, heat = 0, best = 0;
  let dead = 0;        // > 0 while the player is out after a hit
  let shake = 0, t = 0, raf = 0, last = 0, flashUntil = 0;
  let dust: Dust[] = [];
  const keys = new Set<string>();
  const pointer = { on: false, follow: false, x: W / 2, y: H / 2 };

  const rnd = (a: number, b: number) => a + Math.random() * (b - a);
  const held = (...k: string[]) => k.some((x) => keys.has(x));

  function flash(title: string, sub: string, ms: number) {
    el.title.textContent = title; el.sub.textContent = sub; el.msg.dataset.show = 'true';
    flashUntil = ms ? performance.now() + ms : 0;
  }
  function hud() {
    el.score.textContent = String(score);
    el.best.textContent = String(Math.max(best, score));
    el.lives.textContent = '';
    for (let i = 0; i < 3; i++) { const s = document.createElement('i'); if (i >= lives) s.dataset.off = 'true'; el.lives.append(s); }
  }
  function add(points: number) { score += points; hud(); }
  function puff(x: number, y: number, n: number, hot: boolean, power = 1) {
    const count = calm ? Math.ceil(n / 3) : n;
    for (let i = 0; i < count; i++) {
      const a = rnd(0, TAU), s = rnd(20, 150) * power, life = rnd(0.35, 0.9);
      dust.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life, max: life, hot, r: rnd(0.8, 2.4) });
    }
  }
  function hit(x: number, y: number) { lives -= 1; dead = 1.3; shake = 1; puff(x, y, 34, true, 1.3); hud(); }
  function nextHeat() { heat += 1; flash(`Heat ${heat}`, '', 900); }
  function flame(x: number, y: number, a: number, k = 1) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(k, k);
    ctx.shadowColor = '#ff6a1a'; ctx.shadowBlur = 16;
    const g = ctx.createLinearGradient(-12, 0, 14, 0);
    g.addColorStop(0, '#ff6a1a'); g.addColorStop(0.6, '#f9c74f'); g.addColorStop(1, '#fff6d6');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(15, 0); ctx.quadraticCurveTo(2, -9, -11, -6); ctx.quadraticCurveTo(-6, 0, -11, 6); ctx.quadraticCurveTo(2, 9, 15, 0); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(5, 0, 2.2, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function bolt(x: number, y: number, r = 2.6) {
    ctx.shadowColor = '#f9c74f'; ctx.shadowBlur = 10; ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.shadowBlur = 0;
  }
  const blink = () => Math.floor(t * 10) % 2 === 0;

  // ---- Slag Breaker -------------------------------------------------------------------------------------------------
  function slag(): Game {
    type Rock = Vec & { vx: number; vy: number; r: number; rot: number; spin: number; size: number; shape: number[]; heat: number };
    type Shot = Vec & { vx: number; vy: number; life: number };
    let ship = { x: W / 2, y: H / 2, vx: 0, vy: 0, a: -Math.PI / 2, safe: 0 };
    let rocks: Rock[] = [], shots: Shot[] = [], cool = 0;
    const wrap = (o: Vec, pad = 0) => {
      if (o.x < -pad) o.x += W + pad * 2; else if (o.x > W + pad) o.x -= W + pad * 2;
      if (o.y < -pad) o.y += H + pad * 2; else if (o.y > H + pad) o.y -= H + pad * 2;
    };
    const rock = (x: number, y: number, size: number): Rock => {
      const n = 9 + Math.floor(rnd(0, 4)), speed = rnd(22, 46) * (1 + (3 - size) * 0.45) * (1 + heat * 0.05), dir = rnd(0, TAU);
      return { x, y, vx: Math.cos(dir) * speed, vy: Math.sin(dir) * speed, r: [0, 13, 24, 40][size], rot: rnd(0, TAU), spin: rnd(-0.8, 0.8), size, shape: Array.from({ length: n }, () => rnd(0.72, 1.08)), heat: 0 };
    };
    const wave = () => {
      nextHeat();
      for (let i = 0; i < 2 + heat; i++) {
        let x = 0, y = 0;
        do { x = rnd(0, W); y = rnd(0, H); } while (Math.hypot(x - ship.x, y - ship.y) < 170);
        rocks.push(rock(x, y, 3));
      }
    };
    const home = (safe: number) => { ship = { x: W / 2, y: H / 2, vx: 0, vy: 0, a: -Math.PI / 2, safe }; };
    const fire = () => {
      if (cool > 0 || shots.length >= 6) return;
      cool = 0.2;
      shots.push({ x: ship.x + Math.cos(ship.a) * 14, y: ship.y + Math.sin(ship.a) * 14, vx: Math.cos(ship.a) * 430 + ship.vx, vy: Math.sin(ship.a) * 430 + ship.vy, life: 0.95 });
    };
    return {
      id: 'slag', name: 'Slag Breaker', blurb: 'Drift through the forge and break the clinker into dust.',
      help: '<kbd>&larr;</kbd><kbd>&rarr;</kbd> turn &middot; <kbd>&uarr;</kbd> push &middot; <kbd>Space</kbd> spark &middot; or just move the mouse: the spark follows it, hold the button (or a finger) to fire',
      init() { rocks = []; shots = []; home(0); for (let i = 0; i < 5; i++) rocks.push(rock(rnd(0, W), rnd(0, H), 2 + (i % 2))); },
      begin() { rocks = []; shots = []; home(2); wave(); },
      respawn() { home(2.2); },
      step(dt) {
        cool = Math.max(0, cool - dt);
        if (state === 'play' && dead <= 0) {
          let turn = 0;
          if (held('ArrowLeft', 'a')) turn -= 1;
          if (held('ArrowRight', 'd')) turn += 1;
          let thrust = held('ArrowUp', 'w');
          if (turn || thrust) pointer.follow = false; // the keys take over until the pointer moves again
          if (pointer.follow || pointer.on) {
            const want = Math.atan2(pointer.y - ship.y, pointer.x - ship.x);
            const d = ((want - ship.a + Math.PI) % TAU + TAU) % TAU - Math.PI;
            ship.a += Math.max(-5.5 * dt, Math.min(5.5 * dt, d));
            thrust = thrust || Math.hypot(pointer.x - ship.x, pointer.y - ship.y) > 60;
            if (pointer.on) fire();
          }
          ship.a += turn * 4.2 * dt;
          if (thrust) {
            ship.vx += Math.cos(ship.a) * 260 * dt; ship.vy += Math.sin(ship.a) * 260 * dt;
            if (Math.random() < (calm ? 0.25 : 0.8)) {
              const back = ship.a + Math.PI + rnd(-0.35, 0.35), s = rnd(60, 140), life = rnd(0.2, 0.45);
              dust.push({ x: ship.x - Math.cos(ship.a) * 9, y: ship.y - Math.sin(ship.a) * 9, vx: Math.cos(back) * s + ship.vx * 0.3, vy: Math.sin(back) * s + ship.vy * 0.3, life, max: life, hot: true, r: rnd(1, 2.2) });
            }
          }
          if (held(' ')) fire();
          const drag = Math.pow(0.55, dt);
          ship.vx *= drag; ship.vy *= drag;
          const sp = Math.hypot(ship.vx, ship.vy);
          if (sp > 330) { ship.vx *= 330 / sp; ship.vy *= 330 / sp; }
          ship.x += ship.vx * dt; ship.y += ship.vy * dt; wrap(ship, 12);
          ship.safe = Math.max(0, ship.safe - dt);
        }
        for (const s of shots) { s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; wrap(s); }
        shots = shots.filter((s) => s.life > 0);
        for (const r of rocks) { r.x += r.vx * dt; r.y += r.vy * dt; r.rot += r.spin * dt; r.heat = Math.max(0, r.heat - dt * 2); wrap(r, r.r); }
        const born: Rock[] = [];
        for (const r of rocks) for (const s of shots) {
          if (s.life > 0 && r.size > 0 && Math.hypot(s.x - r.x, s.y - r.y) < r.r) {
            s.life = 0;
            add([0, 50, 25, 10][r.size]);
            puff(r.x, r.y, 10 + r.size * 6, true); puff(r.x, r.y, 6, false, 0.6);
            shake = Math.min(1, shake + 0.25);
            if (r.size > 1) for (let i = 0; i < 2; i++) { const c = rock(r.x, r.y, r.size - 1); c.heat = 1; born.push(c); }
            r.size = 0;
          }
        }
        rocks = rocks.filter((r) => r.size > 0).concat(born);
        if (state === 'play' && dead <= 0 && ship.safe <= 0) for (const r of rocks) if (Math.hypot(r.x - ship.x, r.y - ship.y) < r.r + 7) { hit(ship.x, ship.y); break; }
        if (state === 'play' && !rocks.length) wave();
      },
      draw() {
        for (const r of rocks) {
          ctx.save(); ctx.translate(r.x, r.y); ctx.rotate(r.rot);
          ctx.beginPath();
          r.shape.forEach((m, i) => { const a = (i / r.shape.length) * TAU, px = Math.cos(a) * r.r * m, py = Math.sin(a) * r.r * m; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
          ctx.closePath();
          const body = ctx.createRadialGradient(-r.r * 0.3, -r.r * 0.3, r.r * 0.1, 0, 0, r.r * 1.1);
          body.addColorStop(0, '#3a312c'); body.addColorStop(1, '#171413');
          ctx.fillStyle = body; ctx.fill();
          ctx.lineJoin = 'round'; ctx.lineWidth = 2;
          ctx.shadowColor = '#ff6a1a'; ctx.shadowBlur = 8 + r.heat * 14;
          ctx.strokeStyle = r.heat > 0 ? `rgba(255,${165 + Math.floor(70 * r.heat)},107,1)` : '#ff8540';
          ctx.stroke(); ctx.shadowBlur = 0;
          ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(255,133,64,0.55)';
          ctx.beginPath(); ctx.moveTo(-r.r * 0.45, -r.r * 0.1); ctx.lineTo(-r.r * 0.05, r.r * 0.12); ctx.lineTo(r.r * 0.3, -r.r * 0.28);
          ctx.moveTo(-r.r * 0.05, r.r * 0.12); ctx.lineTo(r.r * 0.12, r.r * 0.5); ctx.stroke();
          ctx.restore();
        }
        for (const s of shots) bolt(s.x, s.y);
        if (state === 'play' && dead <= 0 && (ship.safe <= 0 || blink())) flame(ship.x, ship.y, ship.a);
      },
    };
  }

  // ---- Flue Runner --------------------------------------------------------------------------------------------------
  function flue(): Game {
    const N = 16, CX = W / 2, CY = H / 2, R = 205;
    type Soot = { lane: number; d: number; speed: number; hop: number; hopper: boolean };
    type Shot = { lane: number; d: number };
    let lane = 0, shots: Shot[] = [], soot: Soot[] = [], cool = 0, moveCool = 0, toSpawn = 0, spawnIn = 0, safe = 0, spin = 0;
    const ang = (i: number) => (i / N) * TAU - Math.PI / 2;
    const pos = (a: number, d: number): Vec => { const s = 0.1 + 0.9 * Math.pow(Math.max(0, d), 1.7); return { x: CX + Math.cos(a) * R * s, y: CY + Math.sin(a) * R * s }; };
    const mid = (l: number, d: number) => pos(ang(l + 0.5), d);
    const wave = () => { nextHeat(); toSpawn = 8 + heat * 4; spawnIn = 0.6; };
    const spawn = () => {
      const hopper = heat > 1 && Math.random() < Math.min(0.5, 0.12 * heat);
      soot.push({ lane: Math.floor(rnd(0, N)), d: 0, speed: rnd(0.13, 0.2) * (1 + heat * 0.09), hop: rnd(0.6, 1.4), hopper });
    };
    return {
      id: 'flue', name: 'Flue Runner', blurb: 'Ride the rim of the chimney and stop the soot climbing up.',
      help: '<kbd>&larr;</kbd><kbd>&rarr;</kbd> run round the rim &middot; <kbd>Space</kbd> spark &middot; or move the mouse around the flue and hold the button (or a finger) to fire',
      init() { shots = []; soot = []; lane = 0; toSpawn = 0; for (let i = 0; i < 6; i++) soot.push({ lane: i * 3 % N, d: rnd(0.1, 0.8), speed: 0.05, hop: 9, hopper: i % 3 === 0 }); },
      begin() { shots = []; soot = []; lane = 0; safe = 1.5; wave(); },
      respawn() { soot = []; shots = []; safe = 1.5; spawnIn = 0.8; },
      step(dt) {
        spin += dt * 0.05;
        cool = Math.max(0, cool - dt); moveCool = Math.max(0, moveCool - dt); safe = Math.max(0, safe - dt);
        if (state !== 'play') { for (const s of soot) { s.d += s.speed * dt; if (s.d > 0.95) s.d = 0.05; } return; }
        if (dead <= 0) {
          const dir = (held('ArrowRight', 'd') ? 1 : 0) - (held('ArrowLeft', 'a') ? 1 : 0);
          if (dir) { pointer.follow = false; if (moveCool <= 0) { lane = (lane + dir + N) % N; moveCool = 0.085; } }
          else if (pointer.follow || pointer.on) {
            const a = ((Math.atan2(pointer.y - CY, pointer.x - CX) + Math.PI / 2) % TAU + TAU) % TAU;
            lane = Math.floor((a / TAU) * N) % N;
          }
          if ((held(' ') || pointer.on) && cool <= 0 && shots.length < 5) { cool = 0.14; shots.push({ lane, d: 0.96 }); }
        }
        for (const s of shots) s.d -= 2.3 * dt;
        shots = shots.filter((s) => s.d > 0);
        if (toSpawn > 0 && dead <= 0) { spawnIn -= dt; if (spawnIn <= 0) { spawn(); toSpawn -= 1; spawnIn = Math.max(0.28, 1.1 - heat * 0.08) * rnd(0.6, 1.3); } }
        for (const e of soot) {
          e.d += e.speed * dt;
          if (e.hopper) { e.hop -= dt; if (e.hop <= 0) { e.lane = (e.lane + (Math.random() < 0.5 ? 1 : N - 1)) % N; e.hop = rnd(0.7, 1.5); } }
          for (const s of shots) if (s.d > 0 && s.lane === e.lane && Math.abs(s.d - e.d) < 0.07) {
            s.d = 0; const p = mid(e.lane, e.d); puff(p.x, p.y, 12, true, 0.3 + e.d * 0.7); add(e.hopper ? 40 : 20); e.d = -9; shake = Math.min(1, shake + 0.12); break;
          }
        }
        soot = soot.filter((e) => e.d > -1);
        if (dead <= 0 && safe <= 0) for (const e of soot) if (e.d >= 1) { const p = mid(e.lane, 1); hit(p.x, p.y); break; }
        if (dead <= 0 && toSpawn <= 0 && !soot.length) wave();
      },
      draw() {
        ctx.lineJoin = 'round';
        for (const d of [0, 0.35, 0.6, 0.8, 1]) {
          ctx.beginPath();
          for (let i = 0; i <= N; i++) { const p = pos(ang(i), d); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }
          ctx.strokeStyle = d === 1 ? '#ff8540' : `rgba(255,133,64,${0.1 + d * 0.22})`; ctx.lineWidth = d === 1 ? 2 : 1;
          if (d === 1) { ctx.shadowColor = '#ff6a1a'; ctx.shadowBlur = 10; }
          ctx.stroke(); ctx.shadowBlur = 0;
        }
        for (let i = 0; i < N; i++) { const a = pos(ang(i), 0), b = pos(ang(i), 1); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.strokeStyle = 'rgba(255,133,64,0.28)'; ctx.lineWidth = 1; ctx.stroke(); }
        const pit = ctx.createRadialGradient(CX, CY, 2, CX, CY, R * 0.14);
        pit.addColorStop(0, `rgba(255,170,90,${0.5 + 0.2 * Math.sin(t * 3)})`); pit.addColorStop(1, 'rgba(255,106,26,0)');
        ctx.fillStyle = pit; ctx.beginPath(); ctx.arc(CX, CY, R * 0.14, 0, TAU); ctx.fill();
        if (state === 'play') {
          const a0 = pos(ang(lane), 0), a1 = pos(ang(lane), 1), b1 = pos(ang(lane + 1), 1), b0 = pos(ang(lane + 1), 0);
          ctx.beginPath(); ctx.moveTo(a0.x, a0.y); ctx.lineTo(a1.x, a1.y); ctx.lineTo(b1.x, b1.y); ctx.lineTo(b0.x, b0.y); ctx.closePath();
          ctx.fillStyle = 'rgba(249,199,79,0.10)'; ctx.fill();
        }
        for (const e of soot) {
          const p = mid(e.lane, e.d), k = 0.25 + 0.75 * Math.pow(e.d, 1.3), r = 15 * k;
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(ang(e.lane + 0.5) + t * (e.hopper ? 3 : 1.2));
          ctx.beginPath(); ctx.moveTo(r, 0); ctx.lineTo(0, r * 0.7); ctx.lineTo(-r, 0); ctx.lineTo(0, -r * 0.7); ctx.closePath();
          ctx.fillStyle = '#171413'; ctx.fill();
          ctx.shadowColor = e.hopper ? '#f9c74f' : '#ff6a1a'; ctx.shadowBlur = 8; ctx.lineWidth = 1.8;
          ctx.strokeStyle = e.hopper ? '#f9c74f' : '#ff8540'; ctx.stroke(); ctx.shadowBlur = 0;
          ctx.fillStyle = e.hopper ? '#f9c74f' : '#ffa56b'; ctx.beginPath(); ctx.arc(0, 0, r * 0.22, 0, TAU); ctx.fill();
          ctx.restore();
        }
        for (const s of shots) { const p = mid(s.lane, s.d); bolt(p.x, p.y, 1.2 + 2 * s.d); }
        if (state === 'play' && dead <= 0 && (safe <= 0 || blink())) { const p = mid(lane, 1.04); flame(p.x, p.y, ang(lane + 0.5) + Math.PI, 0.95); }
      },
    };
  }

  // ---- Cinder Wyrm --------------------------------------------------------------------------------------------------
  function wyrm(): Game {
    const COLS = 24, ROWS = 20, CW = W / COLS, CH = H / ROWS, ZONE = ROWS - 5;
    type Seg = { c: number; r: number; pc: number; pr: number; dir: number; v: number };
    type Shot = Vec;
    let nubs = new Map<number, number>(), segs: Seg[] = [], shots: Shot[] = [], me = { x: W / 2, y: H - 30 }, acc = 0, cool = 0, safe = 0;
    const key = (c: number, r: number) => c + r * COLS;
    const cx = (c: number) => (c + 0.5) * CW, cy = (r: number) => (r + 0.5) * CH;
    const stepTime = () => Math.max(0.045, 0.15 - heat * 0.011);
    const scatter = (n: number) => { for (let i = 0; i < n; i++) { const c = Math.floor(rnd(0, COLS)), r = Math.floor(rnd(1, ROWS - 3)); if (!nubs.has(key(c, r))) nubs.set(key(c, r), 3); } };
    const hatch = () => { segs = []; const n = Math.min(16, 9 + heat); for (let i = 0; i < n; i++) segs.push({ c: n - 1 - i, r: 0, pc: n - 1 - i, pr: 0, dir: 1, v: 1 }); acc = 0; };
    const advance = () => {
      for (const s of segs) {
        s.pc = s.c; s.pr = s.r;
        const nc = s.c + s.dir;
        if (nc < 0 || nc >= COLS || nubs.has(key(nc, s.r))) {
          if (s.r >= ROWS - 1) s.v = -1; else if (s.v < 0 && s.r <= ZONE) s.v = 1;
          s.r += s.v; s.dir = -s.dir;
        } else s.c = nc;
      }
    };
    const at = (s: Seg, f: number): Vec => ({ x: cx(s.pc + (s.c - s.pc) * f), y: cy(s.pr + (s.r - s.pr) * f) });
    const isHead = (s: Seg) => !segs.some((o) => o !== s && o.r === s.r && o.c === s.c + s.dir);
    return {
      id: 'wyrm', name: 'Cinder Wyrm', blurb: 'A wyrm of live coals winds down through the slag. Break it apart.',
      help: '<kbd>&larr;</kbd><kbd>&rarr;</kbd><kbd>&uarr;</kbd><kbd>&darr;</kbd> move &middot; <kbd>Space</kbd> spark &middot; or move the mouse: the spark follows it, hold the button (or a finger) to fire',
      init() { nubs = new Map(); scatter(30); heat = 1; hatch(); heat = 0; shots = []; me = { x: W / 2, y: H - 30 }; },
      begin() { nubs = new Map(); scatter(34); shots = []; me = { x: W / 2, y: H - 30 }; safe = 1.5; nextHeat(); hatch(); },
      respawn() { hatch(); shots = []; me = { x: W / 2, y: H - 30 }; safe = 1.5; },
      step(dt) {
        cool = Math.max(0, cool - dt); safe = Math.max(0, safe - dt);
        if (dead > 0) return;
        acc += dt * (state === 'play' ? 1 : 0.5);
        while (acc >= stepTime()) { advance(); acc -= stepTime(); }
        if (state !== 'play') { if (segs.every((s) => s.r >= ROWS - 1)) hatch(); return; }
        const kx = (held('ArrowRight', 'd') ? 1 : 0) - (held('ArrowLeft', 'a') ? 1 : 0), ky = (held('ArrowDown', 's') ? 1 : 0) - (held('ArrowUp', 'w') ? 1 : 0);
        if (kx || ky) { pointer.follow = false; me.x += kx * 330 * dt; me.y += ky * 260 * dt; }
        else if (pointer.follow || pointer.on) {
          const dx = pointer.x - me.x, dy = pointer.y - me.y, d = Math.hypot(dx, dy), m = Math.min(d, 520 * dt);
          if (d > 0.5) { me.x += (dx / d) * m; me.y += (dy / d) * m; }
        }
        me.x = Math.max(12, Math.min(W - 12, me.x)); me.y = Math.max(ZONE * CH + 10, Math.min(H - 12, me.y));
        if ((held(' ') || pointer.on) && cool <= 0 && shots.length < 2) { cool = 0.11; shots.push({ x: me.x, y: me.y - 14 }); }
        const f = acc / stepTime();
        for (const s of shots) {
          s.y -= 640 * dt;
          const k = key(Math.floor(s.x / CW), Math.floor(s.y / CH));
          if (nubs.has(k)) {
            const hp = nubs.get(k)! - 1; s.y = -99;
            if (hp <= 0) { nubs.delete(k); add(1); puff(cx(k % COLS), cy(Math.floor(k / COLS)), 6, false, 0.5); } else nubs.set(k, hp);
            continue;
          }
          for (const g of segs) {
            const p = at(g, f);
            if (g.v !== 0 && Math.hypot(p.x - s.x, p.y - s.y) < 13) {
              add(isHead(g) ? 50 : 10); puff(p.x, p.y, 14, true, 0.8); shake = Math.min(1, shake + 0.15);
              if (g.r < ROWS - 1 && !nubs.has(key(g.c, g.r))) nubs.set(key(g.c, g.r), 3);
              g.v = 0; s.y = -99; break;
            }
          }
        }
        shots = shots.filter((s) => s.y > -10);
        segs = segs.filter((g) => g.v !== 0);
        if (safe <= 0) for (const g of segs) { const p = at(g, f); if (Math.hypot(p.x - me.x, p.y - me.y) < 15) { hit(me.x, me.y); break; } }
        if (!segs.length && dead <= 0) { nextHeat(); scatter(4); hatch(); }
      },
      draw() {
        ctx.fillStyle = 'rgba(255,106,26,0.05)'; ctx.fillRect(0, ZONE * CH, W, H - ZONE * CH);
        for (const [k, hp] of nubs) {
          const x = cx(k % COLS), y = cy(Math.floor(k / COLS)), r = 4 + hp * 2.2;
          ctx.beginPath(); ctx.moveTo(x - r, y + r * 0.7); ctx.lineTo(x - r * 0.6, y - r * 0.5); ctx.lineTo(x + r * 0.1, y - r); ctx.lineTo(x + r, y - r * 0.2); ctx.lineTo(x + r * 0.8, y + r * 0.7); ctx.closePath();
          ctx.fillStyle = '#2a2421'; ctx.fill(); ctx.lineWidth = 1.4; ctx.strokeStyle = `rgba(255,133,64,${0.35 + hp * 0.2})`; ctx.stroke();
        }
        const f = dead > 0 ? 1 : acc / stepTime();
        for (const g of segs) {
          const p = at(g, f), head = isHead(g), r = head ? 12 : 10.5, pulse = 0.85 + 0.15 * Math.sin(t * 6 + g.c);
          const body = ctx.createRadialGradient(p.x - 3, p.y - 3, 1, p.x, p.y, r);
          body.addColorStop(0, '#fff1c4'); body.addColorStop(0.45, head ? '#f9c74f' : '#ffa56b'); body.addColorStop(1, '#c93c00');
          ctx.shadowColor = '#ff6a1a'; ctx.shadowBlur = 12 * pulse; ctx.fillStyle = body;
          ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill(); ctx.shadowBlur = 0;
          if (head) { ctx.fillStyle = '#2a0d00'; ctx.beginPath(); ctx.arc(p.x + g.dir * 4 - 3, p.y - 2, 1.9, 0, TAU); ctx.arc(p.x + g.dir * 4 + 3, p.y - 2, 1.9, 0, TAU); ctx.fill(); }
        }
        for (const s of shots) bolt(s.x, s.y);
        if (state === 'play' && dead <= 0 && (safe <= 0 || blink())) flame(me.x, me.y, -Math.PI / 2, 0.95);
      },
    };
  }

  const games: Game[] = [slag(), flue(), wyrm()];

  // ---- shell: loop, menu, input -------------------------------------------------------------------------------------
  function step(dt: number) {
    t += dt;
    if (flashUntil && performance.now() > flashUntil) { el.msg.dataset.show = 'false'; flashUntil = 0; }
    shake = Math.max(0, shake - dt * 3);
    if (game) {
      game.step(dt);
      if (state === 'play' && dead > 0) {
        dead -= dt;
        if (dead <= 0) {
          if (lives <= 0) {
            state = 'over';
            const record = score > best && score > 0;
            if (record) { best = score; localStorage.setItem(bestKey(game.id), String(best)); }
            hud(); bests();
            flash(record ? 'New best!' : 'Cooled off', `${score} points. Space, Enter or a tap to go again`, 0);
          } else game.respawn();
        }
      }
    }
    for (const d of dust) { d.x += d.vx * dt; d.y += d.vy * dt; d.vx *= Math.pow(0.2, dt); d.vy *= Math.pow(0.2, dt); d.life -= dt; }
    dust = dust.filter((d) => d.life > 0);
    if (dust.length > 420) dust.splice(0, dust.length - 420);
  }

  function draw() {
    const dpr = Math.min(2, window.devicePixelRatio || 1), cw = canvas.clientWidth, ch = canvas.clientHeight;
    if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) { canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr); }
    const k = canvas.width / W;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(W / 2, H * 1.15, 20, W / 2, H * 1.15, H * 1.1);
    glow.addColorStop(0, 'rgba(255,106,26,0.22)'); glow.addColorStop(1, 'rgba(255,106,26,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 26; i++) {
      const x = (i * 97.3 + t * (6 + (i % 5) * 3)) % W, y = H - ((i * 53.7 + t * (9 + (i % 7) * 4)) % H);
      ctx.fillStyle = `rgba(249,199,79,${0.05 + (i % 4) * 0.035})`;
      ctx.beginPath(); ctx.arc(x, y, 1 + (i % 3) * 0.5, 0, TAU); ctx.fill();
    }
    if (shake > 0 && !calm) ctx.translate(rnd(-1, 1) * shake * 5, rnd(-1, 1) * shake * 5);
    for (const d of dust) {
      const a = d.life / d.max;
      ctx.fillStyle = d.hot ? `rgba(255,${150 + Math.floor(90 * a)},${60 + Math.floor(80 * a)},${a})` : `rgba(148,133,122,${a * 0.7})`;
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r * (0.5 + a * 0.5), 0, TAU); ctx.fill();
    }
    if (game) game.draw();
  }

  function frame(now: number) {
    const dt = Math.min(0.034, (now - last) / 1000 || 0);
    last = now;
    step(dt); draw();
    el.build.textContent = readPercent();
    raf = requestAnimationFrame(frame);
  }

  function bests() {
    for (const g of games) { const b = dialog.querySelector<HTMLElement>(`[data-g-best-of="${g.id}"]`); if (b) b.textContent = String(Number(localStorage.getItem(bestKey(g.id)) || 0)); }
  }
  function showMenu() {
    mode = 'menu'; game = null; state = 'ready'; dust = []; dead = 0; keys.clear(); pointer.on = false; pointer.follow = false;
    el.menu.hidden = false; el.msg.dataset.show = 'false'; flashUntil = 0;
    el.name.textContent = 'Forge Arcade'; el.stats.hidden = true; el.back.hidden = true;
    el.help.innerHTML = 'Pick a game with the mouse, a tap, or <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> &middot; <kbd>Esc</kbd> back to the build';
    bests();
    dialog.querySelector<HTMLElement>('[data-g-pick]')?.focus();
  }
  function pick(id: string) {
    const g = games.find((x) => x.id === id); if (!g) return;
    mode = 'game'; game = g; state = 'ready'; score = 0; lives = 3; heat = 0; dead = 0; dust = [];
    best = Number(localStorage.getItem(bestKey(g.id)) || 0);
    el.menu.hidden = true; el.stats.hidden = false; el.back.hidden = false;
    el.name.textContent = g.name; el.help.innerHTML = `${g.help} &middot; <kbd>Esc</kbd> games`;
    g.init(); hud();
    flash(g.name, `${g.blurb} Space, Enter or a tap to start`, 0);
    canvas.focus();
  }
  function begin() {
    if (!game || state === 'play') return;
    el.msg.dataset.show = 'false'; flashUntil = 0;
    score = 0; lives = 3; heat = 0; dead = 0; dust = []; state = 'play';
    hud(); game.begin();
  }
  function toWorld(e: PointerEvent) {
    const b = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - b.left) / b.width) * W; pointer.y = ((e.clientY - b.top) / b.height) * H; pointer.follow = true;
  }

  dialog.addEventListener('keydown', (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (mode === 'menu') { const g = games[Number(k) - 1]; if (g) { e.preventDefault(); pick(g.id); } return; }
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(k)) e.preventDefault();
    if ((k === ' ' || k === 'Enter') && state !== 'play') { e.preventDefault(); begin(); return; }
    keys.add(k);
  });
  dialog.addEventListener('keyup', (e) => keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key));
  dialog.addEventListener('cancel', (e) => { if (mode === 'game') { e.preventDefault(); showMenu(); } }); // Esc: game -> games -> build
  canvas.addEventListener('pointerdown', (e) => { if (mode !== 'game') return; canvas.setPointerCapture?.(e.pointerId); toWorld(e); if (state !== 'play') begin(); else pointer.on = true; });
  canvas.addEventListener('pointermove', (e) => { if (mode === 'game') toWorld(e); });
  const up = () => { pointer.on = false; };
  canvas.addEventListener('pointerup', (e) => { up(); if (e.pointerType !== 'mouse') pointer.follow = false; });
  canvas.addEventListener('pointercancel', () => { up(); pointer.follow = false; });
  canvas.addEventListener('pointerleave', () => { if (!pointer.on) pointer.follow = false; });
  dialog.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    if (target === dialog) { dialog.close(); return; }
    const card = target.closest<HTMLElement>('[data-g-pick]'); if (card) pick(card.dataset.gPick!);
  });
  el.back.addEventListener('click', showMenu);
  dialog.querySelector('[data-g-close]')?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => { cancelAnimationFrame(raf); raf = 0; keys.clear(); pointer.on = false; pointer.follow = false; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) keys.clear(); });

  return {
    open() {
      if (dialog.open) return;
      dialog.showModal();
      showMenu();
      last = performance.now();
      if (!raf) raf = requestAnimationFrame(frame);
    },
  };
}
