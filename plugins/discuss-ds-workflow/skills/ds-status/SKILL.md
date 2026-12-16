---
name: ds-status
description: Report where design-system work stands for the app in this repo — open design-system PRs, whether a release PR is waiting, published vs installed design-system versions, a local tarball left installed, the app's unpushed commits, branches that should be deleted — and say the single next action. Use when the user asks "what do I need to do in the design system?", "has it been released?", "is X in the app yet?" or similar. Read-only.
---

# Design-system status

Read-only. Change nothing.

**Scripts and settings.** The scripts are in this plugin's `scripts/` folder: `S="<this skill's base directory>/../../scripts"`, run from the app's root (quote paths; they may contain spaces). They read the app's `.claude/ds-workflow.json` over the defaults (`node "$S/config.mjs" --all` prints them): `package` (default `@discuss-ds/ui`), `repo` (`TamyresLucas/Discuss-UI-Storybook`), `packageDir` (`packages/ui`), `checkout` (local path, default `~/<repo name>`; a per-machine path goes in the git-ignored `.claude/ds-repo.local`), `tracker`, `componentsDir`, `appSrc`, `productWords`, `devServer` (a `.claude/launch.json` name), `deploy` (the app's deploy skill or command, empty = none), `changelog` (the app's changelog file, empty = none), `autoMergeLowRisk`, `autoFollowThrough` (both false unless the app's owner opted in), `branchMaxAgeDays` (3), `notes`. If the file is missing, use the defaults here and mention that `/ds-adopt` or `/ds-change` will ask for the values.

**Project rules win:** if the settings file names a `notes` file (the project's own notes for this workflow), read it and the repo's CLAUDE.md first; where they say more, follow them.

1. Run `"$S/ds-status.sh"`.
2. Tell the user the **single next action**:
   - **Open feature/fix PR** → report it; merging follows the rule in `ds-change` (only with `autoMergeLowRisk` and a low-risk change; otherwise the user merges).
   - **Open "Version Packages" PR** → merging it publishes to npm. If its CI run shows "action required", the next action is the user's: **Approve and run** on that run (link it: `gh run list -R <repo> --branch changeset-release/main`).
   - **Local stand-ins and workarounds** (`grep -rnE "until the design system'?s? \`?[A-Za-z]+\`? is released" <appSrc>`) whose component is now in the latest release → replaced or removed at `/ds-adopt`. A marker whose PR is closed unmerged, or older than a few releases, is a loose end: report it.
   - **Everything merged but latest > installed** → suggest `/ds-adopt <version>`.
   - **`WARNING: ... file:`** → a local tarball is installed; run `"$S/ds-local-restore.sh"` before any commit.
   - **Installed matches latest, app has unpushed or undeployed work** → point to the app's own deploy (`deploy` setting), if any.
3. **Branches** (read-only; the rules are in `<this skill's base directory>/../../references/branches.md`): after `git fetch --prune` in the design-system checkout, report in one line each, only when there are any:
   - branches merged into `main`, or whose PR merged, that still exist locally or on the remote → offer to delete them;
   - pushed branches with no open PR, with author and last commit date → ask whether to open a PR or delete;
   - open PRs with no new commit for `branchMaxAgeDays` (setting, default 3) → the author's next step: finish, split or close.
   Never count the `releaseBranch` or `main`. If the repo doesn't delete branches on merge (`gh api repos/<repo> -q .delete_branch_on_merge`), say so.
4. Be exact about what is live: merged ≠ published ≠ installed in the app ≠ deployed. npm lists a version ~5 minutes before its tarball downloads.
