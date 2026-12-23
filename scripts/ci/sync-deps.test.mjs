import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { test } from 'node:test';

import { alignVersions, lockedVersions, readManifest } from './sync-deps.mjs';

test('the dependency PR includes the exact pins required by Ark, Shiki and Storybook', () => {
  const pkg = readManifest();
  assert.deepEqual(
    pkg,
    alignVersions(pkg, lockedVersions()),
    'Run pnpm deps:sync and commit both files',
  );
});

test('sync corrects pins in either direction and preserves catalog and peer ranges', () => {
  const pkg = {
    dependencies: { '@zag-js/react': '1.0.1', '@zag-js/dismissable': '1.0.3', shiki: '2.0.0' },
    devDependencies: {
      '@shikijs/types': '1.9.0',
      storybook: 'catalog:',
      '@storybook/addon-docs': '10.0.1',
      '@storybook/addon-themes': '10.0.0',
    },
    peerDependencies: { react: '^19.0.0' },
  };
  const versions = { zag: '1.0.2', shikiTypes: '2.0.0', storybook: '11.0.0' };
  const next = alignVersions(pkg, versions);
  assert.deepEqual(next, {
    dependencies: { '@zag-js/react': '1.0.2', '@zag-js/dismissable': '1.0.2', shiki: '2.0.0' },
    devDependencies: {
      '@shikijs/types': '2.0.0',
      storybook: 'catalog:',
      '@storybook/addon-docs': '11.0.0',
      '@storybook/addon-themes': '11.0.0',
    },
    peerDependencies: { react: '^19.0.0' },
  });
  assert.deepEqual(alignVersions(next, versions), next);
});

test('the Docker image matches the installed Playwright runner', () => {
  const version = execFileSync('bash', ['scripts/ci/playwright-version.sh'], { encoding: 'utf8' });
  assert.equal(
    version.trim(),
    createRequire(import.meta.url)('@playwright/test/package.json').version,
  );
});
