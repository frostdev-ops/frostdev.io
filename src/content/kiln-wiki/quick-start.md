---
title: "Your first mod in 5 minutes"
description: "Install Kiln, make a small Wood Logs mod with a preset and check its load order in Enshrouded before opening a world."
updated: "2026-12-16"
---

Have Enshrouded installed in Steam and close the game. You'll make a mod that lets Wood Logs stack to 1,000. You can check that Kiln loaded it without opening a world.

## Install Kiln

1. Run the [Windows installer](/kiln/download/windows). You'll get the Kiln Launcher.
2. Open the launcher. On **Play**, look for the copy of Enshrouded you use in Steam.
3. Choose **Install Kiln**. A box shows the version that will go into the game.
4. Press **Install**. When it finishes, **Play** has a list for your mods.

On Linux or Steam Deck, make the [AppImage](/kiln/download/linux) executable and open it. On Deck, use Desktop Mode and choose **Settings** → **Desktop UI** in Kiln to follow these steps.

> If you have a world you care about, back it up before adding mods that change it. With the game closed, go to **Saves** → **Backups**. Press **Back up now**, then **Back up**. Wait for **Backed up**.

## Get one mod

1. Open the [Data Pack Generator](/kiln/datapack-generator) in a private browser window. **Your pack** should show zero changes.
2. Open **Presets** near the bottom. You'll see **Bigger stacks**.
3. Choose **Bigger stacks**. The editor shows Wood Logs and a value of 1000.
4. Press **Add change**. Wood Logs appears under **Your pack**.
5. Under **Pack settings**, set **Pack name** to `Camp Logs`. The suggested ID becomes `camp-logs`.
6. Press **Download ZIP**. Keep `camp-logs-1.0.0.zip` intact.

When you try other people's mods, download only from sources you trust. A mod can run code on your PC.

## See it in the game

1. On the launcher's **Play** page, use **Add mods** to pick the ZIP. Camp Logs appears in the list, switched on by default. If its icon is dim, click the icon to switch it on.
2. Press **Play**. Wait for Enshrouded's main menu.
3. Choose **Mods**. Find Camp Logs in Kiln's list.
4. Select Camp Logs. Under **Installation**, look for **Load order**. **Position** followed by a number means the game loaded your mod.

Use a new world to try the larger stacks. Split them back to normal sizes before removing the mod or you could lose logs.

## If it doesn't work

- **Game missing?** Choose **Add a folder** on **Play** and point it at the folder containing `enshrouded.exe`.
- **No Mods entry?** Try **Insert**. On Linux, check [Proton launch options](/kiln/wiki/install#on-linux-proton).
- **Not loaded?** Close the game and check the mod's switch and any message on **Play**.

Next, see [what happens during startup](/kiln/wiki/install#when-you-press-play) and [the other in-game sections](/kiln/wiki/kiln-menu#sections).
