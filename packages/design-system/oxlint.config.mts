import { base, tailwind } from '@wallarm-org/oxlint-config';
import { defineConfig } from 'oxlint';

export default defineConfig({
  extends: [
    base,
    tailwind({
      cwd: import.meta.dirname,
      entryPoint: '.storybook/preview.css',
      // These classes come from unlayered CSS; detection only covers @layer components.
      ignore: [
        '^sb-(annotation(-alt)?|unstyled)$',
        '^docs-frame-(rule|muted)$',
        '^lg-(frame|mesh|blob)$',
        '^animate-skeleton$',
      ],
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
    // HoverCard guide (Focus): a plain-text trigger takes tabIndex={0} to open from the keyboard.
    {
      files: ['src/components/HoverCard/HoverCard.stories.tsx'],
      rules: { 'jsx-a11y/no-noninteractive-tabindex': 'off' },
    },
  ],
});
