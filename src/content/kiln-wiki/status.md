---
title: "What works today"
description: "The game builds Kiln works on, what is still off, known limits, and game updates and saves."
updated: "2026-12-29"
---

This page is current for Kiln **0.2.0-dev.33.43** (mod API 0.2.83). Check the [download page](/kiln/download) for the
current release and the SDK.
For Hotfix 9 (Enshrouded 1.0.2.5), Kiln support starts at dev.33.6. Use **dev.33.7 or later**
on dedicated servers with [Server Characters](/kiln/wiki/server-characters) enabled. The older build refuses
joins in that mode. Keep the client and server on the same Kiln version. Leave the signed executable as Steam installed it. If asset mods stop loading after the
game update, see [checking the game files](/kiln/wiki/eml-shroudforge#shroudforge-after-a-game-update).

## Game builds and what works

| Game builds | Features covered by Kiln, subject to the limits below |
|---|---|
| Client **27410447** (current, Hotfix 9) | Large skill trees, modded ammunition, perk tooltips, game screens opened by mods and ShroudForge. |
| Dedicated server **27410843** (current) | Offline chat, map markers, entity identity, collider queries and ShroudForge. |
| Client **27234833 / 27093864 / 27063612 / 27054636** | Kiln hooks, C# mods and menu; item screens and values; confirm dialog; chest, factory and Flame Altar screens opened by mods; crafting and station source screens; the station stock screen and the Gem Forge sources screen; map anchors and personal pins; mod asset icons; NPC speech and dialogue; ShroudForge's profiled in-game features |
| Dedicated server **27235125 / 27094742 / 27054986 / 26430253** | Kiln mods and registry edits; items, gear and gem payments; tool wear and terraforming tools; enemy targets and shelter aggro clearing; server checks for screens opened by mods; damage calculation and weapon-category speed; bounded network receive work |

A feature's capability and reason say whether it is available in the running session.

**Character previews** that mods show (`Ui.CreateCharacterPreview`, `Ui.CreateEntityPreview`) drew nothing before
0.2.0-dev.33.31. The fix has not been seen in a running game yet.

## Still off

On the older clients 27054636, 27063612 and 27093864, **terraforming tool checks and tool wear in a world the
client hosts** remain off.

Since 0.2.0-dev.32.14 the station stock screen, the Gem Forge sources screen and the client's guard for server mods
you don't have work again on these clients.

Baked terrain replacement is **tools only**, not a mod API. Some registry fields are never read by this version of the
game, for example item fuel burn time and `perks.damage.wood`. Kiln takes an edit of them, and `kiln.log` says once that
nothing will come of it. See [Registries](/kiln/wiki/registries#what-is-unproven-and-what-is-refused)
and [Terrain tiles](/kiln/wiki/world-edits#the-games-own-terrain-tiles).

## Game updates and saves

An unverified version asks whether to continue with mods. The question starts on **Yes, continue with mods** in the
game and **Continue** in the launcher; a confirmed launcher start asks only once. No in the game starts without mods;
Cancel in the launcher starts nothing. Dedicated servers warn and continue under the default `ask` policy.
`verified-only` opts out per side; `any` skips the question.

**Saving a world without its mods can permanently remove placed blocks, chests and their contents.** Make your own
backup first. By default the launcher backs up before a start without mods. The launcher and `kilnctl` also back up before
certain server starts without mods. Since 0.2.0-dev.33.23, when a mod that placed things is missing, Kiln should
copy the world before its first save. This has not been checked on a live server or in a hosted world.

Since 0.2.0-dev.33.30, items from a mod you switched off should stay in the chests of a world you host: they show
as "[Missing: ...]" and come back with the mod (not seen in a real game yet).

Since 0.2.0-dev.33.43 ground, blocks, water and removed trees that a mod changes outside a Flame Altar's area should
stay. The game puts such areas back about 30 minutes after everybody has left, and what a mod had changed there to last
was lost that way. What is already gone does not come back. Loot, creatures and what players chop still return as
before. Seen on a test server, not in a real game yet.

Since 0.2.0-dev.32.14 Kiln also tries to back up the saves and world records the first time it sees
an unknown game version, even when you start from Steam. See [Starts and backups](/kiln/wiki/backups).

## Known limits

- **Linux / NVIDIA:** a first-loading-screen freeze under Xwayland also happens without Kiln. The release notes give
  `PROTON_ENABLE_WAYLAND=1 %command%` as the Steam launch option workaround.
- **Server 27054986:** a 16th player joining after a base exists may crash the game server. Keep it at 15 players.
- **Pets before 0.2.0-dev.33.27** stay put on the current game version until you are far away, then jump to you. Update Kiln.
- **Renamed Patch #2 registry content** resolves on dedicated servers, not yet on hosting clients.
- **ShroudForge 1.8.5 is bundled** (since 0.2.0-dev.33.17). A mod that asks for a newer ShroudForge is refused. The
  launcher does not list ShroudForge's modpack folders. A missing build profile stops its in-game features with a reason.
- **Recipe `"unlock": "always"` is not immediate visibility.** The character must first pick up an ingredient in that
  world. Use a talent, NPC or quest unlock when a recipe must be visible from the start.
- **Client skill requests** support hosted worlds only. Joined clients are refused.
- A network pool already stuck full needs a restart. The receive budget prevents unbounded receive work; it does not
  empty a full pool. kiln.log warns when the session looks stuck.
- **A few PCs crash at the first start with Kiln's overlay.** The game closes right after it sets up graphics; the next
  start works because Kiln turned its overlay off. Since 0.2.0-dev.32.29, 4 GB GPUs have more headroom before Kiln turns
  its overlay off on startup (`Settings > Kiln` toggle or `ui.overlayMemoryCheck`). See
  [Kiln in the game](/kiln/wiki/in-game).
- **A single mod of 2 GB or more** can be in a modpack, but the game can't load it yet.
- **Melee hits that never end** (kiln#116): the game can keep a hit running after its target is gone, and enough of them
  fill its impact memory. Since 0.2.0-dev.32.37 mods can see and end such hits (`Abilities.Impacts`), and
  `impacts.orphanCleanup` in `kiln.json` lets Kiln end them (off by default).
- **A rented server where Kiln has never started** is still refused by the launcher when its host hides
  `enshrouded_server.exe`. Start the server with Kiln once, then read it again
  ([Rented server](/kiln/wiki/dedicated-servers#rented-server)).
- **EMF mods on Kiln.** Of EMF API v49's 144 C functions, 103 follow the full contract and 41 have limits.
  [Canvases and Minimap](/kiln/wiki/emf-mods#canvases-and-minimap) work on clients in dev.33.7.
  `ground_at` adds reset-box and shroud checks in 32.30 (host-tested). The in-game notice about skipping EMF's own loader is in English only. See
  [EMF mods](/kiln/wiki/emf-mods).
- **`.kiln` files** now load on exFAT and FAT32 drives on Windows (0.2.0-dev.32.30), tested for install and update.
  Double-clicking a package in Explorer, Finder or GNOME Files is still unverified.
- **Some newer texts show in English** in every other language, many of them on the launcher's server pages. Italian and
  Polish are the most complete ([Languages](/kiln/wiki/languages)).

## Room for mods

What Kiln makes room for today. The game's own limits are lower.

| What | Room |
|---|---|
| Skills page | 4,096 nodes and 16,384 links |
| Effects on one player at once | 128, and 16 harmful ones beside them; the screen shows up to 16 of the 128 |
| Running visual effects from mods | 16,384 |
| Kinds of visual effects, all mods together | 2,485 |
| Creature and prop templates from mods | about 3,930 |
| Shared player storage, all mods together | 1,024 slots for each player |
| Swinging lines (hair, tails, ribbons) on the character in the inventory, at the barber and in character creation | 256, instead of the game's 32 (since 0.2.0-dev.33.42) |
| Faces in the first tab of the creator and barber | 64, the game's own included (since 0.2.0-dev.33.42) |
| Archive or folder containing a `.kiln` | [64 GiB a file, 128 GiB in a folder](/kiln/wiki/packages#good-to-know) (since 0.2.0-dev.33.43) |
| Modpack | 64 GB a file and 128 GB in all (since 0.2.0-dev.33.43) |

Since 0.2.0-dev.33.29 mod packages no longer share a 512 MB limit with saved mod data. A world still has to fit in the game's 64 MiB for a
save: `kiln.log` says from 70 % how full it is and warns from 90 %.

## Not seen in a real game yet

These passed Kiln's tests, some also on a test server. Each release's notes have the full list.

- Mod changes to the player's body: new parts, bones and proportions.
- Flying and riding a creature on a dedicated server or with a second player.
- Reviving a downed player from a mod, and walls that follow the ground.
- The new creature, player and effect building blocks of 0.2.0-dev.33.37, such as hit shapes and grappling anchors.
- More than 16 effects on a character you have played for a while (copy your save first if that matters to you).
- More spells and buffs from mods than the game has room for, in a world on your own PC.
- The combat state on a player's own screen (0.2.0-dev.33.40), and mods' key hints with a controller.
- Everything new in 0.2.0-dev.33.42: the larger room for swinging lines, saved effects of a mod with a mistake,
  glowing armor, mods' own pictures, faces, hair and skin, light under the skin, settings in your language,
  blocks and parries, and circling creatures. It was tested without the game, some picture work also on a
  graphics card.
- Everything new in 0.2.0-dev.33.43, among it: moving hair and the new chain settings, planned legs and feet that look
  ahead, mods' creator tabs in their new look, names of placed pieces in your language, Hide HUD with mods' displays,
  a server that prepares a large mod of a real player's profile, joining with content sync off and added buffs, pieces
  that share a model file, the new ray under a moving mount, a container that looks like a mod's own prop, and sharing
  a pack of several GB or installing one on Windows. It was tested without the game. Ground, blocks, water and removed
  trees that stay were seen on a test server. A pack of 6.6 GB was saved, installed and compared on Linux.

## Tested in real games

Kiln's players have tested many of the features on this wiki in real games. New things in a release are often not seen in
a game yet. Each page lists its own limits, refusals and anything that is off. If something does not work for you, send
a [support report](/kiln/wiki/debugging#save-a-support-report).

Kiln provides the **framework for pet, taming, NPC-dialogue, map, transmog (`Kiln.Visuals`) and combat-text
(`Ui.DamageNumbers`) mods**. Installing Kiln alone adds none of those experiences. See each feature page for its
contract and the [roadmap](/kiln/roadmap) for plans, not this status page.
