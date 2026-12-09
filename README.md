# Discuss AI DesignOps

Shared Claude Code plugins (skills) for design work at Discuss. Each plugin lives in `plugins/<name>/`; this repo is also a plugin marketplace (`.claude-plugin/marketplace.json`).

**Every skill lives here, and only here** (Tamy, 2026-12-03): projects don't keep skills in `.claude/skills/`; they install these plugins. Skills must be generic, usable by any Discuss project: no project names, paths, ids, URLs or people. Each project's values go in a settings file the skill reads (`.claude/<name>.json`, asked for on first use), and its own rules in a notes file the settings point to (`notes`), which win over the skill's defaults.

| Plugin | What it does |
| --- | --- |
| `designops-skills` | **Install it in every project.** A hook asks before a skill is written anywhere but this repo; `/shared-skill` creates or changes a skill here (generic, settings and notes per project) and ships it with `scripts/ship-plugin.sh`. Finds your checkout at `$DESIGNOPS_REPO`, `~/.claude/designops-repo.local`, `~/claude-skills` or `~/Discuss-AI-DesignOps`. |
| `discuss-ds-workflow` | Work between an app and the Discuss design system: `/ds-triage`, `/ds-change`, `/ds-try-local`, `/ds-status`, `/ds-adopt`, `/ds-audit`, `/ds-docs`, `/ds-a11y-review`, `/ds-stable-review` (weekly Stable sign-off in Slack), `/ds-publish-claude-design` (republish the Claude Design system for a release; `/ds-adopt` runs it when `claudeDesign` is set). Settings per app in `.claude/ds-workflow.json`; the sign-off's in the design-system repo's `.claude/ds-stable-review.json`. |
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
2. Bump the plugin's `version` and commit.
3. From the project that needs it: `~/claude-skills/scripts/ship-plugin.sh <plugin> [more project dirs]`. It validates, refuses a change whose version wasn't bumped, pushes, and updates (or installs) the plugin in those projects. New sessions there use it.
4. Optional: submit it to the organization's library on claude.ai (Claude Code's `PublishPlugin`); that waits for an admin.

Other projects pick up updates with `claude plugin marketplace update discuss-ai-designops` and `claude plugin update <plugin>@discuss-ai-designops`.
