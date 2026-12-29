---
title: "World and furniture blocks"
nav: "World blocks"
description: "Crafting props, nearby-prop recipes, container loot, lids, doors and collision boxes."
status: "works"
updated: "2026-12-29"
---

> **New in 0.2.0-dev.20.** Crafting props, default loot, lid and door controls, and several collider boxes require
> the dev.20 runtime and MDK or newer.

[Blocks](/kiln/wiki/blocks) make things players place: props, stations, containers, doors, beds and seats. Define them in
`OnLoad` or in `blocks/*.json`; Kiln derives their ids. Start with `kiln new world-blocks MyWorkshop`. To run the
production stations of a player's base from code (fill them from Magic chests, stop, resume, collect), see
[Stations and bases](/kiln/wiki/stations).

## Give a station a different look

`Visual.Like` borrows the model of a placed item. A station keeps its own collision, interaction, workshop and menu. A prop instead starts from the liked item's entire template. To change just the menu, use `Menu.Like`.

```csharp
Blocks.Define("cold-forge", new StationBlock
{
    Name = "Cold Forge",
    Kind = StationKind.Forge,
    Visual = new VisualBlock { Like = GameItems.Prop_Decoration_Comfort_T4_Illumination_Floor_HallowHalls_Brazier },
});
```

An inventory picture alone won't work. If `visual.like` reports that the item has no placed model, use another placeable item, leave the visual out to keep the forge's model, or set `Visual.Model` explicitly. The forge does not gain the brazier's fire or switches.

Since 0.2.0-dev.33.43 a container with `visual.like` set to an earlier prop of your mod should take the model and the
collision you gave that prop, also when the game's piece you started from looks different. Nobody has seen this in a
real game yet.

## A recipe needs a nearby prop

```csharp
var table = Blocks.Define("rune-table", new PropBlock
{
    Name = "Rune Table", Provides = true,
    Visual = new VisualBlock { Like = GameItems.Prop_Decoration_Comfort1_T0_Table_Medium },
});
Blocks.Define("rune-bench", new StationBlock
{
    Name = "Rune Workbench", Kind = StationKind.Workbench,
    Recipes = [new RecipeBlock { Needs = { [GameItems.Material_T1_Twigs] = 2 },
        Output = GameItems.Material_T1_Wood_Logs, NeedsProps = [table] }],
});
```

`Provides` adds a crafting prop to the game's table. `NeedsProps` makes the game's craft check require it nearby. There
are 13 shared prop slots across all mods and at most 8 requirements per recipe. This works at manual stations such as
workbenches. Automated factory recipes reject `NeedsProps`, because their craft path has no nearby-prop context.

Players need the mod (`clients: mod`). The game reads this table at boot: a JSON prop is available on the first start, a
new C# prop on the next start. Restart the server and every client after table changes.

## A container starts with loot

```jsonc
{ "format": 1,
  "lootTables": { "supplies": { "entries": [
    { "item": "Material_T1_Wood_Logs", "countMin": 3 } ] } },
  "containers": { "supply-cache": { "name": "Supply Cache", "defaultLoot": "supplies",
    "lid": { "moves": false } } },
  "doors": { "one-way-door": { "name": "One Way Door", "opens": "front", "sides": "front" } } }
```

`DefaultLoot` rolls and fills a placed-container identity once. Progress saves with the inventory, so a restart does not
refill it. Replacing a container at the same spot does not reset that identity. Loot tables may also be quest rewards or
creature drops.

`Lid.Moves = false` keeps a lid from moving. To supply a different animation, its `Graph`, `OpenState` and `ShutState`
must exist. Doors distinguish `Opens` (the swing) from `Sides` (which side may use it): `front`, `back`, `both`.

## One chest with its own loot

`LootChests.Set(chest, policy)` (0.2.0-dev.32.16) makes one chest instance, one already there or a new one from
`Build.PlaceProp`, a loot chest: `Entries` or a loot table block (`Table`), `Rolls`, `Slots`, `GearLevel`, `MaxRarity`,
`RefillSeconds` and an optional `Lock` (an item and an amount, one-shot or repeating, with a hint). The server holds a locked
chest shut and takes the amount once per unlock in one all-or-nothing take. The policy is kept with the chest and goes with it.
`Get`, `All`, `Clear`, `RefillNow`, `SetLocked`, `LootChestUnlockedEvent`, `LootChestRefusedEvent` and `LootChestFilledEvent`
go with it. Since 0.2.0-dev.32.17 `SetPolicy` and `ClearPolicy` record in [Build's undo](/kiln/wiki/build-edits), so an undone
removal brings the chest back with its policy. Capabilities `world.loot_chests` and `world.loot_chests.locks`.

## Bigger game shapes

A game shape at two, three or four times its size can be a hammer entry of its own (0.2.0-dev.32.16):
`new ScaledShapeBlock { Of = "game:blueprint_voxel_block_wall_straight_4m", Scale = 2 }`, or the data section `scaledShapes`.
`Of` is the game shape's Kiln id; `WorldTables.GameShapes` lists the shapes this build has (id, size, cells, `DisplayName` and
`WhyNotScale(k)`). The item's boxes, snap offsets and colliders are the game's own values times the factor. A shape past 32
cells a side or 4,096 cells is refused with its size. Check `WorldTables.ScaledShapesAvailable`, and on a client
`WorldTables.LargeShapePreviewAvailable` for ghosts past the game's 1,024 cells.

## Several collision boxes

A prop with a model of its own can use `Colliders` instead of `Collider`: 1..16 `BoxCollider` entries, each with a `Size`
and optional `Center` in metres. This makes a table's top and legs solid separately. The placement check still uses the
enclosing box unless `Placement.Size` says otherwise.

Do not combine the two fields, use spheres or capsules in the list, or replace a borrowed game look's collision. Several
boxes need a floor or wall starter; the ceiling starter has a capsule.

## Names in the player's language

Since 0.2.0-dev.33.43 props, stations, containers, doors, beds and seats of a mod should show their name and
description in your language, if the mod brings the texts. Give them `texts`, a name and a description per language,
as [other blocks](https://frostdev.io/kiln/api/modding/blocks.html#texts-in-other-languages) do. In C# it is
`PropBlock.Texts`. The title of an opened container's window does not come from these texts. A mod that uses them needs
`"kiln": ">=0.2.0-dev.33.43"`. Nobody has seen a name change with the game's language yet.

## Check it

`kiln lint` checks the format and names; `kiln blocks show <name>` shows what it became. Keep names fixed after release.
A server test can check recipe refusal, one-time loot and save/restart state. A player must confirm crafting near and away
from the prop, tooltips, loot windows, lid/door animation and walking around the collider shapes.
