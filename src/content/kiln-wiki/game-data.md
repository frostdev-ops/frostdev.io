---
title: "Game data"
description: "Tune spells, creatures, attacks, buffs, perks and skill nodes with data packs, and clone them into new ones."
status: "works"
updated: "2026-12-28"
---

Same rules as items: changes belong to your mod, come off when it unloads, and reach Kiln players through the server. They
go in the same `content/*.json` files.

| Section | Holds |
|---|---|
| `templates` | creatures, projectiles, explosions: size, level, senses, colliders, lifetime |
| `arsenals` | enemies' attacks and when they use them |
| `sequences` | timed actions: when a cast fires, when its cost is paid |
| `buffs` | duration, effects |
| `perks` | damage bonuses, armour effects |
| `skills` | skill-tree nodes: cost, levels, values |
| `items` | also the values items pass to spells: mana cost, stamina cost, damage |

```json
{ "format": 1,
  "items": {
    "Ammo_T1_Spell_Fire_Ball_lvl10": { "impactValues.ManaCost": 30 },
    "Ability_DoubleJump": { "impactValues.StaminaCost": 5 } },
  "templates": {
    "Explosion_Player_Spell_Fireball_1": {
      "ColliderResourceComponent.colliders[0].dataArray[0].shape.radius": { "mul": 1.5 } },
    "Enemy_Vukah_*": { "@where": { "Faction.faction": "Vukah" },
                       "Enemy01BehaviorState.aggroSetup.viewRange": { "mul": 1.5 } } },
  "perks": { "Perk_Damage_Ice": {
      "damageModifier.distribution.magicalIceDamage": { "mul": 2 } } },
  "skills": { "item:Ability_DoubleJump": { "costs": 1 } } }
```

Paths use the game's field names. Template paths start with the component's name. `[i]` picks a list element, `[*]` all of
them. Find them with `kiln catalog search` or the admin **Game data** page.

## When a change shows

| Data | Takes effect |
|---|---|
| creature behaviour, attacks, colliders | at once, for every creature of that kind |
| level, size, lifetime | the next spawn |
| spell values (damage, radius, buff) | the next cast |
| costs | the next payment |
| cast timing | the next time the action plays |
| skill node costs | the next unlock |

The server decides, so players without Kiln play along. Their tooltips and some timings may show the game's values.

Some data the game reads only once, when it starts: the balancing table (experience per level, Flame Altars per flame
level, the level cap) is the best-known case. A change made from `OnLoad` comes too late for it: the game keeps what it
read. Since 0.2.0-dev.28 a boot mod changes such fields before the game reads them, with a
[resource patch](/kiln/wiki/onboot#resource-patches). Since 0.2.0-dev.31 (dev.31+) the balancing table is also the `balance`
[registry](/kiln/wiki/registries): fields such as `balance.levelCap` and `balance.xpPerLevel[2]` under Kiln's own names, applied at start.

Since 0.2.0-dev.32 (mod API 0.2.33) the `buffs` and `abilities` [registries](/kiln/wiki/new-registries) give a buff's duration and
stacking and an ability's timing (when a cast releases, hits, pays and applies a buff) the same stable names. A data pack's
`buffs` and `sequences` sections keep working with the game's paths; a registry edit is the later layer and wins, and the report says
so. So do `creatures`, `arsenals`, `perks` and `skills`: the same creature, attack, perk and skill-node values as `templates`,
`arsenals`, `perks` and `skills` sections, under Kiln's names. A spell's costs stay its item's (`items.manaCost`, `items.staminaCost`).

## Clones

A `templates` change is global. For one creature, use [Creatures](/kiln/wiki/creatures). For a new kind with its own name
and values, clone it:

```json
"templates": { "add": [ {
  "guid": "6b1e0c52-93a4-4f7e-b2d8-1c5a7e9f3d40",
  "name": "MyMod_Elite_Vukah",
  "base": "Enemy_Vukah_Melee",
  "fields": { "Level.dataStorage[0]": 20, "ScaleComponent.uniformScale": 1.4 } } ] }
```

Spawn it by name. `perks` and `buffs` take clones too, with names per language. A cloned perk has applied a cloned buff on hit
in a real game, joined, with the mod on both sides. A perk runs only once its enhancement is unlocked.

Players' games must know clones: set `"clients": "kiln"`.

Since 0.2.0-dev.33.42 a clone of a `sequences` entry can also get events its base doesn't have, copied whole from any
sequence: `addEvents` in a data pack, `GameDataClone.AddEvents` and `GameDataEventCopy` in C#. Players who join need
that version. In a data pack the plain GUID of a sequence means every part of it, and `<guid>#0` the first part alone.
A server's change to one part should now stay on that part in players' games. Nobody has seen either in a real game yet.

**A clone can name a drop table** (since 0.2.0-dev.32.25, kiln#198). On a template **clone** such as a crop's growth stage,
`DefaultInventory.defaultInventory` (and `TransformToLoot.defaultInventory`) takes a [drops](/kiln/wiki/registries#a-drop-table-of-your-own-for-a-custom-crop)
registry id (`game:<table>`, or `<mod>:<name>` of a table you add with `Drops.AddLike`) or a table's GUID. A game template
keeps its own table: setting one there is refused (`{"reset": true}` back to the game's value still works); edit the table
through the drops registry instead. This is a server-side edit: joined clients get the clone without the table reference.

**Copy components, grow arrays and reorderable `templates.add`** (since **0.2.0-dev.32.30**, kiln#198):

- `"copyComponents": { "Destructible": "Prop_Door_Large_Iron_02" }` deep-copies whole components from a donor template
  (name, GUID, `0x` id or `item:` id). Template clone operations always run in this order: `removeComponents`,
  `addComponents`, `copyComponents`, `growArrays`, `fields`.
- `"growArrays"` accepts an integer count (duplicating the last element on non-empty lists or appending zeroed elements on
  empty non-variant lists) or `{ "count": N, "type": "<TypeName>" }` to seed or append concrete element types on
  variant lists (such as `BoxColliderData`).
- From C#, use `GameDataClone.RemoveComponents`, `AddComponents`, `CopyComponents` and `GrowArrays` (with
  `GameDataArrayGrow`).
- Forward references inside `templates.add` (such as a plant's `Upgrade.levels[2].upgradeEntity` naming another added
  clone listed earlier or later) apply regardless of entry order.

### How many effects a player can have

Since 0.2.0-dev.33.38 a player can have 128 effects (buffs) at the same time, instead of the game's 16. Gear, food, potions,
scrolls and mods share this room. Harmful effects (debuffs), creatures and NPCs keep the game's 16. It works on a server or in
a game you host with Kiln. `"expandedRoom": false` in `kiln/config/content.json` goes back to 16.

`Content.Buffs.GetSlotBudget(player)` says how many effects the player can hold, how many are in use and what holds them.
Ask for the capability `gamedata.buff_slot_budget` first; `gamedata.expanded_buff_slots` says whether the larger room is on.

### Room for buff clones

Since 0.2.0-dev.29 a game or server has room for 4,096 buff clones, all mods together (1,024 before).
`Content.Buffs.GetBudget()` says how much is left. `Content.Buffs.Define(clone, new DefinitionRegistrationOptions(...))`
answers Registered, AcceptedNextStart or Refused, with a code and a reason, instead of throwing, and
`GetRegistration(id)` reads the answer later. A definition accepted for the next start is stored under
`kiln/data/gamedata/pending/<mod>/` and registers at the next start once its mod is loaded again. Define many buffs in a
data pack or before the world loads, so they are published together. New refusals with a reason: buff id 0, a game
buff's id, another clone's id, room full. If the larger room can't be reserved next to the game's data, it stays 1,024
and kiln.log says so (`gamedata.expanded_buff_room`).

Joining a server with many mod buffs needs Kiln. A player whose game has less room than the server uses is turned away at
the join, with how many the server uses and how much room their game has; before, they got in and saw wrong or missing
buffs. A dedicated lab server ran with 4,096 clones.

## From code

`Content.Templates`, `Arsenals`, `Sequences`, `Buffs`, `Perks` and `Skills` work like `Content.Items`: get an entry, read or
set a path, reset it.

### Search a long list

Each `ReflectedResource.Get` reads the whole resource. To find one entry, use `FindIndex` once. For example,
`knowledge.FindIndex("playerKnowledge.values", "id", 0x00ec3c3eL)` returns the first matching index or `-1`.
To read the IDs in order, call `knowledge.GetAll<long>("playerKnowledge.values", "id")`. It returns a separate array
and keeps duplicates. Changing the array leaves the game data alone.

Each call reads its own snapshot. If you need the index and all the IDs from exactly the same read, call `GetAll`
once and search that array. Check the Kiln log for the slowest mods if content setup takes too long.
