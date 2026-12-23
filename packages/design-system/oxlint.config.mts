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
  rules: { 'wds/no-template-classname': 'error' },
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
    // Stories may paint demo backdrops and colors with the raw palette.
    {
      files: ['**/*.stories.tsx'],
      rules: { 'better-tailwindcss/no-restricted-classes': 'off' },
    },
    // Raw palette colors kept on purpose or awaiting a decision; each file is a known exception.
    {
      files: [
        // bg-{blue,green,red,…}-500/16: chart series fills, same hues as Chart/lib/chartPalette.ts
        'src/components/BarList/classes.ts',
        // hover:/active:text-slate-700 on the muted variant
        'src/components/Link/classes.ts',
      ],
      rules: { 'better-tailwindcss/no-restricted-classes': 'off' },
    },
    // HoverCard guide (Focus): a plain-text trigger takes tabIndex={0} to open from the keyboard.
    {
      files: ['src/components/HoverCard/HoverCard.stories.tsx'],
      rules: { 'jsx-a11y/no-noninteractive-tabindex': 'off' },
    },
  ],
});
