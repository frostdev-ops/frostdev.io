---
title: "Creatures"
description: "Change one creature, make variants like an Elite Vukah, swap them into natural spawns, and give orders."
status: "works"
updated: "2026-12-29"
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
  changes. Players are refused (`Player`).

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

A spawn rule turns some of the game's spawns into your variant. A creature spawned with
`new CreatureSpawnOptions { DespawnOnUnload = true }` goes when your mod unloads (since 0.2.0-dev.33.24 also for a mod
that only spawns).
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
Following has worked with a player, and the defense behaviour passed a server test.

**Circling** (since 0.2.0-dev.33.42). A creature with the game's enemy AI can be told to circle a place or somebody, or
to fly to a spot and hover. It keeps its AI, animations and attacks, and players without Kiln should see it too.

```csharp
// Server, tick thread.
if (Capabilities.Is("kiln.creatures"))
{
    var order = CircleOrder.Of(altar) with { Radius = 40, Height = 25, HoldFire = true };   // no attacks while it circles
    CircleResult result = c.Circle(order);
    if (!result.Ok) Log.Warn($"no circle: {result.Reason}");
}
```

`c.FlyTo(place)` sends it to a spot to hover, and `c.StopCircling()` gives it back to its own ways.

A server test had a raven circle a player. Nobody has watched it in a real game, and other creatures, and how one takes
off, have not been tried. All fields:
[Kiln.Creatures](https://frostdev.io/kiln/api/api/services/Kiln.Creatures.html).

`CreatureStateEvent` and `CreatureTargetEvent` let you watch behaviour. They don't cancel.

## A creature with its own model

A `CreatureBlock` can bring its own model and animations: you export them from Blender as glTF, describe them in
`blocks/*.json`, and run `kiln cook`. The guide goes through it step by step:
[Make a creature](https://frostdev.io/kiln/api/modding/make-a-creature.html). For a creature that leans into its turns,
see [A creature that turns](https://frostdev.io/kiln/api/modding/creature-turns.html).

**Feet on the ground.** The game's foot solver can stand a creature's feet on the ground that is there
([foot solvers](https://frostdev.io/kiln/api/modding/animations.html#foot-solvers)). Since 0.2.0-dev.33.43 a creature
or mount should lift a foot before it meets a stone or a step, if you set `leadSeconds` in its `feet` (0 to 0.6
seconds; 0 is off, as before). `leadFromBody` follows the body's speed, `leadSecondsByFoot` sets single feet, and
`CreatureFeet.TargetHeight` reads the height a foot aims for. Usually the animations needn't be cooked again.

**Legs that plan their steps** (since 0.2.0-dev.33.43, experimental, `KILNX039`) should keep knees and hocks within the
limits you give each leg. Set `feet.mode` to `"planned"`, tune each foot's lift, ground rays and folding in
`feet.plans`, and read the landing and its settings with `CreatureFeet.Landing`. The guide:
[Legs that plan their steps](https://frostdev.io/kiln/api/modding/animations.html#legs-that-plan-their-steps).

A mod that uses either needs `"kiln": ">=0.2.0-dev.33.43"`. Neither has been seen on uneven ground in a real game yet.

Since mod API 0.2.80 (0.2.0-dev.33.37), `hitShapes` on a body puts boxes, capsules and spheres on the joints. They move
with the animation, and each has a name and a damage factor (a weak head, a hard shell). `visibilityRange` on a creature
says from how many metres away the server sends it to players. Nobody has seen these two on a player's screen yet. Fields:
[NPC and creature blocks](https://frostdev.io/kiln/api/modding/npc-blocks.html#joint-attached-hit-shapes-since-mod-api-0280).

```csharp
// Server, tick thread. "guard" is a hit shape with that name in your body.
CreatureHitShapes.SetEnabled(elk, "guard", true);
if (Capabilities.Is("world.relevance_range"))
    Log.Info($"Visible from {Creatures.Of(elk).VisibilityRange} metres");
```

## Change how a living creature looks

Since 0.2.0-dev.33.28 a mod can give one living creature another model, a tint and a glow. It stays the same creature.
Players need Kiln 0.2.0-dev.33.31 or later to see a changed model. These looks should show; they have not been seen in a
real game yet.

```csharp
// Server, tick thread. The model needs the same skeleton as the creature's own.
if (Capabilities.Is(CreatureModels.Capability))
    Creatures.Of(horse).Model = GameModelRef.Model(bardingModel);   // your cooked model's GUID; GameModelRef.None undoes it

if (Capabilities.Is(Visuals.ModelColorsCapability))
    Visuals.SetModelColors(horse, new ModelColors { Glow = new Color(255, 140, 50) });
```

A glow only shows on a material that has an `emissive` value. `Visuals.ClearModelColors(horse)` takes it off again.

## Riding and flying

Kiln provides the framework; your mod supplies the mount, the saddle place and the choices. `RideSeats` (Kiln.Gameplay)
puts one player on a creature as its driver, on the ground since 0.2.0-dev.33.21 and in the air since 0.2.0-dev.33.28.
Flying is experimental: it was flown in one hosted world, and nobody has reported it from a dedicated server yet.

```csharp
using System.Numerics;

// Server, tick thread.
void Mount(EntityId horse, EntityId player)
{
    if (!Capabilities.Is("attachments.player")) return;              // Capabilities.Why(...) says why not
    if (Attachments.Capture(EntityRef.Of(horse)) is not { } body) return;   // not ready yet: try again next step
    var saddle = new AttachmentOffset(new Vector3(0, 1.7f, 0), Quaternion.Identity);   // metres from the body
    RideSnapshot ride = RideSeats.Board(new RideSeat(body, saddle, BoardingRange: 3, InheritScale: true), player);
    if (ride.Status == RideStatus.Refused) Context.Log.Info($"no ride: {ride.Reason}");
}
```

Keep `ride.Id`: `RideSeats.Inspect(ride.Id)` says how the ride is going and `RideSeats.End(ride.Id)` puts the rider down.
The server owner can switch carrying off (`"riding": { "playerCarry": false }` in `kiln.json`) or only flying
(`"playerFlight": false`). Offer a seat with a prompt on the creature, steer it through
[creature control](https://frostdev.io/kiln/api/api/services/Kiln.CreatureControl.html), and see
[Kiln.Gameplay](https://frostdev.io/kiln/api/api/services/Kiln.Gameplay.html) for seats that fly.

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
[Taming](/kiln/wiki/taming). Walking enemies, wildlife and farm animals can be a pet's body (wildlife and farm pets never fight).

## Many at once: the creatures registry (since 0.2.0-dev.32)

Variants and `CreatureRef` change one creature or add a kind. To change **every creature of a kind**, for all mods and all players, by
names that outlive game updates, use the `creatures` and `arsenals` [registries](/kiln/wiki/new-registries): level, faction, size, health and
damage scaling, 14 resistances, speeds, loot slots, an enemy's sight, a wild animal's taming steps, and each attack's chance, threat and
ranges. An edit there is global to the kind: creatures that spawn **after** it copy the new level, faction, size, resistances and
speeds; health and damage scaling and an enemy's sight reach every creature of the entry at once. This feature is experimental.
