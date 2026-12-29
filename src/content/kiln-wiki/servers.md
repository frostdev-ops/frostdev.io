---
title: "Run a server"
nav: "Run a server"
description: "Install, update and run dedicated servers with Kiln, from the launcher or kilnctl on Linux."
status: "works"
updated: "2026-12-29"
---

> Rented server with only FTP, or a server without the launcher? See
> [Kiln on a dedicated server](/kiln/wiki/dedicated-servers). Running in Docker? See
> [Docker dedicated server](/kiln/wiki/docker-server). The launcher is on the
> [download page](/kiln/download); the [server pack](/kiln/download/server) and `kilnctl` are there too.

Want everyone to start at level 1 and keep their progress on this server? See [Server characters](/kiln/wiki/server-characters).

To get one friend into a Steam server on your PC, follow [Your first modded server](/kiln/wiki/first-modded-server).

## Kinds of server

The launcher's **Servers** page runs four kinds:

| Kind | What it is |
|---|---|
| Linux (kilnctl) | installed with SteamCMD, runs under Wine with its own prefix |
| Steam | installed by the Steam client; started without Steam |
| Windows | on a Windows PC (tested under Wine so far) |
| Remote | a kilnctl server on another machine, over SSH |

Servers run without a window and keep running when you close the launcher.

Since 0.2.0-dev.33.3 the launcher can also link a Kiln server on another machine through its control port, without SSH: **Link a remote Kiln server** on the **Servers** page. The port is off until you turn it on: `kilnctl control enable <name>`, or `KILN_CONTROL=on` for the [Docker server](/kiln/wiki/docker-server#control-port-manage-the-server-from-the-kiln-launcher).

<!-- shot: launcher-servers | The Servers page with a running server -->

## A new server

On Linux, **New server** installs the game files, writes the name and port, and sets up the Wine prefix. Then install Kiln
from **Overview**. **Import** adds a server folder you already have.

## The server pages

| Page | What you do |
|---|---|
| Overview | state, players, uptime; the server's folder; update the game, install or update Kiln; while a start prepares mods, which one and for how long (since 0.2.0-dev.33.43) |
| Console | live output, Kiln commands; tabs for log files, tick stats and crashes |
| Players | who is on, [server characters](/kiln/wiki/server-characters), permissions, combat |
| World | map, zones, spawn, creatures and world rules |
| Mods | the server's mods next to your Library: drag in and out, switch on or off, right-click, match a profile ([below](#the-mods-page)). Mods for [other frameworks](/kiln/wiki/other-mods) go into the folders they're read from. Tabs: **Configs** (mod settings, edited offline), content, items, game data and **Modpack** (build and publish the mods players need) |
| Backups | make and restore while stopped; [starts without Kiln's mods back up first](/kiln/wiki/backups#dedicated-servers-backups-before-mods-are-off) |
| Settings | name, slots, port, difficulty, user groups, passwords, bans (while stopped) |

The live tools on these pages are described in [Admin pages](/kiln/wiki/admin-pages).

Stopping saves first. A Steam server won't stop from the launcher while players are online.

Since 0.2.0-dev.33.43 a start should prepare mods with a cook recipe by itself
([Mods with a cook recipe](/kiln/wiki/dedicated-servers#mods-with-a-cook-recipe)). If one can't be prepared, the server
still starts, and **Overview** and the console say which and why.

Since 0.2.0-dev.32.25 the server's folder shows under its name and on **Overview**, with **Open folder** and **Copy
path** (a rented or remote server shows its host and folder, with Copy). The `···` menu and the server list's
right-click menu have **Open folder** for a server on this PC.

## The Mods page

> Automated checks cover dragging, removing and undoing mods and applying a modpack against test servers. Try mod and modpack changes on a copy of your server first.

Since 0.2.0-dev.32.25 the page has two panes: **Server mods** and your **Library**.

- **Server mods** lists every mod in the server folder: Kiln mods (folders and [`.kiln` files](/kiln/wiki/install#mods-as-one-kiln-file)),
  native mods, other frameworks' mods and switched-off ones. Each row has its icon, name, version and what the running
  server says about it. Click a row for its facts, and for **Reload**, **Unload** and **Load** while the server runs.
  The flame switches a mod on or off for the next start. A mod made only for the game client says **Client only**.
- **Library** lists your Library's mods with a search. Each says what it is to this server: not there yet (**Add**), **On
  the server**, **On the server: &lt;version&gt;** (**Update**), or **Not needed on a server**. [EMF mods](/kiln/wiki/emf-mods#on-a-server)
  go on a server from here since 0.2.0-dev.33.40. Plugin DLLs and XHL mods can't be added from here.
- **Drag a mod from the Library onto the server** to add it, or to update the one there. **Drag a server mod onto the
  Library** to take it off. Pick several rows with their checkboxes to move them together. Files dropped from the desktop
  still go through **Add mods**.
- **Right-click** a server mod, or press its `...`, for Switch on or off, **Update to…** (pick one of the Library's
  versions), **Remove**, Show in files, Copy path or id, Open its settings, Open its log, and Reload, Unload or Load
  while the server runs. On a Library row: Add to the server, Add another version…, Show in Library.
- **Remove** never deletes. The mod goes into the launcher's backups, its settings and data stay on the server, and the
  message has **Undo** for a short while (20 seconds). A running server unloads a Kiln mod first. A change that needs
  the server stopped, such as an engine's or a native mod's, asks first: players are disconnected until it is back.
  **Kiln.Admin** can't be removed or switched off; it runs the launcher's live pages on the server.
- **Match a profile…** replaces "Sync from the library". Pick one of your profiles and the page shows every change
  first: the mods that go on, the ones that come off, and notes on what is there already or can't go on a server. Each
  change has a switch; **Apply** runs the ticked ones. A server-only mod such as Kilnwarden starts unticked when it would
  come off, because profiles for players rarely have it.
- A folder and a `.kiln` file with the same id on the server: Kiln loads the folder. The row says **Folder wins**, and a
  banner offers **Remove the package**.

**Warnings before a change that affects characters.** Players' talent trees follow their characters, and the game
resets a tree when a mod that made skills cheaper is gone. So the page asks first in two cases:

- Removing or switching off a mod that changes skill costs (**Skill costs** on its row). The first button is **Keep the
  mod**. With other mods in the change, it is **Keep &lt;mod&gt;, remove the rest**.
- Adding or switching on a mod that changes every character that joins (**Changes characters**). Kindred Flame is the
  one Kiln knows today. The page says what it does and asks first. **Add only the others** skips it.

The check reads the mod's own files, so a list that changed since the page loaded still asks. **Match a profile** shows
the same warnings under the change, unticked.

A **rented server** works the same way, over FTP. Reading a linked FTP server needs the game folder and, in it,
`enshrouded_server.exe` or Kiln's own record of a server start there. Hosts like G-Portal hide the `.exe` from the FTP
login. Since 0.2.0-dev.32.24 the record Kiln leaves when it starts on the server is enough. Kiln has to have started on
that server once; until then the launcher still refuses a host that hides it. Start the server with Kiln once, then
read it again.

## Modpacks for your players

On **Modpack**, build a zip of the mods players need (same mods, same file). It includes the other frameworks' mods
players need too, such as EML data mods, and since 0.2.0-dev.33.40 enabled EMF mods that say `"clients": "mod"` and are not server-only. Upload it anywhere reachable over https and
enter the address. Joining players' launchers then offer it. See [Join a modded server](/kiln/wiki/modpacks).

## Add a whole modpack

Drop a `.kilnpack` or a server's modpack `.zip` onto the server's **Mods** page, or pick it with **Add mods**.
Only its server-side mods are installed; existing server mods stay. The dialog names each skipped mod and why.
The pack's game settings, config overrides and pack layer are not applied. Pack Studio's **Put on a server** still
applies those. A Crucible client pack leaves out server-only mods; use a server pack for those.

**Put on a server** (from [Pack Studio](/kiln/wiki/pack-studio)) makes the launcher's mods on the server exactly the
pack's. Since 0.2.0-dev.32.25 it backs up and asks, like the Mods page. Before anything changes the dialog lists what goes
on and what comes off, with mods that change skill costs marked. The mods the pack leaves out go into the launcher's
backups, with **Undo** in the result. Copies you put there by hand stay, and Kiln.Admin and Kiln's own files never come
off. It asks before taking off a mod that changes skill costs, adding one that changes characters, replacing a copy put
there by hand, and stopping a running server (it stops, puts the pack on and starts again).

`kilnctl pack server <file> --dir <server folder>` asks before it removes mods. In scripts, add `--confirm` to say yes.

## Who may join

> **Tested in real games.** Examples include a player without Kiln refused by a server whose mods they need, a Kiln player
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

Since 0.2.0-dev.33.43 a server with very many mods (about 80 or more) should be able to send its list to a joining
player. The shorter list holds about 180 mods. If even that is too long, a server whose mods need Kiln tells the player
so, instead of letting them in without the mods.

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
See [Admin pages](/kiln/wiki/admin-pages).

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

`kilnctl update myserver` stops the server, backs it up, updates the game, checks Kiln's support and restarts. Since
0.2.0-dev.33.39 it should restart a previously running server after a failure if the game files were unchanged.
If the download stopped halfway, expect the server to stay stopped. Follow the instructions in the log. On a new
build the default `ask` policy warns in the console and kiln.log and continues with mods. To opt out, set
`"server": { "policy": "verified-only" }` in `kiln/kiln.json`; normal hooks and managed mods then stay off on an
unverified build. See [Starts and backups](/kiln/wiki/backups).

**Game issue on server 27054986:** a 16th player joining after a base exists may crash it. Keep that server at 15 players.
