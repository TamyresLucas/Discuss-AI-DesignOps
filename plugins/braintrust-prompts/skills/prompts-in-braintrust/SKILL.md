---
name: prompts-in-braintrust
description: Change what an app's AI is told or which model answers, directly in Braintrust — a prompt's text or rules, its model or reasoning effort, or a new prompt — for an app that reads its prompts from Braintrust by slug. Use whenever the user asks to change, tune, fix, add or review a prompt, a rule inside a prompt, the wording the AI follows, or the model a prompt runs on ("make the AI stop doing X", "use a cheaper model for Y"). Prompt changes are made in Braintrust, not in the code; code changes only when the values a prompt takes or the reply shape a parser reads change.
---

# Change prompts in Braintrust

**Settings.** Read `.claude/braintrust.json` in the repo:
```json
{
  "project": "<Braintrust project name>",
  "registry": "<file listing each prompt's slug, values and model settings>",
  "commands": {
    "status": "<lists every prompt: saved model and effort, edited in Braintrust or not, warnings>",
    "show": "<writes a prompt's SAVED text to a file and prints its version; takes slug and output file>",
    "set": "<saves a new version; takes slug, file and/or model/effort, base version, note; refuses unknown values and saves over someone else's edit>",
    "checkManaged": "<asks every managed prompt through the server's own path>",
    "push": "<creates prompts missing in Braintrust from the code; never the force variant>"
  },
  "doc": "<Claude doc that documents the prompts, optional>",
  "notes": "<path to the project's own notes: env var names, key setup, models and prices, editors, optional>"
}
```
Missing: ask the user, write it, suggest committing it. No such commands in the repo: say this skill needs them (a small script against Braintrust's API with those actions) and offer to write one; don't edit prompts by hand through the API. **Project rules win:** read the `notes` file and the repo's CLAUDE.md first.

How it works in such an app: the server reads each saved prompt by slug (with the key in a local env file) and uses its saved model, so **a change saved in Braintrust is live within the app's cache time, with no commit and no deploy**. The prompt text in the code is only the fallback and the seed for a new prompt; a behaviour change made there would not reach the app. Never print the API key or ask for it in chat; if it is missing, give the user a hidden-input command to add it to the env file themselves.

## 1. Find the prompt and see where things stand
Match the request to a slug in `registry`. A rule repeated across prompts lives in each: change each one (read them with `show`). Run `status`. Say what you found before changing anything.

## 2. Change the text
1. `show` the **saved** text into a scratch file (never start from the code's text: someone may have edited it in Braintrust). Note its version.
2. Edit the file. Keep every value and section tag the prompt has and add none the code doesn't fill. Keep the reply-shape lines unless the parser changes too.
3. Show the user a short before and after, unless they gave the exact text.
4. `set` with the base version and a one-line note of why. If it refuses because someone else saved since, `show` again, merge their change, and set again; skip the check only on an explicit request. Earlier versions stay in Braintrust's history.

## 3. Change the model or effort
`set` with only the model and effort. Use models Braintrust's proxy offers; don't save a temperature for reasoning models. Comparing models with an eval spends API credit: say so first.

## 4. Verify and record
- `checkManaged`, and for a behaviour change run the app function it affects and look at the result.
- A prompt edit leaves nothing in git, so record it: a changelog entry (`Prompt <slug> edited in Braintrust: <what changed>; model <m>, effort <e>`), committed alone, no deploy.
- If `doc` is set, update it in the same piece of work (the prompt's text copy, settings and flow), as the `sync-flow-from-braintrust` skill describes, and record the sync state.
- Report the slug, before and after, the model and effort now saved, how it was checked, and that nothing needs deploying.

## When the code does change
- **A value a prompt takes** added or removed: change the call site and the code's template together, commit, then `set` in Braintrust.
- **The reply shape a parser reads**: change the parser and the shape lines in code and Braintrust together, with a test using a hand-written model answer.
- **A new prompt**: add it to `registry`, call it by slug, `push` (creates only missing prompts), test, commit, deploy per the repo's rules.
- Never push with a force option that overwrites Braintrust with the code's text, unless explicitly asked, saying it loses every edit made there.
The code's fallback text drifting from Braintrust is expected.
