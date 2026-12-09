---
name: dev-handoff-doc
description: Write or update the engineer handoff for a feature built from a working prototype (POC) — one Claude doc per product, a parent tab per big feature (a PRD capability) and a sub-tab per sub-feature, with scope linked to the PMs' Confluence PRD, the flow, prototype links per state, design-system components with story links, behaviour and copy, accessibility, acceptance criteria, open questions and design QA, frozen at a prototype version and a design-system version. Use when the user asks to hand off a feature to engineers, prepare or update a handoff, mark a feature ready for dev, set up a handoff doc for a product, or run design QA on a handed-off feature. Not for rebuilding a prototype in Figma (that is the design-handoff skill). Never edits the PRD or scope; never builds product code.
argument-hint: "<feature or sub-feature> [--qa] | setup"
---

# Engineer handoff from a prototype

Request: $ARGUMENTS

The handoff is a **Claude doc** (docs connector): an **Overview** tab with the fixed parts, then a **parent tab per big feature** and **one sub-tab per sub-feature** under it. It links the sources of truth and never restates them; scope stays in the PMs' PRD.

**Why this shape** (specialists, listed in the Overview's Sources): handoff is continuous, not a drop (Friedman, Smashing 2023); the working prototype is the living spec, so link its states instead of describing screens; specify the states a mockup hides, accessibility and real-world variance (Figma, 2025); map design to code through stories (Storybook, 2022); one consistent spec format so intent isn't a treasure hunt (Curtis, 2023); product parts outside the design system are recipes or one-offs, each documented to its kind (Frost, 2021), and marked so engineers can estimate them (Morningstar).

## 0. Project settings (once per product)
Read `.claude/dev-handoff.json` in the prototype's repo (the working directory). It holds:
```json
{
  "doc": "https://claude.ai/artifact/<id>",
  "prd": ["<Confluence page URL>", "..."],
  "confluenceSite": "<site>.atlassian.net",
  "prototype": { "live": "<URL>", "repo": "<URL>", "version": "git describe --tags --abbrev=0" },
  "designSystem": { "package": "<npm name>", "storybook": "<URL>", "storyUrl": "<URL pattern with {id}>" },
  "appOnlyComponents": "<the design system's triage decisions file (component → stays-local recipe/snowflake, or promoted), or a folder or notes file; optional>",
  "promptsIndex": "<URL of the AI prompts index, optional>",
  "prompts": { "url": "<URL pattern of one saved prompt with {id} or {slug}, optional>", "list": "<command that prints each prompt's slug, id, model and effort, optional>" },
  "decisionsLog": "<path, optional>",
  "architectureDocs": "<folder, optional>",
  "notes": "<path to the project's own handoff notes, optional>"
}
```
Missing file, or `setup` was asked: ask the user for each value (skip the optional ones they don't have), write the file, and say it should be committed so teammates share it. No doc yet: create it with the docs connector — title "<Product>: Design handoff", an Overview tab from [references/overview-template.md](references/overview-template.md) with the product's sources filled in. Never invent a value. **Project rules win:** read the `notes` file and the repo's CLAUDE.md first; where they say more, follow them.

## When to run it (token efficiency)
- **Parent tab:** once, when the big feature's shape is stable (its flow and which sub-features it has).
- **Sub-tab:** once that sub-feature is validated, not for every change while the design still moves.
- **Updates:** only when an engineer is about to pick a sub-feature up, or something they rely on changes (copy, a state, a component, a PM answer). Change only what moved.
- **`--qa`:** once per build the engineers deliver, plus one end-to-end pass on the parent when the last sub-feature is in.
- Never save everything for one batch at the end of the project. Asked to hand off something still changing: say so and suggest waiting until it is validated.

## 1. Gather (read only; the PRD is the PMs')
- **PRD:** read the `prd` pages with the Atlassian connector (`getConfluenceContent`, cloudId = `confluenceSite`, page id from the URL). Find the capability the feature belongs to (that names the parent tab) and the requirement groups it serves. Link and cite them; **never copy scope**, never edit the PRD. PRD criteria are often broad and don't name the feature: then mark it **design-led within the PRD's scope**, treat the tab's acceptance criteria as design's, and make "does the PM agree these criteria?" the PM's open question. Where the prototype contradicts a requirement, list it as a PM open question. Can't read Confluence: link the pages anyway and say so.
- **Versions:** the prototype version (`prototype.version` command) and the installed `designSystem.package` version. The sub-tab is frozen at these.
- **Behaviour:** the feature's code, `architectureDocs` and `decisionsLog` entries if set.
- **Components:** which design-system components the feature's files import and which app-only parts it uses. **Every component row links to where it lives:** a design-system component to its story (`storyUrl`, with an id read from the design system's story files, never guessed); an app-only part to its file in `prototype.repo` at the tab's frozen version (a blob link at the deploy tag, the file checked to exist there; a part without its own file links to the file that holds it). Never neither. App-only parts have no story, so the tab is their only spec:
  - **Kind**, after Frost's components, recipes and snowflakes; a decision in `appOnlyComponents` wins: **Recipe** (a product-specific combination of design-system parts: name the parts with their story links, then behaviour, copy and states; no visual spec), **One-off** (built for one place with its own look or behaviour: full spec, states, sizes, keyboard, what is announced), **Design-system candidate** (only while the design system's triage hasn't decided; a short spec now, a story link once it ships). A part the triage promoted is a design-system component: story link only.
  - **States**, read from its code (props, conditionals, aria): what changes in each (default, hover, focus, disabled, loading, empty, error and its own). Point to the tab's Scenarios instead when they already list them all. A state the design or accessibility needs but the code lacks is an open question, not part of the spec.
- **AI:** the prompts it calls, found in the feature's code (each call names its prompt). For each, read its flow in `promptsIndex` (when it opens, what it is sent, what it returns, its rules, the checks on its reply, what happens when no model answers, what the user controls) and its saved model and effort (`prompts.list`, else the index). Note any prompt whose flow the index flags for review or marks out of sync. Many prompts: a subagent can read the flows and return them per prompt.

## 2. Find or create the parent tab
The parent is named after the PRD capability. If it doesn't exist, create it (a tab placed with a project patch: `subtabOf` none, `order` after the existing parents) with: status and versions (PRD link and version, the PM, a change log), a sub-features table (status, prototype version, design-system version per sub-feature), scope, the end-to-end flow (draw it once the sub-features are settled; until then say so), shared parts (components, prompts, copy rules), accessibility rules for every sub-feature (the PRD's, if it has them), acceptance criteria for every sub-feature, whole-feature open questions, design QA (the end-to-end pass). Each new sub-tab adds its row to the sub-features table.

## 3. Scenarios (the states engineers must see)
For each state (happy path, empty, loading, error, long text, another language, narrow screen, touch, plus the feature's own branches) give a way to open it in the prototype at the frozen version: a URL if it supports one, else short steps. Open each in the browser and confirm it shows what the tab says. A state you can't reach is an open question, never a guess. Many states needing steps → suggest scenario URLs in the prototype (a separate change, only with the user's OK).

## 4. Write the sub-tab
Under its parent, the sections from the Overview, in order, one section per call while the user watches: status and versions · scope · flow (a drawn diagram, docs `topic.diagram`) · scenarios (table) · components (tables: design-system with story links; app-only with a link to its file, its kind, a port/rebuild note and its states, as in Gather) · behaviour and copy (copy table) · **AI behaviour: from input to output**, only when the sub-feature calls a model: one `### AI-n. <requirement>` per AI behaviour, each a Step | Detail table with the rows Researcher does (the user's action or words) · App sends · Prompt (its slug linked with `prompts.url`, its flow tab in `promptsIndex`, model and effort) · AI returns · Rules on the output (the limits and never-do rules to test against) · Checks · If no model answers · Researcher sees and controls; a behaviour already traced on another tab points there instead of repeating it; end with a note for each prompt the index flags or marks out of sync · accessibility (role and name, keyboard, what is announced; gaps against the parent's rules) · acceptance criteria (`- [ ]`) · open questions (table, each with PM or design) · design QA (`- [ ]`). A section that only repeats the parent says "See the parent tab". Facts only from the sources; a missing fact is an open question. **Ready for dev** only when the design is stable and every PRD difference is settled or listed; otherwise **In progress**.
The doc is shared: read a tab with `sinceRev` before editing it, and never write over someone else's edit. Updating: change only what moved, bump the versions, add a dated change-log line.

## 5. Design QA (`--qa`)
Check the engineers' build (URL from the user) against the sub-tab: each scenario, each component against its story, each acceptance criterion, the accessibility notes, and for AI behaviour the rules on the output and the no-model fallback. Tick what passes, comment on the tab for each gap, record the sign-off only when all pass. Never mark QA passed on something you could not open.

## 6. Report
Link the tab and its parent, the status, the versions it is frozen at, and the open questions by owner. Change nothing in the repo except `.claude/dev-handoff.json` (setup) or a fix the user asked for.
