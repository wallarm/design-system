# Lab docs pages

How to write the behaviors docs pages in the lab Storybook (`storybook:lab`): Get started, the guides,
Core, Utilities, Behaviors and Tools. The model is UI SDK's docs (ui-sdk.dev/docs). The primitive
pages are the behaviors Storybook's (`packages/behaviors/stories`, written to its own
[`DOCS.md`](../../../behaviors/stories/DOCS.md)); the lab composes it as the `primitives` ref.

## Before you start

- `pnpm --filter @wallarm-org/behaviors build` writes `packages/behaviors/dist/metadata/behaviors.json`,
  which the API blocks (`.storybook/docs/behaviors/blocks.tsx`) read. Rebuild after a behavior's
  options or tests change.
- A link to a primitive page reaches the behaviors Storybook: run `pnpm --filter @wallarm-org/behaviors storybook`
  (port 6008, or set `BEHAVIORS_STORYBOOK_URL`) before `storybook:lab`, which checks the ref as it starts.
- Sources of truth, in this order: the source (`packages/behaviors/src/`) and its tests, the
  generated `packages/behaviors/docs/`, the guides in `packages/behaviors/guides/`.
- UI SDK's page for the same topic is a reference for tone and section order only. Our API differs.
  Never copy its prop names or claims.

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
  (`src/components/<Name>/classes.ts`). If several lab stories need the same DS class string,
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
| Primitives | One page per primitive, in the behaviors Storybook | `packages/behaviors/stories/<Name>.mdx` | `of={Stories}` |
| Components, Recipes, Agent-built, Canvas | Stories, not docs pages | `<Name>/`, `Recipes/`, `AgentBuilt/`, `Canvas/` | |

- One topic, one page. A guide never repeats a Core page: link to it. The Core and Tools pages are
  the reference; a guide shows the shipped parts in an app.
- A page has a hook line, `<Example>` near the top, `## What it does`,
  `## Use it`, one `##` per option or case, `## Related` (or `## Next`), and `## API reference` with
  `<BehaviorApi names={[…]} />` last. `names` are `behaviors[].name` in `behaviors.json`.
- Its examples live next to it: `docs/<section>/examples/<slug>.stories.tsx` (or
  `guides/examples/<Title>.stories.tsx`), with `tags: ['!dev', '!autodocs']` so they stay out of the
  sidebar, and a title under `Behaviors/Examples/…` (`Behaviors/Guides/Examples/…` for guides).
- An export that only one primitive uses, like `toastTimers`, goes in Core › Reference under
  Primitive internals, with a link to its primitive.
- Link a page as `?path=/docs/<id>--overview`, with an id from `http://localhost:6007/index.json`.
  A primitive page is in the `primitives` ref: `?path=/docs/primitives_<id>--overview`, with an id
  from `http://localhost:6008/index.json` (Storybook prefixes a ref's ids with `<ref>_`).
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

1. `pnpm exec oxlint --type-aware --deny-warnings <files>` and `pnpm exec oxfmt --check <files>` from the repo root.
2. `cd packages/design-system && npx rstest run src/lab scripts/lab-a11y scripts/metadata`.
3. `npx tsc -p tsconfig.storybook.json --noEmit --composite false --incremental false`.
4. Open `http://localhost:6007/iframe.html?id=<id>--overview&viewMode=docs`
   and each example, light and dark (`&globals=theme:dark`). Try every caption and link.
   If `index.json` returns 500 ("Could not parse import/exports"), another file is mid-edit: retry
   after a minute. If a new `.mdx` still doesn't show up in the sidebar, ask for a Storybook restart.
