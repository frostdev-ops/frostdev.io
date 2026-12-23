// The palette's commands: places and actions around Kiln, found by name like any page. Commands that depend on the
// page (jump between a wiki page and its API services) are added by the palette from the page it is on.
// the version only (a named import keeps the rest of the release file out of the bundle)
import { version } from '../data/kilnRelease.json';
import type { Command } from './search.ts';

export const KILN_VERSION: string = version;
const FEED = `https://frostdev.io/kiln/downloads/${KILN_VERSION}/sdk/feed/index.json`;
export const TEMPLATE_INSTALL = `dotnet new install Kiln.Templates::${KILN_VERSION} --add-source ${FEED}`;

export function commands(site: 'wiki' | 'api', recents: boolean): Command[] {
  const list: Command[] = [
    { id: 'ask', title: 'Ask Kiln AI', summary: 'Ask a question about Kiln and get an answer from the wiki and API reference, with sources.', keywords: 'ai chat assistant glm question help', icon: 'spark', action: 'chat' },
    { id: 'why', title: 'Why use Kiln', summary: 'How Kiln helps mods keep up with game updates, and what it offers from JSON data packs to C# and multiplayer.', keywords: 'why kiln benefits updates comparison share author safety multiplayer', url: '/kiln/why', icon: 'spark' },
    { id: 'download', title: 'Download the Kiln Launcher', summary: `Kiln ${KILN_VERSION} for Windows and Linux, plus the server, runtime and SDK downloads.`, keywords: 'install launcher setup windows linux appimage deb exe get', url: '/kiln/download', icon: 'download' },
    site === 'wiki'
      ? { id: 'api', title: 'Open the API reference', summary: 'Every public type and member of the newest release, with the modder’s guide.', keywords: 'api reference docs docfx types members sdk jump switch', url: '/kiln/api/', icon: 'swap' }
      : { id: 'wiki', title: 'Open the Kiln wiki', summary: 'Guides for players, server admins and modders.', keywords: 'wiki docs guides help jump switch', url: '/kiln/wiki', icon: 'swap' },
    { id: 'first-mod', title: 'Make your first mod', summary: 'Make a mod from a template, build it into a test server and change it while it runs.', keywords: 'start tutorial template new mod modding begin', url: '/kiln/wiki/first-mod', icon: 'book' },
    { id: 'template', title: 'Copy the template install command', summary: 'Installs Kiln’s project templates (dotnet new kiln-mod) from this release’s NuGet feed.', keywords: 'mdk sdk dotnet new templates nuget feed install copy command', icon: 'copy', action: 'copy', meta: TEMPLATE_INSTALL },
    { id: 'feed', title: 'Copy the NuGet feed URL', summary: 'The package source for dotnet and your IDE, for this release.', keywords: 'mdk sdk nuget feed source package copy url', icon: 'copy', action: 'copy', meta: FEED },
    { id: 'discord', title: 'Join the Kiln Discord', summary: 'Help, news and mod authors. Opens Discord.', keywords: 'discord chat community support help server', url: 'https://discord.gg/7pjr8SMTfU', icon: 'discord', external: true },
    { id: 'bug', title: 'Report a bug on GitHub', summary: 'Open an issue in Kiln’s repository. Opens GitHub.', keywords: 'bug issue report github problem crash feature request', url: 'https://github.com/frostdev-ops/kiln/issues/new/choose', icon: 'bug', external: true },
    { id: 'roadmap', title: 'Roadmap', summary: 'What Kiln is working on next, and what shipped.', keywords: 'roadmap plans next features upcoming changelog', url: '/kiln/roadmap', icon: 'map' },
    { id: 'crucible', title: 'Crucible modpacks', summary: 'Find, share and install modpacks.', keywords: 'crucible modpacks packs share browse', url: '/kiln/crucible', icon: 'flask' },
    { id: 'datapack', title: 'Data Pack Generator', summary: 'Make a data pack in the browser: items, recipes, loot and more, without code.', keywords: 'data pack generator datapack json maker no code', url: '/kiln/datapack-generator', icon: 'package' },
    { id: 'effect-builder', title: 'Effect Builder', summary: 'Put visual effects together in 3D in the browser and take them into your mod.', keywords: 'effect builder vfx visual effects particles glimmerfx 3d maker spell magic', url: '/kiln/effect-builder', icon: 'flask' },
    { id: 'status', title: 'What works today', summary: 'Kiln’s status page: every feature and how far along it is.', keywords: 'status features works known issues', url: '/kiln/wiki/status', icon: 'pulse' },
  ];
  if (recents) list.push({ id: 'clear', title: 'Clear recent pages', summary: 'Forget the pages you opened from the palette (kept in this browser only).', keywords: 'clear recent history forget', icon: 'clock', action: 'clear' });
  return list;
}

/** Example questions for Kiln AI on the empty palette. */
export const EXAMPLES = [
  'How do I add a new item with a recipe?',
  'What runs on the server and what on the client?',
  'How do I hook a game function?',
];
