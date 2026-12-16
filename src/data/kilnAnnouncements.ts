export type AnnouncementStatusKind = 'pending' | 'live' | 'info' | 'resolved';

export interface AnnouncementChange {
  title: string;
  tag?: string;
  body: string;
}

export interface AnnouncementTip {
  label: string;
  body: string;
}

export interface KilnAnnouncement {
  slug: string;
  /** ISO date YYYY-MM-DD */
  date: string;
  statusKind: AnnouncementStatusKind;
  statusLabel: string;
  targetVersion?: string;
  apiVersion?: string;
  apiNote?: string;
  timingShort?: string;
  title: string;
  summary: string;
  intro: string[];
  changesHeading?: string;
  changesIntro?: string;
  changes?: AnnouncementChange[];
  timing?: {
    heading: string;
    eyebrow: string;
    paragraphs: string[];
  };
  meantimeHeading?: string;
  meantime?: AnnouncementTip[];
}

export const kilnAnnouncements: KilnAnnouncement[] = [
  {
    slug: 'dev-33-9-delay-2026-12-16',
    date: '2026-12-16',
    statusKind: 'pending',
    statusLabel: 'Pending release · Kiln 0.2.0-dev.33.9',
    targetVersion: '0.2.0-dev.33.9',
    apiVersion: '0.2.64',
    apiNote: 'Mod API `0.2.64` is unchanged, so `33.8` mods and the `33.8` SDK stay compatible without rebuilding.',
    timingShort: 'Late Dec 16 or Dec 17',
    title: 'Sorry for the delay on Kiln 0.2.0-dev.33.9',
    summary:
      'A power outage knocked our build machine offline while 0.2.0-dev.33.9 was mid-build. The fixes are committed and ready to sign and publish as soon as power returns.',
    intro: [
      'Sorry for the wait on Kiln `0.2.0-dev.33.9`, especially if you have been running into frame hitches or mods failing to load on `33.8`.',
      'A power outage knocked the home build machine offline while `33.9` was mid-build. Because the launcher’s auto-update signing key lives on that machine, we can’t finish signing and pushing the release remotely while away.',
    ],
    changesHeading: 'What’s built and waiting in 0.2.0-dev.33.9',
    changesIntro:
      'Everything below is already built and committed, waiting only for the build machine to come back online for final signing and publishing:',
    changes: [
      {
        title: 'Smoother gameplay and fewer frame hitches',
        body:
          'Fixes periodic freezes caused by runtime drop-table re-evaluations and synchronous registry reports, paired with a runtime-wide performance pass: streaming `RegistryReads` to eliminate GC freezes, idle native and managed hook gating, lock-free UI and appearance snapshots, off-tick control polling, solo-host sync skip, a `ModAttribution` fix, batched world-load commits, and store scan fixes.',
      },
      {
        title: 'Boot-phase `.kiln` mods loading reliably again',
        body:
          'Fixes the `33.7`/`33.8` preflight regression that could skip `.kiln` mods declaring boot or service capabilities, including **Grounding Hook Expanded**.',
      },
      {
        title: 'Two-way skill tree bridges',
        tag: '#323',
        body:
          'Learned mod skill section nodes now open linked game skills on the SKILLS page and stay intact through respecs, joins, and login repairs, with live bridge state synced to joined clients.',
      },
      {
        title: '4× larger shared player storage',
        body:
          'Raises shared player storage (`kiln.items.storage`) from 256 to 1,024 slots per player (32 per mod, 128 storages, and a 128 KiB saved/offline limit with chunked sync) and shows per-mod usage when a limit is hit.',
      },
      {
        title: 'Paired settings companions',
        tag: '#317',
        body:
          'Gameplay mods and their `settingsFor` companion entries now appear as a single entry on both Desktop and Steam Deck.',
      },
      {
        title: 'Runtime parts, safer imports & clean-ups',
        tag: '#316',
        body:
          'Adds the Runtime **Change parts** editor, an import guard and Doctor check stopping Kiln runtime or server zips from being imported into the Mods Library, a Windows system DLL allowlist (`bcryptprimitives.dll`), clearer ShroudForge/EML Doctor copy, an idle `mods.json` write fix, and updated docs and credits (`#322`).',
      },
    ],
    timing: {
      heading: 'Best-guess timing',
      eyebrow: 'When it should ship',
      paragraphs: [
        'Our best guess right now is **late tonight (Wednesday, December 16)** or **tomorrow morning or afternoon (Thursday, December 17)**, as soon as power returns and the build PC is back online to finish signing and publishing.',
        'Once it is live, direct launchers will pick up the update automatically and Nexus Mods will be updated right after.',
      ],
    },
    meantimeHeading: 'In the meantime',
    meantime: [
      {
        label: 'Mod not loading on 33.8',
        body:
          'If **Grounding Hook Expanded** (or another boot-phase `.kiln` mod) won’t load on `33.8`, staying on `0.2.0-dev.33.6` works smoothly until `33.9` ships.',
      },
      {
        label: 'Release pings & support',
        body:
          'Join the [Kiln Discord](/kiln/discord) if you want a ping as soon as `33.9` goes live or need a hand with a setup issue.',
      },
      {
        label: 'Current builds & plans',
        body:
          'Check [Download Kiln](/kiln/download) for current release files and checksums, or see what else is coming on the [Roadmap](/kiln/roadmap).',
      },
    ],
  },
];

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
