#!/usr/bin/env bash
set -euo pipefail
# Run on an authorised build host, not a member VM. No shell sourcing, xtrace or tokens in argv.
exec node "$(dirname "$0")/snapshot-build.mjs" "$@"
