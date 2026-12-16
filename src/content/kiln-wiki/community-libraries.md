---
title: "Community libraries"
description: "Enable C# libraries, try the Market and Shop example, publish a contract for another author and choose between C#, Lua and game hooks in Kiln 33.7."
status: "works"
updated: "2026-12-15"
---

A community library is a mod that gives other mods a named API. For example, a shop can ask
a price library for a quote. A loyalty mod can apply a discount and a ledger can record the result.
The shop author needs only the public contract. The library author can change the calculation without
making everyone copy new code.

**In 0.2.0-dev.33.7, C# community libraries are experimental and off by default.**
If you're installing a mod that uses one, start below. If you're writing a mod, skip to
[the example](#try-the-shop-example) or [choosing an API](#which-api-do-i-need).

## Enable a library

1. Check which packages the mod needs and where they run. Get the mod and its required libraries
   from sources you trust. Enable them together in the same profile. Each library runs code like
   any other mod. Kiln does not fetch missing dependencies for you.
2. Stop the game or dedicated server. Open `kiln/kiln.json` in **that installation**.
   Set `community_libraries` to the boolean `true` inside the existing `mods` object.
   Keep your other settings and use just one `mods` object.

```json
{
  "mods": {
    "community_libraries": true
  }
}
```

3. Run **Doctor**, restart Kiln and enter a test world. Check the current `kiln.log` for the
   provider and the mod using it. If you turn support off again, disable dependent mods too.

Calls stay on the same machine and in the same process. For server logic, enable the packages
on the dedicated server or the player hosting the world. For client logic, enable them on the
client that uses them. A server-only library does not require every guest to install it.

## Try the Shop example

Use .NET 10, Python 3 and the [33.7 release](https://github.com/frostdev-ops/kiln/releases/tag/v0.2.0-dev.33.7).
Put the matching `Kiln.Api`, `Kiln.Sdk`, `Kiln.TestKit` and `Kiln.Templates` NuGet packages in a folder named
`sdk`. Extract the [library examples ZIP](https://github.com/frostdev-ops/kiln/releases/download/v0.2.0-dev.33.7/kiln-library-examples-0.2.0-dev.33.7.zip)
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

| What you want | What to use in 33.7 |
| --- | --- |
| Ask another C# mod a question and get an answer now | A typed call. Bind during `OnLoad` and call on the correct world tick. |
| Let other mods vote on a decision or adjust a value | A decision or modifier. The provider chooses where to run it and uses the result. |
| Tell other mods what happened | A notice. Listeners receive the fact after the provider publishes it. |
| Let an EMF Lua script call C# or receive an event | [The Lua bridge](/kiln/wiki/code-mods#share-a-function-with-an-emf-lua-mod). The author explicitly exports each member. Replies arrive later. |
| React to a game function in your own mod | Use Kiln's [game hooks](/kiln/wiki/hooks). Your mod owns the game integration and can expose a higher-level API to other mods. |

**Can my library add a new game function for other mods to call or hook?** In 33.7, no.
A provider can run its own code and publish a decision, value or event. For instance, it could
keep the latest reading from its own game hook and answer a question about that reading on a world tick.
That doesn't give the caller access to the underlying game function. The direct observation
example in this release is limited to a copy of a [weather timestamp](/kiln/api/modding/community-libraries.html#observe-a-shared-game-operation)
on a supported dedicated server. Two public names can refer to that one sample.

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

## When a library doesn't work

- **Doctor says support is off.** Check the installation you edited, the spelling, and the JSON
  type. Use `true` without quotes. Restart that process.
- **Provider missing or incompatible.** Check the active profile, the package and member versions
  and the exact provider ID. An old folder can hide a newer archive with the same ID.
- **Loaded but no reply.** Check the world, the role and the tick. A loaded package can still be
  waiting for game data. For observations, check `Readiness` before relying on a subscription.

See [installation and recovery](/kiln/api/modding/library-install.html) for the full checklist.
