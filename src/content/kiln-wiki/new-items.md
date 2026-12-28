---
title: "New items and recipes"
nav: "New items"
description: "Add items and recipes, borrow other items' models, name them in every language, and place them in loot and traders."
status: "works"
updated: "2026-12-28"
---

A new item is a copy of an existing one (its **base**) with its own GUID, name, texts and values.

> **Generate a GUID once and never change it after release.** Saves store the id made from it.

To create an item without choosing a base or a GUID, start with [blocks](/kiln/wiki/blocks). dev.20+ adds the
`item-blocks` template and reusable loot-table blocks. To move existing gear while keeping its state, use
[inventory transfers](/kiln/wiki/inventory). Data on one item is [`InstanceData`](/kiln/wiki/inventory#item-data-and-saves),
rolled bonuses are [affixes](/kiln/wiki/affixes), and new gems and gem sockets are on [Gems](/kiln/wiki/gems).

## In a data pack

```json
{ "format": 1,
  "items": { "add": [ {
    "guid": "7d3e9b52-1c84-4f0a-a6d7-5e2b8c9f1a03",
    "name": "MyMod_Glacier",
    "base": "Weapon_T1_1H_SwordEpic_01",
    "model": "item:Weapon_T4_1H_SwordEpic_02",
    "icon": "icons/glacier.png",
    "texts": { "en": { "name": "Glacier", "description": "A blade of old ice." },
               "de": { "name": "Gletscher" } },
    "fields": { "damageSetup.dmgMod": 1.6, "rarity": "Epic" } } ] },
  "recipes": { "add": [ {
    "guid": "84d38550-b3df-426d-a42d-5b1259156447",
    "name": "MyMod_Glacier_Recipe",
    "station": "hand",
    "inputs": [ { "item": "Material_T1_Twigs", "count": 2 } ],
    "outputs": [ { "item": "MyMod_Glacier", "count": 1 } ] } ] } }
```

<!-- shot: item-tooltip | A new item's tooltip with its own icon and German name -->

Later rules can change it too.

**A gem socket on any gear (0.2.0-dev.29.11).** `"fields": { "gemSlotOverride": true }` gives your item a socket whenever
the game makes one, also on a ring, armour or a shield. Players can use the Shroud Forge on such a piece only while a mod
allows sockets on that kind of gear on their game (`Gems.AllowSockets`). See [Gems](/kiln/wiki/gems).

## In code

```csharp
public override void OnLoad()     // definitions go in before the save is read
{
    Content.Items.Register(new ItemDefinition
    {
        Guid = Guid.Parse("54b131f3-525f-451c-9976-a4bbcd8393c6"),
        Name = "MyMod_FrostEdge",
        BaseOn = "Weapon_T1_1H_SwordEpic_01",
        DisplayName = "Frost Edge",
        Fields = new Dictionary<string, object> {
            ["damageSetup.dmgMod"] = 1.5, ["rarity"] = "Rare" },
    });
}
```

## Looks: borrow from other items

| Key | Takes |
|---|---|
| `model` | another item's whole look: held, worn, on the ground |
| `icon` | another item's icon, or your own PNG |
| `perks` | other items' perks, per slot |
| `weaponType` | another weapon's category (skills and bonuses follow) |

Or your own: [3D models](/kiln/wiki/models), [icons](/kiln/wiki/assets).

## Texts

`texts` holds name, description, lore and more per language (`en`, `de`, `pt-BR`, …), falling back to English.
`displayName` and `description` set every language.

`Items.DisplayName(item)` (since 0.2.0-dev.29.15) gives any item's name in the player's language, read from the game's
texts, also on a joined client; for a new item, its `texts` for that language. A dedicated server answers the English name.
To draw an item's icon in a mod's window, see [Game UI](/kiln/wiki/game-ui).

To rename just one of the game's existing items, use the registry's
[per-entry translations](/kiln/wiki/registries#rename-one-stock-entry).

## Recipes

**Recipe unlock caveat (32.9):** a Kiln recipe with `"unlock": "always"` appears in the game's crafting list only
after the character picks up one of its ingredients in that world. This is the game's rule. Use a talent, NPC or quest
unlock if players must see the recipe from the start.

`station` is `"hand"` (the crafting menu), a recipe whose station to use, or a station's id. Traders are stations, so a
trade offer is a recipe at the trader, on its crafting tab. New recipes appear in a matching
crafting tab, with no unlock by default: players see them once they know an ingredient.

New recipes show after the game's own recipes in the order they were registered: the order of
`Content.Recipes.Register` calls and of a data pack's `recipes.add` list (since 0.2.0-dev.33.19,
[#356](https://github.com/Kiln-Team/kiln/issues/356)). A station of a mod's own keeps the same order in its menu.

**Water** (0.2.0-dev.30.3, mod API 0.2.13, thanks netjunk): `"water": 5` asks 5 charges a craft from the station's tank,
or from the player and the base in a crafting menu ([A recipe's water](/kiln/wiki/data-packs#a-recipes-water)). In code it
is `RecipeDefinition.Water`:

```csharp
Content.Recipes.Register(new RecipeDefinition
{
    Guid = Guid.Parse("1f0c8a52-3b7e-4d21-9a6c-2e5d8b4f7a10"), Name = "MyMod_Herb_Tea", Station = "0x6b8247d6",
    Inputs = [("Food_T7_raw_herb_Thyme", 2)], Outputs = [("Food_T7_dish_hydration_ThymeTea", 1)],
    Water = 5,                                       // charges from the station's tank each craft
});
```

`Water` is 0 to 1023 (`ArgumentException` otherwise); null keeps the base recipe's, 0 clears it. Give either `Water` or
`Fields["waterCharges"]`, not both (`ArgumentException`).

## Loot and drops

```json
"loot":  { "like": "Material_T1_Metal_Scraps", "stackSizeMin": 2, "stackSizeMax": 4 },
"drops": [ { "table": "like:Material_T1_Metal_Scraps",
             "countMin": 1, "countMax": 2, "chance": 0.25 } ]
```

`loot` makes it turn up wherever its `like` item does, as often. `drops` adds it to a table by GUID, or every table that
drops a `like:` item.

## Roll a perk on one existing item

On the server tick use a stamped item reference from the drop, chest or inventory. For example,
`await Items.SetPerkValue(item, 0, "game:perk_recharge_mana_t6", 150)` assigns 150 mana recharge to
this copy's first slot. For an ice damage share of 20% pass `"game:perk_damage_ice", 0.20` instead.
Check the returned `Ok` and `Reason`. A pending registration can be retried on a later tick.

The game controls when the slot unlocks. Kiln saves and syncs the choice. The game's own detail rows
need a Kiln client that can identify this copy. Read `Items.GearOf(item)?.Perks[0].ValueOverride`
for the number or call `Items.SetPerk(item, 0, null)` to inherit again. Use a discrete set of rolls
because each distinct perk and amount uses one registry entry. This covers a game perk's single
unscaled numeric row or damage or armour share.

## Give one copy a different bonus or buff

With a stamped item on the server tick, check `Items.ConfigWriteAvailable` and then the returned
`GearResult.Ok` and `Reason`. For example, `await Items.SetBonus(item, EquipBonus.Stamina, 25)` sets
this copy's stamina bonus to 25. `await Items.SetBonus(item, EquipBonus.Stamina, null)` restores the
type's bonus. Zero supplies zero. `Items.SetBonuses` takes a dictionary of game bonuses to nullable
numbers, in the same units as item blocks. Read the current choice with
`Items.GearOf(item)?.BonusOverride(EquipBonus.Stamina)`.

For a reusable item that gives a buff, `await Items.SetBuffDuration(item, 120)` sets a base duration of
two minutes on subsequent uses. `Items.SetItemConfig` and `Items.SetItemConfigs` take numeric impact
config IDs in game units. A program must bind the config for the number to have an effect. The game
still controls the running effect, its modifiers and the rules for activation. An ordinary food stack
has no addressable individual servings.

The values follow the copy through saves and moves. A nearby Kiln client that can identify it uses
the game's own detail rows where it can match the label and format. Calculated shield comparisons,
scaled rows and ambiguous labels keep their existing values and can show a separate “This item” line.
When comparing two items, the client has to identify each copy separately.

## What players need

`"clients": "kiln"`: the server sends definitions to Kiln players and refuses players without Kiln. Your own PNGs and
models aren't sent this way, so use `"clients": "mod"` and a modpack. With `modSync: off`, a player without Kiln can join, but
a Kiln item can crash their game. See [Who can join](/kiln/wiki/multiplayer#who-can-join).

## When a mod is removed

Its items stay valid until restart, and its recipes leave the menu. After a restart, saves keep the item as a placeholder,
`[Missing: <mod>:<item>]`. Stacks and gear survive, and the item returns with the mod. Since 0.2.0-dev.29.11 a mod's
gems stay as such placeholders too, in the inventory or in a socket, instead of turning into their base gem; a gem whose
effect was the mod's own code then does nothing ([Gems](/kiln/wiki/gems)).

The same should hold for an item Kiln can't accept, for example after a mod update with a mistake in it (since
**0.2.0-dev.33.41**, tested on a server, not yet seen by a player): its stacks stay as `[Missing: ...]` in chests, bags
and gear, and become the real item again once the mod is repaired. Before, they were gone with the next save, and what
was lost that way doesn't come back by itself. `kiln.log` names the item and the reason.

In the chests of a world you host from the game this holds since **0.2.0-dev.33.30** (not yet seen in a running game);
before, only bags, gear and dedicated servers were covered. If you lost items that way, the launcher's **Saves** page,
"Backups" list, may have a "safety copy for mod content" from that day.
