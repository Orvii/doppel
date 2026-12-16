#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."
if [[ ${1:-} != "--inside" ]]; then
    cargo build --locked --manifest-path native/Cargo.toml
    tmp=$(mktemp -d)
    trap 'rm -rf "$tmp"' EXIT
    if ! env -u DISPLAY -u WAYLAND_DISPLAY -u WAYLAND_SOCKET -u AT_SPI_BUS_ADDRESS -u DBUS_SESSION_BUS_ADDRESS \
        HOME="$tmp" XDG_CONFIG_HOME="$tmp/config" XDG_RUNTIME_DIR="$tmp" XDG_CACHE_HOME="$tmp/cache" XDG_DATA_HOME="$tmp/data" \
        XDG_SESSION_TYPE=wayland XDG_CURRENT_DESKTOP= KDE_FULL_SESSION= GTK_A11Y=atspi GDK_BACKEND=wayland \
        dbus-run-session -- bash test/linux-smoke.sh --inside 2>"$tmp/services.log"; then
        tail -n 28 "$tmp/services.log" >&2
        exit 1
    fi
    exit
fi
/usr/libexec/at-spi-bus-launcher &
launcher=$!
kwin_wayland --virtual --width 900 --height 600 --socket doppel-test >"$HOME/kwin.log" 2>&1 &
wm=$!
trap 'kill "${app:-$wm}" "$wm" "$launcher" "${registry:-$wm}" 2>/dev/null || true; wait || true' EXIT
export WAYLAND_DISPLAY=doppel-test
for i in {1..100}; do
    if [[ -S "$XDG_RUNTIME_DIR/$WAYLAND_DISPLAY" ]]; then break; fi
    sleep .05
done
if [[ ! -S "$XDG_RUNTIME_DIR/$WAYLAND_DISPLAY" ]]; then cat "$HOME/kwin.log"; exit 1; fi
/usr/libexec/at-spi2-registryd &
registry=$!
sleep .3
python3 test/form.py &
app=$!
bun test/linux-smoke.ts "$app"
