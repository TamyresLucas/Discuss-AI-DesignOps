---
name: ds-change
description: Make a design-system change the app in this repo needs — check it against the design system's contribution criteria, implement it in the design-system repo (component, test, story, changeset), verify it in the app with a local build, open the PR, restore the app, and hand back the merge and release steps. Use when the user asks for a change to how a design-system component looks or behaves (e.g. "on hover the border should be 1px"), a new design-system component, variant or prop, rather than app-level code.
argument-hint: <what should change in the design system>
---

# Change the design system for this app

Request: $ARGUMENTS

**Scripts and settings.** The scripts are in this plugin's `scripts/` folder: `S="<this skill's base directory>/../../scripts"`, run from the app's root (quote paths; they may contain spaces). They read the app's `.claude/ds-workflow.json` over the defaults (`node "$S/config.mjs" --all` prints them): `package` (default `@discuss-ds/ui`), `repo` (`TamyresLucas/Discuss-UI-Storybook`), `packageDir` (`packages/ui`), `checkout` (local path, default `~/<repo name>`; a per-machine path goes in the git-ignored `.claude/ds-repo.local`), `devServer` (a `.claude/launch.json` name), `autoMergeLowRisk`, `autoFollowThrough` (both false unless the app's owner opted in), `notes`. If the file is missing, show the defaults, ask the user for the values that differ, write it and suggest committing it.

**Project rules win:** if the settings file names a `notes` file (the project's own notes for this workflow), read it and the repo's CLAUDE.md first; where they say more, follow them.

A request for a design-system change (or `/ds-change`) authorizes pushing a branch and opening a PR in the design-system repo. Merging, publishing and deploying are separate (see the end).

**Follow-through** (only when `autoFollowThrough` is true): when the user asks for a look or behaviour change to an app component that also exists in the design system (a design-system component, or a local stand-in for one), make the app fix and run this skill in the same turn for the design-system component, without asking, unless it would make the component product-specific or isn't low risk. Otherwise, offer it.

## 0. Batch, don't release per tweak
Each release costs several minutes of waiting (PR, release PR, npm's ~5 min lag) plus an adopt. Several design-system changes, or an open branch for this app, go on **one branch, one PR, one changeset**, verified in **one** local install. App-only changes go in the same turn. Release a single tweak on its own only if the user needs it live now.

## 1. Decide where it belongs
How a design-system component looks or behaves belongs in the design system, not as class overrides in the app. A consumer-only tweak (spacing around a component) stays in the app; say so.

**Proposal check (before any code).** Read the contribution criteria: `"$("$S/ds-repo.sh")/.context/CONTRIBUTION_CRITERIA.md"` (missing locally: `gh api repos/<repo>/contents/.context/CONTRIBUTION_CRITERIA.md --jq .content | base64 -d`). For a **new component, variant or prop**, give one line each:
1. **Free of product content:** makes sense with other text and data; no app types, state, copy or AI calls. Otherwise it's a *recipe* and stays in the app.
2. **Shared need:** two or more uses in this app, another product, or a gap the system already plans (a `status:todo` placeholder story). One use with nothing planned is a *snowflake*.
3. **Unique:** the closest existing component; if one is close, propose a variant or optional prop instead.
All pass → go on. One fails → **stop**: say which, the level it points to and what you'd do instead; build only if the user says so. A fix to an existing component skips 2 and 3 but must not make it product-specific. Stories-only and docs-only changes skip the check. Figma is optional: if a design exists cite it, otherwise the Storybook story is the design to review.

## 2. Prepare the design-system repo
`"$S/ds-repo-prepare.sh"`: finds or clones the checkout and moves it to an up-to-date `main`. It **refuses without changing anything** if the checkout has uncommitted changes or unpushed commits: tell the user what's in the way; never stash, reset or discard their work. Then branch `fix/<slug>` (tweak) or `feat/<slug>` (new API). Read the repo's `CLAUDE.md`; the rules that bite: token utilities only (no hex colours or arbitrary values; add a missing token first), every change ships with its **test**, **story** and a **changeset** (`.changeset/<slug>.md`, `"<package>": patch|minor`, written for consumers), hooks at the top of a component, layout stable between states.

## 3. Implement and check (in `packageDir`)
`pnpm exec vitest run` · `pnpm exec oxlint src` · `pnpm run build`. Update tests that pinned old behaviour. Name any failure that was there before your change as pre-existing.

## 4. Verify in the app
Follow `ds-try-local` (install the working tree → restart the dev server → measure each state → **restore**). Report measured values. If the app still renders a local stand-in, make the same change in the stand-in and measure the design-system component on the PR's Storybook preview instead; say the app shows the stand-in until `/ds-adopt`.

## 5. Commit, push, PR
Commit with the session's attribution trailer. `git push -u origin <branch>`, `gh pr create --base main` with **What**, **Behaviour changes for consumers**, **Checked** (test count, measurements), the changeset type, and the session's PR attribution line.

## 6. Restore and hand back
`"$S/ds-local-restore.sh"`, restart the dev server, confirm no `package.json`/lockfile change. Then tell the user: 1. merge PR #N; 2. **Approve and run** the CI of the "Version Packages" PR the release workflow opens, then merge it (this publishes to npm); 3. run `/ds-adopt`. The app is **unchanged** until then.

## Merging and releasing
Only when `autoMergeLowRisk` is true may you merge without asking, and only if **all** hold; otherwise hand back the steps above:
- The changeset is **patch**, or a **minor** that is purely additive and backward compatible and was requested (nothing removed, renamed or changed for existing callers). Breaking changes, removals, renames, token changes and `major` always need the user.
- It is the PR this workflow opened and verified, touching only the package source, its tests/stories and the changeset.
- `mergeable` is true and no check fails.
- The "Version Packages" PR only bumps by a patch or additive minor and lists only changesets you reviewed (read its diff).
Merge with `gh pr merge <n> --merge`, say why it qualified. The release PR's CI waits for the user's **Approve and run** (a bot-opened PR): link the run and wait for their word.
