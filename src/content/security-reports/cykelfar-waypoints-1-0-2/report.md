**Date:** 2 December 2026\
**Checked by:** the Kiln team\
**File checked:** "Cykelfar.Waypoints 1.0.2", the main file of [Coordinates and Auto Markers (Kiln)](https://www.nexusmods.com/enshrouded/mods/459) by cykelfar on Nexus Mods (Enshrouded mod 459), uploaded 2 December 2026. Mod id `cykelfar.waypoints`, version 1.0.2.

| File | Size | SHA-256 |
|---|---|---|
| The download (zip) | 30,749 bytes | `84accd28b7e6e08814e412524b0376d139875029b1879ca30ca0bfa6e78923d1` |
| `CykelfarWaypoints.dll` inside it | 61,952 bytes | `2a918096f55decab8834cf39fafd89fc30060feb229005241f24883b49258f27` |

## The short answer

We found no malicious behavior in the code we checked. Its features match the packaged description: it shows your coordinates, turns coordinates into waypoints, and marks golden chests and lore. We did not run it. This is not a guarantee of safety.

- It does not connect to the internet.
- It does not start other programs.
- It does not touch your browser, Discord, Steam or crypto wallet files.
- It does not send anything to game servers or to other players.
- Its direct file access is to its own waypoint and settings file, plus temporary and backup copies. It also writes messages through Kiln's logger.
- Clipboard access is tied to its Paste button, Ctrl+V checks on its Waypoints tab, and normal text-field paste.

The most likely explanation for the reported Chrome block is an uncommon-download warning. This zip contains a Windows DLL. We have not seen the exact warning, so we cannot confirm why Chrome blocked it.

This result covers this exact file only; check its SHA-256 (how to do that is at the end of this page). Like other Kiln code mods, it runs with the same access to your PC as the game itself, so only install mods from the author's own Nexus page.

## Why Chrome warns

Some players report that Chrome blocks this download. We have not seen the exact message, but the most likely one is **"Suspicious download blocked"** with **"This file isn't commonly downloaded and it may be dangerous"**.

What Chrome's documentation tells us:

- Chrome can look inside zip files. Its [file-type list](https://chromium.googlesource.com/chromium/src/+/main/components/safe_browsing/content/resources/download_file_types/download_file_types.asciipb) includes ZIP inspection and treats `.dll` files as potentially dangerous on Windows. These types are eligible for a full Safe Browsing check. That does not prove which checks ran for a particular player.
- This file was uploaded on 2 December and is not code-signed. Neither fact tells us Google's verdict or its reputation score. Nexus download counts do not reveal that score either.
- [Google's help page](https://support.google.com/chrome/answer/6261569) lists "An uncommon or unfamiliar file" as one reason a download is marked **suspicious**. It also lists other reasons. That category is separate from **dangerous**, which includes malware and deceptive software.

An uncommon-download warning is not, by itself, a malware finding. It is not proof of safety either. We cannot tell whether a future upload will get a warning, or whether this warning will go away. We have no evidence that the mod's clipboard or key-check functions caused the warning.

If your Chrome instead says **"Dangerous download blocked"** or **"This file is dangerous"**, that is a different verdict. Please send us a screenshot with the exact wording.

Nexus Mods' API reports both uploaded versions as **VERIFIED** by its virus scan. That is a separate result, not a guarantee of safety.

## What we checked

We took the file apart and read it without ever running it.

| Check | Result |
|---|---|
| Zip contents | 4 files: the DLL, `kiln.mod.json`, `LICENSE` (MIT), `README.md`. No extra entries or appended data, no files outside the mod folder, no odd file attributes |
| Code signature | No code signature |
| Full decompilation | All 25 types and 264 method definitions checked, including 8 Windows imports; readable code, no obfuscation found |
| Network | None: no internet, sockets or web requests, and no Kiln network messages |
| Programs and shell | None: does not start programs or commands |
| Files | Direct file calls use `<Enshrouded>\kiln\data\cykelfar.waypoints\waypoints.json`, `.tmp` while saving, and `.bad` after a read failure. The JSON holds waypoints, rules and settings. Messages also go to Kiln's log |
| Registry | None |
| Hidden or loaded-later code | No managed resources, code-loading calls or unexplained data blobs found |
| Windows functions | 8 imports for the custom paste reader: clipboard access, Ctrl/V key state and a foreground-process check before Ctrl+V reads the clipboard |
| Text in the files | README links to Nexus and the wiki map; the DLL has a wiki-map hint. No network destinations used by the code or hidden instructions found |
| Matches the description | The code matches the packaged features and their supporting logic; not tested in game |

## What the mod does

In plain words: press **F6** to open a window with three tabs: Waypoints, Auto waypoints and Settings. You can paste a location copied from the Enshrouded wiki map, type X and Z, or save the spot where you stand. Each waypoint becomes a pin on the game's map, and a marker with its name and distance in the world. An arrow at the screen edge points to markers you can't see. Your coordinates can show on the HUD. In worlds you host, opening a golden chest or finding lore adds a waypoint by itself, following rules you can edit.

### Technical detail: the clipboard

The mod calls its custom Windows clipboard reader in two cases:

1. You click **Paste** in its window.
2. It detects **Ctrl+V** held while its window is open on the Waypoints tab and the game is the active window. This is a key-state check, not a check of which text field you meant to paste into.

In the second case, text enters the paste box only if it contains coordinates such as `x: …, y: …`. The Paste button accepts any text. Both paths read the full text before keeping at most 1,000 characters in that box. The Ctrl+V path also parses the full text before truncating it.

You can save a parsed waypoint by clicking **Add this waypoint** or pressing **Enter**. It saves the parsed name and coordinates, with display options, not the whole paste box. The name comes from a non-empty line before or after the coordinates. A failed map-pin update can write that name to Kiln's log. We found no code that logs the whole paste box or sends it over the network.

Kiln's normal text fields also support paste, including **Ctrl+V** and **Shift+Insert** into a focused field on other tabs. That path does not require valid coordinates, and pasted rules or settings can be saved like typed ones. The mod's custom key polling checks only Ctrl and V on the Waypoints tab. It is not a general key recorder.

### Technical detail: Kiln and the network

- The map pins use Kiln's call for a player's own markers. These stay on your PC, and nobody else sees them.
- Its chest and pickup handlers use events only for your own character. They ignore other players' actions and do not change or cancel those actions.
- It registers no network send or receive code. Kiln's normal connection traffic is separate. On a dedicated server, the mod still initializes, subscribes to events and logs. With no local player or UI, its waypoint features have nothing to act on. Loading it can create or update its data file.
- `"clients": "none"` means joining players never need it.

## What we found

No malicious behavior found. Three notes:

1. **Clipboard and key checks.** These are used for pasting, as described above. Kiln has no public clipboard-read function at the checked version. Its text fields already support paste. This mod adds a custom reader; we cannot say it caused the Chrome warning.
2. **Data folder.** The mod builds its data path from the game executable's folder, normally `kiln\data`. It does not use `Context.DataDirectory`, which respects a profile's data-folder choice. Profiles using the same game installation therefore share this mod's list and settings, even if their Kiln data folders are separate.
3. **Log lines.** Auto-waypoint messages include object names, positions, item names and user-editable rule names. A failed map-pin update can also log a waypoint name, including one parsed from pasted text. Do not assume every line contains only game-generated data.

## Limits of this check

- **This file only.** We checked the files with the SHA-256 values above. We can't vouch for other or future versions, or for copies from other sites.
- **Read, not run.** We read the code but did not run it. Static review can miss bugs and does not prove how it behaves on every game, Kiln or Windows version.
- **Kiln mods are not sandboxed.** Kiln loads this kind of mod as normal .NET code with the game's own access to your PC. Its Nexus installer checks archive paths and integrity, and compares file sizes and hashes where Nexus supplies them. A file without a Nexus manifest can still be installed. These are not checks of what the mod's code does, and this review is not a sandbox either.
- We have not seen the exact Chrome message players got.

## How to check a file yourself

1. Download mods only from the mod's own Nexus page ([Enshrouded mod 459](https://www.nexusmods.com/enshrouded/mods/459)), or through the Kiln launcher's Nexus integration.
2. Compare the SHA-256 of the zip with the value at the top of this page:
   - **Windows:** open PowerShell in your Downloads folder and run `Get-FileHash "<file name>.zip" -Algorithm SHA256`, or run `certutil -hashfile "<file name>.zip" SHA256`.
   - **Linux / Steam Deck:** `sha256sum "<file name>.zip"`.
3. If the value is the same, the zip matches the file we checked. Renaming a file does not change its hash. If it differs, this check does not cover it, even if the displayed version is the same.

*The Kiln team*
