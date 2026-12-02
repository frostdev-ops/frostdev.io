**Date:** 2 December 2026\
**Checked by:** the Kiln team\
**File checked:** "Enshrouded Game Editor 1.0.1 beta", the main file of [Enshrouded Game Editor](https://www.nexusmods.com/enshrouded/mods/468) by SergeiRomanovi4 on Nexus Mods (Enshrouded mod 468), uploaded 2 December 2026. GitHub lists this zip with the same hash on the author's [GitHub releases page](https://github.com/tremtyachiysr-boop/enshrouded-game-editor/releases). This is not a Kiln mod. It is a separate Windows program.

| File | Size | SHA-256 |
|---|---|---|
| The download (zip) | 50,938,454 bytes | `c08fa8bc35f3148da641ced86d92a5496f7179bcb6a4eb5758e7ab74dd51773d` |
| `Enshrouded Game Editor.exe` inside it | 58,046,976 bytes | `60ad64baf920c77d3d5682d5187d6e684feda587ecbb75d9383830604b1a19d1` |

## The short answer

We found no malicious behavior in this program. We did not run it. This is not a guarantee.

- We found no internet requests in the app's own code. Donate opens the author's Ko-fi page in your browser. WebView2 is outside this check.
- We found no installer or code that starts it with Windows.
- We found no code that accesses your browser, Discord, Steam login or crypto wallet files.
- We found no game code injection or global key logging.
- It reads and writes your Enshrouded save files. It makes a checked backup before changing an existing save file.
- Its trainer and teleport read and write the running game's memory. That is the feature it advertises.

We compared the download with a rebuild from the author's public source code. The embedded web files and Windows resources match exactly. Native code samples match closely. This is not a byte-for-byte match of the whole exe.

Nexus Mods has quarantined the file and does not say why. We could not independently recheck the VirusTotal results. One possible explanation is a manual-review hold for an executable or a memory-editing tool. That is a guess, not a confirmed reason. We cannot rule out other scan results or checks.

This result covers these exact files only. Check the SHA-256 before you run it (how to do that is at the end of this page).

## Why Nexus may have quarantined it

- Nexus's API lists both uploaded versions, 1.0.0 and 1.0.1, as **quarantined**, with 0 downloads. It gives no reason.
- [Nexus's help page](https://help.nexusmods.com/article/117-why-has-my-mod-been-quarantined) says a file is quarantined when any upload check fails, until a moderator reviews it. It says some file types are often used to spread malware and are marked for review.
- Nexus links to a [VirusTotal report for the zip](https://www.virustotal.com/gui/file/c08fa8bc35f3148da641ced86d92a5496f7179bcb6a4eb5758e7ab74dd51773d). There is also an [exe report](https://www.virustotal.com/gui/file/60ad64baf920c77d3d5682d5187d6e684feda587ecbb75d9383830604b1a19d1). We could not read their scan results during the recheck. We do not rely on earlier detection counts or sandbox verdicts here.

A quarantine is not, by itself, a malware finding. It is not proof that a file is harmless either.

## What we checked

We took the file apart and read it without ever running it. We also rebuilt it from the author's public source in an isolated container.

| Check | Result |
|---|---|
| Zip contents | 5 files: the exe, `README.md`, `teleport.md`, `LICENSE.txt`, `THIRD-PARTY.md`. No extra entries, nested archives or appended data |
| Code signature | None |
| Does the exe match the source? | Rebuilt from the author's GitHub source (tag `v1.0.1-beta`). All 4,449 embedded web files, all 9 Windows resources and 379 of 380 imported Windows functions are identical. Native code samples are consistent with different build tools. Not every difference was reviewed |
| Network | No network library imports or app internet requests found. The page's connection policy allows only the app itself and local IPC. WebView2 is outside this check |
| Programs it starts | App commands launch Windows Explorer to open a save folder or the fixed Ko-fi URL. The latter opens your browser |
| Files | Your Enshrouded saves (read, and written only when you save), its backups in `Documents\Enshrouded-Backups\enshrouded-editor`, and its own folder `%LOCALAPPDATA%\local.enshrouded.editor`. No writes to game installation files found. User-selected save paths are also allowed |
| Registry | Read-only registry imports for theme and WebView2 settings. No registry-write imports or app registry-write code found |
| Starting with Windows | No services, scheduled tasks, Run keys or startup shortcuts found |
| Admin rights | Not requested |
| Hidden or loaded-later code | None found. No packer, no encrypted data, no second program inside |
| Game memory | Reads and writes `enshrouded.exe` for the trainer and teleport. Writes check for private, non-executable read-write regions. No game code injection or patching found |
| Keyboard and clipboard | No global key logging or app clipboard-reading code found. WebView2 handles normal text-field copy and paste |
| Text in the files | Matches the program. No hidden instructions found |

## What the program does

In plain words: it is a save editor, a world map and a trainer advertised for single-player Enshrouded.

- **Save Editor:** change your character, skills, inventory, recipes and chests while the game is closed.
- **Map:** see points of interest and your progress. While the game runs, it shows where you are.
- **Trainer:** hold health, mana, stamina and other values, change some stats, and teleport from the map.

It is one exe with no installer. It needs Microsoft Edge WebView2.

### Technical detail: the trainer

- It opens the game, and only a process named `enshrouded.exe`, with read access. It opens a second handle with write access only after its checks pass.
- It writes only into the game's data memory, never into its code, a few bytes at a time.
- Before opening the write handle, it requires a built-in or adapted game profile, a successful code check, a save backup and your own player in a local server world. This normally prevents writing when you join someone else's world.
- Before the first write in a session, it copies the top-level files in the Enshrouded save folders it discovers to `Documents\Enshrouded-Backups\enshrouded-editor\trainer` and checks each copy.
- Some stat changes are tracked for best-effort restoration when you turn them off or close the program. This does not undo every memory edit.

After a game update, the trainer tries to adapt to the new version by itself. If that works, its write features stay on and it shows a warning to check the values. If it does not work, all trainer features are off. The README only says some functions may be unavailable after a patch. Be careful with the trainer right after a game update, and keep your own copy of your saves.

The README says the trainer is for single-player only. Its write guard requires your own player in a local server world, so joining someone else's world normally prevents writing. It does not separately reject hosting other players. We did not test multiplayer behavior.

## Licensing and credits

We also compared the source with Kiln, EML (kfc-parser), ShroudForge, EMF, XHL and Nicolas Ferreira's Enshrouded tools.

- The comparisons found no substantial code matches beyond short helpers. Their origin could not be established.
- One small data file is byte-for-byte the same as a file in Nicolas Ferreira's MIT-licensed Enshrouded Save Editor. It holds 7 backpack slot numbers from the game. The editor does not credit that project. Identical game facts do not, by themselves, establish where the file came from or a licence breach.
- A few of its game memory patterns match patterns in Kiln. They are bytes of the game's own code. Tools targeting the same function can independently use the same patterns. This does not establish copying.
- The release does not include the licence notices of the open-source libraries it is built from. Its licence file points to a `THIRD-PARTY-NOTICES.txt` that does not exist. The release should include the notices required by the dependencies' licences.
- The exe contains Keen Games material: game icons, interface textures, the world map and the game's text in English and Russian. The author credits Keen Games as the owner. We do not know whether Keen has given permission. The Harmonique game font is not included; the program reads it from your installed game.

## What we found

No malicious behavior found. Three notes:

1. **Memory editing.** The trainer edits the running game's memory. Any memory editing can break a game session or a save. The program makes backups, but keep your own copy too.
2. **No code signature.** Windows SmartScreen may warn before it runs. There is no code signature tying this file to a publisher. A matching hash identifies the reviewed bytes. It does not authenticate the publisher.
3. **Licence notices.** Dependency licence notices are missing. The matching data file's origin is unresolved, as described above.

## Limits of this check

- **This file only.** We checked the files with the SHA-256 values above. We can't vouch for other or future versions, for version 1.0.0, or for copies from other sites.
- **Read, not run.** We read the code and the exe but did not run either. Static review can miss bugs and does not prove how the program behaves on every PC or game version.
- **Rebuild not byte-identical.** Our compiler and linker differ from the author's. About 2% of the compiled code, by size, could not be paired by size in the analyst's comparison. Matching size does not prove matching code. Native samples were consistent with different build tools, but not every difference was reviewed.
- **WebView2.** The program's window runs in Microsoft's WebView2 component. We did not review that component.
- **Unknowns.** We do not know why Nexus quarantined the files. We could not independently recheck the VirusTotal engine counts or verdicts.
- **Licensing.** Our licensing notes are not legal advice.

## How to check a file yourself

1. Download it only from the mod's own pages: [Enshrouded mod 468](https://www.nexusmods.com/enshrouded/mods/468) on Nexus, once Nexus releases it, or the author's [GitHub releases page](https://github.com/tremtyachiysr-boop/enshrouded-game-editor/releases).
2. Compare the SHA-256 of the zip with the value at the top of this page:
   - **Windows:** open PowerShell in your Downloads folder and run `Get-FileHash "<file name>.zip" -Algorithm SHA256`, or run `certutil -hashfile "<file name>.zip" SHA256`.
   - **Linux / Steam Deck:** `sha256sum "<file name>.zip"`.
   - GitHub also offers the exe as a separate download. Check it the same way against the exe value in the table.
3. If the value is the same, your file matches the one we checked. Renaming a file does not change its hash. If it differs, this check does not cover it, even if the displayed version is the same.

*The Kiln team*
