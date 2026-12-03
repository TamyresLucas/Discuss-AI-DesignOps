#!/usr/bin/env node
// First sort of an app's components against the design system's contribution criteria
// (.context/CONTRIBUTION_CRITERIA.md in the design-system repo, section 3 "Signals for a quick first sort").
// Mechanical only: no AI call. The ds-triage skill reads the output and reviews the "unclear" group.
//
// Usage: node <plugin>/scripts/ds-triage-scan.mjs [--root <components dir>] [--app <app src>] [--ds <design-system checkout>] [--json]
// Defaults come from .claude/ds-workflow.json (componentsDir, appSrc, package, packageDir, tracker, productWords).
// Decisions already taken (stays local / rejected / promoted) are read from .claude/ds-triage-decisions.json and skipped.
import fs from 'node:fs';
import path from 'node:path';

const settings = { componentsDir: 'src/components', appSrc: 'src', package: '@discuss-ds/ui', packageDir: 'packages/ui', tracker: '.context/COMPONENT_STATUS.md', productWords: [],
  ...(fs.existsSync('.claude/ds-workflow.json') ? JSON.parse(fs.readFileSync('.claude/ds-workflow.json', 'utf8')) : {}) };
const escapeRe = (x) => x.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : fallback;
};
const root = opt('root', settings.componentsDir);
const appRoot = opt('app', settings.appSrc);
const dsRepo = opt('ds', process.env.DS_REPO);
const asJson = args.includes('--json');
const decisionsFile = '.claude/ds-triage-decisions.json';
const decisions = fs.existsSync(decisionsFile) ? JSON.parse(fs.readFileSync(decisionsFile, 'utf8')) : {};

// Product words: names or props that tie a component to this product rather than to any UI.
// Set them per app in .claude/ds-workflow.json (productWords) or DS_TRIAGE_PRODUCT_WORDS.
const PRODUCT_WORDS = (process.env.DS_TRIAGE_PRODUCT_WORDS ? process.env.DS_TRIAGE_PRODUCT_WORDS.split(',') : settings.productWords)
  .map((w) => w.trim())
  .filter(Boolean);

const walk = (dir, out = []) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.tsx?$/.test(e.name) && !/\.(test|stories)\.tsx?$/.test(e.name)) out.push(p);
  }
  return out;
};

const appFiles = walk(appRoot);
const candidates = walk(root).filter((f) => f.endsWith('.tsx'));
const sources = Object.fromEntries(appFiles.map((f) => [f, fs.readFileSync(f, 'utf8')]));

// Gaps the design system already plans to fill: rows at stage "Planned" in its status tracker (settings.tracker,
// a Markdown table with the component name in the 2nd column and the stage in the last), plus any placeholder
// stories tagged status:todo, for a design system that still scaffolds those.
const planned = [];
const norm = (name) => name.replace(/`[^`]*`/g, '').replace(/[:(].*$/, '').replace(/[^A-Za-z]/g, '');
const trackerFile = dsRepo && path.join(dsRepo, settings.tracker);
if (trackerFile && fs.existsSync(trackerFile)) {
  for (const line of fs.readFileSync(trackerFile, 'utf8').split('\n')) {
    const cells = line.split('|').map((c) => c.trim()).filter(Boolean);
    if (cells.length >= 3 && /^planned$/i.test(cells.at(-1)) && /^\d+$/.test(cells[0])) {
      const name = norm(cells[1]);
      if (name) planned.push(name);
    }
  }
}
const dsComponents = dsRepo && path.join(dsRepo, settings.packageDir, 'src/components');
if (dsComponents && fs.existsSync(dsComponents)) {
  const stories = fs.readdirSync(dsComponents, { recursive: true }).map(String).filter((x) => x.endsWith('.stories.tsx'));
  for (const story of stories) {
    const s = fs.readFileSync(path.join(dsComponents, story), 'utf8');
    if (!s.includes('status:todo')) continue;
    const title = s.match(/title:\s*'(?:[^']*\/)?([^'/]+)'/)?.[1];
    if (title) planned.push(norm(title));
  }
}

// Components the design system exports: from the checkout's component files, else the installed package's types.
// Used to spot local copies (same name, not imported from the package) and thin wrappers around one.
const dsExports = new Set();
const exportNames = (text) => [...text.matchAll(/export\s+(?:declare\s+)?(?:function|const|class)\s+([A-Z]\w*[a-z]\w*)/g)].map((m) => m[1]);
if (dsComponents && fs.existsSync(dsComponents)) {
  for (const f of fs.readdirSync(dsComponents, { recursive: true }).map(String)) {
    if (/\.tsx$/.test(f) && !/\.(test|stories)\.tsx$/.test(f)) exportNames(fs.readFileSync(path.join(dsComponents, f), 'utf8')).forEach((n) => dsExports.add(n));
  }
} else {
  const typesDir = path.join('node_modules', settings.package, 'dist');
  if (fs.existsSync(typesDir)) {
    for (const f of fs.readdirSync(typesDir, { recursive: true }).map(String).filter((x) => /\.d\.[cm]?ts$/.test(x))) {
      const t = fs.readFileSync(path.join(typesDir, f), 'utf8');
      exportNames(t).forEach((n) => dsExports.add(n));
      for (const m of t.matchAll(/export\s*\{([^}]+)\}/g)) m[1].split(',').map((x) => x.trim().split(/\s+as\s+/).pop()).filter((n) => /^[A-Z]\w*[a-z]/.test(n)).forEach((n) => dsExports.add(n));
    }
  }
}

const isAppModule = (spec) => spec.startsWith('.') || spec.startsWith('@/') || spec.startsWith('src/');

const results = [];
for (const file of candidates) {
  const rel = path.relative('.', file);
  const s = sources[file] ?? fs.readFileSync(file, 'utf8');
  const exported = [...s.matchAll(/export\s+(?:function|const|class)\s+([A-Z]\w*)/g)].map((m) => m[1]);
  if (exported.length === 0) continue; // helpers and hooks only
  const base = path.basename(file, '.tsx');
  const components = exported.filter((n) => /[a-z]/.test(n)); // skip ALL_CAPS constants
  if (components.length === 0) continue;
  const name = components.includes(base) ? base : components[0];

  const imports = [...s.matchAll(/import\s+(?:type\s+)?[^'"]*from\s+['"]([^'"]+)['"]/g)].map((m) => m[1]);
  const fileDir = path.dirname(file);
  const resolve = (spec) => path.normalize(path.join(fileDir, spec));
  const productImports = imports.filter((spec) => {
    if (!isAppModule(spec)) return false;
    const target = spec.startsWith('.') ? resolve(spec) : spec;
    return !target.startsWith(path.normalize(root)); // other app components are composition, not product code
  });
  const componentImports = imports.filter((spec) => spec.startsWith('.') && resolve(spec).startsWith(path.normalize(root)));
  const dsImportNames = [...s.matchAll(new RegExp(`import\\s+\\{([^}]+)\\}\\s+from\\s+['"]${escapeRe(settings.package)}[^'"]*['"]`, 'g'))]
    .flatMap((m) => m[1].split(','))
    .map((n) => n.trim().replace(/^type\s+/, '').split(/\s+as\s+/)[0])
    .filter((n) => /^[A-Z]/.test(n));

  const productWords = PRODUCT_WORDS.filter((w) => new RegExp(w).test(`${base} ${components.join(' ')}`));
  // Fixed copy: JSX text of four or more words.
  const copy = [...s.matchAll(/>\s*([A-Z][^<>{}\n]{0,200}?)\s*</g)]
    .map((m) => m[1].trim())
    .filter((t) => t.split(/\s+/).length >= 4);
  const lines = s.split('\n').length;
  const big = lines > 200 || new Set(dsImportNames).size >= 8;

  const usedBy = appFiles.filter(
    (f) => f !== file && new RegExp(`import[^;]*\\b${name}\\b[^;]*from\\s+['"][^'"]*${path.basename(file, '.tsx')}['"]`).test(sources[f]),
  ).map((f) => path.relative('.', f));
  const handRolled = [...s.matchAll(/<(button|input|select|textarea|ul|ol|table)\b[^>]*className=/g)].map((m) => m[1]);
  // "Local stand-in until the design system's X is released" marks a copy kept until a release; a "Workaround until…"
  // marker is an override inside the file, not a sign the file itself is the stand-in.
  const standIn = /^(?!.*workaround).*until the design system'?s?\s+`?(\w+)`?\s+is released/im.exec(s)?.[1];
  // Restyling: visual classes (colour, border, radius, type, size, padding) on a design-system component, not layout (flex, gap, margins, width).
  const VISUAL = /(?:^|[\s'"`])(?:bg-|text-(?!left|right|center|start|end)|border|rounded|shadow|font-|leading-|h-\d|size-\d|p[xytrbl]?-\d)/;
  const restyles = [...new Set([...s.matchAll(/<([A-Z]\w*)\b[^>]*?\bclassName=("[^"]*"|\{`[^`]*`\}|\{'[^']*'\})/g)]
    .filter((m) => dsImportNames.includes(m[1]) && VISUAL.test(m[2]))
    .map((m) => m[1]))];
  // A planned gap only when the name is that component (or ends with a specific multi-word one), not any *Card for a generic Card.
  // A local copy (not a marked stand-in, which waits for a release): exports a component the design system also exports, without importing it from the package.
  const copyOf = standIn ? undefined : components.find((n) => dsExports.has(n) && !dsImportNames.includes(n));
  // A thin wrapper: a small file around a single design-system component (fixed props, defaults or classes).
  const wrapperOf = !copyOf && !standIn && new Set(dsImportNames).size === 1 && lines <= 60 && new RegExp(`<${dsImportNames[0]}\\b`).test(s) ? dsImportNames[0] : null;
  const plannedMatch = planned.find((p) => name === p || (p.length >= 8 && name.endsWith(p)));

  const signals = { app: [], ds: [] };
  if (productImports.length) signals.app.push(`imports app code (${productImports.slice(0, 3).join(', ')}${productImports.length > 3 ? ', …' : ''})`);
  if (productWords.length) signals.app.push(`product words in name (${productWords.join(', ')})`);
  if (copy.length) signals.app.push(`fixed copy (“${copy[0].slice(0, 50)}${copy[0].length > 50 ? '…' : ''}”)`);
  if (big) signals.app.push(`screen or panel size (${lines} lines, ${new Set(dsImportNames).size} design-system parts)`);
  if (usedBy.length <= 1) signals.app.push(`used in ${usedBy.length} place${usedBy.length === 1 ? '' : 's'}`);
  if (copyOf) signals.ds.push(`local copy of the design system's ${copyOf}: compare it; differences worth keeping are a change to ${copyOf}`);
  if (wrapperOf) signals.ds.push(`thin wrapper around the design system's ${wrapperOf}: fixed props or classes may belong in it as a variant or default`);
  if (standIn) signals.ds.push(`marked as a local stand-in for the design system's ${standIn}`);
  if (handRolled.length) signals.ds.push(`hand-built markup (${[...new Set(handRolled)].map((t) => `<${t}>`).join(', ')})`);
  if (usedBy.length >= 2) signals.ds.push(`used in ${usedBy.length} places`);
  if (!productImports.length && !componentImports.length && !productWords.length) signals.ds.push('no product imports or product words');
  if (plannedMatch) signals.ds.push(`fills a planned gap (${plannedMatch}, planned in the design system)`);

  const appScore = (productImports.length ? 2 : 0) + (productWords.length ? 1 : 0) + (copy.length ? 2 : 0) + (big ? 1 : 0) + (usedBy.length <= 1 ? 1 : 0);
  const dsScore = (standIn ? 3 : 0) + (handRolled.length ? 1 : 0) + (usedBy.length >= 2 ? 1 : 0) + (signals.ds.includes('no product imports or product words') ? 1 : 0) + (plannedMatch ? 2 : 0);

  let group;
  if (decisions[rel]) group = 'decided';
  else if (standIn) group = 'likely-ds';
  else if (copyOf || wrapperOf) group = 'copy';
  else if (dsScore >= 2 && appScore <= 2 && !productImports.length && !copy.length) group = 'likely-ds';
  else if (appScore >= 3 && dsScore <= 1) group = 'app-only';
  else group = 'unclear';

  results.push({ file: rel, name, group, copyOf: copyOf ?? null, wrapperOf, appScore, dsScore, signals, restyles, usedBy, decision: decisions[rel] });
}

const order = { 'likely-ds': 0, copy: 1, unclear: 2, 'app-only': 3, decided: 4 };
results.sort((a, b) => order[a.group] - order[b.group] || b.dsScore - a.dsScore || a.file.localeCompare(b.file));

if (asJson) {
  console.log(JSON.stringify({ root, planned, results }, null, 2));
} else {
  const label = { copy: 'Copies of or wrappers around design-system components (compare: change to it, or adopt it)', 'likely-ds': 'Likely design system', unclear: 'Unclear (needs a closer look)', 'app-only': 'App-only (recipe or snowflake)', decided: 'Already decided' };
  for (const g of Object.keys(order)) {
    const rows = results.filter((r) => r.group === g);
    if (!rows.length) continue;
    console.log(`\n## ${label[g]} (${rows.length})`);
    for (const r of rows) {
      const why = g === 'decided' ? `${r.decision.outcome}: ${r.decision.reason}` : [...r.signals.ds.map((x) => `+ ${x}`), ...r.signals.app.map((x) => `- ${x}`)].join('; ');
      console.log(`- ${r.file} (${r.name}) [ds ${r.dsScore} / app ${r.appScore}]: ${why}`);
    }
  }
  const change = results.filter((r) => r.restyles.length && r.group !== 'decided');
  if (change.length) {
    console.log(`\n## Restyles design-system components through className (check for a change to the component) (${change.length})`);
    for (const r of change) console.log(`- ${r.file}: ${r.restyles.join(', ')}`);
  }
  if (!dsExports.size) console.log(`\n(No design-system component list found: copy and wrapper detection skipped. Pass --ds, or install ${settings.package}.)`);
  if (!dsRepo) console.log('\n(No design-system checkout given: planned-gap signal skipped. Pass --ds or set DS_REPO.)');
}
