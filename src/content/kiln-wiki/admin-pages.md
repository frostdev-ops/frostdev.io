---
title: "Admin pages"
description: "Live tools for a running server in the launcher: players, map, zones, world, creatures, game data, mods and more."
status: "works"
updated: "2026-12-01"
---

Open a running server and choose its admin page from the server's navigation. The launcher connects directly on the same machine (with a token only it can
read), or through an SSH tunnel. It reconnects after a restart. Kiln checks every change before it reaches the game.

<!-- shot: admin-map | The admin Map page with players and protection zones -->

| Page | What you can do |
|---|---|
| Players | who's online, rights, health; teleport, give items, heal, god mode, kill, inventory, message; level, XP, skill points |
| Map | live players, waypoints, graves, enemies and zones; teleport or protect an area |
| Zones | who may build, break, dig, loot, craft or interact in an area; keeps a sphere or box in its existing shape when saved |
| Items | search; give to a player or drop in the world |
| Spawn | choose a named creature from the picker, spawn it by a player or at a position; remove it |
| World | time, weather, broadcasts, live world settings |
| Combat | health, heal, damage, kill; recent deaths and killers |
| Creatures | find, inspect; change level, faction, size; orders (stay, attack, guard) |
| Game data | pick spells, creatures, buffs, perks and skills by name; change or reset a value with its typed control |
| Content | pick items, recipes, loot and drop tables by name; change or reset their fields; data packs and conflicts |
| Permissions | groups, the server's user groups mapped to Kiln groups, players' groups and rules, every registered node, and why a player may or may not do something ([Permissions](/kiln/wiki/permissions)) |
| Configs | every mod's settings, checked as you type |
| Mods | state, cost per tick, faults; test, reload, unload, load |
| Console | Kiln commands with completion and history; the server log |
| Saves | save now, back up, restore at the next start |
| Crashes | crash reports, newest first |

Pickers show the names players see for items, creatures, entries, players and bases. Hover for the internal name;
**#** switches to a plain ID field when you need one. Raw identifiers stay out of the normal list.

A zone is a sphere or a box (since 0.2.0-dev.32.3). The launcher draws boxes as boxes and keeps them boxes when you
save. The Sphere/Box editor is in **Kilnwarden**, the separate web admin panel: each side of a box is 1 to 4000 m,
changed with map handles, chips and a height slider. Kilnwarden also has Safe and PvP zones, healing (1 to 25 % every
2 seconds), calm zones, presets, bases and altars, teams, raids and spawners. Those tools are not launcher pages.

Configs and Mods are part of the server's own pages; the console is on its Overview.

Content, Game data and Creatures changes are a layer over the game's values: **Reset** puts them back. World settings can
be made permanent from World.

In chat: `/level <player> [level]`, `/xp <player> <amount>`, `/skillpoints <player> [amount]`, `/skill <player> list`.
`/help` lists every command you may use.
