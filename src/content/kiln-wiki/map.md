---
title: "Map menus, markers and personal pins"
nav: "Map and markers"
description: "Add map actions with permission checks, draw session markers and read or change the local character's saved map pins."
status: "works"
updated: "2026-12-27"
---

Kiln provides the **framework for map mods**: players see nothing new until a mod uses it. `Kiln.Map` handles map views,
clicks, menu actions, [layers of your own pictures](#map-layers), the explored map and the game's own markers;
`Kiln.Markers` handles map icons, compass markers, world labels and personal pins.

## Map menus and actions

Since dev.32, `Map.IsOpen` and `Map.View` expose the map's last drawn view, its centre and zoom, and screen/world
conversions. A map point has height zero; find ground before using it as a destination.

`Map.Clicked` gives the press, modifiers, world position and Kiln marker under the pointer. `MapMenu.Add` and
`AddProvider` offer entries for a scope: empty ground, any marker, your mod's markers or another named scope.
Entries can have children, a disabled reason, an action and a result handler. Several mods' entries coexist.

**Registering an entry does not take over right-click.** The game's menu stays until a mod explicitly cancels or
rebinds it through `MapGameMenu`. Only then can Kiln's popup show matching entries. With no opt-in the map behaves
as without Kiln.

`MapActions` carries an action request and its sender to the server, runs the mod's permission check and handler on
the server tick, then returns the answer. The framework does not choose which players may teleport or remove a base:
the mod does. Client clicks and providers run on the main thread before the client world's next step.

**Menu entries from a server mod** (`MapActions.Offer`, since 0.2.0-dev.32.17). A mod that runs only on the server can put
entries in its players' map menus, with no client half: a player whose game has Kiln sees them and a choice runs your map
action with its permission check. Kiln's menu opens where a mod in the player's game opted in, or on a trigger the server
sets with `MapActions.SetMenuTrigger` (for example Shift+right-click); a plain right-click stays the game's. A provider
(`OfferProvider`) builds a submenu for each click, such as one entry per player online.

**Control the map** (since 0.2.0-dev.32.11, on the game's main thread). `Map.Close()` closes the map the way Escape does,
`Map.Open(kind)` opens the map key's map or the in-game menu's map tab, `Map.SwitchTab` changes the menu's tab,
`Map.CenterOn(position, zoomStep)` glides the map to a world position, and `Map.State` says what shows. Each call returns a
result with a refusal and its reason for a valid request. Close the map once a teleport from its menu is done.

**Open the backpack directly.** On the game's main thread, call `await Map.OpenMenu(MapMenuTab.Inventory)`.
The menu selects Inventory before drawing its first tab, even when the last tab was the map. If the menu
is already open, the same call selects Inventory there. You can also select Map, Journal, Crafting, Character
or Skills. Social is read only. Check `Map.CanControl(MapOperation.OpenMenu)` for support and `Map.State.Tab`
for the current tab. A chest or dialogue returns `Busy` and stays open.

**Where the pointer is** (since 0.2.0-dev.32.23, mod API 0.2.47). `Map.CursorPosition` is the operating-system pointer on
the open map in world metres (height zero, no ground lookup), or null. `MapView.GameCursor` is where the game's own cursor
was at that frame; a controller drives that one, so it can be null.

## Map layers

New in 0.2.0-dev.32.25 (mod API 0.2.49, kiln#184, thanks bisdat). A mod draws its **own pictures inside the game's world
map**: over the terrain, under every marker icon, and under the explored-map fog (the default) or over it. Roads, regions,
a route, a heat map: your mod paints tiles, Kiln places them. It works on the M map and on the in-game menu's map tab.
Players see nothing new until they run a mod that uses it.

```csharp
MapLayer? roads;
public override void OnLoad()
{
    // At load, also while no world is loaded: the layer starts drawing by itself once map layers work.
    roads = Map.AddLayer(new MapLayerOptions("Roads") { SortOrder = 10 }, Draw);
}

// The game's main thread, once per map frame: draw what is ready, ask for what is not.
void Draw(MapLayerFrame f)
{
    foreach (var (key, bounds) in MyTiles.Visible(f.VisibleWorld, f.PixelsPerMetre))
        if (f.DrawTile(key, bounds) == MapTileResult.Missing)
            MyTiles.PaintLater(f.Generation, key);   // a worker paints, then roads!.Supply(generation, key, 256, 256, rgba)
}
```

- **A layer** has a display name (never empty), a fog placement (`MapFogPlacement.BelowFog`, the default, or `AboveFog`),
  a sort order (lower draws under higher within one placement; equal orders draw the older layer first), `Visible` and
  `Opacity` (0 to 1, times each pixel's own alpha). All can change at any time from any thread; the next frame shows it.
  Kiln lists and switches no layers itself: that is for your mod to offer.
- **Draw order**, bottom to top: terrain, below-fog layers, the game's under-fog markers, the fog, above-fog layers, every
  marker icon and hovered markers.
- **The draw handler** runs on the game's main thread, each time the map draws while it shows your layer (not while the map
  is closed or the layer is off). `MapLayerFrame` has `View`, `VisibleWorld` (metres), `PixelsPerMetre` (to choose a level of
  detail), `InMenuTab` and the layer's tile `Generation`. The frame is valid only during the call; keep the handler short. An
  exception is logged under your mod and skips that call; after three in a row the layer stops drawing until the next world.
- **`DrawTile(key, bounds)`** places the pixels of `key` over a world rectangle (x east, z north, metres); Kiln projects it
  with the map's own numbers and crops it at the visible edge. It answers `Drawn`, `Pending` (supplied, still uploading) or
  `Missing` (Kiln holds nothing for the key: supply it).
- **`Supply(generation, key, width, height, rgba8, stride)`** works from any thread. It copies 8-bit RGBA with straight
  alpha, row 0 at the tile's north edge, and queues it for upload; reuse your buffer at once. 256 by 256 is a good tile size.
  A key is one immutable version of some pixels: supplying a key the layer holds is accepted and copies nothing, so new
  pixels take a new key (or `ReleaseTile` the old one first). `ClearLayer` forgets every key.
- **Generations.** Each layer counts tile generations from 1. Leaving or changing world, a graphics change that rebuilds the
  renderer and anything else that drops Kiln's images start every layer's next one. `Supply` takes the generation of the
  frame the pixels were painted for; an older one is refused (`Stale`) before any byte is read, so pixels painted for the
  last world never show in this one.
- **Answers.** `Accepted`; `Deferred` with `NotReady`, `OutOfMemory` or `Busy` (supply again later); `Refused` with `BadKey`,
  `BadSize`, `BadStride`, `ShortBuffer`, `TooLarge`, `Stale` or `LayerRemoved` (it can never work as given). An accepted
  tile whose upload fails later reads `Missing` again.
- **The GPU images are Kiln's.** Kiln uploads a few tiles a frame, never reuses an image the GPU may still read, and evicts
  the least recently drawn tile (hidden layers first) only when the game cannot make another image; an evicted tile reads
  `Missing`. Kiln sets no cap on tiles or bytes: the limits are the game's. `Stats` shows your layer's tiles, pending
  uploads, GPU bytes, uploads and evictions.
- **Lifetimes.** `Dispose` never blocks; once it returns no draw call starts. A mod's unload or hot reload removes its layers
  the same way, and a Greeneye mod's layers go with its owner at a reload.
- **Availability.** Check `Map.LayersAvailable` (and `Map.LayersUnavailableReason`; capability `map.layers`: a game client
  and a game build whose map drawing Kiln has checked). A layer added where it is off is still made and never draws; one
  added before the first map frame of a session starts drawing then. Native and Greeneye mods use the layer functions
  that `kiln.map` v4 appends.

## The explored map, zoom steps and the game's own markers

Since 0.2.0-dev.32.13, guided by GreeneyeDS' Worst Map mod. A game build Kiln has not checked keeps each of them off,
with a reason.

- **The explored map** (`MapFog`, client only). It is the player's progress: the game paints it around the local player and
  saves it with the character; a dedicated server has none. `MapFog.Read` copies what is explored (one byte per 8 m
  texel; `ExploredFraction`, `IsExplored`). `MapFog.Reveal(center, radius)` paints a disc of up to 512 m with the game's own
  discover, **for good**: the game has no un-explore, so reveal only what the player chose to, and say so. `ScaleDiscoveryRange`
  widens the range the game reveals around the player until you dispose the handle. Since 0.2.0-dev.32.23 `MapFog.WorldExtent`
  gives the exact east and north extent in metres (not the grid's padded width), or null.
- **Zoom steps** (`Map.SetZoomSteps(scales)`): 2 to 32 rising scales instead of the game's four, until you dispose the
  handle or the mod unloads. The map's view has room for a few, so Kiln slides a window along your list.
- **The game's own markers** (`MapGameMarkers`): `SetRules` hides a marker type, draws it with another type's icon, or
  shows the ones the game hides because the player has not found them (`Show`; do that only when the player asks).
  `MapGameMarkers.Current` lists the game's rows with a `DisplayName`, and since 0.2.0-dev.32.23 `Details` also gives each
  row's entity. Nothing is saved: when your rules go, the game's markers are back at the next step.

## A minimap on the HUD

Since 0.2.0-dev.33.3 `Map.DrawCanvas` draws the game's own map into a box on the HUD. Set `Shape = MapCanvasShape.Round`
for a circle (since 0.2.0-dev.33.17, experimental `KILNX002`; its edge is stepped, so draw a ring over it).
`Map.LimitPan(bounds)` keeps the big map from scrolling past an area.

```csharp
// client: a 280 by 280 minimap, 600 metres across, centred on a position
var p = position;
MapCanvas minimap = Map.DrawCanvas(new MapCanvasView(
    new MapWorldBounds(p.X - 300, p.Z - 300, p.X + 300, p.Z + 300),
    new UiRect(1620, 20, 280, 280), "Minimap"));
// minimap.Update(view) when the player moves; minimap.Dispose() to take it away. Reason says why it is not Ready.
```

See [Map views and pan limits](https://frostdev.io/kiln/api/modding/map-views-and-pan.html).

## Ground heights

Since 0.2.0-dev.33.17 a client mod can read the ground height in metres from the data the world map is drawn from
(experimental, `KILNX002`), for relief shading or a height read-out. It is the world as the game ships it: no caves,
building or terraforming.

```csharp
float? height = MapTerrain.HeightAt(position.X, position.Z);   // null where it can't tell
```

## Session markers and labels

`Markers` draws session-only markers on the game's map, Kiln's compass strip or in the world. A marker can follow an
entity. Server mods can send one to a player whose game runs Kiln, without that player installing the server mod.
Markers end with their world; they are not saved personal pins.

`MarkerSpec.TextStyle` selects a game text style for a world label. `ShowIcon = false` hides its diamond.
`Rgba` colours world and compass markers and selects the nearest of the game's pin colours for custom-pin map icons;
other map icons keep their own colours. Pick icons from `Markers.Icons`, with names in the picker, not raw ids.

Since 0.2.0-dev.32.23 (mod API 0.2.47) a world label can also show the **distance** on its own line (`ShowDistance`), a thin
**bar** from 0 to 1 (`Bar`, for health or progress) and a diamond, circle, square or no glyph (`Shape`, a `MarkerShape`).
The map keeps its catalog icon and the compass its strip. A server sends all three to players whose game is on Kiln 32.23 or
later; older games show the older look.

**The count limits are gone** (since 0.2.0-dev.32.24, mod API unchanged). A mod may hold as many markers of its own as the
game's map list has room for, and a server holds as many as it likes. What one player can be sent stays what the marker link
carries: **128 per mod and 512 in all, per player** (before, 128 per mod across all players together). A server mod can
give each player their own full set. A send that would take one player over a limit is refused with `Full` for that
player only; nothing is evicted.

**The player's Remove** (since 0.2.0-dev.32.16). The game's map offers **Remove** on a marker with a custom-pin icon
(`icon_chest`, `icon_combat` and the other pin icons). On a Kiln marker it removes that marker and raises a `Removed` change
with `Cause == "PlayerDeleted"`; Kiln never re-adds it, and what to do is your mod's choice. A server mod's marker is hidden
for that player alone.

## Personal pins

Since 0.2.0-dev.32.2, **`Markers.Pins`** reads and changes the current character's own saved map pins:

| Member | Purpose |
|---|---|
| `Status` | separate read, event, create and remove capability bits, with a reason |
| `Snapshot()` | an immutable copy of the pins; use `DisplayName` in rows |
| `Subscribe(handler)` | changes sampled on the client; dispose to stop |
| `CreateAsync(PinSpec)` | queue a pin with position, icon type, colour and name |
| `RemoveAsync(PinId)` | remove the current pin identified by its live Kiln id |

Check `PinResult.Ok`, `Status` and `Reason`. A fault can make the outcome uncertain; read a fresh snapshot instead of
assuming nothing changed. Pin ids are session identities, not persistent save keys. Unloading a mod cancels queued
work, but does not remove pins it already made.

This is **local-client only**, including a hosting client. A dedicated server cannot read another player's saved
pins; it returns unavailable. Sharing is a mod's choice, not automatic replication. In menus or without a valid
character sample, new reads and writes are unavailable rather than using stale pins.
