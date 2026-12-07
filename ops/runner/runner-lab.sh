#!/usr/bin/env bash
set -euo pipefail
# These commands run only inside a member VM. Never deploy to any other server/game folder.
export PATH="$HOME/.cargo/bin:$HOME/.dotnet:/usr/local/bin:/usr/lib/llvm-18/bin:$PATH"
export DOTNET_ROOT="$HOME/.dotnet" XWIN_ROOT="$HOME/.cache/cargo-xwin/xwin"
export KILN_OUT="$HOME/build" CARGO_TARGET_DIR="$HOME/build/cargo"
export MSBUILDDISABLENODEREUSE=1 DOTNET_CLI_USE_MSBUILD_SERVER=0
case ${1:-help} in
  build)
    sudo systemctl stop runner-lab.service
    cd "$HOME/kiln"
    mkdir -p .cache/dotnet-win-x64
    ln -sfn "$HOME/dotnet-win-x64" .cache/dotnet-win-x64/root
    tools/deploy-server.sh "$HOME/lab" --policy any
    # Account-free native bot player tooling is in the public checkout (tools/labbot).
    dotnet build mods/tests/labbot-test/LabBotTest.csproj -c Release -o "$KILN_OUT/mods/labbot-test"
    tools/deploy-server.sh "$HOME/lab" --policy any --no-build
    mkdir -p "$HOME/lab/kiln/config"
    # Local lab transport ONLY: no firewall opening. Reach it through an SSH tunnel if needed.
    printf '{"labPort":26700}\n' > "$HOME/lab/kiln/config/network.json"
    ;;
  start) sudo systemctl start runner-lab.service ;;
  stop) sudo systemctl stop runner-lab.service ;;
  status) systemctl status runner-lab.service ;;
  *) cat "$HOME/runner-help" ;;
esac
