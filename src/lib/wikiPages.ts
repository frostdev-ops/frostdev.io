import type { MarkdownInstance } from 'astro';
import { kilnWikiApi, type KilnWikiFrontmatter } from '../data/kiln';
import { readingMinutes, validateWiki, type Slug } from '../data/kilnWiki';

const files = import.meta.glob<MarkdownInstance<KilnWikiFrontmatter>>('../content/kiln-wiki/*.md', { eager: true });
const pages = new Map(Object.entries(files).map(([file, doc]) => [file.replace(/^.*\/|\.md$/g, ''), doc]));
validateWiki(new Set(pages.keys()));
for (const slug of Object.keys(kilnWikiApi)) {
  if (!pages.has(slug)) throw new Error(`Kiln wiki: kilnWikiApi names ${slug}, which has no page`);
}

export const page = (slug: Slug) => pages.get(slug)!;
export const title = (slug: Slug) => page(slug).frontmatter.title;
export const label = (slug: Slug) => page(slug).frontmatter.nav ?? title(slug);
export const minutes = (slug: Slug) => readingMinutes(page(slug).rawContent());

const languages: Record<string, string> = { csharp: 'C#', cs: 'C#', cpp: 'C++', json: 'JSON', sh: 'Shell', bash: 'Shell', xml: 'XML', plaintext: 'Example' };

/** The article's HTML with a bar on every code sample and a frame that lets a wide table scroll. Built here, so the text
 *  doesn't move when the scripts arrive and both work without them. wiki-article.ts adds the copy buttons. */
export async function body(slug: Slug) {
  return (await page(slug).compiledContent())
    .replace(/<pre\b[^>]*>[\s\S]*?<\/pre>/g, (pre) => {
      const language = /^<pre\b[^>]*data-language="([^"]*)"/.exec(pre)?.[1] ?? 'plaintext';
      return `<div class="sample"><div><span>${languages[language] ?? language}</span></div>${pre}</div>`;
    })
    .replace(/<table>[\s\S]*?<\/table>/g, '<div class="table-scroll">$&</div>');
}
