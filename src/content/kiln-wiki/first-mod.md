---
title: "Your first mod"
description: "Make a mod from a template, build it into a test server, change it while the server runs, and test it."
status: "works"
updated: "2026-12-27"
---

Unsure whether you need a project? Start with [Data pack or code?](/kiln/wiki/data-pack-or-code).

## What you need

- The .NET 10 SDK.
- A test server with Kiln, not one people play on. See [Run a server](/kiln/wiki/servers).
- Kiln's packages and the [`kiln` command](/kiln/wiki/cli). Under [Mod authors](/kiln/download#authors) on the download
  page, download the `Kiln.Sdk`, `Kiln.Api` and `Kiln.Templates` packages (and `Kiln.TestKit` for
  [tests without the game](/kiln/wiki/testing#tests-without-the-game)) into one folder, or build the MDK from source.
  The folder holding the `.nupkg` files is the local package "feed". Point `kiln new` at it with `--feed` or `$KILN_FEED`.
  `kiln` is on the same list (`kiln.exe` for Windows); on Linux, run `chmod +x kiln` once.
  Use the full package version (for example, `0.2.0-dev.33.40`), not the API base `0.2.0`.
  For `dotnet` and your IDE, the NuGet source is `https://frostdev.io/kiln/downloads/<version>/sdk/feed/index.json`.
  `kiln new --feed` takes the unpacked local folder, not that URL.
- The [API reference](https://frostdev.io/kiln/api/) of the newest release: every public type and member, with the
  thread and the side it is for, and the modder's guide next to it. Each release's own copy stays at
  `https://frostdev.io/kiln/downloads/<version>/sdk/api/`.

`kiln new` normally installs the templates on first use. If it says no templates match `kiln-mod`, install them once:

```sh
dotnet new install "<feed>/Kiln.Templates.<version>.nupkg"
```

Replace `<feed>` with that folder and `<version>` with the full version in the package filename. Keep the quotes if your path has spaces. Then run the command below with the same feed folder.

## 1. Make the mod

```sh
kiln new mod MyMod --feed "<feed>" --server "<server folder>" --set tests=true
cd MyMod
```

You get a project file, a mod class and a test class. `kiln new --list` shows every template.

## 2. Build it into the server

```sh
kiln build && kiln deploy
kiln run                    # a server the launcher knows; start any other one your own way
```

The mod lands in `<server>/kiln/mods/my-mod/`, and the log says:

```
mod my-mod 0.1.0 loaded in … ms (layout check … ms, assemblies … ms, OnLoad … ms)
```

The split of the load time is new in 0.2.0-dev.29.16.

If it didn't load, the log says why: `kiln logs --mod my-mod`.

## 3. Change it while the server runs

Edit the code, then:

```sh
kiln deploy --reload
```

The server reloads your mod within a second. See [Hot reload](/kiln/wiki/hot-reload).

## 4. Test it

Tests run at server start and after every reload, or with `kiln test`. See [Testing](/kiln/wiki/testing).

## 5. Package it

```sh
kiln pack
```

You get two files next to the build output:

- `my-mod-0.1.0.kiln`: your mod as one read-only file. Players double-click it, drop it on the launcher or pick it with
  **Add mods**. Admins copy it into `kiln/mods` (no unzipping).
- `my-mod-0.1.0.zip`: a release ZIP that holds only that `.kiln`, for a download page such as Nexus.

If your code reads its own files (JSON, icons, models) by path, switch those reads to `Context.Files` before you ship a
`.kiln`. See [Shipping a mod as a .kiln file](/kiln/wiki/packages).

## Without `kiln`

Install the template package once using the command in [What you need](#what-you-need), then scaffold with `dotnet`:

```sh
dotnet new kiln-mod -n MyMod --feed "<feed>" --server "<server folder>" --tests
dotnet build -t:KilnDeploy                                 # add -p:KilnReload=true to reload
dotnet build -t:KilnPack                                   # my-mod-0.1.0.kiln and my-mod-0.1.0.zip
```
