import { base, designSystemClasses, paletteColors, tailwind } from '@wallarm-org/oxlint-config';
import { defineConfig } from 'oxlint';

export default defineConfig({
  extends: [
    base,
    tailwind({
      cwd: import.meta.dirname,
      entryPoint: '.storybook/preview.css',
      ignore: designSystemClasses,
      restrict: [paletteColors],
    }),
  ],
  ignorePatterns: [
    ...base.ignorePatterns,
    'src/components/CodeEditor/engine/languages/http/parser.ts',
    'src/components/CodeEditor/engine/languages/http/parser.terms.ts',
  ],
  overrides: [
    // The Figma parser requires separate type imports; inline specifiers are not supported.
    {
      files: ['**/*.figma.ts'],
      rules: {
        'typescript/consistent-type-imports': [
          'error',
          {
            prefer: 'type-imports',
            fixStyle: 'separate-type-imports',
            disallowTypeAnnotations: false,
          },
        ],
        'import/no-duplicates': ['error', { preferInline: false }],
      },
    },
    // BarList bar fills are the chart series palette (same hues as Chart/lib/chartPalette.ts); there are no series tokens.
    // Logo stories: the white styles need an always-dark backdrop and no theme-fixed dark surface token exists.
    {
      files: ['src/components/BarList/classes.ts', 'src/components/Logo/Logo.stories.tsx'],
      rules: { 'better-tailwindcss/no-restricted-classes': 'off' },
    },
    // HoverCard guide (Focus): a plain-text trigger takes tabIndex={0} to open from the keyboard.
    {
      files: ['src/components/HoverCard/HoverCard.stories.tsx'],
      rules: { 'jsx-a11y/no-noninteractive-tabindex': 'off' },
    },
  ],
});
