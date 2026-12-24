import {
  base,
  designSystemClasses,
  motionClasses,
  paletteColors,
  tailwind,
} from '@wallarm-org/oxlint-config';
import { defineConfig, type OxlintConfig } from 'oxlint';

const stylesheet = { cwd: import.meta.dirname, entryPoint: '.storybook/preview.css' };
const restrictedClasses = (restrict: typeof motionClasses) =>
  ['error', { ...stylesheet, restrict }] satisfies NonNullable<OxlintConfig['rules']>[string];

// May only shrink. These declarations are already tokenized or disable motion for accessibility.
export const motionExceptions = [
  'src/components/Checkmark/classes.ts', // Per-property lists of duration/ease token references.
  'src/components/SegmentedControl/classes.ts', // Zag inline transition needs a 0ms reduced-motion override.
  'src/components/Tabs/classes.ts', // Same Zag reduced-motion override as SegmentedControl.
];

export default defineConfig({
  extends: [
    base,
    tailwind({
      cwd: import.meta.dirname,
      entryPoint: '.storybook/preview.css',
      ignore: designSystemClasses,
      restrict: [paletteColors, ...motionClasses],
    }),
  ],
  ignorePatterns: [
    ...base.ignorePatterns,
    'src/components/CodeEditor/engine/languages/http/parser.ts',
    'src/components/CodeEditor/engine/languages/http/parser.terms.ts',
  ],
  rules: { 'wds/no-template-classname': 'error', 'wds/no-literal-motion': 'error' },
  overrides: [
    // Fixtures, docs examples and tests are not production motion implementations.
    {
      files: ['**/*.{test,spec,e2e,stories,figma}.{ts,tsx}', '**/stories/**'],
      rules: {
        'better-tailwindcss/no-restricted-classes': restrictedClasses([paletteColors]),
        'wds/no-literal-motion': 'off',
      },
    },
    {
      files: motionExceptions,
      rules: {
        // Timing exceptions still forbid transition-all and tw-animate utilities.
        'better-tailwindcss/no-restricted-classes': restrictedClasses([
          paletteColors,
          ...motionClasses.slice(0, 1),
        ]),
      },
    },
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
      rules: { 'better-tailwindcss/no-restricted-classes': restrictedClasses(motionClasses) },
    },
    // HoverCard guide (Focus): a plain-text trigger takes tabIndex={0} to open from the keyboard.
    {
      files: ['src/components/HoverCard/HoverCard.stories.tsx'],
      rules: { 'jsx-a11y/no-noninteractive-tabindex': 'off' },
    },
  ],
});
