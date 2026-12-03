# Drawer — Analytics Gaps

Per [`docs/metrics/contract.md`](../../../../../docs/metrics/contract.md) (Closed-Target Gaps). It
records the gaps this folder declares, not every closed target of the Drawer family: interactive
targets that a consumer cannot put `data-analytics-id` / `data-analytics-props` (or any `data-*` /
`aria-*` / `ref`) on, with the workaround, the owner and the next decision point. The `/Dialog` parts are the same components
(`DialogSkeleton` is `DrawerSkeleton`, `DialogClose` is `DrawerClose`), so it covers both.

The panel's own × is not a gap: `DrawerHeader` adds its automatic `DrawerClose` only when none is
among its children, so an explicit `DrawerClose` with your attributes replaces it.

## SK-1 — The × in `DrawerSkeleton` / `DialogSkeleton`

- **Where:** `DrawerSkeleton.tsx`, the `DrawerClose` in its header (`{id}--skeleton--close`). It is
  on screen only while the panel's code loads, and it is not reachable by keyboard: keyboard users
  press Escape.
- **Why it is closed:** the skeleton renders the × itself, so the × always has `tabIndex={-1}` and
  a mousedown `preventDefault()`. Without the first it would take the initial focus; without the
  second a press that ends in no click would leave focus on it. Either way focus drops to `<body>`
  when the panel replaces the skeleton, and it has to stay on the content, which outlives the swap.
  So `DrawerSkeleton` takes no × from the consumer and has no `{...rest}`: besides `data-testid`
  and `ref`, which go to its root, a `data-*` or `aria-*` passed to it is dropped.
- **Workaround:** the root's `onOpenChange(false)`. A click on the × ends there, as Escape and an
  outside press do, so it counts the dismissal but does not single out the ×. In a managed overlay
  the root takes `controller.rootProps`, so the same dismissal also makes `open()` resolve
  `undefined`.
- **Owner:** Design System team.
- **Next decision point:** when a consumer needs the × click itself, not only the dismissal. Export
  a part that keeps both focus rules, composes the consumer's `onMouseDown` and forwards `{...rest}`
  to its `<button>`, and let `DrawerSkeleton` take it in place of its own ×. No `closeProps` escape
  hatch.
- **Tests:** `Drawer.test.tsx`, `describe('DrawerSkeleton')`, for both `Drawer` and `Dialog`: the ×
  has `tabindex="-1"`, its mousedown default is prevented, and a click on it calls
  `onOpenChange(false)`.
