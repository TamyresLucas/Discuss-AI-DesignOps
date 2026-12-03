#!/usr/bin/env bash
# TEMPORARILY install the design-system WORKING TREE into the app, to verify an unreleased change.
# Always revert with ds-local-restore.sh before committing the app.
set -euo pipefail
source "$(dirname "$0")/lib.sh"
DS="$(ds_repo)"
if [ ! -d "$DS/.git" ]; then
  echo "Cloning $DS_GH into $DS ..."; gh repo clone "$DS_GH" "$DS"; (cd "$DS" && pnpm install --frozen-lockfile)
fi
if ! git diff --quiet -- package.json "$LOCK"; then
  echo "package.json/$LOCK have uncommitted changes; commit them first (restore would discard them)."; exit 1
fi
# A unique directory per run: package managers reuse a cached copy when the tarball path is unchanged.
out="${TMPDIR:-/tmp}/ds-local-$(date +%s)"; mkdir -p "$out"
(cd "$DS/$PKG_DIR" && pnpm run --if-present build >/dev/null && pnpm pack --pack-destination "$out" >/dev/null)
tgz="$(ls "$out"/*.tgz | head -1)"
pm_add "file:$tgz"
clear_vite
echo "LOCAL BUILD INSTALLED from $(git -C "$DS" rev-parse --abbrev-ref HEAD) @ $(git -C "$DS" rev-parse --short HEAD)"
echo "Restart the dev server, verify, then run ds-local-restore.sh"
