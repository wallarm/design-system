# General Coding Standards

## TypeScript

- Strict mode is enforced — no `any`
- Use `type` imports for type-only imports: `import type { FC } from 'react'`
- Prefer `interface` for props, `type` for unions and intersections
- Use `satisfies` for type narrowing without widening

## Imports

- Use path aliases where configured
- Group imports: 1) React/external 2) Internal packages 3) Relative
- Oxfmt handles import sorting — do not manually sort

## Naming

- Components: `PascalCase`
- Files: Match the primary export name (`Button.tsx`, `useTheme.ts`)
- Types/Interfaces: `PascalCase` with descriptive suffix (`ButtonProps`, `AlertColor`)
- Hooks: `camelCase` starting with `use` (`useTheme`, `useTour`)
- Utilities: `camelCase` (`cn`, `formatValue`)
- Constants: `UPPER_SNAKE_CASE` for true constants, `camelCase` for config objects
- CSS classes: Use Tailwind utilities, never custom CSS class names

## Formatting

- Oxfmt handles formatting — do not argue about style
- Run `pnpm lint:fix` to auto-fix issues
- Single quotes, semicolons required, trailing commas (shared `@wallarm-org/oxfmt-config`, spread into each package's `oxfmt.config.mts`)

## Linting

- Oxlint rules live in the shared `@wallarm-org/oxlint-config` (`packages/configs/oxlint-config`); each app or package extends it in its own `oxlint.config.mts` and overrides only what is its own; `pnpm lint` fails on any error or warning (`--deny-warnings`) and on stale suppressions
- When a diagnostic is wrong for a recurring pattern, tune or disable the rule with a one-line reason: in the shared config when it holds everywhere, in the package's config when it is local
- Use `// oxlint-disable-next-line <rule> -- <reason>` only for a one-off exception; `wds/disable-needs-reason` fails a directive without ` -- <reason>`
- Debt that cannot be fixed at once (type casts `as` / `!`, `useMemo` / `useCallback`) is ratcheted: `pnpm lint:ratchet` (rules in `oxlint.ratchet.config.mts`, counts per file in `lint-ratchet.json`) fails when a count grows or a new file has one, and when one drops until `pnpm lint:ratchet --update` locks it in
- A house rule that can be checked from the AST becomes a rule in the local `wds` plugin (`packages/configs/oxlint-config/wds.mjs`) with a `RuleTester` case in `wds.test.mjs`

## Git

- Conventional commits are enforced by commitlint
- PR titles must follow conventional commit format
- Use `pnpm commit` for guided commit creation
