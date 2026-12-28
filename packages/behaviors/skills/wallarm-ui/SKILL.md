---
name: wallarm-ui
description: Builds Wallarm UI in React with the Wallarm Design System. Covers composing DS components, building a component DS lacks (a rating, a transfer list) on @wallarm-org/behaviors and the DS recipes, making it usable by agents through the agent bridge, and testing keyboard, focus, ARIA, server rendering and right to left with the behaviors testing kit. Use when a project has @wallarm-org/design-system or @wallarm-org/behaviors installed, or the user asks for a Wallarm UI component the design system doesn't ship.
---
<!-- // Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified. -->

# Build Wallarm UI

The Wallarm Design System (DS, `@wallarm-org/design-system`) is the look and the components. When a component is missing, you build it on `@wallarm-org/behaviors`: headless primitives that own keyboard, focus, selection, dismissal, popups and the ARIA they need, rendered by unstyled React parts. You style the parts with `@wallarm-org/design-system/recipes`, the class strings DS's own components use, so the new component looks like DS. Every part built on behaviors is visible to the agent bridge, so an agent can read and drive it.

## Read first

- `node_modules/@wallarm-org/behaviors/docs/llms.txt` is the index of the behaviors docs. Read it first, open the topic part you need (`docs/llms/<topic>.md`), then only the pages your task needs, like `docs/primitives/listbox.md` or `docs/guides/build-a-component.md`. Don't read the whole `docs/` folder; `docs/llms-full.txt` is all of it in one file, only when the context allows.
- For DS components, ask the DS MCP (`@wallarm-org/mcp`): `search_component`, then `get_component`, and `list_guidelines` / `get_guideline` for patterns and foundations. `get_component_guarantees` lists what a component's tests promise. Without the MCP, read `node_modules/@wallarm-org/design-system/dist/guidelines/rules.md` and the guidelines next to it.
- Don't read compiled JavaScript in `dist/*.js`, even to debug. The docs and the `.d.ts` types are the API; when they don't answer, write a small test that tries it.
- In the design-system repo itself, `docs/` exists after `pnpm --filter @wallarm-org/behaviors build`; without it, read the TSDoc in `packages/behaviors/src/**` and the hand-written `packages/behaviors/guides/`. Inside `packages/design-system`, import its recipes and icons by a relative path (`../../../recipes`, as the lab does): the package's own entries type to `dist/` and fail `tsc -p tsconfig.lab.json`.

## Pick your path

1. **Build an interface from DS components**, like a settings page, a form or a filter bar: read [references/build-from-ds.md](references/build-from-ds.md).
2. **Build a component DS doesn't ship**, on behaviors and the recipes: read [references/create-component.md](references/create-component.md), then [references/styles.md](references/styles.md) for the look.

3. **Build a chart DS doesn't ship**, like a heatmap, a time series from raw events or incidents on lanes: read [references/charts.md](references/charts.md). A data utility shapes the rows, a layout turns them into geometry, and you build a compound from the Chart parts and the chart recipes; the parts bring keys, a screen reader readout, a tooltip, a legend and an agent surface.

Most interfaces only need path 1. When one part of it needs a component DS lacks, follow path 2 or 3 for that part.

Every path ends the same way:

4. **Make it agent-ready**: [references/agent-ready.md](references/agent-ready.md).
5. **Test it**: [references/testing.md](references/testing.md).

[references/patterns.md](references/patterns.md) has tested shapes the behaviors leave to you, like grid arrows, derived state and drag and drop with a preview.

## Rules for every path

- **Default or controlled.** `defaultValue` to start, or `value` with `onValueChange` to control it; the same triad for every state key (`open`, `checked`, `page`). What you build on behaviors takes `(value, details)` callbacks: `details` has `reason`, `source` (`'agent'` for an agent's change) and `cancel()`. A DS component's callback is the one `get_component` lists.
- **Name every control.** A label part (`FieldLabel`, `DialogTitle`), or `aria-label` when there's no visible text. People using screen readers and agents both find controls by name.
- **Ship parts, not a blob.** A component on behaviors ships like a DS compound component: a root and one named, styled part per visible piece (`TransferList`, `TransferListOption`), one file each, every part and its props type exported from `index.ts`, so the consumer writes the JSX. A wrapper that renders everything from a prop (`<Rating max={5} />`) may ship beside the parts, built only from them, never instead of them.
- **Test ids cascade.** The root takes `data-testid`; every inner part gets `{testId}--{slot}`. Repeated parts all derive the same one, so a repeated part adds its key with `useTestId` (`{testId}--star-3`). A part repeated inside a repeated part (a column's title, once per column) can't tell its column, so the outer part wraps its children in `<TestIdProvider value={testId}>`, and the parts inside derive `{testId}--column-todo--title`. Do it whenever anything inside a repeated part derives an id, shipped sub-parts included (a `ListboxItemIndicator` in your option). With no root test id, none render. Tests find elements by `data-testid` or role, never by `data-slot`.
- **Analytics pass through.** Every prop you don't own (`data-analytics-id`, `data-analytics-props`, `data-*`, `aria-*`, `id`, `ref`, event handlers) lands on the real interactive element, a composite's container, or the `role="group"` root of several controls; a field with its buttons, like a stepper, puts it on the field. A root that only wraps one control (a splitter, an inline edit) leaves it to that control's part.
  - No analytics-named props, no analytics SDK in a component.
  - Never filter, rename or allowlist the props you forward.
  - Never parse or reserialize `data-analytics-props`.
  - Compose with the consumer's handlers; never replace them or stop click propagation.
- **Don't hand-roll what ships.** Before you write a `role=` attribute, look for a DS component or a behaviors primitive. A `div` with `role="listbox"`, `"menu"`, `"dialog"`, `"tablist"`, `"switch"`, `"slider"`, `"radiogroup"`, `"toolbar"`, `"tree"`, `"progressbar"`, `"meter"` or `"feed"` next to these packages is almost always a bug: the primitive already writes that role, its states and its keys. Write one only in a primitive of your own, when the value or the states of the one that ships don't fit. A star or number rating is `RatingRoot` (`rating`). A line between groups is `SeparatorRoot` with `separatorRecipe`; pass it `decorative` (`role="none"`) inside a list or tab list, which may hold only their own items. A menu, toolbar or combobox has its own `…Separator` part. A split view (list and details, editor over terminal, a sidebar that collapses) is `ResizableRoot` with `ResizablePanel`s and a named `ResizableHandle` between each pair, `resizableHandleRecipe({ orientation })` on the handle; a box sized by one edge against the page (a drawer, a nav panel, a column) has no neighbour to share space with, so its edge is `bindSizeHandle`, never Resizable. A button that stays pressed (a star, mute, pin or wrap) is `ToggleRoot` with `buttonBaseRecipe` and `toggleButtonRecipe` (`active` from the `pressed` state you control it with), never a `<button>` with hand-written `aria-pressed`; `ToggleIcon` hides its icon from screen readers. In a `ToolbarRoot`, a `ToggleRoot`, a `ToggleGroupRoot` or a `RadioGroupRoot` (a segmented control) joins the toolbar's one tab stop on its own (never wrap it in a `ToolbarItem`); a search field there is `ToolbarInput` (it keeps the arrows that move its caret), a link `ToolbarLink`, a named sub-row `ToolbarGroup`. A text field of your own is `InputRoot` or `TextareaRoot` with `inputRecipe` (reasons on `onValueChange`, a reset back to `defaultValue`, an agent can fill it); icons or a Clear button beside it go in an `InputGroup` with `inputGroupPartRecipe` and `InputClear`, and a secret is `PasswordInputRoot`, never an `<input type="password">` with a hand-written reveal.
- **Tokens and `cn`.** Colors, spacing, radius and type come from DS tokens (`bg-bg-*`, `text-text-*`, `border-border-*`); merge classes with `cn`. No hard-coded colors, no `dark:` classes, no inline styles for state, and no class names built from parts (`` `h-${size}` ``).
- **React Compiler rules.** Render stays pure: no reading or writing `ref.current` while rendering, no mutating props, state or module variables. No `useMemo`, `useCallback` or `React.memo` by hand, and no `useEffect` for state you can compute while rendering.
- **Key lists by value or id**, never by index.
- **Comments are rare.** Write one only when a reader would get the code wrong without it, like a browser quirk or a trade-off, in one or two lines.

## When you're done

1. **Typecheck** with the project's command. If the root `tsconfig.json` has `"files": []` and `references`, `npx tsc --noEmit` checks nothing: run `npx tsc -b` or `npx tsc --noEmit -p <app config>`.
2. **Write and run tests** ([references/testing.md](references/testing.md)). A new component gets a `checkComponent` test; every interface gets the agent test from [references/agent-ready.md](references/agent-ready.md). In the design-system repo, `pnpm check:component <path>` runs them with `compiler:audit`, Oxlint and Oxfmt and, when Storybook runs, axe.
3. **Break it on purpose** for a new component: remove each key behavior once, confirm a test fails, restore it. Report how many breaks the tests caught.
4. **Read every comment in your diff.** Delete it unless it names a browser quirk, an APG rule or a trade-off.
5. **Report** each command you ran with its exit code, anything you couldn't check, and anything the docs or types got wrong or left out.

## When behaviors or DS has a bug

Sometimes the problem isn't in the app: a part does something its docs page says it won't, an error comes from inside `@wallarm-org/*`, or a type and its page disagree. Work around it so the task still finishes, then offer to report it:

> This looks like a bug in @wallarm-org/behaviors: <one sentence>. Want me to report it? I'll show you the issue before I file it.

Offer once for each bug. Never file an issue, or comment on one, without a yes from the user. [references/report-a-bug.md](references/report-a-bug.md) has the steps.
