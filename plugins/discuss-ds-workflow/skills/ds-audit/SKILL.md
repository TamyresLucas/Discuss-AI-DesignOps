---
name: ds-audit
description: Audit the design system's Storybook and docs against common design-system practice — empty or placeholder stories, one story per prop value, alias titles, one component split over several pages, status tags that disagree with the tracker or the lifecycle, interactive components without interaction tests, thin component docs, sections without an overview — plus the repo's own checks (story coverage, Storybook interaction tests, token drift), then report findings with a fix for each. Use when the user asks to audit, health-check, review or clean up the design system's Storybook or docs, asks whether it follows best practices, or from a scheduled audit run. Report-only: fixes go through a normal design-system PR on the user's go-ahead.
argument-hint: "[--report-only]"
---

# Audit the design system's Storybook and docs

Request: $ARGUMENTS

Read-only until the user picks fixes.

**Scripts and settings.** The scripts are in this plugin's `scripts/` folder: `S="<this skill's base directory>/../../scripts"` (quote paths; they may contain spaces). Run from the design-system repo itself, or from an app that uses it (the checkout is then `"$("$S/ds-repo.sh")"`). Settings come from `.claude/ds-workflow.json` in the current directory over the defaults: `packageDir` (default `packages/ui`), `tracker` (the status tracker, `.context/COMPONENT_STATUS.md`), `storybookConfig` (`apps/storybook/.storybook`). The design system's own rules win: read its `CLAUDE.md` and the Storybook rules and contribution criteria it links before judging a finding.

## 1. Scan (mechanical, no AI)
`node "$S/ds-audit-scan.mjs" --ds <checkout>` (`--json` for full data; `--ds` can be left out inside the design-system repo). It reports, per check, each file and why:
- **Empty / placeholder stories** — a page with nothing built; planned work belongs in the tracker, not the sidebar.
- **One story per arg value** — 3+ args-only stories: one `Variants`/`States` grid instead (Controls covers the rest).
- **Alias in title / title is not the component name** — title by the exported name; aliases and Figma frame names go in the description.
- **One component on several pages / page documents a local example** — one page per component you import; parts are `subcomponents` with stories on the parent's page.
- **Status tag outside the lifecycle / disagrees with the tracker** — the tag and the tracker row must match.
- **Interactive, no interaction test** — a `play` function for each interactive behaviour.
- **Thin or missing description** — purpose, when to use (and not), keyboard and screen-reader behaviour.
- **Section without an Overview / group not in storySort** — sidebar structure.

## 2. Run the repo's own checks
From the checkout's root, run what exists (read `package.json` scripts and `.github/workflows/`): the story-coverage script, the token or Figma drift check, and the **Storybook interaction tests** (e.g. `pnpm exec vitest run` in the Storybook app; installing its test browser downloads it: ask first). A first run can fail on cold-start imports: re-run before counting failures, and run a failing file alone to tell a real failure from load. Note whether CI runs each check; a check CI skips is a finding.

## 3. Review (AI, only where it helps)
The scan's checks are hints. Open each finding and decide: **fix** (say how, one line), or **fine as is** (say why — e.g. a standalone component that a bigger one also uses deserves its own page; three args-only stories that are really distinct scenarios). Then look at what no script can see, on a sample of pages: is the top level grouped as introduction / foundations / core components / product patterns (or the system's own documented tiers)? Are tokens documented as foundations? Do docs say when *not* to use a component?

## 4. Report
Counts first (story files, stories, docs pages, findings kept), then one table: check, file, finding, fix. Group fixes that would land together (e.g. "merge the 4 Button pages"). End with the checks from step 2 and whether CI runs them. Ask which fixes to make; never edit without the go-ahead.

## 5. Fix (only on the go-ahead)
Fixes are a design-system change: follow `ds-change` from its step 2 (branch, build to the standards, full checks, changeset, PR). Stories- and docs-only fixes skip its proposal check. Story IDs change with titles: say so in the PR (visual-test baselines and saved links reset).

## Report-only mode
With `--report-only`, or from a scheduled task: steps 1 to 4, ask nothing, change nothing, end with the table.
