import assert from 'node:assert/strict';
import { test } from 'node:test';

import { rewriteImports } from './rewrite-imports.ts';

test('rewriteImports maps ./src/kernel/dev.ts to ./dist/kernel/dev.js under each condition', () => {
  assert.deepEqual(
    rewriteImports({
      '#dev': { development: './src/kernel/dev.ts', default: './src/kernel/devStub.ts' },
      '#x': './src/x/Part.tsx',
      '#ext': 'some-package',
    }),
    {
      '#dev': { development: './dist/kernel/dev.js', default: './dist/kernel/devStub.js' },
      '#x': './dist/x/Part.js',
      '#ext': 'some-package',
    },
  );
});
