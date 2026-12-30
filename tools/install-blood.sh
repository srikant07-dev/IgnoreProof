#!/usr/bin/env bash
# Install the pinned compiler on Linux x86-64 for CI. Usage: install-blood.sh DIR
set -euo pipefail
dir=$1
sum=6722f48ec0407017595c0539682077132385607710f1657e3766884a6483365b
url=https://github.com/anomalyco/blood/releases/download/v0.0.28/blood-0.0.28-linux-x86_64.tar.gz
mkdir -p "$dir"
curl -fsSL --retry 3 -o "$dir/blood.tar.gz" "$url"
echo "$sum  $dir/blood.tar.gz" | sha256sum -c -
tar -xzf "$dir/blood.tar.gz" -C "$dir"
# The program sits at the top of the archive, not in a bin folder.
exe=$(find "$dir" -type f -name blood | head -n1)
[ -n "$exe" ] || { echo "blood is missing from the archive" >&2; exit 1; }
bin=$(dirname "$exe")
"$bin/blood" --version
if [ -n "${GITHUB_PATH:-}" ]; then echo "$bin" >> "$GITHUB_PATH"; fi
