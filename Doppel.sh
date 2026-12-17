#!/bin/sh
set -eu
cd "$(dirname "$0")/src-tauri"
exec cargo run --quiet --locked -- "$@"
