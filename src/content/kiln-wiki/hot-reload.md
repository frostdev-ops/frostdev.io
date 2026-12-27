---
title: "Hot reload"
description: "Reload a mod in a running server in about a second: what it keeps, what it drops, and how to check it unloads cleanly."
status: "works"
updated: "2026-12-27"
---

```sh
kiln deploy --reload       # or: dotnet build -t:KilnDeploy -p:KilnReload=true
```

The server unloads the mod and its dependents, loads the new files, and loads everything again in order, in about a second. A mod
not loaded yet gets loaded.

Since 0.2.0-dev.33.23 a reload first reads the new `kiln.mod.json` of the mod and of the mods that depend on it. When this
game or server can never load one of them (an unreadable file, an `apiVersion` or `kiln` range this Kiln is not in, a
feature that is off), nothing is unloaded and the reply says why. A missing dependency, an incompatible mod or an
`OnLoad` that throws is found after the unload, so it leaves the mod unloaded: fix it and `reload <id>` again.

## The control folder

A running server takes commands as files: write `kiln/control/<name>.cmd`, read `kiln/control/<name>.result.json`.

```sh
echo "reload my-mod" > kiln/control/r.cmd
cat kiln/control/r.result.json
```

| Command | Does |
|---|---|
| `mods` | every mod's state, errors, dependencies and cost per step |
| `load <folder>` | load `kiln/mods/<folder>` |
| `unload <id>` | unload it and its dependents |
| `reload <id>` | reload it from disk |
| `reload-test <id> <n>` | reload n times, then check nothing kept the old copies alive |
| `test <id>` | run its tests |
| `gc` | collect unloaded mods; how many are still alive |

The admin **Mods** page has the same buttons.

## What a reload keeps

| Kept | Gone |
|---|---|
| saved data (`WorldData`, `PlayerData`, `CharacterData`, `EntityData`) | static fields and the old mod instance |
| config files | threads and timers you started, unless you stop them |
| | changes to content, game data and creatures: your new code puts them back |

The Gate keeps a mod's live holds and memory writes through a hot reload (since 0.2.0-dev.32). Removing the mod later
still puts those values back. This is separate from content registrations that your new code must register again.

## Unload cleanly

Kiln removes what you registered through it. Since 0.2.0-dev.32.25 that includes a mod's creature AI handlers and
creature changes, its death guards, its sounds and its screen effects, so the reloaded mod can set them up again right
away instead of the old copy keeping its place.
These keep the old copy in memory:

- threads, timers, sockets and open files: stop or close them in `OnUnload`;
- your objects held outside your mod, such as a static event on a .NET type.

[The analyzers](/kiln/wiki/lint) flag many of these. Run `reload-test my-mod 10` to catch the rest.
