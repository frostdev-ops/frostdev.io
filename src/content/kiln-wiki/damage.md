---
title: "Damage and attack speed"
nav: "Damage and speed"
description: "Read the parts of a landed hit, change its final damage and crit flag, and set action speed by player and weapon category."
status: "works"
updated: "2026-12-28"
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

A blow that you cancel comes again in every step it lasts. Since 0.2.0-dev.33.31 `EntityHurtEvent.IsRepeat` marks those,
so ask it before you count a blow, play a sound or take a cost. To end a blow instead, set `Amount` to 0 and don't cancel.
On your own creature with `hitShapes`, `HitShapeName` and `HitShapeDamageFactor` say which part was hit
(see [a creature with its own model](/kiln/wiki/creatures#a-creature-with-its-own-model)).

## Hit with one damage kind

Since 0.2.0-dev.33.23 (mod API 0.2.71) `Combat.DamageOfKind` deals the game's own hit of one kind, not Kiln's true
damage. The target's resistance applies, and its armour where the game armours that kind (not poison or lightning).
The game should show the damage number and handle kill credit and hit events as usual. Kiln's tests checked
the calculation offline. The result against an armoured target has not been checked in a real game.

```csharp
if (!Capabilities.Is("kiln.combat")) return;
HitResult hit = await Combat.DamageOfKind(target, 40, DamageType.Fire, attacker,
    new DamageOptions { Blockable = true });      // Blockable and BlockFrom: since 0.2.0-dev.33.31
if (hit.Blocked) Log.Info("they blocked it");
```

In a block, damage can also take a share of the target's maximum health, with a cap and its own numbers for elites and
bosses: `"damage": { "poison": 6, "maxHealthShare": { "poison": 0.02 }, "maxHealthCap": 80, "boss": { "maxHealthCap": 40 } }`.
A spell's or a weapon's own item damage can't take a share. See
[blocks](https://frostdev.io/kiln/api/modding/blocks.html).

## Downed players and revives

Since 0.2.0-dev.33.23 `Players.IsDowned(player)` says whether a player is down, and `Players.Revive` stands them up with the
game's own revive. `PlayerDownedEvent`, `PlayerRevivedEvent` and `PlayerGaveUpEvent` report it. In a block, the effect
`"revives": { "health": 0.5 }` should revive the downed players it reaches. A revive from a mod has not been checked
in a real game yet.

```csharp
if (Capabilities.Is(Players.ReviveCapability) && Players.IsDowned(friend))
{
    PlayerReviveResult r = await Players.Revive(friend, 0.5f, reviver: helper);   // half health
    if (!r.Ok) Log.Info(r.Reason ?? "not revived");
}
```

## Landed hits and heals: `EntityDamagedEvent` and `EntityHealEvent`

Since **0.2.0-dev.32.30** (mod API **0.2.51**):

- **Unheld `EntityDamagedEvent`**: subscribing to `EntityDamagedEvent` (or [`GemDamageEvent`](/kiln/wiki/gems)) without
  subscribing to a holding combat event (`EntityHurtEvent`, `EntityHealEvent`, `EntityKnockbackEvent` or
  `EntityFallEvent`) no longer forces Kiln's 1-step hit hold, installing lightweight `kiln.combat.damage` read links for
  `ProgramId` and `DamageByType` without attaching `Combat.OnDamageCalculated`.
- **`EntityDamagedEvent` details**: exposes `ImpactId`, `ProgramId` (`0` for `Combat.Damage` true damage), `DamageByType`
  (`DamageAmounts` scaled from post-armour proportions to actual health lost `Amount` including overkill clamping; `0` when
  `Amount <= 0` or `Healing`; `Unattributed` for `Combat.Damage`), and `OwnerPlayer` (also available with `ProgramId` on
  `PendingHitEvent`, resolved through `Spawn.OwnerPlayerOf` and read-only gem attribution, plus snapshotted hit-cause
  attribution when [`Abilities.EnableOwnerResolution()`](/kiln/wiki/abilities#watch-and-adjust-hits) or `Abilities.CauseOf`
  is active, or `EntityId.None`).
- **`EntityHealEvent` effective healing**: adds `HealthAfter`, `EffectiveAmount` (actual health gained up to `HealthMax`),
  and `Overheal` (healing above `HealthMax`), recomputed if `Amount` or `Cancel()` changes.

## Server vs. joined client

All combat events (`EntityHurtEvent`, `EntityDamagedEvent`, `EntityHealEvent`, `EntityKnockbackEvent`, `EntityFallEvent`,
`EntityDeathEvent`, `PlayerRespawnEvent`, `EntityDropsEvent`) and `Combat.OnDamageCalculated` run on the **server or local
host only**. Handlers registered on a joined client never fire.

| What a joined client mod needs | Where to get it |
|---|---|
| Edit, hide or read floating damage numbers on screen | [`Ui.DamageNumbers`](/kiln/wiki/game-ui#floating-damage-numbers-uidamagenumbers) (`Kiln.Ui`, client only) |
| Read or replace the local player's health, stamina and mana bars | [`Ui.Values.Hud`](/kiln/wiki/game-ui#values-in-the-games-own-ui) (`Kiln.Ui`, client only) |
| Receive server-calculated hit totals, combat meters or cause breakdowns | Send summaries from server handlers over [`Kiln.Network`](/kiln/wiki/network), or opt into `kiln:gemdmg` for [gem damage attribution](/kiln/wiki/gems) |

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

## Blocks, parries and combo timing

Since 0.2.0-dev.33.42. Not seen in a real fight yet.

- `HitBlockedEvent` (with `GuardBroken`) says a guard took a hit; `AttackParriedEvent` says an attack was parried. Both
  come one step after, on servers and hosts, and change nothing. A blocked hit raises no `EntityDamagedEvent`.
  `Combat.Status.Blocks` and `.Parries` say whether this game version can be read.
- `ComboHandover` sets how soon a player's next combo swing may start, per player, weapon category, item and trigger.
  The swing keeps its speed. 1 is the game's timing and a smaller number is sooner. The server or host sets it; a player
  on an older Kiln may see their own swings look slightly off. Capability `combat.combo_handover`.

```csharp
Events.On<HitBlockedEvent>(e => Log.Info($"blocked, guard broken: {e.GuardBroken}"));
ComboHandover.Set(player.Entity, 0.75);      // server: the next swing may start sooner
```

All calls: [Kiln.Combat](https://frostdev.io/kiln/api/api/services/Kiln.Combat.html).

## Limits

`Combat.SetInvulnerable` on a player stays with that player number until your mod ends it. End it when the player leaves.

High melee speeds need care: above 2× Kiln can fill gaps between sampled swing poses on the server. Speeds above about
3–5× on busy servers are untested.

Related: [Abilities](/kiln/wiki/abilities), [Events](/kiln/wiki/events), [Player rules](/kiln/wiki/player-rules),
[Current status](/kiln/wiki/status).
