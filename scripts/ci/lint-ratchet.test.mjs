import assert from 'node:assert/strict';
import { test } from 'node:test';

import { compare, countDiagnostics } from './lint-ratchet.mjs';

test('counts diagnostics per file and rule, sorted', () => {
  const counts = countDiagnostics([
    { filename: 'b.ts', code: 'typescript(no-non-null-assertion)' },
    { filename: 'a.ts', code: 'eslint(no-restricted-imports)' },
    { filename: 'b.ts', code: 'typescript(no-non-null-assertion)' },
  ]);
  assert.deepEqual(counts, {
    'a.ts': { 'eslint(no-restricted-imports)': 1 },
    'b.ts': { 'typescript(no-non-null-assertion)': 2 },
  });
  assert.deepEqual(Object.keys(counts), ['a.ts', 'b.ts']);
});

test('unchanged debt neither grows nor shrinks', () => {
  const counts = { 'a.ts': { rule: 2 } };
  assert.deepEqual(compare(counts, counts), { grew: [], shrank: [] });
});

test('a new hit in a listed file or in a new file grows', () => {
  const { grew } = compare({ 'a.ts': { rule: 1 } }, { 'a.ts': { rule: 2 }, 'new.ts': { rule: 1 } });
  assert.deepEqual(grew, [
    { file: 'a.ts', rule: 'rule', was: 1, now: 2 },
    { file: 'new.ts', rule: 'rule', was: 0, now: 1 },
  ]);
});

test('a fixed hit or a deleted file shrinks', () => {
  const { grew, shrank } = compare(
    { 'a.ts': { rule: 2 }, 'gone.ts': { rule: 1 } },
    { 'a.ts': { rule: 1 } },
  );
  assert.deepEqual(grew, []);
  assert.deepEqual(shrank, [
    { file: 'a.ts', rule: 'rule', was: 2, now: 1 },
    { file: 'gone.ts', rule: 'rule', was: 1, now: 0 },
  ]);
});
