// What /kiln/glimmer does with a script: the visitor's system first, a newer version if there is one, the spell's time line with its film, and the
// copy buttons. Without a script the page shows both downloads and the still picture.
import { dayOf, fileAddress, megabytes, newestRelease, packed, sumsAddress, type GlimmerRelease } from './release';

const all = <T extends Element>(selector: string, from: ParentNode = document) => [...from.querySelectorAll<T>(selector)];
const one = <T extends Element>(selector: string, from: ParentNode = document) => from.querySelector<T>(selector);

// ---- downloads ---------------------------------------------------------------------------------------------------------------------------------
type Visitor = 'windows' | 'linux' | 'mac' | 'phone' | null;
function visitor(): Visitor {
  const ua = navigator.userAgent;
  if (/Android|iPhone|iPad|iPod|Mobile/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'phone';
  return /Windows/.test(ua) ? 'windows' : /Macintosh/.test(ua) ? 'mac' : /Linux|X11/.test(ua) ? 'linux' : null;
}
function fit(who: Visitor) {
  const files = one('[data-files]'), browser = one('[data-browser]'), why = one('[data-browser-why]');
  if (who === 'linux') files?.prepend(one('[data-system="linux"]', files)!);
  // the app does not run here: the browser version comes first, the downloads stay for the PC at home
  if ((who === 'mac' || who === 'phone') && browser && why) {
    why.textContent = `The app runs on Windows and Linux. The Effect Builder is Glimmer in the browser and works on this ${who === 'mac' ? 'Mac' : 'device'}, too.`;
    browser.closest('.gl-copy')?.setAttribute('data-elsewhere', '');
    one('#download')?.before(browser);
  }
}
function write(r: GlimmerRelease) {
  for (const e of all('[data-version]')) e.textContent = r.version;
  for (const f of r.files) {
    for (const a of all<HTMLAnchorElement>(`[data-href="${f.system}"]`)) a.href = fileAddress(r.version, f.name);
    for (const e of all(`[data-size="${f.system}"]`)) e.textContent = megabytes(f.bytes);
    for (const e of all(`[data-pack="${f.system}"]`)) e.textContent = packed(f.name);
    for (const e of all(`[data-sha="${f.system}"]`)) e.textContent = f.sha256;
  }
  for (const a of all<HTMLAnchorElement>('[data-sums]')) a.href = sumsAddress(r.version);
  for (const e of all<HTMLTimeElement>('[data-date]')) { e.textContent = dayOf(r.date); e.dateTime = r.date; }
}

// ---- the spell ---------------------------------------------------------------------------------------------------------------------------------
function spell(hero: HTMLElement) {
  const box = one<HTMLElement>('[data-spell]', hero), film = one<HTMLVideoElement>('video[data-film]', hero);
  const button = one<HTMLButtonElement>('[data-play]', hero), pull = one<HTMLInputElement>('[data-moment]', hero), clock = one('[data-clock]', hero);
  if (!box || !film || !button || !pull || !clock) return;
  const end = Number(box.dataset.seconds), rest = Number(box.dataset.rest);
  const bars = all<HTMLElement | SVGElement>('[data-from]', box).map((e) => ({ e, from: Number(e.dataset.from), to: Number(e.dataset.to) }));
  const moves = all<SVGElement>('.gl-move', box).map((e, i) => ({ from: Number(e.dataset.from), to: Number(e.dataset.to), name: all('.gl-move-name', box)[i].textContent ?? '' }));
  let now = rest, playing = false, touched = false, loop = 0, wanted: number | null = null;

  const show = (t: number) => {
    now = Math.min(end, Math.max(0, t));
    box.style.setProperty('--t', String(now / end));
    clock.textContent = now.toFixed(2);
    pull.value = String(now);
    const move = moves.find((m) => now >= m.from && now < m.to);
    pull.setAttribute('aria-valuetext', `${now.toFixed(1)} seconds${move ? `, ${move.name}` : ''}`);
    for (const b of bars) b.e.toggleAttribute('data-on', now >= b.from && now < b.to);
    // at rest the still picture shows the same moment, only sharper
    hero.toggleAttribute('data-live', film.readyState >= 2 && (playing || Math.abs(now - rest) > 0.02));
  };
  const load = () => { if (!film.src) { film.src = film.dataset.film!; film.load(); } };
  const state = (on: boolean) => {
    playing = on;
    button.toggleAttribute('data-playing', on);
    button.setAttribute('aria-label', on ? 'Pause the spell' : 'Play the spell');
  };
  // one jump at a time: a new one waits until the last has arrived
  const seek = () => { if (wanted !== null && film.readyState >= 1 && !film.seeking) { film.currentTime = Math.min(wanted, end - 0.02); wanted = null; } };
  const to = (t: number) => { load(); wanted = t; seek(); show(t); };
  const tick = () => { if (playing) { show(film.currentTime); loop = requestAnimationFrame(tick); } };
  const pause = () => { film.pause(); cancelAnimationFrame(loop); state(false); };
  const play = async (from: number) => {
    load();
    state(true);
    wanted = null;
    film.currentTime = from;
    try { await film.play(); if (playing) tick(); } catch { if (playing) { pause(); show(rest); } }
  };

  film.addEventListener('seeked', () => { seek(); if (!playing) show(now); });
  film.addEventListener('loadeddata', () => { seek(); if (!playing) show(now); });
  film.addEventListener('ended', () => { cancelAnimationFrame(loop); state(false); show(rest); });
  // without the film there is nothing to pull
  film.addEventListener('error', () => { pause(); show(rest); button.hidden = pull.hidden = true; });
  button.addEventListener('click', () => { touched = true; if (playing) pause(); else void play(Math.abs(now - rest) < 0.02 || now > end - 0.05 ? 0 : now); });
  pull.addEventListener('input', () => { touched = true; if (playing) pause(); to(Number(pull.value)); });
  pull.addEventListener('keydown', (e) => {
    const by = ({ ArrowLeft: -0.1, ArrowDown: -0.1, ArrowRight: 0.1, ArrowUp: 0.1 } as Record<string, number>)[e.key];
    if (e.key === ' ') { e.preventDefault(); button.click(); } else if (by) { e.preventDefault(); touched = true; if (playing) pause(); to(Math.min(end, Math.max(0, now + by))); }
  });
  button.hidden = pull.hidden = false;
  show(rest);

  new IntersectionObserver(([seen]) => { if (!seen.isIntersecting && playing) pause(); }).observe(hero);
  // once by itself, on a large screen, when nobody asked for less motion or less data
  const thrifty = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  if (thrifty || !matchMedia('(min-width: 761px) and (prefers-reduced-motion: no-preference)').matches) return;
  const first = () => setTimeout(() => {
    if (touched || document.hidden) return;
    film.addEventListener('canplaythrough', () => { if (!touched && !document.hidden && scrollY < innerHeight / 2) void play(0); }, { once: true });
    load();
  }, 1200);
  const loaded = () => { if (document.readyState === 'complete') first(); else addEventListener('load', first, { once: true }); };
  // a page the browser drew ahead of time begins when it is shown
  if ((document as Document & { prerendering?: boolean }).prerendering) document.addEventListener('prerenderingchange', loaded, { once: true }); else loaded();
}

// ---- copy buttons ------------------------------------------------------------------------------------------------------------------------------
function copying(button: HTMLButtonElement) {
  const label = one('span', button);
  let timer: number | undefined;
  button.addEventListener('click', async () => {
    let said = 'Copied';
    try { await navigator.clipboard.writeText(button.dataset.copyText ?? ''); button.dataset.copied = 'true'; } catch { said = 'Copy failed'; }
    if (label) label.textContent = said;
    clearTimeout(timer);
    timer = window.setTimeout(() => { delete button.dataset.copied; if (label) label.textContent = 'Copy'; }, 2000);
  });
}

const page = one('.gl-page');
if (page) {
  fit(visitor());
  const hero = one<HTMLElement>('[data-hero]', page);
  if (hero) spell(hero);
  all<HTMLButtonElement>('[data-copy-text]', page).forEach(copying);
  const sums = one<HTMLDetailsElement>('#checksums', page);
  for (const a of all<HTMLAnchorElement>('a[href="#checksums"]', page)) a.addEventListener('click', () => { if (sums) sums.open = true; });
  const shown = one<HTMLElement>('[data-release]', page)?.dataset.release;
  if (shown) void newestRelease(shown).then((r) => { if (r) write(r); });
}
