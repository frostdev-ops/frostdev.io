export type AnnouncementStatusKind = 'pending' | 'live' | 'info' | 'resolved';

export interface KilnAnnouncement {
  slug: string;
  /** ISO date YYYY-MM-DD */
  date: string;
  statusKind: AnnouncementStatusKind;
  statusLabel: string;
  targetVersion?: string;
  title: string;
  summary: string;
  intro: string[];
  /** When true, shown as a pinned top advisory above the latest release notes on /kiln/announcements. */
  active?: boolean;
}

/**
 * Optional operational advisories (for example, a build delay or urgent player workaround).
 * Regular release notes are generated automatically in src/data/kilnReleaseNotes.json via
 * scripts/kiln-release-notes.mjs and scripts/kiln-release-data.mjs.
 */
export const kilnAnnouncements: KilnAnnouncement[] = [];

export const activeKilnNotices: KilnAnnouncement[] = kilnAnnouncements.filter(
  (notice) => notice.active === true || notice.statusKind === 'pending',
);

export function formatAnnouncementDate(isoDate: string): string {
  return new Date(`${isoDate}T12:00:00Z`).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

/**
 * Renders lightweight inline formatting (`code`, **bold**, and [label](/path|https://...))
 * with strict HTML escaping first.
 */
export function renderAnnouncementInline(text: string): string {
  const escaped = escapeHtml(text);
  const codeSpans: string[] = [];
  const withPlaceholders = escaped.replace(/`([^`]+)`/g, (_match, code: string) => {
    const idx = codeSpans.push(`<code>${code}</code>`) - 1;
    return `\u0000CODE${idx}\u0000`;
  });
  const formatted = withPlaceholders
    .replace(/\[([^\]]+)\]\(((?:\/|https:\/\/)[^)\s]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  return formatted.replace(/\u0000CODE(\d+)\u0000/g, (_match, idx: string) => codeSpans[Number(idx)] ?? '');
}
