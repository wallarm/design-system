# Component Development Rules

These rules apply when creating or modifying any component file in `packages/design-system/src/components/`.

The full step-by-step guide (file structure, examples, Storybook categories, checklist) is [`packages/design-system/docs/adding-components.md`](../../packages/design-system/docs/adding-components.md). This file keeps only the hard rules.

## Primitive Source

New DS components are built on `@wallarm-org/behaviors` and DS recipes once behaviors is published (see `packages/behaviors/README.md` → Publish checklist); until then they stay on Ark. Existing DS components stay on Ark until the swap; don't migrate them piecemeal. A component built outside `src/components` (the lab or a consumer repo) uses behaviors and recipes now, following the `wallarm-ui` skill. The skill: [`packages/behaviors/skills/wallarm-ui/SKILL.md`](../../packages/behaviors/skills/wallarm-ui/SKILL.md).

## Mandatory Patterns

Follow the [Motion foundation](../../packages/design-system/src/guidelines/foundations/motion.md) for role tokens, feedback, exits and reduced motion.

1. **CVA for variants** — Always use `class-variance-authority` for component variants. Keep the `cva()` definition in the component file; move it to a `classes.ts` file only when the styles are shared (several sub-components or files reuse the same recipe).

2. **`cn()` for className** — Always merge classes with `cn()` from `../../utils/cn`. Never use template literals for class concatenation.

3. **`data-slot` attribute** — Every component's root element must have `data-slot='component-name'` in kebab-case. It is a CSS hook only — tests locate elements by `data-testid` (see `test-id.md`), never by `data-slot`.

4. **`displayName`** — Set `ComponentName.displayName = 'ComponentName'` at the end of every component file.

5. **Ref forwarding** — Accept `ref?: Ref<HTMLElement>` and pass it to the root element.

6. **Type exports** — Export both the component and its Props type from `index.ts`:
   ```typescript
   export { ComponentName, type ComponentNameProps } from './ComponentName';
   ```

7. **Storybook meta** — Use `satisfies Meta<typeof Component>` for type-safe story definitions.

8. **Story imports** — Use `import type { Meta, StoryFn } from 'storybook-react-rsbuild'`.

9. **React Compiler** — Components are compiled by React Compiler (all builds and unit tests). Follow the [Rules of React](https://react.dev/reference/rules): keep render pure — no reading or writing `ref.current` during render, no mutating props/state/module variables. `'use no memo'` (first statement of the file) is an escape hatch only — add it with a comment explaining why. In `src/components/Table/`, TanStack row/column/header/cell objects stay stable while their getters change: read getters in render only through `useTableValue` / `withTableState` (`Table/lib/tableReactivity.ts`), and never call a consumer callback that may call hooks (function `header`, `cell`, `renderMenuAction`, `renderExpandedRow`, `renderGroupRow`) in a compiled component — render it as its own element (`flexRender` or `ConsumerRender`, `Table/lib/ConsumerRender.ts`) recreated on every table state change — see `TABLE_DESIGN.md` → React Compiler. Check bailouts with `pnpm compiler:audit`: CI fails when they grow past `MAX_BAILOUTS`, and a change that removes one lowers it.

## Forbidden Patterns

- ❌ `any` type — use proper TypeScript types
- ❌ Inline styles — use Tailwind CSS classes
- ❌ Hardcoded colors — use design tokens (`bg-bg-*`, `text-text-*`, `border-border-*`)
- ❌ `React.forwardRef` — use `ref` prop directly (React 19+)
- ❌ Default exports for components — use named exports only
- ❌ `useEffect` for derived state — compute during render
- ❌ Figma URLs in stories (`parameters.design`), docs or comments — Figma is not public; a node URL belongs only in a `*.figma.ts` Code Connect header
- ❌ A table actions column — row actions go in the master cell via `meta.renderMenuAction`
- ❌ Local components, JSX helpers or shared JSX modules in stories — the MCP serves story source to agents as the usage example, so write the composition inline (`story-components.test.ts` holds the few exceptions)
