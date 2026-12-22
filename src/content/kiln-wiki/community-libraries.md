---
title: "Community libraries"
description: "Use libraries in Kiln 33.8, try the Shop and Orchard examples, and share a game function that other mods can call or hook."
status: "works"
updated: "2026-12-22"
---

A community library is a mod that gives other mods a named API. For example, a shop can ask
a price library for a quote. A loyalty mod can apply a discount and a ledger can record the result.
The shop author needs only the public contract. The library author can change the calculation without
making everyone copy new code.

**Community libraries are on by default in Kiln 33.8.** Game functions require mod API 0.2.64.
If you're installing a mod that uses one, start below. If you're writing a mod, skip to
[the example](#try-the-shop-example) or [choosing an API](#which-api-do-i-need).

## Enable a library

1. Check which packages the mod needs and where they run. Get the mod and its required libraries
   from sources you trust. Enable them together in the same profile. Each library runs code like
   any other mod. Kiln does not fetch missing dependencies for you.
2. Run **Doctor** to check the packages and versions. Restart the game or dedicated server,
   enter a test world and check the current `kiln.log` for both the provider and the mod using it.

**Upgrading from 33.7?** In 33.8 no configuration change is needed unless you explicitly
set `"community_libraries": false`. Kiln respects that setting. To turn libraries back on,
stop the game or server, remove that setting from the existing `mods` object in
`kiln/kiln.json`, then restart. Leave other settings intact.

**Still using 33.7?** That version needs `"community_libraries": true` under `mods` on the
installation running the library. It supports Shop and the earlier C# and Lua contracts.
Upgrade to 33.8 for Orchard and shared game functions.

Calls stay on the same machine and in the same process. For server logic, enable the packages
on the dedicated server or the player hosting the world. For client logic, enable them on the
client that uses them. A server-only library does not require every guest to install it.

## Try the Shop example

Use .NET 10, Python 3 and the [33.8 release](https://github.com/frostdev-ops/kiln/releases/tag/v0.2.0-dev.33.8).
Put the matching `Kiln.Api`, `Kiln.Sdk`, `Kiln.TestKit` and `Kiln.Templates` NuGet packages in a folder named
`sdk`. Extract the [library examples ZIP](https://github.com/frostdev-ops/kiln/releases/download/v0.2.0-dev.33.8/kiln-library-examples-0.2.0-dev.33.8.zip)
beside it. You should see `examples/selection.py` and `sdk/` under the same parent.
In Bash, start in that parent folder and choose a fresh output directory.

```sh
cd examples
python3 -I selection.py build quotes ./quote-packages
```

You'll get five `.kiln` packages and a lock file listing the selection. Follow
[the offline review steps](/kiln/wiki/cli#review-a-library-selection) to inspect it.
Enable the five packages in a clean test profile on the host. Keep the source ZIP, lock file and
development files outside the mods folder. Start a world and look for `Shop quote = 85 gold` in the log.

| Package | Its part in the quote |
| --- | --- |
| Shop | Asks Market to quote 100 gold. |
| Market | Owns `market:api.quote` and decides when to ask for discounts. |
| Loyalty | Takes 10 off the quote, leaving 90. |
| Guild | Takes another 5 off, leaving 85. |
| Ledger | Hears the final amount. No gold changes hands. |

For a second run, stop the host and disable Loyalty. Start a fresh session with the other four
packages. The expected quote is **95 gold**. The same Shop code works both times.

## Which API do I need?

| What you want | What to use in 33.8 |
| --- | --- |
| Ask another C# mod a question and get an answer now | A typed call. Bind during `OnLoad` and call on the correct world tick. |
| Let other mods vote on a decision or adjust a value | A decision or modifier. The provider chooses where to run it and uses the result. |
| Tell other mods what happened | A notice. Listeners receive the fact after the provider publishes it. |
| Let an EMF Lua script call C# or receive an event | [The Lua bridge](/kiln/wiki/code-mods#share-a-function-with-an-emf-lua-mod). The author explicitly exports each member. Replies arrive later. |
| React to a game function in your own mod | Use Kiln's [game hooks](/kiln/wiki/hooks). Your mod owns the game integration and can expose a higher-level API to other mods. |
| Share a game action so other mods can call it or hook it | Publish a [game function](#share-a-game-function) with the operations you want to allow. |

## Share a game function

A provider mod can add a game function to Kiln’s registry without waiting for a new Kiln
release. The provider supplies the integration. A second mod can subscribe to the action
even when the game itself starts it.

1. Describe a `gameFunction` in your library contract. Choose the side, arguments, result
   and allowed operations. You can let a mod observe something without letting it start it.
2. Use `LibraryGameAdapter.Attach` for a supported game function with a checked mapping.
   The provider maintains that mapping across game updates. To connect an existing checked
   callback, use `LibraryGameAdapter.Create`. To supply your own C# action, use
   `Context.Libraries.Define` and dispatch the returned source.
3. Other authors import your contract. They can call the function, change arguments, cancel,
   override, run code after it or observe the result, subject to the modes you enabled.
4. Look up the name with `Registries.GameFunctions.Find`. Kiln orders subscribers and reports
   competing overrides in **Conflicts**. The last eligible override wins and can run the
   original once. When the provider unloads, its entry goes away.

See the [C# registration guide](/kiln/api/modding/community-libraries.html#share-a-game-function)
for supported signatures, package setup and what to do when a mapping fails.

For a real server function, read [Extend Kiln](/kiln/wiki/share-a-game-function). It follows one clock update from a
typed hook to a second mod that uses only the contract.

### Try Orchard

Orchard is a simulated harvest shared by six example mods. It adds no trees to your game.
From the same `examples` folder used for Shop, run the following command.

```sh
python3 -I selection.py build orchard ./orchard-packages
```

Enable the six packages in a fresh test profile on the host. Orchard starts with 3 trees.
Fertilizer adds 2, CiderPress doubles 5 to 10, and the original returns 2 fruit per tree.
The result is **20 fruit**. When Harvester asks for 10 trees, FrostGuard cancels
the larger request. Tally still observes the final result of **0 fruit**.

## Publish your own library

Start in the folder containing `sdk/`. This creates a separate example called `acme-market`.

```sh
dotnet new install ./sdk/Kiln.Templates.*.nupkg
dotnet new kiln-library -n AcmeMarket -o AcmeMarket --feed "$PWD/sdk"
dotnet build AcmeMarket/AcmeMarket.csproj -c Release -t:KilnPack -p:KilnPackageOutputPath="$PWD/packs"
```

Give **players** the `.kiln` package in `packs/`. Give **other authors** the
`acme-market.contract.json` and `acme-market.api.md` files in `AcmeMarket/obj/Release/net10.0/`.
The first lets their compiler generate typed keys. The second shows exactly how to use them.
The template publishes `acme-market:api.quote`. The Shop example above imports `market:api.quote`,
so the two providers have distinct names.

## Use another author's library

1. Reference the author's `.contract.json` with `KilnLibraryReference` in your project.
2. In `kiln.mod.json`, declare the provider in `dependencies` and the individual members in
   `libraries.uses`. The package version and the member version are separate checks.
3. Bind the generated key in `OnLoad`. On the correct tick, pass the current `Context.Libraries.World`.
   Check `Succeeded` before reading the value. Log `Reason` and `Remedy` when the request fails.

Follow the [complete C# example](/kiln/api/modding/community-libraries.html#import-only-what-you-use),
the [Market contract](/kiln/api/modding/libraries/market.api.html) and the
[ModLibraries reference](/kiln/api/api/Kiln.ModLibraries.html).

## Share visual effects

Since 0.2.0-dev.33.27 a mod with a library contract can use every Kiln service, `Vfx` included. So one library can keep the
effects, and other mods play them without its DLL. On 33.26 and older the build stops with `KILN042`, so both mods ask for
33.27 in `kiln.mod.json`, next to their other dependencies:

```json
"dependencies": { "kiln": ">=0.2.0-dev.33.27" }
```

**The library** (here with the ID `sparks`) has its [VFX blocks](/kiln/wiki/blocks#vfx) and
`<KilnServices>Vfx;World</KilnServices>`. Its contract provides a call, `api.play`, that takes the effect's name, a position,
a tint, a size and a speed. The handler plays the effect:

```csharp
public override void OnLoad() => Context.Libraries.Provide(Sparks.Api.Play, Play);

private LibraryAnswer<bool> Play((string effect, float x, float y, float z, uint tint, float size, float speed) ask)
{
    var tint = new Color((byte)(ask.tint >> 16), (byte)(ask.tint >> 8), (byte)ask.tint);
    var handle = Vfx.PlayAt(VfxId.Named(Context, ask.effect), new WorldPosition(ask.x, ask.y, ask.z),
        parameters: new VfxParams().Set("color", tint).Set("size", ask.size).Set("speed", ask.speed));
    return LibraryAnswer<bool>.Accept(!handle.IsNone);
}
```

**The mod that uses it** binds `Sparks.Api.Play` to a field, `_play`, in `OnLoad`, as under
[Use another author's library](#use-another-authors-library), and calls it from its own tick:

```csharp
var reply = _play.TryCall(Context.Libraries.World, ("burst", (float)at.X, (float)at.Y, (float)at.Z, 0x40A0FF, 2f, 0.5f));
if (!reply.Succeeded) Log.Warn($"{reply.Reason} {reply.Remedy}");
```

- **Call from `Context.Tick`.** A call straight from a chat command, a key press or a game event is refused with
  `UnauthorizedOrigin`. Remember what to play and play it in the next tick.
- **A record has at most seven fields.** To pass more, use one text field and read it in the library.
- **One member runs on one side.** For effects that a joined client starts for its own player, add a second member with the
  role `client` and the thread `clientTick`.
- **The effects belong to the library.** One that runs until it is stopped ends when the library unloads, not when the mod
  that asked for it does. To let that mod stop it, return a number and provide a second member that takes it.

The [full guide](/kiln/api/modding/community-libraries.html#share-visual-effects) has the contract and both mods' code.

## When a library doesn't work

- **Doctor says support is off.** Check for an explicit opt-out in the installation running the
  library. Follow the steps for your version under [Enable a library](#enable-a-library).
- **Provider missing or incompatible.** Check the active profile, the package and member versions
  and the exact provider ID. An old folder can hide a newer archive with the same ID.
- **Loaded but no reply.** Check the world, the role and the tick. A loaded package can still be
  waiting for game data. For observations, check `Readiness` before relying on a subscription.

See [installation and recovery](/kiln/api/modding/library-install.html) for the full checklist.
