---
title: "Spawn creatures, pickups and props"
nav: "Spawning"
description: "Create and remove entities from the game's templates: look a template up, spawn a creature, a pickup with a rarity or a group, read what Kiln spawned, and clean it up."
status: "pending"
updated: "2026-12-09"
---

> **Status.** Spawning a creature, a pickup and a prop ran on a dedicated server in Kiln's lab for a long time. `Spawn.ItemWithRarity`
> (0.2.0-dev.32.23, mod API 0.2.47) is covered by Kiln's tests with fake pickup layouts; a pickup with a chosen rarity is
> not yet seen in a real game.

`Kiln.Spawn` creates and destroys entities in the **server world** from the game's own templates (creatures, item pickups,
props) and keeps a list of what Kiln spawned, so it can be removed again. It is server side only: a dedicated server, or a
game while it hosts a world. Add `Spawn` to `KilnServices`.

```csharp
using Kiln;

// Templates: name, display name or GUID text. Any thread.
TemplateInfo? vukah = Spawn.Lookup("Enemy_Vukah_Melee");          // or Spawn.Lookup("Vukah")
var creatures = Spawn.Templates.Where(t => t.Kind == TemplateKind.Creature).ToList();

// Everything below runs on the tick thread (handlers, OnLoad, continuations after await).
if (!Spawn.WorldRunning) return;                                   // the save is still loading
EntityId e = await Spawn.Entity("Enemy_Vukah_Melee", new WorldPosition(3805.8, 833.0, 1433.8), yawDegrees: 90,
                                new SpawnOptions { Tag = "raids", Level = 12 });
EntityId drop = await Spawn.Item(722268629 /* Material_T1_Wood_Logs */, 5, playerPos with { Y = playerPos.Y + 1 });
EntityId rare = await Spawn.ItemWithRarity(itemId, 1, playerPos, rarity: 3, level: 10);
IReadOnlyList<EntityId> pack = await Spawn.Group("Vukah", playerPos, count: 5, spread: 4, new SpawnOptions { Tag = "admin" });

EntityInfo? info = Spawn.Inspect(e);                               // null: gone
bool removed = Spawn.Destroy(e);                                   // any non-player entity
IReadOnlyList<EntityId> near = Spawn.FindByName("Enemy_", playerPos, radius: 80);
CleanupResult r = Spawn.CleanupTracked(tag: "admin");              // destroy what Kiln spawned (all, or by tag or origin)
```

- **Positions are exact.** There is no ground snapping: use a point on the ground (a player's position, an entity's).
- **The tasks are already complete**: the engine creates the entity at once. A failure faults the task with
  `SpawnException` (unknown template, bad position, the engine refused: `Code`) or `KilnUnavailableException` (the service
  or the world is not there yet). `Spawn.TryEntity` and `Spawn.TryItem` answer a `SpawnResult` (`Ok`, `Reason`, `Code`)
  instead of throwing.
- **A pickup's rarity** (`Spawn.ItemWithRarity`, 0.2.0-dev.32.23): the amount is 1 to 65,535 and the rarity 0 to 255. Wider
  values are refused, never cut. On a game build whose pickup has no rarity field the call throws `KilnUnavailableException`.
  `Spawn.Item` leaves the rarity at its default.
- **Options:** `Tag` (for `CleanupTracked`), `Level`, `Flags` (`NoTrack`: not in Kiln's list, you clean up; `Transient`: never
  saved; `AllowUnknown`: spawn a GUID the template list could not read) and `Components` (up to 64 extra
  `SpawnComponent.Of(name, bytes)` values the engine copies into the new entity; check `Spawn.SupportsComponents`).
- **Templates:** `TemplateInfo.Kind` is Kiln's guess from the name; `Family` (0.2.0-dev.32.18) is the game's own record,
  as text (`"Container"`, `"Plant"`, `"LootPickup"`, `"Npc"` and so on), empty when it cannot be read. `NeverSaved` says
  the entity is gone at the next restart (most enemies and many pickups); `Expires` says the template has a lifetime.
- **Tracking:** what you spawn without `NoTrack` is listed in `Spawn.Tracked`, kept per world in `kiln/data/spawn/`.
- **Not inside a world step:** `Entity`, `Item`, `Destroy` and `CleanupTracked` refuse inside a [world program](/kiln/wiki/world-programs)
  wrap; post the call with `Scheduler.Post` and it runs before the next step.

With no player near, spawned creatures stand still and pickups do not fall: the area is not simulated. Props are saved and
come back with a new entity id after a restart; most creatures and the generic item pickup are not saved.

## Summon and spawned entity ownership

Added in **0.2.0-dev.32.30** (mod API **0.2.51**, capability `spawn.owner`), server side only:

- `Spawn.OwnerPlayerOf(entity)` (any thread on the server): walks up to 16 ownership hops across spawned actors,
  ability spawns, item-created entities and live entity ownership back to the owning player (`EntityId.None` if unowned
  or on a joined client).
- `Spawn.SpawnerOf(entity)` (any thread on the server): returns the immediate spawner entity (`EntityId.None` if none).
- `EntitySpawnedByOwnerEvent` (tick thread Pre, `IEntityEvent`): raises when a summon, totem, projectile or other owned
  entity is created, carrying `OwnerPlayer`, `Spawner`, `Spawned`, `Template`, `TemplateName`, `Item`, `ImpactId`,
  `ProgramId`, `SkillId`, `Step` and `Involves(entity)`.

For attributed hit causes (combining summon owners, impact programs, spells, items and gems), see
[`Abilities.CauseOf`](/kiln/wiki/abilities#watch-and-adjust-hits).
