---
title: "The Kiln menu in the game"
nav: "The Kiln menu"
description: "Open the full-screen Kiln menu, change settings and keys, browse commands, inspect conflicts and use Creative's visual pickers."
status: "works"
updated: "2026-12-28"
---

Press **Insert**, or choose **Mods** in the game's main or pause menu. Kiln's menu is a full-screen page in the game's
look. **Esc** or the controller's **B** goes back one step: out of a question, back from a page, to the section list,
then out of the menu. **Q / E** or **LB / RB** switches sections.

Kiln remembers your last page during this session, including the selected setting and your place in the list.
Press **Mouse 4** to go back and **Mouse 5** to go forward. If there is no earlier page, Mouse 4 leaves the menu open.
A shortcut to a particular screen still takes you straight there.

[Check your first mod in the game](/kiln/wiki/quick-start#see-it-in-the-game) to see where Kiln shows its load order.

## Sections

| Section | What it shows |
|---|---|
| Mods | mods of every framework, their icons, versions, state and reasons for errors; select a mod for its actions and settings |
| Settings | search for a mod or one of its settings, then filter within the mod |
| Keys | bindings grouped by mod, with Keyboard and Controller columns; shared bindings are marked |
| HUD | in a world, arrange the game's HUD, player bars and mod panels |
| Server | the host, connection, mod sync, warnings and server mods; server windows you can choose to open. Those windows wrap their lines and you can resize them (since 0.2.0-dev.32.20) |
| Commands | in a world only: the server's commands you may use |
| Conflicts | what mods change, which value wins and why; names first, raw details on demand |
| Mods' own sections | up to two per mod, between Conflicts and Developer; the list scrolls when needed |
| Tools (Developer) | Log, Hooks and Status, including network counters and a test notice |

In **Mods**, sort by name, author, load order or the date you added a version to the launcher's Library.
Sorting changes only this list. Manually copied mods, Copy mode profiles and servers have no recorded import date,
so those entries come last in either date order. When a mod offers a homepage, select the link under its name
to see the destination. You can open it, copy the address or cancel.

**Settings** and **Keys** have the same sort choice beside the search (since 0.2.0-dev.33.18). Settings starts in load
order and Keys by name; Kiln's own entries stay first.

Choose a mod and open **View installation**. **Copy path** puts the full folder path on the clipboard,
even if it wraps across several lines. The launcher handles versions and updates.

The page refreshes authors and descriptions after a reload. While it stays open, it checks for manifest changes
every two seconds. If a read fails, Kiln keeps the last readable text and shows a warning. Mod authors can also
[refresh the details](/kiln/wiki/cli#for-scripts-and-agents) without reloading code.

**EMF mods** (since 0.2.0-dev.32.24) have **Enable mod** or **Disable mod** as their gold button, because Kiln runs them
itself and EMF's own console and Mods tab don't open. The change applies at the next start. A mod switched off in the
launcher's profile can't be turned on here: its button is dimmed and points to the launcher's **Profiles**. When others
need a mod (EMF's Lua host `lua`, for one), a line names the mods that stop with it. See [EMF mods](/kiln/wiki/emf-mods#install-a-mod).

## What's new after mod updates

Since 0.2.0-dev.32.28, when a Kiln mod you have updates and its author wrote notes for the new version, the main menu
shows them once, in one window for every mod that updated: each mod's icon and name, "1.1.0 → 1.4.0", and the new
versions' notes, newest first (at most ten versions a mod; the rest are on its Mods page). Tick **Don't show this mod's
updates again** under a mod to stop it for that mod. **Got it**, the **X**, **Escape** or a controller's back closes the
window and counts the notes as read. It opens at the main menu only, never in a world. A mod you just installed shows
nothing, and neither does the first start with this Kiln (it only records each mod's version), so the first window
comes with the first real update after that.

Every mod with notes also has **WHAT'S NEW** on its Mods page: the newest version's notes, **Show every version** for
the rest, and a **Show after updates** switch for that mod. To turn the window off for every mod, switch off **Mod
changelogs** under **Settings > Kiln**. Mod authors write the notes in the [manifest](/kiln/wiki/manifest#notes-per-version-changelog).

## Settings and keys

Search **Settings** for a word such as `chest` to find mods with matching settings. Open a mod to narrow
its list. Matches keep their headings. If only a setting's internal key matches, the row shows that key too.
**Ctrl+F** or **Y** (Triangle) focuses search. Clear the search to see the whole form.

Settings take effect as you edit them. **Undo** takes back the last change. When a search is active,
**Reset to defaults** still covers the entire mod. The confirmation tells you how many hidden settings will change.
You can undo a reset. **Modified** marks non-default settings; **Needs restart**
marks a value saved for the next launch. A setting is one row, with its explanation in the side panel.
Server-locked values are read-only when you join someone else's world.

Since 0.2.0-dev.33.42 a mod can do more here, and none of it has been seen in a game yet:

- A setting that holds items opens a page with icons and a search, instead of typed item names.
- Some settings show only once you pick the option they belong to.
- With two or more sections, the arrow at a caption closes and opens one.
- A mod's settings can be in your language.
- A colour picker has a box for the colour's code: type or paste `#1E90FF` or `30, 144, 255`. With a controller you
  get a letter board.

A mod that remembers where you put its windows has a **Clear UI placement** button next to **Undo** on its form (since
0.2.0-dev.33.14).

Some settings include a picture or animation in the side panel. Highlight a choice to see it before you
commit. Cancel to return to the current choice. **Reduced motion** keeps animated previews on the first frame.
For a slider, pause over it before using the wheel. Once it responds, small movements inside it keep adjusting
the value. Move off it to scroll the page. Sliders also have **-** and **+** buttons (since 0.2.0-dev.33.17): click for
one step, hold to keep stepping.

Under **Settings > Kiln**, choose text size (80–140 %), blur (On, Dim only, Off), reduced motion, interface sounds,
look, language and controller glyphs. Automatic glyphs currently show Xbox buttons; choose PlayStation or Nintendo
Switch yourself when needed. **Match game UI scale** follows the game's own scale by default. **Mod changelogs** (on by default) lets the main menu
show a mod's new notes once after it updates ([What's new](#whats-new-after-mod-updates)).

On **Keys**, select a cell and press its new key or button. A mod can offer several shortcuts for one action.
Select **Unbound** to fill an empty slot. Reset restores its default and Unbind clears just that slot.
You can hold a stick click, shoulder button or trigger while pressing another controller button. For a mod
that lets you choose a click modifier, tap and release Ctrl, Shift or Alt on its own. Saving bindings in an
older Kiln version can drop the extra shortcuts.
The menu's own binding cannot be removed. The hint bar follows the input device you use; the right stick scrolls.
The chat log's key, **Chat log (in the chat field)**, is here too, and can be a controller button
([The chat log](/kiln/wiki/in-game#the-chat-log)).

Select a shortcut to see any extra instructions its author included, such as how long to hold the button.

## Arrange the HUD

1. In a world, press **Insert** during play and choose **HUD**. If **Arrange on screen** is dimmed in the pause menu,
   return to play first. A part the game has yet to show, such as a boss bar, may also be unavailable.
2. Choose **Arrange on screen**. Drag an outline to move it, or select one with the D-pad. The game keeps running.
3. Choose **Apply** to save the layout for this profile or **Cancel** to go back to the saved layout.
   Use the **HUD** page for exact bar offsets, colours and visibility.

Lines from different mods can share a box. Moving or hiding a corner box affects every line in it,
including [EMF text](/kiln/wiki/emf-mods#hud-text). For a shortcut straight to arrangement mode, assign **Arrange the HUD**
on the **Keys** page. It starts unbound.

## Commands

Search commands or select one mod. The server sends only the commands and arguments your permissions allow.
Commands of other loaders are not listed. A server without the list says so; `/help` still works.

- **Copy** copies the shown line, placeholders included.
- **Use** keeps the words before the first argument and closes the menu. Open empty chat within 30 seconds to fill
  in the rest. Kiln never sends it for you and never replaces a line you already started.
- Use needs **Chat completion** on and a server whose commands start with `/`.
- The **Commands** binding on Keys has no default key.
- Under Tab completion in the chat, the chosen command shows how to type it and what it does, from this same list
  (since 0.2.0-dev.32.24).

## Creative

The host's **Creative** menu uses the same UI kit. **Items** fits the display and Kiln size, shows the game's item
names and puts character looks such as “Beard: Full” in their own category. Level, rarity, upgrades, gem slot and
count use visual pickers. **Powers** and **World** use the same rebuilt layout.

Creative mode's rules and permissions are separate: see [Player rules and creative mode](/kiln/wiki/player-rules).

## Notices

Kiln and mods' notices stack at the left, clear of the game's HUD; a server notice appears under the compass.
Reduced motion shows them without sliding or fading.

After a start, the launcher Play page shows **N mods did not start**, with each mod's name and a one-line reason.
The game shows one notice at the first main menu. A mod may need an update from its author for this game build,
or may have failed while starting. Read its reason rather than assuming every installed mod ran.

An unverified game version asks whether to continue with mods; the question starts on **Yes, continue with mods**.
See [Starting without mods and backups](/kiln/wiki/backups) before choosing No for a modded world.
