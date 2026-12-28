# @wallarm-org/gen-ui

Generative UI catalog for the Wallarm design system: an agent answers with design-system
components instead of text. Each component is defined once and rendered from
[A2UI](https://a2ui.org) v1.0 messages, [json-render](https://json-render.dev) specs or
[OpenUI](https://www.openui.com) Lang programs.

Experimental: published to npm as `@wallarm-org/gen-ui`, released from `main` with its own tags
(`gen-ui-v*`, see `RELEASE.md`). The user docs are on the site under
**AI → Generative UI** (`apps/website/docs/ai/generative-ui.mdx`).

## Where things are

```text
src/
├── index.ts              @wallarm-org/gen-ui: the catalog + the API to define entries
├── core/                 format-agnostic: no format library, React only as types
│   ├── check.ts          checkNodes / describeIssues: the answer check every format shares
│   ├── entry.ts          checkEntry: the same check for an entry an agent built
│   ├── gate.ts           gateActions: asks the app's policy before an action reaches it
│   ├── define.ts         GenUiComponent (an entry's contract), defineComponent,
│   │                     subsetOf / allOf / Values (enums from DS types), seriesKey, unique
│   ├── format.ts         named number and time formats (formatNumber, formatTime)
│   ├── validate.ts       the fields' `validate` checks: required, min/max, text length, pattern
│   └── guards.ts         isRecord: narrow untrusted agent output
├── render/               React pieces every format shares
│   ├── GuardedView.tsx   validates props against the schema, then View or Skeleton
│   ├── guarded.tsx       guarded(entry): one entry as a component, outside any format
│   ├── Placeholder.tsx   what stands in for a part that isn't renderable yet
│   ├── ChartSkeleton.tsx the chart card skeleton the chart entries use
│   ├── cells.tsx         a record field's value types (ip, status, country…): Table, its row
│   │                     details and KeyValueList draw them the same way
│   ├── SurfaceBoundary.tsx  error boundary: a View that throws blanks its own surface only
│   ├── SurfaceForm.tsx   each surface's fields' errors, checked by a `submit` Button
│   └── warn.ts           the one console.warn for rejected agent output
├── components/           THE CATALOG: one file per entry, index.ts lists them in order
├── a2ui/                 @wallarm-org/gen-ui/a2ui
│   ├── catalog.tsx       createA2uiCatalog: entries → A2UI Catalog (toJson() for the agent)
│   ├── A2uiSurfaces.tsx  feeds messages to a MessageProcessor, renders its surfaces
│   ├── express.tsx       /a2ui/express: A2UI Express, the compact text form, compiled by @a2ui/agent
│   ├── prompt.ts         /a2ui/prompt: a2uiPrompt, the system prompt (Express or JSON) with the actions
│   ├── check.ts          checkA2uiAnswer: the agent's mistakes in a finished answer
│   └── toA2uiSchema.ts   Zod 4 props → the zod/v3 schema shape A2UI's binder reads
├── json-render/          @wallarm-org/gen-ui/json-render
│   ├── catalog.tsx       createJsonRenderCatalog: entries → catalog (prompt()) + registry
│   ├── check.ts          checkJsonRenderAnswer: the same check for a spec
│   ├── spec.ts           specFromLines (stream → spec, never throws), sanitizeSpec (allowlist)
│   └── JsonRenderSurface.tsx  renders a spec; keeps its state in step as the app fills it
├── openui/               @wallarm-org/gen-ui/openui
│   ├── catalog.tsx       createOpenUiLibrary: entries → OpenUI library (prompt()), props in order
│   ├── check.ts          checkOpenUiAnswer: the same check for a program
│   └── OpenUiSurface.tsx renders a program; the app's data arrives as $variables
├── fixtures/             @wallarm-org/gen-ui/fixtures: recorded answers, every format
│   ├── stream.ts         the scenario builder: layout chunks + app data → every stream (toStreams)
│   ├── scenarios.ts      SCENARIOS: every answer a demo can replay, in picker order
│   ├── attackSummary.ts  a chat answer written by hand in A2UI and json-render
│   ├── openui.ts         a recorded A2UI answer as OpenUI Lang (toOpenUiLines, openUiAnswer)
│   ├── liveMonitor.ts    the live example: the app refreshes the page every 2 s
│   └── dashboard.ts, …   one scenario per file, built with stream.ts
├── playground/           @wallarm-org/gen-ui/playground: the demos the playground app and the
│   │                     docs site embed
│   ├── GenUiPlayground.tsx  pick a prompt, replay its answer, read the stream beside it
│   ├── GenUiChatDemo.tsx    answers inside the Wally chat, with an approval before Block
│   └── useEmulatedAgent.ts  the scripted agent behind the chat demo
└── tests/                all tests (formats.test.tsx covers the shared behaviour, coverage.test.ts
                          holds a decision for every DS component)
```

## How a render works

```text
components/Metric.tsx (one definition)
  ├─ a2ui/catalog.tsx        → A2UI catalog ─┐
  └─ json-render/catalog.tsx → json-render ──┴→ agent output → GuardedView → View (DS components)
                                                               └ props don't pass yet → Skeleton
```

1. The app builds both catalogs once, at module scope, from `wallarmComponents`.
2. The agent is prompted with the catalog: `toJson()` (A2UI) or `catalog.prompt()` (json-render).
3. Its output streams in. `A2uiSurfaces` takes the messages so far; `JsonRenderSurface` takes
   `specFromLines(lines)`.
4. For every component, `GuardedView` checks the props against the entry's zod schema. Passing
   props reach the `View`; failing ones (data not here yet, or a mistake) show the entry's
   `Skeleton`. A child the agent hasn't sent yet shows a plain `Placeholder`.
5. A pressed button fires an event; only actions in the app's allowlist reach `onAction`.

## Add a component

1. Create `src/components/<Name>.tsx` with `defineComponent({ name, description, props, View })`.
   Copy the closest entry: `Badge.tsx` for a leaf, `Section.tsx` for a container, `Tabs.tsx` for a
   container whose children each get a label, `BarList.tsx` for a chart. A record's fields take the
   value types in `render/cells.tsx`.
2. Add it to `wallarmComponents` and the `export *` list in `src/components/index.ts`, and name it
   in the DS components it renders in `src/tests/coverage.test.ts`.
3. Add a test in `src/tests/<Name>.test.tsx` that renders it through every format, with literal
   and bound props, and with data that hasn't arrived (see `LineChart.test.tsx`).

An entry must follow these rules. Tests or typecheck enforce the ones marked ✓.

- Props are data: strings, numbers, booleans, enums, arrays, objects. No functions or ReactNode.
- No prop named `id`, `component`, `children` or `child` (A2UI puts props next to them).
- ✓ Every enum value comes from a DS type: `subsetOf<BadgeColor>()([...])` for some values,
  `allOf<…>()([...])` for all of them, or a typed `Record<…, DSType>` map. No `as` casts in a
  definition.
- Numbers and times take a named format from `core/format.ts`, never a formatter function.
- Events carry no arguments: `events: ['press']`, then `emit('press')`. A value the user enters
  goes to a path: list the prop in `bindable` and write it with `set(prop, value)`; the action's
  context reads the path (see `Input.tsx`, `Fields.test.tsx`).
- A field checks the constraints the agent sent (`required`, `min`, `pattern`…) in `validate`:
  `props => message | undefined` (helpers in `core/validate.ts`). The View gets the message as
  `error` once the field was touched or a submit tried; a `submit` Button fires only when every
  mounted field on its surface passes (a closed Drawer or Dialog mounts none; see
  `Validation.test.tsx`).
- A container sets `hasChildren: true` and renders `children`.
- The `View` gets props that already passed the schema, so it needn't guard against missing data;
  declare a `Skeleton` shaped like the loaded component.
- The root of a widget fills its cell (`h-full`), so a Grid row lines up.
- The `description` is for the model: when to use it and the data shape, not how it looks.

## Let an agent-built entry in

An entry an agent wrote joins a catalog once it passes a gate of two checks, with sample props that
cover each of its looks:

1. `checkEntry(entry, samples)` returns `[]`: no reserved prop name, a description, and every sample
   fits the schema.
2. `checkComponent` from `@wallarm-org/behaviors/testing` reports no `conventions` problem on
   `guarded(entry)`: design tokens and recipes only, no raw color. The other checks are for the
   component inside the entry, since an entry takes data, not a `data-testid`.

```tsx
const View = guarded(entry);

expect(checkEntry(entry, samples)).toEqual([]);
for (const props of samples) {
  const report = await checkComponent(
    () => render(<View props={props} />).container.firstElementChild as Element,
    { name: entry.name },
  );
  expect(report.problems.filter(problem => problem.check === 'conventions')).toEqual([]);
}
```

`src/tests/Entry.test.tsx` runs it on the Rating of the behaviors guide. Its `View` is a wrapper
built from the component's exported parts (`Rating`, `RatingStar`), never a replacement for them.
Behaviors is a devDependency: only tests import it, never `src` code that ships.

## Add a recorded answer

1. Create `src/fixtures/<name>.ts` exporting a `Scenario` (see `dashboard.ts`): the prompt, the
   agent's layout in the chunks it sends them (`node`, with every figure a `bind('/path')`, every
   value the user enters a `field('/path')`, and events in `press` or `on`), and the app's data
   batches with the chunk each arrives after (see `blockSources.ts` for a form).
2. Add `{ ...scenario, ...toStreams(scenario) }` to `SCENARIOS` in `src/fixtures/scenarios.ts`:
   the playground and the docs page list it from there.
3. Add a test that renders it through every format and leaves no skeleton at the end.

## Commands

```bash
pnpm --filter @wallarm-org/gen-ui test:run    # rstest, every format
pnpm --filter @wallarm-org/gen-ui typecheck
pnpm --filter @wallarm-org/gen-ui build       # rslib → dist/, same layout as src/
```

The playground app has two demos that replay the fixtures: `/gen-ui` (answers in the Wally chat)
and `/gen-ui-playground` (pick a prompt, watch the agent lay out the answer while the app fills its
data). The docs site embeds the same `GenUiPlayground` on its Generative UI playground page.

```bash
pnpm turbo run build --filter=@wallarm-org/design-system   # the playground reads the built theme
pnpm --filter @wallarm-org/playground dev
```

## Bundle size

Sizes in KiB for a minified browser bundle, with gzip sizes in parentheses. Measured on 2026-12-23
with esbuild 0.28.2 from `dist`, exporting all symbols as ESM and keeping React, React DOM and
the design system external. Re-measure after a dependency bump.

| Entry | Size | Most of it |
| --- | --- | --- |
| `.` (the catalog) | 166 (49) | zod 4 |
| `/a2ui` + the catalog | 614 (167) | `@a2ui/web_core`, Zod 3 and Zod 4 |
| `/a2ui/express` | 707 (193) | `@a2ui/web_core`, `antlr4ng`, `@a2ui/agent` |
| `/json-render` + the catalog | 597 (139) | zod 4 with all its locales |
| `/openui` + the catalog | 632 (154) | zod 4 with all its locales, `@openuidev/lang-core` |

- Import zod as `import * as z from 'zod'`. `import { z } from 'zod'` keeps every zod locale in the
  bundle. json-render and OpenUI pull in the locales through their own imports.
- Express and the prompt have their own entry points because `@a2ui/agent` and its parser are most
  of the weight. Compile Express on the server when you can, and send the browser A2UI JSON.
- `@a2ui/agent` imports `fs` and `path` in modules gen-ui doesn't use. Rspack drops them; a
  bundler that resolves them anyway needs `fs: false, path: false` as fallbacks.

## How A2UI uses Zod

The catalog uses Zod 4. The binder and catalog serializer in `@a2ui/web_core` 0.18 use Zod 3.
`a2ui/toA2uiSchema.ts` builds their schema shape with the `zod/v3` entry point of Zod 4.
`src/tests/formats.test.tsx` checks the serialized references and how bindings parse.

Upgrade `@a2ui/react`, `@a2ui/agent` and `@a2ui/web_core` together. Version 0.19.0 of
`@a2ui/web_core` requires Zod 4 but still imports `ZodEffects`, which breaks the playground
build. Until a compatible release lands, the Zod 3 dependency remains affected by
[GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5).
