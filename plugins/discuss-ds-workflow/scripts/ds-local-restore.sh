#!/usr/bin/env bash
# Undo ds-local-install.sh: put package.json and the lockfile back to the committed (published) version.
set -euo pipefail
source "$(dirname "$0")/lib.sh"
git checkout -- package.json "$LOCK"
pm_install >/dev/null
clear_vite
if grep -q "\"$PKG\": *\"file:" package.json; then echo "ERROR: package.json still has a file: dependency"; exit 1; fi
echo "RESTORED: $PKG $(node -p "require('$PKG/package.json').version") (registry). Restart the dev server."
