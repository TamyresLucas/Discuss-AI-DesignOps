---
name: ds-try-local
description: Temporarily install the design-system working tree (an unreleased change) into the app in this repo to see and measure it, then restore the published version. Use when the user wants to preview a design-system branch in their app before it is merged or released (ds-change also uses these steps).
---

# Try an unreleased design-system change in the app

Installs the design-system checkout's current working tree into the app as a local tarball. Reversible: always restore before committing the app.

**Scripts and settings.** The scripts are in this plugin's `scripts/` folder: `S="<this skill's base directory>/../../scripts"`, run from the app's root (quote paths; they may contain spaces). They read the app's `.claude/ds-workflow.json` over the defaults (`node "$S/config.mjs" --all` prints them): `package` (default `@discuss-ds/ui`), `repo` (`TamyresLucas/Discuss-UI-Storybook`), `packageDir` (`packages/ui`), `checkout` (local path, default `~/<repo name>`; a per-machine path goes in the git-ignored `.claude/ds-repo.local`), `devServer` (a `.claude/launch.json` name). If the file is missing, show the defaults, ask the user for the values that differ, write it and suggest committing it.

**Project rules win:** if the settings file names a `notes` file (the project's own notes for this workflow), read it and the repo's CLAUDE.md first; where they say more, follow them.

The branch to try must be checked out in the design-system checkout (`"$S/ds-repo.sh"` prints its path).

1. `"$S/ds-local-install.sh"`
   - Refuses if `package.json` or the lockfile has uncommitted changes (restore would discard them).
   - Packs to a **unique path each run**; package managers reuse a stale cached tarball when the path repeats.
2. **Restart the dev server** (`preview_list` → `preview_stop` → `preview_start` with the `devServer` name). A stale Vite pre-bundle gives a blank page or "does not provide an export named …"; the script clears `node_modules/.vite`.
3. Reset app data if the app keeps any in the browser (e.g. `localStorage.clear(); location.reload()`).
4. Verify by **measuring**, not eyeballing: `getComputedStyle`, `getBoundingClientRect`, `matches(':hover')` through the browser tools.
   - For hover, `find` a `ref`, then `computer` `hover` with it. A hover reading counts only if `el.matches(':hover')` is true in the same read; otherwise re-find and hover again. Wait ~500 ms for transitions.
   - Pointer drags (e.g. dnd-kit) are flaky in the in-app browser pane (it pauses animation frames while idle); test them in a foreground browser with paced `pointerdown`/`pointermove`/`pointerup`, or use keyboard drags.
   - Check every state (rest, hover, focus, selected) and that nothing shifts.
5. **Always finish with** `"$S/ds-local-restore.sh"`, restart the dev server, and confirm `git status` shows no `package.json`/lockfile change.

Don't `git stash` around install/restore (popping brings the `file:` dependency back). Never commit or deploy the app while a `file:` dependency is installed (`ds-status.sh` warns about it).
