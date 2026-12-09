---
title: "A persistent bag, quiver or spellbook"
nav: "Player storage"
description: "Register a storage that belongs to each player and stays apart from the backpack: store and retrieve stacks, choose its filter and death rule, show it in the HUD's ammunition lists, and what happens when the mod is off."
status: "pending"
updated: "2026-12-09"
---

> **New in 0.2.0-dev.30.7 (mod API 0.2.16).** Registering, moving, saving and the death rules ran in Kiln's tests. Not
> yet seen in a real game: a stored stack through a restart and a character's travel, a death with `Grave`, the copy a
> player's own game receives, and the ammunition rows and picks in the HUD.

A mod can give every player a storage of its own: a quiver, a spellbook, a satchel. It is not the backpack. The game's
backpack screen never shows it, crafting does not use it, and it travels with the character through Kiln's character
save. When the mod is off, what it holds waits under the same key. Thanks to **Fuzen777** for
[#128](https://github.com/frostdev-ops/kiln/issues/128).

## Register one

Add `Items` to `KilnServices`. Register once in `OnLoad` and keep the key the same between versions:

```csharp
private PlayerStorage _quiver = null!;

public override void OnLoad()
{
    _quiver = Items.RegisterPlayerStorage("quiver", 18,
        StorageFilter.Ammunition(AmmoKinds.Arrow).NoItemEntities(),
        StorageDeath.FollowGame);
}
```

Kiln puts your mod id in front of the key: a mod named `example-quiver` gets `example-quiver:quiver`. A key has 1 to 32
lowercase letters, digits, `.`, `_` or `-`, and starts with a letter or digit. Changing the full key makes the old one an
orphan, not an empty copy of the same save. A storage has 1 to 64 slots; one mod may register 8 storages, within a budget
of 256 slots per player in total (each registration counts its slots rounded up to 8).

Registering does not mean a player's storage is ready. Wait for `PlayerStorageRestoredEvent`, or check `IsReady(player)`
on each use. A mod registered after a player joined can still get that player's parked records back live.

## Read it and move things in and out

On the server, on the tick thread:

```csharp
if (_quiver.IsReady(player))
{
    var contents = _quiver.Read(player);
    var state = _quiver.Status(player);
    Log.Info($"quiver: {state.Stacks} stack(s), {state.Parked} parked, paired={state.Paired}");
    var holder = _quiver.EntityOf(player);      // an inventory owner Items.Read, Give, Take and Move accept
}

var stored = await _quiver.Store(player, selectedSlot);           // count 0: the whole stack
var retrieved = await _quiver.Retrieve(player, index: 0, count: 5);   // into the backpack
if (!stored.Succeeded) Log.Info(stored.Message);
```

These are ordinary [inventory moves](/kiln/wiki/inventory), so gear keeps its item entity. Moves finish a step later:
return to the tick thread before the next inventory call. `ItemsStatus.NoInventory` means the storage is not ready, and
`ItemsStatus.Filtered` means its filter refused the item. Validate the player and the slot yourself: never trust a slot id
a client sent.

`Items.Read(player)` does not see the storage, and inventory scans leave it out unless you pass `InventoryKinds.PlayerStorage`
(`InventoryKinds.All` leaves it out on purpose).

## The filter and what happens at death

- **Filter:** `StorageFilter.Any`, `Items` (exact ids), `Categories`, `Ammunition(AmmoKinds.Arrow | AmmoKinds.Spell)` and
  `Where` for a query that runs **once**, not per player (it compiles to at most 1024 ids; items added later are not
  included). `.And(other)` combines two filters and `.NoItemEntities()` limits one to plain stackables.
- **Death:** `StorageDeath.Keep` keeps everything, `Grave` takes it to the game's tombstone when there is one, and
  `FollowGame` does what the backpack's death setting does. With no usable tombstone the items stay in the storage.
  `PlayerStorageDeathEvent` says what moved.

Changing a filter or the slot count never deletes saved records. What no longer fits waits parked, and
`PlayerStorageStatus` says how many.

## Show it on the player's game and in the HUD

The player's own game gets a **read-only copy** of their storages (capability `items.storage.client`). It is a picture:
nothing a game sends changes a storage.

```csharp
foreach (var row in PlayerStorage.Client.Rows("example-quiver:quiver"))
    Log.Info($"slot {row.Index}: {row.Item} x{row.Count}");
Events.On<PlayerStorageClientChangedEvent>(e => Log.Info($"{e.Key}: {e.Rows.Count} row(s) now"));
```

For a quiver or a spellbook, one call covers both halves. Use it in the `OnLoad` of a mod with side `both`:

```csharp
_ammo = PlayerStorage.Client.ProvideAmmo("example-quiver:quiver", AmmoKinds.Arrow | AmmoKinds.Spell);
Log.Info(_ammo.ToString());   // "... shown", or why not here (a dedicated server has no HUD)
```

- On the player's game it adds the storage's arrows and spells to the HUD's ammunition and spell lists, one row per item
  with its counts added up, after the game's own rows. `new PlayerStorageAmmoOptions { Replace = true }` shows only the
  storage's.
- On the server it takes the player's pick of a row (checked: the storage is theirs, the item is in it and is ammunition,
  at most 4 picks a second).
- **Default pick vs. `Activate` vs. `InPlace`** ([#186](https://github.com/frostdev-ops/kiln/issues/186)): by default, picking a
  row moves the stack out of the storage into the backpack and selects it there (nothing moves it back).
  `PlayerStorageAmmoOptions { Activate = true }` uses `PlayerStorage.Activate(player, index)` instead: it moves the stack
  into the backpack, equips it, then returns the stack it last activated for that slot if the remembered backpack cell
  still holds it (if the equip fails it tries to return what it moved; what cannot go back stays in the backpack).
- **In-place selection (`InPlace = true`)**: added in **0.2.0-dev.32.30** (mod API **0.2.51**, mutually exclusive with
  `Activate`; check `Items.InPlaceEquipsAvailable`). Selects `Generic`-kind items (`Arrow`, `Spell`, `FishingBait`,
  `RangedWeapon`) directly from the owned player-storage cell without consuming a backpack slot; `Items.Equip` also
  supports `EquipOptions { InPlace = true }` and `Items.Unequip` clears storage-selected slots in place. Live client HUD
  highlighting and projectile consumption from unlinked storage cells have not yet been verified in a real game.

A client half that cannot ask `Items.Get` what an item is (a game that joined another's world has no item catalog) reads
`PlayerStorageRow.Flags`, which carries the item's `AmmoKinds`.

## Orphans, saves and trust

- **Orphans:** `Items.PlayerStorages.Of(player)` lists a player's storages. `Items.PlayerStorages.ReturnOrphans(player,
  fullKey, OrphanTarget.Backpack)` (or `OrphanTarget.Into` a permitted container) returns parked records. What does not
  fit stays parked: check the result.
- **Saves:** do not write a second save file for these items. Kiln pairs the storage with the character's inventory from
  the same capture. When no pair matches, the newest copy is used and `PlayerStorageStatus.Paired` is false, so do not
  promise exact restoration from an old backup.
- **Trust:** servers accept the copy the character carries, as they trust the character save. An owner can set
  `storage.trustClient` to `false` in `kiln/config/characters.json` to ignore carried storage. Do not call it anti-cheat
  storage.
- **Mod off, Kiln removed:** with your mod disabled, the records wait under the same full key. Without Kiln, vanilla cannot
  read them; the launcher has a separate offline return tool for base-game items, used with the game closed and a backup.

## Test without the game

`KilnHarness.PlayerStorage` scripts join, restore, capture, leave and death, with fake containers that read, give, take and
filter. They do not implement storage moves, real item entities or the game's record codec, so a green test is not proof
that the game saved it. The kit has no network: `PlayerStorage.Client.Rows` throws and `ProvideAmmo` cannot be made there;
`KilnHarness.AmmoList` shows what a provider puts in the HUD lists. See [Testing](/kiln/wiki/testing).

The sample `QuiverSample` is an 18-slot quiver for arrows and spells (`StorageDeath.FollowGame`), an 8-slot satchel, a
`/quiver` command and `ProvideAmmo`.
