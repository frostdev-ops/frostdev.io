---
title: "Docker dedicated server"
nav: "Docker server"
description: "Run a Kiln-modded Enshrouded dedicated server with Docker Compose: coordinated SteamCMD and Kiln updates, isolated mod and config sync, atomic backups, and optional Kilnwarden."
status: "works"
updated: "2026-12-29"
---

> **Status:** live-tested end-to-end on Linux with Enshrouded dedicated server build `27235125`, Kiln `0.2.0-dev.32.33`, `/dev/ntsync`, and opt-in Kilnwarden `0.3.1` (non-root `PUID=1000`, SteamCMD bootstrap, `starting -> healthy` UDP `A2S_INFO`, Kilnwarden HTTPS `200`, atomic `savegame/` + `kiln/data/` backup and offline restore, and clean `SIGTERM` exit `0`). Report any host-specific quirks or multi-player issues in Discord or GitHub.

Run a Kiln-modded Enshrouded dedicated server in Docker with coordinated SteamCMD and Kiln updates, safe mod and config syncing, atomic backups, and opt-in Kilnwarden.

- **Image:** `registry.frostdev.io/kiln/server:latest`
- **Tags:** `latest`, `dev`, and pinned release tags such as `0.2.0-dev.32.33`
- **Base stack:** Ubuntu 24.04, SteamCMD, pinned `GE-Proton11-11` Wine (`Graphics=null`), `kilnctl`, and the Kiln server runtime

Zero Enshrouded game files (`enshrouded_server.exe` or `.kfc` data) are baked into the container image. SteamCMD downloads and updates Steam app `2278520` inside your persistent `/data` mount at runtime.

## Quick start (Docker Compose)

Save this as `compose.yml` in a new folder:

```yaml
services:
  enshrouded:
    image: ${KILN_SERVER_IMAGE:-registry.frostdev.io/kiln/server:latest}
    container_name: ${CONTAINER_NAME:-kiln-enshrouded}
    restart: unless-stopped
    stop_grace_period: 120s
    ports:
      # Enshrouded uses a single UDP port (queryPort) for both game traffic and server queries
      - "${QUERY_PORT:-15637}:${QUERY_PORT:-15637}/udp"
      # Bound to localhost by default; set KILNWARDEN_BIND_HOST=0.0.0.0 if exposing LAN/reverse proxy
      - "${KILNWARDEN_BIND_HOST:-127.0.0.1}:${KILNWARDEN_PORT:-8080}:${KILNWARDEN_PORT:-8080}/tcp"
    # Uncomment on Linux 6.14+ hosts with kernel ntsync support for lower Wine sync overhead:
    # devices:
    #   - /dev/ntsync:/dev/ntsync
    volumes:
      - ./data:/data
      # Alternatively split directories individually:
      # - ./server:/data/server
      # - ./mods:/data/mods
      # - ./config:/data/config
      # - ./backups:/data/backups
      # - ./prefix:/data/prefix
      # - ./state:/data/state
    env_file:
      - path: .env
        required: false
    environment:
      PUID: ${PUID:-1000}
      PGID: ${PGID:-1000}
      TZ: ${TZ:-UTC}

      SERVER_NAME: ${SERVER_NAME:-Kiln Enshrouded Server}
      SERVER_SLOT_COUNT: ${SERVER_SLOT_COUNT:-16}
      QUERY_PORT: ${QUERY_PORT:-15637}
      SERVER_CONFIG_MODE: ${SERVER_CONFIG_MODE:-merge}

      KILN_CHANNEL: ${KILN_CHANNEL:-dev}
      KILN_VERSION: ${KILN_VERSION:-latest}
      UPDATE_ON_START: ${UPDATE_ON_START:-true}
      KILN_HOLD_UNSUPPORTED_GAME_UPDATE: ${KILN_HOLD_UNSUPPORTED_GAME_UPDATE:-true}
      UPDATE_CRON: ${UPDATE_CRON:-}

      KILNWARDEN_ENABLED: ${KILNWARDEN_ENABLED:-false}
      KILNWARDEN_PORT: ${KILNWARDEN_PORT:-8080}

      BACKUP_ENABLED: ${BACKUP_ENABLED:-true}
      BACKUP_CRON: ${BACKUP_CRON:-0 */4 * * *}
      BACKUP_BEFORE_UPDATE: ${BACKUP_BEFORE_UPDATE:-true}
      BACKUP_ON_STOP: ${BACKUP_ON_STOP:-true}
      BACKUP_KEEP: ${BACKUP_KEEP:-20}
```

Optionally create a `.env` file next to `compose.yml` to override defaults (for example, to pin a specific tag with `KILN_SERVER_IMAGE`), then start the server:

```sh
mkdir -p data
docker compose up -d
docker compose logs -f
```

Before your first start, check three host details:

- **Linux UID/GID:** if `id -u` or `id -g` is not `1000`, set `PUID` and `PGID` in `.env` before running `docker compose up -d` so the container does not `chown` `./data` to `1000:1000`. Any non-zero UID and GID works, including ones that already belong to an account inside the image (such as `games` `5:60` or `nobody` `65534:65534`): the container gives that account the writable home `/data/state/home`, which SteamCMD needs. That takes the Kiln image from Kiln 0.2.0-dev.33.1 or later; with an older image such a `PUID` makes SteamCMD stop with `Failed to install app '2278520' (Missing configuration)` or `(Missing file permissions)`, so pick an unused UID there (such as `1000`). `0` (root) is always refused.
- **Firewall and port forwarding:** open and forward **UDP** port `15637` (`QUERY_PORT`, which Enshrouded uses for both game traffic and server queries; the legacy separate `15636` game port is no longer used) on your host firewall, cloud security group, and router. Do **not** expose `8080/tcp` (Kilnwarden) on your router or public firewall unless you intentionally front it with TLS and restricted access.
- **Platform and Windows Docker Desktop:** the image is `linux/amd64` (`x86_64` Linux + `GE-Proton11-11` Wine). On **Windows Docker Desktop**, use the **WSL 2** backend and keep `compose.yml` and `./data` inside your WSL 2 Linux filesystem (for example `~/enshrouded-server`), not on a Windows drive (`C:\...` or `/mnt/c/...`), where 9p mount overhead slows Wine/SteamCMD and `PUID`/`PGID` `chown` does not map Unix ownership normally. Keep `/dev/ntsync` commented out on Windows Docker Desktop and macOS (`ntsync` requires Linux `6.14+`).

On first start, the container:

1. Validates `PUID` and `PGID` (defaults `1000:1000`; refuses `0` so Wine never runs as root), sets timezone `TZ`, gives the account with that UID the writable home `/data/state/home` (creating a `kiln` account when the UID is free), adjusts data directory ownership if `PUID:PGID` changed, and drops privileges with `gosu`.
2. Checks Kiln's release feed and build packs, installs Enshrouded (app `2278520`) via SteamCMD into `/data/server`, and deploys Kiln.
3. Initializes the headless Wine prefix (`Graphics=null`) in `/data/prefix`.
4. Syncs `enshrouded_server.json`, writes the `kilnctl` instance config, and syncs optional Kilnwarden, any configured modpack, `/data/mods`, and `/data/config`.
5. Runs `kilnctl preflight` and starts the server on UDP port `15637` (`QUERY_PORT`).

### Volume layout

Mount a single `./data:/data` volume, or mount the six subdirectories separately:

| Container path | Env override | Purpose |
|---|---|---|
| `/data/server` | `SERVER_DIR` | SteamCMD install of app `2278520`, `dinput8.dll`, `kiln/`, `savegame/`, and `logs/` |
| `/data/mods` | `MODS_DIR` | Drop `.kiln` packages, `.zip` archives, `.dll` plugins, or unpacked mod folders here |
| `/data/config` | `CONFIG_DIR` | Optional `enshrouded_server.json`, `kiln.json`, `kilnwarden/`, and per-mod config files |
| `/data/backups` | `BACKUP_DIR` | Timestamped `.tar.zst` (or `.tar.gz`) archives and `.manifest.json` metadata |
| `/data/prefix` | `PREFIX_DIR` | Persistent headless Wine prefix (initialized automatically) |
| `/data/state` | `STATE_DIR` | Sync manifests, staged Kiln downloads, `manager.sock`, `maintenance.lock`, and generated Kilnwarden credentials |

## Migrating from mornedhels/enshrouded-server

If you already run `mornedhels/enshrouded-server` or another containerized Enshrouded server with an existing volume:

1. **Stop and back up your old server.** Stop the existing container and make an offline copy of its `savegame/` folder and `enshrouded_server.json`.
2. **Place your files into `./data/server/`.** Copy `savegame/` and `enshrouded_server.json` into `./data/server/` (you can also copy `enshrouded_server.exe`, `steamapps/`, and any existing `mods/` or `emf/` folder so SteamCMD validates instead of re-downloading). Alternatively, put your existing `enshrouded_server.json` in `./data/config/enshrouded_server.json`. If your old `enshrouded_server.json` used container-specific absolute paths for `saveDirectory` or `logDirectory` (such as `/opt/enshrouded/savegame`), reset them to `"./savegame"` and `"./logs"` so backups and logs stay under `/data/server/`.
3. **Keep your existing environment variables.** Carry over `PUID`, `PGID`, `QUERY_PORT`, `SERVER_NAME`, `SERVER_SLOT_COUNT` (`MAX_PLAYERS` and `SERVER_SLOTS` are also recognized), `SERVER_PASSWORD`, `BACKUP_CRON`, and `BACKUP_KEEP` (`BACKUP_MAX_COUNT` is also recognized). Enshrouded uses a single UDP port (`QUERY_PORT`, default `15637`) for both game and query traffic, so legacy `GAME_PORT` (`15636`) is no longer needed or read by this image.
   - Note that `compose.yml` passes default values for `SERVER_NAME`, `SERVER_SLOT_COUNT`, and `QUERY_PORT`. Under the default `SERVER_CONFIG_MODE=merge`, those variables overwrite `name`, `slotCount`, and `queryPort` in `enshrouded_server.json` while preserving `gameSettings` and `userGroups`. Either set your own values in `.env`, or set `SERVER_CONFIG_MODE=file` so `compose.yml` defaults do not overwrite your existing `enshrouded_server.json`.
   - Keep `SERVER_PASSWORD` unset (commented out) unless you intentionally want to set or overwrite the `Friend` group password; leaving `SERVER_PASSWORD=` blank in `.env` writes an empty password.
   - `BACKUP_CRON` and `UPDATE_CRON` expect standard **5-field UTC cron** expressions (or `@hourly`, `@daily`, `@midnight`, `@weekly`, `@monthly`), not 6-field schedules with seconds.
4. **Switching from ShroudForge (optional).** If your existing server folder already has ShroudForge's `dinput8.dll` and you want Kiln to replace it cleanly on first deploy, set `KILN_SWITCH_FROM_SHROUDFORGE=true` for that first start (you can remove it or set it back to `false` afterward).
5. **Start the container.** Run `docker compose up -d`. Kiln deploys onto the existing server directory without wiping `savegame/` or `enshrouded_server.json`.

### Filesystem isolation without game-root SFTP

With Kiln's container layout, you do not need to grant SFTP or SMB write access to `/data/server` (where `enshrouded_server.exe`, `dinput8.dll`, `savegame/`, and `kiln/sigdb/` live). Share or mount only `/data/mods` and `/data/config` (both can even be mounted read-only if you sync files from an external tool):

- Every path synced from `/data/mods` and `/data/config` is validated against traversal (`..`, backslashes, Windows reserved names, control characters) and symlinks are rejected.
- Zip archives in `/data/mods` are checked for zip-slip paths, symlink entries, and archive size limits (at most 10,000 entries, 512 MiB per file, and 2 GiB expanded) before extraction.
- Mod sync only ever writes inside Kiln and supported mod framework directories under `/data/server`.
- Config sync only writes under `/data/server/kiln/` and never deletes `kiln/kiln.json` or `kiln/data/worlds*`.

### Running multiple servers (Compose, Unraid, Portainer)

To host several independent modded servers on one machine:

- **Docker Compose:** duplicate the Compose directory (or define additional services in `compose.yml`) with a unique `CONTAINER_NAME`, separate `./data-<name>:/data` mounts, and distinct host ports (for example `15637` UDP and `8080` TCP for server 1, `15638` UDP and `8081` TCP for server 2).
- **Unraid and Portainer:** map `/data` (or the six subdirectories) to a separate appdata folder per server, set `PUID` and `PGID` to match your host owner (on Unraid, typically `PUID=99` and `PGID=100` for `nobody:users`), map `QUERY_PORT` as **UDP**, keep `KILNWARDEN_PORT` as **TCP** behind `127.0.0.1` or a reverse proxy, and set the container stop grace period to `120s` so `kilnctl stop` and shutdown backups can finish.

## Coordinated auto-updates

When Keen Games releases a new Enshrouded patch, native offsets often change before Kiln finishes testing build support. By default (`KILN_HOLD_UNSUPPORTED_GAME_UPDATE=true`), the container coordinates Kiln and SteamCMD so a game patch does not break a live modded server:

1. **Check Kiln first.** The container checks Kiln's status feed, channel manifest (`KILN_CHANNEL`, default `dev`; `beta` and `stable` are also supported), and build packs index, then downloads and SHA-256 verifies any newer `kilnctl` and `kiln-runtime-*.zip` (or uses `KILN_VERSION` if pinned).
2. **Query SteamCMD without modifying files.** It queries Steam (`app_info_print 2278520`) for the public branch `buildid`.
3. **Verify build support.** It checks whether the remote Steam `buildid` is verified in the target Kiln runtime's sigdb or published build packs.
4. **Apply or hold:**
   - **Supported:** stops the running server cleanly, takes a `pre-update` backup (`BACKUP_BEFORE_UPDATE=true`), runs SteamCMD `app_update 2278520 validate`, deploys Kiln, runs `kilnctl build-packs`, runs `kilnctl preflight`, and restarts the server.
   - **Unsupported (default hold active):** holds the Steam game update, logs a warning with both the local build ID and the pending Steam build ID, and keeps the server running on the working modded build. The next scheduled check or restart applies both updates automatically once Kiln publishes support.

Notes on update scheduling and overrides:

- `UPDATE_ON_START=true` (default) checks on every container start. On a brand-new empty `/data/server` with no `enshrouded_server.exe`, initial installation always runs.
- `UPDATE_CRON` runs background checks on a 5-field UTC cron schedule (or `@hourly`, `@daily`, `@midnight`, `@weekly`, `@monthly`), for example `UPDATE_CRON="0 5 * * *"`.
- `UPDATE_CHECK_INTERVAL_MIN` enables fixed-minute polling instead of (or alongside) cron when set above `0`.
- Preview any pending decision without changing files: `docker exec kiln-enshrouded kiln-update --dry-run`.
- To disable the hold intentionally and apply unverified Steam updates immediately, set `KILN_HOLD_UNSUPPORTED_GAME_UPDATE=false` or `ALLOW_UNVERIFIED_GAME_BUILD=true`. When `KILN_POLICY` is unset, `ALLOW_UNVERIFIED_GAME_BUILD=true` also sets `policy = "any"` in the generated `kilnctl` instance config (otherwise `KILN_POLICY` defaults to `ask`; `verified-only` is also supported).

## Mods, configs, modpacks, and Kilnwarden

### Dropping mods into `/data/mods`

Drop any of the following into `/data/mods`:

- Single `.kiln` packages (placed in `kiln/mods/`)
- Standalone `.dll` plugins (placed in `kiln/plugins/`)
- `.zip` archives or unpacked mod folders (auto-classified from their manifest or files)

| Archive or folder contains | Synced destination in `/data/server` |
|---|---|
| Single `.kiln` file in a release `.zip` | `kiln/mods/<name>.kiln` |
| `kiln.mod.json` | `kiln/mods/<mod>` |
| `kiln.native.json`, `native.json`, or multiple `.dll` files | `kiln/native/<mod>` |
| `pack.toml`, `flame.json`, or `shroudtopia.json` | `mods/<mod>` |
| EMF mod: `mod.json` (`loader: "emf"`, `emf`, `emfVersion` or a Lua `main`), or an EMF DLL | `emf/mods/<mod>` |
| `mod.json` (`loader: "eml"`, `entryAssembly`, or `native-plugin.ini`) | `kiln/eml/mods/<mod>` |
| Other `mod.json` (ShroudForge / Enshwick) | `mods/<mod>` |
| `init.lua` | `shrouded_engine_tweaks/mods/<mod>` |

To place mods under an explicit framework directory (for folders or zips without a manifest of their own), put them inside a subfolder under `/data/mods/` named `kiln/`, `native/`, `plugins/`, `eml/`, `emf/`, `shroudforge/`, `flame/`, `shroudtopia/`, `enshwick/`, `set/`, `greeneye/`, `shroudlink/`, or `ember/`.

Manifest tracking (`/data/state/mods-sync-manifest.json`) removes synced mods from `/data/server` when you delete them from `/data/mods`.

**EMF mods** reach the server since Kiln 0.2.0-dev.33.40. A mod whose `mod.json` says `"side": "client"` is left off. A mod that is off at first is switched on, unless its settings already decide that. Not seen on a real server with players yet. See [EMF mods on a server](/kiln/wiki/emf-mods#on-a-server).

> Since 0.2.0-dev.33.43 the container should prepare mods with a cook recipe (`assets/cook.json`) by itself when the server starts. A mod that needs a boot snapshot must still have it made on a matching game build before players join. See [Mods with a cook recipe](/kiln/wiki/dedicated-servers#mods-with-a-cook-recipe) and [Boot mods](/kiln/wiki/dedicated-servers#boot-mods).

### Config files in `/data/config`

Files placed under `/data/config` map into `/data/server` automatically:

- `enshrouded_server.json`: reconciled into `/data/server/enshrouded_server.json` according to `SERVER_CONFIG_MODE`.
- `kiln.json` (or `kiln/kiln.json`): copied to `/data/server/kiln/kiln.json`.
- `kilnwarden/...`: copied under `/data/server/kiln/data/kilnwarden/`.
- `kiln/...`: copied directly under `/data/server/kiln/`.
- Any other file or subfolder (such as `permissions.json`, `network.json`, `emf/my-mod.ini`, or per-mod `.json` configs): copied under `/data/server/kiln/config/`.

Tracked in `/data/state/config-sync-manifest.json`. Removing a file from `/data/config` deletes only files managed by the config syncer and never deletes `kiln/kiln.json` or `kiln/data/worlds*`.

### Crucible and `.kilnpack` modpacks

Set `KILN_MODPACK_URL` to automatically install server-side mods from a modpack:

- **Crucible packs:** pass an 8-character share code (`23AB-CDEF`), a Crucible web URL (`https://frostdev.io/kiln/crucible/...`), a `kiln://crucible/...` link, or a pack version ID (`pv_...`). The container verifies Crucible's Ed25519 signature and SHA-256 checksums, skips client-only (`env.server == "unsupported"`) and XHL mods, assembles a server `.kilnpack`, and runs `kilnctl pack server`.
- **Direct `.kilnpack`:** pass an `https://` URL (set `KILN_MODPACK_ALLOW_HTTP=true` only if you must use plain `http://`) or a mounted file path inside `/data`.
- **Sync policy (`KILN_MODPACK_SYNC`):** `on_start` (default, installs when the resolved pack version, SHA-256, or options change), `always` (re-applies on every start/sync), or `off`.
- **Optional mods and settings:** toggle optional mods with `KILN_MODPACK_OPTIONAL="mod_a=on,mod_b=off"`. Pack settings apply by default unless `KILN_MODPACK_APPLY_SETTINGS=false` or `SERVER_CONFIG_MODE=file`.

### Optional Kilnwarden web admin panel

Kilnwarden is off by default (`KILNWARDEN_ENABLED=false`). When you set `KILNWARDEN_ENABLED=true`:

1. The container downloads the latest (or pinned `KILNWARDEN_VERSION`) release from `frostdev-ops/kilnwarden` (`KILNWARDEN_EDITION=github` by default, or `nexus`), verifies the package, and places the `.kiln` file in `kiln/mods/`. Switching `KILNWARDEN_ENABLED` back to `false` later removes the managed `.kiln` file while keeping `kiln/data/kilnwarden/`.
2. It configures `/data/server/kiln/data/kilnwarden/settings.json` with `KILNWARDEN_BIND` (default `0.0.0.0`) and `KILNWARDEN_PORT` (default `8080`), plus the TLS and reverse proxy variables below.
3. It creates the initial `owner` account (`KILNWARDEN_USERNAME`, default `admin`) in `accounts.json` using PBKDF2-SHA256 (`600000` iterations).
   - If `KILNWARDEN_PASSWORD` is set, that password is applied (and updated if you change the variable later).
   - If `KILNWARDEN_PASSWORD` is unset, a random password is generated once and saved with `0600` permissions in `/data/state/kilnwarden-password.txt` (and printed once in the startup logs).

**Settings on each start.** The container writes the `KILNWARDEN_*` settings into `settings.json` every time it starts, so a changed variable takes effect after `docker compose up -d` (or a restart). A variable you leave unset does not touch the file: anything you changed by hand in `settings.json` or in the panel stays. When a variable is set, it wins over the file. The bundled `compose.yml` always sets `KILNWARDEN_PORT` (default `8080`) so the panel port matches the port mapping. `KILNWARDEN_ALLOWED_HOSTS` only adds names; it never removes one.

**Network exposure notes:**

- With the default `KILNWARDEN_TLS_MODE=self-signed`, Kilnwarden serves **HTTPS** (`https://127.0.0.1:8080`, not `http://`), so accept the self-signed certificate prompt on first visit unless you supply your own certificate (`KILNWARDEN_TLS_MODE=file` with `KILNWARDEN_TLS_CERT` and `KILNWARDEN_TLS_KEY`, or `acme`) or front it with a TLS reverse proxy.
- `KILNWARDEN_BIND_HOST` (default `127.0.0.1`) controls Docker Compose's **host** port mapping, while `KILNWARDEN_BIND` (default `0.0.0.0`) sets Kilnwarden's listener inside the container. Keep `KILNWARDEN_BIND_HOST=127.0.0.1` and reach it via SSH port forwarding (`ssh -L 8080:127.0.0.1:8080 <server>`), WireGuard/Tailscale, or a TLS reverse proxy; set `KILNWARDEN_BIND_HOST=0.0.0.0` only for trusted LAN or external proxy routing, and never port-forward `8080/tcp` openly to the internet.

#### Putting Kilnwarden behind a reverse proxy

Kilnwarden enforces strict proxy and `Host` checks in `/data/server/kiln/data/kilnwarden/settings.json`. In Docker, three environment variables map directly onto those settings:

- **`KILNWARDEN_REVERSE_PROXY`** (default `false`; writes `reverseProxy.enabled`):
  - Allows `KILNWARDEN_TLS_MODE=off` on a non-loopback `KILNWARDEN_BIND` (such as `0.0.0.0`, required for Docker networking). Without `KILNWARDEN_REVERSE_PROXY=true`, `KILNWARDEN_TLS_MODE=off` on a non-loopback bind falls back to listening on `127.0.0.1` only inside the container.
  - Enables trusting `X-Forwarded-For`, `X-Forwarded-Proto`, and optional `X-Forwarded-Host` headers **only** when the TCP peer IP matches `KILNWARDEN_TRUSTED_PROXIES`. When disabled or when the TCP peer is not trusted, `X-Forwarded-*` headers are ignored; plain HTTP connections from non-loopback peers are rejected with HTTP `403` (`plain HTTP requires a trusted reverse proxy`).
  - **Fail-closed header rules:** whenever a trusted proxy connects over plain HTTP from a non-loopback address or sends any `X-Forwarded-*` header, it must send at most one header of each name (duplicate headers return HTTP `400` `ambiguous proxy headers`), one valid `X-Forwarded-For` IP list (comma-separated IPv4/IPv6 addresses, no `%` zone IDs, max 32 addresses and 1024 chars), and `X-Forwarded-Proto: https` (plain `http` or missing headers return HTTP `400`; on a WebSocket upgrade Kilnwarden 0.3.3 and later also take `wss` as `https`, and refuse `ws` like `http`). Kilnwarden walks `X-Forwarded-For` right-to-left and uses the rightmost address not listed in `KILNWARDEN_TRUSTED_PROXIES` as the real client IP (for rate limits, audit logs, and `ipAllowlist`). `X-Forwarded-Host` is optional; if omitted, Kilnwarden uses the forwarded `Host` header.
  - On hosted-access relay streams (`*.kiln.nexus`), Kilnwarden never trusts `X-Forwarded-*` headers even from a listed proxy IP.
- **`KILNWARDEN_TRUSTED_PROXIES`** (default `127.0.0.1,::1`; writes `reverseProxy.trustedProxies`):
  - **Comma-separated** list (`,`, whitespace trimmed; not semicolon-separated). Applied by the container **only when `KILNWARDEN_REVERSE_PROXY` is set** (non-empty), and **replaces** the full `reverseProxy.trustedProxies` list in `settings.json` (include `127.0.0.1,::1` if you also want loopback trusted).
  - Supports **exact IPv4** (`172.20.0.2`), **exact IPv6** (`::1`, `fd00::1`), and **IPv4 or IPv6 CIDR ranges** (`172.20.0.0/24`, `172.18.0.0/16`, `10.0.0.0/8`, `192.168.1.0/24`, `fd00::/8`). IPv4-mapped IPv6 peers match their IPv4 ranges.
  - Does **not** accept hostnames (such as `caddy` or `nginx`), ports, or IPv6 zone IDs (`%eth0`). Any invalid entry causes Kilnwarden to reject the whole `settings.json` (`'<value>' is not an address or CIDR range` in `kiln.log`) and fall back to its last good config or loopback defaults.
  - **Docker networking note:** traffic from another container on a Docker bridge network (or from a host-installed proxy reaching a published port) arrives from a Docker bridge IP (such as `172.18.0.x` or `172.17.0.1`), not `127.0.0.1`. Leaving `KILNWARDEN_TRUSTED_PROXIES` at `127.0.0.1,::1` with `KILNWARDEN_TLS_MODE=off` returns HTTP `403`. Keep the range narrow (your proxy's static IP or dedicated Docker bridge subnet rather than `0.0.0.0/0`), because trusted proxies are allowed to assert `X-Forwarded-For` and `X-Forwarded-Proto`.
- **`KILNWARDEN_ALLOWED_HOSTS`** (unset / empty by default; merged into `allowedHosts`):
  - Enforces Kilnwarden's DNS-rebinding `Host` check on both loopback and public binds. `localhost` and IPv4/IPv6 literals (with or without `:port`) are always allowed, plus any names in `settings.json` `tls.hostnames`. Every other DNS hostname not listed returns HTTP `421` (`unknown_host`: `this panel does not answer to that host name (settings: allowedHosts)`).
  - **Comma-separated** list (`,`, whitespace trimmed, lowercased; not semicolon-separated). Merged additively into `settings.json` `allowedHosts` without duplicates (to remove an old hostname later, edit `/data/server/kiln/data/kilnwarden/settings.json`).
  - Accepts **bare DNS hostnames only** (exact case-insensitive match): **no** `https://` scheme, **no** `:port`, **no** path, and **no** wildcards (`*.example.com` is not supported). Kilnwarden strips `:port` from the incoming `Host` or `X-Forwarded-Host` header before lookup, so `panel.example.com` matches `panel.example.com`, `panel.example.com:443`, and `panel.example.com:8443`, while putting `panel.example.com:8443` in `KILNWARDEN_ALLOWED_HOSTS` will fail with HTTP `421`.

**Origin, WebSocket, and HTTP/1.1 requirements:** Kilnwarden requires every state-changing request (`POST`, `PUT`, `PATCH`, `DELETE`) and every WebSocket upgrade (`/api/core/ws`) to send a browser `Origin` matching `https://<resolved-host>` (including `:port` on non-443 ports). Use HTTP/1.1 upstream, pass WebSocket `Upgrade` and `Connection` headers, and preserve the external `Host` (including non-standard ports) or send `X-Forwarded-Host`. Kilnwarden also rejects chunked request bodies (`Transfer-Encoding: chunked`, HTTP `501`); standard buffered reverse-proxy defaults work cleanly.

Example `.env` when terminating TLS at a proxy container on a dedicated Docker bridge network (`172.20.0.0/24`; omit publishing `8080/tcp` on the host when routing purely over the Docker network):

```dotenv
KILNWARDEN_ENABLED=true
KILNWARDEN_PORT=8080
KILNWARDEN_BIND=0.0.0.0
KILNWARDEN_TLS_MODE=off
KILNWARDEN_REVERSE_PROXY=true
KILNWARDEN_TRUSTED_PROXIES=127.0.0.1,::1,172.20.0.0/24
KILNWARDEN_ALLOWED_HOSTS=panel.example.com
```

The proxy examples below reach Kilnwarden by its container name (`kiln-enshrouded`), so the proxy and this container must share a Docker network. For example, with a proxy network you created once (`docker network create --subnet 172.20.0.0/24 proxy`), add to `compose.yml`:

```yaml
services:
  enshrouded:
    networks: [default, proxy]
networks:
  proxy:
    external: true
```

**Caddy (`Caddyfile`):** automatically sends `X-Forwarded-For`, `X-Forwarded-Proto: https`, `X-Forwarded-Host`, preserves `Host`, and upgrades WebSockets over HTTP/1.1:

```text
panel.example.com {
    reverse_proxy kiln-enshrouded:8080
}
```

**Nginx:** use HTTP/1.1, forward WebSocket headers, pass `$http_host` (so non-443 ports preserve `Origin`), and send `X-Forwarded-For` and `X-Forwarded-Proto: https` (or `$remote_addr` instead of `$proxy_add_x_forwarded_for` if Nginx is directly internet-facing):

```nginx
map $http_upgrade $connection_upgrade {
    default upgrade;
    ''      close;
}

server {
    listen 443 ssl;
    server_name panel.example.com;

    # ssl_certificate / ssl_certificate_key ...

    location / {
        proxy_pass http://kiln-enshrouded:8080;
        proxy_http_version 1.1;
        proxy_set_header Host $http_host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection $connection_upgrade;
    }
}
```

**Traefik (Docker Compose labels):** with Traefik on the same Docker network terminating TLS on `websecure` (port 443), Traefik sends `X-Forwarded-For`, `X-Forwarded-Proto`, `X-Forwarded-Host`, and WebSocket headers automatically. On WebSocket connections (the live console and live pages) Traefik sends `X-Forwarded-Proto: wss` instead of `https`. Kilnwarden 0.3.3 and later accept Traefik's headers as they are:

```yaml
services:
  enshrouded:
    # ...
    labels:
      - "traefik.enable=true"
      - "traefik.http.routers.kilnwarden.rule=Host(`panel.example.com`)"
      - "traefik.http.routers.kilnwarden.entrypoints=websecure"
      - "traefik.http.routers.kilnwarden.tls=true"
      - "traefik.http.services.kilnwarden.loadbalancer.server.port=8080"
```

With Kilnwarden 0.3.2 or older, the pages load but the live console never connects (HTTP `400` `invalid proxy scheme`). Update Kilnwarden, or add a middleware that sends `X-Forwarded-Proto: https` on every request:

```yaml
      - "traefik.http.routers.kilnwarden.middlewares=kilnwarden-proto"
      - "traefik.http.middlewares.kilnwarden-proto.headers.customrequestheaders.X-Forwarded-Proto=https"
```

## Control port (manage the server from the Kiln Launcher)

New in Kiln 0.2.0-dev.33.3. The control port is one TCP port, protected by TLS 1.3 and a password. Through it, the Kiln Launcher on another PC runs the server: status, start, stop and restart, logs, mods, server settings and backups, updates of Kiln and the game, and every in-game admin page. Nobody needs Docker, SSH or the host's shell. The port keeps answering while the game is down, and through restarts and updates.

It is **off** until you turn it on (`KILN_CONTROL` is `off` by default). It uses TCP on the query port's number (default `15637`); the game uses UDP on that number, so one firewall rule by number covers both. `KILN_CONTROL_PORT` changes it.

**Turn it on**

1. In `.env`, set `KILN_CONTROL=on` and `KILN_CONTROL_PUBLISH=0.0.0.0`. Kiln's own compose file publishes the port on `127.0.0.1` (this machine only) until `KILN_CONTROL_PUBLISH` says otherwise. If you use the Quick start file above, add its port line under `ports:`:
   ```yaml
         - "${KILN_CONTROL_PUBLISH:-127.0.0.1}:${KILN_CONTROL_PORT:-${QUERY_PORT:-15637}}:${KILN_CONTROL_PORT:-${QUERY_PORT:-15637}}/tcp"
   ```
2. Run `docker compose up -d`.
3. Read the password and the certificate pin with `docker logs`. Without `KILN_CONTROL_PASSWORD`, the server makes a strong password (24 characters). It shows it once in the container log and writes it to `/data/state/control-password.txt`, which only the server's account can read.
4. Open **TCP** `15637` in the firewall, ideally only to the addresses (or the VPN) that use it.

Then, in the launcher, go to **Servers > Link a remote Kiln server**, enter the address and password, and compare the pin if you want. The launcher remembers the server's certificate and refuses a changed one until you confirm. Wrong passwords slow down per address (the wait doubles, up to 15 minutes); there is no account lockout, and every change goes into an audit log.

**Roles.** The owner (the host) makes operator and viewer logins from the launcher.

- **Viewer:** sees status, logs and players, but not mods' settings (a mod's config can hold a webhook URL or an API key).
- **Operator:** starts, stops, restarts and updates the server, changes its mods, settings and backups, and opens every in-game admin page.
- **Owner:** everything, including logins, script tokens, the password, the port and the audit log.

An operator who can add mods can run code on the server: a mod is code. Give the operator role only to someone you would let run programs on that server.

## Server configuration (`enshrouded_server.json`)

`SERVER_CONFIG_MODE` controls how `/data/server/enshrouded_server.json` is synchronized:

| Mode | Behavior |
|---|---|
| `merge` (default) | Keeps existing in-game or Kilnwarden edits, merges `/data/config/enshrouded_server.json` whenever its contents change, and applies any explicit environment variables on top |
| `env` | Regenerates all managed keys from environment variables on every start while preserving unmanaged fields |
| `file` | Treats `/data/config/enshrouded_server.json` (or an existing `/data/server/enshrouded_server.json` when `/data/config/enshrouded_server.json` is absent) as authoritative and ignores all server configuration environment variables |

Common identity, networking, and group variables:

- `SERVER_NAME` (default `Kiln Enshrouded Server`), `SERVER_IP` (`0.0.0.0`), `SERVER_SLOT_COUNT` (`16`; `MAX_PLAYERS` and `SERVER_SLOTS` also work), `QUERY_PORT` (`15637` UDP; sets both the Compose port mapping and `queryPort` in `enshrouded_server.json`, which Enshrouded uses for both game and query traffic), `SAVE_DIRECTORY` (`./savegame`), `LOG_DIRECTORY` (`./logs`).
- `SERVER_TAGS` (comma-separated or JSON array), `VOICE_CHAT_MODE` (`Proximity`), `ENABLE_VOICE_CHAT` (`false`), `ENABLE_TEXT_CHAT` (`false`), `BANNED_ACCOUNTS` (comma-separated or JSON array).
- **Passwords and user groups:** on first setup, standard `Admin`, `Friend`, `Guest`, and `Visitor` groups are created with random 16-character passwords. Set `SERVER_PASSWORD` to assign the `Friend` group password (or target specific groups via `SERVER_PASSWORD_GROUPS="Friend,Guest"`; keep `SERVER_PASSWORD` unset rather than blank unless you want an empty password), set per-group variables (`SERVER_ADMIN_PASSWORD`, `SERVER_FRIEND_PASSWORD`, `SERVER_GUEST_PASSWORD`, `SERVER_VISITOR_PASSWORD`), or replace the array directly with `USER_GROUPS` (JSON).
- **Game rules:** set `GAME_SETTINGS_PRESET` (`Default`, `Relaxed`, `Hard`, `Survival`, `Custom`, etc.), `GAME_SETTINGS_JSON` (raw JSON object), or any `GAME_SETTINGS_<SNAKE_KEY>` variable (converted to camelCase under `gameSettings`, for example `GAME_SETTINGS_PLAYER_HEALTH_FACTOR=1.5`). Keys ending in `_MINUTES` convert automatically to Enshrouded nanoseconds (`dayTimeDuration`, `nightTimeDuration`, `fromHungerToStarving`). Providing any `GAME_SETTINGS_*` override sets `gameSettingsPreset` to `Custom` unless `GAME_SETTINGS_PRESET` is explicitly specified.

## Scheduled atomic backups and restore

Backups archive **both** `savegame/` (resolved from `saveDirectory` in `enshrouded_server.json`) **and** `kiln/data/` (mod sidecar saves, terrain/build journals, and Kilnwarden state) together into `/data/backups/`.

- Archives are named `enshrouded-kiln-<UTC>-<reason>.tar.zst` (or `.tar.gz` with `BACKUP_COMPRESSION=gzip`), written via a temporary file and atomic rename, and paired with a `.manifest.json` (written atomically with `fsync`) storing `timestamp`, `reason`, `gameBuild`, `exeSha256`, `kilnVersion`, `sha256`, `sizeBytes`, and included `paths`.
- If live save files change while `tar` reads, the backup makes up to 3 attempts automatically.
- Defaults: `BACKUP_ENABLED=true`, `BACKUP_CRON="0 */4 * * *"` (every 4 hours UTC; set `BACKUP_CRON=off` or `BACKUP_ENABLED=false` to disable when using Compose, or `off`, `none`, `false`, `disabled`, or empty directly in the container environment), `BACKUP_BEFORE_UPDATE=true`, `BACKUP_ON_STOP=true`, `BACKUP_ON_START=false`, `BACKUP_KEEP=20` (keeps the newest 20 managed archives without touching unrelated files; `0` disables pruning).

To list and restore a backup cleanly:

```sh
# 1. List available backups with their game build and Kiln version
docker compose exec enshrouded kiln-backup list

# 2. Stop the server first (restore refuses to run while the server is up)
docker compose stop

# 3. Restore both savegame/ and kiln/data/ offline (verifies SHA-256 and path safety)
docker compose run --rm --entrypoint /usr/local/bin/kiln-backup enshrouded \
  --offline restore /data/backups/enshrouded-kiln-20261209T120000Z-scheduled.tar.zst

# 4. Start the server again
docker compose up -d
```

## Operations, performance, and troubleshooting

### Day-to-day helper commands

All wrapper commands drop privileges to `PUID:PGID` automatically and talk to the live container supervisor when the server is running (replace `kiln-enshrouded` if you customized `CONTAINER_NAME`, or run `docker compose exec enshrouded ...` from your Compose directory):

| Command | Action |
|---|---|
| `docker exec kiln-enshrouded kiln-backup` | Run an immediate atomic backup (pass `list` to inspect archives) |
| `docker exec kiln-enshrouded kiln-update` | Trigger a coordinated Kiln + SteamCMD update check (pass `--dry-run` to preview) |
| `docker exec kiln-enshrouded kiln-sync` | Re-sync `/data/mods`, `/data/config`, modpack, and Kilnwarden (pass `--skip-modpack` to skip modpack sync) |
| `docker exec kiln-enshrouded kiln-cmd status` | Show `kilnctl status` for the instance |
| `docker exec kiln-enshrouded kiln-cmd preflight` | Validate the Wine prefix, server files, and Kiln deployment |
| `docker exec kiln-enshrouded kiln-cmd restart` | Clean stop, config/mod sync, and restart |
| `docker exec kiln-enshrouded kiln-cmd stop` | Run `kilnctl stop` cleanly (auto-restarts while `RESTART_ON_EXIT=true`; use `docker stop` to stop the container) |
| `docker exec kiln-enshrouded kiln-healthcheck` | Run the container health check (`kilnctl status` + UDP `A2S_INFO`) |

### Graceful shutdown, crash handling, and `HEALTHCHECK`

- **Graceful shutdown:** sending `SIGTERM` (`docker stop` or `docker compose down`) tells the manager to acquire a maintenance lock, run `kilnctl stop` (flushing the world save within `STOP_TIMEOUT`, default `90`s), and take a shutdown backup if `BACKUP_ON_STOP=true`. `stop_grace_period: 120s` in `compose.yml` leaves headroom for both steps.
- **Healthcheck:** Docker runs `kiln-healthcheck` every 30s (`--interval=30s --timeout=10s --start-period=180s --retries=3`). It stays `starting` during initial first-boot setup, reports healthy during mid-run updates, backups, or graceful shutdown (`maintenance.lock`), and otherwise checks `kilnctl status` plus a UDP `A2S_INFO` query on `QUERY_PORT` (controlled by `HEALTHCHECK_QUERY=true`, `HEALTHCHECK_TIMEOUT=3`, and optional `HEALTHCHECK_QUERY_HOST`).
- **Restarts and policy refusals:** by default, `AUTO_RESTART=true`, `RESTART_ON_EXIT=true`, and `MAX_CRASH_RESTARTS=10` (`0` means unlimited) supervise `kilnctl run` inside the container: unexpected non-zero exits restart with exponential backoff (`5s`, `10s`, `20s`, `40s`, capped at `60s`), clean exits (`0`) restart inside the container, and Kilnwarden restart requests (exit `75`) always re-sync and restart cleanly inside the container. If `kilnctl run` exits `1`, `2`, or `3` (a Kiln startup policy refusal such as a broken required boot mod, NPC roster overflow, or content build failure), the container always halts instead of loop-restarting so you can fix the mod list. See [When Kiln stops the start](/kiln/wiki/dedicated-servers#when-kiln-stops-the-start).
- **External orchestrators (`AUTO_RESTART=false` + `RESTART_ON_EXIT=false`):** if you want Docker (`restart: unless-stopped` or `on-failure`), Kubernetes, Pterodactyl, Nomad, or systemd to own container restarts, crash counters, backoff, and alerts instead of the in-container supervisor, set both `AUTO_RESTART=false` and `RESTART_ON_EXIT=false`. Clean server exits (`0`, such as `kiln-cmd stop`) then exit the container with code `0`, and unexpected crashes exit the container immediately with their non-zero code (admin restart requests with exit `75` still re-sync and restart in-container, and policy refusals `1`/`2`/`3` still exit with that code). Note that `BACKUP_ON_STOP=true` runs on container `SIGTERM`/`SIGINT` (`docker stop`), not when the server process exits on its own under `AUTO_RESTART=false` or `RESTART_ON_EXIT=false`.

### HashiCorp Nomad (community example)

For multi-instance hosts already running HashiCorp Nomad, [sneh0nja](https://github.com/sneh0nja) contributed a parameterized Nomad job template and host-volume definition (community example; not exercised in Kiln's automated test suite; source files also live in `docker/server/examples/nomad/` in the Kiln repository).

It runs `registry.frostdev.io/kiln/server:latest` with the Docker or Podman driver, bridge networking, per-instance host volumes, `AUTO_RESTART=false` + `RESTART_ON_EXIT=false`, `STOP_TIMEOUT=90` with `kill_timeout = "120s"`, public UDP game + optional Kiln control port, Traefik ingress for Kilnwarden, and optional Consul Connect service mesh and HashiCorp Vault secrets.

1. **Register a per-instance host volume** (Nomad host volumes cannot be templated inside the job):

```hcl
# enshrouded.example.volume.hcl
name      = "enshrouded.example.data"
type      = "host"
host_path = "/opt/enshrouded-servers/example"
node_id   = "<your node id>"

capabilities {
  access_mode     = "single-node-single-writer"
  attachment_mode = "file-system"
}
```

```sh
# Static host directory:
nomad volume register enshrouded.example.volume.hcl
# Or with the Nomad mkdir host-volume plugin:
nomad volume create enshrouded.example.volume.hcl
```

2. **Start the parameterized job:**

```sh
nomad run \
  -var='id=example' \
  -var='name=Example Server' \
  -var='port=16637' \
  -var='admin_domain=panel.example.com' \
  enshrouded.template.hcl
```

3. **Allow Traefik in Consul Connect** (only if using Consul service mesh with intentions enabled):

```sh
consul intention create traefik enshrouded-example-admin
```

**Adapting and caveats:**

- **Without Vault:** remove the `vault {}` block and the `{{ with secret ... }}` / `{{ end }}` wrapper in `template`, and provide passwords from your own secret store or Nomad variables.
- **Without Consul Connect:** remove the `connect {}` block and `traefik.consulcatalog.connect=true` tag, expose port `8080` in the `network` block, change `KILNWARDEN_BIND=0.0.0.0`, and set `KILNWARDEN_TRUSTED_PROXIES` to your reverse proxy's IP/CIDR.
- **Health checks and restarts:** Nomad `check` and `restart` stanzas are left for you to add for your cluster's policies (the container's built-in `kiln-healthcheck` still runs).
- **Storage:** local host volumes are recommended over network volumes due to savegame I/O latency.

<details>
<summary>Full Nomad job template (<code>enshrouded.template.hcl</code>)</summary>

```hcl
# Community HashiCorp Nomad job template for registry.frostdev.io/kiln/server:latest
# Contributed by sneh0nja (https://github.com/sneh0nja)

## Variables used at job creation

# Internal ID of the server. Used to name the Nomad job, host volume, Consul services, and Traefik router.
variable "id" {
  type = string
}

# Game port (UDP; Enshrouded uses a single UDP port for game traffic and server queries).
variable "port" {
  type = number
}

# Optional separate TCP listen port for the Kiln control port.
# Defaults to var.port (TCP on the same port number as the UDP game port).
variable "admin_port" {
  type    = number
  default = null
}

# Server name displayed to players. Defaults to var.id.
variable "name" {
  type    = string
  default = null
}

# Max player count.
variable "player_count" {
  type    = number
  default = 4
}

# Voice chat mode ("Global" or "Proximity").
variable "voice_chat" {
  type    = string
  default = "Global"
}

# Difficulty preset ("Default", "Relaxed", "Hard", "Survival", "Custom", etc.).
variable "difficulty" {
  type    = string
  default = "Default"
}

# Bare DNS hostname for the Kilnwarden admin panel (recommended for TLS/Traefik and KILNWARDEN_ALLOWED_HOSTS).
# Falls back to the node's fingerprinted IP address if unset (untested).
variable "admin_domain" {
  type    = string
  default = null
}

# GID and UID inside the container (mapped to host IDs under rootless Podman).
variable "gid" {
  type    = number
  default = 1000
}

variable "uid" {
  type    = number
  default = 1000
}

locals {
  effective_name         = coalesce(var.name, "${var.id}")
  effective_admin_domain = coalesce(var.admin_domain, "${attr.unique.network.ip-address}")
  effective_admin_port   = coalesce(var.admin_port, "${var.port}")
}

job "enshrouded.instance" {
  id = "enshrouded.${var.id}"

  group "server" {

    network {
      mode = "bridge"

      port "game" {
        static = var.port
        to     = var.port
      }

      dynamic "port" {
        for_each = compact([var.admin_port])
        labels   = ["admin"]
        content {
          static = port.value
          to     = port.value
        }
      }
    }

    volume "game-data" {
      type   = "host"
      source = "enshrouded.${var.id}.data"
    }

    service {
      name = "enshrouded-${var.id}"
      port = "game"
    }

    service {
      name = "enshrouded-${var.id}-admin"
      port = 8080

      # OPTIONAL - REQUIRES CONSUL CONNECT
      connect {
        sidecar_service {}
      }

      tags = [
        "traefik.enable=true",
        "traefik.consulcatalog.connect=true", # only needed if connectByDefault is false in Traefik
        "traefik.http.routers.${replace(local.effective_admin_domain, ".", "_")}.rule=Host(`${local.effective_admin_domain}`)",
        "traefik.http.routers.${replace(local.effective_admin_domain, ".", "_")}.entrypoints=websecure",
      ]
    }

    task "server" {
      driver = "docker" # podman works as well

      config {
        ports      = ["game"]
        image      = "registry.frostdev.io/kiln/server:latest"
        force_pull = true
      }

      # OPTIONAL - REQUIRES HASHICORP VAULT
      vault {
        env          = false
        disable_file = true
        change_mode  = "noop"
      }

      volume_mount {
        volume      = "game-data"
        destination = "/data"
      }

      template {
        destination = "secrets/env"
        env         = true
        change_mode = "noop"
        data        = <<EOF
{{ with secret (printf "kv/data/nomad/%s/enshrouded.${var.id}" (env "NOMAD_NAMESPACE")) }}
SERVER_NAME=${local.effective_name}
SERVER_IP=0.0.0.0
QUERY_PORT=${var.port}

DATA_DIR=/data
SAVE_DIRECTORY=./savegame
LOG_DIRECTORY=./logs

PUID=${var.uid}
PGID=${var.gid}

KILN_ENABLE=true
KILN_CHANNEL=dev
KILN_VERSION=latest

KILN_CONTROL=on
KILN_CONTROL_PUBLISH=0.0.0.0
KILN_CONTROL_PORT=${local.effective_admin_port}
KILN_CONTROL_PASSWORD={{ .Data.data.PASSWORD_ADMIN }}

KILNWARDEN_ENABLED=true
KILNWARDEN_VERSION=latest
KILNWARDEN_EDITION=github

KILNWARDEN_PORT=8080
KILNWARDEN_BIND=127.0.0.1
KILNWARDEN_USERNAME=admin
KILNWARDEN_PASSWORD={{ .Data.data.PASSWORD_ADMIN }}
KILNWARDEN_TLS_MODE=off
#KILNWARDEN_TLS_CERT=
#KILNWARDEN_TLS_KEY=
KILNWARDEN_REVERSE_PROXY=true
KILNWARDEN_TRUSTED_PROXIES=127.0.0.1,::1
KILNWARDEN_ALLOWED_HOSTS=${local.effective_admin_domain}

KILN_POLICY=ask
KILN_SAMPLES=false
#KILN_MODPACK_URL=
#KILN_MODPACK_SYNC=on_start
#KILN_MODPACK_OPTIONAL=
#KILN_MODPACK_APPLY_SETTINGS=true
#KILN_MODPACK_ALLOW_HTTP=true

UPDATE_ON_START=true
UPDATE_CRON=*/30 * * * *
KILN_HOLD_UNSUPPORTED_GAME_UPDATE=true

BACKUP_ENABLED=true
BACKUP_COMPRESSION=gzip
BACKUP_KEEP=10
BACKUP_CRON=*/15 * * * *
BACKUP_ON_STOP=true
BACKUP_ON_START=false
BACKUP_BEFORE_UPDATE=true

HEALTHCHECK_QUERY=true
HEALTHCHECK_TIMEOUT=3
#HEALTHCHECK_QUERY_HOST=

PREFLIGHT_ON_START=true
AUTO_RESTART=false
RESTART_ON_EXIT=false
MAX_CRASH_RESTARTS=1

STOP_TIMEOUT=90

SERVER_CONFIG_MODE=merge

SERVER_SLOT_COUNT=${var.player_count}
BANNED_ACCOUNTS=[]

GAME_SETTINGS_PRESET=${var.difficulty}
ENABLE_TEXT_CHAT=true
ENABLE_VOICE_CHAT=true
VOICE_CHAT_MODE=${var.voice_chat}

USER_GROUPS={{ sprig_list
  (sprig_dict
    "name"                 "Admin"
    "password"             .Data.data.PASSWORD_ADMIN
    "canKickBan"           true
    "canAccessInventories" true
    "canEditBase"          true
    "canExtendBase"        true
    "reservedSlots"        1
  )
  (sprig_dict
    "name"                 "Player"
    "password"             .Data.data.PASSWORD_PLAYER
    "canKickBan"           false
    "canAccessInventories" true
    "canEditBase"          true
    "canExtendBase"        true
    "reservedSlots"        0
  )
 | toJSON | toJSON }}
{{ end }}
EOF
      }

      kill_timeout = "120s"

      resources {
        cpu    = 2000 # MHz
        memory = 8192 # 8 GiB
      }
    }
  }
}
```

</details>

### Enabling `/dev/ntsync` on Linux 6.14+

If your Docker host runs Linux 6.14 or newer with the `ntsync` module loaded (`/dev/ntsync` exists; run `sudo modprobe ntsync` if needed), uncomment the `devices:` section in `compose.yml`:

```yaml
devices:
  - /dev/ntsync:/dev/ntsync
```

With `REQUIRE_NTSYNC=auto` (default), the container checks whether `PUID:PGID` has read/write access to `/dev/ntsync` and automatically writes `require_ntsync = true` into the `kilnctl` instance config; otherwise it falls back cleanly to `require_ntsync = false`. Set `REQUIRE_NTSYNC=true` to require it strictly, or check host device permissions/group if startup logs warn that `/dev/ntsync` is not read/write for your `PUID:PGID`.

### Troubleshooting

| Symptom | Cause | What to do |
|---|---|---|
| Container exits immediately with `Refusing to run Wine/Enshrouded as root` | `PUID=0` or `PGID=0` | Set both `PUID` and `PGID` to a non-zero UID/GID (such as `1000`) matching your host data folder owner |
| SteamCMD stops with `ERROR! Failed to install app '2278520' (Missing configuration)` or `(Missing file permissions)` and logs `Logging directory: '/usr/games/Steam/logs'` (or another folder outside `/data`) | `PUID` belongs to an account inside the image (such as `games`, UID `5`) whose home SteamCMD cannot write, on an image older than Kiln 0.2.0-dev.33.1 | Update the image (`docker compose pull && docker compose up -d`), or set `PUID`/`PGID` to an unused ID such as `1000` (the container adjusts `./data` ownership on the next start) |
| Kilnwarden pages load but the live console never connects; the proxy log shows HTTP `400` (`invalid proxy scheme`) | Traefik sends `X-Forwarded-Proto: wss` on WebSocket connections, which Kilnwarden 0.3.2 and older refuse | Update Kilnwarden to 0.3.3 or later, or add the Traefik middleware from [Putting Kilnwarden behind a reverse proxy](#putting-kilnwarden-behind-a-reverse-proxy) |
| Log warns `Could not chown /data/mods` or permission denied | Host directory permissions or read-only mount | Check ownership matches `PUID:PGID` on `./data`; read-only mounts of `/data/mods` and `/data/config` still sync normally |
| Log shows `HOLDING Enshrouded update` | Steam pushed a new build before Kiln published support | Wait for Kiln's build support/build pack (checked automatically on `UPDATE_CRON` / restart), or override with `ALLOW_UNVERIFIED_GAME_BUILD=true` |
| `kilnctl preflight` fails on start | Missing `/dev/ntsync` when forced, prefix issue, or missing server binary | Run `docker exec kiln-enshrouded kiln-cmd preflight` to see the exact failing check; check `REQUIRE_NTSYNC` or prefix logs |
| Container turns `unhealthy` | `QUERY_PORT` unreachable or `SERVER_IP` bound to a non-loopback IP | Verify `QUERY_PORT` matches `enshrouded_server.json`, set `HEALTHCHECK_QUERY_HOST` if `SERVER_IP` is custom, or set `HEALTHCHECK_QUERY=false` temporarily |
| Container stops with exit `1`, `2`, or `3` | Kiln refused startup to protect modded world progress | Do not force-restart; inspect `docker compose logs`, `./data/server/kiln/logs/kiln.log`, and `./data/server/kiln/state/*.json` |
| Kilnwarden returns HTTP `421` (`unknown_host`) | Browser hostname is missing from `KILNWARDEN_ALLOWED_HOSTS`, or includes a `:port`, scheme, or wildcard | Add the exact bare DNS hostname (for example `panel.example.com`, no `https://`, no `:port`, no `*`) to `KILNWARDEN_ALLOWED_HOSTS` |
| Kilnwarden returns HTTP `403` (`plain HTTP requires a trusted reverse proxy`) or `400` (`proxy must send ...`) | Proxy peer IP is not in `KILNWARDEN_TRUSTED_PROXIES`, or proxy omitted `X-Forwarded-For` / `X-Forwarded-Proto: https` | Set `KILNWARDEN_REVERSE_PROXY=true`, add your proxy IP or Docker bridge CIDR (such as `172.20.0.0/24`) to `KILNWARDEN_TRUSTED_PROXIES`, and ensure the proxy sends one `X-Forwarded-For` and `X-Forwarded-Proto: https` |
| Need detailed server or mod logs | Investigating crashes or mod load order | Read container output (`docker compose logs -f`), `./data/server/kiln/logs/kiln.log`, and `./data/server/logs/enshrouded_server.log` |

## All environment variables

| Variable | Default | Purpose |
|---|---|---|
| `PUID`, `PGID`, `TZ` | `1000`, `1000`, `UTC` | Non-root UID/GID inside the container (any non-zero ID, also one an account in the image already has) and timezone |
| `DATA_DIR` | `/data` | Base mount path (`SERVER_DIR`, `MODS_DIR`, `CONFIG_DIR`, `BACKUP_DIR`, `PREFIX_DIR`, `STATE_DIR`) |
| `KILN_INSTANCE_NAME` | `enshrouded` | `kilnctl` instance name |
| `KILN_CHANNEL`, `KILN_VERSION` | `dev`, `latest` | Kiln release channel (`dev`, `beta`, `stable`) and version or `latest` |
| `UPDATE_ON_START`, `UPDATE_CRON`, `UPDATE_CHECK_INTERVAL_MIN` | `true`, unset, `0` | Coordinated startup check, UTC cron schedule, and polling interval in minutes |
| `KILN_HOLD_UNSUPPORTED_GAME_UPDATE`, `ALLOW_UNVERIFIED_GAME_BUILD` | `true`, `false` | Hold Steam updates until Kiln verifies the build, or allow unverified updates |
| `KILN_POLICY`, `KILN_SAMPLES`, `KILN_ENABLE`, `KILN_SWITCH_FROM_SHROUDFORGE` | `ask` (`any` if unverified allowed), `false`, `true`, `false` | `kilnctl` build policy (`ask`, `verified-only`, `any`), sample mods, Kiln toggle, and ShroudForge switchover |
| `REQUIRE_NTSYNC`, `WINE_SPEC`, `WINEDEBUG`, `STOP_TIMEOUT`, `STEAMCMD_PATH` | `auto`, baked `GE-Proton11-11`, `-all`, `90`, `/opt/steamcmd/steamcmd.sh` | `/dev/ntsync` mode (`auto`, `true`, `false`), Wine/debug settings, graceful stop timeout (s), SteamCMD path |
| `SERVER_CONFIG_MODE` | `merge` | `enshrouded_server.json` mode: `merge`, `env`, or `file` |
| `SERVER_NAME`, `SERVER_IP`, `SERVER_SLOT_COUNT`, `QUERY_PORT` | `Kiln Enshrouded Server`, `0.0.0.0`, `16`, `15637` | Server identity, bind IP, slots (`MAX_PLAYERS`/`SERVER_SLOTS` aliases), and single UDP game/query port |
| `SAVE_DIRECTORY`, `LOG_DIRECTORY`, `SERVER_TAGS`, `VOICE_CHAT_MODE`, `ENABLE_VOICE_CHAT`, `ENABLE_TEXT_CHAT`, `BANNED_ACCOUNTS` | `./savegame`, `./logs`, `[]`, `Proximity`, `false`, `false`, `[]` | Save/log paths, tags, chat toggles, and Steam ID ban list |
| `SERVER_PASSWORD`, `SERVER_PASSWORD_GROUPS`, `SERVER_*_PASSWORD`, `USER_GROUPS` | unset | `Friend` password (or chosen groups), per-group passwords (`ADMIN`/`FRIEND`/`GUEST`/`VISITOR`), or full JSON `userGroups` |
| `GAME_SETTINGS_PRESET`, `GAME_SETTINGS_JSON`, `GAME_SETTINGS_<KEY>` | `Default`, unset, unset | Difficulty preset, JSON overrides, and snake_case `gameSettings` keys (`*_MINUTES` converts to nanoseconds) |
| `KILN_MODPACK_URL`, `KILN_MODPACK_SYNC`, `KILN_MODPACK_OPTIONAL`, `KILN_MODPACK_APPLY_SETTINGS`, `KILN_MODPACK_ALLOW_HTTP` | unset, `on_start`, unset, `true`, `false` | Crucible or `.kilnpack` source, sync mode (`on_start`, `always`, `off`), optional mod switches, settings toggle, HTTP opt-in |
| `KILNWARDEN_ENABLED`, `KILNWARDEN_VERSION`, `KILNWARDEN_EDITION` | `false`, `latest`, `github` | Enable/pin Kilnwarden web admin mod (`github` or `nexus`) |
| `KILNWARDEN_PORT`, `KILNWARDEN_BIND`, `KILNWARDEN_BIND_HOST`, `KILNWARDEN_USERNAME`, `KILNWARDEN_PASSWORD` | `8080`, `0.0.0.0`, `127.0.0.1`, `admin`, auto | Kilnwarden listener, Compose host bind IP, and owner credentials (`KILNWARDEN_ADMIN_USER` alias) |
| `KILNWARDEN_TLS_MODE`, `KILNWARDEN_TLS_CERT`, `KILNWARDEN_TLS_KEY`, `KILNWARDEN_REVERSE_PROXY`, `KILNWARDEN_TRUSTED_PROXIES`, `KILNWARDEN_ALLOWED_HOSTS` | `self-signed`, unset, unset, `false`, `127.0.0.1,::1`, unset | Kilnwarden TLS mode (`self-signed`, `file`, `off`, `acme`), certificate files, reverse-proxy mode, comma-separated trusted proxy IPs/CIDRs (applied when `KILNWARDEN_REVERSE_PROXY` is set), and comma-separated bare DNS hostnames |
| `BACKUP_ENABLED`, `BACKUP_CRON`, `BACKUP_COMPRESSION`, `BACKUP_KEEP` | `true`, `0 */4 * * *`, `zstd`, `20` | Scheduled backups of `savegame/` and `kiln/data/`, compression (`zstd`, `gzip`), and retention count (`BACKUP_MAX_COUNT` alias) |
| `BACKUP_ON_START`, `BACKUP_BEFORE_UPDATE`, `BACKUP_ON_STOP` | `false`, `true`, `true` | Lifecycle backup triggers |
| `HEALTHCHECK_QUERY`, `HEALTHCHECK_TIMEOUT`, `HEALTHCHECK_QUERY_HOST`, `PREFLIGHT_ON_START`, `AUTO_RESTART`, `RESTART_ON_EXIT`, `MAX_CRASH_RESTARTS` | `true`, `3`, unset, `true`, `true`, `true`, `10` | Healthcheck UDP `A2S_INFO` query settings, startup preflight toggle, and in-container restart supervision (set `AUTO_RESTART=false` and `RESTART_ON_EXIT=false` for external orchestrators) |

## See also

- [Kiln on a dedicated server](/kiln/wiki/dedicated-servers)
- [Run a server](/kiln/wiki/servers)
- [Permissions](/kiln/wiki/permissions)
- [Admin pages](/kiln/wiki/admin-pages)
- [Debugging](/kiln/wiki/debugging)
