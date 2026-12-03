#!/usr/bin/env bash
# Install a PUBLISHED design-system version into the app.
# With pnpm, allows the fresh release past pnpm's minimum release age (pnpm-workspace.yaml), then clears Vite's pre-bundle.
# Usage: ds-install-release.sh <version>
set -euo pipefail
source "$(dirname "$0")/lib.sh"
v="${1:?usage: ds-install-release.sh <version>}"
if grep -q "\"$PKG\": *\"file:" package.json; then echo "package.json points at a local tarball; run ds-local-restore.sh first."; exit 1; fi
if [ "$PM" = pnpm ] && [ -f pnpm-workspace.yaml ] && grep -q "minimumReleaseAge" pnpm-workspace.yaml; then
  scope="${PKG%%/*}/*"; entry="  - '$PKG@$v'"
  if ! grep -qF "'$scope'" pnpm-workspace.yaml && ! grep -qF "$entry" pnpm-workspace.yaml; then
    grep -q "minimumReleaseAgeExclude" pnpm-workspace.yaml || echo "minimumReleaseAgeExclude:" >> pnpm-workspace.yaml
    printf "%s\n" "$entry" >> pnpm-workspace.yaml; echo "allowed $PKG@$v past the release-age check in pnpm-workspace.yaml"
  fi
fi
pm_add "$PKG@$v"
installed="$(node -p "require('$PKG/package.json').version")"
[ "$installed" = "$v" ] || { echo "ERROR: installed $installed, expected $v"; exit 1; }
clear_vite
echo "INSTALLED: $PKG@$installed (restart the dev server)"
