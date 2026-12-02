// frostdev.io/security's audited files, read from src/data/securityReviews.json, with each review's report and optional
// technical notes from src/content/security-reports/<slug>/{report,technical}.md. Every entry is checked here, so a typo
// in a hash, a verdict or a slug fails the build instead of publishing a wrong list (docs/public-pages.md, Security
// reviews). A clean result is worded as what was found ("No malicious behavior found"), never as "safe".
import type { MarkdownInstance } from 'astro';
import data from '../data/securityReviews.json';

export const verdicts = {
  'no-malicious-behavior-found': { label: 'No malicious behavior found', tone: 'clear' },
  'concerns-found': { label: 'Concerns found', tone: 'caution' },
  'malicious-behavior-found': { label: 'Malicious behavior found', tone: 'danger' },
  inconclusive: { label: 'Inconclusive', tone: 'neutral' },
} as const;
export type Verdict = keyof typeof verdicts;

export interface SecurityFile { name: string; note?: string; bytes: number; sha256: string }
export interface SecurityReview {
  slug: string;
  title: string;
  technicalTitle?: string;
  name: string;
  kind: string;
  author: string;
  version: string;
  modId?: string;
  source: { url: string; label: string };
  download: SecurityFile;
  main?: SecurityFile;
  reviewed: string;
  verdict: Verdict;
  summary: string;
  report: MarkdownInstance<Record<string, never>>;
  technical: MarkdownInstance<Record<string, never>> | null;
}

// The same rule as the gallery server's SECURITY_REPORT (server/security-requests.mjs), which HQ links requests to.
const SLUG = /^[a-z0-9][a-z0-9-]{0,79}$/;
const SHA256 = /^[0-9a-f]{64}$/;
// Words a review never says, and places and names of the machine it was made on.
const UNSAID = /\bsafe\b/i;
const PRIVATE = /(?:\/mnt\/|~\/|\/home\/|scratch\/|\borigin\/|\bWRITEUP\.md\b|\bANALYSIS\.md\b)/;

const docs = import.meta.glob<MarkdownInstance<Record<string, never>>>('../content/security-reports/*/*.md', { eager: true });
const doc = (slug: string, name: string) => docs[`../content/security-reports/${slug}/${name}.md`] ?? null;

function check(entry: (typeof data.reviews)[number]): SecurityReview {
  const at = `src/data/securityReviews.json, ${entry.slug || '(no slug)'}`;
  const fail = (what: string): never => { throw new Error(`Security reviews: ${at}: ${what}`); };
  if (!SLUG.test(entry.slug)) fail('the slug is lowercase letters, digits and dashes');
  if (!Object.hasOwn(verdicts, entry.verdict)) fail(`the verdict is one of ${Object.keys(verdicts).join(', ')}`);
  for (const field of ['title', 'name', 'kind', 'author', 'version', 'summary'] as const) if (typeof entry[field] !== 'string' || !entry[field].trim()) fail(`${field} is missing`);
  for (const text of [entry.title, entry.summary]) if (UNSAID.test(text)) fail('say what was found, never "safe"');
  if (!/^https:\/\//.test(entry.source?.url ?? '') || !entry.source.label) fail('the source is an https:// link with a label');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(entry.reviewed) || Number.isNaN(Date.parse(`${entry.reviewed}T12:00:00Z`))) fail('reviewed is a date, YYYY-MM-DD');
  const files = [entry.download, ...('main' in entry && entry.main ? [entry.main] : [])];
  for (const file of files) if (!file?.name || !SHA256.test(file.sha256) || !Number.isSafeInteger(file.bytes) || file.bytes <= 0) fail('every file has a name, its size in bytes and a lowercase SHA-256');
  const report = doc(entry.slug, 'report') ?? fail(`there is no src/content/security-reports/${entry.slug}/report.md`);
  const technical = doc(entry.slug, 'technical');
  for (const [name, md] of [['report', report], ['technical', technical]] as const) {
    if (!md) continue;
    const text = md.rawContent();
    if (PRIVATE.test(text)) fail(`${name}.md names a local path, branch or source file: ${PRIVATE.exec(text)![0]}`);
    if (/^# /m.test(text)) fail(`${name}.md has its own title (#); the page shows the title from the data`);
  }
  // the report states the same hashes as the list
  for (const file of files) if (!report.rawContent().includes(file.sha256)) fail(`report.md does not state ${file.name}'s SHA-256`);
  return { ...entry, verdict: entry.verdict as Verdict, report, technical } as SecurityReview;
}

export const securityReviews: SecurityReview[] = data.reviews.map(check);
{
  const slugs = new Set<string>();
  for (const r of securityReviews) { if (slugs.has(r.slug)) throw new Error(`Security reviews: ${r.slug} is listed twice`); slugs.add(r.slug); }
  for (const file of Object.keys(docs)) {
    const slug = file.split('/').at(-2)!;
    if (!slugs.has(slug)) throw new Error(`Security reviews: src/content/security-reports/${slug}/ is in no entry of src/data/securityReviews.json`);
    if (!/\/(report|technical)\.md$/.test(file)) throw new Error(`Security reviews: ${file} is neither report.md nor technical.md`);
  }
}

export const reportPath = (r: SecurityReview) => `/security/reports/${r.slug}`;
export const technicalPath = (r: SecurityReview) => `/security/reports/${r.slug}/technical`;
export const longDate = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
export const bytes = (n: number) => `${n.toLocaleString('en-US')} bytes`;
