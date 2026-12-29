---
title: "Crucible: install a pack"
nav: "Install a pack"
description: "Open a pack from a link or a code, read its preview, install it as a profile of its own, and take its updates without losing your own changes."
status: "works"
updated: "2026-12-29"
---

A friend sent you a Crucible link or code, or you found a pack on the [Crucible website](/kiln/wiki/crucible-website).
Installing it takes two clicks and never touches your own mods: the pack becomes a profile of its own.

You need the Kiln launcher, 0.2.0-dev.30 or newer, with Kiln installed in the game. No account is needed to install.

Making the pack yourself? [Install your own copy](/kiln/wiki/first-modpack#install-the-copy-your-friends-get) and [check the next update](/kiln/wiki/update-a-modpack#check-the-players-copy).

## Open the pack

**From a link.** Click it. The pack's page on frostdev.io opens; press **Open in Kiln** and the launcher shows the
pack. No Kiln yet? **Get Kiln** on that page takes you to the download. Install the launcher, and at its first start it
opens the pack you came for.

**From a code.** On **Play**, press **Got a code?** under the Play button, then type or paste the code and press
**Open**. A code you copied is filled in by itself (or press **Paste**). Any case works, with or without the dash or a
space: `k4tw9xrb`, `K4TW 9XRB` and `K4TW-9XRB` are the same code.

![Got a code?: the code box with Paste and Open](/projects/kiln/shots/crucible-code.webp)

**From a file.** Drop a `.kilnpack` file on the launcher window. Since 0.2.0-dev.32.24 `.kilnpack` files show Kiln's
own modpack icon (in GNOME Files too since 0.2.0-dev.32.25), and double-clicking one opens it in the launcher, like
dragging it in (Linux and Windows). Don't confuse it with a single mod: a `.kiln` file is [one mod](/kiln/wiki/install#mods-as-one-kiln-file),
and a `.kilnpack` is a whole pack.

**A newer version of a pack you already have.** Open the file and the preview says "You have version 1 of this pack. This
file is version 2." with **Update to 2** (since 0.2.0-dev.32.25). It opens the same update screen as below, and your own
settings and changes are kept. An older file loads or repairs the pack as before.

## Read the preview

The preview tells you what you are about to install:

- the pack's name, its creator and version, and its code;
- **Fits your game**, or a note when it was made for another game build (some mods may then need updates);
- the download size. Mods already in your Library aren't downloaded again;
- **Installs as its own profile. Your current mods stay as they are.**;
- **Optional mods**, each with a switch: turn on the ones you want;
- **See the mods and their credits**: every mod with its size, its author and where it comes from. Mods marked
  **code** run code on your PC;
- the warning: the pack contains mods, including code, from other people. Crucible checks packs automatically but
  does not review them.

Tick **I trust ...'s pack**. Tick **Always trust packs from ...** too if you want to skip that box for this creator next
time. Then press **Install and play**.

![The pack preview: fits your game, download size, optional mods, the mods with their credits, the trust warning and Install and play](/projects/kiln/shots/crucible-preview.webp)

If the creator is still uploading, the preview says so with the progress. Press **Wait** and Kiln installs it when the
upload is done.

![A pack that is still uploading: "Kiln will install it when it's ready" with Wait](/projects/kiln/shots/crucible-preview-uploading.webp)

If your Kiln is too old for the pack, the preview says which version it needs: press **Update Kiln**.

## What installing does

1. Kiln downloads what your Library lacks and checks every file. A pack that fails its checks can't be installed.
2. Your saves are backed up.
3. The pack becomes a new profile named after it, and that profile is loaded. Your other profiles stay as they are.
4. The game starts.

Changed your mind? Press **Undo** on the "installed" message to go back to the profile you had. The pack stays in
**Settings**, **Mods & profiles**, ready to load again.

Your worlds are shared between profiles. Start a new world for a pack that changes a lot, or keep the backup Kiln made.

## Updates

When the creator updates the pack, your Play page shows **Pack update** with what changed. Press **See changes**. The same
screen opens from **Settings**, **Mods & profiles** and from a newer `.kilnpack` file.

![Pack update on Play: "Ashen Frontier 1 → 2 by Stonewright: 1 added, 2 updated, 1 removed" with See changes](/projects/kiln/shots/crucible-update-banner.webp)

The update screen lists the mods added, updated and removed (removed mods stay in your Library), and what of yours is
kept. **Your own changes stay**:

- settings you changed in the pack's mods;
- mods you added to the pack's profile;
- your own data edits. They load after the pack, so **your change still wins**. **Drop my change** lets the pack's value
  apply instead.

When you and the pack changed the same setting differently, it's under **Needs you**: choose **Take** (the pack's
value) or **Keep** (yours). Your saves are backed up first. Then press **Update**, or **Not now**.

**Update doesn't start the game** (since 0.2.0-dev.32.25). The screen opens almost at once, because it no longer downloads
the mods first. **Update** then downloads only the mods that changed, several at a time, adds them to your Library and
gets your profile and the game folder ready. Each step shows while it runs: Download what changed, Check the files, Add
new mods to your Library, Apply it to your profile, Get the game folder ready. It ends with one line, such as "Ready:
Play starts the game right away. Took 3 s.", with **Undo**, **Close** and **Play**. If the pack's profile isn't the one
loaded, the line says "Your profile is updated. Load it when you want to play it." In Kiln's test with an 18-mod,
118 MB pack, opening the screen and updating took 2.4 seconds instead of 34, and updating from a `.kilnpack` file took
9 seconds instead of 23.

Play never takes a new pack version on its own, because an update can need your choice for a setting: a pack you
haven't pressed **Update** for stays on its version, and the banner stays.

**While the game is running with the pack**, the screen says so ("Update downloads it now and finishes when you next press
Play"). Update downloads what changed and touches nothing the game is using. The result reads "&lt;pack&gt; &lt;version&gt; is
downloaded", and the update finishes the next time you press **Play**, before the game starts. If that can't finish, you
keep the version you had, a message says so, and the game starts anyway.

![The update screen: added, updated and removed mods, your changes kept, a setting that needs your choice, Update and play](/projects/kiln/shots/crucible-update.webp)

## Undo an update, or uninstall

Open **Settings**, **Mods & profiles**. The Crucible card lists your installed packs:

- **Undo last update** puts the pack back to the version before, with your changes as they were. It works once per
  update.
- **Uninstall** removes the pack's profile. Its mods stay in your Library (**Clean up** there removes mods nothing uses).
  Your other profiles stay as they are.

![Settings, Profiles: installed Crucible packs with their update, and the Crucible card](/projects/kiln/shots/crucible-settings-packs.webp)

## When something goes wrong

- **"We couldn't find that code."** Check the code with your friend. Codes have eight letters and numbers.
- **"Kiln can't reach Crucible."** Ask your friend for the pack file (**Save as file**) and drop it on the launcher.
- **"This pack is no longer on Crucible."** Its creator deleted it, or it was taken down.
- **The file is too large.** A pack with a file over 512 MB, or with more than 2 GB in all, needs Kiln
  0.2.0-dev.33.43. Update Kiln and try again.
- **A download stopped early.** If a mod or modpack file is incomplete, the launcher should say so. Download it again.
- **"Close Enshrouded first."** Some steps of a pack can't run while the game does. An update can still download and wait
  for your next Play (above), and an install adds the pack and waits for you to load it once the game is closed.

Make your own pack: [share your mods](/kiln/wiki/crucible-share) or [Pack Studio](/kiln/wiki/pack-studio).
