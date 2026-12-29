---
title: "Drawing on screen and in the world"
nav: "Drawing"
description: "Run code every frame and draw over the game: shapes, text and images in pixels, markers and labels at world positions, and outlines on entities with the game's own highlight."
status: "works"
updated: "2026-12-29"
---

> **New in 0.2.0-dev.16.**

A client mod can subscribe to `RenderFrameEvent` and draw through it. It comes once per frame, on the game's render
thread.

```csharp
[Subscribe]
private void OnFrame(RenderFrameEvent e)
{
    e.Draw.Text(10, 10, $"{e.Fps:F0} fps");
    if (!e.Camera.Valid) return;                     // main menu, loading screen
    e.World.Marker(_home, Color.Orange);
    e.World.Label(_home, $"Home {e.World.DistanceTo(_home):F0} m");
}
```

## What you can draw

- **`e.Draw`, in pixels** from the top left: lines, rectangles, circles, triangles, polygons, arrows, text, and PNG
  images from your mod (`Ui.LoadImage("pin.png")`) or the game's item icons (`Ui.ItemImage(item)`, 0.2.0-dev.29.15).
  Since 0.2.0-dev.29.16 `ImageTrimmed` draws an image without its transparent margin and `ImagePart` a part of one (a
  sprite sheet's cell). Multiply sizes by `e.Scale`, the UI scale.
- **`e.World`, at world positions** in metres: markers, labels, icons, lines, boxes and rings. Since 0.2.0-dev.31 it draws
  nothing while one of the game's menus covers the world; `e.WorldOverMenus` takes the same calls and draws over menus too
  ([details](/kiln/wiki/station-menus#draw-over-the-games-menus)). Points behind the camera
  aren't drawn; lines, boxes and rings are cut at the screen's edge. `ToScreenClamped` puts an off-screen point on the
  edge of the screen, so you can draw an arrow towards it.
- **`e.Camera`**, the game's camera this frame: position, heading (0 is north), pitch, field of view, and `Pivot`,
  about where the character's head is. `Render.Camera` reads the latest one from any thread.

Your drawing sits over the game's picture, its HUD and menus, and under Kiln's own windows, HUD lines and toasts. It
goes away when your mod unloads.

Since 0.2.0-dev.33.43 `e.PlayHud` and `e.World` should draw nothing while the player has **Hide HUD** on. `e.Draw` and
`e.WorldOverMenus` still draw, so check `e.HudHidden` there ([Hide HUD](/kiln/wiki/game-ui#hud-toasts-and-keys)).

Since 0.2.0-dev.32.2, `RenderDraw.GameText(x, y, text, GameTextStyle, size, align)` draws text in one of the
game's styles. `UiDraw.CharacterPreview` and `RenderDraw.CharacterPreview` draw a preview created by
`Ui.CreateCharacterPreview` (with `UiCharacterPreview.Rotation` for turntable yaw and
[visual overrides](/kiln/wiki/visuals) resolved automatically since 0.2.0-dev.32.30). For the game-look widgets and the 32.9 UI kit, see
[Game UI](/kiln/wiki/game-ui#the-game-look-and-ui-kit).

## Your own pictures and faces

Kiln's overlay draws all of these on the client only.

- **Render textures** (0.2.0-dev.32.14, `Render.TexturesAvailable`). `Render.CreateTexture(width, height)` gives your mod a
  GPU picture of its own (1 to 4,096 a side). `texture.Capture(area)` copies the picture the game presents (the 3D view with
  the game's HUD and menus, never Kiln's own overlay) into it at the next overlay frame, and `CaptureEvery(interval)` repeats
  it (16 ms to an hour) until `StopCapturing`. Draw `texture.Image` anywhere a `UiImage` draws, over any four screen corners
  with `RenderDraw.ImageQuad`, or on a plane at a world position with `WorldDraw.Image` (drawn over the game's picture, not
  hidden by the world; check `Render.WorldImagesAvailable`). A refused capture returns a reason and never throws. The capture
  is always the player's own view: there is no second camera and no texture on a game model. At most 4 captures a frame.
  Kiln tested 16 textures and 256 MiB a mod (64 and 512 MiB in all); since 0.2.0-dev.33.42 more is not refused, the log
  says once which mod is past it. Textures end when you dispose them, your mod unloads or the client world changes.
  Since 0.2.0-dev.33.3 `CaptureWorld` and `CaptureWorldEvery` take the world before the game draws its HUD, and
  `Render.DrawSurface` puts a texture on a rectangle in the world that whatever stands in front of it hides: a screen on a
  wall, a portal, a window. Check `Render.SurfacesAvailable`; see
  [Kiln.Ui](https://frostdev.io/kiln/api/api/services/Kiln.Ui.html).
- **A picture of your own** (0.2.0-dev.33.42, `Render.TexturesUploadAvailable`). `Render.CreateTextureFromPng`, or
  `SetPng` and `SetPixels` on a render texture, put your PNG or RGBA pixels on it, with transparency and mipmaps, for
  posters, frames, signs and slideshows. With `Render.DrawSurface` it hangs in the world behind whatever stands in front.
  Read a big PNG on a worker. Not seen in a game yet. See [Kiln.Ui](https://frostdev.io/kiln/api/api/services/Kiln.Ui.html).
- **Translucent faces in the world** (0.2.0-dev.32.16, `Render.FacesAvailable`). `Render.CreateFaces(faces, options)` gives a
  batch of four-sided `WorldFace`s (a corner, two edges and a colour each), drawn at every frame until you dispose it, in one
  GPU draw. `WorldFaceOptions.Depth` decides how they meet the scene: `Tested` (hidden where the scene is nearer),
  `TestedOrPlain` or `Plain`. `SetFaces` replaces them and `SetOptions` moves or hides the batch. Limits: 131,072 faces a
  batch, 64 batches a mod. Check `Render.FaceDepthAvailable` before relying on `Tested`. A surface preview from the server
  ([Big edits](/kiln/wiki/build-edits#a-surface-preview-for-a-client)) is made for this.
- **Know when the game is done with an image** (0.2.0-dev.32.17, `Render.GpuFramesAvailable`). If you fill one of the game's own
  UI images yourself and reuse it, such as a map tile, save `Render.GpuFrames.Next` each frame you draw it and refill it once
  `Render.GpuFrames.IsFinished(saved)` is true. Always refill the whole image, and refill only a few images a frame: if the
  game runs out of upload memory it can queue the copy and crash.

## Circles on the ground

Since 0.2.0-dev.33.27 (mod API 0.2.73) `Render.CreateRings` marks where a ball around a point meets what the game drew: a
brush, a tool's reach, an area. The line lies on the ground, runs up slopes and follows bumps. It needs one of the game's
upscalers (DLSS, FSR and so on), and it paints characters and furniture inside the ball too.

```csharp
using System.Numerics;

// client
WorldRingBatch rings = Render.CreateRings(
    [new WorldRing(Vector3.Zero, 4f, new Color(255, 200, 90, 230), width: 3, fill: 0.12f)],
    new WorldRingOptions { Origin = at }, displayName: "Brush");
// rings.CanDraw says whether the last frame could draw it; rings.Dispose() removes it
```

## Rules of the render thread

- Don't touch the game from the handler. Read what your mod keeps, and use `Client.Post` to act on the game.
- Don't keep `e`, `e.Draw` or `e.World`: they're reused next frame, and drawing outside the handler does nothing.
- Keep it fast: a handler gets 2 ms per frame. One that's over that in most frames, takes 100 ms three times, or throws
  five times is turned off. Your log says why, and a toast names your mod.

With no subscribers, render events ask for no extra frames.

## Outlines on entities

> **New in 0.2.0-dev.30.3 (mod API 0.2.13).** On the game client builds Kiln has mapped; `Ui.World.OutlinesAvailable` says whether yours is.

`Ui.World.Outline(entity, options)` lights an entity's model with the game's own highlight, the outline the game draws
around the building cursor's target: the chests that just received items, or where a searched item lies (GitHub #111,
thanks Fuzen777). It isn't frame drawing: no render event, any thread, and it stays until it ends.

```csharp
private static readonly OutlineOptions Filled = new() { Color = Color.Green, Pulse = true, Duration = TimeSpan.FromSeconds(8) };

// on the client, when your server half says these chests just received items
private void OnFilled(IReadOnlyList<EntityId> chests)
{
    if (!Ui.World.OutlinesAvailable) return;     // a server, an older Kiln, a game build without it
    foreach (var chest in chests) Ui.World.Outline(chest, Filled);
}
```

| `OutlineOptions` | What |
|---|---|
| `Color` | the colour, alpha above 0. Default gold (`Ui.World.DefaultOutlineColor`) |
| `Pulse` | the colour breathes |
| `Priority` | among mods' outlines on one entity the highest wins; on a tie, the newest |
| `Duration` | null (the default): until you dispose it. Otherwise how long it lasts |

- `Outline` returns a `WorldOutline`. `Dispose()` ends it; `State` and `Reason` say where it stands: `Waiting` (`Pending`,
  `Outshone`, `NoModel`, `SwitchedOff`), `Shown`, `GameHighlight` or `Ended`. `Ui.World.ClearOutlines()` ends all of
  your mod's outlines, and they end when it unloads. It shows from the next client step.
- The id your server half sends works: replicated entities keep the server's id.
- **Two mod colours at once.** Kiln uses two of the game's highlight groups and colours them itself. A third colour
  shares the nearest one (`ColorShared`).
- **The game's highlight first.** The building cursor's highlight wins over mods' outlines. A player can change that in
  `kiln/kiln.json`: `"ui": {"outlines": "mods-first"}` puts mods' outlines first, `"off"` turns them off (they wait
  with `SwitchedOff`), and `"game-first"` is the default. It is read at the game's first outline, so a change applies
  at the next start. Other tools' highlights (Quick Deposit, Find) always show instead.
- **No through-walls outline.** What stands in front of the entity hides it.
- **Models only:** props, chests, stations, NPCs, creatures, dropped items. Voxel models and the terrain wait with
  `NoModel`, and so does an entity that isn't streamed in. Up to 64 entities light up per client step, so hundreds take a
  few steps. At most 1024 outlines per mod.
- Client only: `OutlinesAvailable` is false on a dedicated server. Nothing is hooked until a mod asks for an outline.
  Native plugins use `kiln.render` v2.

## Limits

- Client only.
- World drawing needs the game's camera, which Kiln finds on the current game build. On a build where it isn't found,
  `e.Camera.Valid` stays false and only screen drawing works.
- Since 0.2.0-dev.33.36 `Render.Camera`, `e.Camera` and `WorldToScreen` give the camera of the frame being drawn, with
  camera shake and the real field of view.
- `e.Camera` only reads the camera. To play a camera path, follow an entity or change the lens, see [Camera control](/kiln/wiki/camera).

The `RenderSample` mod in the Kiln repository has an FPS counter, a compass strip and waypoints: Ctrl+J drops one where
you stand, Ctrl+Shift+J removes the nearest, Ctrl+Alt+J hides everything. Native plugins get the same drawing through
`kiln_render.h`.
