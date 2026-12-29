---
title: "Kiln in the game"
nav: "In the game"
description: "Kiln's line on the main menu (also with XHL-Core), the Kiln menu and its sections, the look of Kiln's menus, Kiln's graphics tools and the upscalers behind the game's FSR 3, Kiln's overlay next to OptiScaler and when it turns itself off, chat history and the chat log, other mods' slash commands, and the keys of Kiln's menus."
status: "works"
updated: "2026-12-29"
---

What Kiln adds to the game itself, besides your mods: the line on the main menu, the Kiln menu, its look and graphics
tools, chat history and the creative menu. Languages are on [Kiln in your language](/kiln/wiki/languages).

## The line on the main menu

Since 0.2.0-dev.29.11 the main menu shows Kiln's mark and **Kiln &lt;version&gt; - N Mods Loaded** above the game's
build number, in the game's own footer style. N counts every mod that started, of any kind: Kiln mods, native mods and
the mods of every other loader Kiln runs. A mod that is off, waiting or failed doesn't count.

With XHL-Core installed, Kiln's line names it: **Kiln &lt;version&gt; with XHL-Core - N Mods Loaded**. While XHL-Core reports a problem, its red line ("XHL: Game updated · Click to view", "Mod conflict detected.
Click to view") shows under Kiln's, in XHL-Core's words and colour, and a click, the keyboard or a pad opens XHL-Core's
diagnostics, as without Kiln. XHL-Core's green "All mods loaded" is left out, since Kiln's line says that XHL-Core runs.
Where Kiln can't read XHL-Core's state, XHL-Core's line is always drawn, so a warning is never hidden. To hide Kiln's
line, switch **mainMenuFooter** off under **Settings > Kiln** in the Kiln menu: the game's footer then shows XHL-Core's
line as it always did.

**When mods did not start** (since 0.2.0-dev.32.9), the game shows one notice at the first main menu, and the launcher's
Play page lists each mod that did not start with a one-line reason ([Install Kiln](/kiln/wiki/install#install)).

**A game version Kiln has not verified** (since 0.2.0-dev.32.6) makes the game ask, before any mod loads, whether to
continue with mods anyway. The answer **Yes, continue with mods** is selected first (since 0.2.0-dev.32.9), so Enter
continues; **No** starts the game without mods. The details are in
[After a game update](/kiln/wiki/install#a-game-version-kiln-has-not-verified).

## The Kiln menu

Since 0.2.0-dev.32.2 Kiln's menu is a full-screen page in the game's own look: the game's font, framed panels, buttons
and menu sounds, with the world blurred behind it like behind the game's own menus. Your mods, their settings and keys,
the server you are on, and the places where mods change the same thing are all in one place.

**Opening and closing.** **Insert** opens and closes it (change the key on the **Keys** page). **Mods** in the game's main
menu and pause menu opens it too; with a controller, use the pause menu's entry. **Esc** or **B** goes back one step at a
time: a question first, then the open page, then the section list, and the menu closes last. A hint bar at the bottom
shows the keys or controller buttons you can press now, for the device you used last. Since 0.2.0-dev.33.7 the menu
comes back to your last page during the same game session, and the mouse side buttons go back and forward. On an ultrawide screen the page
stays in the middle and the world shows at the sides.

**The sections.** **Q** / **E** (keyboard) or **LB** / **RB** (controller) step through them, or click one.

| Section | What it shows |
|---|---|
| **Mods** | every mod you have, of every framework Kiln runs, with its icon (or its framework's emblem), name, author, version and state: **On**, **Off**, **Error** or **Needs restart**. Search by name, author or framework, filter by framework and state. A mod's page shows its description, what is wrong and what to do, and its own action as the gold button. Versions and updates stay with the launcher |
| **Settings** | one list: Kiln, Graphics, then each mod with settings. A mod marked **Modified** has a value that is not its default; **Needs restart** has a saved value that applies at the next launch |
| **Keys** | every key binding of Kiln and your mods, grouped by owner, with a **Keyboard** and a **Controller** column |
| **HUD** (in a world) | since 0.2.0-dev.33.7: move, hide or resize parts of the HUD ([Arrange the HUD](/kiln/wiki/kiln-menu#arrange-the-hud)) |
| **Server** | the world you are in: who hosts it, Kiln's connection with it, the players, the round trip, the mod sync, the server's warnings and mods, and the windows the server offers you |
| **Commands** (in a world) | the chat commands the server lets you use, with how each is typed. See below |
| **Conflicts** | where two or more mods change the same record of the game's data: the mods in the order they apply, and which value is in effect and why |
| **Mods' own sections** | a mod can add up to two sections of its own (a ledger, a map of its places). They sit under a **Mods** caption between Conflicts and Tools, each with the mod's icon. They work like Kiln's own |
| **Tools** (Developer) | for troubleshooting: the log, the hooks, the status pages (the overlay, Kiln's windows, the network's counters) and a test notice |

**EMF mods** (since 0.2.0-dev.32.24). Kiln runs EMF mods itself, so EMF's own console and Mods tab don't open. An EMF
mod's gold button on its page is **Enable mod** or **Disable mod** instead; the change applies at the next start. A mod
switched off in the launcher's profile can't be turned on here: its button is dimmed and says "Switched off in the
profile: turn it on in the Kiln launcher (Profiles)". For a mod that others need (EMF's Lua host, `lua`), a line names
the mods that stop with it, for example "Mods that need it stop when it is off: Kill Counter, Shroudsurge". If a mod's own
settings keep it off, the page says which file to check ([EMF mods](/kiln/wiki/emf-mods#install-a-mod)).

**Server windows** (since 0.2.0-dev.32.20, kiln#185). A window a server offers you under **Server** (Kilnwarden's setup,
for one) wraps every line at its width instead of running off the edge: text, checklist lines and their details, field
labels and hints, table cells and links. Since 0.2.0-dev.32.21 classic field labels and long button labels wrap too
instead of clipping, and checklist details stay aligned. You can resize the window by its right edge, bottom edge or
bottom right corner; it keeps the size you gave it, per window, between game starts, and always stays on the screen.

**Settings** work like this:

- **Changes apply as you make them.** There is no Apply button. **Undo** takes back your last change there. **Reset to
  defaults** asks first (the safe choice is focused) and can be undone too.
- A side panel explains the setting you point at: what it does, its value and default, its range or choices, who can
  change it and when it takes effect. **# Show raw ID** shows the setting's name in the mod's file.
- Each setting is one line, with the **Needs restart** badge next to its name. A **Needs restart** setting is saved at once;
  until the next launch the side panel shows the value in use.
- Sliders: drag them, use left and right, click **-** and **+** (since 0.2.0-dev.33.17), or turn the mouse wheel over one
  after resting the pointer on it. Click the number to type an exact value.
- On someone else's server, the server's own settings are read-only and show the server's values.

**Settings > Kiln** has the look of mods' windows, **Background opacity**, **Opacity**, **Size**, **Text size** (80, 100,
120 or 140 %), **Blur behind menus** (**On**, **Dim only** or **Off**), **Interface sounds**, **Reduced motion**,
**Controller glyphs** (Automatic, Xbox, PlayStation or Nintendo Switch; Automatic shows Xbox buttons for now, so pick yours
with another controller), **Language**, and **Match game UI scale** (on by default). **Settings > Graphics** has Kiln's
frame cap, the DLSS preset and render size, the upscaler, the readout ([below](#graphics)) and, since 0.2.0-dev.33.42,
**Light under the skin**.

**Keys.** Choose a cell and press the new key, mouse button or controller button. Hold LB, RB, LT or RT and press another
button for a combination. **Esc** or **B** cancels. You can reset one binding or all of an owner's, or unbind it. Actions that
share a key are marked **Shared binding**. The menu's own key is a keyboard key or a mouse button and cannot be unbound.

**Commands** (since 0.2.0-dev.32.4, written by bisdat). In a world, **Commands** follows Server. Search names, aliases,
descriptions and mod names, pick one mod's commands, and read how each command is typed and what each part means. **Copy**
copies a line as shown. **Use** keeps the words before the first part you fill in (`/zone create `) and closes the menu:
open the chat with an empty line within 30 seconds and it is typed there for you to finish. Kiln never sends a command, and a
line you had already started is kept. The server builds the list from your own permissions when you open the page, so you
only see what you may use. **Use** needs **Chat completion** switched on (Kiln's settings in the launcher) and a server whose
commands start with `/`. The **Commands** key on the Keys page opens the page; it has no key until you set one. A server
without the list (an older Kiln, or no Kiln) says so, and `/help` still works there.

**With a controller.** The d-pad or left stick moves between controls, **A** chooses, **B** goes back, the right stick
scrolls, **Y** (Triangle) searches, **X** (Square) opens a mod's settings or clears a search. A letter board opens for
typing. The hints show Xbox buttons until you pick your controller under **Settings > Kiln > Controller glyphs**.

**Notices.** The notices that Kiln and mods show stack at the left of the screen, clear of the quest list, the minimap and
the hotbar, each with an icon, its kind and its message. A server's notice shows at the top centre, under the compass. Mods'
HUD lines sit in small boxes clear of the game's own HUD. With **Reduced motion** they appear at once.

**Hide HUD** (since 0.2.0-dev.33.43). When you choose **Hide HUD** in the game's Esc menu, the panels, lines, minimaps
and markers of mods should disappear too, and so should Kiln's own Creative line and messages. Mods' keys keep working,
and windows you open yourself still show. A message that arrives while the HUD is hidden shows as soon as you open a
menu, if its time isn't over by then. A mod that draws its display in a way of its own may still show it. Not seen in a
real game yet.

If a hand-copied, older `kiln-ui.dll` is in your game folder, you get an older menu. Reinstall Kiln from the launcher to get
everything.

Modders: how a mod shows in this menu is in [In-game UI](/kiln/wiki/game-ui) and [Looks for mods' windows](/kiln/wiki/ui-looks).

## The look of Kiln's menus

Kiln's own windows (the Kiln menu, Keys, the creative menu, item details, notifications, the radial wheel) use the game's
colours and font, read from your game, instead of Kiln's red and black. Pick another look under **Settings > Kiln > Look**
in the Kiln menu, or in the launcher's **Settings**:

| Look | What it is |
|---|---|
| Game (default) | the game's colours and font |
| Translucent | the game's look with see-through window backgrounds (how see-through is up to you) |
| Kiln | Kiln's classic ember look |
| A mod's theme | themes your mods offer, named with their mod |

Two sliders apply to every look: the overlay's **opacity** (0.3 to 1) and its **size** (0.75 to 1.5). Changes show at
once, also when made in the launcher while the game runs. In `kiln/kiln.json`:

```jsonc
"ui": { "look": "game", "theme": "", "background": 0.55, "opacity": 1, "scale": 1 }
```

`look` is `game`, `translucent`, `kiln` or `theme` (then `theme` names it, `"<mod id>:<theme>"`). Mods' windows follow
your look too, unless a mod gives its windows a [theme of its own](/kiln/wiki/ui-looks).

If something looks wrong, send `kiln/logs/kiln.log`.

## Graphics

Since 0.2.0-dev.29.18: Kiln's own graphics tools, under **Settings > Graphics** in the Kiln menu (Insert) and in the launcher
under **Settings**, **Graphics**. They do what players used extra mods for. **Everything is off until you turn it on**,
and nothing changes for anyone who doesn't. Light under the skin, below, is the exception.

- **Light under the skin** (since 0.2.0-dev.33.42, on by default). Skin and ears of a mod that uses it get softer light;
  everything else stays exactly the game's own picture. A change applies at the next start. Not seen in a game yet.
- **Frame cap.** Paces the frames the game renders, from 20 to 500 a second: the finished frame shows at once, and the
  game starts its next one on time. The lowest limit wins, so the game's own frame limit or V-Sync at a lower rate
  decides over Kiln's cap. With V-Sync, set the cap a few frames below the display's rate (57 on a 60 Hz display, 141
  on 144 Hz). It applies at once.
- **DLSS settings**, for a game that upscales with DLSS (an NVIDIA RTX card, with DLSS chosen in the game's settings):
  the render preset (J, K, L or M, the ones the game's DLSS has) and the render size (DLSS's own, one scale for each DLSS
  mode, or one scale for every mode). DLAA stays as the game has it. They apply when the game next sets DLSS up: a world
  load, or a DLSS or resolution change in the game's settings. A DLSS setting turned on for the first time applies from
  the next game start. A DLSS override you set in the NVIDIA app wins over Kiln's preset.
- **Readout.** A few lines in the top right corner: the frames rendered and shown a second, the frame time, the
  upscaler, its mode, render and output size, and the DLSS preset. It applies at once.

### Behind the game's FSR 3

Choose **FSR 3** as the upscaler in the game's graphics settings, then choose what Kiln runs in its place: on the
**Settings > Graphics** page in the Kiln menu, in the launcher under **Settings**, **Graphics**, or in Deck mode's
**Settings**.

| Choice | What runs |
|---|---|
| The game's FSR 3 (the default) | the game's own FSR 3: nothing changes |
| AMD FSR | FSR 4 where your graphics card and driver run it (AMD's own choice: RX 9000, RX 7000, RX 6000 and recent AMD handhelds), else FSR 3.1. You can keep it on FSR 3.1 under **AMD FSR version** |
| Intel XeSS | Intel XeSS, on Intel, AMD and NVIDIA cards |

- Since 0.2.0-dev.29.19 a new choice applies at the next frame while a world runs with FSR 3. (Before, it waited for the
  game to set FSR up again, which the game doesn't do for every quality change.) A choice that needs a game restart (the
  game started with its own FSR 3, and you then chose AMD FSR or Intel XeSS) says so first: "Restart the game to use AMD
  FSR" leads the readout, sits right under the choice on the Graphics page, and leads the launcher's Graphics card and
  the Deck's row.
- The game's FSR quality and render scale still decide the render size. Upscaling only: no frame generation yet.
- Kiln shows what runs now and, when your choice doesn't run, why: files not downloaded, a missing graphics feature,
  another upscaler tool installed, and so on. Then the game's own FSR 3 runs. The launcher shows the same while the game
  runs, and what ran in your last game after it closes.
- With DLSS chosen in the game, the DLSS settings above apply instead. The game's XeSS entry is not where Kiln's XeSS
  runs.

**The files.** AMD's and Intel's files are not inside Kiln. The launcher downloads them when you ask: **Settings**,
**Graphics**, under the upscaler choice, or the files' rows in Deck mode's **Settings**. Choose AMD FSR or Intel XeSS
without its files and the launcher offers the download right there. Before a vendor's first download you see its
licence in full (AMD's files are under the MIT licence, Intel's under Intel's own) and agree to it; on the Deck the
right stick scrolls it. Then you see the progress, and **Remove** takes the files out again. Kiln checks every file
against the size and SHA-256 it pinned, and the game checks them again before it loads them. They go into the game's
`kiln/vendor` folder, never next to the game. The `"preview": ["upscalers"]` setting is no longer needed.

**AMD FSR on AMD cards** (0.2.0-dev.29.19). In 0.2.0-dev.29.18 the game's own FSR 3 ran on AMD cards instead of AMD
FSR, because Kiln didn't pass on one graphics feature AMD FSR needs. It does now, so AMD FSR runs on AMD cards too: FSR
4 where AMD's selection picks it, else FSR 3.1. A tester saw it run on an RX 9070 XT.

**FSR 4 in dark scenes.** On that card, FSR 4 drew dark scenes far too dark in this patch's test builds. 0.2.0-dev.29.19
tries a fix: AMD FSR now measures the picture's exposure itself, as AMD recommends, and FSR 4 gets the inputs that drew
right through OptiScaler. FSR 3.1 keeps the game's values. **This change is not yet confirmed on an RX 9000 card.** If
dark scenes still look too dark for you, choose **FSR 3.1** under **AMD FSR version**, on the Graphics page or in the
launcher under **Settings**, **Graphics**, and tell us on GitHub or Discord.

**For testers:** a text file `kiln/control/amd` in the game folder takes one setting per line, to compare each part of
that change: `exposure`, `preexposure`, `reactive`, `transparency`, `masks`, `dynres`, `planes`, `hdr` and
`colour`, each with its value (for example `exposure one`). Kiln reads it at each FSR set-up, and kiln.log's AMD FSR
set-up line names what FSR gets. Players don't need this file.

We are looking for testers with AMD, Intel and NVIDIA cards and the Steam Deck: the launcher's **Community** page
(under **Tools**) has "Help test Kiln" ([Kiln's Discord in the launcher](/kiln/wiki/install#kilns-discord-in-the-launcher)).

### Next to other tools

Kiln's frame cap and DLSS settings step aside on their own when OptiScaler or a DLSS frame generation mod (NVIDIA
Streamline, `EnshroudedVKFG.ini`) is installed. With DLSSTweaks or another DLSS loader, only the DLSS settings step
aside. The upscaler behind FSR 3 steps aside for OptiScaler, frame generation mods and other upscaler tools' files in
the game folder. The Graphics page says why. The frame cap and the upscaler need Kiln's overlay hooks: with the
overlay's drawing off from the start ([below](#kilns-overlay-next-to-other-tools)), they are off too.

By hand, in `kiln/kiln.json` (the game reads it again every 2 seconds):

```jsonc
"graphics": { "fpsCap": 141, "dlssPreset": "K", "readout": true, "upscaler": "amd", "amdUpscaler": "auto" }
```

`fpsCap` is 0 (off) or 20 to 500; `dlssPreset` is `default`, `J`, `K`, `L` or `M`; `dlssScale` is `game`, `perMode`
or `custom`; `upscaler` is `game`, `amd` or `xess`; `amdUpscaler` is `auto` or `fsr3`.

## Kiln's overlay next to other tools

New in 0.2.0-dev.29.18. Kiln's overlay draws its menus, mod windows and HUDs into the game's frames. Some tools do the
same, and two of them in one frame can clash.

- **OptiScaler.** Kiln recognises [OptiScaler](https://github.com/optiscaler/OptiScaler) (the upscaler and frame
  generation tool) in the game folder under any of its names. With OptiScaler's own in-game menu on (its default), or
  its frame generation set, Kiln's overlay steps aside on its own, as it does for NVIDIA Streamline. Kiln's key
  bindings, the Mods entry and mods' menu rows keep working, and the Mods entry says why ("OptiScaler's own overlay menu
  is on", or "OptiScaler's frame generation is on"). Before, both overlays hooked the same graphics calls and both menus
  opened with Insert, and Kiln's menu could stay missing. Under **Wine and Proton**, do not name OptiScaler
  `dbghelp.dll` (that blocks the .NET host with `0x8007013d`): use `dxgi.dll` with `WINEDLLOVERRIDES="dxgi=n,b"`, and if
  OptiScaler's menu stays enabled, change its `ShortcutKey` in `OptiScaler.ini` (or Kiln's menu key) so both do not use
  `Insert`.
- **To have Kiln's overlay with OptiScaler**, set `OverlayMenu=false` under `[Menu]` in `OptiScaler.ini`, and leave
  `FGInput` and `FGOutput` under `[FrameGen]` at `auto`. OptiScaler's own menu and frame generation are then off, and
  its upscaling keeps working (set it up in `OptiScaler.ini`). OptiScaler's nightly builds since October 2026 run frame
  generation with their menu off too, so turning the menu off alone is not enough. `KILN_UI_OVERLAY=1` still tries both
  at once. The launcher's Play page names OptiScaler and says what to expect. The launcher also has a switch, **Draw
  Kiln's overlay anyway**, under **Settings**, **Graphics**, next to the tool (since 0.2.0-dev.31.25). It cannot bring
  Kiln's overlay back next to OptiScaler's frame generation.
- **When the overlay can't draw, the game goes on.** A player's game closed right after the main menu showed, with
  OptiScaler's frame generation on and its menu off: Kiln's overlay work failed, and the game died. Most likely Kiln drew
  on the queue that frame generation presents from. Now Kiln draws only on the game's own queues, and only on one that
  can draw; on a frame generation queue it draws nothing and lets every frame through as the game made it. Any other
  failure of the overlay does the same: Kiln stops drawing for the rest of that session and hands the game's frames on
  untouched. kiln.log says it once, with the reason, the Mods entry shows it, and nothing of Kiln's keeps your keyboard
  or mouse. Key bindings and mods' menu rows keep working. The next start tries the overlay again.
- **A switch for the overlay.** In the launcher, **Settings**, **Advanced**, **Kiln's file**, **Kiln's overlay**: `off` turns Kiln's overlay
  drawing off, the same as `KILN_UI_OVERLAY=0`. Steam on Windows can't set that variable for the game, so this is the
  way there. It is `"ui": {"overlay": "off"}` in `kiln/kiln.json` and applies from the next game start. `auto`, the
  default, changes nothing. With the overlay off, key bindings, the Mods entry and mods' menu rows keep working; mod
  windows and HUDs don't show.
- **The crash guard watches a little longer.** Since 0.2.0-dev.29 a game that closes while Kiln's overlay starts makes
  the next start leave the overlay's drawing off. It now also counts a game that closes during the overlay's first
  frames (60 of them, or 20 seconds), and one that closes within 30 seconds after the overlay turned itself off. A normal
  quit doesn't count on Linux and the Steam Deck. On Windows Kiln doesn't see a normal quit yet, so a quit in those
  moments (about a second at 60 frames a second, or those 30 seconds) costs one start without the overlay; the start
  after tries it again.
- **If graphics memory runs out** (since 0.2.0-dev.32.21), Kiln turns its overlay off for that game session instead of
  carrying on and risking a game crash. Where the graphics driver reports its free memory, Kiln checks it before each big
  allocation of its own and turns the overlay off first when there isn't enough; `kiln.log` says how much was needed and
  free. Since **0.2.0-dev.32.29**, the startup check allows `free budget + max(256 MiB, heap size / 8)` so 4 GB graphics
  cards (such as GTX 1650) stay enabled by default. You can also toggle **"Graphics memory check for Kiln's menus"** in
  **Settings > Kiln** (`"ui": {"overlayMemoryCheck": false}` in `kiln/kiln.json`, or `KILN_UI_MEMORY_CHECK=0/1`); note
  that disabling the check can still stutter or crash if the card genuinely runs out of VRAM, and if you manually set
  `"ui": {"overlay": "off"}` or `"overlayMemoryCheck"` in `kiln/kiln.json`, change or remove it by hand if Kiln's menu
  cannot open (an automatic out-of-memory fallback only turns the overlay off for that session). Since
  **0.2.0-dev.32.30**, textures upload on an async 16-slot ring, and swapchain presents and resizes handle
  `VK_SUBOPTIMAL_KHR` cleanly. The game keeps running, and the next start tries the overlay again.
- **Changing V-sync** or other graphics settings with mods on no longer freezes the picture (0.2.0-dev.32.21).
- **HDR displays** (0.2.0-dev.32.21). Kiln's menus, HUD, windows and world labels now use a comfortable brightness on HDR
  screens; SDR looks the same as before. The see-through edges of Kiln's menu still blend slightly darker on HDR.
- **A few PCs crash at the first start with the overlay.** The game closes right after it sets up graphics, and the next
  start works, because Kiln turned its overlay off. We're still looking into it. Turning Kiln's overlay off in the
  launcher (**Settings**, **Advanced**, **Kiln's file**, **Kiln's overlay**) avoids it. A support report says whether Kiln turned its overlay off.
- **The crash guard starts fresh after an update** (0.2.0-dev.29.19). A lock an older Kiln left after two failed
  overlay starts kept the overlay's drawing off after an update, also when the update fixed the cause. The guard now
  notes the Kiln version that wrote it, and a record of another version starts fresh; kiln.log says so.

**OptiScaler can stay in the game folder with ShroudForge** (since 0.2.0-dev.32.24). While Kiln starts ShroudForge it no
longer loads files from your game folder, such as OptiScaler's `version.dll`, so they don't start early through
ShroudForge.

Not yet checked on a PC with OptiScaler. If Kiln's menu is missing or the game closes, send a
[support report](/kiln/wiki/debugging#save-a-support-report): it includes `OptiScaler.ini`.

## Chat history

New in 0.2.0-dev.29.16, by bisdat (GitHub #44). In the game's chat (the HUD's, opened with Enter, and the Social
page's), **Up** brings back what you sent before and **Down** goes forward again; past the newest line you get back
the text you hadn't sent yet.

**Off by default.** Switch it on in the launcher (**Settings**, **Game & Kiln**, **Kiln in the game**, **Chat history**), or
with `"ui": {"chatHistory": true}` in `kiln/kiln.json`, then restart the game.

| | Kept |
|---|---|
| While the game runs | the last 200 lines you sent, commands and chat |
| After a restart | only lines starting with `/`, the last 200, in `kiln/data/kiln.ui/chat-history.json` in the game folder |
| Never | other players' lines, very long lines, and any line with a word that looks like a password, key or token (`password`, `pass`, `token`, `key`, `secret`, `login`, `auth`...) |

Delete the file to forget your commands, or press **Clear Up/Down history** in the chat log panel ([below](#the-chat-log)).
It belongs to the game folder, not to a Steam account. Up and Down with Ctrl, Shift or Alt stay the game's, and so do the
arrows while an input method (Chinese, Japanese, Korean) is composing. Kiln never reads or logs the text. Tested in the
game by bisdat.

**Commands with passwords are not kept** (since 0.2.0-dev.32.24). Lines of `/login`, `/password`, `/register` and `/auth`,
and of any command a server's mod marks as taking a secret, are never kept in your Up and Down history or in the chat
log, not even until you quit. Kiln learns a server's marked commands when you join a Kiln server. On a server without
Kiln, only the four built-in commands count. (A mod author marks a command with `Sensitive`; that is in the
[API reference](/kiln/api/).)

**Search with Ctrl+R** (0.2.0-dev.30.3, by bisdat, GitHub #44; he tested it in game on Proton, HUD and Social chat). With chat history on, press **Ctrl+R** while typing in
the chat to search the lines Up and Down would bring back.

- Type to filter (case doesn't matter for plain letters). Each line shows once, at its latest place. Your unsent text is
  kept apart and comes back if you cancel.
- **Ctrl+R** again or **Down** goes to the next older match, **Ctrl+Shift+R** or **Up** to a newer one. A click on a row
  picks it.
- **Enter** or **Tab** puts the line into the chat field **without sending it**; press Enter again to send. **Esc**
  cancels.
- Characters typed with AltGr (`@`, `€`, `{` on many keyboards) go into the search. Alt+Tab, leaving the chat or
  starting an input method closes it.
- While the search is open it has the keyboard: mods' key bindings and Kiln's menu key get no presses.
- Nothing new is saved, and the search text is never logged.

## The chat log

New in 0.2.0-dev.32.24 (GitHub #44). With the cursor in the chat field (the HUD's or the Social page's), press
**PageUp** to see the chat lines of this game session in a panel above the chat field, newest at the bottom. It works on
any server and in offline worlds, and changes nothing for the server or other players. It needs **Chat log** and **Chat
completion** on (both are on by default; in the launcher, **Settings**, **Game & Kiln**, **Kiln in the game**).

- **Up** and **Down** choose a line, **PageUp** and **PageDown** move a page, the mouse wheel scrolls.
- **Type** to search. The newest match is chosen first, and what you had typed in the chat stays as it was.
- **Tab** and **Shift+Tab** (or a click on a chip) switch the filter: **All**, **Players**, **Server and mods** (server
  notices, joins and leaves, Kiln's and mods' lines) and **Mine** (your own lines).
- **Enter** puts the chosen line in the chat field, without the speaker's name, and closes the panel. It is not sent:
  press Enter again, or edit it first. **Ctrl+C** copies the line as shown.
- **Esc** clears your search; with no search it closes the panel; another Esc closes the chat as usual.
- **Clear** (top right) empties the chat log. **Clear Up/Down history** beside it (shown while chat history is on) forgets
  every line Up, Down and Ctrl+R bring back, and empties `chat-history.json`. It asks first: **Forget them** or **Keep**.
- Lines from mods keep their colours, and their clickable words still work while you are on the same server.
- A line that says "Another server or world" marks where you changed server or world.

The panel's key is **Chat log (in the chat field)** on the **Keys** page, under Kiln. You can give it another keyboard key
or a controller button combination (for example LB + X), but not a mouse button. With a controller bound to it, the d-pad
chooses, LB and RB move a page, A puts the line in the chat, X switches the filter and B goes back; searching needs a
keyboard. Kiln keeps the last 2000 lines the game received (200 to 10000: `"chatLogLines"` under `"ui"` in
`kiln/kiln.json`), in memory only. Nothing is saved to a file or written to `kiln.log`, and it is gone when you quit.

**A usage hint under Tab completion** (since 0.2.0-dev.32.24). When you press Tab in the chat on a Kiln server, the chosen
command now shows how to type it (for example `/zone create <name> [size]`) and what it does, under the list of matches. It
uses the same command list as the Kiln menu's **Commands** page; a server without that list shows no hint.

## Other mods' slash commands

Since 0.2.0-dev.29.17 a chat line starting with `/` that names no Kiln command passes through untouched to the game and
other mods, instead of Kiln answering "Unknown command". A server that wants Kiln's reply back sets
`"unknownCommands": "reply"` in `kiln/config/chat.json`.

## Keys in Kiln's menu

The **Keys** section lists every key binding of Kiln and your mods: click one, then press the new key, a mouse side or
middle button, or turn the wheel. Since 0.2.0-dev.29.9 each action also has **Unbind**, to leave it without a key
(except Kiln's own menu key, which would lock the menu away). Since 0.2.0-dev.29.3 one key press counts once, also when
the game loses the keyboard focus for a moment; if one press still acts twice, kiln.log has a line
"ui: key ... went down again ... ms after its last press": please send it.

Since 0.2.0-dev.29.12 a Kiln window that opens only takes clicks made while it is open, so a click from play (or every
click of a hitch) no longer presses a button in a new window, and the cursor no longer jumps after a hitch.

## The creative menu for the host

Since 0.2.0-dev.29.7 the pause menu's **Creative** entry and F7 are there for the host from the start in a world your own
game hosts (offline or co-op). See [Player rules and creative mode](/kiln/wiki/player-rules).

Since 0.2.0-dev.32.9 the creative menu is drawn with the same pieces as Kiln's own pages. It fits at any screen and Kiln
size, and works with a controller. **Items** shows the game's item names, puts character looks ("Beard: Full") in their own
category, and uses visual pickers for level, rarity, upgrades, gem slot and count. **Powers** and **World** are rebuilt the
same way.
