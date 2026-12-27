---
title: "Admin pages"
description: "Live tools for a running server in the launcher: players, map, zones, world, creatures, game data, mods and more."
status: "works"
updated: "2026-12-27"
---

Open a running server and choose its admin page from the server's navigation. The launcher connects directly on the same machine (with a token only it can
read), through an SSH tunnel, or through the server's [control port](/kiln/wiki/docker-server#control-port-manage-the-server-from-the-kiln-launcher) (since 0.2.0-dev.33.3). It reconnects after a restart. Kiln checks every change before it reaches the game.

The server's pages group them: **Console** (console, logs, tick stats, crashes), **Players** (players, server characters,
permissions, combat), **World** (map, zones, spawn, creatures, world rules), **Mods** (mods, configs, content, items, game
data, modpack), **Backups** (backups, saves) and **Settings**.

<!-- shot: admin-map | The admin Map page with players and protection zones -->

| Page | What you can do |
|---|---|
| Players | who's online, rights, health; teleport, give items, heal, god mode, kill, inventory, message; level, XP, skill points |
| Map | live players, waypoints, graves, enemies and zones; teleport or protect an area. Since 0.2.0-dev.33.17, turning off **Show graves on the map** hides them, and **Clear graves** takes the graves so far off your map (the tombstones in the game stay) |
| Zones | who may build, break, dig, loot, craft or interact in an area; keeps a sphere or box in its existing shape when saved |
| Items | search; give to a player or drop in the world |
| Spawn | choose a named creature from the picker, spawn it by a player or at a position; remove it. **Seen near players** lists what is around the selected player and stays put while they move |
| World | time, weather, broadcasts, live world settings |
| Combat | health, heal, damage, kill; recent deaths and killers |
| Creatures | find, inspect; change level, faction, size; orders (stay, attack, guard) |
| Game data | pick spells, creatures, buffs, perks and skills by name; change or reset a value with its typed control |
| Content | pick items, recipes, loot and drop tables by name; change or reset their fields; data packs and conflicts |
| Permissions | groups, the server's user groups mapped to Kiln groups, players' groups and rules, every registered node, and why a player may or may not do something ([Permissions](/kiln/wiki/permissions)) |
| Configs | every mod's settings, checked as you type |
| Mods | state, cost per tick, faults; test, reload, unload, load. Adding and removing mods is on the server's own [Mods page](/kiln/wiki/servers#the-mods-page) |
| Console | Kiln commands with completion and history; the server log |
| Saves | save now, back up, restore at the next start |
| Crashes | crash reports, newest first |

Pickers show the names players see for items, creatures, entries, players and bases. Hover for the internal name;
**#** switches to a plain ID field when you need one. Raw identifiers stay out of the normal list.

A zone is a sphere or a box (since 0.2.0-dev.32.3). The launcher draws boxes as boxes and keeps them boxes when you
save. The Sphere/Box editor is in **Kilnwarden**, the separate web admin panel: each side of a box is 1 to 4000 m,
changed with map handles, chips and a height slider. Kilnwarden also has Safe and PvP zones, healing (1 to 25 % every
2 seconds), calm zones, presets, bases and altars, teams, raids and spawners. Those tools are not launcher pages.

**Spawn.** The picker finds a creature even when its ID was stored in the wrong field, and says so when a creature has no
usable template ID (since 0.2.0-dev.32.21). **Seen near players** no longer flashes empty when the selected player jumps,
falls or moves, in both the launcher and Kilnwarden. It scans around a point on a 16 m grid that covers everything within 80 m of
the player, and keeps its last rows on screen while a new scan loads. Spawning itself still uses the exact position you pick. The old
limits on how many creatures one spawn may ask for are gone (the game's own limits and Kiln's pacing still apply).

**Updating a mod from Kilnwarden.** A running server can't replace files it has loaded, so an update is staged and applied
at the next start, with the old version kept for a rollback (Kilnwarden and other admin tools do this through Kiln.Admin). Since 0.2.0-dev.32.25 that also works for a mod installed as one
`.kiln` file: an admin tool can stage, roll back and remove it, and a switch between a folder and a `.kiln` of the same
id keeps exactly one copy.

**Server windows.** The windows a server mod draws in the game, Kilnwarden's setup among them, wrap long lines and long
button labels instead of running off the edge, and you can resize them (since 0.2.0-dev.32.20 and 32.21). To make one
for your own mod, see [Server windows](/kiln/wiki/server-windows).

**Putting Kilnwarden behind a reverse proxy.** In `kiln/data/kilnwarden/settings.json`, set `reverseProxy.enabled` to `true`, list your proxy's exact IPv4/IPv6 addresses or CIDR ranges (such as `172.20.0.0/24` or `10.0.0.0/8`, never hostnames) in `reverseProxy.trustedProxies`, and list bare DNS hostnames (no scheme, `:port`, or wildcards) in `allowedHosts`. Your proxy must forward `X-Forwarded-For` and `X-Forwarded-Proto: https` and preserve `Host` (or send `X-Forwarded-Host`) over HTTP/1.1 with WebSocket upgrades. For the matching Docker environment variables (`KILNWARDEN_REVERSE_PROXY`, `KILNWARDEN_TRUSTED_PROXIES`, `KILNWARDEN_ALLOWED_HOSTS`) and Caddy, Nginx, and Traefik examples, see [Putting Kilnwarden behind a reverse proxy](/kiln/wiki/docker-server#putting-kilnwarden-behind-a-reverse-proxy).

Content, Game data and Creatures changes are a layer over the game's values: **Reset** puts them back. World settings can
be made permanent from World.

In chat: `/level <player> [level]`, `/xp <player> <amount>`, `/skillpoints <player> [amount]`, `/skill <player> list`.
`/help` lists every command you may use.
