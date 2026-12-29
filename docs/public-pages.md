# Public pages

The hub `/` links seven projects and the guide index. `/rimeward`, `/crosspane`,
`/rimewire` and `/glaze` contain public product descriptions and demonstrations. `/privacy`
describes current website storage, provider connections and local versus shared data.
Glaze has dedicated `/glaze/privacy` and `/glaze/terms` pages with its permanent
free/no-paid-gates commitment, local-processing and optional-sharing disclosures. Motion is finite
and disabled under reduced motion. The Glaze footer, overview and guides link both.
Only these two nested Glaze paths are added to the public nginx routes; the existing
`/glaze/looks` gallery keeps its separate handler.

Glaze's primary install action matches desktop Safari or Chrome and keeps its
visual guide beside it. Safari on Mac links to the signed 3.0.5 installer disk image;
Chrome links to the extension store, with a separate 3.0.6 GitHub package. The page
labels each platform’s published version, and the Firefox preview stays on 3.0.5.
Other browsers and visitors without JavaScript
retain both platform-labelled choices. A separate Firefox preview link explains the
Firefox 140+ temporary desktop installation and its session-only lifetime. Downloads begin only when a link is chosen.

The Glaze page features its latest cover and the films of `src/data/glazeFilms.ts` in a media carousel.
One native player shows the chosen film, with sound controlled by the visitor,
English captions and no automatic playback or advancement. Clicking or tapping the
poster or a thumbnail starts playback. Each film starts at the smallest resolution
that covers the player's width in physical pixels: 720p, 1080p or 4K. Resuming a
paused film preserves its position and quality. The thumbnail rail uses
native horizontal scrolling and snap points. Previous/next controls and the rail's
arrow, Home and End keys select a film.
Reduced motion disables animated rail movement. Without JavaScript, all the
thumbnail links open their films directly. No Seedance concepts are included.
The public nginx include serves caption files as `text/vtt` and MP4 video with
byte-range support for seeking.

The Glaze page wears a seasonal skin, one flag in `src/pages/glaze.astro` (`thanksgiving`; false takes the colours,
decorations and seasonal note off together). Its art is in `public/projects/glaze/thanksgiving/`, decoration only
(`alt=""`, `aria-hidden`), and its falling leaves, garland and turkey hold still under reduced motion. Halloween's skin,
art and three films are gone.

**New in <version>** on the Glaze page and both Glaze guides is the release's changelog entry as it is grouped (Added,
Changed, Fixed), drawn by `src/components/marketing/GlazeChangelog.astro` from `changes` in `src/data/glazeRelease.json`.
`scripts/prepare-glaze-release.mjs` writes it from Glaze's CHANGELOG.md with `scripts/glaze-changelog.mjs`
(`node --test scripts/glaze-changelog.test.mjs`); `summary` is the same items as one paragraph.

The desktop project carousel animates and supports dragging, arrow keys and
pause/resume. Phones use native horizontal scrolling with snap points, so vertical
swipes scroll the page normally. All seven project links remain available without
JavaScript and with reduced motion; in that static grid a lone last card sits in the middle column. Phone rotation preserves the horizontal layout.

The background redraws immediately after drawing-buffer changes and blends quality
reductions. A controlled 260-frame WebGL replay reproduced a blank frame and an
abrupt detail change before the fix; the fixed replay contains no blank frames.

`/glaze/looks` is the Glaze Looks gallery: curated Looks built into the page, each with a live
preview painted from its code (and optional screenshots), palette chips, Copy code and "Use this Look
in Glaze", plus community Looks added in the browser from the gallery server. `/glaze/looks/submit` is
where students submit one for automated review. Search, filters, community Looks and submitting need
JavaScript; without it every curated Look and its code are still listed. The pages load nothing from
other sites. See [docs/looks-gallery.md](looks-gallery.md). Production nginx needs the `/glaze/looks`,
`/glaze/looks/submit` and `/glaze/looks/api/` locations from `ops/public-site.nginx.conf`, and the
gallery server (`ops/deploy-gallery.sh`).

`/kiln` is Kiln's product page: a mod framework and launcher for Enshrouded in early access. Its download section
shows the main files (Windows installer, Linux AppImage, .deb, .rpm when the release has one, the server pack) and
leads to `/kiln/download`, which lists every file of the release. It links Kiln's public repository, never a file in it. Kiln's pages wear
Kiln's own brand (charcoal, ember and gold from Kiln's
`branding/palette.json`, the Fraunces display face) inside the site's header and footer, without the frost background
animation; `src/layouts/KilnLayout.astro` and `src/styles/kiln.css`. `/kiln/wiki` and `/kiln/wiki/<page>` are its
wiki ("Kiln wiki" below): the Markdown pages in `src/content/kiln-wiki/`, ordered by `src/data/kiln.ts` (the build fails
when the two disagree), written for people from Kiln's own docs, with no reverse-engineering details and no paths into
Kiln's repository. Pages built but not fully tried in a real game carry a "Game test pending" badge. `/kiln/agents` shows
Kiln's agent skill (a SKILL.md and twenty-nine reference files; the skill's generated `references/api-index/` is not mirrored) and offers `/kiln/agents/kiln-modding.zip` (a stored zip built
at build time, byte-for-byte reproducible) and each file as `text/markdown` under `/kiln/agents/kiln-modding/`. The
skill's canonical copy is in Kiln's repository (`agent/skills/kiln-modding/`); `scripts/mirror-kiln-skill.sh <kiln
checkout>` copies it into `src/content/kiln-skill/`. Production nginx needs the `/kiln/` location and the `kiln` entry
of the product-page location from `ops/public-site.nginx.conf`. Every Kiln page ends with "Enshrouded is a trademark of
Keen Games GmbH. Kiln is unofficial."

**Kiln wiki.** The wiki has its own header, footer and styles (`src/layouts/WikiLayout.astro`, `src/styles/wiki*.css`,
`src/components/wiki/`), not the site's. `/kiln/wiki` asks what the reader wants to do and shows a reading path for it,
`/kiln/wiki/topics/<topic>` lists every article of a topic in chapters, `/kiln/wiki/paths/<path>` is one path as a page of
its own and `/kiln/wiki/<page>` is an article. Topics and their order are `kilnWikiSections` in `src/data/kiln.ts`; reading
paths, what each step is for, and the article that starts each chapter are in `src/data/kilnWiki.ts`. Counts, menus,
previous and next links, reading times and search all come from those two files.

- `/kiln/wiki#/<path>` opens a path, `/kiln/wiki#/` the chooser. The bare `/kiln/wiki` reopens the path a reader chose
  last (localStorage, `kiln-reading-path-v5`). `?path=<path>` on an article keeps its place in the path; the canonical
  address never has it. Without JavaScript or storage every path, topic and article is still a plain link.
- `#wiki-<topic>` (the old front page's sections) forwards to the topic's page.
- To add an article: write `src/content/kiln-wiki/<page>.md`, put `<page>` in its topic in `src/data/kiln.ts` and its
  address in `public/sitemap.xml`. Add it to a path in `src/data/kilnWiki.ts` only if it belongs in one.
- Tests: `npm run test:wiki` (the built pages: links, headings, sitemap) and `e2e/wiki.spec.ts` in
  `npm run test:palette:e2e` (Chromium, Firefox and WebKit).

**Why use Kiln.** `/kiln/why` explains how Kiln handles game updates, scales from JSON data packs and typed blocks to C# and hooks, supports multiplayer and existing loaders, and protects worlds with automatic backups. Data and verified code samples live in `src/data/kilnWhy.ts`, styling in `src/styles/kiln-why.css`, and progressive interactive controls in `src/scripts/kiln/kiln-why.ts`.

**Effect Builder.** `/kiln/effect-builder` puts visual effects together in 3D in the browser and exports them for a mod. The logic, the stage and the interface are in
`src/lib/effect-builder` (no page or asset address inside it), the files it loads in `public/projects/kiln/effect-builder`. A build renames that folder to
`effect-builder-<hash of its files>` (`scripts/effect-files.mjs`), so that a browser never mixes old and new files. Effects, shaders and pictures come from the GlimmerFX library:
`node tools/effect-builder/import.mjs <library folder>` takes a newer one in. Tests: `npm run test:effects`, and `npm run test:effects:e2e` after a build.

**Glimmer.** `/kiln/glimmer` is the home of the desktop effect builder and its downloads. Version, date, sizes and checksums stand in `src/data/glimmer-release.json`; `ops/deploy.sh`
refuses to deploy while they are placeholders (`scripts/glimmer-release.mjs`). The time line under the first picture is made from `src/data/glimmer-spell.json` and moves
`public/kiln/glimmer/film.mp4`: picture, film and time line show the same project, so they change together. Tests: `npm run test:glimmer`, once more after a build for the finished page.

**Riders of Embervale.** `/kiln/riders-of-embervale` presents the mod of that name. It is a finished static page in
`public/kiln/riders-of-embervale` (its own look, no Astro layout), written there by `tools/make-site.py` in the page's own
repository; change it there, not here. Its films lie in the `kiln-downloads` bucket and load from
`https://dl.frostdev.io/kiln/riders-of-embervale/<hash of the films>/`, its pictures from this site. While the mod can't be
downloaded, its section "How do I get it?" says to install Kiln and wait; update that section when it can.

**Refined Bodies.** `/kiln/refined-bodies` presents the mod of that name, which is still in development. It is a finished
static page in `public/kiln/refined-bodies` (its own look, no Astro layout), written there by `tools/make-site.py` in the
page's own repository; change it there, not here. Its films lie in the `kiln-downloads` bucket and load from
`https://dl.frostdev.io/kiln/refined-bodies/<hash of the films>/`, its pictures from this site. Its section "Refined
Bodies" says that it is not out yet; update that when it is. Its scripts carry `data-cfasync="false"`: keep that.

**Data Pack Generator.** `/kiln/datapack-generator` builds Kiln data packs and data-only mod ZIPs in the browser.
Its validators compile schemas mirrored from the release identified in `src/lib/datapack/schema/README.md`.
Its browsable game index carries identifiers, numeric metadata, buff names, and arsenal sources exported from Kiln’s client catalog. Localized names and art for items and creatures come from `assets.kiln.nexus` for the same data build. The browser can also read a catalog from the user’s installation. To include drop-table labels, pass the output of Kiln’s `tools/registrygen/regmap_entries.py` for the same game build as the third argument to `scripts/export-kiln-datapack-index.mjs`. The exporter checks that every drop-table GUID agrees.

**Kiln's API reference.** `/kiln/api/` is not built here: it is the newest Kiln release's DocFX site (the modder's guide
and the API reference), uploaded with the release by Kiln's `tools/release/publish.sh --sdk-site` and served by nginx
(`location ^~ /kiln/api/`, a symlink to the release's `sdk/api/`; every release keeps its own copy at
`/kiln/downloads/<version>/sdk/api/`). Kiln's DocFX template (`tools/docs-site/template/` in Kiln's repository) copies
this site's Kiln frame: the header and footer of `MarketingLayout.astro` on a `/kiln` page, the charcoal-and-ember colours,
the Fraunces face and the layout the wiki had before its reading paths; change it there too when the frame here changes.
The Kiln header's "API reference" link and the wiki's footer and Browse topics panel point at it; a wiki page lists the API reference's service pages it explains
(`kilnWikiApi` in `src/data/kiln.ts`, the other direction of Kiln's `tools/docs-site/wiki.json`). A service whose page the
published site does not have yet (`Kiln.Pets` and `Kiln.Taming`, new in dev.32 beta 1) is listed in `kilnApiBeta` in the same
file: its chip is marked "beta" and opens the same service's file in the agent skill (`/kiln/agents/kiln-modding/references/`)
instead of a 404. Delete the entry when the release that has the page is published.

**Docs palette.** The wiki, the Kiln pages in the marketing layout (not Crucible, the build shell or `/kiln/build`) and every page
of the API reference load `/kiln/palette/palette.js` (`src/palette/boot.ts`, a small loader; `scripts/kiln-palette.mjs`
builds it and the lazily loaded `c-ui.<hash>.js` into `dist/kiln/palette/`). Ctrl/⌘K, `/` or the header's Search
button opens it. It searches on the device: `/kiln/palette/wiki.json` (`src/pages/kiln/palette/wiki.json.ts`) and the
API reference's `palette-index.json`, then `palette-members.json` (both written with each API reference by Kiln's
`tools/docs-site/palette_index.py`). `window.kilnPalette` (`open`, `close`, `toggle`, `isOpen`, `prefetch`) is its API;
the DocFX template's own search box hands off to it. Recently opened results stay in localStorage
(`kiln-palette:recent`), a Kiln AI conversation in sessionStorage (`kiln-palette:chat`). Tests: `npm run test:palette`
(units) and `npm run test:palette:e2e` (Playwright on `dist/` with `KP_API_SITE` set to a local DocFX build;
`e2e/serve.mjs` runs Kiln AI on a mocked OpenRouter).

**Kiln AI.** The docs chat in the Kiln pages' palette answers questions from the wiki and the API reference. Its
endpoint is `/kiln/ai/chat` in the gallery server (`server/docs-chat.mjs`; nginx `location = /kiln/ai/chat`, no
cookies, no access log, no buffering). `GET` answers `{ enabled, left, perDay, resets, maxChars, maxTurns, model }` for
the visitor's network and counts nothing (`model`: `{ name, maker, via }`, the palette's footer line "Kiln AI uses
<name> from <maker> via <via>."). `POST` takes `{ messages: [user, assistant, …, user], page }` as JSON from
frostdev.io's Origin only (any `model` in it is ignored) and answers a server-sent event stream: `meta` (questions left
and the answering `model`), `sources` (the numbered
docs given to the model, each a `/kiln/…` link), `delta` pieces of the answer, then `done` (or `error`). Refusals
before the stream are JSON `{ error, message }`: `origin`, `invalid`, `turns`, `limit` (429), `slow` (429, five a
minute from one network), `busy` (503, everyone's daily cap or spend), `off` (503) and `docs` (503).
- **The docs** are this site's public files, fetched from `DOCS_SOURCE`, kept in memory and checked again every ten
  minutes with their ETags (a failed fetch keeps the last good copy; any one file may be missing):
  `/kiln/palette/wiki-corpus.json` (the wiki in sections), `/kiln/api/palette-index.json` (types and members),
  `/kiln/api/palette-members.json` (members' declarations and summaries) and `/kiln/api/palette-corpus.json` (the API
  reference's types, guide sections and service pages). Retrieval is a BM25 index over them; a type or member the
  question names exactly comes first, with the named members' lines.
- **The model** is one of two providers' (the env sets the first default; the owner can change it in HQ, below):
  - `openrouter`: OpenRouter with the gallery's `OPENROUTER_API_KEY` and `provider.data_collection: "deny"`. The default
    is Z.ai's GLM-5.3 Flash (`z-ai/glm-5.3-flash`): any `z-ai/…` model is pinned to Z.ai (`provider.only: ["z-ai"]`, no
    fallbacks; OpenRouter lists Z.ai as not training on requests; it may keep them under its own terms, and it serves
    the model from Singapore). Every chunk's model must be the chosen maker's (`meta-llama/…` for a Llama), a `z-ai`
    model's provider must be Z.ai, and text before any chunk names its provider stops the answer (fail closed).
    `:free` variants are refused (their providers may keep requests), and so is `:online` (a paid web search that sends the question to a search provider).
  - `cloudflare`: Workers AI's OpenAI-compatible `https://api.cloudflare.com/client/v4/accounts/{CLOUDFLARE_ACCOUNT_ID}/ai/v1/chat/completions`
    with `CLOUDFLARE_AI_TOKEN` as a bearer (an API token with **Workers AI Read** and **Workers AI Edit** on the account;
    Read alone lists the models), `stream: true` and `stream_options.include_usage`. The model id is only ever in the
    JSON body; the account id must be 32 hex digits. Without both settings Cloudflare is unavailable: a line at start
    says so, its pinned models are left out, and if `DOCS_CHAT_PROVIDER=cloudflare` the public default stays
    OpenRouter's. Thinking models (`zai-org/glm-…`, `gemma-4`, `gpt-oss`, `qwen3`, `deepseek-v4`) get
    `reasoning_effort: DOCS_CHAT_EFFORT`.
  - Model ids are data: `openrouter:maker/model[:variant]` or `cloudflare:@cf/maker/model`, no `..`, spaces, queries or
    extra slashes, and then on the pinned list (`DOCS_CHAT_MODELS` and the env default) or in the provider's own
    catalog. An env model id that fails the grammar switches Kiln AI off. It has no tools; the
  sources are marked as data, not instructions, and it may link only the sources' own addresses. GLM-5.3 Flash always
  thinks (OpenRouter lists its reasoning as mandatory, with the efforts low, high and max and no budget of its own),
  and its thinking counts toward `max_tokens`. So the request asks for the answer's budget plus thinking's own
  allowance at the low effort with the reasoning left out, and the server ends the visible answer itself at its budget
  (4 characters a token, `done` with `finish: length`).
- **Settings** (all optional, in `/etc/glaze-gallery.env`): `DOCS_CHAT` (`on`; `off` switches it off),
  `DOCS_CHAT_PROVIDER` (`openrouter` or `cloudflare`), `DOCS_CHAT_MODEL` (`z-ai/glm-5.3-flash`; on cloudflare
  `@cf/zai-org/glm-5.3-flash`), `DOCS_CHAT_MODELS` (the pinned list, `provider:model,…`), `CLOUDFLARE_AI_TOKEN` and
  `CLOUDFLARE_ACCOUNT_ID`, `DOCS_CHAT_OPENROUTER_DAILY_USD` (3) and `DOCS_CHAT_CLOUDFLARE_DAILY_USD` (1; each at most
  `DOCS_CHAT_DAILY_USD` unless set), `HQ_OWNER_EMAILS` (below), `DOCS_CHAT_EFFORT` (`low`; `high` or `max`, never off),
  `DOCS_CHAT_PER_DAY` (50 questions a UTC day per network: an IPv4 address or an IPv6 /64),
  `DOCS_CHAT_QUESTIONS_PER_DAY` (1500, everyone together), `DOCS_CHAT_DAILY_USD` (3, everyone's spend a day),
  `DOCS_CHAT_MAX_CHARS` (600 characters a question), `DOCS_CHAT_MAX_TURNS` (10 questions a conversation),
  `DOCS_CHAT_HISTORY` (6 earlier messages sent along; earlier answers cut to 2,400 characters),
  `DOCS_CHAT_MAX_TOKENS` (1500, the visible answer), `DOCS_CHAT_THINKING_TOKENS` (8000, thinking's allowance on top),
  `DOCS_CHAT_TIMEOUT` (60000 ms for a whole answer, at most 85000: nginx waits 90 s),
  `DOCS_CHAT_CONTEXT_CHARS` (14000 characters of sources, at most eight) and `DOCS_SOURCE` (`https://frostdev.io`).
- **Suggested pinned list** (each Workers AI id checked against Cloudflare's catalog and price list, December 2026):
  `DOCS_CHAT_MODELS=openrouter:z-ai/glm-5.3-flash,cloudflare:@cf/zai-org/glm-5.3-flash,cloudflare:@cf/google/gemma-4-26b-a4b-it,cloudflare:@cf/meta/llama-4-scout-17b-16e-instruct,cloudflare:@cf/mistralai/mistral-small-3.1-24b-instruct`
  (the same GLM on both routes, Gemma 4 26B A4B, Llama 4 Scout 17B and Mistral Small 3.1 24B; `SUGGESTED_MODELS` in
  `server/docs-chat.mjs`).
- **Cost**: each question reserves its worst case against the day's spend and its provider's before the model is
  asked: the prompt at 3.5 characters a token plus the whole output budget, answer and thinking, at the model's price
  (GLM-5.3 Flash: $0.15 and $0.50 per million, about $0.006 at the defaults; a typical answer costs about $0.001).
  The price comes from the owner's saved choice, the provider's catalog (OpenRouter's per-token prices, Workers AI's
  `price` property), then the built-in table (`CLOUDFLARE_PRICES`: Workers AI's $0.011 per 1,000 neurons, per model,
  December 2026; the 10,000 free neurons a day are ignored); a model with no price, or a zero one, is reserved as a dear
  one (`UNKNOWN_PRICE`: $15/$75 per million on OpenRouter, $1.50/$7 on Workers AI). The reservation becomes the cost
  OpenRouter reports, or Workers AI's reported tokens at the model's price, when the answer ends (the estimate stays
  when neither comes). A question is given back only when nothing was answered and nothing was
  spent (OpenRouter refused it outright, or was unreachable); a timeout, a refusal, an empty answer or a dropped
  stream stays counted, so failures can't be used to go past a network's daily limit. Only a network error or a 429 or
  5xx status before the stream starts is tried once more: a started stream can't be cancelled, so it may be billed.
  A full day of 1500 typical questions is about $1.60, under the $3 cap.
- **The owner's settings in HQ** (`#kiln-ai`, `server/admin/kiln-ai.js`): only for `HQ_OWNER_EMAILS` (Google accounts,
  each also in `ADMIN_EMAILS`; unset, nobody). The section is `owner` in `server/hq-access.mjs`: another admin gets the
  plain 404 of a route that doesn't exist (and a page without its script, rail entry or view), a member the usual 403,
  someone signed out 401. It shows the model answering now (env default, or chosen in HQ and when), today's questions,
  spend per provider against its cap and answers per model, and changes the public model: a provider, then one of its
  models (the pinned list first, then the provider's live catalog: OpenRouter's `/api/v1/models`, Workers AI's
  `/ai/models/search?task=Text Generation`, kept an hour). Saving answers public questions with it at once and keeps it
  in the gallery's `kiln_ai_model` table (with its name, maker and price), so a restart keeps it; "Reset to the env
  default" deletes it. Each change logs one line naming the model (never the email). Endpoints (HQ session, and Origin
  plus `x-csrf-token` for POST): `GET /hq/api/kiln-ai` (the overview), `GET /hq/api/kiln-ai/catalog?provider=`, `POST
  /hq/api/kiln-ai/model` `{ provider, model }`, `POST /hq/api/kiln-ai/reset`, and `POST /hq/api/kiln-ai/chat` (the
  owner's test questions, `{ messages, page, model }` with any pinned or catalog model; nginx's
  `location = /hq/api/kiln-ai/chat` streams it with HQ's cookie). The palette asks `GET /hq/api/kiln-ai` once when the
  chat opens: the owner gets a model picker in the chat's title bar, everyone else nothing.
- **Privacy**: nothing is stored but the day's counters in the gallery's `quota` table (questions per network as a
  keyed hash whose key changes daily, questions from everyone, the day's spend in all and per provider, answers per
  model), deleted by the hourly sweep after the day ends. nginx keeps no access or error log for `/kiln/ai/chat` and holds the body in memory only. No
  question, answer, page, address or cookie is kept or logged; an error is logged as its kind or status code only.
  `/kiln/privacy#kiln-ai` tells visitors this, and that questions go to the chosen model either through OpenRouter to
  a provider of it or to Cloudflare Workers AI, with the chat naming the model: keep it true, and change it before
  Kiln AI uses a third route.

**Kiln on Discord.** `/kiln/discord`, `/kiln/privacy` and `/kiln/terms` belong to the Kiln app on Discord (the bot in
the Kiln Discord server, named KilnBot until November 2026) and to the Kiln Launcher's optional Discord features. They
are the three addresses the app's settings in Discord's developer portal point to: the install link's custom URL
(`/kiln/discord`: the app is not offered for other servers, so the page sends people to the Kiln server and the
launcher), the privacy policy URL and the terms of service URL. Plain reading pages in Kiln's layout
(`src/pages/kiln/discord.astro`, `privacy.astro`, `terms.astro`), no scripts. The privacy page must stay true to what
the app and the launcher do: update it, with its date, before a launcher release that changes what is sent or kept.

**Crucible.** `/kiln/crucible` is Crucible, Kiln's modpack platform (design: the dev.29 modpack-share DESIGN.md in the
Kiln wave folder). Its pages are served by the Crucible service (crucible repository; Docker crucible on 127.0.0.1:8792,
nginx `location ^~ /kiln/crucible/` and `= /kiln/crucible` in `ops/public-site.nginx.conf`), but they are this site's:
`src/pages/kiln/crucible/shell/{browse,pack,creator,missing,blueprints,blueprint}.astro` build page shells (`KilnLayout` with `shell`: no
canonical or Open Graph tags of their own, a `crucible-head` marker and an empty `crucible-data` script instead), the
service reads them from `/opt/frostdev-public/current` and fills in each page's title, Open Graph tags (the pack's
1200x630 card for Discord unfurls) and data, and `src/scripts/crucible/*.ts` render the page from that data and the
public API (`/kiln/crucible/api/v1`): browse and search with facets (tags, game build, where it runs, server pack,
number of mods, sort; the address keeps the query), a pack's page (cover, creator, version, download size, game build,
Kiln range, "Open in Kiln" via `kiln://crucible/<code>` with the "Get Kiln" steps when nothing opens after 2 s, the
share code, mods and credits with links, versions, checks, comments with one level of replies, upvotes, reports), a
creator's packs (`/kiln/crucible/u/<discord id>`; to the creator also their link packs), "Got a code?" on every page,
and the account: "Sign in with Discord" goes to the Kiln relay's `/kiln/signin/web?return=<page>`, which sets the
`__Secure-crucible` cookie (Path=/kiln/crucible, HttpOnly, 30 days); Sign out and "Sign out and forget me" call the
service. Text from people is only ever set as text. Look: `src/styles/crucible.css` (the Crucible art's navy, cyan,
indigo and molten orange inside Kiln's frame), art in `public/projects/crucible/` (webp from the Crucible brand art).
The Crucible nav link shows on Crucible's pages only. **Legal text:** the copyright page
(`src/pages/kiln/crucible/[legal].astro`, served by the Crucible service at `/kiln/crucible/copyright`) and the Crucible
sections of `/kiln/privacy` and `/kiln/terms` (`#crucible`) are live since 2026-11-20 (owner-approved). The designated
agent's registration with the U.S. Copyright Office is pending: the page names the agent but claims no registration
until it is confirmed. **Get Kiln resume:** the pack page's "Get Kiln" opens `/kiln/download?crucible=<CODE>`; with a valid code
(`src/lib/crucibleResume.ts`, `src/scripts/kiln/crucibleResume.ts`) the download page shows "Step 2: start Kiln. It
opens <pack>." (the title from the public `/codes` API, "the pack" when Crucible can't be reached), saves the Windows
installer and the AppImage as `<name>.crucible-<CODE>.<ext>` (the `download` attribute; the files are on this
origin) and copies the pack's link on a launcher download click. The launcher reads the code from its installer's or
AppImage's name, or from the clipboard, once at its first start (Kiln's docs/kiln/launcher/crucible.md, "Come back
after installing Kiln"). `npm run test:crucible` tests the names and codes. Local run and browser tests:
the crucible repository's `scripts/web-dev.mjs --site dist` and `scripts/web-e2e-mac1.sh`.
**Blueprints** (builds saved with Kiln Shaper, a Crucible content type next to packs; API: the crucible repository's
Blueprints API, `/kiln/crucible/api/v1/blueprints`): `shell/blueprints.astro` is the browse page at
`/kiln/crucible/blueprints` (words, tags as chips, sort; "Share your build": how to share from the game, which gives a
link-only Crucible code without signing in, and a signed-in form that shares a `.kschem` file here, listed for
everyone or by code only, taking the picture saved in the file; "Your blueprints" with who can open each and Remove),
`shell/blueprint.astro` is a blueprint's page at `/kiln/crucible/blueprints/<KS-code>` (picture, size, the Crucible
code with the steps to open it in Shaper, the file, upvotes, reports, comments for listed ones; to the owner who can
open it and Remove). A Modpacks / Blueprints switch (`CrucibleSwitch.astro`) sits on both browse pages; "Got a code?"
opens `KS-` codes on the blueprint page and pack codes on the pack page; `missing` says "blueprint" under
`/kiln/crucible/blueprints`. Scripts: `src/scripts/crucible/{blueprints,blueprint,bp}.ts`, comments shared with the
pack page in `comments.ts`, the pure parts in `src/lib/crucibleBlueprints.ts` (tested by `npm run test:crucible`).
Players read "blueprint" and "Crucible code", never the file format's name. Uploads are JSON up to 12 MiB, so
`ops/public-site.nginx.conf` gives the three upload addresses (`= /kiln/crucible/api/v1/blueprints`, its alias
`= .../schematics` for Shaper test builds, and `= .../anonymous/blueprints`) `client_max_body_size 13m`; everything
else under `/kiln/crucible/` keeps 2m. Install them with the Crucible release that serves Blueprints.

`/kiln/roadmap` is Kiln's roadmap: every release with what it brought (new, improved, fixes), the next release, the
planned ones after it, the 1.0 milestone with what 1.0 needs before the API freeze, and the planned features with no
release yet, shown as "After 1.0". A milestone's optional `items` have the shape of the `later` features (title, text,
area, note); a milestone with items is a disclosure like a release, and its items take part in the search, the area
and status filters (they count as coming up), the by-area view and Expand/Collapse all. Its data is
`src/data/kilnRoadmap.json`, read and checked by `src/lib/kilnRoadmap.ts` (an unknown area, kind or status, a release
listed twice, releases out of order or a released one without a date fail the build). The game test filter hides
itself when no feature has `gamePending`. Availability is separate. The page shows `held` features as switched off
(`all`), limited to dedicated servers (`hosted`) or optional (`opt-in`). An upcoming feature lists the ones it
enables in `switchesOn`. Kiln's `roadmap.py ship` drops their `held`. The page also clears these labels if the
download data arrives first. A milestone stays under Coming up when the release it follows ships.
An upcoming release may carry a `note` that replaces the
page's default sentence about its state. Without JavaScript the
page is the timeline, each release a disclosure. With it, a toolbar adds search (`/` focuses it, matches are
highlighted), area chips (several at once), Shipped / Coming up, fixes on or off, "game test pending" only, a by-area
view, upcoming-first or oldest-first order, expand and collapse; the address keeps the state (`?q=`, `?area=`,
`?show=`, `?fixes=0`, `?pending=1`, `?view=areas`, `?order=oldest`) and `#dev-27` opens that release. The rail at the
top links every release, oldest to newest, and starts at the current one. `/kiln` has a roadmap section with the next
release and the planned ones. Future items name no dates, no internal plan sizes and nothing that is not public; dates
of releases are their GitHub publish time as a New York date, as `kilnRelease.json` has it.

Kiln releases. The release folder from Kiln's release tooling (`kiln-<version>/`) is served at
`/kiln/downloads/<version>/` without its `nexus/` and `updates/` folders (see "Kiln Launcher self-update" in
`ops/public-site.nginx.conf`). `src/data/kilnRelease.json` describes the current release, and `/kiln`, `/kiln/download`
and the stable links all read it through `src/lib/kilnDownloads.ts`. To publish a release:

1. Put the finished folder on the download host (the Kiln repository's `tools/release/publish.sh` does).
2. Regenerate the data from that folder:
   `node scripts/kiln-release-data.mjs <release folder> --verify` (add `--released YYYY-MM-DD` when README.txt has no
   "Built" date or the date is wrong). It lists every downloadable file with its size and SHA-256 (from the folder's
   `SHA256SUMS`, computed when a file is not listed), and fails, writing nothing, when the Windows setup program,
   AppImage, .deb, runtime zip or server pack is missing. Unless `--out` or `--no-notes` is passed, it also imports
   the folder's `RELEASE-NOTES.md` via `scripts/kiln-release-notes.mjs` into `src/data/kilnReleaseNotes.json` and
   `src/data/kiln-release-notes/<series>.json`, updating `/kiln/announcements` and `/kiln/announcements/<id>`
   automatically (`node --test scripts/kiln-release-notes.test.mjs`). Read its warnings: an unknown file is listed under its own
   name, and a file the web server cannot read (not world-readable) is reported. A launcher-only folder (no author
   downloads under `sdk/` or `samples/`) keeps the Mod authors group from the existing `src/data/kilnRelease.json`,
   including its files, labels, sizes and hashes. The group records its original release version, which the page
   shows and uses for download and checksum links, even after several launcher-only releases. `--previous <file>`
   can supply another release's JSON; `--out` only changes the output path. If no previous author downloads are
   available, the script fails without writing. Full releases use only their own files. `--verify` recomputes hashes
   for the current folder, not the carried downloads.
3. Review `git diff src/data/kilnRelease.json`, then `npm run check && npm run build`. The build warns when a file in
   the data has no size or SHA-256 (the data was not generated from a real folder yet).
4. Update the wiki, the "Not finished" lists and the download note on `/kiln` for the release, and the roadmap: move
   the release from `upcoming` to `released` in `src/data/kilnRoadmap.json` with what actually shipped (until then the
   page shows it as released, on `kilnRelease.json`'s date, with its planned list), and mark the following release
   `next`. The released entry may leave out `date` while it is the release `kilnRelease.json` names: it takes that
   date, and the build fails if the release data does not name it yet. Commit and deploy.

`/kiln/stats` is not a public page: it redirects to the owner's private dashboard, [frostdev HQ](hq.md) (`/hq#kiln`),
which shows Kiln's download statistics ([Kiln download statistics](kiln-download-stats.md)). Neither is part of the
static build, and `robots.txt` disallows both.

`/kiln/download` ("Download Kiln") groups the files by who needs them: the launcher as large buttons, then dedicated
servers (server pack, kilnctl, systemd units), manual install (the runtime zip and its instructions), mod authors
(SDK packages, the `kiln` command, the VS Code extension, the sample mods in a collapsed list) and source and notes.
Each file shows its size and SHA-256 (a disclosure; a Copy button appears when JavaScript runs), and the page explains
how to check a download and why Nexus Mods may hold some files. Without JavaScript every download is still a plain
link. The stable links `/kiln/download/windows`, `/linux`, `/deb`, `/server`, `/runtime` (and `/rpm` when the release has
an .rpm) are static pages generated from the same data: each sends the browser to the current version's file with a
zero-second meta refresh and shows the same file as a button, so they work on static hosting behind nginx and never
need editing per release. They are `noindex` and not in the sitemap. `scripts/kiln-release-data.test.mjs` tests the script.

Kiln's pages have screenshot slots, invisible to readers: `<!-- shot: name | what it shows -->` in the wiki and
`{/* shot: ... */}` on the product page. `grep -rn "shot:" src/content/kiln-wiki src/pages/kiln.astro` lists them. To
fill one, add `public/projects/kiln/shots/<name>.webp` and replace the comment with
`![what it shows](/projects/kiln/shots/<name>.webp)`.

`/guides` links seven comprehensive project guides:

- `/guides/rimeward-first-workspace`
- `/guides/crosspane-two-computers`
- `/guides/rimewire-agent-handoffs`
- `/guides/frostsim-first-simulation`
- `/guides/loothing-raid-loot`
- `/guides/glaze-safari`
- `/guides/glaze-chrome`

Every article has chapter navigation, practical steps, troubleshooting and project
references. Animated examples are finite or offer pause/play, respect reduced
motion and make no real application or model calls. Chapter navigation follows
scrolling and remains usable on small screens. Content is present without JavaScript.

All seventeen routes have HTTPS canonical URLs, anonymous access and indexable
metadata. Robots and sitemap list the public content. Existing publisher metadata
and ads.txt are inert; the site loads no advertising script.

Production nginx serves only these pages, crawler files, `/_site/` and `/projects/`
from this static release. Unknown guides return 404. Account, dashboard, API,
Rimeward `/_astro/` assets and remote runtime routes keep their existing server
handling and authentication. Crawler directives do not provide access control.

The Website workflow runs Node 22, a clean install, TypeScript checking, an Astro
build and static artifact assertions. Public browser acceptance covers all seventeen
pages at 1440, 390 and 320 pixels, canonical metadata, all 59 chapter anchors,
mobile navigation, demo controls and loaded assets. Publication additionally
checks every HTML page and crawler file against the immutable release at the
origin and public HTTPS. Rimeward tests and installer workflows are separate.
Carousel acceptance additionally covers Chromium touch gestures, all six
destinations, keyboard navigation, rotation and reduced motion at 320, 390 and
760 pixels. WebKit checks cover layout and keyboard focus at those widths.
These are browser checks, not physical-device acceptance.

## Kiln build progress

`/kiln/build` shows the progress of Kiln's current release build, live: the version, a progress ring, the stage it is
on, the time elapsed, when it should finish, and every stage with how long it took (or took in the last release). The
page (`src/pages/kiln/build.astro`) is static; its script polls `/kiln/updates/build/status.json` every 5 seconds and
moves the numbers between two readings. States: Building, Publishing (built, not yet in the update feed), Live (the
feed serves this version), Stopped (the run ended before its last stage). Without JavaScript it points to the roadmap.

The status file is written by `ops/kiln-build-status.py`, which runs on the build PC as the user unit
`kiln-build-status` (`systemd-run --user --unit kiln-build-status python3 ops/kiln-build-status.py`). It reads the
newest release run's log (the `== stage (Ns)` lines of Kiln's `tools/release/release.sh`), takes each stage's expected
time from the last finished run, and uploads the JSON to `/opt/frostdev-downloads/kiln/updates/build/` over ssh, where
the existing `/kiln/updates/` location serves it uncached. Only stage names from a fixed table, times and the version
go out: no path, commit, host or log line. The update-check statistics do not count this file (they count
`/kiln/updates/<channel>/latest.json` only).

To tell "Live" from "Publishing" the script reads `/kiln/updates/dev/latest.json` (user agent `kiln-build-status`), at
most once every 10 minutes: it keeps the last answer in between, so "Publishing" can last up to 10 minutes after the
feed already serves the version. Until 2026-12-07 it asked on every 5-second loop (about 12 requests a minute, 17,000 a
day), which the active-users statistics counted as launcher checks; the statistics now count only the launcher's own
updater (`stats/kiln-updates.mjs`, [Kiln download statistics](kiln-download-stats.md)), and the change takes effect when the
unit is stopped (`systemctl --user stop kiln-build-status`) and started again with the `systemd-run` line above.

## Kiln downloads: old releases in R2

Since 2026-12-01 the server keeps only the newest Kiln releases whole on disk (`/opt/frostdev-downloads/kiln/downloads`).
The large files (5 MiB and up) of older releases live in Cloudflare R2, bucket `kiln-downloads`, public as
`https://dl.frostdev.io/kiln/downloads/<version>/...`. nginx fetches a file that is not on disk from there and passes
it through (`location @kiln_r2` and `error_page 404 = @kiln_r2` in `ops/public-site.nginx.conf`), so every
`/kiln/downloads/` URL still answers 200 or 206 from frostdev.io: old links, the launcher's downloads and the
Cloudflare download counts are unchanged. Small files stay on disk: signatures, update feeds, NuGet indexes, notes and
each release's `sdk/api` reference.

- Moving more: `ops/kiln-move-old-to-r2.sh [KEEP] [--delete]`, kept on the server as `~/kiln-move-old-to-r2.sh`. It
  copies, compares (`rclone check`) and only then removes; it never touches the newest KEEP releases, a release an update
  feed names, or folders that are not releases (private builds such as `diag-*`, `hotfix-*`, `xhl-*`). Not on a timer.
- The server's rclone remote is `r2kiln:`; its key can read and write objects in that one bucket only.
- `tools/release/publish.sh` in the Kiln repository is unchanged: new releases go to the server's disk.


## Security reviews

`/security` says what a frostdev security review is (one file, read without running it, published with its SHA-256)
and what it is not (a promise of safety), lists the audited files, explains how to check a file's SHA-256 and takes
review requests. Each review has a plain-words report at `/security/reports/<slug>` and, optionally, technical notes
at `/security/reports/<slug>/technical`. The footer and the Kiln page ("Safe by default") link the page.

- **The list** is `src/data/securityReviews.json`, newest first: name, kind, author, version, mod id, the source page,
  the download's name, size and SHA-256, the main file's name, size and SHA-256, the review date, a verdict and a
  one-paragraph summary. `src/lib/securityReviews.ts` checks it at build time and fails the build on a malformed hash
  or date, an unknown verdict, a missing report, a report that does not contain both hashes, a private path
  or internal name (`/mnt/`, `/home/`, `~/`, `scratch/`, `origin/`, `WRITEUP.md`, `ANALYSIS.md`) in the text, or the word "safe" in a title or summary.
- **Verdicts** (labels in `securityReviews.ts`): "No malicious behavior found", "Concerns found", "Malicious behavior
  found", "Inconclusive". Never "safe".
- **Reports** are Markdown in `src/content/security-reports/<slug>/`: `report.md` (required) and `technical.md`
  (optional), without a top-level heading (the page has the title). The writer's text is published as written; only
  formatting changes, and private paths and internal branch names are taken out.
- **Adding a review**: a folder with its report, an entry at the top of the JSON, then the new routes in
  `public/sitemap.xml`, `ops/deploy.sh` (page list and route checks) and `.github/workflows/site.yml` (page list).
  `public/robots.txt` already allows `/security/reports/`.
- **Requests**: the form posts JSON to `POST /security/api/request`, which nginx passes to the gallery server
  (`server/security-requests.mjs`) without cookies and without an access log. Fields: name (required, 120
  characters), download link (required, http or https, 500), version (40), why (1,000), contact (none, a Discord name
  or an email address, 120). A hidden honeypot field drops bots silently. Limits: 3 requests a UTC day from one
  network (an IPv6 /64 counts as one), 50 a day in all, 500 waiting at once. The network is counted only as a keyed
  hash whose key changes daily; the counts are deleted when the day ends. The link is stored as text and never
  fetched. Requests are handled in HQ ([frostdev HQ](hq.md), Security requests).
- **Retention** (also on `/privacy#security-requests`), counted from the decision, never from a later edit of the
  note or report: declined requests are deleted 30 days after the decision; done requests lose their contact details
  30 days after and are deleted a year after (the published review is the lasting record). Requests waiting for a
  decision stay until decided. A deletion request is handled by deleting the request in HQ.
