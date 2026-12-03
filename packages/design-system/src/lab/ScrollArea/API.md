# Lab ScrollArea — API sketch

DS `ScrollArea` on the kernel `scrollArea` primitive (`@wallarm-org/behaviors/react`
`createScrollAreaParts`; Zag's model, R156), styled with the DS classes. No Ark/Zag type or
import. No state, callbacks or context hooks of its own (API_CONVENTIONS §1–§6 do not apply).

## Sketch

```tsx
<ScrollArea data-testid='requests'>
  <ScrollAreaViewport ref={virtualizer.connect} className='overscroll-none'>
    <ScrollAreaContent>{rows}</ScrollAreaContent>
  </ScrollAreaViewport>
  <ScrollAreaScrollbar />
  <ScrollAreaScrollbar orientation='horizontal' />
  <ScrollAreaCorner />
</ScrollArea>
```

## Parts

| Part | Element | `data-slot` | test id | Attributes |
| --- | --- | --- | --- | --- |
| `ScrollArea` | `div` (`role=presentation`) | `scroll-area` | `{id}` | `data-overflow-x\|y` |
| `ScrollAreaViewport` | `div`, the scroller (`ref`) | `scroll-area-viewport` | `--viewport` | `data-overflow-*`, `data-at-top\|bottom\|left\|right`, `--scroll-area-overflow-{x,y}-{start,end}`, `tabindex=0` (or `-1` when nothing overflows) per O2 |
| `ScrollAreaContent` | `div` | `scroll-area-content` | `--content` | `data-overflow-*` |
| `ScrollAreaScrollbar` | `div` + its thumb `div` | `scroll-area-scrollbar`, `scroll-area-thumb` | `--scrollbar` (both bars), `--thumb` (new) | `data-orientation`, `data-hover`, `data-scrolling`, `data-dragging`, `data-overflow-*`; `--thumb-height\|width` on the bar, `transform` on the thumb |
| `ScrollAreaCorner` | `div` | `scroll-area-corner` | `--corner` | `data-state`, `data-hover`, `data-overflow-*`; `--corner-width\|height` |

The root's `data-testid` is the base of these parts only: it neither resets nor replaces the
cascade its children see (DS and kernel cascades both; #4). Internal: `ScrollAreaRoot`
(`ScrollAreaRoot.tsx`, not exported) takes `slot` (`'scroll-area' | 'drawer-body' |
'select-list'`, the root `data-slot` DS CSS keys on) and `tabStop` (`false` for active-descendant
lists). Lab DropdownMenuContent and SelectContent render it; DrawerBody will.

## Props

```ts
interface ScrollAreaProps extends Omit<ComponentPropsWithRef<'div'>, 'dir' | 'slot'>, TestableProps {}
interface ScrollAreaViewportProps extends ComponentPropsWithRef<'div'>, TestableProps {}   // className now allowed
interface ScrollAreaContentProps extends ComponentPropsWithRef<'div'>, TestableProps {}
interface ScrollAreaScrollbarProps extends Omit<ComponentPropsWithRef<'div'>, 'children'>, TestableProps {
  orientation?: 'vertical' | 'horizontal'; // default 'vertical'; className / style now allowed
}
interface ScrollAreaCornerProps extends ComponentPropsWithRef<'div'>, TestableProps {}
```

`ScrollArea` is typed `(props: ScrollAreaProps) => ReactElement`. `dir` and `slot` are left out
of the root (a `dir` prop is banned, §11; the root slot is internal, so `<ScrollArea
slot='drawer-body' />` is a type error).

## Look

DS classes, plus Zag's inline geometry as Tailwind (R160: only measured values stay inline):

- root `relative` (lab DropdownMenu passes `static`, the DS inline override) `h-full outline-none`
  and the four visibility rules, rewritten on the root's own `data-overflow-*` and child
  combinators (`[&[data-overflow-y]>[data-slot=scroll-area-scrollbar][data-orientation=vertical]>[data-slot=scroll-area-thumb][data-hover]]:opacity-50`, …);
- viewport `overflow-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden` (the theme rule
  reads `data-scope`) `h-full outline-none`;
- content `min-w-fit h-full outline-none`;
- scrollbar `absolute touch-none select-none` + `end-0 top-4 bottom-4` (vertical) /
  `start-0 left-4 right-4 bottom-4` (horizontal) (the DS inline 4 px offsets);
- thumb `h-(--thumb-height)` / `w-(--thumb-width)`;
- corner `absolute bottom-0 end-0 w-(--corner-width) h-(--corner-height)`.

Look parity (`ScrollArea.test.tsx`, Vertical / Horizontal / Both) holds through
`testing/scrollAreaParity.ts`. Differences no look reads: the corner `data-state` is written on
the first measure (Zag renders `visible` before it), the thumb vars sit on the bar instead of the
root.

## Behavior (Zag's, R156)

Copied 1:1: hover-only thumb (`data-hover` on any pointer, touch too; it fades when a drag leaves
the area), min thumb 20 px, strict overflow, the 1 px at-sides rule, 1000 ms `data-scrolling`,
track press jumps (no paging), no Escape during a drag, wheel over a bar scrolls that bar's axis
(the page at the edge, `ctrl` ignored).

## Oracle bugs (O) — fixed unless noted

- **O1** root `dir="ltr"` always: dropped; right to left follows the page (`RTL` story).
- **O2** `tabindex=0` only when both axes overflow (and a first-render flash): the viewport is a tab
  stop while either axis overflows and nothing inside is focusable (`bindTabStop`); `tabStop={false}`
  (internal) for the Select and DropdownMenu lists. StepMenu's hand `tabindex` becomes redundant.
  A viewport that overflows on neither axis gets `tabindex=-1` (UI SDK 4a222ce7): the oracle writes
  none, and Chromium makes one that overflows by under a pixel a tab stop it can't scroll. Side
  effect: a click on text that can't take focus inside such a viewport focuses the viewport, where
  DS sends focus to `body`, and the next Tab starts from it. Integer `scroll*` / `client*` sizes
  can't tell a sub-pixel overflow from none, so every non-scrolling viewport gets the `-1`.
- **O3** content `min-width: fit-content` always: **copied** (a look change; additive on request).
- **O4** content growth missed (ResizeObserver on content and root only): the viewport, the
  content's children and child mutations are observed (`Virtualized`).
- **O5** a bar mounted after start gets no wheel forwarding: bound per bar.
- **O6** the `:has()` / descendant visibility rules reach a nested area's (or another widget's)
  parts: scoped by `data-slot` and child combinators (`Nested`).
- **O7** both `data-overflow-*` on the first frame: start `false`, measured before paint.
- **O8** a line-mode (Firefox) wheel over a bar scrolls 3 px: `deltaMode` handled.

## Differences (named, probed in the step 10 measurements doc, Task 5)

- **SA-L1** thumb drag and track jump land 1–2 px off DS (352 vs 351, 1825 vs 1823): rounding of
  the same formula.
- **SA-L2** `html` `user-select: none` during a drag (the kernel sets it on every platform; Zag only
  on iOS).
- **SA-L3** `data-scrolling` stays on the bar until its 1000 ms timeout after a drag released
  outside it (Zag clears it on release); no DS style reads it.
- **SA-L4** right to left, the vertical bar sits flush to the left edge (`mr-3` is physical; a
  mirror would be `me-3`). DS has no right to left at all (O1).
- **SA-L5** the corner `data-state` is written on the first measure (Zag renders `visible`
  before it; only jsdom never measures).

## Migration from `components/ScrollArea` (`scroll-area-api`)

| # | Before → after | Codemod |
| --- | --- | --- |
| 1 | `[data-scope=scroll-area]`, `[data-part=…]`, Ark ids, `data-ownedby`, root `dir="ltr"` → `[data-slot=scroll-area(-…)]` | report |
| 2 | root `id` verbatim (was `scroll-area-${id}`); `ids` removed | report |
| 3 | `asChild` removed on all parts | report |
| 4 | the root no longer re-provides the cascade (children keep the outer one; parts derive from the root's test id) | report |
| 5 | behavior fixes O1, O2, O4–O8 | report text |
| 6 | props no longer extend Ark types | `tsc` |

Not breaking: `className` on the viewport and scrollbar, `style` on the scrollbar, the `--thumb`
test id, thumb `data-*`.
