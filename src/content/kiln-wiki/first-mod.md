---
title: "Your first mod"
description: "Make a mod from a template, build it into a test server, change it while the server runs, and test it."
status: "works"
updated: "2026-12-29"
---

Unsure whether you need a project? Start with [Data pack or code?](/kiln/wiki/data-pack-or-code).

## What you need

- The .NET 10 SDK.
- A test server with Kiln, not one people play on. See [Run a server](/kiln/wiki/servers).
- Kiln's packages and the [`kiln` command](/kiln/wiki/cli). Under [Mod authors](/kiln/download#authors) on the download
  page, download the `Kiln.Sdk`, `Kiln.Api` and `Kiln.Templates` packages (and `Kiln.TestKit` for
  [tests without the game](/kiln/wiki/testing#tests-without-the-game)) into one folder, or build the MDK from source.
  The folder holding the `.nupkg` files is the local package "feed". Point `kiln new` at it with `--feed` or `$KILN_FEED`.
  Download `kiln` from the same list (`kiln.exe` for Windows). On Linux, run `chmod +x kiln` once.
  Put the tool in a folder on your `PATH` so the commands below can find it after you change folders.
  Use the full package version (for example, `0.2.0-dev.33.43`), not the API base `0.2.0`.
  For `dotnet` and your IDE, the NuGet source is `https://frostdev.io/kiln/downloads/<version>/sdk/feed/index.json`.
  Give `kiln new --feed` the full path to the folder containing the intact `.nupkg` files.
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
kiln run                    # for a server the launcher or kilnctl knows
```

If you only have a server folder, start that server as usual after `kiln deploy` instead of running `kiln run`.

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

Check the log for the result of the reload. See [Hot reload](/kiln/wiki/hot-reload).

## 4. Test it

Tests run at server start and after every reload, or with `kiln test`. See [Testing](/kiln/wiki/testing).

## 5. Package it

```sh
kiln pack
```

You get two files next to the build output:

- `my-mod-0.1.0.kiln`: your mod as one read-only file. Players drop it on the launcher or pick it with
  **Add** on **Play**. Admins copy it into `kiln/mods` (no unzipping).
- `my-mod-0.1.0.zip`: a release ZIP that holds only that `.kiln`, for a download page such as Nexus.

If your code reads its own files (JSON, icons, models) by path, switch those reads to `Context.Files` before you ship a
`.kiln`. See [Shipping a mod as a .kiln file](/kiln/wiki/packages).

## Without `kiln`

Install the template package once using the command in [What you need](#what-you-need), then scaffold with `dotnet`:

```sh
dotnet new kiln-mod -n MyMod --feed "<feed>" --server "<server folder>" --tests
cd MyMod
dotnet build -t:KilnDeploy                                 # add -p:KilnReload=true to reload
dotnet build -t:KilnPack                                   # my-mod-0.1.0.kiln and my-mod-0.1.0.zip
```
