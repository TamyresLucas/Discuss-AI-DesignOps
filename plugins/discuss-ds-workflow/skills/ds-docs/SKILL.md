---
name: ds-docs
description: Write or refresh a design-system component's documentation in the design-system repo — the Storybook page's description (purpose, when to use and when not, variants, keyboard and screen-reader behaviour, related components, aliases), prop doc comments, story notes, and section Overview pages — from the component's code and the system's rules, checked against the running Storybook, then ship it as a docs-only PR. Use when the user asks to document a component, improve or fill in its docs, write usage guidance, fix thin docs that /ds-audit flagged, or document a component a ds-change just built.
argument-hint: "<component name(s)> | --thin | <section name>"
---

# Document design-system components

Request: $ARGUMENTS

**Scripts and settings.** The scripts are in this plugin's `scripts/` folder: `S="<this skill's base directory>/../../scripts"` (quote paths; they may contain spaces). Run from the design-system repo, or from an app that uses it (the checkout is then `"$("$S/ds-repo.sh")"`). Settings come from `.claude/ds-workflow.json` in the current directory over the defaults (`packageDir`, `tracker`, `storybookConfig`, `repo`, `checkout`). **The system's own rules win:** read its `CLAUDE.md` and the Storybook rules, accessibility guidelines and component contracts it links; where they set a docs format, use theirs over the one below.

## 1. Pick what to document
- Named components: find each one's component file and its Storybook page (the story whose meta `component` is it).
- `--thin`: `node "$S/ds-audit-scan.mjs" --ds <checkout> --check thin-docs`, then add pages whose description, however long, is missing a *Use it for*, *Not for* or *Accessibility* part (read them).
- A section name: its `Overview` page plus every page in the section.
More than ~8 pages: list them and ask which first; docs land best in small PRs.

## 2. Gather facts (no guessing)
For each component read, and cite nothing you didn't read:
- **The component file:** props and their types, variants and sizes, defaults, the primitive it wraps (that sets the keyboard pattern), what it renders (`<button>`, `<div>`, a list…), `aria-*` it sets and what it leaves to the caller (an icon-only button's `aria-label`).
- **Its stories and tests:** what the variants are for, the states shown, what the `play` functions prove.
- **Where it's used** in the system (other components and patterns that import it) and its nearest neighbours: that is *Related* and *Not for*.
- **The system's design notes** (its design-language doc, decisions log, contribution criteria) for intent; the tracker row for stage.
- **Figma**, only if the page already cites a frame and a Figma connection works: frame names become *Also called*.
Keyboard and screen-reader behaviour comes from the primitive's documented pattern **and** a check in the running Storybook (step 4); never from memory alone. Behaviour you can't confirm is left out and named in the PR.

## 3. Write
**The page description** (meta `parameters.docs.description.component`, Markdown), in this order, short sentences, each part only when it has something to say:
1. **Lead:** one sentence: what it is and the job it does.
2. **Use it for:** the cases, concretely. **Not for:** the cases people mistake it for, each pointing to the right component.
3. **Variants:** what each variant or size *means* (when to pick it), not what it looks like — the grid shows that.
4. **Accessibility:** keyboard (which keys do what), what a screen reader announces, and what the caller must supply (labels, `aria-label`, a heading level).
5. **Content:** label and copy rules if any (sentence case, length, verbs).
6. **Related:** components used with it or instead of it.
7. **Also called:** aliases and Figma frame names. Then keep any provenance line the page already has (`Source: … Figma: …`) last.
Product names, real customer data and app copy stay out; examples use neutral text.

**Prop comments:** a doc comment on every public prop that says what it *does* and when to set it (not the prop name restated); defaults and units where they matter. These feed the props table.

**Story notes:** a one-line doc comment on each non-obvious story (`Variants`, `States`, a scenario) saying what it shows and why it matters.

**Section Overview page:** one paragraph: what belongs in the section, what doesn't (and where it goes), and how to choose between its components.

## 4. Check it in Storybook
Start the Storybook dev server (the repo's command, e.g. `pnpm storybook`, through the session's dev-server preview tool when it has one) and open each page's docs view: the description renders (no broken Markdown, links resolve), the props table shows the new comments, and every keyboard claim holds when you try it (Tab, Enter/Space, arrows, Escape) in the canvas. Correct the text to what the component does; if the component is wrong (a missing label, a key that should work), don't paper over it in docs: note it as a component fix for `ds-change`.

## 5. Ship (docs-only PR)
Follow `ds-change` from step 2 (prepare the repo, branch `docs/<slug>`) skipping its proposal check: the repo's full checks (step 3b), a `patch` changeset ("Docs: …") when the repo requires one for every package change, a PR whose body lists the pages documented, any behaviour you could not confirm, and component fixes you found. Docs-only changes don't change the tracker stage. Hand back the merge; no app verification or adopt is needed.

## Report
Per component: what was added (parts of the description, props commented, stories noted), what was left out and why, component issues found. Then the PR link.
