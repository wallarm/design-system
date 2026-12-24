import { fileURLToPath } from 'node:url';

import betterTailwindcss from 'eslint-plugin-better-tailwindcss';
import { defineConfig, type OxlintConfig } from 'oxlint';

/**
 * Shared Oxlint baseline. Every app and package has an `oxlint.config.mts` that extends it
 * (`extends: [base]`) and overrides only what is its own; nested configs are not merged, so
 * a package without `extends` would lose every rule here.
 *
 * `extends` carries plugins, categories, rules, overrides and options, but not `env`,
 * `settings` or `ignorePatterns`: globals live in an override, Tailwind settings in rule
 * options, and each config lists `ignorePatterns: [...base.ignorePatterns, ...]` itself.
 */
export const base = defineConfig({
  plugins: ['typescript', 'unicorn', 'oxc', 'react', 'jsx-a11y', 'import'],
  // House rules no published plugin checks (./wds.mjs).
  jsPlugins: [{ name: 'wds', specifier: fileURLToPath(import.meta.resolve('./wds.mjs')) }],
  // Additional correctness checks are warnings; `pnpm lint` runs with --deny-warnings, so they fail CI too.
  categories: { correctness: 'warn' },
  // A suppression must keep earning its place; stale ones fail lint.
  options: { reportUnusedDisableDirectives: 'error' },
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
  ],
  rules: {
    'no-undef': 'error',
    'react/rules-of-hooks': 'error',
    'typescript/consistent-type-imports': [
      'error',
      {
        prefer: 'type-imports',
        fixStyle: 'inline-type-imports',
        disallowTypeAnnotations: false,
      },
    ],
    'import/no-duplicates': 'error',
    'import/no-cycle': 'warn',

    // TypeScript permits intentional type/value declaration merging.
    'no-redeclare': 'error',
    // Compiler bailouts are audited by `pnpm compiler:audit`, including deliberate 'use no memo'.
    'react/incompatible-library': 'off',
    // Static positional lists (skeletons, segments) are keyed by index on purpose.
    'react/no-array-index-key': 'off',
    // Components put ARIA roles on styled elements by design.
    'jsx-a11y/prefer-tag-over-role': 'off',
    // Safari/VoiceOver drops list semantics from `list-style: none` lists without role='list'.
    'jsx-a11y/no-redundant-roles': ['error', { ul: ['list'], ol: ['list'] }],
    // Pointer handlers mark a widget; key handlers on wrappers only see keys bubbling from
    // focusable children. Conditional `role={...}` is checked by the component's own tests.
    'jsx-a11y/no-static-element-interactions': [
      'warn',
      { allowExpressionValues: true, handlers: ['onClick', 'onMouseDown', 'onMouseUp'] },
    ],
    'jsx-a11y/no-noninteractive-element-interactions': [
      'warn',
      { handlers: ['onClick', 'onMouseDown', 'onMouseUp'] },
    ],

    // Readability: one obvious way to write common constructs.
    'arrow-body-style': 'error',
    curly: ['error', 'multi-line'],
    'default-case-last': 'error',
    'default-param-last': 'error',
    eqeqeq: ['error', 'always', { null: 'ignore' }],
    'no-console': ['error', { allow: ['warn', 'error'] }],
    'typescript/no-explicit-any': 'error',
    'wds/disable-needs-reason': 'error',
    // Type-aware (lint scripts pass --type-aware; needs oxlint-tsgolint).
    'typescript/no-floating-promises': 'error',
    'typescript/no-deprecated': 'error',
    // A `default` counts as handling the rest; only a switch without one must list every member.
    'typescript/switch-exhaustiveness-check': [
      'error',
      { considerDefaultExhaustiveForUnions: true },
    ],
    // React 19 and React Compiler: `ref` is a prop and memoization is the compiler's job.
    'no-restricted-imports': [
      'error',
      {
        paths: [
          {
            name: 'react',
            importNames: ['memo', 'forwardRef'],
            message: 'React Compiler memoizes and React 19 passes `ref` as a prop.',
          },
          {
            name: 'lucide-react',
            message: 'Use the design-system icons; a missing one is added to Figma first.',
          },
        ],
      },
    ],
    'no-else-return': 'error',
    'no-lone-blocks': 'error',
    'no-lonely-if': 'error',
    'no-param-reassign': 'error',
    'no-unneeded-ternary': 'error',
    'no-useless-computed-key': 'error',
    'no-useless-concat': 'error',
    'no-useless-constructor': 'error',
    'no-useless-rename': 'error',
    'no-useless-return': 'error',
    'unicorn/no-useless-undefined': [
      'error',
      { checkArguments: false, checkArrowFunctionBody: false },
    ],
    'no-var': 'error',
    'object-shorthand': 'error',
    'one-var': ['error', 'never'],
    'operator-assignment': 'error',
    'prefer-const': 'error',
    'prefer-exponentiation-operator': 'error',
    'prefer-rest-params': 'error',
    'prefer-template': 'error',
    yoda: 'error',
    'react/jsx-boolean-value': 'error',
    // Children stay free so `{'// text'}` can render without tripping jsx-no-comment-textnodes.
    'react/jsx-curly-brace-presence': ['error', { props: 'never', children: 'ignore' }],
    'react/jsx-fragments': 'error',
    'react/jsx-no-useless-fragment': ['error', { allowExpressions: true }],

    // Error-level rules carried over from Biome (including its restricted global names).
    'constructor-super': 'error',
    'dot-notation': 'error',
    'for-direction': 'error',
    'getter-return': 'error',
    'jsx-a11y/alt-text': 'error',
    'jsx-a11y/anchor-has-content': 'error',
    'jsx-a11y/anchor-is-valid': 'error',
    'jsx-a11y/aria-activedescendant-has-tabindex': 'error',
    'jsx-a11y/aria-props': 'error',
    'jsx-a11y/aria-proptypes': 'error',
    'jsx-a11y/aria-role': 'error',
    'jsx-a11y/aria-unsupported-elements': 'error',
    'jsx-a11y/heading-has-content': 'error',
    'jsx-a11y/html-has-lang': 'error',
    'jsx-a11y/iframe-has-title': 'error',
    'jsx-a11y/img-redundant-alt': 'error',
    'jsx-a11y/interactive-supports-focus': 'error',
    'jsx-a11y/lang': 'error',
    'jsx-a11y/no-access-key': 'error',
    'jsx-a11y/no-distracting-elements': 'error',
    'jsx-a11y/no-interactive-element-to-noninteractive-role': [
      'error',
      { td: ['cell'], tr: ['row'] },
    ],
    'jsx-a11y/no-noninteractive-element-to-interactive-role': 'error',
    'jsx-a11y/role-has-required-aria-props': 'error',
    'jsx-a11y/scope': 'error',
    'jsx-a11y/tabindex-no-positive': 'error',
    'no-async-promise-executor': 'error',
    'no-compare-neg-zero': 'error',
    'no-const-assign': 'error',
    'no-control-regex': 'error',
    'no-debugger': 'error',
    'no-dupe-class-members': 'error',
    'no-dupe-keys': 'error',
    'no-duplicate-case': 'error',
    'no-empty-character-class': 'error',
    'no-empty-pattern': 'error',
    'no-eval': 'error',
    'no-ex-assign': 'error',
    'no-extra-boolean-cast': 'error',
    'no-func-assign': 'error',
    'no-global-assign': 'error',
    'no-import-assign': 'error',
    'no-loss-of-precision': 'error',
    'no-misleading-character-class': 'error',
    'no-nonoctal-decimal-escape': 'error',
    'no-obj-calls': 'error',
    'no-restricted-globals': [
      'error',
      'isFinite',
      'isNaN',
      'addEventListener',
      'blur',
      'close',
      'closed',
      'confirm',
      'defaultStatus',
      'defaultstatus',
      'event',
      'external',
      'find',
      'focus',
      'frameElement',
      'frames',
      'history',
      'innerHeight',
      'innerWidth',
      'length',
      'location',
      'locationbar',
      'menubar',
      'moveBy',
      'moveTo',
      'name',
      'onblur',
      'onerror',
      'onfocus',
      'onload',
      'onresize',
      'onunload',
      'open',
      'opener',
      'opera',
      'outerHeight',
      'outerWidth',
      'pageXOffset',
      'pageYOffset',
      'parent',
      'print',
      'removeEventListener',
      'resizeBy',
      'resizeTo',
      'screen',
      'screenLeft',
      'screenTop',
      'screenX',
      'screenY',
      'scroll',
      'scrollbars',
      'scrollBy',
      'scrollTo',
      'scrollX',
      'scrollY',
      'self',
      'status',
      'statusbar',
      'stop',
      'toolbar',
      'top',
    ],
    'no-self-assign': 'error',
    'no-setter-return': 'error',
    'no-shadow-restricted-names': 'error',
    'no-sparse-arrays': 'error',
    'no-this-before-super': 'error',
    'no-unreachable': 'error',
    'no-unsafe-finally': 'error',
    'no-unsafe-negation': 'error',
    'no-unused-labels': 'error',
    'no-use-before-define': ['error', { functions: false, classes: false, variables: false }],
    'no-useless-catch': 'error',
    'no-with': 'error',
    'react/button-has-type': 'error',
    'react/jsx-key': 'error',
    'react/jsx-no-duplicate-props': 'error',
    'react/no-children-prop': 'error',
    'react/no-danger-with-children': 'error',
    'react/void-dom-elements-no-children': 'error',
    'require-yield': 'error',
    'use-isnan': 'error',
    'valid-typeof': 'error',

    // Correctness and safety rules carried over from the Biome configuration.
    'default-case': 'error',
    'no-array-constructor': 'error',
    'no-case-declarations': 'error',
    'no-constructor-return': 'error',
    'no-empty': 'error',
    'no-extra-label': 'error',
    'no-fallthrough': 'error',
    'no-inner-declarations': 'error',
    'no-label-var': 'error',
    'no-new-wrappers': 'error',
    'no-new-native-nonconstructor': 'error',
    'no-prototype-builtins': 'error',
    'no-regex-spaces': 'error',
    'no-self-compare': 'error',
    'no-sequences': 'error',
    // `void promise` marks a deliberately unawaited call.
    'no-void': ['error', { allowAsStatement: true }],
    'prefer-numeric-literals': 'error',
    'prefer-regex-literals': 'error',
    'react/jsx-no-comment-textnodes': 'error',
    'react/jsx-no-target-blank': 'error',
    'react/no-danger': 'error',
  },
  overrides: [
    // Globals as an override, because `extends` does not carry a top-level `env`.
    { files: ['**/*'], env: { browser: true, node: true } },
    // Retain Biome's TypeScript button-type exception.
    { files: ['**/*.{ts,tsx}'], rules: { 'react/button-has-type': 'off' } },
    // CLIs and build scripts report progress on stdout; stories log demo events.
    {
      files: ['**/scripts/**', '**/*.stories.{ts,tsx}'],
      rules: { 'no-console': 'off' },
    },
    { files: ['**/*.d.ts'], rules: { 'no-unused-vars': 'off' } },
    // node:test and Rstest register tests by calling test()/describe(); their promise is the runner's.
    {
      files: ['**/*.{test,spec,e2e}.{ts,tsx,mts,mjs,js}'],
      rules: {
        'typescript/no-floating-promises': 'off',
        // Mock assertions (`expect(obj.method).toHaveBeenCalled()`) and natives saved to restore
        // later never call the method unbound.
        'typescript/unbound-method': 'off',
      },
    },
    // Code Connect's `figma.*` handle types are declared by the Figma CLI, not resolvable here.
    { files: ['**/*.figma.ts'], rules: { 'typescript/no-redundant-type-constituents': 'off' } },
    { files: ['**/*.{test,spec,e2e}.{ts,tsx}'], rules: { 'wds/no-data-slot-locator': 'error' } },
    { files: ['**/*.stories.{ts,tsx}'], rules: { 'wds/satisfies-meta': 'error' } },
    // Storybook render callbacks are component entry points.
    { files: ['**/*.stories.{ts,tsx,js,jsx,mjs,cjs}'], rules: { 'react/rules-of-hooks': 'off' } },
  ],
});

/** Unlayered classes of the design system's stylesheet: detection only covers @layer components. */
export const designSystemClasses = [
  '^sb-(annotation(-alt)?|unstyled)$',
  '^docs-frame-(rule|muted)$',
  '^lg-(frame|mesh|blob)$',
  '^animate-skeleton$',
];

/**
 * Raw palette colors (`bg-slate-100`, `hover:text-red-500/50`): components and pages use
 * semantic tokens (`bg-bg-*`, `text-text-*`, `border-border-*`) so themes follow.
 */
export const paletteColors = {
  pattern:
    '^(?:[^:]+:)*!?-?(?:bg|text|border(?:-[xytrbls])?|ring|ring-offset|outline|fill|stroke|from|via|to|divide|placeholder|caret|accent|decoration|shadow|inset-shadow)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\\d{2,3}(?:/\\d+)?!?$',
  message:
    'Raw palette color "$0": use a semantic token class (bg-bg-*, text-text-*, border-border-*).',
};

/** Motion recipes own timing; deliberately no autofix because properties and roles differ. */
export const motionClasses = [
  {
    pattern:
      '^(?:.*:)?!?(?:transition-all|animate-(?:in|out)|(?:fade|zoom)-(?:in|out)(?:-.+)?|slide-(?:in-from|out-to)-.+)!?$',
    message: 'Motion class "$0": use explicit transition properties and a theme/motion.css recipe.',
  },
  {
    pattern:
      '^(?:.*:)?!?(?:duration-(?:[0-9]+(?:\\.[0-9]+)?|\\[.+\\])|ease-\\[.+\\]|delay-[0-9]+(?:\\.[0-9]+)?)!?$',
    message: 'Motion timing "$0": use role-based duration and easing tokens from theme/motion.css.',
  },
  {
    pattern: '^.*(?:[0-9]+(?:\\.[0-9]+)?ms|cubic-bezier\\().*$',
    message: 'Literal motion timing in "$0": use theme/motion.css tokens.',
  },
];

interface TailwindOptions {
  /** Directory of the package whose Tailwind setup the classes are checked against. */
  cwd: string;
  /** Stylesheet that imports Tailwind and the design tokens, relative to `cwd`. */
  entryPoint: string;
  /** Classes defined outside `@layer components` (unlayered CSS), as anchored regexes. */
  ignore?: string[];
  /** Classes this package forbids (`better-tailwindcss/no-restricted-classes`). */
  restrict?: { pattern: string; message?: string; fix?: string }[];
}

/**
 * Tailwind class checks against the real v4 stylesheet: unknown, conflicting and dynamically
 * concatenated classes. Extend it after `base` in a package that renders Tailwind classes.
 */
export const tailwind = ({
  cwd,
  entryPoint,
  ignore = [],
  restrict = [],
}: TailwindOptions): OxlintConfig => {
  // Settings are not carried by `extends`, so every rule gets the stylesheet in its options.
  const stylesheet = { cwd, entryPoint, detectComponentClasses: true };
  return defineConfig({
    // Resolved here: a bare specifier would be looked up from the extending package's config.
    jsPlugins: [
      {
        name: 'better-tailwindcss',
        specifier: fileURLToPath(import.meta.resolve('eslint-plugin-better-tailwindcss')),
      },
    ],
    overrides: [
      {
        files: ['**/*.{js,jsx,ts,tsx}'],
        rules: {
          ...Object.fromEntries(
            Object.entries(betterTailwindcss.configs['correctness-warn'].rules).map(
              ([rule, level]) => [rule, [level, stylesheet]],
            ),
          ),
          'better-tailwindcss/no-unknown-classes': ['warn', { ...stylesheet, ignore }],
          'better-tailwindcss/no-restricted-classes': restrict.length
            ? ['error', { ...stylesheet, restrict }]
            : 'off',
        },
      },
      // Tests deliberately pass arbitrary class names to verify forwarding and merging.
      {
        files: ['**/*.{test,spec,e2e}.{ts,tsx,js,jsx}'],
        rules: { 'better-tailwindcss/no-unknown-classes': 'off' },
      },
    ],
  });
};
