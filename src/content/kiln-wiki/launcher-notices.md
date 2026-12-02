---
title: "Launcher tray and notices"
nav: "Tray and notices"
description: "Keep the launcher in the tray, see updates while playing, and find out which mods did not start."
status: "pending"
updated: "2026-12-01"
---

Since Kiln 0.2.0-dev.32.9, **Settings > General > Tray and notifications** has two switches.

## Keep running in the tray when closed

This is **off by default**: closing the window quits the launcher. Turn it on to keep the launcher running after
closing its window. The tray menu has **Open Kiln Launcher**, **Play**, **Check for updates** and **Quit**.
Play brings the window forward and runs its normal checks and questions; it never skips them.

Servers, watchers and update checks keep running while the launcher is hidden. Quit ends the launcher; unsaved work
brings the window back for its normal question. Starting the same launcher version again brings its hidden window
back. A different version still shows the **already running** screen, with choices to show or close the other launcher,
try again, or quit.

## Desktop notifications

These are **on by default**, separate from keeping the launcher in the tray. While the launcher is hidden, minimised,
or behind the running game, a desktop notice tells you about:

- a Kiln update found or ready to restart (builds with launcher updates);
- mod updates found by a check;
- mods that did not start;
- a game update to a version Kiln has not verified.

An event is considered once per launcher run, with at most three notices a minute. Switching notices on does not show
old events. Where the desktop supports it, clicking a notice brings the launcher to Play; a Kiln update opens its
update notice. An update's restart countdown waits while the window is hidden.

## When a mod does not start

After a game start, Play shows **N mods did not start**, each with its name and a one-line reason, such as
“needs an update from its author for this game build” or “failed while starting”. The game shows one notice at its
first main menu too. Read the reason, update the named mod if needed, or
[save a support report](/kiln/wiki/debugging#save-a-support-report).

The mod list's **…** menu has All on, All off and **Restore the mod set from before …**. After a bulk change,
**Undo** stays on the strip under the list for 20 seconds. See [Profiles and mods](/kiln/wiki/profiles#the-list-on-play).

## Platform limits and testing

There is no tray or desktop-notice feature in **Steam Deck Game Mode**. On **GNOME**, the tray needs the
AppIndicator extension. Where there is no usable tray, closing quits rather than leaving an unreachable window.
Linux notification click actions depend on the desktop's notification tools.

Tray notices on a real Windows or Linux desktop and the mod-start notice in a running game are **not yet verified**
in the 32.9 notes. Unit and host checks are not a desktop test.
