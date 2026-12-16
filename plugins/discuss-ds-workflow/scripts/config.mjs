#!/usr/bin/env node
// Prints one setting for the design-system workflow, from the app's .claude/ds-workflow.json over the defaults.
// Usage: node config.mjs <key>   (run from the app's root). Arrays print comma-separated; missing values print nothing.
import fs from 'node:fs';
const defaults = {
  package: '@discuss-ds/ui',
  repo: 'TamyresLucas/Discuss-UI-Storybook',
  packageDir: 'packages/ui',
  tracker: '.context/COMPONENT_STATUS.md',
  storybookApp: 'apps/storybook',
  checkout: '',
  componentsDir: 'src/components',
  appSrc: 'src',
  productWords: [],
  devServer: 'dev',
  deploy: '',
  changelog: '',
  autoMergeLowRisk: false,
  autoFollowThrough: false,
  notes: '',
  releaseBranch: 'changeset-release/main',
  releaseWorkflow: 'Release',
  mergeWorkflow: 'Merge when ready',
  branchMaxAgeDays: 3,
};
const file = '.claude/ds-workflow.json';
const own = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
const key = process.argv[2];
if (key === '--all') { console.log(JSON.stringify({ ...defaults, ...own, _file: fs.existsSync(file) ? file : null }, null, 2)); process.exit(0); }
const v = { ...defaults, ...own }[key];
if (v === undefined) { console.error(`unknown setting: ${key}`); process.exit(2); }
console.log(Array.isArray(v) ? v.join(',') : String(v));
