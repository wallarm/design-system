# Lab Page — API sketch

The DS `Page` (`components/Page`), re-exported: the frame a microfrontend page renders into. No Ark,
no behavior and no behaviors primitive to sit on, so the twin is the same code and 1:1 by
construction. The header actions and toolbar controls are the consumer's; the lab stories pass the
lab `Button`, `SearchInput` and `SegmentedTabs`.

## Parts

| Part | Element | `data-slot` | Test id | Kernel part |
| --- | --- | --- | --- | --- |
| `Page` | `div` | `page` | the consumer's | none |
| `PageHeader` | `div` | `page-header` | `{id}--header` | none |
| `PageHeaderGroup` | `div` | `page-header-group` | `{id}--header-group` | none |
| `PageTitle` | `h1` | `page-title` | `{id}--title` | none |
| `PageDescription` | `p` | `page-description` | `{id}--description` | none |
| `PageActions` | `div` | `page-actions` | `{id}--actions` | none |
| `PageToolbar` | `div` | `page-toolbar` | `{id}--toolbar` | none |
| `PageContent` | `div` | `page-content` | `{id}--content` | none |

`PageHostProvider` / `usePageHost`: the host shell's context; `Page` reports `{ name, fullSize,
fixedHeight }` to it.

## Props

The DS props, unchanged: `Page` takes `name`, `title`, `fullSize`, `fixedHeight`, `contained`;
`PageHeader` takes `sticky`; every part takes its element's attributes and `ref`.

## Migration from `components/Page`

None: the same component.
