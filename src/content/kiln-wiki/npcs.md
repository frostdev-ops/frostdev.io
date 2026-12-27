---
title: "Friendly NPCs"
nav: "Friendly NPCs"
description: "Place NPCs and make new ones, with a roster entry, vendor stock and voiced lines, in the game's own directory and menus."
status: "works"
updated: "2026-12-27"
---

Kiln provides the **framework for NPC and NPC-dialogue mods**; it adds no NPCs or conversations of its own.
Players see nothing new until they install a mod that uses it.

To recruit and house the game's own survivors from a server mod, give villagers a day plan, or give an NPC a body and animations of
its own (dev.31+), see [Survivors, routines and NPC bodies](/kiln/wiki/survivors).

To change what the game's **own** NPCs say (the bubble over a villager, its farewells, the line it speaks when its menu opens,
topics on its talk page), see [NPC speech and dialogue](/kiln/wiki/npc-dialogue) (bubbles since dev.31.16, the rest in
0.2.0-dev.32, mod API 0.2.33).

The [quest engine](/kiln/wiki/quests) runs the logic. This page is what the game itself shows: your NPCs in its roster, your quests
in its journal, your lines in its NPC menu, with per-language text and voice.

<!-- shot: npc-directory | A new NPC in the game's NPC directory -->

| You use | Without Kiln | `clients` | `side` |
|---|---|---|---|
| A quest, a dialogue, `clone`, `roster`: the default | refused | `mod` | `both` |
| `"journal": "chat"`, `"native": false` | chat lines | `none` | `server` is enough |
| New knowledge ids only | join | `none` | `server` is enough |
| A game NPC placed as a giver, nothing else | see it | `none` | `server` is enough |

It must be `mod`, not `kiln`: the game builds these from your files at boot, before any server connection. So changes need a
restart.

## An NPC

In `quests/*.json`:

```jsonc
{ "format": 1,
  "knowledge": { "tobin_met": { "scope": "world" } },
  "npcs": {
    "tobin": {
      "template": "NPC_Workshop_Fisher_Trader",      // the base: look, behaviour
      "clone": { "guid": "299d68c5-0000-4000-8000-000000000001",   // fixed forever
                 "name": "MyMod_Tobin" },
      "names": { "en": "Tobin the Wanderer", "de": "Tobin der Wanderer" },
      "description": { "en": "Tobin trades a little and keeps a fire going." },
      "dialogue": "tobin",
      "place": { "near": "player", "distance": [25, 45], "yaw": 90, "once": true, "unlock": true },
      "roster": {
        "unlock": "tobin_met",
        "roamingRange": 10,
        "summonItem": {
          "guid": "83ff4ce1-0000-4000-8000-000000000002", "name": "MyMod_TobinTool",
          "base": "NPC_Townsfolk_Male_Villager_08_fisher_Trader",
          "texts": { "en": { "caption": "Tobin's Whistle" } },
          "refs": { "equipment.placedEntity": "299d68c5-0000-4000-8000-000000000001" } } },
      "vendor": { "recipes": [ {
        "guid": "7797ab3a-0000-4000-8000-000000000003", "name": "MyMod_TobinFibre",
        "station": "0xc4acc104", "unlock": "always",
        "inputs": [ { "item": "Material_T1_Twigs", "count": 2 } ],
        "outputs": [ { "item": "Material_T1_Plant_Fibre", "count": 1 } ] } ] } } } }
```

A quest clone keeps any combat body another mod installed on the original villager at startup.
The clone has its own template and entity. It stays peaceful until a mod gives it an order.

## Placing

`place` takes `"near": "player"`, an NPC id or `[x, y, z]` with `"distance": [min, max]`, or `"at": [x, y, z]`. It uses real ground
outside every base; `"inBase": true` allows a base, and `"exact": true` takes `at` as it is. The place is kept per world.

| `place` of | If not unlocked | `"unlock"` default |
|---|---|---|
| a game NPC | Kiln grants the unlock for this world, then spawns. It stays, even after the mod is removed | `true` |
| a clone with `roster.unlock` | Kiln waits for your knowledge, then spawns | `false` |
| a clone without `roster` | no such rule | |

The game destroys a locked roster NPC about a second after it spawns, and allows one entity per NPC. Kiln checks 3 s after a spawn
and tries again, up to 5 times. `"once": true` won't place it again after it dies.

## Multiple copies

Declare a group during mod setup with `var fishers = Quests.DefineNpcCopies("dock", "NPC_Workshop_Fisher_Trader", 6);`.
The SDK bakes a separate non-roster quest clone for each slot. Set `"side": "both"` and `"clients": "mod"`
in `kiln.mod.json`. Install the same build, including `quests/generated/<mod>.json`, on the server and
every client. A server-local export cannot supply copies to joining clients.

After the save and entities load, call `fishers.Spawn(3, point, wanderRadius: 8)` on the server tick.
The radius controls ordinary roaming in metres. Tasks and the separate home leash still apply.
Too few free slots place nothing. If a later spawn fails, check the result's `Reason` and `Copies`
for partial success. Use `fishers.List()` to find current copies and `fishers.Remove(slot)` to remove one.
Keep the mod, group ID and source template stable for this world. Save slot numbers across restarts
because entity IDs can change. Increase the declared count and rebake to add slots. Remove unwanted
copies before shrinking the group.

## Trades

**Recipe unlock caveat (32.9):** a Kiln recipe with `"unlock": "always"` appears in the game's crafting list only
after the character picks up one of its ingredients in that world. This is the game's rule. Use a talent, NPC or quest
unlock if players must see the recipe from the start.

A vendor's stock is its workshop's recipes. A clone shares its base's workshop, so your recipes also show at the base NPC. The tab's
requirement row may show the role in red; crafting still works.

## The summon tool

`summonItem` works like the game's tools: it places or moves the NPC and assigns it to a bed. Expect it to be used up by placing.

The Survivors list draws an NPC from its tool: the row's title is the tool's name, the page's text its description. So an inline tool
takes the NPC's `names` and `description`, per language. A name of its own is replaced, and lint warns (KL313). Say what the tool is
in its `caption` or `lore`.

## Quests and lines

Quests go in the game's journal by default. `"source"` picks the journal's portrait. A step's `marker` can take a `name` for the map.
Dialogue goes in the game's menu by default: see [Dialogue](/kiln/wiki/quests#dialogue).

```jsonc
"dialogues": {
  "tobin": {
    "start": "hello",
    "nodes": {
      "hello": {
        "text": { "en": "Well met, Flameborn." },
        "voice": "tobin_hello",     // a voiceover step of assets/cook.json
        "options": [
          { "text": { "en": "I can find kindling." },
            "if": { "quest": "tobin_kindling", "is": "available" },
            "do": [ { "start": "tobin_kindling" } ],
            "reply": { "en": "Bless you." }, "hint": "Attention", "goto": "end" },
          { "text": { "en": "Who are you?" }, "reply": { "en": "A wanderer." },
            "once": true } ] } },
    "farewell": [ { "text": { "en": "Keep warm." } } ] } }
```

On a game NPC your topics add to its own. On a clone they replace the base's.

`kiln lint` reports what the game can't do (KL312). So does the build, which then leaves out that mod's native data: its quests use
chat lines.

## A combat body for a single NPC

Put `combat` in an NPC block to let that villager take combat orders. For example, add this to
`blocks/village.json` in a mod with `"boot": true`, `"side": "both"` and `"clients": "mod"`.

```json
{
  "format": 1,
  "npcs": {
    "tobin": { "name": "Tobin", "body": "fisher", "combat": { "styles": ["swordAndShield", "dualDaggers"] } }
  }
}
```

Only Tobin gets this body. He stays peaceful until a mod gives him an order. An empty `"combat": {}`
chooses the companion brain and sword and shield. C# uses `Combat = new NpcCombat()` on an `NpcBlock`
and takes effect at the next start.

Another mod can also give Tobin a body by putting `"village:tobin"` in a `VillagerCombatBlock`'s
`Villagers` list. Use the mod id and original block name, including after a rename. The block must be
present at start and use a game villager on the player's skeleton. If the original already has a body,
the clone inherits that brain. A missing death guard leaves all villagers as civilians.

## Moving villagers

```csharp
Villager? v = Villagers.Find(templateGuid);   // or Villagers.Of, Villagers.List
v.Teleport(pos, yawDegrees: 90);              // moves it; that becomes its home
v.GoTo(pos);                                  // walks there
v.Stay();
v.Follow(player, distance: 4, catchUp: 40);
[Subscribe] void OnState(VillagerStateEvent e) { /* e.NpcId, e.From, e.To */ }
```

Since 0.2.0-dev.31 a `GoTo`, `Teleport`, `Stay` or `Follow` from a mod suspends the villager's [routine](/kiln/wiki/survivors#a-day-plan)
until its owner calls `Routines.Resume`. `Follow` and `Stay` work in a real game. Past about 20 m a follower may turn back. Past `catchUp` it teleports to the player.

Since 0.2.0-dev.33.3 (server) a villager can also walk to a point and keep its order, and a fighting villager can fight
from range:

```csharp
if (!Capabilities.Is("villagers.walk") || !Capabilities.Is("villagers.combat")) return;
var cleared = VillagerCombat.ClearTarget(v);    // forget the current target (since 0.2.0-dev.33.2)
if (!cleared.Ok) { Log.Warn(cleared.Reason); return; }
VillagerWalk walk = v.WalkTo(point);           // await walk.Completion to wait for arrival
```

`VillagerFightOptions.Range` gives a fighting villager the game's archer or caster behaviour and the distance it keeps,
and `VillagerAttacks.Choose` lets your mod pick each attack. See
[Ranged and caster villagers](https://frostdev.io/kiln/api/modding/ranged-villagers.html) and
[Walking a villager](https://frostdev.io/kiln/api/modding/villager-walk-and-travel.html).

## Don't rename

Ids come from your mod's, quest's, step's, dialogue's and node's names, and an option's position. Rename or reorder and saves drop
what they held. Add new options at the end of a node.

Removing a mod drops its objects at the next start. Quest progress stays in the world's data.

## Limits

The Survivors roster holds 128 NPCs in all since 0.2.0-dev.29 (35 are the game's, so 93 for all mods together; 64 and 29
before). 8 knowledge operations per line, 1 requirement per line. A vendor can't have a workshop
of its own yet. A marker has one place per step, so everyone goes to the same spot.

### A roster of 128

The game keeps its NPCs' unlock states in one 64-bit value. Past 64 entries Kiln keeps a second unlock page beside each
world's NPC registry, installed only when a mod's roster needs it. A mod's NPCs are ordered by key name, not by file
order. `NativeQuests` reads the roster and its unlock states (`GetServerRosterWorld`, `GetUnlock`, `GetRosterBudget`,
`RosterUnlockChangedEvent`, and the client side's `GetClientRosterWorld` and `GetClientUnlock`).

- **Everyone needs 0.2.0-dev.29.** A world whose mods add more than 29 roster NPCs needs Kiln 0.2.0-dev.29 or later on
  the server and in every player's game: an older Kiln refuses those mods' NPCs and quests, and that world loses their
  progress once it is saved. Update Kiln everywhere before such a mod is added.
- **A roster that doesn't fit stops the start.** With 129 or more (or 65 or more where the second page can't be
  installed), the game or server stops at its start, before any world loads, and names the mods: in kiln.log, in
  `kiln/state/roster-refused.json`, and in a game client in a message box that closes after 60 seconds. The exit code is
  0x4B02 (status 2 under Wine). No save is opened without the mods' NPCs and knowledge.
- **When the whole build of the mods' NPCs and quests fails**, the start stops too (0x4B03, status 3 under Wine,
  `kiln/state/content-refused.json`), and kiln.log names the mods and what failed. A mod whose own quests have an error
  still loads without them. One mod with a field of the wrong type in `kiln.mod.json` (for example `"side": 5`) is now
  left out alone and named, where before it took every mod's NPCs and quests with it.

The 128-entry roster ran on a dedicated lab server only. In a game client, a hosted world included, a missing second
page is not computed again, so locked NPCs from index 64 up are kept until the game's next evaluation; nothing unlocked
is ever removed by it.
