# Discuss AI DesignOps

Shared Claude Code plugins (skills) for design work at Discuss. Each plugin lives in `plugins/<name>/`; this repo is also a plugin marketplace (`.claude-plugin/marketplace.json`).

**Every skill lives here, and only here** (Tamy, 2026-12-03): projects don't keep skills in `.claude/skills/`; they install these plugins. Skills must be generic, usable by any Discuss project: no project names, paths, ids, URLs or people. Each project's values go in a settings file the skill reads (`.claude/<name>.json`, asked for on first use), and its own rules in a notes file the settings point to (`notes`), which win over the skill's defaults.

| Plugin | What it does |
| --- | --- |
| `discuss-ds-workflow` | Work between an app and the Discuss design system: `/ds-triage`, `/ds-change`, `/ds-try-local`, `/ds-status`, `/ds-adopt`. Settings per app in `.claude/ds-workflow.json`. |
| `keep-docs-lean` | Keep CLAUDE.md small: new detail goes to topic files with one-line pointers, moves are verbatim, `check-doc-size.sh` enforces the limits. |
| `vercel-ship` | `/deploy-app`: Vercel production deploy with checks, stuck-deploy diagnosis, a live smoke test, a tag and a changelog line. Settings in `.claude/deploy.json`. |
| `braintrust-prompts` | `/prompts-in-braintrust` and `/sync-flow-from-braintrust`: change prompts in Braintrust safely, keep the prompts Claude doc in sync. Settings in `.claude/braintrust.json`. |
| `dev-handoff-doc` | Engineer handoff as a Claude doc: parent tab per big feature, sub-tab per sub-feature, PRD-linked, prototype states, story links, design QA. |

## Install
GitHub is the main way to get these plugins; it needs no admin approval. A project that declares this marketplace in its `.claude/settings.json` offers the plugins to everyone who opens it in Claude Code.
- In a project, for the whole team: `claude plugin marketplace add TamyresLucas/Discuss-AI-DesignOps --scope project`, then `claude plugin install <plugin>@discuss-ai-designops --scope project` (both land in the project's `.claude/settings.json`; commit it).
- Optionally from the organization library on claude.ai, once an admin approves a submission there (not required).
- Or in Claude Code (needs access to this private repo): `/plugin marketplace add TamyresLucas/Discuss-AI-DesignOps`, then `/plugin install <plugin>@discuss-ai-designops`.

## Add or change a skill
1. Add or edit it under `plugins/<plugin>/skills/<skill>/SKILL.md` (a new plugin also gets `.claude-plugin/plugin.json` and a row in `.claude-plugin/marketplace.json` and in the table above). Scripts go in the plugin's `scripts/`; skills find them relative to their own folder.
2. Bump the plugin's `version`, run `claude plugin validate plugins/<plugin>` and `claude plugin validate .`.
3. Commit and push: that's what makes it available. Submitting it to the organization's library on claude.ai (Claude Code's `PublishPlugin`) is optional and waits for an admin.
4. In each project using it: `claude plugin marketplace update discuss-ai-designops`.
