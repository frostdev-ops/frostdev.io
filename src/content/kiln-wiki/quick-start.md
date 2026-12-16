---
title: "Your first mod in 5 minutes"
description: "Install Kiln, make a small Wood Logs mod with a preset and check its load order in Enshrouded before opening a world."
updated: "2026-12-16"
---

Start with Enshrouded installed in Steam and the game closed. You'll make a mod that lets Wood Logs stack to 1,000. You can check that Kiln loaded it without opening a world.

## Install Kiln

1. Run the [Windows installer](/kiln/download/windows) to get the Kiln Launcher. On Linux or Steam Deck, download the [AppImage](/kiln/download/linux) and make it executable.
2. Open the launcher. On Deck, use Desktop Mode and choose **Settings** → **Desktop UI** in Kiln. On **Play**, look for your Steam copy of Enshrouded.
3. Choose **Install Kiln**. A box shows the version that will go into the game.
4. Press **Install**. When it finishes, **Play** has a list for your mods.

> If you have a world you care about, back it up before adding mods that change it. With the game closed, open **Saves** and scroll down to the **Backups** box. Press **Back up now**, then **Back up**. Wait for **Backed up**.

## Get one mod

1. Open the [Data Pack Generator](/kiln/datapack-generator) in a private browser window. **Your pack** should show zero changes.
2. Open **Presets** near the bottom. You'll see **Bigger stacks**.
3. Choose **Bigger stacks**. The editor shows Wood Logs and a value of 1000.
4. Press **Add change**. Wood Logs appears under **Your pack**.
5. Open **Pack settings**. You'll see a field for **Pack name**.
6. Set **Pack name** to `Camp Logs`. The suggested ID becomes `camp-logs`.
7. Press **Download ZIP**. Keep `camp-logs-1.0.0.zip` intact.

When you try other people's mods, download only from sources you trust. A mod can run code on your PC.

## See it in the game

1. On the launcher's **Play** page, use **Add mods** to pick the ZIP. Camp Logs appears in the list.
2. Check the icon beside Camp Logs. New mods are on by default. If the icon is dim, click it to switch the mod on.
3. Press **Play**. Wait for Enshrouded's main menu.
4. Choose **Mods**. Find Camp Logs in Kiln's **Mods** section.
5. Select Camp Logs. Under **Installation**, look for **Load order**. **Position** followed by a number means the game loaded your mod.

Use a new world to try the larger stacks. Split them back to normal sizes before removing the mod or you could lose logs.

## If it doesn't work

- **Game missing?** Choose **Add a folder** on **Play** and point it at the folder containing `enshrouded.exe`.
- **No Mods entry?** Try **Insert**. On Linux, check [Proton launch options](/kiln/wiki/install#on-linux-proton).
- **Not loaded?** Close the game and check the mod's switch and any message on **Play**.

Next, see [what happens during startup](/kiln/wiki/install#when-you-press-play) and [the other in-game sections](/kiln/wiki/kiln-menu#sections).
