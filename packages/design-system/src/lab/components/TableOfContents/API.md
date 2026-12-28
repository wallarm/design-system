# Lab TableOfContents — API sketch

`TableOfContentsItem`, its context and classes are the DS files (`components/TableOfContents`)
re-exported: a native `<a>` in an `<li>`, no Ark. `TableOfContents` is the DS root with the lab
Button as its toggle, and the Minimized view's popover on the behaviors `popover` (kernel
`PopoverRoot` + the lab `PopoverContent`) instead of Ark's. Same props, markup and classes; the
DS tests run unchanged on it (`*.ds.test.tsx`).

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `TableOfContents` | `nav` | `navigation` | `table-of-contents` | the consumer's |
| toggle | `button` (lab Button) | `button` | `button` (kernel-owned; DS `table-of-contents-toggle`) | `{testId}--toggle` |
| list (Full) | `ul` | `list` | `table-of-contents-list` | `{testId}--list` |
| dashes (Minimized) | `div`, `aria-hidden` | none | `table-of-contents-dashes` | `{testId}--dashes` |
| popover (Minimized) | `div`, portaled | `dialog` | `popover-content` (kernel-owned; DS `table-of-contents-popover`) | `{testId}--popover` |
| `TableOfContentsItem` | `a` | `link` | `table-of-contents-item` | `{testId}--item` |

## Behavior

- Both views stay mounted and cross-fade (DS `tableOfContentsViewVariants`); the hidden one is
  `inert`. The Full list leaves through its exit fade on the lab `usePresence` (DS: Ark
  `Presence lazyMount unmountOnExit`). The list and the popover's rows are the DS
  `TableOfContentsList`, with its travelling active indicator.
- The popover opens `MOTION_DURATION_MS.press` after a mouse enters the dashes and closes
  `MOTION_DURATION_MS.sheet` after it leaves the dashes and the popover; a touch or pen tap on the dashes toggles it. Escape, an outside press and
  focus moving out close it; an item click closes it.
- A press on the dashes is not an outside press: `onOpenChange` cancels that close
  (`details.cancel()`), as Ark's `persistentElements` did.
- `initialFocus='none'`, `finalFocus='none'`: focus stays where it is on open (Ark
  `autoFocus={false}`), and nothing takes it back on close (Ark had no trigger to restore to).
- The popover anchors to the header row element (Ark: `ids.anchor` with the row's id), placement
  `bottom-end`, gutter 4.

## Migration from `components/TableOfContents`

| Today | Lab |
| --- | --- |
| the toggle's `data-slot="table-of-contents-toggle"` | `data-slot="button"` (the lab Button's kernel owns it); no DS class reads it |
| the popover's `data-slot="table-of-contents-popover"` | `data-slot="popover-content"` (the kernel owns it, `popover-api`); style by the test id or `className` |
| the header row's `id` (Ark `ids.anchor`) | no `id`: the popover anchors to the element |
| Ark popover markup (`data-scope` / `data-part`, Zag ids) | gone, as `popover-api` |
