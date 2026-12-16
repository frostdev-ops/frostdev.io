---
title: "Your first modded server"
description: "Add Kiln to Steam's dedicated server on your PC, load one mod and check that a friend has joined your world."
updated: "2026-12-16"
---

A dedicated server runs the world separately from your game. You'll use Steam's server on your PC and the [Wood Logs mod from the quick start](/kiln/wiki/quick-start#get-one-mod). Add that ZIP to the launcher first so it's in your Library.

## Find your server

1. In your Steam Library, look under **Tools** for **Enshrouded Dedicated Server**. Install it. You'll have a separate entry for the server.
2. Run the server once from Steam to let it create its settings and world. On Linux this also prepares Proton, which runs the Windows server.
3. Stop the server. Wait for it to close before making changes.
4. Open **Servers** in the Kiln Launcher on Windows or Linux. Select the Steam server to see **Overview**. On Steam Deck choose **Settings** → **Desktop UI** in Kiln.

## Prepare the world

1. On the server's **Backups** page, press **Back up now**. Wait for the new backup in the list before adding world-changing mods.
2. On **Overview**, choose **Install Kiln**. You'll see the version and the steps Kiln plans to take.
3. Press **Install** with **Start the server afterwards** off. The server should stay stopped and show its Kiln version.
4. In **Settings**, give **Server name** a name your friend can find in the game's server list.
5. Under **User groups**, set a different **Password** for each group. Choose a group with ordinary player rights for your friend. The password determines which rights they get.
6. Press **Save**. Look for **Settings saved**.
7. Open **Mods**. In **Library**, press **Add** beside Camp Logs. Look for **On the server** beside its name.

## Get a friend into the world

1. Select Camp Logs in the server's mod list. Look for **Players need** in its details. Check this for each Kiln mod you add.

   | If it says | Your friend needs |
   |---|---|
   | Nothing | No extra install for this mod |
   | Kiln | Kiln installed in their game |
   | The mod | Kiln and the same mod files as the server |

   Camp Logs says **Nothing** with the generator's original settings. With Kiln, your friend also gets the server's stack size in their game. Only install mods from sources you trust.

2. Press **Start**. Wait for **Running**, then check that Camp Logs shows **Loaded** on **Mods**.
3. Give your friend the server name and their group's password privately. Have them find the server by name in Enshrouded and join with that password.
4. Check **Overview**. The online count should rise and your friend should see the world.

## If it doesn't work

- **Server missing in Kiln?** Use **Import** on **Servers** and pick the folder containing `enshrouded_server.exe`.
- **Friend can't find it?** Check the saved name and whether your network allows the game's traffic on **Query port (UDP)** in the server settings.
- **Join refused?** Check the missing mods named by Kiln. An update message from the game can also mean a mod is missing.

See [other ways to host](/kiln/wiki/dedicated-servers#pick-your-route), [managing server mods](/kiln/wiki/servers#the-mods-page) and [installing the server's modpack](/kiln/wiki/modpacks#install-the-servers-modpack).
