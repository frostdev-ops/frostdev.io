---
title: "Damage and attack speed"
nav: "Damage and speed"
description: "Read the parts of a landed hit, change its final damage and crit flag, and set action speed by player and weapon category."
status: "pending"
updated: "2026-12-01"
---

**Since 0.2.0-dev.32.9, mod API 0.2.37.** Add `Combat` to `KilnServices` and declare
`"apiVersion": "0.2.37"` for these APIs. Kiln provides the framework; your mod chooses the formula and speed.
The damage and weapon-category work comes from cykel-far's requests (Kiln issues 172 and 174).

## A hit's parts

`Combat.OnDamageCalculated(handler, priority)` runs once for each game hit that lands: weapon swings, projectiles,
explosions, creature attacks and zone-spell ticks. It sits after the game computes the hit and before
`EntityHurtEvent`. It exposes each stage per `DamageType` as a `DamageVector`:

| Stage | What it holds |
|---|---|
| `Raw` | the weapon or spell's power distributed by type |
| `Base` | raw values with stat scaling, weapon scaling and the attack modifier |
| `Hit` | base plus the game's percent bonuses |
| `PreTarget` | hit plus the crit and backstab, sneak or merciless increments |
| `Susceptible` | after the target's susceptibility |
| `Final` | after armour, before block, immunity, visceral-kill overrides and handlers |

The calculation also exposes crit chance and factor, stat and weapon scaling, attack modifiers and bonuses.
**`Amount` and `Crit` are writable.** The vectors and `Game*` values stay the game's. Higher priorities run first;
each handler sees the previous handler's amount and crit flag. Dispose the returned handle to stop listening;
unloading the mod removes it too.

Register on the tick thread. The handler runs synchronously on a server-world hit-conclusion worker: keep it short,
never block or call tick-thread APIs there. Queue that work with `Context.Scheduler.Post`. The capability is
`combat.damage_calc`; read its reason when unavailable. A joined client's handler is kept but never called.

This does not intercept Kiln's own true-damage `Combat.Damage` or `Kill`, falls, drowning or regeneration. A later
`EntityHurtEvent` cancellation still wins. A target the game makes immune takes zero whatever the handler requests.

## Damage by type and repeated ticks

`DamageCalculation.DamageByType` and **`EntityHurtEvent.DamageByType`** return read-only whole points by type,
plus `Total` and `Unattributed`. They follow the current `Amount` and cancellation. Known final proportions are scaled
with rounding that keeps the total exact; unknown proportions go to `Unattributed`, never a guessed weapon ratio.
These are pending-hit points, not health lost after overkill or a later guard.

Every zone-spell tick that lands raises `EntityHurtEvent`, not just the first. Blizzard's repeated damage is included.

## Attack speed

`ActionSpeed` sets multipliers for melee, bow and tool actions. The server or host decides on the tick thread;
Kiln sends the values to joined Kiln clients. A joined client reads them, but cannot set them.

| Call | Does |
|---|---|
| `SetDefault(kind, multiplier)` / `Set(player, kind, multiplier)` | a mod's default or per-player speed for an `ActionKind` |
| `SetCategoryDefault(category, multiplier)` | a mod's default for one weapon category |
| `SetCategory(player, category, multiplier)` | overrides that mod's category default for one player |
| `GetCategory(player, category)` | the combined category multiplier |
| `GetEffective(player, kind, category)` | the effective kind and category speed |
| `WeaponCategories` / `WeaponCategoryOf(item)` | the game's categories, and the category of a weapon |

Each multiplier is 0.5 to 10; mods' contributions multiply and the result is clamped to that range. Category names come
from the game, not a separate Kiln list. Use their `DisplayName` in a picker. An unknown category changes nothing and
kiln.log says so. Unloading a mod removes its values.

The game's **Heavy Hitter** and **Swift Blades** skills are not ordinary speed multipliers. They hand a combo over to
its next swing earlier; the swing and hit keep their timing. `ActionSpeed.GameComboSpeedOf(player, weapon)` returns
that weapon's `GameComboSpeed`: its `Factor`, swing times and skill nodes. It is a sealed class with get-only properties,
not a record to construct or deconstruct. The result can be null for a weapon with no light-attack combo.

## Evidence and limits

Damage and category speed have dedicated-server lab evidence on builds **27054986 and 26430253**. Hosting-client
damage remains untested in a real game; client hook qualification is static evidence, not a play test.

High melee speeds need care: above 2× Kiln can fill gaps between sampled swing poses on the server. Speeds above about
3–5× on busy servers are untested, and the melee sampler itself still needs real-game confirmation.

Related: [Abilities](/kiln/wiki/abilities), [Events](/kiln/wiki/events), [Player rules](/kiln/wiki/player-rules),
[Current status](/kiln/wiki/status).
