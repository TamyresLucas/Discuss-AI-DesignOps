#!/usr/bin/env node
// Storybook and documentation health of a design-system repo. Mechanical only: no AI call, changes nothing.
// The ds-audit skill reads the output, runs the repo's own checks and reviews the findings.
//
// Usage: node <plugin>/scripts/ds-audit-scan.mjs [--ds <design-system checkout>] [--check <id,id>] [--json]
// --check keeps only the named checks (e.g. thin-docs); the ids are the keys of `checks` below.
// Without --ds: DS_REPO, or the current directory when it is the design-system repo (it has packageDir).
// Settings (.claude/ds-workflow.json in the current directory, over these defaults): packageDir, tracker, storybookConfig.
import fs from 'node:fs';
import path from 'node:path';

const settings = {
  packageDir: 'packages/ui',
  tracker: '.context/COMPONENT_STATUS.md',
  storybookConfig: 'apps/storybook/.storybook',
  ...(fs.existsSync('.claude/ds-workflow.json') ? JSON.parse(fs.readFileSync('.claude/ds-workflow.json', 'utf8')) : {}),
};
const args = process.argv.slice(2);
const opt = (name) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : undefined);
const ds = opt('ds') ?? process.env.DS_REPO ?? (fs.existsSync(settings.packageDir) ? '.' : undefined);
const asJson = args.includes('--json');
if (!ds || !fs.existsSync(path.join(ds, settings.packageDir))) {
  console.error(`No design-system checkout: pass --ds <path> (looked for ${settings.packageDir}).`);
  process.exit(2);
}

const src = path.join(ds, settings.packageDir, 'src');
const files = fs.readdirSync(src, { recursive: true }).map(String).map((f) => path.join(src, f));
const rel = (f) => path.relative(ds, f);
const read = (f) => fs.readFileSync(f, 'utf8');
const words = (name) => name.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2');
const squash = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

// Stories: title, meta component, subcomponents, status tag, each export and what it does.
const stories = files.filter((f) => f.endsWith('.stories.tsx')).map((file) => {
  const text = read(file);
  const title = text.match(/\n\s*title:\s*['"]([^'"]+)['"]/)?.[1] ?? '';
  const component = text.match(/\n\s*component:\s*([A-Z]\w*)/)?.[1];
  const subcomponents = (text.match(/subcomponents:\s*\{([^}]*)\}/)?.[1] ?? '').split(',').map((s) => s.trim().split(/\s*:\s*/).pop()).filter(Boolean);
  const statusTags = [...text.matchAll(/['"]status:([\w-]+)['"]/g)].map((m) => m[1]);
  const description = text.match(/description:\s*\{\s*component:\s*(['"`])([\s\S]*?)\1/)?.[2] ?? '';
  const exportsList = [];
  const re = /^export const (\w+)(?::[^=]+)?=\s*([\s\S]*?)(?=^export const |\s*$(?![\s\S]))/gm;
  for (const m of text.matchAll(re)) {
    const body = m[2];
    exportsList.push({
      name: m[1],
      argsOnly: /^\{\s*(args:\s*\{[^{}]*\}\s*,?\s*)?\};?\s*$/.test(body.trim()),
      play: /\bplay\s*:/.test(body),
    });
  }
  const localHelper = component && new RegExp(`(function|const)\\s+${component}\\b`).test(text);
  return { file, text, title, component, subcomponents, statusTags, description, exports: exportsList, localHelper };
});
const mdx = files.filter((f) => f.endsWith('.mdx')).map((file) => ({ file, title: read(file).match(/<Meta\s+title=["']([^"']+)["']/)?.[1] ?? '' }));

// Exported components (from the section barrels: export * from './X').
const exported = new Set();
for (const index of files.filter((f) => path.basename(f) === 'index.ts')) {
  for (const m of read(index).matchAll(/export\s+\*\s+from\s+'\.\/([^']+)'/g)) {
    const f = [path.join(path.dirname(index), m[1] + '.tsx'), path.join(path.dirname(index), m[1] + '.ts')].find((p) => fs.existsSync(p));
    if (f) for (const e of read(f).matchAll(/export\s+(?:const|function)\s+([A-Z]\w*)/g)) exported.add(e[1]);
  }
}

// Tracker: component name (2nd column) → stage (last column); the lifecycle stages the tracker names.
const tracker = new Map();
const trackerFile = path.join(ds, settings.tracker);
if (fs.existsSync(trackerFile)) {
  for (const line of read(trackerFile).split('\n')) {
    const cells = line.split('|').map((c) => c.trim()).filter(Boolean);
    if (cells.length >= 3 && /^\d+$/.test(cells[0])) {
      const code = cells[1].match(/`([A-Z]\w*)`/)?.[1];
      const stage = cells.at(-1).toLowerCase().replace(/\s+/g, '-');
      for (const key of [code, cells[1].replace(/`[^`]*`/g, '').replace(/[:(].*$/, '')].filter(Boolean)) tracker.set(squash(key), stage);
    }
  }
}
const vocabulary = new Set(['in-progress', 'review', 'stable', 'deprecated', ...[...tracker.values()].filter((s) => s !== 'planned')]);

// Top-level sidebar groups from storySort (the first string of each pair in `order`).
const previewFile = ['preview.tsx', 'preview.ts', 'preview.jsx', 'preview.js'].map((f) => path.join(ds, settings.storybookConfig, f)).find((f) => fs.existsSync(f));
const order = previewFile ? read(previewFile).match(/order:\s*\[([\s\S]*?)\n\s{8}\]/)?.[1] : undefined;
const topGroups = order ? [...order.matchAll(/^\s{10}['"]([^'"]+)['"],/gm)].map((m) => m[1]) : [];

const findings = {};
const add = (check, file, detail) => (findings[check] ??= []).push({ file: rel(file), detail });

for (const s of stories) {
  const leaf = s.title.split('/').pop() ?? '';
  // 1. Empty: renders a placeholder, or is tagged as not built.
  if (/<Placeholder\b/.test(s.text) || s.statusTags.includes('todo')) add('empty', s.file, `"${s.title}" renders a placeholder / status:todo`);
  // 2. One story per arg value: 3+ args-only stories besides Default.
  const argsOnly = s.exports.filter((e) => e.argsOnly && e.name !== 'Default' && !e.play);
  if (argsOnly.length >= 3) add('per-arg-stories', s.file, `${argsOnly.length} args-only stories (${argsOnly.map((e) => e.name).join(', ')}): one Variants/States grid instead`);
  // 3. Title: an alias in parentheses, or a leaf that isn't the component's name.
  if (/\(.*\)/.test(leaf)) add('alias-title', s.file, `"${leaf}": put the alias in the description, title by the exported name`);
  else if (s.component && !s.localHelper && squash(leaf) !== squash(s.component) && !squash(s.component).startsWith(squash(leaf)))
    add('title-mismatch', s.file, `"${leaf}" documents \`${s.component}\` (expected "${words(s.component)}")`);
  // 4. A page whose meta component is a story-local example, not a real export.
  if (s.component && s.localHelper && !exported.has(s.component)) add('example-as-component', s.file, `meta component \`${s.component}\` is a local example; make the real component the meta component, or move these stories to its page`);
  // 5. Status tag: missing, several, or outside the lifecycle; and drift from the tracker.
  const notBuilt = s.statusTags.includes('todo'); // already reported as empty
  if (notBuilt) { /* skip status checks */ } else if (s.statusTags.length !== 1) add('status-tag', s.file, s.statusTags.length ? `several status tags: ${s.statusTags.join(', ')}` : 'no status tag');
  else if (!vocabulary.has(s.statusTags[0])) add('status-tag', s.file, `status:${s.statusTags[0]} is not a lifecycle stage (${[...vocabulary].join(', ')})`);
  if (!notBuilt && s.statusTags.length === 1 && tracker.size) {
    const stage = tracker.get(squash(s.component ?? '')) ?? tracker.get(squash(leaf));
    if (stage && stage !== s.statusTags[0]) add('tracker-drift', s.file, `story says status:${s.statusTags[0]}, tracker says ${stage}`);
  }
  // 6. Docs: no description, or one too short to say what it is for.
  if (s.description.replace(/Source:.*$/s, '').trim().length < 60) add('thin-docs', s.file, s.description ? 'description is one short line: add purpose, when to use, keyboard/screen-reader notes' : 'no component description');
  // 7. Interactive component with no interaction test.
  const interactive = /\bon(Click|Change|Select|OpenChange|ValueChange|CheckedChange|PressedChange|Submit)\b/.test(s.text) || /radix-ui|@radix-ui/.test(s.text);
  if (interactive && !s.exports.some((e) => e.play)) add('no-interaction-test', s.file, 'interactive but no story has a play function');
  // 8. Top-level group not in storySort.
  const top = s.title.split('/')[0];
  if (topGroups.length && top && !topGroups.includes(top)) add('unsorted-group', s.file, `"${top}" is not in storySort's order (${topGroups.join(', ')})`);
}

// 9. One component, several pages.
const byComponent = new Map();
for (const s of stories) if (s.component && !s.localHelper) byComponent.set(s.component, [...(byComponent.get(s.component) ?? []), s]);
for (const [component, list] of byComponent) if (list.length > 1) for (const s of list) add('split-component', s.file, `\`${component}\` has ${list.length} pages (${list.map((x) => `"${x.title.split('/').pop()}"`).join(', ')}): one page, variants as stories`);
// A part (named like its parent: Table → TableRow, Tab… → TabItem) on its own page while the parent lists it as a
// subcomponent. A standalone component that a bigger one happens to use (an input inside a chat box) is fine.
const firstWord = (n) => n.match(/^[A-Z][a-z0-9]*/)?.[0] ?? n;
const subs = new Map(stories.flatMap((s) => s.subcomponents.map((n) => [n, s])));
for (const s of stories) {
  const parent = s.component && subs.get(s.component);
  if (parent && parent !== s && parent.component && firstWord(parent.component) === firstWord(s.component))
    add('split-component', s.file, `\`${s.component}\` is a part of \`${parent.component}\` ("${parent.title}") but has its own page`);
}

// 10. Section overview pages: every section with stories has one.
const sections = new Set(stories.map((s) => s.title.split('/').slice(0, -1).join('/')).filter(Boolean));
const overviews = new Set(mdx.map((m) => m.title.replace(/\/Overview$/, '')));
for (const section of sections) if (!overviews.has(section) && !mdx.some((m) => m.title.startsWith(section + '/'))) add('no-overview', path.join(src, section), `section "${section}" has no Overview page`);

const checks = {
  empty: 'Empty / placeholder stories',
  'per-arg-stories': 'One story per arg value',
  'alias-title': 'Alias in title',
  'title-mismatch': 'Title is not the component name',
  'split-component': 'One component on several pages',
  'example-as-component': 'Page documents a local example',
  'status-tag': 'Status tag missing or outside the lifecycle',
  'tracker-drift': 'Status tag disagrees with the tracker',
  'no-interaction-test': 'Interactive, no interaction test',
  'thin-docs': 'Thin or missing description',
  'no-overview': 'Section without an Overview page',
  'unsorted-group': 'Top-level group not in storySort',
};
const only = opt('check')?.split(',').map((c) => c.trim()).filter(Boolean);
if (only) {
  const unknown = only.filter((c) => !checks[c]);
  if (unknown.length) { console.error(`unknown check: ${unknown.join(', ')} (one of ${Object.keys(checks).join(', ')})`); process.exit(2); }
  for (const c of Object.keys(checks)) if (!only.includes(c)) { delete checks[c]; delete findings[c]; }
}
const summary = { checkout: ds, storyFiles: stories.length, stories: stories.reduce((n, s) => n + s.exports.length, 0), docsPages: mdx.length, tracker: tracker.size ? settings.tracker : null, storySort: topGroups };

if (asJson) {
  console.log(JSON.stringify({ summary, findings }, null, 2));
} else {
  console.log(`Design-system Storybook audit: ${summary.storyFiles} story files, ${summary.stories} stories, ${summary.docsPages} docs pages.`);
  if (!summary.tracker) console.log(`(No tracker at ${settings.tracker}: tracker-drift skipped.)`);
  if (!topGroups.length) console.log(`(No storySort order found in ${settings.storybookConfig}: unsorted-group skipped.)`);
  let total = 0;
  for (const [check, label] of Object.entries(checks)) {
    const list = findings[check] ?? [];
    total += list.length;
    console.log(`\n${list.length ? '✗' : '✓'} ${label}: ${list.length}`);
    for (const f of list) console.log(`  - ${f.file}: ${f.detail}`);
  }
  console.log(`\n${total} finding${total === 1 ? '' : 's'}.`);
}
