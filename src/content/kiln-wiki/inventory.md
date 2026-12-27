---
title: "Inventory transfers"
nav: "Inventory transfers"
description: "Move gear with its state, put items on and take them off, swap whole sets of gear, react to items a player received, replace one item, read and set container names, keep items out of quick stack or move all, and keep data on one item."
status: "works"
updated: "2026-12-27"
---

> **New in 0.2.0-dev.20.** These APIs require the dev.20 runtime and MDK or newer.

`Kiln.Items` adds moves that preserve the item's entity: level, upgrades, gem slot and durability follow it. A take followed
by a give creates new gear. Everything here runs on the tick thread; moves finish in a later simulation step.
Sockets and gems (`Gems.AddSocket`, socketing at the Shroud Forge from code) are on [Gems](/kiln/wiki/gems).

## Move a stack

```csharp
var sword = Items.Read(player)!.Slots.First(s => s.IsGear && !s.IsEquipped);
MoveResult result = await Items.Move(player, sword.Slot, chest);
if (result.Succeeded) Log.Info($"Moved {result.Done} item(s)");

await Items.Move(chest, slot, player, count: 3);
await Items.QuickStack(player, chest);       // items the chest already holds
await Items.MoveAll(chest, otherChest);      // every stack that fits
```

Check `Items.MovesAvailable` first. `count: 0` means the whole stack. Since 0.2.0-dev.33.29 one call can move any part
of a stack (before, it stopped at 128). On a game build where Kiln cannot find the game's function for a chosen amount,
one call still moves at most 128 of a part, and `Message` says so. `MoveResult` reports `Done`, `Partial`, `NoRoom`,
`NotEnough`, `NoInventory`, `SlotChanged`, `Refused`, `Unavailable` or `Dropped`. Its `Changes` ledger lists the first 16
changes, including source, destination, item, amount and gear entity; totals cover all changes.

`MoveOptions.DryRun` runs and rolls back, without a transfer event. Equipped/held gear and the action bar stay out by
default; `Equipped` and `ActionBar` opt in. `Silent` skips transfer rules and events.

**Moves into a player** (0.2.0-dev.30.3, GitHub #109, thanks Fuzen777). Before, a move into a player without `toSlot`
could put a stack into an empty ring or other equipment slot, where the player never saw it. Now:

- A stack moved into a player or an NPC lands only in the **backpack**: the backpack's own pages, then the pages of a
  worn backpack. Never an equipment, currency or customization slot, and the action bar only with `MoveOptions.ActionBar`.
  When nothing fits, the result is `NoRoom` and nothing moves.
- A `toSlot` in a player must be a slot the item may enter: a backpack slot, a currency slot for a currency item, or a
  worn equipment slot of the same type to top up the stack there (arrows onto the worn arrows). A named **empty
  equipment slot is `Refused`**: a move is not an equip, use `Items.Equip`. A `toSlot` that is full or holds another item
  gives way to the backpack search.
- **Kiln checks after the move.** If any of it landed somewhere else, or left the slot without arriving, the move is
  rolled back and `Refused`. So `Done` means the items are where the player can take them.
- Chests and other containers keep the old rule: every page.

To have the player eat or drink what you moved, see [Use an item for a player](/kiln/wiki/abilities#use-an-item-for-a-player).

Since dev.21 a dry-run move also runs native transfer handlers (`kiln.items` `transfer_listen`), unless it is silent too.
They see `KILN_TRANSFER_DRY_RUN` in `ev->flags`. Keep and cancel as usual, so the dry run predicts the real move, but
don't count, log or change anything outside the transfer: it is all rolled back.

## Checked moves

Since 0.2.0-dev.32 (mod API 0.2.33). `Items.Move` names its source by slot number: when it runs, it moves whatever is in that
slot **then**. A move a player asked for on an old view (a drag and drop in your own inventory screen, a request that arrives twice) can
move another stack, or another piece of gear. `Items.MoveChecked` takes the slots as a read listed them and moves only while they still
hold that:

```csharp
if (!Items.Available || !Items.CheckedMovesAvailable) return;
var seen = Items.Read(player)!.Slots.First(s => s.Item == flint);   // what the player dragged
var spot = Items.Read(chest)!.Slots.First(s => s.IsEmpty);          // where they dropped it
MoveResult r = await Items.MoveChecked(player, seen, chest, 3, spot);   // exactly 3, exactly into that slot
if (r.Status == ItemsStatus.SlotChanged) { /* the view was old: send the player a fresh one */ }
```

- The source must still hold the item and the count it held; gear must be the same item with the same stamp. A destination, when you give
  one, must still hold what it held (an empty slot: still empty) and take the **whole** count: nothing goes to another slot and nothing moves
  in part. Without a destination Kiln chooses, as `Items.Move` does, and a part may move (`Partial`).
- Kiln checks both slots inside the move's own transaction, in the step it runs, so nothing can change between the check and the move.
- `SlotChanged`: a slot changed, read again. `NoRoom`: the destination cannot take the whole count. `Refused`: as for `Items.Move`. In each
  case nothing moved, in either inventory. The same request twice moves once: the second finds its source changed.
- No options: a player's equipped and held items and the action bar are refused, as `Items.Move` without options refuses them.
- `Items.CheckedMovesAvailable` is false on an older Kiln and while moves are off; then `MoveChecked` answers `Unavailable`. Gear also
  needs the capability `items.instances`. Kiln.TestKit does not model moves: offline, `MoveChecked` is `Unavailable`.
- Since dev.32 an `ItemsResult` (what `Items.Give` and `Items.Take` answer) is a Kiln result like the others: `Ok` is true only for `Done` (all of it) and
  `Reason` says why not. `Succeeded` still counts a partial give.

### Moves within one owner

Since 0.2.0-dev.32.11. `Items.MoveWithin(owner, expected, destination, count, options)` moves, merges or swaps items between
two slots of the **same** owner (a backpack grid, one chest), as a player's drag inside an inventory does. Both slots must
still hold what a read saw (`expected` and `destination` from `Items.Read(owner)`; gear by its item entity and stamp), else
`SlotChanged`. Check `Items.MovesWithinAvailable` first.

| Destination | What happens |
|---|---|
| empty | `count` move there (gear keeps its item entity): `Done` |
| a stack of the same plain item | merged up to the stack limit; what does not fit stays: `Done` or `Partial`, `NoRoom` when full |
| another item, or gear on either side | the whole source stack swaps with it: `Done` |
| another item, and only part of the source stack | nothing (the game refuses that drag too): `NoRoom` |

Equipped slots are always refused: use `Items.Equip` and `Unequip`. The action bar needs `MoveOptions.ActionBar`. A move
that does not end in the planned result is rolled back, so no item is lost or copied. It is **not** an item received.

### Taking gear without destroying its gem

`Items.TakeChecked(target, slot)` (0.2.0-dev.32.11) takes one slot as read, like `TakeSlot`, but reads the item's gem slot
again inside the take's own transaction. A gem socketed since your read gives `ItemsStatus.GemSocketed` and nothing is
taken, where a plain take destroyed the gem with its carrier. Another item or item entity in the slot gives `SlotChanged`.
A gem slot Kiln cannot read refuses gear. Since 0.2.0-dev.32.12 an item that was moved since you read it is refused too,
even when it was put back into the same slot: a slot read carries a `MoveMark`, and the take compares it. Check
`Items.CheckedTakesAvailable`.

### Knowing what a player received

```csharp
Events.On<ItemsReceivedEvent>(e =>
{
    if (e.ItemEntity.IsNone) return;                       // gear only: one event per piece
    Log.Info($"{e.Player} got {e.DisplayName} lvl {e.Level} ({e.Kind} from {e.Source}, mod {e.Mod ?? "-"})");
});
```

Since 0.2.0-dev.32.11. `ItemsReceivedEvent` reports items that entered a player's inventories, whatever put them there: a
pickup, a container take, crafting output, a reward, `Items.Give`. It is one event per player and item for each of the game's
inventory transactions (one per piece of gear), posted on the tick thread after the step, and it cannot be canceled.
`Kind` is `Inventory` (taken from a holder: `Source` is it), `World` (picked up or gathered), `Created` (no source) or
`Unknown`. `Mod` names the mod whose Kiln call did it (`"kiln"` for Kiln's own work, null when the game did). `Pickup` says the
game sent its own pickup notice. A move inside one player's inventories, equip and unequip are no event. Since
0.2.0-dev.32.12 `SourceOrigin` is `Mod` when a mod spawned the loose item that was picked up (`Spawn.Item`), with `SourceMod`.

### Replacing one particular item

`Items.Replace(owner, old, item, count, gear, options)` (0.2.0-dev.32.11, check `Items.ReplacesAvailable`) takes `old` (an
`ItemInstanceRef` from an event, a slot or a give result) out of its slot and creates the new item there, in one transaction:
both happen or neither. The new item's `ItemsReceivedEvent` names the old one in `Replaces` and `ReplacesDisplayName`, so
another mod can follow a looted piece to its levelled copy or its next tier. Kiln checks the old item twice and never takes
the mod's word for it.

```csharp
if (Items.ReplacesAvailable)
    _ = Items.Replace(player, looted, nextTier, gear: new Gear(Level: 30, Rarity: ItemRarity.Epic));
```

### From a joined client

Since 0.2.0-dev.32.13. `Items` reads and moves the **server's** inventories. `ClientItems` is for a mod that runs on a
**player's game**: a player who joined someone else's world, on any server with Kiln or without, or a hosting player's own
game. It reads the inventories the server sent that game, and sends the local player's moves the way the game's own windows do.
The server checks and runs each move as the player's own and changes nothing it refuses.

```csharp
if (ClientItems.ReadsAvailable && ClientItems.MovesAvailable && Client.HasLocalPlayer)
    foreach (var chest in ClientItems.FindInventories(InventoryKinds.Containers))
        if (ClientItems.Position(chest) is { } p && Near(p) && ClientItems.Read(chest) is { UsedSlots: > 0 })
        {
            var r = ClientItems.QuickStack(chest);               // the game's quick stack into it
            if (!r.Ok) Log.Info($"not sent: {r.Reason}");
        }
```

`Read`, `FindInventories`, `ContainerName` and `Position` read the client world on the game's main thread. `Move` (slot to
slot, or a split), `QuickStack(chest)`, `MoveAll(chest)` and `Transfer(ClientTransfer)` queue a request, one every 100 ms. A
move returns at once: `Ok` means queued, `ClientMove.State` turns `Sent` when the game took it, and you read again to see what
the server did. Item instances and move marks belong to the server, so a client read has none. Capabilities `items.client_reads`
and `items.client_moves`. Credit to GreeneyeDS's Quick Deposit and Find for the reference.

## Give an item

```csharp
if (!Items.Available) return;
ItemsResult given = await Items.Give(player, "Token_SkillPoint", 2);
if (given.Status == ItemsStatus.Unavailable) Log.Info("the game's items are not read yet: try again");
else if (!given.Ok) Log.Warn(given.Reason ?? "could not give skill points");
```

- A give by name answers `Unavailable` while the game's items are not read yet: in the first seconds of a server's world,
  and always in a game that joined a server (since 0.2.0-dev.33.35; before, it answered `UnknownItem`).
- Since 0.2.0-dev.33.36 giving `Token_SkillPoint` to a player should give them skill points (not seen in a real game
  yet). The item itself does nothing in any inventory, so a chest is refused and it is never dropped.

## Equip and unequip

```csharp
var ring = Items.Read(player)!.Slots.First(s => s.Item == ringId);
EquipResult r = await Items.Equip(player, ring.Slot, EquipmentSlot.Ring1);   // or leave the slot out: the item's own
if (!r.Ok) Log.Info($"not equipped: {r.Reason}");
await Items.Unequip(player, EquipmentSlot.Glider);                          // into a free backpack slot
```

New in 0.2.0-dev.27. Both run the game's own equip on the server, with all its checks, and the player sees it like
their own. `EquipResult` says what moved where, or why not; `EquipOptions.DryRun` asks without changing anything, and
`EquipChangedEvent` follows each change Kiln made. Check the capability `items.equip` first. The sample `Loadouts` uses
both.

By default, `Items.Equip` with a slot of a [player storage](/kiln/wiki/player-storage) moves the stack into the backpack
first and equips it there, without moving it back ([kiln#186](https://github.com/frostdev-ops/kiln/issues/186)).
Since **0.2.0-dev.32.30** (mod API **0.2.51**, check `Items.InPlaceEquipsAvailable`), pass
`new EquipOptions { InPlace = true }` to select `Generic`-kind items (`Arrow`, `Spell`, `FishingBait`, `RangedWeapon`)
directly inside an owned player-storage cell or Generic player cell without touching the backpack (`Items.Unequip`
clears storage-selected slots in place too).

Since 0.2.0-dev.29 a player's equipment input can be refused before it happens with `PlayerEquippingEvent`
([Refusing a death, a pickup or an equip](/kiln/wiki/events#refusing-a-death-a-pickup-or-an-equip)).

### Equipment sets

```csharp
EquipmentSetCaptureResult day = Items.CaptureSet(player);         // all 20 slots
var rings = day.Set! with { Entries = day.Set!.Entries.Where(e => e.Slot is EquipmentSlot.Ring0 or EquipmentSlot.Ring1).ToArray() };
EquipmentSetResult r = await Items.EquipSet(player, rings);       // only the two ring slots change
if (!r.Ok) Log.Info($"{r.Status}: {r.Reason}");                   // a refusal is a result: nothing changed
using var plan = Items.PlanSet(player, rings).Plan;              // the steps, without changing anything
```

New in 0.2.0-dev.29 (`items.equip_sets`, server side). `Items.CaptureSet` reads a player's 20 equipment slots,
`Items.PlanSet` says what applying a set would do without doing it, and `Items.EquipSet` applies it in one transaction:
every slot changes or none does. One `PlayerEquippingEvent` decides the whole set, `EquipmentSetChangedEvent` follows a
set that went in, and the result says exactly what changed.

- Sets live for the current world session only; they are not saved loadouts. The hotbar and the main hand are not
  touched, and backpack changes in a set are refused for now.
- On this game build a set with several direct swaps can be refused before anything changes (`UnsupportedSwaps`):
  split it into two sets. Two worn items can exchange slots through a free backpack slot.
- The one exception to "all or nothing" is `InvariantFailure`: the game left the inventory neither as asked nor as
  before, or faulted inside the transaction. Then Kiln warns that the inventory may be in an unknown state
  (`EquipmentSetFaultedEvent`), and sets and single equips switch off until the server, or the hosting player's game,
  restarts.

### Saved layouts and spell previews

Since 0.2.0-dev.32.1, `Items.EquipLayout`, `GearLayout` and `Items.ScopeOf` change worn gear and backpack or
PlayerStorage cells together, with explicit return cells and empties. Check `items.equip_layouts`; an unwritable
storage returns `Unavailable`, and `Indeterminate` means the commit cannot be proved. Since 32.2, `GearLayout.Ranged`
with `RangedLayout.Select` or `Clear` also selects a staff or bow (`items.equip_layouts.ranged`); wands use the main hand
and are not part of it.

`CombatPreview.PreviewSpell` shows what a cast would deal with a staff you own, without casting: the hit and the critical hit
on a neutral target, hits per cast, charge and fire times and the effects the hit puts on. What Kiln cannot work out exactly
is a gap with a reason, not a guessed number. See [Abilities](/kiln/wiki/abilities#spell-combat-preview).

## Names, rules and reports

`DisplayName` names the item itself. Use `InventorySlot.DisplayName` or `InventorySlot.ShownItem` for what a slot
shows, such as a building tool instead of its selected shape. Give, take and move `InventorySlot.Item` as before.
`Items.DisplayName` returns null for the 244 items whose only name is a debug name; `ItemInfo.DisplayName` is never null.
Kiln's own lists show character looks as "Part: Style" rather than raw names.

Since 0.2.0-dev.32.1, `Items.Transfers` and slot locks work in hosted worlds too. `Available` is read live;
`Status().Detail` explains unavailable hooks. Sort Inventory leaves locked slots alone.

```csharp
if (Items.ContainerNamesAvailable && Items.ContainerName(chest) == "Ores")
    await Items.QuickStack(player, chest);
bool renamed = await Items.SetContainerName(chest, "Ores");     // 0.2.0-dev.30.3

using var keep = Items.Transfers.Keep(slot);
using var keepTorches = Items.Transfers.KeepItem(torchItemId, player);
using var deny = Items.Transfers.Deny(vault, TransferKinds.QuickStack);
```

`ContainerName` reads the name a player or a mod gave a container. An unnamed chest returns null. To rename one, see
[Rename a container](#rename-a-container).

Rules keep a source slot, keep an item for an owner, or deny quick stack/move all into or out of a container. They end when
disposed or the mod unloads. They cover the game's quick stack and move all, including a Quick Stack Station.
`InventoryTransferEvent` reports the result on the tick thread afterwards; it is not cancelable. To cancel a player's
incoming request, handle `PlayerClientActionEvent` only when `e.Name == "inventoryTransferAction"` and `e.CanCancel`.
Then parse `e.Payload` with `Items.Transfers.ParseAction` and cancel the held action if your rule requires it. The parser
does not identify an action from its bytes. Joined-client events cannot cancel the server's action; a station has no
such client request.

**What kind of inventory is this? (dev.31+)** `Items.FindInventoryOwners` answers a kind (player, villager, player storage, production station,
base storage, or unknown) for each container it finds, only where Kiln can prove it:
[Station tabs, inventory owners and menu extras](/kiln/wiki/station-menus#what-kind-of-inventory-is-this).

### Rename a container

> **New in 0.2.0-dev.30.3 (mod API 0.2.13).**

```csharp
foreach (var chest in Items.FindInventories(InventoryKinds.Containers))
    if (Items.ContainerName(chest) is null) await Items.SetContainerName(chest, "Unsorted");
```

`Items.SetContainerName(entity, name)` does what a player's Rename button does, through the game's own rename on the
server: the name reaches every player, goes into the save, and shows in the game's Rename screen and in `ContainerName`
(GitHub #112, thanks Fuzen777). The task completes in the next step: `true` when the game took the name (also when the
chest already had it), `false` when the rename couldn't run (the chest went away, the game's table of 1024 different
names was full, the world closed). `kiln/logs/kiln.log` says why.

- **Where:** `Items.ContainerRenameAvailable` is true where the server world runs, on a dedicated server or in a hosting
  player's game (capability `items.rename`). On a joined client the call throws `InvalidOperationException`: let your
  mod's server half rename.
- **Name limits**, as in the game's Rename field: at most 48 characters and 64 bytes of UTF-8
  (`Items.ContainerNameMaxChars`, `Items.ContainerNameMaxBytes`), no control characters except tab. Any script and
  emoji, kept as given: no trimming and no profanity filter. `""` clears the name.
- **Only containers:** an entity with an inventory of its own that is neither a player's nor an NPC's. A Flame Altar is
  refused.
- **Refusals throw at the call:** `ArgumentException` (no such entity, not a container, a name the field wouldn't take;
  the message says which), `KilnUnavailableException` on an older Kiln or an unknown game build.

## Item data and saves

**Gear entity data is session-only.** `EntityData.IsPersistent(gearEntity)` is false. An attachment follows `Items.Move`
within the session, but a sword has no stable world-position identity for a restart. Kiln omits those attachments from new
saves and refuses old positional gear records, so two identical swords cannot inherit each other's data. Saved world
entities such as chests retain their normal persistence.

For a value that stays with one item through moves, saves and restarts, use `InstanceData` (since 0.2.0-dev.26):

```csharp
public sealed class Notches { public int Count { get; set; } }

_notches = InstanceData.Key<Notches>("notches");                  // in OnLoad: one typed key per kind of value
sword.Get(_notches).Count++;                                       // sword: an ItemInstanceRef (Items.Held, a move result, ...)
```

`Get`, `TryGet`, `Has`, `Set` and `Remove` work on the item. When Kiln can't tell two identical items apart, the value
waits instead of jumping to the wrong item: `InstanceData.Parked(key)` lists such records, and since 0.2.0-dev.27 the
mod can put one on an item with `InstanceData.Claim(parked, item)` or drop it with `InstanceData.Discard(parked)`.
Admins do the same with `/instances claim <record> <holder> <slot>` and `/instances discard <record>`.

**In players' games (new in 0.2.0-dev.27).** A value stays on the server unless its key says who may see it:
`new InstanceKeyOptions { Sync = InstanceSync.Holder }` sends it to the player who holds the item, `InstanceSync.Nearby`
also to players near the holder. The mod runs on both sides (`"side": "both"`), declares the same key in the game, and
reads it there with `InstanceData.Synced` or `InstanceDataSyncedEvent`. A value never goes to a player the key doesn't
name, and a player without Kiln notices nothing. In the game's detail view, a Kiln client can add a tooltip line
with `Ui.Tooltip.AddInstanceLines`. Use `InstanceData.Synced(item.ServerEntity)` for the exact copy and return
`UiTooltipLines.None` when `item.ServerEntity` is `EntityId.None`. A screen of your own, a HUD line or a notice works too. The
`ItemData` sample shows its notch count as a notice.

Rolled bonuses on one item are [affixes](/kiln/wiki/affixes), kept as item data of Kiln's own.

## Exact costs and receipts

Since 0.2.0-dev.32 (mod API 0.2.33). `ItemCosts` (Kiln.Items, server) takes **one cost from one slot you name**, exactly once,
and gives you a **receipt**. Taming's steps and a pet's revive pay through it; any server mod may.

```csharp
if (!Capabilities.Is("items.costs.exact")) return;
var twigs = Items.Lookup("Material_T1_Twigs")!.Id;
var slot = ItemCosts.Choose(EntityRef.Of(player), twigs, 3);                 // the first plain stack that can pay; null: none
if (slot is not { } selection) return;
CostReceipt receipt = await ItemCosts.Take(selection, 3, Guid.NewGuid());    // all or nothing, from that slot only
if (receipt.Committed) Log.Info($"took {receipt.Taken}");
else if (receipt.Uncertain) Log.Warn($"unknown whether paid: {receipt.Reason}");   // never submit it again as if nothing happened
else Log.Info($"refused: {receipt.Refusal}");                                // StaleSelection, NotAStack, ...
CostReceipt back = await ItemCosts.Refund(receipt, Guid.NewGuid());          // a committed take, once
```

- **Nothing is searched when the cost runs.** The selection is a snapshot of one slot; if the slot changed (another item, another
  count, gear), the cost is refused (`StaleSelection`) and nothing is taken. A player's game never names a slot id of its own: the
  server builds the selection from its own read.
- **One request id, one debit.** The same id with the same cost gives the same receipt; the same id with another cost is a
  conflict. A retry after a network hiccup sends the same id and can never pay twice.
- **Wear** takes durability off a gear item through the game's own durability debit (`ItemCosts.Wear`); it refuses to break the tool
  unless you allow it. **Refund** gives a committed take back to the same owner (or a wear's durability back to the same item), once.
- A receipt is **Committed**, **Refused** (nothing changed, with a reason) or **Uncertain** (a fault inside the game's change:
  whether it was paid is not known; it is never refunded).
- Not promised: atomicity with anything else. A pet record or your own data is another store and is saved on its own.
- A walkthrough (a blessing that costs three twigs, refunded if it fails) is `docs/kiln/modding/item-costs.md` in Kiln's repository, on [GitHub](https://github.com/frostdev-ops/kiln).

## With shroudlink and with players

The transfer implementation is ported from shroudlink's MIT API and calls the game's own transactions. Kiln's hooks can
chain with [shroudlink](/kiln/wiki/more-frameworks#shroudlink); rule disposal ends the rule, not the process-lifetime hook.

Server tests cover transactions; they do not cover joined-client interactions such as visible slot updates,
equipped-item behaviour, R-key transfers, station reports, renamed chests or the optional shroudlink client addon's slot locks.
