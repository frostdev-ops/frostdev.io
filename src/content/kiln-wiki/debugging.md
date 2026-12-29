---
title: "Debugging"
description: "Why a mod didn't load, the support report to send, the fault policy, crash reports, the game's impact memory, and breakpoints in a running server."
status: "works"
updated: "2026-12-29"
---

## Start with kiln.log

`kiln logs --mod my-mod`, or read `kiln/logs/kiln.log`. A mod that didn't load says why, and the others load anyway:

```
mod my-mod 0.1.0 loaded in … ms (layout check … ms, assemblies … ms, OnLoad … ms)
[E] [host] mod my-mod 1.0.0 not loaded: missing dependency sample-lib ^1.0
[I] [host] mod my-mod 1.0.0 skipped: side 'client': not loaded on a server
```

Since 0.2.0-dev.29.16 a mod's line splits its load time: the check of its layout, reading its assemblies, and its
`OnLoad` (with the registration of its event handlers). Kiln reads the mods' files ahead on a background thread while
the game starts (`prefetch: …` in kiln.log; `KILN_NO_PREFETCH=1` turns it off).

Data packs log problems per file.

## The mod list

`echo mods > kiln/control/m.cmd` writes each mod's state, error, load order and cost to `kiln/control/m.result.json`.
`kiln/logs/mods.txt` always holds the current list. In code: `Mods.All`.

In the game, **Mods** in the main menu opens [the Kiln menu](/kiln/wiki/in-game#the-kiln-menu): the mods of every
framework (Kiln, EMF, EML, ShroudForge, SET, Greeneye and the rest), their state and reason, a search and filters for
framework and state, including **Error** and **Needs restart**. The launcher's **Logs** page shows the
same per framework, under **Engines**.

| State | Means |
|---|---|
| Loaded | running |
| Failed | couldn't load; `Error` says why |
| Disabled | switched off after too many faults |
| Skipped | made for the other side, or switched off |
| Unloaded | on request |

## Faults and crash reports

An exception escaping your code is a **fault**. Kiln logs it and carries on. After 5 in 60 seconds it disables the mod and writes a
crash report, and the server keeps running. Fix the cause, then `reload <id>`. Since 0.2.0-dev.33.7 a mod switched off
this way no longer keeps you out of your own world, and a refused join names the missing mods. Tune it in
`kiln/kiln.json`:

```json
{ "mods": { "fault_limit": 5, "fault_window_s": 60, "test_timeout_s": 30 } }
```

`kiln/crash-reports/` also gets a report when an exception goes uncaught on another thread or native code faults. See them on the
launcher's **Logs** page and the admin **Crashes** page.

## Common causes

| Symptom | Likely cause |
|---|---|
| Play shows "N mods did not start" | a mod needs an update from its author for this game build, or failed while starting. Its line gives the reason; the game shows one notice at the first main menu |
| the game freezes at its first loading screen on Linux with NVIDIA | the updated game can freeze under Xwayland, with or without Kiln. Add `PROTON_ENABLE_WAYLAND=1 %command%` to Enshrouded's launch options in Steam |
| kiln.log warns "the game's network session looks stuck" | the game's packet pool is already full. Restart the server; the receive budget cannot empty it ([Dedicated servers](/kiln/wiki/dedicated-servers#the-network-receive-budget-020-dev329)) |
| "wrong thread" | a service called from a timer or `Task.Run`; post back first |
| the server stutters | something blocks the tick thread |
| a content change isn't reapplied at world load | made in `OnLoad`; use `Content.OnReady` |
| items disappear from saves | the item's GUID changed |
| the old version runs after a reload | a thread, timer or static reference keeps it alive |
| a mod you extracted into the game folder doesn't run | that framework's drop-in switch is off for the profile. The list on the launcher's **Play** shows the mod, marked **Game folder**, with **Load them** or **Add it** ([Profiles and mods](/kiln/wiki/profiles#in-the-game-folder)) |
| an EML mod you added is missing while EML's own `dbghelp.dll` is installed | the launcher copies it into `mods/` when it sets up the profile. Start once from the launcher's **Play** ([Your other loader is installed too](/kiln/wiki/other-mods#your-other-loader-is-installed-too)) |
| an EML mod doesn't apply while a ShroudForge mod is on | ShroudForge runs an EML mod only when its own switch for it is on. The launcher and the in-game Mods menu say why it doesn't run, and suggest a switch where one helps ([EML and ShroudForge together](/kiln/wiki/eml-shroudforge#eml-and-shroudforge-together)) |
| one ShroudForge startup mod doesn't apply, and the launcher names it | it failed in ShroudForge's startup pass, often because another mod changed the same data. Since 0.2.0-dev.29.18 the ShroudForge that comes with Kiln starts the game with the others; before, none of them applied. Turn that mod off or look for the clash ([When one startup mod fails](/kiln/wiki/eml-shroudforge#when-one-startup-mod-fails)) |
| the in-game Mods page is empty next to ReShade or another overlay | since dev.24 Kiln takes the graphics device over when the game makes its swapchain, if the PC has one graphics device. When it can't, kiln.log says why |
| Steam shows the game as running for about a minute after you quit (Linux) | Steam's networking library crashes while the game shuts down, and the system writes a crash dump of several gigabytes. No Kiln or mod code is in that crash |
| a long session ends in slow motion, teleporting, then a crash | the game's impact memory filled up. Since 0.2.0-dev.29.19 kiln.log warns before it runs out and names what fills it ([The game's impact memory](#the-games-impact-memory)) |
| the game crashes in the inventory or at the barber with mods' long hair, tails or ribbons | should be gone since 0.2.0-dev.33.42: the character shown there has room for 256 swinging lines instead of 32. Not seen in a real game yet |
| joining a server with a creature mod fails with an error such as `no ApplyImpulseEvent #0` | should be gone once the server runs 0.2.0-dev.33.42. Update your game too: an older one can run such moves differently. Not yet tried with a real join |
| with many mods that change the game's data files, the game stops at its start without a message | the memory the game sets aside for its own data was full. Since 0.2.0-dev.33.42 Kiln checks it at every start and should make more when needed. A test server that stopped before starts now; not seen on a player's PC |
| the key that opens ShroudForge (F9) also does something in a mod | since 0.2.0-dev.33.42 Kiln tells you once and marks both on the **Keys** page, where you can give the mod another key. Not seen in a real game yet |
| a `.rar` is refused | no unrar, 7-Zip or bsdtar on the PC. Extract it and drop the folder |
| the game slows down for seconds at each autosave, on a hard drive | fixed in 0.2.0-dev.29 and 0.2.0-dev.29.3 (GitHub issue 39): Kiln's save data is no longer written when no mod data changed, and Kiln.Saves does its file work on its own thread. The game's write of the world waits for Kiln's file at most 6 seconds; on a slower drive it goes ahead and kiln.log says so, with how long each part of a save took. If it still happens, send a support report: its `tick-stats.jsonl` tells a slow session from a stall at save time |
| the game stutters for about 2 seconds every few minutes while you host, on a hard drive | fixed in 0.2.0-dev.29.17: Kiln's EMF part wrote its status file on the world's own thread about once a minute, even with no EMF mods, and the spawn service did the same when a world was first saved. Both now write on a thread of their own. If Kiln's step still takes over 100 ms, kiln.log names the parts that took the time (`slow tick: …`) |
| the loading screen freezes for seconds at start, on a hard drive | fixed in 0.2.0-dev.29.16: Kiln's check for other mod loaders no longer reads the Windows folder's DLLs and runs on its own thread, and the mods' files are read ahead. Not yet checked on a real hard drive |
| the game or server closes at its start and names mods | Kiln stopped the start on purpose, so a world doesn't lose its mods' progress: [When Kiln stops the start](/kiln/wiki/dedicated-servers#when-kiln-stops-the-start). Don't restart; fix the mod list |
| the game crashes at its start with a frame generation mod (NVIDIA Streamline) | fixed in 0.2.0-dev.29: with Streamline installed Kiln leaves its overlay's drawing off (mod windows, on-screen drawing and screen effects), while key bindings, menu entries and mod loading keep working. `KILN_UI_OVERLAY=1` tries the drawing anyway, `KILN_UI_OVERLAY=0` switches it off. Not yet tried on a PC with such a mod |
| the overlay stays off after a crash at start | if the game closes while Kiln's overlay starts, the next start leaves its drawing off and kiln.log says why; after a minute without it, the next start tries once more. Since 0.2.0-dev.29.3, adding, removing or replacing a graphics wrapper (a frame generation mod) also allows one new try. Since 0.2.0-dev.29.18 a game that closes in the overlay's first frames counts too; on Windows a quit then costs one start without the overlay ([details](/kiln/wiki/in-game#kilns-overlay-next-to-other-tools)). Remove `kiln/state/overlay-start.guard`, or set `KILN_UI_OVERLAY=1`, to try again yourself |
| Kiln's menu is missing next to OptiScaler, or the game closes right after the main menu with OptiScaler's frame generation | since 0.2.0-dev.29.18 Kiln's overlay steps aside for OptiScaler's own menu and frame generation, and a failure of the overlay no longer ends the game. To have Kiln's overlay, turn OptiScaler's menu and frame generation off in `OptiScaler.ini` ([Kiln's overlay next to other tools](/kiln/wiki/in-game#kilns-overlay-next-to-other-tools)) |
| one of Kiln's files is missing, or an install ends with "Access is denied" (Windows) | usually an antivirus. Since 0.2.0-dev.29.18 the Runtime page names the file and offers **Repair** ([Antivirus](/kiln/wiki/install#antivirus-windows)) |
| the launcher's window stays empty or black (Linux) | [A black launcher window](/kiln/wiki/install#a-black-launcher-window). Since 0.2.0-dev.29.18 the launcher shows a message with what is left to try |
| the launcher refuses a server's modpack: "the modpack lacks what the server requires" | update the Kiln launcher to 0.2.0-dev.29.18 or newer: since then a server names its ShroudForge (and other engines') mods by their Library entry, which an older launcher doesn't match ([Join a modded server](/kiln/wiki/modpacks#install-the-servers-modpack)) |
| another mod's chat command gets "Unknown command" from Kiln | fixed in 0.2.0-dev.29.17: a `/` line that names no Kiln command goes to the game and other mods ([Other mods' slash commands](/kiln/wiki/in-game#other-mods-slash-commands)) |
| one key press opens and closes a mod's window at once | fixed in 0.2.0-dev.29.3 for a focus change while the key is held. If it still happens, kiln.log has a line `ui: key … went down again … ms after its last press`; send it |
| a mod's settings page says its file couldn't be saved | a read-only folder or a full disk. Since 0.2.0-dev.29 the page says so until a later save works |
| ground, blocks or water that a mod changed outside a Flame Altar's area are back as before after a while | the game puts such areas back about 30 minutes after everybody has left. Since 0.2.0-dev.33.43 what a mod changed there should stay, and so should trees a mod removed with the default settings. What is already gone does not come back. Loot, creatures and what players chop still return |
| after you leave a world and load one again without closing the game, a mod's creatures or riders lose their pose | should be fixed in 0.2.0-dev.33.43 |
| a mod that picks creatures or objects by their components mixes them up or skips some | should be fixed in 0.2.0-dev.33.43: Kiln kept an old answer when another kind took the same place in memory |
| the launcher says "Could not find EOCD" | the mod or modpack file is incomplete. Download it again. Since 0.2.0-dev.33.43 the launcher should say so itself |
| a character with skills from mods doesn't open in the save editor | should open since 0.2.0-dev.33.43 |
| pictures of mods in the character creator at the main menu are a plain colour | should show since 0.2.0-dev.33.43 |
| pieces of one mod that share a model file all have the same colours | should be fixed in 0.2.0-dev.33.43, once the mod is prepared again |
| a player joins a server with about 80 mods or more and has none of them | should be fixed once the server runs 0.2.0-dev.33.43 ([When a server refuses you](/kiln/wiki/modpacks#when-a-server-refuses-you)) |
| Kiln uses much memory with large mods | since 0.2.0-dev.33.35 kiln.log lists once per start what Kiln holds for each mod (package, cooked files, effects); `kiln/state/memory.json` keeps the highest numbers of the latest session |

## Save a support report

When mods don't load and the log doesn't say why, save a report. One zip answers what a maintainer would otherwise ask
over several posts: which Kiln, which OS and Proton, which game build, what is in the game folder, what the profile loads
and what the last start did. If you help someone, ask them to send that zip.

- **Launcher:** the **Logs** page, **Support report** above the tabs, then **Save report**. It asks where to put
  `kiln-report-<date>.zip`. **Copy summary** copies a few lines for a forum post. It works with no game found yet, and on
  a server's Logs page. Since **0.2.0-dev.32.30**, collecting the preview runs in bounded workers with a 20-second
  timeout, offering **Retry** or **Save** if a slow drive or hung file hits the limit. Since 0.2.0-dev.29.18
  **Send to Kiln support** there posts it for you in #support on the Kiln Discord, after showing exactly what goes
  ([Kiln's Discord in the launcher](/kiln/wiki/install#kilns-discord-in-the-launcher)). A report can also be sent without
  a Discord sign-in where the service offers it (since 0.2.0-dev.32.2).
- **Servers and manual installs:** `kilnctl report [NAME] [--dir D] [--out FILE] [--print]`. `NAME` is a server
  instance, `--dir` a server or game folder. With neither it uses the game Steam knows. `--print` writes the summary to
  the terminal instead of a zip.

It only reads. Nothing is written to the game folder, and the game may be running. The report also warns when
Kiln Auto Loot runs with Auto Loot Plus (Full or Lite) or XHL Auto Loot: both try to smash or loot the same things.
Turn one off.

**In the zip:**
- the end of enabled mods' own `.log` and `.log.old` files in their data folders (since 0.2.0-dev.32.3), including
  profile-specific data and game folders on `\\?\` paths. Names, paths and IDs are cleaned like the other logs;
  **What's in this report** lets you leave them out. Saved data, worlds and settings from those folders are not included;
- `summary.txt`: the findings in plain sentences (for example "3 mods in the game folder are not loaded by the profile
  'My mods'", with the fix), then the system, the game, Kiln in the game, the profile and the last start;
- `report.json`: the same findings for tools;
- the end of `kiln.log`, `proxy.log` and `eml.log`, and the newest crash report;
- since 0.2.0-dev.29, the end of `kiln/logs/tick-stats.jsonl`: Kiln's step times per minute and world, so a slow session
  can be told apart from a stall at save time. It says how long the game's own wait for its world jobs, each Kiln
  service or plugin and the slowest subscribers took, with a breakdown of each minute's worst step. Since
  0.2.0-dev.29.17 `kilnctl tick-compare BEFORE AFTER [--json]` compares two such files: per-world step time, steps over
  budget, and each mod's share (GitHub #57). Since 0.2.0-dev.29.19 a single-player world's pauses (the game's menu
  open) go into their own `paused_ms` field instead of reading as stalls, and each world's minute line ends with the
  fill of the game's [impact memory](#the-games-impact-memory). Since 0.2.0-dev.32.9 its `net` section gives packet
  pool use and the game's network error counts;
- since 0.2.0-dev.29.8, `kiln/state/hooks.json` has a `codePatches` list: each place where the game's code in memory
  differs from the game file, which module changed it, and for a redirected call what it called before. It finds two
  mods that change the same spot;
- since 0.2.0-dev.29.9, kiln.log lines for EMF mod windows: the title and rows when one opens, each click the mod gets,
  and when it closes;
- Kiln's state files, and `profile.json`, `chain.ini` and `kiln.json` as they are, after the removals below;
- the launcher's log, which since 0.2.0-dev.29.10 lists what each add to the Library took and each file it left out, with
  the reason;
- lists of the game folder, Kiln's folder and each framework's mods folder: names, sizes and dates only;
- since 0.2.0-dev.29.18, XHL-Core's own log (`XHL-Native-Plugin-Host.log`) when XHL-Core is installed, `OptiScaler.ini`
  (and OptiScaler's log when it writes one) when OptiScaler is in the game folder, and on Linux a `WebKit sandbox:` line.
  `report.json` has a `versions` object for tools (Kiln, the launcher, the system, the Proton or Wine build or Windows,
  the game's build, how many mods are on, a Steam Deck); it names no mod;
- since 0.2.0-dev.29.19, other mods' own logs from the game folder, when they are there: Building Tools'
  (`BuildingTools.log`, `BuildingTools.prev.log`), ShroudLink's (`shroudlink.log`) and Auto Loot Plus'
  (`auto-loot-plus.log`), the last 192 KiB of each, with your paths and names taken out as in Kiln's own logs. Their
  settings are not read. On Linux it also says how the launcher's window was drawn
  ([A black launcher window](/kiln/wiki/install#a-black-launcher-window)).

The report calls `steam_api64.dll` in the game folder Steam's own Steamworks DLL (since 0.2.0-dev.29.12; before, "an
unknown DLL"), lists an EML mod that is on but could not be applied as "on, not applied" with the reason (since
0.2.0-dev.29.8; before, "off"), and says what doesn't run of a mod that only partly runs under Kiln (since
0.2.0-dev.29.16). Since 0.2.0-dev.29.18 it says when one of Kiln's files is missing from the game folder or an
antivirus blocked an install (also after the launcher was closed), names a ShroudForge startup mod that failed with its
error, and counts ShroudForge's own errors and warnings. Since **0.2.0-dev.32.30**, it also flags `.NET` host startup
failures (`clr-failed`, spotting stale `mods.json` records by boot ID, PID and timestamp), `KILN_NATIVE_INIT_UNSUPPORTED`
mismatches (with the init caller, side and executable build SHA-256 prefix), OptiScaler placed as `dbghelp.dll` under
Wine/Proton (blocking the .NET host with `0x8007013d`, recommending `dxgi.dll` with `WINEDLLOVERRIDES="dxgi=n,b"`; since
0.2.0-dev.33.40 C# mods should start there all the same), and
key clashes when both Kiln's menu and OptiScaler's `ShortcutKey` default to `Insert`.

The zip is usually under 1 MiB, and cut at 6 MiB before compression.

**Removed from every text:** your user name, your home folder, the machine name, Steam account names and ids, and IP
addresses (except your own machine's 127.x). In JSON, values of fields named like a secret or an address (token, password,
key, cookie, host and similar) are replaced.

**Never read:** saves and world data, mod settings (`kiln/config`, including `network.json`), the admin pages' data, the
contents of any mod (only names, sizes and dates), and Steam's files except the name of the compatibility tool, your
launch options and the account names it needs to remove. `summary.txt` ends with this list.

Read `summary.txt` before you post it. A character or server name you chose can appear in a log line, and the report
can't recognise that.

If something is broken, the report still works: no Kiln, no game folder, a damaged profile or an unreadable file become
lines under "Not readable", and the rest is written. Unit and launcher tests cover the report writer.

## The game's impact memory

New in 0.2.0-dev.29.19. The game keeps every hit and attack in one 16 MiB pool per world. When the pool is full, new
hits fail, the world slows down and the game can crash; a player's two-hour session ended that way. Kiln now watches
the pool. It only reads it and changes nothing in the game, on a player's game and on dedicated servers.

- kiln.log warns the first time the pool is **50, 75 and 90 %** full in a session, and names the five programs that
  fill it most (one that isn't the game's own is marked "a mod's program"). At 75 % it also lists the oldest hits still
  alive, which is what to send us.
- `kiln/logs/tick-stats.jsonl` carries each world's fill in its minute line (`"impact": {"used_pct": ..., "peak_pct": ...}`).
- A text file `kiln/control/impacts` in the game folder with `dump` lists the top programs and the oldest hits once
  while the game runs; with `off` the watch is off until you remove the file.

If kiln.log warns, send it with a [support report](#save-a-support-report).

## Hooks and other DLLs

When a feature stops working next to another DLL mod, check the hook lines in kiln.log (new in dev.21):

```
[kiln] hooks: chat/ChatLogAdd chained over enshwick.dll+0x11ea80
[kiln] hooks: xhl.dll+0x4410 hooked over Kiln's chat/ChatLogAdd (Kiln's detour stays armed; it is reached through their jump)
[W] [kiln] compat: overlap: xhl-core.dll+0x11ea80 hooked chat/ChatLogAdd before chat, emf; Kiln chained over it. ...
```

`kiln/state/hooks.json` lists every hooked function, its links in order, overlaps, the compat rules that fired and
(since 0.2.0-dev.29.8) `codePatches`, every place another module changed the game's code. Since 0.2.0-dev.29.19 these
lines name the other module's file after its name, for example `xhl.dll+0x4410 [mods/xhl/xhl.dll]`, and `hooks.json`
carries it as `path`. The
fix for an overlap is usually to load the other DLL late:
[closed-source DLL mods](/kiln/wiki/other-mods#closed-source-dll-mods). For your own hooks: [Hooks and patches](/kiln/wiki/hooks).

## Breakpoints

`kiln debug` attaches [netcoredbg](https://github.com/Samsung/netcoredbg) to the mods in a running local server: breakpoints, stack,
locals, watches, stepping.

> A breakpoint pauses the whole server, for everyone on it. Debug on a test server.

[VS Code](/kiln/wiki/vscode) bundles the debugger. For another editor:

1. Get netcoredbg's **win64** build (tested: 3.2.0-1092), even on Linux. Put `netcoredbg.exe` in `tools/netcoredbg/` in Kiln's data
   folder, or set `KILN_NETCOREDBG`.
2. Deploy a Debug build, so its `.pdb` goes along: `kiln deploy --reload`.
3. Start the server: `kiln run --server <name>`.
4. Use `kiln debug --server <name> --dap` as your debug adapter, and send an `attach` with no `processId`.

`kiln debug --server <name>` alone shows what it would run. Debug on the machine that built the mod: breakpoints match the
`.pdb`'s paths.

Disconnecting or closing your editor never ends the server, and a server in a Steam library is always refused. These can still hurt:

- killing netcoredbg while attached ends the server with no save: disconnect instead;
- a mod that leaks its old copy can make breakpoints miss and a disconnect end the server. `kiln debug` warns; restart first;
- watch expressions run in the server.

After `kiln reload`, disconnect and attach again.

Tested on dedicated servers under Linux and Wine. Windows servers are untested.

### A game client

`kiln debug --client <install> --allow-client-pause` attaches to the mods in a running **game client**, on Windows or under
Proton. Automated tests use simulated processes. A breakpoint pauses the whole game, and a stopped client can lose
its connection to the server it joined.

- **Consent first.** `--client` without `--allow-client-pause` (`"allowClientPause": true` in a VS Code configuration)
  starts nothing and answers `pause_consent_required`. `--max-pause-ms` (100 to 60000, 5000 by default for a client) makes
  `kiln debug` continue by itself when a breakpoint holds the game longer; it is best effort, not protection.
- **Look without pausing:** `kiln debug --client <install> --observe` follows Kiln's log and the session mode (menu,
  hosted, joined) and starts no debugger, so it needs no consent. `--json` gives one object per line.
- The game or server must allow it: `"developer_debugging": true` in `kiln/kiln.json` (the launcher's Settings, the Kiln
  card, "Developer debugging"), then start it again. `--client` takes a Kiln install id or the game folder.
- `kiln debug` proves the process it attaches to (its Windows PID, creation time, image hash and a session nonce) and
  never picks one by name. A game inside the Steam Linux Runtime container cannot be reached from outside it.
