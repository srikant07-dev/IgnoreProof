#!/usr/bin/env bash
# Build everything and compare it with Git, Moby and npm.
# Usage: tools/verify.sh WORK REAL [SEED]
# WORK: a folder that does not exist yet. REAL: a folder of .gitignore samples (*.txt).
# Needs blood, clang, go, node, npm and git on PATH. BLOOD_CC selects clang.
set -euo pipefail
[ $# -ge 2 ] || { echo "usage: tools/verify.sh WORK REAL [SEED]" >&2; exit 2; }
seed=${3:-1}
[ ! -e "$1" ] || { echo "$1 already exists" >&2; exit 2; }
[ -d "$2" ] || { echo "$2 is not a folder" >&2; exit 2; }
mkdir -p "$1"
work=$(cd "$1" && pwd) real=$(cd "$2" && pwd)
cd "$(dirname "$0")/.."
npm_cli=${NPM_CLI:-$(npm root -g --prefix "$(dirname "$(command -v node)")")/npm/bin/npm-cli.js}
exe=; case "$(uname -s)" in MINGW*|MSYS*) exe=.exe; npm_cli=$(cygpath -m "$npm_cli"); work=$(cygpath -m "$work"); real=$(cygpath -m "$real");; esac
here=tests/differential/reference

blood check
for p in cli.main:ignoreproof differential.main:differential npmoracle.main:npmoracle integration.main:integration; do
  blood build "${p%:*}" --release -o "$work/${p#*:}$exe"
done
blood build playground --target wasm32-unknown-unknown --emit cdylib --release -o "$work/ignoreproof.wasm"
(cd $here && GOOS=wasip1 GOARCH=wasm go build -mod=readonly -o "$work/moby.wasm" .)
blood test pkg apps --release

pids=()
start() { local name=$1; shift; "$@" > "$work/$name.log" 2>&1 & pids+=("$!:$name"); }
finish() {
  local bad=0 p
  for p in "${pids[@]}"; do wait "${p%%:*}" || bad=1; echo "${p#*:}: $(tail -n1 "$work/${p#*:}.log")"; done
  pids=(); return $bad
}
for s in 0 1 2; do
  start "rules$s" "$work/differential$exe" "$work/r$s" "$work/moby.wasm" $here/run.mjs tests/fixtures/manual.txt "$real" $((seed + s)) 200 100
done
start npm "$work/npmoracle$exe" "$work/n" "$npm_cli" "$seed" 90
finish
for s in 0 1 2 3; do start "fixes$s" "$work/integration$exe" "$work/f$s" "$real" $s 4; done
start parity node tests/integration/parity.mjs "$work/ignoreproof$exe" "$work/ignoreproof.wasm" "$work/parity" "$real"
finish
