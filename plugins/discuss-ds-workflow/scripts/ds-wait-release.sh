#!/usr/bin/env bash
# Wait until a published version can actually be downloaded: npm lists it minutes BEFORE the tarball is served.
# Usage: ds-wait-release.sh <version> [timeout_seconds=900]
set -uo pipefail
source "$(dirname "$0")/lib.sh"
v="${1:?usage: ds-wait-release.sh <version> [timeout_seconds]}"; timeout="${2:-900}"
name="${PKG#*/}"; end=$((SECONDS + timeout))
echo "Waiting for $PKG@$v on npm (timeout ${timeout}s)..."
until npm view "$PKG@$v" version >/dev/null 2>&1; do
  (( SECONDS > end )) && { echo "TIMEOUT: $PKG@$v is not in the registry metadata yet."; exit 1; }; sleep 15
done
echo "metadata: listed"
url="https://registry.npmjs.org/$PKG/-/$name-$v.tgz"
until [ "$(curl -s -o /dev/null -w '%{http_code}' "$url?cb=$SECONDS")" = "200" ]; do
  (( SECONDS > end )) && { echo "TIMEOUT: tarball still 404 ($url). Registry lag; retry in a few minutes."; exit 1; }; sleep 20
done
echo "READY: $PKG@$v is downloadable"
