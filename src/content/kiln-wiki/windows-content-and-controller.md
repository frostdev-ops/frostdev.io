---
title: "Wired DualSense rumble and touchpad; mod content on Windows 11"
nav: "DualSense and Windows 11"
description: "PadRumble reaches a DualSense plugged in by USB, PadInput.OnTouchpad hands client mods its touchpad, and an opt-in file lets the game's Windows 11 I/O ring read mod content."
status: "pending"
updated: "2026-12-14"
---

> **New in 0.2.0-dev.33.3 (mod API 0.2.61). Not checked with a real controller yet.** Host tests with fake controller
> reports and C# tests cover it. No real DualSense or Windows 11 client has shown it working yet. Tell us what you see.

Since Kiln 0.2.0-dev.33.3 a **DualSense or DualSense Edge plugged in by USB** rumbles with `PadRumble`, and its
touchpad reaches client mods. Before, only XInput controllers rumbled: an Xbox controller, or a DualSense with Steam
Input on. Kiln drives the wired DualSense itself and never touches one on Bluetooth.

The full guide, with a TestKit example, is
[Wired DualSense rumble and touchpad; mod content on Windows 11](/kiln/api/modding/windows-content-and-controller.html)
in the API reference.

## Touchpad and rumble, with cleanup

```csharp
using Kiln;

public sealed class TouchpadPing : Mod
{
    private IDisposable? _touch;

    public override void OnLoad()
    {
        var pad = PadInput.Touchpad(0);
        Log.Info(pad.Available ? "touchpad ready" : $"no touchpad yet: {pad.Reason}");

        try
        {
            _touch = PadInput.OnTouchpad(t =>
            {
                if (t.ClickDown)
                    PadRumble.Play(t.Controller, 0.2f, 0.6f, TimeSpan.FromMilliseconds(120));
                if (t.Fingers is [{ Active: true } finger, ..])
                    Log.Info($"controller {t.Controller}: finger at {finger.X:P0} from the left");
            });
        }
        catch (KilnUnavailableException e)
        {
            Log.Info($"Touchpad events unavailable this start ({e.Message})");
        }
    }

    public override void OnUnload() => _touch?.Dispose();
}
```

- **The handler** runs on the game's UI thread, once per change and in order. A press and a release between two
  frames are two calls (`ClickDown`, then `ClickUp`).
- **What a sample carries.** `t.Fingers` holds the first contact. Its `X` runs from 0 (left edge) to 1 (right edge). Y
  and a second finger are not verified yet, so the API leaves them out.
- **Kiln's releases.** When the game window loses the front, the world changes or the controller is unplugged, Kiln
  sends a release with `t.Reset` set. A held click stays released across focus and world changes until the player lets
  go. The same goes for a click already down when Kiln starts reading the controller, including after a replug.
- **Cleanup.** Dispose the subscription in `OnUnload`. Kiln also ends it when the mod unloads.
- **No controller Kiln can read.** `PadInput.Touchpad(c)` never throws for that: `Available` is false and `Reason`
  says why (none connected, Bluetooth, Steam Input has it, an Xbox controller, Wine/Proton).
- **Subscription unavailable.** On a dedicated server or an older Kiln, or if the UI tick or the first history read
  fails, `OnTouchpad` throws `KilnUnavailableException` for `ui.pad_touch`. On a supported client you can subscribe
  before the controller is plugged in.

## Which controller rumbles

`PadRumble.Play(PadRumble.ActiveController, ...)` rumbles the controller the player used last, XInput or wired
DualSense. `PadRumble.State(c)` says where a slot's rumble goes and why:

```csharp
var s = PadRumble.State(1);
Log.Info($"{s.Backend.DisplayName()}: {s.Reason}");   // "wired DualSense: a wired DualSense (USB): Kiln sets its motors"
```

Effects stop when they end, on `PadRumble.Stop` or `StopAll`, when your mod unloads, while the game window is in the
back, and when the controller is unplugged.

## Mod content on Windows 11

Nothing changes for mods. `Assets.AddBlob`, `Assets.OverrideBlob` and `assets.json` work as before.

With `"assets": {"ioRing": "disk"}` in `kiln.json` (opt-in for now), Kiln writes each blob to a fresh range in one
file, reads it back, and only then lists it for the game's Windows 11 I/O ring, so the game keeps its fast loading
while mods add content. The default stays `"auto"` until a real Windows 11 client has shown it working.

- **If the file can't be set up** at the start, Kiln falls back to `"auto"`. After setup, a failed write refuses the
  registration with `KilnUnavailableException`.
- **Registrations made before the queue exists** still depend on the game opening the file.
- **`Capabilities.Is("assets.disk_container")`** says whether this start uses the file.
- **Wrong textures.** If you set `"off"`, `"disk"` keeps the game's own I/O ring and still reads Kiln's content.
  Neither setting fixes blocks drawn with wrong textures; that cause is still open.
