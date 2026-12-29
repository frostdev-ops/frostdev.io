---
title: "World edits"
description: "Dig, build, flatten and paint terrain, place props, paste schematics, lay terrain overlays, and ask the world about ground, sight and paths. Players without Kiln see it all."
status: "works"
updated: "2026-12-29"
---

Kiln uses the game's own building and terraforming, so every player sees the edits. It adds the areas it edits to the save, so
they're kept like a base.

<!-- shot: world-edit | A Kiln crater and a pasted schematic -->

To author new placeable definitions, see [World blocks](/kiln/wiki/world-blocks). For declared worker-thread ECS updates,
see [World programs](/kiln/wiki/world-programs) (both have dev.20+ additions).

## Shapes

```csharp
await Build.Dig(BuildShape.Sphere(position, 3));
await Build.Add(BuildShape.Box(position, 2, 0.5, 2), Build.MaterialOf(woodBlockItemId));
await Build.Flatten(BuildShape.Cylinder(position, 6, 4), levelY: position.Y);
await Build.Smooth(BuildShape.Sphere(position, 4), strength: 0.7f, passes: 2);
await Build.Paint(BuildShape.Sphere(position, 4), material: 2);
```

Sizes are in metres. Each call returns cells changed, whether the game kept them, or why it refused (a zone, a base, an unloaded
area).

**Write only if nothing changed (0.2.0-dev.28).** Another mod's `BuildEditingEvent` handler runs inside a write, so cells
you read may differ by the time it commits. `Build.WriteIfUnchanged` writes only if the world still holds the cells you
read when the write commits, after every handler; otherwise it returns `BuildRefusal.Changed` and writes nothing.

```csharp
await Build.Load(box);
var before = Build.Read(box);
var r = Build.WriteIfUnchanged(box, Carve(before), before);
if (r.Refusal == BuildRefusal.Changed) { /* someone edited it: read again, or leave it */ }
```

**Updated-client limit:** terraforming tool checks and tool wear in a hosted world are off on client builds
27063612 and 27054636. See [Build status](/kiln/wiki/status#still-off).

## Props

```csharp
EntityId chest = Build.PlaceProp("Prop_Decoration_T1_Storage_24", position, rotation);
Build.RemoveProp(chest);
var placed = Build.Props(box);    // what players built in an area
```

Since 0.2.0-dev.33.43 trees and other world props that a mod removes with `RemoveProp` or `TryRemoveProp` and the
default settings should stay gone ([what stays outside a base](#what-stays-outside-a-base)).

**Scale (0.2.0-dev.28).** `World.SetTransformScale(entity, new Scale3(1.25f, 0.75f, 1.5f))` sets an entity's scale for
each axis as one tracked write: list `CurrentTransform` under [`writes`](/kiln/wiki/manifest#tracked-writes-writes)
(Kiln.Sdk adds it). It changes the drawn size, not collision. It survives a save and a restart: the game's save doesn't
keep a scale, so Kiln keeps it beside the save and sets it again in your mod's name when the entity loads, while your
mod is loaded. `EntityScaleResult.Persisted` says whether it comes back; entities the save doesn't keep (most enemies,
loot pickups) keep it for the session only. Remove the mod and its props go back to the game's size. The row is decided
by the time `OnLoad` runs. Capability `world.transform_scale` was held in 0.2.0-dev.28 and is on since 0.2.0-dev.29.
Sample `TransformScale`.

Since 0.2.0-dev.29 a kept scale is set again after a restart only when exactly one entity of that template is at the
saved place (0.5 m for placed things, 16 m for creatures and NPCs). With two or more candidates nothing is scaled: the
record waits, kiln.log says so once, and `World.GetWaitingTransformScales()` gives you each waiting record's template,
position, scale and reason, so you can call `SetTransformScale` on the entity you mean. Since 0.2.0-dev.33.26 a
waiting record no longer expires after three sessions: it goes when the entity is destroyed, when something new is made on
its exact place after three missed sessions, when an admin discards it (`/instances discard`), or past 10,000 waiting
records per mod. An entity destroyed and made again under the same id no longer inherits a scale. Any finite
positive size is accepted on any entity with a writable transform, players and mounts too: there is no safe range, and
extreme sizes can break other calculations.

## Schematics

```csharp
Schematic hut = await Schematic.CaptureAsync(Build.BoxBetween(cornerA, cornerB),
    new() { Name = "hut" });
hut.Save(Path.Combine(Context.DataDirectory, "hut.kschem"));
await Schematic.Load(file).Paste(target, new PasteOptions { Rotation = 1 });  // 90 degrees
```

`Build.PlaceOnce("my-outpost", schematic, position)` places a structure once per world, across restarts.

`await Build.Undo()` reverts your mod's newest edit this session, where the world still holds what Kiln wrote. A player's later
change wins.

## Terrain overlays

New in 0.2.0-dev.28 (service Terrain). An overlay is a bounded patch of ground: an ore vein, a mound, a tunnel, a small
dungeon shell. `Terrain.Apply` writes it **once per world**, a batch each tick, and remembers which mod owns it and at
which version.

```csharp
// a 3 m mound, added on top of the ground, once per world
var heights = new float[16 * 16];
for (var z = 0; z < 16; z++)
for (var x = 0; x < 16; x++)
    heights[z * 16 + x] = MathF.Max(0, 6f - MathF.Sqrt((x - 7.5f) * (x - 7.5f) + (z - 7.5f) * (z - 7.5f)));
var corner = Build.CellOf(position);
var mound = new TerrainPatch("mound", 1, new CellBox(corner.X, corner.Y, corner.Z, 16, 6, 16),
    new TerrainHeightfield(heights, Fill: 1, Mode: TerrainHeightMode.AddOnTop), [new TerrainPaletteEntry(1)]);

var report = await Terrain.Inspect(mound);          // what would happen; writes nothing
var result = await Terrain.Apply(mound);            // one batch a tick
if (!result.Ok) Log.Warn($"mound: {result.State}, {result.Reason}");
```

A patch is a C# record (`TerrainPatch`) or the same in JSON (`TerrainPatch.FromJson`): a box of cells (0.5 m each), a
palette, and a source, either a voxel volume or a heightfield. `Apply` waits for the world to run, so you can call it
from `OnLoad`. The sample `OreVein` makes a mound from C# and a vein from `vein.json`.

- **Everyone sees it.** The cells are ordinary world edits: the game saves them and sends them to every player, also to
  a player without Kiln.
- **Players' changes win.** A new version of a patch never writes over ground a player changed since the last one; it
  gives up that block and the result says `Conflict`. A change another mod makes to the same spot while an overlay is
  applied is kept too: overlays write with `Build.WriteIfUnchanged`.
- **Game materials only.** A player without the mod has no look for a material of a mod's own, so a patch refuses one.
- **Removing a mod leaves its ground.** `Terrain.Forget` only drops the record; nothing can take a saved edit out
  again. Two mods' patches are kept apart only while both are installed.
- **Bounded:** at most 128 m across and 1,048,576 cells, 64 kept patches per mod and world.
- **One budget for all mods** (since 0.2.0-dev.29): 4,096 written and 32,768 read cells per server step and 2 ms of
  work, in units of at most 512 cells, for every mod's `Apply`, `Inspect` and the put-back of transient patches together.
  `CellsPerTick` can only lower your share, and `TerrainChangedEvent` comes per unit. On a lab server a 32,768-cell patch
  took about 3 s on an idle server, where 0.2.0-dev.28 wrote it in one 38 ms call: slower, without the hitch.
- **A lost record is told from a first install.** Kiln keeps a second record of each world's kept patches
  (`kiln/data/kiln.terrain`). A patch whose world lost its Kiln data is refused ("ownership lost"); a first install over
  ground that already looks like the patch is accepted. `Apply` writes nothing when that record can't be written. If
  all of `kiln/data` is lost, or a world is moved without it, Kiln decides by what is there (below): keep `kiln/data` in
  your backups.
- **A world Kiln has no record of** (since 0.2.0-dev.29: Kiln and your mod added to an old world, or a save moved
  without `kiln/data`). `Apply` first reads the patch's cells. All already equal: it is recorded as `Adopted` with no
  write. A quarter or more equal: the result is `NeedsAdoption` and nothing is written until you choose with
  `TerrainApplyOptions.InstallChoice` (`Adopt` or `InstallAnyway`). Fewer: it installs, and the result says
  `InstalledWithoutProof` with the measured `PresenceShare`. An overlay of which a player removed more than three quarters
  is taken as absent and written again.
- **Transient patches** (`TerrainPersistence.Transient`, and `BuildFlags.Transient` for a `Build` edit) are gone after
  the next restart, also inside a player base or next to a kept edit: Kiln notes them before each save and puts back
  what was there at the next start. Outside a base it can also disappear at an area reset. A cell someone changed since
  keeps that change. `Transient` with `Unloaded` is refused.

Dedicated servers have it, and since 0.2.0-dev.29 a world a player hosts too (`terrain.overlays`). A process where
Kiln can't see the world stop refuses persistent terrain writes. Hosting one world
after another no longer files a new world's kept terrain under the world you had open before.

## What stays outside a base

The game puts ground, blocks and water outside a Flame Altar's area back as they were, about 30 minutes after everybody
has left. Before 0.2.0-dev.33.43 that also took what a mod had changed there to last, and the next save kept the loss.

- **Since 0.2.0-dev.33.43** what a mod builds, digs or clears away there should stay, on dedicated servers and in hosted
  worlds. What is already gone does not come back.
- **Trees and other world props** that a mod removes with the default settings should stay gone. Earlier removals can
  still come back. Restoring an older backup should bring back the trees that were standing when you made it.
- Loot, creatures and what players chop still return as before. A prop removal made with `GameSave` or `Transient`
  follows the game's rules.
- `Build.Release(box)` lets the game reset an area again.

This was seen on a test server, not in a real game yet. The full rules:
[Kiln.Build](https://frostdev.io/kiln/api/api/services/Kiln.Build.html).

## Questions about the world

New in 0.2.0-dev.28 (service Queries). Read-only questions, on the server's tick thread (the
[ray on the player's own game](#a-ray-on-the-players-own-game) is the exception):

| Member | Answers |
|---|---|
| `Queries.RaycastVoxels(from, to)` | the first terrain or building voxel on a segment, or that it is clear |
| `Queries.GroundBelow(from, maxDown)` | the first voxel surface below a point (a roof counts) |
| `Queries.VoxelLineOfSight(from, to)` | whether voxels stand between two entities |
| `Queries.EntitiesInSphere(center, radius)`, `EntitiesInBox(center, halfExtents)` | the entities whose origin is inside, nearest first |
| `Queries.EntitiesInSphereWith(component, center, radius)` | only those that have a component, without reading all the others (0.2.0-dev.33.37) |

- **Three answers, never two.** A ray answers a hit, a miss (the whole segment was read and is clear) or "unknown"
  (`Ok` false: the terrain there is not loaded, for example). It never reports open space it could not read; "not
  known" is not "hidden".
- **Voxels only.** Rays see terrain and buildings, not props, chests, creatures or players: a clear ray is not a
  clear path. Doors are the one thing you can ask them to count, below. The overlaps look at one point per entity, its origin.
- **A shared budget.** All mods together have 64 rays and 500 microseconds of ray time in a server step. A ray beyond
  that answers `BudgetExceeded`, which means "next step": spread work over steps. Server operators can change the
  limits in `kiln/config/kiln.queries.json` ([Dedicated servers](/kiln/wiki/dedicated-servers#world-queries)).
- Not from inside a [world program](/kiln/wiki/world-programs) or a hook: cast the ray in a tick handler and hand the
  result in.
- Kiln.TestKit fakes the queries (`kiln.Queries`), so this code runs under `dotnet test`.

### A ray on the player's own game

Since 0.2.0-dev.33.43 `Queries.RaycastClient` and `RaycastClientBatch` should find the real collision surfaces of the
ground, rocks, logs and placed props, in a client Before or After
([client programs](/kiln/wiki/world-programs#in-the-players-client-world)). With `staticOnly: true` players and
creatures are left out. The TestKit can stand in for ground and props. A mod that uses it needs
`"kiln": ">=0.2.0-dev.33.43"`. Nobody has seen it under a moving mount yet. All details:
[Kiln.Queries](https://frostdev.io/kiln/api/api/services/Kiln.Queries.html).

```csharp
if (!Queries.ClientRayAvailable) return;
var hit = Queries.RaycastClient(above, new WorldPosition(0, -1, 0), 6,
    exclude: mount, staticOnly: true);
if (!hit.Ok) return; // Unknown. Keep the usual movement.
if (hit.Hit) Plant(hit.Position.Y, hit.Layer == ClientRayMask.Solid);
```

### Doors, and water that is already there

Since 0.2.0-dev.32.12. `Doors.State(door)` says whether one of the game's doors, gates or hatches is `Open`, `Closed` or
`Unknown`, with the door's `DisplayName`. When it cannot tell, `Reason` is `EntityGone`, `NotADoor`, `NoToggleState` or
`StateUnreadable`. A line of sight can count doors too:

```csharp
var sight = Queries.VoxelLineOfSight(player, chest, new VoxelSightOptions { SeeDoors = true });
if (!sight.Ok) return;                                   // not known: a door Kiln cannot judge is never "visible"
if (!sight.Visible && sight.Door is { } d) Log.Info($"hidden behind {d.DisplayName}");
```

A closed or closing door hides; an open or opening one does not. `SeeDoors` is off by default, so a mod written before it
sees only voxels. Capability `queries.doors`.

Since 0.2.0-dev.32.14, `Queries.WaterAt(point)` says whether a point is under the server's water, `WaterDepth(point, maxRise)`
how far the water reaches above it (about 2 cm steps), and `WaterArea(center, halfExtent, spacing)` the same over a grid. The
answer is a `WaterReading` (`Wet`, `SurfaceFound`, `Depth`); there is no flow. `Ok = false` says why nothing is known
(`WorldNotReady`, `OtherThread`, `FrameBudget`). Guard with `Queries.WaterAvailable`. Pouring water is on
[Big edits](/kiln/wiki/build-edits#water).

### Paths

`Queries.FindPath` asks the game's own path search, the one its creatures use, for a walking route between two points at
most 200 m apart. `Queries.CanReach` asks only whether one arrives.

```csharp
var result = await Queries.FindPath(new QueryPathRequest(anchor, from, to));
if (result.Ok && result.ReachesTarget) foreach (var p in result.Points) { /* walk it yourself */ }
```

- **Nothing is moved.** The answer comes some server steps later and is a copy of the route's points from the step the
  game answered. A creature's [brain](/kiln/wiki/creature-ai#a-brain-of-your-own) walks the points itself, one after
  another with `MoveTo`.
- **The anchor** is an entity with the game's spawn marker: one the game or `Spawn` put into the world. For a player or a
  saved entity, spawn a helper pickup (`Base_LootPickup_Generic_Gravity`) at the start, use it as the anchor and
  destroy it afterwards.
- At most 32 requests are open at once, 8 for one mod; a request ends after 10 s and 150 steps.

Dedicated servers have the queries, and since 0.2.0-dev.29 a world a player hosts too.

## Admin commands

The Schematics sample registers `/build`:

```
/build pos1 | pos2           corners of a selection (your position)
/build capture <name>        selection → <name>.kschem
/build paste <name> [90]     paste, rotated
/build dig sphere 3          shapes at your position
/build prop <template>
/build undo | history
```

## Protection zones

`Gameplay.Protect(new ProtectionZone { ... })` stops players (except those you allow) building, breaking, digging, looting,
crafting or interacting in an area. The admin **Zones** and **Map** pages edit them.

Kiln's own edits leave bases alone unless asked (`BuildFlags.InBases`), and follow zones when asked (`BuildFlags.RespectZones`).
To find a base and read its altars, Magic chests and production stations (`Bases.Of`, `Bases.At`), see
[Stations and bases](/kiln/wiki/stations).

## The game's own terrain tiles

The ground the game ships is stored in about 19,000 tiles at seven levels of detail, read before a world loads. **A mod cannot replace them
yet.** Since 0.2.0-dev.32 the groundwork ships as tools only: a tile codec, a checker that every shipped tile survives a read and rewrite
byte for byte, and a qualification pack for a lab server. None of it is a mod API, and the baked-terrain capability stays off. A
dedicated lab server reads a Kiln-written tile back cell for cell; **no game client has shown one**: holes, the old horizon, seams across
levels of detail, collision and a joined or hosted client are still to be checked. For ground a mod can change today, use an
overlay above. `docs/kiln/modding/terrain-tiles.md` in Kiln's repository ([GitHub](https://github.com/Kiln-Team/kiln)) has a walkthrough for an overlay and the tools.

## Bigger edits

An edit that should undo as one step, a job spread over many ticks, cells prepared on a worker, a surface preview for a
client, the game's own placement checks, water, and props at a scale of their own are on
[Big edits: groups, jobs, previews and water](/kiln/wiki/build-edits). Mods without code can place saved schematics with a
[data pack's `structures`](/kiln/wiki/data-packs#structures-a-schematic-placed-for-you).

## Keep a far area loaded

`World.KeepAreaLoaded(center, radius, playerSlot, duration)` (0.2.0-dev.32.14) keeps the area within up to 256 m of a point
loaded for a while: a town portal's far end, an arena, a farm nobody stands next to. Its scene cells are not unloaded and its
spawned creatures are not despawned; with a player slot, that player is also sent the entities there. A far area that is
not loaded yet loads only for a player. The answer is an `AreaLease`: dispose it to release the area, `Renew` it to keep it
longer. It also ends when its time runs out (5 minutes by default, 30 at most), when the mod unloads, when the world stops or
when that player leaves. There are 32 leases on a server and 8 per mod; past that the answer is a refusal (`TooMany`,
`OwnerLimit`, `PlayerTaken`), never an exception. Check `World.KeepAreaAvailable`.

## Limits

4 million cells per call, 4096 per side. Very large edits push other parts of the world out of the server's memory until players
come near.
