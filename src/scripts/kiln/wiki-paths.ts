export {};

// The HTML fragment links also work on their own. Enhance them with a remembered path and in-place motion.
const root = document.querySelector<HTMLElement>('.journeys')!;
const main = document.querySelector('main')!;
const views = [...root.children] as HTMLElement[];
const key = root.dataset.memory!;
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const homeTitle = document.title;
let active = views[0];
const find = (id: string) => views.find((el) => el.id === id);
const box = (el: Element | null) => el?.getBoundingClientRect();

function move(el: Element | null, from: Keyframe, duration: number, delay = 0) {
  if (!el || reduce.matches) return;
  el.animate([from, { opacity: 1, transform: 'none' }], {
    duration, delay, fill: 'backwards', easing: 'cubic-bezier(.2,.78,.2,1)',
  });
}

function slide(el: Element | null, start?: DOMRect) {
  if (!el || !start || start.bottom < 0 || start.top > innerHeight) return;
  const end = el.getBoundingClientRect();
  const x = start.x - end.x + (start.width - end.width) / 2;
  const y = start.y - end.y + (start.height - end.height) / 2;
  const scale = Math.min(start.height / end.height, start.width / end.width);
  move(el, { transform: `translate(${x}px,${y}px) scale(${scale})`, opacity: .85 }, 305);
}

// Shrink the selected card behind its independently moving label and badge.
function shrinkCard(title: Element, start: DOMRect) {
  const shell = document.createElement('i');
  shell.className = 'path-shell';
  title.prepend(shell);
  const end = shell.getBoundingClientRect();
  const transform = `translate(${start.left - end.left}px, ${start.top - end.top}px) scale(${start.width / end.width}, ${start.height / end.height})`;
  const motion = shell.animate([{ opacity: .97, transform }, { opacity: .9, offset: .36 }, { opacity: 0, transform: 'none' }],
    { duration: 310, easing: 'cubic-bezier(.2,.78,.2,1)' });
  motion.onfinish = motion.oncancel = () => shell.remove();
}

function show(next: HTMLElement, initial = false) {
  if (!initial && active === next) return;
  const previous = active;
  const choosing = previous === views[0];
  const leaving = next === views[0];
  const card = root.querySelector(`[data-path="${(leaving ? previous : next).id.slice(1)}"]`);
  const origin = choosing ? card : previous.querySelector('.pathTitle');
  const start = !initial && !reduce.matches && (choosing || leaving);
  const outline = start && choosing ? box(card) : undefined;
  const label = start ? box(origin?.querySelector('span,h1') ?? null) : undefined;
  const badge = start ? box(origin?.querySelector('.badge') ?? null) : undefined;
  active = next;
  for (const view of views) view.hidden = view !== next;
  root.classList.add('ready');
  document.title = leaving ? homeTitle : next.querySelector('h1')!.textContent + ' · Kiln wiki';
  try {
    if (!leaving) localStorage.setItem(key, next.id.slice(1));
    else if (!initial || location.hash === '#/') localStorage.removeItem(key);
  } catch { /* Private browsing can disable storage. */ }
  if (initial) return;
  main.focus({ preventScroll: true });
  window.scrollTo(0, 0);
  if (reduce.matches) return;
  root.getAnimations({ subtree: true }).forEach((animation) => animation.cancel());
  const target = leaving ? card : next.querySelector('.pathTitle');
  slide(target?.querySelector('span,h1') ?? null, label);
  slide(target?.querySelector('.badge') ?? null, badge);
  if (leaving) {
    root.querySelectorAll('[data-path]').forEach((el) => {
      if (el !== card) move(el, { opacity: .1, transform: 'scale(.94)' }, 235);
    });
    return;
  }
  const direction = Math.sign(views.indexOf(next) - views.indexOf(previous));
  if (target && outline) shrinkCard(target, outline);
  if (target) sparks(target);
  if (choosing) move(next.querySelector('.pathNav'), { opacity: 0, transform: 'translateY(-10px)' }, 225);
  else move(target, { opacity: .15, transform: `translateX(${direction * 70}px)` }, 280);
  next.querySelectorAll('.step,.extras,.showAll').forEach((el, i) => {
    const transform = choosing ? 'translateY(18px)' : `translateX(${direction * 56}px)`;
    move(el, { opacity: 0, transform }, choosing ? 178 : 225, choosing ? 137 + i * 16 : i * 24);
  });
  move(next.querySelector('.valley'), { opacity: .45, transform: `translateX(${direction * 24}px) scale(1.035)` }, 425);
}

// The page's inline script has already put a remembered path in the address.
show(find(location.hash.slice(1)) ?? views[0], true);
// The home page used to list every page under these headings. Old links to them open the topic.
const listed = document.getElementById(location.hash.slice(1))?.closest('#wiki-topics h2')?.querySelector('a');
if (listed) location.replace(listed.href);
// #main in the address would lose the path on reload.
document.querySelector('.skip')!.addEventListener('click', (event) => {
  event.preventDefault();
  main.focus();
});
let lastSwitch: MouseEvent | undefined;
root.addEventListener('click', (event) => {
  // A double click can hit a newly revealed reading directly behind the original card.
  if (event.detail > 1 && lastSwitch && Math.hypot(event.clientX - lastSwitch.clientX, event.clientY - lastSwitch.clientY) < 5) {
    event.preventDefault();
    return;
  }
  const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#/"]');
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button) return;
  const next = find(link.hash.slice(1));
  if (!next) return;
  event.preventDefault();
  if (active === next) return;
  lastSwitch = event;
  try { history.pushState(null, '', link.hash); } catch { location.hash = link.hash; }
  show(next);
});
function restore() {
  if (!location.hash || location.hash.startsWith('#/')) show(find(location.hash.slice(1)) ?? views[0]);
}
window.addEventListener('popstate', restore);
window.addEventListener('hashchange', restore);
reduce.addEventListener('change', () => root.getAnimations({ subtree: true }).forEach((a) => a.cancel()));

function sparks(target: Element) {
  if (reduce.matches) return;
  const glow = document.createElement('i');
  glow.className = 'glimmer';
  glow.ariaHidden = 'true';
  target.append(glow);
  for (let i = 0; i < 6; i++) {
    const spark = glow.appendChild(document.createElement('i'));
    spark.animate([
      { opacity: 0, transform: 'translate(0,0)' }, { opacity: 1, offset: .28 },
      { opacity: 0, transform: `translate(${(i - 2.7) * 10}px, ${-24 - i % 3 * 13}px) scale(.45)` },
    ], { duration: 330, delay: i * 15 });
  }
  setTimeout(() => glow.remove(), 425);
}
root.querySelectorAll('.card, .step').forEach((link) => {
  link.addEventListener('pointerenter', () => sparks(link));
  link.addEventListener('focus', () => { if (link.matches(':focus-visible')) sparks(link); });
});
