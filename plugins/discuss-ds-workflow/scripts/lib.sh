# Shared helpers, sourced by the other scripts. Run them from inside the app's git repo.
APP="$(git rev-parse --show-toplevel)"
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$APP"
cfg() { node "$HERE/config.mjs" "$1"; }
PKG="$(cfg package)"; DS_GH="$(cfg repo)"; PKG_DIR="$(cfg packageDir)"
# Package manager from the app's lockfile.
if [ -f pnpm-lock.yaml ]; then PM=pnpm; LOCK=pnpm-lock.yaml
elif [ -f yarn.lock ]; then PM=yarn; LOCK=yarn.lock
else PM=npm; LOCK=package-lock.json; fi
pm_add() { case "$PM" in pnpm) pnpm add "$@";; yarn) yarn add "$@";; *) npm install "$@";; esac; }
pm_install() { case "$PM" in pnpm) pnpm install;; yarn) yarn install;; *) npm install;; esac; }
# The design-system checkout: $DS_REPO, then .claude/ds-repo.local (git-ignored, per machine), then the "checkout" setting, then ~/<repo name>.
ds_repo() {
  if [ -n "${DS_REPO:-}" ]; then printf '%s\n' "$DS_REPO"; return; fi
  if [ -s "$APP/.claude/ds-repo.local" ]; then head -n1 "$APP/.claude/ds-repo.local"; return; fi
  local c; c="$(cfg checkout)"; if [ -n "$c" ]; then printf '%s\n' "${c/#\~/$HOME}"; return; fi
  printf '%s\n' "$HOME/${DS_GH##*/}"
}
clear_vite() { rm -rf node_modules/.vite; }
