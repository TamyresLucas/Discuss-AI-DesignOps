#!/usr/bin/env bash
# Read-only snapshot: design-system PRs, published vs installed versions, app git state.
set -uo pipefail
source "$(dirname "$0")/lib.sh"
echo "== Design system PRs (open, $DS_GH) =="
gh pr list --repo "$DS_GH" --state open --json number,title,headRefName \
  --jq '.[] | "#\(.number)  \(.title)  [\(.headRefName)]"' 2>/dev/null || echo "(gh unavailable)"
echo "  (a 'Version Packages' PR is the release PR: merging it publishes to npm)"
echo; echo "== $PKG versions =="
echo "latest:    $(npm view "$PKG" version 2>/dev/null)"
echo "recent:    $(npm view "$PKG" versions --json 2>/dev/null | tr -d '\n ' | tr ',' '\n' | tail -5 | tr '\n' ' ')"
echo "app spec:  $(grep -o "\"$PKG\": *\"[^\"]*\"" package.json)"
echo "installed: $(node -p "require('$PKG/package.json').version" 2>/dev/null || echo 'not installed')"
grep -q "\"$PKG\": *\"file:" package.json && echo "WARNING: package.json points at a local tarball (file:). Run ds-local-restore.sh before committing."
echo; echo "== App git =="
git log --oneline -1
git status --short | head -5
echo "unpushed commits: $(git rev-list --count '@{u}..HEAD' 2>/dev/null || echo '?')"
d="$(cfg deploy)"; [ -n "$d" ] && echo "deploy: $d (see the project's own deploy status)"
exit 0
