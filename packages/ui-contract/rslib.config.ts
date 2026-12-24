import { defineConfig } from '@rslib/core';

export default defineConfig({
  lib: [{ format: 'esm', bundle: false, dts: true }],
  source: {
    entry: { index: ['./src/**/*.ts', '!./src/tests/**'] },
    tsconfigPath: './tsconfig.build.json',
  },
});
