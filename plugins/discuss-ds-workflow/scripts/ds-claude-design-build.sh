#!/usr/bin/env bash
# Build the Claude Design system bundle from a RELEASED design-system version, without touching the checkout's branch.
# Usage (from the app's root): ds-claude-design-build.sh [--ref <git ref>] [version]   default: the version installed in the app
#        ds-claude-design-build.sh --cleanup [version]                                 remove the build worktree afterwards
# --ref builds that branch or commit instead of the release commit (a test before the build script is on main);
# the build must still report <version>, and a publish from it is a test, not a release.
# Finds the release commit (tag <package>@<v>, v<v> or <v>; else the first commit on origin/main whose
# <packageDir>/package.json has that version), adds a detached git worktree there, installs, runs
# `pnpm build:claude-design`, and prints:  WORKTREE=<path>  COMMIT=<sha>  REPORT=<path>/dist-claude-design/report.json
# Exit 1 = could not build: nothing to publish.
set -euo pipefail
S="$(cd "$(dirname "$0")" && pwd)"
source "$S/lib.sh"
cleanup=0; ref=""
while [ $# -gt 0 ]; do case "$1" in
  --cleanup) cleanup=1; shift;;
  --ref) ref="${2:?--ref needs a branch or commit}"; shift 2;;
  *) break;;
esac; done
v="${1:-}"
if [ -z "$v" ]; then
  v="$(node -p "require('./node_modules/$PKG/package.json').version" 2>/dev/null || true)"
  [ -n "$v" ] || { echo "STOP: no version given and $PKG is not installed in the app."; exit 1; }
fi
DS="$(ds_repo)"
# Missing checkout: ds-repo-prepare.sh clones it. An existing one is only fetched: its branch and work stay as they are.
[ -d "$DS/.git" ] || "$S/ds-repo-prepare.sh"
T="${TMPDIR:-/tmp}"; WT="${T%/}/ds-claude-design-$v"
if [ "$cleanup" = 1 ]; then
  git -C "$DS" worktree remove --force "$WT" 2>/dev/null && echo "removed $WT" || echo "no worktree at $WT"
  exit 0
fi
git -C "$DS" fetch -q --tags origin
sha=""
if [ -n "$ref" ]; then
  sha="$(git -C "$DS" rev-parse -q --verify "origin/$ref^{commit}" || git -C "$DS" rev-parse -q --verify "$ref^{commit}" || true)"
  [ -n "$sha" ] || { echo "STOP: no branch or commit '$ref' in $DS."; exit 1; }
  echo "NOTE: building $ref ($(git -C "$DS" rev-parse --short "$sha")), not the release commit of $v."
fi
[ -n "$sha" ] || for t in "$PKG@$v" "v$v" "$v"; do
  if sha="$(git -C "$DS" rev-parse -q --verify "refs/tags/$t^{commit}")"; then break; fi; sha=""
done
if [ -z "$sha" ]; then
  # No tag: the commit on main where the package's version became $v (the merged "Version Packages" PR).
  for c in $(git -C "$DS" log --format=%H --reverse origin/main -- "$PKG_DIR/package.json"); do
    got="$(git -C "$DS" show "$c:$PKG_DIR/package.json" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).version))')"
    if [ "$got" = "$v" ]; then sha="$c"; break; fi
  done
fi
[ -n "$sha" ] || { echo "STOP: no release of $PKG $v found in $DS_GH (no tag, no commit on main with that version)."; exit 1; }
[ -d "$WT" ] && git -C "$DS" worktree remove --force "$WT"
git -C "$DS" worktree add -q --detach "$WT" "$sha"
cd "$WT"
grep -q '"build:claude-design"' package.json || { echo "STOP: $PKG $v's release commit ($(git rev-parse --short HEAD)) has no build:claude-design script: the release predates the Claude Design build. Publish from the next release, or test with --ref <branch that has it>. Nothing to publish."; exit 1; }
pnpm install --frozen-lockfile --prefer-offline >/dev/null
rm -rf dist-claude-design
if ! pnpm build:claude-design; then
  # The render check may have failed the build: say which previews, core ones first.
  for rc in dist-claude-design/render-check.json tools/claude-design/dist-claude-design/render-check.json; do
    [ -f "$rc" ] && { echo "RENDER_CHECK=$WT/$rc"; node -e 'const r=require(process.argv[1]);console.log(`render check: ${r.failed}/${r.total} failed; core: ${(r.coreFailed||[]).join(", ")||"none"}`);for(const x of r.results.filter(x=>!x.ok))console.log(`  - ${x.name}: ${x.errors[0]||"rendered nothing"}`)' "$WT/$rc"; break; }
  done
  echo "STOP: build:claude-design failed for $PKG $v. Nothing to publish."; exit 1
fi
[ -f dist-claude-design/report.json ] && [ -f dist-claude-design/project/design-system.json ] \
  || { echo "STOP: the build wrote no dist-claude-design/report.json or project/design-system.json. Nothing to publish."; exit 1; }
echo "WORKTREE=$WT"
echo "COMMIT=$sha"
echo "REPORT=$WT/dist-claude-design/report.json"
[ -f dist-claude-design/render-check.json ] && echo "RENDER_CHECK=$WT/dist-claude-design/render-check.json"
echo "FILES=$(cd dist-claude-design && find project -type f | wc -l | tr -d ' ')"
