---
title: "Visual overrides and transmog"
nav: "Visuals"
description: "Override armour, shields, weapons and gliders on players, layer overrides across mods by priority, render local try-on previews in UiCharacterPreview, and mods' tabs in the character creator."
status: "works"
updated: "2026-12-29"
---

Added in **0.2.0-dev.32.30** (mod API **0.2.51**). `Kiln.Visuals` provides the framework for transmog, wardrobe and costume mods to build on: players only see visual overrides when a mod uses this service. Native checks and Kiln's lab test mod pass.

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

## A glow on the held weapon

Since 0.2.0-dev.33.10 a server mod can put a lasting glow of any colour on the weapon in somebody's hand. Only that one
weapon glows. Players without Kiln see the weapon as usual. See
[Held weapon glow](https://frostdev.io/kiln/api/modding/held-weapon-glow.html).

```csharp
if (Visuals.HeldGlowAvailable)
    Visuals.SetHeldGlow(player, new WeaponGlow(new Color(80, 180, 255), Intensity: 1.5f));
// later: Visuals.ClearHeldGlow(player);
```

To tint or glow a creature, or give it another model, see
[Creatures](/kiln/wiki/creatures#change-how-a-living-creature-looks).

## Glowing armour and clothes

Since 0.2.0-dev.33.42 the `look` of an armour piece, a set's slot or a vanity piece can carry an effect (C#:
`WornLook.Vfx`). It shows on whoever wears the piece, while the piece is visible. Each player who looks needs Kiln
0.2.0-dev.33.42 and the mod. Nobody has seen it in a game yet. Offsets, tint and size:
[Worn effects](https://frostdev.io/kiln/api/modding/cosmetics.html).

```json
"look": { "like": "Vanity_TX_noble_Gloves", "vfx": "glow" }
```

## The player's body (experimental)

The slots above swap what the game draws. A mod can also change the character itself (`KILNX037`, opt in with
`<NoWarn>$(NoWarn);KILNX037</NoWarn>`). Mod API 0.2.79 (0.2.0-dev.33.34) added parts in places of your own, hidden
pieces of the game's body and bones of your own with clips; heights, mod looks and creator tabs are older. These should
draw, and nobody has seen the new body features in a real game yet. Start at
[The player's body](https://frostdev.io/kiln/api/modding/player-body.html).

Since 0.2.0-dev.33.42, none of it seen in a game yet:

- The character at the barber, in character creation and in the inventory should show a mod's body size and body parts.
  On a joined server with this version the barber keeps the whole choice.
- A head or face of your own can be a tile next to the game's faces: `"inCreator": true` on a `characterPresets`
  block, with a picture as `preview` ([how](https://frostdev.io/kiln/api/modding/cosmetics.html)). The server needs the mod too.

Since 0.2.0-dev.33.43 a mod can also bring
[hair, beards and tails that move](/kiln/wiki/model-physics#hair-beards-and-tails-that-move).

```csharp
// Server. "my-mod:fin" is a bodyParts block with "place": "back" in blocks/*.json.
BodyPlaces.Set(player, "my-mod:back", "my-mod:fin");
CharacterBody.Set(player, BodyShape.Uniform(1.1f));       // ten percent taller and wider
CharacterBones.Play(player, "fin-up");                    // a boneClips clip
```

## Mods' tabs in the character creator and at the barber

Since 0.2.0-dev.33.43 a mod's tab should look like the game's own, there and at the barber: framed pictures and
colours, and switches, choices, buttons and sliders like the game's rows.

- A tab that is taller than the screen should scroll above **Next** and **Back**. With a controller you should be able
  to reach and use every control on it.
- With several mods' tabs, all the icons and the rightmost column of pictures should stay in view.
- At the main menu, the pictures of mods' creator tabs, their icons and mods' tiles in the **Body type** list should
  show. Before, you saw a plain colour or the game's own body type. The name on a picture has a dark strip behind it.
- The tiles should stay in place. Before, a long name or a short row could make the list jump while you scrolled.

None of this has been seen in a real game yet.

**For mod authors.** A mod adds a tab with `CharacterEditor.SetTab`. New are a row with several choices
(`EditorChoiceRow`), text tabs (`TextTabs` on `EditorTilesRow`) and a lower form of switches, choices, buttons and
sliders (`Small`). Sliders can be dragged, and `TileAspect` goes up to 6. Tabs you already have should take the new
look without a change. A mod that uses the new parts needs `"kiln": ">=0.2.0-dev.33.43"`.

**Reset** at the barber should now raise `CharacterEditorDraftResetEvent`, so your tab can put its controls back. If a
guest's game can't send the mod changes, it should try again, and warn if that fails too. See
[Kiln.Visuals](https://frostdev.io/kiln/api/api/services/Kiln.Visuals.html).

**The order of the tabs** (since 0.2.0-dev.33.43): `Place = EditorTabPlace.First` on your tab should put it first, so the
editor opens on it. `Last`, `Before` and `After` work too, also next to one of the game's tabs, for example
`EditorTabPlace.Before(EditorTabRef.Name)`. `CharacterEditor.SetTabOrder` puts the game's tabs and mods' tabs in the order
you list. A list can't hide a tab. If two mods want different orders, the later call wins. See
[Ordering tabs](https://github.com/Kiln-Team/kiln/blob/main/docs/kiln/services/character-editor.md#ordering-tabs-since-020-dev3343).

## Multiplayer and vanilla clients

- **Kiln clients**: receive an initial binary snapshot over `kiln:visuals` v1 (`required: false`) once their peer is ready, followed by compact deltas and entity clears as overrides change. Local hosts skip sending redundant snapshots to themselves.
- **Vanilla clients**: `MainHand`, `Shield` and `Glider` spawn server-replicated entities so vanilla and Kiln players both see swapped weapons, swapped or hidden shields, and swapped gliders. Armour slot overrides are resolved on the client over `kiln:visuals`, so vanilla clients continue to see the player's equipped or native vanity armour.
