---
title: "Install Kiln"
description: "Install Kiln for Enshrouded, import downloaded mod archives and single-file .kiln mods, play with or without mods, what happens on a game version Kiln has not verified, the launcher's tray and notices, play a copy of the game Steam doesn't know, Kiln's Discord in the launcher, and antivirus help."
status: "works"
updated: "2026-12-29"
---

> **Early access.** Download the launcher: [Windows installer](/kiln/download/windows), [Linux AppImage](/kiln/download/linux)
> or [.deb](/kiln/download/deb). The [download page](/kiln/download) has every other file, with sizes and SHA-256 checksums.
> Also on [GitHub](https://github.com/Kiln-Team/kiln/releases) and [Nexus Mods](https://www.nexusmods.com/enshrouded/mods/301).

For a walkthrough with one small download, try [Your first mod in 5 minutes](/kiln/wiki/quick-start).

## What you need

- Enshrouded from Steam, or a copy of its folder ([Custom game folders](#custom-game-folders)).
- Windows 10 or 11, or Linux with glibc 2.35 or newer: Steam Deck (SteamOS), Ubuntu 22.04 and later, Fedora, Mint,
  Debian 12, Arch.
- The **Kiln Launcher** ([download](/kiln/download)): AppImage or .deb on Linux, an installer on Windows. It includes the Kiln runtime.

There is no Mac download. A contributor tried Kiln's in-game overlay under CrossOver on a Mac, and it works there since
0.2.0-dev.33.29; the game itself needs patched graphics libraries for that.

Any Windows user name and game folder name works, including Cyrillic, Chinese and accented letters. That was tested
under Wine with such paths, not on a Windows PC.

## Install

1. Open the launcher. It finds Enshrouded in your Steam libraries by itself; if it doesn't, use **Add a folder**.
2. Press **Install** on the Play page and confirm.
3. Drop a mod's archive (zip, 7z or rar), a `.kiln` file, a folder or a DLL anywhere on the launcher window, or choose
   it with **Add** on Play. It shows up in the list on Play, switched on; **Undo** takes it out again. A rar needs a tool
   that is already on your PC (unrar, 7-Zip, bsdtar or Windows' tar); without one the launcher says to extract it first.
   Since 0.2.0-dev.33.43 a file may be up to 64 GiB and a folder up to 128 GiB, with
   [lower limits for some files](/kiln/wiki/packages#good-to-know).
4. Press **Play**. The launcher shows what the start is doing until the game's main menu
   ([When you press Play](#when-you-press-play)).

<!-- shot: launcher-play | The launcher's Play page: every mod in one list, with Just once above it -->

Play is one list of every mod you added, for every loader, and the mods you put into the game folder by hand. The mod's
own icon is its on/off switch where Kiln can switch it: an icon that is on glows softly, one that is off is greyed out
with a small struck-through mark. Each row also has a menu (the three dots, or a right click) with the mod's settings,
its versions, its folder and **Remove**. Removing is one click, unless you switch on **Type a mod's name to remove it**
under **Settings**, **Mods & profiles**. There is no profile to set up: Kiln keeps your mods in one profile,
**My mods**, by itself. Saved sets of mods are under **Settings**, **Mods & profiles**, **Profiles**
([Profiles and mods](/kiln/wiki/profiles)).

**All on** and **All off** are in the list's **…** menu, not beside the other buttons, so one stray click no longer
switches everything. After a bulk change, **Undo** shows on the strip under the list for 20 seconds. The same menu
offers **Restore the mod set from before …** for your last few bulk changes (All off, All on, a restart), which puts the
whole set back in one step.

**The Play page shows the game build you have now** and says "verified" only when Kiln knows that build. Mods that need
a cook are cooked again once after each game update.

**When mods did not start.** After a start, the Play page shows "N mods did not start", with each mod's name and a
one-line reason ("Needs an update from its author for this game build", "Failed while starting"). The game shows one
notice about it at the first main menu. The launcher shows the same thing in a desktop notice while it is hidden
([The tray and notices](#the-tray-and-notices)).

Steam's Play button also starts Kiln, with the mods you switched on in the launcher.

**Play checks your profile first** (since 0.2.0-dev.32.21). If the launcher can't load the profile you picked, the game
does not start, and Play says so with the reason ("The game did not start. Check your profile in Settings and try
again."), instead of quietly starting without your mods.

### Mods as one `.kiln` file

Since 0.2.0-dev.32.23 an author can ship a mod as a single `.kiln` file. Add it like any mod: double-click it, drop it on
the launcher, or pick it with **Add** on Play. It goes into your list, switched on, with its name, version and icon read from
the file. Updating a `.kiln` keeps your settings and the mod's saved data.

- **A folder with the same id wins.** If you also have that mod as a folder, Kiln uses the folder, and the list on Play
  says "The folder wins over this .kiln package". Move the folder away to use the package.
- **`.kiln` is a mod, `.kilnpack` is a modpack.** A `.kilnpack` from Crucible opens the pack preview instead
  ([Crucible: install a pack](/kiln/wiki/crucible-install)). Renaming another kind of file to `.kiln` does not make it a mod.
- **Its own icon.** On Windows and Linux, `.kiln` and `.kilnpack` files show Kiln's mod and modpack icons, and a double
  click should open them in the launcher, as if you had dropped them on it (since 0.2.0-dev.32.24). Since 0.2.0-dev.32.25 the
  icons also show in GNOME Files (Nautilus) and other GTK file managers, instead of a generic package icon. A .deb or
  .rpm install also removes the old file-type list that an earlier AppImage left in your home folder. A program you
  chose yourself for these files stays your choice.
- **Models, materials and game data.** A `.kiln` mod that makes models or materials from your game gets them prepared
  in the background when you install it (and before the game starts if you press **Play** first), like a folder mod
  (since 0.2.0-dev.32.25; background cooking since 0.2.0-dev.33.29), and one that reads the game's data while the game
  starts gets that data too ([below](#game-data-for-onboot-mods)). The cooked files are kept in Kiln's data folder,
  never inside the `.kiln` file.
- **Windows exFAT and FAT32 drives** (since **0.2.0-dev.32.30**): loading `.kiln` mods works on exFAT and FAT32 drives on
  Windows (hard-linked game-folder placement still needs an NTFS volume and explains clearly if not).

Since 0.2.0-dev.32.3, each successful game start through the launcher sends one background request with only its
update channel: no account, identifier, mod list, game or server name. It does not delay the start, and refused starts
and dedicated servers do not send it. The site keeps daily totals, not addresses. See [Privacy](/kiln/privacy).

**Language and look** (0.2.0-dev.29.16). **Settings**, **General**, **Language** picks the launcher's language
(System by default) and Kiln's language in the game (the game's by default): English, Simplified Chinese and nine more
([Kiln in your language](/kiln/wiki/languages)). **Settings**, **Game & Kiln** has Kiln's in-game look
([Kiln in the game](/kiln/wiki/in-game)). Since 0.2.0-dev.29.18, **Settings**, **Graphics** has Kiln's frame cap, DLSS
settings, readout and the upscaler behind the game's FSR 3 ([Graphics](/kiln/wiki/in-game#graphics)).

**Pages of the launcher.** The header shows the pages you use most. **Tools** has the others, such as Profiles, Runtime,
Conflicts and Community. To keep one in the header, switch it on under **Settings**, **General**, **Tabs at the top**.
The launcher's own look is under **Settings**, **General**, **Look**: Hearth Dusk (the default since 0.2.0-dev.33.12)
or Classic Hearth.

**The launcher's icon** (0.2.0-dev.29.16). The Linux AppImage adds its own app-menu entry and icons in your home folder,
so taskbars and docks (GNOME, Hyprland and others) show Kiln's icon; **Settings**, **General**, **Kiln Launcher in
the app menu** removes them. On a Steam Deck that entry also puts Kiln in Steam's "Add a Non-Steam Game" list. On
Windows the launcher and its pinned shortcut share one taskbar button.

Mods made for other frameworks (EML, ShroudForge, EMF, Enshwick, Greeneye and more) work too: drop them on the window
like Kiln mods. You don't need to install those frameworks. A mod id with capitals is fine, and so is a package shaped
like the game folder (a `mods` folder with a loader DLL beside it). Already have another tool's `dinput8.dll`, or
another framework installed? Kiln keeps it, and copies your profile's mods for that framework's own loader. See
[Mods for other frameworks](/kiln/wiki/other-mods) and [Adding mods in the launcher](/kiln/wiki/other-mods#adding-mods-in-the-launcher).

**Don't copy another loader's `dinput8.dll` into the game folder** once Kiln is installed: that file is Kiln's own, and
copying over it (Ultimate ASI Loader, for example) replaces Kiln. Add the loader's download to the launcher like any
mod instead; since 0.2.0-dev.29.4 Kiln places Ultimate ASI Loader as `xinput9_1_0.dll`
([Mods that run from the game folder](/kiln/wiki/other-mods#mods-that-run-from-the-game-folder)).

**If an editor comes with more than one loader file**, look at the import preview before copying anything. An editor may need its own `dinput8.dll` alongside another file such as `xinput1_4.dll`. Kiln stops an incomplete import and shows which files belong together. Look for a download made for Kiln or EMF, or follow the editor author’s instructions for using both loaders together.

If you already installed the editor, open **Doctor** and check the filenames. **Repair** can restore Kiln’s loader while leaving your saved blueprints in place. Test the editor separately before relying on it in a world you care about.

**If another mod's installer already put Ultimate ASI Loader over Kiln's loader**, press **Repair**. Since
0.2.0-dev.32.21 Play's message has a Repair button for it (it opens the **Runtime** page at Repair), the Runtime
page offers it, and so does the Steam Deck's Kiln tab. Kiln puts its loader back, keeps Ultimate ASI Loader working as
`xinput9_1_0.dll` and backs up the files it displaces. If a file is in the way and can't be kept safely, the launcher says
why instead of overwriting it. Then press Play again. The same Repair answers EMF's installer putting its own loader over
Kiln's ([EMF mods](/kiln/wiki/emf-mods#when-emf-itself-is-installed)).

### Custom game folders

New in 0.2.0-dev.29.17. The launcher can play a copy of Enshrouded that no Steam library knows: an older build you keep
for mods, a copy on another drive, a backup of the game folder. Add it on Play (**Add** under the game folder) or in
**Settings**, **Game & Kiln**, **Games**. Such a folder starts directly: Kiln runs its `enshrouded.exe` itself (on Linux under umu-run,
Proton or Wine, which you can pick), with the same profile, save backup, start progress, crash reports and support
report as Steam's copy.

- It needs no Steam: not installed, not running. Kiln never sets `SteamAppId`, never writes `steam_appid.txt` and never
  touches `steam_api64.dll`. Whether a given copy of the game needs Steam to run is that copy's business.
- Steam's own copy still starts through Steam by default. The choice is per game: **Starts directly** or **Starts
  through Steam**, on the game folder's line on Play.
- On Linux Kiln makes one Wine prefix per game, at the first start, in `~/.local/share/kiln-prefixes/`; the saves of that
  copy live in it. The first start takes longer. Steam Deck Game Mode is not covered.
- A game build Kiln has not verified asks first, as on any other copy ([A game version Kiln has not verified](#a-game-version-kiln-has-not-verified)).

## When you press Play

A progress bar shows the step that runs: cooking a mod, Steam, each of Kiln's own steps, loading the mods and their
content, until the game's main menu. It is in the window, in the top bar and on the Steam Deck. **Running** shows once
the main menu is there.

From the second start with the same mods, it says how long is left, learned from your own earlier starts on this PC.
The first start says it is timing itself instead of guessing, and a step that takes much longer than usual says so.
The times are kept in the launcher's data folder (`state/start-times.json`); deleting that file only resets the
estimates. A game that still has an older Kiln shows what it showed before.

## Mods the launcher cooks

Some mods make their models, animations or sounds from your own game's files (a cook recipe, `assets/cook.json`). Since
**0.2.0-dev.33.29**, the launcher cooks them in the background when you install or enable them, at low priority while
you go on using the PC (a running game pauses it). If you press **Play** before it is done, **Play** finishes the rest
first and starts the game after. You don't need Kiln's source.

While it works, the mod's row on Play says **Cooking**, and the task list shows **Cooking mods in the background**.
Several mods cook at once (since 0.2.0-dev.33.30), and it also waits while Steam updates the game. A mod is cooked
again when you update it, when the game updates, when it needs a newer Kiln or when cooked files are missing. A new Kiln
alone does not cook your mods again. Since 0.2.0-dev.33.42 preparing models with swinging hair, tails or ribbons, or
with shapes that change, should be much faster.

- **Cook again** in a mod's menu repeats it (Y on the mod in the Steam Deck's
  **Mods** screen). For a mod that is already cooked, the launcher asks first.
- **Cancel** stops a cook, and a cook that hangs is stopped. A mod that could not be cooked runs on the files it has.
- **Python.** On Windows the launcher brings its own (python.org's embeddable Python, in the launcher's folder):
  nothing is installed and a Python you have is not touched. On Linux it uses the system's `python3`, 3.10 or newer;
  when something is missing, the message says what to install.
- A background cook gives way if you remove, update or switch off the mod, or start the game; during **Play** or
  **Cook again**, the launcher finishes or cancels the cook before changing that mod.
- A mod installed as a single [`.kiln` file](#mods-as-one-kiln-file) is cooked too (since 0.2.0-dev.32.25), and its
  cooked files stay outside the file.
- The launcher doesn't cook mods you put into the game folder by hand. Use `kiln cook` for those. A server you start
  from the launcher should prepare its own mods by itself since 0.2.0-dev.33.43
  ([cooking on a server](/kiln/wiki/dedicated-servers#mods-with-a-cook-recipe)).

### Cooking without the launcher

Since 0.2.0-dev.33.41 `kilnctl` can do this too, for a setup without the launcher. Close the game, then run:

```
kilnctl client activate PROFILE --real
kilnctl cook --real
```

For a copy of the game outside Steam, write `--dir "path to the game"` instead of `--real` in both lines.
`kilnctl cook --check` only looks: exit code 0 means nothing is waiting, 1 means a mod needs its cook, 2 means the check
itself failed. If one mod fails, the others are still cooked. It needs Python 3.10 or newer with zstd (built in from 3.14;
before, the `zstandard` package). For a server's mods, see
[Mods with a cook recipe](/kiln/wiki/dedicated-servers#mods-with-a-cook-recipe).

### Game data for OnBoot mods

Since 0.2.0-dev.28 some mods put their content in before the game reads its data ([OnBoot](/kiln/wiki/onboot)), and
some of those read the game's own data while they do. For them, **Play** copies that data from your game's files once
after the cook: "Game data for OnBoot mods (about 300 MB, once per game build)". It takes half a minute to a minute and
about 300 MB in the game folder, once per game update (about 200 MB before 0.2.0-dev.29.17, which made it again once). Without such a mod nothing runs. If the step fails, the game starts
anyway and the launcher says so in one line.

Starting from Steam doesn't make it; one start through the launcher with the mod on does. Since 0.2.0-dev.32.25 that
includes a mod installed as a `.kiln` file (dropped into the mods folder or added to a profile): before, the launcher
skipped this step for it, and the mod could find the game's data unavailable at startup.

Since 0.2.0-dev.29 boot mods load in your game too (a world you host, and a server you join), with no setting: if you added `"preview"` to
`kiln/kiln.json` for dev.28, it is no longer needed, and leaving it does no harm
([Where it runs](/kiln/wiki/onboot#where-it-runs)).

## Steam Deck

On a Steam Deck the launcher opens in **Deck mode**: a controller-friendly screen (D-pad or stick to move, A to choose,
B to go back, L1/R1 for tabs, L2 to select mods and R2 to act on the selection). Download the AppImage in Desktop Mode, then add it to Steam as a non-Steam game
(right-click it, **Add to Steam**) to start it from Game Mode. **Add mods** lists the mods in your Downloads folder: `.zip`, `.7z` and `.rar` files, DLLs and mod folders. A `.rar`
needs a tool on the Deck; without one, extract it first. **Mods** is the same list of every mod as on the desktop: A
switches a mod on or off, X removes it, Y cooks it again when it has a cook recipe. **Editor** is the save editor,
used with the controller alone, with a number pad for amounts and levels ("Open a save file…" is desktop only for now).
Profiles are in Deck **Settings**, **Profile**.
If Kiln doesn't load with your Proton, set the launch option below; Deck mode's **Help** shows the steps and whether it's
set. Switch to the desktop screen in **Settings**, or start the launcher with `--desktop`.
Since 0.2.0-dev.29.18 Deck **Settings** also has **Language**, the upscaler behind the game's FSR 3 with its files
([Graphics](/kiln/wiki/in-game#graphics)) and **Show the Community page**, and a **Community** tab sits between
**Editor** and **Help** ([Kiln's Discord in the launcher](#kilns-discord-in-the-launcher)).

## Updates

The launcher from this site or GitHub updates itself (AppImage and Windows installs): **Update** shows in its header when
a new version is out. The launcher from Nexus Mods doesn't update itself (Nexus Mods doesn't allow it): get new versions
from its Nexus page.
After the restart, **Update game** puts the new Kiln runtime into the game. Nothing installs without a click. A .deb install
gets a download link instead.

The **Runtime** page also updates, rolls back and uninstalls Kiln. A dropped zip there is only for rollback or test builds.
If you uninstall Kiln and install it again, the profile you used is loaded again, and a mod you drop goes into it.

**Kiln Launcher is already running.** Since **0.2.0-dev.33.27**, starting the launcher while it already runs brings the running one to the front.
If that one does not answer, or is another version, the new one says so and offers to show the first one, close it and
continue, try again or quit. An older launcher can only be closed, not shown. Since **0.2.0-dev.32.30**, the desktop launcher also remembers its logical window size and maximized
state separately across restarts in `state/window.json`, clamped to the active monitor work area (bypassed in Steam Deck
mode).

## The tray and notices

Since 0.2.0-dev.32.9 the launcher has a tray icon and desktop notices, so a launcher that is hidden, minimised or behind
the game can still tell you what matters. Both are in **Settings**, **General**.

- **Keep running in the tray when closed** is off until you turn it on. Then closing the window hides the launcher, and
  the tray icon offers **Open Kiln Launcher**, **Play**, **Check for updates** and **Quit**. Closing the window quits the
  launcher when this is off.
- **Desktop notifications** are on by default, and only show while the launcher is out of sight. They say when a Kiln or mod
  update is ready, when mods did not start, and when the game updated to a version Kiln has not verified. Each event
  shows once, and a click brings the launcher forward.
- The Steam Deck's Game Mode has neither. On GNOME the tray needs the AppIndicator extension.

## On Linux (Proton)

GE-Proton 11-11 and newer, and Valve's Proton 11, load Kiln with no launch options (Proton 11.0-3 was tried on a Steam
Deck). Older builds need this in Steam's launch options:

```
WINEDLLOVERRIDES="dinput8=n,b" %command%
```

It does no harm where it isn't needed, so set it if you're unsure. The launcher shows what to change. It never edits
Steam's settings. Since 0.2.0-dev.32.21 a Steam Deck no longer gets a false "no dinput8 override" warning under Proton.

**No "One Steam setting" banner where it isn't needed** (0.2.0-dev.29.18, by bisdat, GitHub #77, pull request #78). The
launcher now reads which Proton Steam uses for Enshrouded (the game's own choice, or Steam's default for all games).
With GE-Proton 11-11 or newer, Play and the Deck's Help no longer ask for the launch option. Older and unknown Proton
builds keep the advice, and if a start really runs without Kiln (**No Kiln**), the launch option is offered again as
the fix, whatever the Proton. Valve's Proton 11 gets no banner either, nor does a PC where Kiln already loaded under
Proton on the last start.

**With Ultimate ASI Loader chained** next to Kiln, Wine also needs `xinput9_1_0` set to native, builtin:
`WINEDLLOVERRIDES="dinput8,xinput9_1_0=n,b" %command%`. Since 0.2.0-dev.29 the launcher's launch option names it and says
when only that part is missing; before, it showed "Already set" while Proton loaded its own `xinput9_1_0` and the
loader's `.asi` plugins never started. When Wine loads its own copy of a DLL Kiln chains, `kiln/logs/proxy.log` now says
so and names the override to set. Since 0.2.0-dev.29.4 the same goes for Ultimate ASI Loader added in the launcher.
A plugin loader Kiln places in the game folder (a `powrprof.dll` with its `plugins` folder) needs an override for its
name too (`powrprof=n,b`); the launcher's notes name it.

**Without Kiln's launcher** (Bottles, Lutris or plain Wine), set `dinput8` to native, builtin
(`WINEDLLOVERRIDES="dinput8=n,b"`, or in the runner's DLL overrides), and `xinput9_1_0` too with Ultimate ASI Loader.
Without it the game starts without Kiln, and `kiln/logs/proxy.log` isn't written.

**The game freezes at its first loading screen (Linux with an NVIDIA card).** Since the game's update of 2026-12-01 the
game can wait forever for its window under Xwayland. This is the game, not Kiln: it stops the same way without Kiln. Add
`PROTON_ENABLE_WAYLAND=1 %command%` to Enshrouded's launch options in Steam (with the override above, put both before
`%command%`). Wine's own Wayland driver then avoids the wait.

### A black launcher window

On some Linux machines (one report: NVIDIA, X11) the launcher's window stayed black. Since 0.2.0-dev.25 the launcher
notices when its page has not come up 15 seconds after the window opened, starts again without the GPU, and keeps doing
so at later starts; **Settings**, **Advanced**, **Draw the launcher without the GPU** turns it off again. To start that
way at once:

```
./Kiln*.AppImage --software-render
kiln-launcher --software-render
```

(the second for the .deb). Without the GPU the Play button has no fire. If the window is still black, start the launcher
from a terminal: its first line names its log (usually `~/.local/share/kiln/logs/launcher.log`). Send that file; its
`render:` lines say how the window was drawn.

Since 0.2.0-dev.29.18:

- **The launcher says when its window can't start**, instead of leaving it empty. When its page has not come up 15
  seconds after the window opened and it has nothing left to try by itself, a message from your system (not the
  launcher's page) says what it tried and where `launcher.log` is, and offers what you can still try: "Start without
  the GPU", "Start without WebKit's sandbox" (when WebKit runs it), "Open the log folder", "Quit". The cause of an empty
  window is often not known, so each button is a try.
- **WebKit's sandbox, your choice.** In a normal start WebKit doesn't use its sandbox for the launcher, so this changes
  nothing for most players. Where it would use it and it can't start (WebKit would then end the launcher at once), a
  message before the window offers "Turn the sandbox off and start" (where the launcher can), "Start anyway" or
  "Quit", and names the proper fix. The launcher never turns the sandbox off by itself. **Settings**, **Advanced**,
  **WebKit's sandbox** turns it off or back on for the next start; `--no-webkit-sandbox` or `--webkit-sandbox` do it for
  one start.
- **"Draw the launcher without the GPU" works at the start again.** Since 0.2.0-dev.29 the launcher didn't read that
  setting when it started, so one that had fallen back to drawing without the GPU drew with it again each time. If the
  setting is on for you (you turned it on, or the launcher did after a black window), the launcher now draws without the
  GPU at every start. Turn it off in **Settings**, **Advanced** to draw with the GPU again.

**The launcher draws with the GPU's compositing again** (0.2.0-dev.29.19). Up to 0.2.0-dev.29.18 the Linux launcher
always turned WebKit's DMA-BUF renderer off, against a start-up error seen on GNOME with NVIDIA cards ("Gdk Error 71").
That also turned WebKit's compositing off, so large windows lagged. It is on again by default, so the launcher stays
smooth in large windows, with a way back by itself:

- If a start with it ends early, the next start goes without it, says so in `launcher.log`, and remembers it.
- If the window stays empty, the launcher tries again without the DMA-BUF renderer first, then without the GPU.
- Turning **Settings**, **Advanced**, **Draw the launcher without the GPU** off tries the default again.
- `--no-dmabuf` or `KILN_LAUNCHER_DMABUF=off` starts once without it. `launcher.log` and the support report say what
  was chosen and why.

Not yet seen on a PC where the old start-up error happened. Behind an open page the launcher's fire now draws only the
header band, and where WebKit draws without compositing the flames hold still, so the launcher is lighter there too.

On Fedora Atomic and Bazzite, `/home` is a link to `/var/home`. Since dev.21 ShroudForge and SET placement and modpack
installs accept that. Links inside Kiln's managed folders are still refused.

**A game folder that is a link or junction** (a moved Steam library often is) works again since 0.2.0-dev.29.12. The
launcher had refused the profile with "symlinks are not allowed", and the Engines view showed ShroudForge with "invalid
game path". The game folder, Kiln's data folder and a Library entry may be links themselves; a link inside them
(`mods`, `kiln` and so on) is still refused.

## Kiln Doctor

**Doctor** (since 0.2.0-dev.33) checks your game for problems that stop mods loading: game data that no longer matches
Steam's copy, another mod loader in the way, missing or changed Kiln files, a chain-load list that names files that are
gone, mods your profile doesn't load, and mods that need a newer Kiln. Open **Tools**, then **Doctor** (in Classic Hearth,
the **Doctor** tab). **Fix** shows what will change and asks first. Most repairs can be undone from the page's
**Repairs** list. A quick check before **Play** warns you about these problems; **Play anyway** starts the game as it is.

## "No Kiln": Kiln is not loading

If Steam starts the game without Kiln, the launcher says **No Kiln** (in amber) instead of waiting on "Starting", and
the Play page shows a **Kiln is not loading** banner. That works for every start except **Just once**, **Vanilla**,
which shows **Vanilla**. On a Steam Deck, Home shows a **Kiln is not loading** button that opens Help. (New in
0.2.0-dev.16; checked in the launcher's tests, not yet on a real Steam Deck.)

1. Close the game.
2. Set the launch option above in Enshrouded's Properties in Steam (the banner has it to copy), then start again from
   the launcher.
3. Still **No Kiln**, or the option is already set? Report it on [GitHub](https://github.com/Kiln-Team/kiln) or
   [Nexus Mods](https://www.nexusmods.com/enshrouded/mods/301) with these files: `kiln/logs/proxy.log` from the game
   folder (if it's missing, Steam never loaded Kiln), `kiln/logs/kiln.log`, and `~/.local/share/kiln/logs/launcher.log`.
   Add your Proton version, and whether you were in Game Mode or Desktop Mode.

## Kiln's Discord in the launcher

New in 0.2.0-dev.29.18, all of it optional. A **Community** page (under **Tools**) and, on the Steam Deck, a **Community**
tab (between Editor and Help) bring the [Kiln Discord](https://discord.gg/7pjr8SMTfU) into the launcher.

- **Send to Kiln support** writes the support post for you from a [support report](/kiln/wiki/debugging#save-a-support-report).
  You write one line (on the Deck you pick what went wrong and when), the launcher shows exactly what will be posted and
  which files go, and the post appears in #support on the Kiln Discord. Your logs go to the Kiln team only, unless you
  choose to attach them to the post or not to send them. It is also on the Logs page, next to Play's problem banners
  (after the fix they already suggest) and on a notice when the game closed while Kiln wrote a crash report. When a
  report matches a known problem, its fix shows first, and you can still send.
- **What a report holds.** Kiln's logs and state files, your profile, the launcher's log and lists of the game folder, and
  since 0.2.0-dev.32.24 the end of the game's own log too, with names, paths and addresses replaced, so we can see why the
  game stopped without asking for another file. It is part of Kiln's own group in the list shown before you send, not one
  you can leave out. The report also says whether Kiln turned its overlay off after a start that crashed while the overlay
  was starting, and if the game stopped with the "No allocator set in BaseDynamicArray" error while mods that change game
  data were applied, it names those mods and suggests switching them off and on again one at a time. Since 0.2.0-dev.32.21,
  when the game's mods did not load and Kiln 0.2.0-dev.31.29 or newer is installed, the report says that Kiln did not start
  in that session instead of recommending an old-version fix, and it leaves that diagnosis out when the log is incomplete.
- **A blocked request.** When something stops the report before it reaches Kiln support, the launcher says "The request was
  blocked" instead of saying support can't be reached. Your draft is kept: try again later, or sign in with Discord and send
  it that way.
- **Your support posts and their replies** show on the page, with a number in the header for new replies. Each post has
  Open in Discord, It's fixed and Delete my post. A system notification for replies is a switch, off until you turn it
  on.
- **Signing in.** Posting under your Discord account needs a Discord sign-in through frostdev.io: your browser on the desktop, a QR code
  for your phone on the Deck. The launcher keeps only a Kiln key for it, never your Discord password or a Discord token.
  Since 0.2.0-dev.32.2 you can also send a report without a Discord sign-in, where the support service offers it: the
  public post names nobody, and the zip goes to the Kiln team only.
- **Rich Presence** shows "Playing Kiln, Enshrouded with Kiln, 12 mods on" and the time on your Discord profile while
  you play, through the Discord app on your PC. It is off until you turn it on and never shows server, world, character
  or mod names.
- **Testers.** Players with hardware the team lacks can volunteer. The launcher first shows the hardware it would share,
  and a test build's checklist shows on the page once the build has one.

Nothing is sent until you press a button on a screen that shows what goes. Opening the page loads only Kiln's news and
the list of known problems. **Settings**, **Updates & online**, **Show the Community page** hides the page, the tab and
every "Send to Kiln support", and the launcher then does nothing with Discord. What is sent and kept is on the page
("What is sent and kept") and at [frostdev.io/kiln/privacy](/kiln/privacy).

## Antivirus (Windows)

Kiln works by putting DLL files into the game folder. Kiln's `dinput8.dll` has the name of a Windows file, and Kiln
loads its other DLLs into the game and changes the game's code while it runs. Some malware works the same way. Kiln's
files are digitally signed, but they are new with every version, so some antivirus programs still flag them and remove
them or move them to quarantine. Kiln, or a part of it, then doesn't load.

Since 0.2.0-dev.29.18 the launcher says so:

- **A Kiln file is missing.** The **Runtime** page says which ("1 of Kiln's files is missing:
  kiln\plugins\kiln-greeneye.dll") and offers **Repair**, which installs the same Kiln version again and puts the
  missing files back. When the file is a DLL, it says an antivirus may have removed it. A file that is there but changed
  keeps the "Changed" banner, as before.
- **An install was blocked.** When Windows didn't let Kiln write one of its files during an install, update or Repair,
  the launcher showed only "Access is denied. (os error 5)", and the install was undone. The Runtime page, Play and the
  launcher's message now say "Windows did not let Kiln write kiln\plugins\kiln-greeneye.dll. An antivirus or another
  program may be blocking it.", with what to do. A file the game holds is not blamed on an antivirus: Kiln asks you to
  quit the game. The support report says it too, also after the launcher was closed.

What to do:

1. **Add an exclusion for the game folder** first, or the antivirus removes the file again. In Windows Security: Virus &
   threat protection, Manage settings, Exclusions, Add or remove exclusions, Add an exclusion, Folder, and pick the game
   folder (in Steam: right click Enshrouded, Manage, Browse local files). Other antivirus programs call it Exclusions,
   Exceptions or Allowed list. If it also removes files from your mods, add the launcher's data folder too.
2. **Get the file back**: restore it from the quarantine (Windows Security: Protection history, the Kiln file's entry,
   Actions, Restore), or close the game and choose **Repair** on the Runtime page.
3. If the antivirus also took the launcher, or its uninstaller, restore those too or install the launcher again.

You can also report the file to your antivirus's maker as a false positive. The receipt, `kiln\.install.json` in the
game folder, lists every file Kiln installed with its SHA-256 checksum. Not yet run on a Windows PC.

## When Windows blocks Kiln

- **"Windows blocked Kiln's dinput8.dll (Prefer System32)"** (since 0.2.0-dev.32.34). Windows loaded its own file
  instead of Kiln's, so the game starts without mods. Close Enshrouded, quit Steam completely (**Steam**, **Exit**),
  start Steam again from the Start menu and press **Play**. If it comes back, open Windows Security, **App & browser
  control**, **Exploit protection**, **Program settings**, and look at `enshrouded.exe`. If the banner says the launcher
  has this setting too, close the Kiln Launcher and open it again. This check has not been run in a live game yet.
- **"Run as administrator" or a compatibility mode** on Enshrouded, ShroudForge or the launcher can stop Kiln from
  loading, or keep ShroudForge's windows from opening (error 740). **Doctor** finds these settings (since
  0.2.0-dev.33.17). For your own account, **Fix** clears them after you say yes, and you can undo it.

## Mods from Nexus Mods

The official launcher ships with Nexus integration disabled, as every one since dev.20 did. There is no **Catalog**,
**Nexus Mods** account/settings page or Mod Manager Download (`nxm://`) handler in this build, on desktop or Deck.

It cleans up what dev.19 left behind:

- If dev.19 took over `nxm://` links, the launcher gives them back to the handler you had before (Vortex, for example).
  A stray link is forwarded to it, or you get a message on how to reset the handler. If a launcher already runs, that
  message shows in its window (since 0.2.0-dev.33.27).
- A personal Nexus API key stored by dev.19 is deleted when the launcher starts, without being shown.

1. Open [Nexus Mods](https://www.nexusmods.com/enshrouded/mods) in your browser and use **Manual Download** on the mod's file page.
2. Drop the downloaded archive (zip, 7z or rar) on the launcher, or choose it with **Add** on Play. Check its requirements
   and include the matching dependencies. A rar needs a tool already on your PC; without one, extract it and import the
   mod folder. A password-protected or split archive has to be extracted first too.
3. To update a mod, download the new archive and add it the same way. Check the result line before playing. A mod's
   menu on Play has **Use &lt;version&gt;** for the other versions you have.

[Kiln's Nexus page](https://www.nexusmods.com/enshrouded/mods/301) remains available for downloads and reports.
Downloading the launcher from Nexus and having Nexus integration inside the launcher are separate things.

Since 0.2.0-dev.29.19 a mod's **Updates** dialog in this build offers only GitHub as a source. A Nexus Mods source you
saved before stays saved, with a note that this build doesn't check it, and the daily update check no longer mentions a
Nexus Mods sign-in.

Nexus browser authorization (OAuth 2.0 + PKCE) is not available in this build. Registration approval, the public
client ID, scopes, redirect configuration and real-provider sign-in/refresh/sign-out/download proof remain pending. Personal API keys are not a fallback. The older key flow belongs to dev.19 and earlier, not this build.

**Mod authors:** publish an archive with `kiln.mod.json` at its root or in one folder, as `kiln pack` makes it. Keep its
version and the Nexus file version aligned, list Kiln and other requirements on the download page, and keep `dependencies`
in the manifest for Kiln's check. Players of this build download and import that archive by hand.

## Play without mods

**Just once** on the Play page, for the next start only:

| Button | Loads |
|---|---|
| Vanilla | nothing, as if Kiln weren't installed. It warns first |
| Without mods | Kiln, no mods, on the game's clean data (below) |

To play with another set of mods, load that profile: press its name in the profile buttons on **Play**, or use
**Settings**, **Mods & profiles**, **Profiles**. There is no "play a profile once".

Four starts load no mods, and each says so plainly before it starts: **Vanilla**, **Without mods**, a game version Kiln has
not verified when the build policy is verified-only, and **No** at the unverified-version question
([below](#a-game-version-kiln-has-not-verified)).

**Saving a modded world without its mods can permanently remove blocks, chests and their contents.** Make a backup
before you play. Since 0.2.0-dev.32.8 the launcher normally backs up your saves and Kiln's world records before these
starts. If the backup fails, it stops the launch. You can turn off **Back up saves before Play when mods change** under
**Settings**, **Game & Kiln**, **Games**.

When you start from Steam, Kiln can still try to copy saves before the first start of a new game version. If you
answer **No** in the game, Kiln can also copy worlds with mod content before they load. Check
[Starts and backups](/kiln/wiki/backups#your-game-launcher-backups) for the limits. If you are unsure, leave the
world closed until you can load its mods again.

**Without mods puts the game's clean data back first** (since 0.2.0-dev.32.24). Some mods (EML mods, ShroudForge's
startup mods) change the game's data files when you start with them, and a start without mods used to run on that changed
data, which could crash the game. Now **Without mods** puts the clean data back before the game starts, but only the data
Kiln or ShroudForge can prove they wrote at your last start with mods. If that can't be proved, nothing is touched, the
game starts anyway, and `kiln/logs/kiln.log` says the game data may still be modified; Steam's **Verify integrity of game
files** puts the original files back. Your mods' switches and settings stay as they are, and your next start with mods
changes the data again as usual. **Vanilla** runs no Kiln code at all and puts nothing back, so after a start with such
mods it runs on the changed data: start once with **Without mods**, or verify the files in Steam, first. On a game version
Kiln has not verified, a start without mods restores nothing.

Since 0.2.0-dev.29.4 **Vanilla** and **Without mods** refuse to start while a loader Kiln placed in the game folder is
still there (Ultimate ASI Loader, a `powrprof.dll` plugin loader): the game would load it anyway. Switch that mod off and
press Play once first.

The warning: a character carrying Kiln items can crash on a server that lets vanilla clients in, and may lose those items on other
servers. Use another character.

From Steam: `KILN_DISABLE=1 %command%`. Uninstalling on the Runtime page restores the files Kiln replaced, unchanged.
Then remove the launcher. On Linux, delete the AppImage (or remove the .deb package); to leave nothing of Kiln behind,
also delete `~/.local/share/kiln`, `~/.config/kiln`, `~/.local/state/kiln` and `~/.local/share/io.frostdev.kiln.launcher`.

## Your saves

Kiln never writes your saves. The **Saves** page backs them up (it copies them) and restores them, never while the game
runs; its list says which backups are the game's and which are Kiln's. The button that opens your saves folder says **Open
saves folder** since 0.2.0-dev.32.25, in every language (thanks HTR); it was an icon only. The **Editor** page changes a
save only when you use it.

**Worlds the game can load back** (since 0.2.0-dev.32.22). A world could stop loading with "game creation failed" after
Kiln's tools (Kiln Shaper, for one) edited far underground, very high up or past the edge of the map. Kiln no longer
saves edits in those places, and keeps its saved areas few enough for the game's own bases and world data. If some edits
can't be saved, `kiln.log` says how many were left out. A world that already won't load is not repaired by this update:
ask on the Kiln Discord and we'll help.

**To get a world's Kiln content back** after a start without mods: close the game and don't load that world again.
In the launcher, open **Saves**, **Backups**, pick the newest backup from before the damage and press
**Restore**. Your saves as they are now are backed up first, so a restore can be undone. A restore puts
back the save files and Kiln's world records. If Steam Cloud asks which copy to keep at the next start, pick the local
one. Then start with mods.

Since **0.2.0-dev.32.30**, the **Saves** page also supports **archived worlds and characters** (including
**Archive & free slot** after verifying checksums) and **per-profile isolated saves** (`Worlds & characters` under
**Settings > Mods & profiles > Profiles**): see [Starts and backups](/kiln/wiki/backups#archived-worlds-and-characters) and
[Profiles and mods](/kiln/wiki/profiles#profiles).

The editor's rules:

- Your changes stay when you leave the page. The editor asks before it drops them, for another character and for
  **Discard**. (Closing the desktop window with unsaved changes doesn't ask yet.)
- Since 0.2.0-dev.33.43 you should be able to edit characters who learned skills from mods. The **Skills** tab shows
  how many mod skills you have, and saving leaves them unchanged. Before, such a character didn't open at all. Taking
  off a piece of armour in the editor also no longer changes which arrows and weapons the character's slots point to.
- If the game wrote the save after the editor read it, the editor doesn't overwrite it: it offers **Read again**. When
  you changed nothing, it reads the save again by itself after you played.
- An item that stacks takes any amount up to 65,535, which is what the save holds, with a note when that is above the
  game's stack size (a mod can raise stack sizes).
- The level limit follows your data packs' level cap, including packs added since your last game start, instead of
  stopping at 50 (since 0.2.0-dev.32.21). Without a usable cap it stays 50.
- A save with items from a mod that is gone opens read-only.
- It opens characters the new game saved (since 0.2.0-dev.32.8). An item it does not know is described as "an item Kiln
  does not know yet" (a newer game, a DLC, or a mod that is not installed).

## Steam and the game

- **Play works when Steam is closed** (Linux AppImage, since dev.24). The launcher used to start Steam with settings
  meant only for the AppImage; every game start from that Steam then ended within seconds, with no window and nothing in
  Kiln's logs, until Steam was restarted.
- **A game without a window still counts as running.** If the game's window thread ends while the rest of the process
  goes on (it still hosts and saves the world), the launcher took the game for stopped before dev.24. Stop it in Steam
  before you start it again.
- **After you quit on Linux**, Steam can show the game as running for about a minute. Steam's own networking library
  crashes while the game shuts down, and the system then writes a crash dump of several gigabytes. No Kiln or mod code is
  on either side of that crash; whether it also happens without Kiln is not known yet.

## After a game update

Kiln knows a list of game versions it has measured. When Enshrouded updates, there is a gap until a Kiln release knows the
new version. Mods re-cook once after each game update.

### A game version Kiln has not verified

Since 0.2.0-dev.32.6 an unverified game version no longer turns your mods off. Before Kiln loads any mod, the game
asks:

> This game version is not verified by Kiln yet (build ...). Saves may not be safe and things may not work right.
> Continue with mods anyway?

- **Yes, continue with mods** in the game and **Continue** in the launcher are selected by default
  (since 0.2.0-dev.32.9). Anything Kiln cannot use on that build stays off.
- **Cancel** in the launcher starts nothing. **No** in the game starts it without mods
  (see [Play without mods](#play-without-mods)). Chained DLL mods
  (EML and EMF's loader, ShroudLink's client addon, native mods) stay off too.
- A start from the launcher asks once, in the launcher; pressing Continue there means the game does not ask again. A start
  from Steam's Play button asks in the game.
- **Dedicated servers never stop on it.** They warn in the console and in kiln.log and run with mods. If you host with Docker, the [Docker server](/kiln/wiki/docker-server#coordinated-auto-updates) can also hold new Steam updates until Kiln verifies the build.
- To opt out, set `"policy": "verified-only"` in the `client` or `server` section of `kiln/kiln.json`: Kiln then stays
  idle on an unverified version. `"any"` skips the question. The default is `"ask"`.

Kiln also leaves single features off on a game build where it has not measured them, and names each one in kiln.log with
the reason. After the update of 2026-12-01, terraforming tool checks and tool wear on a hosting client stay off on the
updated clients (builds 27054636, 27063612 and 27093864). Since 0.2.0-dev.33.18 tool wear should work again on the newer game
client 27410447. That is checked against the game's code, not yet in a running game.
