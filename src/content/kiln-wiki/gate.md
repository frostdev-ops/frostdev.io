---
title: "The Gate: who owns a change"
nav: "The Gate"
description: "How Kiln owns, saves and removes mods' live changes, how generations affect stacking, and where the Conflicts page explains them."
status: "pending"
updated: "2026-12-01"
---

**Since 0.2.0-dev.32, mod API 0.2.33.** The Gate is Kiln's path to live game values: a creature's health, a character's
level, a sword's durability, the time of day or a world setting. Kiln's services bind those values to the game;
mods state what they want, with an owner, rather than each service keeping a different rule for removal.

## What it means for you

- **Changes are saved with the world.** A mod's writes and holds come back after a restart, including records for
  players who were offline. Gear's held values stay with it across leaving and returning.
- **Removing a mod removes its live changes.** Time, weather, world settings, flame level, clock speed and memory
  writes revert by default. A mod may explicitly keep a write as plain game data. For an offline character, removal
  waits until that character joins.
- **Kiln does not overwrite an unrelated later change to undo a write.** It checks the current value first; when it
  has drifted, it leaves that value and reports why. Remaining mods' holds are recomposed.
- **A mod that fails to load keeps its records set aside**, neither applied nor undone for that session.
- **Hot reload keeps ownership.** Reloading retains held and written values; removing the mod later still reverts
  them. A server stop is not mod removal.
- **Hosted loaders count too.** EMF, SET, Shroudtopia, Greeneye and ShroudForge changes carry their package's owner.
  Their supported changes appear in Conflicts and revert on removal, not as one anonymous loader's work.
- **Client-owned changes stay local.** Camera, UI, audio and local marker changes are not shared world writes.

This is not a promise that every action is reversible: giving an item or applying a terrain overlay still follows
that action's contract. See [World edits](/kiln/wiki/world-edits) for saved terrain changes.

## The Conflicts page

The [Kiln menu](/kiln/wiki/kiln-menu)'s Conflicts section and the launcher's server Conflicts page explain what mods
hold or change, which value wins and why. They include registries, event writers, memory writes, assets and hosted
packages. Memory rows identify the owner and kind, not an address.

Rows use names such as **Wood Logs**, never an id line under the name. Hover for the Kiln id, or enable
**Show Kiln ids**. The filter accepts either. One unreadable part does not hide the rest; the page counts omitted rows.

## Generations

Generation decides the base of relative operations in registry edits, data packs and `Content.*` calls.

| | Generation 0: built before the Gate | Generation 1: built for it |
|---|---|---|
| Base | the game's own value | the value beneath the mod, other mods included |
| ×4 on logs whose game stack is 250, after another mod sets 2000 | 1000 | 8000 |

Generation-1 layers sit above generation-0 layers. Hosted packages are generation 0. A generation-1 registry operation
can request the game's base explicitly: `{"mul": 4, "base": "game"}`.

Kiln.Sdk writes `"gate": 1` and `kilnBuild.api`, unless the manifest explicitly sets `gate`.
`<KilnGate>0</KilnGate>` keeps the old base. Without an explicit choice, API 0.2.33 is the switch; see
[Built for the Gate](/kiln/wiki/manifest#built-for-the-gate-gate). `KILN141` points out relative operations whose base
changes on rebuilding. Changing generation during hot reload takes effect for registry edits at the next game start.

## From C#

`Kiln.Gate` is experimental (`KILNX032`). Opt in with `<NoWarn>$(NoWarn);KILNX032</NoWarn>`.
A `GateField<T>` identifies the value; a `GateKey` identifies the creature, character, item, holder or world.

| Call | Purpose |
|---|---|
| `Gate.Read` | read the composed value |
| `Gate.Write` | queue a one-time write and receive a ticket |
| `Gate.Hold` | pin a value, or keep it within bounds until released |
| `Gate.Act` | request a supported action through the game's own code |
| `Gate.Report` / `Gate.Journal` | inspect ownership, outcomes and one field's history |

Read a ticket's result: a queued request is not proof it applied. Refusals have stable `gate:` reasons. A min-health
hold is not invulnerability: the game may kill between Gate turns. Use `Combat.SetInvulnerable` for that.
A joined client's shared-value request applies only if a server mod accepts it. Client-owned kinds are refused on
a dedicated server.

For native memory outside a registry field, prefer `GateRaw.Write` or `GateRaw.Patch`: writes carry an owner and journal
and revert on removal. `KILN140` flags writes outside the Gate. Registry fields are preferable to build-specific addresses.

## Not yet seen in a real game

The Gate passed host tests and dedicated-server labs with bots. A bot is not a game client. The 32.x notes still leave
HUD holds, pinned levels, weather re-arming, gear holds after restart/rejoin, removal for offline players, failed-mod
parking, hot reload, other loaders' attribution and joined-client views and requests unverified in a real game.

Related: [Mod values](/kiln/wiki/mod-values), [Registries](/kiln/wiki/registries),
[Hooks and patches](/kiln/wiki/hooks) and [Current status](/kiln/wiki/status).
