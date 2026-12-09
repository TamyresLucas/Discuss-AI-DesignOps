---
name: ds-adopt
description: After a design-system release is published, update the app in this repo to it — wait until the version is actually downloadable, install it, fix breaking changes, drop workarounds and local stand-ins the release replaces, verify against the released package, commit, and push or deploy if the user asked. Use when the user asks to adopt or update to a published release ("it's published, go ahead", "adopt 0.3.3"), or as the last step of a design-system change made in the same request. If the user only reports a status ("the PR is merged"), run the read-only checks and ask before installing or pushing.
argument-hint: "[version] [--no-deploy] [--no-design]"
---

# Adopt a published design-system release

Arguments: $ARGUMENTS (a version, default npm `latest`; `--no-deploy` stops after committing/pushing; `--no-design` skips republishing the Claude Design system).

**Scripts and settings.** The scripts are in this plugin's `scripts/` folder: `S="<this skill's base directory>/../../scripts"`, run from the app's root (quote paths; they may contain spaces). They read the app's `.claude/ds-workflow.json` over the defaults (`node "$S/config.mjs" --all` prints them): `package` (default `@discuss-ds/ui`), `repo` (`TamyresLucas/Discuss-UI-Storybook`), `appSrc`, `devServer` (a `.claude/launch.json` name), `deploy` (the app's deploy skill or command, empty = none), `changelog` (the app's changelog file, empty = none), `autoMergeLowRisk` (false unless the app's owner opted in). If the file is missing, show the defaults, ask the user for the values that differ, write it and suggest committing it.

**Project rules win:** if the settings file names a `notes` file (the project's own notes for this workflow), read it and the repo's CLAUDE.md first; where they say more, follow them.

An explicit request to adopt authorizes updating the dependency and committing. Pushing and deploying follow the app's own rules (its CLAUDE.md); if it has none, ask before pushing or deploying.

1. **Status first:** `"$S/ds-status.sh"`.
   - An open "Version Packages" PR: merge it only under `ds-change`'s merging rule (`autoMergeLowRisk` and low risk, its CI passed; "action required" means the user must **Approve and run** first: link the run and wait). Otherwise stop and tell the user to merge it.
   - Target version not greater than installed → say so and stop.
2. **Wait for the tarball, not just the metadata:** `"$S/ds-wait-release.sh" <version>`. Installing early fails with a 404; on timeout, it's registry lag: retry later.
3. **Install:** `"$S/ds-install-release.sh" <version>` (handles pnpm's minimum release age and clears the Vite cache). Install by exact version: `pnpm up --latest` can say "up to date" from cached metadata.
4. **Read what changed:** `node_modules/<package>/CHANGELOG.md` for the versions between. Look for renames, removals and behaviour changes. Type-check with the app's build (`tsc -b` or its build script; `tsc --noEmit` on a solution tsconfig checks nothing) and fix breakage.
5. **Drop what the release replaces.** Find the markers `ds-change` leaves (`grep -rnE "until the design system'?s? \`?[A-Za-z]+\`? is released" <appSrc>`) and keep only those whose component (and PR, if named) is in the installed version's changelog:
   - **Local stand-in:** switch every import to the package, delete the local file, compare behaviour.
   - **Workaround:** remove what the marker says, and the marker.
   - Also class overrides that only compensated for the old component, unmarked.
   Tell the user what was replaced and any difference left (a difference the user chose belongs in the design system: `/ds-change`). Markers for components not in this release stay.
   If the app keeps `.claude/ds-triage-decisions.json`, set each replaced file's entry to `"outcome": "adopted"` with `"version"` and `"date"` (keep the entry so the path isn't re-triaged if the name comes back).
6. **Restart the dev server** (`preview_list` → `preview_stop` → `rm -rf node_modules/.vite` → `preview_start` with the `devServer` name), reset browser-stored app data if any. If the old behaviour still shows, the server is stale: stop it, clear the cache, check for a leftover process on the port, start again. Never report a result from a stale server.
7. **Verify against the released package,** measured in the browser (as in `ds-try-local` step 4): what the release was for, in every relevant state.
8. The app's tests and build must pass.
9. If `changelog` is set, add the entry its format asks for (e.g. "Adopted <package> <old> to <new>: <what it brings, in users' terms>"). Commit (`Update <package> to <v> (<what it brings>)` + the attribution trailer).
10. Unless `--no-deploy`: if `deploy` is set and the app's rules allow it, push and follow it, then load the live app to check it renders. Otherwise say it is committed and not deployed.
11. **Republish the Claude Design system.** If the settings have `claudeDesign` and not `--no-design`: run the `ds-publish-claude-design` skill for the installed version (its own rules apply: it stops with nothing published if the build or a core component fails, and posts to Slack only on the user's yes). It doesn't depend on the deploy: run it even with `--no-deploy`. A failure there doesn't undo the adoption: report it. No `claudeDesign`: skip.
12. Report: installed version, what was verified (with numbers), the commit, what is live and what isn't, and the Claude Design republish (version published, overrides, components left at their last version, removals, announcement) or why it was skipped.
