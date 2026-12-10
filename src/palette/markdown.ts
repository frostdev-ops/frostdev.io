// Kiln AI's answers as HTML: a small Markdown renderer that escapes everything and only ever writes its own tags.
// Paragraphs, headings, lists (nested), block quotes, tables, rules, fenced code (with a copy button and light
// highlighting), inline code, bold, italic, strikethrough, links and citations ([2]). Links are kept only when they point
// at this site's Kiln pages (/kiln/…); any other link is shown as its text. Raw HTML is shown as text. It renders a
// half-streamed answer too: an unclosed fence is a code block up to the end.

export interface Cite { url: string; title: string }
export interface RenderOptions {
  /** a citation number → its source, or null (kept as text) */
  cite?: (n: number) => Cite | null;
  /** the page's origin; links to it (and to https://frostdev.io) are kept as paths */
  origin?: string;
}

const ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ESC[c]);

const SITE = 'https://frostdev.io';

/** A link target the answer may use: a path on this site under /kiln (or an anchor on this page), else null. */
export function safeHref(raw: string, origin = SITE): string | null {
  const s = raw.trim().replace(/^<|>$/g, '');
  if (!s || s.length > 500 || /[\u0000- \u007f\\]/.test(s)) return null;
  if (/^#[\w\-.:%]*$/.test(s)) return s;
  let u: URL;
  try {
    if (s.startsWith('/') && !s.startsWith('//')) u = new URL(s, origin);
    else if (/^https?:\/\//i.test(s)) u = new URL(s);
    else return null;
  } catch { return null; }
  if (u.origin !== origin && u.origin !== SITE) return null;
  if (u.username || u.password) return null;
  if (!(u.pathname === '/kiln' || u.pathname.startsWith('/kiln/'))) return null;
  return u.pathname + u.search + u.hash;
}

// ---- inline ------------------------------------------------------------------------------------------------------

function inline(src: string, o: RenderOptions, depth = 0): string {
  if (depth > 4) return escapeHtml(src);
  let out = '';
  let i = 0;
  const n = src.length;
  while (i < n) {
    const c = src[i];
    if (c === '\\' && i + 1 < n && /[!-/:-@[-`{-~]/.test(src[i + 1])) { out += escapeHtml(src[i + 1]); i += 2; continue; }
    if (c === '`') {
      let run = 1;
      while (src[i + run] === '`') run++;
      const fence = '`'.repeat(run);
      const end = src.indexOf(fence, i + run);
      if (end > 0 && src[end + run] !== '`') {
        let code = src.slice(i + run, end).replace(/\n/g, ' ');
        if (/^ .* $/.test(code) && code.trim()) code = code.slice(1, -1);
        out += `<code>${escapeHtml(code)}</code>`;
        i = end + run;
        continue;
      }
      out += escapeHtml(fence);
      i += run;
      continue;
    }
    if (c === '[') {
      // a citation: [2], [2, 3] (not a link's text)
      const cite = /^\[(\d{1,2}(?:\s*,\s*\d{1,2})*)\](?![(\[])/.exec(src.slice(i, i + 24));
      if (cite && o.cite) {
        const parts = cite[1].split(/\s*,\s*/).map(Number);
        const found = parts.map((k) => [k, o.cite!(k)] as const);
        if (found.every(([, s]) => s)) {
          out += found.map(([k, s]) => `<a class="kp-cite" href="${escapeHtml(s!.url)}" data-cite="${k}" title="${escapeHtml(s!.title)}">${k}</a>`).join('');
          i += cite[0].length;
          continue;
        }
      }
      const link = matchLink(src, i);
      if (link) {
        const href = safeHref(link.url, o.origin);
        const text = inline(link.text, { ...o, cite: undefined }, depth + 1);
        out += href ? `<a href="${escapeHtml(href)}">${text}</a>` : `<span class="kp-unlinked">${text}</span>`;
        i = link.end;
        continue;
      }
    }
    if (c === '<') {
      const auto = /^<(https?:\/\/[^\s<>]+)>/.exec(src.slice(i, i + 520));
      if (auto) {
        const href = safeHref(auto[1], o.origin);
        out += href ? `<a href="${escapeHtml(href)}">${escapeHtml(href)}</a>` : escapeHtml(auto[1]);
        i += auto[0].length;
        continue;
      }
    }
    if ((c === '*' || c === '_' || c === '~') && i + 1 < n) {
      const em = matchEmphasis(src, i);
      if (em) {
        const inner = inline(em.inner, o, depth + 1);
        out += em.tag === 'del' ? `<del>${inner}</del>` : em.tag === 'strong' ? `<strong>${inner}</strong>` : `<em>${inner}</em>`;
        i = em.end;
        continue;
      }
    }
    if (c === '\n') {
      // a hard break: two spaces or a backslash at the end of the line
      if (/ {2,}$/.test(out)) { out = out.replace(/ +$/, '') + '<br>'; i++; continue; }
      out += ' ';
      i++;
      continue;
    }
    out += escapeHtml(c);
    i++;
  }
  return out;
}

function matchLink(src: string, i: number): { text: string; url: string; end: number } | null {
  // [text](url "title"): text with balanced brackets, url without spaces (or <…>)
  let depth = 0, j = i;
  for (; j < src.length; j++) {
    if (src[j] === '\\') { j++; continue; }
    if (src[j] === '[') depth++;
    else if (src[j] === ']' && --depth === 0) break;
  }
  if (depth !== 0 || src[j + 1] !== '(') return null;
  const m = /^\(\s*(<[^>\n]*>|[^\s()]*(?:\([^\s()]*\)[^\s()]*)*)(?:\s+("[^"\n]*"|'[^'\n]*'))?\s*\)/.exec(src.slice(j + 1, j + 600));
  if (!m) return null;
  return { text: src.slice(i + 1, j), url: m[1].replace(/^<|>$/g, ''), end: j + 1 + m[0].length };
}

function matchEmphasis(src: string, i: number): { tag: 'strong' | 'em' | 'del'; inner: string; end: number } | null {
  const c = src[i];
  const two = src[i + 1] === c;
  if (c === '~' && !two) return null;
  const delim = two ? c + c : c;
  const start = i + delim.length;
  if (start >= src.length || /\s/.test(src[start])) return null;
  // _ only between words' edges (snake_case stays as it is)
  if (c === '_' && i > 0 && /\w/.test(src[i - 1])) return null;
  let j = src.indexOf(delim, start + 1);
  while (j > 0) {
    const ok = !/\s/.test(src[j - 1]) && (c !== '_' || !/\w/.test(src[j + delim.length] ?? '')) && (two || src[j + 1] !== c);
    if (ok && !src.slice(start, j).includes('\n\n')) return { tag: c === '~' ? 'del' : two ? 'strong' : 'em', inner: src.slice(start, j), end: j + delim.length };
    j = src.indexOf(delim, j + 1);
  }
  return null;
}

// ---- code --------------------------------------------------------------------------------------------------------

const KEYWORDS: Record<string, string> = {
  cs: 'abstract as async await base bool break byte case catch char checked class const continue decimal default delegate do double else enum event explicit extern false finally fixed float for foreach get goto if implicit in init int interface internal is lock long namespace new null object operator out override params partial private protected public readonly record ref required return sbyte sealed set short sizeof stackalloc static string struct switch this throw true try typeof uint ulong unchecked unsafe ushort using var virtual void volatile when where while with yield',
  sh: 'if then else elif fi for in do done case esac while until function return export local cd echo set',
  json: 'true false null',
};
const LANG: Record<string, string> = { csharp: 'cs', cs: 'cs', 'c#': 'cs', sh: 'sh', bash: 'sh', shell: 'sh', console: 'sh', zsh: 'sh', powershell: 'sh', ps1: 'sh', pwsh: 'sh', json: 'json', jsonc: 'json' };
const KW_SETS: Record<string, Set<string>> = Object.fromEntries(Object.entries(KEYWORDS).map(([k, v]) => [k, new Set(v.split(' '))]));

/** Code as escaped HTML with a few spans: comments, strings, numbers, keywords and (C#) type names. */
export function highlight(code: string, lang: string): string {
  const l = LANG[lang.toLowerCase()];
  if (!l) return escapeHtml(code);
  const kw = KW_SETS[l];
  const comment = l === 'cs' ? /\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)/y : l === 'sh' ? /(?:^|(?<=\s))#[^\n]*/y : /(?!)/y;
  const str = l === 'cs' ? /@"(?:[^"]|"")*"?|\$?"(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)'/y : /"(?:[^"\\\n]|\\.)*"?|'[^'\n]*'?/y;
  const num = /\b(?:0x[\da-fA-F_]+|\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?[fFdDmMuUlL]*)\b/y;
  const word = /[A-Za-z_$][\w$]*/y;
  let out = '';
  let i = 0;
  const span = (cls: string, s: string) => `<span class="${cls}">${escapeHtml(s)}</span>`;
  while (i < code.length) {
    let m: RegExpExecArray | null = null;
    for (const [re, cls] of [[comment, 'tc'], [str, 'ts'], [num, 'tn']] as const) {
      re.lastIndex = i;
      if ((m = re.exec(code)) && m[0]) {
        // a JSON key is a name, not a value
        const key = l === 'json' && cls === 'ts' && /^\s*:/.test(code.slice(i + m[0].length));
        out += span(key ? 'tt' : cls, m[0]);
        i += m[0].length;
        break;
      }
      m = null;
    }
    if (m) continue;
    word.lastIndex = i;
    if ((m = word.exec(code))) {
      const w = m[0];
      if (kw.has(w)) out += span('tk', w);
      else if (l === 'cs' && /^[A-Z]/.test(w)) out += span('tt', w);
      else if (l === 'json' && code[i + w.length] === ':') out += span('tt', w);
      else out += escapeHtml(w);
      i += w.length;
      continue;
    }
    out += escapeHtml(code[i]);
    i++;
  }
  return out;
}

function codeBlock(code: string, lang: string): string {
  const name = lang.replace(/[^\w#+.-]/g, '').slice(0, 20);
  const label = name ? escapeHtml(name === 'cs' || name === 'csharp' ? 'C#' : name) : 'code';
  return `<div class="kp-code"><div class="kp-code-bar"><span>${label}</span><button type="button" class="kp-copy" data-copy-code aria-label="Copy code">Copy</button></div>`
    + `<pre><code${name ? ` data-lang="${escapeHtml(name)}"` : ''}>${highlight(code, name)}</code></pre></div>`;
}

// ---- blocks ------------------------------------------------------------------------------------------------------

const FENCE = /^ {0,3}(`{3,}|~{3,})\s*([^\s`]*)[^`]*$/;
const HEADING = /^ {0,3}(#{1,6})\s+(.*?)\s*#*\s*$/;
const RULE = /^ {0,3}([-*_])(?:\s*\1){2,}\s*$/;
const QUOTE = /^ {0,3}> ?/;
const ITEM = /^( {0,12})([-*+]|\d{1,9}[.)])(\s+|$)(.*)$/;
// a table's delimiter row: cells of dashes with optional colons, with at least one bar (so a rule under text stays a rule)
const TABLE_SEP = /^(?=[^|]*\|)\s*\|?\s*:?-+:?\s*(?:\|\s*:?-+:?\s*)*\|?\s*$/;

function blocks(lines: string[], o: RenderOptions, depth: number): string {
  if (depth > 6) return `<p>${escapeHtml(lines.join(' '))}</p>`;
  let out = '';
  let i = 0;
  const startsBlock = (line: string) => FENCE.test(line) || HEADING.test(line) || RULE.test(line) || QUOTE.test(line) || ITEM.test(line);
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    let m: RegExpExecArray | null;
    if ((m = FENCE.exec(line))) {
      const fence = m[1];
      const body: string[] = [];
      i++;
      while (i < lines.length && !new RegExp(`^ {0,3}${fence[0] === '`' ? '`' : '~'}{${fence.length},}\\s*$`).test(lines[i])) body.push(lines[i++]);
      i++;
      out += codeBlock(body.join('\n'), m[2]);
      continue;
    }
    if ((m = HEADING.exec(line))) {
      const tag = m[1].length <= 2 ? 'h4' : 'h5';
      out += `<${tag}>${inline(m[2], o)}</${tag}>`;
      i++;
      continue;
    }
    if (RULE.test(line)) { out += '<hr>'; i++; continue; }
    if (QUOTE.test(line)) {
      const body: string[] = [];
      while (i < lines.length && lines[i].trim() && (QUOTE.test(lines[i]) || !startsBlock(lines[i]))) body.push(lines[i++].replace(QUOTE, ''));
      out += `<blockquote>${blocks(body, o, depth + 1)}</blockquote>`;
      continue;
    }
    if ((m = ITEM.exec(line))) {
      const ordered = /\d/.test(m[2]);
      const indent = m[1].length;
      const start = ordered ? parseInt(m[2], 10) : 1;
      const items: string[][] = [];
      let loose = false;
      while (i < lines.length) {
        const im = ITEM.exec(lines[i]);
        if (im && im[1].length <= indent + 1 && /\d/.test(im[2]) === ordered) {
          const pad = im[1].length + im[2].length + Math.min(4, Math.max(1, im[3].length));
          const body = [im[4]];
          i++;
          while (i < lines.length) {
            const next = lines[i];
            if (!next.trim()) {
              // a blank line continues the item when indented content follows
              const after = lines[i + 1];
              if (after !== undefined && /^\s+\S/.test(after) && (after.length - after.trimStart().length) >= Math.min(pad, indent + 2)) { body.push(''); loose = true; i++; continue; }
              break;
            }
            const lead = next.length - next.trimStart().length;
            if (ITEM.test(next) && lead <= indent + 1) break;
            if (lead >= Math.min(pad, indent + 2)) { body.push(next.slice(Math.min(lead, pad))); i++; continue; }
            if (startsBlock(next)) break;
            body.push(next.trim());
            i++;
          }
          items.push(body);
          continue;
        }
        // a blank line between items keeps the list going
        const after = lines[i + 1] !== undefined ? ITEM.exec(lines[i + 1]) : null;
        if (!lines[i].trim() && after && after[1].length <= indent + 1 && /\d/.test(after[2]) === ordered) { loose = true; i++; continue; }
        break;
      }
      const tag = ordered ? 'ol' : 'ul';
      out += `<${tag}${ordered && start !== 1 ? ` start="${start}"` : ''}>`;
      for (const body of items) {
        const html = blocks(body, o, depth + 1);
        out += `<li>${!loose && /^<p>[\s\S]*?<\/p>(?=<(?:ul|ol)|$)/.test(html) ? html.replace(/^<p>([\s\S]*?)<\/p>/, '$1') : html}</li>`;
      }
      out += `</${tag}>`;
      continue;
    }
    if (line.includes('|') && i + 1 < lines.length && TABLE_SEP.test(lines[i + 1])) {
      const cells = (row: string) => row.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => c.trim());
      const head = cells(line);
      const align = cells(lines[i + 1]).map((c) => (c.startsWith(':') && c.endsWith(':') ? 'center' : c.endsWith(':') ? 'right' : ''));
      i += 2;
      let body = '';
      while (i < lines.length && lines[i].includes('|') && lines[i].trim()) {
        const row = cells(lines[i++]);
        body += `<tr>${head.map((_, k) => `<td${align[k] ? ` class="kp-${align[k]}"` : ''}>${inline(row[k] ?? '', o)}</td>`).join('')}</tr>`;
      }
      out += `<div class="kp-table"><table><thead><tr>${head.map((h, k) => `<th${align[k] ? ` class="kp-${align[k]}"` : ''}>${inline(h, o)}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
      continue;
    }
    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && (para.length === 0 || !startsBlock(lines[i])) && !(lines[i].includes('|') && TABLE_SEP.test(lines[i + 1] ?? ''))) para.push(lines[i++].replace(/^\s+/, ''));
    if (!para.length) { para.push(lines[i++]); }
    out += `<p>${inline(para.join('\n').replace(/\\\n/g, '  \n'), o)}</p>`;
  }
  return out;
}

/** Markdown → safe HTML (only this module's own tags and attributes; every character of the source escaped). */
export function renderMarkdown(src: string, o: RenderOptions = {}): string {
  const text = String(src ?? '').replace(/\r\n?/g, '\n').replace(/\t/g, '    ').replace(/\u0000/g, '�');
  return blocks(text.split('\n'), o, 0);
}
