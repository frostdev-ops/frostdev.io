export {};

const article = document.querySelector<HTMLElement>('.prose')!;
const template = document.querySelector<HTMLTemplateElement>('#copy-sample')!;
for (const sample of article.querySelectorAll('.sample')) {
  const code = sample.querySelector('code')!;
  const button = (template.content.cloneNode(true) as DocumentFragment).querySelector('button')!;
  const feedback = button.querySelector('span')!;
  let reset: number;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(code.textContent ?? '');
      feedback.textContent = 'Copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      feedback.textContent = 'Selected — copy now';
    }
    clearTimeout(reset);
    reset = window.setTimeout(() => { feedback.textContent = 'Copy'; }, 1800);
  });
  sample.firstElementChild!.append(button);
}

// Safari can't scroll a table from the keyboard unless it takes focus. One that fits needs no tab stop.
const tables = new ResizeObserver((entries) => {
  for (const { target } of entries) {
    const scrolls = target.scrollWidth > target.clientWidth;
    for (const [name, value] of [['tabindex', '0'], ['role', 'region'], ['aria-label', 'Table, scrolls sideways']]) {
      if (scrolls) target.setAttribute(name, value); else target.removeAttribute(name);
    }
  }
});
article.querySelectorAll('.table-scroll').forEach((table) => tables.observe(table));

const sections = document.querySelector<HTMLDetailsElement>('.sections');
if (sections) {
  const close = () => { sections.open = false; };
  sections.addEventListener('click', (event) => {
    if ((event.target as Element).closest('a')) close();
  });
  document.addEventListener('click', (event) => {
    if (!sections.contains(event.target as Node)) close();
  });
  sections.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      close();
      sections.querySelector('summary')?.focus();
    }
  });
  sections.addEventListener('focusout', (event) => {
    if (!sections.contains(event.relatedTarget as Node)) close();
  });
}

const tracks = document.querySelectorAll<HTMLElement>('.track i');
const headings = [...article.querySelectorAll('h2[id]')];
const lists = [...document.querySelectorAll<HTMLElement>('.jumpList')];
let current = -1;
function progress() {
  const bounds = article.getBoundingClientRect();
  const fraction = Math.max(0, Math.min(1, (130 - bounds.top) / Math.max(1, bounds.height - innerHeight + 150)));
  tracks.forEach((bar) => { bar.style.transform = `scaleX(${fraction})`; });
  let index = -1;
  for (const heading of headings) {
    if (heading.getBoundingClientRect().top > 165) break;
    index++;
  }
  if (index === current) return;
  current = index;
  for (const list of lists) {
    list.querySelector('[aria-current]')?.removeAttribute('aria-current');
    const link = list.children[index] as HTMLElement | undefined;
    if (!link) continue;
    link.setAttribute('aria-current', 'location');
    if (link.offsetTop < list.scrollTop || link.offsetTop + link.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = link.offsetTop - 16;
    }
  }
}
progress();
window.addEventListener('scroll', progress, { passive: true });
window.addEventListener('resize', progress);
new ResizeObserver(progress).observe(article);
