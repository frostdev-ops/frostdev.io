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
    slug: 'dev-33-9-live-2026-12-16',
    date: '2026-12-16',
    statusKind: 'live',
    statusLabel: 'Live now · Kiln 0.2.0-dev.33.9',
    targetVersion: '0.2.0-dev.33.9',
    apiVersion: '0.2.64',
    apiNote: 'Mod API `0.2.64` is unchanged, so `33.8` mods and the `33.8` SDK stay compatible without rebuilding.',
    title: 'Kiln 0.2.0-dev.33.9 is live',
    summary:
      'Power is back on the build machine and Kiln 0.2.0-dev.33.9 is now signed, verified, and live with runtime hitch fixes, the boot-phase mod loading fix, two-way skill bridges, and 4× larger shared player storage.',
    intro: [
      'Thank you for bearing with us during today’s power outage — power is back, and **Kiln `0.2.0-dev.33.9` is now live**.',
      'Direct Kiln Launchers will pick up the update automatically, and every installer, server package, and SHA-256 checksum is up on [Download Kiln](/kiln/download).',
    ],
    changesHeading: 'What’s in Kiln 0.2.0-dev.33.9',
    changesIntro:
      'Everything from the delayed build is now signed and published:',
    changes: [
      {
        title: 'Smoother gameplay and fewer frame hitches',
        body:
          'Fixes periodic hitches from runtime drop-table re-evaluations and synchronous registry reports, paired with a runtime-wide performance pass: streaming `RegistryReads` to eliminate GC freezes, idle native and managed hook gating, lock-free UI and appearance snapshots, off-tick control polling, solo-host sync skip, a `ModAttribution` fix, batched world-load commits, and store scan fixes. Thanks to RuinousRaccoon for the report and A/B testing.',
      },
      {
        title: 'Boot-phase `.kiln` mods loading reliably again',
        body:
          'Fixes the `33.7`/`33.8` package preflight regression that could skip `.kiln` mods declaring boot or service capabilities, including **Grounding Hook Expanded**. Thanks to AFKpioneer for the report.',
      },
      {
        title: 'Two-way skill tree bridges',
        tag: '#323',
        body:
          'Learned shadow skill section nodes now open linked game skills on the SKILLS page and survive respecs, joins, and login repairs, with live bridge state synced to joined clients. Thanks to cykel-far for reporting `#323`.',
      },
      {
        title: '4× larger shared player storage',
        body:
          'Raises shared player storage (`kiln.items.storage`) from 256 to 1,024 slots per player (32 per mod, 128 storages, and a 128 KiB saved/offline limit with chunked sync) and lists per-mod slot usage when full. Thanks to Gaby for the feedback.',
      },
      {
        title: 'Paired settings companions',
        tag: '#317',
        body:
          'Gameplay mods and their `settingsFor` companions now appear as a single player-facing entry on both Desktop and Steam Deck, with persisted opt-outs and matching CLI support.',
      },
      {
        title: 'Runtime parts, safer imports & clean-ups',
        tag: '#316',
        body:
          'Adds **Change parts** on the Runtime page, blocks importing Kiln runtime DLLs into the Mods Library with a matching Doctor check (thanks to Toni), allowlists Windows system DLLs in mixed inventories (`bcryptprimitives.dll`) and clarifies ShroudForge/EML Doctor advice (thanks to readyaimpow), stops idle `mods.json` writes, and updates docs and credits (`#322`).',
      },
    ],
    meantimeHeading: 'How to update',
    meantime: [
      {
        label: 'Kiln Launcher (auto-update)',
        body:
          'Open the Kiln Launcher to update to `0.2.0-dev.33.9` automatically, or grab the latest Windows installer, Linux AppImage, or `.deb` on [Download Kiln](/kiln/download).',
      },
      {
        label: 'Dedicated servers & manual installs',
        body:
          'Server packs, standalone runtime archives, and full SHA-256 checksums are ready on [Download Kiln](/kiln/download#server).',
      },
      {
        label: 'Feedback & full changelog',
        body:
          'Read the full release notes on the [Roadmap](/kiln/roadmap) or drop by the [Kiln Discord](/kiln/discord) if you run into any trouble.',
      },
    ],
  },
  {
    slug: 'dev-33-9-delay-2026-12-16',
    date: '2026-12-16',
    statusKind: 'resolved',
    statusLabel: 'Resolved · 0.2.0-dev.33.9 is now live',
    title: 'Delay notice for Kiln 0.2.0-dev.33.9 (resolved)',
    summary:
      'Earlier today a power outage knocked our home build machine offline while 0.2.0-dev.33.9 was mid-build. Power has returned and 0.2.0-dev.33.9 is now signed, verified, and live above.',
    intro: [
      'Earlier today a power outage knocked the home build machine offline while `0.2.0-dev.33.9` was mid-build. Power has returned and `0.2.0-dev.33.9` is now live.',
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
