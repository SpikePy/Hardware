#!/usr/bin/env node
/**
 * Syncs README.md and desktop-tuning.md into the static js/data.js bundle.
 * Run this whenever README.md or desktop-tuning.md changes (also executed
 * automatically in .github/workflows/pages.yml before deploying to GitHub Pages).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildHardwareModel, parseTuningMarkdown } from '../js/parser.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const readmePath = path.join(rootDir, 'README.md');
const rawReadme = fs.readFileSync(readmePath, 'utf8');
const hardwareModel = buildHardwareModel(rawReadme);

let tuningData = null;
const tuningRel = hardwareModel.desktop?.tuningLink;
if (tuningRel) {
  const tuningPath = path.join(rootDir, tuningRel);
  if (fs.existsSync(tuningPath)) {
    tuningData = parseTuningMarkdown(fs.readFileSync(tuningPath, 'utf8'));
  }
}

const outPath = path.join(rootDir, 'js', 'data.js');
const banner = `// AUTO-GENERATED from README.md and desktop-tuning.md by scripts/sync-data.mjs\n// Do not edit manually — update README.md / desktop-tuning.md and run: node scripts/sync-data.mjs\n\n`;

const output =
  banner +
  `window.__HARDWARE_DATA__ = {\n` +
  `  RAW_README: ${JSON.stringify(rawReadme)},\n` +
  `  HARDWARE_MODEL: ${JSON.stringify(hardwareModel, null, 2)},\n` +
  `  TUNING_DATA: ${JSON.stringify(tuningData, null, 2)},\n` +
  `};\n`;

fs.writeFileSync(outPath, output, 'utf8');
console.log(
  `Synced ${path.relative(rootDir, outPath)} (${hardwareModel.counts} items, ${hardwareModel.software.length} software entries)`
);
