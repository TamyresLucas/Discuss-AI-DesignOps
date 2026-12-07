---
name: ds-a11y-review
description: Review design-system components for accessibility against the system's own guidelines (default WCAG 2.2 AA) — an automated axe pass over every story in each theme plus a keyboard walk, then the checks automation can't do (the component's WAI-ARIA keyboard pattern, focus visibility and return, accessible names and state changes in the accessibility tree, target size, reflow, motion, errors not by colour alone), a screen-reader script for a person to run, and a verdict on whether each component meets the system's accessibility bar for stable. Use when the user asks for an accessibility or a11y review, audit or check of a design-system component, section or the whole library, before promoting a component to stable, or after a ds-change touched interactive behaviour.
argument-hint: "<component(s)> | <section> | --changed | --all  [--report-only]"
---

# Accessibility review of design-system components

Request: $ARGUMENTS

Read-only until the user picks fixes.

**Scripts and settings.** The scripts are in this plugin's `scripts/` folder: `S="<this skill's base directory>/../../scripts"` (quote paths; they may contain spaces). Run from the design-system repo, or from an app that uses it (the checkout is then `"$("$S/ds-repo.sh")"`). Settings come from `.claude/ds-workflow.json` in the current directory over the defaults: `packageDir` (`packages/ui`), `storybookApp` (`apps/storybook`), `tracker`. **The system's guidelines win:** read its accessibility guidelines (linked from its `CLAUDE.md`): the conformance target, the ARIA pattern it requires per component shape, its focus-ring tokens, and what it demands before *stable*. Where they say nothing, use WCAG 2.2 AA and the WAI-ARIA Authoring Practices.

## 1. Scope
Named components or a section: their Storybook pages. `--changed`: components whose files differ from `main` on the current branch. `--all`: every story (about two minutes per 250 stories). Read each component's file: the primitive it wraps sets the pattern to expect.

## 2. Automated pass (mechanical)
Start Storybook if it isn't running (the repo's command, e.g. `pnpm storybook`, through the session's dev-server preview tool when it has one). Then:
`node "$S/ds-a11y-scan.mjs" --ds <checkout> --stories <ids or titles, comma-separated> --keyboard` (`--all`: leave out `--stories`; `--json` for full data; `--themes` defaults to `light,dark`; `--best-practice` adds axe's non-WCAG rules). It needs the Storybook app's Playwright browser; installing it downloads it: ask first.
It reports axe violations by rule (impact, stories, themes, example element) and, per story, the Tab stops, stops whose look doesn't change on focus, focus traps and positive `tabindex`.

## 3. Triage the automated findings
For each, open the story and the component and decide where the fix lives:
- **Component:** wrong or missing role, name or state; nested interactive controls; a focusable element under `aria-hidden`; a scroll region keyboard users can't reach.
- **Story:** the story builds an invalid composition (tabs without their panels, so `aria-controls` points nowhere; a field without its label). Fix the story; note if consumers could make the same mistake (then a docs or API fix too).
- **Token:** contrast that fails in a theme is a colour pair in the tokens, not a one-off class: fix the pair, in every theme, and re-scan the components that use it.
- **False positive:** say why (e.g. a disabled control is exempt from contrast).

## 4. Manual checks (what automation can't see)
Per component, in the running Storybook (the browser tool's canvas, or Playwright):
- **Keyboard pattern:** the keys its WAI-ARIA pattern requires work (arrows inside composites, Home/End, typeahead in menus, Enter/Space, Escape closes layered UI), Tab leaves composites, nothing traps focus.
- **Focus:** moves into dialogs and popovers on open and back to the trigger on close; the focus style is visible against both themes (contrast of at least 3:1 against what's beside it, not a faint border tint) and uses the system's focus tokens.
- **Names, roles, states:** read the accessibility tree (the browser tool's page reader, or Playwright's ARIA snapshot): every control has a sensible name; expanded, selected, checked, pressed, invalid and busy states change when they should; live regions (toasts, async status) are `status` or `alert` as fits.
- **Pointer and layout:** targets at least 24×24 CSS px or spaced to match; content reflows at 320px width and 200% zoom without loss; nothing relies on hover only.
- **Meaning:** errors and status are not colour alone; icon-only controls are labelled; decorative icons are hidden.
- **Motion:** animation respects reduced motion; nothing flashes.

## 5. Screen-reader script (a person runs it)
Claude can't hear a screen reader. For each component, write a short script for the team's baseline reader (from the guidelines; VoiceOver on macOS if they name none): the story to open, the keys to press, and what should be announced at each step (name, role, state, changes). The accessibility tree in step 4 is evidence for what to expect, not a substitute for the run.

## 6. Report
Counts first (components, stories, runs, clean stories), then one table: component, finding, WCAG criterion, severity (blocks AA / degrades / nice to have), where the fix lives (component, story, token, docs). Then, per component, a **verdict**: *blocks stable* (and what) or *meets the accessibility bar for stable* (add "once the screen-reader script passes" only when the system's guidelines require that run before stable). Also report repo-level gaps: e.g. the Storybook a11y addon set to warn instead of fail (`test: 'todo'`), a11y not run in CI. Ask which fixes to make; change nothing without the go-ahead.

## 7. Fix and promote (only on the go-ahead)
Component and token fixes are design-system changes: follow `ds-change` from step 2, re-run the scan on the touched stories, and add a `play` test for each keyboard behaviour you fixed. Story-only fixes skip its proposal check. Don't move a component to *stable* here: that follows the system's own sign-off (e.g. `ds-stable-review`). If the guidelines require the screen-reader run before stable, say whether it has passed and who ran it.

## Report-only mode
With `--report-only`, or from a scheduled task: steps 1 to 6 without starting downloads or asking anything; end with the table.
