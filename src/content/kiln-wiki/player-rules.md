---
title: "Player rules and creative mode"
nav: "Player rules, creative"
description: "Let players fly and build anywhere, fly through walls with NoClip, change building costs and digging, keep health or water full, freeze the Shroud timer. /creative is one preset."
status: "works"
updated: "2026-12-27"
---

Some things the game decides for itself: where a player may fly and build, what building costs, how fast tools dig, how
long the Shroud timer lasts. A mod changes them with **rule sets**: rules for one player, for everyone, or for an area,
for a while or until stopped. Kiln combines every rule set that applies to a player. `/creative` is one preset of these
rules.

## Creative mode

`/creative` in chat toggles creative mode for yourself; `/creative on|off <player>` sets it for someone else;
`/creative status` lists who has it. Admins only. In a world you host, you're the admin.

It works on a dedicated server, in a co-op world a game hosts, and in a world played offline (offline has no chat: put
the line in a console file, `kiln/control/console/<name>.cmd` in the game folder).

What it gives:

- the game's building fly mode anywhere; you land where the flight ends
- your character can fly too: `/creative flight unlimited|buildingarea|off`, or the Creative menu. Since
  0.2.0-dev.33.27 this needs no change in `rules.json`; `"allowCharacterFlight": false` there forbids it
- building outside bases, in no-build zones, near enemies and in the Shroud
- free building (dismantling gives nothing back); tools that break blocks and terrain in one hit
- no damage; health, stamina, mana and water containers kept full
- the Shroud timer frozen
- a steered glider (new in dev.24): no stamina and no gravity; S raises the glider's nose (up to 85 degrees), letting go
  holds the pitch, W lowers it as in the game, and Shift speeds it up along the nose (up to 35 m/s). An analog stick
  steers in proportion. A player whose Kiln is older, or whose controls use the game's other pitch mode, glides as
  before: like a plane, S climbs and W dives along a path, and letting go settles into a normal glide

It grants no levels, experience, skill points or unlocks, and other players' bases stay theirs. It ends with
`/creative off`, when the player leaves or when the world closes; builds placed outside bases stay in the save. The
player needs Kiln on their game. To change what it gives on a server, edit `rules/creative.json` in the server's Kiln
config folder.

**The steered glider's rule.** It is `glideSteer` in `rules/creative.json`; the file's header says how to switch it off
(`"glideSteer": null`, or delete its `glideSteer` block: the glide is then the plane-like one). `"allowGlideSteer": false`
in the server's `rules.json` switches it off for every player. `/creative` tells a player when their game cannot steer.

## NoClip

`/noclip` lets an admin fly through the ground, walls, building blocks and props. Asked for on GitHub (issue 25), new in
0.2.0-dev.27.

| Command | Does |
|---|---|
| `/noclip` | switches it for yourself |
| `/noclip on\|off <player>` | for someone else |
| `/noclip status` | whether it works here, whether the server allows it, and who has it |

- **Off until the server allows it.** Set `"allowNoClip": true` in the server's `kiln/config/rules.json`. For a world you
  host it's your own `rules.json`: with a launcher profile loaded, the one in the profile's config folder, not in the
  game folder's `kiln/config`
  ([Where Kiln keeps your files](https://github.com/frostdev-ops/kiln/blob/main/docs/kiln/files.md)).
  It needs the Admin level or the permission node `kiln.command.noclip`. Since
  0.2.0-dev.29 NoClip reads that file itself and follows your edits, also in a world where no mod has applied rules yet
  (a Friends Only or Offline world with only a NoClip key mod, for one); before, it could say "rules.json does not allow
  it" although the file allowed it. On a joined game, `/noclip status` in your own console says to ask the server in chat
  instead of reading your own file. Reported and fixed by bisdat (GitHub issue 37, pull request 38).
- **The player's game needs this release too.** A player without Kiln, or with an older Kiln, never gets it.
- It flies as character flight does: jump climbs, sneak sinks, sprint is faster. It takes off at once, also from the
  ground and from water, and never lands. It grants nothing else: no invulnerability.
- Since 0.2.0-dev.28 holding sneak always sinks and letting go stops, also in the game's own sneak mode and whether
  the sneak key is set to toggle or to hold (GitHub issue 25). The same goes for character flight.
- It ends when you die or teleport; ask for it again after. Turned off inside something, you are first put back at the
  last place where you were in open space, and only then does collision return.

Limits: it was tried in one real game (a hosting game on Linux and Proton), switching on and off. It doesn't work while
the Creative Mode mod runs, which flies the character itself; `/noclip status` says so. Inside a prop (a rock, a chest)
the game's own collision decides. Since 0.2.0-dev.28 a player who leaves, or whose world closes, while inside the
ground in NoClip is put back at their last free position when they are next in the world (a rejoin, a server
restart, a hosted world's next load). Kiln keeps that position with the world's save. A player who is still
connecting when they are put back may fall a few steps inside the rock first. The game's **Unstuck** frees a character
in any case.

From a mod: `PlayerRules.NoClip` is a rule like the others (`NoClip = true` in a rule set), and `NoClip.Set(player, on)`
is Kiln's own switch for a player, with a result (`Ok`, `On`, `Reason`, a message). `NoClip.Of(player)` says how it
stands, `NoClip.Available` and the capability `rules.noclip` whether this game build can do it, and
`PlayerNoClipEndedEvent` why it ended (`RuleEnded`, `Death`, `Teleport`, and since 0.2.0-dev.28 `Left`: the player
left or their world closed while in NoClip; it comes when they are next in the world, with `RestoredTo` when Kiln
moved them).

Since 0.2.0-dev.32.9, `NoClip.SetQuietly(player, on)` makes the same change without routine activation/deactivation
chat notices. It preserves the result message and safety notices when NoClip ends.

## The Creative menu

The host's **Creative > Items** page uses the game's item names, a separate category for character looks, and visual
pickers for level, rarity, upgrades, gem slot and count. Items, Powers and World use the rebuilt 32.9 layout, sized to
fit the screen at any Kiln size. See [The Kiln menu](/kiln/wiki/kiln-menu).

## Rules from a mod

Add `<KilnServices>Rules</KilnServices>` to the project.

```csharp
// one player, until disposed (or the mod unloads, or the player leaves)
RuleSet fly = Rules.Apply(player, new PlayerRules { FlyAnywhere = true });
fly.Dispose();

// everyone, for a weekend: half-cost building
Rules.Apply(RuleScope.Everyone, new PlayerRules { BuildCost = 0.5, BuildRefund = 0.5 }, TimeSpan.FromDays(2), "half-cost weekend");

// an area: no stamina drain in your base
Rules.Apply(RuleScope.Cylinder(baseCenter, 40, baseCenter.Y - 20, baseCenter.Y + 60), new PlayerRules { MinStamina = 1 });

// a potion: 60 seconds of flight for whoever drinks it
[Subscribe] void OnDrink(PlayerConsumedEvent e)
{
    if (e.Item.Id == FlightPotion) Rules.Apply(e.Player.Entity, new PlayerRules { FlyAnywhere = true }, TimeSpan.FromSeconds(60));
}

// creative mode from code
Creative.Set(player, true);
```

| Rule | What |
|---|---|
| `FlyAnywhere` | the building fly mode outside bases, without its unlock |
| `BuildOutsideBases`, `IgnoreNoBuildZones`, `IgnoreEnemiesNearby`, `BuildInShroud` | lift that building refusal |
| `IgnoreBasePermissions` | build in other players' bases; only if the server allows it |
| `BuildCost`, `BuildRefund` | multipliers: 0 is free |
| `DigDamage` | multiplier for tools on terrain and blocks |
| `Invulnerable` | no damage from hits |
| `MinHealth`, `MinStamina`, `MinMana` | kept at least this full, 0 to 1 |
| `FreezeShroudTimer`, `MinShroudTime` | the Shroud timer held, or kept above a share |
| `UnlimitedGliding`, `GlideSink`, `GlideBoost` | gliding with no stamina, a slower sink, plane-like flight |
| `GlideSteer` | the glider's nose follows the movement keys: S raises it (up to `MaxClimbAngle` degrees, 85), a centred stick holds the pitch, W dives as in the game. Only for a player whose game confirms it steers too; others glide as before. Since 0.2.0-dev.33.36 a joined player's own game should steer as well |
| `CharacterFlight` | the character flies: `CharacterFlightMode.Unlimited` (anywhere) or `BuildingArea` (only in a base's building zone). `CharacterFlightTakeoff` and `FlightPose` set how it starts and looks |
| `FlightVerticalSpeed`, `FlightVerticalSprintFactor` | how fast that flight and NoClip climb and sink: 8 m/s, and 2.5 times that with sprint, by default (0.2.0-dev.33.23; a joined player needs that Kiln too) |
| `NoClip` | flies through terrain, building blocks and props ([NoClip](#noclip)); only if the server allows it |
| `NoGlider` | the glider cannot be opened (0.2.0-dev.32.12): the game's own "may the glider open" check answers no each step. One already open ends as in the game. A joined game predicts it too (0.2.0-dev.32.16) |
| `FallSpeed` | how fast the character falls outside a glide, as a multiplier (0.2.0-dev.32.12): 0.5 falls at half speed, 0 does not fall, at most 10; a jump still rises as before. Only for a player whose game confirmed the hook |
| `DigRadius`, `RakeRadius`, `OvergrowthRadius`, `DecayRadius` | factors 0.25 to 4 on the radius of a player's digging, flattening, and adding or removing overgrowth or decay (0.2.0-dev.32.16). A dig's damage grows with the sphere's volume, so a larger dig goes about as deep |
| `MineAnyMaterial` | the player's tools break any material, taking the damage the tool deals the hardest softer category it damages (0.2.0-dev.32.16) |
| `ActiveAltarPlacement` | flags (`IgnoreNoBuildZones`, `BuildInShroud` and others) that waive placement checks for an object or hammer shape fully inside one active Flame Altar area (0.2.0-dev.32.14) |
| `Water` | water containers refilled: `WaterRule.KeepFull(items)` or `WaterRule.Rate(chargesPerSecond, items)` |

**How rule sets combine.** A switch is on if any rule set turns it on, unless one says `false`: a denial wins, so an arena
that bans flight beats creative mode. Multipliers multiply. Floors take the highest. Then the server's limits apply.

A rule set belongs to the mod that applied it and ends when that mod unloads. Rules aren't saved: a restart starts from
the game's rules. `Rules.Of(player)` says what applies now, also right after `RuleSet.Update` (since 0.2.0-dev.27);
`PlayerRulesChangedEvent` says when it changes.

**Presets** are rules as JSON in the server's `rules/` config folder; `Rules.Apply(player, Rules.Preset("easy-farming")!)`.

```jsonc
// rules/easy-farming.json
{ "water": { "chargesPerSecond": 2, "items": ["Tool_T1_WateringCan"] }, "digDamage": 3, "minStamina": 0.5 }
```

## Rising air for gliders

Since 0.2.0-dev.33.37 a server mod can put a column of rising air in the world, above a fire for one. Open gliders that
fly through it are lifted. A player with an older Kiln, or none, glides as usual. Not seen in a real game yet.

```csharp
if (!Capabilities.Is(AirCurrents.Capability)) return;
AirCurrents.Create(new AirColumn(fire, fire.Y + 60, 5, 18, 10) { SoftEdge = 2, SoftTop = 7, RampIn = 0.5, RampOut = 1 });
```

The values are the foot, the top (a world height), the radius in metres, the air speed in metres per second and the
time in seconds. Keep the returned `AirCurrent` to call it off early (`Dispose`) or change it (`Update`).

## Teleport without falling through the ground

Since 0.2.0-dev.32.17 (kiln#183, server only). `ProtectedTeleport.To(player, target)` moves a player and waits for the ground at
the destination to load before they can fall, for town portals, waypoints and `/home`, where the game's own teleport can drop
a player through ground that is not there yet.

```csharp
if (!ProtectedTeleport.Available) return;                       // capability rules.protected_teleport
ProtectedTrip trip = ProtectedTeleport.To(player, target);      // tick thread
ProtectedTeleportResult r = await trip.Completion;
if (!r.Ok) Chat.Tell(player, $"Teleport failed: {r.Reason}");   // Refused, TimedOut, Died, ... and why
```

The trip protects the player with one rule set of your mod (`FallSpeed = 0`, `NoGlider`, `NoFallDamage`), moves them,
waits until the ground round them is loaded (read from the game itself, on the server and on the player's own game), lets them
fall without damage until they are grounded, then ends the protection: `Landed`. If the ground does not load within
`Timeout` (30 seconds by default, 5 seconds to 2 minutes), it protects them again and brings them back where they started
(`Recovered`), unless `Recovery = ProtectedTeleportRecovery.None`. The protection is never a general invulnerability: it ends
with the trip, however it ends, and it expires after 5 minutes whatever happens. One trip per player. The player's game must
confirm the protection and its ground, so a game without Kiln, or with an older Kiln, is `Refused` at once.

## Rule zones and altar classes

Since 0.2.0-dev.32.16, server only. `RuleZones` marks areas of the world with rules that are switches: no building (placing,
dismantling and picking props up), no terraforming, no glider, no respawn here, and visitors only (players may interact but not
take). Exemptions go by permission group, permission node, admin or SteamID, and the host of a hosted world is always exempt.
Where zones overlap, **the smallest decides**, and of two of the same size the newest. Zones are kept with the world. Kiln has
no default zone and no default rule: what a zone says is your mod's choice.

```csharp
if (!RuleZones.Available) return;      // ask in OnLoad: the first call starts the service
var r = RuleZones.Set("spawn-hub", new RuleZone
{
    Name = "Town square", Shape = ZoneShape.Cylinder, Center = new(3800, 835, 1430), Radius = 40, Min = new(0, 800, 0), Max = new(0, 900, 0),
    Rules = ZoneRules.NoBuilding | ZoneRules.NoTerraforming | ZoneRules.NoGlider | ZoneRules.VisitorsOnly,
    Exempt = new RuleExemptions { Groups = ["admin", "builders"] },
});
if (!r.Ok) Log.Warn(r.Reason!);        // RuleUnavailable names the row that is off
```

`RuleZones.At(position)` gives the zone that decides there, `RulesFor(player, position)` the rules that apply to one player,
and `RuleZoneRefusedEvent` and `PlayerRuleZoneChangedEvent` say when a rule stopped a player and when the zone under them
changed. A smaller zone with no rule lifts a bigger zone's rules inside it. A mod also marks a Flame Altar with an **altar
class**: `AltarClasses.Set(altar, class)`, where `NoTeleport` cancels a fast travel to it for living players who are not
exempt. A game joined to someone's server has no zones of its own: the server's Kiln enforces them, for players with Kiln and
without.

## Server limits

`rules.json` in the server's Kiln config folder ([which folder that is](https://github.com/frostdev-ops/kiln/blob/main/docs/kiln/files.md))
caps what any mod may give: `allowFlyAnywhere`, `allowBuildOutsideBases`,
`allowInvulnerable`, `allowIgnoreBasePermissions` (off by default), `minBuildCost`, `maxDigDamage`, `maxGlideSpeed`,
`allowGlideSteer` (on by default), `maxGlideSteerAngle` (0 to 85 degrees), `allowNoClip` (off by default) and more. Edits apply within a second. Since 0.2.0-dev.29 a rules mod switches on the game's building hooks only when one of its rule sets keeps builds
outside bases; where those hooks can't install (after a game update, for one), that one rule isn't kept and every other
rule still applies.

## Who needs what

Costs, digging, vitals, the Shroud timer and water are the server's: they work for every player. Flying, NoClip, building
outside bases and gliding need Kiln on the player's game too, because the game predicts them there; a player without it
isn't given those rules.

## Water in containers

`Items.Fuel` (service Items) reads and changes the water in cans, pouches, barrels and wells, through the game's own
write, so the save keeps it:

```csharp
FuelLevel? w = Items.Fuel.Read(can);                        // units and charges, or null: it holds no water
await Items.Fuel.Fill(barrel);
using FuelKeep keep = Items.Fuel.KeepFull(player, canItem); // full every step, until disposed
```

A [tracked world write](/kiln/wiki/world-programs#tracked-writes-from-the-tick-thread) to a container's `Fuel` is
written over while a refill (`KeepFull`, or a player's `Water` rule such as creative mode's) covers it: end or narrow
the refill first. The write's result names the refill (`WrittenOverBy`).

Watering cans and pouches of your own: [Building blocks](/kiln/wiki/blocks#items-and-weapons).
