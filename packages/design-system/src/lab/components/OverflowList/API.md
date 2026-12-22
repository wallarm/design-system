# Lab OverflowList — API sketch

DS `OverflowList` and its `OverflowListMore*` parts on the behaviors `bindOverflowFit` (the
fitting lifted out of combobox's chips) and the lab Popover, with the same API. No Ark/Zag type
or import; flat named exports only.

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `OverflowList` | `div` (the row), plus a hidden `aria-hidden` measuring layer before it | — | `overflow-list` | the consumer's |
| `OverflowListMore` | none: the lab `Popover` root | — | — | `<list>--more` |
| `OverflowListMoreTrigger` | `button` with the DS `Tag` look, through the lab `PopoverTrigger` | `button` | `overflow-list-more-trigger` | `<list>--more--trigger` |
| `OverflowListMoreContent` | the lab `PopoverContent` | `dialog` | `popover-content` | `<list>--more--content` |
| `OverflowListMoreHeader` | DS `Text` | — | `overflow-list-more-header` | `…--header` |
| `OverflowListMoreItems` | `div` of `div` per item (`data-state` `visible`/`hidden`) | — | `overflow-list-more-items` / `-item` | `…--items`, `…--items--item` |
| `OverflowListMoreCount` | `span` | — | `overflow-list-more-count` | `…--count` |

## Props

The DS's, unchanged: `items`, `itemRenderer`, `overflowRenderer`, `minVisibleItems`,
`onOverflow`, `collapseFrom`, `alwaysRenderOverflow`; `OverflowListMore` `placement`
(`trigger` | `cover`), `open`, `onOpenChange`; the parts' own props.

## Behavior

- A hidden layer renders every item and the widest chip (every item hidden); `bindOverflowFit`
  reads their widths and the row's from a ResizeObserver and decides in the next frame. At least
  one item shows (`min`), or `minVisibleItems`.
- By default the first items stay visible. With `collapseFrom='start'`, the chip leads the row
  and the last items stay visible. The popover keeps the source order.
- `onOverflow` fires when the hidden set changes.
- `placement='cover'` anchors the popover to the row, pulled up to the chip's top as it opens.

## Differences from DS

| DS | Lab |
| --- | --- |
| Widths cached per `items` array across mounts (`useOverflowItems`), the layer `display:none` once measured | The layer stays laid out (invisible); a new `items` array binds again. No cross-mount cache |
| Reads widths with `offsetWidth` in a batched pre-paint pass | ResizeObserver sizes, decided in the next frame: nothing forces layout |
| `cover` positions through Ark's `getAnchorElement` | the lab Popover's `anchor` (the row) and a measured offset |

No migration: the API is the DS's.
