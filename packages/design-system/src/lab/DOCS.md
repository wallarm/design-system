# Lab docs pages

How to write the behaviors docs in the lab Storybook (`storybook:lab`). The model is UI SDK's docs
(ui-sdk.dev/docs). Most of this file is about `src/lab/primitives/<Name>.mdx`, the Overview page of a
primitive; [The docs tree](#the-docs-tree) says where every other kind of page goes. The exemplar is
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
- Some DS recipes use physical sides (`pl`, `border-l`, `rounded-l`). Where right to left matters,
  copy that one recipe's tokens with logical sides and say so in a comment.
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
- A primitive a story defines itself writes `data-pressed`, `data-checked` or `data-open` on a
  toggle-like part, never `data-state` (a trigger around it with `asChild` writes its own), and an
  opt-out a component needs is a primitive option, not a prop that fights the part's attribute.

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
9. `## Keyboard`: ``<KeyTable rows={[['`ArrowRight`', 'Moves focus to the next tab.'], …]} />`` (it
   renders its own header row), from the primitive's slots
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
  no `## Agent` or `<PrimitiveApi>`. A hook page may end with `## API reference` and
  `<BehaviorApi names={['stickToBottom']} />`, which renders the hook's exports from `behaviors.json`.

`PrimitiveApi` renders `h3` headings with lowercased ids `<name>-parts`, `<name>-options`, `<name>-reasons`,
`<name>-tested-behavior`, and skips a section with nothing in it. `BehaviorApi` ids are `api-<name>` and
`api-<name>-<export>`, so they never clash with a page's own headings.

MDX here has no GFM: a markdown table renders as text. Use `KeyTable`, or a block. `KeyTable` takes
`head={['Reason', 'When']}` for rows that aren't keys, and renders `` `code` `` and `[text](href)` in cells.

## The docs tree

The sidebar follows UI SDK's docs. Each section is a `<Meta title>` prefix; the order is `storySort` in
`.storybook/preview.tsx`, so add a new page there too.

| Section | What goes there | File | Title |
| --- | --- | --- | --- |
| Get started | Introduction (the landing page) and Installation | `guides/Introduction.mdx`, `guides/Installation.mdx` | `Behaviors/Get started/<Title>` |
| Guides | Task pages for a React app that uses the shipped parts: parts, lists, popups, forms, rendering, the React adapter | `guides/<Title>.mdx` | `Behaviors/Guides/<Title>` |
| Core | Building your own component: build, define, render, style, compose, handle changes, customize, controllers, form helpers, reference | `docs/core/<slug>.mdx` | `Behaviors/Core/<Title>` |
| Utilities | Helpers with no primitive: text, numbers, date, collections, files, image, platform | `docs/utilities/<slug>.mdx` | `Behaviors/Utilities/<Title>` |
| Behaviors | One page per behavior, grouped by job (Focus and keys, Selection, Drag and drop, Moving and resizing, Lists, Trees, Motion, Popups and layers, Canvas) | `docs/behaviors/<slug>.mdx` | `Behaviors/Behaviors/<Group>/<export>` |
| Tools | Agent bridge, Observe, Testing | `docs/tools/<slug>.mdx` | `Behaviors/Tools/<Title>` |
| Primitives | One page per primitive (the rest of this file) | `primitives/<Name>.mdx` | `of={Stories}` |
| Components, Recipes, Agent-built, Canvas | Stories, not docs pages | `<Name>/`, `Recipes/`, `AgentBuilt/`, `Canvas/` | |

- One topic, one page. A guide never repeats a Core page: link to it. The Core and Tools pages are
  the reference; a guide shows the shipped parts in an app.
- A page that is not a primitive page has a hook line, `<Example>` near the top, `## What it does`,
  `## Use it`, one `##` per option or case, `## Related` (or `## Next`), and `## API reference` with
  `<BehaviorApi names={[…]} />` last. `names` are `behaviors[].name` in `behaviors.json`.
- Its examples live next to it: `docs/<section>/examples/<slug>.stories.tsx` (or
  `guides/examples/<Title>.stories.tsx`), with `tags: ['!dev', '!autodocs']` so they stay out of the
  sidebar, and a title under `Behaviors/Examples/…` (`Behaviors/Guides/Examples/…` for guides).
- An export that only one primitive uses, like `toastTimers`, goes in Core › Reference under
  Primitive internals, with a link to its primitive.
- Link a page as `?path=/docs/<id>--overview`, with an id from `http://localhost:6007/index.json`.
- Delete a page file by file, not its whole folder: the dev indexer misses a removed folder and
  `index.json` answers 500 until Storybook restarts.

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
   If `index.json` returns 500 ("Could not parse import/exports"), another file is mid-edit: retry
   after a minute. If a new `.mdx` still doesn't show up in the sidebar, ask for a Storybook restart.
5. The sidebar has one Overview entry for the primitive: the `.mdx` replaces the autodocs page.
