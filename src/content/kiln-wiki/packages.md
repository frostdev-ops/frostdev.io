---
title: "Shipping a mod as a .kiln file"
nav: ".kiln packages"
description: "One read-only file per mod: kiln pack, the release ZIP, deploying one, reading your own files through Context.Files, and keeping saved state outside the package."
status: "works"
updated: "2026-12-29"
---

> **New in 0.2.0-dev.32.23 (mod API 0.2.47).** Built and tested on test servers and in the launcher's own tests.
> Opening a `.kiln` by double-click in Explorer or Finder is untried. Version 0.2.0-dev.32.25 fixed models and
> materials in a `.kiln`.

A `.kiln` file is one Kiln mod in one file: an ordinary ZIP with `kiln.mod.json` at its root and no enclosing folder.
It works beside the mod folders you know. **Folder mods stay supported for good** and stay the way to work: the
develop-and-reload loop still copies a folder.

A package changes nothing in your manifest. It is a way to hand over a mod, not a signature or a trust badge: there is no
package signing, and mod code runs inside the game, so install only mods whose authors you trust.

A `.kiln` is **not** a `.kilnpack`. A `.kilnpack` is a [Crucible](/kiln/wiki/crucible-share) modpack; a `.kiln` is a
single mod. Renaming a modpack, a native plugin or any other ZIP to `.kiln` does not make it a Kiln mod: a managed
`kiln.mod.json` at the root is required.

Ready to share it? [From finished mod to release](/kiln/wiki/release-your-mod) covers a player test and a GitHub upload.

## Make one

```sh
kiln pack -c Release
dotnet build -c Release -t:KilnPack     # the same, without the kiln command
```

A C# mod gets two files:

- `<id>-<version>.kiln`: the mod. Players add it to the launcher; admins copy it into `kiln/mods/`.
- `<id>-<version>.zip`: the release ZIP for a site such as Nexus. It holds only that one `.kiln`.

`kiln pack --json` gives `package` for the `.kiln` and `zip` for the release ZIP. `KilnPackageOutputPath` picks the output
folder; a relative path is relative to the project, wherever you run the build from. A native project still makes its
folder-layout ZIP and no `.kiln`.

What goes in:

- Everything the build copies for a mod folder, including what the build **bakes** (`blocks/generated/<id>.json`,
  `quests/generated/…`): the pack step runs after the build has finished.
- Your data folders as usual (`KilnModFolders`), and symbols (`.pdb`) for debugging.
- With the default folders, compiled shaders (`shaders/**/*.spv` except `*.linked.spv`, since 0.2.0-dev.33.27)
  and `textures/**/*.png` (since 0.2.0-dev.33.40).
- The texts `locales/*.json` (since 0.2.0-dev.33.42). For an older SDK, add
  `<None Include="locales/**" CopyToOutputDirectory="PreserveNewest" />` to the project.
- Since 0.2.0-dev.33.40 the build also looks in the mod's output JSON for files to copy from anywhere in the project.
  It looks for PNG, GLB, glTF, WAV, FLAC, OGG and MP3 files. Keep files named only in C# in a data folder.
  A missing material PNG gives warning `KILN049`.
- Not files cooked from the player's own game. `KilnPackExclude` leaves out `assets/cooked/**` by default: those are made on
  each player's machine by the launcher's cook, never inside the `.kiln`. A dedicated server started from the launcher or
  with `kilnctl` should make them itself since 0.2.0-dev.33.43; otherwise run
  `kiln cook <server>/kiln/mods/<id>.kiln --game <server>` there. Ship `assets/assets.json`, `assets/cook.json` and
  `blocks/*.materials.json` as your own cook writes them.
- Not the player's settings, state or caches. Keep those out of the build output you pack.

Packing stops with `KILN047` when the package would hold files made from the game's own models (since
0.2.0-dev.33.34). `kiln pack` also stops when the game would leave blocks of your mod out; `--allow-left-out` packs it
all the same (since 0.2.0-dev.33.31).

Since 0.2.0-dev.33.43 packing checks the free space first and keeps the last good package until the new one is
complete. With .NET SDK 10.0.1xx, `WarningsAsErrors=KILN049` should now stop the package too. Before, the build failed
but the `.kiln` was still written.

`kiln publish --project` uses the release ZIP and audits the mod inside it. The publisher still leaves out `.pdb` files, so
for a release you publish this way set `KilnPackExclude` to `assets/cooked/**;**/*.pdb`.

## Try one while you develop

```sh
kiln deploy --package --server <folder>            # copies <id>.kiln instead of a folder
kiln deploy --package --reload --server <folder>
dotnet build -t:KilnDeploy -p:KilnServer=<folder> -p:KilnDeployPackage=true
```

Plain `kiln deploy` still copies a folder. Package deployment replaces `<server>/kiln/mods/<id>.kiln` and **leaves an existing
development folder alone**. If a folder and a package have the same mod id, **the folder wins**, and the log and the Mods
page say so. Move the development folder aside to load its package. A package's file name need not match its id: the
manifest decides.

## What players and admins do

- **Players:** drop the `.kiln` on the launcher or pick it with **Add** on **Play**. It follows the normal
  install into the active profile. Folder mods and packages show together on the Mods page. Updating a package keeps the
  player's settings and saved mod data.
- **Admins:** copy the `.kiln` into the server's `kiln/mods/`. To update, replace the file rather than leaving two
  versions together. Switching off a package that the launcher synced moves it to `kiln/disabled/kiln/`.
- **Reload:** `reload <id>` finds a package by its manifest id and reloads the mods that depend on it. A package that
  fails to read keeps the running copy and reports why.

## Read your own files with `Context.Files`

In a package, `Context.Info.Directory` is no folder of unpacked files: it is the installed folder **or the `.kiln` file
name**. Code that reads your own JSON, icons or models with `File`, `Directory` or a path built from it works for a folder
and breaks for a package. `Context.Files` is the same read-only view of the mod's files for both:

```csharp
using var stream = Context.Files.Open("blocks/example.json");
byte[] icon = Context.Files.ReadAllBytes("icons/example.png");
bool there = Context.Files.Exists("locales/en.json");
foreach (string path in Context.Files.Enumerate("blocks"))
    Context.Log.Info(path);
```

| Call | Does |
|---|---|
| `Open(path)` | a readable stream; dispose it |
| `ReadAllBytes(path)` | the file's bytes |
| `Exists(path)` | true for a file (not a folder) |
| `Enumerate(folder)` | every file under it, relative to the mod root, recursive, in ordinal order; `""` lists the whole mod; a missing folder gives an empty list |

Paths are relative to the manifest's root, use `/`, and must match the spelling and case. Absolute paths, `..`, Windows
device names and stream names are no file paths in a mod. A missing file throws `FileNotFoundException`; a bad path throws
`ArgumentException`. A package view reads the snapshot taken when the mod loaded.

Before and after, for a mod that read its own files by path:

```csharp
// Needs an unpacked folder:
var scaled = File.ReadAllBytes(Path.Combine(Context.Info.Directory, "blocks/shaper-scaled.json"));
// Works in a folder and in a .kiln:
var scaled2 = Context.Files.ReadAllBytes("blocks/shaper-scaled.json");
```

`kiln lint` warns about the first form (**KL507**, [Lint](/kiln/wiki/lint)). It is a check of your source, not proof that
every helper or dependency is package-ready, and it never stops you building or packing. A folder mod needs no change
until you choose to ship a package. `Context.Files` is in `Kiln.Api` since mod API 0.2.47 (Kiln 0.2.0-dev.32.23).

## Keep saved state outside the package

A package is never written to. Put:

- **settings** in Kiln's [config system](/kiln/wiki/code-mods#configs) (`kiln/config/<id>…`);
- **state, caches and runtime bakes** under `Context.DataDirectory` (`kiln/data/<id>/`, or the profile's data folder when it
  has one).

```csharp
Directory.CreateDirectory(Context.DataDirectory);
File.WriteAllBytes(Path.Combine(Context.DataDirectory, "cache.json"), cacheBytes);
```

An update or a reload of the package leaves both alone. Never write into the `.kiln` itself or into the folder Kiln
unpacks it into for the game's own readers.

## Good to know

- The identity Kiln compares for a mod's required version (a `kdh1:` hash) comes from the files **inside** the package, not
  from the ZIP's bytes, so how you compress it does not matter.
- Removing a `.kiln` from the folder while the game runs keeps the running copy until you unload it or restart.
- Since 0.2.0-dev.33.43 the launcher accepts up to 64 GiB a file when unpacking a `.zip`, `.7z` or `.rar` or importing
  a folder, and a folder may hold 128 GiB. An archive may unpack to 128 times its packed size, but always to 4 GiB and
  never to more than 128 GiB. Loose DLLs, ASI files and manifests such as `kiln.mod.json` keep a limit of 512 MiB
  each. The launcher checks the free space first.
- The game and a dedicated server read a whole `.kiln` into memory, so it must be under 2 GiB. The launcher can keep a
  larger one and put it in a modpack, but the game can't load it yet.
- Boot content and side changes keep their usual restart rules. A package that opts into [boot content](/kiln/wiki/onboot)
  is prepared before the game starts, like a folder.
- **Windows exFAT and FAT32 drives** (since **0.2.0-dev.32.30**): Kiln loads `.kiln` packages on exFAT and FAT32 volumes
  (using file-identity fallbacks that work without NTFS-only file IDs), while operations that require hard links into
  the game folder still require an NTFS volume and explain clearly if the drive is exFAT or FAT32.

See [The manifest](/kiln/wiki/manifest), [The kiln command](/kiln/wiki/cli) and [The dev kit](/kiln/wiki/dev-kit).
