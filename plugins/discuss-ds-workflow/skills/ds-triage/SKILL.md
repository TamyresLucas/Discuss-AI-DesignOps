---
name: ds-triage
description: Sort the app's components against the design system's contribution criteria — which likely belong in the design system (a new core component, a new pattern, or a change to an existing one), which stay in the app (recipe or snowflake), and which need a closer look — then review the unclear ones, report with reasons, and record the user's decisions so they aren't raised again. Use when the user asks which components should go in the design system, to triage or scan components for the design system, or from a scheduled triage run. Never builds or opens PRs; promoted items go through ds-change.
argument-hint: "[--report-only]"
---

# Triage components for the design system

Request: $ARGUMENTS

**Scripts and settings.** The scripts are in this plugin's `scripts/` folder: `S="<this skill's base directory>/../../scripts"`, run from the app's root (quote paths; they may contain spaces). They read the app's `.claude/ds-workflow.json` over the defaults (`node "$S/config.mjs" --all` prints them): `package` (default `@discuss-ds/ui`), `repo` (`TamyresLucas/Discuss-UI-Storybook`), `packageDir` (`packages/ui`), `tracker` (the design system's status tracker, default `.context/COMPONENT_STATUS.md`: its Planned rows are gaps the system already plans to fill), `checkout` (local path, default `~/<repo name>`; a per-machine path goes in the git-ignored `.claude/ds-repo.local`), `componentsDir` (default `src/components`), `appSrc` (`src`), `productWords` (words in component names that tie them to this product, e.g. `["Study","Survey","Invoice"]`), `changelog`. If the file is missing, show the defaults, ask the user for the values that differ (always for `productWords`), write it and suggest committing it.

**Project rules win:** if the settings file names a `notes` file (the project's own notes for this workflow), read it and the repo's CLAUDE.md first; where they say more, follow them.

The rules come from the design system's contribution criteria, `.context/CONTRIBUTION_CRITERIA.md` in the design-system checkout (missing locally: `gh api repos/<repo>/contents/.context/CONTRIBUTION_CRITERIA.md --jq .content | base64 -d`). Read it first: the three levels (design-system component, recipe, snowflake), the checklist and the outcomes. Also read the design system's Storybook rules (linked from its `CLAUDE.md`) for its tiers: *core* components (generic, would make sense in any product) and, if it has one, a *patterns* layer (named for the product's domain but reused across its screens).

## 1. Scan (mechanical, no AI)
`"$S/ds-repo-prepare.sh"` (read-only use: if it refuses, use the checkout as it is and say so), then `node "$S/ds-triage-scan.mjs" --ds "$("$S/ds-repo.sh")"` (`--json` for full data). It sorts components into **Likely design system**, **Copies of or wrappers around design-system components**, **Unclear**, **App-only**, **Already decided** (from `.claude/ds-triage-decisions.json`), and lists components whose design-system parts get visual classes through `className`. Each line shows its signals (`+` toward the design system, `-` toward the app).

## 2. Review (AI, only where it helps)
- **Likely design system and Unclear:** read each, find the closest design-system component (the installed package's exports and the stories) and any Planned tracker row it fills, and decide one of: **New core component** (passes the three proposal points: free of product content, shared need, unique — and is generic); **New pattern** (passes them too, but is named for the product's domain and reused across its screens; only if the design system has a patterns layer, otherwise treat it as a recipe); **Change to X** (a variant or optional prop on an existing one); **Already in the design system** (adopt it with `/ds-adopt` and delete the local copy, only once the copy matches it); **Stays local: recipe** (design-system parts plus product logic) or **snowflake** (one use, nothing planned). Signals are hints: a generic-looking component with product copy or meaning stays local. A domain composition used in one place is a recipe, not a pattern.
- **Copies and wrappers:** compare each with the design-system component it copies or wraps (props, variants, classes, behaviour, markup). Differences that are fixes or a shared need → **Change to X** (one `/ds-change`, then `/ds-adopt` replaces the copy); differences that are product-specific → keep a small local wrapper over the package component (**Stays local: recipe**), not a copy; no meaningful difference → **Already in the design system**. A wrapper that only pins props or classes is a candidate variant or default on X. Never recommend deleting a copy whose differences haven't been carried over or decided.
- **App-only:** skim the names; open any that look generic despite the score.
- **Restyles:** open each flagged `className`. Only a visual override repeated in two or more places, or one that contradicts the component's design for the same role, is a candidate **change to X**. Layout around a component is the app's business.

## 3. Report
One table: component, verdict (with tier for a new component: core or pattern), one-line reason (which criterion, and the Planned tracker row it fills, if any), next step (`/ds-change …`, `/ds-adopt`, or none), promoted candidates first. Say how many were scanned, reviewed by hand, and not opened. Then ask which to act on; never start `/ds-change` without the go-ahead, and several promoted items go to **one** `/ds-change` batch.

## 4. Record decisions
Only for verdicts the user agrees with, add to `.claude/ds-triage-decisions.json`, keyed by the path the scan prints:
`{ "src/components/X.tsx": { "outcome": "stays-local", "level": "recipe", "reason": "…", "date": "YYYY-MM-DD" } }`
(a promoted new component also records `"tier": "core"` or `"pattern"`)
Outcomes: `promoted`, `stays-local` (with `level` recipe or snowflake), `rejected` (use an existing component instead). Decided files are skipped later; remove an entry to re-triage a file that changed a lot. Commit the file (with a `changelog` entry if the app keeps one). It is not app code, so it never needs a deploy on its own.

## Report-only mode
With `--report-only`, or from a scheduled task: steps 1 to 3 only, ask and record nothing, end with the table.
