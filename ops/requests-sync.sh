#!/usr/bin/env bash
# Kiln's request list for frostdev HQ (/hq#requests, docs/hq.md): copies REQUESTS.md from this PC to loothing-vps under
# /var/lib/frostdev-stats/out/requests/, which the HQ server reads (mounted read-only at /stats) and serves only behind
# its sign-in, never on a public path. Both files land atomically (a temporary file, then mv). The upload carries the
# file and its modification time; the server parses it (server/requests.mjs).
#   ops/requests-sync.sh            sync once (what frostdev-requests-sync.service runs)
#   ops/requests-sync.sh --install  install this script and its user units in ~/.local/share/frostdev-hq and
#                                   ~/.config/systemd/user and start them: a sync on every change of the file
#                                   (frostdev-requests-sync.path) and every 10 minutes (frostdev-requests-sync.timer)
# KILN_REQUESTS_FILE and KILN_REQUESTS_HOST override the file and the ssh host alias.
set -euo pipefail
src=${KILN_REQUESTS_FILE:-/mnt/Dongus/kiln-wave/REQUESTS.md}
host=${KILN_REQUESTS_HOST:-loothing-vps}
dest=/var/lib/frostdev-stats/out/requests

if [[ ${1:-} == --install ]]; then
    here=$(cd "$(dirname "$0")" && pwd)
    share="$HOME/.local/share/frostdev-hq" units="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user"
    install -d "$share" "$units"
    install -m 755 "$here/requests-sync.sh" "$share/requests-sync.sh"
    for kind in service path timer; do install -m 644 "$here/frostdev-requests-sync.$kind" "$units/"; done
    systemctl --user daemon-reload
    systemctl --user enable --now frostdev-requests-sync.path frostdev-requests-sync.timer
    systemctl --user start frostdev-requests-sync.service
    exit 0
fi
[[ $# -eq 0 ]] || { echo "Usage: $0 [--install]" >&2; exit 2; }
[[ -f $src ]] || { echo "requests-sync: $src is missing" >&2; exit 1; }
# One version of the file: its time first, then a copy (a change in between is caught by the next run).
modified=$(stat -c %Y "$src")
snap=$(mktemp)
trap 'rm -f "$snap"' EXIT
cp "$src" "$snap"
# Each upload gets its own staging directory, including a manual run overlapping the service.
# meta.json before REQUESTS.md: the server reads meta.json again only when REQUESTS.md changes.
ssh -o BatchMode=yes -o ConnectTimeout=20 -o ServerAliveInterval=10 -o LogLevel=ERROR "$host" \
    "set -e; umask 022; install -d -m 755 $dest
     tmp=\$(mktemp -d $dest/.upload.XXXXXX)
     trap 'rm -rf -- \"\$tmp\"' EXIT
     cat > \"\$tmp/REQUESTS.md\"
     printf '{\"sourceModified\":%d}\n' $modified > \"\$tmp/meta.json\"
     mv -f \"\$tmp/meta.json\" $dest/meta.json
     mv -f \"\$tmp/REQUESTS.md\" $dest/REQUESTS.md" < "$snap"
echo "requests-sync: $(wc -c < "$snap") bytes to $host:$dest"
