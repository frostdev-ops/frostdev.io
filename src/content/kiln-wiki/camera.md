---
title: "Camera control"
nav: "Camera"
description: "Play a camera path, follow an entity, change the lens or add a shake on a player's screen, or hold a stock camera mode: from a client mod, or from the server for players who run Kiln."
status: "works"
updated: "2026-12-27"
---

> **New in 0.2.0-dev.31 (dev.31+, mod API 0.2.17).**

A camera request is a **lease**. One lease wins per player and kind of camera, it lasts at most its `Duration` (1 ms to
120 s, 10 s when you leave it out), and your mod updates or ends it. There are three ways to ask:

| You want | Call | Runs | Who sees it |
|---|---|---|---|
| A stock camera mode held on a player | `Camera.SetMode(player, mode, duration)` | server | every client, vanilla ones too |
| A render-only camera for this game's own player: path, follow view, lens, shake | `Camera.SetLocal(request)` | client mod, on the client world's thread | that player's own game |
| The same, asked by the server for one player | `Camera.Set(player, request)` | server, on the tick | players whose client runs Kiln with the camera channel |

A render-only camera changes what is drawn and nothing else: the player's aim, input camera and movement stay as they are.
A vanilla player only ever gets stock mode locks, never a pose, lens, follow view or shake: a visual request for one is
refused (`RequiresKilnClient`), never silently turned into something else.

Add `Camera` to `KilnServices` (and `Client` for `Client.Post`, `Chat` for commands).

## A stock mode, from the server

```csharp
var result = await Camera.SetMode(player, CameraMode.PlayerCameraBuildingFirstPerson, TimeSpan.FromSeconds(5));
if (result.Ok) _lease = result.Lease;     // the server holds it: no client sends an acknowledgement
else Log.Warn($"{result.ReasonCode}: {result.Reason}");

// later: give the camera back. The game's next writer decides what shows.
await Camera.End(_lease);
```

`Ok` here means the server's state holds the mode (`CameraCommitScope.ServerState`), not that a client drew it. The lock
is renewed every server step while the lease lives. Other stock modes may be refused by the game's own rules for the
player's state.

## A path, a follow view, a lens, a shake

A request is a `CameraOverride` with at least one part: `Path` **or** `Profile` (or neither), plus `Lens` and/or `Shake`.

```csharp
using System.Numerics;
using Kiln;

private CameraLease _lease;

// On a game client, on the client world's thread: Client.Tick, or Client.Post(() => _ = PlayPath());
private async Task PlayPath()
{
    var view = Camera.GetVisual();                       // the camera the newest frame was drawn with
    if (!view.Ok || view.Snapshot is null) return;
    var start = view.Snapshot.Pose;
    var path = new CameraPath([
        new CameraKey(TimeSpan.Zero, start),
        new CameraKey(TimeSpan.FromSeconds(2), new CameraPose(
            new WorldPosition(start.Position.X + 2, start.Position.Y, start.Position.Z), start.Rotation)),
    ]);
    var result = await Camera.SetLocal(new CameraOverride(Path: path, Duration: TimeSpan.FromSeconds(3),
        Blend: new CameraBlend(TimeSpan.FromMilliseconds(200), TimeSpan.FromMilliseconds(300))));
    if (result.Ok || result.MayHaveApplied) _lease = result.Lease;
    else Log.Warn($"{result.ReasonCode}: {result.Reason}");
}

// A follow view: 8 m from a point 3 m above the entity; the player keeps turning the view
var follow = new CameraOverride(
    Profile: new CameraProfile(Follow: pet, Distance: 8f, OffsetLocal: Vector3.Zero, OffsetWorldY: 3f),
    Lens: new CameraLens(75), Duration: TimeSpan.FromSeconds(60));
await Camera.SetLocal(follow);          // on the client, or, from the server:  await Camera.Set(player, follow);
```

- **Path.** 1 to 256 keys; the first at time zero, the rest later, whole milliseconds, none after the duration. Positions
  move in straight lines, orientations the short way round, and the camera holds the first and last key. No splines, no
  looping. Keys may carry their own field of view (all or none).
- **Follow view.** `Follow` is the entity (`EntityId.None` is the local player), `Distance` 0.25 to 200 m from a pivot that is
  `OffsetLocal` (in the target's axes) plus `OffsetWorldY` above it. `RotationMode`: `FreeOrbit` (the player turns the view),
  `FollowHeading` (the target's heading, yaw only, turned by `Rotation`) or `FixedWorld`. It follows one completed client step
  behind. A target the client doesn't have is refused `TargetUnavailable`; one that disappears ends the lease `TargetLost`.
- **Lens** 5 to 160 degrees. **Shake** moves the camera without turning it: at most 0.5 m, 0.1 to 30 Hz, equal seeds give
  equal shakes.
- **No collision.** An authored camera can go through terrain and buildings. Every key and derived position must stay
  within 250 m of the local player.
- **`Blend`** fades in from what was on screen and out toward the game's view (smoothstep); both together fit in the duration.
- `CameraPose.LookAt(position, target, up)` builds an orientation, and `CameraVisualSnapshot.Project` puts a world point on
  that frame's screen.

## A follow camera for flying

Since 0.2.0-dev.33.28 (experimental, `KILNX038`) a follow profile can move with its target's own speed and turns. The
player's game works it out in every frame, so one `Camera.Set` is enough for a whole flight.

```csharp
using System.Numerics;

if (!Capabilities.Is("camera.server") || !Capabilities.Is("camera.remote")) return;
var air = new CameraProfile(flyer, Distance: 8, OffsetLocal: Vector3.Zero, OffsetWorldY: 2,
    Collision: CameraCollisionPolicy.Closer)
{
    BySpeed = [new(0, -1), new(20), new(45, 2.5f, 14)],     // speed, metres added, degrees added to the view
    Lead = new CameraLead { Seconds = 0.12f, MostMetres = 4 },
    Tilt = new CameraTilt { DegreesPerTurnRate = 4f / 90, MostDegrees = 5 },
};
var result = await Camera.Set(rider, new CameraOverride(Profile: air, Duration: TimeSpan.FromSeconds(120)));
if (!result.Ok) Log.Warn(result.Reason ?? "camera request refused");
```

`Camera.Kick` pushes the view once, for a wing beat or a hit. A player whose Kiln is older sees the profile without
these parts.

## Update, end, watch

- `Camera.Update(lease, replacement, timing)` replaces the **whole** request. `CameraUpdateTiming.Preserve` keeps the
  clock, `Restart` starts again (renew a long scene this way: the maximum is 120 s).
- `Camera.End(lease)` lets go; a visual lease blends out first. Ending an ended lease is fine (`AlreadyEnded`).
- `Camera.Changed` reports `Applied`, `Updated` and `Ended` with a `CameraEndReason` (`Expired`, `TargetLost`, `PlayerLeft`,
  `WorldStopped`, `Superseded`, `SafetyRejected`, `OwnerRetired` ...). Keep your lease when the result is `Ok` or
  `MayHaveApplied`, and forget it when `Changed` ends it.
- A second `Set` by the same mod is `AlreadyOwned`: use `Update`. When another mod holds the camera, your request needs a higher
  `Priority` (-1000 to 1000) than theirs: an equal or lower one answers `Busy`, a higher one ends their lease (`Superseded`).
- Decide by `ReasonCode`, never by the text. A malformed request throws `ArgumentException`; a part whose capability is
  off throws `KilnUnavailableException` naming the row.

## Server-driven views for Kiln clients

`Camera.Set` with visual parts needs `camera.remote`. The server opens the `kiln.camera` channel (optional: vanilla and
older clients still join). A guest whose client runs Kiln says which camera parts it has, the server's request carries
a binding and the lease's revision, and `Ok` comes only once a frame of that client was drawn with it
(`CameraCommitScope.ClientFrame`).

- **No answer in 3 s** is `TransportTimeout` with `MayHaveApplied` and the client lets go on its own. A client also lets go when
  the lease runs out, when the server's heartbeat stops for 3 s, or when the connection or world ends.
- **Before Kiln has decided a player is vanilla** (up to the join handshake timeout, 20 s by default) a request is refused
  `Negotiation`; afterwards `RequiresKilnClient`. A client without a part the request needs answers `ClientCapability`.
- **Ask first:** `Camera.GetCapabilities(CameraEndpoint.Remote, player)` lists the parts a player's client offered.
- At most 10 requests a second to one player.
- A host's own player goes through a local queue, with no packet.

## Pick under the cursor with a visual camera

For an overhead building preview, use the view that drew the picture. The player's crosshair can still point
ahead while the picture looks straight down. A map click has its own orthographic coordinates too.

Take a fresh `Camera.GetVisual()` snapshot with the cursor and the picture rectangle in one render callback.
Skip a failed read, a minimized or zero-sized viewport, or a change of camera frame or client world during
sampling. With the resulting `view`, call `view.PickRay(pixel, viewportOrigin, viewportSize)`. This calculation
works on any thread for perspective frames. Use the map canvas API for the 2D map.
It leaves the camera, aim and loaded terrain alone.

For example, a 1920 × 800 picture centred on a 1920 × 1080 display has its top-left corner at (0, 140).
The cursor at (960, 540) points straight down the camera's forward axis. The cursor at (960, 100) is in
the upper bar and returns no ray.

- Give all three inputs in surface pixels, X right and Y down. `RenderFrameEvent.Width`/`Height` and
  `UiDraw.Pointer` are already in surface pixels (do not multiply them by `RenderFrameEvent.Scale`). Apply UI
  scaling once if the cursor is in logical units. Add half a pixel on both axes only when converting integer
  pixel indices to their centres. A pixel from `view.Project` is ready to use.
- A ray exists from the left and top edges up to, but excluding, the right and bottom edges. Outside returns
  `null`. An invalid perspective view (including zero or negative field of view), non-finite coordinate or width
  or height outside `(0, 32768]` throws `ArgumentException` — guard zero dimensions before calling from a render
  handler.
- `Origin` is the rendered camera position. `Direction` is a double-precision unit offset in world axes.
  `ray.At(d)` gives a point `d` metres along it. Use `ray.NearMetres < d && d <= ray.FarMetres` for the
  visible part. The distances to those planes increase toward the corners.

For a local host, use `context.Scheduler.Post` to ask `Queries.RaycastVoxels` on the server tick between
steps. Step each segment safely below `Queries.MaxRayLength` (for example 250 m) so float narrowing at large
world coordinates cannot exceed 256 m. Keep a failed read (`NotLoaded`, `BudgetExceeded`) separate from a clear
segment (`Hit == null`). A joined client needs its server mod to handle the request. Send a preview back to the
client thread with `Client.Post` on the host. Discard work if the request, cursor, viewport, camera pose or
lens, camera owner, `Frame`, `SessionGeneration`, client world or server world changed so a stale reply never
clears or overwrites a newer preview. Keep the two world counters separate. The server still checks the player's
reach, permissions and the complete edit before accepting a change.

## Checking what works

Capability rows: `camera.server_mode`, `camera.local_pose` (path), `camera.local_profile`, `camera.local_fov` (lens),
`camera.local_shake`, `camera.rendered_snapshot` (`GetVisual`) and `camera.remote`. `KilnHarness.Camera` in Kiln.TestKit
records requests and models lease ownership, priorities and change order; it draws nothing and doesn't model the wire.

The `CameraSample` in the Kiln repository has admin commands `camera-mode` and `camera-mode-off`, local console commands
`camera-lens`, `camera-path` and `camera-local-off`, and a riding view for a large mount.
