---
title: "Extend Kiln: add what it lacks, and share it with other mods"
nav: "Extend Kiln"
description: "Your mod needs something Kiln doesn't offer? Check what exists, find the game function, hook it safely and share it, so other mods can use it too. One real example from start to finish."
status: "works"
updated: "2026-12-18"
---

Sometimes your mod needs something from the game that Kiln doesn't offer yet. You don't have to wait for a
Kiln update. You can add it yourself, in a way that works alongside other mods and lets them use it too:

1. Check that Kiln and other mods really don't have it.
2. Find the game function and describe it.
3. Hook it once, in one mod.
4. Share a small contract, so other mods never need their own hook.

This page follows one small, real example through every step. Swap in your own function as you go.

Our question: how many times did Enshrouded run its clock update during the last server step? Reading the
time twice won't tell you. A paused clock can show the same time even when the update ran.

We'll build two [C# mods](/kiln/wiki/code-mods). **Daypulse** listens to the game's
`DaytimeUpdate` function. At the end of a step with calls, it shares the step number and
a count. **PulseReader** logs the first pair it hears. Neither mod sets the time.

The useful part for another author is the **contract**. That's a small file with the name,
types and allowed operations. If a game update moves the function, only Daypulse needs a new
mapping. PulseReader keeps using the same contract.

> **Tested on a dedicated server.** Kiln `0.2.0-dev.33.16`, mod API `0.2.66`, Enshrouded
> Steam build `27410843` (game revision `1326332`). Both mods run on the server. Guests
> have nothing to install.

## Check what Kiln already offers

1. **Do you need the time?** Use `Kiln.Time.TryGetState`. For sunrise or sunset,
   subscribe to `DayStartedEvent` or `NightStartedEvent`. See [Events](/kiln/wiki/events).
   Those events don't count calls.
2. **Are you changing data?** Check the [registries](/kiln/wiki/registries) first.
   Changing a recipe, for example, takes a data edit. You can leave the game's code alone.
3. **Do you need a particular call?** Check the
   [gameFunctions list](/kiln/api/modding/registries/gameFunctions.html). Try
   `GameFunctions.All()` with the mods you use loaded. Look at the side, state and modes.
   `Registries.GameFunctions.Find(id)` gives a read-only status view. If another mod
   already offers what you need, ask for its contract and [start with the reader](#build-the-reader).

Kiln lists `time.getGameTime` and `time.setTimeOfDay`. Reading or setting the clock is a
different operation from updating it each step. Kiln knows how to **find** `time/DaytimeUpdate`.
On the tested server, `GameFunctions.FindBySymbol("time/DaytimeUpdate")` returned no entry.
That's the gap we'll fill.

## Choose what to share

The mod that connects to the game is the **provider**. Give other mods the smallest useful
answer. Our member is `daypulse:api.batch`. Its input is a server step (`ulong`) and its
reply is a count (`uint`). Its only mode is `observe`. Readers can't start an update, change
the count or cancel anything.

Pick one way to connect a member in `OnLoad`.

| Where the answer comes from | How to connect it |
| --- | --- |
| A checked game function with the same arguments and result | Load the mapping. Use `LibraryGameAdapter.Attach(Context.Libraries, key, descriptor)`. It accepts one to seven simple values passed by value and one simple return value. Check `Ok` and `Reason`, then watch `Adapter.HookState` and `Adapter.HookReason` if pending. |
| A game callback that needs translation | Use `LibraryGameAdapter.Create(Context.Libraries, key)`. Collect what you need and call `DispatchFromGame` on the declared world thread. This is Daypulse. |
| Your own C# action | Keep the source from `Context.Libraries.Define(key, original)`. Run `source.Dispatch(Context.Libraries.World, request)` on the world tick. Calling `original` yourself bypasses subscribers. |

`DaytimeUpdate` takes a pointer, an address in the running game, and returns no value.
`Attach` can't pass that shape to another mod. We'll keep the pointer inside the game and
share two numbers. For a simple notification with no request and reply, consider a
[notice](/kiln/wiki/community-libraries#which-api-do-i-need) instead.

## Find the real function

Open the [Kiln sources](https://github.com/frostdev-ops/kiln) at `v0.2.0-dev.33.16`.
Start with `docs/re/time.md`. Follow `server_update_daytime` to
`DaytimeUpdate(daytime, ecsNow)`. It reads the game time and converts it to the time of day.

In `sigdb/symbols/server.d/time.json`, find `time/DaytimeUpdate`. Its `find` pattern is
the sequence of bytes below. The next entry, `@time.daytime_update`, looks for calls to
`GetGameTime` and `GameTimeToTod` inside the function. That's a useful way to check you
found the right routine. Copy the pattern under your **own** mod ID. Never copy an address
from a build report.

The `sig` section describes the call. On these builds the caller passes a daytime pointer
and a signed 64-bit simulation time in the first two integer registers, `rcx` and `rdx`.
The caller uses no result. Compare the inputs with `time/GetGameTime` in
`sigdb/symbols/server.d/hooks.json`. The `abi` block records what Kiln's machine-code
check saw. Its `xmm0|callee` describes possible register contents at return.
We describe the call as `void`. With `invoke: "none"` we can listen but can't start a new call.

**Daypulse/sigdb/server.json**

```json
{
  "format": 1,
  "side": "server",
  "symbols": {
    "daypulse/DaytimeUpdate": {
      "find": [{"pattern": "40 53 57 48 81 EC B8 00 00 00 48 8B"}],
      "sig": {
        "conv": "win64",
        "ret": "void",
        "args": [
          {"name": "daytime", "type": "ptr"},
          {"name": "ecsNow", "type": "s64"}
        ],
        "abi": {"reads": ["rcx", "rdx"], "stack": [], "ret": "xmm0|callee"},
        "invoke": "none"
      }
    }
  }
}
```

**Daypulse/sigdb/client.json**

```json
{
  "format": 1,
  "side": "client",
  "symbols": {
    "daypulse/DaytimeUpdate": {
      "find": [{"pattern": "40 53 57 48 81 EC B8 00 00 00 48 8B"}],
      "sig": {
        "conv": "win64",
        "ret": "void",
        "args": [
          {"name": "daytime", "type": "ptr"},
          {"name": "ecsNow", "type": "s64"}
        ],
        "abi": {"reads": ["rcx", "rdx"], "stack": [], "ret": "xmm0|callee"},
        "invoke": "none"
      }
    }
  }
}
```

The patterns happen to match on the builds checked here. Check each side separately.
We keep both files in the source and pack only `server.json`. A client mod would need
the client file, a suitable role and thread, and a separate client test.

## Build the provider

Use the .NET 10 SDK and the matching [Kiln SDK packages](/kiln/download#authors).
Start with a folder containing `sdk/` (the folder of `.nupkg` files), `Daypulse/`,
`PulseReader/` and `contracts/`. Save the files under the names shown. In Bash, from that
folder, run `export KILN_FEED="$PWD/sdk"`. Keep the same shell for both builds.

**NuGet.Config** in that folder

```xml
<?xml version="1.0" encoding="utf-8"?>
<configuration>
  <packageSources>
    <clear />
    <add key="kiln-local" value="%KILN_FEED%" />
    <add key="nuget.org" value="https://api.nuget.org/v3/index.json" />
  </packageSources>
  <packageSourceMapping>
    <packageSource key="kiln-local">
      <package pattern="Kiln.*" />
    </packageSource>
    <packageSource key="nuget.org">
      <package pattern="*" />
    </packageSource>
  </packageSourceMapping>
</configuration>
```

**Daypulse/Daypulse.csproj**

```xml
<Project Sdk="Kiln.Sdk/0.2.0-dev.33.16">
  <PropertyGroup>
    <KilnModId>daypulse</KilnModId>
    <Version>1.0.0</Version>
    <KilnServices>Hooks</KilnServices>
    <AllowUnsafeBlocks>true</AllowUnsafeBlocks>
  </PropertyGroup>
  <ItemGroup>
    <None Update="sigdb/server.json" CopyToOutputDirectory="PreserveNewest" />
  </ItemGroup>
</Project>
```

The SDK reads the signatures during compilation. `AllowUnsafeBlocks` lets the generated
code compile. The `None` entry copies the server file into the package for use at run time.
Kiln supplies `Kiln.Hooks.dll`. Leave `advanced` and `native` out of new manifests, including
providers that use `Attach`.

**Daypulse/kiln.mod.json**

```json
{
  "id": "daypulse",
  "version": "1.0.0",
  "apiVersion": "0.2.64",
  "side": "server",
  "clients": "none",
  "gate": 1,
  "entryAssembly": "Daypulse.dll",
  "libraries": {
    "format": 1,
    "binding": 1,
    "provides": [
      {
        "name": "api.batch",
        "version": "1.0.0",
        "kind": "gameFunction",
        "role": "authority",
        "thread": "serverTick",
        "scope": "world",
        "effect": "query",
        "input": "u64",
        "output": "u32",
        "units": "updates",
        "modes": ["observe"]
      }
    ]
  }
}
```

`authority` means the host that runs the world. `serverTick` tells Kiln when to run the
readers. `world` ties the member to that world. `query` makes it read-only.

Keep `apiVersion` at `0.2.64` and `gate` at `1`, even on a newer Kiln. `apiVersion` is the
oldest Kiln API the mod needs, so Kiln 33.16 (API `0.2.66`) runs it. A manifest with
`libraries` must name `0.2.63` or `0.2.64` there and give its Gate generation, or the build
stops with `KILN041`.

### Hook once and count

A **detour** runs when the game enters a function. A typed detour lets Kiln check how
the arguments are passed. We need the whole call, so there's no reason to patch bytes or
stop halfway through the function. The SDK turns our `sig` into a `SigDescriptor` at
`Kiln.Sigs.Daypulse.DaytimeUpdate.Descriptor`. Use that generated value so the description
in C# and the one in the package stay together.

For reference, this is what the SDK generated, with the namespace prefixes shortened.
`Symbol` is `"daypulse/DaytimeUpdate"`. Keep using the generated field in the mod.

```csharp
public static readonly SigDescriptor Descriptor = new(Symbol, SigKind.Void, 0, false, SigInvoke.None,
    new SigArg("daytime", SigKind.Ptr, 8),
    new SigArg("ecsNow", SigKind.S64, 8));
```

Read `CountUpdate` first. A hook runs on whichever thread called the function. That can
be a worker thread, so leave the world and the readers alone here. `CallOriginal()` gives
the rest of the hook chain, and then the game, its turn, once. Then `Interlocked.Increment`
adds one safely even if two threads finish together. The count means **calls that came
back through this hook**. A later hook could replace the game
function. A count of one doesn't prove that the clock advanced.

**Daypulse/DaypulseMod.cs**

```csharp
using System.Threading;
using Kiln;
using Kiln.Contracts;
using ClockUpdate = Kiln.Sigs.Daypulse.DaytimeUpdate;

namespace ClockExample;

public sealed class DaypulseMod : Mod
{
    private HookHandle _hook = null!;
    private LibraryGameBridge<ulong, uint> _bridge = null!;
    private int _calls;
    private uint _batch;
    private LibraryStatus? _last;

    public override void OnLoad()
    {
        var known = GameFunctions.FindBySymbol("time/DaytimeUpdate");
        Log.Info($"DaytimeUpdate in the game function list: {known?.Id ?? "no entry"}");
        try
        {
            _hook = HookClock();
        }
        catch (Exception ex) when (ex is IOException or InvalidOperationException)
        {
            Log.Warn($"Daypulse disabled. {ex.Message}");
            throw;
        }
        _bridge = LibraryGameAdapter.Create(Context.Libraries, Daypulse.Api.Batch);
        Context.Tick.Pre += BeginStep;
        Context.Tick.Post += EndStep;
        Log.Info($"Daypulse hook {_hook.State}");
    }

    private HookHandle HookClock()
    {
        if (!Capabilities.Is("kiln.hooks") || !Capabilities.Is("hooks.typed"))
            throw new InvalidOperationException("Daypulse needs typed hooks on this build.");
        var report = Symbols.LoadShipped();
        if (report.SymbolsOk != 1 || report.Symbols != 1)
            throw new InvalidOperationException("Daypulse cannot find DaytimeUpdate on this build.");

        SigDescriptor descriptor = ClockUpdate.Descriptor;
        var hook = TypedHooks.Detour(descriptor, CountUpdate);
        if (!hook.Ok || hook.Handle is null)
            throw new InvalidOperationException($"Daypulse cannot hook DaytimeUpdate. {hook.Reason}");
        return hook.Handle;
    }

    private void CountUpdate(SigCall call)
    {
        call.CallOriginal();
        Interlocked.Increment(ref _calls);
    }

    private void BeginStep(in TickInfo tick)
    {
        Interlocked.Exchange(ref _calls, 0);
        if (_hook.State is HookRegistrationState.Refused or HookRegistrationState.Removed)
        {
            Context.Tick.Pre -= BeginStep;
            Context.Tick.Post -= EndStep;
            _bridge.Dispose();
            Log.Warn($"Daypulse stopped. {_hook.State} {_hook.Reason}");
        }
    }

    private LibraryAnswer<uint> ReadBatch(ulong step) => LibraryAnswer<uint>.Accept(_batch);

    private void EndStep(in TickInfo tick)
    {
        var n = Interlocked.Exchange(ref _calls, 0);
        if (n <= 0 || _hook.State != HookRegistrationState.Installed) return;
        _batch = (uint)n;
        var result = _bridge.DispatchFromGame(tick.Step, ReadBatch);
        if (_last == result.Status) return;
        _last = result.Status;
        var entry = GameFunctions.Find("daypulse:api.batch");
        Log.Info($"Daypulse registry status: {entry?.State.ToString() ?? "no entry"}");
        if (result.Granted && result.OriginalInvoked)
            Log.Info($"Daypulse published step {tick.Step}, updates {result.Value}");
        else
            Log.Warn($"Daypulse skipped a batch. {result.Disposition} {result.Status}");
    }
}
```

`Tick.Pre` clears the counter. `Tick.Post` runs after the world's jobs finish. Listening
there costs the server some parallel work, so keep it short. This is where we hand the count
to Kiln. `ReadBatch` answers the query. `OriginalInvoked` here refers to that C# callback.
Never call the game's clock a second time to retry a failed reply.

An accepted hook can still be `Pending`. The mod publishes only while it's `Installed`.
On a late refusal or removal, it stops listening and closes the bridge. A failure during
setup gets logged and thrown again so dependent mods don't start with a broken provider.

### Give the reader a contract

Run these commands from the parent folder.

```sh
mkdir -p artifacts contracts
dotnet build Daypulse/Daypulse.csproj -c Release -t:KilnPack -p:KilnPackageOutputPath=../artifacts
cp Daypulse/obj/Release/net10.0/daypulse.contract.json contracts/
cp Daypulse/obj/Release/net10.0/daypulse.api.md artifacts/
```

Give other authors the generated `daypulse.contract.json` and `daypulse.api.md`.
The second file shows the C# key and the declaration for their manifest. Keep your DLL
and mapping in your own package.

## Build the reader

PulseReader compiles against the contract alone. It doesn't reference Daypulse's project,
import its DLL, request `Hooks` or load a second mapping.

**PulseReader/PulseReader.csproj**

```xml
<Project Sdk="Kiln.Sdk/0.2.0-dev.33.16">
  <PropertyGroup>
    <KilnModId>pulse-reader</KilnModId>
    <Version>1.0.0</Version>
  </PropertyGroup>
  <ItemGroup>
    <KilnLibraryReference Include="../contracts/daypulse.contract.json" />
  </ItemGroup>
</Project>
```

**PulseReader/kiln.mod.json**

```json
{
  "id": "pulse-reader",
  "version": "1.0.0",
  "apiVersion": "0.2.64",
  "side": "server",
  "clients": "none",
  "gate": 1,
  "entryAssembly": "PulseReader.dll",
  "dependencies": {
    "daypulse": "^1.0"
  },
  "libraries": {
    "format": 1,
    "binding": 1,
    "uses": [
      {
        "id": "daypulse:api.batch",
        "major": 1,
        "range": "^1.0",
        "kind": "gameFunction",
        "role": "authority",
        "thread": "serverTick",
        "scope": "world",
        "effect": "query",
        "input": "u64",
        "output": "u32",
        "units": "updates",
        "modes": ["observe"]
      }
    ]
  }
}
```

`dependencies` says which **package** must load first. `libraries.uses` says which
**member** the reader understands. Both versions must fit, even when their numbers differ.

**PulseReader/PulseReaderMod.cs**

```csharp
using Kiln;
using Kiln.Contracts;

namespace ClockExample;

public sealed class PulseReaderMod : Mod
{
    private bool _reported;

    public override void OnLoad()
    {
        var listener = Context.Libraries.Observe(Daypulse.Api.Batch, ReadBatch);
        var state = listener.Readiness;
        if (state.State is not (LibrarySubscriptionState.Ready or LibrarySubscriptionState.AcceptedPending))
            Log.Warn($"PulseReader cannot subscribe. {state.Reason}");
    }

    private void ReadBatch(ulong step, uint updates)
    {
        if (_reported) return;
        _reported = true;
        Log.Info($"PulseReader observed step {step}, updates {updates}");
    }
}
```

Subscribe once in `OnLoad`. `AcceptedPending` means Kiln accepted the subscription and is
waiting for readiness. The callback runs when the provider has an answer. It logs only the
first one, so it won't fill your server log.

```sh
dotnet build PulseReader/PulseReader.csproj -c Release -t:KilnPack -p:KilnPackageOutputPath=../artifacts
```

## Try both mods together

Use a fresh [test server](/kiln/wiki/servers). With it stopped, put
`artifacts/daypulse-1.0.0.kiln` and `artifacts/pulse-reader-1.0.0.kiln` in `kiln/mods/`.
Start the server and look in `kiln/logs/kiln.log`. On the test run the library went from
`Pending` to `Ready`. These are the messages to compare.

```text
DaytimeUpdate in the game function list: no entry
Daypulse hook Installed
PulseReader observed step 268, updates 1
Daypulse registry status: Hooked
Daypulse published step 268, updates 1
```

Your numbers can differ. Check that both mods report the **same step and count**.
PulseReader logs first because it runs inside `DispatchFromGame`. The provider logs after
that call returns. You can also look up `GameFunctions.Find("daypulse:api.batch")`.
In `kiln/state/hooks.json` the tested target was `time/DaytimeUpdate` with one typed
link owned by `mod:daypulse`.

## What happens when more mods join?

More readers can use the same contract without installing their own detour.
Daypulse allows only observation. For a member that allows changes, Kiln runs the
[shared hooks](/kiln/api/modding/community-libraries.html#share-a-game-function) in this order.

1. **Before** handlers run highest priority first. Equal priorities follow registration
   order. With `edit` they can change what the next handler sees. With
   `cancel` one can supply the final answer and skip the remaining before handlers,
   the original, overrides and typed after handlers.
2. **Original or override.** The last eligible override registered wins. It can call
   the original once, during this call. If it leaves, the next eligible one takes over.
   Check **Conflicts** or `Registries.GameFunctions.Conflicts()` for competing overrides.
3. **After** handlers see the successful result, lowest priority first (on a tie, the latest
   registered first). A native after handler that was reached can still clean up on cancellation.
4. **Observers** see the final input and reply, even after cancellation. They can't change them.

## When the game updates

1. Check the exact game build and side. Look again for a built-in API. If you can replace
   your hook, keep the public contract so readers can keep working.
2. Check that the pattern finds one function entry. Recheck its callers, both time
   conversions and how the arguments and return are used. Kiln's signature check is
   evidence about how the function is called. It can't tell you what the function does.
3. Rebuild, open the `.kiln` archive as a ZIP and check for `sigdb/server.json`. On a
   test server, inspect `kiln/logs/sigdb-daypulse.json` for the symbol and signature check.
   Confirm installation and compare the two log messages again before shipping.
4. If the meaning or types change, publish a new major contract version. For a mapping
   repair with the same behaviour, update the provider package alone.

The pattern matched once and the signature check passed on server builds `27235125` and
`27410843` and client build `27410447`. Both mods ran on the two server builds, with Kiln 33.8
and Kiln 33.16. The client build was checked from its file on disk only.

### What players and admins see

Guests get no new screen or warning from these server mods. If the hook can't be set up,
the reader has no counts to show. Check the **server** log first. In a separate test on Kiln 33.8
we left `sigdb/server.json` out of Daypulse. The server reached its running state. Kiln unloaded
Daypulse and refused its dependent reader.

```text
Daypulse disabled. mod 'daypulse' ships no sigdb/server.json
mod pulse-reader 1.0.0 not loaded: dependency daypulse failed to load
```

A missing file is a packaging error. Reinstall the complete package. If the file is present
but the symbol no longer resolves or Kiln refuses the hook, keep both mods disabled until
the provider supports that build. Give the author the build number, side and relevant log
lines. Don't guess an address or switch to an unchecked hook.
