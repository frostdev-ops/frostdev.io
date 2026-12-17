import { bindSlidingTabs } from '../scripts/kiln/kiln-motion';

// The preview URL is carried in the Discord invitation. Public spell links never include it.
const one = <T extends HTMLElement = HTMLElement>(selector: string, from: ParentNode = document) => from.querySelector<T>(selector)!;
const many = (selector: string) => Array.from(document.querySelectorAll<HTMLElement>(selector));
const download = one<HTMLAnchorElement>('#get-build');
const testKey = 'more-spells-preview-1';
const valid = /^[a-f0-9]{32}$/;
const incoming = new URLSearchParams(location.hash.slice(1)).get('preview') || '';
let invite = incoming;
try {
  if (valid.test(incoming)) sessionStorage.setItem(testKey, incoming);
  else invite = sessionStorage.getItem(testKey) || '';
} catch { /* the invitation still works if storage is disabled */ }
if (valid.test(invite)) {
  download.href = '/kiln/downloads/ms-preview-' + invite + '/more-spells-0.1.0-preview.1.zip';
  download.download = 'more-spells-0.1.0-preview.1.zip';
  one('span',download).textContent = 'Download playtest';
  download.querySelector('use')!.setAttribute('href','#download');
  const install = one<HTMLAnchorElement>('#zip-link');
  install.href = download.href;
  install.download = download.download;
  install.textContent = 'preview ZIP';
}
const all = many('.card');
const tabs = many('[data-tier]');
const forms = many('[data-form]');
const search = one<HTMLInputElement>('#query');
const school = one<HTMLSelectElement>('#school');
const more = one<HTMLButtonElement>('#more');
const modal = one<HTMLDialogElement>('#detail');
const chosen = one('#chosen');
const next = one<HTMLButtonElement>('#next');
const surprise = one<HTMLButtonElement>('#surprise');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const normalize = (v: string) => v.toLowerCase().replace(/['’]/g,'').replace(/[-\s]+/g,' ').trim();
const indexes = new Map(all.map(el => [el,normalize([el.dataset.school, 't'+el.dataset.level, el.textContent].join(' '))]));
const page = 12;
let tier = '0', limit = page;
let matches = all;
let active = all[0];
let cycle = all;
let previous = '';
let clicked = false;
let restore: HTMLElement | null = null;
function show(reset = true, animate = true) {
  if (reset) limit = page;
  const terms = normalize(search.value).replace(/^eternal /,'').split(' ');
  matches = all.filter(el => (!school.value || school.value === el.dataset.school)
    && (tier === '0' || tier === el.dataset.level)
    && terms.every(t => indexes.get(el)!.includes(t)));
  const visible = new Set(matches.slice(0,limit));
  for (const card of all) {
    card.hidden = !visible.has(card);
    if (!card.hidden && reset && animate && !motion.matches) {
      card.animate([{ opacity: .48, transform: 'translateY(6px)' },{ opacity: 1, transform: 'none' }], { duration: 190, easing: 'cubic-bezier(.22, 1, .36, 1)' });
    }
  }
  one('#empty').hidden = matches.length !== 0;
  const count = matches.length;
  one('#counter').textContent = count + (count === 1 ? ' spell' : ' spells');
  more.hidden = count <= limit;
  for (const tab of tabs) tab.setAttribute('aria-pressed', String(tier === tab.dataset.tier));
}
for (const tab of tabs) tab.onclick = () => { tier = tab.dataset.tier!; show(); };
for (const form of forms) form.onclick = () => {
  for (const button of forms) button.setAttribute('aria-pressed',String(form === button));
  const eternal = form.dataset.form === 'eternal';
  one('#cards').classList.toggle('eternal',eternal);
  for (const card of all) {
    const icon = one<HTMLImageElement>('img',card);
    icon.src = '/projects/kiln/morespells/' + card.dataset.key + (eternal?'-eternal':'') + '.webp';
    if (!card.hidden && !motion.matches) icon.animate([
      { transform:'scale(.68) rotate(-12deg)', filter:'brightness(2.4)' },
      { transform:'scale(1.09) rotate(3deg)',offset:.65 }, {transform:'none',filter:'none'}
    ],{duration:410,easing:'ease-out'});
  }
};
one('#reset').onclick = () => { search.value = ''; tier = '0'; school.value = ''; show(); search.focus(); };
search.oninput = () => show();
school.onchange = () => show();
more.onclick = () => {
  const first = matches[limit];
  limit += page;
  show(false);
  one('summary',first).focus({preventScroll:true});
  first.scrollIntoView({block:'nearest'});
};
document.addEventListener('keydown', (event) => {
  if (event.key === '/' && !modal.open && document.activeElement !== search && !event.altKey && !event.ctrlKey && !event.metaKey) {
    event.preventDefault();
    search.focus();
  }
});
function openCard(card: HTMLElement, pool: HTMLElement[], update = true) {
  if (!modal.open) {
    restore = document.activeElement as HTMLElement;
    previous = location.hash.startsWith('#spell-') || location.hash.startsWith('#preview=') ? '' : location.hash;
    clicked = update;
  }
  cycle = pool;
  active = card;
  const identity = one('.identity',card).cloneNode(true) as HTMLElement;
  identity.querySelector('strong')!.id = 'detail-name';
  one<HTMLImageElement>('img',identity).loading = 'eager';
  chosen.replaceChildren(identity,one('.inside',card).cloneNode(true));
  next.hidden = cycle.length <= 1;
  if (update) {
    const change = modal.open ? 'replaceState' : 'pushState';
    history[change](null,'','#'+card.id);
  }
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
  if (!motion.matches) {
    chosen.animate([{opacity:.25, transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:245,easing:'ease-out'});
    identity.querySelector('img')!.animate([{transform:'scale(.75) rotate(-15deg)',filter:'brightness(1.9)'},{transform:'none',filter:'none'}],{duration:450,easing:'ease-out'});
  }
}
function closeCard() {
  if (clicked) history.back();
  else { history.replaceState(null,'',location.pathname+location.search+previous); modal.close(); }
}
function syncHash() {
  const spell = all.find(c => '#'+c.id === location.hash);
  if (spell) openCard(spell,matches.includes(spell) ? matches : all,false);
  else if (modal.open) modal.close();
}
modal.oncancel = e => { e.preventDefault(); closeCard(); };
modal.onclick = e => { if (e.target === modal) closeCard(); };
modal.onclose = () => { restore?.focus({preventScroll:true}); };
one('.close').onclick = closeCard;
for (const card of all) one('summary',card).onclick = event => {
  event.preventDefault();
  openCard(card,matches);
};
next.onclick = () => openCard(cycle[(cycle.indexOf(active)+1)%cycle.length],cycle);
surprise.hidden = false;
surprise.onclick = () => openCard(all[Math.floor(Math.random()*all.length)],all);
window.addEventListener('hashchange',syncHash);
for (const button of many('[data-copy]')) {
  const original = button.innerHTML;
  const isReport = button.dataset.copy === 'report';
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(isReport ? one('#report').innerText || one('#report').textContent! : location.origin+location.pathname+'#'+active.id);
      button.textContent = 'Copied ✓';
    } catch {
      if (isReport) one<HTMLDetailsElement>('.template').open = true;
      button.textContent = isReport ? 'Select the text below' : 'Copy the address above';
    }
    setTimeout(() => { button.innerHTML = original; },2000);
  };
}
bindSlidingTabs(document.querySelector<HTMLElement>('.ms-tiers'), '[aria-pressed="true"]');
bindSlidingTabs(document.querySelector<HTMLElement>('.ms-forms'), '[aria-pressed="true"]');
show(true, false);
syncHash();
export {};
