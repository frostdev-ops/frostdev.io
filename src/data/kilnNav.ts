import { kilnApi, kilnSource } from './kiln';

export interface KilnNavLink {
  label: string;
  href: string;
  matchPrefix?: boolean;
  external?: boolean;
}

export interface KilnNavGroup {
  id: string;
  title: string;
  links: readonly KilnNavLink[];
}

/** Primary Kiln links in the KilnLayout desktop header. */
export const kilnPrimaryNav: readonly KilnNavLink[] = [
  { label: 'Download', href: '/kiln/download', matchPrefix: true },
  { label: 'Wiki', href: '/kiln/wiki', matchPrefix: true },
  { label: 'Roadmap', href: '/kiln/roadmap' },
  { label: 'Updates', href: '/kiln/announcements' },
  { label: 'Build', href: '/kiln/build' },
  { label: 'Crucible', href: '/kiln/crucible', matchPrefix: true },
  { label: 'Discord', href: '/kiln/discord' },
];

/** Compact Kiln top-level links in the WikiLayout desktop header alongside "Browse topics". */
export const wikiTopNav: readonly KilnNavLink[] = [
  { label: 'Home', href: '/kiln' },
  { label: 'Download', href: '/kiln/download', matchPrefix: true },
  { label: 'Roadmap', href: '/kiln/roadmap' },
  { label: 'Updates', href: '/kiln/announcements' },
  { label: 'Build', href: '/kiln/build' },
  { label: 'Crucible', href: '/kiln/crucible', matchPrefix: true },
];

/**
 * Kiln links in the wiki Directory modal (.siteLinks).
 * Keep the first four labels/URLs intact: e2e/wiki.spec.ts checks Kiln home, Download, Discord, API reference.
 */
export const wikiDirectorySiteLinks: readonly KilnNavLink[] = [
  { label: 'Kiln home', href: '/kiln' },
  { label: 'Download', href: '/kiln/download' },
  { label: 'Discord', href: '/kiln/discord' },
  { label: 'API reference', href: kilnApi },
  { label: 'Roadmap', href: '/kiln/roadmap' },
  { label: 'Announcements', href: '/kiln/announcements' },
  { label: 'Live build', href: '/kiln/build' },
  { label: 'Crucible', href: '/kiln/crucible' },
];

/** Grouped Kiln links for the mobile slide-over drawer in KilnLayout. */
export const kilnDrawerGroups: readonly KilnNavGroup[] = [
  {
    id: 'kiln',
    title: 'Kiln',
    links: [
      { label: 'Kiln home', href: '/kiln' },
      { label: 'Download', href: '/kiln/download', matchPrefix: true },
      { label: 'Wiki', href: '/kiln/wiki', matchPrefix: true },
      { label: 'Roadmap', href: '/kiln/roadmap' },
      { label: 'Announcements', href: '/kiln/announcements' },
      { label: 'Live build', href: '/kiln/build' },
      { label: 'Crucible', href: '/kiln/crucible', matchPrefix: true },
    ],
  },
  {
    id: 'tools',
    title: 'Tools & reference',
    links: [
      { label: 'Agent skill', href: '/kiln/agents' },
      { label: 'Data Pack Generator', href: '/kiln/datapack-generator' },
      { label: 'More Spells', href: '/kiln/morespells' },
      { label: 'API reference', href: kilnApi },
    ],
  },
  {
    id: 'community',
    title: 'Community & legal',
    links: [
      { label: 'Discord', href: '/kiln/discord' },
      { label: 'Privacy', href: '/kiln/privacy' },
      { label: 'Terms', href: '/kiln/terms' },
    ],
  },
];

/** Unified Kiln footer links for KilnLayout. */
export const kilnFooterLinks: readonly KilnNavLink[] = [
  { label: 'Kiln home', href: '/kiln' },
  { label: 'Download Kiln', href: '/kiln/download' },
  { label: 'Wiki', href: '/kiln/wiki' },
  { label: 'Roadmap', href: '/kiln/roadmap' },
  { label: 'Announcements', href: '/kiln/announcements' },
  { label: 'Live build', href: '/kiln/build' },
  { label: 'Crucible', href: '/kiln/crucible' },
  { label: 'Data Pack Generator', href: '/kiln/datapack-generator' },
  { label: 'Agent skill', href: '/kiln/agents' },
  { label: 'More Spells', href: '/kiln/morespells' },
  { label: 'API reference', href: kilnApi },
  { label: 'Kiln on GitHub', href: kilnSource, external: true },
  { label: 'Discord', href: '/kiln/discord' },
  { label: 'Privacy', href: '/kiln/privacy' },
  { label: 'Terms', href: '/kiln/terms' },
];

/** Kiln footer links for WikiLayout (preserves all wiki footer links + Announcements and Live build). */
export const wikiFooterKilnLinks: readonly KilnNavLink[] = [
  { label: 'Kiln home', href: '/kiln' },
  { label: 'Download Kiln', href: '/kiln/download' },
  { label: 'Crucible', href: '/kiln/crucible' },
  { label: 'Data Pack Generator', href: '/kiln/datapack-generator' },
  { label: 'Roadmap', href: '/kiln/roadmap' },
  { label: 'Announcements', href: '/kiln/announcements' },
  { label: 'Live build', href: '/kiln/build' },
  { label: 'What works today', href: '/kiln/wiki/status' },
  { label: 'Kiln on GitHub', href: kilnSource, external: true },
  { label: 'Discord', href: '/kiln/discord' },
];

/** Shared Frostdev footer links used in both WikiLayout and KilnLayout. */
export function frostdevFooterLinks(year = new Date().getFullYear()): readonly KilnNavLink[] {
  return [
    { label: `© ${year} Frostdev`, href: '/' },
    { label: 'Projects', href: '/#projects' },
    { label: 'Guides', href: '/guides' },
    { label: 'Sign in ↗', href: '/login' },
    { label: 'GitHub', href: 'https://github.com/frostdev-ops', external: true },
    { label: 'Support us on Ko-fi', href: 'https://ko-fi.com/frostdev_ops', external: true },
    { label: 'Security', href: '/security' },
    { label: 'Privacy', href: '/privacy' },
    { label: 'Contact', href: 'mailto:admin@frostdev.io' },
  ];
}

/** True when a nav link corresponds to the active page path. */
export function isNavActive(link: Pick<KilnNavLink, 'href' | 'matchPrefix'>, currentPath: string): boolean {
  const path = currentPath.length > 1 && currentPath.endsWith('/') ? currentPath.slice(0, -1) : currentPath;
  const href = link.href.length > 1 && link.href.endsWith('/') ? link.href.slice(0, -1) : link.href;
  if (path === href) return true;
  return Boolean(link.matchPrefix && path.startsWith(`${href}/`));
}
