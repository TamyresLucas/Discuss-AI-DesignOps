# claude-skills

Shared Claude Code plugins (skills) for design work at Discuss. Each plugin lives in `plugins/<name>/`; this repo is also a plugin marketplace (`.claude-plugin/marketplace.json`).

Project-specific skills stay in their own repos (`.claude/skills/`). A skill comes here only when it works in any repo: no project names, paths, ids or URLs in it; each project's values go in a settings file the skill reads (for example `.claude/dev-handoff.json`).

| Plugin | What it does |
| --- | --- |
| `dev-handoff-doc` | Engineer handoff as a Claude doc: parent tab per big feature, sub-tab per sub-feature, PRD-linked, prototype states, story links, design QA. |

## Install
- From the organization library on claude.ai, once published there.
- Or in Claude Code: `/plugin marketplace add <this repo>` then `/plugin install dev-handoff-doc@claude-skills`.

## Change a plugin
Edit it here, bump `version` in its `.claude-plugin/plugin.json`, commit, then republish it to the organization.
