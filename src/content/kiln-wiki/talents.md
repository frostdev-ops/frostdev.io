---
title: "Talents"
description: "Add nodes to the game's own skill tree, or give your mod a whole talent tree of its own."
status: "works"
updated: "2026-12-27"
---

Two ways, both in `skills/*.json`, both with `"side": "both"` and `"clients": "mod"`, because the game builds the same tree
from the same files. Start with `kiln new talents MyTalents`.

| | The game's tree | A Kiln tree |
|---|---|---|
| Drawn by | the game's skill screen | a Kiln screen in the game's look, from the pause menu or a key |
| Paid with | the game's skill points | its own points, or a share of the game's |
| Effects | run by the game | attributes, buffs, game-node effects, programs, abilities, code |

## Nodes in the game's tree

<!-- shot: game-tree-nodes | New nodes in the game's skill tree -->

```json
{ "format": 1,
  "gameTree": { "nodes": [
    { "guid": "3e2f6a1b-7c48-4d95-a1e3-5b9c0d7e8f21", "name": "mymod_ember_ward",
      "class": "Mage", "like": "0xcfa5985b", "from": ["0xcfa5985b"], "offset": [170, -40],
      "cost": 1, "configs": { "0x0a0c87e7": 2 },
      "texts": { "en": { "name": "Ember Ward", "description": "+2 Intelligence." },
                 "de": { "name": "Glutwehr" } } } ] } }
```

- `guid` is fixed forever: saves keep the node's id.
- `like` copies a node's effect, values, icons and texts. `configs` and `scales` change its number values. Write `texts` for what
  that node does: `0xcfa5985b` raises Intelligence.
- `from` and `to` are links. `position`, or `near` + `offset`, place it.
- `cost` is per level. `maxLevel` is 0 (one unlock) to 7.
- Also `program`, `iconFile`, `unlocksAbility`. From code: `GameTree.Define(...)`. Since 0.2.0-dev.27 Kiln.Sdk
  [bakes](/kiln/wiki/dev-kit#definitions-baked-at-build) such nodes into the mod at build, so they count from the first
  start; with `KilnBake=false`, a dedicated server counts them from the next start.
- `"type": "Root"` (since 0.2.0-dev.33.19, [#355](https://github.com/frostdev-ops/kiln/issues/355)) starts a mod's own
  section on the inner ring, like the game's twelve roots. It is never bought or saved, the nodes next to it can be
  learned from the start, and its `color` colours the section. See
  [a mod's own root](https://github.com/frostdev-ops/kiln/blob/main/docs/kiln/services/skills.md#a-mods-own-root-a-sections-start-at-the-inner-ring-kiln355-since-020-dev3319)
  in the skills guide.

### Showing a level total without adding an effect

When your mod handles the effect, omit `like`, `program` and `attribute`. Give the node its own text and
one `tooltipValues` entry per `%k`. This three-level entry previews 4% at 0/3 and shows 4%, 8% and 12%
as the player buys levels. The line below the description keeps showing 4% per level.

```json
{ "format": 1, "gameTree": { "nodes": [
  { "guid": "b659ac6b-7ab5-448a-be69-df13151e07ff", "name": "rune_edge",
    "position": [7000, 4300], "entry": true, "cost": 1, "maxLevel": 3,
    "texts": { "*": { "name": "Rune Edge",
      "description": "Melee damage while Spellblade is active increases by <b>%k</b>.",
      "perLevel": "%k melee damage per level" } },
    "tooltipValues": [{ "perLevel": 0.04, "format": "percent" }] }
] } }
```

Use `{"perLevel": 1, "format": "integer"}` for 1, 2 and 3. Percent takes a fraction and rounds the
total to a whole percent. Each translated description and per-level line can be static or use the whole list
in order. Kiln starts at the first value again on each line. An explicit `like` still copies the donor's effect.

In C#, set `GameNodeDefinition.TooltipValues` to `[(0.04, GameNodeTooltipFormat.Percent)]`.
Check the client capability `skills.tooltip_values` (`SkillTreeCanvas.TooltipValuesCapability`) for level
updates. If it is off and custom text is available, the description keeps the level-one preview.

### Moving between native and shadow slots

The game's tree has room for only a few more nodes. Past that, Kiln keeps the extras in a shadow table (up to 4096 in all). The
screen shows them and the game's rules apply, but they stay out of the character save, so a character stays valid on servers
without Kiln.

Adding a mod can move a node between the game's tree and the shadow table. It no longer undoes the unlock: both directions keep
it and its level. If the game's rules refuse a node moving back, its points come back and `kiln.log` warns.

Remove a mod and its nodes are taken out and refunded at the next join. On a server without Kiln, the game resets the whole
tree instead if the save holds Kiln nodes.

### A section of your own on the SKILLS page

A node with `"entry": true` (since 0.2.0-dev.32.37) starts your own section: a player with enough points can learn it
first. Nodes linked to it make up the section. Since 0.2.0-dev.33.4 a section uses none of the game's few free node
slots, and it can link to the game's own nodes. Since 0.2.0-dev.33.9 such a link should go both ways. This has
not been checked in a real game. Update the server and the players together. Add `Skills` to `KilnServices`.

```csharp
if (!Capabilities.Is("kiln.skills")) return;
var start = new GameNodeDefinition
{
    Guid = new Guid("0b9f6f5e-2d4f-4a43-9a43-6d3f2f8e1a01"), Name = "sb_start", Entry = true,
    Position = (7000, 4300), Cost = 1, Like = "0xcfa5985b", Color = new Color(0xb0, 0x4c, 0xff),
};
GameTree.Define(start, new GameNodeDefinition
{
    Guid = new Guid("0b9f6f5e-2d4f-4a43-9a43-6d3f2f8e1a02"), Name = "sb_next", From = ["sb_start"],
    Position = (7000, 4550), Cost = 1, Like = "0xcfa5985b",
});

// a label like the game's "Wizard" or "Tank", drawn by the game (client, since 0.2.0-dev.33.4)
GameTree.DefineJson("""
    {"labels": [{"name": "spellblade", "text": "Spellblade", "position": [7000, 4000], "class": "Mage"}]}
    """);

// glide the open SKILLS page to the section (client)
var moved = SkillTreeCanvas.CenterOn(start.Id);
if (!moved.Ok) Log.Warn(moved.Reason ?? "could not move the skill tree");
```

- **Colour.** `color` on a node sets its glow and the tint of its card. On an entry or a root it colours the whole
  section. It is only the look: the node's class still decides the rules.
- **Labels.** `gameTree.labels` (or `DefineJson`) can also move, recolour, rename or hide the game's own labels, and
  `SkillTreeCanvas.Labels` reads what the page draws. Moving the game's labels has been seen in a real game. New
  labels, label texts and colours, hiding and node colours have not yet.
- Players without Kiln, and servers, see none of this look.

The [skills guide](https://github.com/frostdev-ops/kiln/blob/main/docs/kiln/services/skills.md) says how the game's tree
and its limits work.

### Colouring links on the SKILLS page

Use `"linkColor": "#8072ff"` on a game-tree node or edit to tint the lines that lead to it. For a link from A to B,
set it on B. On an `entry` it also supplies a default for its section. Each node can override the tint or keep it
while choosing a different glow with `color`. The game still decides whether a link is active, available or inactive.

```csharp
GameTree.Edit(new GameNodeEdit(0x81d8b64f) { LinkColor = new Color(0x80, 0x72, 0xff) });
```

`GameNodeDefinition.LinkColor` works the same way. Leave the field out when replacing an edit to clear your tint.
RGB preserves the game's alpha and intensity. An eight-digit JSON colour overrides the alpha. Check
`Capabilities.Is(SkillTreeCanvas.LinkColorsCapability)` on the client. This changes only the drawing.

## A Kiln tree

<!-- shot: ember-arts | The Ember Arts talent screen -->

```json
{ "format": 1, "trees": [ {
  "id": "mymod:ember", "name": { "en": "Ember Arts", "de": "Glutkünste" },
  "points": { "start": 1, "perLevel": 1 },
  "menu": { "en": "Ember Arts" }, "key": "K", "respec": true,
  "nodes": [
    { "id": "kindle", "name": { "en": "Kindle" },
      "description": { "en": "+1 Intelligence per level." },
      "col": 1, "row": 0, "cost": 1, "maxLevel": 3, "icon": "icons/kindle.png",
      "effects": [ { "attribute": "Intelligence", "amount": 1 } ] },
    { "id": "step", "name": { "en": "Flame Step" }, "col": 1, "row": 2,
      "requires": ["kindle"], "pointsSpent": 3, "level": 10,
      "effects": [ { "buff": "MyMod_Warmth", "refresh": 30 },
                   { "ability": "mymod:flame-step" } ] } ] } ] }
```

A data-only mod needs no code. A node's `id` is its save key: never change it. `col` and `row` run 0 to 31, levels to 99.
`requires` needs any one node, or all with `requireAll`. `pointsSpent` and `level` make tiers.

| Effect | Runs while the node is taken |
|---|---|
| `{"attribute": "Strength", "amount": n}` | n × level on any of the six attributes |
| `{"gameNode": "0x<id>"}` | that game node's effect, without unlocking it |
| `{"program": "<guid>", "configs": {...}}` | any Impact program on the player |
| `{"buff": "<GUID or clone>", "refresh": s}` | a buff, renewed; ends within refresh + 5 s of a lock |
| `{"ability": "<id>"}` | a Kiln ability only holders may cast |
| `TalentEffect.Callback(apply, remove)` | your C#, on the tick thread |

`points` is `{"start", "perLevel"}`, or `{"share": 0.5}` for half the game's total (its tree keeps its own), or
`TalentPoints.Custom(f)`.

Unlocks are per character, and [follow the character](/kiln/wiki/multiplayer#per-character-progress) to other worlds. A lock is
refused while another taken node needs it. Respec is free unless turned off.

The tree's key opens it during play only, so typing in chat doesn't trigger it. In a game hosted offline the pause menu stops the
world: the screen shows a change at once, and it applies when you resume.

In chat: `/talents`, `/talents <tree>`, `/talents <tree> unlock|lock <node>`, `/talents <tree> respec`. Admins:
`/talents <tree> grant <points> [player]`.

## Client skills: the player's own game

Since **0.2.0-dev.32.9, mod API 0.2.37**, `ClientSkills.Unlock(node)`, `Unlearn(node)` and `ResetAll()` ask through the
local player's own input, like the game's skill screens. The game checks links and points and pays the Runes for an
unlearn or reset from the bag and base chests (including Kiln's respec sources), or refuses.

**Hosted worlds only.** `ClientSkills.CanRequest` and `Capabilities.Why(ClientSkills.RequestCapability)` explain
availability. A joined client is unavailable with a session reason: there is no proven per-action acknowledgement
for safe successive requests. Do not promise a joined-player loadout manager.

Read `ClientSkillRequestResult.Ok`, `Refusal` and `Reason`, then follow `Request` until `IsFinal`. One request at a time
is shared by every mod. `Consumed` means the host handled it, not necessarily that it unlocked; read `ClientSkills.Find`
or `Unlocked` afterwards. The `TalentLoadout` sample shows sequencing. `GameTree.GameRequest` is a clientless lab tool,
not a way to change a real player's tree from the server.

`/talents <tree> grant` uses the normal admin check for the console and remote tools too. On a game build whose
`players.admin_rights` capability is off, it is refused rather than bypassing that check.

## From code

```csharp
Skills.Register(new TalentTree
{
    Id = "mymod:talents", Name = UiText.Of(("en", "Talents"), ("de", "Talente")),
    Points = TalentPoints.Own(start: 1, perLevel: 1),
    MenuEntry = "Talents", Key = "K",
    Nodes = [ new TalentNode { Id = "a", Name = "Strong", Column = 0, Row = 0,
        Effects = [TalentEffect.Attribute(TalentAttributes.Strength, 2)] } ],
});

var h = Skills.HolderOf(player);            // server, tick thread
Skills.Unlock("mymod:talents", "a", h);     // also Lock, Respec, Grant, Points, State

[Subscribe]
void OnUnlocking(TalentUnlockingEvent e) { if (TooSoon()) { e.Reason = "not yet"; e.Cancel(); } }
```
