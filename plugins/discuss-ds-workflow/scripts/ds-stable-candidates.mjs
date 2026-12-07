#!/usr/bin/env node
// Lists what the weekly Stable sign-off can post: components whose story is at `status:review`, and merged PRs
// labelled for sign-off. Read-only. Run from the design-system repo (or pass --ds <checkout>).
// Usage: node ds-stable-candidates.mjs [--ds <checkout>] [--since YYYY-MM-DD] [--json]
// Settings: .claude/ds-stable-review.json (labels.needed, maintainer.github) and .claude/ds-workflow.json (packageDir, repo).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const ds = path.resolve(opt('--ds', '.'));
const read = (f) => (fs.existsSync(path.join(ds, f)) ? JSON.parse(fs.readFileSync(path.join(ds, f), 'utf8')) : {});
const wf = { packageDir: 'packages/ui', repo: '', ...read('.claude/ds-workflow.json') };
const sr = read('.claude/ds-stable-review.json');
const needed = sr.labels?.needed ?? sr.label ?? 'design-signoff';
const maintainer = sr.maintainer?.github ?? '';
const since = opt('--since', sr.firstRound ?? '');
const sh = (cmd, a) => { try { return execFileSync(cmd, a, { cwd: ds, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } };
const repo = wf.repo || sh('gh', ['repo', 'view', '--json', 'nameWithOwner', '--jq', '.nameWithOwner']);
const storyId = (title) => title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules') continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else if (/\.stories\.tsx?$/.test(e.name)) out.push(p);
  }
  return out;
}

const components = [];
for (const f of walk(path.join(ds, wf.packageDir, 'src'))) {
  const src = fs.readFileSync(f, 'utf8');
  if (!/['"]status:review['"]/.test(src)) continue;
  const title = src.match(/title:\s*['"]([^'"]+)['"]/)?.[1];
  if (!title) continue;
  const rel = path.relative(ds, f);
  // The commit that put the story at review (newest change to that string), not the placeholder's first commit.
  const sha = sh('git', ['log', '-S', 'status:review', '--format=%H', '--', rel]).split('\n')[0];
  const pr = sha && repo ? sh('gh', ['api', `repos/${repo}/commits/${sha}/pulls`, '--jq', '.[0] | "\\(.number) \\(.user.login)"']) : '';
  const [prNumber, author] = pr.split(' ');
  components.push({
    key: `story:${storyId(title)}`, kind: 'component', name: title.split('/').pop(), title, storyId: storyId(title),
    file: rel, addedAt: sha ? sh('git', ['log', '-1', '--format=%aI', sha]) : '', pr: prNumber ? Number(prNumber) : null,
    author: author ?? '', fyi: Boolean(maintainer && author === maintainer),
  });
}
components.sort((a, b) => a.addedAt.localeCompare(b.addedAt));

const changes = [];
if (repo) {
  const search = since ? `merged:>=${since}` : '';
  const raw = sh('gh', ['pr', 'list', '-R', repo, '--state', 'merged', '--label', needed, '--search', search, '--limit', '100',
    '--json', 'number,title,author,mergedAt,url,files']);
  for (const p of raw ? JSON.parse(raw) : []) {
    const stories = [...new Set(p.files.map((f) => f.path)
      .filter((f) => f.startsWith(`${wf.packageDir}/src/`) && /\.tsx?$/.test(f) && !/\.(stories|test)\.tsx?$/.test(f))
      .map((f) => {
        const s = f.replace(/\.tsx?$/, '.stories.tsx');
        const abs = path.join(ds, s);
        const t = fs.existsSync(abs) && fs.readFileSync(abs, 'utf8').match(/title:\s*['"]([^'"]+)['"]/)?.[1];
        return t ? storyId(t) : null;
      }).filter(Boolean))];
    changes.push({ key: `pr:${p.number}`, kind: 'change', pr: p.number, title: p.title, url: p.url, mergedAt: p.mergedAt,
      author: p.author.login, fyi: Boolean(maintainer && p.author.login === maintainer), storyIds: stories });
  }
  changes.sort((a, b) => a.mergedAt.localeCompare(b.mergedAt));
}

if (args.includes('--json')) { console.log(JSON.stringify({ repo, since, components, changes }, null, 2)); process.exit(0); }
console.log(`Components at review: ${components.length}`);
for (const c of components) console.log(`  ${c.key}  ${c.title}  (${c.file}${c.pr ? `, PR #${c.pr} by ${c.author}` : ''})${c.fyi ? '  FYI' : ''}`);
console.log(`Merged PRs labelled ${needed}${since ? ` since ${since}` : ''}: ${changes.length}`);
for (const c of changes) console.log(`  ${c.key}  ${c.title}  by ${c.author}  stories: ${c.storyIds.join(', ') || '-'}${c.fyi ? '  FYI' : ''}`);
