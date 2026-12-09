#!/usr/bin/env node
// Helpers for publishing the Claude Design system.
//
//   node ds-claude-design-prep.mjs whats-new <CHANGELOG.md> <toVersion> [<fromVersion>]
//     The release notes of the versions after <fromVersion> (exclusive; default: only <toVersion>) up to
//     <toVersion>, with PR links, commit hashes and "Thanks @x!" removed. JSON: [{version, notes: [text]}].
//     Raw material: rewrite it in plain words before it goes on the cover.
//
//   node ds-claude-design-prep.mjs plan <dist-claude-design dir> <live-files.json> [--max 255]
//     <live-files.json>: the paths the artifact holds now (list_files' result saved as JSON, or a JSON array of
//     paths, or one path per line). Files the type ships (of_type, or outside project/) are ignored.
//     Prints JSON {batches: [[path, ...]], remove: [path, ...], total}: every built file under project/,
//     at most <max> per call, project/design-system.json alone at the end of the LAST batch; `remove` = the
//     artifact's own project/ files the build no longer has (send them with the first batch).
import fs from 'node:fs';
import path from 'node:path';

const [cmd, ...args] = process.argv.slice(2);
const cmp = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); return 0; };

if (cmd === 'whats-new') {
  const [file, to, from] = args;
  if (!file || !to) { console.error('usage: whats-new <CHANGELOG.md> <toVersion> [<fromVersion>]'); process.exit(2); }
  const text = fs.readFileSync(file, 'utf8');
  const out = [];
  for (const block of text.split(/^## /m).slice(1)) {
    const version = block.split('\n')[0].trim();
    if (!/^\d+\.\d+\.\d+/.test(version)) continue;
    const inRange = from ? cmp(version, from) > 0 && cmp(version, to) <= 0 : version === to;
    if (!inRange) continue;
    const notes = block.split('\n').filter((l) => /^\s*- /.test(l)).map((l) => l
      .replace(/^\s*- /, '')
      .replace(/\[#\d+\]\([^)]*\)\s*/g, '')
      .replace(/\[`[0-9a-f]{7,40}`\]\([^)]*\)\s*/g, '')
      .replace(/Thanks \[@[^\]]+\]\([^)]*\)!\s*-?\s*/g, '')
      .replace(/https?:\/\/\S+/g, '')
      .trim()).filter(Boolean);
    out.push({ version, notes });
  }
  out.sort((a, b) => cmp(b.version, a.version));
  console.log(JSON.stringify(out, null, 2));
} else if (cmd === 'plan') {
  const [dist, liveFile] = args;
  const mi = args.indexOf('--max'); const max = mi > -1 ? Number(args[mi + 1]) : 255;
  if (!dist || !liveFile) { console.error('usage: plan <dist dir> <live-files.json> [--max 255]'); process.exit(2); }
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  const built = walk(path.join(dist, 'project')).map((p) => path.relative(dist, p).split(path.sep).join('/')).sort();
  const INDEX = 'project/design-system.json';
  if (!built.includes(INDEX)) { console.error(`STOP: the build has no ${INDEX}`); process.exit(1); }
  const raw = fs.readFileSync(liveFile, 'utf8').trim();
  let live = [];
  try {
    const j = JSON.parse(raw);
    const list = Array.isArray(j) ? j : (j.files || []);
    live = list.filter((f) => typeof f === 'string' || !f.of_type).map((f) => typeof f === 'string' ? f : f.path);
  } catch { live = raw.split('\n').map((s) => s.trim()).filter(Boolean); }
  live = live.filter((p) => p.startsWith('project/'));
  const keep = new Set(built);
  const remove = live.filter((p) => !keep.has(p)).sort();
  const rest = built.filter((p) => p !== INDEX);
  const batches = [];
  for (let i = 0; i < rest.length; i += max) batches.push(rest.slice(i, i + max));
  if (!batches.length || batches[batches.length - 1].length >= max) batches.push([]);
  batches[batches.length - 1].push(INDEX);
  console.log(JSON.stringify({ total: built.length, batches, remove }, null, 2));
} else {
  console.error('usage: ds-claude-design-prep.mjs whats-new|plan ...'); process.exit(2);
}
