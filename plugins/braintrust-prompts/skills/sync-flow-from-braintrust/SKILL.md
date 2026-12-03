---
name: sync-flow-from-braintrust
description: Bring a Claude doc that documents an app's AI prompts up to date with the prompts as saved in Braintrust — compare each saved prompt with the state the doc was last synced to, and for every prompt edited only in Braintrust update its tab, its flow table and diagrams, and log the sync. Use when the user asks to sync the prompts doc with Braintrust, or from a scheduled sync run.
---

# Sync the prompts doc with Braintrust

Why: an edit made only in Braintrust never touches the code, so nothing in the repo notices it. This is the safety net: the doc must match what is saved in Braintrust, the source of truth. It edits the doc and two repo files only (the sync state and the changelog); never code, never Braintrust.

**Settings.** `.claude/braintrust.json` (see `prompts-in-braintrust`), plus:
```json
{
  "doc": "<Claude doc link>",
  "flows": "<file mapping each slug to its doc tab and call site>",
  "sync": {
    "check": "<compares saved prompts with the sync state; prints CHANGED/NEW/REMOVED, who saved, WARNING lines, and a folder with the new text>",
    "record": "<records the synced state for given slugs>",
    "state": "<the sync state file>"
  },
  "notes": "<project notes: who edits where, an editors' notes table in the doc, optional>"
}
```
Missing values or commands: say what is missing and stop. **Project rules win:** read `notes` first. Use the Claude Docs connector (load its guide first).

## 1. Check (no AI cost when nothing changed)
Run `sync.check`. Nothing changed: say so in one line and stop. Otherwise each CHANGED, NEW or REMOVED line names a slug and who saved it. **WARNING lines** (an edit that would break the app: a value the code doesn't give, stray braces, a reply field the app reads that the text dropped) go first in the report and the sync log; fixing them is a person's call.

## 2. For each changed prompt, update the doc
Find its tab via `flows`. Read it; the text copy on it is the last synced version, so the diff with the new text is what changed.
1. **Text and settings:** replace the text copy exactly (guarded replace) and the model and effort rows.
2. **Input and output:** if the text uses or drops a value, changes the reply shape or a stated limit, fix the tab's input/output description and the flow table's input row. Say only what the text and code state.
3. **Rows that depend on code** (decision, closes with, fallback, user control): a Braintrust edit can make them wrong but can't change them; don't guess, append "Needs review after a Braintrust edit on <date>: <what changed>".
4. **Diagrams:** change one only when the edit clearly adds, removes or reorders a step it draws; otherwise leave it and say so.
5. **NEW prompt:** steps 1 to 3 on its tab. **REMOVED:** don't delete the tab; mark "Removed from Braintrust on <date>" and list it.
Use any editors' notes the doc keeps (the `notes` file says where) for the why. Add one row per prompt to the doc's **Sync log** (Date, Prompt, Saved by, What changed, Updated, Needs review).

## 3. Record and commit
Only for prompts whose doc edits all succeeded: `sync.record` with their slugs, then one changelog entry ("Claude doc updated, synced from Braintrust: <slugs, what changed>"), and commit **only** the sync state and the changelog (stage just your line if the changelog has other edits). No push, no deploy. A failed slug isn't recorded, so the next run retries it.

## 4. Report
Which prompts changed and how, what was updated, what needs a person (Needs review rows, untouched diagrams, warnings), what failed. Quiet days: one line.

## Rules
Never edit a prompt in Braintrust or the code from here. Edit only the changed prompts' tabs, the sync log and the affected diagrams (and counts for a new or removed prompt). The doc is shared: guarded edits, never overwrite a person's edit. Scheduled runs have no one to ask: leave anything ambiguous and flag it.
