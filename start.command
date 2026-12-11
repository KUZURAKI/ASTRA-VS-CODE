#!/bin/zsh
set -eu
cd -- "${0:A:h}"
exec /usr/bin/env ELECTRON_RUN_AS_NODE=1 "/Applications/Visual Studio Code.app/Contents/MacOS/Code" ./launcher.cjs "$@"
