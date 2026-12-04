import { pluginReact } from '@rsbuild/plugin-react';
import { defineConfig } from '@rslib/core';
import { BANNER } from './scripts/banner';

export default defineConfig({
  lib: [{ format: 'esm', bundle: false, dts: true, banner: { js: BANNER, dts: BANNER } }],
  // Keep `#dev` as written: the consumer's bundler picks dev.js or devStub.js by condition.
  output: {
    target: 'web',
    externals: ['#dev'],
    copy: [{ from: './src/layer.css', to: 'layer.css' }],
  },
  plugins: [pluginReact({ reactCompiler: true })],
  source: {
    entry: {
      index: ['./src/**/*.{ts,tsx}', '!./src/**/*.test.*', '!./src/tests/**', '!./src/contract/**'],
    },
    tsconfigPath: './tsconfig.build.json',
  },
});
