// The wiki's half of the command palette's index (/kiln/palette/wiki.json) and of Kiln AI's corpus
// (/kiln/palette/wiki-corpus.json), built with the site from src/content/kiln-wiki/*.md. The API reference's half comes
// with each Kiln release (Kiln's tools/docs-site/palette_index.py, at /kiln/api/palette-*.json).
//   wiki.json         {v:1, pages:[{t: title, u: /kiln/wiki/<slug>, d: description, s: section, st: status,
//                      h: [[heading, id, depth, first words]…], api: [API services of the page]}]}
//   wiki-corpus.json  {v:1, chunks:[{title, page, url, text}]}: each page's introduction and each section (## and ###)
//                     as Markdown, at most CHUNK characters a piece; only Kiln AI's server (server/docs-chat.mjs) reads it.
import type { MarkdownInstance } from 'astro';
import { kilnWikiApi, kilnWikiOrder, type KilnWikiFrontmatter } from '../data/kiln';

type Doc = MarkdownInstance<KilnWikiFrontmatter>;
const docs = import.meta.glob<Doc>('../content/kiln-wiki/*.md', { eager: true });
const bySlug = new Map(Object.entries(docs).map(([file, doc]) => [file.replace(/^.*\/|\.md$/g, ''), doc]));

const CHUNK = 1500;
const SNIPPET = 140;
const FENCE = /^ {0,3}(`{3,}|~{3,})/;
const HEADING = /^(#{2,4})\s+(.+?)\s*#*\s*$/;

/** Markdown inline text as plain words: no code ticks, link targets, emphasis or HTML. */
export function plain(md: string): string {
  return md
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\[[^\]]*\]/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/(\*\*|__)(.+?)\1/g, '$2')
    .replace(/(^|\W)[*_](\S[^*_]*?)[*_](?=\W|$)/g, '$1$2')
    .replace(/\s+/g, ' ')
    .trim();
}

const cut = (s: string, max: number) => (s.length <= max ? s : `${s.slice(0, max).replace(/\s+\S*$/, '')}…`);

interface Part { heading: string; id: string; depth: number; lines: string[] }

/** A page's Markdown split at its ## to #### headings (not inside code), each part with its heading's id. */
function parts(doc: Doc): Part[] {
  const headings = doc.getHeadings().filter((h) => h.depth >= 2 && h.depth <= 4);
  const out: Part[] = [{ heading: '', id: '', depth: 1, lines: [] }];
  let fence = '';
  let next = 0;
  for (const line of doc.rawContent().split('\n')) {
    const f = FENCE.exec(line);
    if (f && (!fence || line.trim().startsWith(fence))) fence = fence ? '' : f[1];
    const h = !fence && !f ? HEADING.exec(line) : null;
    if (h) {
      const depth = h[1].length;
      // the rendered heading with the same depth, in order (its id is what the page uses)
      let k = next;
      while (k < headings.length && headings[k].depth !== depth) k++;
      if (k < headings.length) {
        out.push({ heading: headings[k].text, id: headings[k].slug, depth, lines: [] });
        next = k + 1;
        continue;
      }
    }
    out[out.length - 1].lines.push(line);
  }
  return out;
}

/** The first paragraph's words (not a list, table, quote or code). */
function firstWords(lines: string[]): string {
  let para: string[] = [];
  let fence = false;
  for (const line of lines) {
    if (FENCE.test(line)) { fence = !fence; if (para.length) break; continue; }
    if (fence) continue;
    if (!line.trim()) { if (para.length) break; continue; }
    if (/^\s*([-*+]|\d+[.)]|>|\|)\s?/.test(line) && !para.length) { para.push(line.replace(/^\s*([-*+]|\d+[.)]|>|\|)\s?/, '')); break; }
    para.push(line.trim());
  }
  return cut(plain(para.join(' ')), SNIPPET);
}

function pages() {
  return kilnWikiOrder.flatMap(({ slug, section }) => {
    const doc = bySlug.get(slug);
    return doc ? [{ slug, section, doc }] : [];
  });
}

export function wikiIndex() {
  return {
    v: 1,
    pages: pages().map(({ slug, section, doc }) => {
      const fm = doc.frontmatter;
      const ps = parts(doc).slice(1);
      return {
        t: fm.title, u: `/kiln/wiki/${slug}`, d: fm.description ?? '', s: section.title, st: fm.status ?? '',
        h: ps.filter((p) => p.depth <= 3).map((p) => [p.heading, p.id, p.depth, firstWords(p.lines)]),
        api: kilnWikiApi[slug] ?? [],
      };
    }),
  };
}

/** Markdown for the model: comments and HTML tags gone, links kept (site-relative ones as they are), blank runs closed. */
function tidy(lines: string[]): string {
  return lines.join('\n').replace(/<!--[\s\S]*?-->/g, '').replace(/<\/?(?:div|span|br|details|summary|kbd)[^>]*>/g, '').replace(/\n{3,}/g, '\n\n').trim();
}

/** Text cut into pieces of at most CHUNK characters at paragraph breaks (a code block stays whole when it fits). */
function pieces(text: string): string[] {
  if (text.length <= CHUNK) return text ? [text] : [];
  const paras: string[] = [];
  let cur: string[] = [];
  let fence = false;
  for (const line of text.split('\n')) {
    if (FENCE.test(line)) fence = !fence;
    if (!fence && !line.trim()) { if (cur.length) paras.push(cur.join('\n')); cur = []; continue; }
    cur.push(line);
  }
  if (cur.length) paras.push(cur.join('\n'));
  const out: string[] = [];
  let piece = '';
  for (const para of paras) {
    if (piece && piece.length + para.length + 2 > CHUNK) { out.push(piece); piece = ''; }
    if (para.length > CHUNK) { for (let i = 0; i < para.length; i += CHUNK) out.push(para.slice(i, i + CHUNK)); continue; }
    piece = piece ? `${piece}\n\n${para}` : para;
  }
  if (piece) out.push(piece);
  return out;
}

export function wikiCorpus() {
  const chunks: { title: string; page: string; url: string; text: string }[] = [];
  for (const { slug, doc } of pages()) {
    const fm = doc.frontmatter;
    const url = `/kiln/wiki/${slug}`;
    for (const p of parts(doc)) {
      const body = tidy(p.lines);
      const intro = !p.id;
      const text = intro ? [fm.description, body].filter(Boolean).join('\n\n') : body;
      for (const piece of pieces(text)) {
        chunks.push({ title: intro ? fm.title : p.heading, page: fm.title, url: intro ? url : `${url}#${p.id}`, text: piece });
      }
    }
  }
  return { v: 1, chunks };
}
