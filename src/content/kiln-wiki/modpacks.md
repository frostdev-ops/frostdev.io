---
title: "Join a modded server"
nav: "Join a modded server"
description: "What a modded server needs from your game, and how the launcher installs its modpack with your consent."
status: "works"
updated: "2026-12-29"
---

This page is about the modpack a **server** offers when you join it. For packs your friends share with a link or a
code, see [Crucible: install a pack](/kiln/wiki/crucible-install).

Hosting for the first time? See [Your first modded server](/kiln/wiki/first-modded-server).

## What a server needs from you

| The mod needs | You need | Typical mods |
|---|---|---|
| nothing | nothing | server rules, chat commands, world edits, creature and loot changes |
| Kiln | Kiln: the server sends the rest | new items made from the game's own models |
| the mod | the mod itself | quests, NPCs, talents, new icons, models, sounds, keys and screens |

With Kiln you also get the server's item and recipe changes as you join, with nothing to install.

Mods made for [other frameworks](/kiln/wiki/other-mods) count too. EML data mods (stacks, recipes, new items) must match
the server, or items can go missing. Kiln doesn't check those mods when you join yet, so ask the server which ones it
runs, or install its modpack.

## Who gets in

- A game without Kiln is held before world data until the server decides. It's refused when a mod states it needs Kiln or a mod, unless
  the server's `modSync` is `off`.
- With Kiln, missing a mod that states `clients: "mod"` means you're refused by default and told which mods. A server with `modSync`
  set to `warn` or `off` lets you in, without that mod's entities.
- Playing vanilla with a character carrying Kiln items can crash on a server that lets you in, and may lose those items elsewhere.
- **Update Kiln on both sides.** In 0.2.0-dev.29 every Kiln player who joined a world run by Kiln (a friend's hosted
  world or a dedicated server) was turned away after a few seconds ("Your Kiln handshake did not complete before
  admission timed out"). 0.2.0-dev.29.1 fixes that; the host or server and every player need it.
- **A mod switched off is not required** (0.2.0-dev.29.11). Kiln used to list a mod switched off in the host's or
  server's profile as one players need, so a game hosting its own world refused its own player and a server refused
  players without it. A mod a server skips because it is only for clients is still listed. Since 0.2.0-dev.32.24 this holds
  for every mod you switched off in your profile, also a player's own ShroudForge mod folders, which were still listed.

How Kiln's handshake and mod check work: [Kiln.Network](/kiln/wiki/network).

## When a server refuses you

You see a message listing the missing mods, then the game's own "An update of the game is available" error. The game
shows that for any refused login. The Kiln message says what's actually missing. Without Kiln you only get the game's error.

New building or ground materials on a running server come in at its next start. Since 0.2.0-dev.33.42 a player refused
until then should read that the server needs one more restart, and which mod it is for, and the server's log says
`restart needed: ...`. Not seen in a real game yet.

Since 0.2.0-dev.33.43, on a server that doesn't send its mods' content, or with your own game set not to take it, you
should get in when you have the same mods with added buffs installed. If you can't get in, the message should say why.
Not seen in a real game yet.

A server with about 80 mods or more could not send its list to a joining player. Kiln then stayed off for that player
without a word. Since 0.2.0-dev.33.43 the server should send a shorter list, which holds about 180 mods. If even that
is too long, a server whose mods need Kiln tells you so, instead of letting you in without the mods.

## Install the server's modpack

If the server offers a modpack, the **Play** page shows a banner after the refusal. Press **Get modpack**. The window
shows:

- the server, and the pack's name, version, size and checksum;
- the mods you're missing;
- whether it holds native code, with a warning that mods run code on your PC.

<!-- shot: modpack-banner | The modpack consent banner on the Play page -->

Tick **I trust ... and want its mods** (it names the server), then press **Download and install**. The launcher:

1. downloads the pack (https only, unless you allow http modpacks in **Settings**, **Advanced**);
2. checks its checksum, and each mod's against what the server asked for;
3. adds the mods to your library and makes a profile named **Server: &lt;name&gt;**. A pack can hold mods for other
   frameworks too, such as EML data mods;
4. backs up your saves and loads the profile. **Play** shows which profile is loaded. To go back to your own mods,
   press **My mods** in the profile buttons on **Play** (with the classic look: **Settings**, **Mods & profiles**,
   **Profiles**, **Load**).

Press **Launch** and join again. Nothing downloads until you agree. Press **Not now** and that server's pack won't be
offered again.

**While the game is running** (since 0.2.0-dev.32.25) the install no longer fails at the very end with "Close the game
first". The mods and the profile are installed, and the window says the profile is not loaded yet: close the game, then
press **Launch** to load it and play, and join the server again.

This flow has run in a real game, on a server with `modSync` set to `refuse`.

**ShroudForge mods and other engines' mods keep one hash** (0.2.0-dev.29.18). A server used to tell joining players a
hash of such a mod's whole folder, with its settings and the files the mod writes there, so it changed every minute: the
launcher never found the mod in a player's Library, and a modpack built from the server stopped matching a minute
later. A server now names Kiln's copy of a mod by its Library entry, and its modpack still carries the mods with the
owner's settings.

- **Players:** if the launcher refuses a server's modpack with "the modpack lacks what the server requires", update the
  Kiln launcher to 0.2.0-dev.29.18 or newer. If it is up to date, ask the server's owner to build the modpack again; the
  message says so too.
- **Server owners:** your modpack doesn't need building again for this update, but players need the updated launcher.

Joining a server never checked these mods, and still doesn't.

**Very large mods** (since 0.2.0-dev.33.43). A modpack can hold mods of more than 512 MB, up to 64 GB a file and
128 GB in all.

- A pack with a file over 512 MB, or with more than 2 GB in all, needs this version of Kiln on every player's PC. An
  older launcher may only say that the file is too large.
- A single mod of 2 GB or more can be in a pack, but the game can't load it yet.
- The launcher and `kilnctl` check the free space before they save or unpack something large. The old file stays until
  the new one is complete.
- If a mod or modpack file is incomplete, the launcher should say so. Download it again.

Sharing and installing a pack of several GB on Windows has not been tried yet.

## Put a pack on a server

Since 32.3, a server admin can drop a `.kilnpack` or server modpack `.zip` onto that server's **Mods** page. Kiln adds
only the server-side mods and lists why the others stay off. Settings, config overrides and the pack layer are not
applied by a drop. Pack Studio's **Put on a server** does apply them, makes the launcher's mods on the server exactly
the pack's, and since 0.2.0-dev.32.25 backs up what it takes off and asks first. See
[Run a server](/kiln/wiki/servers#add-a-whole-modpack) and [Pack Studio](/kiln/wiki/pack-studio#publish-link-only-or-public).

## Leaving a server

Synced items and settings are put back, and your own mod settings return.
