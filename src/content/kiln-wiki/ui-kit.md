---
title: "UI kit for mods"
nav: "UI kit"
description: "Build a mod window from the same book-and-inspector layout, tiles, rows, item slots, badges and controller controls as Kiln's own pages."
status: "pending"
updated: "2026-12-01"
---

**Since 0.2.0-dev.32.9, mod API 0.2.37.** `UiKit` in Kiln.Ui gives your mod the pieces Kiln's own menu pages use.
Creative's rebuilt pages and Flamebound Ledger's new look use this kit. It is experimental (**KILNX033**):

```xml
<PropertyGroup>
  <KilnServices>Ui</KilnServices>
  <NoWarn>$(NoWarn);KILNX033</NoWarn>
</PropertyGroup>
```

Declare `"apiVersion": "0.2.37"`. An older Kiln then refuses the mod before it can call a missing member.

## Start a window

Keep one kit per window. Begin it every frame, inside your draw callback:

```csharp
private readonly UiKit _kit = new();

void Draw(UiDraw ui)
{
    var k = _kit.Begin(ui);
    var (book, info) = k.Split(k.ContentArea);
    k.BookHead(book, "Stock", "3 chests");
    k.InspectorTop(info, "icons.crafting.resources", "Chest", "Workshop supplies");
    // Draw the list and the selected chest's details in these rectangles.
}
```

In a section of Kiln's menu, use `Begin(ui, page)` to take the shell's scale and navigation state. Layout sizes are
UI units (pixels at 1920×1080, scaled); positions are screen pixels. `k.U(units)` converts a size. Lay out within
`k.ContentArea`: Kiln caps a screen's requested width and height at the display, including at large UI sizes.

A `Ui.Window` of a mod built for API 0.2.35 or later gets the game's frame in `UiStyle.Player`; older mods keep their
look. A `Ui.Screen` has no outer frame. A custom theme uses the older plain style. See [Looks and themes](/kiln/wiki/ui-looks).

## Pieces to use

| Piece | Calls |
|---|---|
| Book and inspector | `Split`, `BookHead`, `BookLayout`, `BookFoot`, `InspectorTop` |
| Text and details | `Text`, `Measure`, `Fit`, `Tip`, `Paragraph`, `Divider`, `Pair` |
| A scrolling list | `UiScrollList` and `ui.ListRow`; `RangeText` for its foot |
| A clickable tile drawn by hand | `Hit`, `Tile`, `Focus`; `RowInk` for text on its focus fill |
| Nothing to show | `EmptyState`, with an optional action |
| State and scrolling | `Badge`, `ScrollRail` |
| A slot whose input you own | `ItemSlot` |

**`ItemSlot` draws only.** Use it when your page handles drag and drop; give it your hit area's state and count.
It neither takes clicks nor plays sounds. `Hit` handles mouse, keyboard and controller input and the game's hover
and focus sounds. For a slot that handles its own clicks, use `ui.ItemSlotTile` instead.

## Art, text and hints

`ModIcons.Image(icon)` turns a mod's icon into a `UiImage`. Cache the `ModIcon` from `ModIcons.Of(Context.Id)`:
looking it up reads the mod's folder. `UiGameArt.Image` gives a piece of the game's art as a `UiImage` too.
`InspectorTop` accepts either kind, or an item's image from `Ui.ItemImage(item)`.

The kit reads the game's fonts, art and sounds from the player's game, never from files shipped by your mod.
Missing art falls back to flat shapes or Kiln's emblem. `UiDraw.MeasureHintBar` helps size a controller hint bar.

Use the current tokens and metrics, not fixed colours and dimensions. `UiGameLook` includes the player's text size,
reduced motion and interface-sound choice. Controller focus uses a cream fill with dark text; `RowInk` selects the
right ink. Show focus visuals while `k.NavVisible`, not permanently.

## Your section in Kiln's menu

`Ui.AddMenuSection(modId, new UiMenuSection { Title = "Stock", Draw = (ui, page) => ... })` adds a section and returns
a handle. A mod may have **two** sections, with **16** on the rail in all. A third section, repeated id or full rail
is refused through the handle's `RefusedReason` and kiln.log. Dispose the handle to remove it; unload does too.
`Ui.OpenMenuSection` opens it. The section uses the menu's back, routes, focus and hint bar.

## Names and pickers

Show player-facing `DisplayName` values in rows. Put an internal name only in a hover or an explicit raw view.
Use visual pickers, slots, toggles and sliders for choices, not text boxes for ids or enum values. Keep state words
beside their colour, and make every action reachable by keyboard and controller.

The kit has unit and offline preview checks. Those do not establish how a mod's whole window behaves in a running
game; Creative's rebuilt window and controller behavior remain on the release's real-game verification list.
