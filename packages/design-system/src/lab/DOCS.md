# Primitive docs pages

How to write `src/lab/primitives/<Name>.mdx`, the Overview page of a behaviors primitive in the lab
Storybook (`storybook:lab`). The model is UI SDK's component pages. The exemplar is
[`primitives/Tabs.mdx`](./primitives/Tabs.mdx) with [`primitives/Tabs.stories.tsx`](./primitives/Tabs.stories.tsx):
copy their shape.

## Before you start

- `pnpm --filter @wallarm-org/behaviors build` writes `packages/behaviors/dist/metadata/behaviors.json`,
  which the API blocks read. Rebuild after a primitive's options, parts or tests change.
- Sources of truth, in this order: the primitive (`packages/behaviors/src/primitives/<name>/`), its
  tests (`packages/behaviors/src/react/parts/<name>/*.test.tsx`), the generated
  `packages/behaviors/docs/primitives/<name>.md`, the guides in `packages/behaviors/guides/`.
- UI SDK's page for the same component is a reference for tone and section order only:
  `gh api repos/vercel-labs/ui/contents/apps/docs/content/docs/react/components/<name>.mdx --jq .content | base64 -d`.
  Our API differs. Never copy its prop names or claims.

## 1. Style the stories with DS recipes

- Import recipes from `../../recipes`: `cn`, `focusRingClasses` and the role's recipes (the table in
  `src/guidelines/foundations/custom-components.md`). Pass every variant a recipe has.
- Make it look like the DS component: open the DS story next to yours (`Components/…`,
  `Navigation/…`) in light and dark, and compare.
  Eyeballing misses a pixel: compare `getBoundingClientRect()` of the matching parts (an underline
  sits on the list's border, as the DS indicator does, not 1px above it).
- No recipe for a piece? Use the same token classes the DS component uses
  (`src/components/<Name>/classes.ts`). If several primitive stories need the same DS class string,
  add a re-export to `src/recipes/index.ts` (one `const` with a one-line JSDoc, a pure alias of the
  DS constant), update `recipes.test.ts.snap`, the count in `scripts/metadata/__tests__/parse-recipes.test.ts`
  and the role table in `custom-components.md`. Never change how a DS component looks.
- Class strings are `const`s at the top of the story file, built with `cn`. Tokens only, no `dark:`,
  logical sides (`ps-*`, `-end-*`) so right to left works.
- Keep every story export name: tests and story ids use them. Keep `data-testid` on each story root,
  `aria-label`s and visible texts (`agentView.test.tsx` and `agentViewExemptions.ts` read them).
- Story rules: no wrapper components, named handlers before `return` (no inline arrows in JSX),
  overlays closed by default.
- Drop `parameters.docs.description.component` from the meta: the `.mdx` holds the prose.

## 2. Caption every story

Each story gets a one-line JSDoc right above it. It is the caption under the example
(`<Example of>` renders it). Write it as an instruction and its result:

> Focus Overview, then press Right Arrow: focus moves to Settings, but Overview stays selected.
> Press Enter or Space to show the Settings panel.

Name real labels from the story. Check every caption in the browser before you write it down.

## 3. Write the page

```mdx
import { Meta } from '@storybook/addon-docs/blocks';
import { Example, KeyTable, PrimitiveAgent, PrimitiveApi } from '../../../.storybook/docs/behaviors/blocks';
import * as XStories from './X.stories';

<Meta of={XStories} />
```

Sections, in this order (skip one only when it has nothing true to say):

1. `# Name`, a one-line description, then one short paragraph on when to use it.
2. `<Example of={XStories.Basic} />`: the hero.
3. `## Import`: `@wallarm-org/behaviors/react` and `@wallarm-org/design-system/recipes`.
4. `## Composition`: a `text` tree of the parts, then the pairing and labelling rules.
5. `## Usage`: one minimal, complete example styled with recipes, with a `data-testid`.
6. `## Styling`: which recipe goes on which part, the `data-*` states to style, what has no recipe
   and how the story covers it. Link the Parts table (`[Parts](#<name>-parts)`, like `#tabs-parts`).
7. `## Build your own`: `createParts(<primitive>, { … })` with renamed parts and a `{ as, slot }`
   spec, as `packages/behaviors/src/react/parts/<name>/` builds them.
8. One `##` section per remaining story: a sentence or two on the option, then `<Example of>`.
   Text-only sections for tested features with no story (like Find in page).
9. `## Keyboard`: `<KeyTable rows={[['Key', 'What it does'], …]} />`, from the primitive's slots
   and the tests. Then loop, orientation and right-to-left notes.
10. `## Accessibility`: the APG pattern link, roles and ARIA the parts write, what the consumer must
    name.
11. `## Agent`: `<PrimitiveAgent name='x' />`, then how an agent's change reaches the callbacks
    (`details.source === 'agent'`, the reason, `details.cancel()`).
12. `## API reference`: `<PrimitiveApi name='x' />`. It renders Parts, Options, Reasons and Tested
    behavior from `behaviors.json`.

`name` is the primitive's `name` in `behaviors.json` (`tabs`, `menu`, `switchPrimitive`); a wrong
one throws with the list of names. Most are the file name in camel case. The exceptions:

- `Switch` → `switchPrimitive`, `Toast` → `toastRegion`, `OTPInput` → `otpInput`.
- One page, several primitives: `Checkbox` adds `checkboxGroup`, `Field` adds `fieldSet` and
  `nativeField`, `DateInput` adds `timeInput`. Give each its own `### Name` with its own
  `<PrimitiveAgent>` and `<PrimitiveApi>`.
- No primitive (`StickToBottom`, `Virtualizer` are hooks; `AgentPlayground`, `Preview` are demos):
  no `## Agent` or `## API reference` blocks. Document the hook's options from its TSDoc in prose.

`PrimitiveApi` renders `h3` headings with lowercased ids `<name>-parts`, `<name>-options`, `<name>-reasons`,
`<name>-tested-behavior`.

MDX here has no GFM: a markdown table renders as text. Use `KeyTable`, or a block.

## Writing

- English, short sentences, present tense. Our names only (`TabsTrigger`, `onValueChange`).
- Every claim is true of our code. Verify it in the primitive or a test, or in the browser.
  If you can't, leave it out.
- No hand-written API tables: the blocks generate them. A part prop that `behaviors.json` lacks
  (a slot prop like `disabled` on a trigger) goes in prose where it matters.
- No Figma URLs. No links to files that exist only on this branch.

## Check it

1. `npx biome check <files>`.
2. `cd packages/design-system && npx rstest run src/lab scripts/lab-a11y scripts/metadata`.
3. `npx tsc -p tsconfig.storybook.json --noEmit --composite false --incremental false`.
4. Open `http://localhost:6007/iframe.html?id=behaviors-primitives-<name>--overview&viewMode=docs`
   and each story (`--<story>`), light and dark (`&globals=theme:dark`). Try every caption.
   If a new `.mdx` doesn't show up in the sidebar, ask for a Storybook restart.
5. The sidebar has one Overview entry for the primitive: the `.mdx` replaces the autodocs page.
