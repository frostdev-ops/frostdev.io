import indexData from '../data/kilnReleaseNotes.json' with { type: 'json' };

export type ReleaseSectionKind = 'players' | 'servers' | 'authors' | 'fixed' | 'pending' | 'known' | 'other';

export interface ReleaseTag {
  label: string;
  href?: string;
}

export interface ReleaseListItem {
  lead?: string;
  tags?: ReleaseTag[];
  body: string;
  children?: ReleaseListItem[];
}

export type ReleaseBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'subheading'; id: string; text: string }
  | { type: 'code'; lang: string; code: string }
  | { type: 'list'; items: ReleaseListItem[] };

export interface ReleaseSection {
  id: string;
  kind: ReleaseSectionKind;
  title: string;
  blocks: ReleaseBlock[];
}

export interface ReleaseSummary {
  version: string;
  id: string;
  short: string;
  series: string;
  seriesLabel: string;
  patch: boolean;
  beta?: boolean;
  date: string | null;
  title: string;
  summary: string;
  apiVersion?: string;
  apiUnchanged?: boolean;
  changeCount: number;
  sectionKinds: ReleaseSectionKind[];
  highlights: string[];
  githubUrl: string;
}

export interface ReleaseDetail extends ReleaseSummary {
  lead: string[];
  sections: ReleaseSection[];
}

export interface ReleaseSeriesMeta {
  id: string;
  label: string;
  count: number;
  latest: string;
  latestId: string;
  latestDate: string | null;
  oldest: string;
  oldestDate: string | null;
}

export interface ReleaseSeriesBundle {
  series: string;
  label: string;
  count: number;
  releases: Record<string, ReleaseDetail>;
}

export interface ReleaseNotesIndex {
  latestVersion: string;
  latestId: string;
  totalCount: number;
  series: ReleaseSeriesMeta[];
  releases: ReleaseSummary[];
}

const rawIndex = indexData as unknown as ReleaseNotesIndex;
const seriesModules = import.meta.glob<{ default: ReleaseSeriesBundle }>('../data/kiln-release-notes/*.json', {
  eager: true,
});

const seriesMap = new Map<string, ReleaseSeriesBundle>();
const detailById = new Map<string, ReleaseDetail>();
const detailByVersion = new Map<string, ReleaseDetail>();

for (const mod of Object.values(seriesModules)) {
  const bundle = (mod.default ?? mod) as ReleaseSeriesBundle;
  if (!bundle?.series || !bundle.releases) continue;
  seriesMap.set(bundle.series, bundle);
  for (const [id, detail] of Object.entries(bundle.releases)) {
    detailById.set(id, detail);
    detailByVersion.set(detail.version, detail);
  }
}

export const releaseNotesIndex: ReleaseNotesIndex = rawIndex;
export const allReleaseSummaries: readonly ReleaseSummary[] = rawIndex.releases;
export const releaseSeries: readonly ReleaseSeriesMeta[] = rawIndex.series;
export const latestReleaseSummary: ReleaseSummary = rawIndex.releases[0];
export const latestReleaseDetail: ReleaseDetail = (() => {
  const detail = detailById.get(rawIndex.latestId);
  if (!detail) {
    throw new Error(`kilnReleaseNotes: missing detail for latest release ${rawIndex.latestId}`);
  }
  return detail;
})();

const seenIds = new Set<string>();
for (const entry of allReleaseSummaries) {
  if (seenIds.has(entry.id)) {
    throw new Error(`kilnReleaseNotes: duplicate release id "${entry.id}"`);
  }
  seenIds.add(entry.id);
  if (!detailById.has(entry.id)) {
    throw new Error(`kilnReleaseNotes: release "${entry.id}" missing from series bundle "${entry.series}"`);
  }
}

/** Converts a Kiln version (e.g. "0.2.0-dev.33.9") to its release-notes route slug ("dev-33-9"). */
export function releaseIdFromVersion(version: string): string {
  const match = /^\d+\.\d+\.\d+-(.+)$/.exec(version.trim());
  const short = match ? match[1] : version.trim();
  return short.replaceAll('.', '-');
}

export function releaseNotesPath(versionOrId: string): string {
  const id = /^\d+\.\d+\.\d+/.test(versionOrId) ? releaseIdFromVersion(versionOrId) : versionOrId;
  return `/kiln/announcements/${id}`;
}

export function releaseNotesUrl(versionOrId: string): string {
  return `https://frostdev.io${releaseNotesPath(versionOrId)}`;
}

export function hasReleaseNotes(versionOrId: string): boolean {
  return detailById.has(versionOrId) || detailByVersion.has(versionOrId);
}

export function getReleaseDetail(idOrVersion: string): ReleaseDetail | undefined {
  return detailById.get(idOrVersion) ?? detailByVersion.get(idOrVersion);
}

export function getSeriesBundle(seriesId: string): ReleaseSeriesBundle | undefined {
  return seriesMap.get(seriesId);
}

export function getAdjacentReleases(id: string): { newer: ReleaseSummary | null; older: ReleaseSummary | null } {
  const idx = allReleaseSummaries.findIndex((r) => r.id === id);
  if (idx === -1) return { newer: null, older: null };
  return {
    newer: idx > 0 ? allReleaseSummaries[idx - 1] : null,
    older: idx + 1 < allReleaseSummaries.length ? allReleaseSummaries[idx + 1] : null,
  };
}

export function formatReleaseDate(isoDate: string | null | undefined): string {
  if (!isoDate) return 'Early access';
  return new Date(`${isoDate}T12:00:00Z`).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatReleaseDateShort(isoDate: string | null | undefined): string {
  if (!isoDate) return 'Early access';
  return new Date(`${isoDate}T12:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function escapeReleaseHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

/**
 * Renders safe inline Markdown (`code`, [label](/path|https://...), **bold**, *italic*)
 * with strict HTML escaping first.
 */
export function renderReleaseInline(text: string): string {
  const escaped = escapeReleaseHtml(text);
  const tokens: string[] = [];
  const stash = (html: string) => {
    const idx = tokens.push(html) - 1;
    return `\u0000TOK${idx}\u0000`;
  };

  let out = escaped.replace(/`([^`]+)`/g, (_m, code: string) => stash(`<code>${code}</code>`));
  out = out.replace(/\[([^\]]+)\]\(((?:\/|#|https:\/\/)[^)\s]+)\)/g, (_m, label: string, href: string) => {
    const attrs = href.startsWith('https://') ? ' rel="noopener noreferrer"' : '';
    return stash(`<a href="${href}"${attrs}>${label}</a>`);
  });
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,;:!?]|$)/g, '$1<em>$2</em>');

  return out.replace(/\u0000TOK(\d+)\u0000/g, (_m, idx: string) => tokens[Number(idx)] ?? '');
}
