import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { formatSummary, planFor } from './check-component.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));

test('planFor finds the owning package, its sibling tests and compiler:audit', () => {
  const plan = planFor('packages/design-system/src/lab/Dialog/ConfirmHost.tsx', root);
  assert.equal(plan.pkgName, '@wallarm-org/design-system');
  assert.equal(plan.pkgDir, join(root, 'packages/design-system'));
  assert.ok(plan.tests.includes('src/lab/Dialog/ConfirmHost.test.tsx'));
  assert.ok(plan.tests.includes('src/lab/Dialog/Dialog.test.tsx'));
  const audit = plan.steps.find(step => step.name === 'compiler:audit');
  assert.deepEqual(audit.cmd, ['pnpm', '--filter', '@wallarm-org/design-system', 'compiler:audit']);
  const biome = plan.steps.find(step => step.name === 'biome');
  assert.deepEqual(biome.cmd, [
    'pnpm',
    'exec',
    'biome',
    'check',
    'packages/design-system/src/lab/Dialog/ConfirmHost.tsx',
  ]);
});

test('planFor runs only the tests that call checkComponent(', () => {
  const plan = planFor('packages/behaviors/src/testing/checkComponent.ts', root);
  assert.equal(plan.pkgName, '@wallarm-org/behaviors');
  assert.deepEqual(plan.steps[0], {
    name: 'checkComponent',
    cmd: [
      'pnpm',
      '--filter',
      '@wallarm-org/behaviors',
      'exec',
      'rstest',
      'run',
      'src/testing/checkComponent.test.tsx',
    ],
  });
});

test('a file whose tests never call checkComponent( gets no checkComponent command', t => {
  const dir = mkdtempSync(join(tmpdir(), 'check-component-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: 'fixture', scripts: {} }));
  mkdirSync(join(dir, 'src'));
  writeFileSync(join(dir, 'src/Thing.tsx'), 'export const Thing = 1;\n');
  writeFileSync(join(dir, 'src/Thing.test.tsx'), "test('renders', () => {});\n");
  const plan = planFor(join(dir, 'src/Thing.tsx'), dir);
  assert.deepEqual(plan.tests, ['src/Thing.test.tsx']);
  assert.deepEqual(plan.steps[0], {
    name: 'checkComponent',
    cmd: null,
    why: 'no test calls checkComponent',
  });
  assert.deepEqual(
    plan.steps.find(step => step.name === 'compiler:audit'),
    {
      name: 'compiler:audit',
      cmd: null,
      why: 'fixture has no compiler:audit script',
    },
  );
});

test('axe is always skipped until phase 4', () => {
  const plan = planFor('packages/behaviors/src/testing/checkComponent.ts', root);
  assert.deepEqual(plan.steps.at(-1), {
    name: 'axe',
    cmd: null,
    why: 'axe runs from phase 4 (X-06)',
  });
});

test('formatSummary prints one line per step and counts failures', () => {
  const results = [
    { name: 'checkComponent', status: 'pass', detail: '1 test file' },
    { name: 'compiler:audit', status: 'fail', detail: 'exit 1' },
    { name: 'biome', status: 'pass', detail: '' },
    { name: 'axe', status: 'skip', detail: 'axe runs from phase 4 (X-06)' },
  ];
  const lines = formatSummary(results).split('\n');
  assert.equal(lines.length, 5);
  assert.match(lines[0], /^PASS checkComponent/);
  assert.match(lines[1], /^FAIL compiler:audit/);
  assert.match(lines[3], /^SKIP axe/);
  assert.equal(lines[4], 'check:component: 1 failed');
  assert.equal(formatSummary(results.slice(2)).split('\n').at(-1), 'check:component: passed');
});
