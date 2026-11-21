---
title: "Steam messages: your own peer-to-peer traffic"
nav: "Steam messages"
description: "SteamMessages in Kiln.Network: a mod's own Steam networking messages between game processes, on Steam channels it leases, beside the game's connection."
status: "partial"
updated: "2026-11-21"
---

> **New in 0.2.0-dev.30.2 (mod API 0.2.13).** In this release only Kiln's own ShroudForge interpreter
> ([kiln mode](/kiln/wiki/kiln-mode)) may open a lease: `SteamMessages.Open` answers `NotPermitted` for every other
> mod. `SteamMessages.Status` works for all. The API is documented here so your code is ready when leases open to mods.
> Tested with Kiln's host tests and two game processes over a stand-in Steam library, not yet with real Steam.

Most mods should talk over a [channel](/kiln/wiki/network): it rides on the game's own connection, Kiln checks who
has the mod, and the server is always one end. Steam messages are for the rare mod that needs Steam's own
peer-to-peer messages instead: between two game processes that know each other's Steam id, on Steam message channels
the mod leases from Kiln. It works in a player's game (the player's Steam) and on a dedicated server (Steam's game
server side).

- **Separate from the game's connection.** These messages go through neither the game's session nor Kiln's channels,
  and Kiln's join check doesn't see them.
- **Steam does the transport.** Kiln makes one Steam call per send or receive. Nothing is buffered: a message waits in
  Steam's queue for its channel until someone receives it.
- **The game keeps running Steam.** Kiln never starts, pumps or shuts down Steam; it uses the Steam the game has.
- **Treat every message as untrusted.** All you know about a sender is its Steam id. Check sizes and contents before
  you use them.

## Ask first

`SteamMessages.Available` is true when this Kiln has the calls, the capability `net.steam_messages` is not off, and
Steam is ready now. `SteamMessages.Status` is a snapshot that never throws.

| Row | Why |
|---|---|
| `available` | Steam was found ready in this process |
| `pending` | Kiln found what it needs in the game's Steam library, and no call has found Steam ready yet (early in the start). `Open` works already |
| `symbol-missing` | a function Kiln needs is missing from the game's Steam library; the row names it |
| `service-missing` | the game's Steam library isn't loaded, or Kiln.Network did not start |
| `policy` | Kiln started in safe idle |

When the row is off, `SteamMessages.Open` throws `KilnUnavailableException` naming `net.steam_messages`.

## In C#

`SteamMessages` is in Kiln.Network (`Network` in `KilnServices`). Every member works from any thread and never
waits.

```csharp
private SteamMessageLease? _lease;
private readonly byte[] _buffer = new byte[SteamMessages.MaxMessageBytes];   // never drops a message for size

var r = SteamMessages.Open(firstChannel: 7100, lastChannel: 7101, answerSessions: true);
if (!r.Ok) { Log.Info(r.Reason); return; }                  // NotPermitted, Taken, ...
_lease = r.Lease!;
_lease.SetAcceptPolicy(SteamAcceptMode.Listed, new[] { friendSteamId });

var sent = _lease.Send(friendSteamId, 7100, payload);          // reliable by default
if (!sent.Ok) Log.Info($"{sent.Refusal}: {sent.Reason}");

// in a tick: take what waits on the channel, one message per call
while (_lease.Receive(7100, _buffer) is { Ok: true } got)
    Handle(got.Message.Sender, _buffer.AsSpan(0, got.Message.Length));

_lease.Dispose();                                              // or let the mod's unload close it
```

| Member | Does |
|---|---|
| `SteamMessages.Status` | Steam ready or not, this process's Steam id (`LocalSteamId`), the accept policy in force, sessions accepted and refused since the start |
| `SteamMessages.Open(firstChannel, lastChannel, answerSessions = false)` | a lease on Steam channels `firstChannel` to `lastChannel`, inclusive |
| `lease.Send(steamId, channel, data, flags = Reliable)` | one message, up to 524,288 bytes; `SteamResult` is Steam's own answer (1 = OK) |
| `lease.Receive(channel, buffer)` | takes at most one message off the channel: `Sender`, `Channel`, `Length`, `Reliable` |
| `lease.Accept(steamId)` | accepts a pending session with one Steam id by hand |
| `lease.SetAcceptPolicy(mode, steamIds = null)` | who may start a session (the session lease only) |
| `lease.Dispose()` | closes the lease; twice is fine |

Results have `Ok`, `Reason` and `Refusal`. `Send` and `Receive` results are structs, so the message path allocates
nothing.

## Leases

A lease is a range of Steam message channels, first to last inclusive, in 0 to 65535. It belongs to the mod that
opened it.

- Leases never overlap, across every mod and Kiln itself. At most 16 are open in the process
  (`SteamMessages.MaxLeases`). An overlap answers `Taken`, and names the other mod when it is one.
- Sends and receives name a channel inside the lease.
- A lease closes at `Dispose()` or when its mod unloads. A closed lease answers `LeaseClosed` and calls no Steam
  function.
- Nothing to declare in `kiln.mod.json`; `side` as your mod needs.

## Who may start a session

Steam asks before a new peer may message this process (a session request). One lease in the process, opened with
`answerSessions: true`, answers those requests with its accept policy:

| `SteamAcceptMode` | Means |
|---|---|
| `None` | answer no request; Steam times it out. The default, and what closing the session lease sets |
| `Any` | accept every Steam user |
| `Listed` | accept only the listed Steam ids, at most 256 (`SteamMessages.MaxListedIds`) |

- `None` is in force at once, also before Steam is ready. `Any` and `Listed` need Steam ready: before that they
  answer `SteamNotReady` and change nothing, so set them again later.
- Steam accepts a session with a peer this process sent to first, so a mod that only talks to peers it messaged needs
  no session lease. `Accept(steamId)` on any lease accepts one pending request by hand.
- `Any` lets every Steam user reach your mod. Prefer `Listed`.

## Send and receive

- **Send flags** (`SteamSendFlags`): `Unreliable`, `Reliable` (the default) and `RestartBrokenSession` (a session
  that failed is opened again instead of failing every later send), alone or together.
- **Receive** answers `NoMessage` when nothing waits: call it from your own loop, a tick or a task, until it does.
  Nothing calls you. A message bigger than your buffer, or one with no sender, is taken off the queue and dropped
  (`Dropped`); a buffer of `SteamMessages.MaxMessageBytes` never drops for size.
- **Steam not ready** (early in the start, or Steam not running): calls answer `SteamNotReady` and send or take
  nothing.
- **At exit** every call answers `ClosedForExit` from the moment Kiln's exit begins.

## Refusals and exceptions

| Case | Answer |
|---|---|
| the row is off, or this Kiln has no Steam messages | `Open` throws `KilnUnavailableException` (a `pending` row does not) |
| a bad argument: first above last, a channel outside the lease, a Steam id of 0, too many bytes, unknown flags, ids with a mode other than `Listed`, more than 256 ids, an id of 0 | `ArgumentException`, before anything reaches Steam |
| `SetAcceptPolicy` on a lease opened without `answerSessions` | `InvalidOperationException` |
| `Open` from a thread of your own, outside mod code | `InvalidOperationException` |
| this Kiln does not open Steam leases for your mod | `Ok = false`, `NotPermitted` |
| the channels overlap a lease, a session lease is open already, or 16 leases are open | `Ok = false`, `Taken` |
| Steam not ready | `Ok = false`, `SteamNotReady` |
| the game is exiting | `Ok = false`, `ClosedForExit` |
| the lease is closed | `Ok = false`, `LeaseClosed` |
| a Steam call faulted | `Ok = false`, `Fault` (kiln.log has one line per kind) |
| `Send`: Steam's answer was not OK | `Ok = false`, `SteamRefused`, `SteamResult` set |
| `Receive`: nothing waits | `Ok = false`, `NoMessage` |
| `Receive`: too big for the buffer, or no sender | `Ok = false`, `Dropped` |
| `Accept`: Steam said no | `Ok = false`, `SteamRefused` |

## Native mods (C)

In `kiln_net.h`, service `kiln.net` v1. The members are appended to `KilnNetApi`; check `header.size >= 184`
before calling them.

| Member | Answer |
|---|---|
| `steam_status(KilnSteamMessagesStatus*)` | a snapshot; `KILN_OK` also when Steam is not ready (the flags say what there is) |
| `steam_open(owner, const KilnSteamMessagesOpen*, KilnHandle* lease)` | a lease on `[first_channel, last_channel]`; flag `KILN_STEAM_OPEN_SESSIONS` makes it the session lease |
| `steam_close(lease)` | idempotent; close your leases before your mod unloads |
| `steam_maintain(lease, const KilnSteamAcceptPolicy*, KilnSteamMessagesStatus* out)` | the session lease's accept policy (`KILN_STEAM_ACCEPT_NONE`, `ANY`, `LISTED`) |
| `steam_send(lease, peer, data, len, channel, flags, int32_t* steam_result)` | one message; flags 0, 8, 32 or 40; `*steam_result` is Steam's EResult |
| `steam_receive(lease, channel, buffer, cap, KilnSteamMessageInfo*, uint32_t* got)` | `*got` 0 or 1 |
| `steam_accept(lease, peer, uint32_t* accepted)` | a pending session accepted by hand |

Records, `size` first and set by the caller: `KilnSteamMessagesStatus` 48 bytes, `KilnSteamMessagesOpen` 16,
`KilnSteamAcceptPolicy` 24, `KilnSteamMessageInfo` 24. Status flags: `KILN_STEAM_MSG_AVAILABLE`, `SERVER_IFACE`,
`IDENTITY`, `REGISTERED`, `LEASED`, `CLOSED_FOR_EXIT`. `KILN_STEAM_MESSAGE_MAX` is 524,288. Errors:
`KILN_ERR_INVALID_ARGUMENT`, `KILN_ERR_NOT_FOUND` (no such open lease), `KILN_ERR_UNAVAILABLE` (Steam not ready,
the process exiting, or an owner that may not open a lease), `KILN_ERR_INTERNAL` (a Steam call faulted),
`KILN_STEAM_ERR_INVALID_DATA` (210: a received message was dropped).

The full reference, with the order of refusals for each member, is `docs/kiln/services/net-steam-messages.md` in
Kiln's repository on [GitHub](https://github.com/frostdev-ops/kiln).

## Tested

Host tests cover leases, the accept policy and its answers, sends and receives, accept by hand, faulting Steam calls
and exit, also from several threads at once; C# tests run the C# side against a stand-in of the native service. Under
Wine and on Windows, two processes exchanged messages over a stand-in Steam library. In the test kit the row is
offline: `Available` is false and `Open` throws. Not yet: real Steam, in a player's game or on a dedicated server.

Steam interface lookup and the session-request answer adapted from ShroudForge by bonsaibauer (MIT).
