// The Forge Arcade on /kiln/build: five small waiting games behind the progress ring's percentage.
//   Slag Breaker  a spark drifts through the forge and breaks clinker into dust
//   Flue Runner   ride the rim of the chimney flue and stop the soot climbing up its lanes
//   Cinder Wyrm   a wyrm of live coals winds down through the slag; break it apart before it reaches you
//   Firebrick     bounce a hot rivet off the hammer and knock out the kiln's firebricks
//   Ingot Stack   drop sliding ingots onto the anvil; whatever hangs over the edge is sheared off
// Shared by all five: sound (M mutes it), pause (P, or leaving the tab), gamepads, score pop-ups.
// Nothing here runs until the percentage is clicked.

type Vec = { x: number; y: number };
type Dust = Vec & { vx: number; vy: number; life: number; max: number; hot: boolean; r: number };
type Pop = Vec & { text: string; life: number; max: number; big: boolean };
type Game = {
  id: string; name: string; blurb: string; help: string;
  lives?: number;                 // sparks per run (3 when left out); 1 hides the sparks in the header
  init(): void;                   // the attract screen behind the title
  begin(): void; respawn(): void; step(dt: number): void; draw(): void;
  press?(): void;                 // one press of Space, Enter, a tap, a click or the pad's A while playing
};

const W = 720;
const H = 460;
const TAU = Math.PI * 2;
const bestKey = (id: string) => `kiln-build-game-best-${id}`;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

// metal by temperature: cold iron, dull red, orange, yellow, white
const HEAT: [number, number, number, number][] = [[0, 52, 40, 36], [0.25, 110, 36, 18], [0.5, 201, 60, 0], [0.7, 255, 133, 64], [0.86, 249, 199, 79], [1, 255, 241, 196]];
function heatRgb(h: number, mul = 1) {
  h = clamp(h, 0, 1);
  let i = 1;
  while (i < HEAT.length - 1 && HEAT[i][0] < h) i++;
  const a = HEAT[i - 1], b = HEAT[i], f = (h - a[0]) / (b[0] - a[0] || 1);
  const ch = (j: number) => Math.round(clamp((a[j] + (b[j] - a[j]) * f) * mul, 0, 255));
  return `rgb(${ch(1)},${ch(2)},${ch(3)})`;
}

function rrect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const k = Math.max(0, Math.min(r, w / 2, h / 2));
  c.beginPath(); c.moveTo(x + k, y);
  c.arcTo(x + w, y, x + w, y + h, k); c.arcTo(x + w, y + h, x, y + h, k); c.arcTo(x, y + h, x, y, k); c.arcTo(x, y, x + w, y, k);
  c.closePath();
}

// A tiny synthesiser: every sound is made on the spot, no files. Muting is remembered.
function makeSound(live: () => boolean) {
  const KEY = 'kiln-build-game-mute';
  let ac: AudioContext | null = null, out: GainNode | null = null, noiseBuf: AudioBuffer | null = null;
  let muted = localStorage.getItem(KEY) === '1';
  const lastAt = new Map<string, number>();
  function ready(): AudioContext | null {
    if (muted) return null;
    if (!ac) {
      const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!C) return null;
      try { ac = new C(); } catch { return null; }
      out = ac.createGain(); out.gain.value = 0.2; out.connect(ac.destination);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (out) out.gain.value = 0.2;
    if (ac.state === 'suspended') void ac.resume().catch(() => {});
    // A blocked resume must not accumulate sounds to replay when audio is finally allowed.
    return ac.state === 'running' ? ac : null;
  }
  function tone(f0: number, f1: number, dur: number, type: OscillatorType, vol: number, delay = 0) {
    const a = ready(); if (!a || !out) return;
    const t0 = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t0);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + dur + 0.03);
  }
  function noise(dur: number, vol: number, freq: number, delay = 0) {
    const a = ready(); if (!a || !out || !noiseBuf) return;
    const t0 = a.currentTime + delay, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = noiseBuf; f.type = 'lowpass';
    f.frequency.setValueAtTime(freq, t0); f.frequency.exponentialRampToValueAtTime(Math.max(60, freq * 0.25), t0 + dur);
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(out); s.start(t0, Math.random() * 0.4); s.stop(t0 + dur + 0.03);
  }
  const fx = {
    shot: () => tone(1100, 520, 0.07, 'square', 0.1),
    crack: () => { noise(0.14, 0.35, 2400); tone(260, 120, 0.1, 'triangle', 0.25); },
    boom: () => { noise(0.5, 0.55, 900); tone(140, 45, 0.45, 'sawtooth', 0.2); },
    bounce: () => tone(430, 430, 0.05, 'triangle', 0.25),
    wall: () => tone(300, 300, 0.035, 'triangle', 0.1),
    brick: (n: number) => { const f = 520 * Math.pow(1.06, Math.min(n, 14)); tone(f, f * 1.5, 0.08, 'square', 0.1); },
    clank: () => { tone(900, 700, 0.06, 'square', 0.08); noise(0.05, 0.2, 5000); },
    power: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.08, 'triangle', 0.2, i * 0.06)),
    heat: () => [392, 523, 659].forEach((f, i) => tone(f, f, 0.1, 'square', 0.07, i * 0.08)),
    place: () => { tone(190, 90, 0.14, 'triangle', 0.4); noise(0.09, 0.25, 3200); },
    perfect: (n: number) => { const f = 660 * Math.pow(1.12, Math.min(n, 8)); tone(f, f, 0.09, 'sine', 0.25); tone(f * 1.5, f * 1.5, 0.12, 'sine', 0.2, 0.07); },
    hurt: () => { noise(0.6, 0.5, 700); tone(220, 55, 0.6, 'sawtooth', 0.18); },
    over: () => [392, 330, 262, 196].forEach((f, i) => tone(f, f * 0.98, 0.18, 'triangle', 0.22, i * 0.15)),
    best: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, 0.14, 'square', 0.09, i * 0.09)),
    tick: () => tone(1300, 1300, 0.03, 'triangle', 0.08),
  };
  type Fx = typeof fx;
  function run<K extends keyof Fx>(name: K, args: unknown[]) {
    if (muted) return;
    const now = performance.now();
    if (now - (lastAt.get(name) ?? -1e9) < 35) return; // a burst of the same sound plays once
    lastAt.set(name, now);
    (fx[name] as (...a: unknown[]) => void)(...args);
  }
  return {
    get muted() { return muted; },
    toggle() {
      muted = !muted; localStorage.setItem(KEY, muted ? '1' : '0');
      // Let scheduled notes finish silently instead of freezing them until the next unmute.
      if (out) out.gain.value = muted ? 0 : 0.2;
      if (!muted) ready();
      return muted;
    },
    /** a game sound: silent on the attract screen and while paused */
    play<K extends keyof Fx>(name: K, ...args: Parameters<Fx[K]>) { if (live()) run(name, args); },
    /** a sound of the arcade itself (menus, game over) */
    cue<K extends keyof Fx>(name: K, ...args: Parameters<Fx[K]>) { run(name, args); },
    wake() { ready(); },
    sleep() { if (out) out.gain.value = 0; },
  };
}

export function mountGame(dialog: HTMLDialogElement, readPercent: () => string) {
  const canvas = dialog.querySelector<HTMLCanvasElement>('canvas')!;
  const ctx = canvas.getContext('2d')!;
  const $ = (s: string) => dialog.querySelector<HTMLElement>(s)!;
  const el = {
    name: $('[data-g-name]'), score: $('[data-g-score]'), best: $('[data-g-best]'), lives: $('[data-g-lives]'), build: $('[data-g-build]'),
    msg: $('[data-g-msg]'), title: $('[data-g-title]'), sub: $('[data-g-sub]'), menu: $('[data-g-menu]'), help: $('[data-g-help]'), back: $('[data-g-back]'), stats: $('[data-g-stats]'),
    sound: $('[data-g-sound]'), pause: $('[data-g-pause]'),
  };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const old = localStorage.getItem('kiln-build-game-best');
  if (old && !localStorage.getItem(bestKey('slag'))) localStorage.setItem(bestKey('slag'), old);
  let display = 'system-ui, sans-serif';

  // ---- shared state -------------------------------------------------------------------------------------------------
  let mode: 'menu' | 'game' = 'menu';
  let state: 'ready' | 'play' | 'over' = 'ready';
  let game: Game | null = null;
  let score = 0, lives = 3, heat = 0, best = 0;
  let dead = 0;        // > 0 while the player is out after a hit
  let paused = false, freeze = 0, overAt = 0;
  let shake = 0, hurt = 0, glare = 0, t = 0, raf = 0, last = 0, flashUntil = 0, buildWas = '';
  let dust: Dust[] = [];
  let pops: Pop[] = [];
  const keys = new Set<string>();
  let pad = new Set<string>();
  const pointer = { on: false, follow: false, x: W / 2, y: H / 2 };
  const sound = makeSound(() => state === 'play' && !paused);

  const rnd = (a: number, b: number) => a + Math.random() * (b - a);
  const held = (...k: string[]) => k.some((x) => keys.has(x) || pad.has(x));
  const maxLives = () => game?.lives ?? 3;

  function flash(title: string, sub: string, ms: number) {
    el.title.textContent = title; el.sub.textContent = sub; el.msg.dataset.show = 'true';
    flashUntil = ms ? performance.now() + ms : 0;
  }
  function unflash() { el.msg.dataset.show = 'false'; flashUntil = 0; }
  function hud() {
    el.score.textContent = String(score);
    el.best.textContent = String(Math.max(best, score));
    el.lives.textContent = '';
    el.lives.hidden = maxLives() <= 1;
    for (let i = 0; i < maxLives(); i++) { const s = document.createElement('i'); if (i >= lives) s.dataset.off = 'true'; el.lives.append(s); }
  }
  /** points for the player; with a place, they rise from it */
  function add(points: number, x?: number, y?: number, label?: string) {
    if (state !== 'play') return;
    score += points; hud();
    if (x !== undefined && y !== undefined) pop(x, y, label ?? `+${points}`, points >= 50);
  }
  function pop(x: number, y: number, text: string, big = false) {
    pops.push({ x, y, text, life: 1, max: 1, big });
    if (pops.length > 40) pops.shift();
  }
  function puff(x: number, y: number, n: number, hot: boolean, power = 1) {
    const count = calm ? Math.ceil(n / 3) : n;
    for (let i = 0; i < count; i++) {
      const a = rnd(0, TAU), s = rnd(20, 150) * power, life = rnd(0.35, 0.9);
      dust.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life, max: life, hot, r: rnd(0.8, 2.4) });
    }
  }
  function hit(x: number, y: number) {
    if (state !== 'play' || dead > 0) return;
    lives -= 1; dead = 1.3; shake = 1; hurt = 1; freeze = 0.12;
    puff(x, y, 34, true, 1.3); sound.play('hurt'); hud();
  }
  function nextHeat() {
    heat += 1;
    if (state !== 'play') return;
    flash(`Heat ${heat}`, '', 900); glare = 0.5; sound.play('heat');
  }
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
  /** a spark with a short hot tail from (fx, fy) */
  function streak(fx: number, fy: number, x: number, y: number, r = 2.6) {
    if (!calm) {
      const g = ctx.createLinearGradient(fx, fy, x, y);
      g.addColorStop(0, 'rgba(255,133,64,0)'); g.addColorStop(1, 'rgba(255,200,110,0.75)');
      ctx.strokeStyle = g; ctx.lineWidth = r * 1.3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(x, y); ctx.stroke();
    }
    bolt(x, y, r);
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
      sound.play('shot');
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
            add([0, 50, 25, 10][r.size], r.x, r.y);
            puff(r.x, r.y, 10 + r.size * 6, true); puff(r.x, r.y, 6, false, 0.6);
            shake = Math.min(1, shake + 0.25);
            sound.play(r.size === 3 ? 'boom' : 'crack');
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
        for (const s of shots) streak(s.x - s.vx * 0.035, s.y - s.vy * 0.035, s.x, s.y);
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
          if ((held(' ') || pointer.on) && cool <= 0 && shots.length < 5) { cool = 0.14; shots.push({ lane, d: 0.96 }); sound.play('shot'); }
        }
        for (const s of shots) s.d -= 2.3 * dt;
        shots = shots.filter((s) => s.d > 0);
        if (toSpawn > 0 && dead <= 0) { spawnIn -= dt; if (spawnIn <= 0) { spawn(); toSpawn -= 1; spawnIn = Math.max(0.28, 1.1 - heat * 0.08) * rnd(0.6, 1.3); } }
        for (const e of soot) {
          e.d += e.speed * dt;
          if (e.hopper) { e.hop -= dt; if (e.hop <= 0) { e.lane = (e.lane + (Math.random() < 0.5 ? 1 : N - 1)) % N; e.hop = rnd(0.7, 1.5); } }
          for (const s of shots) if (s.d > 0 && s.lane === e.lane && Math.abs(s.d - e.d) < 0.07) {
            s.d = 0; const p = mid(e.lane, e.d);
            puff(p.x, p.y, 12, true, 0.3 + e.d * 0.7); add(e.hopper ? 40 : 20, p.x, p.y); sound.play('crack');
            e.d = -9; shake = Math.min(1, shake + 0.12); break;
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
          const g = ctx.createLinearGradient(CX, CY, (a1.x + b1.x) / 2, (a1.y + b1.y) / 2);
          g.addColorStop(0, 'rgba(249,199,79,0)'); g.addColorStop(1, 'rgba(249,199,79,0.16)');
          ctx.beginPath(); ctx.moveTo(a0.x, a0.y); ctx.lineTo(a1.x, a1.y); ctx.lineTo(b1.x, b1.y); ctx.lineTo(b0.x, b0.y); ctx.closePath();
          ctx.fillStyle = g; ctx.fill();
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
        for (const s of shots) { const a = mid(s.lane, Math.min(1, s.d + 0.08)), p = mid(s.lane, s.d); streak(a.x, a.y, p.x, p.y, 1.2 + 2 * s.d); }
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
        const fromX = me.x, fromY = me.y;
        const kx = (held('ArrowRight', 'd') ? 1 : 0) - (held('ArrowLeft', 'a') ? 1 : 0), ky = (held('ArrowDown', 's') ? 1 : 0) - (held('ArrowUp', 'w') ? 1 : 0);
        if (kx || ky) { pointer.follow = false; me.x += kx * 440 * dt; me.y += ky * 340 * dt; }
        else if (pointer.follow || pointer.on) {
          // the spark keeps up with the pointer; collisions below check its whole path
          const dx = pointer.x - me.x, dy = pointer.y - me.y, d = Math.hypot(dx, dy), m = Math.min(d, 2600 * dt);
          if (d > 0.5) { me.x += (dx / d) * m; me.y += (dy / d) * m; }
        }
        me.x = Math.max(12, Math.min(W - 12, me.x)); me.y = Math.max(ZONE * CH + 10, Math.min(H - 12, me.y));
        // a steady stream: fast sparks, several in the air, so holding fire never stalls while they cross the field
        if ((held(' ') || pointer.on) && cool <= 0 && shots.length < 4) { cool = 0.075; shots.push({ x: me.x, y: me.y - 14 }); sound.play('shot'); }
        const f = acc / stepTime();
        const strike = (s: Shot): boolean => {
          const k = key(Math.floor(s.x / CW), Math.floor(s.y / CH));
          if (s.y >= 0 && nubs.has(k)) {
            const hp = nubs.get(k)! - 1;
            if (hp <= 0) { nubs.delete(k); add(1); puff(cx(k % COLS), cy(Math.floor(k / COLS)), 6, false, 0.5); sound.play('wall'); } else nubs.set(k, hp);
            return true;
          }
          for (const g of segs) {
            const p = at(g, f);
            if (g.v !== 0 && Math.abs(p.x - s.x) < 12 && Math.abs(p.y - s.y) < 12) {
              const head = isHead(g);
              if (head) add(50, p.x, p.y); else add(10);
              puff(p.x, p.y, 14, true, 0.8); shake = Math.min(1, shake + 0.15); sound.play(head ? 'boom' : 'crack');
              if (g.r < ROWS - 1 && !nubs.has(key(g.c, g.r))) nubs.set(key(g.c, g.r), 3);
              g.v = 0; return true;
            }
          }
          return false;
        };
        for (const s of shots) {
          // travel in short hops so a fast spark never jumps over a cell
          let left = 1150 * dt;
          while (left > 0 && s.y > -10) {
            const hop = Math.min(8, left);
            left -= hop; s.y -= hop;
            if (strike(s)) { s.y = -99; break; }
          }
        }
        shots = shots.filter((s) => s.y > -10);
        segs = segs.filter((g) => g.v !== 0);
        if (safe <= 0) {
          const dx = me.x - fromX, dy = me.y - fromY, travel2 = dx * dx + dy * dy;
          for (const g of segs) {
            const p = at(g, f), along = clamp(((p.x - fromX) * dx + (p.y - fromY) * dy) / (travel2 || 1), 0, 1);
            if (Math.hypot(p.x - fromX - dx * along, p.y - fromY - dy * along) < 15) { hit(me.x, me.y); break; }
          }
        }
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
          // a soft halo drawn as plain circles: canvas shadows on every segment cost too much on slower machines
          ctx.fillStyle = `rgba(255,106,26,${0.16 * pulse})`; ctx.beginPath(); ctx.arc(p.x, p.y, r * 1.7, 0, TAU); ctx.fill();
          ctx.fillStyle = body; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill();
          if (head) { ctx.fillStyle = '#2a0d00'; ctx.beginPath(); ctx.arc(p.x + g.dir * 4 - 3, p.y - 2, 1.9, 0, TAU); ctx.arc(p.x + g.dir * 4 + 3, p.y - 2, 1.9, 0, TAU); ctx.fill(); }
        }
        for (const s of shots) streak(s.x, s.y + 30, s.x, s.y);
        if (state === 'play' && dead <= 0 && (safe <= 0 || blink())) flame(me.x, me.y, -Math.PI / 2, 0.95);
      },
    };
  }

  // ---- Firebrick ----------------------------------------------------------------------------------------------------
  function firebrick(): Game {
    const COLS = 12, ROWS = 7, BW = 54, BH = 20, GAP = 4, LEFT = (W - (COLS * BW + (COLS - 1) * GAP)) / 2, TOP = 54;
    const PY = H - 34, PH = 12, R = 6, NARROW = 100, WIDE = 156;
    type Brick = { x: number; y: number; hp: number; max: number; iron: boolean; flash: number; born: number };
    type Ball = Vec & { vx: number; vy: number; gone: boolean; trail: Vec[] };
    type Kind = 'wide' | 'multi' | 'slow' | 'fire' | 'life';
    type Drop = Vec & { kind: Kind };
    const KINDS: Record<Kind, { label: string; name: string; weight: number; color: string }> = {
      wide: { label: 'W', name: 'Wide hammer', weight: 3, color: '#f9c74f' },
      multi: { label: '×3', name: 'Three rivets', weight: 3, color: '#ffa56b' },
      slow: { label: 'S', name: 'Quenched', weight: 2, color: '#8ecae6' },
      fire: { label: 'F', name: 'White hot', weight: 2, color: '#fff1c4' },
      life: { label: '♥', name: 'Spare spark', weight: 1, color: '#ff7a6b' },
    };
    // 0 empty, 1 firebrick, 2 glazed brick (two hits), 9 iron plate (never breaks)
    const LAYOUTS: ((c: number, r: number) => number)[] = [
      (c, r) => (r < 5 ? (r === 0 ? 2 : 1) : 0),                                                     // a plain wall with a glazed top
      (c, r) => (Math.abs(c - 5.5) < r + 1 ? (r === 6 ? 2 : 1) : 0),                                   // the kiln's mouth
      (c, r) => (r < 6 ? ((c + r) % 2 === 0 ? 1 : r < 2 ? 2 : 0) : 0),                                 // checks
      (c, r) => (r < 2 ? 2 : c < 2 || c > 9 ? 1 : r === 4 && c > 3 && c < 8 ? 9 : (r === 3 || r === 5) && c > 2 && c < 9 ? 1 : 0), // the arch
      (c, r) => { const d = Math.abs(c - 5.5) / 6 + Math.abs(r - 3) / 3.6; return d < 0.55 ? 2 : d < 1 ? 1 : 0; },  // a diamond
    ];
    let bricks: Brick[] = [], balls: Ball[] = [], drops: Drop[] = [];
    const ham = { x: W / 2, w: NARROW, wide: 0, slow: 0, fire: 0 };
    let stuck = true, chain = 0, rush = 0;

    const layout = () => {
      const level = Math.max(1, heat), cycle = Math.floor((level - 1) / LAYOUTS.length), f = LAYOUTS[(level - 1) % LAYOUTS.length];
      bricks = [];
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        let v = f(c, r);
        if (!v) continue;
        if (v === 1 && Math.random() < cycle * 0.22) v = 2;
        if (v !== 9 && cycle > 0 && r >= 3 && Math.random() < 0.04 * cycle) v = 9;
        bricks.push({ x: LEFT + c * (BW + GAP), y: TOP + r * (BH + GAP), hp: v === 9 ? 1 : v, max: v === 9 ? 1 : v, iron: v === 9, flash: 0, born: calm ? 0 : 0.25 + r * 0.05 + c * 0.012 });
      }
    };
    const target = () => (Math.min(600, 330 + heat * 20) + rush) * (ham.slow > 0 ? 0.66 : 1);
    const newBall = (): Ball => ({ x: ham.x, y: PY - PH / 2 - R, vx: 0, vy: 0, gone: false, trail: [] });
    const reset = () => { balls = [newBall()]; drops = []; stuck = true; chain = 0; rush = 0; ham.wide = 0; ham.slow = 0; ham.fire = 0; };
    const launch = () => {
      if (!stuck) return;
      stuck = false;
      const a = -Math.PI / 2 + rnd(-0.4, 0.4), s = target();
      for (const b of balls) { b.vx = Math.cos(a) * s; b.vy = Math.sin(a) * s; }
      sound.play('bounce');
    };
    const roll = (): Kind => {
      const all = Object.entries(KINDS) as [Kind, (typeof KINDS)[Kind]][];
      let x = rnd(0, all.reduce((s, [, k]) => s + k.weight, 0));
      for (const [kind, k] of all) { x -= k.weight; if (x <= 0) return kind; }
      return 'wide';
    };
    const power = (d: Drop) => {
      const k = KINDS[d.kind];
      if (d.kind === 'wide') ham.wide = 14;
      else if (d.kind === 'slow') ham.slow = 10;
      else if (d.kind === 'fire') ham.fire = 7;
      else if (d.kind === 'life') { lives = Math.min(maxLives(), lives + 1); hud(); }
      else if (d.kind === 'multi') {
        launch();
        const extra: Ball[] = [];
        for (const b of balls.slice(0, 3)) for (const da of [-0.45, 0.45]) {
          const s = Math.hypot(b.vx, b.vy) || target(), a = Math.atan2(b.vy, b.vx) + da;
          extra.push({ x: b.x, y: b.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, gone: false, trail: [] });
        }
        balls.push(...extra.slice(0, Math.max(0, 8 - balls.length)));
      }
      add(25, d.x, d.y - 10, k.name);
      sound.play('power'); glare = Math.max(glare, 0.2);
    };
    /** a rivet hit a brick; true when it should bounce off */
    const strike = (k: Brick, b: Ball): boolean => {
      const cx = k.x + BW / 2, cy = k.y + BH / 2;
      k.flash = 1;
      if (k.iron) { sound.play('clank'); puff(b.x, b.y, 4, false, 0.4); return true; }
      k.hp -= ham.fire > 0 ? k.hp : 1;
      if (k.hp > 0) { sound.play('crack'); puff(cx, cy, 6, true, 0.4); return true; }
      chain += 1; rush = Math.min(110, rush + 2.5);
      const m = Math.min(8, chain), pts = 10 * k.max * m;
      add(pts, cx, cy, m > 1 ? `+${pts} ×${m}` : `+${pts}`);
      puff(cx, cy, 14, true, 0.7); puff(cx, cy, 6, false, 0.5); shake = Math.min(1, shake + 0.08);
      sound.play('brick', chain);
      if (state === 'play' && Math.random() < 0.13) {
        let kind = roll();
        if (kind === 'life' && lives >= maxLives()) kind = 'wide';
        drops.push({ x: cx, y: cy, kind });
      }
      return ham.fire <= 0;
    };
    const touching = (b: Ball): Brick | null => {
      for (const k of bricks) {
        if (k.hp <= 0) continue;
        const nx = clamp(b.x, k.x, k.x + BW), ny = clamp(b.y, k.y, k.y + BH);
        if ((b.x - nx) ** 2 + (b.y - ny) ** 2 < R * R) return k;
      }
      return null;
    };
    const move = (b: Ball, dt: number) => {
      const n = Math.max(1, Math.ceil((Math.hypot(b.vx, b.vy) * dt) / 4)), h = dt / n;
      for (let i = 0; i < n && !b.gone; i++) {
        // one axis at a time: a rivet that runs into a brick steps back and turns on that axis
        b.x += b.vx * h;
        let k = touching(b);
        if (k && strike(k, b)) { b.x -= b.vx * h; b.vx = -b.vx; }
        if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx); sound.play('wall'); }
        else if (b.x > W - R) { b.x = W - R; b.vx = -Math.abs(b.vx); sound.play('wall'); }
        b.y += b.vy * h;
        k = touching(b);
        if (k && strike(k, b)) { b.y -= b.vy * h; b.vy = -b.vy; }
        if (b.y < R) { b.y = R; b.vy = Math.abs(b.vy); sound.play('wall'); }
        if (b.vy > 0 && b.y + R >= PY - PH / 2 && b.y - R <= PY + PH / 2 && Math.abs(b.x - ham.x) <= ham.w / 2 + R) {
          // where it lands on the hammer sets the angle: the middle sends it straight up, the ends up to 60 degrees out
          const off = clamp((b.x - ham.x) / (ham.w / 2), -1, 1), a = -Math.PI / 2 + off * 1.05, s = Math.hypot(b.vx, b.vy);
          b.vx = Math.cos(a) * s; b.vy = Math.sin(a) * s; b.y = PY - PH / 2 - R; chain = 0;
          sound.play('bounce'); puff(b.x, b.y + R, 5, true, 0.35);
        }
        if (b.y - R > H) b.gone = true;
      }
    };
    const drawBrick = (k: Brick) => {
      const a = clamp(1 - k.born / 0.25, 0, 1);
      if (a <= 0) return;
      const y = k.y - (1 - a) * 26;
      ctx.globalAlpha = a;
      const g = ctx.createLinearGradient(0, y, 0, y + BH);
      if (k.iron) { g.addColorStop(0, '#5a6068'); g.addColorStop(1, '#25282c'); }
      else if (k.max === 2 && k.hp === 2) { g.addColorStop(0, '#ffd88a'); g.addColorStop(0.5, '#f29a3a'); g.addColorStop(1, '#b4501c'); }
      else if (k.max === 2) { g.addColorStop(0, '#d8692e'); g.addColorStop(1, '#7a2a14'); }
      else { g.addColorStop(0, '#c0512f'); g.addColorStop(1, '#6e2615'); }
      rrect(ctx, k.x, y, BW, BH, 3); ctx.fillStyle = g; ctx.fill();
      ctx.lineWidth = 1; ctx.strokeStyle = k.iron ? '#7d848e' : 'rgba(255,170,110,0.35)'; ctx.stroke();
      if (k.iron) {
        ctx.fillStyle = '#a7aeb7';
        for (const rx of [k.x + 7, k.x + BW - 7]) { ctx.beginPath(); ctx.arc(rx, y + BH / 2, 1.8, 0, TAU); ctx.fill(); }
      } else {
        ctx.fillStyle = k.max === 2 && k.hp === 2 ? 'rgba(255,255,255,0.45)' : 'rgba(255,210,170,0.18)';
        ctx.fillRect(k.x + 4, y + 2.5, BW - 8, 2);
        ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.moveTo(k.x + BW / 2, y + BH * 0.45); ctx.lineTo(k.x + BW / 2, y + BH - 3); ctx.stroke();
        if (k.max === 2 && k.hp === 1) {
          ctx.strokeStyle = 'rgba(255,225,170,0.7)'; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(k.x + 12, y + 3); ctx.lineTo(k.x + 20, y + 10); ctx.lineTo(k.x + 16, y + 17); ctx.moveTo(k.x + 20, y + 10); ctx.lineTo(k.x + 31, y + 8); ctx.stroke();
        }
      }
      if (k.flash > 0) { rrect(ctx, k.x, y, BW, BH, 3); ctx.fillStyle = `rgba(255,240,210,${k.flash * 0.7})`; ctx.fill(); }
      ctx.globalAlpha = 1;
    };
    return {
      id: 'brick', name: 'Firebrick', blurb: 'Bounce a hot rivet off the hammer and knock out the kiln’s firebricks.',
      help: '<kbd>&larr;</kbd><kbd>&rarr;</kbd> or the mouse move the hammer &middot; <kbd>Space</kbd> or a tap launches &middot; catch what falls: <b>W</b> wide, <b>×3</b> rivets, <b>S</b> slow, <b>F</b> white hot, <b>♥</b> a spark',
      init() { heat = 0; layout(); reset(); ham.x = W / 2; },
      begin() { nextHeat(); layout(); reset(); ham.x = W / 2; },
      respawn() { reset(); },
      press() { if (dead <= 0) launch(); },
      step(dt) {
        const playing = state === 'play';
        for (const k of bricks) { k.flash = Math.max(0, k.flash - dt * 4); k.born = Math.max(0, k.born - dt); }
        ham.wide = Math.max(0, ham.wide - dt); ham.slow = Math.max(0, ham.slow - dt); ham.fire = Math.max(0, ham.fire - dt);
        if (playing) {
          if (dead <= 0) {
            const kx = (held('ArrowRight', 'd') ? 1 : 0) - (held('ArrowLeft', 'a') ? 1 : 0);
            if (kx) { pointer.follow = false; ham.x += kx * 620 * dt; }
            else if (pointer.follow || pointer.on) ham.x += (pointer.x - ham.x) * Math.min(1, dt * 18);
          }
        } else {
          // the attract screen plays itself, a little off-centre so the rivet goes somewhere new
          const b = balls.reduce<Ball | null>((m, x) => (!m || x.y > m.y ? x : m), null);
          if (b) ham.x += (b.x + Math.sin(t * 1.3) * ham.w * 0.3 - ham.x) * Math.min(1, dt * 7);
        }
        ham.w += ((ham.wide > 0 ? WIDE : NARROW) - ham.w) * Math.min(1, dt * 8);
        ham.x = clamp(ham.x, ham.w / 2, W - ham.w / 2);
        if (stuck) {
          for (const b of balls) { b.x = ham.x; b.y = PY - PH / 2 - R; b.trail = []; }
          if (!playing) launch();
        } else {
          const want = target();
          for (const b of balls) {
            let s = Math.hypot(b.vx, b.vy) || want;
            const k = (s + (want - s) * Math.min(1, dt * 3)) / s;
            b.vx *= k; b.vy *= k; s *= k;
            if (Math.abs(b.vy) < s * 0.3) { b.vy = (b.vy < 0 ? -1 : 1) * s * 0.3; b.vx = (b.vx < 0 ? -1 : 1) * Math.sqrt(Math.max(0, s * s - b.vy * b.vy)); }
            move(b, dt);
            b.trail.push({ x: b.x, y: b.y });
            if (b.trail.length > 8) b.trail.shift();
          }
        }
        balls = balls.filter((b) => !b.gone);
        for (const d of drops) {
          d.y += 150 * dt;
          if (d.y > PY - PH / 2 - 8 && d.y < PY + PH / 2 + 8 && Math.abs(d.x - ham.x) < ham.w / 2 + 14) { power(d); d.y = H + 99; }
        }
        drops = drops.filter((d) => d.y < H + 20);
        if (!balls.length) { if (playing) hit(ham.x, PY); else reset(); }
        if (!bricks.some((k) => k.hp > 0 && !k.iron)) {
          if (playing && dead <= 0) { add(100 * heat, W / 2, H * 0.55, `Kiln cleared! +${100 * heat}`); nextHeat(); layout(); reset(); }
          else if (!playing) layout();
        }
      },
      draw() {
        for (const k of bricks) if (k.hp > 0) drawBrick(k);
        for (const d of drops) {
          const k = KINDS[d.kind];
          ctx.shadowColor = k.color; ctx.shadowBlur = 12;
          rrect(ctx, d.x - 16, d.y - 8, 32, 16, 8); ctx.fillStyle = k.color; ctx.fill(); ctx.shadowBlur = 0;
          ctx.fillStyle = '#2a120a'; ctx.font = `700 11px ${display}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(k.label, d.x, d.y + 0.5);
        }
        // the hammer
        const x0 = ham.x - ham.w / 2, y0 = PY - PH / 2, hot = ham.fire > 0;
        ctx.shadowColor = hot ? '#fff1c4' : '#ff6a1a'; ctx.shadowBlur = hot ? 22 : 14;
        const g = ctx.createLinearGradient(0, y0, 0, y0 + PH);
        g.addColorStop(0, hot ? '#fff1c4' : '#ffb070'); g.addColorStop(0.3, '#6a4632'); g.addColorStop(1, '#231c1a');
        rrect(ctx, x0, y0, ham.w, PH, 4); ctx.fillStyle = g; ctx.fill(); ctx.shadowBlur = 0;
        ctx.fillStyle = ham.slow > 0 ? '#8ecae6' : '#ffd9a0'; ctx.fillRect(x0 + 5, y0 + 1, ham.w - 10, 1.6);
        ctx.fillStyle = '#16110f'; ctx.fillRect(x0 + 6, y0 + PH - 4, 4, 3); ctx.fillRect(x0 + ham.w - 10, y0 + PH - 4, 4, 3);
        // the rivets
        for (const b of balls) {
          if (!calm) b.trail.forEach((p, i) => { const a = (i + 1) / b.trail.length; ctx.fillStyle = hot ? `rgba(255,241,196,${a * 0.35})` : `rgba(255,150,70,${a * 0.3})`; ctx.beginPath(); ctx.arc(p.x, p.y, R * (0.4 + a * 0.5), 0, TAU); ctx.fill(); });
          ctx.shadowColor = hot ? '#ffffff' : '#f9c74f'; ctx.shadowBlur = hot ? 22 : 14;
          const rg = ctx.createRadialGradient(b.x - 2, b.y - 2, 0.5, b.x, b.y, R);
          rg.addColorStop(0, '#ffffff'); rg.addColorStop(0.5, hot ? '#fff1c4' : '#ffe9a8'); rg.addColorStop(1, hot ? '#f9c74f' : '#ff8540');
          ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(b.x, b.y, R, 0, TAU); ctx.fill(); ctx.shadowBlur = 0;
        }
        if (state === 'play' && stuck && dead <= 0) {
          ctx.globalAlpha = 0.55 + 0.35 * Math.sin(t * 4);
          ctx.fillStyle = '#ffe9a8'; ctx.font = `500 14px ${display}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
          ctx.fillText('Space or a tap to launch', W / 2, PY - 44);
          ctx.globalAlpha = 1;
        }
        // what is still running, with the time it has left
        let y = H - 10;
        for (const [left, kind, max] of [[ham.wide, 'wide', 14], [ham.slow, 'slow', 10], [ham.fire, 'fire', 7]] as [number, Kind, number][]) {
          if (left <= 0) continue;
          const k = KINDS[kind];
          ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(10, y - 4, 60, 4);
          ctx.fillStyle = k.color; ctx.fillRect(10, y - 4, 60 * (left / max), 4);
          ctx.font = `600 10px ${display}`; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillText(k.name, 76, y);
          y -= 14;
        }
      },
    };
  }

  // ---- Ingot Stack --------------------------------------------------------------------------------------------------
  function stack(): Game {
    const LH = 22, BASE = 210, FLOOR = H - 90, SNAP = 5, MARGIN = 36, EVERY = 8;
    type Ingot = { x: number; w: number; heat: number; land: number };       // row i sits on row i - 1; row 0 is the stock on the anvil
    type Chip = Vec & { w: number; vx: number; vy: number; rot: number; spin: number; heat: number };
    let rows: Ingot[] = [], chips: Chip[] = [], cur: (Ingot & { dir: number }) | null = null;
    let cam = 0, streak = 0, aim = 0, wait = 0;
    const topY = (i: number) => FLOOR - (i + 1) * LH;                       // the world y of row i's top
    const speed = () => Math.min(560, 170 + rows.length * 7 + heat * 12);
    const next = () => {
      const prev = rows[rows.length - 1], dir = rows.length % 2 ? 1 : -1;
      cur = { x: dir > 0 ? MARGIN : W - MARGIN - prev.w, w: prev.w, heat: 1, land: 0, dir };
      aim = (Math.random() < 0.5 ? -1 : 1) * (Math.random() < 0.85 ? rnd(0, 5) : rnd(12, 60)); // the attract screen's skill
    };
    const fresh = () => { cam = 0; rows = [{ x: W / 2 - BASE / 2, w: BASE, heat: 0.3, land: 0 }]; chips = []; streak = 0; wait = 0; next(); };
    const drop = () => {
      if (!cur) return;
      const prev = rows[rows.length - 1], i = rows.length, sy = topY(i) + cam, off = cur.x - prev.x;
      if (Math.abs(off) <= SNAP) {
        cur.x = prev.x; streak += 1;
        if (streak >= 3 && cur.w < BASE) { const g = Math.min(BASE - cur.w, 14); cur.w += g; cur.x = clamp(cur.x - g / 2, MARGIN, W - MARGIN - cur.w); pop(cur.x + cur.w / 2, sy - 26, 'Wider!'); }
        add(10 + 5 * Math.min(streak, 6), cur.x + cur.w / 2, sy - 6, streak > 1 ? `Perfect ×${streak}` : 'Perfect!');
        sound.play('perfect', streak); glare = Math.max(glare, 0.22);
        puff(cur.x, sy + LH, 6, true, 0.5); puff(cur.x + cur.w, sy + LH, 6, true, 0.5);
      } else {
        streak = 0;
        const left = Math.max(cur.x, prev.x), right = Math.min(cur.x + cur.w, prev.x + prev.w);
        if (right - left <= 0) {
          // missed the stack: the whole ingot falls
          chips.push({ x: cur.x, y: topY(i), w: cur.w, vx: off > 0 ? 70 : -70, vy: 0, rot: 0, spin: off > 0 ? 1.6 : -1.6, heat: 1 });
          const cx = cur.x + cur.w / 2;
          cur = null;
          if (state === 'play') hit(cx, sy + LH / 2); else wait = 1.3;
          return;
        }
        const cutX = off > 0 ? right : cur.x, cutW = off > 0 ? cur.x + cur.w - right : left - cur.x;
        chips.push({ x: cutX, y: topY(i), w: cutW, vx: (off > 0 ? 1 : -1) * rnd(40, 90), vy: -rnd(30, 80), rot: 0, spin: (off > 0 ? 1 : -1) * rnd(1, 3), heat: 1 });
        cur.x = left; cur.w = right - left;
        add(10, cur.x + cur.w / 2, sy - 6);
        sound.play('place');
        puff(off > 0 ? right : left, sy + LH / 2, 12, true, 0.5);
      }
      rows.push({ x: cur.x, w: cur.w, heat: 1, land: 1 });
      shake = Math.min(1, shake + 0.1);
      if (state === 'play' && (rows.length - 1) % EVERY === 0) nextHeat();
      if (state !== 'play' && rows.length > 15) { cur = null; wait = 1.5; return; }
      next();
    };
    const ingot = (x: number, y: number, w: number, h: number, hot: number, land: number) => {
      const sq = land * 3, top = y + sq, hh = h - sq;
      ctx.save();
      if (hot > 0.45 && !calm) { ctx.shadowColor = '#ff6a1a'; ctx.shadowBlur = 20 * hot; }
      const g = ctx.createLinearGradient(0, top, 0, top + hh);
      g.addColorStop(0, heatRgb(hot + 0.08, 1.15)); g.addColorStop(1, heatRgb(hot - 0.1, 0.7));
      const inset = Math.min(3, w / 4);
      ctx.beginPath(); ctx.moveTo(x + inset, top); ctx.lineTo(x + w - inset, top); ctx.lineTo(x + w, top + hh); ctx.lineTo(x, top + hh); ctx.closePath();
      ctx.fillStyle = g; ctx.fill(); ctx.shadowBlur = 0;
      ctx.fillStyle = `rgba(255,255,255,${0.12 + hot * 0.3})`; ctx.fillRect(x + inset + 1, top + 1.5, Math.max(0, w - inset * 2 - 2), 1.5);
      ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.restore();
    };
    const anvil = (ay: number) => {
      const cx = W / 2;
      const g = ctx.createLinearGradient(0, ay, 0, ay + 86);
      g.addColorStop(0, '#4a403b'); g.addColorStop(0.25, '#2b2421'); g.addColorStop(1, '#141110');
      ctx.beginPath();
      ctx.moveTo(cx - 140, ay);
      ctx.lineTo(cx + 130, ay); ctx.lineTo(cx + 130, ay + 16); ctx.lineTo(cx + 96, ay + 22);
      ctx.quadraticCurveTo(cx + 62, ay + 30, cx + 60, ay + 52);
      ctx.lineTo(cx + 104, ay + 66); ctx.lineTo(cx + 104, ay + 86); ctx.lineTo(cx - 104, ay + 86); ctx.lineTo(cx - 104, ay + 66); ctx.lineTo(cx - 60, ay + 52);
      ctx.quadraticCurveTo(cx - 62, ay + 30, cx - 96, ay + 22);
      ctx.quadraticCurveTo(cx - 170, ay + 20, cx - 214, ay + 4);
      ctx.quadraticCurveTo(cx - 180, ay, cx - 140, ay);
      ctx.closePath();
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = 'rgba(255,133,64,0.45)'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = 'rgba(255,200,150,0.25)'; ctx.fillRect(cx - 138, ay + 1, 266, 1.5);
    };
    return {
      id: 'stack', name: 'Ingot Stack', blurb: 'Drop the sliding ingots onto the anvil. Whatever hangs over gets sheared off.',
      help: '<kbd>Space</kbd>, a click or a tap drops the ingot &middot; land it square for a Perfect; three in a row and it grows back',
      lives: 1,
      init() { cam = 0; fresh(); },
      begin() { cam = 0; fresh(); nextHeat(); },
      respawn() { fresh(); },
      press() { if (dead <= 0) drop(); },
      step(dt) {
        for (const r of rows) { r.heat = Math.max(0, r.heat - dt * 0.07); r.land = Math.max(0, r.land - dt * 5); }
        for (const c of chips) { c.vy += 900 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.spin * dt; c.heat = Math.max(0, c.heat - dt * 0.5); }
        chips = chips.filter((c) => c.y + cam < H + 80);
        cam += (Math.max(0, 190 - topY(rows.length)) - cam) * Math.min(1, dt * 4);
        if (wait > 0) { wait -= dt; if (wait <= 0) fresh(); return; }
        if (!cur || dead > 0) return;
        const was = cur.x;
        cur.x += cur.dir * speed() * dt;
        const hi = W - MARGIN - cur.w;
        if (cur.x < MARGIN) { cur.x = MARGIN; cur.dir = 1; } else if (cur.x > hi) { cur.x = hi; cur.dir = -1; }
        if (state !== 'play') {
          const want = rows[rows.length - 1].x + aim;
          if ((was - want) * (cur.x - want) <= 0) { cur.x = want; drop(); }
        }
      },
      draw() {
        const ay = FLOOR + cam;
        if (ay < H + 10) anvil(ay);
        for (let i = EVERY; i < rows.length + EVERY; i += EVERY) {
          const y = topY(i) + cam + LH;
          if (y < 0 || y > H) continue;
          ctx.strokeStyle = 'rgba(255,133,64,0.14)'; ctx.setLineDash([4, 6]); ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(12, y); ctx.lineTo(W - 12, y); ctx.stroke(); ctx.setLineDash([]);
          ctx.fillStyle = 'rgba(255,170,110,0.45)'; ctx.font = `500 11px ${display}`; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
          ctx.fillText(String(i), W - 14, y - 3);
        }
        rows.forEach((r, i) => { const y = topY(i) + cam; if (y < H && y > -LH) ingot(r.x, y, r.w, LH, r.heat, r.land); });
        for (const c of chips) {
          ctx.save(); ctx.translate(c.x + c.w / 2, c.y + cam + LH / 2); ctx.rotate(c.rot);
          ingot(-c.w / 2, -LH / 2, c.w, LH, c.heat, 0);
          ctx.restore();
        }
        if (cur && dead <= 0) {
          const prev = rows[rows.length - 1], y = topY(rows.length) + cam;
          ctx.strokeStyle = 'rgba(249,199,79,0.16)'; ctx.setLineDash([2, 5]); ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(prev.x, y + LH); ctx.lineTo(prev.x, y - 30); ctx.moveTo(prev.x + prev.w, y + LH); ctx.lineTo(prev.x + prev.w, y - 30); ctx.stroke(); ctx.setLineDash([]);
          ingot(cur.x, y, cur.w, LH, 1, 0);
        }
      },
    };
  }

  const games: Game[] = [slag(), flue(), wyrm(), firebrick(), stack()];

  // ---- shell: loop, menu, input -------------------------------------------------------------------------------------
  function gameOver() {
    state = 'over'; overAt = performance.now();
    const record = score > best && score > 0;
    if (record && game) { best = score; localStorage.setItem(bestKey(game.id), String(best)); }
    hud(); bests();
    sound.cue(record ? 'best' : 'over');
    flash(record ? 'New best!' : 'Cooled off', `${score} points${record || !best ? '' : `, best ${best}`}. Space, Enter or a tap to go again`, 0);
  }
  function step(dt: number) {
    if (flashUntil && performance.now() > flashUntil) unflash();
    if (paused) return;
    t += dt;
    shake = Math.max(0, shake - dt * 3); hurt = Math.max(0, hurt - dt * 1.6); glare = Math.max(0, glare - dt * 2.5);
    if (game) {
      if (freeze > 0) freeze -= dt; else game.step(dt);
      if (state === 'play' && dead > 0) {
        dead -= dt;
        if (dead <= 0) { if (lives <= 0) gameOver(); else game.respawn(); }
      }
    }
    for (const d of dust) { d.x += d.vx * dt; d.y += d.vy * dt; d.vx *= Math.pow(0.2, dt); d.vy *= Math.pow(0.2, dt); d.life -= dt; }
    dust = dust.filter((d) => d.life > 0);
    if (dust.length > 420) dust.splice(0, dust.length - 420);
    for (const p of pops) { p.y -= 34 * dt; p.life -= dt; }
    pops = pops.filter((p) => p.life > 0);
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
    if (shake > 0 && !calm && !paused) ctx.translate(rnd(-1, 1) * shake * 5, rnd(-1, 1) * shake * 5);
    for (const d of dust) {
      const a = d.life / d.max;
      ctx.fillStyle = d.hot ? `rgba(255,${150 + Math.floor(90 * a)},${60 + Math.floor(80 * a)},${a})` : `rgba(148,133,122,${a * 0.7})`;
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r * (0.5 + a * 0.5), 0, TAU); ctx.fill();
    }
    if (game) game.draw();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const p of pops) {
      const a = Math.min(1, p.life / p.max * 1.6), s = 1 + (1 - p.life / p.max) * 0.15;
      ctx.font = `${p.big ? 600 : 500} ${Math.round((p.big ? 20 : 14) * s)}px ${display}`;
      ctx.shadowColor = 'rgba(255,106,26,0.9)'; ctx.shadowBlur = 10;
      ctx.fillStyle = `rgba(255,${p.big ? 225 : 236},${p.big ? 140 : 200},${a})`;
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.shadowBlur = 0;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.38, W / 2, H / 2, H * 0.95);
    vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(0,0,0,0.42)');
    ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H);
    if (hurt > 0) {
      const red = ctx.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.9);
      red.addColorStop(0, 'rgba(255,60,20,0)'); red.addColorStop(1, `rgba(255,60,20,${hurt * (calm ? 0.25 : 0.5)})`);
      ctx.fillStyle = red; ctx.fillRect(0, 0, W, H);
    }
    if (glare > 0 && !calm) { ctx.fillStyle = `rgba(255,236,200,${glare * 0.16})`; ctx.fillRect(0, 0, W, H); }
    if (paused) { ctx.fillStyle = 'rgba(10,8,7,0.5)'; ctx.fillRect(0, 0, W, H); }
  }

  function frame(now: number) {
    const dt = Math.min(0.034, (now - last) / 1000 || 0);
    last = now;
    pollPad();
    step(dt); draw();
    const pct = readPercent();
    if (pct !== buildWas) {
      // the build finishing while someone plays is worth a cheer
      if (buildWas && buildWas !== '100%' && pct === '100%') { pop(W / 2, 46, 'The build is done!', true); sound.play('power'); }
      buildWas = pct; el.build.textContent = pct;
      el.build.parentElement!.dataset.done = String(pct === '100%');
    }
    raf = requestAnimationFrame(frame);
  }

  function bests() {
    for (const g of games) { const b = dialog.querySelector<HTMLElement>(`[data-g-best-of="${g.id}"]`); if (b) b.textContent = String(Number(localStorage.getItem(bestKey(g.id)) || 0)); }
  }
  function cards() { return Array.from(dialog.querySelectorAll<HTMLElement>('[data-g-pick]')); }
  function moveFocus(d: number) {
    const all = cards(), i = all.indexOf(document.activeElement as HTMLElement);
    all[((i < 0 ? (d > 0 ? -1 : 0) : i) + d + all.length) % all.length]?.focus();
    sound.cue('tick');
  }
  function syncButtons() {
    el.sound.setAttribute('aria-pressed', String(!sound.muted));
    el.sound.title = sound.muted ? 'Sound off (M)' : 'Sound on (M)';
    el.pause.hidden = mode !== 'game';
    el.pause.setAttribute('aria-pressed', String(paused));
    el.pause.setAttribute('aria-label', paused ? 'Go on' : 'Pause');
    el.pause.title = paused ? 'Go on (P)' : 'Pause (P)';
  }
  function pause() {
    if (!dialog.open || mode !== 'game' || state !== 'play' || paused) return;
    paused = true; keys.clear(); pointer.on = false;
    flash('Paused', 'P, Space or a tap to go on', 0); syncButtons();
  }
  function resume() {
    if (!paused) return;
    paused = false; unflash(); last = performance.now(); syncButtons();
  }
  function showMenu() {
    mode = 'menu'; game = null; state = 'ready'; dust = []; pops = []; dead = 0; paused = false; freeze = shake = hurt = glare = 0; keys.clear(); pointer.on = false; pointer.follow = false;
    el.menu.hidden = false; unflash();
    el.name.textContent = 'Forge Arcade'; el.stats.hidden = true; el.back.hidden = true;
    el.help.innerHTML = 'Pick a game with the mouse, a tap, the arrows, or <kbd>1</kbd>&ndash;<kbd>5</kbd> &middot; <kbd>M</kbd> sound &middot; <kbd>Esc</kbd> back to the build &middot; gamepads work too';
    bests(); syncButtons();
    cards()[0]?.focus();
  }
  function pick(id: string) {
    const g = games.find((x) => x.id === id); if (!g) return;
    mode = 'game'; game = g; state = 'ready'; score = 0; lives = g.lives ?? 3; heat = 0; dead = 0; paused = false; freeze = shake = hurt = glare = 0; dust = []; pops = [];
    best = Number(localStorage.getItem(bestKey(g.id)) || 0);
    el.menu.hidden = true; el.stats.hidden = false; el.back.hidden = false;
    el.name.textContent = g.name; el.help.innerHTML = `${g.help} &middot; <kbd>P</kbd> pause &middot; <kbd>Esc</kbd> games`;
    g.init(); hud(); syncButtons();
    flash(g.name, `${g.blurb} Space, Enter or a tap to start`, 0);
    sound.cue('tick');
    canvas.focus();
  }
  function begin() {
    if (!game || state === 'play') return;
    if (state === 'over' && performance.now() - overAt < 650) return; // a stray press as the run ends does not start the next one
    unflash();
    score = 0; lives = game.lives ?? 3; heat = 0; dead = 0; freeze = shake = hurt = glare = 0; dust = []; pops = []; state = 'play';
    hud(); game.begin();
  }
  /** Space, Enter, a tap, the pad's A: go on, start, or the game's own press */
  function act() {
    if (paused) resume();
    else if (state !== 'play') begin();
    else game?.press?.();
  }
  function toWorld(e: PointerEvent) {
    const b = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - b.left) / b.width) * W; pointer.y = ((e.clientY - b.top) / b.height) * H; pointer.follow = true;
  }
  function toggleSound() { sound.toggle(); syncButtons(); }

  // gamepads: the stick or the D-pad steer, A (or a shoulder) acts, Start pauses, B goes back
  function pollPad() {
    const list = navigator.getGamepads ? Array.from(navigator.getGamepads()) : [];
    const gp = list.find((p): p is Gamepad => !!p && p.connected);
    const now = new Set<string>();
    if (gp) {
      const b = (i: number) => !!gp.buttons[i]?.pressed, ax = gp.axes[0] ?? 0, ay = gp.axes[1] ?? 0;
      if (ax < -0.4 || b(14)) now.add('ArrowLeft');
      if (ax > 0.4 || b(15)) now.add('ArrowRight');
      if (ay < -0.4 || b(12)) now.add('ArrowUp');
      if (ay > 0.4 || b(13)) now.add('ArrowDown');
      if (b(0) || b(5) || b(7)) now.add(' ');
      if (b(9)) now.add('Start');
      if (b(1) || b(8)) now.add('Back');
    }
    for (const k of now) if (!pad.has(k)) padPress(k);
    pad = now;
  }
  function padPress(k: string) {
    if (mode === 'menu') {
      if (k === 'ArrowLeft' || k === 'ArrowUp') moveFocus(-1);
      else if (k === 'ArrowRight' || k === 'ArrowDown') moveFocus(1);
      else if (k === ' ' || k === 'Start') { const f = (document.activeElement as HTMLElement | null)?.dataset.gPick; pick(f ?? games[0].id); }
      else if (k === 'Back') dialog.close();
      return;
    }
    if (k === 'Back') showMenu();
    else if (k === 'Start') { if (paused) resume(); else if (state === 'play') pause(); else begin(); }
    else if (k === ' ') act();
    else if (paused) return;
    else pointer.follow = false;
  }

  dialog.addEventListener('keydown', (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (k === 'm') { e.preventDefault(); if (!e.repeat) toggleSound(); return; }
    // Header buttons keep native Space/Enter activation; they must not also act on the game.
    if ((k === ' ' || k === 'Enter') && e.target instanceof Element && e.target.closest('button')) return;
    if (mode === 'menu') {
      const g = games[Number(k) - 1];
      if (g) { e.preventDefault(); pick(g.id); return; }
      if (k === 'ArrowRight' || k === 'ArrowDown') { e.preventDefault(); moveFocus(1); }
      else if (k === 'ArrowLeft' || k === 'ArrowUp') { e.preventDefault(); moveFocus(-1); }
      return;
    }
    if (k === 'p') { e.preventDefault(); if (!e.repeat) { if (paused) resume(); else pause(); } return; }
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'Enter'].includes(k)) e.preventDefault();
    if (k === ' ' || k === 'Enter') {
      if (paused || state !== 'play') { e.preventDefault(); if (!e.repeat) act(); return; }
      if (!e.repeat) game?.press?.();
    }
    if (paused) return;
    keys.add(k);
  });
  dialog.addEventListener('keyup', (e) => keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key));
  dialog.addEventListener('cancel', (e) => { if (mode === 'game') { e.preventDefault(); showMenu(); } }); // Esc: game -> games -> build
  canvas.addEventListener('pointerdown', (e) => {
    if (mode !== 'game') return;
    canvas.setPointerCapture?.(e.pointerId); toWorld(e); sound.wake();
    if (paused || state !== 'play') { act(); return; }
    pointer.on = true; game?.press?.();
  });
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
  el.sound.addEventListener('click', () => { toggleSound(); if (mode === 'game') canvas.focus(); }); // Space and Enter go back to the game, not this button
  el.pause.addEventListener('click', () => { if (paused) resume(); else pause(); canvas.focus(); });
  dialog.querySelector('[data-g-close]')?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => { cancelAnimationFrame(raf); raf = 0; keys.clear(); pad = new Set(); pointer.on = false; pointer.follow = false; paused = false; sound.sleep(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { keys.clear(); pause(); } });
  window.addEventListener('blur', () => { keys.clear(); pause(); });

  return {
    open() {
      if (dialog.open) return;
      dialog.showModal();
      display = getComputedStyle(el.title).fontFamily || display;
      sound.wake();
      buildWas = '';
      showMenu();
      last = performance.now();
      if (!raf) raf = requestAnimationFrame(frame);
    },
  };
}
