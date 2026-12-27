---
title: "Hooks and patches"
nav: "Hooks"
description: "Native APIs for detours, mid hooks, memory patches and symbols on game code and inside other mods' DLLs, from C# or a native plugin, through Kiln's one hook registry."
status: "works"
updated: "2026-12-27"
---

> **Changed in 0.2.0-dev.21.** Every hook Kiln places on the game exe now goes through one registry, kiln.hooks v2.

Hooks are for the rare mod that [blocks](/kiln/wiki/blocks), data packs and services can't cover. A hook runs your code
inside a game function. It depends on the game build, so prefer the typed APIs where they exist.

Before you hook, check the [gameFunctions list](/kiln/api/modding/registries/gameFunctions.html) and try
`GameFunctions.FindBySymbol`: Kiln or another mod may already offer the action. To let other mods call or hook the
same action, [publish a game function](/kiln/wiki/community-libraries#share-a-game-function) (since 33.8). Kiln orders
the hooks, reports override conflicts and retires the entry on unload. The provider supplies the mapping for each
supported game build. [Extend Kiln](/kiln/wiki/share-a-game-function) walks through it with two example mods.

## Check support

From 0.2.0-dev.33.7, Native APIs need no manifest opt-in. Declare the services you use and check
their capabilities on the current game build. The SDK ignores `KilnAdvanced`. If your mod also targets
older Kiln releases that require the flag, keep `"advanced": true` in your authored manifest.

For game memory, `KILN140` flags writes outside the Gate. `GateRaw.Write` owns a write: it is journaled and reverted
when the mod goes. Use a registry or Gate field where one covers the value, so it can outlive game updates. Since
0.2.0-dev.32.1, `Memory.Read`, `TryRead` and `ReadBytes` cost the same wherever they read.

Kiln records hooks, patches and symbol loads with the mod ID in `kiln/logs/kiln.log`.

## Detours

`Hooks.Detour(symbolOrAddress, handler, priority = 0)` runs your handler when the game calls the function. The handler
either calls the original or replaces it:

```csharp
var h = Hooks.Detour("GetComponent", call =>
{
    Interlocked.Increment(ref _calls);
    return call.CallOriginal();          // run the rest of the chain and the game's function
});
h.Remove();                              // or let Kiln remove it when the mod unloads
```

- `return call.CallOriginal();` runs the rest of the chain and the game's function. You may change arguments first.
- `return someValue;` replaces the function. The rest of the chain and the original don't run.
- The handler sees the first four integer or pointer arguments. Since dev.21 the original receives **every** argument
  the game passed, so a function with more than four arguments works. You can't read or change the fifth and later.
- For float arguments, or to read every argument, use a [typed hook](#typed-hooks-and-calls), a mid hook or a native
  plugin (below).

## Typed hooks and calls

```csharp
using Kiln.Sigs.Items;

if (Capabilities.Is("hooks.typed") && Capabilities.Is(GetItemVolume.Capability))
{
    HookResult r = GetItemVolume.Detour((ref GetItemVolume.Call c) =>
    {
        c.CallOriginal();                                            // the game answers first
        if (c.Item != 0 && c.Result.Has != 0) c.Result.Value *= 2;   // Result: a ref into the caller's buffer
    });
    if (!r.Ok) Log.Warn(r.Reason);                                   // a game update changed the function
    // r.Handle tells you later whether a pending hook went in
}
```

New in 0.2.0-dev.29 (`KilnServices` `Hooks;Sigs`). A typed hook sees a game function as a
function: integer, pointer, float and double arguments, stack arguments and struct returns. The classes in `Kiln.Sigs`
are generated from descriptors that Kiln checks against the function's code at load, so a descriptor a game update no
longer fits is refused with a reason that names the argument. The check covers how the function receives its
arguments, not what they mean: check that yourself on each game build. Kiln.Sigs has 18 of the game's functions (item
volume, attributes, time scale and game time, weather, components, and more). A mod's own sigdb fragment can describe
its own functions, which become classes `Kiln.Sigs.<ModId>.<Name>`. Those classes are `unsafe`, so the project needs
`<AllowUnsafeBlocks>true</AllowUnsafeBlocks>`.

- **`Call`** has one typed property per argument, `CallOriginal()` and `Skip()`. A function that returns a value also
  has `Result`. Without either method, the function runs after your handler with the arguments as it left them.
- **When it goes in.** A typed hook is written into the game only after Kiln has checked every game thread. One asked
  for during a step is pending until the next safe tick (`HookResult.Pending`, `HookHandle.State`,
  `HookHandle.Reason`); if the threads can't be checked, Kiln tries at three safe ticks, then the handle says `Refused`
  with the reason and `HookRefusedEvent` is posted. While a world runs, at most four first installations are admitted
  in each 5 ms window (each first hook on a game function briefly stops the game's other threads for the check).
- **`Invoke`** exists only where the descriptor allows direct calls. It calls the game's function through its hook
  chain, after checking the descriptor it was compiled with against the game it runs in. Some are for the tick thread
  only.
- **Faults.** An exception in a handler is caught, and the game gets the original's result, also one returned in a
  buffer. A null reference in your handler's own code is caught like any exception; any other access violation (in
  native code your handler calls, or at another address) still ends the game, as anywhere in managed code.
- **Cost.** On a test server `GetItemVolume` through `Invoke` took about 0.6 microseconds a call, with a pass-through
  hook adding about 10 ns.
- The generator warns with KILN180 to KILN182 about a descriptor it can't use.

## Mid hooks

`Hooks.Mid(symbolOrAddress, (ref Registers r) => ..., priority = 0)` runs at one address with every register. Writes
take effect when the game resumes.

```csharp
Hooks.Mid("GetEntityTransform", (ref Registers r) => Log.Info($"entity arg r8 = {r.R8}"));
```

- `r.Rax`, `r.Rcx` ... `r.Rip`, and `r.XmmD(n)` / `r.Xmm(n)` for vector registers. `r.Rsp` is read-only.
- `r.TrampolineRsp` starts at `r.Rsp - 8`. The game resumes at the address on top of that stack.
- At a function's first instruction, return early with `r.Rax = value; r.TrampolineRsp = r.Rsp;`.

## Hooks in a player's game

A mod can hook the game client the same way (since 0.2.0-dev.30): a client-only mod says `"side": "client"` and ships
`sigdb/client.json`. What such a hook changes stays in that player's game; the server still decides inventories, damage
and loot. The handler runs on whatever thread calls the function (the render thread, a UI or worker thread), not the
tick thread, so don't call server-world APIs from it. A typed hook of a C# mod has not been seen in a real game client
yet.

## Memory and patches

- `Memory.Read<T>(addr)`, `TryRead`, `ReadBytes(addr, n)`: a bad address throws instead of crashing.
- `Memory.Write<T>(addr, value)`: not undone at unload.
- `Memory.Patch(addr, bytes...)`: Kiln keeps the original bytes and puts them back when you remove the handle or the
  mod unloads.

## Symbols

- `Symbols.Get(name)`, `TryGet`: a function's address by Kiln's name for it.
- `Symbols.Find(pattern)`, `FindAll`, `Hole(pattern, match, hole)`: scan the game for a byte pattern. They match the exe
  file's code, so another mod's hooks don't hide a match.
- Your own names: prefix every name with `<modid>/`. Ship `sigdb/server.json` for the server, `sigdb/client.json` for
  the client, or both if the mod runs on both. Call `Symbols.LoadShipped()` once in `OnLoad` and check its result. Kiln
  finds them by pattern on each game build, so you hard-code no offsets.
  [Extend Kiln](/kiln/wiki/share-a-game-function#find-the-real-function) shows both files and the generated descriptor.

```csharp
public override void OnLoad()
{
    Symbols.LoadShipped();
    Hooks.Detour("mycoremod/DoThing", OnDoThing);
}
```

## Hooks inside another mod's DLL

New in 0.2.0-dev.29.19 (mod API 0.2.11), for mods that extend other mods, such as a fix for Creative Mode's search.
Every hook still goes into the game's own code: an address inside another DLL is refused unless you open that module
first.

```csharp
var creative = Hooks.Module("creative.dll");             // by file name; KeyNotFoundException while it isn't loaded
Hooks.Mid(creative.At(0x15F5F7), (ref Registers r) => { /* ... */ });
var at = creative.Find("48 8B ?? ?? 41 B8");            // keeps working when the DLL is updated
```

- `Hooks.Module(name)` opens a loaded module by its file name and never loads it. For a DLL that loads later than your
  mod, `Hooks.TryModule(name, out var m)` and try again from a later tick. `Hooks.FindInModule(name, pattern)` does
  both steps.
- `HookModule.At(offset)` turns an offset from the module's base into an address in its code, and checks it. `Find`
  and `FindAll` search its live code with the same pattern syntax as the game's. A pattern keeps working when the DLL is
  updated and its code moves; a fixed offset does not.
- Kiln **pins** the module: it stays loaded until the game exits, because a detour must never outlive the code it was
  written into. Kiln's own modules can't be opened: use their APIs.
- Typed hooks (`Kiln.Sigs`) stay the game's only.
- kiln.log names the module once and every link in it as module+offset with the module's file
  (`creative.dll+0x15f5f7 [mods/creative/creative.dll]`); `kiln/state/hooks.json` lists such a target with
  `"module"` and `"offset"`.
- The capability row is `hooks.foreign_modules`. On an older Kiln `Hooks.Module` throws
  `KilnUnavailableException`: check the row, or catch it, when your mod should also load there.

Native plugins get `open_module` and `module_scan` in kiln.hooks ([below](#native-plugins-kiln_hookhpp)).

## One registry for every hook

Since dev.21, Kiln places **one** detour per game function. Every handler on that function is a **link** in one chain:
your C# hooks, native plugins, Kiln's own services and core tick, EMF mods' `hook`, `hook_pattern` and `hook_address`,
Shroudtopia's `CreateDetour`, and ShroudForge's engine hooks when Kiln hosts it. Only hooks on system DLL exports
(`LoadLibraryExW`, Vulkan, XInput) and mod hooks outside the game exe still use plain safetyhook.

Order on one function: `before`/`after` constraints first, then priority (higher first), then registration order.

- C# `Hooks.Detour` and `Hooks.Mid` are links at their priority. They need no change.
- EMF and Shroudtopia mod detours run newest first, before Kiln's own links. Their owners are `emf:<id>` and
  `shroudtopia:<mod>`.
- Kiln's core tick links stay innermost.

## Native plugins: kiln_hook.hpp

A native plugin uses the C table in `native/core/abi/services/kiln_hooks.h`, or the header-only C++ client
`native/core/abi/kiln_hook.hpp`. Since 0.2.0-dev.29.17 `kiln_hook.hpp` and the other C++ helpers ship in the SDK's
`native/include`, with `kiln_playerstate.h` (holding or cancelling a player's station action):

```cpp
#include "kiln_hook.hpp"

static kiln::RawHook g_add;

static void hk_chat_add(void* chat, int type, const char* text) {
    if (g_add.caller() == g_receive_call_return) { /* a player's line */ }   // read caller() first
    g_add.call<void>(chat, type, text);
}

// in kiln_plugin_main:
if (!kiln::hooks_v2(api)) return KILN_ERR_UNAVAILABLE;   // a Kiln without v2: turn the feature off
if (!g_add.install(api, owner, target, reinterpret_cast<void*>(&hk_chat_add), "chat/ChatLogAdd"))
    return KILN_ERR_UNAVAILABLE;                   // g_add.error() says why
```

| Call | Use |
|---|---|
| `raw_detour` (`kiln::RawHook`) | any signature: floats, stack arguments, any return type. The handler has the target's own signature |
| `detour2`, `call_original2` | up to 12 integer or pointer arguments, collected for you |
| `mid2` (`kiln::MidHook2`) | registers at one address, with safetyhook's stack rules |
| `caller()` | the game's return address for this call. Use it instead of `_ReturnAddress()` |
| `map_json` | the same text as `state/hooks.json` |
| `open_module`, `module_scan` | (0.2.0-dev.29.19) open another loaded module for hooks, and search its code ([above](#hooks-inside-another-mods-dll)) |
| `read_original` | (0.2.0-dev.29.19) the exe file's bytes at an address, never live memory: a hooked function reads as the game shipped it |
| `code_state` | (0.2.0-dev.29.19) whether the live code there is still the file's: `KILN_CODE_ORIGINAL`, `KILN_CODE_MANAGED` (every byte that differs is Kiln's own detour or patch), `KILN_CODE_FOREIGN` or `KILN_CODE_UNKNOWN`, with a generation counter for the whole process |

Rules:

- Read `caller()` before you call the original or another hooked function.
- Use `g.install(...)` on a global. `create()` returns the hook by value, and a game thread can run the handler before
  your global is set.
- Pass `call<R>(...)` the game's exact argument types (`uint64_t`, not `int`, for a 64-bit parameter).
- Installing the same raw handler on a function again replaces the earlier link in one step.
- A `MidHook2` installed again while live can run its handler twice for one call at that moment.
- Dropping a `RawHook` object does not remove its link. Call `revoke()`, or `revoke_owner(owner)`.
- `read_original` and `code_state` (pull request #101) are appended to the v2 table, whose version stays 2: check
  `header.size` and the capability rows `hooks.read_original` and `hooks.code_state`. Both take a range inside the
  exe's code of at most 64 KiB, need no world, and run on any thread, on a dedicated server and on a client.
- Order: `KilnHookOrder` takes a priority, `before` and `after` (comma-separated owner names, for example `kiln.chat`).
  With `flags = KILN_HOOK_NEWEST_FIRST`, flagged links at one priority run newest first.

The full contract is in Kiln's repository, `docs/kiln/services/hooks.md`, on [GitHub](https://github.com/frostdev-ops/kiln).

## The hook map

`kiln/state/hooks.json` lists every hooked function, its links in the order they run, and other modules' hooks found
before or over Kiln. Kiln writes it at boot end, at the first world, and when links change.

Since 0.2.0-dev.29.8 it also has `codePatches`: every place where the game's code in memory differs from the exe file,
Kiln's own hooks included, with the module that changed it (a hook's jump, a redirected call and what it called before,
or bytes changed in place). Some closed mods check the game's code before they patch it and refuse a spot another mod
changed first (XHL-Core plugins: "could not prepare CALL 11 of 24"); this list names who did.

kiln.log says when another DLL hooked first, or hooked over Kiln:

```
[kiln] hooks: chat/ChatLogAdd (kiln-chat) chained over enshwick.dll+0x11ea80
[kiln] hooks: xhl.dll+0x4410 hooked over Kiln's chat/ChatLogAdd (kiln-chat) (Kiln's detour stays armed; it is reached through their jump)
```

Since 0.2.0-dev.29.19 they name the other module's file in brackets after its name, for example
`xhl.dll+0x4410 [mods/xhl/xhl.dll]`, and `hooks.json` carries it as `path`.

Since 0.2.0-dev.29 these lines name Kiln's hook and its owner, for example `content/ItemRegistryFind (kiln-content)`,
instead of another service's name for the same function.

Kiln keeps working in both cases. When a DLL mod's hooks get in the way, see
[closed-source DLL mods](/kiln/wiki/other-mods#closed-source-dll-mods).

## Threads and cost

- A handler runs on whatever thread the game calls the function on, often a job thread. Keep it short and thread-safe.
  Don't call tick-thread APIs (most of `World`, `Items` ...) from it.
- The first hook on a function stops the game's other threads for a moment. Place it in `OnLoad` or on the tick thread.
  Later hooks on the same function stop nothing.
- Cost, measured on a test server under Wine on `GetComponent`: about 6 ns per call through an empty chain and 59 ns
  through a C# handler. dev.20 measured about 65 ns and 100 ns.

## Limits

- 512 hooked functions and 65,536 link slots per game process. Links are never freed.
- A native handler installed again reuses its slot. C# `Hooks.Detour` and `Hooks.Mid` take a new slot on every
  install, so a mod that installs and removes one per command uses them up. `linkSlots` in `hooks.json` shows the use;
  kiln.log warns at 75% and when full.
- Reordering links that are already installed is not atomic for calls in flight. A call at that moment can skip a link
  or run one twice. It is built not to crash.
- Under Wine, hot-reloading one of two mods that both hook the same very hot function (`GetComponent`) can stall. Don't
  stack several mods' hot-path detours on one function.

## Changes from dev.20

- `Hooks.Detour` and the native v1 `detour` pass **every** argument to the original, not only the first four.
- The order between Kiln's own services follows the registry: priority, then registration.
- EMF and Shroudtopia mod hooks run before Kiln's own links on the same function.
- One hook function installed twice on the same game function is one link: the second install replaces the first.
