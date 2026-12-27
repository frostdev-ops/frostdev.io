---
title: "Lint and analyzers"
nav: "Lint and analyzers"
description: "kiln lint checks your mod's JSON before the game has to. The analyzers catch thread and hot-reload mistakes in your C#."
status: "works"
updated: "2026-12-27"
---

## kiln lint

Checks each file against its schema, in the JSON dialect its reader accepts, plus what a schema can't: ids across mods, game
references, the manifest against the mod's content, cook recipes, licences.

```sh
kiln lint                                   # the current folder
kiln lint MyMod/content/items.json          # one file, with the rest of its mod
kiln lint --json MyMod                      # for tools
kiln lint --profile <folder> MyMod          # check against other mods
kiln lint --min-severity warning --off KL601 MyMod
kiln lint --list-rules
```

```text
MyMod/kiln.mod.json:8:3: warning KL103: "dependecies": unknown key (Kiln.Host ignores it and logs a warning); did you mean "dependencies"?
kiln lint: 0 error(s), 1 warning(s), 0 info(s) in 1 file(s); no game-data catalog (kiln catalog build)
```

Exit code 1 means errors; warnings don't fail. Many findings carry a fix, which [VS Code](/kiln/wiki/vscode) offers as a quick fix.
A Kiln.Sdk project's manifest is read from its build output, so build once first.

| Codes | Check |
|---|---|
| KL0xx | reading the file |
| KL1xx | the schema |
| KL2xx | the manifest against the mod's content, such as `clients` |
| KL3xx | ids, GUIDs and names |
| KL4xx | game references (needs a [catalog](/kiln/wiki/catalogs)) |
| KL5xx | files, assets and cook recipes, and `KL507` (below) |
| KL6xx | licences and what may be shipped |

New in 0.2.0-dev.29: KL334 checks [building-material pools](/kiln/wiki/blocks#building-material-pools) (a material of a
mod you don't declare as a dependency, a wall shape with a roof pool), KL340 a
[`run` native](/kiln/wiki/blocks#a-block-effect-that-runs-your-native) whose parameter binds to nothing, and lint checks
`"world"` in `kiln.programs.json`. `"writes"` in `kiln.mod.json` is no longer called an unknown key.

New in 0.2.0-dev.30.3: KL408 warns about a [recipe's water](/kiln/wiki/data-packs#a-recipes-water) that won't do what it
looks like: an input naming the game's old Water canteen item (`Food_T1_raw_hydration_Water_Pouch_Filled_DEPRECATED`,
which a craft takes as an item, never as tank water), water at a factory station without a tank (it never starts the
recipe), or more water a craft than the station's tank holds. Crafting menus take water from the player and the base, so
they get no warning.

```text
content/recipes.json:5:9: warning KL408: recipe "MyMod_Tea" takes "Food_T1_raw_hydration_Water_Pouch_Filled_DEPRECATED", the game's old Water canteen item, as an ingredient: a craft takes 2 of that item, never water from the station's tank. For the station's tank water, remove this input and give the recipe "water": 2 (water charges a craft)
```

New in 0.2.0-dev.32.23: **KL507** reads your `*.cs` files (not executing anything) and warns when `File` or `Directory` is
used on a path rooted in `Context.Info.Directory`, directly or through a simple local alias such as `using F =
System.IO.File`. That works in a mod folder and cannot read a [`.kiln` package](/kiln/wiki/packages): read your own files
through `Context.Files`, and keep writable state under `Context.DataDirectory`. It is an advisory check, not C# analysis:
paths built in a helper, passed between methods or found by reflection can be missed. It never blocks a build or a pack;
switch it off with `--off package-file-path`. A single source file can be linted with its mod's context, also from an editor
buffer (`--stdin --stdin-path Mod.cs`).

```text
Mod.cs:12:9: warning KL507: File/Directory access to the mod's own folder will not read a .kiln package: use Context.Files for package-relative reads, and Context.DataDirectory for writable state
```

New in 0.2.0-dev.32.28: **KL214** (info) says when a manifest has a [`changelog`](/kiln/wiki/manifest#notes-per-version-changelog)
but no entry for its own `version`: players who update to that version see no notes in the What's new window. A
manifest without a `changelog` never gets it, and one whose `changelog` can't be read at all gets KL103 instead, saying
why. Fix: add an entry for the version you publish.

```text
kiln.mod.json:3:14: info KL214: the changelog has no entry for version 1.4.0: players who update to it see no notes (add {"version": "1.4.0", "notes": [...]} to "changelog")
```

The known-items check also counts the items your `blocks/*.json` make. In a data pack such an item is named
`<mod-id>.<block-key>` (also in `item:` look references), not its display name or the bare block key. An ability with an
`item` defines `<mod-id>.<ability-key>.item`. Blueprints, building and terrain materials, building tools with their brushes
and placed things with `provides` get their item only once the game's world tables hold their entry, from the first start;
the lint can't know the game build, so it counts them as made.

Since 0.2.0-dev.33.31 **KL327** reports a model file or clip that an animation or body block names and that is not
there, and **KL314** is an error where the game is certain to leave the block out. `kiln pack` does not pack a mod with
one of these errors, unless you pass `--allow-left-out`.

## C# analyzers

Kiln.Sdk runs these over every mod, in `dotnet build` and live in your editor. The main ones:

| Id | Catches |
|---|---|
| `KILN101` | a tick-thread API called off the tick thread |
| `KILN102` | `async void` |
| `KILN103` | a process-wide event handler never removed |
| `KILN104` | a mod object stored in process-wide state |
| `KILN105` | a blocking call on the game thread |
| `KILN106` | a thread, timer, watcher, socket or subscription never released |
| `KILN107` | Retired in dev.33.7. Native APIs no longer need a manifest flag. |
| `KILN108` | a service used but not listed in `KilnServices`. Since 0.2.0-dev.29.16 a mod that lists `Stations` instead of `Blocks` no longer gets a false KILN108 for `BaseIdChange` |
| `KILN110`, `KILN111`, `KILN112` | invalid or duplicate block names (**error**), unknown names or wrong block kinds, and `clients` too low for the blocks (**error**) |
| `KILN120` | a Kiln result (`IKilnResult`, for example from `Items.Equip` or `NoClip.Set`) that nobody reads |
| `KILN121` | a call that needs a capability, with no check of it first and no `catch` of `KilnUnavailableException` |
| `KILN122`, `KILN123` | registry entry points declared without a real `OnRegistry` override; zero, `Manual` or unknown automatic points ([Registries](/kiln/wiki/registries)) |
| `KILN124`, `KILN125` | info only, since 0.2.0-dev.32: an old data path (a data pack section, a resource patch, `ContentEntry`) or Native-tier code (a hook or memory write by address) that a [registry](/kiln/wiki/new-registries) field covers; the hint names the field and never refuses a mod |
| `KILN140`, `KILN141` | info: game memory or component access outside the Gate; a relative content/data-pack operation in a Gate-generation-1 mod now starts from the value beneath it |
| `KILN190` to `KILN193`, `KILN198` | game-id generator diagnostics: the local catalog and generated constants |
| `KILN194` | **error**: a path the game does not have |
| `KILN195`, `KILN196` | a config name no game program declares; writing an identity field or name |
| `KILN197` | **error**: a typed field used on an entry of another section |
| `KILN199` | **error**: a `Replication.Extension<T>` value type outside its supported rule |
| `KL213` | a registry-only data pack whose `clients` differs from what its fields need ([Registries](/kiln/wiki/registries#what-players-see-clients)) |
| `KILN034` | **error**: an `OnBoot` that never runs (no `"boot"` in kiln.mod.json and no `<KilnBoot>`), or the run-time `Blocks.Define` in boot code |
| `KILN035` | a tick, world or service API in boot code (`OnBoot`) |
| `KILN036` | **error**: a `[Query]` struct or a generated native the build can't reserve or write (two structs with one key, more than 32 programs in a file, a name too long) |
| `KILN037` | a hand-written `impact/natives.json` entry replaced by a generated one |
| `KILN109` | a client-world `EcsPrograms.TryBind` called off the game's main thread |
| `KILN170` to `KILN174` | an `[ImpactNative]` method the generator can't make (not static, a parameter or return type no native takes, a name used twice), or a project without a Kiln.Abilities that has it |
| `KILN180` to `KILN182` | a typed-hook descriptor the Kiln.Sigs generator can't use, descriptors without `Hooks` in `KilnServices`, a sigdb file that isn't JSON |

```csharp
Task.Run(async () =>
{
    var json = await Http.GetStringAsync(url);
    Chat.Broadcast(json);                  // KILN101: runs on a thread-pool thread
});
```

The fix: `Context.Scheduler.Post(() => Chat.Broadcast(json));`.

**KILN120 and KILN121** (new in 0.2.0-dev.27) follow [the contract](/kiln/wiki/code-mods#when-a-call-cannot-work). For
KILN120, check `result.Ok`, or write `_ = ...` to drop a result on purpose; the code fix offers both. For KILN121, ask
`Capabilities.Is("row")` (or the service's own guard property) before the call, catch `KilnUnavailableException`, or
mark the calling member `[RequiresCapability("row")]`. A check inside a helper of your own isn't followed. Switch the
rule off with `dotnet_diagnostic.KILN121.severity = none`.

**KILN034 and KILN035** (0.2.0-dev.28) are for [boot mods](/kiln/wiki/onboot). For KILN034, add `"boot": true` to
kiln.mod.json or `<KilnBoot>true</KilnBoot>` to a project without its own kiln.mod.json, or move the code to `OnLoad`;
stage blocks with `BootDefinitions.For(boot).Define(...)` instead of `Blocks.Define`. KILN035 leaves
`Config.Register<T>()` and reading its `Value` alone, and reports writing a setting (`Set`, `TrySet`, `Save`), `Reload`,
a `Changed` handler and `Config.RegisterWorld` there.

The rules new in 0.2.0-dev.29 belong to [world programs and wraps](/kiln/wiki/world-programs) (KILN036, KILN109),
[same-step natives](/kiln/wiki/impact#natives-that-answer-in-the-same-step) (KILN036, KILN037, KILN170 to KILN174) and
[typed hooks](/kiln/wiki/hooks#typed-hooks-and-calls) (KILN180 to KILN182). `KILNX028`, the experimental mark on
dev.28's capacity types, is gone: `NoWarn KILNX028` is no longer needed.

**New warnings in existing code** (0.2.0-dev.29.18). KILN105 now also reports blocking waits (`Wait()`, `.Result`,
`GetAwaiter().GetResult()`, `Thread.Sleep`) in `[Command]` methods, `Commands.Register` and `Executes` handlers and
`Chat.Received` handlers: commands run on the server tick, and a blocking wait there freezes the server. Warnings only:
a build stops only if your mod raised their severity.

Adjust rules in `.editorconfig` (`dotnet_diagnostic.KILN105.severity = error`, or `none`), or with
`#pragma warning disable KILN101`. `<KilnAnalyzers>false</KilnAnalyzers>` turns them off. They can't see everything, so
`reload-test` still finds real leaks.

## Experimental APIs

`KILNX031` covers registries (since 0.2.0-dev.32.25 also `Drops.AddLike`). `KILNX033` covers the rebuilt game-look UI, its
widgets, menu sections, mod icons and `UiKit` with its stepper, item picker and window keys. `KILNX034` (0.2.0-dev.32.25)
covers the numbers of the [spell combat preview](/kiln/wiki/abilities#spell-combat-preview). They require an explicit
opt-in while the APIs settle; this does not claim real-game verification.
To use the UI surface, add `<NoWarn>$(NoWarn);KILNX033</NoWarn>` to the project. For registries use the same form
with `KILNX031`, and for the spell preview `KILNX034`.

## Manifest checks

The SDK's MSBuild checks use `KILN001` to `KILN032` (with further build checks such as `KILN036` and `KILN037`).
The manifest checks include: `KILN001` invalid (names the field), `KILN002` wrong `entryAssembly`,
`KILN003` a warning (unknown key, short version, a hand-written `built` that is not this build's), `KILN004` unknown service.
