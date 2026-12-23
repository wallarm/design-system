import { base, designSystemClasses, tailwind } from '@wallarm-org/oxlint-config';
import { defineConfig } from 'oxlint';

export default defineConfig({
  ignorePatterns: base.ignorePatterns,
  extends: [
    base,
    tailwind({
      cwd: `${import.meta.dirname}/../../packages/design-system`,
      entryPoint: '.storybook/preview.css',
      ignore: designSystemClasses,
    }),
  ],
});
