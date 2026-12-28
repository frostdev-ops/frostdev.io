---
title: "Code mods"
description: "The Mod class, the tick thread, events, configs, commands, permissions, saved data, other mods, what a call does when it cannot work, game-build capabilities and ownership of live changes."
status: "works"
updated: "2026-12-28"
---

Start with [Data pack or code?](/kiln/wiki/data-pack-or-code) to see which parts of your idea need a program.

## The mod

```csharp
public sealed class MyMod : Mod
{
    public override void OnLoad()
    {
        Log.Info("hello");
        Context.Tick.Pre += OnPre;              // every server step
    }

    private void OnPre(in TickInfo tick) { }

    public override void OnUnload() { }         // server stop, reload, a dependency going
}
```

What you register through Kiln (ticks, events, commands, channels, game data changes) is removed at unload. Release only
what you made: threads, timers, files, sockets. Do not reuse callbacks or handles from an old load.
dev.20+ [world programs](/kiln/wiki/world-programs) keep inert scheduler declarations until restart while their callbacks
are drained on unload.

`Context` has `Info`, `Log`, `Tick`, `GameLog`, `Scheduler`, `Messages`, `Files` and `DataDirectory`. `Files` (0.2.0-dev.32.23)
reads the mod's own files from a folder or from a `.kiln` package; `DataDirectory` is where a mod writes. Read your own
files through `Context.Files`, not by a path built from `Context.Info.Directory`:
[Shipping a mod as a .kiln file](/kiln/wiki/packages).

Since 0.2.0-dev.28 a mod can also override `OnBoot`, which runs once before the game starts, for content the game must
have on its first start: [OnBoot](/kiln/wiki/onboot).

## The tick thread

A dedicated server steps its world about 24 times a second. `OnLoad`, handlers and every `await` run on that thread,
between steps. Game state may only be touched there. A game [hook](/kiln/wiki/hooks) is the exception: it runs on
whichever thread called the game function, which can be a worker, so keep it short and leave world work to the tick.

- From a timer or web request, come back first: `Context.Scheduler.Post(() => ...)` or
  `await Context.Scheduler.NextTick()`.
- Never block it (`.Result`, `.Wait()`, `Thread.Sleep`). Use `await`.
- `Game.IsTickThread` tells you where you are.
- Heavy work (a search, path finding, files, the network) can run off the tick in a Kiln task since 0.2.0-dev.29.18,
  which hands its result back to the tick: [Tasks](/kiln/wiki/tasks).

The client works the same way, with its main thread. See [Multiplayer](/kiln/wiki/multiplayer).

## Events

```csharp
[Subscribe]
private void OnJoin(PlayerJoinedEvent e) => Log.Info($"{e.Player.Name} joined");

[Subscribe(EventPriority.High)]
private void OnChat(ChatMessageEvent e) { if (e.Text.Contains("spoiler")) e.Cancel(); }
```

Or `Events.On<T>(handler)`. Some events cancel; a few let you change values (a hit's damage, a chat line). Every family of events, results, your own events and threads: [Events](/kiln/wiki/events).

| Lifecycle event | When |
|---|---|
| `ModsLoadedEvent` | once, after every `OnLoad` |
| `ServerStartingEvent` | right after; the world is still loading |
| `ServerStartedEvent` | the world is live: do world work from here |
| `WorldLoadedEvent` | the world's save is loaded (service Saves) |
| `ServerStoppingEvent` | stopping, world intact: save your state |

In the client, `OnLoad` can run in the main menu: register there, act later.

In a hosted world, `OnLoad` sees empty world data until `WorldLoadedEvent`, about 10 s later. Read per-world data from that event.
On a dedicated server it's there from `OnLoad`.

## Configs

```csharp
public sealed class MyConfig
{
    [Comment("How many homes a player may set."), Range(1, 50)]
    public int MaxHomes { get; set; } = 3;
}

private ModConfig<MyConfig> _config = null!;

public override void OnLoad() => _config = Config.Register<MyConfig>();   // kiln/config/my-mod.json
private int Homes => _config.Value.MaxHomes;                              // always current
```

Kiln writes a commented file, keeps the player's values, fixes bad ones and reloads on change. `[RequiresRestart]` applies
at the next load. `[Synced]` sends the server's value to players. `[Range(min, max, step)]` (dev.31+) gives the config slider a step:
[Slider steps](/kiln/wiki/station-menus#slider-steps-rangemin-max-step).

**Since 0.2.0-dev.33.42** (mod API 0.2.82) the Settings form can do more. None of this has been seen in a game yet.

- `[ItemPicker]` on a `string` or `uint` setting, or a list of them, opens a page of game items with icons and a search.
- `[ShowWhen]` hides a setting or section until an option is picked (`Greyed = true` only locks it). `[Collapsed]`
  starts a section closed.
- Names, descriptions and options can come in the player's language
  ([your mod's texts](/kiln/wiki/languages#your-mods-texts)).

All of it changes only what is shown: the file and the values your code reads stay the same.

```csharp
public enum HomeSign { None, Banner }

public sealed class SignConfig
{
    public HomeSign Sign { get; set; } = HomeSign.None;

    [ShowWhen(nameof(Sign), HomeSign.Banner)]
    public string BannerText { get; set; } = "Home";

    [ItemPicker("Materials")]
    public List<string> Cost { get; set; } = ["Material_T1_Twigs"];
}
```

**A file that can't be written (0.2.0-dev.28).** A read-only folder or a full disk is never reported as saved.
`ConfigFile.TrySet` is all or nothing: it returns false with "cannot write" and the reason, and changes nothing; before,
it returned true. `Set` and `Save` don't throw for it, as before: the value applies for this session and the failure is
logged. `ConfigFile.LastWriteError` says why the last write failed and is null after one that succeeded: read it after
`Set` or `Save` before you tell a player "saved".

**New in 0.2.0-dev.20:** `Config.RegisterWorld<MyConfig>()` keeps one config beside each world's sidecar. Values switch
before `WorldLoadedEvent`; with no world, they are defaults. `[RequiresRestart]` changes apply when that world next opens.
`Context.Locale.Get(key, args)` reads this mod's `locales/<language>.json`, falling back to English and then the key.
`StatusLines.Set("state", "waiting for the world")` or `Add(() => cachedText)` reports status in mod lists. A status source
may run on a worker, so read snapshots produced on the tick thread rather than live game state. Since dev.21 a mod list
shows the last snapshot and refreshes it a moment later, so a status line never makes the menu, tick or frame wait.

## Commands and permissions

```csharp
[Command("heal", Description = "heals a player", Permission = CommandPermission.Admin)]
private string Heal(Player target, [Range(1, 1000)] int amount = 100) =>
    $"healed {target.Name}";
```

Typed arguments (players, `~` positions, items, durations, `@p`/`@a`/`@e`), `/help` and tab completion come with it.
Every command has a permission node (`<mod>.command.<name>`) at its level.
`Permissions.Register("mymod.fly", PermissionLevel.Everyone)` and `Permissions.Has(player, "mymod.fly")` add your own
nodes, which admins grant to groups in `kiln/config/permissions.json`: [Permissions](/kiln/wiki/permissions). If one mod
registers two chat commands with the same name, the later one wins, and since 0.2.0-dev.33.31 `kiln.log` names both
places.

Two more things for command authors. `Arg.Suggest((prefix, source) => names)` (0.2.0-dev.32.17) gives an argument live
suggestions: Kiln asks your mod each time a player completes the word (chat Tab completion, the Commands page), so changing
names complete without registering again, and any word is still accepted, unlike `Arg.Choice`. Kiln reads the whole list you
return, so slow code there holds up the tick. Since 0.2.0-dev.32.16 a command name or alias may start with one `/`, for
`//set`-style commands, with the same typed parsing, help, completion and permissions: check `Commands.DoubledPrefixAvailable`.

A command that takes a password, a PIN or another secret should say so, so that players' Kiln clients keep no line of it
in their chat history or chat log (0.2.0-dev.32.24, mod API 0.2.48):

```csharp
public override void OnLoad() =>
    Commands.Register("login", ctx => Accounts.Login(ctx.Source.Player, ctx.Arg(0)), usage: "<password>").Sensitive();

[Command("vault open", Sensitive = true)]       // on a RegisterAll command: the whole command
public string Open(int pin) => Vaults.Open(pin);
```

`CommandInfo.Sensitive` reads the mark. It changes nothing on the server: the command runs, replies and logs as before.
The server tells each player's client the sensitive commands that player may use. A client on an older Kiln, or a server
without Kiln, knows only its built-in list (`/login`, `/password`, `/register`, `/auth`).

## Saved data

```csharp
if (!Capabilities.Is("kiln.saves")) return;
var ledger = WorldData.Get<Ledger>("ledger");             // saved with the world
var wallet = PlayerData.Get<Wallet>(steamId, "wallet");   // per player, online or not
EntityData.Set(chest, "owner", new Owner { Name = name }); // follows one entity

var who = CharacterData.KeyOf(player.Entity);
var standing = CharacterData.Get<Standing>(who, "standing");   // this world, this character
var perks = CharacterData.Carried.Get<Perks>(who, "perks");    // goes with the character
```

Change the objects in place. They save with the world and survive a reload. `PlayerData` is per Steam id, not per character. See
[Per-character progress](/kiln/wiki/multiplayer#per-character-progress).

## Other mods

- **Dependencies**: in the manifest, with version ranges.
- **Messages**: `Mods.Send("other-mod", "method", payload)`, received with `Context.Messages.On("method", m => ...)`.
- **Shared APIs**: put your API in its own assembly and list it in `exports`.
- `Mods.All`, `Mods.IsLoaded(id)`, `Mods.Get(id)`: every mod and its state.

### Community libraries

Community libraries are on by default in 33.8. A mod can offer a typed API to another
mod or register a game function that others can call and hook. The
[Community libraries guide](/kiln/wiki/community-libraries) covers setup, the older 33.7
opt-in, the provider template and two examples you can build.

`GameFunctions.All()` lists the actions Kiln and loaded mods already offer. If yours is missing,
[Extend Kiln](/kiln/wiki/share-a-game-function) shows how one server mod hooks it and a second mod reads the
result through a contract.

### Share a function with an EMF Lua mod

The PriceBoard sample shows how C# and Lua can cooperate in the same world. The C# mod registers
`api.quote` with `Context.EmfLua.Provide` and creates `events.quoted` with `Context.EmfLua.Hook`.
The mod ID becomes part of both names. Only members the author chooses to expose are visible to Lua.

A Lua script running in Kiln's bundled host can call `emf.libraries.call` during its tick. Pass the
current world, `"priceboard:api.quote"`, major version 1, a table such as `{quantity = 3}` and a
callback. A successful return means the request was queued. The callback receives the quote on
a later tick. At five gold per item the caller gets a total of 15.

Other scripts can use `emf.libraries.subscribe` to hear `priceboard:events.quoted`. The sample
shares who requested a quote with listeners and sends the price only to the caller. The C# handler
must validate every request. A script ID cannot establish player identity. Calls stay on the
same host or client and never cross the network. Check that `emf.libraries` exists before using it.

## Services

Each part of the game is a service. List the ones you use in `KilnServices`:

| Service | For |
|---|---|
| Players, Chat | who's online, [chat](/kiln/wiki/chat), commands, [progression](/kiln/wiki/progression) |
| Rules | [a player's own rules](/kiln/wiki/player-rules) |
| Items, Spawn, World | [inventories](/kiln/wiki/inventory), [player storage](/kiln/wiki/player-storage), [spawning](/kiln/wiki/spawning), positions, teleport |
| Combat, Gameplay | health, damage, deaths; interactions, crafting, loot, zones |
| Time, Settings, Saves | time, weather, world settings, saved data, backups |
| Content | [data packs](/kiln/wiki/data-packs), [game data](/kiln/wiki/game-data), [the game's own texts](/kiln/wiki/languages#the-games-own-texts) (29.18) |
| Creatures, Abilities | [creatures](/kiln/wiki/creatures), [abilities](/kiln/wiki/abilities), [gems](/kiln/wiki/gems) |
| Skills, Quests | [talents](/kiln/wiki/talents), [quests](/kiln/wiki/quests), [NPCs](/kiln/wiki/npcs) |
| Build, Terrain, Queries | [world edits, terrain overlays and questions about the world](/kiln/wiki/world-edits), [big edits, previews and water](/kiln/wiki/build-edits) |
| Stations | [production stations and bases](/kiln/wiki/stations) (29.15; `Blocks` gives them too) |
| Permissions | [permission nodes and groups](/kiln/wiki/permissions) |
| CreatureControl | [who drives a creature's body](/kiln/wiki/creature-ai#creature-control) |
| Ui, Client, Network | [game UI](/kiln/wiki/game-ui), [looks and themes](/kiln/wiki/ui-looks), [multiplayer](/kiln/wiki/multiplayer), [channels](/kiln/wiki/network) |
| Visuals | [visual overrides and transmog](/kiln/wiki/visuals) |
| Assets, Audio | [icons and textures](/kiln/wiki/assets), [sounds](/kiln/wiki/sounds) |
| Blocks, Vfx | [building blocks](/kiln/wiki/blocks), [screen effects](/kiln/wiki/screen-effects) |
| Camera, Map | [camera control](/kiln/wiki/camera), [map menus and markers](/kiln/wiki/map) |
| Pets, Taming | [pets](/kiln/wiki/pets), [taming](/kiln/wiki/taming) |
| Replication | [sidecars, watching and stand-ins](/kiln/wiki/replication) |

The SDK writes the mod API it built your mod with as `"apiVersion"`, so an older Kiln refuses the mod instead of
failing at a missing call. To keep older servers working, set a lower one: [Versions](/kiln/wiki/manifest#versions).
Mods built for older APIs keep loading unchanged.

## When a call cannot work

Since 0.2.0-dev.27 every service answers the same way (mod API 0.2.2):

| What happened | What you get |
|---|---|
| the game refused (the player left, the slot is full) | a result with `Ok == false` and a `Reason` |
| your argument is wrong (unknown id, out of range) | an `ArgumentException` |
| the capability is off (service not loaded, this game build lacks it, wrong side) | a `KilnUnavailableException` naming the capability |

```csharp
if (!Capabilities.Is("items.equip")) return "not on this server";
EquipResult r = await Items.Equip(player, from);
if (!r.Ok) return $"not equipped: {r.Reason}";
return "equipped";
```

`KilnUnavailableException` is still a `NotSupportedException`, so an existing `catch` keeps working. Capability rows
are there from the first tick: session rows are pending until a server world runs, and a service whose native part is
missing lowers its features and takes that back when the part appears. `kiln/state/capabilities.json` lists them.
Results are kiln results (`IKilnResult`, with `Ok` and `Reason`), and the analyzers warn about one nobody reads and a
capability nobody checks ([KILN120 and KILN121](/kiln/wiki/lint#c-analyzers)). Members carry what they need
(`[RequiresCapability]`, `[ServerOnly]`, `[TickThreadOnly]`, `[AnyThread]`).

<a id="built-waiting-for-a-game-test"></a>

### Game builds and live changes

A capability can be off on a game build Kiln has not measured it on. `Capabilities.Is` says whether it is on;
`Capabilities.Why` and kiln.log give the reason. An unverified game version asks before loading mods; a dedicated
server warns and continues under the default policy. See [After a game update](/kiln/wiki/install#after-a-game-update).
The release notes describe the evidence for each feature.

**The Gate** tracks a mod's live changes: values it holds or writes on creatures, characters, gear and the world.
They are saved with the world and normally undone when the mod is removed, unless the mod asks to keep them.
An offline player's change waits until that player joins; a mod that fails to load has its saved values set aside for
the session, not reverted. A hot reload keeps the mod's holds and writes, and a later removal still puts them back.
A mod built for mod API 0.2.33 or later is Gate generation 1; `"gate": 1` in the manifest declares it explicitly.

## Weather

```csharp
if (!Time.WeatherChoiceAvailable) return;
WeatherResult w = await Time.SetWeather("rain", TimeSpan.FromMinutes(10));
if (!w.Ok) Log.Warn(w.Reason ?? "weather change refused");
```

New in 0.2.0-dev.27 (service Time). `Time.SetWeather` starts a weather phenomenon by its name, on every weather layer
that has one of that name, or on one layer; `"none"` is a clear sky. The game runs the change, with its fades, and tells
every player's game. `Time.WeatherPhenomena` lists the names, `Time.Weather` the layers, and `WeatherChangedEvent`
reports every change, the game's own rolls too (`ByKiln` tells them apart). Capability `time.weather_choose`. A hold
without a duration lasts until you call `Time.ReleaseWeather()` or the server restarts. The sample `SkyControl` uses it.

Since 0.2.0-dev.33.34 a mod can also ask how windy it is at one place: `Time.KilnWindAt(position)` in the server world,
on the tick thread (capability `time.wind`). It returns a `KilnWind?` with a `Strength` from 0 to 1, a word for it and a
direction. The game itself has no wind, so trees and grass do not follow this number. Not seen in a real game yet.

## Native APIs

[Hooks and patches](/kiln/wiki/hooks) explains how to check build support and use Kiln's shared registry.
From dev.33.7, these APIs work without a manifest flag.
