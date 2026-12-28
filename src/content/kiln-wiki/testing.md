---
title: "Testing"
description: "Tests that run inside the server with Kiln.Testing, and unit tests with no game under dotnet test with Kiln.TestKit."
status: "works"
updated: "2026-12-27"
---

Kiln.Testing runs tests in a running server, on the tick thread, so they can touch game state. It's Kiln's take on Forge's GameTest.

Add `Testing` to `KilnServices`, or use the `mod` template with `tests=true`:

```csharp
using Kiln;
using Kiln.Testing;
using Assert = Kiln.Testing.Assert;

public sealed class MyTests
{
    [KilnTest]
    public void Mod_is_loaded() => Assert.True(Mods.IsLoaded("my-mod"));

    [KilnTest(TimeoutSeconds = 10)]
    public async Task Happens_within_a_few_steps(TestContext t)
    {
        await t.Until(() => Mods.IsLoaded("my-mod"), TimeSpan.FromSeconds(5), "the mod to load");
        await t.Ticks(3);
    }

    [KilnTest(Skip = "needs a player")]
    public void Later() { }
}
```

- `TestContext`: `Ticks(n)`, `Until(condition, timeout)`, `Delay(time)`, `Log`.
- `Assert`: `True`, `False`, `Equal`, `NotEqual`, `Null`, `NotNull`, `Contains`, `InRange`, `Throws`, `ThrowsAsync`, `Fail`, `Skip`.
- Tests run one at a time. A test that blocks the thread can't be stopped, so always `await`.

## Running them

| How | When |
|---|---|
| `kiln test [id] [filter]` | on demand, with a report |
| `"tests": {"autoRun": true}` or `KilnTestsAutoRun` | at server start and after every hot reload |
| `echo "test my-mod" > kiln/control/t.cmd` | on demand, without `kiln` |
| VS Code's Testing view, the admin **Mods** page | on demand |

## Results

In `kiln.log`, and with each test's time, message and stack in `kiln/logs/tests/my-mod.json`:

```
[I] [mod:my-mod] PASS MyTests.Mod_is_loaded (0.4 ms)
[I] [mod:my-mod] SKIP MyTests.Later: needs a player
[I] [mod:my-mod] tests: my-mod: 2 passed, 0 failed, 1 skipped in 0.31 s
```

## Tests without a player

Spawn creatures far away, use chests and villagers in the world, read values before and after. List what only a player can confirm
(what the screen shows, real hits) and check those by hand.

## Guided checks in the game

Put this method in your mod class and add `using Kiln.Testing;` at the top of the file.
Your mod supplies `SpawnDummyInFrontOf`, `Hits` and `Despawn`.

```csharp
using Kiln.Testing;

[ClientCheck("blocks.frost-flash", "Frost flash on hit", Tags = [ClientCheckTags.Visual], Needs = ClientCheckNeeds.Hosted)]
public async Task Frost_flash(CheckContext c)
{
    var dummy = SpawnDummyInFrontOf(c.Player);
    c.OnEnd(() => Despawn(dummy));                                // runs however the check ends
    c.Instruct("Hit the dummy three times. Does a blue flash appear on each hit?");
    await c.Until(() => Hits(dummy) >= 3, TimeSpan.FromMinutes(2), "three hits");
    c.Expect(Hits(dummy) == 3, "three hits counted", $"counted {Hits(dummy)}");
    await c.Verdict();                                            // pass, fail (with one line) or skip
}
```

For what only a player can judge (a flash on a hit, a sound, a menu that opens), a guided check sets the scene, tells
the player what to look for, asserts what code can read and waits for the player's verdict. Call
`ClientChecks.Register(this)` in `OnLoad`. Every verdict goes into a ledger file, so a pass through the checks leaves a
record.

Since 0.2.0-dev.29 a failed `Expect` decides: a check whose assertion failed can no longer be recorded as passed.
Answering Pass records Fail, the check says "this check cannot pass: N assertion(s) failed: …", and the ledger keeps your
answer (`playerAnswer`), the count (`assertionFailureCount`) and the reason. A failure in the body or a clean-up after
the answer counts too. To show a value without requiring it, pass `true` as the condition. An older entry that says Pass
next to a failed assertion is counted as failed.

## Tests without the game

`Kiln.TestKit` runs your mod under `dotnet test`, with no game and no server: a `KilnHarness` loads the mod with Kiln's
own loader, steps it, runs console commands and joins fake players. Your `[KilnTest]` methods run there as xunit tests
too.

Run these commands from the folder containing the `MyMod` folder. The path after `--mod` is relative to the new test project.

```sh
dotnet new kiln-unit-test -n MyMod.Tests --mod ../MyMod/MyMod.csproj --feed "<feed>"
dotnet test MyMod.Tests
```

`<feed>` is the folder with Kiln's `.nupkg` files, `Kiln.TestKit` among them
([what you need](/kiln/wiki/first-mod#what-you-need)). Without `--feed` the new project's `nuget.config` holds a
placeholder and nothing can be restored until you put the folder there.

```csharp
using Kiln;
using Kiln.TestKit;
using Xunit;

public sealed class PlayerTests
{
    [Fact]
    public void The_mod_loads_and_sees_a_player()
    {
        using var kiln = new KilnHarness();
        var mod = kiln.Load<MyMod.MyModMod>();
        kiln.Step();
        Assert.True(mod.IsLoaded, mod.Error ?? kiln.DumpLogs());
        kiln.Players.Join("Test player");
        kiln.Step();
        kiln.Run(() =>
        {
            if (!Capabilities.Is("kiln.players")) throw new InvalidOperationException("Players unavailable");
            Assert.Equal(1, Players.Count);
        });
    }
}
```

Since 0.2.0-dev.27 the kit fakes spawning, chat, items, combat, time and a world of entities: your mod's own calls run,
and the test reads what the mod did (`kiln.Spawned`, `player.Chat`, `player.Say`, `player.Inventory`,
`kiln.Combat.Hit`, `kiln.Time`, `kiln.Entities`). The fakes answer as Kiln's services do, also with a refusal. Quests
and talent trees your mod defines run on fake players. What the kit doesn't model (weather, equip, moves between
inventories, the game's journal and skill tree) says it is offline instead of pretending. The fakes were checked against
the services' code, not against a running game, so keep the in-server tests above for what only the game can show.

New fakes in 0.2.0-dev.29:

- **Program wraps** (`kiln.Programs`). There is no game scheduler offline, so the test declares the game's programs
  your mod wraps: `kiln.Programs.Add("fuel_setup", new FakeProgramLists { Read = ["CurrentTransform"], Write = ["Fuel"] }, slice => ...)`,
  or `kiln.Programs.Add<Ecs.Programs.FuelSetup>()` for a typed view. Each step runs your stages over the fake world's
  entities (Before, Replace or the update, After, per-entity views, `WhenArchetype`, `ComponentWrittenEvent`), times
  each stage against the 1 ms budget and turns a stage off after ten overruns in a row, as the game side does. Not
  modelled: `Systems.Define`, client-world wraps, the game's worker threads and native faults.
- **Impact natives** (`kiln.ImpactNatives`). Your `[ImpactNative]` methods, `RegisterSync` natives and attachments run
  offline. Nothing runs a program, so the test declares the game programs it attaches to (`AddProgram`) and makes each
  call itself (`kiln.ImpactNatives.Call(new FakeImpactCall("frostmark.OnHit", FakeImpactArg.Entity(target), FakeImpactArg.Float(1f)))`).
  Programs, attributes and their formulas stay offline.
- **Component watches** (`KilnHarness.ComponentChanges`), **decisions**, **equipment sets**, and the **budgets** of
  world tables and material pools, by the services' own rules.

**Gate and client-side limits.** `KilnHarness.Gate` records writes and holds over test values at steps; it does not
simulate actions, transactions, raw memory, frames, reports, journals or removal reverts. `KilnHarness.Views` supplies
read-only entries you seed. These are not proof of the game's mapping or persistence.

The combat fake runs health and hurt-event flows, **not the game's damage formula**. Damage-calculation tests need a
fake native damage table. The UI kit's own tests exercise its layout/drawing contracts over fakes; TestKit does not
render a real game window. `ClientSkills.CanRequest` is false in the server harness; client skill request calls throw
unavailable there rather than simulating game input.

New in 0.2.0-dev.29.18: **Kiln tasks** run on the kit's two worker threads, `kiln.Tasks.Settle()` runs them to their end,
and `KilnHarnessOptions.Side` gives a joined or a hosting client's worlds ([Tasks](/kiln/wiki/tasks#testing)). Their
world reads and writes run on the fake world, with `kiln.Entities.BusyReads` and `BusyWrites` for the retry paths
([World reads and writes from tasks](/kiln/wiki/tasks-world#testing)).

New in 0.2.0-dev.29.19: `KilnHarness.LogFile` and `ReadLogFile()` read kiln.log while the harness writes it, which
`File.ReadAllText` can't do on Windows.

Since 0.2.0-dev.32 (mod API 0.2.33): `kiln.Pets` and `kiln.Taming` run Kiln's real pet roster and taming engine on the kit's
world, for tests of the rules your mod puts around them ([Pets](/kiln/wiki/pets), [Taming](/kiln/wiki/taming)). Join a player, place a
creature, give bait, call `Pets` and `Taming` through `kiln.Run`, and step until the request answers:

```csharp
using var kiln = new KilnHarness();
kiln.Step();
var who = kiln.Pets.Join(HarnessPets.Character(1), new WorldPosition(10, 0, 10));          // a PlayerRef in the kit's world
var t = kiln.Run(() =>
{
    if (!Capabilities.Is("pets.definitions") || !Capabilities.Is("pets.records"))
        throw new InvalidOperationException("Pet service unavailable");
    var wolf = new PetDefinition { Id = "my-mod:wolf", Creature = "game:enemy_wildbeast_wolf" };
    Assert.True(Pets.Define(wolf).Ok);
    return Pets.Grant(who, "my-mod:wolf", PetRequest.New());
});
kiln.StepUntil(() => t.IsCompleted, maxSteps: 50);
Assert.True(t.Result.Ok, t.Result.Reason);
kiln.Pets.Down(t.Result.Pet!.Id);                                                           // the test makes a pet go down
```

`kiln.Pets` also lists the live `Bodies`, `Of(character)` and the `HostilePairs`; `kiln.Taming` has `Place`, `Give`, `Count` and `Hurt` for
the target and the bait. The kit keeps no walking and no save receipts, its taming wears no tools and has no game taming of its own, and
exact costs (`ItemCosts`) have no fake yet: test those rules as plain functions and the flow on a test server. For registry edits,
`kiln.Registry.RunReauthored` runs your pass as a re-author does, off the world tick, and `Refused` names a call Kiln would refuse whole
([Registries](/kiln/wiki/registries#testing)).

New in 0.2.0-dev.33.23: `kiln.Combat.Revive` plays a friend's revive, `kiln.Combat.GiveUp` a respawn, and
`kiln.AmmoList` stands in for the game's ammunition lists. Since 0.2.0-dev.33.40 pets and taming find their owner again
when a fake player joins with that account.

Not faked: the Shroud Forge's actions (`Gems.Socket`, `Unsocket`, `Upgrade`, `Recycle`, new in 0.2.0-dev.29.11) and
production stations (`Stations`, new in 0.2.0-dev.29.14). Under the kit they answer unavailable, so test those in a server.

### OnBoot under dotnet test

Since 0.2.0-dev.28 `KilnHarness.BootPhase` runs a boot mod's [`OnBoot`](/kiln/wiki/onboot) as a start does: once, on
an instance of its own, with the same staging and the same checks.

```csharp
using var kiln = new KilnHarness();
kiln.BootPhase.SetRecord("item:Material_T1_Wood_Logs", """{"maxStackSize": 250}""");   // what boot.GameData reads
var run = kiln.BootPhase.Run(modFolder);
// run.Staged: what OnBoot staged; run.Definitions: what lowered; run.Reason and run.Issues: why it failed
kiln.LoadFolder(modFolder);    // then loads the mod with its boot content counted as committed
```

A key you didn't script reads as not found. The kit doesn't model the game's side of the boot phase: the boot
generation's items and nodes don't reach the kit's other fakes. The SDK's build runs `OnBoot` the same way and fails
with `KILN032` when it throws or a definition would not lower.

The kit also fakes [questions about the world](/kiln/wiki/world-edits#questions-about-the-world) (`kiln.Queries`): a
test says what a voxel ray or a path search answers, since there are no voxels offline.

Also since 0.2.0-dev.28: `kiln.Capabilities.Override(name, false)` switches off rows a Kiln service builds from others
(`queries.ground`) too, and rows built on a switched row follow it at once. A harness no longer sees capability rows
left over from an earlier test. When one of the kit's fakes throws while a harness is disposed, the harness still
cleans up and the next one can start; `Dispose` then throws that error.
