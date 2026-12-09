# Overview tab template

Create the Overview tab from this, filling the `<…>` parts from `.claude/dev-handoff.json`. Keep the wording plain; link, don't restate.

## What this doc is for
This doc is the design handoff for engineers building the production version of <product>: what to build, where each behaviour and component is specified, and what in the prototype to reuse. It links the sources of truth and never restates them. Scope stays in the PMs' Confluence PRD.
- **Readers:** the engineers on the feature, its PM, design QA.
- **One parent tab per big feature, one sub-tab per sub-feature.** A parent matches a PRD capability and holds what its sub-features share; a sub-tab holds only what is specific to it. Each sub-tab is frozen at a prototype version and a design-system version, so what engineers build from doesn't move under them.
- **Owner:** design. Questions go as comments on the tab they're about; answers update the tab, and the reason goes in the decisions log.

## Sources of truth
Table — Question · Source · Owner. When they disagree, the upper row wins.
- What is in scope, and why · the PRD (linked on each parent tab) · PM
- What a component looks like and does · the design system's stories (`<storybook>`), shipped as `<package>` · Design system
- How the product behaves (flows, AI, copy, edge cases) · the prototype (`<live>`, `<repo>`) · Design
- What the AI is told (if any) · `<promptsIndex>` · Design
- Why a decision was made · `<decisionsLog>` · Design

## Using the prototype: port, rebuild or ignore
Table — Area · Verdict · Why. Typical rows: design-system components → port (install the package); pure logic with tests → port with its tests; prompts → port (call the same prompts); state and storage → rebuild; API/AI wiring → rebuild on the production stack; app-only components → rebuild from design-system parts (layout and recipes are the spec, not the code); seed data and prototype toggles → ignore. Adjust to the repo.

## Versions
Each sub-tab names the prototype version and the design-system version it was handed off at; build from those. Table of the newest available today. A change after handoff gets a new version on the tab and a dated change-log line.

## Feature tabs
**Parent tab** (a big feature, named after its PRD capability): status and versions (PRD link, PM, change log), sub-features table, scope, end-to-end flow, shared parts, accessibility rules for every sub-feature, acceptance criteria for every sub-feature, whole-feature open questions, design QA (end-to-end pass).

**Sub-tab** (a sub-feature): these sections in this order (6a only when the sub-feature calls a model); a section that only repeats the parent says "See the parent tab":
1. Status and versions: in progress or ready for dev, prototype version, design-system version, a change log.
2. Scope: two or three sentences and the PRD section it serves. The PRD wins; open differences are listed.
3. Flow: a diagram of the steps, branches and states.
4. Scenarios: a prototype link per state, including the ones a mockup hides: empty, loading, error, long text, another language, narrow screen, touch.
5. Components: every row links to where the component lives, a design-system component to its story and an app-only part to its file in the prototype repo at the tab's version. App-only parts have no story, so the tab is their only spec: each gets its kind (Recipe: design-system parts combined for the product, named with their stories; One-off: built for one place, fully specified; Design-system candidate: not yet decided by the design system's triage), a rebuild note and its states (what changes in each).
6. Behaviour and copy: interactions, motion, AI prompts, and the copy strings.
6a. AI behaviour: from input to output: one table per AI requirement, from what the user does to what they see: what the app sends, the prompt (linked where it is saved and to its flow, with its model), what the AI returns, the rules on the output, the checks, and what happens if no model answers.
7. Accessibility: role and name, focus order, keyboard, what a screen reader announces.
8. Acceptance criteria: a checklist the build is tested against.
9. Open questions: each with who answers it, PM or design.
10. Design QA: checks against the stories and scenarios, and the sign-off.

## How handoff works
Handoff is continuous, not a single drop.
1. Early look: while the feature is a prototype, an engineer reviews feasibility and the data it needs.
2. Ready for dev: only when the design is stable and PRD differences are settled or listed.
3. Walkthrough: design and engineering go through the tab and the prototype together; gaps become open questions.
4. During the build: questions as comments on the tab; answers update the tab and its change log.
5. Design QA: before the ticket closes, the build is checked against the scenarios, stories and acceptance criteria, then signed off on the tab.

**When a tab is written:** a parent once the big feature's shape is stable; a sub-tab once that sub-feature is validated; updates only when something engineers rely on changes; QA once per build. Not for every change while design moves, nor in one batch at the end.

## Sources
- [The Best Handoff Is No Handoff](https://www.smashingmagazine.com/2023/03/best-handoff-is-no-handoff/), Vitaly Friedman, Smashing Magazine, March 2023.
- [The designer's handbook for developer handoff](https://www.figma.com/blog/the-designers-handbook-for-developer-handoff/), Jake Albaugh and Chad Bergman, Figma, April 2025.
- [How Storybook helps designers and developers stay in sync](https://storybook.js.org/blog/how-storybook-helps-designers-developers-stay-in-sync/), Varun Vachhar, Storybook, March 2022.
- [Component Specifications](https://nathanacurtis.substack.com/p/component-specifications-1492ca4c94c), Nathan Curtis, February 2023.
- [Design system components, recipes, and snowflakes](https://bradfrost.com/blog/post/design-system-components-recipes-and-snowflakes/), Brad Frost, February 2021: the kinds of product parts and how much each needs.
- [Design handoff to development](https://designsystem.morningstar.com/legacy/v/2.34.0/about/design-handoff-to-development.html), Morningstar design system: custom parts marked so developers can estimate the work.
