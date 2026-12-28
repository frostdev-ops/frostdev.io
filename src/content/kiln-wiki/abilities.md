---
title: "Abilities"
description: "Key-bound abilities, per-cast changes to the game's spells, explosions and buffs from code, food and potions used for a player, and animations."
status: "works"
updated: "2026-12-28"
---

Spells and attacks run on the server, so this works for players without Kiln. The exception: a key binding needs Kiln and
your mod on that player's game. Chat commands and server triggers need nothing.

## A new ability

```csharp
Abilities.Register(new AbilityDefinition
{
    Id = "firenova:fire-nova", DisplayName = "Fire Nova",
    DefaultKey = "G", ChatCommand = "nova",
    Cost = AbilityCost.OfMana(40), Cooldown = TimeSpan.FromSeconds(5),
    Targeting = AbilityTargeting.Self,
    OnCast = async cast =>
    {
        await cast.Impact("Explosion_Player_Spell_Fireball_1", cast.CasterPosition,
            new ImpactConfigs { ["Damage1"] = DamageSetup.FireOnly(10f) });
    },
});
```

<!-- shot: fire-nova | Fire Nova: a ring of explosions on G -->

Since mod API 0.2.71, `Texts` on an `AbilityDefinition` gives the name and description in other languages (see
[Texts in other languages](https://frostdev.io/kiln/api/modding/blocks.html#texts-in-other-languages)).

Register it in a `side: both` mod. Players remap keys in the Kiln menu. `/cast <id>` and `ChatCommand` work for everyone.
`Abilities.Cast(actor, id)` casts from code, for players, creatures or NPCs. Kiln checks the cooldown, cast lock, target and
cost, then runs `OnCast` on the server.

> An explosion you run yourself has no weapon behind it. Give it its own damage (`Damage1` above), or it hits for 0.

## Change the game's spells, per cast

```csharp
[Subscribe]
private void OnImpact(ImpactStartingEvent e)
{
    if (e.RootIsPlayer && IsNight()
        && e.TemplateName?.StartsWith("Explosion_Player_Spell_Fireball") == true)
        e.Scale("AttackMod", 2f);           // or e.Set(...), or e.Cancel()
}
```

`Abilities.HoldPrograms(...)` limits this to the effects you care about. For the same change every cast, use
[game data](/kiln/wiki/game-data).

## Run effects, buffs and animations

```csharp
await Abilities.RunImpact("Explosion_Player_Spell_Fireball_1", position,
    new ImpactOptions { Root = caster });
await Abilities.ApplyBuff(target, buffGuid, TimeSpan.FromSeconds(6), caster);
BuffRemoveResult off = await Abilities.RemoveBuff(target, buffGuid);   // or a buff id (GameBuffs.Ids)
IReadOnlyList<EntityBuff> buffs = Abilities.BuffsOf(target);           // id, slot, time left, level
Abilities.PlaySequence(player, emoteGuid, SequenceOptions.Queue);
int? mana = Abilities.Attributes.Get(player, AbilityResource.Mana);
```

`RemoveBuff` (new in 0.2.0-dev.27) takes a buff off a player, creature or NPC through the game's own removal. The result
is the game's answer: `Ok` is false, with a reason, when the entity didn't have the buff; `BuffRemovedEvent` follows a
removal. `BuffsOf` lists the buffs on any entity. The game keeps buffs on the server, so a joined client gets an empty
list.

`PlaySequence` plays the game's actions (a swing, an emote) on a player, NPC or creature. A cast played this way shows its
animation but doesn't fire the spell. `Abilities.HarvestSequenceOf(item)` (0.2.0-dev.33.2) gives the swing a tool plays
when it harvests, or null for an item with none.

`Abilities.RenewBuff(target, buffId, duration, source)` (0.2.0-dev.31.34) sets a buff's time left to `duration` from now with
no gap: it stays on, and so do its effects. **`Abilities.ApplyBuffWithItem(target, buffGuid, itemId, duration, source)`**
(0.2.0-dev.32.23, mod API 0.2.47) applies a buff with a catalog item's own stats and default duration (a zero or missing
duration uses the item's, a positive one replaces it). It neither uses nor consumes an inventory item, and `Ok` means the
request went out, not that the buff stuck: the game still checks faction, slots and type. Server, tick thread; capability
`abilities.buff_item`.

### Animations of your own

A mod can give a player a pose or a sequence state with its own clip. Declare it in `assets/player-states.json`, or in
`OnBoot`, then ask for the pose while you need it. The server and every player need the mod (`"boot": true`,
`"side": "both"`, `"clients": "mod"`).

```csharp
public override void OnBoot(BootContext boot)
{
    var state = PlayerAnimStates.DefinePose(boot, "saddle", "mounted-loop");   // a clip of your cook
    if (state.Status == PlayerAnimStateStatus.Refused) throw new InvalidOperationException(state.Reason);
}

// later, on the server tick
private AnimationRequest Mount(EntityId player) =>
    PlayerAnimStates.RequestPose(player, "saddle", priority: 10);
// Keep the result. When the ride ends, call ActorAnimations.Release for its lease, if any.
```

How to make the clips, weapon swings of your own, and states for villagers and creatures:
[Animations](https://frostdev.io/kiln/api/modding/animations.html#player-states-states-of-your-own-in-the-players-graph).
For a clip over some of the player's bones only, or bones of your own, see
[Character bones](https://frostdev.io/kiln/api/modding/character-bones.html).

### Room for effects, and saved effects

Since 0.2.0-dev.33.38 (mod API 0.2.81) a player can have 128 effects at the same time instead of 16. Gear, food, potions,
scrolls and mods share this room. The room for debuffs stays at 16. Where Kiln can't enlarge it, the game's own limit
stays, and a server owner keeps the game's limit with `"expandedRoom": false` in `kiln/config/content.json`.

```csharp
if (!Capabilities.Is("gamedata.buff_slot_budget")) return;
BuffSlotBudgetResult room = Content.Buffs.GetSlotBudget(player);
if (room.Ok) Log.Info($"{room.Used} of {room.Capacity} effects in use");
```

The game saves only its own list of effect types with a character. Since 0.2.0-dev.33.39 an effect or cooldown that your
mod's definition marks `isSaved: true` should stay on the character, with its remaining time; the game's own limits for a
saved character still count (16 good effects, 16 bad ones and 4 meals). Other effects of your mod are gone after a player
leaves, so give them again when the player joins.

Since 0.2.0-dev.33.42, when Kiln can't accept one of your perk or buff definitions, for example after a game update, a
stand-in should keep its id, so saved entries stay. `kiln.log` names each one with the reason, and the repaired
definition takes its place again. A buff you remove from your mod on purpose is still taken off characters when they
join. Not seen in a real game yet.

### Buff immunity, cleanses and buff events

New in 0.2.0-dev.32.37 (mod API 0.2.56). Make a player immune to a debuff in one line, cleanse every debuff, and hear
about any buff that starts or ends:

```csharp
BuffImmunity? noFatigue;   // a field, so you can end it later

// in OnLoad: nobody gets Shroud Fatigue while your mod runs
noFatigue = Abilities.GrantImmunityForAll(GameBuffs.Ids.Shroud_Fatigue_51098401);

Abilities.GrantImmunity(player.Entity, GameBuffs.Ids.Hemotoxin_5ac4f364);   // this player never gets Hemotoxin
await Abilities.RemoveBuffs(player.Entity, BuffSlots.Debuff);              // take off every debuff

Events.On<BuffGainedEvent>(e => Log.Info($"{e.Target} got {e.Buff.DisplayName}"));
Events.On<BuffEndedEvent>(e => Log.Info($"{e.Buff.DisplayName} ended: {e.Reason}"));   // Expired, Removed, TargetGone
```

- **Immunity** stops the game from applying the buff at all when an enemy, a debuff or a spell gives it: no icon, no
  effect. If the buff arrives another way (a food or potion, a buff's timed follow-up, the ground, the weather, hunger)
  or the player already had it, Kiln takes it off through the game's own removal a step later, so its icon can flash.
  Creatures and NPCs are only refused it as it is applied, unless you watch them (below).
- **How long it lasts.** Both calls return a `BuffImmunity`; `Dispose()` ends it. Unloading your mod ends it too. One
  player's immunity also ends when that player leaves or the world stops; one for everyone lasts across world changes.
  For the whole session keep the handle in a field as above. Don't write `using var` in `OnLoad`: that ends the immunity
  as soon as `OnLoad` returns. Two mods can make the same player immune to the same buff: it stays off until both let go.
- The game has **two** buffs called Shroud Fatigue: grant `Shroud_Fatigue_513d7d7d` as well to block both.
- **Buff events** cover every source: enemies, food, potions, the game, other mods. Players are watched for you; call
  `Abilities.WatchBuffs(creature)` to watch a creature or NPC too. Buffs a player already has when they join are not
  "gained", and a refreshed buff is not gained again. They fire on the server (a dedicated server, or the world you
  host), never on a joined client.
- **`BuffId`** is one name for a buff: a `GameBuffs.Ids` number, the buff's GUID or text such as `"game:buff_5ac4f364"`
  (`BuffId.Parse`). Every buff method that takes a number takes a `BuffId`, and `BuffId.DisplayName` is the buff's name.
  In a `switch` over `GameBuffs.Ids` cases, switch on `buff.Value`.
- To **change** a debuff instead of blocking it, use the [buffs registry](/kiln/wiki/new-registries) (fields in the
  [buffs reference](/kiln/api/modding/registries/buffs.html)): its length, what a second application does, and its
  amount. Shroud Fatigue's amount is the 240 seconds it takes off your Shroud time; Hemotoxin has no amount (it stops
  health regeneration for up to 99 hours, until cured).

Server, tick thread; capabilities `abilities.buffs` and `abilities.buff_list`. Reference:
[`Abilities`](/kiln/api/api/Kiln.Abilities.html), [`BuffImmunity`](/kiln/api/api/Kiln.BuffImmunity.html),
[`BuffGainedEvent`](/kiln/api/api/Kiln.BuffGainedEvent.html), [`BuffEndedEvent`](/kiln/api/api/Kiln.BuffEndedEvent.html).

If Shroud Fatigue arrives through a source that bypasses immunity, Kiln removes it a step later.

### Harvesting

A creature, or nobody, can strike too: `Harvesting.HitWith(entity, hit)` (mod API 0.2.77), and with `HarvestDrops.None`
the plant falls without giving wood or stone. It was tried on a test server and has not been seen in a player's game yet.

`Harvesting.Hit(entity, player)` (0.2.0-dev.32.17, mod API 0.2.45, capability `abilities.harvest`) gives one plant, bush, tree,
rock or ore vein a harvesting hit credited to a player, so the game makes its own drops: the node's yield, the player's skill
bonuses and regrowth, into the backpack or onto the ground as the game decides. Kiln adds no loot. Pass a wild node or a
planted crop (Kiln hits its current growth stage). `Harvesting.TargetOf(entity)` says what a hit would land on without
hitting. Server only, **tick thread** (both throw off it). A `HarvestResult` has a `Status` (`Ok` means the hit was queued,
not that drops appeared; `NotHarvestable`, `NotLoaded`, `WrongSide`, `Unavailable`, `NotAPlayer`) and the target's
never-null `DisplayName`. It adds no ownership check beyond the game's own: your mod chooses which nodes to harvest, and
you should check how protected bases handle the hit.

## Restore remaining Shroud time

Use `Attributes.Ids(GameAttribute.ShroudTime)` to check support after the first server world starts. It returns
null on older runtimes or if the pair could not be verified. `Attributes.Available` still probes Stamina.
`Attributes.Get` reads **whole seconds** from the collector's live timer. Its `Max` already includes the Flame
base, equipment, buffs and reductions such as Shroud Fatigue. Subtracting the reduction again would undercount it.
A bonus to `Stat.ShroudTime` changes the maximum. Use `TryAdd` to change the remaining time.

Run both calls together on the server in Pre or Post. For a pickup, use **Post** so this step's drain and
expiry checks have already run. The mod checks the live session, health, fog and other eligibility rules.
Reserve each pickup before writing because a change listener can run before `TryAdd` returns.

```csharp
// One instance per pickup. Call only for an eligible collector in the same server Post callback.
bool open = true;
int CollectSeconds(EntityId collector)
{
    const GameAttribute timer = GameAttribute.ShroudTime;
    if (!open || Attributes.Get(collector, timer) is not { Current: > 0, Max: int cap } before ||
        before.Current >= cap) return 0;

    open = false;
    if (Attributes.TryAdd(collector, timer, 10, out var after) && after.Current > before.Current)
        return after.Current - before.Current; // retire the pickup once
    open = true;
    return 0;
}
```

`TryAdd` returns the final reading synchronously. Adding 10 to 45/300 returns 55/300. At 296/300 it returns
300/300, a gain of four. At 300/300 or 310/300 the call succeeds with the original reading and no write.
A positive add cannot lower Shroud time after gear removal. The original five pairs still clamp down when
over their maximum, so check `Current >= Max` before awarding those resources too.

For Shroud time, `false` means no write. If the game call or readback leaves the result uncertain, `TryAdd`
and `TrySet` throw `InvalidOperationException`. Keep the claim closed, log the exception and avoid automatic
retries. Off-thread calls also throw. There is no queued effect or change to drain, immunity or the maximum.
The game copies vitals to the HUD on its own schedule. A player snapshot can lag the live timer.

### Optional session and hazard checks

The regular pair applies the mod's requested change without deciding who may receive it. For a pickup that
must verify a live connection and hazards together with the write, use the checked helper.
On the **server** in `Context.Tick.Post`, check `Attributes.ShroudTimeRestoreAvailable` (capability
`combat.shroud_restore`). Keep the `PlayerInputSession` from `PlayerStates.InputSessionOf(player)` when
selecting the collector. A reconnect can reuse the player id. Never save a token across processes.

```csharp
// One instance per pickup. The mod checks range, visibility and cooldown first.
bool open = true;
bool Collect(PlayerInputSession collector)
{
    if (!open || !Attributes.ShroudTimeRestoreAvailable) return false;
    open = false; // reserve before calling, including during a change event
    ShroudTimeGain gain = Attributes.RestoreShroudTime(collector, seconds: 10);
    if (gain.AppliedSeconds > 0) return true; // retire this pickup once
    open = gain.Outcome != ShroudTimeOutcome.Indeterminate;
    return false;
}
```

The default `ShroudTimeAreas.Dangerous` accepts ordinary dangerous Shroud only. Pass `Outside` to allow
clear or temporarily clear air, or combine the flags. Death fog, unknown or inconsistent readings,
underwater, death, spawning, expired timers and stale connections always prevent a grant. The mod owns the
claim, including retirement after success. On `Indeterminate`, set the pickup aside and log the attempt.
A write may have happened. Never award it again automatically.

The call runs synchronously after world jobs and this step's drain and expiry checks. It checks the live
session, sensor, actor, health and timer, gives at most the missing whole seconds through the game's
attribute code and reads back before returning. `Before`, `After` and `Maximum` describe that call.
Readings default to zero if unavailable. Only `AppliedSeconds` counts as confirmed. A request for 10 at
296/300 grants 4. Full and over-cap timers stay untouched, even after removing gear. Nothing is queued,
held or replayed. The next step drains normally. The game copies vitals to the HUD on its own schedule.
A snapshot, a buff to the maximum and a change notification cannot confirm a pickup.

A confirmed change through either managed path posts `CombatChangedEvent` with `What` equal to
`Attribute.ShroudTime`. The Gate records owned changes as actions on `creatureState.attributes.shroudTime`.
That field is read-only in the Gate. Unloading the mod leaves the countdown alone.

## Critical-hit attributes

Since 0.2.0-dev.32.2, `Abilities.Crit(entity)` reads a `CritStats` snapshot of resolved gear, talents and buffs. It is
tick-thread only and returns null if any required attribute cannot be read. `ChanceFor` and `FactorFor` calculate
from that snapshot; the raw critical factor is not a multiplier of the final hit. For a hit's damage parts and a
writable final amount, see [Damage on every landed tick](/kiln/wiki/events#damage-on-every-landed-tick).

## Use an item for a player

> **New in 0.2.0-dev.30.3 (mod API 0.2.13).**

```csharp
// move one mushroom from a chest into the player's backpack, then eat it
var moved = await Items.Move(chest, chestSlot, player, count: 1);
if (moved.Succeeded && moved.Changes.Count > 0)
{
    ItemUseResult r = Abilities.UseItem(player, moved.Changes[0].To);
    if (r != ItemUseResult.Started) Log.Info($"not eaten: {r}");
}
```

`Abilities.UseItem(player, slot)` makes a player eat, drink or use a potion from one of their own slots, the way the game
does for a hotbar use (GitHub #110, thanks Fuzen777). The item's own animation plays, one item leaves that slot when the
game takes it (a fraction of a second later, not at the call), and the buff gets the item's own values and time.
Everything a hand use does still applies: a `PlayerConsumeEvent` handler or a block's `CanEat` can refuse it, and
`PlayerConsumedEvent` says when the item went.

Use it rather than `ApplyBuff` for food: 148 foods and drinks share 16 buff types, and the numbers (+40 max health for
20 minutes) belong to the item. `PlaySequence` refuses food and potion animations, because it has no item to give the game.

| `ItemUseResult` | When |
|---|---|
| `Started` | the use started; the item goes when the game takes it |
| `NotConsumable` | not food, a drink or a potion (weapons, tools, materials) |
| `NotOwnSlot` | not a slot of the player's own backpack, hotbar or equipment |
| `EmptySlot` | the slot is empty |
| `SlotChanged` | the slot held another item by the time Kiln checked it again |
| `NotAPlayer` | not a player character |
| `Dead` | the player is dead |
| `NotReady` | joining, loading the terrain or respawning |
| `Busy` | another action plays (an attack, another use, an emote, a dodge), a second use in the same step, or the player sleeps, sits, climbs, glides, fishes or plays an instrument |
| `ServerOnly` | a joined client: there is no server world here |

- Server, tick thread, between steps: a tick handler, an event handler, a scheduled task. In a native handler it throws
  `InvalidOperationException`; use `Scheduler.Post`.
- There is no cooldown answer: the game has no cooldowns for players, and what looks like one is the use's own animation,
  so a second use while it plays is `Busy`. Whether a fifth food fits is the game's decision after the use starts, as
  for a hand use.
- Lab-tested: a mushroom eaten with the count going down, `Busy` for a second use, the food buff, a health potion,
  `EmptySlot`, `NotConsumable` for a sword and `NotOwnSlot`.

## The arrow or spell in hand

Since 0.2.0-dev.33.23 a mod can read the list the game shows for the item in hand (arrows for a bow, spells for a staff,
bait for a rod), pick from it, and refuse a player's pick on the server. Reading and picking run on the player's own game.
The list and selection by item have been checked in tests only.

```csharp
if (GameInput.Ammo.Known && GameInput.Ammo.Contains(fireball))
{
    var r = await GameInput.Play().SelectAmmoItem(fireball);
    if (!r.Ok) Log.Info($"not picked: {r.Reason}");
}

// server: before the game equips what the player chose
Events.On<PlayerSelectingAmmoEvent>(e =>
{
    if (e.Item == cursedArrow && e.CanCancel) e.Cancel();   // the old one stays
});
```

`GameInput.Play()` plays inputs from code and has not been confirmed in a real game yet. The
[game input guide](https://frostdev.io/kiln/api/modding/game-input.html) has the rest.

## Spell combat preview

Since 0.2.0-dev.32.1 `CombatPreview.PreviewSpell` says what a cast of a spell with an **owned staff** would deal, with that
staff swapped into one snapshot of the caster's gear, talents and effects. It casts nothing, equips nothing, pays nothing and
spawns nothing (kiln#166, thanks Enhok). Server only, on the tick thread. Kiln gives a number only for what it has mapped
from the game's own code; every other value is a **gap** with its reason (`PreviewValue.Gap`, `Why`), never an estimate. A
context revision keeps a stale preview from being shown as current.

```csharp
#pragma warning disable KILNX034
var ctx = CombatPreview.Context(player)!;       // revision of the worn gear, held item, talents and effects
var p = CombatPreview.PreviewSpell(player, staffRef, fireball, 0, SpellTargetProfile.Neutral, ctx.Revision);
if (p.Status == SpellPreviewStatus.StaleContext) ctx = CombatPreview.Context(player)!;   // look again with the new one
else if (p.Ok)
{
    label.Text = p.HitMax.Value == p.Hit.Value ? $"{p.Hit.Value:0}" : $"{p.Hit.Value:0}-{p.HitMax.Value:0}";
    foreach (var e in p.Applied)                  // a burn, a slow: listed apart from the hit
        lines.Add($"{e.DisplayName}: {(e.Duration.Known ? $"{e.Duration.Value:0.#} s" : e.Duration.Why)}");
}
```

A refusal is a result: `StaleContext`, `StaleStaff`, `NotOwned`, `NotAStaff`, `NotASpell` or `NotAPlayer`.

**New in 0.2.0-dev.32.25: the whole cast, on a neutral target** (experimental: `KILNX034`, opt in with
`<NoWarn>$(NoWarn);KILNX034</NoWarn>`). The preview numbers have no direct comparison with live hits.
The older members keep their names (`HitDamage`, `BaseHitDamage`, `CritProbability`, `CritFactor`,
`CritDamage`, `ExpectedDamagePerCycle`, `CastInterval`) and now carry numbers where they were gaps:

| Member | What |
|---|---|
| `Hit`, `HitMax` | one hit on the neutral target in damage points, without a critical hit. A hit with a random factor (a bolt's spread) gives its exact range: `Hit` at the lowest factor, `HitMax` at the highest; otherwise they are equal |
| `CritDamage`, `CritDamageMax` | the same hit when it is critical |
| `CritProbability`, `CritFactor` | the chance of a critical hit (0 to 1) and its factor |
| `HitsPerCast` | direct hits one cast lands on one target: 1 for a projectile, or the explosion it ends in |
| `ExpectedDamagePerCycle` | `HitsPerCast` times the hit averaged with the critical hit, when every part is known and nothing reacts to the hit |
| `ChargeTime`, `FireTime` | how long the cast charges and fires, in seconds, with the caster's own charge and fire speed |
| `DamagePerSecond` | a gap for now: it needs the cast interval |
| `Applied` | a `SpellAppliedEffect` per effect the hit puts on: `Kind` (`Periodic` damage, `Debuff`, or a `Buff` on the caster), `Duration`, for periodic damage `TickInterval` and `DamagePerTick` (gaps for now), and a never-null `DisplayName` |

- **The neutral target** is dry, has no armour, no susceptibility, no creature kind or faction and no combat flags, so none
  of the game's target-side steps apply. A real target can take more or less.
- **The caster's own attributes are used**, with the previewed staff swapped in: what the held weapon's program, perks and
  gem added is taken off and what the previewed staff would add is put on. A preview of the held staff changes nothing.
- **Gaps say why**: a zone that can hit the same target again, a spell with several damage sites or several spawns, a
  channelled spell, a summon; the average of a random factor; a computed hit input; the cast interval; the ticks of periodic
  damage; an effect, perk or gem Kiln cannot evaluate exactly, named in the reason. A leech or proc that damages on its own
  leaves the hit exact and makes the per-cycle number a gap.
- **The context revision** now also covers the raw values of the attributes the preview reads, so a potion running out is a
  new revision and the old preview is `StaleContext`.
- **Numbers that moved:** `CritStats.ChanceFor` now adds the soaked adder right after the base chance, in the game's order,
  and `HitDamage` and `BaseHitDamage` follow the game's float32 steps, so either can differ from 32.24 by one rounding step.
- To read the parts of an actual hit, use [`Combat.OnDamageCalculated`](/kiln/wiki/damage); it is not a preview.

Both checks the preview relies on (`combat.preview_hit`, `combat.preview_cast`) are on for every supported game build; where
one is off, the numbers it covers are gaps that name the capability.

Since **0.2.0-dev.32.30** (GitHub #209, `KILNX034`):

- **`CombatPreview.PreviewSpellInstance(actor, staff, spell, target, expectedContextRevision)`** accepts an
  `ItemInstanceRef` for an owned equipped, backpack or mod-storage spell using that copy's exact `Level` and
  `PerksUnlocked` (refusing with `SpellPreviewStatus.StaleSpell` if it moved or changed). `PreviewSpell` also resolves
  owned unequipped spell perks automatically when copies agree.
- **Proven bounds on gaps**: `PreviewValue` adds `Min`, `Max` and `HasBounds`. Bounded multi-hit zones populate
  `HitsPerCast.Min` and `HitsPerCast.Max`; non-channelled spells populate `CastInterval.Min` (`ChargeTime + FireTime`) and
  `DamagePerSecond.Max`.
- Supports held sheathed staves and bows, and ignores zero-damage trigger sites (such as
  `Base_Player_ApplyStaminaDamage_IntScaling`) when a real health-damage site is present.

## Where a player looks

```csharp
if (PlayerStates.AimOf(player) is { } aim)
    await Abilities.RunImpact("Explosion_Player_Spell_Fireball_1", aim.At(20), new ImpactOptions { Root = player });
```

`PlayerStates.AimOf(player)` (new in 0.2.0-dev.27) says where a player's camera is and where it looks: `Origin`,
`Direction`, and `At(metres)` for a point along that line. The server reads it from what the player's game sends. The
camera sits behind the character, so a ray for "what is the player looking at" starts at the camera.

## Watch and adjust hits

`ImpactDamageEvent`, `ImpactBuffEvent` and `ImpactSpawnEvent` report what spells did. `Abilities.OnDamage` can change one hit.
To hear only the hits about one creature, filter the event by entity ([Events](/kiln/wiki/events#only-the-events-about-one-entity)).

Since **0.2.0-dev.32.30** (mod API **0.2.51**, server only, `[AnyThread]`), resolve the attributed player and cause of
any hit:

- `Abilities.OwnerPlayerOf(entity)` and `Abilities.EnableOwnerResolution()`: resolves transitive summon/totem owners
  across captured spawn chains, snapshotted transient impacts/buffs and live ECS links (`EntityId.None` on joined
  clients). Capture has zero overhead until activated lazily by the first `CauseOf` or `OwnerPlayerOf` call, or
  eagerly via `Abilities.EnableOwnerResolution()`, which also wires `Kiln.Combat`'s owner resolver so
  `EntityDamagedEvent.OwnerPlayer` and `EntityHurtEvent.OwnerPlayer` include snapshotted non-player attribution (before
  activation, `OwnerPlayer` falls back to `Spawn.OwnerPlayerOf` and read-only gem attribution). See also
  [`Spawn.OwnerPlayerOf`](/kiln/wiki/spawning#summon-and-spawned-entity-ownership).
- `Abilities.CauseOf(...)` accepts `EntityDamagedEvent`, `EntityHurtEvent`, `in DamageCalculation`, or
  `(EntityId attacker, EntityId source, uint impactId, uint programId = 0)` and returns a `HitCause` record (`OwnerPlayer`,
  `Kind` as `HitCauseKind` (`Unknown = 0`, `Direct = 1`, `Summon = 2`, `DoT = 3`, `Proc = 4`, `Skill = 5`, `Gem = 6`,
  `Mod = 7`), `Item`, `SkillId`, `ProgramId`, `TemplateName`, never-null `DisplayName`, `OriginEntity`). Generic wrapper
  impacts (`Generic_Empty`, `Base_Impact_Equipment`) are skipped so different totems (such as Fire Totem vs Ice Totem)
  stay distinct even when they share a `ProgramId`. Joined clients get `EntityId.None` and `HitCauseKind.Unknown`.

## Gems

Gems are part of Kiln.Abilities too (since 0.2.0-dev.29.11): `Gems` reads the gems a player wears, registers new ones
whose effect can be your C# (`GemTrigger.OnHit`, `OnKill`, ...), and runs the Shroud Forge's actions from code. See
[Gems](/kiln/wiki/gems).

## New gameplay logic

When values aren't enough, write an [Impact program](/kiln/wiki/impact).

**Registering the same program again** (0.2.0-dev.30.3, GitHub #108, thanks Fuzen777). `Abilities.Programs.Register` with
the same bytes now succeeds, and in a new world it puts the program back, so a mod can register at every world start.
Kiln also puts every program it inserted back into each new world of the game session by itself, and `ApplyBuff` and
`RemoveBuff` look their program up at every call. Other bytes under a GUID a world already holds are still refused.
