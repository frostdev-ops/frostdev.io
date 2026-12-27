---
title: "UI kit for mods"
nav: "UI kit"
description: "Build a mod window from the same book-and-inspector layout, tiles, rows, item slots, badges and controller controls as Kiln's own pages."
status: "works"
updated: "2026-12-27"
---

**Since 0.2.0-dev.32.9, mod API 0.2.37.** `UiKit` in Kiln.Ui gives your mod the pieces Kiln's own menu pages use.
Creative's rebuilt pages and Flamebound Ledger's new look use this kit. It is experimental (**KILNX033**):

```xml
<PropertyGroup>
  <KilnServices>Ui</KilnServices>
  <NoWarn>$(NoWarn);KILNX033</NoWarn>
</PropertyGroup>
```

Declare `"apiVersion": "0.2.37"`. An older Kiln then refuses the mod before it can call a missing member. The pieces under
[New in 0.2.0-dev.32.24](#new-in-020-dev3224) (mod API 0.2.48) need `"apiVersion": "0.2.48"` and Kiln 0.2.0-dev.32.24 or
later; a mod built with the 32.25 SDK declares `0.2.49` and so needs 32.25.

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
| An inspector body that scrolls; buttons laid out like the game's (32.24) | `BeginBody`, `EndBody`; `ButtonSize`, `ButtonAt` |
| An amount (32.24) | `Stepper`, `StepperWidth`, `LastStepper` |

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

## New in 0.2.0-dev.32.24

Mod API 0.2.48, still experimental (`KILNX033`).

### Amounts: the stepper

An amount the player sets (a production run, a stock target, a count to keep) is a stepper, not a text field:
`k.Stepper(id, x, y, ref value, min, max, options)` draws a **−** button, the amount on a sunken plate and a **+** button. Both
are the game's buttons, so the mouse, Enter and A press them and the d-pad moves between them. One press steps once; **Shift**
or one controller trigger held steps ten times, **Ctrl** or both triggers a hundred times. The button whose way is the end of
`min`..`max` is dimmed. The value is a `long`.

```csharp
if (k.Stepper("ledger.target", x, y, ref _target, 1, 1_000_000, new UiStepperOptions { Tip = "The stock to keep", Compact = true }))
    _dirty = true;
var s = k.LastStepper;       // its rectangle, for what goes beside it
```

`Step` is a fixed step; 0 (the default) steps by round amounts that grow with the value (1 below 10, 5 below 100, 50 below 1,000,
500 below 10,000, then 5,000). `Text` replaces the amount on the plate ("1.2k"), `PlateWidth` sets its least width, `Disabled`
dims both buttons. `k.StepperWidth(text, options)` is its width before you draw it. `UiStepper.Next`, `CanStep` and `RoundStep`
are the same arithmetic for a key of your own.

Since 0.2.0-dev.33.17 `ui.RepeatButton("+")` presses again while it is held (mouse, Space, or A on a controller), for your
own − and + buttons. `Repeat` in `UiWidgetOptions` does the same for an `ActionButton`, and `NudgeButtons` adds − and +
buttons at the ends of a `ValueSlider`.

### Sliders on a log scale, and when to send

A slider takes a `UiSliderScale` instead of `min` and `max` when equal steps of the track should not be equal steps of the value:

```csharp
private static readonly UiSliderScale Range = UiSliderScale.Log(1, 10000);   // every tenfold gets the same length of track
ui.ValueSlider("Search range", ref _range, Range, 1, "%.0f m");
if (ui.LastWidget.Committed) Save();                                         // once, when the player is done
```

`UiSliderScale.Piecewise([(0, 0), (0.5f, 100), (1, 5000)])` runs through points you give (positions rising from 0 to 1, values
never falling, at most 64 points); `Linear(min, max)` is the plain slider. `step` snaps the value and the keys and d-pad
move the knob a hundredth of the track. On a Kiln before 0.2.0-dev.32.24 the slider is linear between the scale's ends.

**`ui.LastWidget.Committed`** is true in the one frame a value is the one to act on: a drag let go, a held arrow key, d-pad or
trigger let go, a typed value entered, or a single wheel notch or press. It is never true in the middle of a drag, so a value
sent to the server or saved from there goes once per change, the same for mouse, keyboard and controller. Read it right after
the slider. An `InfoTip` leaves `LastWidget` on the widget it explains, so a tip between the slider and your check changes
nothing. Since **0.2.0-dev.32.30**, clipped widgets inside a scrolling region still report their real screen bounds on
`ui.LastWidget` with `Result = None`, whereas widgets skipped outside the visible range (`SkipItems`) clear `LastWidget`
to `default` and leave `InfoTip` hidden so prior widgets never bleed through.

### Picking an item

`UiItemPicker` is a search box over the game's items, with their icons and names in the player's language, grouped under
category captions. It reads `GameItemCatalog`, the items of the player's own game data, so it also works **on a client that
joined another's world** (where `Items.All` is empty) and in the main menu; mods' new items are in it too. Keep one in a field
and draw it each frame into the room you have; `Draw` answers `Picked` (the item is in `Picked`) or `Moved` (the selection
moved; a preview may follow `Selection`).

```csharp
private readonly UiItemPicker _picker = new() { Filter = i => i.Category is ItemCategory.Materials or ItemCategory.Consumables };

if (_picker.Draw(ui, "ledger.track") == UiItemPickerResult.Picked)
    Track(_picker.Picked);
```

- **Search:** every word must be in the item's name, its English name or its debug name (case and accents ignored), so
  "copper" finds Copper Ore in any language.
- **Keys:** Y / Triangle or Ctrl+F to the search box, the d-pad and arrows through the rows (captions are skipped); A, Enter or
  a click picks; Enter in the search box picks the selected row.
- `GroupByCategory = false` lists by name with the category under each; `Select(item)` selects what your setting holds now.
  For a picker of your own, `GameItemCatalog.Search(text, category)` gives the matching items.

### Group captions in a list

Headers inside a scrolling list ("WEAPONS", "ARMOUR") scroll with the rows. Build one list of captions and items, name the
caption rows with `SetCaptions`, and draw them with `ui.ListCaption(caption, trailing)` in their row's place:

```csharp
_list.SetCaptions(rows.Select((r, i) => (r, i)).Where(x => x.r.Group is not null).Select(x => x.i));
if (_list.Begin(ui, "stock", rows.Count, 60))
{
    foreach (var i in _list.Visible)
        if (_list.IsCaption(i)) ui.ListCaption(rows[i].Group!, rows[i].Count.ToString());
        else if (ui.ListRow("stock" + i, rows[i].Content, new() { Selected = i == _list.Selected })) _list.Selected = i;
    _list.End();
}
```

A caption has the section divider's look; the arrows, the d-pad and free scrolling step over it. Call `SetCaptions` again
whenever the rows change. On a Kiln before 0.2.0-dev.32.24 a caption is a plain row the selection can land on.

### The inspector's body and buttons

An inspector whose text can be longer than its panel scrolls between its head and its foot: `k.BeginBody(id, x0, x1, top,
bottom)` opens the region with the game's thin rail and answers where the first line goes; lay out down from there, then
`k.EndBody(y)` with the bottom of what you drew. Always pair the two calls. `k.ButtonSize(label, compact)` is the size
`ui.ActionButton` gives that label, to lay out a row before drawing it (right-aligned buttons, two side by side), and
`k.ButtonAt(x, y, label, kind, options)` draws the button there in that size.

### Window keys and letter keys

A shortcut that belongs inside your windows ("R: refresh") is a **window key**, so the player can move it:

```csharp
_refresh = KeyBindings.RegisterWindowKey("ledger.refresh", "R", "Refresh the ledger");
...
if (ui.KeyPressed(_refresh)) Refresh();
ui.HintBar([new UiHint(UiHintAction.Alt, "Refresh", KeyBindings.HintKey(_refresh)), ...]);
```

It is on the Kiln menu's **Keys** page with your other keys (rebind, reset, unbind, with conflict checks), and it fires only
while one of your screens is on top or one of your interactive windows is open: never in play, on the game's screens, in
Kiln's menu or while a text field has the keyboard. Window shortcuts take keyboard keys only. `KeyBindings.HintKey(binding)`
gives the key's current name for your hint bar (null when unbound).

For a letter the player isn't meant to change, `ui.KeyPressed(UiKey.R)` reads it directly: `UiKey.A` to `UiKey.Z` exist now
(`UiKey.F` is older and the same physical key). They do not answer while a text field has the keyboard, and they are not on
the Keys page, so prefer a window key for anything a player might want elsewhere.

### The controller letter board and Back

B and Escape close an open letter board first. While `UiLetterBoard.IsOpen` is true and you draw it each frame, that press is
the board's alone: `ui.KeyPressed(UiKey.GamepadB)` and `ui.KeyPressed(UiKey.Escape)` answer false everywhere else in your
window, Escape does not close the `Ui.Screen` it is on, and Kiln's menu takes no Back for that press. A "B closes my window"
check needs no change: the first press closes the board, the next the window. If you close the board another way, call
`Close()`.

### A panel beside the game's crafting screens

On the game's crafting and factory screens the game keeps the keyboard and the controller. A panel from
`Ui.Crafting.AddPanel` can take them when asked: `Ui.Crafting.FocusPanel(panel)` from a key of yours registered with
`OnGameScreens = true`, or from a controller button. The panel's window takes focus with the gold outline shown, the d-pad and
arrows move through its widgets, A and Enter use them, and the game's screen gets no key or button. **Esc or B hands them
back** (a drop-down, a field or a typed slider value of the panel takes that press first), as do a click outside the panel, the
panel not being drawn, the screen closing and the panel being disposed. `Ui.Crafting.ReturnFocus()` does it from code and
`PanelFocused(panel)` tells. `ui.ShowFocus()` shows the focus outline now, for a window that takes focus on a press of your own.
Panels beside the **inventory** screens are not covered yet.

## Your section in Kiln's menu

`Ui.AddMenuSection(modId, new UiMenuSection { Title = "Stock", Draw = (ui, page) => ... })` adds a section and returns
a handle. A mod may have **two** sections, with **16** on the rail in all. A third section, repeated id or full rail
is refused through the handle's `RefusedReason` and kiln.log. Dispose the handle to remove it; unload does too.
`Ui.OpenMenuSection` opens it. The section uses the menu's back, routes, focus and hint bar.

## Names and pickers

Show player-facing `DisplayName` values in rows. Put an internal name only in a hover or an explicit raw view.
Use visual pickers, slots, toggles and sliders for choices, not text boxes for ids or enum values. Keep state words
beside their colour, and make every action reachable by keyboard and controller.

The kit has unit and offline preview checks, which do not establish how a mod's whole window behaves in a running game.
Test your mod's whole window in the game, including controller input.
