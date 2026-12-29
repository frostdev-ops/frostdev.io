---
title: "Mods for other frameworks"
nav: "Other frameworks"
description: "Kiln runs mods made for EML, ShroudForge, EMF, SET, Greeneye, Creative Mode, Shroudtopia, Enshwick, shroudlink and Enshrouded ModLoader, unchanged, next to Kiln mods."
status: "partial"
updated: "2026-12-29"
---

Kiln loads mods made for other Enshrouded mod frameworks without rewriting them. It supplies the runtimes listed
below, with limits for each adapter. Server startup checks do not guarantee every mod or loader combination.

Introduced in dev.18 and expanded in dev.20, dev.21, dev.22 and dev.24. dev.22 is about mods that did not load: how the
launcher takes them in, lists them and hands them to another loader. dev.24 makes mods of other loaders really run: EML
mods next to ShroudForge mods, Flame mods from the game's `mods` folder, and nothing a mod wrote deleted.

## Every framework

| Framework | Its mods | What Kiln does | Status | What you do |
|---|---|---|---|---|
| **EML** (Enshrouded Mod Loader) 0.2.0 | data mods: stats, stacks, recipes, new items | runs EML's own code before the game starts. Installed by default | works | drop the mod in, or import it in the launcher. [EML and ShroudForge](/kiln/wiki/eml-shroudforge) |
| **ShroudForge** 1.8.5 (bundled) | Lua mods, with settings | ships ShroudForge's runtime and runs it. Installed by default. Your own ShroudForge (up to 1.8.4) can be used instead | works | drop the mod in, or import it. [EML and ShroudForge](/kiln/wiki/eml-shroudforge) |
| **EMF** 0.3.3 through 0.6.22 / API v49 | DLL and Lua mods, server tools, commands | gives EMF mods EMF's API on Kiln, without EMF's own loader. Installed by default | 103 full / 41 partial C slots | drop the mod in, or import it, then switch it on. [EMF mods](/kiln/wiki/emf-mods) |
| **SET** (Shrouded Engine Tweaks) 0.2.0 | Lua mods with windows and tweaks | runs SET's Lua API on Kiln, also on dedicated servers | server probe 39/0; API limits remain | drop the mod in, or import it. [More frameworks](/kiln/wiki/more-frameworks#set) |
| **Greeneye Loader** 1.2.2 | The Worst Map Mod, Find, Quick Deposit, Town Portals | gives them Greeneye's whole API. Works on Linux too | works | drop the mod in, or import it. [More frameworks](/kiln/wiki/more-frameworks#greeneye-loader) |
| **Flame** | Creative Mode | starts Creative Mode without its loader, from the game's `mods` folder | works | drop the mod in, or import it. [More frameworks](/kiln/wiki/more-frameworks#creative-mode-flame) |
| **Shroudtopia** 0.1.1 and 1.0 | minimaps, first-person view, older tweaks | gives them Shroudtopia's whole API | works. Shroudweave's mods: untried | drop the mod in, or import it. [More frameworks](/kiln/wiki/more-frameworks#shroudtopia) |
| **Enshwick** 1.0.0 | DLL, Luau and data-pack mods | runs Enshwick's own loader. Kiln ships it, so you don't need Enshwick | works | drop the mod in, or import it. [More frameworks](/kiln/wiki/more-frameworks#enshwick) |
| **shroudlink** 0.8.0 | server mods: chestsort, assistants, storage, meter, gemforge | runs shroudlink's own server part. Its client addon (the in-game MODS tab) imports as a mod of its own | works | put the mods on the server, or import them. [More frameworks](/kiln/wiki/more-frameworks#shroudlink) |
| **Ember** (server SDK) | private-chests | finds and lists the mods; doesn't run them | not yet: Ember hasn't published its loader | nothing to do yet. [More frameworks](/kiln/wiki/more-frameworks#ember) |
| **Enshrouded ModLoader** (AndyPimms) | CarryOn, Belt Lantern and the loader's other mods | runs them itself, without the loader's `dinput8.dll`, when a world of your own starts (since 0.2.0-dev.29.19). Game client only | works on game build 26430625 only, an older version of the game | add the mod's zip in the launcher and switch it on. [More frameworks](/kiln/wiki/more-frameworks#enshrouded-modloader) |
| Stand-alone `dinput8.dll` mods | one DLL each | loads them next to Kiln | works | install Kiln; it keeps them. [Below](#stand-alone-dinput8-mods) |
| Closed-source DLL mods (XHL-Core, Auto Loot Plus, trainers) | one or more DLLs | loads them next to Kiln, early or after Kiln | works | switch on **Load after Kiln and ShroudForge** if they clash. [Below](#closed-source-dll-mods) |
| Kiln DLL mods | DLLs with a `native.json` | loads them at the time you choose | works | add them in the launcher. [Below](#kiln-dll-mods) |

## Adding mods in the launcher

The launcher imports mods of every framework above. Drop a mod anywhere on the launcher window, or choose it with
**Add** above the list on **Play**. The launcher says which framework the mod is for and adds it to that list,
switched on, with its kind next to its name. Its menu (the three dots, or a right click) has its settings where the mod
has them, its versions, its folder and Remove. Something Kiln can't run is skipped with the reason. It is never added as
a plain DLL. Since dev.22 mods are taken the way they are shared:

- **Add-ons.** Since 0.2.0-dev.33.43 HD Map and Mini Map is known as a mod that takes add-ons: if you add an add-on for
  it first, the launcher should say which mod to install.
- **Archives.** `.zip`, `.7z` and `.rar`. The launcher reads 7z itself. A rar needs a tool that is already on your PC:
  `unrar`, 7-Zip, `bsdtar`, or the `tar` that comes with Windows. Without one, the launcher says to extract the archive
  first and drop the folder. A password-protected or split archive is refused the same way. A modpack must be a zip.
- **Packages shaped like the game folder.** Many authors zip a mod as it sits in the game folder: a `mods` folder, with a
  loader DLL such as `dbghelp.dll` next to it. The launcher imports every mod in that `mods` folder. The loader in the
  package is not installed, and that is one note in the result ("not needed, Kiln runs EML mods"), not an error. The
  same goes for a mod whose zip carries its own loader (Find with Greeneye Loader's `dbgcore.dll`, Creative Mode with
  Flame's): since 0.2.0-dev.27 the result says the loader is not needed. A tool
  that runs on its own next to Kiln (ReShade, a mod menu, and since 0.2.0-dev.29.18 OptiScaler) is left out whole, with
  what to do: copy its files into the Enshrouded folder yourself. Kiln recognises OptiScaler there, and its overlay
  steps aside for it ([Kiln's overlay next to other tools](/kiln/wiki/in-game#kilns-overlay-next-to-other-tools)).
- **Ids with capitals or spaces.** An EML mod called `HoardersHelper` used to be refused as "not a valid mod id". Now the
  mod's files stay as they are, and the Library lists it under an id made from its own: `hoardershelper`, with the
  mod's own id shown next to it. ShroudForge packages with upper-case ids import the same way. Kiln's own mod kinds,
  EMF mods and Enshwick mods still need a lower-case id.
- **A `dinput8.dll` mod keeps its files.** A DLL beside the `.ini`, data or picture files it reads (or `powrprof.dll` with a
  folder) is imported as one mod with all its files, and loaded from that folder, so it finds them next to its DLL. Two
  shapes that only work from the game folder are placed there since 0.2.0-dev.29.4: a plugin loader with a folder of
  plugin DLLs, and Ultimate ASI Loader with `.asi` mods ([below](#mods-that-run-from-the-game-folder)). Any other DLL mod
  that reads its files from the game folder is still not served.
  Since dev.24 an update of such a mod (dinput8.dll and the like) replaces the old version instead of becoming a second
  entry, and the same DLL is no longer loaded twice.
- **Mods for CharosDX's loader** (Sparkworks Enhanced, Cross-Base Storage, Craft From Stations; since
  0.2.0-dev.29.10). Their download carries the author's own `dinput8.dll`, which loads `mods/<mod>/native/*.dll`. Kiln
  leaves that loader out (it says it isn't needed) and adds each `mods/<mod>` folder as one native mod, loaded before
  Kiln hooks anything, in the game and on servers. Its `config.ini` and `debug.log` are in its folder in Kiln's Library.
  Added with an earlier Kiln? Remove the entry it made (named after the download) and drop the zip on the launcher again.
- **What an add left out** stays readable since 0.2.0-dev.29.10: the message stays until you close it, and **Last adds**
  above the list shows your last 10 adds with the files left out and why
  ([The list on Play](/kiln/wiki/profiles#the-list-on-play)).
- **Mods that ship a modified EML loader** (Put Away Your Weapon's holster hotkey) are marked **Only partly runs** since
  0.2.0-dev.29.16: Kiln runs their EML part, not the loader's own code
  ([details](/kiln/wiki/eml-shroudforge#eml-mods-with-a-modified-loader)).
- **EMF's whole download** (0.2.0-dev.29.18): its Lua mods are added as EMF mods, beside its DLL mods, and EMF's own
  files (its core and tools) are no longer added as DLL mods ([EMF mods](/kiln/wiki/emf-mods#install-a-mod)).
- **Kiln mods as one `.kiln` file** (since 0.2.0-dev.32.23). A `.kiln` is a ZIP with `kiln.mod.json` at its root. Drop it
  on the window or choose it with **Add**, like any other mod; it is kept as it is in the Library. A `.kiln`
  is a single Kiln mod, not a modpack (`.kilnpack`), and not a native plugin; a renamed ZIP is not converted
  ([Mods as one `.kiln` file](/kiln/wiki/install#mods-as-one-kiln-file)).
- **Logs are left out** (since 0.2.0-dev.32.24). Adding another loader's mod (EML, XHL, ShroudForge, SET, Greeneye, Flame,
  Shroudtopia, Enshwick, shroudlink, Ember or an Enshrouded ModLoader package) no longer copies its `*.log` files into the
  Library, so a folder that holds a log has a different fingerprint than in older Kiln. Entries already in the Library
  keep theirs, and a modpack keeps the logs it carries. Settings, DLLs and manifests still count.
- **DLL mods mistaken for ShroudForge** (fixed in 0.2.0-dev.32.24). Loot Rarity Leveler, Endless Chests and Quiver &
  Spellbook mention ShroudForge by name in their own DLLs, so Kiln took them for ShroudForge's loader: Add mods left Loot
  Rarity Leveler out. Kiln now only counts ShroudForge's real files.
- **One DLL in two forms** (0.2.0-dev.29.17). When a package carries a mod both as a Kiln native mod and as an `.asi`,
  the launcher places only the Kiln native mod and says so ([Kiln DLL mods](#kiln-dll-mods)).

More on the library: [Profiles and mods](/kiln/wiki/profiles#the-library). Mods you extracted into the game folder by hand
are in the same list, marked **Game folder** ([In the game folder](/kiln/wiki/profiles#in-the-game-folder)).

## Mods that run from the game folder

New in 0.2.0-dev.29.4. Some mods only work when their files sit in the game folder itself, and Kiln now puts them there
when you switch them on, so the game loads them itself. The list on Play says **Runs from the game folder** for them
(since 0.2.0-dev.29.7; before, it said "Will not run" although they ran).

- **Plugin loaders** such as "Autoloot and coop loot sharing" (a `powrprof.dll` with its `plugins` folder). Under Kiln
  it used to do nothing, because it was loaded from its Library folder and found no plugins there.
- **Ultimate ASI Loader and `.asi` mods** such as Smart Workshop (its `Scripts` folder). Add Ultimate ASI Loader's
  download (its `dinput8.dll`) and the `.asi` mod like any other mod. Kiln puts Ultimate ASI Loader next to the game as
  `xinput9_1_0.dll`, so Kiln's own `dinput8.dll` stays, and the plugins go where the loader looks. An `.asi` mod alone
  uses the Ultimate ASI Loader Kiln's installer already set up, if there is one. Don't copy Ultimate ASI Loader's
  `dinput8.dll` into the game folder yourself: that replaces Kiln.

If the game closes during startup, run a full **Doctor** scan. If Doctor names Ultimate ASI Loader,
temporarily move the listed file out of the game folder with the game closed. Try starting to the main menu
once. This also stops its `.asi` plugins, so a successful start still leaves both the loader and its plugins
as possible causes. Return the file to its original location after the check.

How Kiln treats your files:

- It writes a file only where there is none or where its own copy still is, never replaces a file it did not put there,
  and removes only its own unchanged files when you switch the mod off or remove it. Settings you changed stay.
- A code file already there that Kiln didn't place (Shrouded Engine Tweaks' `powrprof.dll`, your own copy) keeps the
  mod out, and Kiln says so.
- An interrupted change (the launcher crashed or was closed) is settled at the next activation. On a drive without hard
  links (some SD cards and network drives) Kiln refuses to place these mods and says why.
- **Vanilla** and **Without mods** refuse to start while such a loader is still in the game folder: switch the mod off and
  press Play once first.
- **Linux (Proton)** needs a DLL override for the file's name: the launcher's notes name it (`powrprof`), and its launch
  option asks for `xinput9_1_0` with Ultimate ASI Loader ([On Linux](/kiln/wiki/install#on-linux-proton)).
- Not covered yet: dedicated servers, and a DLL mod that reads only its settings from the game folder.

## Your other loader is installed too

Check the guide for your framework before combining loaders; use one startup owner for each framework.

- **Kiln steps aside.** When another framework's own loader runs in the game, Kiln's part for that framework does
  nothing, and that loader runs its mods. `kiln/logs/kiln.log` says `steps aside`. A native loader arriving after a mod
  has already started can still conflict; detection cannot undo arbitrary native hooks or threads.
  **EMF is the exception** (since 0.2.0-dev.32.23): Kiln never loads EMF's own loader and always runs EMF mods itself,
  because EMF's loader could stop Kiln features from working. See
  [When EMF itself is installed](/kiln/wiki/emf-mods#when-emf-itself-is-installed).
- **Kiln fills in.** When the other loader's files are there but it didn't start, for example on Linux or a Steam Deck
  where Proton doesn't load it, Kiln runs its mods instead. Since dev.22 Kiln checks that the file really is the loaded
  code. Before, under Proton without a DLL override, it could step aside for a loader file that never ran, and nothing
  ran the mods.
- **The launcher copies your profile's mods for that loader.** Another framework's own loader (EML's `dbghelp.dll`, for
  example) reads only its own folder (`mods/` for EML) and never Kiln's Library. A mod you added in the launcher did
  not run at all while that loader was installed. Since dev.22, while such a loader is installed, the launcher copies
  the profile's mods of that framework into the folder it reads, and takes its copies out again when the loader is gone.
  A mod never runs twice. A mod you put in that folder yourself is never touched, and when it is the same mod, yours
  runs. A copy a mod changed (settings written into its folder) is left as it is.
- **Press Play in the launcher after you install or remove such a loader.** The copies are made when a profile is loaded
  (**Settings**, **Mods & profiles**, **Profiles**) and when the launcher brings the profile up to date before a start. Install the loader later and
  start once from the launcher's **Play**, not Steam's; the same goes the other way: remove the loader, start from
  the launcher, and the copies go.
- **EML mods next to ShroudForge mods.** ShroudForge carries EML. While it runs, it patches the game's data and runs an
  EML mod only when its own switch for that mod is on. Kiln's copies had no such switch before dev.24: nobody applied
  them, and Kiln said they ran. Since dev.24 Kiln sets the switch, also on Linux when EML's own `dbghelp.dll` is still in
  the game folder. For a mod ShroudForge does not run, the launcher and the in-game menu say why (switched off, made for
  the other side, or a file ShroudForge refuses) and suggest a switch only where a switch helps.
  [EML and ShroudForge together](/kiln/wiki/eml-shroudforge#eml-and-shroudforge-together).
- **Where it can't help.** shroudlink's and Ember's own loaders can't read Kiln's layout. With one of them running, the
  profile's mods of that framework don't load, and kiln.log, the state file and the launcher's engine row say so.
- **One start without mods.** **Just once**, **Without mods** on Play can't stop such a loader: it runs what is in its
  folder, Kiln's copies included.
- **Kiln preserves loader files.** Kiln only takes the name `dinput8.dll`. Another tool's `dinput8.dll` is moved into Kiln's
  folder and loaded from there. Files under other names (EML's `dbghelp.dll`, Shroudtopia's `winmm.dll`, Enshwick's
  `powrprof.dll`) stay where they are. Uninstalling Kiln puts every file back as it was.
- **ShroudForge** asks first: the launcher takes over its `dinput8.dll` only after you agree. Its folder, settings and
  mods stay.

To let a framework's own loader run its mods instead of Kiln, keep that loader installed. To hand them back to Kiln,
remove that loader (or switch its line off in `kiln/chain.ini` if Kiln chained it), then press **Play** in the launcher.

## Where the mods go

Inside the game folder (or the server folder). These are the folders the frameworks use themselves, so a mod's own
install steps still work.

| Framework | Folder |
|---|---|
| EML | `mods/<mod>/` (also `kiln/eml/mods/<mod>/`) |
| ShroudForge | `mods/<mod>/`, or the folder set in ShroudForge's settings |
| EMF | `emf/mods/<mod>/` or `emf/mods/<name>.dll` |
| SET | `shrouded_engine_tweaks/mods/<mod>/` |
| Greeneye Loader | `greeneye/<mod>/` |
| Creative Mode (Flame) | `mods/creative/` (a mod added in the launcher: `mods/<id>/`) |
| Shroudtopia | `mods/<mod>.dll` or `mods/<mod>/` |
| Enshwick | `mods/<author.name>/` |
| shroudlink | `shroudlink_mods/<name>.dll` (server) |
| Ember | `ember/mods/<mod>/` (server) |
| Kiln DLL mods | `kiln/native/<folder>/` |

Several frameworks share `mods/`. Kiln tells their mods apart by their files, and each part only takes its own.

With the launcher you don't need these folders: add the mod and switch it on in the list on **Play**. Kiln loads the
list for each framework. A mod you put in a framework's folder by hand is read when that framework's **drop-in switch**
is on (the profile's **Folders and notes**). That is the one rule for every framework, and the list on Play shows each
hand-placed mod, marked **Game folder**, and whether it loads. [Drop-in folders](/kiln/wiki/profiles#drop-in-folders)
has the switches. Two loaders read their whole folder themselves once they run: ShroudForge, when the profile has an
enabled ShroudForge mod, and Enshwick, when it has an Enshwick mod. SET has no switch: its folder always loads.

## Servers and players

| Framework | Where it runs | Players need |
|---|---|---|
| EML | server and game | the same data mods as the server, or items can go missing |
| ShroudForge | server and game, as each mod says | the same mods, when a mod is for both sides |
| EMF | server and game. Mods marked `client` only in the game | client mods only for themselves |
| SET | a world you host, and dedicated servers | nothing for server mods. Windows and keys work only in the game |
| Greeneye Loader | the game. Since 0.2.0-dev.33.18 also dedicated servers, for a mod that says `both` or `server` | the mod, for themselves |
| Creative Mode | the game | the mod, for themselves |
| Shroudtopia | mostly the game; some mods on servers | the mod, for themselves |
| Enshwick | server and game | the same version of each mod that has a join check, or Enshwick refuses the join |
| shroudlink | dedicated server | nothing. shroudlink's optional client addon adds its MODS tab: drop it on the launcher |
| Ember | dedicated server | nothing |

A server needs Kiln's part for each framework it runs. The [server pack](/kiln/wiki/dedicated-servers#the-server-pack)
has them. The launcher's server **Mods** page copies other frameworks' mods into the folders their parts read.

**Modpacks** carry the other frameworks' mods that players need too, for example EML data mods. Kiln's join check
doesn't compare them yet: a Kiln player who lacks a server's EML mod isn't refused. Tell your players, or put those
mods in your [modpack](/kiln/wiki/modpacks).

## Honest limits

- **Copies are made by the launcher.** Install another framework's own loader and start from Steam, and its copies are
  not there until you start once from the launcher's **Play**.
- **One failing mod in ShroudForge's startup pass** no longer costs you the others since 0.2.0-dev.29.18: the
  ShroudForge that comes with Kiln runs the pass once more without it, and the launcher names it
  ([ShroudForge mods](/kiln/wiki/eml-shroudforge#when-one-startup-mod-fails)).
- **A loader that was already running.** Enshwick's own loader may see a mod copied while it was running only from the
  next start.
- **EMF.** Kiln supports EMF 0.6.22's API v49, including [canvases and Minimap](/kiln/wiki/emf-mods#canvases-and-minimap)
  on the client. Of 144 C functions, 103 follow the full contract and 41 have limits. Kiln refuses mods requesting
  a higher API version. Kiln bundles EMF's Lua host 1.43.0 (from
  EMF 0.6.23 since 0.2.0-dev.32.24); Lua mods do not need a separately installed EMF `lua` mod.
  [Mods built for EMF 0.6.3 to 0.6.22](/kiln/wiki/emf-mods#mods-built-for-emf-063-to-0622).
- **SET.** SET itself only runs in worlds you host. Kiln's dedicated-server probe passes 39/0; game options, `Admin.send`,
  ImGui Debug and SET's `settings.ini` editor remain unavailable. If another tool's `powrprof.dll` is loaded (Enshwick's
  own, Shared XP), Kiln's SET part stays off.
- **Ember** mods are found and listed, but don't run until Ember publishes its loader.
- **Greeneye Loader** doesn't start under Wine or Proton. Kiln runs its mods there instead.
- **Creative Mode** changes the same things as Kiln's own creative mode (building cost, flight, time of day). Use one or
  the other.
- **Shroudweave** mods use Shroudtopia's format as far as we know, but none has been tried.
- **One writer for game data.** EML and ShroudForge both change game files before the game starts. Only one does it
  per start: when ShroudForge runs, it applies your EML mods from its own mods folder. See
  [EML and ShroudForge](/kiln/wiki/eml-shroudforge#eml-and-shroudforge-together).
- **Two mods on the same thing.** Kiln doesn't stop two frameworks' mods that change the same game system (both change
  loot, both change building cost). Both apply.
- **Two mods on the same game function.** Since dev.21 Kiln, EMF mods, Shroudtopia mods and a hosted ShroudForge share
  one hook per game function, in a fixed order ([Hooks and patches](/kiln/wiki/hooks)). A closed-source DLL hooks on
  its own; see [below](#closed-source-dll-mods).
- Every native mod, of any framework, runs its own code in the game. Install mods only from sources you trust.

## Stand-alone dinput8 mods

Many small mods are a single `dinput8.dll` (stat sliders, sprint toggles, HUD tweaks, shroudlink's client addon). Only
one file can have that name. When you install Kiln, it moves the other `dinput8.dll` to `kiln/chain/` and loads it
from there, listed in `kiln/chain.ini`. Kiln also reads the `dinput8-chain.ini` that EMF and other chain loaders write,
with quoted DLL names and a comment after a name, as [the shared chain spec](/kiln/wiki/dinput8-chain) describes (since 0.2.0-dev.27; before, such a line
was dropped without a word).
A mod with its own name (`iphlpapi.dll`, `powrprof.dll`, `dxgi.dll`) is left alone and runs next to Kiln.

Once Kiln is installed, don't copy another `dinput8.dll` (a loader such as Ultimate ASI Loader, or a mod) into the game
folder: it replaces Kiln's. Drop it on the launcher instead, or list it under another name in `dinput8-chain.ini`
([the chain spec](/kiln/wiki/dinput8-chain)). Since 0.2.0-dev.29.2 the launcher's text says so too.

A `dinput8.dll` mod you drop on the launcher is kept with the files around it and added as a native mod, loaded from its
own folder ([Adding mods in the launcher](#adding-mods-in-the-launcher)).

## Kiln DLL mods

One or more DLLs, with a small `native.json` naming them and when they load:

| When | Use |
|---|---|
| `dllmain` | before any game code (listed by the launcher) |
| `early` | first thing when Kiln starts (default) |
| `boot` | after Kiln's own services |
| `world` | when the first world starts |

Add them in the launcher (they are listed on Play, and **Native and DLLs**, next to **Load order**, groups them by
load time), or drop them into `kiln/native/<folder>/`. One that crashes while loading is
marked failed with a crash report, and the game carries on. DLL mods never unload, so changes need a restart.

**One DLL for Kiln and for Ultimate ASI Loader** (0.2.0-dev.29.17). Kiln hands its API only to a DLL it loaded itself.
A mod that should also run without Kiln ships a `native.json`, so Kiln loads it, and keeps its ASI entry for a PC where
Kiln isn't installed; one of the two starts the mod. Kiln's docs on
[GitHub](https://github.com/Kiln-Team/kiln) have the pattern, with a C example. When a package carries both forms of one mod, the launcher places only the Kiln
native mod and says so.

The official launcher has no Nexus Catalog, account sign-in or Mod Manager Download handler.
[Download the archive in your browser and import it](/kiln/wiki/install#mods-from-nexus-mods), whatever framework it uses.

## Closed-source DLL mods

Mods that ship only as a DLL (XHL-Core, Auto Loot Plus, trainers, overlays) hook game functions when they load, before
Kiln has hooked anything. Kiln then hooks over them and usually works. Some clash: a feature of Kiln, ShroudForge or an
EMF mod stops working, or ShroudForge's own engine hooks refuse to start. New in 0.2.0-dev.21, three things help.

**Load it after Kiln.** On **Native and DLLs** (next to **Load order**, from the list on Play), each chain entry has a
**Load after Kiln and ShroudForge** switch. Switch it on and restart the game. Kiln then loads that DLL after its own services, plugins and ShroudForge:
Kiln hooks first and the DLL hooks over Kiln. kiln.log says it loaded late. Without the launcher, name the DLL in
`kiln/chain.ini` under `[late]`, and keep its line in its own list:

```ini
[chain]
chain\xhl-core-dinput8.dll
[late]
chain\xhl-core-dinput8.dll
```

A late DLL that fails to load is a warning in kiln.log, and the game goes on. An older proxy ignores `[late]` and loads
those DLLs early.

**Overlaps.** The same page shows last session's hook overlaps: functions where another DLL and Kiln, ShroudForge or an
EMF mod both hook. **Load late** next to an overlap switches that DLL to late in one click. kiln.log warns once per
overlap, names both sides and the fix. The list is in `kiln/state/hooks.json` under `overlaps`. Before the first start
with dev.21 the page says "No hook map yet".

**Compat rules.** The page lists the compat rules that apply to the loaded profile. A rule can `warn`, load a chain DLL
`late`, `disable` a chain DLL or a mod the profile lists, or (since 0.2.0-dev.29) say that one DLL loads `before`
another: Kiln loads the `target` late and keeps the `subject` early. Two more actions are for Shroudtopia mods: `defer`
(0.2.0-dev.29.4) keeps a named native mod back until Kiln's Shroudtopia host has started its mods, when a named
Shroudtopia mod is on (at most `max_wait_ms`; a native mod with an `init` is never deferred), and `original-code`
(0.2.0-dev.29.6) shows a Shroudtopia mod that checks the game's code before it hooks it the game's original code where
another mod's hook sits ([below](#auto-doors-item-skill-descriptions-and-shroudlink)). Kiln ships its own rules (`kiln/compat-rules.json`,
updated with every Kiln update); yours go in the profile's config folder as `compat-rules.json`, and a rule of yours with
the same `id` replaces Kiln's:

```json
{ "format": 1, "rules": [
  { "id": "xhl-and-shroudforge",
    "when": [ { "module": "xhl-*.dll" }, { "engine": "shroudforge" } ],
    "action": "late", "subject": { "module": "xhl-*.dll" },
    "message": "XHL hooks the same functions as ShroudForge. It loads after Kiln so both work." } ] }
```

The launcher applies `late` and `disable` of chain entries when it writes `chain.ini`, so press **Play** in the launcher
after you change a rule. Kiln itself logs `warn` rules and skips a disabled mod the profile lists. A rule it
can't apply is reported in kiln.log as not applied.

What loading late can't do:

- **EMF's own loader** is never loaded by Kiln since 0.2.0-dev.32.23: Kiln runs EMF mods itself
  ([When EMF itself is installed](/kiln/wiki/emf-mods#when-emf-itself-is-installed)).
- **A DLL another loader already started** (a chain loader that starts the DLLs in `dinput8-chain.ini` itself) is
  reported as `already-loaded`. Use a compat rule, or switch one side off.
- **A disabled native mod's** late DLL doesn't load. An early or boot native mod can't require a late one.
- **`disable` on a native mod** whose DLL already loaded at `dllmain` is reported as not applied. Start again from the
  launcher's **Play** to apply it.

**Mods that hook the game before Kiln** (Auto Doors, through its own `powrprof.dll`), also next to Greeneye Loader or
ShroudForge: in 0.2.0-dev.26 that could make Kiln miss the game's simulation step, and Kiln's mods did nothing. Since
0.2.0-dev.27 Kiln recognises such redirected calls, and has second signatures for the game's functions (by rifters,
GitHub pull request 27). Auto Doors itself checks the game's code and switches itself off when Kiln hooked the same
functions first; its log then says "function bytes do not match". Which of the two is first is not fixed.

**Mods that patch the game's code in place before Kiln** (Flame's Creative Mode 3.2.0, Greeneye's The Worst Map Mod):
up to 0.2.0-dev.27 such a patch switched off up to 22 of Kiln's features (moving items, chat, mod screens, player
rules), so Kiln mods that showed as loaded did nothing. Since 0.2.0-dev.28 Kiln reads the game's functions from the
exe file in that case, and kiln.log names the places another mod patched:

```
[kiln] sigdb: 4 places (4 bytes) of the live code are patched in place by another mod, not hooked: rva 0x31629d, 0x3168c9, 0xd33058, 0xd331ee. The scan reads the file's code, so they hide nothing from Kiln
```

**Two auto-loot mods:** the launcher and support report warn when Kiln Auto Loot runs with Auto Loot Plus (Full or
Lite) or XHL Auto Loot. Both act on the same loot; turn one off rather than running both.

**Auto Loot Plus next to Ultimate ASI Loader** (0.2.0-dev.29). Both change the game's import table when they load, so
their order matters. Kiln ships a `before` rule for the pair: Ultimate ASI Loader loads after Kiln and Auto Loot Plus
first, whatever their **Load after Kiln and ShroudForge** switches say, so Auto Loot Plus can hook the game first and its
F8 menu comes up. The page shows both switches held by Kiln's rule and says why. Kiln recognises Auto Loot Plus by the
folder its package brings (`mods/auto-loot-plus`): if you imported only its DLL, or renamed it, set Ultimate ASI Loader
to load late yourself. Its looting needs an Auto Loot Plus build made for the current game version; that part is the
mod's.

**Several chained `dinput8.dll` mods** (Spawn the World and Auto Loot Plus, for example): since 0.2.0-dev.29 Kiln's
in-game mod list no longer shows a "Message From Dear ImGui" popup under them, and each one can be picked on its own.

**Fewer hooks, less in the way** (0.2.0-dev.29). Kiln no longer hooks the game's building, crafting, terraforming,
spawning and entity functions at start. They go in only when one of your mods needs them, so a player whose mods use
none of that runs with no such hook of Kiln's in the game at all, which leaves those functions untouched for other
loaders. A C# mod notices nothing. Likewise Kiln's item lookup hook goes in only when you join a server or your mods add
items. kiln.log's "chained over" lines and the overlap warnings now name Kiln's hook and its owner.

**Where another mod changed the game's code** (0.2.0-dev.29.8). `kiln/state/hooks.json`, which every support report
includes, has a `codePatches` list: each place where the game's code in memory differs from the game file, which module
changed it, and for a redirected call what it called before. It helps find two mods that change the same spot.

### Auto Doors, Item Skill Descriptions and Shroudlink

Auto Doors 1.1.0 (through its own `powrprof.dll`) hooks the game early, and two other mods look at the same game
functions:

- **Shroudlink's K tab** (0.2.0-dev.29.3). The Shroudlink client addon looks for a function Auto Doors hooks, to draw its
  tab. Kiln now lets the addon finish looking before it starts early native mods such as Auto Doors (at most 10
  seconds, and only when the addon is installed).
- **Item Skill Descriptions** 0.3.0 checks the function it changes before it hooks it, and found Auto Doors' hook there,
  so item tooltips stayed vanilla. 0.2.0-dev.29.4 started Auto Doors later instead, which broke Auto Doors; 0.2.0-dev.29.5
  took that back. Since 0.2.0-dev.29.6 Auto Doors starts first again, and when Item Skill Descriptions checks the
  function, Kiln shows it the game's original code (Kiln's shipped `original-code` rule). It then hooks on top of Auto
  Doors and both run. kiln.log says "item-skill-text sees the game's original code …" when this applies.

All three run side by side.

### XHL mods

XHL's mods (Vein Mining, Area Harvest, Remote Chest and the rest) are plugins of XHL-Core, which you install as a
native mod or with its own installer. Kiln places them where XHL-Core reads them (the game's `mods` folder); XHL-Core
loads them, Kiln never runs them.

- **Switching one off stops it** (0.2.0-dev.29.2). A mod whose `native-plugin.ini` you had changed (its settings, or
  XHL-Core's own switch) used to keep its folder in the game's `mods` folder when switched off, and XHL-Core went on
  loading it. That file now counts as the mod's settings: the folder goes, the file waits in
  `kiln/state/placed-settings` and comes back when you switch the mod on again; the launcher says where settings came
  back from. A new version whose DLL has another name starts with its own `native-plugin.ini`, and Kiln says where yours
  waits.
- **A folder you put there yourself** stays when you switch the mod off (Kiln never removes a folder it didn't place),
  and XHL-Core still loads it: the launcher says so, and how to stop it.
- **A ShroudForge mod that is an XHL-Core plugin too** (Building Tools for ShroudForge) no longer runs through XHL-Core
  when it is off (0.2.0-dev.29.18). Before, Kiln switched it off for ShroudForge, but its folder stayed in the game's
  `mods` folder and XHL-Core still loaded its DLL; without its ShroudForge side the game could crash at every start.
  While such a mod is off, or not in the profile, Kiln renames its `native-plugin.ini` to `native-plugin.ini.kiln-off`,
  so XHL-Core skips the folder, and renames it back when you switch the mod on. Its settings in that file stay, also
  through an update of the mod. Kiln does this only in copies it placed itself, never in a folder you put there. Where
  the game has XHL-Core, a note says once what Kiln renamed.
- **A ShroudForge mod with a `native-plugin.ini`** (Unified Tweaks) is listed once, under ShroudForge, since
  0.2.0-dev.29.18: ShroudForge's own DLL loader loads it. Before, the Mods page listed it under XHL too, as "Not loaded".
  XHL-Core's own mods stay under XHL. Since 0.2.0-dev.29.19 such a mod that XHL-Core would not run is also a
  ShroudForge package in the Library, not an XHL-Core plugin.
- **The Kiln build and the XHL-Core plugin of one mod** (0.2.0-dev.29.19). With both switched on and XHL-Core in the
  game, the mod would run twice. Applying the profile now says so for each such pair and asks you to switch one of them
  off. It changes nothing by itself.
- **Kiln's in-game Mods page** (0.2.0-dev.29.8) says that XHL-Core loads such a plugin itself and where XHL-Core's own
  log is (`XHL-Native-Plugin-Host.log`). The yellow "Requires XHL-Core" line shows only when XHL-Core did not start.
  Since 0.2.0-dev.29.18 the support report includes that log, with your paths and names taken out: it shows which XHL
  plugins XHL-Core loaded, skipped or refused.
- **XHL-Core's line in the main menu.** Since 0.2.0-dev.29.19 Kiln's line reads "Kiln 0.2.0-dev.29.19 with XHL-Core - N
  Mods Loaded", and while XHL-Core reports a problem ("Game updated", "Mod conflict") its red line shows under Kiln's
  again and opens XHL-Core's diagnostics, as without Kiln ([Kiln in the game](/kiln/wiki/in-game#the-line-on-the-main-menu)).
  From 0.2.0-dev.29.11 to 29.18 Kiln's line took the place of XHL-Core's. Kiln setting **mainMenuFooter** (**Settings >
  Kiln** in the Kiln menu) turns Kiln's line off and leaves XHL-Core's as it is.

## Logs

Each framework part writes its own lines to `kiln/logs/kiln.log` (`[eml]`, `[emf:<mod>]`, `[greeneye]`, ...) and a
status file per framework in `kiln/state/`. The launcher's **Logs** page (**Engines**) shows one line per framework,
with each mod's state and the reason when it didn't load.
