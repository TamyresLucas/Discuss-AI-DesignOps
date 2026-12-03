// Finds this machine's checkout of the shared skills repo: $DESIGNOPS_REPO, then the path in
// ~/.claude/designops-repo.local, then ~/claude-skills, then ~/Discuss-AI-DesignOps. Returns '' if none.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
export const REPO = 'TamyresLucas/Discuss-AI-DesignOps';
export function findRepo() {
  const home = os.homedir();
  const local = path.join(home, '.claude', 'designops-repo.local');
  const candidates = [
    process.env.DESIGNOPS_REPO,
    fs.existsSync(local) ? fs.readFileSync(local, 'utf8').split('\n')[0].trim() : '',
    path.join(home, 'claude-skills'),
    path.join(home, 'Discuss-AI-DesignOps'),
  ].filter(Boolean).map((p) => p.replace(/^~(?=\/|$)/, home));
  return candidates.find((p) => fs.existsSync(path.join(p, '.claude-plugin', 'marketplace.json'))) ?? '';
}
if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) console.log(findRepo());
