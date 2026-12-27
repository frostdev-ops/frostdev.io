---
title: "Progression"
nav: "Progression"
description: "Give experience, set levels, give skill points and unlock skills through the game's own rules."
status: "works"
updated: "2026-12-27"
---

Kiln uses the game's own rules, so players without Kiln see it all: the XP popup, the level-up, the points. New nodes and new
trees are on [Talents](/kiln/wiki/talents).

```csharp
[Subscribe]
private void OnLevel(PlayerLevelChangedEvent e) =>
    Log.Info($"{e.Player?.Name} {e.OldLevel} -> {e.NewLevel}");

async Task Reward(Player p)
{
    var result = await p.Progression.AddExperience(5000, ExperienceSource.Quest);
    if (!result.Ok) Log.Warn(result.Reason);
    await p.Progression.GiveSkillPoints(2);
}
```

| Call | Does |
|---|---|
| `Read()` | level, experience, skill points, unlocked skills |
| `AddExperience(n, source)` | like a quest reward; the game levels the player up |
| `SetLevel(n)` | 1 to the cap (50) |
| `GiveSkillPoints(n)` | up to 60 extra; past that, raise the level |
| `Unlock(node)` / `Lock(node)` | one skill, by the tree's rules unless forced |
| `Respec()` | every skill back, free |

When the game says no, the result has `Ok = false` and a reason. Only bad arguments throw. `PlayerSkillsChangedEvent` reports
skill changes.

## For admins

The admin **Players** page has Set level, Give XP, Give points and Respec. In chat:
`/level`, `/xp`, `/skillpoints`, `/skill`.

These reach the real Steam account: `/level` has unlocked real achievements, and restoring saves doesn't undo that.

<!-- shot: admin-players | The admin Players page with the progression row -->

For a local player's own skill changes, use [Client skills](/kiln/wiki/talents#client-skills-the-players-own-game):
`ClientSkills.Unlock`, `Unlearn` and `ResetAll` follow the game's input and Rune costs, in hosted worlds only.

## Restoring a saved build

Since 0.2.0-dev.32.11 (tick thread, server side). For respec and loadout mods:
`Progression.CheckBuild(player, build)` asks, read-only, whether the player's tree can be raised to a list of
`SkillBuildNode(Id, Level)` with plain `Unlock` calls, and in which order.

```csharp
var check = Progression.CheckBuild(player, saved.Select(n => new SkillBuildNode(n.Id, n.Level)).ToList());
if (check.Problem == SkillBuildProblem.NeedsReset) return Say("Reset your skills at a Flame Altar first.");
if (!check.Ok) return Say(check.Reason);
foreach (var node in check.Order)
{
    var r = await Progression.Unlock(player, node);        // finishes two steps later
    if (!r.Ok) return Say($"stopped: {r.Reason}");          // the tree changed meanwhile: check again
}
```

The answer is OK with `Order`, or the first problem: `NotAPlayer`, `Unavailable`, `UnknownNode`, `DuplicateNode`, `BadLevel`,
`NeedsReset` (unlocks only add: the player has a node at a higher level than the build), `ShadowNode`, `NotConnected`,
`ListFull` or `NotEnoughPoints` (`PointsNeeded` of `PointsHave`). Kiln runs the game's own link rule on a copy of the node
list and never writes the player's. Keep one busy flag per player: unlocks finish two steps apart, so a big build takes
seconds. `Game.IsHost` and `Game.IsHostPlayer(player)` replace a peer-id test for "is this the hosting player".

**After a reset.** Since 0.2.0-dev.33.2 `Progression.CheckBuildAfterReset(player, build)` asks whether the build would
work after a reset: it checks against an empty tree with all of the player's points, so it never answers `NeedsReset`,
and `Order` is the order for the empty tree. `AssumedReset` is true on such an answer. It only reads.

**Prices.** Since 0.2.0-dev.32.11 `Unlock` without `force` charges what the game's skill screen charges: the
`PlayerRules.SkillCost` price, recorded as paid, and no cost check while the world's free-skills flag is on. A mod that needs
the game's undiscounted price calls `Unlock` with `force` after its own check. `SkillRespec.Price(player)` reads what the
Flame Altar's reset would charge now (`Item`, `Count`, `PointsSpent`, `FreeSkills`) and where it would take it from (`Sources`:
the bag, the base's Magic chests, the player's respec links). Kiln has no paid respec of its own: charge with `Items.Take`.

## The game's skill-tree page

Since 0.2.0-dev.32.14 (client only). `SkillTreeCanvas` reads the nodes the open skill-tree page shows and where they are on
the screen, puts a mod's highlights on them and glides the page's view to a node, for a search box or a guide. Nothing is
sent and the page is not changed apart from the glide.

```csharp
if (!SkillTreeCanvas.Available) return;
SkillTreeCanvas.ClearHighlights();
var lit = SkillTreeCanvas.Highlight(name, SkillTreeHighlightStyle.Default with { Duration = TimeSpan.FromSeconds(8) });
if (lit.Ok) SkillTreeCanvas.CenterOn(name);        // NotOpen when the page is closed, UnknownNode for an unknown name
```

`IsOpen`, `View` (zoom, centre, visible rectangle), `Nodes` (`Id`, `Position`, `Screen`, `Visible`, `DisplayName`) and
`FindNodes(text)` read the page. Every call that acts answers a `SkillTreeCanvasResult` and none throws for a state of the
game. Highlights belong to the mod, end when it unloads or the world changes, and fade after their `Duration`. Attribute nodes
share names, so one name can be many nodes.

## Changing the game's nodes

[Game data](/kiln/wiki/game-data)'s `skills` section changes existing nodes: cost, levels, values.
