---
title: "The manifest"
description: "kiln.mod.json: id and version, where the mod runs, what players need, boot content, update checks, dependencies and load order."
status: "works"
updated: "2026-12-29"
---

Every mod has a `kiln.mod.json`, at the root of its folder or of its [`.kiln` package](/kiln/wiki/packages): packaging
changes no manifest field. Kiln.Sdk writes it from your project file, or add your own. The build checks it
with the code that loads it, so a manifest that builds is one Kiln accepts.

```jsonc
{
  "id": "my-mod",                 // lower case, digits, . _ -
  "name": "My Mod",
  "version": "1.4.0",
  "apiVersion": "0.2",
  "side": "server",               // server | client | both
  "clients": "none",              // none | kiln | mod
  "dependencies": {
    "sample-lib": "^1.2",
    "extras": { "version": "*", "optional": true }
  },
  "loadAfter": ["some-mod"],
  "incompatible": { "rival": "<3" },
  "entryAssembly": "MyMod.dll",
  "writes": ["Fuel"],             // components written through the game's write tracking
  "boot": true,                   // true | "required": Mod.OnBoot runs before the game starts
  "updates": { "provider": "github", "repository": "me/my-mod" },   // where new versions are published
  "changelog": [{ "version": "1.4.0", "date": "2026-12-07", "notes": ["What changed"] }],   // notes per version
  "tests": { "autoRun": true }
}
```

Comments and trailing commas are allowed.

See [Community libraries](/kiln/wiki/community-libraries#use-another-authors-library) for
`libraries.provides`, `libraries.uses` and the separate switch in `kiln/kiln.json`.

## Where it runs: `side`

| `side` | Loads on |
|---|---|
| `server` (default) | dedicated servers, and the hosted world when a player hosts |
| `client` | the game client only |
| `both` | both |

## What players need: `clients`

| `clients` | A joining player needs | For |
|---|---|---|
| `none` | nothing | server rules, world edits, `"journal": "chat"` quests |
| `kiln` | Kiln: the server sends your definitions | new items from the game's own models |
| `mod` | your mod, from the server's modpack | quests, NPCs, talents, your own files (icons, models, sounds), client code |

When the manifest leaves out `clients`, the default is `none` for `side: server` and `mod` for `side: both`.
Since 0.2.0-dev.33.17, the server leaves a `side: client` mod out of the list for joining players unless it
explicitly says `"clients": "mod"`. Check the built manifest. The SDK can add `clients` for you based on your
code and data, except for client-only mods.

**A mod with its own window that talks to the server over its own channel** declares `"clients": "mod"` (with `side:
both`). A player without the mod, or with another version of it, is then refused at join with the mod named, and the
launcher offers the server's modpack. With `none` that player joins, the window opens, and every action says it is not
connected. Use `none` only when the mod is still useful without its window (chat commands, server logic); then the window
should handle a mismatch itself: when `channel.ReachesServer` is false, compare `Network.Server?.Mods` (each a `NetRemoteMod`
with `Id` and `Version`) with your own and say "the server runs this mod, version X: update it", not a bare "not
connected".

If you **state** `kiln` or `mod`, the server refuses players without Kiln, unless its `modSync` is `off`. The default
doesn't, since many `both` mods work for everyone. For a loaded `side: both` mod that states `"clients": "mod"`, the server
refuses a Kiln player missing that mod by default and names it. Setting `modSync` to `warn` or `off` lets them in. See [Who can join](/kiln/wiki/multiplayer#who-can-join).

## Built for the Gate: `gate`

`"gate": 1` marks a mod built for the [Gate](/kiln/wiki/gate); `0` keeps the old relative-operation base.
Generation 1 stacks relative edits on the value beneath the mod. Generation 0 computes on the game's original value.
Kiln.Sdk writes generation 1 unless the manifest chooses explicitly; `<KilnGate>0</KilnGate>` keeps generation 0.
Without an explicit `gate`, `kilnBuild.api` (or a data-only mod's API lower bound) at least **0.2.33** selects generation 1.
Hosted packages of other loaders stay generation 0. Changing generation on reload waits for a restart for registry edits.

## Registry views: `views`

`"views": "prepare"` is the default. A mod using registry views gets stable values prepared while the game loads.
`"views": "advanced"` skips that preparation for a mod reading only advanced resource views. A later stable read still
works but waits for preparation. Any other value refuses the manifest. See [Registry views](/kiln/wiki/registries#read-anything-views).

## Mod icons: `icon`

Since 0.2.0-dev.32.2, put **mod-icon.png** beside the manifest, or set `"icon": "icons/my-mod.png"` to another PNG
inside the mod folder. Kiln shows it on Mods and Settings in the game and in the launcher; in the launcher's list,
**the icon is the on/off switch**. No Nexus connection is needed. This works for mods of every framework Kiln runs.

Use a **256×256 sRGB PNG**, 8-bit channels and a transparent background. Keep the main silhouette inside the middle
214×214 pixels. Files over 1024 pixels a side or 2 MiB, missing files and invalid PNGs fall back to the framework's emblem.
A manifest icon falls back to mod-icon.png first. A bad icon warns but never refuses the mod.

Paths are relative, use `/`, stay inside the folder and end in `.png`: no `..`, hidden segments, drive or root.
Kiln.Sdk copies mod-icon.png beside the project automatically; `<KilnIcon>icons/my-mod.png</KilnIcon>` chooses another file.
`kiln lint` checks the picture. From C#, `ModIcons.Image` gives its picture to the [UI kit](/kiln/wiki/ui-kit). Inside a
`.kiln` the icon has the same relative name; code that reads the PNG itself uses `Context.Files.ReadAllBytes("icons/mod.png")`
([.kiln packages](/kiln/wiki/packages)).

## When the mod was built: `built`

Since 0.2.0-dev.32.17 Kiln.Sdk writes `"built"` into the **copy** of `kiln.mod.json` that ships with the mod (never into
your source manifest): the newest UTC file time of your built assembly and your project's own `sigdb/client.json` and
`sigdb/server.json`, like `2026-12-01T08:25:00Z`. A build that changes none of them writes the same manifest. With none of
those files the field is left out.

It is an **artifact date, not a compatibility promise**: a rebuilt mod can keep an old date, and old signatures or native
code can work across game updates. Nothing in Kiln refuses or warns about a mod for its date. Don't write it by hand: a
different value in your project's manifest keeps yours with warning `KILN003`, and an invalid value is ignored with `KL103`
in `kiln lint`. An older Kiln logs `unknown key 'built' (ignored)` and loads the mod.

The launcher marks a mod "Built before the game update" only on explicit build lists: a native mod whose `native.json`
`builds` list leaves out the current game exe, or a Flame mod whose signature files are all for older builds. Kiln mods,
managed assemblies and data-only mods are never judged by date. The note never blocks loading.

## Tracked writes: `writes`

Since 0.2.0-dev.27 a mod that changes components with `World.Write` and its kin lists their types in `writes`
([Tracked writes](/kiln/wiki/world-programs#tracked-writes-from-the-tick-thread)). Kiln.Sdk adds the types your code
writes. A `writes` list Kiln can't read still lets the mod load, with a warning; only its tracked writes are refused.

## Boot content: `boot`

Since 0.2.0-dev.28 `"boot": true` makes Kiln run the mod's `Mod.OnBoot` once before the game starts; what it stages is
in the game from the first start ([OnBoot](/kiln/wiki/onboot)). Leave it out (or `false`) for a mod without boot
content. From a project, `<KilnBoot>true</KilnBoot>` writes it.

- `true`: a failure of the mod's boot content leaves this mod, and the mods that require it, out.
- `"required"`: such a failure, or one bad entry in the mod's own files, stops the start (exit code `0x4B01`), with the
  reason in kiln.log and `kiln/state/boot.json`.
- A boot mod loads only with its boot content: one enabled after the start, or whose files or `OnBoot` settings changed
  since, loads at the next start.
- Dedicated servers and, since 0.2.0-dev.29, a player's game (a world they host and a game that joins a server)
  ([Where it runs](/kiln/wiki/onboot#where-it-runs)). With side `both`, the join compares what the boot content made on
  each side ([Settings and joining players](/kiln/wiki/onboot#settings-and-joining-players)).

## Program wraps: `systems`

Since 0.2.0-dev.29 a mod can declare which of the game's programs it replaces, for tools to read:
`"systems": { "replaces": ["fuel_setup"] }`. Nothing reads it yet; the wrap itself is code
([Wrapping the game's programs](/kiln/wiki/world-programs#wrapping-the-games-programs)). `kiln lint` no longer calls
`"writes"` an unknown key.

## Update checks: `updates`

Since 0.2.0-dev.28 `updates` names where new versions of the mod are published. The launcher and
`kiln updates check` read it and show players a notice with a link to the release page
([Mod updates](/kiln/wiki/profiles#mod-updates)). Nothing is downloaded or installed, and nothing in the game reads it.

```jsonc
"updates": {
  "provider": "github",
  "repository": "me/my-mod",            // owner/repo, not a URL
  "tagPattern": "v{version}",           // the release tag (default v{version})
  "asset": "my-mod-{version}.zip",      // the zip's name in a release (optional)
  "channel": "stable"                   // stable (default) | prerelease
}
```

From a project: `<KilnUpdatesRepository>me/my-mod</KilnUpdatesRepository>`, with `KilnUpdatesTagPattern`,
`KilnUpdatesAsset` and `KilnUpdatesChannel`. Tag each release with the manifest's `version`; in a repository of several
mods give each its own prefix (`mods/my-mod/v{version}`). A release made with [`kiln publish`](/kiln/wiki/cli#publishing-a-release)
carries a `kiln-release.json` that tells the check the zip's name, size and checksum and the API version it needs;
with it you can leave out `asset`.

A value Kiln can't read in `updates` is a warning and is ignored: the mod still loads, and `kiln lint` reports it.

## Notes per version: `changelog`

Since 0.2.0-dev.32.28 a mod can say what changed in each version. After a player updates it, the main menu shows the new
notes once ([What's new](/kiln/wiki/kiln-menu#whats-new-after-mod-updates)), and the mod's page in the Kiln menu keeps every
version's notes. The notes ship inside the mod, so they work from a folder, a `.kiln`, Crucible, Nexus or GitHub, and offline.

```jsonc
"version": "1.4.0",
"changelog": [                            // optional; newest first by convention (Kiln sorts it anyway)
  {
    "version": "1.4.0",                   // required: a version, read like "version" (1.2 = 1.2.0)
    "date": "2026-12-07",                 // optional: the release day, yyyy-MM-dd
    "notes": [                            // required: 1 to 30 plain texts, one bullet each
      "Weather presets can be saved per world.",
      "Fixed the clock running fast after a reload."
    ]
  },
  { "version": "1.3.0", "notes": ["First Kiln release."] }
]
```

- **Plain text, one language.** Markup isn't read: `**`, `#` and links show as typed. A leading `- `, `* ` or `• ` is left
  off the bullet. A line break inside a note starts a new line in the same bullet. Write the notes in the language of
  the mod's page.
- **Limits.** An entry's `version` can't be newer than the mod's own; a note is 1 to 500 characters; at most 64 entries
  and 32,768 characters in all are kept, newest first. An entry that breaks a rule is left out with a warning in kiln.log
  and the others are read. **It never refuses a mod**: with no notes Kiln loads it as before.
- **When players see it.** Only after a real update, and only the entries newer than the version they last had (the new
  one included). A mod just installed shows nothing, and neither does the first start with a Kiln that has this
  window: that start only records each mod's version. Players can turn the window off for one mod or for all.
- **kiln lint** says when the newest version has no entry ([KL214](/kiln/wiki/lint#kiln-lint)), and
  [KL103](/kiln/wiki/lint#kiln-lint) says why a `changelog` can't be read.

## Steam messages: `steamMessages`

`"steamMessages": true` lets a C# mod lease Steam peer-to-peer message channels through `SteamMessages` in
Kiln.Network (0.2.0-dev.30.3, mod API 0.2.13). Without it, `SteamMessages.Open` refuses. It is a declaration for
trusted mods, not a sandbox: see [Steam messages](/kiln/wiki/steam-messages). Leave it out unless your mod needs
Steam's own messages; most mods talk over a [channel](/kiln/wiki/network).


## Settings for another mod: `settingsFor`

A Kiln mod that only holds the settings for another package (since 0.2.0-dev.33.7) names it:
`"settingsFor": { "engine": "greeneye", "id": "radiance" }`, from a project
`<KilnSettingsFor>greeneye:radiance</KilnSettingsFor>`. `engine` is the profile's lowercase kind of the other mod and `id`
its exact id. When a player adds them for the first time and has both, the launcher adds them together and lists them as
one entry. It adds no dependency and downloads nothing, and the other mod works without the settings mod.

## What a join changes: `joinEffects`

A mod that changes joining players' characters, or the world at that moment, says so (since 0.2.0-dev.32.27). The
launcher then shows it and asks for a yes before the mod goes onto a server or is switched on:

```jsonc
"joinEffects": {
  "changes": ["characters", "world"],       // one or both
  "description": "What it does to players who join"   // optional; or one text per language, with "en"
}
```

## Versions

`apiVersion` is the mod API you built against. Kiln 0.2.0-dev.33.43 ships mod API **0.2.83** and MDK packs
**0.2.0-dev.33.43**. Use the full version from your MDK pack for `Kiln.Sdk`, not the mod API number.
Older APIs of the same major version load. The running Kiln's
API is `Kiln.Mods.RuntimeApiVersion`.

| Range | Means |
|---|---|
| `^1.2` or `1.2` | up to, not including, 2.0.0 (for 0.x, `^0.2` stops before 0.3) |
| `~1.2` | 1.2.x |
| `=1.2.3` | exactly that |
| `>=1.0 <2` | both conditions |
| `[1.0,2.0)` | Forge-style interval |
| `*` | any |

### Requiring a particular dev build (dev.31+)

For the `kiln` dependency only, a plain range such as `>=0.2.0` also accepts a dev build like `0.2.0-dev.30.8`, as if it were
`0.2.0`. That keeps the release-style requirements of existing mods working, but it can't say "this feature came in
dev.30.9". A range that **names a pre-release** compares the real version instead:

```jsonc
"dependencies": { "kiln": ">=0.2.0-dev.30.9" }    // refuses dev.30.8 and older dev builds
```

| `kiln` range | dev.30.8 | dev.30.9 | dev.31 | 0.2.0 |
|---|---|---|---|---|
| `>=0.2.0` | yes | yes | yes | yes |
| `>=0.2.0-dev.30.9` | **no** | yes | yes | yes |
| `=0.2.0-dev.30.9` (or `[0.2.0-dev.30.9]`): exactly that build | no | yes | no | no |
| `>=0.2.0-dev.30.9 \|\| =0.2.0` | yes | yes | yes | yes |

- A plain `>=0.2.0` still accepts dev builds. Name the dev build you need.
- **Each alternative stands alone.** In `>=0.2.0-dev.30.9 || =0.2.0` the plain second alternative still accepts dev.30.8. Within
  one alternative, every comparator uses the real version if any of them names a pre-release: `>=0.2.0 <0.3.0-dev.1` rejects
  `0.2.0-dev.30.8`.
- Numbers in a pre-release compare by value (dev.30.10 is newer than dev.30.9). Build metadata after a `+` never matters.
- Only the `kiln` dependency works this way. Other dependencies, `incompatible` and `apiVersion` keep their rules.

The SDK writes its own mod API as `"apiVersion"` unless you set `KilnApiVersion`, so a mod built with the 33.40 SDK
declares `"apiVersion": "0.2.81"` and needs Kiln 0.2.0-dev.33.38 or later; a Kiln that is too old refuses it at load
instead of failing at the first call. To keep an older Kiln working, set `KilnApiVersion` to the lowest API your code
needs (`0.2.49` for map layers, `Drops.AddLike` and the spell combat preview; `0.2.51` for `Kiln.Visuals`,
`Ui.DamageNumbers`, `GemDamageEvent`, `Abilities.CauseOf`, `Spawn.OwnerPlayerOf`, linked forge/altar sources and in-place
storage equips; `0.2.80` for the air currents, grapple anchors and new creature members of 0.2.0-dev.33.37; `0.2.81`
for `Content.Buffs.GetSlotBudget`). Under `dependencies`, give players the matching minimum Kiln version.
For example, a mod that needs API `0.2.81` can say `"kiln": ">=0.2.0-dev.33.38"`. A mod that uses something new from
0.2.0-dev.33.42 (API `0.2.82`) says `"kiln": ">=0.2.0-dev.33.42"`, since older versions refuse blocks with the new
fields. Settings texts alone need no newer version. A mod that uses something new from
0.2.0-dev.33.43 (API `0.2.83`) says `"kiln": ">=0.2.0-dev.33.43"`.

**Two builds of one numbered release are the same Kiln** (since 0.2.0-dev.32.24). A release's runtime and SDK can be built
from different commits; the launcher's "needs a newer Kiln" check and `KilnBuild.IsNewerThan` treat `0.2.0-dev.32.23` and
another build of `0.2.0-dev.32.23` as equal whatever their commit times, betas of one version too. Only builds of a working
version (`0.2.0-dev`) still order by their `created` time (the `kilnBuild` stamp the SDK writes; don't write it yourself).

## Load order

Mods load from folders with a `kiln.mod.json` and from `.kiln` packages in `kiln/mods/` (and the profile's own paths). The
manifest's `id`, not the file name, identifies a mod. When a folder and a package declare the same id, **the folder wins**
and the log and Mods page name the skipped package.

Dependencies first, then `loadAfter` and `loadBefore`, then by id. A mod that can't load never stops the others, and
`kiln.log` says why:

```
mod x 1.0.0 not loaded: missing dependency y ^1.0
mod x 1.0.0 not loaded: dependency cycle: x -> y -> x
mod x 1.0.0 skipped: side 'client': not loaded on a server
```

A misspelt key only warns (`unknown key 'dependecies' (ignored)`). `kiln lint` catches it before you build.

## Mods of data only

[Data pack or code?](/kiln/wiki/data-pack-or-code) shows when you can leave out the program. For a finished C# mod, see [From finished mod to release](/kiln/wiki/release-your-mod).

Since dev.22, `entryAssembly` is optional. A folder with a `kiln.mod.json` and a `content/*.json` data pack is a mod with
nothing to run. It has its id, version, dependencies, side and a place in the load order, it shows in the mod list, and
its data packs apply.

```jsonc
// kiln/mods/pack-only/kiln.mod.json, with kiln/mods/pack-only/content/items.json beside it
{ "id": "pack-only", "version": "1.0.0", "apiVersion": "0.2", "side": "both", "clients": "kiln" }
```

```
[host] mod pack-only 1.0.0 loaded in 0.4 ms (data only: no entryAssembly)
```

A key that is there must still name a `.dll` file: an empty `entryAssembly` is refused. A code project still has to name
the assembly it builds (`KILN001`). Before dev.22 Kiln refused a manifest without it, and the folder's data packs were
skipped.
