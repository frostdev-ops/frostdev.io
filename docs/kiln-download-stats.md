# Kiln download statistics

How often each file under `/kiln/downloads/` was downloaded: per day, file, release, country, kind of program, system
and referring site. The numbers are shown in [frostdev HQ](hq.md), the private dashboard, at `https://frostdev.io/hq#kiln`
(`/kiln/stats` sends you there). They used to be a page of their own; since HQ, the collection writes `kiln.json` and
HQ draws it. The collection is one part of HQ's hourly `frostdev-stats` run, beside the site's page views and the
public numbers.

## Where the numbers come from

frostdev.io sits behind Cloudflare, which answers most downloads of the Windows installer and the zips from its cache.
The server never sees those requests, and its nginx keeps no access log for `/kiln/downloads/` and `/kiln/updates/`
(`ops/public-site.nginx.conf`). So the numbers are Cloudflare's: once an hour `stats/kiln-downloads.mjs` asks
Cloudflare's GraphQL Analytics API (`httpRequestsAdaptiveGroups`) for grouped request counts of the zone, for paths
under `/kiln/downloads/` only, and writes them down.

What it asks for, per day: the path, the country, the HTTP status, the User-Agent, whether Cloudflare has verified the
sender as a bot, the referring host, a request count and the bytes sent. It never asks for an IP address.

What it keeps (`/var/lib/frostdev-stats/kiln/days/<day>.json`; before HQ, `/var/lib/kiln-stats`): release, file, country, status (200 or 206), kind of program,
system, referring host, count and bytes. The User-Agent text is reduced to a kind and a system before anything is
written; no User-Agent string is stored or shown. The launcher's update check (`/kiln/updates/<channel>/latest.json`) is counted since 2026-11-30, as a number only: see "Launcher update checks" below.

Cloudflare keeps this data for 31 days on the zone's plan. The first run stores every day it still has; after that
each run asks for the last three days again (today's numbers still grow) and for any earlier day that is not stored as
final. The day files are kept for good, so the page's history grows past Cloudflare's 31 days.

## What a download is

- **A file of a megabyte or more:** the bytes sent, divided by the file's size. A download that was resumed, or
  fetched in parts by a download manager, counts once; one that was given up counts as the part that arrived. Sizes
  come from the release folders (`/opt/frostdev-downloads/kiln/downloads`, mounted read-only), measured again at
  every run. Each stored day keeps the sizes it was collected with, and `sizes.json` remembers the last one, so a
  release that is removed keeps its sizes and a file that is replaced does not change what earlier days counted.
- **A small file, a text file, or a file whose size is not known:** complete answers (status 200). Cloudflare
  compresses text on the way, so its bytes say nothing about how much of a text file arrived.
- **Not counted:** the API reference site (`sdk/api/`), the NuGet feed's index files (`sdk/feed/*.json`; its packages
  are counted), updater signatures (`.sig`), and every answer that is not 200 or 206.

## Who downloaded

`classifyAgent` reduces a User-Agent to one of:

| Kind | On the page | What it is |
|---|---|---|
| `browser` | People | A current web browser. |
| `launcher` | Launcher updates | Kiln's own programs: the launcher fetching its update (`tauri-plugin-updater`), `kilnctl`. |
| `tool` | Tools | curl, PowerShell, NuGet, a download manager. |
| `bot` | Automated | A crawler, link preview or scanner that says so, or that Cloudflare has verified as one. |
| `automated` | Automated | Claims to be a browser nobody runs today. |
| `other` | Automated | No User-Agent, or one nothing here knows. |

A program can send any User-Agent, so these are estimates. Most scripted downloads copy an old browser's string.
`automated` is a browser string years behind the current one (30 Chrome versions or 45 Firefox versions, about
two and a half years each), a Safari before 15, Internet Explorer, or a string that is exactly desktop Chrome's from
110 on but with a full build number, which Chrome itself has not sent since version 101 (other Chromium browsers add
their own name and may send it).

"The current one" is kept in `newest-browsers.json`: the version most counted requests name. A request can claim any
version, so it never falls and rises by one release at most every two weeks; requests that are not counted (refused
ones, other paths, bots) do not take part. In the first week of data about half of all requests were automated: the page leaves them out
until you switch them on.

To see what the classifier does with today's traffic (printed, never stored):

```sh
ssh loothing-vps 'docker run --rm --env-file /etc/frostdev-stats.env frostdev-stats node kiln-downloads.mjs agents'
```

## The view in HQ

HQ's Kiln view (`server/admin/app.js`, `charts.js`) draws `kiln.json`: filters for the time range, release, group of
files, and the four kinds (which are also the key to the colors), the downloads per day with a table view, and the
files, countries, versions, systems and referring sites. Nexus's and GitHub's numbers sit above it. Who can open it,
how it is installed and looked after: [frostdev HQ](hq.md).

Cloudflare counts some requests from a sample when it is busy; the view says so when a stored day has such counts.

- To change how a User-Agent is classified: `classifyAgent` (and `classifyFeedAgent` for the update feed, below) and their tests. Stored days keep the kinds they were
  written with; only days Cloudflare still has can be collected again (delete their files in
  `/var/lib/frostdev-stats/kiln/days/` and start `frostdev-stats.service`).
- Tests: `node --test stats/kiln-downloads.test.mjs` (a stand-in for Cloudflare on 127.0.0.1; nothing leaves the
  machine).

## Launcher update checks

Since 2026-11-30 (`stats/kiln-updates.mjs`) the same collection also counts how often the launcher asked for its update
manifest, `/kiln/updates/<channel>/latest.json`: per day, channel, country, kind of program and system. The launcher asks
once about 8 seconds after it starts and again every 6 hours while it stays open, so a day's count is close to the
number of launcher starts that day. It is a count of requests, not of people: nothing tells two launchers apart.

It comes from Cloudflare's numbers, like the downloads: no IP address, no id and no User-Agent text is asked for or
kept, and nginx still keeps no access log for `/kiln/updates/`. Day files are in
`/var/lib/frostdev-stats/kiln-updates/days/<day>.json` (rows `[channel, country, client, system, requests]`, answered
checks only, and `classified: 2`); the dashboard's file is `active.json` (per day: `launcher`, `channels`, `systems`,
`countries`, `starts`, `startChannels`, `startCountries`, `ours`, `other`, `estStarts`, `inflated`; and `normal`).

### What counts as a launcher check

Since 2026-12-07 only the launcher's updater does (`classifyFeedAgent` in `stats/kiln-downloads.mjs`). Every Kiln
launcher build from 0.2.0-dev.10 on (Cargo.lock has tauri-plugin-updater 2.14.1 in each tagged release; the code in
`launcher/src-tauri/src/selfupdate/` adds no header) sends the plugin's own agent, `tauri-plugin-updater/2.14.1`, and
nothing else, for the update check. That agent is `launcher`. What else asks for the feed:

| Agent | Kind | Why |
|---|---|---|
| `tauri-plugin-updater/<version>` | `launcher` | The launcher's update check. |
| `kiln-build-status`, `kiln-dev`, anything starting `kiln-`, `kilnctl`, `frostdev-` | `ours` | Our own programs: the `/kiln/build` page's poller (`ops/kiln-build-status.py`), the dev TUI's channel line, the launcher's other requests, the release tools. Told apart in `active.json` (`ours`), not counted as launchers. |
| curl, python, wget ... | `tool` | As for downloads. |
| An agent that only says "kiln" or "tauri" | `other` | Not ours and not the updater. |

Until 2026-12-07 every agent saying "kiln" or "tauri" was a launcher check, which counted our own build-status poller:
from 2026-12-01 about 17,000 requests a day (it asked the dev feed on each 5-second loop), against about 2,000 real
checks. The poller now asks once every 10 minutes (`docs/public-pages.md`).

Game starts are classified as before (`classifyAgent`; their agent is `kiln-launcher`).

### Repairing stored days

A day file written under the old rule has no `classified` field. The next collection asks Cloudflare again, once, for
every such day it still has (as it did for days stored before game starts were counted), and writes it with
`classified: 2`; the day files then hold `ours` rows. A stored day from 2026-11-21 on (the dev tool, then the poller) that
carries no marker and that Cloudflare no longer has stays as stored and is `inflated` in `active.json`: HQ draws it
hatched and cut off, leaves it out of every headline, peak and estimate, and says so. Days before 2026-11-21 are not
flagged: nothing of ours read the feed then.

When Cloudflare gives no user agents (the zone's plan, or a field it refuses during a run), no stored final day is
asked again or replaced: an answer without agents cannot be classified, and writing it would lose that day's checks and
game starts.

### Game starts estimated from checks

`active.json` also holds `estStarts` per day and, once there are enough days, `normal`:
`startsPerCheck` = the median, over the last 7 clean days, of that day's game starts divided by its launcher checks, and
its inverse `checksPerStart`. A clean day is over (`final`), not `inflated`, and has at least 50 launcher checks and 50
game starts; the first day with any game start is left out (only launchers that had already updated to 0.2.0-dev.32.3
sent one). `estStarts` = launcher checks x `startsPerCheck`, rounded. It is an estimate, drawn dashed and labelled as
one: checks include the 6-hour re-checks and miss the Nexus Mods build, game starts miss launchers older than
0.2.0-dev.32.3, and the ratio is that of the last days only (it moves while launchers update). HQ's "game starts per
launcher check" chart shows the ratio per day, which is where a counting change such as the poller's shows.

It estimates game starts, not launcher starts: launcher starts are not counted on their own (a check is a start or 6
more hours open), so the re-checks cannot be taken out of the checks. Game starts per check is usually above 1 (the Nexus Mods
build starts games but makes no check, and one launcher start can start the game more than once), so the estimate is
usually above the checks. HQ labels it "game starts, estimated from checks".

### Game starts

From Kiln 0.2.0-dev.32.3 every launcher build (the Nexus Mods build too, which has no update check) sends one
`GET /kiln/game-start/<channel>` each time it starts the game, with the agent `kiln-launcher` and no query, body or
cookie (Kiln's docs/kiln/launcher/app.md, "What the launcher sends"). It is not under `/kiln/updates/` because the
Nexus build may hold nothing that looks like an update feed (Kiln's release check scans for `frostdev.io/kiln/updates`).
nginx answers it 204 without an access log (`location ^~ /kiln/game-start/`, deployed by hand with the rest of
`ops/public-site.nginx.conf`). The same collection asks Cloudflare for `/kiln/game-start/%` in a second query per day
and stores those rows as `starts` in the same day files (same shape). A day stored before (no `starts`) is asked again
once while Cloudflare still has it, then is final as before. A request counts whatever nginx answered short of a
server error (204 once the location is live, 404 before: the launcher never reads the answer). Until that location is
live the path falls to `location ^~ /kiln/`, which keeps the access log: deploy it before a launcher that sends the
count ships. It is the same event as ShroudForge's number, measured in every build, but only launchers of
0.2.0-dev.32.3 or later send it, and a game started from Steam without the launcher sends nothing.

### Against ShroudForge

HQ's lead chart pairs Kiln's game starts with ShroudForge's update checks (`pair()` in `server/admin/versus.js`):
ShroudForge's updater reads a small checksum file of its GitHub release at each game start, so that asset's public
download counter grows by about one per game start (`COMPARE_REPO`, `otherLoaderTotals`); a ShroudForge day is the
difference between the last total collected on that day and on the day before (hourly collection: the last one of a day
is about 23:07 UTC, so its day is shifted by about an hour against Kiln's exact UTC day). The day is counted on the
newest stable release alone, plus any stable release published during it (`otherLoaderDays`): shroudforge.net's build
reads the checksum file of every release each time a build is published, so the sum over all releases jumps on days
with many builds (2026-12-17: 3,086 in the sum, 532 real). Days stored before 2026-12-18 name only the newest stable
release; a day on which it was replaced reads the old one's counter from a later total and is marked `approx`. Days are paired by name from
the first day with a Kiln game start; a day without a ShroudForge number is not drawn. Each side's 7-day peak is the most
of the last 7 finished days; today is drawn pale and has no peak. The ratio line is Kiln's peak over ShroudForge's.
Caveats on the page: Kiln's starts miss launchers older than 0.2.0-dev.32.3 and starts made straight from Steam;
ShroudForge's counter also counts manual or bot downloads of that file; players who run ShroudForge mods through Kiln
skip ShroudForge's own check.
