---
title: "Pack Studio: make your own modpack"
nav: "Pack Studio"
description: "Build a Crucible pack with optional mods, your settings, your own item and recipe changes, a test run, credits, and publish it as a link or for everyone."
status: "works"
updated: "2026-12-07"
---

**Pack Studio** is the launcher's pack editor. Where [Share to Crucible](/kiln/wiki/crucible-share) shares your mods as
they are in one click, the Studio lets you shape the pack first: optional mods, the settings you want players to get,
your own changes to items and recipes, a test run, credits, and a public listing on Crucible.

You need the Kiln launcher 0.2.0-dev.30 or newer on Windows or Linux (the Steam Deck installs packs but has no Studio).

Try [Your first modpack](/kiln/wiki/first-modpack) for a one-mod walkthrough or [Updating your modpack](/kiln/wiki/update-a-modpack) for the next version.

## Start a pack from a profile

1. Open **Studio** in the launcher's top bar, then press **New pack**.
2. Under **Start from**, pick the profile you play. Its mods and their switches come along. **Empty (a new profile)**
   starts with no mods and makes a profile named after the pack.
3. Give it a name and press **Create**.

![Pack Studio: New pack, Start from a profile, and the pack list](/projects/kiln/shots/studio-new.webp)

The pack stays tied to that profile: play the profile, change what you like, and the Studio sees it. Each pack has the
tabs **Mods**, **Settings**, **Data**, **Load order**, **Test**, **Credits** and **Publish**.

## Mods and optional mods

The **Mods** tab lists every mod of the profile. For each one choose:

- **In the pack**: **Required**, **Optional, on** or **Optional, off**. Players switch optional mods on or off in the
  preview before they install.
- **Runs on**: **Players and servers**, **Players only** or **Servers only**.

**Add from my Library** and **Add file** add mods; **Remove** takes one out. The **Source** column says where Kiln
thinks each mod comes from.

![The Mods tab: each mod required or optional, where it runs, its source, Add from my Library](/projects/kiln/shots/studio-mods.webp)

## Capture your settings

Players get the settings you choose, never typed by hand: the Studio takes them from the profile as you play it.

1. Play the pack's profile once and set the mods up the way you like.
2. Open **Settings** and press **Capture from my current settings**.
3. Each settings file shows the keys that differ from the mod's defaults, ticked. Untick what should stay the
   player's choice. Pick who gets each file (players and servers, players only, servers only).
4. Press **Use ... keys**.

Hotkeys and key bindings are marked **personal** and left out unless you tick them. Anything that looks private
(a password, a token, a webhook) is marked **private** and can never be chosen.

![Settings: the keys that differ from each mod's defaults, a personal hotkey left out, Capture from my current settings](/projects/kiln/shots/studio-settings.webp)

**Server game settings** (health, enemies, building) can be taken from one of your servers in the launcher: **Take from
this server**, tick the ones you want, **Use the ticked settings**. A server's name, password and ports never travel.

## Your own data: the Data tab

**Data** holds the pack's own changes to the game's data, with no mod to write. It has editors for **Items**,
**Recipes**, **Loot**, **Drops**, **New items** and **Raw JSON**. Every change is saved into the pack's own layer, a
small data mod that loads **after every mod of the pack**, so its values win.

### Worked example: change a recipe's cost

Say you want the Crafted Sword to cost 3 Metal Scraps and 2 Wood Logs and take 20 seconds.

1. Open **Data**, then **Recipes**, and press **+ Change a recipe**.
2. In **Recipe**, type part of the name ("crafted", "sword") and pick **Crafted Sword** from the list. You never need to
   know the game's internal names: the picker shows the game's own names and icons, and the internal name it fills in.

![The recipe editor's picker: typing "logs" lists Wood Logs with its internal name](/projects/kiln/shots/studio-recipes-picker.webp)

3. Tick **Change the inputs**. The list you give **replaces** the recipe's inputs, so add every input it should take:
   pick **Metal Scraps** and set the count to 3, press **+ Input**, pick **Wood Logs** and set 2.
4. In **Duration**, type 20 (seconds). Leave it empty to keep the game's time.
5. Press **Save** at the bottom.

![Two recipe changes: the Crafted Sword with new inputs and 20 seconds, and a mod's Cinderbrand Sword at 45 seconds](/projects/kiln/shots/studio-recipes.webp)

The picker also lists what the pack's mods add, marked with the mod's name: in the picture, **Cinderbrand Sword** comes
from the New Items mod. A change to a mod's recipe says **Changes the mod's recipe; the pack layer wins (it loads after
...)**. **Change the outputs** works the same way for what a recipe makes. **+ New recipe** adds a recipe of your own,
with a **Station** (or **Crafted by hand**), inputs and outputs.

![Saved: content/recipes.json, and the live check "Lint: 0 errors, 0 warnings"](/projects/kiln/shots/studio-recipes-saved.webp)

#### Any of a group

Many of the game's recipes take any item of a group, such as any wood or any stone. Your recipes can too: in a recipe's
inputs, press **+ Any of a group**, type any item of the group (for example "pine" or "limestone") and choose it. The
chip shows the group in plain words, like "Any of: Wood Logs, Hardwood, Palm Wood Logs, +2 more"; its arrow lists every
item of the group and the game recipes that already use it. When an input item belongs to exactly one group, the editor
offers **Accept any of its group?**. Outputs are always single items. New in 0.2.0-dev.30.2.

![A new recipe whose inputs are any wood (expanded: its items and the game recipes that take it) and any stone](/projects/kiln/shots/studio-recipes-category.webp)

#### Water from the tank

New in 0.2.0-dev.30.3 (thanks netjunk). A recipe, new or changed, has a **Water from the tank** field: the water charges
each craft takes. Under it the editor says what the chosen station does with it: how many charges its tank holds,
that it has no tank and will never start the recipe, that you asked more than the tank holds, or that a crafting menu
takes the water from the player and the base. How it works in the game: [A recipe's water](/kiln/wiki/data-packs#a-recipes-water).

The game's old **Water** item is a canteen, not tank water, so the pickers no longer offer it. A recipe that already
takes it is tagged **old canteen item, not tank water**, with a **Use tank water instead** button that removes those
inputs and asks for the same amount of tank water. Nothing changes until you press it.

### Live checks

The line at the top right (**Lint: 0 errors, 0 warnings**) checks the whole layer after every save, with Kiln's own
checker. A name that is neither the game's nor a mod's is a warning; broken JSON is an error. **Show problems** lists
them with the file and line.

![A warning: "no entry Not_A_Real_Item in the game or the pack's mods", with Show problems](/projects/kiln/shots/studio-lint-warning.webp)

The other editors work the same way: **Items** (stack sizes, rarity, damage and other values, per item or for every
item that matches a condition), **Loot** (stack sizes of random loot), **Drops** (enemy loot and fixed chests), **New
items** (a copy of a game item with its own name and values) and **Raw JSON** for anything else.

### If the picker is empty

The pickers read the **game-data catalog**: a list of every item, recipe and station, made from your own copy of the
game. The launcher doesn't make it by itself yet. Without it the Data tab says **No game-data catalog on this PC: the
pickers list only what the pack's mods add, and fields are typed by hand.**

![Without a game-data catalog: the note under the editor tabs, and a picker that only lists the pack's mods' items](/projects/kiln/shots/studio-no-catalog.webp)

To make it:

1. Download the `kiln` command line tool: `kiln.exe` (Windows) or `kiln` (Linux) from the
   [download page](/kiln/download), under **mod authors**. The [GitHub release](https://github.com/frostdev-ops/kiln/releases)
   has the same files as `kiln-<version>-windows-x86_64.exe` and `kiln-<version>-linux-x86_64`, and the SDK zip on
   Nexus Mods has it too.
2. Open a terminal in the folder you saved it to and run it once with `catalog build`: `.\kiln.exe catalog build` on
   Windows, `chmod +x kiln && ./kiln catalog build` on Linux (use the file's own name if it came from GitHub). It finds
   the game by itself, takes about a second, and never writes into the game folder.
3. Open Pack Studio again: the pickers now list the game's items, recipes and stations.

Build it again after a game update (`kiln catalog status` says when). More: [catalogs](/kiln/wiki/catalogs).

## Load order and conflicts

**Load order** shows the order Kiln will load the pack's mods in. The pack layer is always last: **(the pack layer,
always last)**. Mods switched off in the profile are listed under it, greyed out.

**Conflicts** lists every value two mods set differently, and which one **wins today** (the later mod). To decide one
yourself, type the value under **Set in the pack:** and press **Set**: it goes into the pack layer, which loads last.

![Load order with the pack layer last, and Conflicts: two mods setting one value, with Set in the pack](/projects/kiln/shots/studio-order.webp)

## Test this pack

**Test** installs the pack exactly as players get it, as a separate profile named "... (test)".

1. Press **Test this pack**. Your saves are backed up first.
2. Press **Play the test**. **Start a new world** for the test, so your own worlds stay as they are.
3. Quit the game and come back to the Test tab. **What the game reported** lists data conflicts, errors and warnings
   from that start.
4. Change what you need, then **Test again**. **End the test** removes the test profile and loads the pack's profile
   again.

![Test: Test again, Play the test, End the test, and what the game reported (a data conflict, a warning)](/projects/kiln/shots/studio-test.webp)

## Credits

**Credits** has a row per mod: its **Author** and a **Source** link (https) to where it comes from. Kiln fills in what
it recognises (Kiln's own mods, the mod's own manifest, earlier credits) and says **Found by** how; check each row and
fill in the rest. A public pack needs a credit for every mod; the line at the top counts what is missing.

![Credits: author and source per mod, prefilled ones marked with where they were found](/projects/kiln/shots/studio-credits.webp)

## Publish: link only or public

Publishing needs a Discord sign-in (players don't need one to install). On **Publish**:

1. Check the **Version** (the next one is proposed) and write **What changed**. Leave **Tested with game build ...**
   ticked if you tested it.
2. Choose **Visibility**:
   - **Link only**: anyone with the link or the code can install it; it isn't listed on Crucible.
   - **Public**: listed on the [Crucible website](/kiln/wiki/crucible-website) for everyone. It needs a **Summary** of
     at least 10 characters, a credit for every mod, and the box **I have credited every mod and its author, and I may
     share these files.**
3. Press **Publish**. The link is copied, with its code.

![Publish, link only: version, what changed, the tested game build, and the checks](/projects/kiln/shots/studio-publish-link.webp)

![Publish, public: the summary, the credits box, and what is still missing](/projects/kiln/shots/studio-publish-public.webp)

What is still missing shows in a list under the checks, and **Publish** waits until it's done.

![Published, link only: the link and code, the published versions with Put on a server](/projects/kiln/shots/studio-published.webp)

**Checks** shows what Crucible will check again on upload: the pack's **format**, file **sizes**, **known bad files**,
a **code scan** (which mods carry code) and the **lint** of your data. Crucible also scans settings for anything private
and checks the credits. A public pack additionally needs your Discord account to be in the Kiln Discord and at least
three days old. Until then it stays link only and the Studio says why; **Make public** asks again later without a new
version.

![Not public yet: Crucible's reasons, with Make public to ask again](/projects/kiln/shots/studio-public-needs.webp)

**Updates** are two clicks: change the pack, open **Publish**, press **Publish**. Players get the new version as an
update offer, with their own changes kept, and they can take it without starting the game. **Save as file** writes the pack
as a `.kilnpack` instead, and **Put on a server** puts a published version on one of your servers in the launcher, with
the modpack its players download.

**Put on a server shows what changes first** (since 0.2.0-dev.32.25). The dialog lists the mods that go on, and the
launcher's mods on that server that the pack leaves out. Those come off into the launcher's backups, not into the bin,
and the result has **Undo**. Mods that change skill costs are marked. Copies you put on the server by hand, Kiln.Admin
and Kiln's own files stay. It asks before:

- taking off a mod that changes skill costs, because players' talent trees are reset when they next join; **Keep &lt;mod&gt;,
  put the pack on** is the main choice and leaves that mod on the server while the rest of the pack goes on;
- adding a mod that changes every character that joins (Kindred Flame is the one Kiln knows);
- replacing a copy you put there by hand;
- stopping a running server. It is stopped for the install only after you say yes: it stops, the pack goes on, and it
  starts again.

The same asks and Undo are on the server's own Mods page ([Run a server](/kiln/wiki/servers#the-mods-page)).

## Good to know

- The Data editors write plain JSON: comments in a file they save are lost (**Raw JSON** keeps what you type).
- **Delete** (top right) moves the pack's draft to Kiln's backups. Its profile stays, and what you published stays on
  Crucible.
- Share only mods you may share ([terms](/kiln/terms)).
