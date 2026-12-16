---
title: "Your first modded server"
description: "Add Kiln to Steam's dedicated server on your PC, load one mod and check that a friend has joined your world."
updated: "2026-12-16"
---

A dedicated server runs the world separately from your game. You'll use Steam's server on your PC and the [Wood Logs mod from the quick start](/kiln/wiki/quick-start#get-one-mod). On the launcher's **Play** page, use **Add mods** to put that ZIP in your Library if you haven't already.

## Find your server

1. In your Steam Library, install **Enshrouded Dedicated Server** under **Tools**. You'll have a separate entry for the server.
2. Start the server from Steam. The first start makes a test world. On Linux it also prepares Proton, which runs the Windows server.
3. Open **Servers** in the Kiln Launcher on Windows or Linux. On Steam Deck, first choose **Settings** → **Desktop UI** in Kiln.
4. Select your Steam server. You'll see **Overview** and a note that the server is still running. Wait for **Running** beside its name.
5. Press **Stop**. Wait for **Stopped** before making changes.

## Prepare the world

1. If you have a saved world, press **Back up now** on the server's **Backups** page. Wait for the new backup in the list before adding world-changing mods.
2. On **Overview**, choose **Install Kiln**. You'll see the version and the steps Kiln plans to take.
3. Press **Install** with **Start the server afterwards** off. The server should stay stopped and show its Kiln version on **Overview**.
4. In **Settings**, enter a distinctive **Server name**. Your friend will see it in the game's server list.
5. Under **User groups**, set a different **Password** for each group and leave none empty. The password a player types decides their rights. For your friend, choose a group with **Kick & ban** off. Keep the password of any group with **Kick & ban** on to yourself. It also unlocks Kiln's admin commands.
6. Press **Save**. Look for **Settings saved**.
7. Open **Mods**. In **Library**, press **Add** beside Camp Logs. Look for **On the server** beside its name.

## Get a friend into the world

1. Select Camp Logs in the server's mod list. Look for **Players need** in its details. Check this for each Kiln mod you add.

   | If it says | Your friend needs |
   |---|---|
   | **Nothing** | No extra install for this mod |
   | **Kiln** | Kiln installed in their game |
   | **The mod** | Kiln and the same mod files as the server |

   Camp Logs says **Nothing** with the generator's original settings. Without Kiln, your friend can join but may see the usual stack size. Kiln shows the server's value. Only install mods from sources you trust.

2. Press **Start**. Wait for **Running**.
3. On **Mods**, check that Camp Logs shows **Loaded**.
4. Give your friend the server name and their group's password privately.
5. Have them find the server by name in Enshrouded and join with that password.
6. Check **Overview**. The online count should rise and your friend should see the world.

Want to remove Camp Logs later? First split big log stacks back to normal sizes or you could lose logs. Stop the server and make a backup before removing any mod that changes the world.

## If it doesn't work

- **Server missing in Kiln?** Use **Import** on **Servers** and pick the folder containing `enshrouded_server.exe`.
- **Friend can't find it?** Check the saved name. For a friend outside your home, your router has to forward the **Query port (UDP)** in the server settings to this PC. Your firewall has to allow it too.
- **Join refused?** Check the password. Then compare **Players need** for each mod with what your friend installed. A friend with Kiln sees which mods are missing.

See [other ways to host](/kiln/wiki/dedicated-servers#pick-your-route), [managing server mods](/kiln/wiki/servers#the-mods-page) and [installing the server's modpack](/kiln/wiki/modpacks#install-the-servers-modpack).
