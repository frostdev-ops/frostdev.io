#!/usr/bin/env bash
# Move the big files of old Kiln releases from this server to Cloudflare R2 (bucket kiln-downloads, served as
# https://dl.frostdev.io). nginx fetches a file that is no longer on disk from there (location @kiln_r2 in
# /etc/nginx/snippets/frostdev-public.conf), so every /kiln/downloads/ URL keeps answering from frostdev.io.
#
# Usage: kiln-move-old-to-r2.sh [KEEP] [--delete | --list]
#   KEEP      how many of the newest versions stay whole on disk (default 6)
#   --delete  after a clean compare, remove the moved files here (without it: copy and compare only)
#   --list    changes nothing: prints each version that --delete would still move, one on a line; nothing when all is moved
# Never moved: the newest KEEP versions, any version a /kiln/updates/*/latest.json names, and files under 5 MiB
# (signatures, feeds, notes, each release s sdk/api reference).
set -euo pipefail
root=/opt/frostdev-downloads/kiln/downloads
feeds=/opt/frostdev-downloads/kiln/updates
dest=r2kiln:kiln-downloads/kiln/downloads
keep=${1:-6}; del=${2:-}
[[ $keep =~ ^[0-9]+$ ]] || { echo "KEEP must be a number" >&2; exit 1; }
[[ -z $del || $del == --delete || $del == --list ]] || { echo "$del: --delete or --list" >&2; exit 1; }
say() { [ "$del" = "--list" ] || echo "$@"; }
named=$(grep -ho "\"version\": *\"[^\"]*\"" "$feeds"/*/latest.json 2>/dev/null | sed "s/.*\"\([^\"]*\)\"$/\1/" | sort -u)
# only folders named like a version are releases; diag-*, hotfix-*, xhl-* and other private builds are never touched
isver="^[0-9]+\\.[0-9]+\\.[0-9]+"
newest=$(ls -1 "$root" | grep -E "$isver" | sort -V | tail -n "$keep")
moved=0
for v in $(ls -1 "$root" | sort -V); do
  [ -d "$root/$v" ] || continue
  [[ $v =~ $isver ]] || { say "skip  $v (not a release folder)"; continue; }
  if grep -qxF "$v" <<<"$newest" || grep -qxF "$v" <<<"$named"; then say "keep  $v"; continue; fi
  list=$(rclone lsf -R --files-only --min-size 5M "$root/$v")
  [ -n "$list" ] || { say "done  $v (nothing of 5 MiB or more on disk)"; continue; }
  [ "$del" != "--list" ] || { echo "$v"; continue; }
  rclone copy "$root/$v" "$dest/$v" --min-size 5M --transfers 6 --s3-chunk-size 64M --s3-upload-concurrency 4 --stats-one-line --stats 0
  if ! rclone check "$root/$v" "$dest/$v" --min-size 5M --one-way 2>/tmp/kiln-r2-check.log; then
    echo "FAIL  $v: the copy in R2 does not match; nothing removed" >&2; tail -3 /tmp/kiln-r2-check.log >&2; exit 2
  fi
  n=$(wc -l <<<"$list")
  if [ "$del" = "--delete" ]; then
    while IFS= read -r f; do rm -f -- "$root/$v/$f"; done <<<"$list"
    echo "moved $v ($n file(s) now only in R2)"
  else
    echo "copied $v ($n file(s) in R2 and on disk)"
  fi
  moved=$((moved+1))
done
[ "$del" = "--list" ] || { echo "versions handled: $moved"; df -h / | tail -1; }
