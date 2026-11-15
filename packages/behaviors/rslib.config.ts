import { pluginReact } from '@rsbuild/plugin-react';
import { defineConfig } from '@rslib/core';

export default defineConfig({
  lib: [{ format: 'esm', bundle: false, dts: true }],
  output: { target: 'web' },
  plugins: [pluginReact({ reactCompiler: true })],
  source: {
    entry: {
      index: [
        './src/**/*.{ts,tsx}',
        '!./src/**/*.test.*',
        '!./src/tests/**',
        '!./src/contract/**',
        '!./src/pilots/**',
      ],
    },
    tsconfigPath: './tsconfig.build.json',
  },
});
