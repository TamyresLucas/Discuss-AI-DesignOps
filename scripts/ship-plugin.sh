#!/usr/bin/env bash
# Ship a plugin change and bring it into the projects that use it, in one step.
#   1. validates the plugin and the marketplace
#   2. refuses if the plugin's version wasn't bumped since what is on origin (projects would not see the change)
#   3. pushes this repo (the change must already be committed)
#   4. in each project given (default: the current directory, if it declares this marketplace), refreshes the
#      marketplace and updates the plugin, or installs it at project scope if the project doesn't have it yet
# Usage: scripts/ship-plugin.sh <plugin> [project-dir ...]
# The new version is used from the next Claude Code session in that project.
set -euo pipefail
plugin="${1:?usage: ship-plugin.sh <plugin> [project-dir ...]}"; shift || true
repo="$(cd "$(dirname "$0")/.." && pwd)"
market="$(node -p "require('$repo/.claude-plugin/marketplace.json').name")"
manifest="plugins/$plugin/.claude-plugin/plugin.json"
cd "$repo"
[ -f "$manifest" ] || { echo "No plugin '$plugin' in $repo/plugins."; exit 1; }
claude plugin validate "plugins/$plugin" | tail -1
claude plugin validate . | tail -1
[ -z "$(git status --porcelain)" ] || { echo "STOP: uncommitted changes in $repo. Commit them first."; git status --short; exit 1; }
git fetch -q origin
version="$(node -p "require('./$manifest').version")"
remote="$( { git show "origin/main:$manifest" 2>/dev/null || true; } | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{console.log(JSON.parse(s).version)}catch{console.log("")}})')"  # empty for a new plugin
if [ -n "$remote" ] && [ "$remote" = "$version" ] && ! git diff --quiet origin/main HEAD -- "plugins/$plugin"; then
  echo "STOP: plugins/$plugin changed but its version is still $version. Bump it in $manifest, commit, retry."; exit 1
fi
git push -q origin HEAD:main && echo "pushed: $plugin $version"

projects=("$@")
[ ${#projects[@]} -eq 0 ] && projects=("$OLDPWD")
for p in "${projects[@]}"; do
  if ! grep -q "\"$market\"" "$p/.claude/settings.json" 2>/dev/null; then echo "skip: $p doesn't declare the $market marketplace"; continue; fi
  ( cd "$p"
    claude plugin marketplace update "$market" >/dev/null
    if grep -q "\"$plugin@$market\"" .claude/settings.json; then
      claude plugin update "$plugin@$market" --scope project | tail -1
    else
      claude plugin install "$plugin@$market" --scope project | tail -1
    fi
    echo "$p: $plugin $version (new sessions use it)" )
done
