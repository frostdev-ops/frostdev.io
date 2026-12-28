---
title: "Icons and textures"
description: "Your own PNG icons, retextures of the game's images, and new or overridden resources, with no game file changed."
status: "works"
updated: "2026-12-27"
---

Kiln serves your files to the game from memory, like a resource pack. No game file changes.

| Kind | What | Shows on |
|---|---|---|
| `icon` | a PNG for an item, in inventory and crafting | client |
| `texture` | replaces a game texture with a PNG | client |
| `resource` | a new or overridden resource | server and client |
| `blob` | a new or overridden data block behind a resource | server and client |

Mods with icons or textures need `"clients": "mod"`. A server skips those entries.

```json
{
  "format": 1,
  "entries": [
    { "kind": "icon", "guid": "<item GUID>", "file": "icons/my_item.png" },
    { "kind": "texture", "guid": "<texture GUID>", "type": "keen::UiTextureResource",
      "part": 0, "file": "retex/grenade.png" }
  ]
}
```

That's `assets/assets.json`, with paths relative to `assets/`. Files load when the game starts.

A status or a perk block takes a PNG `Icon` the same way: see [Building blocks](/kiln/wiki/blocks#statuses).
For a new item, its own `"icon": "icons/glacier.png"` is simpler. See [New items](/kiln/wiki/new-items). Kiln's `render-icon.py`
renders a matching icon from a glTF.

## Every content blob

New in 0.2.0-dev.28. `Assets.OpenBlobCatalog` lists every content blob the game serves, the game's own and every
mod's, with where each comes from and whose bytes are served. It is a snapshot of what the game reads now, in pages.

```csharp
var opened = Assets.OpenBlobCatalog();
if (!opened.Ok) { Log.Warn(opened.Reason); return; }
using var snapshot = opened.Snapshot!;
for (ulong at = 0; at < snapshot.Total;)
{
    var page = snapshot.ReadPage(at);                      // up to 256 entries
    foreach (var e in page) { /* e.ContentHash, e.Origins, e.SelectedOrigin, e.Owner, e.Overridden */ }
    at += (ulong)page.Count;
}
```

`Assets.ReadBlob(hash)` gives the bytes the game reads for one hash; call it from `OnLoad`, a tick or a UI callback,
since before the game has opened its content index it asks the game itself. Capability `assets.blob_catalog`: a
dedicated server has it, and since 0.2.0-dev.29 every player's game too. The
sample `BlobCatalog` adds `/blobs`.

**From a worker thread** (0.2.0-dev.29.16): `Assets.ReadResidentBlob(hash)` never asks the game for anything. It
answers a mod's registered blob at once, and a game blob once the game has opened its content index; until then it is
null, as for a hash no blob has. `AssetsCatalogChangedEvent` with reason `Ready` says when to try again. A game blob is
read from its file on the calling thread, so keep it off a frame.

## Asset layers and overrides

Since 0.2.0-dev.32, `Assets.Registry()` lists every asset a mod layers, the asset served and any conflict. The
experimental `AssetRegistry.Override` serves a file from your assets folder or another asset of the same kind.
This is separate from a mod's list icon; see [The manifest](/kiln/wiki/manifest).

## Change the look of water

A water pack changes **all water on the client that loads it**. Each player needs a copy.
It leaves flow speed, volumes and sounds alone. For a fixed replacement, start with
[this manifest](/kiln/wiki/manifest) in `kiln.mod.json` in the mod folder or package root.

```json
{ "id": "water-look", "version": "1.0.0", "apiVersion": "0.2", "side": "client", "clients": "mod" }
```

Put your PNG at `assets/water/flow-mask.png`. Use the following `assets/assets.json` on
client builds 27234833 and 27410447. Each entry names a file relative to `assets/`.

```json
{
  "format": 1,
  "entries": [
    { "kind": "texture", "guid": "4ae2414d-c834-49b5-9321-0d45ae5a9b83",
      "type": "keen::RenderTextureResource", "part": 4, "file": "water/flow-mask.png" }
  ]
}
```

| Part on these builds | C# slot | Square texture in pixels | PNG channels |
|---|---|---:|---|
| 1 | `Caustics` | 512 | red |
| 2 | `WaveNormal` | 1024 | red and green |
| 3 | `FlowNormal` | 2048 | red and green |
| 4 | `FlowMask` | 2048 | red |
| 5 | `WaterfallNormal` | 2048 | red and green |
| 6 | `WaterfallMask` | 2048 | red |
| 7 | `ShorelineNormal` | 1024 | red and green |
| 8 | `ShorelineMask` | 1024 | red |
| 9 | `ShorelineWave` | 1024 | red |

Kiln resizes the PNG and rebuilds its mip levels. Keep the file within 64 MiB and each side
within 4096 pixels. For normals, encode the two direction components in red and green.

If your mod chooses the texture in code, use the named slot after game resources are ready.
Pass the path from the mod root.

```csharp
if (Capabilities.Is("assets.textures"))
    Assets.OverrideWaterTexture(WaterTextureSlot.FlowMask, Context.Files.ReadAllBytes("assets/water/flow-mask.png"));
```

An unavailable renderer or missing texture can still raise `KilnUnavailableException`.
Unloading the mod removes the override. Restart the game to clear textures the renderer has cached.
The nine identifiers were verified against both client archives. In-game appearance still needs a visual check.

## What the build packs

Since 0.2.0-dev.33.40 the build copies pictures, models and sounds named in the mod's output JSON, even from other
project folders. See [supported file types](/kiln/wiki/packages#make-one). The default build also includes PNGs in
`textures/`. A missing material PNG gives warning `KILN049`.

## Limits

- Textures already on the graphics card keep their pixels until the game reloads them. Loading at start avoids that.
- Formats: RGBA8, BGRA8, BC1, BC3, BC4, BC5, BC7. No HDR (BC6H).
- Nothing goes into saves. Remove the mod and items fall back to their own look.
