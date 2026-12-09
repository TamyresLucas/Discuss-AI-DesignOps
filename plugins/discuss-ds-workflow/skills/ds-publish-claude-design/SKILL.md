---
name: ds-publish-claude-design
description: Republish the design system's Claude Design system (a Design System artifact, synced from code) from a released version — build it at the release commit, stop if the build or a core component fails, replace the artifact's files in batches with the index last, add a dated "What's new" to the cover and README, and draft the announcement (posted to Slack only on the user's yes). Use when the user asks to publish, republish, refresh or sync the Claude Design system, or the design system in Claude Design, for a release, and as the last step of ds-adopt when the app's settings have `claudeDesign`.
argument-hint: "[version] [--dry-run]"
---

# Republish the Claude Design system

Arguments: $ARGUMENTS (a released version, default: the one installed in the app; `--dry-run` builds and plans, publishes and posts nothing).

**Scripts and settings.** `S="<this skill's base directory>/../../scripts"`, run from the app's root (quote paths; they may contain spaces). Settings: the app's `.claude/ds-workflow.json` (`node "$S/config.mjs" --all`), key `claudeDesign`:
`{"slug": "<the Design System artifact's slug>", "namespace": "<the bundle's global>", "slackChannel": "<channel id>" | null}`. Missing: say this app doesn't publish a Claude Design system and stop (from `ds-adopt`: skip silently). No `slug` yet: the artifact doesn't exist; create it only if the user asks (`create_from_type` on the Design System type, title = the system's name), then write the slug to the settings and suggest committing it.

**Project rules win:** if the settings name a `notes` file, read it and the repo's CLAUDE.md first; where they say more, follow them.

**Authorization.** A request to publish (or `ds-adopt` with `claudeDesign` set) authorizes replacing the artifact's files with the release's build, for the artifact in `slug` only. It never changes who can see the artifact. **Slack: never post without the user's yes in chat** to the exact text shown, every time; a scheduled or chained run with no one to answer leaves the text in the report.

## 1. Build at the release
`"$S/ds-claude-design-build.sh" <version>`. It finds the release commit (a tag, else the commit on main where the package's version became `<version>`), builds in a detached worktree (the design-system checkout's own branch and work are untouched; a missing checkout is cloned with `ds-repo-prepare.sh`) and prints `WORKTREE`, `COMMIT`, `REPORT`, `RENDER_CHECK`, `FILES`. `B="<WORKTREE>/dist-claude-design"`.
- **The release has no `build:claude-design` script** (it predates the Claude Design build): stop, nothing published; publish from the next release. To test a branch that has the script, `--ref <branch>` builds it instead (always with `--dry-run`, unless the user asks to publish from that branch: then say it is not a release).
- It exits 1 → **stop, nothing published**: say why (its STOP line, the render check's failures it printed, the build's error). The build runs the render check itself and fails on any failed preview (exit 2 of the check = a core component).
- Read `$B/report.json` (`version`, `commit`, counts of `previews`, `components`, `files`, `warnings`, `tokensSkipped`) and `$B/render-check.json` (`total`, `failed`, `coreFailed`, `results[{name, ok, errors}]`). Where the build reports overrides in use or components kept at their last published version (`overrides`, `kept`), take them from there; if it reports neither, say "none reported by the build".
- **Core gate:** any name in `coreFailed` (Button, Input, Card, Dialog) with no override → **stop, nothing published**: name the component and its error. Other failed previews: list them.
- `report.version` ≠ the version asked → stop.

## 2. Instructions and live state
- `describe_type` on the Design System type (`list_types` query "Design System") and follow its instructions for what goes where (the index's shape and marker, `lastChange`, `editing: "code"`, `namespace`, `libraries`, the 255-paths-a-call limit). They are the type's rules for the content only.
- `list_files` on `slug`. Save its result to the scratchpad as `live.json`. Read the live `project/README.md` and `project/components/Cover/preview.html` (`read_file`): keep their earlier "What's new" sections.
- The live index (`read_file` `project/design-system.json`): note `lastChange`. It is ours when `via` names the package with a version (`<package>@<version>`, e.g. "Claude Code · <package>@0.51.0 (b02c302)") or this skill; any other `via` (a person on the page, another pipeline) means someone else changed it: say so before overwriting. `editing` must stay `"code"`, `namespace` = the setting's.

## 3. What's new
`node "$S/ds-claude-design-prep.mjs" whats-new "<WORKTREE>/<packageDir>/CHANGELOG.md" <version> [<last published version>]` (the last published version: from the live index's `lastChange.note` or README; none = this version only). It gives the release's changeset notes without PR links, hashes or thanks. Rewrite them **in plain words for product managers**: what they can now do or what looks different, one line each, component names as they appear in the system, no PR links, no code unless a prop name is the point.
- **README** (`$B/project/README.md`): right under the title, `## What's new — <version> (<YYYY-MM-DD>)`, the lines, then: "To update a design, ask Claude on it to update the Discuss design system." Earlier "What's new" sections from the live README follow, newest first, at most 5 in all.
- **Cover** (`$B/project/components/Cover/preview.html`): a "What's new in <version>" block, dated, with the same lines (latest release only) and the same update sentence, styled with the system's own tokens and the cover's existing classes (the type's `cover.md`).
- Edit these in `$B` before planning; nothing else in the build is hand-edited.

## 4. Publish (replace)
- Set the index's `lastChange` in `$B/project/design-system.json`: `{"by": "<the user's name, else Claude>", "at": "<now ISO>", "via": "Claude Code · <package>@<version> (<commit short>)", "note": "ds-publish-claude-design: <What's new in one line>"}`. Keep the live index's marker (`createdOnFiles` or `convertedFrom`, as it is) and `title`, the build's other keys.
- `node "$S/ds-claude-design-prep.mjs" plan "$B" <scratchpad>/live.json` → `batches` (≤255 paths each, the index alone at the end of the last) and `remove` (the artifact's own `project/` files this release no longer has).
- **Replace = these batches plus `remove`.** `publish_files` with `mode: "replace"` removes every own file a call doesn't name, so it is safe only when everything fits in one call (one batch): then use it. With several batches, send each with `mode: "patch"` and put `remove` on the first; the result is the same as a replace. One call at a time, each `base_version` from the last result; files as `{as: "<path>", path: "$B/<path>"}`. Never send the type's own files (`index.html`, `SKILL.md`, `artifact-type/…`).
- Right before the last batch, `read_file` the live index again: if it changed since step 2 (someone saved), redo the `lastChange` edit on the build's index keeping any asset records (`assetGroups`) the live one has that the build's doesn't, once; a second conflict: stop and say so.
- A batch fails midway: say which batches went out (the artifact is half-updated), don't send the index, and stop. Rerunning the skill finishes it.
- `--dry-run`: print the plan (batch sizes, removals) and the What's new text; send nothing.
- After: `list_files` again: every built path present, none of `remove` left. Then `"$S/ds-claude-design-build.sh" --cleanup <version>`.

## 5. Announce
Draft (version, 2–3 lines from What's new, the artifact's link, and "To update a design, ask Claude on it to update the Discuss design system."):
> *Discuss design system <version> is in Claude Design* · <2–3 lines> · <link> · To update a design, ask Claude on it to update the Discuss design system.
- `slackChannel` set: show the exact text and the channel, ask "Post this in <channel>?", and `slack_send_message` only on a yes. Edits requested: show again, ask again.
- Not set (or no one to ask): put the text in the report, ready to paste.

## 6. Report
Version and commit published; overrides in use (component and why); components left at their last version (and their errors); files removed; batches sent; the artifact's link; whether the announcement was posted (and where) or the text to paste; anything that needs a person (a core failure, a conflict, a half-finished publish).
