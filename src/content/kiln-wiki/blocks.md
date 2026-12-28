---
title: "Building blocks"
description: "Say what you mean: a spell, a sword, a potion, a status, a creature. Kiln picks the game data, the ids and the programs."
status: "works"
updated: "2026-12-28"
---

> **Works** since 0.2.0-dev.14. See [What works today](/kiln/wiki/status) for current feature coverage.

A block is one thing your mod adds, said in its own terms: a spell with a mana cost and a projectile, a sword with a level
and an on-hit effect, a status that ticks. Kiln chooses which game entry to start from, derives the ids from your mod id and
the block's name, writes the [Impact programs](/kiln/wiki/impact), fills in the tooltip and works out what players' games
need. There's no `base` to name and no GUID to write.

The older ways still work and stay there for what blocks don't cover yet: [new items](/kiln/wiki/new-items) by clone,
[game data](/kiln/wiki/game-data) and string paths.

**New in 0.2.0-dev.20:** standalone loot tables/recipes, [quest and dialogue blocks](/kiln/wiki/quests#quest-and-dialogue-blocks-dev20),
[world-block fields](/kiln/wiki/world-blocks), and [UI blocks](/kiln/wiki/ui-blocks). These require the dev.20 runtime and MDK or newer.

**New in 0.2.0-dev.28:** statuses, effects, items, spells and talents staged in a boot mod's `OnBoot` are there on a
server's first start ([OnBoot](/kiln/wiki/onboot)), [tool wear](#items-and-weapons), weapon move follow-ups,
[block kinds of your own](#block-kinds-of-your-own), and creature brains that walk.

## Setup

In the mod project:

```xml
<KilnServices>Blocks</KilnServices>
```

Or start from a template: `kiln new spell MySpells`. The samples `FrostboltBlock`, `ItemBlocks`, `AbilityBlocks`,
`CreatureBlocks` and `StationBlocks` in the Kiln repository show every block below.

## C# or JSON

`Blocks.Define(name, block)` in `OnLoad`, or the same object in `blocks/*.json`. Both make the same thing with the same ids.

```csharp
var chilled = Blocks.Define("chilled", new StatusBlock
{
    Name = "Chilled", Seconds = 8, TickEvery = 2, Look = StatusLook.Frost,
    OnTick = [new EffectBlock { Damage = Damage.Ice(3), Flinch = Flinch.None }],
    Modifies = { [Stat.MoveSpeed] = -0.5 },
});

var burst = Blocks.Define("frost-burst", new EffectBlock { Damage = Damage.Ice(40), Knockback = Knockback.Small, Applies = chilled });

Blocks.Define("frostbolt", new SpellBlock
{
    Name = "Frostbolt",
    Cast = new CastBlock { ManaCost = 30 },
    Delivery = new ProjectileBlock { Speed = 30, OnImpact = [new EffectBlock { Area = new AreaBlock { Radius = 3, Effects = [burst] } }] },
    Recipe = new RecipeBlock { Makes = 10, Needs = { [GameItems.Material_T1_Twigs] = 2 } },
});
```

```jsonc
{ "format": 1,
  "statuses": { "chilled": { "name": "Chilled", "seconds": 8, "tickEvery": 2, "look": "frost",
      "onTick": [ { "damage": { "ice": 3 }, "flinch": "none" } ], "modifies": { "move-speed": -0.5 } } },
  "effects": { "frost-burst": { "damage": { "ice": 40 }, "knockback": "small", "applies": "chilled" } },
  "spells": { "frostbolt": { "name": "Frostbolt", "cast": { "manaCost": 30 },
      "delivery": { "type": "projectile", "speed": 30, "onImpact": [ { "area": { "radius": 3, "effects": [ "frost-burst" ] } } ] },
      "recipe": { "makes": 10, "needs": { "Material_T1_Twigs": 2 } } } } }
```

The JSON schema gives VS Code completion and errors. A field that takes a block takes it inline, as what `Define`
returned, or by name: a block of this mod, or `"other-mod:name"`.

For comparison, the same spell without blocks was a cloned ammo item, a cloned buff, two cloned templates, a recipe, five
hand-made GUIDs and a dozen game field paths.

## The blocks

| Block | What it makes | More |
|---|---|---|
| `EffectBlock` | What happens: damage, heal, restore or drain mana and stamina, apply or remove a status, knockback, an area, a spawn, a sound, a VFX, a chance, more effects after | below |
| `StatusBlock` | A buff or debuff: time, look, effects on apply, every tick and on expiry, stats it changes while it runs | below |
| `SpellBlock` | A staff spell: an ammo item with a cast, a delivery and a recipe | [Abilities](/kiln/wiki/abilities) |
| `WandBlock` | A wand whose primary, heavy and special attacks are spells, with no ammo | |
| Deliveries | How it gets there: projectile (with homing and piercing), self, around, cone, beam, zone, chain, summon | |
| `AbilityBlock` | Cast on a key, a chat command, an item, or from code; costs and cooldown | [Abilities](/kiln/wiki/abilities) |
| `PerkBlock` | An enhancement on an item: stat changes, on-hit, on-kill, on-hit-taken | |
| `TalentBlock`, `TalentTreeBlock` | A node in the game's skill tree, or a tree of your own | [Talents](/kiln/wiki/talents) |
| `TriggerBlock` | Effects when a player enters a state or does something: sits, glides, eats; can stop the action | |
| `ItemBlock` | Material, potion, food, arrow, any of the game's tools, watering can or water pouch | [New items](/kiln/wiki/new-items) |
| `WeaponBlock` | A weapon of one of 11 classes, with exact tooltip numbers | |
| `ArmorBlock`, `CosmeticBlock` | Armour by slot and set; a vanity piece | [3D models](/kiln/wiki/models) |
| `RecipeBlock`, `LootBlock`; dev.20+: `LootTableBlock` | Where it's made and from what; where it drops; reusable loot tables | |
| `StationBlock`, props, furniture | Things players place: a station with its own recipes, a rack, a chair | [World blocks](/kiln/wiki/world-blocks) |
| dev.20+: `QuestBlock`, `DialogueBlock` | Quest chains and NPC conversations | [Quests](/kiln/wiki/quests#quest-and-dialogue-blocks-dev20) |
| dev.20+: `WindowBlock`, `HudLineBlock`, `KeyBindingBlock` | UI from data, bound to config and safe game values | [UI blocks](/kiln/wiki/ui-blocks) |
| Building materials, shapes, terrain | New building blocks and shapes for the hammer | |
| `CreatureBlock` | A creature: body, animation, AI, behaviour, stats, spawns | [Creature AI](/kiln/wiki/creature-ai) |
| `NpcBlock` | A friendly NPC: body, talk, wares, roster place | [Friendly NPCs](/kiln/wiki/npcs) |
| dev.31+: `RoutineBlock` | A villager's day plan: windows of the game day, each with one of the game's tasks | [Survivors and routines](/kiln/wiki/survivors#a-day-plan) |
| dev.31+: `BaseRulesBlock` | More Flame Altars and bigger build zones, read at start | [Survivors and routines](/kiln/wiki/survivors#base-rules) |
| `VfxBlock` | Particles and a light, from nothing | below |
| `MaterialBlock` | A surface for a model, from PNGs and numbers | below |
| `SoundBlock` | A sound from your audio files | [Sounds](/kiln/wiki/sounds#sound-blocks) |

An effect's `Sound` plays a sound block by its name, or a cue from [Sounds and voice](/kiln/wiki/sounds).

**Updating C# from dev.19 to dev.20+:** an item's `Loot.Tables` entries use `DropPlace` now, for example
`new DropPlace { DropsLike = GameItems.Material_T1_Twigs }`. The old `LootTableBlock` name now describes a standalone
table with `Entries`; old placement initializers fail to build. JSON `loot.tables` keeps its existing shape.

## Effects

An effect is what happens. It has no game entry of its own: it becomes part of the program of whatever triggers it, so
the same effect works on a spell, a weapon, a status or a talent.

| Part | What it does |
|---|---|
| `Chance` | 0 to 1: the whole effect happens this often |
| `On` | `EffectOn.Target` (default) or `EffectOn.Caster`: who cast or who wields |
| `Area` | everyone in `Radius` metres gets `Effects`; enemies, or friends with `Affects` |
| `Spawns` | a game template there, at the spawner's level and faction |
| `Vfx`, `Sound`, `Screen` | a VFX, a sound, a [full-screen effect](/kiln/wiki/screen-effects) for a player |
| `Damage`, `Knockback`, `Flinch` | a hit: `Damage.Ice(40) + Damage.Fire(10)` |
| `Heal`, `Restores` | `Restore.Mana(20) + Restore.Stamina(10)`; below 0 drains |
| `Removes`, `Applies` | statuses taken off or put on: your blocks or the game's (`GameBuffs`) |
| `Then` | more effects after this one, at the same target or place |
| `Casts` | an ability the target casts, with its costs and cooldown |
| `Run` | a mod's same-step native, called first ([below](#a-block-effect-that-runs-your-native)) |

Where an effect runs and what its target is:

| Trigger | Target |
|---|---|
| a projectile's `OnImpact` | none, a place: use an `Area` |
| a projectile's `OnHit` | what it struck; with `Pierce`, each creature it flies through |
| a spell's `OnCast` | the caster |
| a status's `OnApply`, `OnTick`, `OnExpire` | who has it |
| a weapon's `OnHit`, `OnKill`; armour's `OnHitTaken` | what was hit or killed; who hit |
| a perk's or talent's `OnHit`, `OnKill`, `OnHitTaken` | as on a weapon |
| an ability's `OnCast`, an item's `OnUse` or `OnEat`, a trigger's `Do` | the caster, the user, the player |

A hit an effect deals doesn't trigger these again, so an effect can't loop on itself.

**New:** `ProjectileBlock.Pierce = 3` flies through three creatures, running `OnHit` on each once, and stops at the
fourth or at anything that isn't a creature, where `OnImpact` runs.

### A block effect that runs your native

```csharp
var frost = new EffectBlock { Run = Natives.OnHit, Damage = Damage.Ice(10) };   // JSON: "run": "mymod.OnHit"
```

New in 0.2.0-dev.29, server only. `EffectBlock.Run` names an `[ImpactNative]` method
([Natives that answer in the same step](/kiln/wiki/impact#natives-that-answer-in-the-same-step)), or a native from a
mod's `impact/natives.json` declared with `"sync": true`. The effect's program calls it first, in the same step, with its
parameters bound by name: `self`, `target`, `attacker`, `caster`, `position`, `attackMod` and `damage`. So a weapon's or a
perk's additional hit can change its own `attackMod` before that effect's damage is dealt. `attackMod` and `damage`
belong to the hit this effect deals itself, not to the weapon's own strike. When the native returns false, the rest of
the effect, `Then` included, doesn't happen.

`damage` needs damage in the effect, and `attackMod` needs damage or knockback, unless the parameter is `Optional`. A
parameter that binds to nothing is refused when the block loads, and `kiln lint` reports it as KL340. The sample
`FrostMark` is a sword whose added Ice hit deals 1.5 times its damage when the target is below a quarter of its health.

## Statuses

`Seconds`, `Kind` (buff or debuff), `Look` (`StatusLook.Frost`, `Poison`, `Fire`: the icon and body effect), `Refreshes`,
`TickEvery`, the three triggers, `Description`, and:

- `Modifies` changes stats while it runs and puts them back after:
  `Modifies = { [Stat.MoveSpeed] = -0.5, [Stat.Strength] = 5, [Stat.ResistIce] = 0.25 }`. Whole points for attributes,
  armour and max health; shares for speed, damage and resistances (0.1 is 10%).
- `While = PlayerStateId.Gliding` keeps it on a player for as long as they're in that state, with no timer.
- `Vfx` shows on whoever has it.
- **New:** `Icon = "icons/chill.png"` gives it a PNG icon of its own: square, 256x256 like the game's, at most
  1024x1024, and the mod then needs `clients: mod`. Until a player's game has the picture ready, the buff bar shows the
  look's icon, never a missing one. A game status's icon (`GameBuffs`) works too. A perk takes `Icon` the same way.

```csharp
Blocks.Define("weakened", new StatusBlock
{
    Name = "Weakened", Seconds = 10,
    Modifies = { [Stat.MoveSpeed] = -0.3, [Stat.MeleeDamage] = -0.2 },
    OnExpire = [new EffectBlock { Restores = Restore.Stamina(20) }],
});
```

## Items and weapons

The block solves the game's formulas, so the tooltip shows what you wrote: `Level = 5, Power = 30` is a level 5 weapon with
30 damage. The kind of item follows from what you fill in: `Heals` or `OnUse` makes a potion, `Feeds` food, `Tool` a tool,
`Ammo` an arrow.

```csharp
var shard = Blocks.Define("ember-shard", new ItemBlock { Name = "Ember Shard", Stack = 100, Fuel = 120 });

Blocks.Define("healing-draught", new ItemBlock
{
    Name = "Healing Draught", Heals = 150, Stack = 10,
    Recipe = new RecipeBlock { Makes = 2, Needs = { [shard] = 1 } },
});

Blocks.Define("ember-sword", new WeaponBlock
{
    Name = "Ember Sword",
    Class = WeaponClass.Sword,
    Stats = new WeaponStats { Level = 5, Power = 30, Rarity = Rarity.Rare },
    OnHit = [new EffectBlock { Chance = 0.2, Damage = Damage.Fire(15) }],   // in hand, no unlock needed
    Recipe = new RecipeBlock { Needs = { [shard] = 4 } },
});
```

```jsonc
{ "format": 1,
  "items": { "ember-shard": { "name": "Ember Shard", "stack": 100, "fuel": 120 } },
  "weapons": { "ember-sword": { "name": "Ember Sword", "class": "sword",
      "stats": { "level": 5, "power": 30, "rarity": "rare" }, "recipe": { "needs": { "ember-shard": 4 } } } } }
```

- **Weapon classes:** sword, axe, mace, greatsword, greataxe, hammer, daggers, bow, staff, shield, wand.
- **Tools (new: every kind):** `Tool = new ToolBlock { Harvests = ToolClass.Rake, Power = 750, Range = 5 }`. Axe,
  pickaxe, rake, mining sieve, glider, grappling hook, fishing rod and torch, each with the numbers it has: a rake's
  `Power` and `Range`, a hook's `Range`, a rod's `Fishing { Strength, Endurance }`, a torch's `Durability` (seconds it
  burns), and `BreaksInto` (what it becomes when worn out, like the game's burnt torch). A field a tool has no number
  for is an error that says why.
- **Tool wear (0.2.0-dev.28):** `WearPerDebit` makes each of the game's wear debits of an axe or pickaxe cost `n`
  instead of 1 (0 to 32767; 0: it doesn't wear). It counts per debit, not per swing: two debits spend twice, and a swing
  the game doesn't debit spends nothing. From code, `Items.SetToolWearPerDebit(tool, n)`; `Items.ToolWearStatus`,
  `ToolWearRuleChangedEvent` and `ToolDurabilityChangedEvent` say what is in effect and what changed;
  `ToolWearRuleChangedEvent` comes once for every change, in order, also for rules a native plugin sets. Rules last while
  the game runs and go with their mod. Dedicated servers and hosted worlds support these rules. Kiln installs the hooks
  when a mod first sets a valid rule.
  Tool wear and terraforming tool checks stay off on hosting clients on builds 27054636 and 27063612.
  For example `Tool = new ToolBlock { Harvests = Harvest.Stone, Power = 18, WearPerDebit = 7 }`.
- **Weapon moves: follow-ups (0.2.0-dev.28).** A weapon's `Moves` can say where its follow-up windows lead.
  `MoveBlock.FollowUps` points a window the motion already has (`Primary`, `Heavy`, `Block`, `Parried`) at another move
  of the same weapon: a block that goes on into the weapon's own parry, for example. A weapon with follow-ups gets all
  its moves or none of them; `Blocks.MovesStatus` says which, and `WeaponMovesApplicationChangedEvent` says when that
  changes. Unloading the mod takes the moves off again. In a world you host, a weapon's routed moves are applied once the
  hosting game has them too (up to about eight seconds; then the weapon is refused with the reason and keeps its own
  moves). A player without your mod who gets the weapon through content sync and can't play its moves keeps the base
  weapon's moves on their side. A weapon's moves are written in one step: if any part fails,
  all of it is taken back and read back, also when they are written again after a world or pack reload (`Refused`,
  with the reason, in `MovesStatus`). If the take-back can't be verified, Kiln takes every change of that mod off and
  the status says so; its other weapons and rules come back at the next content pass. Capability
  `blocks.move_followups` is available on servers and clients since 0.2.0-dev.29.
- **A VFX on it (new):** `Visual = new VisualBlock { Vfx = ... }` shows a VFX on the item in the hand. `Offset` moves it.
  Since 0.2.0-dev.33.42 it should follow the item's own hand (bows, great axes and hammers: the left one; shields: the left
  arm), light both daggers (`Slot = VfxSlot.LeftHand` or `RightHand` lights one), take `Tint`, `Size` and `Parameters`,
  and an `Offset` of zero means the grip. Leave `Offset` out to keep the old place. These places have not been seen in
  a game yet. Armour takes an effect through `look.vfx` instead ([Glowing armour](/kiln/wiki/visuals#glowing-armour-and-clothes)).
- **Armour:** `Slot`, `Set`, `Physical`, `Magical`, `Bonus`; its look is a game item's or a model of your own.
- **Water containers:** `Kind = ItemKind.WateringCan` or `WaterPouch`, with `Holds` (charges, up to 1,023) and `Flow`
  (how fast it fills and pours).
- **Perks:** `Perks = [myPerk]` on a weapon or armour. The game's rule applies: a perk runs once its enhancement is
  unlocked at an upgrade. A weapon's own `OnHit` needs no unlock.
- **Loot:** `Like` an existing item's drops, or into drop tables.

## Abilities

```csharp
Blocks.Define("flame-step", new AbilityBlock
{
    Name = "Flame Step", Key = "G", Command = "step",
    Cast = new CastBlock { ManaCost = 20, StaminaCost = 10 }, Cooldown = 8,
    Delivery = new ConeBlock { Range = 8, Angle = 60, Effects = [new EffectBlock { Damage = Damage.Fire(30) }] },
});
```

A key needs every player to have the mod; a chat command works for anyone. `Abilities.Cast(caster, "mymod:flame-step")`
casts it from code. A `TalentBlock` can `Unlock` it, so only players with that talent can cast it.

## What players do

```csharp
Blocks.Define("rest", new TriggerBlock { On = PlayerStateId.Sitting, Do = [new EffectBlock { Restores = Restore.Mana(5) }], Cooldown = 10 });
```

`On` takes any of the game's player states and actions: entering a state, starting an action, eating. `When`, `Unless`,
`Cooldown`, `OnEnd` when a state is left, and `Stop` to stop the action.

## Creatures and NPCs

A creature is four parts: a body, an animation, an AI and a behaviour. Each has premades taken from the game's
creatures (`Bodies.Vukah`, `AIs.Vukah`, `Behaviours.VukahMelee`) that you can change with `with { ... }`.

```csharp
Blocks.Define("vengeful-vukah", new CreatureBlock
{
    Body = Bodies.Vukah, Animation = Animations.Vukah,
    AI = AIs.Vukah with { Sight = 36, Aggro = 16 },
    Behaviour = Behaviours.VukahMelee with
    {
        Rules = [new RuleBlock { Every = 1, When = [Is.HealthBelow(0.5)], Do = [Act.SetPhase("enraged"), Act.Effect(burst)] }],
    },
    Stats = new CreatureStats { Level = 20 },
    Spawns = [new SpawnBlock { Replaces = "Enemy_Vukah_Melee", Chance = 0.15 }],
});
```

A game body with a new mind needs nothing on the players' side. **New:** who it fights (`Relations`, a `SenseFilter`, the
world's faction table), more AI fields (night sight, hearing, roaming, fleeing, calling for help) and rules that summon,
cast, heal and apply statuses: see [Creature AI and behaviour](/kiln/wiki/creature-ai). A `Brain` of your own C# replaces
the game's AI for one creature; since 0.2.0-dev.28 it walks ([A brain of your own](/kiln/wiki/creature-ai#a-brain-of-your-own)).

A custom body and clips are cooked from glTF. Every player needs the mod.
`kiln new body MyGolem` starts one, and clips from another rig can be
[retargeted](/kiln/wiki/models#animations-from-another-rig). `Is.Custom` and
`Act.Custom` take your C#, and run on the tick thread. An `NpcBlock` uses a game NPC's body and adds talk, a vendor and a
roster place: see [Friendly NPCs](/kiln/wiki/npcs) and [Creatures](/kiln/wiki/creatures).

## World blocks

Things players place: a `StationBlock` that opens a game workshop's menu or has recipes of its own and works from its own
inventory over time, like the drying rack or the forge; props; furniture (containers with a lock, beds that set a
spawn point, seats, things to use with an effect); changes to how hard a game material is to dig; new building materials,
shapes and terrain materials. A world block in `blocks/*.json` is there from the first start. One defined in
C# is there from the next start, because the game reads these tables once.

Since 0.2.0-dev.33.31 a block that needs a missing block or cooked file is left out instead of failing: `Blocks.Define`
returns a handle and `handle.LeftOut` says why. A mistake in the block you define still throws.

A station that works on its own and lists `Recipes` has a workshop of its own: it runs only its recipes, and its menu
lists only them, titled with its name.

To run the production stations in players' bases from code (fill, stop, resume, collect), see
[Stations and bases](/kiln/wiki/stations).

**New:** a prop can have a model of your own, `Visual = new VisualBlock { Model = "models/lantern.glb" }`. In
`blocks/*.json`, `kiln cook` cooks the glTF by itself; from C#, add a model step to `assets/cook.json`. Its collision is
the box around the model, or `Collider = new BoxCollider { Size = ... }`. `OnInteract` works as for furniture. A
For a steady light, put `Light` or `Visual.Vfx` on a separate prop or a manual station such as a workbench.
A timed station switches the effect with its crafting state. Use `Processing.Running.Vfx` for a running
effect. Combining it with `Light` or `Visual.Vfx` on the same station is an error because they share one effect slot.

### Custom terrain tools

A [building tool](/kiln/api/api/Kiln.BuildingToolBlock.html) pairs a [brush](/kiln/api/api/Kiln.TerrainBrushBlock.html)
with a [material pool](/kiln/api/api/Kiln.ToolMaterialPoolBlock.html). The brush defines the shape of the edit.
The pool controls which materials the player can select. Install the same mod on the host and each client
and use `clients: mod`.

On Enshrouded 1.0.2.5, use Kiln 0.2.0-dev.33.7 or later. If equipping a custom tool opens the standard
Overgrowth Tool, check the startup message for the mod in `kiln.log`. Kiln reports when a game build lacks
support, when hooks are disabled or when another mod conflicts. A mod can register its crafting recipe even
if its custom brush is unavailable.

### Building-material pools

```json
{
  "format": 1,
  "buildingMaterials": {"ice": {"name": "Ice Block"}, "frost_stone": {"name": "Frost Stone Block"}},
  "buildingMaterialPools": {
    "cold_walls": {"name": "Cold Walls", "materials": [{"material": "ice"}, {"material": "frost_stone"}]}
  },
  "blueprints": {"cold_wall": {"name": "Cold Wall", "cells": [["########"]], "materialPool": "cold_walls"}}
}
```

New in 0.2.0-dev.29. A wall or roof shape of your own can have its own list of materials to pick from in the build
menu. A `BuildingMaterialPoolBlock`, in `blocks/*.json` or in code, lists 1 to 64 building materials (yours, or the
game's by `GameMaterials` name) in menu order, and `BlueprintBlock.MaterialPool` gives your shape that list. The game's
own shapes keep their lists. While a pool is accepted, its own materials (and a dependency's) leave the game's lists, so
they don't take the few free places there.

- That matters because the build menu is tight: the game's walls have room for only 3 new materials across all mods
  (roofs 50, placeable terrain 8). A pool and its shape spend no extra material ids.
- A pool that names the same material twice or mixes roof and wall materials is refused, with the entries named;
  `kiln lint` checks pools (KL334).
- Pools are read at game or server start only: a pool defined later is stored for the next start, with a receipt, as
  buffs and VFX are. They need `clients: mod`. A player whose pools differ from the server's is refused at the join,
  before any block data is sent, with the pools named.
- `WorldTables` budgets say how many material ids and pool entries are left. Stored pools are pruned when their mod no
  longer defines them; `WorldTables.RemoveStoredMaterialPool` removes one by name.

Try new material pools in a disposable world first.

## VFX

`VfxBlock` makes particles and a light from nothing: no game data, no compiler.

```csharp
var sparks = Blocks.Define("frost_sparks", new VfxBlock
{
    Particles = [new ParticleBlock { Burst = 24, Lifetime = (0.4f, 0.9f), Speed = (2f, 5f), Spread = Shape.Cone(35),
                                     Color = Gradient.Of("#ffffff", "#7fd4ff"), Texture = "vfx/shard.png", Blend = Blend.Additive }],
    Light = new LightBlock { Color = "#7fd4ff", Radius = 6f, Brightness = 4f, Lifetime = 0.6f },
});
```

Attach it with a `Vfx` field on a cast, a projectile, an effect, an area or a status, or name one of the game's with
`"game:<name>"`. A VFX in a data file is there from the first start; one from code too since 0.2.0-dev.27, when the build
[bakes](/kiln/wiki/dev-kit#definitions-baked-at-build) it into the mod (without baking: from the next start). Kiln-built bursts
and the game's VFX by name have been seen in the game.

- **Spawn shapes.** Particles can start anywhere on a shape: `"shape": {"ring": 1.5}`, or `sphere` (with `inner` for a
  hollow one), `shell`, `hemisphere`, `box`, `disc`, `line`. `"spread": "outward"` sends them away from the shape's
  centre: a shockwave ring, a burst out of a sphere. The shape follows the effect's scale and rotation.
- **Streaks.** `"align": "velocity"` points each particle the way it moves, and `"stretch": 0.05` lengthens it with
  its speed: sparks, rain, trails.
- **One effect, many looks.** Every Kiln VFX takes five parameters when it plays: `color`, `size`, `speed`,
  `brightness` and `count`. They multiply what the block says, so one ember burst can be blue on a frost spell and
  twice as big on a boss. On a cast, a status or an effect:
  `"vfx": { "name": "warm_glow", "parameters": { "color": "#80c0ff" } }`. From code:
  `Vfx.PlayAt(burst, at, parameters: new VfxParams().Set("color", new Color(64, 160, 255)))`. A projectile's or a
  prop's VFX can't take them yet.
- Write your own [particle shaders](/kiln/wiki/shaders).

Since 0.2.0-dev.33.3, `ParticleBlock.Model` can draw a game model for each particle. An effect still cannot supply its own sound, decals, fog or custom meshes here.

**Model particles.** Set `Model = GameModelRef.Prop("Prop_Lantern_01")` on a particle to draw a rigid game model.
The first time a client sees a model, and after a game update, the particle shows a soft round glow. Use
`FallbackTexture = "vfx/lantern.png"` or `"fallbackTexture": "vfx/lantern.png"` to give that particle its own
camera-facing sprite. The sprite follows the particle path without orbit. Kiln learns the model in a loaded world
and draws it from the next game start. If the game has no rigid model for the key, the sprite stays and
`kiln.log` explains why.

### A copy of a game effect

Since 0.2.0-dev.33.37 you can take one of the game's effects under a name of your own and change it or leave layers
out: `"resourceCopies"` in `blocks/*.json`, or a `ResourceCopyBlock` in `OnBoot`. The game's own effect stays as it is.
The copy takes one place in the effect table and no extra place for textures. See
[Resource copies](https://frostdev.io/kiln/api/modding/resource-patches.html#resource-copies).

### The VFX budget

```csharp
var budget = Vfx.ResourceBudget;                     // client, any thread
if (budget.Ok) Log.Info($"{budget.Budget.Available} VFX left of {budget.Budget.Capacity}");

var r = Blocks.Define("frost_burst", new VfxBlock { Particles = [ /* ... */ ] },
    new DefinitionRegistrationOptions(DefinitionTiming.AllowNextStart));
// r.State: Registered, AcceptedNextStart or Refused (r.Code and r.Reason say why)
```

New in 0.2.0-dev.29, in a player's game. The game's own VFX table holds 2,048 resources on this game build, of which
the game's own 1,611 leave 437 for all mods together. Since **0.2.0-dev.33.29**, when the mods of a start need more
than that, Kiln enlarges the table to 4,096 while the game loads (up to 2,485 for all mods together; not yet seen in a
running game). With fewer mods nothing changes, and after a game update until Kiln has checked the new version (or with
`{"expandedRoom": false}` in `kiln/config/vfx.json`) the 437 limit stays. A mod with more than 437 new effects should
ask for `"kiln": ">=0.2.0-dev.33.29"` in its dependencies. `Vfx.ResourceBudget` counts what fits from the next start on
(`vfx.budget`; `Expanded` says whether the running start has the larger table). `Blocks.Define(name, VfxBlock, options)`
answers registered, accepted for the next start, or refused with a code and a reason, and `Blocks.GetVfxRegistration(id)`
reads the answer later (`blocks.vfx_registration`).

All mods together can bring 365 effect textures. Since 0.2.0-dev.33.28 Kiln makes the game's texture pool larger when
mods bring effect textures, but a long mod list can still not fit, and an effect whose texture finds no room is
invisible. The [effects guide](https://frostdev.io/kiln/api/modding/vfx.html#effect-textures) has the numbers.

Kiln now counts VFX that come through asset files or native plugins against the same budget as its cooked VFX, refuses
what doesn't fit and names the mod in kiln.log. Before, a set of mods whose VFX together went past the game's table
could crash the game at its start. A VFX or material defined for the next start is saved whole or not at all.

## Materials

`MaterialBlock` makes a surface for a model: its colour, how metal and rough it is, what glows, from PNGs and numbers.
It draws with the game's own shaders. A model step in `assets/cook.json` names it like a game material, and a glTF's own
materials can become blocks by themselves. Use `blocks/*.json` for materials, since the game lists them once at start.
Players need the mod (`clients: mod`). With `"replaces"`, a material takes the place of one of the game's: see
[Material reskins](/kiln/wiki/shaders#reskinning-a-game-material).

Since 0.2.0-dev.33.42 a material of your own can do more. Nobody has seen these in a game yet, and a mod that uses
them needs `"kiln": ">=0.2.0-dev.33.42"` in its manifest's `dependencies`.

- `tintMask` says where the wearer's skin, eyebrow and eye colours, or the three dye colours, show.
- `gradient` takes the player's hair or beard colour, and `anisotropy` gives the shine of the game's hair.
- `subsurface` lets light go into skin and through thin parts such as ears. `edits` adds only that to one of the game's
  materials. Players can switch it off ([Graphics](/kiln/wiki/in-game#graphics)).

All fields: [the materials guide](https://frostdev.io/kiln/api/modding/materials.html).

## What players' games need

Kiln works it out from your blocks and writes `clients` for you:

| Your blocks contain | Players need |
|---|---|
| effects and triggers only | nothing |
| new items, spells, statuses, perks, abilities | Kiln (they get the definitions from the server) |
| your own sounds, icons, models or VFX, a key, talents | the mod |

## Block kinds of your own

New in 0.2.0-dev.28. A mod can add a kind of block (`Blocks.RegisterKind`): other mods then write that block in C# or
in `blocks/*.json`, and Kiln turns it into its own items, weapons, spells, statuses and effects. The **provider**
registers the kind in its `OnLoad` with a compiler; a **consumer** lists the provider in its `dependencies` and defines
blocks of the kind.

```csharp
// the provider
public sealed record LanternBlock : IBlock
{
    public string Name { get; init; } = "";
    public double Seconds { get; init; }
}

public sealed class LanternKind : IBlockKind<LanternBlock>
{
    public BlockPlan Compile(BlockCompileContext context, LanternBlock b) =>
        context.Plan("light",
        [
            context.Item("light", new ItemBlock
            {
                Name = b.Name,
                Tool = new ToolBlock { Harvests = ToolClass.Torch, Durability = b.Seconds },
                Recipe = new RecipeBlock { Needs = { ["Material_T1_Twigs"] = 2 } },
            }),
        ]);
}

Blocks.RegisterKind(new BlockKindDescriptor
{
    Id = "lanterns:lantern",            // "<your mod id>:<kind>"
    JsonSection = "lanterns:lanterns",  // the section of blocks/*.json
    SchemaJson = """{"type":"object","properties":{"name":{"type":"string"},"seconds":{"type":"number"}}}""",
    Clients = ClientsLevel.Kiln,
}, new LanternKind());                  // in OnLoad

// a consumer
var camp = Blocks.Define("camp", new LanternBlock { Name = "Camp lantern", Seconds = 600 });
```

- A kind is one primary block (an item, a weapon, a spell, a status or an effect) and up to 32 effects. It adds no new
  engine pieces. `Compile` is pure: it reads the block and returns a plan, and calls nothing in the game.
- **All or nothing.** A block that is refused part way leaves nothing behind. A plan with parts that wait for content
  ready (every item plan has some) is `PendingContent`, with nothing published, until those parts are done; then it is
  `Applied`. A part that fails refuses the plan with `ContentReadyFailed` and its reason, and what it registered is
  taken back. `Blocks.Application(handle)` says where it stands.
- **Asking first doesn't work yet.** Kiln.Blocks reports its capability rows at its first use: in `OnLoad`, before the
  first call into `Blocks`, `Capabilities.Is("blocks.…")` still answers false. Make the call and catch
  `KilnUnavailableException`.
- **When the game applies its content again** (a pack reload, a mod reload, a new world), an applied plan is lowered
  again from what it froze, without asking the provider, and gets a new `Generation`. A failure then refuses it and
  takes back what it registered (`RelowerFailed`, `ContentReadyFailed`). A refused plan stays refused: apply it again,
  or reload the mod.
- **Limits.** A plan is refused, with the reason, when its effects would expand to more than 4096 effects or 16 MB of
  programs, or nest more than 32 named effects deep. A block of a kind of your own is read strictly into the provider's
  record type: a member the record doesn't have, or a value of the wrong type, is an error. `SchemaJson` is for editors;
  Kiln doesn't check a block against it.
- The server sends the resulting block data. The provider's code stays on the server.

The sample `BlockKinds` has both halves: a provider, `Lanterns`, and a consumer in C# and in `blocks/camp.json`.

## Below a block

`Tweak` sets any game field the block doesn't cover, on what the block made:

```csharp
Blocks.Define("frostbolt", new SpellBlock { /* ... */ Tweak = { { GameFields.Items.MaxStackSize, 5 } } });
```

## Names, ids and mistakes

- Ids come from your mod id and the block's name. Keep names: saves hold the ids. To rename, keep the old name in
  `Was = "frostbolt"`.
- A mistake names the block and field: `block spell bad, cast.manaCost: -1 is less than 0`. A broken block makes nothing;
  the file's other blocks still load. Analyzers and `kiln lint` catch most of these before a server starts.
- `kiln blocks list` and `kiln blocks show frostbolt --programs` show what a block became. In a test,
  `Blocks.Lowered(name)`.
