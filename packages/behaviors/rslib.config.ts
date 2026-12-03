import { pluginReact } from '@rsbuild/plugin-react';
import { defineConfig } from '@rslib/core';
import { BANNER } from './scripts/banner';

export default defineConfig({
  lib: [{ format: 'esm', bundle: false, dts: true, banner: { js: BANNER, dts: BANNER } }],
  output: { target: 'web' },
  plugins: [pluginReact({ reactCompiler: true })],
  source: {
    entry: {
      index: ['./src/**/*.{ts,tsx}', '!./src/**/*.test.*', '!./src/tests/**', '!./src/contract/**'],
    },
    tsconfigPath: './tsconfig.build.json',
  },
});
