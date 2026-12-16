export {};

// Shared articles can have different successors. The referring link carries the path even in a new tab.
const path = new URLSearchParams(location.search).get('path');
document.querySelectorAll<HTMLElement>('[data-reading]').forEach((link) => {
  link.hidden = link.dataset.reading !== path;
});

const article = document.querySelector<HTMLElement>('.prose')!;
const header = document.querySelector<HTMLTemplateElement>('#sample-header')!;
const languages: Record<string, string> = { csharp: 'C#', cs: 'C#', cpp: 'C++', json: 'JSON', sh: 'Shell', bash: 'Shell', xml: 'XML', plaintext: 'Example' };
for (const pre of article.querySelectorAll('pre')) {
  const code = pre.querySelector('code');
  if (!code) continue;
  const sample = document.createElement('div');
  sample.className = 'sample';
  sample.append(header.content.cloneNode(true));
  const language = pre.dataset.language || 'plaintext';
  sample.querySelector('span')!.textContent = languages[language] ?? language;
  const button = sample.querySelector('button')!;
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
  pre.before(sample);
  sample.append(pre);
}

for (const table of article.querySelectorAll('table')) {
  const wrapper = document.createElement('div');
  wrapper.className = 'table-scroll';
  wrapper.tabIndex = 0;
  table.before(wrapper);
  wrapper.append(table);
}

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
