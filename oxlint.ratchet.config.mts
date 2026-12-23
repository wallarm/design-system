import { base } from '@wallarm-org/oxlint-config';
import { defineConfig } from 'oxlint';

/**
 * Debt that may only shrink (`pnpm lint:ratchet`, baseline in lint-ratchet.json). Run alone with
 * `-c`: only these rules, over the whole repository.
 */
export default defineConfig({
  plugins: ['typescript'],
  categories: { correctness: 'off' },
  ignorePatterns: [
    ...base.ignorePatterns,
    'packages/design-system/src/components/CodeEditor/engine/languages/http/parser.ts',
    'packages/design-system/src/components/CodeEditor/engine/languages/http/parser.terms.ts',
  ],
  rules: {
    // React Compiler memoizes: no hand memoization (CLAUDE.md, Performance).
    'no-restricted-imports': [
      'error',
      {
        paths: [
          {
            name: 'react',
            importNames: ['useMemo', 'useCallback'],
            message: 'React Compiler memoizes; drop the hand memoization.',
          },
        ],
      },
    ],
    // No type casts: narrow with a type guard, `satisfies` or a better type.
    'typescript/consistent-type-assertions': ['error', { assertionStyle: 'never' }],
    'typescript/no-non-null-assertion': 'error',
  },
});
