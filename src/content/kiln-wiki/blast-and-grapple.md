---
title: "Blast and grapple: explosions and the Grounding Hook"
nav: "Blast and grapple"
description: "Choose whether guarding can block one explosion, which actors the Grounding Hook may pull, and give the hook a point of your own to pull towards."
status: "works"
updated: "2026-12-27"
---

> **New in 0.2.0-dev.33.3 (mod API 0.2.61).** Both passed Kiln's tests, and the hook's selector was checked on both
> game builds' code.

Two of the game's own decisions now take a say from mods:

- **Can guarding block this explosion?** `ExplosionSpec.Blockable` chooses it for one blast.
- **Which actors can this player's Grounding Hook pull?** `GrappleTargets.Subscribe` lets a mod accept or refuse each
  actor the hook could take.

Leave either one alone and the game behaves as before. The full guide, with TestKit examples for both, is
[Blast and grapple decisions](/kiln/api/modding/blast-and-grapple.html) in the API reference. Since 0.2.0-dev.33.37 a
mod can also [give the hook a point of its own](#pull-a-player-to-a-point-of-your-own).

## Can guarding block my explosion?

`ExplosionSpec.Blockable` chooses it for one blast. Left unset, each path keeps its own behaviour: Kiln's exact blast
can be blocked (a guarding target loses stamina, not health), the game's own explosion cannot.

```csharp
using Kiln;

public sealed class Volcano : Mod
{
    // from your own code on the tick thread (an event handler, a command)
    public async Task Erupt(WorldPosition at, EntityId caster)
    {
        if (!Abilities.Available) return;
        var r = await Explosions.Explode(at, new ExplosionSpec
        {
            Radius = 4f, ExactRadius = true, Owner = caster,
            Damage = new DamageSetup { Explosion = 120, Fire = 60 },
            Blockable = false,  // a shield does not stop lava
        });
        if (r.Refusal == TerrainRefusal.Unsupported)
            Log.Warn($"volcano: {r.Reason}");  // nothing happened: this game cannot take the choice; try without it
    }
}
```

| | unset | `false` | `true` |
|---|---|---|---|
| `ExactRadius = true` | blockable | unblockable | blockable |
| the game's explosion (default) | unblockable | unblockable | blockable |

- **Nothing else changes.** Radius, template, friends, owner, damage and crater are the same with or without it.
- **Check ahead** with `Capabilities.Get(Explosions.GuardExactCapability)` or `Explosions.GuardCarrierCapability`.
  They are pending until a server world is up, and unavailable on a joined client.
- **No fallback.** Where a path can't take the choice, `Explode` returns `TerrainRefusal.Unsupported` before anything
  happens. It never falls back to another path or radius.
- **Nothing to clean up.** The choice belongs to that one blast.

## Which actors can my Grounding Hook pull?

`GrappleTargets.Subscribe` gives your mod a say in the game's own check: may this player's hook take this pull target?
Answer `Accept` or `Reject` to change that check, or `Original` to leave the previous answer in place. The game still
handles range, line of sight, the prompt and the pull.

```csharp
using Kiln;

public sealed class HookRules : Mod
{
    private IDisposable? _rule;

    public override void OnLoad()
    {
        if (!GrappleTargets.Available) return;  // this game build's check is not linked: the game decides alone
        // "1": bump it whenever the answer for the same candidate could change (a new rule, a changed config)
        _rule = GrappleTargets.Subscribe("flight-rule", "1", GrappleFacts.FlyingEnemy, c =>
            c.FlyingEnemy == false ? GrappleDecision.Accept   // anything that is not a flying enemy, skill or not
            : GrappleDecision.Reject);                    // never a flying enemy
    }

    public override void OnUnload() => _rule?.Dispose();  // optional: unloading ends it anyway
}
```

- **Both sides need your mod.** The server asks your rule for a player only when that player's game runs the same mod
  with the same `id`, `revision` and facts. A joined client predicts with it after the server acknowledges a match. A
  player without your mod keeps the game's answer for this rule. A host's own player is always asked.
- **Keep the callback tiny.** It runs on the game's worker threads, maybe several at once: read only the candidate
  (no world reads, no waiting). An exception keeps the game's answer and is logged once.
- **Several mods** run in the server's order on both sides. The last explicit `Accept` or `Reject` wins.
- **`FlyingEnemy`** tells you whether the game found both enemy and flying behaviour. It can't tell you whether the
  actor touches the ground, or is tame, wild or hostile to this player.

Check where your rule stands, for a status line or a log:

```csharp
var r = GrappleTargets.Readiness("flight-rule");
Log.Info(r.Ready ? "hook rule active" : $"hook rule waiting: {r.Reason}");
```

## Pull a player to a point of your own

Since 0.2.0-dev.33.37 (server, tick thread) `GrappleAnchors` gives the player's own hook a point to pull towards, also
one that moves with a flying creature. `GrappleLines.All` says on every screen who is on a line. On a dedicated server a
test player was pulled and got into a seat; nobody has seen it on a player's screen yet.

```csharp
// creature: EntityRef; seat: the RideSeat of that creature's saddle
GrappleAnchor anchor = GrappleAnchors.Attach(creature, change =>
{
    if (change.Kind == GrappleChangeKind.Arrived) _ = RideSeats.Board(seat, change.Player);
}, new GrappleAnchorOptions { Slot = seat.Slot, Offset = seat.Offset.Position, Lifetime = TimeSpan.FromSeconds(8) });
```

`anchor.Dispose()` closes the point early. For a free point use `GrappleAnchors.Add(position, changed)` and `Move`. Set
`GameRope = false` in the options to draw your own rope from `GrappleLines`.
