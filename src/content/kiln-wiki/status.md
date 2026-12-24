---
title: "What works today"
description: "The game builds Kiln works on, what is still off, known limits, and game updates and saves."
updated: "2026-12-19"
---

Check the [download page](/kiln/download) for the current release and the SDK.
For Hotfix 9 (Enshrouded 1.0.2.5), Kiln support starts at dev.33.6. Use **dev.33.7 or later**
on dedicated servers with [Server Characters](/kiln/wiki/server-characters) enabled. The older build refuses
joins in that mode. Keep the client and server on the same Kiln version. Leave the signed executable as Steam installed it. If asset mods stop loading after the
game update, see [checking the game files](/kiln/wiki/eml-shroudforge#shroudforge-after-a-game-update).

## Game builds and what works

| Game builds | What works, subject to the limits below |
|---|---|
| Client **27410447** | Hotfix 9 support includes large skill trees, modded ammunition, perk tooltips, mod-opened game screens and the ShroudForge profile. |
| Dedicated server **27410843** | Hotfix 9 support includes offline chat, map markers, entity identity, collider queries and the ShroudForge profile. |
| Client **27093864 / 27063612 / 27054636** | Kiln hooks, C# mods and menu; item screens and values; confirm dialog; chest, factory and Flame Altar screens opened by mods; crafting and station source screens; the station stock screen and the Gem Forge sources screen; map anchors and personal pins; mod asset icons; NPC speech and dialogue; ShroudForge's profiled in-game features |
| Dedicated server **27094742 / 27054986 / 26430253** | Kiln mods and registry edits; items, gear and gem payments; tool wear and terraforming tools; enemy targets and shelter aggro clearing; server checks for screens opened by mods; damage calculation and weapon-category speed; bounded network receive work |

A feature's capability and reason say whether it is available in the running session.

**Character previews** that mods show (`Ui.CreateCharacterPreview`, `Ui.CreateEntityPreview`) drew nothing before
0.2.0-dev.33.31. The fix has not been seen in a running game yet.

## Still off

On the older clients 27054636, 27063612 and 27093864, **terraforming tool checks and tool wear in a world the
client hosts** remain off.

Since 0.2.0-dev.32.14 the station stock screen, the Gem Forge sources screen and the client's guard for server mods
you don't have work again on these clients.

Baked terrain replacement is **tools only**, not a mod API. Registry edits of item fuel burn time and the unmapped
simple-perk damage fields are refused with a reason. See [Registries](/kiln/wiki/registries#what-is-unproven-and-what-is-refused)
and [Terrain tiles](/kiln/wiki/world-edits#the-games-own-terrain-tiles).

## Game updates and saves

An unverified version asks whether to continue with mods. The question starts on **Yes, continue with mods** in the
game and **Continue** in the launcher; a confirmed launcher start asks only once. No in the game starts without mods;
Cancel in the launcher starts nothing. Dedicated servers warn and continue under the default `ask` policy.
`verified-only` opts out per side; `any` skips the question.

**Loading a modded world without its mods deletes their added blocks and items when the game saves.** The launcher
backs up saves and Kiln's world records before such starts. Dedicated-server starts through the launcher or kilnctl
back up first too. Since 0.2.0-dev.32.14 the first start of a game version Kiln does not know also copies the saves
and Kiln's world records before any mod runs, from Steam's Play button too. See [Starts and backups](/kiln/wiki/backups).

## Known limits

- **Linux / NVIDIA:** a first-loading-screen freeze under Xwayland also happens without Kiln. The release notes give
  `PROTON_ENABLE_WAYLAND=1 %command%` as the Steam launch option workaround.
- **Server 27054986:** a 16th player joining after a base exists may crash the game server. Keep it at 15 players.
- **Pets before 0.2.0-dev.33.27** stay put on the current game version until you are far away, then jump to you. Update Kiln.
- **Renamed Patch #2 registry content** resolves on dedicated servers, not yet on hosting clients.
- **ShroudForge 1.8.2 is bundled.** Mods asking for a minimum ShroudForge version are still refused; its modpack
  folders are not listed by the launcher yet. A missing build profile stops its in-game features with a reason.
- **Recipe `"unlock": "always"` is not immediate visibility.** The character must first pick up an ingredient in that
  world. Use a talent, NPC or quest unlock when a recipe must be visible from the start.
- **Client skill requests** support hosted worlds only. Joined clients are refused.
- A network pool already stuck full needs a restart. The receive budget prevents unbounded receive work; it does not
  empty a full pool. kiln.log warns when the session looks stuck.
- **A few PCs crash at the first start with Kiln's overlay.** The game closes right after it sets up graphics; the next
  start works because Kiln turned its overlay off. Since 0.2.0-dev.32.29, 4 GB GPUs have more headroom before Kiln turns
  its overlay off on startup (`Settings > Kiln` toggle or `ui.overlayMemoryCheck`). See
  [Kiln in the game](/kiln/wiki/in-game).
- **The melee impact pile-up** (kiln#116) is still open.
- **A rented server where Kiln has never started** is still refused by the launcher when its host hides
  `enshrouded_server.exe`. Start the server with Kiln once, then read it again
  ([Rented server](/kiln/wiki/dedicated-servers#rented-server)).
- **EMF mods on Kiln.** Of EMF API v49's 144 C functions, 103 follow the full contract and 41 have limits.
  [Canvases and Minimap](/kiln/wiki/emf-mods#canvases-and-minimap) work on clients in dev.33.7.
  `ground_at` adds reset-box and shroud checks in 32.30 (host-tested). The in-game notice about skipping EMF's own loader is in English only. See
  [EMF mods](/kiln/wiki/emf-mods).
- **`.kiln` files** now load on exFAT and FAT32 drives on Windows (0.2.0-dev.32.30), tested for install and update.
  Double-clicking a package in Explorer, Finder or GNOME Files is still unverified.
- **Only Italian and Polish are fully up to date** in the launcher and the in-game menu. The other languages show newer
  texts in English ([Languages](/kiln/wiki/languages)).

## Tested in real games

Kiln's players have tested the features on this wiki in real games. Each page still lists its own limits, refusals and anything
that is off. If something does not work for you, send a [support report](/kiln/wiki/debugging#save-a-support-report).

Kiln provides the **framework for pet, taming, NPC-dialogue, map, transmog (`Kiln.Visuals`) and combat-text
(`Ui.DamageNumbers`) mods**. Installing Kiln alone adds none of those experiences. See each feature page for its
contract and the [roadmap](/kiln/roadmap) for plans, not this status page.
