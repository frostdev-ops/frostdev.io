# The hosted Kiln MCP server: runbook

https://frostdev.io/kiln/mcp is the Kiln modding MCP server for AI agents: `kiln mcp --http` from the Kiln CLI, serving
the knowledge tools (API look-ups, schemas, validation, capabilities, versions, release notes, log findings, API request
drafts) over Streamable HTTP. Public, no sign-in, read-only: it reads one data bundle and nothing else, never runs what it
is sent, and makes no outbound connection. The design and the tools: Kiln's `docs/kiln/modding/mcp.md`. The kit:
Kiln's `tools/mcp-host/` (Dockerfile, compose.yml, deploy.sh, nginx.conf, nginx.http.conf).

## What runs

- Docker `kiln-mcp` (compose project `kiln-mcp`, `/opt/kiln-mcp/compose.yml` and `.env` with the image
  `kiln-mcp:<release>`): host network, listening on `127.0.0.1:8798` only, uid 1000, read-only root, no capabilities,
  384 MiB, 1 CPU, 64 pids, an 8 MiB `/tmp`. Restarts unless stopped.
- Data: `/opt/frostdev-downloads/kiln/mcp/` (read-only in the container as `/data`): `kiln-mcp-data-<release>.zip` per
  release and `current.zip`, a link to the newest. Kiln's `tools/release/publish.sh` copies each release's bundle there
  and moves the link only forward; the server loads a changed `current.zip` within a minute (no restart). A broken file
  keeps the old data and logs why.
- nginx: `location = /kiln/mcp` and `location ^~ /kiln/mcp/` in `ops/public-site.nginx.conf` (before `location ^~ /kiln/`),
  and the zone `kiln_mcp` of `ops/kiln-mcp.http.conf` in the http context (`/etc/nginx/conf.d/kiln-mcp.conf`).
- Limits: nginx 5 requests a second per visitor (bursts of 60) and 512 KiB bodies; the server 120 requests a minute per
  visitor (`X-Real-IP` from nginx, trusted from 127.0.0.1 only), 512 KiB bodies, 32 requests at once, 20 s per tool call,
  64 KiB for `kiln_validate`, 256 KiB for `kiln_explain_log`. 429 with `Retry-After` when over.
- Privacy (frostdev.io/kiln/privacy): no access log in nginx; the server logs one line a minute with counts (requests,
  calls per tool, errors, rate-limited) and its own errors, never a request body, an argument or an address. Quotes of
  pasted text in answers are short and have home folders, user and player names, Steam ids and addresses taken out.

## First deploy (work-cm; the owner's go)

1. **nginx zone:** `scp ops/kiln-mcp.http.conf loothing-vps:/etc/nginx/conf.d/kiln-mcp.conf` (or the VPS's include
   folder for http-level files).
2. **nginx locations:** apply this branch's `ops/public-site.nginx.conf` to the VPS's `sites-enabled/frostdev.io` as
   usual. `nginx -t`, then `systemctl reload nginx`. The realip setup for Cloudflare the relay needs is needed here too
   (`$remote_addr` must be the visitor).
3. **Docker compose:** `ssh loothing-vps docker compose version` must work (the plugin); install it if it doesn't.
4. **Deploy** from the Kiln checkout with a release folder that has the bundle (`sdk/kiln-mcp-data-<release>.zip`, Kiln
   0.2.0-dev.31.31 or later):
   ```sh
   tools/mcp-host/deploy.sh ~/Kiln-release/kiln-<release> --dry-run   # the checks and the remote commands
   tools/mcp-host/deploy.sh ~/Kiln-release/kiln-<release>
   ```
   It checks the release's `kiln` answers from its bundle here, builds the image on the server, puts the bundle in
   `/opt/frostdev-downloads/kiln/mcp/` and points `current.zip` at it when there is none, starts the container, and waits
   for the health endpoint and an MCP `initialize`. If it doesn't come up, the previous image comes back and it fails.
5. **Check:**
   ```sh
   curl -fsS https://frostdev.io/kiln/mcp/health        # {"ok":true,"kiln":...,"bundle":"<release>","modApi":...}
   claude mcp add --transport http kiln https://frostdev.io/kiln/mcp && claude mcp list
   ```

## Later releases

- **New data:** nothing to do: `tools/release/publish.sh` moves `current.zip` (releases only, never test builds) and the
  server picks it up within a minute. `curl -fsS https://frostdev.io/kiln/mcp/health` shows the bundle in use.
- **New server code** (a Kiln release that changed `kiln mcp`): `tools/mcp-host/deploy.sh ~/Kiln-release/kiln-<release>`.

## Operating

- Logs: `ssh loothing-vps docker logs --tail 50 kiln-mcp` (counts once a minute, load and error lines).
- Restart: `ssh loothing-vps docker compose --project-directory /opt/kiln-mcp restart`.
- Roll back the code: `ssh loothing-vps` then `cd /opt/kiln-mcp && cp .env.prev .env && docker compose up -d --force-recreate`.
- Roll back the data: point `current.zip` at an older bundle in `/opt/frostdev-downloads/kiln/mcp/`
  (`ln -sfn kiln-mcp-data-<older>.zip .current.new && mv -T .current.new current.zip`).
- Stop: `ssh loothing-vps docker compose --project-directory /opt/kiln-mcp down`; the nginx locations then answer 502.
- Disk: each bundle is about 5 MB; old ones in the data folder can go once `current.zip` names a newer one.
