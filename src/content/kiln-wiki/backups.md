---
title: "Starting without mods and backups"
nav: "Starts and backups"
description: "The unverified-version question, what a start without mods does to a modded world, and the backups the launcher and kilnctl make first."
status: "works"
updated: "2026-12-29"
---

**Saving a modded world without its mods can permanently remove the blocks and items they added.**
The game has no template for them without the mod. A backup lets you recover; it does not make that start safe.

## An unverified game version

Before loading mods on a version it has not verified, Kiln asks whether to continue. It warns that saves may not be
safe and things may not work right. Since 0.2.0-dev.32.9 the question starts on **Yes, continue with mods** in the game,
and **Continue** in the launcher.

- **Yes / Continue** runs mods for this session. Features Kiln cannot use on that build stay off.
- **No in the game** starts without mods. **Cancel in the launcher starts nothing.**
- A start confirmed in the launcher does not ask again in the game. Starting from Steam asks in the game.
- Dedicated servers do not ask: under the default policy they warn in the console and kiln.log and continue with mods.

The policy is separate for client and server, in `kiln/kiln.json`:

```json
{ "client": { "policy": "ask" }, "server": { "policy": "ask" } }
```

`ask` is the default. `verified-only` keeps normal Kiln hooks and managed mods off on an unverified build;
`any` skips the question. These choices do not prove a new game build works. See [Current status](/kiln/wiki/status).

## Your game: launcher backups

Since 0.2.0-dev.32.8, the launcher warns and backs up before starts where Kiln's mods are or may be off:
**Vanilla**, **Without mods**, an unverified build under `verified-only`, and a start that may ask the question.

The launcher's backup is on by default. Since 0.2.0-dev.33.2 you can turn off **Back up saves before Play when mods
change** under **Settings**, **Game & Kiln**, **Games**. If you turn it off, keep a backup of your own.

The copy holds your saves **and Kiln's own records of each world**. On the **Saves** page, press **Backups** at the top to jump to the list and look for
**before a start without mods** or **before an unverified start**. If the backup fails, the game does not start.
The oldest recovery backup marked as a start without mods is kept until you delete it. Kiln copies the saves;
it does not rewrite the game's save files to make this backup.

**A new game version** (since 0.2.0-dev.32.14). The first time Kiln sees a game version it has not verified, it
tries to copy your saves and Kiln's world records before any mod runs or the in-game question appears. This also
applies when you start from Steam. If Kiln made the copy, the question gives its location under
`kiln/backups/new-build/` in the game folder. Look for **before a new game version** on **Saves**, **Backups**.
Kiln keeps the newest three such copies by default. It does not make a new one each time you start that version.

**A missing mod** (since 0.2.0-dev.33.23). If your world has chests or other things placed by a mod that is missing,
disabled or failed to load, Kiln tries to copy the world before its first save. The same applies if Kiln refused one
of the mod's blocks. Check `kiln.log` or **Doctor** for the missing mod and either the copy's location or an error.
To recover, install the mod again and restore the copy from **Backups** on **Saves** or on the server's **Backups**
page. This has only been tested offline.

Both copies are separate from the launcher's Play backup. Kiln skips them if `new_build_backup.enabled` is false in
`kiln/kiln.json`, the copy would exceed the size limit (4 GiB by default), or it would leave less than 2 GiB free.
Check that you have a backup before you risk a modded world.

**Items in chests** (since 0.2.0-dev.33.30). Items from a mod you switched off should now stay in the chests of worlds
you host. They show as "[Missing: ...]" and come back when you switch the mod on again. Not yet seen in a real game.
Since 0.2.0-dev.33.41 the same should hold for a single item Kiln can't accept from a mod that is on, and since
0.2.0-dev.33.42 for a refused perk or buff. A character whose head, body part, hairstyle or beard comes from a missing
mod should keep the game's own; the choice stays saved and should be back with the mod. None of this has been seen in
a real game yet.

**Trees a mod removed** (since 0.2.0-dev.33.43). Restoring an older backup should bring back the trees that were
standing when you made it. Not seen in a real game yet.

A start with **Without mods** also puts the game's clean data files back first, when Kiln or ShroudForge can prove that
their own mods changed them (since 0.2.0-dev.32.24). That is the game's data, not your saves, and it is not a backup. See
[Play without mods](/kiln/wiki/install#play-without-mods).

To recover, close the game. In the **Backups** box on the **Saves** page, restore a copy from before the damaging start. The launcher keeps
a copy of what it replaces. If Steam Cloud asks at the next start, keep the restored local files. Start with the mods
loaded again, or the next save loses their content again.

## Archived worlds and characters

Since **0.2.0-dev.32.30**, the launcher's **Saves** page lets you archive any world or character with a custom name and
optional note, freeing up save slots without losing old runs:

- **Archive copy** (in the slot's **…** menu) keeps a verified copy alongside your live slots.
- **Archive & free slot** writes the archive and verifies file checksums before clearing the live slot.
- **Restore** puts an archived world or character back into any free or occupied slot (automatically backing up anything
  it replaces first, and reminding you to keep local files if Steam Cloud prompts).

If you use multiple mod sets, profiles can also opt into isolated per-profile saves under **Settings** → **Mods & profiles** → **Profiles**
([Profiles and mods](/kiln/wiki/profiles#profiles)).

## Dedicated servers: backups before mods are off

Since 0.2.0-dev.32.9, starts from the **Kiln Launcher**, **kilnctl run**, **start**, **supervise** and their restarts back
up first when:

- an unverified build has server policy `verified-only`;
- Kiln lacks the server's symbol definitions;
- the `kiln` folder and world records remain, but Kiln's proxy or core DLL is missing.

The backup holds the server's save folder and `kiln/data/worlds`, `kiln/data/worldtables/worlds`,
`kiln/data/kiln.build/regions` and `kiln/data/kiln.terrain`, with a checksum for each file. It goes beside the server's
other backups, under `<server>-before-mods-off/<UTC time>/`.

Kiln keeps ten: the first after the last start with mods, until you delete it, and the nine newest others. An unchanged
save and set of world records reuse the newest copy, so a restart loop does not push older backups out.

If copying fails, the server does not start. `kilnctl run` exits 1 and kilnctl's systemd unit does not restart it.
Read the log, make space or fix the backup folder, or restore a start with mods. A host's panel or a server executable
started directly makes **no Kiln backup** this way. If Kiln itself loads, it can still make the separate
[new game version or missing mod copies](#your-game-launcher-backups) in `kiln/backups/new-build/` in the server folder.

Stop the server before restoring. On its **Backups** page choose the copy marked **before mods off**. The launcher checks
the files, backs up what it replaces, and restores the save and Kiln records together. Start with mods again.

Since 0.2.0-dev.33.29, Kiln unpacks a server archive before it replaces the live files. If a restore is interrupted,
start through Kiln so it can check the files before opening the world. Since 0.2.0-dev.33.31 you can also restore
the previous files from a `before-restore-...` folder on the **Backups** list.
