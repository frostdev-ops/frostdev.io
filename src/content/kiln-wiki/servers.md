---
title: "Run a server"
nav: "Run a server"
description: "Install, update and run dedicated servers with Kiln, from the launcher or kilnctl on Linux."
status: "works"
updated: "2026-12-01"
---

> Rented server with only FTP, or a server without the launcher? See
> [Kiln on a dedicated server](/kiln/wiki/dedicated-servers). The launcher is on the
> [download page](/kiln/download); the [server pack](/kiln/download/server) and `kilnctl` are there too.

## Kinds of server

The launcher's **Servers** page runs four kinds:

| Kind | What it is |
|---|---|
| Linux (kilnctl) | installed with SteamCMD, runs under Wine with its own prefix |
| Steam | installed by the Steam client; started without Steam |
| Windows | on a Windows PC (tested under Wine so far) |
| Remote | a kilnctl server on another machine, over SSH |

Servers run without a window and keep running when you close the launcher.

<!-- shot: launcher-servers | The Servers page with a running server -->

## A new server

On Linux, **New server** installs the game files, writes the name and port, and sets up the Wine prefix. Then install Kiln
from **Overview**. **Import** adds a server folder you already have.

## The server pages

| Page | What you do |
|---|---|
| Overview | state, players, uptime; update the game, install or update Kiln |
| Settings | name, slots, port, difficulty, user groups, passwords, bans (while stopped) |
| Mods | see state, sync from your library, on or off. Mods for [other frameworks](/kiln/wiki/other-mods) go into the folders they're read from |
| Configs | mod settings, edited offline |
| Backups | make and restore while stopped; [starts without Kiln's mods back up first](/kiln/wiki/backups#dedicated-servers-backups-before-mods-are-off) |
| Console | live output, Kiln commands, log files |
| Modpack | build and publish the mods players need |
| Admin | live tools: [Admin pages](/kiln/wiki/admin-pages) |

Stopping saves first. A Steam server won't stop from the launcher while players are online.

## Modpacks for your players

On **Modpack**, build a zip of the mods players need (same mods, same file). It includes the other frameworks' mods
players need too, such as EML data mods. Upload it anywhere reachable over https and
enter the address. Joining players' launchers then offer it. See [Join a modded server](/kiln/wiki/modpacks).

## Add a whole modpack

Drop a `.kilnpack` or a server's modpack `.zip` onto the server's **Mods** page, or pick it with **Add mods**.
Only its server-side mods are installed; existing server mods stay. The dialog names each skipped mod and why.
The pack's game settings, config overrides and pack layer are not applied. Pack Studio's publish-to-server flow
still applies those. A Crucible client pack leaves out server-only mods; use a server pack for those.

## Who may join

> **Partly seen in a real game:** a player without Kiln refused by a server whose mods they need, a Kiln player
> without a required mod refused with a message, and `modSync: off` letting players without Kiln in. The rest of these
> rules, the hold before world data among them, pass on test servers.

`modSync` in `kiln/config/network.json` sets what happens when a Kiln player's mods don't match:

| `modSync` | Result |
|---|---|
| not set (default) | a player missing a mod that states `clients: "mod"` is refused and told which. Other differences only warn |
| `warn` | everyone joins; differences are warnings |
| `off` | no check |
| `refuse` | players missing anything required are refused, with a list |

A player let in without a mod doesn't get that mod's entities. The check covers Kiln mods; mods for other frameworks
aren't compared yet. Every key of `network.json` (version matching, optional mods, the hold, rate limits, the modpack
address): [Network](/kiln/wiki/network#networkjson). Who may run which command is in `kiln/config/permissions.json`:
[Permissions](/kiln/wiki/permissions).

A player without Kiln is held before any world data, at most `vanillaHoldSeconds` (default 5), until the server decides. They're
refused when:

- `"requireKiln": true`;
- a loaded mod states `clients: "kiln"` or `"mod"`, unless `modSync` is `off`;
- `modSync` is `refuse` and the server has required mods.

Otherwise they join, without entities of new templates. If nothing is at stake, nothing is held.

To keep a player out for good or for a while, Kiln has `/kick`, `/ban`, `/unban` and `/bans`, with a ban list of its own
next to the game's ([Kick and ban](/kiln/wiki/dedicated-servers#kick-and-ban)).

**Known limit:** a vanilla client carrying Kiln items can crash on a server that lets it in, and may lose those items elsewhere.

## Zones in the admin pages

A protection zone can be a **sphere or a box**. A box is aligned with the map and each full side is 1 to 4000 metres.
The launcher draws and keeps boxes as boxes; the box-size editor is in **Kilnwarden 0.2.4**. Older Kilnwarden keeps
a box's shape when saving but cannot resize it.

Kilnwarden's map and Zones page offer **Safe zone**, **PvP zone** and custom settings. Safe zones can heal
**1–25% every two seconds** and keep enemies calm when the server supports those effects. The PvP zone takes effect
under **PvP zones only**; changing that mode changes the server's PvP rule, not just the selected zone. Zone presets,
heal/calm controls and the base's individual Flame Altar lines are Kilnwarden features, not controls in the launcher.
Box, heal and calm behavior still needs real-game verification. See [Admin pages](/kiln/wiki/admin-pages).

## Player progress

Talents [follow the character](/kiln/wiki/multiplayer#per-character-progress), from the client's copy. To keep your own copy per
character and refuse theirs, set `{"importProgress": false}` in `kiln/config/characters.json`.

## kilnctl (Linux)

```sh
kilnctl init myserver --dir ~/srv/myserver --port 15637
kilnctl install myserver      # game files via SteamCMD
kilnctl prefix myserver       # the Wine prefix
kilnctl deploy myserver       # install Kiln
kilnctl start myserver        # returns when the world is up
kilnctl status myserver
kilnctl stop myserver         # the game saves first
kilnctl backup myserver       # archive the save
kilnctl report myserver       # a zip to send when something fails
```

Keep it running: `systemctl --user enable --now kiln@myserver`.

`kilnctl update myserver` stops the server, backs it up, updates the game, checks Kiln's support and restarts. On a new
build the default `ask` policy warns in the console and kiln.log and continues with mods. To opt out, set
`"server": { "policy": "verified-only" }` in `kiln/kiln.json`; normal hooks and managed mods then stay off on an
unverified build. See [Starts and backups](/kiln/wiki/backups).

**Game issue on server 27054986:** a 16th player joining after a base exists may crash it. Keep that server at 15 players.
