# Discuss AI DesignOps

Shared Claude Code plugins (skills) for design work at Discuss. Each plugin lives in `plugins/<name>/`; this repo is also a plugin marketplace (`.claude-plugin/marketplace.json`).

Project-specific skills stay in their own repos (`.claude/skills/`). A skill comes here only when it works in any repo: no project names, paths, ids or URLs in it; each project's values go in a settings file the skill reads (for example `.claude/dev-handoff.json`).

| Plugin | What it does |
| --- | --- |
| `discuss-ds-workflow` | Work between an app and the Discuss design system: `/ds-triage`, `/ds-change`, `/ds-try-local`, `/ds-status`, `/ds-adopt`. Settings per app in `.claude/ds-workflow.json`. |
| `keep-docs-lean` | Keep CLAUDE.md small: new detail goes to topic files with one-line pointers, moves are verbatim, `check-doc-size.sh` enforces the limits. |
| `dev-handoff-doc` | Engineer handoff as a Claude doc: parent tab per big feature, sub-tab per sub-feature, PRD-linked, prototype states, story links, design QA. |

## Install
- From the organization library on claude.ai, once published there.
- Or in Claude Code (needs access to this private repo): `/plugin marketplace add TamyresLucas/Discuss-AI-DesignOps`, then `/plugin install <plugin>@discuss-ai-designops`.

## Change a plugin
Edit it here, bump `version` in its `.claude-plugin/plugin.json`, commit, then republish it to the organization.
