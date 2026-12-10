# frostdev HQ

`https://frostdev.io/hq` is the owner's private dashboard for everything behind the site: Kiln's downloads, Crucible's
moderation (Kiln's modpacks), Glaze's numbers and its gallery's review queue, and the public site's page views. Google sign-in
(and optional GitHub sign-in for members or one explicitly linked admin) lands here. It replaced the
gallery dashboard at `/glaze/admin` and the Kiln statistics page at `/kiln/stats`; both addresses send the browser to
HQ (a review email's `#looks/<id>` still opens that Look).

Other Google or GitHub accounts can be given a Kiln-only HQ (Members, below): the owner sees everything, a member sees only the
sections listed for them.

`/admin` on frostdev.io is Rimeward's own admin (users, settings, monitors; the app behind nginx's `location /`), so HQ
has its own path and links there instead. Rimeward has its own accounts and sign-in.

## What it shows

| View | Address | From |
|---|---|---|
| Overview | `/hq#overview` | Everything below in tiles; what needs you; the health of the collections, mail, submit limits and the mod blocklist |
| Kiln · Downloads | `/hq#kiln` | `kiln.json` (Cloudflare, [Kiln download statistics](kiln-download-stats.md)), Nexus and GitHub from `public.json` |
| Kiln · Active users | `/hq#active` | `active.json` (Cloudflare, [Kiln download statistics](kiln-download-stats.md)) and `kiln.json`. Lead: Kiln's game starts (Kiln 0.2.0-dev.32.3 on) against ShroudForge's public update-check counter on GitHub, on one chart (bars per day, a 7-day peak line each, the Kiln/ShroudForge ratio on a right axis; `server/admin/versus.js`). Then, for a range of 14 days, 30 days or all: the launcher's own update checks with game starts estimated from them, game starts per day and by channel, launcher self-updates by system, the top 10 countries by game starts, and game starts per launcher check. Below: the older checks-plus-Nexus-estimate view (two numbers, a ring, both trends and when the lines would meet) |
| Kiln · Crucible | `/hq#crucible` (`#kiln/crucible` too) | Crucible's local admin API through `/hq/api/crucible/...` (below) |
| Kiln · Requests | `/hq#requests` | The request list `REQUESTS.md`, synced from the owner's PC, with Approve, Decline and Later on what waits (Requests, below) |
| Kiln · Runner | `/hq#runner` | Your disposable x86 lab/build VM, budget, SSH key and runner-only API tokens (Runner, below) |
| Kiln · Notices | `/hq#notices` | Kiln's static status feed (`KILN_STATUS_DIR/feed.json`, served at `/kiln/status/feed.json`): read-only `latest`/`packs`, announcement banners and `pollSeconds` |
| Glaze · Numbers | `/hq#glaze` | `public.json` (Chrome Web Store, Firefox Add-ons, GitHub releases) and the gallery's own records (`/hq/api/glaze`) |
| Glaze · Mods, Looks | `/hq#glaze/mods/<filter>/<id>/<hash>`, `/hq#glaze/looks/<filter>/<id>` | The gallery review, unchanged ([Looks gallery](looks-gallery.md), Admin dashboard) |
| Glaze · Reports | `/hq#glaze/reports/<filter>/<ref>` | Diagnostic reports students send from Glaze (`/hq/api/glaze-reports`, below) |
| Glaze · Activity | `/hq#activity` | The audit log of every decision |
| frostdev.io · Page views | `/hq#site` | `site.json` (Cloudflare) |
| frostdev.io · Security requests | `/hq#security` | The review requests sent from frostdev.io/security (`/hq/api/security`, below) |

### What is never counted

Glaze promises "No product analytics, tracking pixels, session replay or engagement reporting to Frostdev" and "No
invisible audience" (`src/pages/glaze/privacy.astro`), and the Looks gallery "records nothing about which Looks you
view" (`src/pages/privacy.astro`). So:

- no path naming Glaze (its pages, guides, gallery, APIs; also percent-encoded) is counted in the page views, not even
  as a total or in the counts of skipped requests (`stats/site-pages.mjs`, `isGlaze`);
- nothing from Glaze itself: no update checks (`/projects/glaze/appcast.xml`), mod blocklist or "Use in Glaze" fetches;
- Glaze's numbers are only what the stores and GitHub show anyone, and the gallery's records of submissions.

Rimeward's application (sign-in, dashboards, share links under `/s/`) is not counted either: only the pages of the
built static site (`/opt/frostdev-public/current`, mounted read-only) and the Kiln SDK's API reference count, so no
account route or link token is ever stored. The page-view collector requires the built site and leaves excluded
requests out of its stored rows and skipped counts.

## How it works

```
Cloudflare GraphQL, GitHub, Nexus, AMO, Chrome Web Store
        │  once an hour (frostdev-stats.timer)
        ▼
frostdev-stats (Docker, one run) ── /var/lib/frostdev-stats/{kiln,site,public}/  day files, kept for good
        │
        └─ /var/lib/frostdev-stats/out/{kiln,site,public,status}.json
                 │ mounted read-only at /stats
                 ▼
glaze-gallery (Docker, 127.0.0.1:8788) ── /hq: Google/GitHub sign-in, the gallery review, /hq/api/stats/<name>
        ▲
nginx: location = /hq and ^~ /hq/ (ops/public-site.nginx.conf)
```

- `stats/collect.mjs`: one collection, three parts that run on their own: `kiln-downloads.mjs` (Kiln's downloads),
  `site-pages.mjs` (page views) and `public-numbers.mjs` (stores, GitHub, Nexus). A part that fails leaves the others'
  numbers fresh, records why in `status.json` and makes the run exit 1. `node collect.mjs render` writes the JSON again
  from what is stored, asking nobody.
- The page views use the same Cloudflare questions and the same kinds of program as Kiln's downloads (people, tools,
  automated), measured against the same record of the newest browsers. Programs that are not a person keep no system
  or referrer. `site.json` holds the last 120 days; the day files stay.
- The public numbers keep the latest answer of each source per day in `public/<day>.json`, so the tiles grow trend
  lines. GitHub's open issue count includes pull requests. The Chrome Web Store has no API: the count comes from its
  listing page and is reported as an error when the page stops saying it.
- `server/gallery-admin.mjs` serves HQ: the sign-in, the session, the review (unchanged), who may use what
  (`server/hq-access.mjs`, Members below), Crucible's admin routes
  (`/hq/api/crucible/...`, above), Kiln's request list (`GET /hq/api/requests` and `POST /hq/api/requests/decision`,
  Requests below), `GET /hq/api/stats/<name>`
  (only `kiln`, `site`, `public` and `status`, read from `STATS_DIR`) and `GET /hq/api/glaze` (counts by status, the
  last 30 days' submissions and how they ended, the review models' cost over those days, today's review allowance,
  whether review mail is on). The page is `server/admin/` (`index.html`, `style.css`, `app.js` for the shell and
  views, `charts.js`, `gallery.js` for the review, `crucible.js` for Crucible, `requests.js` for the request list, `notices.js` for Kiln notices, `security.js` for security requests, `reports.js` for Glaze reports, `viewer.js`); no inline script or style, no outside resources.
- Chart colors are fixed per kind of program and were checked with the dataviz palette validator for the dark
  surface: people `#139fd2`, launcher updates `#d95926`, tools `#9085e9`, automated `#c98500`.

## Requests

`/hq#requests` shows Kiln's request list, the hand-kept `/mnt/Dongus/kiln-wave/REQUESTS.md` on the owner's PC, one card
per request: title, who asked and where (GitHub, Discord or Nexus; `kiln#NNN` and `GH #NNN` link to the issue), the date,
a status chip and the full text, collapsed. Tabs count each status (Waiting for the owner first, the default), a search
box narrows them, newest first. The rail and the overview show how many wait for the owner (less those decided in HQ and
on their way to the file). Requests are added and edited in the file; the owner can also decide them here (Decisions,
below), and the file stays the record: HQ never edits it, the owner's PC does.

- **Sync.** `ops/requests-sync.sh` copies the file to loothing-vps as
  `/var/lib/frostdev-stats/out/requests/REQUESTS.md` with `meta.json` (the file's own modification time), each written to
  a temporary file and moved into place, over ssh (`loothing-vps`, BatchMode). `ops/requests-sync.sh --install` puts the
  script in `~/.local/share/frostdev-hq/` and three user units in `~/.config/systemd/user/`:
  `frostdev-requests-sync.path` (a sync whenever the file is written), `frostdev-requests-sync.timer` (every 10 minutes,
  the fallback) and `frostdev-requests-sync.service` (the oneshot both start). Check with
  `systemctl --user status frostdev-requests-sync.path frostdev-requests-sync.timer` and
  `journalctl --user -u frostdev-requests-sync.service -n 5`. "Updated … ago" on the page is the upload's time, so more
  than half an hour means the sync stopped (the page says so).
- **Parsing** (`server/requests.mjs`, on the server, kept until the file changes): in the "Waiting for the owner",
  "Picked by the owner" and "Done" sections (and the bullets above them) every top-level bullet is a request, as is a
  sub-bullet with its own `[TAG]`; a plain paragraph there is a note. Any other `## heading` is one request with its lines
  as text, except lines starting with a `[TAG]` or `(<date>, …)`, which are requests of their own. The owner's answer and
  decision logs (`Owner's answers …`, `OWNER DECISIONS`, `OWNER PICKS`) are one card each, with the same exception.
- **Status**: the first `[TAG]` with a status word (or a heading's ` — PICKED UP …` / `: APPROVED …`), its earliest word
  winning; then clear phrases in the text (the last one wins, as notes are appended); then the section. Waiting for the
  owner: `OWNER CALL`, `OWNER:`, `PROPOSED`, `NEW, owner picks`, `owner to pick`, `NEED OWNER OK`, "Owner decides", and
  anything with no decision. Owner OK / picked up (with the lane and Kiln or mod version when named): `OWNER OK/GO/YES/
  PICK/RULE`, `HTR PICK`, `PICKED UP`, `APPROVED`, `QUEUED`, `PRIORITY`, `BLOCKED`, the 11-28 lane codes (`[A4 …]`,
  `[LL …]`), "sent to work-…", "lane x-y", "standing go". Done / shipped (with the version): `DONE`, `FIXED`,
  `PUBLISHED`, `MERGED`, `COVERED`, "shipped in". Declined / not now: `CLOSED`, `DROPPED`, "not planned", and put off
  (shown as "Later / not now"): "later, maybe", `LATER via HQ`. Other: notes, the decision logs and tags with no status
  word (`[ROUTING …]`). Nothing is dropped: every line of the file is in some card.
- **Private.** The file names players, Discord message ids and internal notes. It is served only by
  `GET /hq/api/requests` behind HQ's sign-in (the same session check as every HQ route; `401` without it), from the
  statistics folder the container mounts read-only; `/api/stats/` does not serve it and nginx serves nothing from
  `/var/lib/frostdev-stats`. The page puts every string in as text; only bold, code, https links and issue numbers become
  elements.
- **Ids.** A card's id is a hash of the words that name it: its first line (or heading) as plain text, without its
  leading `[TAG]`s or a heading's status suffix; not its section, status or later lines. Retagging an entry, moving it
  to another section and adding notes below it keep its id; rewording its first line gives it a new one. Entries named
  alike get `-2`, `-3` … in file order.

### Decisions

A request that waits for the owner, is put off ("later, maybe", `LATER via HQ`) or has no known status has three
buttons: **Approve**, **Decline** and **Later** (not Later when it is already put off). Picked, done and declined
requests have none, nor do notes and the owner's decision logs. One click decides: the card says "Approved, being added
to the list." at once, focus moves to **Undo**, and the page looks again every 20 seconds until the PC has written it.
**Custom…** is for what the three don't say ("approve but for 32.17", "ask X first", "merge with #163"): it opens a
text box (at most 500 characters) with **Send**; the card then says "Note sent: …" with **Undo** like a decision, and
the buttons come back once the PC has written the note (the request keeps its status, so it can still be decided).

- **Server** (`server/request-decisions.mjs`, the table `request_decisions` in the gallery's database: card id, title
  as it was, decision, time, email, and when it was taken, applied, undone or failed, with why).
  `POST /hq/api/requests/decision` with `{ "id": "<card id>", "decision": "approve" | "decline" | "later" | "custom" |
  "undo" }` (custom with `"note"`) needs the session, `Origin` and `x-csrf-token`, like every HQ change; anything else in
  the body, an id that isn't a card id, a decision that isn't one of the five, or a note that isn't 1 to 500 characters
  once cleaned (line breaks become spaces, control characters go, trimmed) is `400`; an id not in the synced list `404` (undo also works for
  a decision whose card has left the list); a card that isn't waiting, put off or unknown `409`. One account may send
  120 in 10 minutes (`429`); at most 500 decisions wait at once. A new decision on a card replaces its waiting one.
  Undo works until the PC takes the decision; after that it, and a change, is `409` (the file and HQ never disagree).
  Each decision and undo is written to Activity (`requests: approved request <id>`, with the title).
  `GET /hq/api/requests` puts each card's open decision on it (`decision: { decision, at, by, state, note }`, `state`
  `waiting` or `writing`), or one the PC couldn't write in the last day (`state: failed` and `failure`, the reason in
  words; the card can be decided again), and lists decisions whose card is not in the list any more as `unplaced`.
  The counts are the file's.
- **The PC** (`ops/requests-apply.mjs`, run every minute by the user units `frostdev-requests-apply.timer` and
  `frostdev-requests-apply.service`): takes the waiting decisions over the same ssh access the sync uses,
  `ssh loothing-vps docker exec glaze-gallery node request-decisions.mjs --pending` (JSON; taken decisions are handed
  out again after 5 minutes if never acknowledged), and writes them into `REQUESTS.md`: the entry's first line (or
  heading) gets `**[OWNER GO via HQ 12-03 3:40 pm]**`, `**[DECLINED via HQ …]**` or `**[LATER via HQ …]**` in front
  (US Eastern, 12-hour, the time of the click; headings write tags plain, as the file does). Its waiting or put-off tag
  goes; one that says more than its status (`[OWNER CALL, morning]`, `[PROPOSED · dev.32 · NOTE …]`) stays after it as
  `[was: …]`; other tags and every other line stay as they are. The parser reads `OWNER GO via HQ` as Owner OK / picked
  up, `DECLINED via HQ` as declined and `LATER via HQ` as put off (declined, "Later / not now").
  A custom note goes in front as `**[OWNER NOTE via HQ 12-03 4:20 pm: <note>]**` and changes nothing else; in the
  note, `[` `]` become `(` `)` and `*` becomes `∗`, so it can't end the tag. The parser shows it with the card's tags and
  never reads a status from it, whatever it says; a decision written later goes in front of it and keeps it.
  The list is read, changed in memory and parsed again (same id, the new status), written to a temporary file beside
  it, and renamed over it only if it is still exactly as read (size, time, inode, bytes); otherwise it starts over, up
  to 5 times. It is never written in place. A decision whose entry isn't in the file (its first line was reworded or the
  entry removed) or was decided in the file meanwhile is not written: it is reported to HQ (`--fail <seq> <why>`), to
  the journal and to the events log. Then it appends one line per decision to the support session's events log,
  `/mnt/Dongus/kiln-wave/emf/out/discord/triage/events.log`: `<ISO-UTC> HQ DECISION <approve|decline|later>: <title, at
  most 120 characters>`, for a note `<ISO-UTC> HQ DECISION custom: <title> :: <note, one line>` (or `<ISO-UTC> HQ DECISION NOT WRITTEN <decision>: <title> (<why>)`), runs
  `requests-sync.sh` so HQ shows the new state, and acknowledges what it wrote (`--ack <seq>...`), only that. A
  decision written but not acknowledged (the server out of reach) is kept in
  `~/.local/state/frostdev-hq/requests-apply.json` and acknowledged on the next run without being written or
  announced again. A run with nothing to do is one ssh call and prints nothing; one run at a time (a lock beside the
  state file). It never prints the server's environment or any env file.
- **Install** (after the server is deployed with `request-decisions.mjs`): `node ops/requests-apply.mjs --install`
  copies it, `server/requests.mjs` and `ops/requests-sync.sh` to `~/.local/share/frostdev-hq/`, the two units to
  `~/.config/systemd/user/`, and starts the timer. Check with `systemctl --user list-timers frostdev-requests-apply.timer`
  and `journalctl --user -u frostdev-requests-apply.service -n 20`. Run it again after changing `server/requests.mjs`
  or the script, so the PC and the server read the list the same way. `KILN_REQUESTS_FILE`, `KILN_REQUESTS_HOST`,
  `KILN_REQUESTS_EVENTS` and `KILN_REQUESTS_STATE` override the list, the host, the events log and the state file; with
  another list it does not sync unless `KILN_REQUESTS_SYNC` names the sync to run.

## Crucible

Crucible is Kiln's modpack service (frostdev.io/kiln/crucible, its own repository and `crucible.service` on
loothing-vps, 127.0.0.1:8792). Its moderation lives in HQ at `/hq#crucible`, with a tile on the overview (open
reports, public and private packs, installs today) and the open-report count beside "Crucible" in the rail:

- **Numbers**: public packs, private (link-only) packs, open reports, hidden packs, installs today with the last 30 days, storage
  (files, versions), uploads not finished.
- **Reports**: open reports grouped by what they are about (pack, version or comment), with what that is (the
  pack's title and state, the version, or the comment's text and writer; "gone" when it no longer exists) and each
  reporter, reason, text and time. Close them (with an optional outcome), hide or restore the pack, take down the version or pack (a
  reason the creator sees, optionally blocking every file), keep or remove a comment. A Blueprint's reports are kept on
  its packs row (`target.type` "pack", id `bp_…`) with `subject.kind` "blueprint": they read "Blueprint", link the page
  through `subject.url` (only an http(s) `/kiln/crucible/blueprints/<code>` address), and the same Hide, Restore and Take
  down buttons act on it. A comment on a Blueprint links it through `subject.on`.
- **Recent public packs** (the 200 changed most recently; 50 shown) with Hide, Restore and Take down, linked to their
  public page `/kiln/crucible/<slug>`.
- **Private packs**: the link-only packs (not in the gallery or search; anyone with the link or code opens them), the
  200 changed most recently, with a filter by title, owner, id or code. Each shows its owner's Discord name and id, or
  "no account (owner key)" for a pack shared signed out (Crucible's admin answer carries no owner-key hash), its mods,
  installs, created and updated times, and the same Hide, Restore and Take down as public packs (Hide stops its link
  from opening it). The version count and the latest version's size show when Crucible's `GET /admin/packs` sends
  `versions` and `size` (bytes). Only HQ lists private packs: no public page or API does. Reports about a private pack
  find it here, so they show its title and owner.
- **Hidden and taken down**: packs hidden by reports or by Hide, and taken-down packs with their reason.
- **File blocklist**: add a sha256 with a reason, filter, unblock.
- **Account bans**: ban a Discord id with a reason; the banned accounts listed with Unban (an older Crucible without
  `GET /admin/bans` leaves unban by id).
- **Delete a person's data**: a Discord id's packs, comments, upvotes and reports, for a deletion request; the id
  must be typed again in the confirm dialog, and the counts deleted are shown.

Every destructive action asks first in a modal dialog. Each successful change is written to HQ's audit log (Activity)
as `crucible: <what>` with the signed-in email, the id and the reason.

How it reaches Crucible: the page calls `/hq/api/crucible/<route>` and `gallery-admin.mjs` forwards it to
`CRUCIBLE_ADMIN_URL` with the header `X-Crucible-Admin: CRUCIBLE_ADMIN_SECRET` and nothing else from the request: no
HQ cookie, no CSRF token and no visitor address (Crucible refuses any request that carries X-Real-IP or
X-Forwarded-For). Only Crucible's HQ routes pass (`CRUCIBLE_ROUTES`): `GET reports?state=`, `POST
reports/:id/close`, `GET packs?visibility=|hidden=1`, `POST packs/:id/takedown`, `POST versions/:id/takedown`,
`POST packs/:id/hide|restore`, `POST comments/:id/remove|restore`, `GET|POST blocklist`, `DELETE blocklist/:sha256`,
`GET|POST bans`, `DELETE bans/:id`, `DELETE users/:id`, `GET stats`. Ids are checked as Crucible checks them, the query
is rebuilt from known parameters and each body from known fields (reasons lose control characters and are cut to
Crucible's lengths). POST and DELETE need HQ's Origin and CSRF checks, like the gallery's actions. Crucible's answers
pass through; when it is not set up the view says so, when it does not answer within 10 s (30 s for changes) HQ says
it isn't answering, and a refused secret is reported as a mismatch, never as HQ's own sign-in.

Settings, in `/etc/glaze-gallery.env` (root, mode 600):

```ini
CRUCIBLE_ADMIN_SECRET=<the same value as CRUCIBLE_ADMIN_SECRET in /etc/crucible.env>
# only when Crucible does not listen on 127.0.0.1:8792 (the gallery container runs with --network host)
# CRUCIBLE_ADMIN_URL=http://127.0.0.1:8792/admin
```

Then `ops/deploy-gallery.sh` (recreating the container loads the env file). Without the secret the Crucible view shows
"Crucible isn't set up" and nothing is sent.

### Sign-in

Unchanged from the gallery dashboard (Google, `openid email`, PKCE, `ADMIN_EMAILS` in `/etc/glaze-gallery.env`; a member's
account is in `HQ_MEMBERS` beside it, Members below), with two differences:

- the session cookie is `__Secure-fd_hq`, `Path=/hq`; everyone signs in once more after the move;
- the OAuth redirect URI stays `https://frostdev.io/glaze/admin/callback`, the one registered with Google, so the
  move needed no change in Google Cloud. The flow cookie is sent only to that path. To move the callback under `/hq`,
  add the new URI to the OAuth client in Google Cloud first, then change `CALLBACK` in `server/gallery-admin.mjs`.
- Links to individual views or review items are restored after sign-in. A successful sign-in replaces the prior HQ
  session when one was present on the login request.

#### Optional GitHub OAuth App (owner setup; not deployed by this change)

Google remains the admin sign-in and keeps `/hq/login` and its registered callback unchanged. HQ still requires
`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and at least one Google `ADMIN_EMAILS` entry. GitHub is an additional,
member sign-in by default, with one optional operator-configured admin alias (below); the button and both GitHub
endpoints are unavailable unless **both** GitHub credentials exist. Removing those credentials disables new GitHub
sign-ins; revoke a member's access by removing its `HQ_MEMBERS` entry (existing member sessions and runner tokens check
that grant, not OAuth credentials). Remove `HQ_ADMIN_GITHUB_ALIAS` to disable the admin link.

1. Register a **GitHub OAuth App**, not a GitHub App, under GitHub Settings → Developer settings → OAuth Apps.
   Application name: `frostdev HQ`; Homepage URL: `https://frostdev.io/hq`; Authorization callback URL, **exactly**:
   **`https://frostdev.io/hq/auth/github/callback`** (HTTPS, no trailing slash, query or fragment).
   Leave device flow disabled. There are no repository, organization or email permissions to request.
2. Privately put `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` in **`/etc/glaze-gallery.env`**, root-owned, mode 600,
   beside the existing Google settings. Do not paste either value, a provider token, code, or the env file into chat,
   logs, git or a screenshot. These are OAuth App credentials, not a personal GitHub access token. Keep existing
   `GOOGLE_*`, `ADMIN_EMAILS` and unrelated settings unchanged.
3. **Verify the exact account id before granting anything.** The account holder can check the selected account with
   `gh auth status` in their own private terminal, then run `gh api /user --jq .id` using their existing GitHub login.
   Compare that numeric `id` against the intended account's public GitHub API profile (`/users/<expected-login>`),
   and confirm the intended account with its holder privately. Do not confuse the numeric `id` with `node_id`, a login,
   organization id or email. Only the exact verified number goes after `github:`. `123456789` in this document is a
   **placeholder, not an approved account**. This implementation performs no lookup or real grant.
4. Add only the owner-approved sections to `HQ_MEMBERS`, preserving other entries. Example shape (placeholder):
   `github:123456789=kiln-stats,requests,crucible,runner`. This is a separate identity, not a link to an existing Google
   email; a GitHub rename does not change it. Never put it in `ADMIN_EMAILS` (it grants nothing there).
5. Before enabling traffic, add the **two exact callback locations** from `ops/public-site.nginx.conf` to the deployed
   proxy (the additive procedure below), rather than replacing the deployed snippet. Exact matches take precedence
   over `/hq/` and `/glaze/admin/` without changing the upstream URI. Both access **and error** logs are disabled only
   on these sensitive callbacks; the four ordinary HQ/legacy proxies keep access logs off and inherit operational
   error diagnostics. Confirm any upstream/CDN/request tracing also excludes callback queries and Authorization
   headers; never enable debug/request-body logging for these routes. Recreate the gallery container from a clean
   committed checkout with `ops/deploy-gallery.sh` (the existing env-file input is sufficient; a restart alone will
   not load new settings).
6. Check Google admin sign-in, its old callback and `/glaze/admin` bookmarks still work. Check the GitHub button starts
   the web flow, its callback is exact, and only the approved sections appear; `/hq/api/me` reports `github:<id>` in
   its legacy `email` field and `role: member`. An unlisted GitHub account must be refused even if its email matches
   an admin. Remove one section and recreate: its routes must return `403`; remove the identity and recreate: sessions
   and its runner tokens must stop working. Check runner `/status`'s member id before assigning a per-member budget.
   No live provider/browser/production check was performed as part of the implementation; the automated suite uses
   fakes only.

The server sends explicit empty `scope=` (no `repo`, `read:user`, or `user:email`) and uses only authenticated
`GET https://api.github.com/user`'s numeric `id`. Unexpected nonempty token scopes are refused; if the app was previously
authorized with broader scopes, revoke that app authorization in GitHub and authorize again without those scopes.
There is no `/user/emails`, username/email/org grant or implicit account linking. The only GitHub admin sign-in is
the deliberate alias below; `HQ_MEMBERS` and `ADMIN_EMAILS` never grant admin to a GitHub account key.

Each provider has a distinct callback-only Secure/HttpOnly/SameSite=Lax browser cookie. State is provider-bound and
single-use, consumed before exchange, with a ten-minute lifetime and S256 PKCE. Google keeps its OIDC nonce/claims
checks. Callback queries are checked for duplicates, unexpected fields and errors. Redirects go only to `/hq` plus an
allowlisted view fragment; neither Host nor callback input chooses a destination. Tokens and authorization codes are
used only in memory for direct TLS exchanges, never persisted, logged, returned or placed in HQ cookies; errors are
always generic. Existing sessions, route gates, audit, CSRF, current membership checks and runner-token restrictions
apply equally to both providers. Removing a grant takes effect when the changed configuration is loaded; old rows
remain inert while no longer granted (re-adding a grant can reactivate unexpired sessions/unrevoked runner tokens).

#### Optional alternate GitHub sign-in for one existing Google admin

Disabled by default. This reuses the configured GitHub OAuth App, callback, empty scopes, state and PKCE above; it does
not create another admin account. The sole additional server-side setting in the private `/etc/glaze-gallery.env` is:

```text
HQ_ADMIN_GITHUB_ALIAS=github:<numeric-id>=<admin-email>
```

The angle-bracket terms are placeholders, not literal values or an approved grant. **Exactly one mapping**, no quotes,
whitespace (including a trailing newline in the value), commas, semicolons, additional `=` or lists. The prefix is
exactly lowercase `github:`. `<numeric-id>` is the privately verified GitHub **user** id, canonical decimal digits for
a positive safe integer (1 through 9007199254740991): no leading zero, sign, exponent, decimal point, username, email,
`node_id` or organization id. `<admin-email>` is the existing Google HQ account's canonical lowercase email, already
present in `ADMIN_EMAILS` (that list's existing trimming/case-insensitive behavior is unchanged). Do not add a GitHub
identity to `ADMIN_EMAILS`. An unset or empty alias disables linking. Invalid syntax or a destination not currently in
`ADMIN_EMAILS` disables the alias and emits a generic `HQ_ADMIN_GITHUB_ALIAS: disabled` warning without its values.

Before opting in, privately verify both identities and the intended account with its holder. Preserve the Google
OAuth settings, credentials, `ADMIN_EMAILS`, unrelated env entries and every separate collaborator's member grants.
**The GitHub source must not also be declared in `HQ_MEMBERS`**: any declaration for that identity, even duplicated,
empty or containing only invalid sections, disables the alias. Existing member access remains member-only; it is never
promoted. If the intended source currently has a member declaration, deliberately remove only that source declaration
before enabling its alias. The destination email's own member grants, such as `runner`, remain valid and unchanged.
Recreate the gallery container through the existing operator deployment procedure to load the env change; a Docker
restart alone does not reload an env file. No operator action, account lookup or real grant is performed by this change.

A **fresh GitHub OAuth sign-in** is required. Only authenticated `/user`'s numeric id selects the alias; profile login,
email, name and organization never do. `/hq/api/me` reports the **same Google email, admin role and sections** as Google
sign-in. Audit actors, request decisions, runner ownership, SSH keys, leases, daily budget/member-id and token lists
use that canonical Google account. No independent GitHub admin or migration of prior GitHub member resources is made.
The runner token endpoint still requires an explicit `runner` grant for the **destination Google email** in
`HQ_MEMBERS`; the alias alone grants no bearer issuance. A bearer always stays runner-only and cannot manage tokens,
open `/me` or any admin route, select another account, or fall back to a browser cookie.

Sessions persist both the canonical account and authenticated provider identity, not provider credentials. On **every
request**, a linked session must still match the current source **and original destination**, that destination must
still be an admin, and there must be no source member collision. The same binding is retained and checked for tokens
issued through the linked session, in addition to the destination's current runner grant. Existing GitHub member
sessions and tokens (including legacy database rows) are never remapped by a newly configured alias. Existing Google
sessions/tokens and other GitHub members keep their normal authorization rules. Repointing requires a fresh sign-in;
an old linked session never changes accounts or falls back to member access. These bindings survive process restarts.

**Config-removal rollback:** privately remove `HQ_ADMIN_GITHUB_ALIAS` (or set it empty), preserving all OAuth credentials,
Google settings, `ADMIN_EMAILS`, other env entries and member grants, then recreate the container with that updated env.
Old linked cookies and linked-issued runner tokens are refused at their next request. Google sign-in, Google-issued
tokens and unrelated members continue normally; no database deletion, key/budget migration or credential rotation is
needed. Removing the destination from `ADMIN_EMAILS`, changing either side of the mapping, or a source member collision
also disables the old link. Rows are retained; restoring the exact valid mapping can reactivate unexpired linked
sessions/unrevoked linked-issued tokens, so revoke tokens/sign out before removal if permanent revocation is needed.
Never paste the mapping, actual account identifiers, env contents, OAuth codes, tokens or credentials into source,
tests, documentation, commits, reports or logs. Source tests use synthetic identities and fake providers only; no live
provider, browser, cloud or deployment check is implied.

#### Applying callback proxy changes additively (operator only; not performed here)

1. Back up `/etc/nginx/snippets/frostdev-public.conf` with its permissions intact. Privately inspect that snippet and
   the containing HTTPS server configuration for existing exact callback locations, rewrites, `error_page` redirects
   and logging/tracing overrides. Do not print a full `nginx -T` dump into logs or chat. The deployed configuration was
   **not inspected** during this source-only review; it may contain newer or unrelated routes. Do not copy the entire
   repository snippet over it or assume it is byte-identical.
2. Add `location = /hq/auth/github/callback` and `location = /glaze/admin/callback` from the repository snippet in the
   **same HTTPS server context** as the four existing HQ/legacy locations, not inside a prefix location. If either
   exact location already exists, update it instead of adding a duplicate. In the repository, each exact block copies
   the existing gallery proxy's upstream, Host/real-IP headers, forwarded-for clearing, body limit, HTTP version,
   timeout, cache and security headers, adding only `error_log /dev/null;` alongside `access_log off;`. If the deployed
   broad proxy differs, preserve its routing/headers/settings in the corresponding exact block and apply those two
   logging directives; reconcile differences before proceeding. Do not add a URI suffix to `proxy_pass`, rewrite the
   callback, strip its query, clear cookies or Authorization, or change any unrelated location.
3. Leave the four broad HQ/legacy locations unchanged. If the earlier implementation's `error_log /dev/null;` lines
   were installed there, remove only those four lines so ordinary errors inherit the existing operational log again.
   Review the candidate diff: only the two callback additions/updates and those removals should appear. Confirm the
   effective parent error log is operational (not discarded or debug-level), callback errors cannot be redirected
   internally into a logging location, and CDN/proxy tracing does not capture query strings or Authorization.
4. Run `sudo nginx -t` against the candidate on the host. **Only after it passes** and the diff is approved, the operator
   can run `sudo systemctl reload nginx`. On failure, do not reload: restore the saved file and run `nginx -t` again.
   `ops/deploy-gallery.sh` does not install or reload nginx, so recreating the gallery alone does not apply this fix.
5. After an authorised rollout, check both providers and legacy bookmarks as above. In a controlled staging test,
   exercise an upstream failure using synthetic callback queries: neither access nor error logs may retain them,
   while an ordinary `/hq/api/...` upstream failure must still produce an operational error. Do not interrupt the
   production gallery just to force this failure. Verify callback responses are no-store/no-referrer and the proxy
   passes the expected cookies, path/query and client-IP headers. Confirm the deployed settings/tracing separately;
   unit tests establish source invariants, not the production proxy's effective configuration.

## Members

An **admin** (a Google email in `ADMIN_EMAILS`) sees and does everything in HQ. A **member** is a Google or GitHub account
that gets only the sections listed for it: the same sign-in, then a Kiln-only HQ. The server decides: every HQ route belongs to one
section, a member is refused (`403`, "Not available for your account.") on any route outside theirs, and hiding a link
in the page is only a courtesy.

### The setting

`HQ_MEMBERS`, in `/etc/glaze-gallery.env` beside `ADMIN_EMAILS`:

```ini
ADMIN_EMAILS=owner@example.org
HQ_MEMBERS=collaborator@example.org=kiln-stats,requests,crucible;github:123456789=kiln-stats,requests,crucible,runner;reviewer@example.org=requests
```

- The format is `email=section,section;email=section`: entries separated by `;`, each an email, `=` and its sections
  separated by `,`. The account key is everything before the entry's last `=`. For GitHub, replace the email with
  `github:<numeric-id>` (for example `github:123456789`; placeholder only). Ids must be canonical positive safe integers,
  with no leading zero, sign, decimal point or exponent. A login name or email is never a GitHub grant.
- Emails and section names are trimmed and compared without regard to case. Blank entries are ignored.
- An email in both lists is an **admin**; its `HQ_MEMBERS` entry changes nothing (the server log says so at startup).
- An account key listed twice gets both lists' sections. GitHub keys in `ADMIN_EMAILS` are ignored, including when
  their public email matches a Google admin. The separate explicit `HQ_ADMIN_GITHUB_ALIAS` setting above is the only
  alternate GitHub admin sign-in; a source also declared here disables that alias rather than widening its grants.
- A section name that doesn't exist (`kiln-stat`), and `admin`, which no member can be given, is a **startup warning in
  `docker logs glaze-gallery`** (`gallery: HQ_MEMBERS: …`) and grants nothing. A member left with no valid section can't
  sign in. A malformed entry is skipped with a warning. Nothing in the setting can widen what a member sees.
- The role is looked up from the setting on every request, never stored in the session. An account key taken out of the setting
  (after the container is recreated, below) is refused at its next request with `401`; a section taken out is `403`
  at once. Nobody has to sign in again, and a session in the database that belongs to no one does nothing.

### Sections

| Section | A member with it can | Behind it |
|---|---|---|
| `kiln-stats` | Open Kiln · Downloads and Active users (with the Kiln against ShroudForge/EMF charts), and see the Kiln tiles and Health on the Overview | `GET /api/stats/kiln`, `active`, `public`, `status`; `versus.js` |
| `requests` | Read Kiln's request list and Approve, Decline, Later, Custom or Undo | `GET /api/requests`, `POST /api/requests/decision`; `requests.js` |
| `crucible` | Moderate Crucible: reports, takedowns, hiding, comments, the file blocklist, account bans | `/api/crucible/...`; `crucible.js` |
| `runner` | Manage your own disposable lab/build VM, budget, SSH key and runner-only API tokens | Allowlisted `/api/runner/...`; `runner.js` (Runner, below) |

Everything else is the admins': Glaze (numbers, Mods, Looks, Reports), Security requests, Activity and the audit log,
frostdev.io page views, Rimeward, and the data behind them. One thing inside Crucible stays with the admins too:
**deleting a person's data** (`DELETE /api/crucible/users/:id`, the account-erasure form), which is irreversible and about
someone else's data; it is refused for a member and the form isn't shown. To let a member do it, move that one entry
(`ROUTES`, `server/hq-access.mjs`) to `crucible`.

### The owner's section

One section is narrower than an admin: `owner` (`OWNER` in `server/hq-access.mjs`), HQ's **Kiln AI** page (`#kiln-ai`,
`server/admin/kiln-ai.js`, `/hq/api/kiln-ai…`): the model that answers public Kiln AI questions and the owner's test
questions (docs/public-pages.md, Kiln AI). Only the accounts in `HQ_OWNER_EMAILS` (Google emails, comma-separated, each
also in `ADMIN_EMAILS`; never written in this repository) may use it. Unset, it is nobody's; an entry that isn't an admin
grants nothing (a startup warning that doesn't name it). Another admin gets the same `404 Not found.` as a route that
doesn't exist, and their page has no script, rail entry or view for it (the `<!--hq:owner-->` lines); a member gets the
usual `403`; someone signed out `401`. `/api/me` lists `owner` among the owner's sections only. The shell (`app.js`)
draws such a view from `HQExtraViews`, which only a section-gated script fills, so `app.js` itself never names it.

### The route table

`server/hq-access.mjs` has `ROUTES`, one table the whole server consults before any route sees a request: the first entry
whose pattern matches the path (after `/hq`) names the section. **A path no entry matches is admin-only**, so a route
added without a line here is closed to members until someone decides which section it belongs to.
`server/hq-members.test.mjs` walks the table (every sample path, as every kind of member and as an admin, with GET and
with POST), checks that every `/api/...` route and script `server/gallery-admin.mjs` serves is in it, and fails when one
is not.

| Path (after `/hq`) | Section |
|---|---|
| `/`, `/logout`, `/api/me`, `/app.js`, `/charts.js` | any signed-in account (the page cut to the account's sections; code with no data) |
| `/api/stats/kiln`, `/api/stats/active`, `/api/stats/public`, `/api/stats/status`, `/versus.js` | `kiln-stats` |
| `/api/requests`, `/api/requests/decision`, `/requests.js` | `requests` |
| `/api/runner/status`, `/api/runner/server`, `/api/runner/key`, `/api/runner/tokens`, `/api/runner/tokens/:id`, `/runner.js` | `runner` (unknown child paths stay admin-only) |
| `/api/crucible`, `/api/crucible/...`, `/crucible.js` | `crucible` |
| `/api/crucible/users/...` | admin |
| `/api/stats/site` (and any other statistics name), `/api/glaze` | admin |
| `/api/glaze-reports...`, `/api/security...`, `/api/kiln-status...` | admin |
| `/api/data`, `/api/live`, `/api/audit` | admin |
| `/api/looks/...`, `/api/mods/...`, `/files/...`, `/bundles/...` | admin |
| `/gallery.js`, `/viewer.js`, `/security.js`, `/reports.js`, `/notices.js` | admin |
| anything else | admin |

Outside the table, before sign-in: `/login`, `/login.js`, `/style.css`, `/frostdev-icon.webp`, the OAuth callbacks,
`/auth/github/login` (only configured GitHub, POST with the site Origin) and the
old `/glaze/admin` redirects. They carry no data.

### What a member sees

- **The page** (`/hq`) is the same file for everyone, cut on the server: lines of `server/admin/index.html` that end in
  `<!--hq:section-->` (or sit between a lone `<!--hq:section-->` and `<!--/hq-->`) go only to accounts with that section. A
  member's HTML has no Glaze, Looks, Mods, Reports, Security, Activity or Page views in it, loads none of their scripts
  and has none of their views. The Overview is built by the page from `/api/stats/...`, Crucible and the request list,
  and asks only for what the account has.
- **The Overview** for a member: Downloads (30 days), Crucible reports and Requests waiting (each with its section),
  Nexus downloads, the Health card with Kiln's collection parts, and the Kiln row of Projects. No Glaze, no page views,
  no gallery or security counts.
- **Files that mix Kiln and the rest are cut on the server.** For a member, `public.json` keeps only the `nexus:kiln` and
  `github:kiln` sources (latest, history and errors) and `status.json` only the `kiln` and `updates` parts; Glaze's stores,
  the site's page-view part and their error text never leave the server. `kiln.json` and `active.json` are Kiln's whole.
  An admin gets the files as they are on disk. In the request list a decision made by another account shows no email.
- **A direct address or `#hash`** to a section the account doesn't have shows "This page is not available for your
  account." and asks the server for nothing.

### Audit

What a member does is written to Activity the way an admin's is, with the member's canonical account key (Google email
or `github:<id>`) as the actor: request decisions and undos (`requests: approved request …`) and Crucible actions (`crucible: took down pack …`). Members can't read the
audit log: `/api/data` and `/api/audit` are admin-only, and so is the Activity view. Existing database columns and API
fields named `email` now carry that account key; no GitHub profile details are kept or used. Request-decision `by`
is the same key and remains hidden from other members.

### Adding, changing and removing a member

1. On loothing-vps, edit `/etc/glaze-gallery.env` (root, mode 600): add, change or delete the entry in `HQ_MEMBERS`
   (the line is `HQ_MEMBERS=` followed by the entries above; no quotes). Take care to keep `ADMIN_EMAILS` as it is.
2. Recreate the container so it reads the file: `ops/deploy-gallery.sh` from a clean checkout (it runs the tests, builds
   the image and runs `docker rm -f glaze-gallery` and `docker run … --env-file /etc/glaze-gallery.env`; `docker restart`
   does not read the file again).
3. `docker logs glaze-gallery` shows a `gallery: HQ_MEMBERS: …` line for anything it did not understand. Nothing means
   it was read as written.
4. The member signs in at `https://frostdev.io/hq` with that Google account (the sign-in is the admins' own: the
   Google OAuth client must let the account sign in; if it is in testing mode, add the account as a test user in Google
   Cloud first). A GitHub member instead uses the optional GitHub button (setup above). Removal needs no sign-out:
   from step 2 on, every request from the account is `401`.

## Runner

`/hq#runner` is a member's disposable **x86 lab and Linux build/test VM**, created from a Hetzner snapshot and **deleted**
when finished. Powering off is not enough to stop billing. It has no access to other members' machines. The same
route→section gate (`server/hq-access.mjs`, default deny) protects its page, script and API. Add `runner` to the
account's `HQ_MEMBERS` sections, for example `collaborator@example.org=kiln-stats,requests,crucible,runner`.

### Settings and budgets

The owner maintains **`/etc/glaze-gallery.env` on loothing-vps**, root, mode 600. `ops/deploy-gallery.sh` passes it to
Docker with `--env-file`; changing it requires recreating the container, not `docker restart`. Never copy it into an
image or repository. `HCLOUD_TOKEN` is already supplied by the owner; no need to read or print the file to check it.

| Variable | Meaning / default |
|---|---|
| `HCLOUD_TOKEN` | Read/write token for the runner's Hetzner Cloud project. Server-side only, never returned or logged |
| `RUNNER_MONTHLY_CAP_EUR` | **30**, total estimated compute ceiling for all members per UTC month |
| `RUNNER_HOURLY_EUR` | **Required**, positive euro/hour cost of the configured machine, including any hourly costs you want budgeted. Obtain the current price for its location; no guessed default |
| `RUNNER_SERVER_TYPE` | `cpx41` (8 vCPU / 16 GB class). HQ verifies the provider's type is x86; ARM is rejected |
| `RUNNER_LOCATION` | `nbg1`; select a location with that x86 type available |
| `RUNNER_SNAPSHOT` | Numeric snapshot image id, or a Hetzner label selector. Unset: newest x86 snapshot with label `frostdev-runner-snapshot` |
| `RUNNER_DAILY_HOURS` | `8` per member per UTC day (positive, at most the 12-hour hard maximum) |
| `RUNNER_MEMBER_HOURS` | JSON object overriding daily hours by stable member id, e.g. `{"<id from status>":4}`. Default `{}`. No email in cloud labels |

The member id is the first 32 hex characters of SHA-256 of the normalized account key (Google email or `github:<id>`),
stable across HQ database resets. Existing Google ids are unchanged. Ordinary Google and GitHub member identities have
**separate** SSH keys, runner tokens, leases and daily budgets, even for the same person; there is no automatic linking
or migration. The explicit admin alias above instead uses its existing Google account's id and resources unchanged.
`RUNNER_MEMBER_HOURS` for an ordinary GitHub member must use the `member` id from that GitHub session's `/status`.
The monthly cap still covers all identities together.
An admin may operate their own runner through HQ too; API tokens require an explicit `HQ_MEMBERS` runner grant even
for an admin. Nothing in an API body can choose another member, server id, machine type, image, repository or price.

SQLite in HQ's data volume (`/data/gallery.db`) stores SSH public keys, token hashes, leases and the ledger. A closed
lease credits **actual elapsed seconds** to each UTC day it overlaps; a live lease counts to now. A new lease is create
time + the seconds left today, possibly shortened by the shared monthly budget. A lease can cross midnight: its
seconds on the next day count there. No second VM is allowed until the live provider list confirms the first is gone.

Compute estimates round each VM's lifetime up to a full billable hour. Live reservations round through lease end
**plus five minutes of deletion grace**. The lease is cut to fit the remaining complete billable hours and ends before
the UTC month boundary (also with deletion grace). A zero budget refuses create, rather than making a tiny VM. These
are compute estimates, not a Hetzner invoice: snapshot storage, taxes and unconfigured extras are not magically covered.
Include IPv4/other hourly charges in `RUNNER_HOURLY_EUR`. A prolonged provider/reaper outage can exceed the grace;
monitor the timer and provider billing. Restore the ledger backup before allowing new creates after losing historic
HQ data; the API cannot reconstruct the cost of previously deleted servers.

A SQLite lock with a renewable two-minute expiry serializes creates, status reconciliation and the independent reaper
across processes, including the shared cap. A timed-out create is **not retried**: its reservation is saved first and
recovered from the unique server name. If no server is observed, create stays blocked (and its time reserved) for 30
minutes; after that the reservation is released without charging it, since a server Hetzner accepted is listed at once
(if it does turn up later, it is adopted and charged from its start). A create Hetzner refuses (a 4xx) made nothing and
releases its reservation at once. This trades a short wait for not accidentally buying a duplicate machine. Async deletes continue to count
and block until the provider confirms disappearance; repeated deletes are safe.

### API and personal tokens

All paths below begin with `/hq/api/runner`. Session changes need HQ's usual `Origin` and `x-csrf-token` headers.
The server enforces member scope, not the page. All calls and failed attempts are audited without request bodies,
SSH keys, bearer credentials or provider responses. Server lifecycle audit entries include the server id.

| Method | Path | Request / response |
|---|---|---|
| `GET` | `/status` | Own servers' id/state/IP/`leaseUntil` (Unix seconds), `secondsLeftToday`, total `monthSpendEur`, `monthReservedEur`, `monthlyCapEur`, `warning`, stable `member`, `pending` |
| `POST` | `/server` | `{}`, `{"branch":"feature/name"}` or `{"pr":123}` → `201` with own server; default public Kiln `main` |
| `DELETE` | `/server` | Delete own live VM(s), never power off; no server id accepted |
| `GET`, `PUT` | `/key` | `{publicKey}`; PUT validates one Ed25519, RSA (2048+ bits) or P-256 public key. Comments discarded. Applies to next VM |
| `GET` | `/tokens` | Own token ids and creation times, never hashes or credentials |
| `POST` | `/tokens` | **Browser session only (Google or GitHub)** → `201 {id,token}`; token displayed once. At most 20 live tokens per member |
| `DELETE` | `/tokens/:id` | **Browser session only (Google or GitHub)**, revoke own token |

Personal tokens have 256 random bits; only SHA-256 is stored. `Authorization: Bearer fd_runner_...` is checked on every
call against both the hash and the account's **current** `HQ_MEMBERS` runner grant. Tokens issued via the admin alias also
check their retained source/destination alias binding and current destination admin status. Removing the runner grant
disables all the account's tokens immediately after the changed configuration is loaded; removing the alias disables
only linked-issued tokens, not Google-issued ones. A bearer never falls back to a cookie and is refused on
**every non-runner route**, including public HQ assets and unknown routes. Bearers cannot manage tokens (including list)
and cannot open the runner script/page; they can only call the allowlisted runner API operations. Token management stays
in HQ after Google or GitHub sign-in. Revocation is immediate. The one issuance response is the sole response containing a token;
subsequent responses, logs and audit rows do not contain it.

CLI examples (use your token privately; never paste it into a report, URL, log or issue). `read` keeps it out of shell
history, and feeding curl's header on stdin keeps it out of curl's process arguments:

```sh
printf 'Runner API token: '; read -r -s RUNNER_TOKEN; printf '\n'
runner_api() {
  printf 'Authorization: Bearer %s\n' "$RUNNER_TOKEN" |
    curl --fail-with-body --silent --show-error --header @- "$@"
}
runner_api https://frostdev.io/hq/api/runner/status
runner_api -X PUT -H 'Content-Type: application/json' \
  --data "$(jq -n --rawfile key "$HOME/.ssh/id_ed25519.pub" '{publicKey:($key|rtrimstr("\n"))}')" \
  https://frostdev.io/hq/api/runner/key
runner_api -X POST -H 'Content-Type: application/json' --data '{"pr":123}' \
  https://frostdev.io/hq/api/runner/server
# Or --data '{"branch":"main"}' (not both branch and pr).
runner_api -X DELETE https://frostdev.io/hq/api/runner/server
unset RUNNER_TOKEN
```

### Reaper, idle shutdown and network

`ops/frostdev-runner-reap.{service,timer}` runs every **two minutes** on loothing-vps. It uses a separate ephemeral
container from the gallery image, the same env file and named data volume; **it still works if HQ is stopped or its
runner tables were lost**. `server/runner-reap.mjs` lists every page of Hetzner's servers with
`label_selector=frostdev-runner=1`, reconstructs missing lease entries and deletes any VM with:

- `lease_until` missing, malformed or already reached;
- provider state `off` (billing continues while off), once the server is five minutes old (a new server is briefly
  `off` between Hetzner's create and start);
- age at least **12 hours**, or an invalid creation timestamp.

A failed deletion does not stop the other deletions. Each is logged and audited, and the ledger closes when absence is
confirmed. An unknown member label does not protect a server from deletion. It never needs a session, token hash, SSH
key or historical ledger to decide what to reap. The project token stays in HQ/the reaper container, never on the VM.

Cloud-init writes the Unix lease file, creates key-only user **`runner` with passwordless sudo**, clears inherited
password-expiry state while keeping the password locked, disables password and root SSH login, regenerates SSH host
keys, and enables a minute timer. The VM's watcher `wall`s ten minutes before
expiry and powers off at expiry. It also powers off after about **30 continuous idle minutes**: no established SSH
connection, zero players and aggregate CPU below 5%. A2S_INFO on loopback query UDP 15637 checks players (including the
challenge response); an unsupported/failed query is **busy**, not zero. CPU gaps/reboots reset the idle period. The
separate cloud reaper performs the actual billable deletion even if a member disables the VM timer.

HQ ensures a labeled firewall and attaches it at create: inbound **TCP 22 only and UDP 15636–15637 only**, IPv4/IPv6;
no public HTTP/admin/lab-control port. Kiln's lab tooling selects `queryPort` per instance; its server docs/`kilnctl`
default to 15637. This snapshot fixes it at 15637 and reserves 15636 for game traffic. Runtime reachability of the current
game depot still needs a real VM/player check; no such check was performed while authoring this change.

### Snapshot contents and build

`ops/runner/build-snapshot.sh --dry-run` prints the API plan without credentials or network calls. The actual command,
**for the owner to run, not yet run**, is `sudo ops/runner/build-snapshot.sh --env-file /etc/glaze-gallery.env` from a
checkout on a build host with Node 22.18+, SSH and scp. Alternatively export `HCLOUD_TOKEN` privately on that build host.
It validates x86, registers only a throwaway public SSH key in the Hetzner project, and supplies its ID in `ssh_keys`
when creating the temporary Ubuntu 24.04 server (avoiding provider-enforced root password expiry). With an SSH-only
firewall, it copies the provisioner, provisions over SSH, powers off, snapshots with label `frostdev-runner-snapshot=1`,
deletes the VM/firewall/project key, removes the local throwaway private key and prints the image id. Failure cleanup
recovers lost create responses by a unique per-build name and attempts each resource independently. Firewall deletion
retries up to 60 times with two-second waits because attachments can outlive the VM; other cleanup retries three times.
If cleanup remains incomplete it prints the resource kind and name for immediate manual deletion. SIGKILL/power loss cannot guarantee
cleanup: inspect the project for `frostdev-runner-snapshot-build=1` after an interrupted image build.

The image contains:

- Wine, Xvfb, SteamCMD and the **anonymous Windows dedicated server depot 2278520**, config/queryPort 15637, isolated Wine
  prefix, build/start/stop helper `runner-lab`, and `~/runner-help` with exact build/test/lab/bot commands;
- Rust **1.99.1**, Linux + x86_64 MSVC targets, CMake/Ninja, clang/clang-cl, lld/lld-link, LLVM tools, .NET SDK 10 and a
  private Windows .NET 10 runtime, Python/pytest, Node/npm, Bun 1.4.2 and Linux GTK/WebKit/dbus development dependencies;
- cargo-xwin and xwin's **Microsoft CRT/SDK baked in**, `xwin --accept-license` during provisioning, at
  `~/.cache/cargo-xwin/xwin` (`XWIN_ROOT`). This is the owner-approved Windows DLL cross-build toolchain for the Wine
  lab, not a Windows release/signing runner. `KILN_OUT`/`CARGO_TARGET_DIR` are per-runner; the release host's
  `KILN_GLIBC_DIR`/Ubuntu 22.04 packaging environment is not needed for this Ubuntu lab's development builds;
- no Nexus/GitHub/Discord/frostdev credentials, imaging SSH authorized keys, or SSH host keys; cloud-init state/logs and
  machine id are cleaned before the snapshot. Host keys regenerate on first boot.

On boot a service running as `runner` checks out the chosen **public** Kiln branch/PR with subprocess argument arrays,
never a shell-interpolated ref or caller-supplied URL. It **does not automatically execute the chosen PR**. The member
SSHs in and runs `runner-lab build`, then `runner-lab start`; `tools/deploy-server.sh` is used from that checkout. This
makes builds/rebuilds explicit and keeps diagnostics available over SSH if that branch is broken.

**Lab bot:** Kiln's native labbot is account-free (verified in `tools/lab/README.md`), so the helper builds/deploys
`labbot-test` and enables its loopback-only lab transport on 26700 under policy `any`. Its Python control code comes
from the chosen checkout's `tools/labbot`; no Steam account or real game client is included. A real client's graphics,
login and multiplayer path are not tested by this bot.

### Deploy in order (not performed)

1. Merge the `hq-members` base and `hq-runner` commits into site main. Use a clean checkout and a release-tagged
   `vendor/glaze` as required by `ops/deploy-gallery.sh`.
2. Owner edits `/etc/glaze-gallery.env` privately: retain the existing `HCLOUD_TOKEN`, set `RUNNER_MONTHLY_CAP_EUR=30`,
   set the current inclusive `RUNNER_HOURLY_EUR`, confirm type/location. Leave the member's `runner` grant out until
   the reaper is verified in step 6. If Google OAuth is in Testing, add the account as a test user as with any HQ member.
3. On an authorised build host with the token env available, review `--dry-run` then run the real snapshot builder.
   Verify successful cleanup and record its image id. Set `RUNNER_SNAPSHOT=<that id>` in the VPS env file, or leave it
   unset to choose the newest labeled image. Snapshot storage continues to cost money until old snapshots are deleted.
4. Run `ops/deploy-gallery.sh` from the clean merged tree. It runs the server tests, stages the runner modules/page,
   builds the image and recreates the gallery/HQ container, reading the env file. Sessions/data survive in the volume.
5. Copy `ops/frostdev-runner-reap.service` and `.timer` to `/etc/systemd/system/` on loothing-vps. Run
   `systemctl daemon-reload`, then `systemctl enable --now frostdev-runner-reap.timer`. **Do not grant member access to
   create VMs without the reaper timer enabled and verified.** No nginx change is needed: `/hq/` already proxies.
6. Check `systemctl list-timers frostdev-runner-reap.timer` and `journalctl -u frostdev-runner-reap.service -n 20`;
   run `systemctl start frostdev-runner-reap.service` once to verify provider access. Then add `runner` to the member's
   `HQ_MEMBERS` grant privately and recreate HQ with `ops/deploy-gallery.sh`. Check HQ/member scope, upload a public key
   in the page, create one VM, check fresh host keys/key-only SSH, chosen checkout/build/test/lab, player
   join, warning/idle shutdown and deletion. Monitor provider billing against the configured inclusive hourly price.
   These live checks are intentionally left to deploy; no real Hetzner request was made during implementation.
7. Back up the HQ data volume/ledger and monitor the reaper's failures. Review old snapshots and interrupted temporary
   image-build VMs periodically. Removing a member blocks all future API calls but does not extend its current lease.

## Security requests

Requests sent with the form on [frostdev.io/security](public-pages.md) (Security reviews) are stored in the gallery's
database (`security_requests`) and handled at `/hq#security`, with the count of new ones beside "Security requests"
in the rail and a tile on the overview.

- **Filters**: Waiting (new and accepted), New, Accepted, Declined, Done, All. Each is its own list from the server,
  filtered in SQL, newest first, 50 at a time; Show older loads the next page, so older requests stay reachable.
- **Each request**: name and version, when it was sent and changed, its reference (`sr_...`), the link, why, the
  contact, the report and a private note.
- **The link is untrusted.** It is shown as text (`<code>`), never as a live link, and nothing fetches it: not HQ,
  not the server. Copy puts it on the clipboard; Open... asks first and then opens it in a new tab with
  `noopener,noreferrer`. Get the file from its official page instead, check its SHA-256 and take it apart in a sandbox.
- **Actions**: Accept; Done... (needs the report's path, `/security/reports/<slug>`); Decline... (optional private
  note); Reopen; Report and note...; Delete... (for a deletion request). Each asks in a dialog where it needs input or
  cannot be undone, and each change is written to Activity as `security: marked request <status>`, `security:
  updated request` or `security: deleted request`, with the id and the note, never the link or the contact.
- **Focus** stays on the request an action changed, or moves to the next request when it left the list (a declined
  one leaves Waiting); a filter keeps focus on itself.
- **API**: `GET /hq/api/security?filter=<waiting|new|accepted|declined|done|all>&before=<next>` (a page of requests,
  `next` for the page after it or null, counts, limits; 400 for an unknown filter or a malformed cursor), `POST /hq/api/security/<id>` (`status`, `report`,
  `note`), `POST /hq/api/security/<id>/delete`; POSTs need HQ's Origin and CSRF checks.
- **Retention**, run with the gallery's hourly sweep and counted from the request's last status change (`decided`;
  editing the report or note changes `updated` only): declined requests are deleted 30 days after the decision, done
  requests lose their contact 30 days after and are deleted a year after, and the rate-limit counts of past days are
  deleted. New and accepted requests stay until decided (at most 500).

## Glaze reports

A student sends a diagnostic report from Glaze's Settings after reviewing it: Glaze's version, browser and system,
redacted settings, feature status, Glaze's own error log, and the page's structure (never its text) only when they tick
it. `server/glaze-reports.mjs` checks the report's shape (`checkReport`) and stores them in the gallery's database (`glaze_reports`: the report's JSON as sent,
the columns HQ lists, and a SHA-256 of the delete token, never the token) and HQ shows them at `/hq#glaze/reports`, with
the count of new ones beside "Reports" under Glaze in the rail and a tile on the overview.

- **Endpoints** (Glaze calls them; `POST` only, `application/json`, no CORS headers, nothing logged):
  `POST /glaze/reports/api/submit` (body at most 1 MiB, through the gallery's body reader and its in-flight upload
  budget) answers `201 { ok, ref: "gr_…", token }`. Errors include 400 for bad JSON, 403 for a refused Origin,
  413 for an oversized body, 415 for a non-JSON content type, 422 with `problems` keyed by field
  (`schema`, `summary`, `contact`, `created`, `glaze.version`, …), 429 with `retry-after`, 503 when full.
  `POST /glaze/reports/api/delete` `{ ref, token }` (at most 1 KiB) answers `200 { ok: true }`, or one 404 for an unknown
  report and a wrong token alike. Both routes accept `chrome-extension://`, `moz-extension://` and
  `safari-web-extension://` origins. Browsers may omit Origin, and Safari can send `Origin: null` for a host-granted
  request. When Fetch Metadata identifies the sender as same-origin, the null exception requires `no-cors` mode.
  A page with an opaque origin needs a preflight to send JSON. The gallery answers OPTIONS with 405 and nginx denies
  it at the proxy. These checks do not authenticate an installation.
- **Limits**: 5 reports a UTC day from one network (the gallery's keyed daily network hash, never kept with a report),
  200 a day in all, at most 2000 kept and 1 GiB kept (a 503 above either).
- **Filters**: Open (new and investigating), New, Investigating, Fixed, Closed, All; 50 a page, newest first, Show older
  for the next page.
- **Each report**: its reference, when it was sent and changed, Glaze's version, browser, system, channel, language and
  LMS, the summary and contact as text, the log as a table (level and context filters, a search), settings as keys and
  values, every other section as collapsible JSON, Download (the JSON as sent). Everything in it is untrusted and shown
  as text; nothing in it is fetched, opened or made a link.
- **Actions**: Investigating, Fixed, Closed, Reopen (back to investigating), Note... (private), Delete... (asks first).
  Each change is written to Activity as `glaze-report: marked <status>`, `glaze-report: updated note` or
  `glaze-report: deleted`, with the reference. Private notes stay with the report until deletion. Focus stays on the report an action changed, or
  moves to the next one when it left the list.
- **API**: `GET /hq/api/glaze-reports?filter=<open|new|investigating|fixed|closed|all>&before=<next>` (a page, `next`,
  counts, limits; 400 for an unknown filter or a malformed cursor), `GET /hq/api/glaze-reports/<ref>` (the record and the
  report's JSON), `GET /hq/api/glaze-reports/<ref>/download` (an attachment, `application/json`, a sandbox CSP),
  `POST /hq/api/glaze-reports/<ref>` (`status`, `note`), `POST /hq/api/glaze-reports/<ref>/delete`; POSTs need HQ's
  Origin and CSRF checks.
- **Mail**: with `MAIL_URL` and `MAIL_FROM` set, each new report mails `MAIL_TO` once: subject `Glaze report <ref>`, the
  numeric Glaze release, recognized browser and system labels, and the HQ link. Free-form labels stay in HQ. A failed
  mail is tried again with the hourly mail run.
- **Retention**: a report expires 30 days after it is marked fixed or closed, or 180 days after submission, whichever
  comes first. Editing a note does not extend either deadline. HQ, the CLI and mail exclude expired reports immediately.
  The hourly sweep removes expired rows and network counts from prior UTC days. A student
  deletes theirs from Glaze's Settings with its token.
- **CLI**, for agents (in the container: `docker exec glaze-gallery node gallery.mjs …`; Glaze's
  `tools/dev/glaze-report.sh <ref> [dir]` runs the first over ssh): `node server/gallery.mjs --glaze-report <ref>` prints
  the report's JSON as stored; `node server/gallery.mjs --glaze-reports [open|new|investigating|fixed|closed|all]` prints
  one line per report (open by default): ref, sent, status, version, browser and the summary's first line, tab-separated.
- **nginx**: `location = /glaze/reports/api/submit` and `location = /glaze/reports/api/delete` in
  `ops/public-site.nginx.conf`: POST only, `client_max_body_size` 1024k and 1k (the submit's body buffer as large, so a
  report never lands in nginx's temporary files), no access log, `X-Real-IP` with no `X-Forwarded-For` and no cookie,
  `no-store`, `nosniff`, `DENY`. The image and `ops/deploy-gallery.sh` stage `glaze-reports.mjs`.

## Installing

1. `/etc/frostdev-stats.env` on loothing-vps, root, mode 600: `CF_API_TOKEN` (Zone > Analytics > Read for
   frostdev.io), `CF_ZONE_ID`, optionally `GITHUB_TOKEN` (no scopes needed). The first deploy copies it from the old
   `/etc/kiln-stats.env` when it is missing.
2. `ops/deploy-stats.sh` from a clean checkout: runs `stats/*.test.mjs`, stages the four scripts and the Dockerfile
   in `/opt/frostdev-stats`, builds the image, copies Kiln's stored days from `/var/lib/kiln-stats` the first time,
   installs `frostdev-stats.service` and `.timer` and runs one collection. It switches off the old `kiln-stats` timer
   after the first successful run and keeps the legacy page available until nginx is updated.
3. `ops/deploy-gallery.sh`: the gallery server, now with `-v /var/lib/frostdev-stats/out:/stats:ro -e STATS_DIR=/stats` and `-v /opt/frostdev-downloads/kiln/status:/kiln-status -e KILN_STATUS_DIR=/kiln-status`.
   For the Crucible view, `CRUCIBLE_ADMIN_SECRET` in `/etc/glaze-gallery.env` first (Crucible, above); for members,
   `HQ_MEMBERS` there too (Members, above); optional GitHub uses `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`
   in the same private env file. No additional image dependency: the image/script already stage `gallery-admin.mjs` and `hq-access.mjs`.
4. nginx: merge the `/hq` locations and the new `/kiln/stats` redirect from `ops/public-site.nginx.conf` into
   `/etc/nginx/snippets/frostdev-public.conf`, preserving independently deployed routes: back up, review the diff,
   `nginx -t`, `systemctl reload nginx`. For OAuth, apply only the two exact callback blocks as described above.
   The old Kiln statistics locations and their `auth_request` are gone.

## Looking after it

- `systemctl list-timers frostdev-stats.timer`, `journalctl -u frostdev-stats.service -n 20`: one line a run, for
  example `frostdev-stats: kiln ok (3 days in 3 queries); site ok (3 days in 3 queries); public ok (every source answered)`.
  The Overview's Health card shows the same, and says when no run has finished for three hours.
- The server prunes unused Docker images every night (`/etc/cron.d/docker-image-prune`, `docker image prune -af
  --filter until=24h`), and the collection's image is unused between runs. The service builds it again from
  `/opt/frostdev-stats` when it is gone (that emptied the Kiln page twice, on 2026-11-15 and 2026-11-18).
- Cloudflare keeps 31 days: a gap shorter than that fills itself on the next run.
- A new token: edit `/etc/frostdev-stats.env`, then `systemctl start frostdev-stats.service`.
- Tests: `node --test stats/*.test.mjs` and `npm run test:gallery` (`server/admin.test.mjs`, `server/requests.test.mjs`,
  `server/hq-members.test.mjs` for the member role, and `server/hq-github.test.mjs` for both fake OAuth providers,
  typed identities, revocation and runner tokens).
