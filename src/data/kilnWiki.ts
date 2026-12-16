import { kilnWikiSections } from './kiln.ts';

type Section = typeof kilnWikiSections[number];
export type TopicId = Section['id'];
export type Slug = Section['pages'][number];
type Chapter = { title: string; pages: Slug[] };
export type Topic = { id: TopicId; title: string; pages: readonly Slug[]; chapters: Chapter[] };

// Name the first article in each chapter. Inserting a new page in kiln.ts keeps the following chapters intact.
const chapterStarts: Partial<Record<Slug, string>> = {
  'quick-start': 'Getting started', modpacks: 'Joining and compatibility',
  'data-pack-or-code': 'Writing a mod', 'world-programs': 'Programs and packages',
  multiplayer: 'Multiplayer and input', 'data-packs': 'Data and registries',
  blocks: 'Items and storage', creatures: 'Creatures', abilities: 'Abilities and progression',
  'mod-values': 'Quests and characters', 'world-blocks': 'Building and stations', 'build-edits': 'World and player rules',
  'game-ui': 'Interface and camera', visuals: 'Visuals and sound',
  'dev-kit': 'Setup and tools', catalogs: 'Testing and iteration',
};

export const topics: Topic[] = kilnWikiSections.map((section) => {
  const chapters: Chapter[] = [];
  for (const slug of section.pages) {
    const title = chapterStarts[slug];
    if (title || !chapters.length) chapters.push({ title: title ?? section.title, pages: [] });
    chapters[chapters.length - 1].pages.push(slug);
  }
  return { ...section, chapters };
});

export const topicFor = (id: TopicId) => topics.find((topic) => topic.id === id)!;
/** The chooser itself. The bare /kiln/wiki reopens a returning reader's path. */
export const homeUrl = '/kiln/wiki#/';
export const topicUrl = (id: TopicId) => `/kiln/wiki/topics/${id}`;
export const articleUrl = (slug: Slug, path?: string) => `/kiln/wiki/${slug}${path ? '?path=' + path : ''}`;

interface ReadingPath {
  id: string;
  label: string;
  step: string;
  group: 'players' | 'modding' | 'crucible' | 'servers';
  related?: TopicId[];
  items: [slug: Slug, outcome: string][];
  extras: Slug[];
}

export const paths: ReadingPath[] = [
  {
    id: 'play', label: 'I play with mods', step: 'Play', group: 'players',
    items: [
      ['quick-start', 'Install Kiln and check that Enshrouded loaded your first mod.'],
      ['profiles', 'Switch mods on or off and save a set you can return to.'],
      ['backups', 'Protect a modded world before changing your setup.'],
      ['modpacks', 'Check what a server requires and install its modpack.'],
      ['kiln-menu', 'Open the in-game menu and change a mod’s settings.'],
      ['launcher-notices', 'Find out why a mod failed to start and where to get help.'],
    ],
    extras: ['install', 'crucible-install', 'debugging'],
  },
  {
    id: 'make', label: 'I make mods', step: 'Make mods', group: 'modding',
    related: ['devkit', 'gameplay', 'looks', 'reference'],
    items: [
      ['data-pack-or-code', 'Choose a tool for your idea and find a starting example.'],
      ['data-packs', 'For data edits, pick the items to change and set their values.'],
      ['code-mods', 'For code, respond to a player joining or typing a command.'],
      ['manifest', 'Declare where your mod runs and which other mods it needs.'],
      ['testing', 'Check your changes with a repeatable test before you share them.'],
      ['packages', 'Read files inside a .kiln package and keep saved data outside it.'],
      ['release-your-mod', 'Test the download as a player and publish that ZIP on GitHub.'],
    ],
    extras: [
      'first-mod', 'hot-reload', 'debugging', 'hooks',
      // 'share-a-game-function', // Extend Kiln
    ],
  },
  {
    id: 'packs', label: 'I make modpacks', step: 'Make modpacks', group: 'crucible',
    items: [
      ['first-modpack', 'Publish a pack by link and install a player copy with its code.'],
      ['profiles', 'Check the versions in your pack’s profile and roll back a mod if a test fails.'],
      ['crucible-install', 'Help friends install from a link or file and choose optional mods.'],
      ['update-a-modpack', 'Test a change, publish the next version and check what players keep.'],
      ['crucible-website', 'Check the credits and version history on your pack’s web page.'],
    ],
    extras: ['pack-studio', 'crucible-share', 'backups', 'modpacks'],
  },
  {
    id: 'host', label: 'Running a server?', step: 'Servers', group: 'servers',
    items: [
      ['first-modded-server', 'Run one mod on a Steam server and check that a friend joined.'],
      ['backups', 'Check what gets backed up before you disable mods on a server.'],
      ['servers', 'Manage server mods and choose who can join.'],
      ['modpacks', 'Set up the pack players need and understand a refused join.'],
      ['permissions', 'Decide who can use each admin or mod command.'],
      ['admin-pages', 'Inspect a running server and manage it from the launcher.'],
    ],
    extras: ['dedicated-servers', 'server-characters', 'debugging'],
  },
];

export function validateWiki(files: ReadonlySet<string>) {
  const pages = new Set<string>(topics.flatMap((topic) => topic.pages));
  for (const slug of files) {
    if (!pages.has(slug)) throw new Error(`Kiln wiki: ${slug}.md is in no section`);
    if (slug === 'topics' || slug === 'paths') throw new Error(`Kiln wiki: reserved directory ${slug}`);
  }
  for (const path of paths) {
    const seen = new Set<string>();
    for (const slug of [...path.items.map(([slug]) => slug), ...path.extras]) {
      if (!files.has(slug)) throw new Error(`Kiln wiki: ${path.label} needs ${slug}.md`);
      if (seen.has(slug)) throw new Error(`Kiln wiki: ${path.label} repeats ${slug}`);
      seen.add(slug);
    }
  }
  for (const slug of pages) if (!files.has(slug)) throw new Error(`Kiln wiki: no ${slug}.md`);
}

export function readingMinutes(source: string) {
  const body = source.replace(/<!--[\s\S]*?-->/g, '').replace(/^!\[.*$/gm, '');
  return Math.max(1, Math.round(body.trim().split(/\s+/).length / 220));
}
