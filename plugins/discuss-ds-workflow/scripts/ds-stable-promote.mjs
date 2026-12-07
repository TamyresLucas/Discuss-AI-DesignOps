#!/usr/bin/env node
// Moves signed-off components from review to stable: the story's status tag and the tracker row, together.
// Usage: node ds-stable-promote.mjs [--ds <checkout>] --files <story file,...> [--dry-run]
// The tracker (.claude/ds-workflow.json `tracker`, default .context/COMPONENT_STATUS.md) row whose Component cell names the
// story's component and whose Stage is Review becomes Stable. Prints what changed and what it couldn't match.
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const ds = path.resolve(opt('--ds', '.'));
const dry = args.includes('--dry-run');
const wfFile = path.join(ds, '.claude/ds-workflow.json');
const tracker = path.join(ds, (fs.existsSync(wfFile) && JSON.parse(fs.readFileSync(wfFile, 'utf8')).tracker) || '.context/COMPONENT_STATUS.md');
const files = (opt('--files', '') || '').split(',').filter(Boolean);
if (!files.length) { console.error('--files is required'); process.exit(2); }

let rows = fs.existsSync(tracker) ? fs.readFileSync(tracker, 'utf8').split('\n') : [];
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const unmatched = [];
for (const f of files) {
  const abs = path.resolve(ds, f);
  const src = fs.readFileSync(abs, 'utf8');
  if (!/['"]status:review['"]/.test(src)) { unmatched.push(`${f}: not at status:review`); continue; }
  if (!dry) fs.writeFileSync(abs, src.replace(/(['"])status:review\1/, '$1status:stable$1'));
  const name = norm(src.match(/title:\s*['"]([^'"]+)['"]/)?.[1].split('/').pop() ?? '');
  const i = rows.findIndex((r) => /\|\s*Review\s*\|\s*$/.test(r) && r.split('|')[2] && (r.split('|')[2].match(/`([^`]+)`/g) ?? [r.split('|')[2]]).some((c) => norm(c) === name || norm(r.split('|')[2]).includes(name)));
  if (i < 0) { unmatched.push(`${f}: tag ${dry ? 'would move' : 'moved'}, no tracker row at Review names it`); continue; }
  rows[i] = rows[i].replace(/\|\s*Review\s*\|\s*$/, '| Stable |');
  console.log(`${dry ? 'would promote' : 'promoted'}: ${f}  (tracker line ${i + 1})`);
}
if (!dry && rows.length) fs.writeFileSync(tracker, rows.join('\n'));
for (const u of unmatched) console.log(`check by hand: ${u}`);
