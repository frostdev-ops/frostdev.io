---
title: "Data packs"
description: "Change items, recipes, loot and drops with JSON in your mod. They apply at world load and come off with the mod."
status: "works"
updated: "2026-12-27"
---

[Data pack or code?](/kiln/wiki/data-pack-or-code) compares edits to game data with changes that need C#.

Use the [Data Pack Generator](/kiln/datapack-generator) to browse game data, make changes, and check your pack. Use **Add to Kiln** to review an install or update in Kiln 0.2.0-dev.32.10 or newer. You can also download the ZIP and drop it onto **Add mods** in Kiln.

Use **Open pack** to open a data pack ZIP or a JSON file from a mod’s `content/` folder. For a ZIP, use **Content file to edit** to switch between files. **Download ZIP** exports the whole pack with your edits and keeps the original paths and contents of files you left alone. **Download selected JSON** exports just the file you are viewing.

JSON files in your mod's `content/` folder. Kiln applies them at world load, before the save is read, in mod load order. Unload
the mod and they come off. Edit a file on a running server and they apply again within seconds.

```json
{
  "format": 1,
  "items": {
    "Material_T1_Wood_Logs": {
      "maxStackSize": 1000
    },
    "Weapon_T1_1H_SwordEpic_01": {
      "damageSetup.dmgMod": 1.25,
      "rarity": "Epic"
    }
  },
  "recipes": {
    "Ammo_Arrow_T1_Flint": {
      "outputs": { "mul": 2 }
    }
  },
  "loot": {
    "Material_T1_Wood_Logs": {
      "stackSizeMin": 5,
      "stackSizeMax": 20
    }
  },
  "drops": {
    "*": {
      "count": { "mul": 2 }
    }
  }
}
```

| Section | Changes |
|---|---|
| `items` | stack size, rarity, damage, armour, fuel, comfort, any item field |
| `recipes` | ingredients, results, crafting time, water, unlock |
| `loot` | random loot of chests and pickups, per item |
| `drops` | enemy drops and fixed chests, by table |
| `gear` | a weapon's or armour's numbers as the tooltip shows them: power, armour, rarity, levels (dev.30+) |
| `gearRules` | the game's balancing values for gear: durability per rarity, socket chances, the workbench's unlock cost (dev.30+; needs `"boot": true`) |
| `registry` | the same data, and creatures, loot odds, world rules and more, by names Kiln keeps stable (dev.31+; twelve more in dev.32) |

A recipe with `"unlock": "always"` appears in the game's crafting list only after the character picks up one of its
ingredients in that world. That is the game's rule. Use another unlock, such as a talent, NPC or quest, if players need
the recipe from the start.

New recipes show in the game's crafting list after the game's own, in the order of your list (since 0.2.0-dev.33.19).

The same files hold [game data](/kiln/wiki/game-data) and [new items](/kiln/wiki/new-items). Since **0.2.0-dev.32.30**
(#198), template clones also support `"copyComponents"`, `"growArrays"` and forward references across `"templates.add"`,
`"drops"` `"add"` entries support `"fields": { "entries": [...] }` while `"alter"` entries support
`"list": { "clear": true }` at `GameStart` so cloned crop drop tables can clear or replace copied vanilla stacks cleanly
([Registries](/kiln/wiki/registries#a-drop-table-of-your-own-for-a-custom-crop)), and [VS Code](/kiln/wiki/vscode)
template fields complete bare template ids/GUIDs as well as `item:` entries.

Since 0.2.0-dev.31 (dev.31+) a pack's `registry` section edits the same data, and more, by names Kiln keeps stable across
game updates: [Registries](/kiln/wiki/registries). Since 0.2.0-dev.32 (mod API 0.2.33) twelve more registries are there: creatures,
arsenals, perks, skills, buffs, abilities, the world's build rules, difficulty bounds, limits and loot odds
([The dev.32 registries](/kiln/wiki/new-registries), [Loot odds and levels](/kiln/wiki/loot-rules)).

## Skill-point rewards

In the [Data Pack Generator](/kiln/datapack-generator), open **Progression**. To match the 32.10 sample, set **Skill points per Shroud Root** to **2**, **Skill points per Elixir Well** to **4**, and **Skill points per level-up** to **3**. Add each change, then choose **Add to Kiln** or download the ZIP.

Root and well rewards need Kiln 0.2.0-dev.32.10 (mod API 0.2.38) or newer. Restart after changing them. In multiplayer, install the same pack on the server and every client. A pack can also override one specific root or well through the `knowledge` registry; that edit takes precedence over the setting for all roots or all wells.

**With another mod that writes skill points (0.2.0-dev.32.14).** A mod outside Kiln's registry, such as a ShroudForge
Lua mod under hosted ShroudForge or a native DLL, can write the amounts at run time. Kiln keeps the copy the game reads in
step with it, and a pack's explicit edit wins: an amount your pack sets stays yours (kiln.log says "keeps Kiln's value"),
and every amount it does not set follows the other mod. An edit to the vanilla value sets nothing, so that amount follows
the other mod too.

## Picking entries

By name (`"Material_T1_Wood_Logs"`), id (`"0x2b0cf1d5"`), pattern (`"Material_*"`, `"*"`), or conditions on the game's
original values:

```json
"*": {
  "@where": {
    "maxStackSize": ">1",
    "category": "Materials"
  },
  "maxStackSize": { "mul": 4, "max": 9999 }
}
```

Don't guess names or paths: use `kiln catalog search` ([catalogs](/kiln/wiki/catalogs)) or `Content.Dump()`, which writes
every entry to `kiln/data/content/dump.json`. `kiln lint` checks them.

## Values

A plain value sets the field: a number, `true`/`false`, a name (`"Epic"`), seconds for times. An object changes the game's
original value:

| Op | Does |
|---|---|
| `{"mul": 4}` | multiply |
| `{"add": 10}` | add |
| `{"min": 1, "max": 9999}` | keep within limits |
| `{"raiseOnly": true}` | only ever raise it |
| `{"set": 5}` | set it |

A field that points to something else (a model, a template, a perk) takes `"item:<name>"`, a GUID or `"none"`. On a game
item that needs `"@refs": true` in the rule. Since 0.2.0-dev.33.33 a target Kiln can't find is written all the same, with
a warning in `kiln.log` that names the mod, the file and the rule, so read the log. Be careful with UI images: the game
stops when it draws one that doesn't exist.

## A recipe's water

New in 0.2.0-dev.30.3 (thanks netjunk). `"water"` on a new recipe, or `"waterCharges"` in a change to a game recipe, is
the game's own recipe water: **charges a craft**, what the recipe screen shows as its Water row ("Water 92 / 2": 92 at
hand, 2 a craft). A whole number from 0 to 1023. The game takes it when a craft starts:

| Where the recipe is crafted | Where the water comes from |
|---|---|
| one of the **6 stations with a tank**: Seedbed (150 charges), Oven, Cooking Station, Laboratory, Coffee Brewer (100 each), Beehive (50) | the station's own tank, which the player fills with a watering can or the station's Fill |
| a **crafting menu**: `"hand"`, the Workbench, the Kitchen, an NPC's crafting | the player and the base: the crafter's water containers, then the base's wells and barrels |
| a factory station **without** a tank (Smelter, Forge, Kiln, Loom...) | nowhere: it never starts the recipe |

```json
{
  "format": 1,
  "recipes": {
    "add": [
      {
        "guid": "1f0c8a52-3b7e-4d21-9a6c-2e5d8b4f7a10",
        "name": "MyMod_Herb_Tea",
        "station": "0x6b8247d6",
        "water": 5,
        "inputs": [
          { "item": "Food_T7_raw_herb_Thyme", "count": 2 }
        ],
        "outputs": [
          { "item": "Food_T7_dish_hydration_ThymeTea", "count": 1 }
        ]
      }
    ],
    "Food_T3_Meat_Chicken_Soup": {
      "waterCharges": 3
    }
  }
}
```

- Without `"water"`, a new recipe has its base recipe's water, or none with only a `station`; `0` clears a base's.
- A recipe that asks more than its station's tank holds never starts.
- **Not the "Water" item.** `Food_T1_raw_hydration_Water_Pouch_Filled_DEPRECATED` is the game's old canteen. As an
  input, a craft takes that item from the player, never tank water, even though the recipe screen borrows its name and
  icon for the water row. `kiln lint` warns about it and about water at a station without a tank
  ([KL408](/kiln/wiki/lint#kiln-lint)).

From code: `RecipeDefinition.Water` and `ContentEntry.CraftingWater` ([below](#from-code)).

## Gear numbers and gear rules

Two sections edit gear (dev.30+, mod API 0.2.12). `gear` speaks in the numbers the game's tooltip shows ("power 30", "physical
armour 45") instead of solving damage multipliers by hand:

```jsonc
{
  "format": 1,
  "gear": {
    "Weapon_T1_1H_Sword_Craft": {
      "power": 30,
      "damage": { "cut": 0.75, "fire": 0.25 },
      "levels": [5, 5]
    },
    "Armor_T2_*": {
      "@where": { "rarity": "Rare" },
      "armor": {
        "physical": { "mul": 1.2 }
      }
    }
  },
  "gearRules": {
    "rarityDurability": [0.9, 0.95, 1, 1.1, 1.25],
    "socketChance": { "epic": 0.75 }
  }
}
```

`gearRules` changes values the game reads once, when it starts, so the mod needs `"boot": true` (see
[OnBoot](/kiln/wiki/onboot#resource-patches)). One wrong value leaves that file's `gearRules` out, with the reason in `kiln.log`, and two mods
that set the same member conflict. The server's values act for everyone; a Kiln client shows them in its tooltips, a player without
Kiln plays with them and sees the game's numbers.

**Since 0.2.0-dev.32** each `gearRules` key is also a field of the `balance` [registry](/kiln/wiki/registries) of the same name
(`rarityDurability.<rarity>`, `socketChance.<rarity>`, `durability.start`, `unlockCost.seed`, and so on: 19 fields), and Kiln writes
a file's values through that mapping **where it gives the same bytes**. At every start Kiln builds the table both ways and serves the
registry's copy only when the two are identical; otherwise the old way, with the reason in `kiln/state/registry.json`
(`frontEnds`). Nothing changes in your file or in the game. A registry edit of the same field still wins over the file. The `gear`
section stays a data pack on purpose: one registry edit per gear key doesn't always mean what the rule means. `lootRarityRates` is
still refused: use [`lootRules`](/kiln/wiki/loot-rules). A walkthrough (a mod of one manifest and one data file) is `docs/kiln/modding/gear-rules.md` in Kiln's repository, on [GitHub](https://github.com/frostdev-ops/kiln).

## When two mods disagree

Later entries win within a pack, the later mod between packs, and code over packs. Conflicts and problems are logged per
file and don't stop the rest. Registry edits (dev.31+) are reported alongside these: the launcher's Conflicts view shows
which edit won and why one was refused ([Registries](/kiln/wiki/registries#several-mods-one-field)).

## Structures: a schematic placed for you

Since 0.2.0-dev.32.16. Put schematics (`.kschem`, from `Schematic.Save` or `/build capture <name>`) in a `structures/`
folder beside `content/`, and say in a `"structures"` section when each one goes into the world. No code is needed, so a
data-only mod works.

```json
{
  "format": 1,
  "structures": {
    "watchtower": { "at": [3024, 902.6, 1552], "rotation": 90 },
    "camp":       { "schematic": "camp-small", "place": "command", "mode": "merge" },
    "shrine":     { "place": "event", "event": "first-flame", "at": [3100, 905, 1600], "displayName": "Ancient Shrine" }
  }
}
```

| Key | Default | Meaning |
|---|---|---|
| `schematic` | the structure's name | a file in the mod's `structures/` folder (a plain name, `.kschem` added if missing) |
| `place` | `"once"` | `"once"`: once per world at `at`, as soon as the world runs. `"command"`: when asked. `"event"`: when `event` is raised |
| `at` | none | `[x, y, z]` in metres; needed for `"once"`. A request's own point wins |
| `rotation` | `0` | `0`, `90`, `180` or `270` degrees about the vertical |
| `mode` | `"replace"` | `"replace"` (every cell, air too) or `"merge"` (only the schematic's solid cells) |
| `clearProps` | `false` | remove building props in its box first |
| `flags` | none | `"inBases"`, `"respectZones"`, `"allowAltars"`, `"transient"`, `"gameSave"`. Without `inBases` it is not placed into a player's base |
| `event` | none | the event's name; needed with `"place": "event"` |
| `repeat` | `false` | `"command"` and `"event"` only: placed again at every request |
| `displayName` | the schematic's name | what `/structure` shows |

A structure's id is `<mod>:<name>`. Kiln places it **as your mod**, once per world: a restart, a reload or a second request
does not place it again, and renaming the mod or the structure places it again. A rule that cannot work (an unknown
`place` or flag, `"once"` without `at`, a missing schematic) is a pack error that names the structure; the pack's other
structures still apply. If a paste is refused (a base, a zone, tiles that did not load), kiln.log says why once and it is
not tried again until the pack applies again, the next start, or someone asks.

Admins use `/structure list`, `/structure place <mod>:<name> [0|90|180|270] [x y z]`, `/structure event <name> [x y z]` and
`/structure forget <mod>:<name>`. Code uses `Build.PlaceStructure`, `Build.RaiseStructureEvent` and `Build.ForgetStructure`,
checked with `Build.StructuresAvailable`. It is a normal Build edit on the server: bases, zones and altars follow the
flags, and `/build undo` takes a player's placement back.

## Rules on your own added items

Since 0.2.0-dev.32.11, for a mod built for the [Gate](/kiln/wiki/gate) (`"gate": 1`). Most of its data pack rules become
registry edits, but a rule that names an entry **the same mod adds** (`<modid>.<name>` in an `add` list of one of its
`content/*.json` files) stays an ordinary data pack rule. The registry knows such an item only from each world's start, so
the rule applies to it as it did before the Gate. Flamebound Ledger's placement collider is one:

```json
{
  "format": 1,
  "items": { "add": [ { "name": "kiln-storage-terminal.flamebound-ledger", "base": "Prop_Storage_24_T1_Box", "guid": "..." } ] },
  "itemdata": { "kiln-storage-terminal.flamebound-ledger": { "equipment.placementColliders[0].dataArray[0].shape.halfSize.x": 0.438 } }
}
```

kiln.log names the rule and says it "stays a data pack rule of the old path": that is not an error.

- **Selectors:** name added entries `<modid>.<name>`. A glob counts only when its literal prefix starts with `<modid>.` and
  it matches one of your added entries; that whole rule then stays on the old path, game entries it matches included.
  `*`, `Prop_*` and unprefixed names go on as before.
- **Sections:** `items`, `gear`, `itemdata` and `loot` on your added items, `recipes` on your added recipes, `perks`,
  `arsenals`, `buffs` and `skills` on entries you add there, and a recipe's `inputs` or `outputs` that name an added item.
- **Not covered:** an item you add from code (`NewContent.Register`) is not in a pack's `add` list. A rule that names it, or
  another mod's added item, by its debug name is refused: use its Kiln id from `registry.json` (`other-mod:thing`).
  Before 0.2.0-dev.32.11 the stage refused each value of such a rule and applied it nowhere.

## From code

```csharp
Content.OnReady(_ =>
{
    Content.Items.Get("Material_T1_Wood_Logs")!.MaxStack = 2000;
    Content.Recipes.Get("Tool_basic_FishingRod_T0_PK")!.CraftingDuration =
        TimeSpan.FromSeconds(5);
});
```

`OnReady` runs after the packs at every world load. `Content.Apply(json)` takes the pack format from code. In a mod built
for the [Gate](/kiln/wiki/gate), per-entry writes like the ones above are grouped into one registry change a step, and
`Content.Apply` stays the fastest way to write many entries ([Content writes in a Gate mod](/kiln/wiki/gate#content-writes-in-a-gate-mod)).

A recipe's water (0.2.0-dev.30.3, mod API 0.2.13): `Content.Recipes.Get(...)!.CraftingWater = 3` sets a game recipe's
charges a craft (0 to 1023; `Reset("waterCharges")` puts the game's back), and `RecipeDefinition.Water` gives a new
recipe its water ([New items and recipes](/kiln/wiki/new-items#recipes)).

## What players see

Kiln players get the server's values. Players without Kiln:

| Change | Without Kiln |
|---|---|
| loot and drops | works: rolled on the server |
| stack size | right on the server; splitting may look odd for a moment |
| recipes | the server crafts by its recipe; their menu shows the old one |
| item stats | the server's values apply; tooltips show the old numbers |

## Big stacks and removing mods

Safe while the server runs. After a restart without the mod, stacks above the game's size are cut down the next time they
move. That's the game's own rule.
