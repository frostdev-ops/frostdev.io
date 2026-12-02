---
title: "What works today"
description: "Kiln 0.2.0-dev.32.10: measured game builds, features still off, known limits and what has not been verified in a real game."
updated: "2026-12-02"
---

**Current: Kiln 0.2.0-dev.32.10 · mod API 0.2.38 · MDK 0.2.0-dev.32.10.**
A pack using the new root and well reward fields declares `"apiVersion": "0.2.38"`.

This page separates **enabled and measured** from **seen in a real game**. A signature check, unit test or lab bot
is not a game-client test. Release notes remain the detailed record; this is the short current summary.

## Game builds and what works

| Game builds | Enabled and measured, subject to the limits below |
|---|---|
| Client **27063612 / 27054636** | Kiln hooks, C# mods and menu; item screens and values; confirm dialog; chest, factory and Flame Altar screens opened by mods; crafting and station source screens; character preview; map anchors and personal pins; mod asset icons; NPC speech and dialogue; ShroudForge's profiled in-game features |
| Dedicated server **27054986 / 26430253** | Kiln mods and registry edits; items, gear and gem payments; tool wear and terraforming tools; enemy targets and shelter aggro clearing; server checks for screens opened by mods; damage calculation and weapon-category speed; bounded network receive work |

The updated clients are ported and checked from the game's code. Dedicated-server lab checks use bots, not real
players. These rows do not claim a complete real-game pass. A feature's capability and reason say whether it is
available in the running session.

## Still off

On **both updated clients** (27063612 and 27054636), these features remain off:

- the **station stock screen**;
- the **Gem Forge sources screen** (the game's price check changed);
- the **network client guard and disconnect handling**;
- **terraforming tool checks and tool wear in a world the client hosts**.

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
back up first too. Steam's direct start cannot back up before its in-game question. See [Starts and backups](/kiln/wiki/backups).

## Known limits

- **Linux / NVIDIA:** a first-loading-screen freeze under Xwayland also happens without Kiln. The release notes give
  `PROTON_ENABLE_WAYLAND=1 %command%` as the Steam launch option workaround.
- **Server 27054986:** a 16th player joining after a base exists may crash the game server. Keep it at 15 players.
- **Pets on Patch #2** may catch up by teleporting until their path clearance is measured again.
- **Renamed Patch #2 registry content** resolves on dedicated servers, not yet on hosting clients.
- **ShroudForge 1.8.2 is bundled.** Mods asking for a minimum ShroudForge version are still refused; its modpack
  folders are not listed by the launcher yet. A missing build profile stops its in-game features with a reason.
- **Recipe `"unlock": "always"` is not immediate visibility.** The character must first pick up an ingredient in that
  world. Use a talent, NPC or quest unlock when a recipe must be visible from the start.
- **Client skill requests** support hosted worlds only. Joined clients are refused because safe per-action
  acknowledgement is not established.
- A network pool already stuck full needs a restart. The receive budget prevents unbounded receive work; it does not
  empty a full pool. kiln.log warns when the session looks stuck.

<!-- Keep incoming links from older wiki pages working without maintaining obsolete release tables. -->
<a id="new-in-020-dev20"></a>
<a id="new-in-020-dev21"></a>
<a id="new-in-020-dev22"></a>
<a id="new-in-020-dev24"></a>
<a id="open-in-the-game"></a>
<a id="on-not-yet-confirmed-in-a-real-game"></a>
<a id="built-game-test-pending"></a>
## Untested in a real game

The 32.x release notes leave these groups open. Enabled does not mean verified in play:

- **32.10:** the spell and ammo picker on an updated client, map ground search in a hosted world, and opening a generator link in the installed desktop launcher. The 2 / 4 / 3 skill-point sample passed in a dedicated-server lab before the final review fixes, but the final build was not rerun in that lab.
- **32.9:** damage and category speed on a hosting client; client skill requests; tray notices on Windows and Linux;
  the receive budget during a real stall with players; Creative's rebuilt window; the mod-start notice; copied
  Construction Hammer names and icons. Damage and speed have dedicated-server lab evidence on both server builds.
- **Updated-client ports (32.5–32.8):** the client itself, bundled ShroudForge's profile, item screens, confirmation
  and entity screens, Patch #2 content, and the pre-start backup and restore with Kiln's world records.
- **Menu and launcher (32.2–32.3):** the full menu, frames, blur, notices, controller and Commands; mod sections and
  compact settings; real hosted-loader conflict names, live settings-file replacement, a modpack dropped on a server,
  support reports' mod logs and the two-auto-loot warning. Reports without Discord and reply notices also need a live pass.
- **World and gameplay (32–32.3):** Gate holds on the HUD, persistence/removal/rejoin and hot reload; real registry
  edits and client sync; pets, taming and refunds; map menus and personal pins; NPC menu/farewell flows; villager
  following, beds, home and combat; live crafting stock and stacked-chest save data; recipe “new” marks; box, heal and
  calm zones; inventory layouts, transfer hooks, loot rolls, ability timings and the new client registries.
- **Other cross-machine paths:** joined-client Gate views and accepted requests, startup-package effect replay after
  a real game update, join-time messages, older-client interoperability, Windows memory/exit behavior and desktop
  file openers. Earlier pages' narrower real-game caveats still apply.

Kiln provides the **framework for pet, taming, NPC-dialogue and map mods**. Installing Kiln alone adds none of those
experiences. See the feature page for its contract and the [roadmap](/kiln/roadmap) for plans, not this status page.
