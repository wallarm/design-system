import { defineConfig } from 'oxfmt';

/**
 * Shared Oxfmt baseline. Every app and package has an `oxfmt.config.mts` that spreads it and
 * overrides only what is its own (Oxfmt uses the nearest config and has no `extends`). Extend
 * `ignorePatterns` as `[...base.ignorePatterns, 'local/**']`: a spread key replaces, not merges.
 */
export const base = defineConfig({
  printWidth: 100,
  tabWidth: 2,
  singleQuote: true,
  jsxSingleQuote: true,
  arrowParens: 'avoid',
  embeddedLanguageFormatting: 'off',
  sortImports: {
    customGroups: [{ groupName: 'react', elementNamePattern: ['react', 'react/**'] }],
    groups: [
      'react',
      'builtin',
      'external',
      ['internal', 'subpath'],
      ['parent', 'sibling', 'index'],
      'style',
      'unknown',
    ],
  },
  overrides: [{ files: ['**/*.css'], options: { tabWidth: 4 } }],
  ignorePatterns: [
    '**/node_modules/**',
    '**/dist/**',
    '**/build/**',
    '**/__fixtures__/**',
    '**/storybook-static/**',
    '**/*.gen.ts',
    '**/playwright-report/**',
    '**/test-results/**',
    '**/coverage/**',
    '**/doc_build/**',
    '**/doc_build_local/**',
    '**/.rspress/**',
    '**/.claude-design/**',
    '**/*.md',
    '**/*.mdx',
    '**/*.yaml',
    '**/*.yml',
    '**/*.toml',
    '**/*.html',
    '**/*.svg',
    '**/CHANGELOG*',
  ],
  // One class order everywhere: the design system's stylesheet holds the tokens every app uses.
  sortTailwindcss: {
    stylesheet: `${import.meta.dirname}/../../design-system/.storybook/preview.css`,
    functions: ['cn', 'clsx', 'cva', 'twMerge'],
  },
});
