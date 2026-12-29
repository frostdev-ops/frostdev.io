---
title: "Game UI"
description: "Menu entries, your own screens, the pointer and drag and drop, crafting tabs and panels, HUD lines, toasts, key bindings and raw key presses, the game's inventory slots, item icons and names, and values in the game's own UI."
status: "works"
updated: "2026-12-29"
---

These APIs draw on the client. `Ui.Available` is false on a dedicated server; check each feature's capability
before using it. Window and drawing calls do nothing there; APIs such as `Ui.Confirm` can throw when unavailable.
`OnLoad` can add entries in the main menu, before any world.

[UI blocks](/kiln/wiki/ui-blocks) define windows, HUD lines and keys from JSON or typed records, without a draw function.

## Menu entries

```csharp
var screen = Ui.Screen("My mod", DrawScreen);
Ui.Menus.AddToBoth(UiText.Of(("en", "My mod"), ("de", "Mein Mod")), screen.Open);
Ui.Menus.Add(MenuLocation.PauseMenu, "Teleport home", () => Client.Post(GoHome));
```

<!-- shot: menu-entry | A mod's entry in the pause menu -->

The game draws these above its Settings entry, with its look, sounds, and mouse, keyboard and gamepad navigation. Labels follow
the game's language.

Since 0.2.0-dev.27 the pause menu scrolls when mods add more entries than fit. Since 0.2.0-dev.29 it scrolls whenever
its entries are taller than the screen, so Quit to Desktop stays reachable at every resolution, with Kiln's and other
mods' entries (SET's tools and Creative pushed it off a 1280x720 or 1080p screen); a menu that fits is drawn as the game
draws it. Auto, the default for mods' entries, now shows every mod's entry whenever the menu can scroll. Where a menu
can't scroll (the main menu, or a game build where Kiln can't make the pause menu scroll) and has more than 3 mods'
entries, they aren't drawn there:
the player chooses them on Kiln's **Mods** page, under **Menu entries**, where your `OnClick` runs the same way. The
player's setting `modEntries` decides ([Menu entries of mods](/kiln/wiki/profiles#menu-entries-of-mods)). Your code
doesn't change. The capability `ui.menu_scroll` says whether the pause menu scrolls.

## Your own screens

```csharp
var screen = Ui.Screen("Waypoints", ui =>
{
    ui.Slider("Radius", ref _radius, 1, 100);
    ui.InputText("Name", ref _name, 64);
    if (ui.Button("Save")) Client.Post(Save);
    if (ui.Button("Close")) ui.CloseScreen();
}, new UiScreenOptions { Style = UiStyle.Game, Width = 640, Height = 480 });
```

<!-- shot: ui-screen | A mod's own screen in the game's style -->

A screen takes the mouse and keyboard while open. Escape closes it. The draw function runs every frame: hand real work
to `Client.Post`.

Looks: `UiStyle.Game` uses the game's colours and font, `UiStyle.Kiln` Kiln's ember look, and `UiStyle.Player` the look
the player chose. **Since 0.2.0-dev.29.16 `UiStyle.Player` is the default** for windows, screens and crafting panels;
before, windows defaulted to Kiln's look. Your own theme and font: [Looks, themes and fonts](/kiln/wiki/ui-looks).

A window from `Ui.Window` can also have:

- A new `Title` at any time, and `TitleNote`, a muted note after it (0.2.0-dev.33.2).
- `ContentScale`, to scale what you draw with `ui.Scale`, `UiKit` and styled text (0.2.0-dev.33.2).
- `Movable` and `Resizable` in `UiWindowOptions`, both true unless you turn them off (0.2.0-dev.33.25).
- Tables with named columns, widths and alignment: `ui.BeginTableWith(id, columns)` (0.2.0-dev.33.2).

`Ui.OpenSettings("my-mod")` opens your mod's settings page in the Kiln menu (0.2.0-dev.33.11, experimental `KILNX033`).

## The game look and UI kit

Since 0.2.0-dev.32.2, a `Ui.Window` built for mod API 0.2.35 or later uses the game's ornamented frame, title row,
font and UI scale when it follows the player's game look. An interactive window blurs and dims the world behind it.
Older mods keep their earlier ImGui look. A full-screen `Ui.Screen` uses the game's look without a frame.
`Interactive = false` in `UiWindowOptions` makes a display-only window: it takes no input and never blurs the world.
`Backdrop = false` keeps the world sharp for an interactive utility window.

`UiGameLook.Tokens` includes the player's text size, reduced motion and sound choices. `ui.TokenOverride` changes
selected tokens for your drawing; `ui.ActionButton`, `Toggle`, `CheckOption` and `ValueSlider` use the game's controls.
`RenderDraw.GameText` draws text in a game text style. A toast's first line is its title; notices stack at the left,
clear of the game's HUD.

Since 0.2.0-dev.32.9 (mod API 0.2.37), **`UiKit`** provides the same book-and-inspector layout, tiles, list rows,
item slots, badges and empty states as Kiln's own pages. `ItemSlot` is draw-only; your code handles drag and drop.
It includes controller focus, the game's hover and click sounds, and fallbacks when art cannot be read.
`ModIcons.Image` and `UiGameArt.Image` return Kiln-owned images; do not dispose them. `UiDraw.MeasureHintBar` measures
the hint bar. A screen's width and height are capped at the display, so lay out within the room you receive.

Since 0.2.0-dev.32.24 (mod API 0.2.48) the kit also has a stepper for amounts, sliders on a log or piecewise scale with
`LastWidget.Committed`, an item picker that works on joined clients, section captions in lists, a scrolling inspector body,
button helpers, window keys the player can rebind, letter keys `UiKey.A` to `UiKey.Z`, and B/Escape that close an open
controller letter board first. They are described on [UI kit for mods](/kiln/wiki/ui-kit#new-in-020-dev3224).

**One scale inside a game-look window** (since 0.2.0-dev.32.17). The widgets and styled text in such a window draw at that
window's `ui.Scale`, with **Match game UI scale** on or off (before, with it off they kept the game's scale). Lay a page out
in pixels with `ui.Scale` and give a panel `rect.Width / ui.Scale` by `rect.Height / ui.Scale` units (`kit.Scale` with
`UiKit`): it fills its rectangle at any Windows display scale. A change of Windows display scale reaches Kiln's looks at the
next frame, with no restart.

**Mistakes in your drawing are logged, not shown** (since 0.2.0-dev.32.17). A `Begin` without an `End`, a colour pushed and
never popped, a cursor position set with no item after it: Dear ImGui's red "MESSAGE FROM DEAR IMGUI" box no longer shows to
players. Kiln ends what your drawing left open, draws the rest of the frame as usual and logs one warning, naming your mod and
window, per place in your code. To see the box while you develop, set `"ui": {"imguiErrors": "show"}` in `kiln.json` (or
`KILN_IMGUI_ERRORS=show`); `"break"` also breaks into an attached debugger.

The game-look APIs and kit are experimental (`KILNX033`). Opt in once in the project:

```xml
<NoWarn>$(NoWarn);KILNX033</NoWarn>
```

### A section in Kiln's menu

Since 0.2.0-dev.32.3, `Ui.AddMenuSection(modId, section)` adds a mod's own page to the Kiln menu. The returned
`UiMenuSectionHandle` removes it when disposed; unloading the mod removes it too. Each mod can add two sections, with
16 on the rail in total. A refusal sets `RefusedReason` and writes the reason in kiln.log instead of throwing.
`UiMenuPageContext` supplies the content rectangle, scale, routes and focus helpers. Call `Begin(ui, page)` on your kit to
match the surrounding pages. `Ui.OpenMenuSection` opens one from your mod's own action.

### Questions and the game's entity screens

`await Ui.Confirm(title, body, yes, no, cancellationToken)` asks a yes/no question in the game's own dialog. While a
Kiln menu or full-screen Kiln screen is open it uses Kiln's confirmation panel there, with No focused. Back answers
false; cancellation cancels the task. Check `Ui.CanConfirm` or catch `KilnUnavailableException`.

`await Ui.OpenEntityScreen(target, kind, cancellationToken)` asks for the game's own screen about an entity in the
local client's world. `EntityScreenKind` has `NpcCrafting`, `StationCrafting`, `StorageChest`, `Factory` and
`FlameAltar`. The last three require Kiln 0.2.0-dev.32.3 or later on the server and its permission and interaction
checks; the client's view must agree within two seconds. A factory also needs the player in its base. Kiln adds no
distance limit, but an entity the client does not have is refused. Since 0.2.0-dev.32.11 a crafting screen counts as
`Opened` only when its recipes are drawn, and `NoCraftingMenu` says when they are not. Since 0.2.0-dev.32.21 opening or
switching to a loaded survivor's or station's crafting screen no longer needs the normal interaction prompt to be
active, so a mod can open one from farther away. Check `Ui.CanOpenEntityScreen(kind)` first; read
`Opened`, `Refusal` and `Reason` on the result. A missing capability throws `KilnUnavailableException`; a locked,
unavailable or unconfirmed target returns a refusal instead. These APIs are not available on a dedicated server.
Version 32.8 ported the confirm dialog and chest, factory and altar screens to client 27063612.

`Ui.CreateCharacterPreview(width, height)` creates a view of the player's character. Draw it with
`UiDraw.CharacterPreview` or `RenderDraw.CharacterPreview`. Check `Capabilities.Is(Ui.CharacterPreviewCapability)`;
`State` is `Waiting` until a picture is ready and `Detail` explains a wait or failure. Dispose the preview when done.
Before **0.2.0-dev.33.31** neither this preview nor `Ui.CreateEntityPreview` ever drew in a game: they stayed `Waiting`.
They should draw from 33.31 on, which has not been seen in a running game yet. If one stays `Waiting`, send us the
`kiln.preview` line of `kiln.log`.
Since **0.2.0-dev.32.30** (mod API **0.2.51**), `UiCharacterPreview.Rotation` sets the character's yaw in radians (`0` is
the default front-facing view; any finite float is accepted; `NaN` or infinity throws `ArgumentOutOfRangeException`).
Changing `Rotation` is safe from any thread, updates the next rendered frame without dropping `Ready`, and stays a harmless
in-memory value on older runtimes without `kiln.preview` v2 `set_rotation`. It resolves [visual overrides](/kiln/wiki/visuals)
automatically.

Since **0.2.0-dev.33.7**, check `Capabilities.Is(Ui.CharacterPreviewEntityCapability)` and pass a villager or
NPC's client entity id to `Ui.CreateEntityPreview(subject, 256, 384)`. Keep that preview while the window is
open and draw it with `ui.CharacterPreview(preview)`. Its `Subject` keeps the requested id. Show a placeholder
while the client resolves the character's gear (`Waiting`). A missing character or one with only a fixed
body gives `Unavailable`. Equipment on an incompatible skeleton gives `Failed`. Check `Detail` for the reason.
If the character disappears or its id is reused, the preview ends. Dispose it when closing the window or
switching subjects. The preview never substitutes the local character. Use `Ui.CreateCharacterPreview(256, 384)`
for your own character.

**Rows on the game's own screens** (`Ui.GameScreenRows`, since 0.2.0-dev.32.15, mod API 0.2.43, client only). A mod can add
a value row (a label and a value, with an optional next value after the game's upgrade arrow) or a clickable action row to
the game's Flame Altar screen and its upgrade page, drawn by the game's own widgets beside its rows. Check
`Ui.GameScreenRows.Support(HudScreen.FlameAltar)` first; which screens take rows is data per game build, with a capability
for each (`ui.screen_rows.FlameAltar`, `ui.screen_rows.AltarUpgrade`). The sample `AltarRows` shows three rows.

**Entries in the game's key-hint bar and marks on its compass** (`Ui.GameHints`, `Ui.GameCompass`, since 0.2.0-dev.32.13, client
only). `Ui.GameHints.Set(id, new GameHint(label) { Key / Pad / Binding, Screens, When })` adds an entry, with the key cap or
controller glyph of the player's device, to the bar at the foot of the game's menu screens; the entry only shows a key, so
act on it with a `KeyBinding`. `Ui.GameCompass.Set(id, new GameCompassMark(position) { ... })` draws a star, diamond, dot or
your own image on the play HUD's compass. Since 0.2.0-dev.33.40 the hint shows the key the player chose for
your binding, and just the label when the key has no picture (seen in the game with keyboard and mouse; controller buttons
not yet). The bar doesn't wrap: with four hints beside the game's own entries its left end was cut off at 2560 x 1440, so
keep to one or two on a screen.

## The game's own HUD

Since 0.2.0-dev.33.1 `Ui.GameHud` reads the parts the game draws while you play (vitals, buffs, hotbar, compass, quests,
boss bar, crosshair, chat and more), hides one and says where each is drawn. Since 0.2.0-dev.33.37 `HidePlayDisplay` hides
everything the game draws while playing, for a screenshot; menus, chat and the respawn screen stay. Client only.

```csharp
if (!Ui.GameHud.PartsAvailable) return;
IDisposable noCompass = Ui.GameHud.Hide(GameHudPart.Compass);    // Dispose() shows it again
```

**Tools that take over input** (`ToolInput`, since 0.2.0-dev.32.16). A building wand, terrain brush or measuring tape opens a
session with `ToolInput.Begin(new ToolInputOptions { Keys, Chords, Wheel, Hotbar, Pointer, HoldActions, OnKey, OnWheel, OnEnd })`.
While it is active Kiln holds back from the game exactly what you name and hands it to your mod; everything else goes on to
the game. Kiln adds no key of its own. It ends once (`Closed`, `GameMenu`, `Death`, `World` or `Unloaded`), one session at a
time. Check `ToolInput.Available` first.

### The pointer, held buttons and drag and drop

New in 0.2.0-dev.30.3 (mod API 0.2.13), GitHub #113 (thanks Fuzen777): for a two-pane item screen with drag and drop
between the panes, or a "hold the button on a cell" action.

```csharp
// where the pointer is and what is held
if (ui.Pointer is { } p && ui.ButtonHeld(UiMouseButton.Left))
    ui.DrawRect(p.X - 3, p.Y - 3, p.X + 3, p.Y + 3, Color.White);

// drag and drop: a source after one widget, a target after another
foreach (var s in _backpack)
{
    ui.Selectable(s.Name + "##b" + s.Slot);
    ui.DragSource("stack", s.Slot.ToString(), s.Name);       // while dragged: "Iron Bar" by the pointer
}
ui.Selectable("Chest");
if (ui.DropTarget("stack") is { } slot) Client.Post(() => MoveToChest(int.Parse(slot)));   // once, on the release
```

| Member | What |
|---|---|
| `ui.Pointer` | where the pointer is now, a `Vector2` in the overlay's pixels (the space `DrawRect` draws in); null until the overlay has seen the cursor |
| `ui.ButtonHeld(button)` | the button (`UiMouseButton.Left`, `Right`, `Middle`) is down now, wherever the pointer is |
| `ui.DragSource(kind, payload, preview)` | after a widget, every frame: the widget can be dragged; true on the frames it is. `payload` is text, at most 4096 bytes; `preview` is drawn by the pointer |
| `ui.DropTarget(kind)` | after a widget, every frame: the payload on the frame a drag of that kind is released over it, else null |

- **Kinds are your mod's own.** Another mod's target named `"stack"` never gets your payload, nor you theirs.
- The pointer means something only while one is shown: a Kiln window or screen, the Kiln menu, or one of the game's
  menus. In the play view the game recentres the cursor for mouse look. A drag works inside interactive windows; a panel
  with `Interactive = false` gets no presses.
- Released over anything but a target of its kind, a drag does nothing. If the source stops being drawn while the button
  is held (a list that scrolled), the drag goes on with its last payload.
- On an older Kiln: `Pointer` is null, `ButtonHeld` and `DragSource` false, `DropTarget` null.

## Crafting menus

```csharp
Ui.Crafting.AddTab(workshop: 0, UiText.Of(("en", "Frost"), ("de", "Frost")),
    new[] { frostEdgeRecipe });
Ui.Crafting.AddPanel("Recipe info", (ui, c) => ui.Text($"recipe {c.Recipe:x8}"));
```

Workshop 0 is the hand menu. Panels sit next to any open crafting menu. The game has a fixed number of tabs; past that, an addition
is refused. A station of your own can lay out its whole menu in tabs for every Kiln player (dev.31+):
[Station tabs](/kiln/wiki/station-menus#station-tabs).

Since 0.2.0-dev.33.23 (mod API 0.2.71) a tab of yours can have subcategories with their own headings: keep what `AddTab`
returns and give it to `Ui.Crafting.AddSubcategoryTo(tab, label, recipes)`. `Ui.Crafting.Tabs(workshop)` reads the menu as
it shows. A tab index that does not exist is refused, with a warning in kiln.log.

**Your own entries in a crafting screen's top bar** (0.2.0-dev.32.16, client). `Ui.OpenEntityScreenSession(target, screen,
entries, selected)` opens an NPC's or a station's crafting screen with 1 to 10 `EntityScreenNavEntry` labels of your own in its
navigation bar, in place of the game's. The game draws them in its look and its navigation (Q/E, LB/RB, the mouse) moves
between them. The session raises `Shown`, `SelectionChanged` and `Ended` on the main thread. `SwitchTo(target, screen)`
changes the screen without losing the session, `SetEntries` changes the entries, and `End` or `Dispose` gives the game's bar back. One
session at a time for the whole client (`Busy`). Check `Ui.EntityScreenNavAvailable`.

**At production stations** (0.2.0-dev.29.15): a kiln's, smelter's or loom's screen is not a crafting menu, so tabs never
show there. A panel shows there only when it asks:

```csharp
Ui.Crafting.AddPanel("Kiln helper", (ui, c) => ui.Text($"station {c.Station}"),
    new CraftingPanelOptions { AtFactories = true, When = c => c.IsFactory });
```

There `CraftingScreen.IsFactory` is true and `Station` is the station's entity; `Workshop` may be 0 or another station's,
so key on `Station`. Existing panels stay off those screens. Send `Station` to your server half, which checks the player
is near it before acting ([Production stations](/kiln/wiki/stations)).

**Keyboard and controller in a panel** (since 0.2.0-dev.32.24, experimental `KILNX033`). The game keeps the keyboard and the
controller on these screens. `Ui.Crafting.FocusPanel(panel)` (the handle `AddPanel` returned) gives them to your panel while
the game's screen stays open behind it: the panel's window takes focus with the gold outline, the d-pad and arrows move through
its widgets, A and Enter use them, and the game's screen gets no key or button. **Esc or B hands them back**, as does a click
outside the panel, the panel not being drawn, the screen closing and the panel being disposed; `Ui.Crafting.ReturnFocus()` does
it from code and `PanelFocused(panel)` tells. It is false when the panel isn't shown or isn't `Interactive`. Call it from a key
of yours registered with `OnGameScreens = true` (a key works on the game's screens only with it) or from a controller button.
Panels beside the **inventory** screens are still unsupported.

## HUD, toasts and keys

```csharp
Hud.Show("mymod.status", () => $"temp {_temp:F1}", HudAnchor.TopRight);
Hud.Toast("Saved!", ToastKind.Success, seconds: 3);
KeyBindings.Register("mymod.toggle", "F8", () => screen.Toggle(), "Toggle my window");
```

Kiln puts lines from mods at the same anchor in a shared box. The player can move or hide that box in the
[HUD editor](/kiln/wiki/kiln-menu#arrange-the-hud). For a shortcut with extra instructions, set `Help` on the
`KeyBinding` returned by `Register`. The selected shortcut's inspector shows that text. The list still uses the
short description. [Key blocks](/kiln/wiki/ui-blocks#buttons-and-keys) support the same option.

**Hide HUD** (since 0.2.0-dev.33.43). When the player chooses **Hide HUD** in the game's Esc menu, `Hud.Panel`,
`Hud.Show`, `Ui.Frame`, and the `PlayHud` and `World` drawing of `RenderFrameEvent` should follow it without a change
in your mod. Your handlers are still called, so key and game logic in them goes on. Only the drawing is left out, and
nothing hidden catches the mouse. `RenderFrameEvent.HudHidden` (new) tells you the switch. `Draw` and `WorldOverMenus`
still draw, so check `HudHidden` there. A window that stays open during play as a display should set
`Interactive = false`, so that it is hidden too. `World.Ready` stays true while the HUD is hidden. Not seen in a real
game yet.

Players remap keys in the Kiln menu, and since 0.2.0-dev.29.9 can leave an action unbound. A key Kiln handles doesn't
also reach the game. Letter keys fire during play only, so typing in chat doesn't trigger them. Since 0.2.0-dev.29.3 a
binding's press comes once for one press, also when the game loses the keyboard focus for a moment, and its release
reaches you while one of your windows has a text field focused.

Since 0.2.0-dev.27 a binding can use the mouse: `Mouse4`, `Mouse5`, `MouseMiddle`, `WheelUp`, `WheelDown`, `WheelLeft`
and `WheelRight`, with Ctrl, Shift and Alt (`"Ctrl+WheelUp"`, `"Shift+Mouse4"`; GitHub issue 29). One wheel notch is one
press, and it fires nothing while a Kiln screen has the mouse. The left and right buttons can't be bound. On an older
Kiln these names don't parse: check with `KeyChord.TryParse` if your mod should still load there. Mouse bindings were
covered by unit tests and a test window under Wine.

**Window keys** (since 0.2.0-dev.32.24). A shortcut inside your own windows ("R: refresh") is
`KeyBindings.RegisterWindowKey(id, "R", "Refresh the ledger")`. It is on the Keys page, so the player can move, reset or unbind
it, and it fires only while one of your screens is on top or one of your interactive windows is open: never in play, on the
game's screens, in Kiln's menu or while a text field has the keyboard. Read it with `ui.KeyPressed(binding)` and show it with
`KeyBindings.HintKey(binding)`. Window shortcuts take keyboard keys only. Details: [UI kit](/kiln/wiki/ui-kit#window-keys-and-letter-keys).

Since 0.2.0-dev.28 every key has a name that reads back at the next start (GitHub issue 33). A key with no name of its
own is saved as `Key` and its code (`Key223`), and the OEM keys have names (`Oem8`, `IntlBackslash` and the others). In
0.2.0-dev.27 such a key was lost at the next start; a `keybinds.json` of dev.27 loads and fires on that key again. Like
keys that type, unchorded mouse wheel notches and `Pad:` controller bindings count as play-only and require
`OnGameScreens = true` to fire on the game's own screens (`PadInput.Read()` reads controller sticks and triggers
separately).

Punctuation names (`Backquote`, `Minus`, `Equals`, `Comma`, `Slash` and the others) now mean the key at that place on a
US keyboard, on every layout: a default of `Backquote` is the key left of 1 on UK, German and French keyboards too.
Letters, digits and every other key stay as before: `K` is the key that types K. A punctuation key a layout moves
somewhere else (AZERTY's `,`, Dvorak, the Japanese Yen key) counts as its code's US place. On a non-US layout a binding
saved under a punctuation name in dev.27 may now be a different key: set it again in Kiln > Keys if it moved.
Unit and host tests cover the key mapping.

**Presses as they come: `KeyInput.Listen`** (Kiln.Ui, mod API 0.2.11, since 0.2.0-dev.29.19). For a mod that reads
presses itself: its own "press a key" field, a key it handles by state, a shortcut layer of its own. An action the
player should be able to remap stays a `KeyBindings.Register` binding.

```csharp
var listener = KeyInput.Listen(p =>
{
    if (!p.Down || p.Repeat || p.Captured || p.TextInput) return false;  // play only, presses only
    Save(p.Chord.ToString());                 // "Ctrl+K", "Backquote", "Mouse4": the names the Keys page saves
    return true;                              // keep this press from the game
});
if (!listener.Ok) Log.Info(listener.Reason!);  // no Kiln overlay here (a dedicated server)
```

- Each press has `Down` (false for a release), `Repeat`, `Captured` (a Kiln menu, screen or text field has the input),
  `TextInput`, `Mods` (Ctrl, Shift, Alt), and `Code` and `Chord` as the Keys page stores them.
  `KeyInput.PressCode(vk, scan)` gives that code for a key.
- With `KeyListenFlags.Mouse` (the default) the middle and side mouse buttons and the wheel come too;
  `KeyListenFlags.None` gets keyboard keys only.
- It runs on the game's window thread before the game gets the press: keep it short. Returning true keeps the press
  from the game; every listener still gets every press.
- The listener ends when the mod unloads (or call `Dispose()`). A handler that throws is logged under its mod. Where
  there is no Kiln overlay, `Listen` returns a listener that is not `Ok`, with a `Reason`, and never throws for that.

## The game's inventory slots

`Ui.Inventory` (0.2.0-dev.30, client only) works on the slots the game draws: the backpack, the inventory menu, a chest,
a station, an NPC's crafting.

```csharp
// Ctrl+click marks an item; the game never sees the press
Ui.Inventory.OnClick(new SlotClickOptions { Modifiers = SlotModifiers.Ctrl }, click =>
{
    if (click.ItemEntity.Value == 0) return;           // an empty slot, or a plain stack (no item entity)
    SendToMyServer(click.ItemEntity);                  // your server half checks the item is the player's
    Ui.Inventory.Mark(click.ItemEntity, new SlotMark(new Color(235, 60, 50)));
});
```

- `OnClick` gets a click on a slot with the item's identity; by default the game never sees the press. Clicks count only
  on screens with a pointer, never in the play view. A click is a wish: check it on the server before acting.
- `Mark`, `MarkWhen` and `Hovered` draw a mark over an item's slot, wherever the game draws it, and say which slot is
  under the cursor.
- **Where the press was** (new in 0.2.0-dev.30.3, mod API 0.2.13, GitHub #107, thanks Fuzen777): `SlotClick.Pointer`,
  in the overlay's pixels, the space `UiDraw` draws in and `ui.Pointer` reports (0, 0 is the top left of the game's
  picture). Not UI units.
- **The right slot at every resolution** (0.2.0-dev.30.3, GitHub #107). Through 0.2.0-dev.30.2 Kiln scaled the game's UI
  by the wrong size, so marks, clicks, `Hovered` and docked panels missed the slot whenever the game's pixels per UI
  unit aren't 1: above it at 1440p and 4K (at twice its position at 3840x2160), below it at 1280x720 or with a UI scale
  above 1 at 1080p.
- **Native Backpack scrolling** (0.2.0-dev.32.30, GitHub #206, capability `ui.backpack_scroll`). When capacity mods grow
  the Backpack tab past 128 slots (supporting up to 512 items cleanly instead of overflowing) or taller than the area
  above both action bars, Kiln wraps just the slot grid in the game's scroll view so both action bars stay visible and
  native drag-and-drop, wheel scrolling and controller focus keep working (counts of 128 or fewer stay inline like
  vanilla). Disable with `"ui": {"backpackScroll": false}` in `kiln.json` or `KILN_BACKPACK_SCROLL=0/1`; protected by a
  48-frame trial crash guard (`kiln/state/backpack-scroll.trying` and `.off`).

## Values in the game's own UI

New in 0.2.0-dev.28, for client mods. `Ui.Values` replaces the numbers and bars the game itself draws for an item and
for the local player:

| Member | Replaces |
|---|---|
| `ItemBar(item, provider)` | the number, bar and label of an item's detail view |
| `SlotBar(item, provider)` | the bar on an inventory slot |
| `HeldBar(provider)` | the held item's indicator (a watering can's water) |
| `Hud(HudValue, provider)` | the local player's health, stamina and mana |
| `TooltipLines(item, provider)` | adds lines for an item to Kiln's **Item details** window |
| `Slots()`, `SubscribeSlots(onFrame)` | reads the slots the game drew in the last frame |

- **The picture only.** The server keeps the real values: nothing heals, spends or holds more. A player without the mod
  sees the game unchanged.
- A provider answers `UiProviderDecision.Pass`, `.Replace(new UiBarEdit(...))` or `.Refuse(reason)`. Providers run in
  the order they were registered; the last one that writes a field wins. Five errors in a row remove a provider.
- Providers run inside the game's own UI frame, on its main thread: read values a tick cached, never wait, and never
  call the server world. Keep a label fixed and put changing numbers into the value: each new text is kept until the
  game ends.
- Extra lines show in Kiln's **Item details** window (the pause menu's "Item details" entry, or `OpenTooltipDetails()`).
  Since **0.2.0-dev.32.30** (GitHub #219), `Ui.Tooltip.AddLines` (`ui.tooltip.lines`) also draws registered lines inside
  the game's compact hover tooltip popup, placing `AfterStats` lines before `End` in `TooltipPlace` order so players see
  mod lines directly on hover.

The `ValueBars` sample shows the features enabled in 0.2.0-dev.29 (`ui.values.detail`, `ui.values.slot`,
`ui.values.held`, `ui.values.hud`, `ui.values.tooltip_lines`,
`ui.slots.inspect`). They exist only in a player's game, never on a dedicated server; hooks go in on first use by a
mod, and after a game update these rows stay off until Kiln is updated for that build.

The ammo reveal has been restored on client builds 27054636 and 27063612. The other item value and inventory screens are
part of the 32.8 port.

### Floating damage numbers: `Ui.DamageNumbers`

Added in **0.2.0-dev.32.30** (mod API **0.2.51**, GitHub #217, client only). `Ui.DamageNumbers` provides the framework
for combat-text, damage-breakdown and styling mods to build on: players see unchanged numbers unless a mod subscribes or
hides them. Check `Ui.DamageNumbers.Available` (`"ui.damage_numbers"`) and `Ui.DamageNumbers.UnavailableReason`.

```csharp
if (Ui.DamageNumbers.Available)
{
    using var sub = Ui.DamageNumbers.Subscribe(e =>
    {
        if (e.IsCritical)
            e.Text = $"{e.OriginalText}!";
    });
}
```

- **Edit on first draw (`Subscribe(handler, order = 0)`)**: handlers run once on the UI main thread when each floating
  damage number first draws. Inspect `Id`, `GameInstanceId`, `Target`, `Part`, `Attacker`, `Source`, `ImpactId`,
  `Amount`, `HealthChange`, `Flags`, `DamageTypes` / `HasDamageType`, `WeaponCategory`, `AttackCategory`, `Reaction`,
  `WorldPosition`, `OriginalText`, `IsImmune`, `IsResourceChange` and flag helpers (`IsCritical`, `IsWeakspot`,
  `IsBackstab`, `IsBlocked`, `IsParried`, `IsIneffective`, `IsHealing`, `IsKillingBlow`). Set `Text` (up to
  `MaxTextBytes` = 128 UTF-8 bytes, truncated at a character boundary; use `Hide = true` to hide a number), `Color`
  (`null` keeps the game's colour; alpha scales fade) or `Hide = true`. Five consecutive exceptions isolate the offending
  handler.
- **Hide globally (`Ui.DamageNumbers.Hidden`)**: suppresses drawing while `Subscribe` handlers and `Live` snapshots keep
  running; resets automatically when your mod unloads.
- **Read active numbers (`Live` / `CopyLive`)**: double-buffered `DamageNumberSnapshot` list of numbers currently on
  screen (`ScreenPosition`, `CanvasPosition`, `AgeSeconds`, `DurationSeconds`, `Alpha`, `Scale`, `Text`, `Color`,
  `Hidden`). TestKit exposes `harness.UiDamageNumbers.Frame(...)` for offline tests. Statically verified on client
  `27093864`.

## Item icons and names

New in 0.2.0-dev.29.15: the game's own icon of an item in any Kiln window, screen or crafting panel, and its name in the
player's language.

```csharp
ui.ItemIcon(item, 48 * ui.Scale);                          // the icon the inventory shows
ui.SameLine();
ui.Text(Items.DisplayName(item) ?? "?");                   // "Holzscheite" in a German game
var img = Ui.ItemImage(item);                              // for Image, ImageButton, RenderDraw.Image
if (img != null && ui.ImageButton("pick", img, 40 * ui.Scale, 40 * ui.Scale)) Pick(item);
```

- The icon is read from the player's own game data when a mod first draws it; nothing loads before. A new item shows
  its base item's icon until its own is served. An unknown id, or an icon still loading, draws a grey placeholder of the
  same size, so the layout never jumps.
- `Items.DisplayName` works on any side, also on a joined player's game and in the main menu. On a dedicated server
  (whose data has no texts) it gives the English name. A server has no icons: `Ui.ItemImage` is null and
  `Ui.ItemIconsAvailable` false there.
- **Trimmed** (0.2.0-dev.29.16): the game's icons sit small inside a wide transparent margin. `ui.ItemIconTrimmed`,
  `ui.ImageTrimmed` and `ui.ImageButtonTrimmed` (and `RenderDraw.ImageTrimmed`) draw only the art, as large as fits.
  `ui.ImagePart` and `RenderDraw.ImagePart` draw part of an image, such as one cell of a sprite sheet.
- The overlay holds up to 960 images (fonts, mods' PNGs and item icons together), at most 8 new ones a frame. Kiln keeps
  up to 512 item icons and 48 MiB of them by default (a player can change both in `kiln.json`), and drops those not drawn
  for a while.

## Also

Every mod with a config appears in the Kiln menu's **Settings** list, after Kiln and Graphics. Changes apply as made;
there is no Apply button. **Undo** takes the last change back and **Reset to defaults** asks first. Each setting takes
one line, with **Needs restart** beside its name where needed. Click a slider's number to enter an exact value. `Ui.Screens.Current` and `ScreenChangedEvent` tell you
which screen is open. To draw shapes, text and markers over the game every frame, see [Drawing](/kiln/wiki/drawing).

**When Kiln's overlay doesn't draw** (next to a frame generation mod, and since 0.2.0-dev.29.18 next to OptiScaler,
with the launcher's overlay switch off or after the overlay failed during a session: [Kiln's overlay next to other
tools](/kiln/wiki/in-game#kilns-overlay-next-to-other-tools)), windows and full screens stay closed (their `Show` and
`Open` calls don't throw), HUDs, toasts and drawing don't show, `Ui.Status.Error` carries the reason, and the rows
`ui.windows`, `ui.draw`, `ui.menu_page`, `render.draw` and `kiln.screen` are unavailable with it. Menu entries, key
bindings and UI ticks keep working. Native plugins: `KilnUiStatus.error` gives the reason, frame and pre-overlay
callbacks are no longer called, and `wheel_open` returns `KILN_ERR_UNAVAILABLE`. Since **0.2.0-dev.32.29**, the startup
graphics memory check allows `free budget + max(256 MiB, heap size / 8)` so 4 GB cards no longer turn Kiln's menus off
on boot, and **Settings > Kiln** offers `"Graphics memory check for Kiln's menus"` (`"ui": {"overlayMemoryCheck": false}`
in `kiln.json`, or `KILN_UI_MEMORY_CHECK=0/1`). Since **0.2.0-dev.32.30**, textures upload on an async 16-slot ring,
and swapchain presents and resizes handle `VK_SUBOPTIMAL_KHR` cleanly.

**Kiln's graphics tools** ([Graphics](/kiln/wiki/in-game#graphics), 0.2.0-dev.29.18) have no managed call in this
release. Native plugins read what they do with `graphics_status` in `kiln_ui.h`: the cap, the frame rates, the DLSS in
use, the upscaler behind the game's FSR 3 and a stable reason code when the chosen one doesn't run (the struct is 248
bytes; a 72-byte caller still gets the fields it knows). `graphics_set` is Kiln's own: a plugin's call is refused.
Tools such as the launcher read `kiln/state/graphics.json` in the game folder, written only when it changes.
