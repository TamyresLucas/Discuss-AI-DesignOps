#!/usr/bin/env node
// PreToolUse (Write|Edit|MultiEdit): skills live only in the shared repo, generic. Writing a SKILL.md, or anything
// in a .claude/skills/ folder, anywhere else asks the user first, with the rule as the reason. Never errors out.
import fs from 'node:fs';
import path from 'node:path';
import { findRepo, REPO } from './find-repo.mjs';
try {
  const input = JSON.parse(fs.readFileSync(0, 'utf8') || '{}');
  const raw = input.tool_input?.file_path;
  if (!raw) process.exit(0);
  const file = path.resolve(input.cwd || process.cwd(), raw);
  const isSkill = /(^|\/)\.claude\/skills\//.test(file) || /\/SKILL\.md$/.test(file);
  if (!isSkill) process.exit(0);
  const repo = findRepo();
  const sep = path.sep;
  const exempt = (repo && file.startsWith(repo + sep)) || file.includes(`${sep}.claude${sep}plugins${sep}`) || file.includes(`${sep}.claude${sep}scheduled-tasks${sep}`);
  if (exempt) process.exit(0);
  const where = repo
    ? `Write it at ${repo}/plugins/<plugin>/skills/<skill>/SKILL.md instead`
    : `Clone the repo first (gh repo clone ${REPO} ~/Discuss-AI-DesignOps), then write it at ~/Discuss-AI-DesignOps/plugins/<plugin>/skills/<skill>/SKILL.md`;
  const reason = `Skills live only in the shared repo ${REPO}, and must be generic so any Discuss project can reuse them: project values go in a settings file the skill reads (.claude/<name>.json) and project rules in a notes file. ${where}, following the shared-skill skill (bump the version, commit, run scripts/ship-plugin.sh from the project). Allow this only if the user explicitly wants a skill outside the shared repo.`;
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'ask', permissionDecisionReason: reason, additionalContext: reason } }));
} catch {}
process.exit(0);
