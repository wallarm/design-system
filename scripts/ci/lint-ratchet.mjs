#!/usr/bin/env node
/**
 * Lint debt that may only shrink. Runs oxlint with oxlint.ratchet.config.mts and compares the
 * count per file and rule with lint-ratchet.json:
 * - more than the baseline (or any in a file not listed) fails;
 * - fewer fails too, so the drop is locked in: run `pnpm lint:ratchet --update` and commit it.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const BASELINE = path.join(ROOT, 'lint-ratchet.json');

const byCodeUnit = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/** Counts diagnostics per file and rule, keys sorted for a stable baseline. */
export const countDiagnostics = diagnostics => {
  const counts = {};
  for (const { filename, code } of diagnostics) {
    counts[filename] ??= {};
    counts[filename][code] = (counts[filename][code] ?? 0) + 1;
  }
  return Object.fromEntries(
    Object.keys(counts)
      .sort(byCodeUnit)
      .map(file => [
        file,
        Object.fromEntries(Object.entries(counts[file]).sort(([a], [b]) => byCodeUnit(a, b))),
      ]),
  );
};

/** Compares current counts with the baseline: what grew and what shrank. */
export const compare = (baseline, current) => {
  const grew = [];
  const shrank = [];
  const files = new Set([...Object.keys(baseline), ...Object.keys(current)]);
  for (const file of files) {
    const rules = new Set([
      ...Object.keys(baseline[file] ?? {}),
      ...Object.keys(current[file] ?? {}),
    ]);
    for (const rule of rules) {
      const was = baseline[file]?.[rule] ?? 0;
      const now = current[file]?.[rule] ?? 0;
      if (now > was) grew.push({ file, rule, was, now });
      else if (now < was) shrank.push({ file, rule, was, now });
    }
  }
  return { grew, shrank };
};

const lint = () => {
  try {
    // The binary itself: `pnpm exec` may print warnings on stdout ahead of the JSON.
    return execFileSync(
      path.join(ROOT, 'node_modules/.bin/oxlint'),
      ['-c', 'oxlint.ratchet.config.mts', '-f', 'json', '.'],
      {
        cwd: ROOT,
        encoding: 'utf8',
        maxBuffer: 64 * 1024 * 1024,
        stdio: ['ignore', 'pipe', 'inherit'],
      },
    );
  } catch (error) {
    // oxlint exits 1 when it reports errors; its JSON is still on stdout.
    if (typeof error.stdout === 'string' && error.stdout.includes('{')) return error.stdout;
    throw error;
  }
};

const main = () => {
  const stdout = lint();
  const current = countDiagnostics(JSON.parse(stdout.slice(stdout.indexOf('{'))).diagnostics);

  if (process.argv.includes('--update')) {
    writeFileSync(BASELINE, `${JSON.stringify(current, null, 2)}\n`);
    console.log(`lint-ratchet.json updated.`);
    return;
  }

  const baseline = JSON.parse(readFileSync(BASELINE, 'utf8'));
  const { grew, shrank } = compare(baseline, current);
  for (const { file, rule, was, now } of grew) {
    console.error(`${file}: ${rule} ${was} → ${now}`);
  }
  if (grew.length) {
    console.error(
      `\nLint debt grew (rules in oxlint.ratchet.config.mts): fix the new hits above; see \`pnpm exec oxlint -c oxlint.ratchet.config.mts <file>\`.`,
    );
    process.exitCode = 1;
    return;
  }
  if (shrank.length) {
    console.error(
      `Lint debt shrank in ${shrank.length} place(s). Lock it in: pnpm lint:ratchet --update, and commit lint-ratchet.json.`,
    );
    process.exitCode = 1;
    return;
  }
  console.log('Lint debt unchanged.');
};

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
