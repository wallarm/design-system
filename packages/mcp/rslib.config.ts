import { readFileSync } from 'node:fs';

import { defineConfig } from '@rslib/core';

// Behaviors is private (unpublished) until its first release. A released MCP must not send
// consumers to a package they can't install, nor ship its Apache-2.0 text under MCP's MIT, so the
// snapshot is bundled only once behaviors is publishable. In this repo the server finds behaviors
// in packages/* either way.
const behaviorsPublishable = !JSON.parse(
  readFileSync(new URL('../behaviors/package.json', import.meta.url), 'utf-8'),
).private;

export default defineConfig({
  lib: [
    {
      format: 'esm',
      bundle: true,
      dts: false,
      banner: {
        js: '#!/usr/bin/env node',
      },
    },
  ],
  output: {
    target: 'node',
    externals: [/^node:/],
    // Fallback snapshot for projects where the server can't find an installed design system.
    copy: [
      { from: '../design-system/dist/metadata/components.json', to: 'metadata/' },
      { from: '../design-system/dist/metadata/guidelines.json', to: 'metadata/' },
      // Behaviors snapshot, its wallarm-ui skill and the notices for its Apache-2.0 ported text.
      ...(behaviorsPublishable
        ? [
            { from: '../behaviors/dist/metadata/behaviors.json', to: 'metadata/' },
            { from: '../behaviors/skills/wallarm-ui', to: 'metadata/skills/wallarm-ui' },
            { from: '../behaviors/THIRD_PARTY_NOTICES.md', to: 'metadata/' },
          ]
        : []),
    ],
  },
  source: {
    entry: {
      index: './src/index.ts',
    },
    tsconfigPath: './tsconfig.json',
  },
  tools: {
    rspack: {
      // `rules.md?raw` (bundled fallback guidelines digest) is inlined as a string.
      module: { rules: [{ test: /\.md$/, resourceQuery: /raw/, type: 'asset/source' }] },
    },
  },
});
