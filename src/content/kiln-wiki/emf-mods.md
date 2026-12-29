---
title: "EMF mods"
nav: "EMF mods"
description: "Install EMF DLL and Lua mods on Kiln with API v49 (EMF 0.6.22) support: how Kiln hosts them without EMF's loader, what works, the current differences and the limits of what was tested."
status: "partial"
updated: "2026-12-29"
---

Kiln runs mods made for EMF (the Enshrouded Modding Framework), DLL and Lua mods, up to EMF 0.6.22 / API v49 (0.6.14 / v46
since **0.2.0-dev.29.12**, 0.6.11 / v42 since dev.28, 0.6.8 / v40 since dev.27). You do not need EMF's `dinput8.dll` or its core.
Kiln's EMF part is installed by default. Since **0.2.0-dev.32.23** Kiln runs the mods itself and **never loads EMF's own
loader**, which could stop Kiln features from working ([When EMF itself is installed](#when-emf-itself-is-installed)).

Kiln implements all 144 C functions in EMF API v49. **103 follow the full contract and 41 have limits.**
A function can depend on the game build or on whether you are playing or running a dedicated server.
See [what works for a mod](#mods-built-for-emf-063-to-0622) and [the differences](#what-doesnt-work-yet).

## Install a mod

1. Put the mod in `emf/mods/<mod>/` in the game folder, with its `mod.json` and DLL, or as a single
   `emf/mods/<name>.dll`. Or drop it on the launcher window: it shows up in the list on **Play**.
   Since 0.2.0-dev.31.3 Kiln brings EMF's own Lua host (1.43.0), so Lua mods work without EMF's `lua` mod. Since
   0.2.0-dev.32.24 that host comes from EMF 0.6.23, built for the game update of 2 December (and since **0.2.0-dev.32.30**,
   built and staged directly from Kiln's own source, GitHub #142 / #208): with EMF 0.6.22's host, Lua mods stopped working
   after that update. Since **0.2.0-dev.33.30** an old copy of "Lua Scripts" in your profile or in `emf/mods` no longer
   stops Lua mods, and a switched-off one doesn't either: Kiln uses its own unless yours is newer, and Kiln Doctor names
   what is left over.
2. Switch it on. Most EMF mods start switched off. Kiln creates `kiln/config/emf/<mod>.ini` at the first start, with
   every setting at its default. Set `enabled=1` there, or use the launcher's settings editor. An EMF mod in your
   profile is switched on in the launcher or in the game's Kiln menu (below).
3. Start the game or the server. `kiln/logs/kiln.log` has one line per EMF mod, and each mod logs as `[emf:<mod>]`.

If EMF ran in this folder before, the first start takes your old values from EMF's own config. After that, edit Kiln's
file: Kiln rewrites EMF's copy at each start. Since 0.2.0-dev.32.24 Kiln also reads EMF settings files saved as UTF-16
(for example with non-English text), and takes the on/off switch you set in EMF's own loader once, when you move to Kiln.

If you copied an EMF mod by hand and it is missing files, open **Doctor** and run **Check again**.
The full scan names incomplete installations. Add the complete download in **Library**. Doctor leaves the
original folder in place.

**Mods stay on when you switch them on** (0.2.0-dev.32.24). An EMF mod like Beastmaster used to stay off after you
switched it on in the launcher, because Kiln had written `enabled=0` into its settings file when the mod ships switched
off, or after a start with the mod off. Kiln no longer switches EMF mods off by itself. Switching one on in the launcher
now also sets `enabled=1` in its settings file when that file said off. If a mod's own settings keep it off, its row on
the in-game Mods page says which file to check.

**Switch EMF mods on and off in the game** (0.2.0-dev.32.24). EMF's own console and Mods tab don't open under Kiln. Each
EMF mod has an **Enable** or **Disable** button in the Kiln menu (**Insert**, then **Mods**); it applies at the next start
([Kiln menu](/kiln/wiki/kiln-menu)). A mod switched off in the launcher's profile stays off, and its button points to the
launcher.

**EMF's whole download** (0.2.0-dev.29.18). Drop EMF's zip on the launcher and its Lua mods (Beastmaster, Bounty
Board, Wandering Champion, Grave Keeper, Hand-over, Kill Counter, Life Skills, Minimap, Necromancer) come in as EMF mods,
beside its DLL mods. Before, they were left out as "not a recognised mod package".

- EMF's `lua` mod reads Lua mods only in `emf/mods`, so Kiln copies each one you switch on there. The Lua examples and
  the starter in EMF's download are left out, as EMF doesn't install them either.
- Lua mods you put into `emf/mods` yourself now show as loading instead of "Can't run". When EMF's `lua` mod is missing
  or switched off, the launcher says that instead.
- **A missing required mod is named before Play** (0.2.0-dev.30.2). An EMF mod whose required mod isn't installed,
  switched on or in its version range says so on its row before you play: "Needs EMF's lua mod >=1.36, which isn't
  installed." For EMF's own mods (lua and the Lua mods in EMF's download) it adds that they come with EMF's release:
  add EMF's zip with **Add mods**, or open **Get EMF**. The check also runs when EMF's loader files are in the game
  folder, because Kiln, not that loader, hosts the mods.
- **A mod that needs something Kiln doesn't have yet** (since 0.2.0-dev.32.23) shows "Some features are not available
  yet" on its row, with the function names; the rest of the mod can still run. Before, such a call was lost silently.
- EMF's own files in its download (its core, its builder of EML content and its frame-time recorder) are no longer
  added as DLL mods, which Kiln would have loaded at every start: they are part of EMF, and Kiln says so.

Which mods load:
- A mod marked `client` doesn't load on a dedicated server.
- A mod whose required mod is missing, off or too old doesn't load, and the log says why.
- A mod that needs an EMF API newer than v49 is refused, with the version it needs.

## On a server

Since **0.2.0-dev.33.40** the launcher, `kilnctl` and the Docker image put EMF mods into `emf/mods` on your own server
or a rented one: a mod alone, in a larger download or in a modpack. Before, they were left out without a word. This has
not yet been seen on a real server or a rented one with players.

- A mod whose own file says it is off at first is switched on, unless you already decided that in its settings.
- EMF mods you put there by hand stay as they are.
- A mod with `"side": "client"` in `mod.json` stays off the server. Kiln tells you why.
- An enabled EMF mod on the server goes into the players' modpack if it says `"clients": "mod"` and is not server-only.

<a id="mods-built-for-emf-063-to-068"></a>

## Mods built for EMF 0.6.3 to 0.6.22

A mod built with EMF's SDK doesn't start on a host whose table is smaller than the one it was built with. Kiln served
EMF 0.6.0's table until 0.2.0-dev.26, so every EMF DLL built since 0.6.3, and with EMF's `lua` mod every Lua mod of a
current EMF (Beastmaster, Necromancer, Bounty Board and the others), stayed off unless EMF itself was installed. Since
0.2.0-dev.27 the table is EMF 0.6.8's and they start.

EMF 0.6.10 (API v41) and 0.6.11 (v42) added no function, only two fields: `stuck_seconds` on move orders, with the
flag `EMF_MOVE_PEACEFUL_ALL`, and the door each point of a path goes through (`EmfPathResult.doors`). Since
0.2.0-dev.28 Kiln says version 42, so a mod whose `mod.json` says `"emf": 41` or `42` loads instead of being refused,
and `emf::has_v41()` and `has_v42()` answer true. `enemy_move` and `path_find`, the functions those fields belong to,
now support movement orders and path queries with the [limits below](#what-doesnt-work-yet).

EMF 0.6.13 (API v43) and 0.6.14 (v44 to v46) added seven functions: the game's own permissions of a player
(`player_permissions`), breaking player-built blocks (`break_blocks`, `block_at`, `find_wall`) and villager moves
(`villager_move`, `villager_move_cancel`, `villager_moving`). EMF 0.6.14's own Lua mod 1.39, Night Raids 1.2 and
Villager Jobs 1.5 need the whole v46 table to start, so until **0.2.0-dev.29.12** they stayed off on Kiln ("this mod
was built for EMF API v46; the core is v42"), and with that Lua mod every Lua mod. Since 0.2.0-dev.29.12 Kiln serves
the v46 table. The block queries and queued breaking work on Kiln's building service since 0.2.0-dev.30.6;
`player_permissions` since 0.2.0-dev.32.17 and villager moves since 0.2.0-dev.32.23. Night Raids can query
walls and player-placed terrain. Since 0.2.0-dev.29.17 a mod that asks why
breaking blocks is unavailable gets EMF's own "not available on this game version", which Night Raids 1.2.1 compares
(GitHub #43).

EMF 0.6.19 (API v47) added `find_wall_ex` and `spawn_facing`; EMF 0.6.20 (v48) and 0.6.22 (v49, Lua host 1.43) added no
function slots, only fields. Kiln serves the whole table, so the mods built with those SDKs start (Lua 1.40 to 1.43,
Night Raids 1.3.0, Beastmaster 1.19.0), and `"emf": 49` in a `mod.json` loads.

The [EMF parity guide](https://github.com/Kiln-Team/kiln/blob/main/docs/kiln/emf-parity.md)
lists differences for individual functions. Support grew over several releases.

- before 0.2.0-dev.31: chat lines, `world_to_screen` and hit observers (`on_hit`, since 0.2.0-dev.30.3);
- since 0.2.0-dev.31.13: buffs (giving and removing run the game's own buff natives, so the effect, the icon and saving
  are the game's), the local player's view, markers (a world label, Kiln's compass strip and the game's map), and enemy and
  move orders (the game's own AI attacks or walks);
- since 0.2.0-dev.32.17: player join, leave and death events, item names, the game's language and a player's game
  permissions;
- since 0.2.0-dev.32.23: villagers that move, paths with jumps, doors and swimming (`path_find`, `path_cancel`), map
  clicks and map actions, the map cursor and fog, markers with pictures, distance and bars, fall, shroud, cold and
  drowning damage as `on_hit` events, doors that can be set and locked, characters' names, and `remove_building`;
- since 0.2.0-dev.32.24: `ground_at`, which finds the ground (and a lake's surface) under a spot. Since
  **0.2.0-dev.32.30** (GitHub #207), `ground_at` also checks playable world bounds (`playable_bounds`, refusing spots
  outside the reset box or at/above top minus 4 m) and samples shroud fog (`shroud_sample` over 6 or 12 points up to
  5 s), verified in static and host tests.
- since 0.2.0-dev.33.7, [canvases and Minimap](#canvases-and-minimap) on the client;
- since 0.2.0-dev.33.20: changing hits before they land (`on_hit_before`, hit rules) and enemy orders that deal
  extra damage.

What that means for EMF's own mods, read from their source:

- **Minimap** can draw a map with a frame, a north mark and the player's arrow.
- **Beastmaster** runs on Kiln alone, without EMF, since 0.2.0-dev.31.13: taming takes the debuffs off a tamed beast, its
  spawn command uses the camera's direction, its markers show on the world, the compass strip and the map (players need
  Kiln 0.2.0-dev.31.12 or later on their own game to see them), and its Training Grounds can order attacks.
- **teleports**: since 0.2.0-dev.32.23 its map action (Shift and hold on the map) is offered, and since 0.2.0-dev.32.24
  "Teleport here" on the map and `/tp.mark` find the ground, or a lake's surface, and take you there, instead of
  saying "the ground cannot be read here". Both players need Kiln for the map action. Host tests cover both actions.
- On Kiln an EMF mod's chat line shows under each recipient's own name; a line sent as a notice (EMF's system lines) has
  no name. Since **0.2.0-dev.32.30**, `chat_tell` / `chat_broadcast` (and `chat_tell_ex`, `chat_broadcast_ex`,
  `emf.tell`, `emf.broadcast`) no longer enforce a 30-line / 10 s send budget (#220), `on_chat` overflow warnings (>256
  queued lines) reset after a drained step and log once per burst instead of once per process (#226), and `player_name`
  rejects control or bidi characters (`false` with an empty buffer) to match EMF (#227). Checked by host tests, not in
  the game's chat window.

On a lab server with no players, EMF 0.6.8's own mods, built from EMF's source, started on Kiln with no EMF installed:
`lua` 1.33.0 with eight Lua mods (Beastmaster 1.17.1 among them), and big_stacks, event_log, herald, raids, sleep and
teleports.

**EMF's mod check.** An EMF server can check a joining game's EMF mods and refuse games without its mods. A Kiln game
now answers that check, so such a server no longer kicks a Kiln player after a minute. When your game lacks a mod the
server needs, one note says which. Two limits: Kiln's list has no content mods yet, so a server set to refuse that also
requires content mods still refuses a Kiln game; and after leaving one server and joining another without restarting
the game, the check (and EMF mod messages) can be missing for that session when EMF's greeting arrives before the world
has loaded. Rejoining fixes it. A Kiln server answers an EMF game's check with its own list and logs the difference
(`EMF mods check: player ...`); it never refuses a join.

**Expeditions** (up to 1.2.x) kept saying "No free survivors nearby" next to your survivors, and Send said "too far
away", in a world your own game hosts, above all on slower PCs and the Steam Deck. Since 0.2.0-dev.29.15 Kiln runs that
mod's per-step work for the server side only, where all of its work happens. Thanks to Spirimtin for testing a
diagnostic build.

**What EMF mod windows do is in kiln.log** (0.2.0-dev.29.9): a window's title and the rows you can click when it opens,
then real changes, each click the mod receives and when it closes, kept short. A support report then shows whether a
window like Expeditions' opened, what it listed and whether Send was clicked.

## Canvases and Minimap

The game draws the map. Kiln draws the frame, text, pictures, fog and markers over it. If you see a frame
with no map, check `kiln.log` for the reason. The map returns automatically when the game can draw it.
Markers sent by other players or the server through `marker_send` do not appear on the minimap.

The contributor saw Minimap 1.1.0 on a rectangular panel in an offline world at 2560 × 1440.
The arrow and a marker lined up with the map. Opening the pause menu or the world map hid it.
The combined build still needs checks for movement, zoom, round panels and joined worlds.

For authors, `canvas_set` and `canvas_draw` run on the client. A true result means Kiln accepted the
request. The drawing can still be hidden or waiting for map data. Both calls return false on a
dedicated server.

## World saves

When the game completes a world write, Kiln delivers `on_save` before the world closes. A player leaving
and a server shutdown can trigger two writes in quick succession. Be ready to save your mod's data for each.
A save request alone does not confirm that the game wrote the world.

## HUD text

Text from `hud_set` and Lua's `emf.hud` shares Kiln's top-right, bottom-right or bottom-left box.
Use [HUD in the Kiln menu](/kiln/wiki/kiln-menu#arrange-the-hud) to move a box. It can contain lines from several mods.
If you previously saved a layout in EMF, Kiln can read it once for a fresh profile. Check the shared boxes in the
editor afterward. A box that has yet to appear at import time keeps its Kiln defaults.

Since 0.2.0-dev.33.43 these lines should be hidden while **Hide HUD** is on in the game's Esc menu.

## Settings and commands

While the game runs: `emf.settings <mod>` lists a mod's settings, and `emf.set <mod> <key> <value>` changes one. A
setting the mod marks "live" changes at once; the switch applies at the next start.

EMF mods add commands (`/home`, `/unstuck`, `tp`, `herald.say` ...). On Kiln they run from:
- **Chat:** `/<command>`. Only you see the line and the reply. Commands a mod marks for players are for everyone; every
  other command is for admins.
- **The server's console file:** `emf/commands.txt`, one command per line. It runs as the server owner, and replies go
  to `kiln.log`.

Admins are players with the game's admin rights, or accounts listed in `kiln/config/emf/emf_core.ini`
(`[chat] admins=...`). Kiln reads EMF's own `emf/emf_core.ini` when its own file is missing.

## When EMF itself is installed

Since **0.2.0-dev.32.23** (kiln#187) Kiln never starts EMF's own loader or `emf_core.dll`, and Kiln's EMF part no longer
steps aside when it finds them. EMF's loader could stop Kiln features from working, so Kiln runs your EMF mods itself.
Kiln finds EMF's loader by what it exports, even under another file name. After an Install or Repair the launcher's
**Install notes** say: **"Kiln skips EMF's loader because it runs EMF mods itself."** The game shows one note too:
**"EMF's own loader is not needed: Kiln runs EMF mods itself"** (this one is in English only). Other
chained DLLs still load.

- **Install and Repair keep your files.** EMF's `dinput8.dll`, which the installer displaced, goes into the install backup
  and is never chained ("Kiln kept a backup of EMF's loader. Your EMF mods and settings stay where they are."). EMF mods and
  settings are not deleted, and Uninstall can put the original file back.
- **Lists are commented, not deleted.** Entries for EMF's loader in `kiln/chain.ini`, `kiln/chain/once.ini` and
  `dinput8-chain.ini` get `; kiln: EMF loader not needed:` in front, and the DLLs stay where they were. To hand the entry
  back to another loader, remove that comment; Kiln itself still refuses to load EMF. Other entries, your comments and the
  file's encoding are kept. A list that is a link, or too large to rewrite, stays unchanged ("Kiln left ... unchanged so
  your other mods can still load. It skips EMF's loader when the game starts."); Kiln still skips EMF at startup.
- **If another installer puts EMF's loader back over Kiln's** `dinput8.dll`, Play asks you to **Repair** first. Repair
  puts Kiln's loader back and keeps EMF's file in a backup ("EMF replaced Kiln's loader. Choose Repair to put Kiln back.").
- **If EMF's loader still runs next to Kiln** (since 0.2.0-dev.32.24: EMF's `dinput8.dll` back in place with Kiln's loader
  in its own chain, or an older Kiln loader left behind), `kiln.log` warns once and the game shows one note: **"EMF's own
  loader is running next to Kiln. Press Repair in the Kiln launcher to fix this."** Kiln's EML
  layer and EMF part keep running. `kiln/state/eml.json` names the loader's file as `emfLoader`.
- **EMF's own content building is switched off** (since 0.2.0-dev.32.24). When the game has an `emf\` folder, Install and
  Repair set `[content] mode=off` in `emf\emf_core.ini` (the file is made with only that line when it is missing), so only
  Kiln builds that data. Other lines and the file's encoding stay. Uninstalling Kiln puts your earlier setting back, if
  you haven't changed it since.
- **Don't arrange for another tool to start EMF's core next to Kiln.** That is outside Kiln's hosting path and can install
  competing hooks or load mods twice.

Your EMF mods keep their own folders (`emf/mods/<name>/`) and Kiln's settings files, and Kiln loads them. EMF's own
files, an older EMF 0.3.3 core among them, can stay in `emf/`; only its loader must not run.

These flows are covered by tests.

## dev.21 changes

- **Hooks.** An EMF mod's `hook`, `hook_pattern` and `hook_address` are now links in Kiln's
  [hook registry](/kiln/wiki/hooks), owned by `emf:<id>`. On one game function they run newest first, before Kiln's own
  links, together with Shroudtopia's mod hooks. Hooks on functions outside the game exe still use plain safetyhook.
- **Chat.** Kiln's chat commands no longer depend on the game's return address. kiln-emf's chat hook, or an EMF mod's
  hook in front of Kiln's, can no longer hide players' lines from them (a dev.20 bug).
- **Portraits.** Pictures are drawn off the boot thread. When every picture is current, Kiln doesn't call the renderer
  and the game doesn't wait. `image_load("portrait:<key>")` from a tick or render thread returns a handle at once
  while the picture is still being drawn. It shows nothing until the drawing finishes, then the picture. A mod that
  calls it while its DLL loads still waits (at most 120 s for the whole start).
- **Portrait cache codes.** 5 (busy), 6 (full) and 7 (cache I/O error, tried again next start) are new. Use kiln-emf and
  kiln-eml from the same release.
- **Closed-source DLLs.** A DLL that hooks the same function as an EMF mod shows up as an overlap on **Native and DLLs**
  (next to **Load order**, from the list on Play). [Closed-source DLL mods](/kiln/wiki/other-mods#closed-source-dll-mods).

<a id="dev20-support-in-preparation"></a>

## dev.20 support

API v27 includes `net_channel`, `net_to_server`, `net_to_player`, `net_to_players` and `net_peer`. Messages use EMF's
**official `#!emf1` hidden-chat wire**, not Kiln's own mod-network protocol. Host checks cover upstream-wire interoperability;
the dedicated-server API v27 probe passes 11 checks. Remote delivery needs a welcomed peer and matching mod/channel
versions. A refusal can mean no peer, a direction/version mismatch, a size limit or a rate limit.

Radial wheels, right-click window events, health/stamina/mana access, spawn-time extra components, program hooks,
declared other-entity writes and multiple event inputs are implemented. The v27 table is 728 bytes with the unchanged
688-byte v26 prefix. Since 0.2.0-dev.29 `register_program`, `register_program_def` and `on_event` with
`EMF_WORLD_CLIENT` run in the client world, hosted or joined, through Kiln's
[client-world programs](/kiln/wiki/world-programs#in-the-players-client-world); a dedicated server refuses them as before.

**Beastmaster and ShroudForge together:** two dedicated-server checks loaded unmodified EMF Lua 1.19 and Beastmaster 1.13
beside ShroudForge and the enabled bear 2.1 / beasts 2.2 asset packs. Each framework started once, and each API v27 probe
finished at 11/0. The first boot committed 89 resources and added two items; the next reused identical patched resource
hashes. This verifies those asset/startup paths, including the earlier Wine **Access denied** fix.

The separate GPL renderer produced textured wolf PNGs from a read-only client archive and reused its cache through the
actual Windows DLL on Wine C: and mounted Z: paths. Native path review is complete: symbolic/junction redirects are
refused, with no writes outside the portrait cache. Dedicated-server archives lack render models. See
[ShroudForge](/kiln/wiki/eml-shroudforge#dev20-pairing-with-emf).

## Hits

New in 0.2.0-dev.30.3: EMF mods that react to hits get them (reported by PepegaJedi). `on_hit` (EMF API v31) and Lua's
`emf.on_hit` work on Kiln's EMF layer: every hit the server applies to a creature, a player or a placed object arrives
after the server's step, with the fields EMF gives (attacker, target, amount, the killing blow and other flags, damage
types, weapon, position). Terrain and building hits are not passed, and a joined player's game sees no hits, as on EMF.

Since **0.2.0-dev.32.23**:
- Fall, shroud, cold and drowning damage (`EMF_HIT_KIND_FALL` to `_DROWNING`) arrive as `on_hit` events too, after the
  step, with no attacker, weapon or reaction. A fall that the game's own managed code holds and releases later is not
  reported.

Since **0.2.0-dev.33.20** (before that, the game refused both):
- A mod can change a hit before it lands: `on_hit_before` and hit rules (`hit_rule_add`, `hit_rule_remove`; `emf.hit_rule`
  in Lua) scale or add to the amount, heal, set a minimum health or cancel the hit. Up to 64 rules and 16 callbacks.
- An enemy order with `damage` adds that bonus to each hit on its target while the order holds.

Not yet: changing fall, shroud, cold or drowning hits before they land. A request that includes those kinds is refused
whole, rather than installing only the entity part. Host tests cover the hit changes.

Buffs (API v32: `emf.buffs`, `emf.apply_buff`, `emf.on_buff` and the rest) work since 0.2.0-dev.31.13.

## What doesn't work yet

These are the current differences, replacing the older dev.19 gap list. For the functions EMF
added in 0.6.3 to 0.6.22, see [above](#mods-built-for-emf-063-to-068).

| What | Now |
|---|---|
| Mod programs and event listeners | the server world, including a world you host, and since 0.2.0-dev.29 the game client's own world with `EMF_WORLD_CLIENT` |
| HUD and notifications | client overlay; on a server, HUD lines are retained and notes logged |
| Attributes and progression | health, stamina and mana work. XP/level adapters retain queued progression timing, thread and request-limit differences |
| Setting a player's level | queued for a later server step; a nonzero XP adjustment follows the level result and can take more steps |
| Mod windows | left/right clicks implemented, with Kiln's plain ImGui look. Since 0.2.0-dev.29 a window grows with what is in it (the Beastmaster stable, for one), up to 85 % of the screen height, and scrolls past that, as under EMF's own loader. Refused on dedicated servers, as in EMF |
| Hits | `on_hit` since 0.2.0-dev.30.3; fall, shroud, cold and drowning events since 0.2.0-dev.32.23; changing entity hits before they land since 0.2.0-dev.33.20. Changing environment hits is not available ([Hits](#hits)) |
| Maps and minimaps | map clicks, map actions, the cursor and fog since 0.2.0-dev.32.23 (with differences). [Map canvases and Minimap](#canvases-and-minimap) work on the client with limits |
| Ground height | `ground_at` since 0.2.0-dev.32.24; since 0.2.0-dev.32.30 (`#207`) checks reset-box bounds (`playable_bounds`) and shroud fog (`shroud_sample`) in static and host tests |
| Spawn with an E prompt | the prompt appears a step or two after the spawn |
| Images and portraits | decoded-pixel limits plus a 64 MB encoded-file limit. A portrait asked for from a tick or render thread is empty until its drawing finishes |
| EMF's console window, debug bridge, save backups and profile manager | EMF's own tools, outside Kiln's EMF C API. Switch mods on and off in [the Kiln menu](/kiln/wiki/kiln-menu) instead |

Inspect `kiln/logs/kiln.log` and `kiln/state/emf.json` for the mod's state and refusals. A full API contract does not mean a
call can succeed in the wrong world, without its dependencies or without a welcomed peer.

## Tested

0.2.0-dev.32.23 to 32.25 are checked by host tests of each adapter (villagers, paths, doors, map, markers, hits, chat),
by tests of the launcher's install, Repair and switch-on code, and by the Kiln menu's switch tests.

The source before that has host/ABI/adapter checks, the dedicated-server conformance probe and the two mixed-server boots above.
Earlier compatibility checks loaded all 13 DLL mods shipped with EMF 0.3.3, and its Lua host ran eight Lua mods. The clock
mod's time display was seen in game. dev.21's hook and chat changes were tested under Wine and on lab servers. dev.27's
v40 table and the mod check were tested on a lab server and with host tests against EMF's own wire code. Install matching Lua/dependency versions on every side the mod requires.
