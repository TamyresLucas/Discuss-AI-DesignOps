---
name: keep-docs-lean
description: Add, move or trim a repo's Claude documentation without letting CLAUDE.md grow past its limit (default 10,000 characters; 35,000 per file in docs/). Use whenever a change needs a new rule, decision or architecture note recorded, when CLAUDE.md or a docs file is near or over its limit, when asked to split or reorganize CLAUDE.md, or to set up the size check in a repo.
---

# Keep CLAUDE.md small

CLAUDE.md is loaded into every session, so every character costs tokens in every conversation; topic files are read only when the work needs them. Limits come from `.claude/docs-lean.json` (`claudeMax`, `docMax`, `docsDir`), default 10,000 / 35,000 / `docs`. The check is this plugin's `scripts/check-doc-size.sh`: `S="<this skill's base directory>/../../scripts"`, run `"$S/check-doc-size.sh"` from the repo root.

## Setting it up in a repo (once, when asked or when there is no structure yet)
- CLAUDE.md keeps: what the project is, its commands, a table of areas with **one line each pointing to a topic file** ("read the file for the area you are about to change"), and the rules that apply to every task. Everything else moves to topic files under `docsDir` (e.g. `docs/architecture/<area>.md`, `docs/workflows.md`, `docs/decisions.md` for why a decision was made).
- Write `.claude/docs-lean.json` only if the limits differ from the defaults.
- Optionally (ask first) copy the check into the repo, e.g. `.claude/scripts/check-doc-size.sh`, and run it from a git pre-commit hook so teammates without the plugin are checked too.

## Every documentation change
1. **Where does it go?** A rule or detail about one area goes in that area's topic file. **Why** a decision was made, and when and by whom, goes in the decisions file. A new area gets a new topic file and one row in CLAUDE.md's table. Never put detail in CLAUDE.md: at most a one-line pointer.
2. **Keep the dating and attribution** the way the entries already have them (e.g. "user, 2026-10-30").
3. **Moves are verbatim.** Never shorten, merge or drop a rule to make room; move the whole paragraph. Trimming wording is a separate request, done only when asked.
4. **A file over its limit is split by topic** (not by size), with a pointer line at the top of each part and the table row updated.
5. Follow any further rules the repo's CLAUDE.md sets for doc changes (a changelog entry, an index to update, a doc to flag).
6. Run `"$S/check-doc-size.sh"` (or the repo's copy); it must print `Doc sizes OK` before committing.
