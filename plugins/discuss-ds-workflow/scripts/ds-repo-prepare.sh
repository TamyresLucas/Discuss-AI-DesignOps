#!/usr/bin/env bash
# Get the design-system checkout onto an up-to-date main, SAFELY.
# Refuses, changing nothing, if the checkout has uncommitted changes or the current branch has commits not on origin.
# Clones the repo first if it is missing.
set -euo pipefail
source "$(dirname "$0")/lib.sh"
DS="$(ds_repo)"
if [ ! -d "$DS/.git" ]; then
  echo "Cloning $DS_GH into: $DS"
  gh repo clone "$DS_GH" "$DS"
  (cd "$DS" && pnpm install --frozen-lockfile)
fi
cd "$DS"
git fetch -q origin
branch="$(git rev-parse --abbrev-ref HEAD)"
dirty() { git status --porcelain -- . ':(exclude).vercel'; }   # .vercel/ is Vercel's local link, not work
if [ -n "$(dirty)" ]; then
  echo "STOP: $DS has uncommitted changes on '$branch'. Commit or stash them, then retry. Nothing was changed."
  dirty | head -10; exit 1
fi
if [ "$branch" != "main" ]; then
  unpushed="$(git log --oneline HEAD --not --remotes=origin | wc -l | tr -d ' ')"
  if [ "$unpushed" != "0" ]; then
    echo "STOP: branch '$branch' has $unpushed commit(s) not pushed to origin. Push or finish them first. Nothing was changed."; exit 1
  fi
  echo "switching from '$branch' (clean, fully on origin) to main"
  git checkout -q main
fi
before="$(git rev-parse HEAD)"
git pull -q --ff-only origin main
echo "main: $(git log --oneline -1)   (was $(git rev-parse --short "$before"))"
if ! git diff --quiet "$before" HEAD -- pnpm-lock.yaml; then echo "lockfile changed; installing"; pnpm install --frozen-lockfile; fi
echo "READY: $DS on main"
