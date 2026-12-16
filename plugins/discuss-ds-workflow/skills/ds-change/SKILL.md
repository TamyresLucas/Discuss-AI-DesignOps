---
name: ds-change
description: Make a design-system change the app in this repo needs — check it against the design system's contribution criteria and tier (core component or product pattern), build it to the system's standards in the design-system repo (primitive, tokens, test, one Storybook page with variants, interaction tests, usage and accessibility docs, changeset, deprecation for breaking changes), run the repo's full checks, verify it in the app with a local build, open the PR, restore the app, and hand back the merge and release steps. Use when the user asks for a change to how a design-system component looks or behaves (e.g. "on hover the border should be 1px"), a new design-system component, variant or prop, rather than app-level code.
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
2. **Shared need:** two or more uses in this app, another product, or a gap the system already plans (a component listed as planned in its status tracker). One use with nothing planned is a *snowflake*.
3. **Unique:** the closest existing component; if one is close, propose a variant or optional prop instead.
4. **Tier:** *core* if it would make sense in any product (a button, a table, a select); *pattern* if it is named for the product's domain but reused across its screens (a checkout summary, a chat bubble) and the design system keeps a patterns layer. Put it in the matching group of the system's Storybook rules. A domain composition used in one place is a recipe and stays in the app.
1–3 pass and 4 names a tier → go on. One fails → **stop**: say which, the level it points to and what you'd do instead; build only if the user says so. A fix to an existing component skips 2 and 3 but must not make it product-specific. A **local copy or wrapper** of a design-system component (from `ds-triage`, or found now) is a change to that component: list its differences and carry over only those that pass point 1. Stories-only and docs-only changes skip the check. Figma is optional: if a design exists cite it, otherwise the Storybook story is the design to review.

## 2. Prepare the design-system repo
`"$S/ds-repo-prepare.sh"`: finds or clones the checkout and moves it to an up-to-date `main`. It **refuses without changing anything** if the checkout has uncommitted changes or unpushed commits: tell the user what's in the way; never stash, reset or discard their work. **Check for overlap:** `gh pr list -R <repo> --state open --json number,title,author,isDraft,files`; if another open PR (drafts included) touches the same component's files, stop and tell the user who has it, so they agree who goes first (if the repo has an overlap check, its comment on that PR says the same). Then branch `fix/<slug>` (tweak) or `feat/<slug>` (new API), following the branch rules in `<this skill's base directory>/../../references/branches.md`: one short-lived branch per change, pushed only with a PR, deleted once merged. Read the repo's `CLAUDE.md` and the docs it links (contribution criteria, component contracts, accessibility, Storybook rules, status tracker) before writing code: they win over this list where they say more.

## 3. Build to the system's standards
**Bringing an app component across** (a new component that started in the app): port it, don't paste it. Remove product copy, app types, data fetching and app state (data and callbacks come in as props); rename props and variants for any product (`studyId` → `id`, `isSurveyMode` → a named variant); replace app classes and app-level colours with the system's tokens; rebuild hand-made behaviour on the primitive library; move its tests and rewrite them against the generic API; give stories neutral data. Keep the app's version working until the release (step 4b).
- **Behaviour:** anything with focus management, a portal or keyboard navigation (dialog, popover, menu, tooltip, combobox, tabs, accordion…) wraps the system's primitive library; never hand-rolled `onKeyDown` and `aria-*`. Follow the matching WAI-ARIA pattern.
- **Visuals:** token utilities only — no hex colours, pixel values or arbitrary values; add a missing token first. Hooks at the top of a component, layout stable between states.
- **API:** variants and sizes as named options, optional props over new components, ref and `className` passthrough, controlled and uncontrolled where state exists, no business logic (data and callbacks in, UI out).
- **Test:** a unit test for each behaviour; update tests that pinned old behaviour.
- **Storybook — one page per component**, titled with the exported name (no aliases or Figma frame names; put "Also called …" in the description) in its tier's group. Parts go in `subcomponents` and get stories on the parent's page, not pages of their own. A `Default` story for Controls, one `Variants`/`States` grid instead of a story per prop value, and a `play` interaction test for every interactive behaviour (open/close, toggle, select, validate, keyboard).
- **Docs on the page:** write them to `ds-docs` step 3 (lead, use it for / not for, variants, accessibility, content, related, also called; prop comments; story notes). For a change to an existing component, update every part the change touches — description, prop comments, story notes, the variants grid — and say what changed in the changeset, not on the page.
- **Status:** the story's status tag and the tracker row move together; a new component starts at the stage the rules give (a new component is *review*, never *stable*: *stable* comes from the system's own sign-off, e.g. `ds-stable-review`). If it fills a planned gap, move that tracker row (Planned → its new stage) instead of adding a row.
- **Changeset** (`.changeset/<slug>.md`, written for consumers): `patch` for a fix, `minor` for an additive change. A breaking change follows **Breaking changes** below.

## 3b. Check
Run, from the design-system repo's root, everything its CI runs (read `.github/workflows/`: typically lint, unit tests, a story-coverage script, changeset status, build) **plus its Storybook interaction tests** if it has them and CI doesn't run them (e.g. `pnpm exec vitest run` in the Storybook app; install the test browser on first use, asking first). Then, with Storybook running, scan the changed pages: `node "$S/ds-a11y-scan.mjs" --ds <checkout> --stories <their titles> --keyboard` (no new violations, every stop has a focus style; triage findings as in `ds-a11y-review` step 3) and `node "$S/ds-audit-scan.mjs" --ds <checkout>` (no new findings on the pages you touched). Name any failure that was there before your change as pre-existing; don't leave one you can fix in a file you touched.

## 4. Verify in the app
Follow `ds-try-local` (install the working tree → restart the dev server → measure each state → **restore**). Report measured values. If the app still renders a local stand-in, make the same change in the stand-in and measure the design-system component on the PR's Storybook preview instead; say the app shows the stand-in until `/ds-adopt`.

## 4b. Mark what the app keeps until the release
Anything in the app that the release will replace gets a marker comment in this exact form, so `ds-status` and `ds-adopt` find it later (they search for "until the design system's X is released"):
```
// Local stand-in until the design system's X is released (<PR URL>): switch imports to the package, then delete this file.
// Workaround until the design system's X is released (<PR URL>): <what to remove>.
```
The first goes at the top of a local component kept in use until then; the second next to an override or workaround in app code. `X` is the design-system component's exported name.
Add the PR URL after step 5. If the app keeps triage decisions (`.claude/ds-triage-decisions.json`), set the promoted entry's `"pr"` to the PR URL. These are app changes: commit them with the app's work.

## 5. Commit, push, PR
Commit with the session's attribution trailer. `git push -u origin <branch>`, `gh pr create --base main` (the repo's PR template, if any, is the checklist to fill) with **What**, **Tier** (core or pattern, one line why), **Behaviour changes for consumers** (and the migration for a breaking change), **Checked** (test counts incl. interaction tests, accessibility panel, measurements), the changeset type, and the session's PR attribution line. **Sign-off label:** if the repo has `.claude/ds-stable-review.json`, a PR that changes component source or tokens gets one of its `labels` (`gh pr edit <n> --add-label …`), chosen by the `notes` file's "what needs sign-off" (typically: a new component, a changed look or behaviour of an existing state, a changed token value, a removed or renamed variant or prop → `needed`; an added variant or prop, refactor, fix restoring the documented look, new token → `notNeeded`); say which and why in the PR.

## 6. Restore and hand back
If you prepared the design-system checkout for this change, leave it on `main` when you're done (`git switch main`), so the branch is free to delete after the merge. Abandoning the change instead: close its PR with the reason and delete its branch (`gh pr close <n> --delete-branch`, then `git branch -D <branch>` locally), as the branch rules say.

`"$S/ds-local-restore.sh"`, restart the dev server, confirm no `package.json`/lockfile change, and that the step 4b markers carry the PR URL. Then tell the user: 1. if the design-system repo has the `mergeWorkflow` (`gh workflow view "<mergeWorkflow>" -R <repo>` succeeds), PR #N **merges itself** once its checks pass and it's approved under that repo's rules (a high-risk PR waits for the maintainer's `risk-approved`; a teammate's for a review), so there is nothing to click; otherwise merge PR #N; 2. once the release workflow's run on `main` has **finished** updating the "Version Packages" PR, check its diff, let its CI run (**Approve and run** if it waits for approval) and merge it when that passes (this publishes to npm); `/ds-release` does 1 and 2; 3. run `/ds-adopt`. The app is **unchanged** until then.

## Breaking changes
Renaming or removing a component, prop, variant or token, or changing a default, breaks consumers. Prefer two steps: (1) keep the old API working, mark it `@deprecated` in its doc comment with what to use instead, tag its story deprecated, and say so in a `minor` changeset with the migration; (2) remove it later in its own `major` change. A one-step break needs the user's go-ahead and a migration note in the changeset. Never fold a break into an unrelated fix.

## Merging and releasing
When the repo has the `mergeWorkflow`, never merge a feature PR yourself: the workflow merges approved, green, up-to-date PRs one at a time, and merging around it skips its checks. Your part is to keep the PR mergeable (fix failures, resolve conflicts on its branch) and, for a high-risk PR, to add `risk-approved` (`gh pr edit <n> -R <repo> --add-label risk-approved`) only when the maintainer says so in chat about that PR — never on your own judgement or a teammate's word. The rest of this section applies only to repos without it.

Only when `autoMergeLowRisk` is true may you merge without asking, and only if **all** hold; otherwise hand back the steps above:
- The changeset is **patch**, or a **minor** that is purely additive and backward compatible and was requested (nothing removed, renamed or changed for existing callers). Breaking changes, removals, renames, token changes and `major` always need the user.
- It is the PR this workflow opened and verified, touching only the package source, its tests/stories and the changeset.
- `mergeable` is true and no check fails.
- The "Version Packages" PR only bumps by a patch or additive minor and lists only changesets you reviewed (read its diff).
Merge with `gh pr merge <n> --merge`, say why it qualified. For the release PR, follow `ds-release` steps 3–5: wait until the release run on `main` has finished updating it; if its CI waits for the user's **Approve and run** (a bot-opened PR), link the run and wait for their word.
