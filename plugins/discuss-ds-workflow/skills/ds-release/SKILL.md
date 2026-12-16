---
name: ds-release
description: Merge the design system's ready PRs and publish a release — check each PR's checks and labels, merge them one at a time (re-running CI on PRs that share files), wait for the deploy and the Release run, check and merge the "Version Packages" PR once its own checks pass, and confirm the new version on npm. Use when the user says "deploy", "merge and release", "ship it", "publish", "release the design system" or "merge the open PRs", in the design-system repo or in an app that uses it. Only on the user's word; never merges a PR the user didn't name or approve.
argument-hint: "[PR numbers to merge, or nothing for the ones already agreed]"
---

# Merge and release the design system

Request: $ARGUMENTS

**Scripts and settings.** `S="<this skill's base directory>/../../scripts"`. Settings come from `.claude/ds-workflow.json` over the defaults (`node "$S/config.mjs" --all`): `repo` (default `TamyresLucas/Discuss-UI-Storybook`), `releaseBranch` (`changeset-release/main`, the branch the release bot's PR comes from), `releaseWorkflow` (`Release`, the workflow on `main` that opens that PR and publishes), `mergeWorkflow` (`Merge when ready`, a workflow that merges approved feature PRs by itself; it may not exist). Run from the design-system repo itself (no settings file needed when `gh repo view --json nameWithOwner` is `repo`) or from an app; use `gh … -R <repo>` throughout.

**Project rules win:** if the settings name a `notes` file, read it and the design-system repo's CLAUDE.md (its release rules, CODEOWNERS, required checks) first; where they say more, follow them.

**Permission.** Merging and publishing are the user's call: do this only on their word, for the PRs they named or agreed to. A PR that arrives or changes while you work (a new request, a fix) is not covered: ask before adding it, and say if leaving it out would ship a known problem.

## 1. Check each PR
For each PR (`gh pr view <n> --json isDraft,mergeable,mergeStateStatus,labels,files` and `gh pr checks <n>`):
- **Checks:** every required check passed (the repo's CLAUDE.md or contributing page lists them). A pending check: wait (`gh pr checks <n> --watch`, in the background if long). A failed one: read its log (`gh run view <id> --log-failed`) and stop on that PR: report the cause, fix it only if the user asks.
- **Preview deploys:** a failed preview is not ignorable by habit. Read its description: "Git author … must have access to the project" means the commits were made with an email the host doesn't accept: tell the user (the fix is `git config user.email`), don't call it flaky.
- **Labels and reviews:** the labels the repo's checks require are set; files under CODEOWNERS need the owner's review, and the user's go-ahead counts only if they are that owner.
- **Draft:** `gh pr ready <n>` once it passes.

## 2. Merge one at a time
**If the repo has the `mergeWorkflow`** (`gh workflow view "<mergeWorkflow>" -R <repo>`): don't merge feature PRs by hand; it merges them one at a time, updating each from `main` first. Start a run if none is going (`gh workflow run "<mergeWorkflow>" -R <repo>`), then wait until each agreed PR is `MERGED` (each merge starts the next run). If one stays open, read the latest run's summary (`gh run view <id> -R <repo>`): its table says why (failed check, conflict, waiting for a review or for `risk-approved`). Report that; add `risk-approved` only on the maintainer's word in chat for that PR. Then go on to step 3. The rest of this step is for repos without it.

Merge independent PRs first. Before each later one, if it shares files with a PR merged since its checks last ran (`files` overlap), `gh pr update-branch <n>` and wait for its checks again. Merge with the repo's method (`gh pr merge <n> --squash --delete-branch` unless its rules say otherwise) and confirm `state` is `MERGED`. Never switch away from, or delete, a local branch with uncommitted work. After each merge, delete that PR's local branch too (the branch rules in `<this skill's base directory>/../../references/branches.md`).

## 3. Wait for main
After the last merge: the `releaseWorkflow` run on `main` for the last merge commit has **finished** (`gh run list -R <repo> --workflow <releaseWorkflow> --branch main --limit 1`, `gh run watch <id> --exit-status`), and any deploy and post-deploy checks on `main` passed. Report a failure instead of releasing.

## 4. The "Version Packages" PR
Find it: `gh pr list -R <repo> --head <releaseBranch>`. Merge it only when all hold:
- It was updated by the run from step 3 (its head is newer than the last merge), not seconds ago by a run still going.
- Its diff consumes exactly the changesets meant to ship, and the bumps are what they claim (`gh pr diff`: `"version"` lines, CHANGELOG entries). A `major`, or a changeset nobody reviewed, needs the user's word.
- Its own checks ran and passed. If they wait for approval ("action required": the bot pushed with a token that starts no workflows), link the runs and ask the user to approve and run them; merge without them only if the user says so, and tell them the lasting fix (a release token in the release workflow).

Then merge it.

## 5. Confirm the release
Watch the `releaseWorkflow` run for the release merge (`gh run watch --exit-status`), then poll each bumped package until npm serves it: `npm view <package> dist-tags --prefer-online` (the registry can lag a few minutes; don't report a version before you have seen it as `latest`).

## 6. Report
What merged (PR links), the published versions, the deploy, and anything held back and why. In an app, the next step is `/ds-adopt`.
