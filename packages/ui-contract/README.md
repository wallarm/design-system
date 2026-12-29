# @wallarm-org/ui-contract

The contract between Wallarm APIs and the UI: which widgets exist, what data each takes and what
they are called. It has no React and no design-system components, only [zod](https://zod.dev)
schemas and constants, so a backend toolchain, a renderer and an agent can all depend on it.

```bash
pnpm add @wallarm-org/ui-contract zod
```

## The naming rule

A widget kind is the design-system component that draws it, in lowercase kebab-case: `BarList` is
`bar-list`. One kind, one component. A kind exists only once its component exists in
`@wallarm-org/design-system`.

## Widget kinds

A widget arrives as a `WidgetResult`: `{ type, displayName?, data: { displayName?, key?, value,
percentage? }[] }`. What `data` holds for each kind is written once, as a schema, in
`WIDGET_TYPES[kind].data` (`src/widgetTypes.ts`); the table below and the generated JSON Schema
repeat it.

| Kind         | Former spelling | Component   | Data                                                                                                  |
| ------------ | --------------- | ----------- | ----------------------------------------------------------------------------------------------------- |
| `metric`     | `single-value`  | `Metric`    | One point; `key` and `displayName` are empty. No point renders `—`.                                   |
| `line-chart` | `timeseries`    | `LineChart` | One series. `key` is an RFC 3339 time, points oldest first, every bucket present.                     |
| `pie-chart`  | `pie-chart`     | `PieChart`  | One point per slice. The label is `displayName`, or `key` when it is empty.                           |
| `bar-list`   | `top-list`      | `BarList`   | Rows in the server's order, labelled the same way. The percent is the server's `percentage` (0-100). |

A former spelling is still accepted on input; `toWidgetType` turns it into its kind. The title of a
widget is the title its caller passes, else `displayName`.

## What is in the package

```ts
import {
  NUMBER_FORMATS, // 'number' | 'compact' | 'percent' | 'bytes' | 'ms'
  TIME_FORMATS, // 'time' | 'date' | 'datetime'
  toWidgetType, // 'top-list' -> 'bar-list'; an unknown string -> undefined
  WIDGET_TYPES, // kind -> { number, aliases, description, data }
  widgetInput, // what a renderer takes: { result, title?, format?, timeFormat? }
  widgetResult, // the REST JSON of one widget
} from '@wallarm-org/ui-contract';
import { WIDGET_RESULT_FIXTURES } from '@wallarm-org/ui-contract/fixtures';
```

`widgetResult` keeps `type` a plain string: a kind this version does not know still parses, and a
renderer shows a fallback instead of failing.

Two files are generated from the sources and shipped for readers outside TypeScript:

- `ui-contract.schema.json`: the JSON Schema of `WidgetResult` and `WidgetInput`, with the kinds and the
  data of each.
- `proto/wallarm/type/v1/widget_type.proto`: the protobuf enum of the kinds. Each value carries
  its spelling and its former spellings as options; a field that holds a kind stays a string on the
  wire. The file is compiled by the repository that copies it, which defines those options.

## Adding a kind

1. The component exists in `@wallarm-org/design-system`.
2. Add the kind to `src/widgetTypes.ts` with the next free `number` and the schema of its `data`. Numbers and spellings are
   append-only: never reuse or change one.
3. `pnpm --filter @wallarm-org/ui-contract generate`, add its row to the table above and a fixture
   to `src/fixtures.ts`.
4. Release, then bump the pinned version where the proto file is copied.
