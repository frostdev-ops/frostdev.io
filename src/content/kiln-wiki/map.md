---
title: "Map menus, markers and personal pins"
nav: "Map and markers"
description: "Add map actions with permission checks, draw session markers and read or change the local character's saved map pins."
status: "pending"
updated: "2026-12-01"
---

Kiln provides the **framework for map mods**: players see nothing new until a mod uses it. `Kiln.Map` handles map views,
clicks and menu actions; `Kiln.Markers` handles map icons, compass markers, world labels and personal pins.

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

## Session markers and labels

`Markers` draws session-only markers on the game's map, Kiln's compass strip or in the world. A marker can follow an
entity. Server mods can send one to a player whose game runs Kiln, without that player installing the server mod.
Markers end with their world; they are not saved personal pins.

`MarkerSpec.TextStyle` selects a game text style for a world label. `ShowIcon = false` hides its diamond.
`Rgba` colours world and compass markers and selects the nearest of the game's pin colours for custom-pin map icons;
other map icons keep their own colours. Pick icons from `Markers.Icons`, with names in the picker, not raw ids.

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

## Verification limits

Server map actions passed dedicated-server bot labs. Client clicks and popups, saved-pin changes on a real character,
world labels in the game's text styles and joined-player presentation are not yet verified in a real game.
The updated clients have map anchors and personal-pin support; see [Build status](/kiln/wiki/status#game-builds-and-what-works)
for the distinction between enabled, measured and seen in play.
