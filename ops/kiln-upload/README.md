# Kiln support uploads

A private, one-time upload link for support files (first use: a player's game saves, 2026-12-12). nginx only: no
app server. Live copies on loothing-vps:

| Repo file | Installed at | Mode |
|---|---|---|
| `index.html` | `/opt/frostdev-upload-page/index.html` (served at `/kiln/upload/`) | root 0644 |
| `kiln-upload.http.conf` | `/etc/nginx/conf.d/kiln-upload.conf` (rate limit, per-link open window) | root 0644 |
| `kiln-upload.snippet.conf` | `/etc/nginx/snippets/kiln-upload.conf`, included in the frostdev.io server block before `frostdev-public.conf` | root 0600 (holds the live keys) |
| `frostdev-uploads-expire.{service,timer}` | `/etc/systemd/system/` (deletes files older than 30 days, daily) | root 0644 |

Uploads land in `/opt/frostdev-uploads/<label>/` (www-data 0700, files 0600). Nothing there is ever served: the
upload location takes `PUT` only.

**How it works.** The link is `https://frostdev.io/kiln/upload/#<key>`. The key (32 random bytes, base64url) is in the
URL fragment, so the page load sends nothing secret; the page then `PUT`s the file in 48 MiB parts (Cloudflare refuses
request bodies over 100 MB) to `/kiln/upload/put/<key>/<UTC stamp>-<name>.partNNNN` with
`Content-Type: application/octet-stream` (Cloudflare's WAF blocks random binary sent as a form), retrying each part,
and finally `<name>.manifest.json` (original name, size, part count). A wrong key answers 404, an expired link 410.

**New link** (on the VPS, as root): make a key (`python3 -c 'import secrets;print(secrets.token_urlsafe(32))'`), add
a `location ^~ /kiln/upload/put/<key>/` block to the snippet (copy the existing one: its own `alias` directory and its
own open-window variable from a `map $time_iso8601` in `kiln-upload.http.conf`), `install -d -o www-data -g www-data
-m 0700 /opt/frostdev-uploads/<label>`, then `nginx -t && systemctl reload nginx`.

**Close a link early:** delete its location block and reload nginx. **Delete on request:** `rm -r
/opt/frostdev-uploads/<label>` (and any local copies). **Reassemble:** `cat <base>.part* > <name>` in part order, then
compare the size with the manifest.

The privacy promise is `/kiln/privacy#uploads`: keep it true when changing anything here.

**Auto-close guard** (`kiln-upload-guard` → `/usr/local/sbin/`, plus its `.service`/`.timer` in `/etc/systemd/system/`,
every minute): once the link's folder holds a `*.manifest.json` (an upload finished) or passes 5 GiB, it removes the
link's open window from `conf.d/kiln-upload.conf` (backup first, `nginx -t`, reload), so the link answers 410. Added
because the first link was posted in a public support thread. Reopen: restore the newest `conf.d/kiln-upload.conf.bak-*`.
