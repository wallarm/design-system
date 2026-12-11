# Step 10 recon: ScrollArea

Read-only. Paths: `DS` = `packages/design-system/src/components/ScrollArea`, `LAB` = `packages/design-system/src/lab`,
`BH` = `packages/behaviors/src`, `Z` = `node_modules/.pnpm/@zag-js+scroll-area@1.43.3/node_modules/@zag-js/scroll-area/dist`,
`ARK` = `node_modules/.pnpm/@ark-ui+react@5.39.2_.../node_modules/@ark-ui/react/dist/components/scroll-area`,
`UI` = UI SDK clone `packages/core/src/components/scroll-area`.

## 1. DS public API today

### Parts (`DS/index.ts:1-14`, re-exported at `src/index.ts:850-861`, subpath `@wallarm-org/design-system/ScrollArea`)

| Part | Element | Props type | Default / fixed classes | testid |
| --- | --- | --- | --- | --- |
| `ScrollArea` (`DS/ScrollArea.tsx`) | Ark `Root` div | `ArkUiScrollArea.RootProps & TestableProps & { ref }` (so `id`, `ids`, `asChild` + div props) | `h-full outline-none` + 4 `:has()` visibility rules (`:25-29`) + `className` | consumer's; **always** wraps children in `TestIdProvider value={testId}` (`:33`), even when `undefined` |
| `ScrollAreaViewport` (`DS/ScrollAreaViewport.tsx`) | Ark `Viewport` div | Ark props **minus `className`** (`:6`) | `h-full outline-none` (`:22`), not overridable | `useTestId('viewport')` |
| `ScrollAreaContent` (`DS/ScrollAreaContent.tsx`) | Ark `Content` div | Ark props | `h-full outline-none` + `className` | `--content` |
| `ScrollAreaScrollbar` (`DS/ScrollAreaScrollbar.tsx`) | Ark `Scrollbar` div + internal Ark `Thumb` | Ark props **minus `className` / `style`** (`:30`); `orientation='vertical'` default (`:36`) | bar: `z-30 bg-transparent rounded-8 transition-opacity overflow-hidden` + `w-4 mr-3 my-auto` / `h-4 mb-3 mx-auto` (`:7-17`); thumb: `bg-badge-slate-dark-alt opacity-0 transition-opacity w-4|h-4` (`:19-28`); inline style `{top:4,bottom:4}` / `{left:4,bottom:4,right:4}` (`:42-48`, via `useMemo`) | `--scrollbar` (both orientations share it); thumb has **no** testid |
| `ScrollAreaCorner` (`DS/ScrollAreaCorner.tsx`) | Ark `Corner` div | Ark props | none | `--corner` |

- No `data-slot` on any part (component rule 3 violated; identified by Ark `data-scope="scroll-area"` / `data-part`).
- `ScrollAreaThumb` is not exported; one thumb per scrollbar, always.
- No controlled state, no callbacks, no context hook exported. Ark's `ScrollArea.Context` / `RootProvider` /
  `useScrollArea` (scrollTo, scrollToEdge, getScrollProgress) are not re-exported.
- Analytics: plain attribute pass-through; `data-analytics-id` on the viewport lands on the scroller (`DS/ScrollArea.test.tsx:156-171`). Nothing interactive besides the viewport (tab stop) and the thumb/track (pointer only).

### Look (as rendered, computed from Ark inline style + DS classes)
- Root: inline `position:relative` (Zag) – DropdownMenuContent overrides it with `style={{position:'static'}}` (`components/DropdownMenu/DropdownMenuContent.tsx:78`).
- Viewport: inline `overflow:auto`; native bar hidden by `theme/index.css:40-45` (`[data-scope='scroll-area'][data-part='viewport'] { scrollbar-width:none; ::-webkit-scrollbar{display:none} }`). Everything else gets the thin global bar (`theme/index.css:63-67`).
- Content: inline `min-width: fit-content` (Zag, `Z/scroll-area.connect.mjs:116`) – overridden with `min-w-0!` by DrawerBody, NotificationCenterBody, DropdownMenuContent.
- Vertical bar: absolute, `top:4px; bottom:4px` (DS style replaces Zag's `top:0; bottom:var(--corner-height)` – same key), `inset-inline-end:0` + `mr-3` → 3px from the right edge, 4px wide, height = root − 8. Horizontal bar: `inset-inline-start:0; inset-inline-end:var(--corner-width)` from Zag then physical `left:4px; right:4px` from DS (declared later in the same style object → physical wins in LTR, so the corner never shortens it), `bottom:4px` + `mb-3` → 7px from the bottom, 4px tall.
- Thumb: `height: var(--thumb-height)` / `width: var(--thumb-width)` inline (vars on the root), `transform: translate3d(...)` written directly onto the thumb element (`Z/scroll-area.machine.mjs:181`, 186). Rounded only by the bar's `overflow-hidden rounded-8`.
- Visibility (`DS/ScrollArea.tsx:25-29`):
  - thumb `opacity-0` → `opacity-50` when root `:has([data-overflow-y])` and thumb is under a `[data-orientation=vertical]` and has `[data-hover]` (same for x). Transition = Tailwind `transition-opacity` (150ms, `cubic-bezier(0.4,0,0.2,1)`).
  - bar `opacity-0` when root has no `[data-overflow-x|y]` descendant at all.
  - `data-scrolling` / `data-dragging` are **not read** → thumb shows only while hovered, never for keyboard / programmatic scroll; while dragging outside the area (pointerleave clears hover) it fades out mid-drag.

### Stories (`DS/ScrollArea.stories.tsx`, title `Layout/ScrollArea`, ids `layout-scrollarea--*`)
- `Vertical` (`:50-75`): 320×320 box, 50 rows `h-40` in `VStack`, `ScrollAreaScrollbar` + `ScrollAreaCorner`.
- `Horizontal` (`:78-103`): 50 columns `w-40 h-320` in `HStack`, horizontal bar + corner.
- `Virtualized` (`:124-155`): `@tanstack/react-virtual`, 10 000 rows, viewport ref = scroll element, content `h-auto min-h-full`. Its doc (`:106-123`) records an oracle bug: the overflow flag is recomputed only from a ResizeObserver on the content box, so a list that grows after mount keeps the bar hidden until a remeasure.
- Story rule violations a lab copy must not repeat: the local `Box` wrapper component (`:37-46`), `@tanstack` (lab uses `useVirtualizer` from `@wallarm-org/behaviors/react`).

### Unit tests (`DS/ScrollArea.test.tsx`)
Ref forwarding (viewport ref = `[data-part=viewport]`, the only element with inline `overflow` = `auto`; scrollbar ref; root ref = `[data-part=root]`), cascade `--viewport/--content/--scrollbar/--corner`, consumer testid wins on each part, `data-analytics-id` on the viewport. All locate by `data-part` (legacy; the lab must use testids).

### E2E (`DS/ScrollArea.e2e.ts`)
1. Visual `Vertical` screenshot. 2. Visual `Horizontal` screenshot. 3. Hover viewport (`[data-scope="scroll-area"][data-part="viewport"]` – a data-scope locator, must become a testid) + `mouse.wheel(0,300)` → screenshot (thumb visible at 50 %, moved). Baselines in `DS/ScrollArea.e2e.ts-snapshots/` (3 PNG).

### DS components that use ScrollArea internally (all swap with it)
| Component | File:line | Shape | Reads Ark markup |
| --- | --- | --- | --- |
| Calendar presets | `Calendar/CalendarPresets.tsx:100-118` | vertical | – |
| CodeSnippet | `CodeSnippet/CodeSnippetContent.tsx:153-160` | both bars + corner | `:146` `[&_[data-part=viewport]]:overscroll-none`, `:148` `[&_[data-part=viewport]:not([data-overflow-x]):not([data-overflow-y])]:!overflow-clip`; `nativeScroll` prop "while ScrollArea is unstable" (`:30-32`) |
| Drawer body | `Drawer/DrawerBody.tsx:25-38` | vertical; root `data-slot='drawer-body'`, content `data-slot='drawer-scroll-area-content'`, `min-w-0!` | `Drawer/classes.ts:23-31` reads viewport `[data-overflow-y]`, `[data-at-top]`, `[data-at-bottom]` (edge borders) |
| DropdownMenu content | `DropdownMenu/DropdownMenuContent.tsx:78-91` | vertical + corner; viewport `data-no-autofocus` (tabindex=0 until measured, `:79-82`); re-provides cascade (`:38-41`) | `DropdownMenu/classes.ts:23` `[&_[data-part=viewport]]:overscroll-none` |
| FilterDropdown | `FilterDropdown/FilterDropdownContent.tsx:67` | via DropdownMenu; restores cascade | test `FilterDropdown.test.tsx:1044-1050` |
| FilterInput field | `FilterInput/FilterInputField/FilterInputField.tsx:126-193` | `h-auto`, `maxHeight` style on root, viewport `style={{height:'auto',maxHeight:'inherit'}}` (className stripped), bar mounted conditionally `!isExpanded &&` (`:192`); re-provides cascade (`:52`) | – |
| InlineEditSelect | `InlineEdit/InlineEditSelect.tsx:29` | via Select; cascade comment | – |
| NotificationCenter body | `NotificationCenter/NotificationCenterBody.tsx:30-49` | vertical; props type is `ScrollAreaProps` | `:37` `[&>[data-part=viewport]]:min-h-0 …flex-1` |
| Select content | `Select/SelectContent.tsx:31-41` | vertical + corner, `data-no-autofocus` | – |
| Table (container) | `Table/TableInner/TableInnerContainer.tsx:94-117` | both bars + corner, root ref, viewport ref + `tabIndex={-1}` + `data-table-scroll-container` | e2e comments `Table/Table.e2e.ts:551,604` (cascade gap) |
| Table (window mode) | `Table/TableInner/TableInnerWindow.tsx:98-136` | horizontal only, viewport `style={{overflowX:'auto',overflowY:'hidden'}}` | – |
| TimeDropdown | `TemporalCore/TimeDropdown.tsx:206-246` | vertical + corner | – |
| Tabs list | `Tabs/TabsList/TabsListScrollArea.tsx` | **not** ScrollArea: native scroller with hidden bar | – |

Lab today: `LAB/DropdownMenu/DropdownMenuScrollArea.tsx` is a hand copy (vertical only, hover thumb, no drag, no track press, no wheel forwarding, no corner, `slot` prop so the lab Select list can be the root, `--thumb-y` + Tailwind `translate-y`). Used by lab DropdownMenuContent and lab SelectContent. README backlog rows `LAB/README.md:468,480` ask for "a scroll-area behavior" and "a lab `ScrollArea`". Parity configs `LAB/DropdownMenu/DropdownMenu.test.tsx:727-740`, `LAB/Select/Select.test.tsx:1594-1610` alias its slots.

## 2. Runtime behavior Ark/Zag gives today (Zag 1.43.3)

### DOM / ARIA (`Z/scroll-area.connect.mjs`)
- Root (`:45-78`): `data-scope="scroll-area" data-part="root"`, `id="scroll-area-${id}"` (Ark passes `useId()`; a consumer `id` becomes the machine id, so `<ScrollArea id="x">` renders `id="scroll-area-x"`), **`dir="ltr"` always** (DS has no `LocaleProvider`; Ark default `providers/locale/use-locale-context.js` `dir:'ltr'`), `role="presentation"`, `data-overflow-x|y`, inline `position:relative; --corner-width; --corner-height; --thumb-width; --thumb-height`.
- Viewport (`:79-107`): `role="presentation"`, `data-ownedby`, `id="scroll-area-…:viewport"`, `data-at-top|bottom|left|right`, `data-overflow-x|y`, **`tabIndex = 0` only when neither axis is hidden** (`:94`, i.e. both overflow, plus the first render before measuring), inline `overflow:auto`, CSS vars `--scroll-area-overflow-{x,y}-{start,end}` (`Z/scroll-area.machine.mjs:229-232`).
- Content (`:108-119`): `id`, `role="presentation"`, `data-overflow-x|y`, inline `min-width:fit-content`.
- Scrollbar (`:120-162`): `data-ownedby`, `data-orientation`, `data-scrolling`, `data-hover`, `data-dragging`, `data-overflow-x|y`; inline `position:absolute; touch-action:none; user-select:none` + placement. No role / aria-hidden.
- Thumb (`:163-185`): `data-ownedby`, `data-orientation`, `data-hover`, `data-dragging`; inline `height:var(--thumb-height)` / `width:var(--thumb-width)`.
- Corner (`:186-205`): `data-hover`, `data-state="hidden|visible"`, `data-overflow-x|y`, absolute bottom/inline-end, `var(--corner-width|height)`.
- Initial context (`Z/scroll-area.machine.mjs:20-45`): `hiddenState` all `false` → **first render has `data-overflow-x` and `-y` on every part and `tabindex=0`** until the first measure; `atSides` `{top:true,left:true}`.

### Measuring (`setThumbSize`, `Z/scroll-area.machine.mjs:138-233`)
- Skips when `scrollHeight===0 || scrollWidth===0` (hidden area keeps old state).
- Overflow: `scrollbarYHidden = clientHeight >= scrollHeight` (strict, no tolerance).
- Thumb size: `max(20, min(bar.offsetHeight, clientHeight − barPadding − thumbMargin) × clientHeight/scrollHeight)`; `MIN_THUMB_SIZE = 20` (`:11`). DS bars have no padding, thumbs no margin.
- Thumb offset: `min(maxOff, max(0, scrollTop/(scrollH−clientH) × maxOff))`, `maxOff = bar − thumb`; x in RTL clamps to `[−maxOff, 0]`.
- Corner size `{scrollbarY.offsetWidth, scrollbarX.offsetHeight}` only when both overflow and a corner element exists; else 0×0.
- At-sides (`Z/utils/scroll-sides.mjs`): threshold 1px; **an axis that overflows by ≤1px, or not at all, gets neither `at-top` nor `at-bottom`**; RTL handles negative scrollLeft.
- Triggers: `viewport.scroll` (sync, every scroll event, `:72-74`); ResizeObserver on **content and root only** → `setTimeout(…,1)` → measure (`:373-388`; so content children growing inside an `h-full` content are missed); IntersectionObserver on the viewport, once on first `intersectionRatio>0` (`:389-405`; handles mount while hidden); `watch` on `dir` / hiddenState hash (`:64`).

### Hover / scrolling timing
- `hovering` true on root `pointerenter` **and every `pointermove`** (any pointer type incl. touch), false on `pointerleave` unless `relatedTarget` is inside (`connect:53-70`); `checkHovering` on start reads `viewport.matches(':hover')` (`machine:234-239`). No delay either way – the 150ms CSS transition is the only fade.
- `scrollingX|Y` true on a scroll delta, cleared 1000ms after the last (`SCROLL_TIMEOUT`, `:12`, `setScrolling :240-266`); also set while dragging. DS CSS ignores it.
- `touchModality` and `programmaticScroll` are set but never read; viewport `onWheel/onTouchMove/onPointerMove/onPointerEnter/onKeyDown` send `user.scroll`, which no state handles (dead).

### Pointer
- Thumb `pointerdown` (button 0) → `dragging`, records start point and scrollTop/Left (`machine:95-98`, `startDragging`). No `stopPropagation`.
- Track `pointerdown` (button 0, target is the bar itself, not the thumb) → **jump**: scroll so the thumb centres on the pointer (`scrollToPointer :267-305`), then `dragging` from there; `stopPropagation()`. **No paging, no repeat**, no Alt variant.
- While dragging (`trackPointerMove`, `:437-452` → `dom-query/pointer-move.mjs`): document `pointermove/pointerup/pointercancel/contextmenu`, no pointer capture, text selection disabled on the document; moves ignored while the point is within 5px (10 touch) of the **viewport origin** (a Zag quirk, effectively no threshold); a mouse move with `buttons===0` ends. `scrollTop = startScrollTop + Δy/maxOff × (scrollH − clientH)` (`setDraggingScroll :319-372`), no clamp (the browser clamps). No Escape cancel. Bar `pointerup` → idle.
- Wheel over a bar (`trackWheelEvent :406-436`): non-passive listener on each bar **found at machine start** (a bar mounted later – FilterInputField – gets none); scrolls only the bar's own axis by raw `deltaY/deltaX` (no `deltaMode` handling), `preventDefault` unless at that edge (then the page scrolls); ignores `ctrlKey`.

### Keyboard / focus
None of its own: the viewport is a native scroller. Tab stop only when both axes overflow (above), though Chromium's focusable-scrollers makes a scroller with nothing focusable inside a Tab stop anyway (`LAB/Select/API.md:657-661`, `LAB/README.md:304`). Consumer evidence of the gap: rules/core-frontend `PointSelector/StepMenu.tsx:77` sets `tabindex=0` on the viewport by hand; `rules-frontend-wt/.../keyboard-only-flow.e2e.ts:159` axe `scrollable-region-focusable`.

### RTL
DS never gives Ark a `dir`, so every ScrollArea root carries `dir="ltr"`: on an RTL page the area's content lays out LTR and the vertical bar stays on the right. Zag's RTL math is never exercised.

### Nested
Zag scopes its queries by `data-ownedby` (`Z/scroll-area.dom.mjs:9-14`), so behavior is per instance. The **DS CSS is not**: `:has([data-overflow-y])` and the descendant `[data-orientation=vertical] [data-part=thumb][data-hover]` rules on an outer root match an inner area's parts (and any Ark `data-part=thumb` – Slider, Switch – under a vertical-oriented ancestor).

### Controlled props / events
None (Ark exposes `id`, `ids`, `dir`, `getRootNode`; DS forwards `id`/`ids`).

## 3. UI SDK equivalent (`UI/`)
- `scroll-area.ts` (definePrimitive: slots `root, viewport, content, scrollbar, thumb, corner, scroll-to-end`; options `type` (`auto|always|scroll|hover`, default hover), `scrollHideDelay` 600, `stickToEnd`, `controller`). `scroll-area-model.ts`: pure math (thumbGeometry, draggedPosition, positionAt, pageDirection, wheelPixels, scrollbarShown, followsEnd) – `minThumbSize 16`, overflow tolerance 1. `scroll-area-pointer.ts`: wheel forwarding (deltaMode-aware, both axes), thumb drag on `createDragSession` (capture, Escape restores), track press = page + hold-to-repeat, Alt = jump+drag. `scroll-area-view.ts`: rAF-batched measure, per-scrollbar ResizeObserver (track length/thickness), viewport RO on itself **and its children** + MutationObserver, hover ignoring touch, 150ms scroll-end, visibility with hide delay, `bindTabStop` (tab stop when scrollable and holding nothing focusable), stickToEnd, easing, RTL by sign/computed style. Thumb vars written on the **scrollbar** element (non-inherited root vars for per-frame values). Scrollbar/corner `aria-hidden="true"`. Content `min-width:fit-content` only while a horizontal scrollbar exists. React adapter `packages/react/src/scroll-area.tsx` (OrientationContext for the thumb). Specs `tests/specs/scroll-area*.spec.ts` (spec, rtl, a11y, enhancements, ssr …).
- Portable as is: the model math (with Zag constants: min thumb 20, strict overflow, Zag `getScrollSides` for at-*), wheel forwarding (narrowed to the bar's axis for parity), thumb drag (with `capture:false`, `coalesce:false`, `swallowClick:false`, no Escape for parity), per-bar RO, viewport RO + children + MutationObserver, `bindTabStop`, `isRTL`. Not ported (parity / YAGNI): `type`/`scrollHideDelay` visibility engine (DS look = hover only), track paging (Zag jumps), stickToEnd, controller, scroll-to-end, easing, `live` (kernel has none – use `paintStyle` / direct attribute writes).

## 4. Kernel fit
Exists: `BH/behaviors/drag.ts` (`bindDrag`, `createDragSession`, options `capture/coalesce/swallowClick/threshold/cancelOnEscape`), `BH/behaviors/paintStyle.ts` (CSS vars without a render), `BH/behaviors/repeat.ts` `holdToRepeat` (only if paging is ever wanted), `BH/kernel/definePrimitive.ts` + slot `bind`/`update`, `BH/react/createParts.tsx`, `mergeProps` (`BH/react/mergeProps.ts:84-105`: built-in wins except handlers/className/style/ref/`USER_WINS` – so a consumer `data-slot` is **dropped**), `useMergedRef`, `TestIdProvider`, `useVirtualizer`, lab `testing/stubScrollers.ts`, `lookParity`.

Missing (proposed):
- `BH/primitives/scrollArea/scrollAreaPrimitive.ts` – `scrollArea` primitive, slots `root, viewport, content, scrollbar` (prop `orientation`), `thumb`, `corner`; state `{ overflowX, overflowY }` only (rendered, so SSR/CSS `:has` work); everything per-frame written in `bind` (hover, at-*, scrolling, dragging, corner state, CSS vars). No options, no controlled keys.
- `BH/primitives/scrollArea/scrollAreaModel.ts` (+ test) – pure: `thumbGeometry(metrics, track, min=20)`, `draggedPosition`, `jumpPosition` (Zag `scrollToPointer`), `scrollSides` (Zag `getScrollSides`), `overflows` (strict). Port header + THIRD_PARTY_NOTICES entry (from `UI/scroll-area-model.ts`, `scroll-area-pointer.ts`, `scroll-area-view.ts`).
- `BH/primitives/scrollArea/ScrollArea.tsx` – React parts via `createParts`.
- `BH/behaviors/tabStop.ts` – `bindTabStop(el, wanted)` + `holdsFocusable`, ported from `UI/../../foundation/focus/tabbable.ts:138-…` (only if decision D2 = fix).
- `paintAttrs(el, attrs(), subscribe)` next to `paintStyle` (toggle `data-*` without a render), or inline `toggleAttribute` as `DropdownMenuScrollArea` does (`:17`). Prefer inline until a second user.
- Guard `typeof ResizeObserver/IntersectionObserver === 'undefined'` (consumers stub them because DS throws: core-frontend `apps/host/rstest.setup.ts:58-63`).
- Lab: `LAB/ScrollArea/{ScrollArea,ScrollAreaViewport,ScrollAreaContent,ScrollAreaScrollbar,ScrollAreaCorner}.tsx, index.ts, API.md, ScrollArea.stories.tsx, ScrollArea.test.tsx`, `LAB/primitives/ScrollArea.stories.tsx`; then replace `DropdownMenuScrollArea` (lab DropdownMenu, lab Select) and drop README rows 468/480.

## 5. Forward-looking public API (API_CONVENTIONS.md)
Keep the five flat parts and names (§8). No state, so §1–§6 do not apply; no context hooks (§12); no `ids`, no `dir` (§11).

```ts
interface ScrollAreaProps extends ComponentPropsWithRef<'div'>, TestableProps {}            // root
interface ScrollAreaViewportProps extends ComponentPropsWithRef<'div'>, TestableProps {}     // scroller; ref → virtualizer; className now allowed
interface ScrollAreaContentProps extends ComponentPropsWithRef<'div'>, TestableProps {}
interface ScrollAreaScrollbarProps extends Omit<ComponentPropsWithRef<'div'>, 'children'>, TestableProps {
  orientation?: 'vertical' | 'horizontal'; // default 'vertical'; className/style now allowed
}
interface ScrollAreaCornerProps extends ComponentPropsWithRef<'div'>, TestableProps {}
```
DOM: `data-slot` `scroll-area`, `scroll-area-viewport`, `-content`, `-scrollbar`, `-thumb`, `-corner`; keep `data-overflow-x|y` (root, viewport, content, scrollbar, corner), viewport `data-at-top|bottom|left|right`, `data-hover` (scrollbar, thumb, corner), `data-orientation`, `data-scrolling`, `data-dragging`, corner `data-state`, `--thumb-width|height`, `--corner-width|height`, viewport `--scroll-area-overflow-*`. Test ids: `{id}`, `--viewport`, `--content`, `--scrollbar` (unchanged, both bars), `--thumb` (new), `--corner`.
Deferred additive: `type`/`scrollHideDelay`, `stickToEnd`, a controller, `ScrollAreaThumb` export, `asChild`.

### Breaks → `MIGRATION.md` section `scroll-area-api (ScrollArea)`
| # | Before → after | Codemod | Consumer uses (`~/Projects/wallarm`, excl. dist/worktrees) |
| --- | --- | --- | --- |
| 1 | Ark markup gone: `[data-scope=scroll-area]`, `[data-part=root|viewport|content|scrollbar|thumb|corner]` → `[data-slot=scroll-area(-…)]`; Ark ids (`scroll-area-…:viewport`), `data-ownedby`, root `dir="ltr"` | report: grep selectors / `querySelector` | 6 sites: sessions-api `attack-preview/drawer/model/lib.ts:18-19`; wallarm-cloud-console `app/ui/app-theme/index.css:176-177`; `PointSelector/StepMenu.tsx` (core-frontend `:128`, rules-frontend `:77`); CommandSnippet comments only. DS-internal at the swap: `Drawer/classes.ts:23-31`, `CodeSnippetContent.tsx:146-148`, `DropdownMenu/classes.ts:23`, `NotificationCenterBody.tsx:37`, `theme/index.css:40-45`, `ScrollArea.e2e.ts:23` |
| 2 | `id` lands verbatim (Ark rendered `scroll-area-${id}`); `ids` removed | report | 0 |
| 3 | `asChild` removed on all parts (Ark gave it) | report | 0 |
| 4 | A root with no `data-testid` no longer resets the cascade (`DS/ScrollArea.tsx:33` provides `undefined`); parts derive from a ScrollArea-private context, children keep the outer cascade | report; DS workarounds (`DropdownMenuContent.tsx:38`, `FilterInputField.tsx:52`, `FilterDropdownContent.tsx:67`, `InlineEditSelect.tsx:29`, Table e2e `:551,604`) become no-ops | descendants gain derived test ids (additive DOM) |
| 5 | Behavior fixes (named oracle bugs, see §7): tab stop, RTL, content growth, late-bar wheel, nested CSS, first-frame flags, (D3) content min-width | report text | rules-frontend/core-frontend StepMenu tabindex hack becomes redundant |
| 6 | Type surface: `ScrollAreaProps` etc. no longer extend Ark types (`ids`, `asChild`, Ark `ScrollArea.RootProps`); NotificationCenterBody's `Omit<ScrollAreaProps,'children'>` follows | `tsc` | 0 external type imports found |
Not breaking: `className` on Viewport/Scrollbar, `style` on Scrollbar, `--thumb` test id, thumb `data-*`, thumb vars written on the scrollbar instead of the root (0 readers outside lab).
Consumer usage of the component: 10 files across core-frontend (2), flow-management-frontend (1), sessions-api (2), wallarm-cloud-console (2) + agl-155 copy (4): all plain `ScrollArea > Viewport > Content` + one `Scrollbar`; props used: `className`, `data-testid`, `orientation`, viewport `style` – all survive.

## 6. Parity checks (Storybook :6007, DS `layout-scrollarea--*` vs lab `behaviors-lab-components-scrollarea--*`)
1. At rest screenshots equal (Vertical, Horizontal, Both, Virtualized): thumb hidden, bars transparent.
2. Bar geometry: vertical rect `right = root.right − 3`, `top = root.top + 4`, `height = root.h − 8`, width 4; horizontal `bottom = root.bottom − 7`, `left/right = 4`, height 4; corner 4×4 only when both overflow, `data-state`.
3. Hover root → `data-hover` on bar, thumb, corner at once; thumb opacity 0 → 0.5 over 150ms; pointerleave clears at once; touch press shows / lift hides.
4. Thumb size `max(20, barLen × client/scroll)`, offset formula; compare `getComputedStyle(thumb).height` and `transform` after `wheel(0,300)` and at the end.
5. Data attrs after load / scroll: `data-overflow-*` on all five parts, `data-at-*` (incl. the ≤1px rule), `--scroll-area-overflow-*`, `data-scrolling` set then cleared 1000ms after the last scroll.
6. Thumb drag 50px → `ΔscrollTop = 50/maxOff × (scrollH − clientH)`; drag outside the root → `data-hover` dropped (thumb fades) as in Zag; document text selection disabled during drag; `buttons===0` move ends.
7. Track press below/above the thumb → jump (thumb centred on pointer) then drag continues until release; right button ignored.
8. Wheel over the bar scrolls the viewport, not the page; at the edge the page scrolls; ctrl+wheel ignored.
9. Virtualized: oracle bar stays hidden after the list grows (record it); lab per D4.
10. Tab: oracle Vertical story viewport has no `tabindex` (Chromium still stops on it); lab per D2.
11. Mount hidden then shown (lab DropdownMenu long list, Tabs panel): thumb sized on first show.
12. Swapped consumers: Drawer edge borders on scroll (`at-top`/`at-bottom`), CodeSnippet `overflow-clip` with no overflow, Table both bars + corner, FilterInputField collapsed bar wheel, Select/DropdownMenu lists (existing `lookParity` configs).
13. RTL wrapper (`dir="rtl"`): oracle stays LTR; lab per D1.

## 7. Risks and decisions (recommendations)
- **D1 RTL (oracle bug O1: root forced `dir="ltr"`)** – drop the attribute; the area follows the page (vertical bar to the left, x math from Zag/UI SDK). Recommend fix; same call as lab DropdownMenu API.md RTL note.
- **D2 Tab stop (O2: `tabindex=0` only when both axes overflow, plus a first-render flash)** – port UI SDK `bindTabStop`: stop when either axis overflows and nothing focusable inside. Recommend fix (axe `scrollable-region-focusable`; StepMenu hack). Keep `data-no-autofocus` handling in DS Select/DropdownMenu twins.
- **D3 Content `min-width: fit-content` (O3: always, so vertical-only areas scroll sideways invisibly)** – UI SDK rule (only while a horizontal scrollbar is mounted). Visible layout change for wide unbreakable content without a horizontal bar; DS `min-w-0!` overrides become no-ops. Recommend adopt, needs user OK (it is a look change).
- **D4 Content growth (O4: RO on content/root only)** – also observe the viewport and the content's children (+ MutationObserver). Recommend fix; Virtualized story doc becomes obsolete.
- **O5 Late-mounted scrollbars get no wheel forwarding** – bind per bar in the slot `bind`; fix.
- **O6 Nested / foreign-part CSS leak** (`:has` + descendant `[data-part=thumb]`) – scope with `data-slot` and child combinators; fix (no visible change outside nested/Slider cases).
- **O7 First frame shows both `data-overflow-*`** – start from `false` and measure in a layout effect before paint; fix.
- **O8 Firefox line-mode wheel over the bar scrolls 3px** (no `deltaMode`) – port `wheelPixels`; fix.
- Keep 1:1 (not bugs, DS look): hover-only visibility, no hide delay, thumb fades when a drag leaves the area, track jump (no paging), min thumb 20, 1000ms scrolling flag, touch counts as hover, no Escape cancel during drag.
- **Risk: `data-slot` override.** DrawerBody passes `data-slot='drawer-body'` to the root and Drawer CSS keys on it; kernel `mergeProps` drops a consumer `data-slot`. Give the lab root an internal-only `slot` (as `DropdownMenuScrollArea` does, also needed by the lab Select list) or move Drawer CSS to `[data-slot=scroll-area]` under `drawer-body` wrapper. Recommend the internal prop (not in the public type).
- **Risk: cascade change (#4)** adds test ids inside Table/menus; run the DS swap e2e with care.
- **Risk: jsdom** – no layout; use `stubScrollers` and RO/IO guards; e2e must run in CI (memory: never local e2e:docker).
- **Risk: perf** on Table with thousands of cells: write per-frame vars on the scrollbar/thumb, not the root (root var writes restyle the subtree); measure in rAF, read-then-write.
- **Risk: React Compiler** – all metrics in `bind`, no ref reads in render; no `useMemo` (DS `ScrollAreaScrollbar` hand-memoizes the style).
- Stories: no `Box` wrapper, rows precomputed, kernel `useVirtualizer` instead of `@tanstack`; add Both axes, Nested, RTL stories; e2e by `data-testid`.
