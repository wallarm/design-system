# Primitive pages

How to write a primitive's page in this package's Storybook (`pnpm storybook`, port 6008): its
examples (`<Name>.stories.tsx`) and its Overview page (`<Name>.mdx`), titled
`Behaviors/Primitives/<Name>`. The model is UI SDK's docs (ui-sdk.dev/docs). The exemplars are
[`Select.mdx`](./Select.mdx) with [`Select.stories.tsx`](./Select.stories.tsx) and
[`Dialog.mdx`](./Dialog.mdx) with [`Dialog.stories.tsx`](./Dialog.stories.tsx): copy their shape.
The other behaviors pages (guides, core, utilities, behaviors, tools) are still in the design-system
lab: `packages/design-system/src/lab/DOCS.md`.

## Before you start

- `pnpm --filter @wallarm-org/behaviors build` writes `dist/metadata/behaviors.json`, which the API
  blocks (`.storybook/blocks.tsx`) read. Rebuild after a primitive's options, parts or tests change.
- Sources of truth, in this order: the primitive (`src/primitives/<name>/`), its tests
  (`src/react/parts/<name>/*.test.tsx`), the generated `docs/primitives/<name>.md`, the guides in
  `guides/`.
- UI SDK's page for the same component is a reference for tone and section order only:
  `gh api repos/vercel-labs/ui/contents/apps/docs/content/docs/react/components/<name>.mdx --jq .content | base64 -d`.
  Our API differs. Never copy its prop names or claims.

## 1. Write the stories

`stories.test.ts` enforces these:

- Primitive parts from `@wallarm-org/behaviors` (`/react`, `/agent`), plain elements and the glyphs
  in `./icons`. No design system, no recipes, no `className`, no author `data-*` attribute but
  `data-testid`. `style` only where a hook hands back the value (`STYLE_ALLOWED`: Virtualizer
  offsets, Canvas positions).
- Each story file shows every part of its primitive. Add a story for a missing capability (nesting,
  groups, multiple, async, controlled, disabled, invalid, an orientation) rather than an entry in
  `PART_EXEMPTIONS`, which needs a reason no story can meet.
- No wrapper a part or the theme can replace. The base markup follows Ark UI and UI SDK: a box
  with a job is a part (`ComboboxControl`, `CalendarHeader`, `TourControl`), and a box only for
  layout or spacing is the theme's (a grid on the part, an `::after` spacer in a panel whose height
  animates). A bare `div` or `span` right inside a part that holds only parts fails; a row no
  reference has a part for (a footer of two actions) goes in `WRAPPER_EXEMPTIONS` with its reason.
  Buttons go straight in a story's form: the theme puts them on one line.
- No component declared in a story file (`const X = () =>`, `function X(`, `memo`, `forwardRef`),
  not even one shared by two stories of the file. A story's source is the usage example agents get
  (the MCP, the Code panel), so each story writes its composition inline: hooks in the story,
  named handlers before `return`. Data fixtures and `./icons` may be shared. A child stays only
  when it must: it calls a hook that works only inside the Root the story renders
  (`useCalendarState` under `CalendarRoot`), or it is a router's route `component`. It goes in
  `STORY_COMPONENTS` with its reason.
- No module-level JSX helper either: no lowercase function that returns JSX (`renderSection`,
  `function renderRow()`), no JSX constant (`const EMPTY = <span>—</span>`). Write the parts in
  each story, even when two stories repeat them; a render callback a part takes (a list's children
  function, `renderToken`) goes inline in the story. Data arrays, formatters (`rejectionLine`) and
  handlers may be shared.
- Each story names its own sections, options and labels when its regions or landmarks are open at
  load: the Overview page shows every story at once, and two regions named alike fail axe
  `landmark-unique`.
- The look is the docs theme, `.storybook/theme/` (`tokens.css`, `base.css` and a file per cluster):
  neutral, light and dark, every rule inside `:where()` and keyed by `data-slot`, state, ARIA role or
  CSS variable. Exit animations are `@keyframes` on `data-state`: presence waits for them.

And these, which no test checks:

- Keep every story export name: story ids and `agentView.test.tsx` (with `agentViewExemptions.ts`)
  use them. Keep `data-testid` on each story root, `aria-label`s and visible texts.
- Named handlers before `return` (no inline arrows in JSX), overlays closed by default.
- No `parameters.docs.description.component` in the meta: the `.mdx` holds the prose.
- axe finds nothing on any story, opened or expanded too. A violation from the primitive's own ARIA
  is fixed in the primitive, with a test.

## 2. Caption every story

Each story gets a one-line JSDoc right above it. It is the caption under the example
(`<Example of>` renders it). Write it as an instruction and its result:

> Focus Overview, then press Right Arrow: focus moves to Settings, but Overview stays selected.
> Press Enter or Space to show the Settings panel.

Name real labels from the story. Check every caption in the browser before you write it down.

## 3. Write the page

```mdx
import { Meta } from '@storybook/addon-docs/blocks';
import { Example, KeyTable, PrimitiveAgent, PrimitiveApi } from '../.storybook/blocks';
import * as XStories from './X.stories';

<Meta of={XStories} />
```

Sections, in this order (skip one only when it has nothing true to say):

1. `# Name`, a one-line description, then one short paragraph on when to use it.
2. `<Example of={XStories.Basic} />`: the hero.
3. `## Import`: the parts from `@wallarm-org/behaviors/react`.
4. `## Composition`: a `text` tree of the parts, then the pairing and labelling rules.
5. `## Usage`: one minimal, complete example, with a `data-testid`.
6. `## Styling`: the parts render no styles. Name the `data-slot`s, the state attributes and CSS
   variables to style, link the Parts table (`[Parts](#<name>-parts)`, like `#select-parts`), and
   say the look on the page is a docs-only theme, not a styling source.
7. `## Build your own`: `createParts(<primitive>, { … })` with renamed parts and a `{ as, slot }`
   spec, as `src/react/parts/<name>/` builds them.
8. One `##` section per remaining story: a sentence or two on the option, then `<Example of>`.
   Text-only sections for tested features with no story (like Find in page).
9. `## Keyboard`: ``<KeyTable rows={[['`ArrowRight`', 'Moves focus to the next tab.'], …]} />`` (it
   renders its own header row), from the primitive's slots and the tests. Then loop, orientation
   and right-to-left notes.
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
- No primitive (`StickToBottom`, `Virtualizer` are hooks; `Preview` is a demo; `NO_PRIMITIVE` in
  `stories.test.ts`): no `## Agent` or `<PrimitiveApi>`. A hook page may end with `## API reference`
  and `<BehaviorApi names={['stickToBottom']} />`, which renders the hook's exports.

`PrimitiveApi` renders `h3` headings with lowercased ids `<name>-parts`, `<name>-options`, `<name>-reasons`,
`<name>-tested-behavior`, and skips a section with nothing in it. `BehaviorApi` ids are `api-<name>` and
`api-<name>-<export>`, so they never clash with a page's own headings.

MDX here has no GFM: a markdown table renders as text. Use `KeyTable`, or a block. `KeyTable` takes
`head={['Reason', 'When']}` for rows that aren't keys, and renders `` `code` `` and `[text](href)` in cells.

Link another primitive's page as `?path=/docs/behaviors-primitives-<name>--overview`. The lab pages
aren't in this Storybook: name them in code (`` `bindSizeHandle` ``), not as a link.

## Writing

- English, short sentences, present tense. Our names only (`TabsTrigger`, `onValueChange`).
- Every claim is true of our code. Verify it in the primitive or a test, or in the browser.
  If you can't, leave it out.
- No hand-written API tables: the blocks generate them. A part prop that `behaviors.json` lacks
  (a slot prop like `disabled` on a trigger) goes in prose where it matters.
- No Figma URLs. No links to files that exist only on this branch.

## Check it

1. `pnpm exec oxlint --type-aware --deny-warnings <files>` and `pnpm exec oxfmt --check <files>` from the repo root.
2. `npx rstest run stories` in this package (`stories.test.ts` and `agentView.test.tsx`).
3. `pnpm --filter @wallarm-org/behaviors typecheck`.
4. Open `http://localhost:6008/iframe.html?id=behaviors-primitives-<name>--overview&viewMode=docs`
   and each story (`--<story>`), light and dark (`&globals=theme:dark`). Try every caption.
5. `STORYBOOK_URL=http://localhost:6008 node scripts/check-axe.mjs packages/behaviors/stories/<Name>.stories.tsx --root packages/behaviors`
   from the repo root: axe on every story of the page.
6. The sidebar has one Overview entry for the primitive: the `.mdx` replaces the autodocs page.
