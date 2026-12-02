Date: 2026-12-02. Technical notes behind [the report](/security/reports/cykelfar-waypoints-1-0-2). Every result is from **static analysis**: nothing from the mod was
executed, loaded into a runtime, or built.

## 1. Subject

| Item | Value |
|---|---|
| Mod | "Coordinates & Auto Markers" by cykelfar, id `cykelfar.waypoints`, version 1.0.2 |
| Nexus | Enshrouded mod 459, file id 3130 "Cykelfar.Waypoints 1.0.2" (MAIN, primary), uploaded 2026-12-02 12:01:37 UTC |
| Archive | `Cykelfar.Waypoints 1.0.2 459 1.0.2 2026-12-02T12-01Z FAw1Xj5lX.zip`, 30,749 bytes |
| Archive sha256 | `84accd28b7e6e08814e412524b0376d139875029b1879ca30ca0bfa6e78923d1` (independently recomputed) |
| DLL sha256 | `2a918096f55decab8834cf39fafd89fc30060feb229005241f24883b49258f27` |
| DLL sha1 / md5 | `161684a9416483955e3ac0eac12c9fb93a8382db` / `659c7e07c9f1bb0584e7d53ae7632d89` |
| Assembly | `CykelfarWaypoints` 1.0.2.0, MVID `f1c20155-d24f-4f78-bd75-c621c39b79ae`, target `.NETCoreApp,Version=v10.0` |

## 2. Method (static only)
- ZIP parsed byte by byte (Python `-I`, paths as arguments): local headers, central directory, EOCD, gaps, extra
  fields, attributes, per-entry sha256, compared with the extracted copy.
- PE/CLI headers, sections, overlay, data directories, debug directory, Win32 resources, metadata heaps (`#US`,
  `#Strings`) via `pefile` plus a small metadata reader.
- Managed metadata inventories with a static managed-metadata inspector: assembly, references, every TypeDef,
  MethodDef, MemberRef, call edge, field access and P/Invoke row; coverage reported "complete".
- Saved full decompilations to C# and IL (earlier analyst recorded ILSpy 11.2, `ilspycmd`), without and with Kiln's public reference
  assemblies. ILSpy statically reads metadata and IL, not by running the assembly. This pass used the saved
  decompilations and verified their IL body sizes/opcodes against a fresh metadata inspection; ILSpy was not rerun.
- Kiln API semantics from Kiln docs and source at Kiln 0.2.0-dev.32.10.
- Nexus public GraphQL (no key, generic User-Agent). Hash lookups only, no upload.
- Chrome: Google help pages, Chromium `download_file_types.asciipb` and its README, and `generated_resources.grd`.
- Adversarial recheck: recomputed both SHA-256 values and sizes, verified all four archived files against the extracted
  copies, and repeated static metadata/CIL inspection against the DLL. REA evidence IDs:
  `ev_d7ada3a7c894221317c2426b0789a537b50e17fbd8e1b92fd5ffe172b414a930` (artifact),
  `ev_02a8a31e11e61be0ea3e70709e0cb3b7de9474901c3b567597c919b825ec8cd3` (members),
  `ev_45b9ef72c11b20fffa48ff1de8fa632177143c938de991f4a970d0efb98534b6` (native boundaries).
  All 256 file-backed bodies match the saved IL by RVA, size and opcode census; raw IL hashes also match the DLL.
  The other 8 MethodDefs are P/Invoke declarations. The 372 MemberRefs reduce to the same 281 distinct type/member
  names. Inspected both static constructors, all event registration paths, file calls,
  clipboard call sites and log calls. Rechecked Kiln source at commit `d9ff8eb8e08777b24e7588d2db6824d380cf7f6c`.
  No target code or earlier analyst script was executed in this recheck.

## 3. Archive integrity

| Entry | Size | Compressed | CRC32 | sha256 |
|---|---|---|---|---|
| `cykelfar.waypoints/CykelfarWaypoints.dll` | 61,952 | 28,060 | `2e420b75` | `2a918096f55decab8834cf39fafd89fc30060feb229005241f24883b49258f27` |
| `cykelfar.waypoints/kiln.mod.json` | 595 | 354 | `b38d2d0e` | `75ccb719af886f8db34f96c75ca089129ae123e554e9064a505fefccf1fb4e53` |
| `cykelfar.waypoints/LICENSE` | 1,066 | 636 | `ffa88e67` | `31c9a892978b1999371d15593c2e161c1b7c995a6730f74a7743722494095638` |
| `cykelfar.waypoints/README.md` | 2,202 | 1,121 | `77c2479b` | `9ed582426ab9cd4c6d65d83146591b6a5c356fa3b83e7f527b161235b7b2e68a` |

- Exactly 4 local headers, 4 central-directory entries, 1 EOCD. Local entries are contiguous from offset 0 (gaps 0),
  the central directory follows the last entry directly (offset 30,417), EOCD at 30,727, 0 trailing bytes, no comment.
  **No gaps, appended bytes or extra archive entries found.**
- All names are under one top folder; no absolute path, `..`, backslash or drive letter; local names equal central names.
- No extra fields, no encryption, no data descriptors; deflate. Made by MS-DOS/FAT, external attributes 0 (no Unix
  modes, symlinks, hidden or system flags).
- DOS timestamps (local, no zone): DLL, manifest and README 2026-12-02 12:55:14; LICENSE 2026-11-30 23:04:20.
- The extracted copy is byte-identical to the archive entries. The archive size equals Nexus `sizeInBytes` for file 3130.
  Nexus also matches the file name/version and upload metadata. No trusted upstream hash was obtained, so this
  recheck establishes the supplied bytes' identity, not independent proof of their download provenance.

Text files (read as data):
- `kiln.mod.json` (CRLF): id, version 1.0.2, MIT, `apiVersion` 0.2.17, `side` both, `clients` none, `entryAssembly`
  CykelfarWaypoints.dll, `kilnBuild` 0.2.0-dev.31+20261124.bc7f3b7 (created 2026-11-24T01:50:12Z). No
  `advanced`/`native`, `steamMessages`, `dependencies`, `exports` or `boot`. `bc7f3b731b3d` is a real Kiln commit dated
  2026-11-23T20:50:12-05:00, which is the stamp's `created` exactly, so the build stamp is consistent with the stock
  Kiln SDK.
- `README.md`: features, data path `<Enshrouded>\kiln\data\cykelfar.waypoints\waypoints.json`, known limits, links
  to the Nexus page and the wiki map only. `LICENSE`: standard MIT, "Copyright (c) 2026 cykel-far".
- **No embedded instructions or prompt-injection text** anywhere (manifest, README, LICENSE, DLL strings).

## 4. DLL metadata
- PE32 DLL, IL-only (CLI flags `0x1`), AnyCPU, no native entry point, no ReadyToRun or mixed mode. The only native
  import is `mscoree.dll!_CorDllMain`, the standard .NET stub.
- Sections `.text` (raw-section entropy 5.70), `.rsrc` (3.24), `.reloc` (0.08); **no overlay**. No packing or encryption found.
- Win32 resources: `RT_VERSION` only (description, version 1.0.2.0, ProductVersion
  `1.0.2+dd33fd5d77ffea2735a59c3e0b21bda6a829c3bf`).
- Debug directory: one `REPRO` entry (deterministic build), no PDB path; TimeDateStamp `0xa33b79a0` is the
  deterministic hash, not a date.
- **Signing: no Authenticode signature (security directory 0) and no strong name.**
- **No managed resources**, no module initializer (`<Module>` empty), no entry point, no `UnverifiableCode`, **no
  pointer types in the IL**. ILSpy writes `AllowUnsafeBlocks=True` into every project it generates; it is not evidence
  of `unsafe` code.
- Table counts: TypeDef 25, MethodDef 264, Field 132, MemberRef 372, TypeRef 153, ModuleRef 2, ImplMap 8, FieldRVA 4,
  AssemblyRef 17.
- AssemblyRefs (complete): System.Runtime, System.Collections, System.Collections.Concurrent, System.Linq,
  System.Text.Json, System.Text.RegularExpressions, System.Numerics.Vectors, System.Runtime.InteropServices,
  Kiln.Api, Kiln.Ui, Kiln.Markers, Kiln.Gameplay, Kiln.Spawn, Kiln.Items, Kiln.Client, Kiln.World, Kiln.Players.
  **Absent:** System.Net.*, System.Diagnostics.Process, Microsoft.Win32.Registry, System.Security.Cryptography,
  System.IO.Compression, System.Reflection.Emit, System.Runtime.Loader, Kiln.Network, Kiln.Chat, Kiln.Commands.
- FieldRVA blobs (all four, decoded): `int[] OldToNew {4,6,1,4,2,5,0,4}`; `uint[] MapRgba` (8 pin colours);
  `char[] {',',';',':','-',' '}`; `char[] {'\n','\r'}`. Each field name contains the blob's SHA-256 hex digest.
  Three names are exactly 64 hex characters; the newline field has an extra `2` suffix and an `Align=2` storage type.
  All four byte arrays and digest names were checked against the DLL; they are not unexplained payloads.
- `#US`: 249 literals (4,239 chars). All are UI text, log messages, icon aliases, palette names, data path parts
  (`kiln`, `data`, `cykelfar.waypoints`, `waypoints.json`, `.tmp`, `.bad`), rule defaults (`LootChest gold`,
  `LootChest silver`, `LoreText`, `Creature`), `cykelfar.waypoints.open`/`F6`, record ToString pieces and one regex.
  The only web text is the hint "…paste coordinates from enshrouded.wiki.gg/wiki/Map", which is never used as a URL.
- Raw ASCII/UTF-16 scan of the whole DLL for URLs, IPs, exe/bat/ps1, cmd, powershell, discord, steam, wallet, leveldb,
  Local Storage, Login Data, Cookies, AppData, token, password, webhook, pastebin, telegram, Process, Socket, Http,
  Dns, Registry, Assembly.Load, Activator, Emit, FromBase64, Aes, Crypt, GZip, Deflate, Timer, Thread, ShellExecute,
  LoadLibrary, VirtualAlloc, WriteProcessMemory, SetWindowsHook, SendInput, SetClipboard, EmptyClipboard. Hits:
  `1.0.2.0` (the version) and `GetWindowThreadProcessId`/`get_ProcessId`/`get_ProcessPath`/`processId` (section 6).
  **No network destinations or unexplained encoded blobs found.** The wiki-map hint is a web address, not a network call.

## 5. Code inventory
- Types: `WaypointsMod` (the mod) with nested `Waypoint`, `AutoRule`, `SavedData` (JSON POCOs), records `Me`, `Held`,
  `Opened`, `Pasted`, `Pin`, class `Pending`, the lambda holders `<>c` + nine `<>c__DisplayClass*`, and
  `<PrivateImplementationDetails>`, `<Module>` and three compiler-generated static-array layout structs.
- 264 MethodDefs with 20,741 bytes of IL. The mod's own methods (IL bytes): UpgradeRules 1000, Label 239,
  LoreItemRule 64, EnemyLoreRule 64, DefaultRules 213, IconIndex 29, OnLoad 411, OnPre 73, NumberField 282,
  SaveLater 29, PositionLine 172, OnInteraction 394, OnPickup 383, StepPending 191, ReadInside 181, Words 10,
  HasAll 32, KindOf 68, InBase 28, Matches 143, DrainOpened 288, Near 35, AddAuto 776, get_Rules 32, DrawAuto 1782,
  AddRule 200, OnFrame 750, Flat 43, FormatDistance 106, DrawScreen 185, DrawWaypointsTab 1287, DrawSettings 457,
  AddFromFields 114, AddHere 69, Add 28/290, ParsePaste 251, FirstLine 98, ColorCombo 95, DrawPaste 1017,
  CheckCtrlV 133, ReadClipboard 86, TryNumber 34, Load 187, Save 114, WritePins 186, SyncPins 628, SetPin 191,
  Clip 90, IconFor 630, Problem 35, .ctor 217, .cctor 799, plus 2 lambdas and 8 extern P/Invoke stubs. The other 201
  are accessors, record members and lambda bodies.
- Opcode census: **no `calli`, `localloc`, `cpblk`/`initblk` or pointer loads/stores**. The 37 `ldftn` are
  delegates, and every target is in the call graph.
- `.cctor` (checked in IL) only builds the palette, name arrays, OldToNew, `JsonSerializerOptions{WriteIndented}`,
  the data path, the regex, DimText and MapRgba. The other static constructor, `<>c..cctor`, only creates the
  compiler-generated singleton used by lambdas (IL RVA 0x7405). `<Module>` has no methods.

### External references (281 distinct type/member names across 372 MemberRef rows)

| Call | Only caller(s) |
|---|---|
| File.Exists / ReadAllText / Copy | Load |
| Directory.CreateDirectory, File.WriteAllText / Move | Save |
| Environment.ProcessPath, Path.GetDirectoryName / Combine | .cctor (data path), Save |
| Environment.ProcessId | CheckCtrlV |
| Marshal.PtrToStringUni | ReadClipboard |
| JsonSerializer.Deserialize<SavedData> / Serialize | Load / Save |
| Type.GetTypeFromHandle, Type.op_Equality | compiler-generated record EqualityContract/Equals |
| P/Invoke GetAsyncKeyState, GetForegroundWindow, GetWindowThreadProcessId | CheckCtrlV |
| P/Invoke OpenClipboard, GetClipboardData(13), GlobalLock, GlobalUnlock, CloseClipboard | ReadClipboard |
| ReadClipboard | DrawPaste (Paste button), CheckCtrlV |
| CheckCtrlV ← DrawWaypointsTab ← DrawScreen | DrawScreen is only passed to Ui.Screen |

There is no Assembly.Load*, Activator, Type.GetType(string), MethodInfo.Invoke, DynamicMethod, Expression.Compile,
timer, thread, Task.Run, environment-variable read, special-folder read, Process, registry or network call.

Kiln calls (complete): Mod.Context/Log; ModContext.Tick.Pre/Info; Events.On (RenderFrameEvent,
InteractionResultEvent, ItemPickupEvent); Ui.Screen, UiScreen.Toggle, UiDraw (tabs, inputs, buttons, combos,
KeyPressed); KeyBindings.Register; Gameplay.Enable; Client.LocalPlayer; World.TryGetPosition; Spawn.Inspect/Template;
Items.Read/Get; Players.Find(..).IsInBase; Markers.Set/Remove; Markers.Icons.IsReady/Resolve/All;
RenderDraw.Text/Arrow; WorldDraw.ToScreenClamped/Marker/Label/DistanceTo; Logger.Info/Warn.

P/Invoke (complete): user32 GetAsyncKeyState, GetForegroundWindow, GetWindowThreadProcessId, OpenClipboard
(SetLastError), GetClipboardData, CloseClipboard; kernel32 GlobalLock, GlobalUnlock. There are no write or hook APIs
(no SetClipboardData, EmptyClipboard, SetWindowsHookEx, SendInput, LoadLibrary, VirtualAlloc, WriteProcessMemory).

## 6. Capability review
- **Network:** no direct use found. No System.Net, Kiln.Network channels or SteamMessages, Markers.Send,
  Client.OpenUrl, chat or commands. No Mods.Send inter-mod messages either. This does not describe Kiln's own
  connection/handshake traffic.
- **Processes/shell:** no launches. Environment.ProcessPath and ProcessId inspect the current process only.
- **File system:** one file, fixed at type load:
      DataRoot = Path.Combine(Path.GetDirectoryName(Environment.ProcessPath) ?? ".", "kiln", "data");
      DataFile = Path.Combine(DataRoot, "cykelfar.waypoints", "waypoints.json");
  Load reads it; after a read/deserialization failure it attempts to copy it to `.bad`. Save creates the folder,
  writes `.tmp`, then calls `File.Move(tmp, DataFile, overwrite:true)`. On the client that is normally
  `<Enshrouded>\kiln\data\cykelfar.waypoints\`; if ProcessPath has no usable directory, it falls back to `.`.
  No browser, Discord, Steam or wallet file calls, no directory listing, no other mod's files. These are the direct
  System.IO calls; Logger.Info/Warn also write through Kiln's logger. SavedData includes waypoints, rules and
  settings, not just positions. System.Text.Json uses concrete POCOs without polymorphic type selection. That is
  not an input-validation guarantee: file size and collection counts are not capped, and null or malformed values
  can break later code. Map labels have control characters stripped and are cut to 128 UTF-8 bytes (Clip).
- **Registry, dynamic code, obfuscation:** no use found. Names are readable. The only explicit Type calls are
  GetTypeFromHandle/op_Equality for generated record equality, not reflection by string or invocation of hidden code.
- **Custom clipboard reader:** `ReadClipboard` requests CF_UNICODETEXT only. It is called (1) when the Paste button is clicked and
  (2) from CheckCtrlV:
      flag = (GetAsyncKeyState(17) & 0x8000) != 0 && (GetAsyncKeyState(86) & 0x8000) != 0;
      if (flag && !_ctrlVDown) {
          GetWindowThreadProcessId(GetForegroundWindow(), out var processId);
          if (processId == (uint)Environment.ProcessId) {
              string text = ReadClipboard();
              if (text != null && ParsePaste(text) != null)
                  _paste = text.Length > 1000 ? text.Substring(0, 1000) : text;
          } }
      _ctrlVDown = flag;
  Kiln runs a screen's draw callback "on the game's render thread every frame while the window is open"
  (docs/kiln/ui.md), and the tab body draws only while that tab is selected. So the mod checks only Ctrl and V, and
  only then. The custom Ctrl+V path reads on a newly observed chord while the foreground window belongs to the
  game process. This is polling, not a key-down event tied to a focused field: a held chord can be newly observed
  when this tab starts drawing. It retains text only if ParsePaste accepts it; the Paste button does not require valid coordinates.
  Marshal.PtrToStringUni reads the full clipboard string with no length argument. CheckCtrlV calls ParsePaste on
  that full string BEFORE truncating `_paste` to 1,000 UTF-16 code units. The UI's 1,024 limit is UTF-8 bytes, not
  a bound on the initial clipboard read or parse. The regex has no explicit timeout. Its pattern is
  `x\s*[:=]\s*(?<a>-?\d+(?:\.\d+)?)\s*[,;]?\s*y\s*[:=]\s*(?<b>…)(?:\s*[,;]?\s*z\s*[:=]\s*(?<c>…))?` (case-insensitive).
  No runtime performance or ReDoS test was done.

  `_paste` is not a SavedData field. DrawPaste saves a parsed waypoint after either the button OR Enter
  (UiKey 10), without a paste-box-focus requirement. ParsePaste takes the first non-empty line before the match,
  or after it if none precedes it, as the name. Add persists that name, X/Z/optional height and selected display
  options. No call logs the whole `_paste` string. However, a pasted NAME can reach the log:
  DrawPaste → Add → Save/WritePins → SyncPins → failed SetPin result → Problem → Log.Warn.
  SyncPins emits `map pin "<name>" not set: <reason>` (IL offsets 0x0217–0x0235). Marker limits can cause such a
  refusal (managed/services/Kiln.Markers/Markers.cs:13–15,26–27). For example, after adding a paste with
  `private note` on its first line and `x:1,y:2` on the next, a Full marker refusal can log `private note`.
  This path was traced statically, not executed. The former claims "no clipboard text in logs" and
  "game data only" were too broad.

  **Normal text-field paste is an additional path through Kiln.** Ui.InputText/InputMultiline forward to ImGui
  (`managed/services/Kiln.Ui/Ui.cs:111–125,492–505`; `native/services/ui/draw_slots.h:125–129,212–216`).
  ImGui accepts Ctrl+V or Shift+Insert in focused editable fields (`native/third_party/imgui/imgui_widgets.cpp:5215,5333–5361`),
  then calls its clipboard reader (`imgui.cpp:16289–16310`). This works beyond the Waypoints tab, without the mod's
  coordinate filter, and pasted rule/settings values can be saved just like typed edits. The two-call-site claim
  therefore applies only to the mod's custom ReadClipboard method, not all paste behavior of its UI. The custom
  polling itself checks only Ctrl/V; Kiln's widgets handle normal text-entry keys. ImGui also implements ordinary
  copy/cut, so the absence of clipboard-write APIs in this mod's P/Invoke list is not a claim that its text widgets
  cannot copy text to the clipboard (imgui_widgets.cpp:5312–5331).
- **Native:** only the 8 stubs; Marshal is used once; no unsafe code.

## 7. Feature map and Kiln semantics

| Feature | Code | Kiln API |
|---|---|---|
| F6 window | OnLoad | KeyBindings.Register("cykelfar.waypoints.open","F6"), Ui.Screen(780x580, CloseOnEscape) |
| HUD coordinates | OnPre, OnFrame | Tick.Pre, Client.LocalPlayer, World.TryGetPosition, RenderFrameEvent, RenderDraw.Text |
| Paste / type / save here | DrawPaste, CheckCtrlV, ParsePaste, AddFromFields, AddHere, Add | UiDraw + P/Invoke |
| Map pins | WritePins, SyncPins (every 60 ticks), SetPin, IconFor | Markers.Set(MarkerSurface.Map, NativeTooltip, falls back to None), Markers.Remove, Markers.Icons |
| World markers, edge arrows | OnFrame | WorldDraw.ToScreenClamped/Marker/Label/DistanceTo, RenderDraw.Arrow |
| Auto waypoints | OnInteraction, OnPickup, StepPending, ReadInside, DrainOpened, Matches, AddAuto | Gameplay.Enable, InteractionResultEvent, ItemPickupEvent, Spawn.Inspect/Template, Items.Read/Get, Player.IsInBase |
| Recently opened, rules | DrawAuto, AddRule | UI only; in-memory list of the last 8 |
| Persistence | Load, Save | System.IO (not Context.DataDirectory) |

- Gameplay events are filtered to the local player: OnInteraction requires a non-None local player,
  `e.Accepted && e.Guest == Client.LocalPlayer`; OnPickup requires a non-None local player,
  `e.Receiver == Client.LocalPlayer` and a non-None Source. InBase suppresses automatic addition in DrainOpened;
  the Recently opened UI still lists those interactions and can manually add them. Events are only
  read, never cancelled, and Gameplay.Inject is never called. They are server-world events, so auto waypoints only
  work for a host, as the README says.
- Items.Read reads the opened container at the interaction and again 30 ticks later; it is read-only.
- Markers.Set is the player's own client-side, session-only marker (docs/kiln/services/markers.md: "Set, Remove and
  Clear are client-side"). Markers.Send is not used. Kiln refuses the fast-travel icons on the map.
- kiln.log lines record auto-waypoint names (including user-editable rule names), object templates, X/Z and item
  names, plus icon diagnostics. Failed map-pin results also log waypoint names, which can come from pasted text.
- **No unexplained behavior found:** methods map to features or their plumbing (save migration in UpgradeRules,
  palette, icons, logging). This is a static-review conclusion, not proof of absence of all defects.

**What Kiln protects (docs, 0.2.0-dev.32.10):** mods are **not sandboxed**.
- services/net-steam-messages.md: "Mods run with full trust in the game's process".
- modding/manifest.md: the steamMessages opt-in is "a declaration for trusted mods, not a sandbox".
- modding/tiers.md: a native plugin "runs in the game's process with no check".
- The per-mod collectible AssemblyLoadContext (architecture.md) exists for unload and hot reload, not isolation.
- "advanced"/"native" gates only Kiln's hook, symbol and raw-memory APIs, and KILN125 is a build-time info hint.
  Neither restricts .NET or P/Invoke.
- The default handler-fault policy disables a mod after 5 faults in 60 seconds and is configurable
  (managed/Kiln.Host/Mods.cs:21–27). That is for stability, not security.
- The launcher's Nexus install (launcher/catalog.md) checks that the file belongs to the mod page, that sizes and
  sha256 match Nexus's manifest when it has one, and that ZIP entries pass CRC, unsafe-path, symlink and duplicate
  checks. Without a manifest URL, installation can proceed with `no_manifest: true`; a standalone DLL has no
  per-entry manifest comparison either. Download hashing alone is not comparison with a trusted expected hash.
  These are integrity/path checks, not code review (crates/kiln-manage/src/nexus/install.rs:239–309,324–357).
- Context.DataDirectory is `<active data root>/<mod id>` (managed/Kiln.Api/Mod.cs:139–171;
  managed/Kiln.Host/Mods.cs:593). Entry.cs:255 selects the profile's DataDirectory override when present, otherwise
  KILN_PATH_DATA. The reviewed mod ignores this API and derives its own path from Environment.ProcessPath.
- UiKey includes the letter **F**, but no **V** (managed/services/Kiln.Ui/UiLayout.cs:163–212). The former claim
  "no letter keys" was false. KeyBindings supports letter chords too (docs/kiln/ui.md, "Key bindings"). There is no
  public clipboard-read API found in this revision, but native calls are not required for normal text-field paste.

**side both / clients none:** the manifest permits loading on clients and dedicated servers. With no local player
  on a dedicated server, the gameplay handlers return early. UI/key/render APIs are client-only (ui.md). OnLoad
  still reads data, can create or migrate waypoints.json (UpgradeRules → Save), registers handlers and logs. It is
  not literally inert. `clients: none` declares no client installation requirement for this mod (manifest.md
  "Clients"); it does not guarantee admission through every other Kiln/game connection check. The mod registers
  no network receiver for remote input.

## 8. Chrome
Chromium download_file_types.asciipb (main, version_id 70):
- zip: `is_archive: true`, `ping_setting: FULL_PING`, `inspection_type: ZIP`, max_file_size_to_analyze 50 MB.
- dll: `ping_setting: FULL_PING`, Windows `danger_level: DANGEROUS`, `DISALLOW_AUTO_OPEN`, with the comment "Windows
  executable. It can gain control of an executable launched from the same directory".
- README: FULL_PING = "Send full pings and use the verdict". For archives, "If potentially dangerous file types are
  found, Chrome will send a full-ping for the entire file". And "If the Safe Browsing verdict is UNCOMMON,
  POTENTIALLY_UNWANTED, DANGEROUS_HOST, or DANGEROUS, Chrome will show that more severe warning regardless of this
  setting."

Google, "Google Chrome blocks some downloads" (support.google.com/chrome/answer/6261569):
- Dangerous = "Malware…; Deceptive software…".
- Suspicious = "An uncommon or unfamiliar file; A file that may try to evade detection, such as by hiding malware or
  viruses inside archive files like .zip or .rar."
- Unverified = Safe Browsing off; Insecure = HTTP.
- Enhanced protection can send suspicious files to Safe Browsing, where they are "deleted… a short time after
  they're scanned".

"Choose your Safe Browsing protection level" (answer 9890866): Standard warns about downloads "identified as
dangerous"; Enhanced warns "even ones Google didn't previously know about" and does "in-depth scans of suspicious
downloads".

UI strings (generated_resources.grd, freshly checked against Chromium main):
- UNCOMMON: "Suspicious download blocked" / "This file isn't commonly downloaded and it may be dangerous".
- Malware: "Dangerous download blocked" / "This file is dangerous".
- Dangerous type with no better verdict: "This file type isn't commonly downloaded and it may be dangerous".

**Most likely, not established:** an UNCOMMON download warning. The ZIP/DLL policies make a full check eligible;
  they do not establish which check ran for a particular player, with their Chrome version, platform and settings.
  The README also describes fallback handling when checks fail, are disabled or return UNKNOWN. An unsigned DLL
  and a recent upload do not establish Google's reputation score; Nexus download counts are not that score. There
  is no evidence tying this warning to clipboard/key-state imports. No source here establishes that every version
  starts with no reputation or that warnings usually fade with more downloads. The exact warning, verdict and
  cause remain unknown without the player's wording and additional browser evidence. A suspicious warning is
  not necessarily malware, but neither this review nor a scan result proves safety.

  Sources rechecked on 2026-12-02:
  - https://support.google.com/chrome/answer/6261569
  - https://chromium.googlesource.com/chromium/src/+/main/components/safe_browsing/content/resources/download_file_types/download_file_types.asciipb
  - https://chromium.googlesource.com/chromium/src/+/main/components/safe_browsing/content/resources/download_file_types/README.md
  - https://support.google.com/chrome/answer/9890866
  - https://github.com/chromium/chromium/blob/main/chrome/app/generated_resources.grd
  The policy and README were read from the raw.githubusercontent.com/chromium/chromium/main mirror after direct
  googlesource fetches failed. The current policy still reports version_id 70. The five warning strings above were
  freshly verified through GitHub's contents API with its raw response format after the raw-file endpoint was
  rate-limited.

**Nexus (api-router.nexusmods.com/graphql, 2026-12-02):** mod 459 "Coordinates and Auto Markers(Kiln)",
author/uploader cykelfar (member 2930899), Utilities, published, v1.0.2, created 2026-11-30T22:55:01Z, updated
2026-12-02T12:01:37Z, 49 downloads, 1 endorsement at recheck.

| fileId | Name | Ver | Category | Uploaded UTC | Bytes | scannedV2 | DL (unique) |
|---|---|---|---|---|---|---|---|
| 3130 | Cykelfar.Waypoints 1.0.2 | 1.0.2 | MAIN, primary | 2026-12-02 12:01:37 | 30,749 | VERIFIED (scanned 3) | 21 (17) |
| 3005 | Cykelfar.Waypoints 1.0.1 | 1 | ARCHIVED | 2026-11-30 22:50:42 | 29,796 | VERIFIED (scanned 3) | 25 (21) |

The 1.0.2 changelog: Investigation icon fix; colour menu greyed for icons that can't be coloured.
`modFileContents` returned totalCount 0 again. That GraphQL result provides no per-entry list; it does not prove
  that the v3 API exposes no manifest URL. The Nexus file metadata and VERIFIED statuses were independently
  rechecked via public GraphQL; these are Nexus's reported results, not independent malware guarantees.

**Earlier analyst's hash lookups (not repeated or independently evidenced in this recheck):** the notes report
  CIRCL hashlookup returned "Non existing SHA-256" for both files, MalwareBazaar returned Unauthorized, and
  VirusTotal was not used because an account was unavailable. These reported lookup results are not used to
  support the verdict. No file was uploaded as part of this recheck.

## 9. Findings (none malicious)
1. The custom clipboard and key-state P/Invokes serve paste, not general key recording. No evidence establishes
   them as the Chrome/scanner trigger. UiKey has F but not V; normal Kiln text fields already support Ctrl+V and
   Shift+Insert. There is no public clipboard-read function found at the checked revision.
2. The data path is hard-coded rather than using Context.DataDirectory. It bypasses profile-specific data-folder
   separation; profiles in the same installation share the list and settings. This is not evidence of malicious intent.
3. kiln.log records auto-waypoint positions, item names and user-editable names. Failed map-pin updates can log a
   pasted waypoint name. Logs should not be described as containing only game-generated data.
4. Robustness limits: Clip can split a surrogate pair at the cut. DrawPaste reparses a non-empty paste box each
   frame. CheckCtrlV first parses the full clipboard string before truncation, without a regex timeout. No
   performance, denial-of-service or malformed-data resilience test was performed.

## 10. Verdict
No malicious behavior found in the reviewed code. No direct network, process-launch, registry or dynamic-code
  calls were found. Direct file calls use one fixed JSON path and its .tmp/.bad companions; logging is additional
  file output through Kiln. Clipboard access serves paste, both through the custom reader and Kiln's text widgets.
  Parsed names can persist and, on map-pin failure, appear in logs. **Confidence: high in this static capability
  inventory for these hashes**, not a guarantee of safety or correct runtime behavior. **Not covered:** other or
  future versions, runtime testing, performance or malformed-input testing, and an audit of Kiln, the game, .NET
  or Windows. Kiln mods remain full-trust code.
