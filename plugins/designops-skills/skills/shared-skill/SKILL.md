---
name: shared-skill
description: Create a new skill, or change an existing one, in the shared Discuss-AI-DesignOps plugins repo — generic so any Discuss project can reuse it — then ship it into the project that asked. Use whenever the user asks to create, add, write, change, fix, extend or rename a skill, a slash command or a workflow Claude should follow, or to make an existing behaviour a reusable skill, in any project. Skills are never created inside a project's .claude/skills/.
argument-hint: "<what the skill should do, or which skill to change and how>"
---

# Create or change a shared skill

Request: $ARGUMENTS

Every skill lives only in the shared repo `TamyresLucas/Discuss-AI-DesignOps` (a Claude Code plugin marketplace, one plugin per folder under `plugins/`), so any Discuss project reuses it by installing the plugin. Do this as part of the request, without asking whether to.

## 0. Find the checkout
`node "<this skill's base directory>/../../hooks/find-repo.mjs"` prints it (`$DESIGNOPS_REPO`, the path in `~/.claude/designops-repo.local`, `~/claude-skills`, or `~/Discuss-AI-DesignOps`). None: `gh repo clone TamyresLucas/Discuss-AI-DesignOps ~/Discuss-AI-DesignOps` (no access → tell the user to ask the repo's owner for access, and stop). `git pull --ff-only` before editing; if the checkout has someone's uncommitted work, stop and say so.

## 1. Where it goes
- **Changing a skill:** find it under `plugins/*/skills/<name>/SKILL.md` (the README's table lists the plugins).
- **New skill:** add it to the plugin whose job it shares; otherwise a new plugin: `plugins/<plugin>/.claude-plugin/plugin.json` (`name`, `version` 0.1.0, `description`, `author`), a row in `.claude-plugin/marketplace.json` and in the README table.
- Scripts go in the plugin's `scripts/`; a skill finds them relative to its own base directory (`<base>/../../scripts`).

## 2. Write it generic
- **Nothing project-specific in the skill:** no project names, repo paths, ids, URLs, people, emails or product words. Test: would it read right in another Discuss project?
- **Project values go in a settings file the skill reads** (`.claude/<name>.json` in the project), with the defaults stated in the skill. If the file is missing, the skill asks for the values on first use, writes the file and suggests committing it.
- **Project rules go in a notes file** the settings point to (`"notes": "<path>"`). The skill says: if the settings name a `notes` file, read it and the repo's CLAUDE.md first; where they say more, follow them.
- Frontmatter: `name`, a `description` that says what it does **and when to use it** (the phrases a user would say), `argument-hint` if it takes arguments. Keep the body to the steps; link longer references in a `references/` file.
- If the request came with project-specific details, put them in that project's settings and notes file (create them), not in the skill.

## 3. Ship it
1. Bump the plugin's `version` (patch for a fix or wording, minor for a new skill or behaviour) and commit in the checkout, with the session's attribution trailer.
2. From the project the request came from: `"<checkout>/scripts/ship-plugin.sh" <plugin>` (add other project directories that use it). It validates, refuses an unbumped version, pushes, and updates the plugin in those projects, or installs it at project scope if they don't have it (that edits the project's `.claude/settings.json`: commit it with the project's own rules, e.g. its changelog).
3. Tell the user: the plugin and version, what changed, and that it applies from their **next session** in that project.
4. Submitting to the organization's library on claude.ai (`PublishPlugin`) is optional and waits for an admin: only on request.

## Changing what a project already has
A skill that used to live in the project's `.claude/skills/` is moved, not copied: the generic part to the plugin, the project's values to its settings file, its rules verbatim to its notes file, then the local copy is deleted and the plugin installed (`ship-plugin.sh` installs it).
