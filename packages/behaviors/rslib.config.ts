import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import type { RsbuildPlugin } from '@rsbuild/core';
import { pluginReact } from '@rsbuild/plugin-react';
import { defineConfig } from '@rslib/core';

import { BANNER } from './scripts/banner';

// rslib's minifier keeps `@__PURE__` and legal `/*!` comments only, so a factory's declaration is
// marked `/*! @__NO_SIDE_EFFECTS__ */` and turned back into a plain annotation once minified: a
// consumer's bundler then drops an unused primitive or part set. Declarations drop it: it means
// nothing to types.
const NO_SIDE_EFFECTS = '/*! @__NO_SIDE_EFFECTS__ */';
const noSideEffects: RsbuildPlugin = {
  name: 'no-side-effects',
  setup(api) {
    api.processAssets({ stage: 'dev-tooling' }, ({ assets, compilation, sources }) => {
      for (const [name, asset] of Object.entries(assets)) {
        const code = asset.source().toString();
        if (!name.endsWith('.js') || !code.includes(NO_SIDE_EFFECTS)) continue;
        const plain = code.replaceAll(NO_SIDE_EFFECTS, '/* @__NO_SIDE_EFFECTS__ */');
        compilation.updateAsset(name, new sources.RawSource(plain));
      }
    });
    // After the dts plugin's own `pre` handler, which waits for the declarations to be written.
    api.onAfterBuild({
      order: 'post',
      handler: () => {
        const dist = api.context.distPath;
        for (const file of readdirSync(dist, { recursive: true, encoding: 'utf8' })) {
          if (!file.endsWith('.d.ts')) continue;
          const code = readFileSync(path.join(dist, file), 'utf8');
          if (code.includes(NO_SIDE_EFFECTS)) {
            writeFileSync(path.join(dist, file), code.replaceAll(`${NO_SIDE_EFFECTS} `, ''));
          }
        }
      },
    });
  },
};

export default defineConfig({
  lib: [{ format: 'esm', bundle: false, dts: true, banner: { js: BANNER, dts: BANNER } }],
  // Keep `#dev` as written: the consumer's bundler picks dev.js or devStub.js by condition.
  output: {
    target: 'web',
    externals: ['#dev'],
    legalComments: 'inline',
    copy: [{ from: './src/layer.css', to: 'layer.css' }],
  },
  plugins: [pluginReact({ reactCompiler: true }), noSideEffects],
  source: {
    entry: {
      index: ['./src/**/*.{ts,tsx}', '!./src/**/*.test.*', '!./src/tests/**', '!./src/contract/**'],
    },
    tsconfigPath: './tsconfig.build.json',
  },
});
