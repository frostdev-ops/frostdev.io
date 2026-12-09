---
title: "Creatures"
description: "Change one creature, make variants like an Elite Vukah, swap them into natural spawns, and give orders."
status: "works"
updated: "2026-12-09"
---

This runs on the server, so players without Kiln see the results. For a creature of your own with its AI and rules,
use a [`CreatureBlock`](/kiln/wiki/blocks#creatures-and-npcs); for who it fights and what it does in a fight, see
[Creature AI and behaviour](/kiln/wiki/creature-ai).

<!-- shot: elite-vukah | An Elite Vukah next to a normal one -->

## One creature

```csharp
CreatureRef c = Creatures.Of(entity);
c.Level = 20;                              // health follows
c.Faction = Faction.PlayerAlly;
c.Scale = 1.4f;
c.Resistance[DamageKind.Fire] = 0.5f;      // 1 = normal, 0 = immune
c.SpeedFactor = 0.8f; c.DamageFactor = 1.3f; c.XpFactor = 2;
c.Ai.Set("aggroSetup.viewRange", 30);      // this creature's senses only
c.Reset();                                 // undo your mod's changes
```

`Reset()` or unloading takes your changes off. Look creatures up with `Creatures.Template("Vukah")`.

## Raise one creature's maximum health

Since 0.2.0-dev.32.11 (mod API 0.2.39). `Combat.RaiseMaxHealth(creature, atLeast)` raises a creature's maximum health on the
server through the game's own max-health modifier (the `Health_Max_Adder` that food, rings and armour add to), so every
player's game, Kiln or vanilla, shows it.

```csharp
MaxHealthResult r = Combat.RaiseMaxHealth(wolf, 400);   // at least 400; never lowers a stronger creature
if (!r.Ok) Log.Warn($"{r.Refusal}: {r.Reason}");        // NoHealth, Player, InvalidValue, Unavailable, TooMany, NoWorld, NoIdentity
MaxHealthResult now = Combat.GetMaxHealth(wolf);        // Max, Natural, Bonus
Combat.ReleaseMaxHealth(wolf);                          // your raise ends
```

- **At least, never lower.** A creature whose own maximum is already `atLeast` or more is unchanged. If its own maximum falls
  later (a level change, fewer players in the game), Kiln's share follows, so the maximum stays the larger of the two.
- **Per mod, highest wins.** A second call of the same mod replaces its value; with several mods the highest counts.
  Releasing, or unloading your mod, gives back only what no other raise needs.
- **Current health keeps its share**: a full creature stays full, one at half stays at half.
- A companion that should match its owner calls `RaiseMaxHealth(companion, owner.Max)` again whenever the owner's maximum
  changes. Players are refused (`Player`). Not yet seen in a real game.

## Variants

A base creature plus changes. Spawn it, or apply it to one that exists:

```json
{ "creatures": {
    "variants": [ {
      "id": "elite_vukah", "base": "Enemy_Vukah_Melee", "name": "Elite Vukah",
      "level": 20, "scale": 1.4, "resistances": { "Fire": 0.5 } } ],
    "spawnRules": [ {
      "replace": "Enemy_Vukah_Melee", "with": "elite_vukah", "chance": 0.2, "night": true } ] } }
```

```csharp
CreatureVariants.Register(new CreatureVariant {
    Id = "frost_vukah", Base = "Enemy_Vukah_Melee", Level = 15 });
EntityId e = await Creatures.Spawn("frost_vukah", position);
CreatureVariants.AddSpawnRule(new CreatureSpawnRule(
    "Enemy_Vukah_Melee", "frost_vukah", Chance: 0.2, NightOnly: true));
```

A spawn rule turns some of the game's spawns into your variant (works on a test server; not yet confirmed with a player).
Players without Kiln see the base creature with the new level, size, faction and behaviour. For its own permanent name,
base it on a [template clone](/kiln/wiki/game-data) and set `"clients": "kiln"`.

## Orders

```csharp
c.Command.Guard(player);                  // follow and defend
c.Command.Attack(target);
c.Command.Stay();
c.Command.MoveTo(position);
```

A guard follows, catches up when stuck or behind, and goes after whoever hurts the player. `Creatures.GuardOrders` lists them.
Following works with a real player; defending passes on a test server and is still being checked.

`CreatureStateEvent` and `CreatureTargetEvent` let you watch behaviour. They don't cancel.

## Admin commands

Since **0.2.0-dev.32.30**, Kiln registers `/creature` automatically from the first service tick, so it works out of the
box in solo worlds, co-op, dedicated server consoles and `kiln/control/console/*.cmd` without needing another mod
(`CreatureAdminCommands.Register()` still shares the same command and stays registered if a calling mod unloads).
Subcommands include `/creature status`, `near`, `inspect <entity>`, `set <entity> <field> <value>`,
`spawn <template> [count] [player]` or `spawn <template> [count] <x y z>`, `variants`, `catalog <filter>`, `ai`,
`cmd <entity> guard` (and `attack`/`stay`/`heal`/`moveto`), `watch`, `rules`, `attack`, `aiswitch`, `target` and
`reset <entity>`. `spawn` accepts count `1` to `100`, resolves `<template>` by variant id, template name, display name
or GUID, and resolves `[player]` by name, unique prefix, SteamID64, `#entityId` or `@s`. The admin **Creatures** page
has the same as a form.

## Saved or not

Most creatures aren't saved: they respawn, and your changes last the session. For ones the game saves (villagers, tamed
animals), set `Persist` on the variant.

## Pets and taming (since 0.2.0-dev.32)

Since 0.2.0-dev.32 (mod API 0.2.33). Kiln provides the framework for pet and taming mods; it adds no pets of its own, and players see nothing new until they install a mod that uses it. A creature can be a player's **pet**: it belongs to one character, follows, fights by your rules, goes down instead of dying and is
revived. A wild creature can be **tamed** in steps you design (weaken it, feed it, use a tool) and end as a pet. Both run on the
server, with Kiln holding the records, the exact costs and the receipts; the choices are your mod's: [Pets](/kiln/wiki/pets) and
[Taming](/kiln/wiki/taming). Only enemy creatures that walk can be a pet's body.

## Many at once: the creatures registry (since 0.2.0-dev.32)

Variants and `CreatureRef` change one creature or add a kind. To change **every creature of a kind**, for all mods and all players, by
names that outlive game updates, use the `creatures` and `arsenals` [registries](/kiln/wiki/new-registries): level, faction, size, health and
damage scaling, 14 resistances, speeds, loot slots, an enemy's sight, a wild animal's taming steps, and each attack's chance, threat and
ranges. An edit there is global to the kind: creatures that spawn **after** it copy the new level, faction, size, resistances and
speeds; health and damage scaling and an enemy's sight reach every creature of the entry at once. (Experimental; not seen in a real game.)
