---
title: "Server characters"
nav: "Server characters"
description: "Start with the characters your players bring or give everyone a fresh start. Keep their progress on your server."
status: "works"
updated: "2026-12-27"
---

**Enshrouded 1.0.2.5** uses dedicated server build 27410843. If everyone gets “Server characters are unavailable” and the startup log says “Unknown character parser result format”, update Kiln on the server to 0.2.0-dev.33.7 or later and restart it. Keep the same profile, key and progress settings. Switching off Server Characters lets players bring their local characters instead.

**Choose the starting profile before you turn it on.** The first join after that makes the server's copy of a character, and the profile decides what goes into it. The built-in `fresh` starts every character at level 1 with empty bags, also for people who have played on your server for months. If your server already has players, use the next setup.

## Your server already has players: keep what they have

Use this setup when you first turn on server characters. It accepts what players bring, including edits. It has not been checked in a real game yet. Try it with one character on a copy of the server first.

**What stays behind.** A server character starts without the mod quests, world-specific values, extra storage and per-item data that mods kept for that character on this server. The explored map stays on the player's PC. Only the player's own Kiln can send mod data that travels with the character, and only on that first join. If `kiln/config/characters.json` has `"importProgress": false`, the server refuses this profile at join.

1. Stop the server and back up its world, `kiln/data` and `kiln/config`. Ask players to back up their local characters before joining.
2. Save this file as `kiln/config/character-profiles/keep-everything.json`. Include all ten parts. A missing part follows `fresh`, which keeps only appearance.

```json
{
  "name": "keep-everything",
  "displayName": "Keep everything",
  "revision": 1,
  "parts": {
    "quests": "keep",
    "knowledge": "keep",
    "level": "keep",
    "skills": "keep",
    "inventory": "keep",
    "equipment": "keep",
    "buffs": "keep",
    "appearance": "keep",
    "spawn": "keep",
    "modData": "keep"
  }
}
```

3. Put this in `kiln/config/server-characters.json`:

```json
{
  "enabled": true,
  "profile": { "default": "keep-everything" },
  "key": "character",
  "mode": "persist"
}
```

4. Start the server. Before anyone joins, check `kiln/logs/kiln.log` for `server-characters: enabled, profile keep-everything, mode persist, key character`. At each character's first join, look for `server-characters: created`, the profile name, the level and `Applied` for every part. When the player rejoins, look for `server-characters: resumed`.

At that first join the server takes the character as the player brings it, and from then on plays its own copy. Leave `mode` on `persist`: with `everyJoin` it would take the player's own file again at each join.

Save a new character once in a local world before joining. The server refuses a character without a complete save, with a skill the server lacks or with more skill points spent than the server grants.

**Already started with `fresh` by mistake?** Changing the default profile leaves existing server characters alone. Deleting one loses its progress on this server, including its mod data and extra storage. If you want to keep that progress, leave the record in place.

To start again from the player's local save, back up the server first. For the setup above with one record per character, set up `keep-everything` and restart. While the player is offline, run `chars list`, check the name, level and profile, then run `chars delete <key>` with the full key of just the affected character. Its next join uses the local save. The player may need to choose a respawn point again. With `"key": "account"`, one record covers the whole account.

## Turn it on with fresh

This is for a new server or a new season: everyone begins at level 1.

1. Stop the [dedicated server](/kiln/wiki/dedicated-servers) and back up the world and its Kiln data.
2. In the launcher, open your server and choose **Players → Server characters**. Turn on **Use server characters**, choose **fresh** and **Keep progress between visits**, then select **Save settings**.
3. Start the server. Check `kiln/logs/kiln.log` for the server character status before players join. If Kiln reports an unsupported game build, use a supported server version.

**Tell players to back up older saves before joining.** Kiln returns the character the game uploads. Enshrouded can upgrade an old save and remove outdated knowledge before it uploads anything. For an older character, make a backup, then load and save it once locally with the current game. The game also updates the last played time.

If you manage the server by hand, save these settings in `kiln/config/server-characters.json` at step 2. Kiln includes the `fresh` profile.

```json
{
  "enabled": true,
  "profile": { "default": "fresh" },
  "key": "character",
  "mode": "persist"
}
```

**Joining with a brand-new character?** Play it in a local world and save it once first. The server needs a complete character save to return to the game.

On their first visit, players keep their appearance and start at level 1 with an empty personal journal, no learned skills, and empty bags and equipment. They start at the world's starting point with fresh player knowledge, buffs and carried mod data.

Suppose a player joins with a level 25 character, earns two levels on your server and leaves. Back in their own world they're level 25. On your server they're level 3, even after you restart it. Editing their local save won't give that server character more levels or items.

## Decide what carries over

**Server characters are off by default.** With the feature off, players use their own characters as usual. Turning it off leaves the server copies in place. Back up the world's Kiln data along with the game save when moving your server.

- **One record per character or per account.** With `"key": "character"`, each different character a player brings has its own progress. Choose `"account"` to give all characters on that account a single shared character on this world.
- **A fresh start every visit.** For an arena, change `"mode"` to `"everyJoin"`. That reapplies the profile on every join. With `"persist"`, changes to a profile affect future creations. Existing characters keep progressing.
- **A custom start.** Put a named profile in `kiln/config/character-profiles/` and choose its name under `profile.default`. Each part can keep what the player brought, reset to a new character's starting value, or use a value you set. Only choose **keep** for parts you trust players to supply. A player can edit those parts before the first visit.

## Create a starting profile

In **Server characters**, pick the level, skills, and items you want. You can also start from a saved server character, or capture parts of a local character while the game is closed. The launcher reads the local file without writing to it. The server needs to be connected to match quest and knowledge entries to names. Select only the parts you want to share and check any warnings before saving the profile.

Connect to a running server with Kiln Admin to see its roster, last save times and levels. You can reset selected parts on a player's next join. To delete the server character, wait for the player to leave. On their next visit the server creates a new character using the current profile.

## Personal quests and shared quests

A fresh character has no personal quest progress. If the world has already completed a shared objective, the game can still show it as complete. **Resetting a character never resets the world.** The game can still show a previously tracked title as undiscovered. Check the active and completed lists to see which quests the player has actually started or finished.

The separate admin command `world-quests reset` clears shared quest progress for everyone. Back up the world first. Use `chars list` to see the server's characters and `chars reset <player> quests` to reapply just one player's quest rule on their next join.

## What stays on the player's computer

The game keeps explored map areas and played voice lines on the client. A player can still see places they explored earlier, and exploring on your server can reveal more of their map. Kiln keeps server character progress and carried mod data on the server.
