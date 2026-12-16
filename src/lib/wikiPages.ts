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
