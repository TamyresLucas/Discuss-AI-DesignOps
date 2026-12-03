#!/usr/bin/env node
// Automated accessibility pass over a running Storybook: axe-core (WCAG 2.x A/AA rules) on every matching story,
// in each theme, plus an optional keyboard walk (Tab order, focus indicator, traps). Mechanical: no AI, changes nothing.
// It cannot judge announcement quality or task flow: the ds-a11y-review skill does that part.
//
// Usage: node <plugin>/scripts/ds-a11y-scan.mjs [--ds <design-system checkout>] [--url http://localhost:6006]
//          [--stories <text,text>] [--themes light,dark] [--keyboard] [--best-practice] [--json]
// --stories matches story ids or titles (case-insensitive substrings). Playwright and axe-core are loaded from the
// checkout's Storybook app (settings: storybookApp, default apps/storybook), so nothing is installed here.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const settings = {
  packageDir: 'packages/ui',
  storybookApp: 'apps/storybook',
  ...(fs.existsSync('.claude/ds-workflow.json') ? JSON.parse(fs.readFileSync('.claude/ds-workflow.json', 'utf8')) : {}),
};
const args = process.argv.slice(2);
const opt = (name) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : undefined);
const flag = (name) => args.includes(`--${name}`);
const ds = opt('ds') ?? process.env.DS_REPO ?? (fs.existsSync(settings.packageDir) ? '.' : undefined);
const base = (opt('url') ?? 'http://localhost:6006').replace(/\/$/, '');
const filters = (opt('stories') ?? '').toLowerCase().split(',').map((s) => s.trim()).filter(Boolean);
const themes = (opt('themes') ?? 'light,dark').split(',').map((s) => s.trim()).filter(Boolean);
const asJson = flag('json');
const fail = (msg) => { console.error(msg); process.exit(2); };

if (!ds || !fs.existsSync(path.join(ds, settings.storybookApp, 'package.json'))) fail(`No design-system checkout: pass --ds <path> (looked for ${settings.storybookApp}/package.json).`);
const appRequire = createRequire(path.resolve(ds, settings.storybookApp, 'package.json'));
let playwright, axePath;
try { playwright = appRequire('playwright'); } catch { fail(`playwright is not installed in ${settings.storybookApp}: run the repo's install first.`); }
try {
  const a11yDir = path.dirname(appRequire.resolve('@storybook/addon-a11y/package.json'));
  axePath = createRequire(path.join(a11yDir, 'package.json')).resolve('axe-core/axe.min.js');
} catch {
  try { axePath = appRequire.resolve('axe-core/axe.min.js'); } catch { fail('axe-core not found (it comes with @storybook/addon-a11y).'); }
}

let index;
try { index = await (await fetch(`${base}/index.json`)).json(); } catch { fail(`No Storybook at ${base}: start it (e.g. pnpm storybook) or pass --url.`); }
const stories = Object.values(index.entries).filter((e) => e.type === 'story' && (!filters.length || filters.some((f) => e.id.includes(f) || e.title.toLowerCase().includes(f))));
if (!stories.length) fail(`No stories match ${filters.join(', ') || '(all)'}.`);

const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', ...(flag('best-practice') ? ['best-practice'] : [])];
let browser;
try { browser = await playwright.chromium.launch(); } catch (e) { fail(`Could not start Chromium (${e.message.split('\n')[0]}). Install it with: pnpm exec playwright install chromium (in ${settings.storybookApp}).`); }
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });

async function render(page, id, theme) {
  await page.goto(`${base}/iframe.html?id=${encodeURIComponent(id)}&viewMode=story&globals=theme:${theme}`, { waitUntil: 'load' });
  await page.waitForFunction(() => document.body.classList.contains('sb-show-main') || document.body.classList.contains('sb-show-errordisplay'), null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(400); // let play functions and transitions settle
  return page.evaluate(() => (document.body.classList.contains('sb-show-errordisplay') ? document.querySelector('#error-message')?.textContent?.trim() || 'render error' : null));
}

async function keyboardWalk(page) {
  // Start from a focusable sentinel at the top of the page: blur() alone keeps the browser's focus starting point.
  await page.evaluate(() => {
    const start = document.createElement('div');
    start.tabIndex = -1;
    start.id = '__a11y_scan_start';
    document.body.prepend(start);
    start.focus();
  });
  const stops = [];
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press('Tab');
    const stop = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      // A visible focus style: something about the element or a close ancestor (a wrapper that draws the ring via
      // :focus-within) looks different focused than blurred. Re-focusing keeps :focus-visible after keyboard use.
      const look = () => { const out = []; for (let n = el, i = 0; n && n !== document.body && i < 4; n = n.parentElement, i++) { const c = getComputedStyle(n); out.push([c.outlineStyle, c.outlineWidth, c.outlineColor, c.boxShadow, c.borderColor, c.backgroundColor, c.textDecorationLine].join('|')); } return out.join('#'); };
      const focused = look();
      el.blur();
      const blurred = look();
      el.focus();
      const ring = focused !== blurred;
      const name = el.getAttribute('aria-label') || (el.getAttribute('aria-labelledby') && document.getElementById(el.getAttribute('aria-labelledby'))?.textContent) || el.textContent || el.getAttribute('title') || el.getAttribute('placeholder') || '';
      if (el.id === '__a11y_scan_start') return null;
      el.dataset.a11yScanStop ??= String(document.querySelectorAll('[data-a11y-scan-stop]').length);
      const key = el.dataset.a11yScanStop;
      return { key, tag: el.tagName.toLowerCase(), role: el.getAttribute('role') || '', name: name.trim().replace(/\s+/g, ' ').slice(0, 60), ring: Boolean(ring), tabindex: el.getAttribute('tabindex') };
    });
    if (!stop) break; // focus left the story
    if (stops.length && stops[0].key === stop.key) break; // wrapped round to the first stop
    if (stops.some((s) => s.key === stop.key)) { stops.push({ ...stop, trap: true }); break; }
    stops.push(stop);
  }
  return stops;
}

const results = [];
const queue = stories.flatMap((s) => themes.map((theme) => ({ s, theme })));
async function worker() {
  const page = await context.newPage();
  for (let job = queue.shift(); job; job = queue.shift()) {
    const { s, theme } = job;
    const r = { id: s.id, title: s.title, story: s.name, theme, violations: [], error: null, keyboard: null };
    try {
      r.error = await render(page, s.id, theme);
      if (!r.error) {
        await page.addScriptTag({ path: axePath });
        r.violations = await page.evaluate(async (runTags) => {
          const out = await window.axe.run(document, { runOnly: { type: 'tag', values: runTags } });
          return out.violations.map((v) => ({ rule: v.id, impact: v.impact, help: v.help, helpUrl: v.helpUrl, targets: v.nodes.slice(0, 3).map((n) => n.target.join(' ')), count: v.nodes.length }));
        }, tags);
        if (flag('keyboard') && theme === themes[0]) r.keyboard = await keyboardWalk(page);
      }
    } catch (e) { r.error = e.message.split('\n')[0]; }
    results.push(r);
  }
  await page.close();
}
await Promise.all(Array.from({ length: Math.min(4, queue.length) }, worker));
await browser.close();

results.sort((a, b) => a.id.localeCompare(b.id) || a.theme.localeCompare(b.theme));
const order = { critical: 0, serious: 1, moderate: 2, minor: 3 };
const byRule = new Map();
for (const r of results) for (const v of r.violations) {
  const e = byRule.get(v.rule) ?? { rule: v.rule, impact: v.impact, help: v.help, helpUrl: v.helpUrl, stories: [] };
  e.stories.push({ id: r.id, theme: r.theme, count: v.count, targets: v.targets });
  byRule.set(v.rule, e);
}
const rules = [...byRule.values()].sort((a, b) => (order[a.impact] ?? 9) - (order[b.impact] ?? 9) || b.stories.length - a.stories.length);
const kb = results.filter((r) => r.keyboard).map((r) => ({ id: r.id, stops: r.keyboard, noRing: r.keyboard.filter((s) => !s.ring), trap: r.keyboard.some((s) => s.trap), positiveTabindex: r.keyboard.filter((s) => Number(s.tabindex) > 0) }));
const errors = results.filter((r) => r.error);
const summary = { storybook: base, stories: stories.length, themes, runs: results.length, rulesBroken: rules.length, cleanStories: stories.filter((s) => results.every((r) => r.id !== s.id || (!r.violations.length && !r.error))).length };

if (asJson) {
  console.log(JSON.stringify({ summary, rules, keyboard: kb, errors: errors.map(({ id, theme, error }) => ({ id, theme, error })) }, null, 2));
} else {
  console.log(`Accessibility scan: ${summary.stories} stories × ${themes.join('/')} (${summary.runs} runs), axe tags ${tags.join(', ')}.`);
  console.log(`${summary.cleanStories} of ${summary.stories} stories have no violations in any theme.`);
  for (const e of rules) {
    console.log(`\n✗ [${e.impact}] ${e.rule}: ${e.help} (${e.stories.length} run${e.stories.length === 1 ? '' : 's'})\n  ${e.helpUrl}`);
    for (const s of e.stories) console.log(`  - ${s.id} (${s.theme}): ${s.count} node${s.count === 1 ? '' : 's'}, e.g. ${s.targets[0]}`);
  }
  if (flag('keyboard')) {
    console.log('\nKeyboard walk (Tab from the top of each story):');
    for (const k of kb) {
      const problems = [k.trap && 'focus trap', k.noRing.length && `${k.noRing.length} stop(s) without a visible focus style: ${k.noRing.map((s) => `${s.tag}${s.role ? `[${s.role}]` : ''} "${s.name}"`).join(', ')}`, k.positiveTabindex.length && 'positive tabindex'].filter(Boolean);
      console.log(`  ${problems.length ? '✗' : '✓'} ${k.id}: ${k.stops.length} stop(s)${problems.length ? ` — ${problems.join('; ')}` : ''}`);
    }
  }
  if (errors.length) { console.log(`\nCould not scan ${errors.length} run(s):`); for (const r of errors) console.log(`  - ${r.id} (${r.theme}): ${r.error}`); }
  console.log(`\n${rules.length} rule${rules.length === 1 ? '' : 's'} broken.`);
}
