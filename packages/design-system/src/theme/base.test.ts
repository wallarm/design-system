import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from '@rstest/core';

const theme = readFileSync(path.join(__dirname, 'index.css'), 'utf8');

describe('theme base styles', () => {
  it('sets inherited font smoothing on the zero-specificity root', () => {
    const root = theme.match(/^:where\(:root\)\s*\{([^}]*)\}/m)?.[1];

    expect(root).toBeDefined();
    expect(root).toMatch(/-webkit-font-smoothing:\s*antialiased\s*;/);
    expect(root).toMatch(/-moz-osx-font-smoothing:\s*grayscale\s*;/);
  });
});
