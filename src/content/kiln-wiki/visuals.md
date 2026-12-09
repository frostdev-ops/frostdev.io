---
title: "Visual overrides and transmog"
nav: "Visuals"
description: "Override armour, shields, weapons and gliders on players, layer overrides across mods by priority, and render local try-on previews in UiCharacterPreview."
status: "pending"
updated: "2026-12-09"
---

Added in **0.2.0-dev.32.30** (mod API **0.2.51**). `Kiln.Visuals` provides the framework for transmog, wardrobe and costume mods to build on: players only see visual overrides when a mod uses this service. Native checks and Kiln's lab test mod pass; it has not yet been tested in a real running game client.

```xml
<KilnServices>Visuals</KilnServices>
```

Check `Visuals.Available` (capability `"visuals.equipment"`) before writing equipment overrides, and `Visuals.GliderAvailable` (`"visuals.glider"`) before overriding `VisualSlot.Glider`. Replication uses the `"visuals.sync"` capability over Kiln's internal `kiln:visuals` v1 channel (`required: false`).

## Visual slots and modes

`VisualSlot` covers eight equipment and glider slots:

| Slot | Value | What it overrides |
| --- | --- | --- |
| `VisualSlot.Head` | `0` | Helmet / head armour |
| `VisualSlot.UpperBody` | `1` | Chest armour |
| `VisualSlot.Arms` | `2` | Gloves / bracers |
| `VisualSlot.LowerBody` | `3` | Trousers / legs |
| `VisualSlot.Feet` | `4` | Boots |
| `VisualSlot.Shield` | `5` | Off-hand shield |
| `VisualSlot.MainHand` | `6` | Held main-hand weapon |
| `VisualSlot.Glider` | `7` | Equipped glider |

Build entries with `VisualOverride` (`Show`, `Hide`, or `Clear`) and optional `VisualOverrideFlags`:

```csharp
using Kiln;

// Swap a player's chest piece (and optional dye) with priority layering.
Visuals.Set(playerId, VisualOverride.Show(
    VisualSlot.UpperBody,
    chestItemId,
    dye: dyeItemId,
    flags: VisualOverrideFlags.ApplyWhenEmpty,
    priority: 10));

// Hide a shield without breaking SingleAndShield idle/block stances.
Visuals.Set(playerId, VisualOverride.Hide(VisualSlot.Shield, priority: 10));

// Remove this mod's override for one slot or every slot on the entity.
Visuals.Clear(playerId, VisualSlot.UpperBody);
Visuals.ClearAll(playerId);
```

- `VisualOverride.Show(slot, item, dye: null, flags: VisualOverrideFlags.None, priority: 0)`: displays `item` in `slot`. Applying an override with `ItemId.None` for `Item` or `Dye` throws `ArgumentException`. `flags` combine:
  - `VisualOverrideFlags.ApplyWhenEmpty` (`1`): apply even when the underlying gameplay slot is empty.
  - `VisualOverrideFlags.ClearDye` (`4`): strip any equipped dye instead of inheriting or applying `dye`.
  - `VisualOverrideFlags.PreserveAnimationSets` (`8`): keep the original animation sets when swapping visuals.
- `VisualOverride.Hide(slot, priority: 0)`: hides the slot's model. Applying a `VisualOverride` that sets both `Item` and `Hidden: true` throws `ArgumentException`. For `VisualSlot.Shield`, hiding flips the shield hide bit without clearing the resolved shield entry, so `SingleAndShield` idle and block stances stay intact.
- `VisualOverride.Clear(slot)`: clears the calling mod's override for `slot` when passed to `Visuals.Set(...)`, matching `Visuals.Clear(entity, slot)`.

All server-authoritative writes (`Visuals.Set` single or `ReadOnlySpan<VisualOverride>`, `Visuals.Clear`, `Visuals.ClearAll`) must run on the server tick thread (`EntityId.None` throws `ArgumentException`).

## Priority layering across mods

Multiple mods can override the same `(entity, slot)` without overwriting each other's state:

1. Higher `VisualOverride.Priority` wins. Ties break deterministically by Kiln's internal native owner id.
2. When a mod calls `Visuals.Clear` or `Visuals.ClearAll` (or unloads), only that mod's entry is removed and the next highest priority override takes over automatically.
3. Read the currently winning entry with `Visuals.Effective(entity, slot)` (safe from any thread; includes local try-on previews on the local client), or subscribe to `Visuals.EffectiveChanged` (`Action<EntityId, VisualSlot>`, raised on the server tick thread only when the winning server-authoritative `(entity, slot)` actually changes, including on `Set`, `Clear`, `ClearAll`, player disconnect, entity despawn or mod unload).

## Local try-on previews and character UI

For wardrobe screens where only the local player should preview unowned or unsaved gear, set client-only previews from any thread (`[ClientOnly]`; throws `InvalidOperationException` on a dedicated server):

```csharp
Visuals.SetLocalPreview(VisualOverride.Show(VisualSlot.Head, helmItemId));

// Batch updates with ReadOnlySpan<VisualOverride>:
ReadOnlySpan<VisualOverride> preview =
[
    VisualOverride.Show(VisualSlot.Head, helmItemId),
    VisualOverride.Show(VisualSlot.UpperBody, chestItemId),
];
Visuals.SetLocalPreview(preview);

Visuals.ClearLocalPreview(VisualSlot.Head);
Visuals.ClearAllLocalPreview();
```

Local previews always take precedence on the local client over synced server overrides regardless of `Priority`, are never sent to the server or shown to other players, and clear automatically when the mod unloads, disconnects, or changes client world.

`UiCharacterPreview` (from [Game UI](/kiln/wiki/game-ui#questions-and-the-games-entity-screens)) resolves synced visual overrides and local try-on previews automatically, and pairs with `UiCharacterPreview.Rotation` for interactive turntable previews.

## Multiplayer and vanilla clients

- **Kiln clients**: receive an initial binary snapshot over `kiln:visuals` v1 (`required: false`) once their peer is ready, followed by compact deltas and entity clears as overrides change. Local hosts skip sending redundant snapshots to themselves.
- **Vanilla clients**: `MainHand`, `Shield` and `Glider` spawn server-replicated entities so vanilla and Kiln players both see swapped weapons, swapped or hidden shields, and swapped gliders. Armour slot overrides are resolved on the client over `kiln:visuals`, so vanilla clients continue to see the player's equipped or native vanity armour.
