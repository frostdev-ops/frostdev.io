---
title: "Big edits: groups, jobs, previews and water"
nav: "Big edits and previews"
description: "Undo a whole edit at once, spread a large edit over many ticks, prepare cells on a worker, preview a surface for a client, ask the game whether a spot allows a build, scale props, keep chests' items, and pour water."
status: "pending"
updated: "2026-12-15"
---

> **New in 0.2.0-dev.32.16 to 32.18 (mod API 0.2.44 to 0.2.46).** Built and run in Kiln's tests, with fake world tables
> and a lab for some of it. Not yet seen in a real game with a player: jobs and prepared writes against a real world's timing,
> how a joined client draws a surface preview, a scaled prop's collision, and water on a client.

This page picks up where [World edits](/kiln/wiki/world-edits) stops: the calls a mod uses for edits that are big, that
should undo as one step, or that need a preview. Everything here runs on the tick thread unless it says otherwise, and
every call has an availability check (`Build.TransactionsAvailable`, `JobsAvailable`, `PatchesAvailable`, `SurfaceAvailable`,
`PlacementAvailable`, `PropScaleAvailable`, `StructuresAvailable`, `Water.Available`). Without it the call throws
`KilnUnavailableException`.

## Group edits into one undo step

```csharp
var tx = Build.BeginTransaction(new BuildOptions { Actor = player, Label = "my tower" });
await Build.Dig(BuildShape.Sphere(pos, 3), tx.Options);
await Build.Add(BuildShape.Box(pos, 2, 6, 2), material, tx.Options);
tx.Commit();                                     // one journal entry; Dispose() commits too
string owner = Build.JournalOwner(tx.Options);   // whose history it went into
await Build.Undo(owner);                         // takes the whole group back
await Build.Redo(owner);                         // and puts it back again
```

Pass the transaction's `Options` to each Build call (and `PasteOptions.Transaction` to a paste). Calls without it stay
separate. Transactions do not nest and are not ambient. `Dispose()` **commits** a partial group, it never rolls back.

- `Build.Redo(owner)` and `Build.RedoHistory(owner)` (and `/build redo`) reapply only where the world still holds what
  undo put back. A newer change wins both ways. A new edit by that owner clears the owner's redo stack.
- Undo and redo are **sliced** too and run one at a time (0.2.0-dev.32.18), so a second call for the owner waits instead of
  being refused.
- A removed chest or station comes back with its items (0.2.0-dev.32.18): undo gives each stack back into its slot and
  gear keeps its level, rarity, upgrades and Kiln.Saves data. `UndoResult.Reason` and `Complete = false` name anything that
  could not be kept. A prop that undo puts back also gets its state back (a loot chest's policy, for example).

## Spread a big edit over ticks: jobs

```csharp
if (!Build.JobsAvailable) return;
var job = Build.StartJob(box, (pos, before) => before.IsAir ? before : Voxel.Of(155),
    new BuildOptions { Actor = player, LoadTimeout = Timeout.InfiniteTimeSpan });
Log.Info($"{job.Progress.CellsProcessed} of {job.Progress.TotalCells}");
BuildJobResult done = await job.Completed;       // never faults: read Succeeded, Canceled, RollbackComplete, Reason
```

- The callback **computes a voxel only**: never change the world from it. **The order of cells is not x fastest.** Each cell
  of the box is passed once, in whole engine blocks (8 cells an edge), so compute from the position and the `before` voxel.
- `job.Cancel()` rolls back over later ticks. A refusal, a changed cell, a timeout or a fault rolls back too. A success is
  **one** history entry. Unloading the mod cancels its jobs.
- `Build.ConfigureJobs(new BuildJobSettings { CellsPerTick = 8192, MinimumTicksPerSecond = 15 })` sets one budget per
  server, shared by every mod; waiting jobs take turns, and a job uses all the budget left to it. Writes pause below the
  tick rate you name.
- **A job's own pace:** `BuildOptions.CellsPerTick` and `MillisecondsPerTick` give one job its own pace beside the shared
  budget. Kiln sets no upper limit: you pick it.
- `job.Hold()` keeps the job open after its cells are written, so later calls made with `job.Options` (removing many props
  in paced batches, say) join the same undo step. Dispose the hold on any thread when done.
- A job takes a box larger than the 4,194,304 cells of a synchronous call (up to 4,096 cells an axis), because it never
  builds the whole selection as one array.

## Prepare on a worker, write once

For a paste or a generated shape you compute off the tick:

```csharp
var snap = Build.Snapshot(box);                              // tick: an immutable copy any thread may read
var set = await Task.Run(() =>                               // worker
{
    var s = new BuildPatchSet(Build.Grid!);
    s.Add(box, Compute(snap), snap.Expected(box));           // write only cells nobody changed since the snapshot
    return s;
});
BuildPatchProgress p;
do { p = Build.ApplyPatches(set, maxBlocks: 64, tx.Options); await NextTick(); } while (!p.Done && !p.Refused);
```

- `BuildPatchSet` collects cells on any thread and bins them into the engine's 8-cell blocks. A cell with an `expected`
  value is a compare-and-write: it is written only while the world still holds that value.
- `Build.ApplyPatches` writes the next blocks in **one native call**, each block committed once. Each call is one edit and
  one history entry unless a transaction joins it. Bases and zones are checked before anything commits. It stops at the first
  block whose tiles are missing; call it again on a later tick.
- `Build.StartPatchJob(set, options)` does the same as a job, on the shared budget or its own pace.
- `Build.ReadInto(box, span)` reads into your own buffer without allocating.

## A surface preview for a client

```csharp
BuildSurface surface = await Build.SurfaceAsync(box, new BuildSurfaceMask { SurfaceOnly = true });
foreach (byte[] page in surface.Pages(maxPageBytes: 60_000))
{
    // send each page on your own NetChannel; on the client, with no world access:
    // var decoded = BuildSurfacePage.Decode(page);
}
```

`Build.Surface` and `SurfaceAsync` read the **exposed faces** of the cells in a box without editing anything. The mask picks
`Air`, `Terrain` and `Building` classes (default: occupied cells) and optional raw material ids. The face budget (default
50,000) thins the result evenly and reproducibly. `Pages` makes compact, independently decodable arrays: keep each below
your channel's `MaxMessageBytes`, and send the server's `Build.Grid` origin and cell size with the request. Since
0.2.0-dev.32.18 `BuildSurface.FromCells` makes the same surface from cells you already read, on **any thread**: read the box
grown by one cell on every side on the tick, then do the face work in a Kiln task.

## Does the game allow a build here?

```csharp
if (Build.PlacementAvailable)
{
    var check = Build.CheckPlacement("Prop_Building_T0_FlameAltar_Small_Build_Base", spot, Quaternion.Identity);
    if (!check.Ok) Log.Info($"{check.DisplayName}: refused ({check.Refused})");
}
```

`CheckPlacement` runs the game's own no-build-zone and playable-area tests for an item at a spot and places nothing.
`CheckPlacementZones(noBuildMin, noBuildMax, boundsMin, boundsMax)` runs them for boxes of your own. It does not check a
player's reach, permission or materials, what stands on the spot, or the altar limit (`Build.BaseLimits`).

## Block facts, the first wall, and controlled breaking

Since 0.2.0-dev.30.6. Call these on the server tick, in a pre or post handler, not from a world program or a task.

```csharp
var q = Build.BlockAt(new WorldPosition(3024, 903, 1552));
if (q.Info is { } block) Log.Info($"{block.Kind}, material {block.Material}, {block.Provenance}, health {block.Health}");

BlockQueryResult wall = Build.FindWall(from, to, FindWallFlags.PlayerTerrain);   // wall.Ok && !wall.Found: a clear line

BlockBreakResult r = Build.BreakBox(box, new BlockBreakOptions
{
    Flags = BlockBreakFlags.Instant | BlockBreakFlags.PlayerTerrain | BlockBreakFlags.Drops,
    Build = new BuildOptions { Flags = BuildFlags.RespectZones | BuildFlags.InBases, Actor = player },
});
if (!r.Ok) Log.Info(r.Reason);
```

- `BlockInfo` has `Kind` (`Air`, `Terrain`, `Building`), the raw `Material` (building ids are 128 to 255, terrain 1 to 127),
  `Fill`, `Provenance`, and `Hardness`, `Health` and `Damage` where Kiln knows them (otherwise null). **Provenance** compares
  the cell with the shipped world: `Natural`, `PlayerPlaced` or `Unknown`. It is not an owner.
- `FindWall` stops at the first building cell on a segment of at most 64 metres. `PlayerTerrain` also stops at player-placed
  terrain. A refusal is not proof of a clear line.
- `BreakBox` works on at most 4,096 loaded cells. By default it spares natural and unknown buildings (`WorldBuildings`
  includes them) and never removes natural or unknown terrain. Unbreakable materials are always spared. Without `Instant`
  it only damages. It counts what it spared. A refused preflight changes nothing.
- **There is no rollback.** `MayHaveChanged` says partial changes may remain, so never repeat the whole call. Items are
  delivered only after a verified removal (not yet seen in a real game); if the pickups fail the result says `DropFailed` (0.2.0-dev.32.23) with the
  removals and the delivered counts. **Do not retry that edit.**

## Find a landmark even when its origin is outside the selection

Use `Build.PropsOverlapping(min, max)` on a host for model boxes. To match the authored collision shapes on a host or dedicated server, run this on the server tick with two world positions.

```csharp
var found = Build.PropsOverlapping(min, max, PropExtent.Collider);
if (!found.Complete) throw new InvalidOperationException(found.Reason);
foreach (var hit in found.Matches)
    Console.WriteLine($"{hit.Prop.Entity} reaches the selection with {hit.Collider!.DisplayName}");
```

Both calls measure the loaded children too. Use one call per selection because each walks the loaded entities. A partial result keeps all the known matches. Even a complete result covers only loaded props.

For one prop, use `Build.PropColliderBounds(entity)`. A known, null collider means there are no shapes. An unknown extent has `ColliderKnown` false. For visibility on a host, use `Build.PropBounds(entity)?.HasVisibleModel`. The boxes can include gaps and trigger shapes. They cannot tell you whether the game will allow placement.

## Measure a prop before placing it

On a client tick, call `Visuals.TryGetModelBounds(GameModelRef.Prop(templateName), out var min, out var max)`
with the exact template name. The two corners are in metres relative to the model pivot. No prop needs
to exist yet. Use a simple marker if the call returns false, including when the renderer has no data
or the mod runs on a dedicated server.

For an outline at an absolute scale, multiply `max - min` by the scale for the box size. Scale the
offset `(min + max) / 2`, rotate it by the placement rotation, and add that to the intended pivot.
Rotate the outline by the same rotation. This keeps an object whose pivot is at its foot above the
ground. The server still checks the placement. Use collision bounds for physical clearance.

## Props: scale, and chests that hold items

- **Scale:** `new BuildOptions { Scale = 2f }` places a prop at an absolute scale (`Build.PropScaleAvailable`). One factor for
  all axes. `null`, the default, keeps the template's own scale, so `1f` is not "the template's size". The scale is kept
  beside the save and set again after a restart, including `1f` where the template's own is different (0.2.0-dev.32.21).
  After a restart a scaled prop is drawn at its scale but **collides at the template's size**: remove it and place it again
  to make the collision match. Undo and redo of a removal bring a prop back at the scale it had.
- **Keep items:** `new BuildOptions { KeepFilledContainers = true }` makes `RemoveProp` leave a prop that holds items where it
  is. `TryRemoveProp` says why in a `PropRemoveResult`: `HoldsItems` with `FilledSlots`, `ItemsUnreadable` (it fails closed),
  `Canceled` and so on. `PasteOptions.KeepFilledContainers` does the same for a paste's `ClearProps`, and
  `PasteResult.PropsKept` counts what stayed.
- There is no call that moves, turns or resizes a placed prop in place: `RemoveProp` and `PlaceProp` again.

## Preview a schematic and add supports

On the server tick, call `Build.PlanSite(schematic, target, options)` with a `SchematicSiteOptions`.
Check `Ok` and show the proposed `Writes` before asking the player to confirm. Keep the plan on the server.

- Mark air in `Clearance` to open a doorway. Unmarked air leaves existing terrain alone.
- Mark solid floor cells in `Supports` and set `SupportMaterial` and `MaxDepth` to fill gaps under those
  cells. A depth of three allows three new cells and needs solid ground or a building under them.
- Set `MaxWrites` to cap the whole edit. Masks use the original schematic's cell order, with X changing
  fastest. They turn with the structure.

On confirmation, call `Build.ApplySite(plan)` on the server tick. It checks the site and permissions again.
Check the result even if the placement stopped early. `Applied` records observed changes, `Props` lists
placed entities and `Unverified` records attempts that could no longer be read back. If `JournalId` is
nonzero, use `await Build.UndoEntry(result.JournalId)` in this session to undo the placement as one edit.
Later changes take precedence.

## Water

```csharp
if (!Water.Available) return;
await Water.Pour(at, cells: 20, radius: 1.5, new WaterOptions { Actor = player });
await Water.Fill(box, new WaterOptions { Actor = player });      // fill empty cells, lowest first
await Water.Draw(at, cells: 20, radius: 1.5);                     // remove
await Water.Clear(box);                                           // the altar's water-clear
var column = Water.Column(x, z, yMin, yMax);                      // sampled cells, an estimate
```

Water is **not a voxel material**: it flows, and nothing makes it stay inside the selection. One cell is 256 units
(`Water.UnitsPerCell`). Stone and building blocks hold it; some ground lets it soak away. `Water.BehaviourOf(material)`
reads what the game's data says. Water edits check bases and zones like block edits, keep the touched region in the save
by default, and join a `BuildTransaction` through `WaterOptions.Transaction`. Undo is best effort for water: it restores the
recorded volume, `UndoResult.WaterRestored` and `WaterMissing` say how much, and a pour that flowed away makes the undo
`Complete = false`. Await each water call before committing a group.

Water in a base used to come back half a metre further along after each restart. The fix `fixBaseWaterSave` is on by default
(0.2.0-dev.32.17); an admin can switch it off with `{"fixBaseWaterSave": false}` in `kiln/config/build.json` and restart.

### Water settings at startup

With a boot mod on 0.2.0-dev.33.7, stage shared resource patches in `OnBoot` with
`BootDefinitions.For(boot).Define(name, patch)`. Check each result before returning.

- `WaterPatches.Materials(world, changes)` takes a map of byte material ids to `WaterBehaviour`.
  The valid settings are `Waterproof`, `FastDrain`, `SlowDrain` and `Boil`.
- `WaterPatches.Dispenser(template, sourceVolume)` and `WaterPatches.Drain(template, drainVolume)`
  adjust the volume per update of the selected template GUID.
- `WaterPatches.ChargeAmount(table, units)` accepts a positive divisor of 256. Use
  `Items.Fuel.ReadUnitsPerCharge()` on the tick thread to get the current scale. The stock constant
  and convenience conversions keep their 64-unit scale.

Use matching settings and explicit resource GUIDs on the server and clients. Find the world shared by both
archives, since a client can have several. The factories work without a boot snapshot. Lake targets belong to the running simulation.

### Lake levels

On the server tick, check `Water.LakesAvailable` and read `Water.Lakes()`. A successful list can be empty.
Pick a lake by its bounds, then pass it to `Water.SetLakeLevel(lake, surfaceY)` in the same tick. Use world
metres for the target. To stop maintaining it, use `Water.ReleaseLakeLevel(lake)` with a fresh snapshot.
Check `Ok` and `Reason`. A successful result gives the new target in `Lake.KeepHeightY`. The water settles later.
These changes check base permissions, add no save region and can be lost when a lake is recreated.

## Structures without code

A data pack can place saved schematics once per world, on a command or on an event, with no code:
[Structures in a data pack](/kiln/wiki/data-packs#structures-a-schematic-placed-for-you).
