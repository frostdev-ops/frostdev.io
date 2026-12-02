Technical notes behind [the report](/security/reports/enshrouded-game-editor-1-0-1-beta). Licensing and code origin are in the second part below. All times are UTC.

## 1. Subject

| Item | Value |
|---|---|
| Program | Enshrouded Game Editor 1.0.1 beta, by SergeiRomanovi4 |
| Nexus Mods | Enshrouded mod 468, "Enshrouded Game Editor", category Utilities, created 2026-12-02 19:24:52, status published |
| Nexus files | 3146 "Enshrouded Game Editor 1.0.1 beta" (MAIN, uploaded 20:36:38, 50,938,454 bytes) and 3143 "1.0.0 beta" (ARCHIVED, uploaded 19:22:27, 50,900,013 bytes). Both **QUARANTINED**, 0 downloads |
| GitHub | `tremtyachiysr-boop/enshrouded-game-editor`, created 2026-12-02 18:38:32 |
| Source checked | tag `v1.0.1-beta`, commit `bb7dad7db61c1b7a8fb867f4be94209ae390d518` |
| Platform | Windows 10/11 x64. Rust + Tauri 2 desktop app with a React front end in Microsoft Edge WebView2 |

| File | Size | SHA-256 |
|---|---|---|
| `Enshrouded.Game.Editor.1.0.1.zip` (GitHub release asset; Nexus file 3146) | 50,938,454 | `c08fa8bc35f3148da641ced86d92a5496f7179bcb6a4eb5758e7ab74dd51773d` |
| `Enshrouded Game Editor.exe` (in the zip; also a separate GitHub asset `Enshrouded.Game.Editor.exe`) | 58,046,976 | `60ad64baf920c77d3d5682d5187d6e684feda587ecbb75d9383830604b1a19d1` |
| `README.md` (in the zip) | 8,270 | `803fcc8a72cb99a28ed749c26dba2685a8933fc702c881432c2ec2c682875ee2` |
| `teleport.md` (in the zip) | 2,967 | `dfe9b9cb066ff0c63c82f981b052e2d846f371b634abce89a942d9f99149f9be` |
| `LICENSE.txt` (in the zip; same bytes as the repository `LICENSE`) | 1,374 | `d7ed1db281a29375f4068f3c3b8118a63fa9c1d6059c37fefb7c6efcb1d07f10` |
| `THIRD-PARTY.md` (in the zip; same bytes as the repository file) | 707 | `76eeb648d58846a9b046001467a0c96564796f4288d05a55d690e1cc20af1ade` |

Exe MD5 `adfe2500e3bb782fe47af311a9f7432d`, SHA-1 `080a86ce4e45778b6a8217c61f19b6bae25e48c3`.

Not analysed beyond public asset metadata: version 1.0.0 (zip `5a123f9f37605ce190ac3559289faa52c793014d6ee00a254ff24f10d083a3d1`, 50,900,013 bytes; exe `2025c888ebdf17fcd16fae512ab5082ca19af2e6d6e0486c6e8cf5df8a7cad12`, 57,874,944 bytes).

**Tying the copies together.** GitHub reports SHA-256 digests for its release assets, and they equal the hashes above. Nexus's API gives each file a VirusTotal report link named by the file's SHA-256: file 3146 links to `c08fa8bc...` and file 3143 to `5a123f9f...`. Nexus therefore identifies the same zip hashes as GitHub. We did not independently download the quarantined Nexus copies. The exe we were given equals the exe inside the zip.

**Timeline, 2 December 2026.**

| Time | Event |
|---|---|
| 18:29:50 | Commit "Enshrouded Game Editor 1.0.0" |
| 18:38:32 | GitHub repository created |
| 18:51:58 | GitHub release v1.0.0-beta published (assets uploaded 19:06:35) |
| 19:22:27 | Nexus file 3143 (1.0.0) uploaded |
| 19:24:52 | Nexus mod page 468 created |
| 20:25:44 | Commit "Enshrouded Game Editor 1.0.1" |
| 20:28:17 | 1.0.1 exe link timestamp |
| 20:31:05 | GitHub release v1.0.1-beta published |
| 20:36:38 | Nexus file 3146 (1.0.1) uploaded |

## 2. Method

- **The release exe was never run.** Static analysis only: Python (`python3 -I`, `pefile`, `capstone`, `brotli`) with our own scripts kept apart from the files, reading files passed as arguments. Strings, resources, imports, `.pdata` function tables and disassembly were read from the bytes.
- **Source.** Cloned with `git clone --no-checkout`, hooks disabled, then checked out. No hooks or package scripts were run on the host.
- **Rebuild from the author's public source, recorded by the original analysis.** Both builds ran in throwaway Docker containers, never on the host or on a shared Windows machine:
  - Front end: `node:24-alpine`, `npm ci --ignore-scripts`, then `vite build` with `TAURI_ENV_PLATFORM=windows ESE_PUBLIC=1`.
  - Native: `rust:1.100.1-trixie` with `cargo-xwin` (clang-cl, lld-link and the xwin MSVC CRT/SDK), running the same command as the project's `scripts/dist-public.mjs`: `tauri build --no-bundle --config src-tauri/tauri.public.conf.json -- --features public`, target `x86_64-pc-windows-msvc`.
  - Building runs the build scripts of the project and its dependencies (`tauri-build`, crate `build.rs` files, the Vite config) inside the container, with network access to download dependencies. The rebuilt exe was only read, never run.
- **Untrusted text.** The README, `teleport.md`, the Nexus page data and all strings in the binary were treated as data. We found no text addressed to automated tools and no prompt-injection attempts.
- **Follow-up recheck.** Static reads only. No builds, repo scripts or executables were run. Independent inline `python3 -I` checks confirmed the hashes, imports, resources, asset bytes and sampled native code. Our own analysis scripts were the only code run.
- **Network lookups in the original analysis.** Public, keyless reads only, with a generic User-Agent: the Nexus GraphQL API, the GitHub REST API, the GitHub release download, crates.io source archives for 9 dependencies, VirusTotal report data for both versions' zip and exe hashes, and the Nexus help centre. Nothing was uploaded and the author was not contacted.

## 3. Archive integrity

| Check | Result |
|---|---|
| Entries | 5: `Enshrouded Game Editor.exe`, `README.md`, `teleport.md`, `LICENSE.txt`, `THIRD-PARTY.md` |
| Structure | Local headers, central directory and data agree; no gaps between entries, no data after the end record, no nested archives, no paths outside the root |
| Exe in zip | Same bytes as the supplied exe and the separate GitHub asset |
| Text files | `LICENSE.txt` and `THIRD-PARTY.md` equal the repository files at the tag. `README.md` and `teleport.md` are release notes for players |

## 4. Exe metadata

| Item | Value |
|---|---|
| Format | PE32+ x64 GUI executable, 6 sections, no overlay (the last section ends at the file end) |
| PE timestamp | 2026-12-02 20:28:17 (about 2.5 minutes after the 1.0.1 commit). This field is not authenticated |
| Linker | MSVC 14.44. Rust toolchain from panic paths: `/rustc/20ddd01716a87c0fcf06ae4752d85a4abc15bcdf`, Rust 1.100.1 (25 Nov 2026) |
| Signature | None (security directory empty). Not code-signed |
| Manifest | Common Controls 6.0 dependency only. No `requestedExecutionLevel`; no elevation request in the manifest |
| Mitigations | ASLR (high entropy), DEP, terminal-server aware |
| TLS | TLS directory present, no TLS callbacks |
| Debug | CodeView record names `enshrouded_save_editor.pdb`. Symbols stripped (`strip = true` in `Cargo.toml`) |
| Version info | CompanyName "enshrouded", FileDescription and ProductName "Enshrouded Game Editor", version 1.0.1 |
| Resources | 6 icon images, 1 icon group, version info, manifest |
| Imports | 380 functions from 27 DLLs; no delay-load imports |

| Section | Size | Entropy | Content |
|---|---|---|---|
| `.text` | 6,189,008 | 6.26 | Code, 26,803 functions in `.pdata` |
| `.rdata` | 51,409,804 | 7.97 | Constants plus the embedded front end: 4,449 brotli-compressed files, about 45.9 MB stored, 51.3 MB unpacked |
| `.data` | 13,736 | 1.84 | |
| `.pdata` | 321,636 | 6.84 | Unwind table |
| `.rsrc` | 88,128 | 7.96 | PNG-compressed icons |
| `.reloc` | 33,208 | 5.36 | |

The high entropy of `.rdata` comes from the compressed web assets, not from packing or encryption. Strings are readable throughout.

## 5. Inventory

**Native code.** Rust. Crates named in panic paths include Tauri 2.12.7, wry 0.57.4, tao 0.37.3, muda 0.20.0, tauri-plugin-dialog 2.8.4, rfd 0.17.2, webview2-com 0.39.1, sysinfo 0.33.1, tokio 1.54.1, rayon 1.12.0, zstd-safe 7.4.2 and brotli-decompressor 6.4.0 (51 in total). The project's own crates are `enshrouded-save-editor` (`src-tauri`), `ens-live` (game memory reader and trainer), `ens-save` (save format), `ens-kfc` (game archive reader) and `ens-reflect` (game type table). All 31 project source paths that appear in panic messages exist in the repository at the tag.

**Commands the page can call** (public build, `src-tauri/src/main.rs`): `list_saves`, `save_open`, `save_summary`, `save_write`, `save_write_pair`, `list_backups`, `restore_backup`, `open_folder`, `open_donate`, `world_chests`, `world_write`, `game_running`, `game_build`, `live_status`, `live_start`, `live_stop`, `trainer_arm`, `trainer_hold`, `trainer_once`, `trainer_refresh`, `trainer_teleport`, `trainer_teleport_check`, `frame_max_button`, `game_assets_status`, `game_assets_extract`. Plus a `gameasset://` protocol that serves files from the extracted-font folder only.

**Tauri permissions** (`src-tauri/capabilities/default.json`): core defaults, the file-open dialog and window controls. No shell, file-system, HTTP or updater plugin.

**Front end.** React 18.3.1 built with Vite 7.3.8. 4,449 embedded files: 4,439 WebP images (game art), 4 Noto Serif fonts, 2 JavaScript files, 1 CSS, 1 HTML, 1 PNG app icon and 1 JSON index. No WebAssembly is embedded; the prebuilt WASM save core in the repository is only used by the browser preview and tests and is tree-shaken out. No executable or archive is hidden among the assets, and no second PE header exists anywhere in the exe.

**Data compiled in.** Trainer profiles for 3 game builds (Steam builds 26430625, 27054636 and 27063612, each tied to an `enshrouded.exe` SHA-256), item and map tables, a terrain height map and a font-extraction recipe listing two Harmonique font resources.

## 6. Source-to-binary comparison

| Check | Release vs rebuild | Result |
|---|---|---|
| File size | 58,046,976 vs 58,103,808 | Not byte-identical. The recorded build tools differ |
| Imports | 380 vs 379 | 379 identical. Only the release imports `_rotl64` from the CRT, consistent with different C compilers |
| Resources | 9 vs 9 | All 9 identical |
| Embedded front end | 4,449 vs 4,449 | All identical, including the processed `index.html` |
| Front end built separately with Vite | 4,449 files | 4,448 identical; `index.html` differs only because Tauri re-serializes it while embedding |
| Function sizes | 26,803 vs 26,653 functions | 26,213 release functions (97.8%) have an exact-size match. After pairing by near size (3% or 16 bytes), 196 release functions (127 KB of 6.1 MB) remain. Size pairing alone does not establish code identity |
| Largest leftover function | 7,614 bytes (app start-up: single-instance mutex, window setup, CSP) | Matches the rebuild's 7,629-byte function at 99.3% normalized instruction similarity; differences are register choices |
| Other leftovers | sampled | C code (8 functions carry zstd/xxHash constants, built by MSVC `cl` instead of clang-cl) and Rust functions that differ in inlining |
| Strings | after normalizing build paths | Sampled differences are consistent with section names, instruction bytes read as text, string-merge boundaries and debug records. No unexplained app URL or command was found in the samples. This is not a complete proof about every string |

Functions referencing sensitive Windows imports, release vs rebuild (count; normalized instruction similarity). These are counts of functions with IAT references, not counts of call instructions:

| Import | Referencing functions | Match | Where it comes from |
|---|---|---|---|
| `WriteProcessMemory` | 1 / 1 | identical | trainer `write_checked` |
| `ReadProcessMemory` | 3 / 3 | 0.85 to 1.0 | game reader; sysinfo |
| `OpenProcess` | 3 / 3 | identical | game reader, trainer writer, sysinfo |
| `VirtualQueryEx` | 3 / 3 | identical or 0.99 | page checks before reads and writes |
| `CreateToolhelp32Snapshot` | 1 / 1 | identical | process list by name |
| `CreateProcessW` | 1 / 1 | identical | Rust standard library `Command` |
| `ShellExecuteW` | 1 / 1 | identical | Tauri dialog hyperlink handler |
| `SendInput` | 2 / 2 | identical | tao and muda window code |
| `GetAsyncKeyState` | 1 / 1 | identical | tao keyboard handling |
| `RegisterRawInputDevices` | 1 / 1 | identical | tao |
| `SetWindowDisplayAffinity` | 1 / 1 | identical | tao (content-protection option) |
| `RegOpenKeyExW`, `RegGetValueW`, `RegQueryValueExW` | 3, 3, 1 | identical | WebView2 loader, tao theme check |
| `LoadLibrary*`, `GetProcAddress` | 12, 22 | identical or 0.99 | WebView2 loader, Rust std, windows crates |
| `IsDebuggerPresent` | 1 / 1 | identical | MSVC runtime fail-fast handler (same function calls `UnhandledExceptionFilter`) |
| `CoCreateInstance` | 6 / 6 | identical | file dialog, taskbar, WebView2 |
| `SetWindowsHookExW` | 0 / 0 | - | not present |

Conclusion: the release is consistent with a build of the public source at `v1.0.1-beta` with the `public` feature. The embedded assets and Windows resources match exactly. Sampled native functions match closely after normalization. This does not establish the identity of all native code or explain every difference.

## 7. Capability review

| Area | Finding |
|---|---|
| Network | No direct app networking found. No socket, HTTP or network-adapter library is imported (no `ws2_32`, `winhttp`, `wininet`, `urlmon`, `iphlpapi`). The page has no `XMLHttpRequest`, `WebSocket` or `sendBeacon`; its one `fetch(` is Vite's same-origin module preload helper. The Content Security Policy allows connections only to `'self'` and Tauri's local IPC (`connect-src 'self' ipc: http://ipc.localhost`). URLs in the exe: the author's Ko-fi page (Donate button), Microsoft's WebView2 download page (in an error message), GitHub issue links in library comments, w3.org namespaces and React's error-decoder page. WebView2 itself is outside this review |
| Starting programs | Two app commands start `explorer`: `open_folder` (only folders inside known save locations or folders that hold saves; `.ksd` files are opened with `/select,`) and `open_donate` (fixed URL `https://ko-fi.com/sergeiromanovi4`, so the page cannot pass its own link). No `cmd`, PowerShell or other program is started by app code. The `cmd.exe /e:ON /v:OFF /d /c` string is Rust's standard batch-file quoting code |
| Other processes | Process names are listed with sysinfo, names only (`ProcessRefreshKind::nothing()`), to see whether `enshrouded.exe` or `enshrouded_server.exe` is running. The live reader opens only a single process named `enshrouded.exe` whose image path ends in that name, with `PROCESS_VM_READ` and `PROCESS_QUERY_INFORMATION`. sysinfo's code for reading other processes' command lines and environment is linked but not requested by these calls |
| Memory writes | Yes, by design (trainer and teleport). See section 8 |
| Game injection and global hooks | None found. No `VirtualAllocEx`, `VirtualProtectEx`, `CreateRemoteThread`, `NtWriteVirtualMemory`, `QueueUserAPC` or `SetWindowsHookEx` by import or by name string. No DLL is written or loaded into the game. Game code is not patched |
| Files | Saves: `.ksd` files under Steam `userdata\*\1203620\remote` and `%USERPROFILE%\Saved Games\keen games\Enshrouded\default`, or a save the user opens. Writes go to a `.tmp` file, are checked, then renamed over the target, after a verified backup. Backups: `Documents\Enshrouded-Backups\enshrouded-editor\` (trainer backups in `trainer\`, last 10 kept). App data: `%LOCALAPPDATA%\local.enshrouded.editor\` (`window-state.json`, `game-assets\fonts\` for the extracted Harmonique fonts, and WebView2's own profile data). Game folder, read only: `enshrouded.exe` (hash and headers), `enshrouded.kfc` and `enshrouded.kfc_resources` (version and fonts), `enshrouded.log` (up to 64 MB), Steam `libraryfolders.vdf` and the game's app manifest |
| Registry | Read only, and only in libraries: the WebView2 loader (Edge update client keys, WebView2 policy keys) and tao (`Themes\Personalize\AppsUseLightTheme`). No registry write function is imported. App code finds Steam through environment variables and fixed paths |
| Persistence | None. No Run keys (no registry writes), no services, no scheduled tasks (no Task Scheduler object), no shortcuts (no ShellLink object), no startup-folder paths, no installer |
| Privilege | Runs as the invoking user. No elevation request, no `AdjustTokenPrivileges`, no debug privilege. `OpenProcessToken` and `GetTokenInformation` sit in sysinfo's per-process user lookup, which these calls do not request |
| Anti-analysis | None found. The single `IsDebuggerPresent` call is in the MSVC runtime's fail-fast handler. No timing tricks, VM checks or analysis-tool name lists |
| Obfuscation | None. Standard Rust and MSVC output with readable strings; the build reproduces closely from source |
| Dynamic loading | Library use only (WebView2's `EmbeddedBrowserWebView.dll` and Windows system DLLs). No embedded or downloaded code |
| Keyboard and mouse | tao reads keys for its own window (`GetKeyState`, `GetKeyboardState`, `ToUnicodeEx`, one `GetAsyncKeyState`). Raw input is registered with tao's default filter, which receives device events only while the window has focus (`RIDEV_DEVNOTIFY`, no `RIDEV_INPUTSINK`); the app does not change it. `SendInput` is used by tao to simulate an Alt press when taking focus and by muda for menu shortcuts. No global key logging |
| Clipboard | No clipboard API imported. The page uses no `navigator.clipboard` and no `execCommand`. Normal copy and paste inside WebView2 text fields works as in a browser. The README's item "copy and paste" is inside the app |
| Credentials and browser data | None. No references to browser profiles, cookies, `Login Data`, LevelDB, Discord, crypto wallets, Steam login files or tokens |
| Screen | `SetWindowDisplayAffinity` is tao's content-protection option; the app's window config does not enable it |
| Local storage | The page stores a few interface settings in WebView2 `localStorage` (language, start page, map filters, a font notice flag) |

## 8. Trainer and teleport

The public build includes the trainer's write code (`default = ["trainer-write"]` plus `public`).

**Reading.** `crates/ens-live/src/live/process.rs`:

```rust
pub const ACCESS: u32 = PROCESS_VM_READ | PROCESS_QUERY_INFORMATION;
...
let handle = unsafe { OpenProcess(ACCESS, 0, pid) };
```

Before reading, the reader checks that exactly one `enshrouded.exe` runs and that its path ends in that name. It hashes the exe on disk and picks a profile by SHA-256. It then compares the loaded module's headers and code with the file. A mismatch in code only gives a warning for reading.

**Writing.** `crates/ens-live/src/trainer/writer.rs`:

```rust
pub const WRITE_ACCESS: u32 = PROCESS_VM_WRITE | PROCESS_VM_OPERATION | PROCESS_QUERY_INFORMATION;
const MAX_WRITE: usize = 8;
pub const MAX_BLOCK: usize = 24;
...
if n == 0 || info.State != MEM_COMMIT || info.Type != MEM_PRIVATE || info.Protect != PAGE_READWRITE || end > region_end {
```

- A separate write handle requires a usable profile, code and player checks, and a session backup. Feature verification is checked before that feature writes. The handle is closed when writing is turned off.
- Each write must land inside one committed, private, read-write page region (game data, not code). At most 8 bytes per value or 24 per block.
- A write handle is refused if no built-in or adapted profile is available, the code check fails, no verified session backup exists, or your own player cannot be identified in a local server world. Code is compared on attachment and again before opening a write handle, not before every write. Individual features must also be marked verified before they write.
- Before the first write in an app session it copies top-level files from the save folders it discovers to `Documents\Enshrouded-Backups\enshrouded-editor\trainer\<time>\` and checks each copy by size and SHA-256. If that fails, nothing is turned on.
- Some slot-based stat changes are tracked for best-effort restoration when disabled, on reload or on close. A pause can defer restoration until a later valid tick. This does not undo every memory edit.

**Unknown game builds.** `crates/ens-live/src/live/adapt.rs` derives offsets from the new exe using the newest built-in profile's signatures. It accepts the result only if each signature is found exactly once and every rule succeeds. If accepted, the adapted profile keeps the write features of the last known profile, with their "verified" marks. The code comment says the functions stay enabled and the user checks them in game. This is a statement in the source, not independent evidence that the offsets work on a new build. The interface then shows a yellow "check values" warning. Health, mana and stamina get an extra live sanity check. If adaptation fails, everything is off.

**Teleport** (`trainer/teleport.rs`) writes your own character's position from the map, using the built-in terrain height map, with attempted fall protection until landing, limited to 300 service ticks.

## 9. Claims compared with behaviour

| Claim (README, Nexus page) | What the code does |
|---|---|
| "No internet", "sends nothing anywhere" | No direct app networking found in the reviewed code. The Donate button opens a fixed Ko-fi page in the default browser. WebView2 is a Microsoft component with its own update behaviour, outside this program |
| "It does not download anything, and it does not install anything" | No installer or downloader found. It writes saves, backups and app data |
| "The program never changes game files" | Agrees for files on disk. The game folder is only read. The trainer changes the running game's memory, as the README says elsewhere |
| "A backup is made before every write" | Existing save files are backed up before changes and restores. The trainer backs up discovered save folders once per app session, not before every memory write |
| Edits are blocked while the game runs | Agrees. Save writes check for `enshrouded.exe`; world writes and restores of world files also check for `enshrouded_server.exe` |
| The Harmonique font is taken from your game, not shipped | Agrees. Not embedded; extracted on first start into the app-data folder |
| "After a patch, the trainer shows 'New game version' and some functions may be unavailable" | Partly. If adaptation succeeds, the write functions stay available with a warning (section 8). If it fails, all are off |
| Trainer for single-player only | Writing requires the local player's entity in a local server world. `decide_write` ignores session mode and player count. There is no separate guard against hosting other players. Multiplayer behavior was not tested |
| `THIRD-PARTY.md`: "contains no code copied from other projects" | No substantial code matches were identified beyond short helpers of unresolved origin. One small data file matches another project's file (the licensing part below, L2 and L6) |

## 10. Nexus quarantine and VirusTotal

**Nexus.** The public API reports `scannedV2: QUARANTINED` for both files, 0 downloads, and gives no reason. Nexus's help article "Why has my mod been quarantined?" (last updated 19 October 2026) says files must pass several upload checks, and a failed check quarantines the file until a moderator reviews it. It also says "some file types are very commonly used by malicious actors" and get marked for review. The author can ask Nexus support for a review.

**VirusTotal recheck, 2 December 2026.** The public report pages returned a JavaScript shell. Public report-data requests for the 1.0.1 zip and exe returned HTTP 429 with `RecaptchaRequiredError`. We could not independently confirm detection counts, engine labels, sandbox verdicts, tags or scan dates. Earlier scan figures are not relied on here.

Report links: [1.0.1 zip](https://www.virustotal.com/gui/file/c08fa8bc35f3148da641ced86d92a5496f7179bcb6a4eb5758e7ab74dd51773d), [1.0.1 exe](https://www.virustotal.com/gui/file/60ad64baf920c77d3d5682d5187d6e684feda587ecbb75d9383830604b1a19d1). Nexus supplies the zip link, not an engine verdict.

**Quarantine hypothesis only.** Nexus's reason is unknown. An executable file-type rule or another automated check could explain the hold. Memory editing could also attract review. We have no evidence that any of these caused this quarantine. Public VirusTotal results, even if available, would not rule out different scanner results or checks used by Nexus.

## 11. Findings (none malicious)

1. **No signs of malware.** No credential or browser-data access, no downloader, no network code, no persistence, no game injection or global hooks found, no hidden or encrypted payload found.
2. **The trainer writes into the game's memory.** This is the advertised feature. It is guarded (section 8), but any memory editing can break a game session or a save. After a game update it may run with adapted offsets and only a warning.
3. **Unsigned exe.** Windows SmartScreen may warn; the README tells users to click "Run anyway". A code signature would not change the code, but it would tie future files to one publisher.
4. **The Donate button is the only external URL launch found in app code.** It is user-started and opens a fixed web address in the default browser. WebView2's own network behavior was not observed.
5. **Licensing.** Third-party licence notices are missing from the release; one small data file matches another MIT project's file, but its origin is unresolved; game art and text tables are embedded (the licensing part below).
6. **Depends on WebView2.** The page runs in the system's Microsoft Edge WebView2 Runtime, which is outside this review.

## 12. Limits

- This covers the 1.0.1 files with the hashes in section 1. Version 1.0.0 was not analysed beyond public asset metadata.
- The release exe was never run. This is a static review, not an observation of behavior on a real PC. Runtime behaviour of WebView2 and Windows components was not observed.
- The rebuild used a different linker and C compiler (clang-cl and lld instead of MSVC), so it is not byte-identical. About 2% of release code by size could not be paired by size in the analyst's comparison. Matching size is not proof of matching code. We sampled native functions rather than reading every one.
- We read the parts of the source that touch processes, memory, files, the registry and the network in full, and the rest by search. A bug that corrupts saves or game state would not necessarily show up in a review like this.
- We could not see why Nexus quarantined the files. VirusTotal results could not be independently rechecked.

## 13. Verdict

No malicious behaviour found in this static review. The released exe's assets and resources match the rebuild from `v1.0.1-beta`, and native code samples match closely. This is not proof that all native code matches. The reviewed paths edit local save files with verified backups, show a map, and read and write the running game's memory for the trainer and teleport. No direct app networking was found. Nexus still reports quarantine, but its reason is unknown. A file-type or automated-check hold is only a hypothesis.

*The Kiln team*

## Part 2: Licensing and code origin

**Date:** 2 December 2026\
**Checked by:** the Kiln team\
**Subject:** "Enshrouded Game Editor" by SergeiRomanovi4. Nexus Mods: Enshrouded mod 468. GitHub: `tremtyachiysr-boop/enshrouded-game-editor`, tag `v1.0.1-beta`, commit `bb7dad7db61c1b7a8fb867f4be94209ae390d518`.

| File | Size | SHA-256 |
|---|---|---|
| Release zip `Enshrouded.Game.Editor.1.0.1.zip` | 50,938,454 bytes | `c08fa8bc35f3148da641ced86d92a5496f7179bcb6a4eb5758e7ab74dd51773d` |
| `Enshrouded Game Editor.exe` inside it | 58,046,976 bytes | `60ad64baf920c77d3d5682d5187d6e684feda587ecbb75d9383830604b1a19d1` |

This is not legal advice. It reports what we compared, what matched, and how sure we are.

### 1. Summary

| # | Finding | Confidence | Weight |
|---|---|---|---|
| L1 | No substantial code matches identified beyond short helpers in the comparisons with Kiln, EML / kfc-parser (GPL-3.0), ShroudForge, EMF, XHL, or Nicolas Ferreira's Enshrouded tools. | No substantial code matches identified beyond short helpers; their origin is unresolved | - |
| L2 | `src/data/backpack-capacities.json` (160 bytes, 7 numbers) is byte-identical to a file in Nicolas Ferreira's MIT-licensed Enshrouded Save Editor. That file also sits in Kiln's vendored copy of the same editor. No credit is given. | High for byte identity; origin not established | Low: the content is game facts |
| L3 | The release lacks full licence texts for several Rust and npm dependencies. `LICENSE.txt` points to a `THIRD-PARTY-NOTICES.txt` that does not exist in the zip or the repository. | High | Medium: required notices should be supplied |
| L4 | The exe contains Keen Games material: 4,439 WebP images, including game icons, interface textures, the world map and map tiles, the game's English and Russian text tables, and game data tables. The project credits Keen Games as owner. | High (fact) | Permission status unknown |
| L5 | Six examined trainer byte signatures overlap patterns in Kiln's public sigdb. The editor has 17 patterns in this profile. | Low evidence for attribution to Kiln; origin unresolved | Low: machine-code bytes of the game |
| L6 | A few short helper functions and test vectors have the same or nearly the same text as code in Kiln. The matching helper in Kiln's vendored shroudlink tree is a Kiln addition, not independent upstream evidence. | Low evidence for attribution to Kiln; origin unresolved | Low: short, functional, MIT |
| L7 | The editor uses a game type dump named `reflection_data.json`, the file name kfc-parser gives its output, as a reference for tests and for some trainer facts. | High (fact, stated in its own source) | Low: tool output about the game, not kfc-parser code |

### 2. Scope and method

#### Subject

- Full git history of the public repository: 7 commits, 2 tags (`v1.0.0-beta`, `v1.0.1-beta`), 5,004 file versions (blobs). All commits are dated 2 December 2026.
- The released exe. We tied it to this source in the security analysis (the security part above, section 6): a rebuild from the tag reproduces the embedded front end byte for byte and the native code closely.

#### Compared against

| Project | Source used | Licence |
|---|---|---|
| Kiln | Kiln's own git repository; main branch exported for token comparison | MIT (root `LICENSE`, "Kiln contributors"); `gpl/kiln-eml/` is GPL-3.0-or-later |
| EML (kfc-parser by Brabb3l) | kfc-parser checkout at `db1580a9` (23 Oct 2026); EML v0.2.0 crates vendored in Kiln's `gpl/kiln-eml/eml/` | GPL-3.0 |
| EML-R | Its Lua engine is EML 0.2.0, covered above. Its own host code was not available to us | - |
| ShroudForge (bonsaibauer) | Several local checkouts (1.7.9, 1.8.0, current, Kiln forks) | MIT |
| EMF | Local fork and work trees | MIT |
| XHL | 12 XHL mod zips and Core, plus Kiln's reverse-engineering notes for them | .NET assemblies |
| Nicolas Ferreira | Enshrouded-Save-Editor (`b277f6ba`, 25 Oct 2026), Enshrouded-Interactive-Map (`99b33dec`), Enshrouded-Server-Guardian (`20946a58`) | MIT |
| Other local repositories | All Kiln mods, Kiln Codex work trees, Emberwatch, kilnbot and others: 53 listed git directories in total, including worktrees and submodules | various |

#### Methods

1. **Exact file identity.** We listed the git blob ID of every file version in the editor's history and looked each one up in every candidate git object database. This finds identical files in any branch or past commit.
2. **Token fingerprints.** A MOSS-style comparison of source code with comments removed. "Raw" mode keeps names and reports runs of 30 or more identical tokens. "Normalized" mode replaces names, numbers and strings, and reports runs of 80 or more, to catch renamed copies. The editor's source has 593,733 tokens.
3. **Side-by-side reading** of the code that handles the same game formats: KFC4 archives, the reflection type table, SV2C save files and PE headers.
4. **Byte signatures.** We extracted the trainer's 17 byte patterns and aligned them against 1,305 patterns from Kiln's sigdb, EMF, ShroudForge and our XHL notes, comparing wildcard placement.
5. **Constant sweep.** Distinctive numbers from the trainer profiles (type hashes, offsets) were searched in all corpora.
6. **Dependency licences.** Cargo metadata was resolved in a throwaway container. npm licences were read from `package-lock.json`. The release zip and the exe were checked for licence texts.
7. **Embedded assets.** All 4,449 embedded front-end files were extracted from the exe without running it, and a sample of the images was rendered to look at.

#### Facts versus expression

Two programs that read the same game files will share many facts: file layouts, field offsets, type codes, name hashes, numbers taken from the game, and the machine-code bytes of game functions. We treat those as **game facts** and do not count them as copying. We look for shared **expression**: the same code text, structure, comments, naming, or the same selection and arrangement of data beyond what the game dictates.

#### Confidence levels

- **High:** several independent methods agree, or the fact is directly visible.
- **Medium-high:** strong evidence for a stated fact, but not proof of origin or intent.
- **Low:** the overlap is real but is fully explained by game facts or common idioms.

We do not judge anyone's intent.

### 3. Results of the broad comparisons

#### Exact file matches

Only 2 of 5,004 editor blobs exist anywhere else:

| Blob | Editor path | Also found in |
|---|---|---|
| `b2a310a74d8e32d060dd055d9b7ff66cd44bf452` (160 bytes) | `src/data/backpack-capacities.json` | Nicolas Ferreira's Save Editor `data/backpack-capacities.json`; Kiln `launcher/src/editor/data/backpack-capacities.json` (vendored from that editor, with its MIT licence) |
| `d860e1e6a7cac333c3cc0bc9cb67faf286b07d69` (39 bytes) | `src-tauri/build.rs` | Nicolas Ferreira's Save Editor. This is the stock Tauri template, `fn main() { tauri_build::build() }`. Not a finding |

#### Token fingerprints

| Corpus | Raw, runs of 30+ tokens | Normalized, runs of 80+ tokens |
|---|---|---|
| Kiln main branch | 2,403 tokens (0.40%) | 1,385 tokens (0.23%), Kiln Rust crates, launcher and `gpl/` only |
| EML / kfc-parser | 80 (0.01%) | 90 (0.02%) |
| ShroudForge | 100 (0.02%) | not run |
| EMF | 131 (0.02%) | not run |
| Nicolas Ferreira Save Editor | 38 (0.01%) | 0 |
| Nicolas Ferreira Interactive Map | 162 (0.03%) | 0 |
| Nicolas Ferreira Server Guardian | 0 | not run |

The percentages are shares of the editor's own tokens that fall inside shared runs. We read every reported match. They fall into these groups:

- **Lists of the same shape.** Normalized mode treats any list of `("text", "text")` pairs or `a::b,` names as equal. The largest normalized matches (for example a table of terrain material names against a table of test paths) are this artifact.
- **Windows API import lists.** For example the `use windows_sys::...` block of the editor's `process.rs` and the map tool's `tracker.rs` (90 tokens) name the same Win32 functions.
- **Short common helpers and test data.** See finding L6.
- **Format facts.** See finding L7 and section 4.
- **Generic code.** A directory-scan loop, CSS rules, test boilerplate.

No substantial matching function bodies were identified beyond the helpers listed under L6. Matching text alone does not establish copying.

### 4. Findings in detail

#### L1. No substantial code matches identified beyond short helpers

The compared format implementations differ. This does not establish their full provenance. Examples:

- **KFC4 archives.** The editor's `crates/ens-kfc` (Russian comments, its own table reader with a 144-byte header and `Table { name, start, data, rec, count }`) shares no code with EML's `kfc-base/src/container`. Both read the same file format.
- **Reflection types.** The editor's `crates/ens-reflect/src/model.rs` defines an enum `Kind` and a table `KINDS: [(u8, Kind, &str); 28]`, for example `(1, Kind::Bool, "BOOL")` through `(29, Kind::Guid, "GUID")`. kfc-parser's `kfc-base/src/reflection/extract/types.rs` uses an enum `PrimitiveType` with serde renames and a `from_u8` match from `0x0 => None` to `0x1D => Guid`. The numeric codes are the same because they are the game's own type codes. The editor leaves out code 0 (None) and 11 (Float64). The structure and the code differ.
- **Save files.** The editor's `crates/ens-save/src/container.rs` reads SV2C saves (48-byte header, xxh3 block checksums). Nicolas Ferreira's editor does this in JavaScript (`shared/sv2c-web.mjs`) and Kiln in `kiln-manage/src/saves.rs`. The shared parts are the format itself.
- **Trainer.** The editor's live-memory code (`crates/ens-live`) uses its own profile format, its own signature-derivation rules and Russian comments throughout. The comparisons found no substantial code matches beyond the short overlaps discussed in L5 and L6.

The project's `THIRD-PARTY.md` says "It contains no code copied from other projects." We found no substantial code matches beyond short helpers whose origin is unresolved. That does not prove the claim. L2 is a data file.

**XHL limit.** XHL mods are .NET assemblies. The editor contains no .NET code, so we compared constants and signatures only, not decompiled XHL source.

#### L2. `backpack-capacities.json` matches Nicolas Ferreira's file

The file in all three places:

```json
{
  "Backpack_T3": 24,
  "Backpack_T3_NEW": 32,
  "Backpack_T1": 8,
  "Backpack_T0": 8,
  "Backpack_T2_NEW": 24,
  "Backpack_T1_NEW": 16,
  "Backpack_T2": 16
}
```

| Where | Path | First seen |
|---|---|---|
| Nicolas Ferreira, Enshrouded-Save-Editor (MIT) | `data/backpack-capacities.json` | commit `b277f6ba`, 25 Oct 2026 |
| Kiln (vendored copy of that editor, with its MIT licence in `licenses/Enshrouded-Save-Editor-LICENSE.txt`) | `launcher/src/editor/data/backpack-capacities.json` | 5 Nov 2026 |
| Enshrouded Game Editor | `src/data/backpack-capacities.json` | commit `2569bfdf` (1.0.0), 2 Dec 2026 |

Evidence and limits:

- Same git blob, so the bytes are identical, including the key order. The order is not alphabetical and does not follow tier numbers.
- Other JSON tables have generator scripts in the repository (`scripts/build-data.ts`, `scripts/build-map.ts` and others). We found no generator for this file. That does not establish where it came from.
- A code comment in `src/core/save/inventory-cells.ts` refers to a game-data folder (`данные-игры/backpack-capacities.json`). We found no script in the repository that produces it.

Independent extraction from the game could produce the same order and formatting. The matching bytes and dates do not establish whether the file was copied, or from which repository. Kiln's copy was vendored from Nicolas Ferreira's editor. The origin of this editor's copy remains unresolved.

Weight: the file holds 7 slot counts from the game. We have not established copyright protection, copying or a licence breach. If the MIT notice condition applies, the copyright and permission notices must be retained. A one-line credit alone would not meet that condition.

#### L3. Third-party licence notices are missing

What ships in the release zip: the exe, `README.md`, `teleport.md`, `LICENSE.txt` and `THIRD-PARTY.md`.

- `LICENSE.txt` (identical to the repository's `LICENSE`) ends with "See THIRD-PARTY-NOTICES.txt for other components." That file is not in the zip, the repository or any commit.
- `THIRD-PARTY.md` says the libraries "keep their own licences" and points to `package-lock.json` and `Cargo.lock`. Neither lock file is in the zip. It credits one component by name: the Noto Serif font (SIL OFL 1.1).
- The embedded JavaScript bundle contains no licence comments: 0 occurrences of `@license`, `Copyright`, `MIT License` or `SPDX`.
- The exe does contain Tauri's own short JavaScript headers ("Copyright 2019-2024 Tauri Programme within The Commons Conservancy"), but not the licence texts.

What the program links. Cargo resolves 266 crates on the normal dependency path (not dev, not build). Some may be dropped at link time.

| Licence | Crates | Examples |
|---|---|---|
| MIT OR Apache-2.0 (including other spellings of it) | 166 | `anyhow`, `serde`, `tauri` |
| MIT | 44 | `bytes`, `cfb` |
| Unicode-3.0 | 18 | `icu_*` |
| Unlicense OR MIT | 14 | `aho-corasick`, `walkdir` |
| BSD-3-Clause, alone or combined | 7 | `zstd`, `zstd-safe`, `zstd-sys` (bundles the zstd C library), `brotli`, `brotli-decompressor` |
| MPL-2.0 | 5 | `cssparser`, `selectors`, `option-ext`, `dtoa-short`, `cssparser-macros` |
| Zlib | 2 | `foldhash`, `zlib-rs` |
| Apache-2.0 only | 1 | `tao` (window library) |
| BSL-1.0 | 1 | `xxhash-rust` |
| Other combinations, each including MIT or Apache-2.0 | 8 | `miniz_oxide`, `tinyvec`, `adler2`, `dunce`, `dpi`, `unicode-ident` |

npm packages bundled into the front end: `react` and `react-dom` 18.3.1 and `scheduler` (MIT), `@tauri-apps/api` and `@tauri-apps/plugin-dialog` (Apache-2.0 OR MIT).

No GPL, LGPL or AGPL licence appears in the runtime set. The project's own `deny.toml` allows MPL-2.0 only for the five crates above, which come in through Tauri and `dirs`.

Why it matters: MIT, BSD-3-Clause, Apache-2.0 and Unicode-3.0 impose notice or licence-copy conditions on redistribution. The exact conditions depend on the licence and, for dual-licensed code, the chosen option. Zlib does not generally require notices with binary-only copies. MPL-2.0 requires covered source to be available and recipients to be told how to obtain it. BSL-1.0 exempts machine-executable object code from its notice condition. The project's checks (`cargo deny check licenses`, `scripts/check-licenses.ts`) test which licences are allowed, not whether notices ship.

A generated notices file, for example from `cargo about` plus an npm licence collector, can help. It should be checked against the components actually shipped. MPL source-availability duties also need to be met. A notices file alone does not establish compliance.

The Noto Serif fonts carry their copyright and OFL notice in the font metadata. `THIRD-PARTY.md` also credits them.

#### L4. Keen Games material inside the exe

Embedded in the exe as compressed web assets:

- 4,439 WebP images. Their names are game resource IDs and texture names. A rendered sample shows Enshrouded item icons, interface textures, the world map and map tiles.
- The game's English and Russian text tables (`loca.en.json`, `loca.ru.json`). All 200 long English strings we sampled are in the bundle. It holds about 373,000 Cyrillic characters.
- Item, recipe, skill-tree and map data tables generated from the game, plus a terrain height map (`ground-1280.u16.zst`).

Not embedded among the extracted assets: the game's "Harmonique Display" font. The public build reads it from the player's own game installation on first start and stores it in `%LOCALAPPDATA%\local.enshrouded.editor\game-assets\`. We checked the extracted asset list: only the four Noto Serif fonts are present.

The README says: "Enshrouded, its data, interface textures, icons and texts belong to Keen Games. They are used inside the exe, as other save editors do." The `LICENSE` excludes Keen material from the MIT grant.

[Keen's Terms of Use for Enshrouded](https://store.steampowered.com/eula/1203620_eula_0) (Steam EULA, version of 29 June 2026) grant a licence "for private purposes" and reserve the rights to "distribute, make publicly available and/or otherwise exploit" (section 4.2). We do not know whether Keen has given this project, or community tools in general, any permission. Other community tools also ship game art: Nicolas Ferreira's editor keeps game fonts and icons in its repository.

#### L5. Trainer signatures that overlap Kiln's sigdb

The following six examples from the editor's 17 byte patterns in `crates/ens-live/profiles/27063612.json` overlap patterns in Kiln's public sigdb (`sigdb/symbols/...`, `sigdb/evidence/sigport-1273043-derived.json`). This is not an exhaustive count of all shorter overlaps.

| Editor pattern | Editor length | Kiln pattern length | Overlap | Wildcard layout agreement |
|---|---|---|---|---|
| `shapes.isLocalPlayerBody` | 7 bytes | 9 | 7 | 7 of 7 |
| `sigs.componentAddrHead` | 97 | 40 | 40 | 39 of 40 |
| `sigs.componentAddrTail` | 39 | 36 | 36 | 36 of 36 |
| `sigs.getComponent` | 63 | 35 | 35 | 35 of 35 |
| `sigs.singletonRehash` | 160 | 14 | 14 | 14 of 14 |
| `sigs.singletonStore` | 22 | 18 | 18 | 18 of 18 |

Example, `componentAddrTail`:

```
editor: 43 0F B7 94 4A ?? ?? ?? ?? 41 8B 40 ?? 43 0F B7 8C 4A ?? ?? ?? ?? 48 0F AF C2 48 03 C8 48 8B C3 49 03 48 ?? 48 89 0B
kiln  : 43 0F B7 94 4A {world/layout.strides:d32} 41 8B 40 {world/entity.index:d8} 43 0F B7 8C 4A {world/layout.offsets:d32} 48 0F AF C2 48 03 C8 48 8B C3 49 03 48 {world/entity.chunk:d8}
```

Why the confidence is low:

- The bytes are the game's own machine code. Two tools that target the same game function will contain the same bytes.
- Putting wildcards on displacement fields (the `d8` and `d32` operands) is the standard way to write such patterns. So matching wildcard positions are expected.
- The editor's patterns start and end at different places, most are much longer, and the longer `componentAddrHead` overlap has one different wildcard position.
- The names differ. The editor calls the fields `archetype.strides`, `entityRecord.index`, `singletonNameMap`. Kiln calls them `world/layout.strides`, `world/entity.index`, `world.singleton_map`.
- The same holds for constants. Type hashes (for example `027AC564`, `6FF967BB`, `EC76DB63`, `DC101091`) and function offsets (for example `7462D0`, `E195C0`) appear in Kiln and EMF too. The type hashes are FNV-1a hashes of the game's own type names, which the editor's profiles say outright.

Kiln's sigdb is public under MIT.

#### L6. Short helpers with the same text as Kiln code

Largest raw matches with Kiln:

| Editor file | Kiln file | Shared tokens | What it is |
|---|---|---|---|
| `crates/ens-live/src/live/pe.rs` | `crates/kiln-manage/src/pe.rs` | 170 | Byte-reading helpers and the first lines of a PE header parser |
| `crates/ens-save/src/world.rs` | `crates/kiln-manage/src/catalog/extract.rs` | 126 | GUID text to bytes: strip dashes, check 32 hex digits |
| `crates/ens-live/src/live/process.rs` | `crates/kiln-manage/src/proc.rs` | 124 | `wide_to_string` (UTF-16 to `String` up to the first zero) and import lines |
| `crates/ens-save/src/bytes.rs` | `launcher/src-tauri/src/commands/library.rs` | 112 | RFC 4648 base64 test vectors (`"f"` to `"Zg=="` and so on) |
| `crates/ens-reflect/src/hash.rs` | `native/services/playeranim/blob.cpp` (C++) | 81 | GUID to text: the argument list `b[3], b[2], b[1], b[0], b[5], b[4], b[7], b[6], b[8] ... b[15]`, which is the standard GUID byte order |

The PE helper, side by side:

```rust
// editor, crates/ens-live/src/live/pe.rs
fn u16_at(b: &[u8], o: usize) -> Option<u16> {
    Some(u16::from_le_bytes(b.get(o..o.checked_add(2)?)?.try_into().ok()?))
}
...
if bytes.get(0..2) != Some(b"MZ") { return Err(bad("нет MZ")); }
let pe = u32_at(&bytes, 0x3C).ok_or_else(|| bad("короткий файл"))? as usize;
if bytes.get(pe..pe + 4) != Some(b"PE\0\0") { return Err(bad("нет подписи PE")); }

// Kiln, crates/kiln-manage/src/pe.rs
fn u16_at(b: &[u8], o: usize) -> Option<u16> {
    Some(u16::from_le_bytes(b.get(o..o.checked_add(2)?)?.try_into().ok()?))
}
...
if b.get(0..2) != Some(b"MZ") { return Err(parse_error("no MZ header")); }
let nt = u32_at(b, 0x3c).ok_or_else(|| parse_error("truncated DOS header"))? as usize;
if b.get(nt..nt + 4) != Some(b"PE\0\0") { return Err(parse_error("no PE signature")); }
```

The same `get(o..o.checked_add(N)?)?.try_into().ok()?` idiom appears as closures in `native/plugins/shroudlink/upstream/common/src/file_scan.rs`. Despite its path, that file was added by Kiln in commit `6edb55c3`. `KILN-CHANGES.md` records it as a new integration parser. It is not independent evidence from upstream shroudlink. The rest of each parser follows the PE format's fixed offsets. After these first lines the two parsers differ: they read different fields, return different types and have different error text.

All of these are short, functional and common. We cannot tell independent writing from reuse here. Kiln's repository is public under MIT. Their short, functional nature is not enough to decide provenance or licence compliance.

#### L7. Reference to a reflection type dump

The editor's command-line tool compares its own type extraction with a reference file named `reflection_data.json` (`crates/ens-cli/src/main.rs`, `reflect_verify.rs`, `ens-reflect/src/types_json.rs`). That is the file name kfc-parser uses for its type dump. The name alone does not prove which tool produced the file. The trainer profiles say some type sizes and slots come "from reflection_data.json (build 1287369), not from code".

This file describes the game's types. It is produced by a tool, but it is not the tool's code. The GPL does not normally extend to a program's output about other data. We found no kfc-parser code in the editor. The release README says version 1.0 "no longer uses third-party tools to read the game files", which fits this picture.

### 5. Other observations

- **Shared backup folder name.** The editor stores backups in `Documents\Enshrouded-Backups\enshrouded-editor`. Nicolas Ferreira's editor uses `Documents\Enshrouded-Backups\editor` and `...\servidor`, and Kiln also uses `Enshrouded-Backups`. This is a shared folder convention, not code.
- **History.** The public history starts on 2 December 2026 with version 1.0.0. The README mentions an earlier design ("The look of the program is the same as before"). We did not find or check any earlier versions.

### 6. Limits

- The binary comparison confirms identical embedded assets and resources, with closely matching native samples (the security part above). It does not prove the identity of all native code.
- The follow-up repeated the exact-blob lookup and spot-checked source matches. It did not rerun the token-fingerprint analysis. Those statistics are from the saved original results.
- Token comparison finds matching text, including some renamed copies. A match alone does not establish copying. It can miss code that was rewritten line by line, or translated into another language.
- We had no source for EML-R's own host code, no decompiled XHL source in the comparison, and only the projects listed above. Code from other places would not show up.
- We cannot say whether Keen Games permits the use of its assets.
- Legal effects depend on jurisdiction and on facts we do not have. This is not legal advice.

*The Kiln team*
