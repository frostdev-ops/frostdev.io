#!/usr/bin/env bash
# IMAGE BUILD ONLY. Executed as root on the temporary Ubuntu x86 VM, never on HQ or a member's PC.
set -euo pipefail
[[ $(id -u) == 0 && $(uname -m) == x86_64 ]] || { echo 'Needs a fresh root x86_64 Ubuntu VM.' >&2; exit 2; }
cd "$(dirname "$0")"
# A rerun or an early zero exit must never reuse an old completion receipt.
rm -f /var/lib/runner-image-ready
export DEBIAN_FRONTEND=noninteractive
dpkg --add-architecture i386
apt-get update
apt-get install -y software-properties-common ca-certificates curl gnupg
add-apt-repository -y multiverse
apt-get update
printf 'steam steam/question select I AGREE\nsteam steam/license note\n' | debconf-set-selections
# Noble's wine64 only recommends wine, which supplies the wine/wineboot command wrappers.
apt-get install -y --no-install-recommends \
  wine wine64 wine32:i386 steamcmd xvfb xauth git rsync unzip zip jq python3 python3-pytest \
  build-essential pkg-config cmake ninja-build clang-19 clang-tools-19 lld-19 llvm-19 libssl-dev \
  libwebkit2gtk-4.1-dev libgtk-3-dev libayatana-appindicator3-dev librsvg2-dev libdbus-1-dev \
  file patchelf dbus-x11 nodejs npm
# native/cmake/clang-cl-xwin.cmake and cargo-xwin call clang-cl, lld-link, llvm-rc, llvm-lib and llvm-mt by those names;
# The baked Microsoft STL requires Clang 19+. Use Noble's LLVM 19 packages, not its older default compiler.
# Ubuntu ships clang-cl in clang-tools-19 and the unversioned tool names under /usr/lib/llvm-19/bin.
for tool in clang-cl lld-link llvm-rc llvm-lib llvm-mt; do test -x "/usr/lib/llvm-19/bin/$tool"; done
for tool in wine wineboot wineserver xvfb-run xauth; do test -x "/usr/bin/$tool"; done
id runner >/dev/null 2>&1 || useradd -m -s /bin/bash -G sudo runner
install -d -o runner -g runner /home/runner/lab /home/runner/.cache
# runuser -u preserves cwd: installers must not inherit root-only /root/runner-provision.
# Keep the provisioner's cwd for its relative source files; change cwd only in the unprivileged child.
as_runner() {
  runuser -u runner -- env -C /home/runner HOME=/home/runner "$@"
}
# Shared build dependencies live in this non-secret account's home; no release/deployment credentials.
curl -fsSLo /tmp/runner-rustup.sh https://sh.rustup.rs
curl -fsSLo /tmp/runner-dotnet.sh https://dot.net/v1/dotnet-install.sh
chmod 755 /tmp/runner-rustup.sh /tmp/runner-dotnet.sh
as_runner bash /tmp/runner-rustup.sh -y --profile minimal --default-toolchain 1.99.1
as_runner /home/runner/.cargo/bin/rustup target add x86_64-pc-windows-msvc --toolchain 1.99.1
as_runner bash /tmp/runner-dotnet.sh --channel 10.0 --install-dir /home/runner/.dotnet
# Pinned private runtime, same version/hash as Kiln tools/package/fetch-dotnet.sh; never run dotnet.exe here.
curl -fsSLo /tmp/runner-dotnet-win.zip https://builds.dotnet.microsoft.com/dotnet/Runtime/10.0.14/dotnet-runtime-10.0.14-win-x64.zip
echo 'a176095f1db69b42c81acc60940744078d6bf2d2ac643e418342aa9c81889f4bd13e42f4621b131f9e77e4bc781ad46e375956219df9a4f979031d2a5a8d93cd  /tmp/runner-dotnet-win.zip' | sha512sum -c -
install -d -o runner -g runner /home/runner/dotnet-win-x64
unzip -q /tmp/runner-dotnet-win.zip -d /home/runner/dotnet-win-x64
as_runner /home/runner/.cargo/bin/cargo install --locked cargo-xwin xwin
# Owner approved Microsoft's CRT/SDK license acceptance at IMAGE-BUILD time, not at member first boot.
as_runner /home/runner/.cargo/bin/xwin --accept-license --arch x86_64 --cache-dir /home/runner/.cache/cargo-xwin splat --output /home/runner/.cache/cargo-xwin/xwin
# Match native/cmake/clang-cl-xwin.cmake and cargo-xwin: lowercase headers and release x64 libraries.
xwin_root=/home/runner/.cache/cargo-xwin/xwin
for file in crt/include/vcruntime.h sdk/include/um/windows.h sdk/include/ucrt/stdio.h \
  crt/lib/x86_64/libcmt.lib sdk/lib/um/x86_64/kernel32.lib sdk/lib/ucrt/x86_64/libucrt.lib; do
  test -s "$xwin_root/$file"
done
verify_xwin_compiler() (
  # Compile, do not just inspect --version: upstream Microsoft headers can raise their compiler floor.
  set -euo pipefail
  probe=$(mktemp -d)
  trap 'rm -rf "$probe"' EXIT
  cd "$probe"
  xwin_root=/home/runner/.cache/cargo-xwin/xwin
  test -s "$xwin_root/crt/include/cstdint"
  printf '#include <cstdint>\nstatic_assert(sizeof(std::uint64_t) == 8);\n' > stl-probe.cpp
  # Same MSVC target, release /MT and ordered /imsvc paths as native/cmake/clang-cl-xwin.cmake.
  # Compile only; no Windows executable is run and no STL/compiler guard is overridden.
  /usr/lib/llvm-19/bin/clang-cl --target=x86_64-pc-windows-msvc /nologo /std:c++latest /MT /EHsc \
    /imsvc "$xwin_root/crt/include" /imsvc "$xwin_root/sdk/include/ucrt" \
    /imsvc "$xwin_root/sdk/include/um" /imsvc "$xwin_root/sdk/include/shared" /imsvc "$xwin_root/sdk/include/winrt" \
    /c stl-probe.cpp /Fostl-probe.obj
  test -s stl-probe.obj
)
verify_xwin_compiler
# Bun's pinned release matches Kiln's Linux build image; checksum copied from its Dockerfile.
curl -fsSLo /tmp/runner-bun.zip https://github.com/oven-sh/bun/releases/download/bun-v1.4.2/bun-linux-x64.zip
echo '36368faef7527875d5ffa52e53cd48021741f2a83eb6208a8dd64068d422a913  /tmp/runner-bun.zip' | sha256sum -c -
unzip -p /tmp/runner-bun.zip bun-linux-x64/bun > /usr/local/bin/bun
chmod 755 /usr/local/bin/bun
cat > /etc/profile.d/runner.sh <<'EOF'
export PATH="/usr/lib/llvm-19/bin:$HOME/.cargo/bin:$HOME/.dotnet:/usr/local/bin:$PATH"
export DOTNET_ROOT="$HOME/.dotnet"
export XWIN_ROOT="$HOME/.cache/cargo-xwin/xwin"
export XWIN_CACHE_DIR="$HOME/.cache/cargo-xwin"
export MSBUILDDISABLENODEREUSE=1 DOTNET_CLI_USE_MSBUILD_SERVER=0
EOF
# Match steam-watch: refresh anonymous app info, then allow one retry after self-update/missing configuration.
steam_log=$(mktemp)
trap 'rm -f "$steam_log"' EXIT
steam_ok=false
for attempt in 1 2; do
  echo "SteamCMD install attempt $attempt/2"
  steam_status=0
  as_runner /usr/games/steamcmd +@NoPromptForPassword 1 +@sSteamCmdForcePlatformType windows +force_install_dir /home/runner/lab +login anonymous +app_info_update 1 +app_update 2278520 validate +quit </dev/null >"$steam_log" 2>&1 || steam_status=$?
  cat "$steam_log"
  # SteamCMD can exit zero after an error; never accept an earlier run's success or an old executable.
  if [[ $steam_status == 0 ]] && grep -Fq "Success! App '2278520'" "$steam_log"; then
    steam_ok=true
    break
  fi
done
rm -f "$steam_log"
trap - EXIT
[[ $steam_ok == true ]] || { echo 'SteamCMD did not confirm app 2278520 installed after two runs.' >&2; exit 1; }
test -s /home/runner/lab/enshrouded_server.exe
cat > /home/runner/lab/enshrouded_server.json <<'EOF'
{
  "name": "Kiln HQ runner lab",
  "saveDirectory": "./savegame", "logDirectory": "./logs",
  "ip": "0.0.0.0", "queryPort": 15637, "slotCount": 16,
  "enableVoiceChat": false, "enableTextChat": true
}
EOF
# One isolated prefix, Wine DLL overrides as in tools/lab/lab.sh. No game executable is run while imaging.
as_runner env WINEPREFIX=/home/runner/lab.pfx WINEDEBUG=-all xvfb-run -a wineboot -u
install -m 755 runner-watch.py /usr/local/sbin/runner-watch
install -m 755 runner-checkout.py /usr/local/bin/runner-checkout
install -m 755 runner-lab.sh /usr/local/bin/runner-lab
install -m 644 runner-help /home/runner/runner-help
cat > /etc/systemd/system/runner-checkout.service <<'EOF'
[Unit]
Description=Check out the requested public Kiln branch or PR (data, not shell)
After=network-online.target cloud-final.service
[Service]
Type=oneshot
User=runner
WorkingDirectory=/home/runner
ExecStart=/usr/local/bin/runner-checkout
TimeoutStartSec=600
EOF
cat > /etc/systemd/system/runner-lab.service <<'EOF'
[Unit]
Description=Enshrouded Kiln lab under Wine
After=network-online.target
[Service]
Type=simple
User=runner
WorkingDirectory=/home/runner/lab
Environment=WINEPREFIX=/home/runner/lab.pfx WINEDEBUG=-all WINEDLLOVERRIDES=mshtml=;dinput8=n,b;winedbg.exe=d
ExecStart=/usr/bin/xvfb-run -a /usr/bin/wine /home/runner/lab/enshrouded_server.exe
KillMode=control-group
TimeoutStopSec=90
EOF
cat > /etc/systemd/system/runner-watch.service <<'EOF'
[Unit]
Description=Warn about the lease and power off an idle runner
[Service]
Type=oneshot
ExecStart=/usr/local/sbin/runner-watch
EOF
cat > /etc/systemd/system/runner-watch.timer <<'EOF'
[Unit]
Description=Check runner lease and idleness every minute
[Timer]
OnBootSec=1min
OnUnitActiveSec=1min
[Install]
WantedBy=timers.target
EOF
chown -R runner:runner /home/runner
verify_image() {
  # Check the final installed files, not just successful earlier installers. Keep SSH access until these pass.
  local pair expected actual unit file
  for pair in runner-watch.py:/usr/local/sbin/runner-watch runner-checkout.py:/usr/local/bin/runner-checkout \
    runner-lab.sh:/usr/local/bin/runner-lab runner-help:/home/runner/runner-help; do
    test -s "${pair#*:}"
    expected=$(sha256sum "${pair%%:*}"); actual=$(sha256sum "${pair#*:}")
    [[ ${expected%% *} == "${actual%% *}" ]]
  done
  for file in /usr/local/sbin/runner-watch /usr/local/bin/runner-checkout /usr/local/bin/runner-lab \
    /home/runner/.cargo/bin/rustup /home/runner/.cargo/bin/rustc /home/runner/.cargo/bin/cargo \
    /home/runner/.cargo/bin/cargo-xwin /home/runner/.cargo/bin/xwin /home/runner/.dotnet/dotnet /usr/local/bin/bun; do
    test -x "$file"
  done
  python3 -I -B -c 'import ast, pathlib, sys; [ast.parse(pathlib.Path(p).read_text()) for p in sys.argv[1:]]' /usr/local/sbin/runner-watch /usr/local/bin/runner-checkout
  bash -n /usr/local/bin/runner-lab
  local units=(/etc/systemd/system/runner-watch.service /etc/systemd/system/runner-watch.timer \
    /etc/systemd/system/runner-checkout.service /etc/systemd/system/runner-lab.service)
  for unit in "${units[@]}"; do test -s "$unit"; done
  systemd-analyze verify "${units[@]}"
  systemctl daemon-reload
  for unit in "${units[@]}"; do
    [[ $(systemctl show --property=LoadState --value "${unit##*/}") == loaded ]]
    [[ $(systemctl show --property=FragmentPath --value "${unit##*/}") == "$unit" ]]
  done
  # Wine bootstrap can leave background writes: wait for this image's prefix before checking/flush/shutdown.
  as_runner env WINEPREFIX=/home/runner/lab.pfx WINEDEBUG=-all timeout 120 wineserver -w
  for file in /home/runner/lab/enshrouded_server.exe /home/runner/lab.pfx/system.reg /home/runner/lab.pfx/user.reg \
    /etc/profile.d/runner.sh /home/runner/dotnet-win-x64/dotnet.exe /home/runner/dotnet-win-x64/host/fxr/10.0.14/hostfxr.dll \
    /home/runner/dotnet-win-x64/shared/Microsoft.NETCore.App/10.0.14/System.Private.CoreLib.dll \
    /home/runner/.cache/cargo-xwin/xwin/crt/include/vcruntime.h /home/runner/.cache/cargo-xwin/xwin/sdk/include/um/windows.h \
    /home/runner/.cache/cargo-xwin/xwin/sdk/include/ucrt/stdio.h /home/runner/.cache/cargo-xwin/xwin/crt/lib/x86_64/libcmt.lib \
    /home/runner/.cache/cargo-xwin/xwin/sdk/lib/um/x86_64/kernel32.lib /home/runner/.cache/cargo-xwin/xwin/sdk/lib/ucrt/x86_64/libucrt.lib; do
    test -s "$file"
  done
  python3 -I -B -m json.tool /home/runner/lab/enshrouded_server.json >/dev/null
  as_runner bash -c 'set -euo pipefail; source /etc/profile.d/runner.sh
    rustup run 1.99.1 rustc --version; rustup run 1.99.1 cargo --version
    rustup target list --installed --toolchain 1.99.1 | grep -Fxq x86_64-pc-windows-msvc
    dotnet --list-sdks | grep -E "^10[.]"
    bun --version; cargo-xwin --version; xwin --version'
}
verify_image
echo 'Final image artifacts verified; removing imaging access.'
# Keep cleanup in this SSH session, but leave the directory before deleting it.
cd /
rm -f /root/.ssh/authorized_keys /home/runner/.ssh/authorized_keys /etc/ssh/ssh_host_*
rm -f /root/.bash_history /home/runner/.bash_history /tmp/runner-rustup.sh /tmp/runner-dotnet.sh /tmp/runner-bun.zip /tmp/runner-dotnet-win.zip
rm -rf /root/runner-provision /var/log/cloud-init.log /var/log/cloud-init-output.log
cloud-init clean --logs --machine-id
shopt -s nullglob dotglob
for file in /root/.ssh/authorized_keys /home/runner/.ssh/authorized_keys /etc/ssh/ssh_host_* \
  /root/.bash_history /home/runner/.bash_history /tmp/runner-rustup.sh /tmp/runner-dotnet.sh /tmp/runner-bun.zip /tmp/runner-dotnet-win.zip \
  /root/runner-provision /var/log/cloud-init.log /var/log/cloud-init-output.log /var/lib/cloud/instance /var/lib/cloud/instances/*; do
  [[ ! -e "$file" && ! -L "$file" ]]
done
[[ ! -s /etc/machine-id || $(cat /etc/machine-id) == uninitialized ]]
# Durable receipt is written only after every validation and scrub, then flushed with all final writes.
printf 'runner-image-ready-v1\n' > /var/lib/runner-image-ready
sync || { rm -f /var/lib/runner-image-ready; exit 1; }
echo 'Runner image verified, scrubbed and synced.'
# Do not reboot: the builder independently checks the receipt, gracefully shuts down, verifies off, then snapshots.
