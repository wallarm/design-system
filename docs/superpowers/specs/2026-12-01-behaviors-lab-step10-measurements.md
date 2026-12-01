# Behaviors Lab, step 10: measurements

Spec: [`2026-12-01-behaviors-lab-step10-overlays-design.md`](./2026-12-01-behaviors-lab-step10-overlays-design.md).
Recon: [`2026-12-01-behaviors-lab-step10-recon/`](./2026-12-01-behaviors-lab-step10-recon/).

## Method

- **Date:** 2026-12-01.
- **Commit:** `57a706bd` (DS components unchanged since `96729bcc`; the lab twins land in later tasks).
- **Storybook:** dev server on `http://localhost:6007` (this worktree), stories loaded through
  `iframe.html?id=<story>&viewMode=story`.
- **Browser:** headless `playwright-core` 1.63.0, Chromium 153.0.8010.12, viewport 1280×720.
- **Classic scrollbar:** Chromium on macOS follows the system's overlay scrollbars and ignores
  `--disable-features=OverlayScrollbar`; the DS theme also sets `scrollbar-width: thin` on `html`
  and `body`. The R148 rows therefore launch without `--hide-scrollbars`, with
  `--disable-features=OverlayScrollbar`, and inject
  `html,body{scrollbar-width:auto!important;scrollbar-color:auto!important}` plus a 15 px
  `::-webkit-scrollbar`, which gives a classic 15 px page scrollbar (`innerWidth` 1280,
  `clientWidth` 1265). The page is made taller than the viewport with a 3000 px block and scrolled
  to 200 before the trigger click.
- **Probes:** scratchpad scripts (`step10/probes/baseline.mjs`, `baseline2.mjs`, `baseline3.mjs`),
  never committed (R97). Focus rows log every `focusin` in capture, in real time (no paused clock).
- Each row: scenario, DS result, lab result, verdict ("equal" or the named item), oracle row.
  The lab columns are filled by the tasks that build each twin.

## Oracle baseline

### Focus with a toast over a modal (R150; decides the trap's persistent-layer default)

Story `messaging-toast--with-nested-overlays` (a DS Drawer holding a nested DS Dialog, each with a
"Show toast" button; the toast is a `success` with a static duration). Focus log is
`focusin` order.

| # | Scenario | DS result | Lab result | Verdict | Oracle row |
|---|---|---|---|---|---|
| B1 | No modal open (drawer closed with Escape after firing), Alt+T | Focus lands on the toast region (`aria-label="Notifications, bottom (alt+T)"`) and stays; Tab goes to the toast | the region ("Notifications", O3) and stays; Tab goes to the toast (Task 16) | equal but O3 | probe only |
| B2 | Drawer open, toast fired, Alt+T | Region focused, then pulled back into the drawer at once (`TOAST:region → DLG:"Show toast from drawer"`) | the region keeps focus (`focusTrap.test.ts`; Task 16 probe) | **named fix (R150)** | probe only |
| B3 | Drawer + nested Dialog open, Alt+T | Region focused, then pulled back into the dialog | the region keeps focus (Task 16 probe) | **named fix (R150)** | probe only |
| B4 | Modal open, toast Close `.focus()` | Close focused, then pulled back into the modal | the Close keeps focus (Task 16 probe) | **named fix (R150)** | probe only |
| B5 | Modal open, pointerdown (held) on the toast Close | Close focused, then pulled back into the modal | the Close keeps focus (Task 16 probe) | **named fix (R150)** | probe only |
| B6 | Modal open, Tab after Alt+T | Tab moves inside the modal (focus never stayed in the toast) | Tab goes from the region to the toast (Task 16 probe) | **named fix (R150)** | probe only |
| B7 | Modal open, click the toast Close | The toast closes (the click still lands); focus stays in the modal; every modal stays open | the toast closes, Drawer and Dialog stay open; focus is on `body` while the pointer rests over the region and returns to the dialog's "Show toast from nested dialog" when it leaves (Task 16 probe) | equal but O11 (the restore waits for the pointer, Zag `lastFocusedEl`) | probe only |

DS pulls focus out of a toast back into the modal in every case, so the lab default (a persistent
layer counts as inside every trap; `focusTrap.test.ts` "keeps focus moved into a persistent
layer") is a named fix under R150, not parity.

### M4: a press on a toast over a Drawer

Same story; Drawer open, toast fired from the drawer.

| # | Scenario | DS result | Lab result | Verdict | Oracle row |
|---|---|---|---|---|---|
| M4a | Click the toast Close (`aria-label="Close"`) | The toast closes; the **Drawer stays open** | the toast closes; the lab Drawer and its nested lab Dialog stay open (Task 12 row 9) | equal | probe only |
| M4b | Click the toast body (offset 20,10, no control under it) | The **Drawer closes** (an outside press) | the Drawer stays open (`bindPersistentLayer`) | **OB-M4** (confirmed for a press on the toast body) | probe only |

### R148: scroll lock with a classic scrollbar

Classic 15 px page scrollbar as in Method. `--sw` is `--scrollbar-width`; `-` means unset.

| Story | Phase | `html` | `body` | `clientWidth` | backdrop / positioner / content width |
|---|---|---|---|---|---|
| `overlay-dialog--basic` | before | overflow visible, pr 0, gutter auto, `--sw` - | overflow visible, pr 0, gutter auto | 1265 | - |
| | open | overflow visible, pr 0, gutter auto, `--sw` 15px | **overflow hidden, padding-right 15px**, gutter auto, `data-scroll-lock`, `data-inert` | 1280 | 1280 / 1280 / 560 |
| | closed (Escape) | as before | as before, no data attributes | 1265 | - |
| `overlay-drawer--basic` | before | as dialog | as dialog | 1265 | - |
| | open | `--sw` 15px | overflow hidden, padding-right 15px, `data-scroll-lock`, `data-inert` | 1280 | 1280 / 1280 / 640 |
| | closed | as before | as before | 1265 | - |
| `overlay-drawer--non-modal` | open | untouched | untouched | 1265 | no backdrop / 1265 / 640 |

- Zag locks the **body** (`overflow:hidden` + `padding-right` = the scrollbar width, overwriting any
  padding) and writes `--scrollbar-width` on `html`; `scrollbar-gutter` stays `auto`. The
  backdrop and positioner span the full 1280 px while open (the scrollbar is gone), 1265 px for
  the non-modal positioner (the scrollbar stays).
- The scroll position is kept across open and close. (The `scrollY` jump from 200 to 1140 in the
  probe log is Playwright scrolling the trigger into view for the click, not the lock: it happens
  before the dialog opens and does not happen with a 1000 px page.)
- The lab (UI SDK `lockScroll`) uses `scrollbar-gutter: stable` when supported (OB-M2); Task 2
  compares these widths against it. If they differ, R148 falls back to padding only.

### SearchModal (from the recon probe; it has no DS tests)

Copied from [`searchmodal.md`](./2026-12-01-behaviors-lab-step10-recon/searchmodal.md) rows marked
**[probe]** (Storybook :6007, same worktree).

| # | Scenario | DS result | Lab result | Verdict | Oracle row |
|---|---|---|---|---|---|
| S1 | Placeholder written with a `\u` escape in a JSX attribute string | The escape renders literally, not as an ellipsis (the recon text lost the escape spelling; see its line 64) | Lab stories use a real `…` | story defect, not copied | recon :64 |
| S2 | Content DOM | `role=dialog`, `tabindex=-1`, `aria-modal=true`, **no `aria-labelledby` / `aria-label`** (no Title part); positioner `--layer-index:0; --nested-layer-count:0; --z-index:auto` | `role=dialog`, `tabindex=-1`, `aria-modal=true`, `aria-label="Search"`; positioner `--layer-index:0` only | SM-B7 fixed | recon :84 |
| S3 | Initial focus | The input (Clear and Close are `tabIndex=-1`) | The input | equal | recon :85 |
| S4 | Tab | Trap cycles over the input and every item: Tab from the input → "Ask Wally"; Shift+Tab wraps to the last item | Tab and Shift+Tab stay on the input (rows `tabIndex=-1`) | S2 / SM-B3 | recon :86 |
| S5 | Escape | Closes whatever the query; focus returns to `search--trigger`; content unmounts ≈190 ms later | Closes whatever the query; focus returns to `search--trigger`; content `closed`, unmounts 182 ms later (DS 182 ms) | equal | recon :87 |
| S6 | Outside press | A click at (5,5) closes it | A click at (5,5) closes it | equal | recon :88 |
| S7 | Hotkey | Ctrl+K opens, Ctrl+K again closes (also from the input); Ctrl+Shift+K opens; `key:'л' code:'KeyK'` and `key:'K'` do not open | Ctrl+K opens, again closes (also from the input); Meta+K toggles; `л`/`KeyK` and `K` open | SM-B5 fixed | recon :95 |
| S8 | Scrollable, ArrowUp from the start | Wraps to item 29 and scrolls the body to 574 | Wraps to item 29, body `scrollTop` 574 | equal | recon :102 |
| S9 | ARIA | Input: no `role`, `aria-controls`, `aria-activedescendant`, `aria-expanded`; listbox and group unnamed; items `role=option aria-selected` with no `id` | Input `role=combobox aria-expanded aria-autocomplete=list aria-controls aria-activedescendant`; listbox labelled by the input; groups by their label; items with ids | SM-B7 fixed | recon :105 |
| S10 | Keyboard open | Highlighted `[]`; Enter → `#nav-scanner`; ArrowDown → `[1]` | Highlighted `[0]` (`aria-activedescendant` → Scanner); ArrowDown → `[1]`, then Enter → `#nav-api-security` (DS: the same after the move; Enter on `[0]` is a unit test) | SM-B1 fixed | recon :111 |
| S11 | Mouse open | Highlighted `[5]` (the row under the click point) | Highlighted `[0]`; a later pointer move highlights the row under it | SM-B2 fixed | recon :112 |
| S12 | Tab onto a row, Enter | Focused `#nav-cloud-waf`, Enter navigated to `#nav-api-security` | Tab never reaches a row (S2); Enter runs the highlighted row, the only one there is | SM-B3 fixed | recon :113 |
| S13 | Reopen Basic after filtering `sca` | Input `''`, 3 options (still filtered) | Input `''`, 16 options (unfiltered: the reset reaches `onQueryChange`) | SM-B4 fixed | recon :114 |

## Task 4: kernel `scrollArea` primitive

Probe `$SP/step10/probes/task4-scrollarea.mjs` (output `task4-scrollarea.out`) on
`behaviors-lab-primitives-scrollarea--{vertical,both-axes,nested}`. The primitive story has no DS
twin; the DS columns hold Zag's formula from recon `scrollarea.md` §2 (the DS-vs-lab rows belong
to the lab ScrollArea task).

| # | Scenario | Zag rule (DS) | Lab result | Verdict | Oracle row |
|---|---|---|---|---|---|
| SA1 | At rest, vertical (client 318, scroll 2000, bar 310) | thumb `max(20, 310 × 318/2000)` = 49.28 px, opacity 0, flags measured | thumb 49.2812 px, opacity 0, root `data-overflow-y` only, root has no `style` | equal | recon §2 Measuring |
| SA2 | Hover the viewport | `data-hover` on bar and thumb at once | `data-hover`, thumb opacity 0.5 | equal | recon §2 Hover |
| SA3 | `wheel(0,300)` | thumb offset `300/1682 × 260.72` = 46.5 px, `data-scrolling`, cleared 1000 ms later | `translate3d(0, 46.5px, 0)`, `data-scrolling` on, off at 1.3 s | equal | `ScrollArea.e2e.ts` wheel row |
| SA4 | Thumb drag 50 px | `ΔscrollTop = 50/260.72 × 1682` = 322.6 | 323; `html` `user-select: none` while dragging | equal | recon §2 Pointer |
| SA5 | Track press at the bar's bottom | jump, thumb centred on the pointer (clamped by the browser) | `scrollTop` 1682 (the end) | equal | recon §2 Pointer |
| SA6 | Wheel 100 over the bar | the bar's axis scrolls the viewport | `scrollTop` 100 | equal | recon §2 Pointer |
| SA7 | Pointer leaves | `data-hover` cleared at once | cleared, opacity 0 | equal | recon §2 Hover |
| SA8 | Both axes | corner `visible`, 4 px | corner `visible`, 4 px; horizontal thumb 27.375 px | equal | recon §2 Measuring |
| SA9 | Tab stop | Zag: `tabindex=0` only when both axes overflow | Vertical viewport `tabindex=0`; Nested outer none (it holds the inner viewport's stop), inner `tabindex=0` | O2 | recon D2 |

## Task 5: lab ScrollArea, and DropdownMenu / Select on it

Probes `$SP/step10/probes/scrollarea.mjs` (output `scrollarea.out`) on DS `layout-scrollarea--*`
against the lab half of `behaviors-lab-components-scrollarea--*` (separate page loads), and
`scrollarea-lists.mjs` (outputs `scrollarea-lists.out` at 1280×900, `scrollarea-lists-short.out`
at 1280×200 so the lists overflow) on DS `inputs-select--basic` /
`actions-dropdownmenu--with-checkbox-items` against the lab halves of their lab stories. Recon
`scrollarea.md` §6 checks 1–13. Named items `SA-L*` are in `lab/ScrollArea/API.md` → Differences.

| # | Scenario | DS result | Lab result | Verdict | Oracle row |
|---|---|---|---|---|---|
| 1 | At rest, Vertical / Horizontal / Virtualized: root screenshot | thumb opacity 0, bar transparent | element screenshots byte-equal to DS in all three | equal | `ScrollArea.e2e.ts:8-16` |
| 2 | Bar and corner geometry relative to the root | vertical bar l 313 t 4 r 3 b 4, 4×312; horizontal l 4 t 309 r 4 b 7, 312×4; corner 0×0 (one axis) | identical numbers; Both (lab only): corner 4×4 at 316,316, `data-state` | equal | recon §1 Look |
| 3 | Hover the root | `data-hover` on bar, thumb, corner at once; thumb opacity 0.5; leave clears | same, both orientations (horizontal fixed in this task: the visibility classes must be source literals for Tailwind) | equal | recon §2 Hover |
| 4 | Thumb size and `wheel(0,300)` | Vertical 45.45 px, `translate(0, 42.62)`; Horizontal 45.45 px, `translate(42.62, 0)`; Virtualized 20 px (min), 0.199 | identical | equal | `ScrollArea.e2e.ts:20-28` |
| 5 | Data attributes after load / scroll | `data-overflow-*`, `data-at-top` / `-left`, `--scroll-area-overflow-*` `0px 0px 300px 1576px` after the wheel, `data-scrolling` on and gone after 1.1 s | identical | equal | recon §2 Measuring |
| 6 | Thumb drag 50 px, then out of the root, then release | scrollTop 351; outside: thumb loses `data-hover`, keeps `data-dragging`; `html` user-select `auto`; bar drops `data-scrolling` on release | scrollTop 352; outside the same; `html` user-select `none` during the drag; `data-scrolling` stays until its 1000 ms timeout | SA-L1 (1 px rounding), SA-L2 (user-select, Task 4 ruling), SA-L3 (`data-scrolling` after release, Task 4 minor; no DS style reads it) | recon §2 Pointer |
| 7 | Track press near the bar's bottom; right button first | right button: no scroll; left: scrollTop 1823, thumb 259.0 | right: none; left: 1825, thumb 259.3 | SA-L1 (2 px rounding) | recon §2 Pointer |
| 8 | Wheel over the bar; ctrl+wheel; a 3-line wheel | 120 → scrollTop 120; ctrl: 0, not prevented; lines: 3 px | 120; ctrl: 0, not prevented; lines: 48 px | equal; O8 fixed | recon §2 Pointer |
| 9 | Virtualized: the bar after the list mounts | overflow measured (scrollHeight 440000), bar shown on hover | same | equal (the story's growth note does not show in Chromium here) | DS story `Virtualized` doc |
| 10 | Tab from the page into Vertical / Horizontal / Virtualized | focus lands on the viewport (no `tabindex`, Chromium focusable scroller) | focus lands on the viewport, `tabindex=0` | O2 (same stop, now explicit) | recon D2 |
| 11 | Select / DropdownMenu lists opened by keyboard, 1280×900 (no overflow) and 1280×200 (overflow) | bar and thumb geometry per the formula; Select DS focus on a presentation element, menu focus on the menu | same geometry rules (bar r 3, t 4; menu root `static`); the viewport has no `tabindex` (`tabStop={false}`); lab Select focus on the listbox (R16, unchanged) | equal | `Select.test.tsx`, `DropdownMenu.test.tsx` parity configs |
| 12 | Tab inside an overflowing list | DS Select stays on its presentation element; DS menu stays on the menu | lab menu stays on the menu; lab Select moves from the listbox to the viewport (Chromium's focusable scroller, as with the hand copy before this task; lab README note) | equal to the hand copy (no change from this task) | lab `README.md` focusable-scrollers note |
| 13 | RTL wrapper (`dir="rtl"`) | DS root `dir="ltr"`: bar on the right (l 313) | no `dir`: bar on the left (l 0, r 316), x math mirrored | O1 fixed; SA-L4 (flush to the left edge: `mr-3` is physical) | recon D1 |
| — | Nested (lab only), pointer over both areas | — | each area shows its own thumb; the outer rules never match the inner parts (unit test `Nested areas (O6)`) | O6 fixed | recon §2 Nested |

## Task 6: lab Dialog and the shared panel core

Probe `$SP/step10/probes/dialog.mjs` (output `dialog.out`) on DS `overlay-dialog--*` against the
lab half of `behaviors-lab-components-dialog--*` (separate page loads, the Ark half removed), real
time, 1280×720; Basic with the classic 15 px scrollbar and a 3000 px page as in Method.
`dialog-nooverlay.mjs` re-shoots NoOverlay with the page text hidden. Recon `dialog.md` §6 checks
1–15 and `modal-kernel.md` §7 checks 1–6, 8–11. Named items are in `lab/Dialog/API.md`.

| # | Scenario | DS result | Lab result | Verdict | Oracle row |
|---|---|---|---|---|---|
| 1 | Basic open by keyboard: content attributes | `role=dialog`, `aria-modal=true`, `tabindex=-1`, labelled "Dialog Title", no description | same | equal | `Dialog.test.tsx:17-40`, `:356-395` |
| 2 | Initial focus; tooltip; hover the close | focus on the close ("Close drawer"), no tooltip; hover → "Close ESC" | focus on the close ("Close dialog"), no tooltip; hover → "Close ESC" | equal; O4 (label) | recon §2.5 |
| 3 | Tab ×4 in Basic (one stop) | stays on the close | stays on the close | equal | `checkPattern` |
| 4 | Escape | `data-state=closed` during the exit, then unmounted; focus on the trigger, `:focus-visible`; scroll kept | same | equal | `Dialog.e2e.ts:288-300` |
| 5 | Backdrop press at (10,10) after a pointer open; press inside the content | closes (DS retries in e2e), focus on the trigger **with** `:focus-visible`; inside: stays open | closes on the first press, focus on the trigger **without** `:focus-visible`; inside: stays open | first-frame press (R151); focus-visible only after the keyboard (R150) | `Dialog.e2e.ts:236-248` |
| 6 | Page while open (classic scrollbar, R148) | body `overflow:hidden` + `padding-right:15px`, `--scrollbar-width` 15px, `clientWidth` 1280; 9 nodes `aria-hidden`; `elementFromPoint(10,10)` = `<html>`; wheel over the backdrop: no scroll | `html` `overflow:hidden` + `scrollbar-gutter:stable`, `--scrollbar-width` 15px, `clientWidth` 1280; 10 nodes `inert`; `elementFromPoint(10,10)` = the positioner; wheel: no scroll | **backdrop / positioner / content widths equal (1280 / 1280 / 560): no R148 fallback**; OB-M2, OB-M3, OB-M5 | modal-kernel §7.1, .2, .5, .6 |
| 7 | WithNested z-index and `--layer-index`, 1–3 levels | positioner 50 / 70 / 90, backdrop 40 / 60, index 0 / 1 / 2 | same | equal | modal-kernel §7.9 |
| 8 | Pushed back | level 1 with 2 open: count 1, scale 0.96, translate `0 -33.33px`; with 3: count 2, scale 0.94, `-68.09px`; Back → focus on the level-3 trigger, count 1 | same numbers | equal | `Dialog.e2e.ts:117-135` |
| 9 | Exit | content `closed` then gone; nothing inert or locked after the last close | same | equal | modal-kernel §7.11 |
| 10 | WithNestedSelect: the Select option and menu item over the nested dialog (`elementFromPoint`); Escape with the Select open; pick an option / item | on top; Escape closes the Select only; a pick closes the popup only (2 dialogs stay) | same (lab Select and DropdownMenu) | equal | `Dialog.e2e.ts:137-232` |
| 11 | Controlled; `details.cancel()` | `onOpenChange(false)` per path | `onOpenChange(false, { reason })`; cancel keeps it open | unit tests (`Dialog.test.tsx` "controlled", "details.cancel()") | recon §6.11 |
| 12 | A DropdownMenu item opens a controlled Dialog, then Escape | — (no DS story) | focus returns to the menu trigger | unit test (lab DropdownMenu + lab Dialog) | recon §6.12 |
| 13 | A toast over a modal | — | — | deferred to the Toast task (Task 12; kernel `bindPersistentLayer`) | recon §6.13 |
| 14 | Element screenshots of the open content (`animations: 'disabled'`): Basic, WithFooter, WithDescription, WithFooterLeftActions, Scrollable, WithTabs, WithInputAtEdge, NoOverlay | — | identical boxes; byte-equal in all 8 (NoOverlay with the page text hidden: the lab story page has a "Lab" caption above it) | equal | `Dialog.e2e.ts:45-115` |
| 15 | `checkPattern(content, 'dialog')` | 3 jsdom artifacts (`patternBaseline`) | 0 problems | equal (artifacts gone) | `patternBaseline.test.tsx:103-118` |
| — | NoClosableOnEsc: Escape; hover the close | stays open; tooltip "Close" (no ESC) | same | equal | `Dialog.e2e.ts:302-308` |
| — | modal-kernel §7.3 (first focus per open mode), §7.8 (Dialog > Drawer, no push-back), §7.10 (hand-off) | — | — | Drawer rows land with the lab Drawer (Task 7); first focus is the header close in every Dialog story | — |
| — | iOS (M1) | — | — | named skip: manual on a device | modal-kernel §7.14 |

## Task 7: lab Drawer

Probe `$SP/step10/probes/drawer.mjs` (output `drawer.out`) on DS `overlay-drawer--*` against the
lab half of `behaviors-lab-components-drawer--*` (separate page loads, the Ark half removed), real
time, 1280×720; Basic with the classic 15 px scrollbar and a 3000 px page as in Method.
`drawer2.mjs` (Dialog > Drawer, exit timing) and `drawer3.mjs` (exit under reduced motion, 3 runs
per side, sampled per frame). Recon `drawer.md` §6 checks 1–21, `modal-kernel.md` §7 checks 7, 8,
10 and 11, and `Drawer.e2e.ts:235` / `:277`. Named items are in `lab/Drawer/API.md`.

| # | Scenario | DS result | Lab result | Verdict | Oracle row |
|---|---|---|---|---|---|
| 1 | Basic open by keyboard: content and trigger attributes | `role=dialog`, `aria-modal=true`, `tabindex=-1`, labelled "Drawer Title", no description; trigger `aria-haspopup=dialog`, `aria-expanded=true`, `aria-controls` → content | same | equal | `Drawer.test.tsx:21-43`, `:295-387` |
| 2 | Initial focus (Basic; Resizable) | the header close, no tooltip; Resizable: the resize handle (no name) | the header close, no tooltip; Resizable: the resize handle, named "Resize" | equal; O1 (name) | recon §2.5 |
| 3 | Tab ×3 in Basic; NonModal Tab ×4 | stays on the close; NonModal leaves the drawer for the page | same | equal | `checkPattern` |
| 4 | Escape; NoClosableOnEsc Escape and hover the close | `closed` during the exit, then gone; focus on the trigger with `:focus-visible`; NoClosableOnEsc stays open, tooltip "Close" (no ESC) | same | equal | `Drawer.e2e.ts:343-361` |
| 5 | Backdrop press at (5,360); WithNested level 3 open, press at (5,360) | closes, focus on the trigger; nested: level 3 closes only | same | equal | `Drawer.e2e.ts:201-214` (no retry in the lab, R151) |
| 6 | Scrollable: footer `DrawerClose asChild` "Close"; header X | closes, focus on the trigger | same | equal | `Drawer.e2e.ts:216-224` |
| 7 | NonModal: Escape; close button after `scrollTo(0, 800)`; page press at (100,400) | Escape → focus on the trigger; close → focus on the trigger, `scrollY` 800 kept; page press closes, trigger not focused | same | equal | `Drawer.e2e.ts:298-341`, modal-kernel §7.7 |
| 8 | Page while open (classic scrollbar, R148); released after the last close (Basic, WithNested ×3) | body `overflow:hidden` + `padding-right:15px`; 9 nodes `aria-hidden`; nothing left after close | `html` `overflow:hidden` + `scrollbar-gutter:stable`; 10 nodes `inert`; nothing left after close; content box equal (632, 8, 640 × 704) | equal; OB-M2, OB-M3 | modal-kernel §7.1, .5 |
| 9 | z-index: positioner / backdrop | 50 / 40, levels 50 / 70 / 90 | same | equal | `Drawer.test.tsx:750-757` |
| 10 | Exit (Basic, Escape), normal and reduced motion | content and backdrop `closed`, gone after 166–203 ms; reduced motion the same (183–200 ms): neither skips the exit | `closed`, gone after 144–179 ms; reduced 139–180 ms | equal (the recon's "reduced motion → immediate" holds for neither) | modal-kernel §7.11 |
| 11 | WithNestedSelect: option and menu item over the nested drawer (`elementFromPoint`); pick | on top; a pick closes the popup only (2 drawers stay) | same (lab Select and DropdownMenu) | equal | `Drawer.e2e.ts:130-192` |
| 12 | Push-back: WithNested 2 and 3 levels; WithNestedDialog; Dialog WithNestedDrawer | level 1: scale 0.96, translate −62.5px; with 3: 0.94 / −127.66px and level 2 0.96 / −62.5px; z 50/70/90. Drawer > Dialog and Dialog > Drawer: `none`, no `data-has-nested-same`; Escape closes the top only | same numbers | equal (closes the Task 6 deferred Dialog > Drawer row) | `Drawer.e2e.ts:109-128`, modal-kernel §7.8 |
| 13 | Resizable ×3 (`800`, `'900px'`, `'50%'`): hover; press; first move −50 px; drag −400 px; drag +900 px | tooltip "Drag to resize" at `left`; on press `data-resizing=true`, content `transition-none`, positioner `transition-transform`; first move 850 / 950 / 682 px; end 1130 / 1130 / **1015** px; min 400 | same, but `'50%'` ends at **1032** px | equal except the drag end: DS's 16 ms throttle drops the trailing move at release, the lab applies it (named in `API.md`) | recon §6.13, `Drawer.test.tsx:250-285` |
| 14 | Sizes 640 / 960 / 1130; CustomSizes `50%` / 1000 | boxes as named | identical boxes | equal | recon §6.14 |
| 15 | Scrollable body borders and paddings, then a 300 px wheel | top border transparent, bottom `rgb(226,232,240)`, `pt` 8 / `pb` 8 (footer); scrolled: both borders on | same | equal | recon §6.15 |
| 16 | LongValues (`Drawer.e2e.ts:277`) | value and input inside the content; the URL text truncates | same | equal | `Drawer.e2e.ts:277-295`; unit: `min-w-0!` on `drawer-scroll-area-content` |
| 17 | WithAgent header | width 960, the meta line, the automatic close; test ids `--header`, `--title`, `--description`, `--close`, `--body`, `--body--viewport|content|scrollbar`, `--content` | same, plus `--body--thumb` | equal; the thumb test id is `scroll-area-api` "Not breaking" | recon §6.17, §6.19 |
| 18 | Hand-off: a Dialog closing while a Drawer mounts; a Drawer beside the closing `DialogContent` | — (no story) | — | unit only: `Drawer.test.tsx` "Overlay handoff" `:389`, `:444` pass by design (logical parents) | modal-kernel §7.10 |
| 19 | `ResizableWithOverflowList` (`Drawer.e2e.ts:235`): visible tags before / after a −400 px drag | 4 → 9, width 860 | 4 → 9, width 880 | equal reflow; the width differs by the drag-end item of row 13 | `Drawer.e2e.ts:235-275` |
| 20 | Element screenshots of the open content (`animations: 'disabled'`): Basic, WithFooter, WithDescription, WithAgent, WithFooterLeftActions, Resizable, Scrollable, NoOverlay, WithTabs | — | identical boxes; byte-equal in all 9 | equal | `Drawer.e2e.ts:36-106` |
| 21 | `checkPattern(content, 'dialog')` with the resize handle | — (the handle has no name) | 0 problems | O1 | recon §7 O1 |
| — | iOS (M1) | — | — | named skip: manual on a device | modal-kernel §7.14 |

## Task 9: lab SearchModal

Probes `$SP/step10/probes/searchmodal.mjs` (output `searchmodal.out`) and `searchmodal2.mjs`
(`searchmodal2.out`) on DS `navigation-searchmodal--*` against the lab half of
`behaviors-lab-components-searchmodal--*` (separate page loads; on a lab page the lab parts are
selected by `[data-testid=lab]` and a content without `data-scope`), real time, 1280×720, the
mouse parked at (1,1) unless the row is about the pointer. Recon `searchmodal.md` §6 checks 1–11;
DS has no SearchModal tests, so the oracle column is the recon probe (baseline above) and this
probe. Named items are in `lab/SearchModal/API.md`.

| # | Scenario | DS result | Lab result | Verdict | Oracle row |
|---|---|---|---|---|---|
| 1 | Look: Basic, Scrollable, DisabledItems, EmptyRecents open by keyboard, then ArrowDown; content box, input height, row 1 background; element screenshots (`animations: 'disabled'`, the DS placeholder set to the lab's `…` text first) | boxes 560 × 504 / 504 / 222 / 504 at (360, 72); input 49 px; row 1 `bg-states-primary-hover` (DisabledItems row 1 is the disabled one: transparent) | same boxes and colors; screenshots byte-equal in all 4 | equal | recon §6.1; unit `lookParity` ×4 |
| 2 | Presence and z: Escape on Basic; backdrop / box z at the top level | content and backdrop `closed`, unmount after 182 ms; z 40 / 41 | `closed` both, 182 ms; z 40 / 41 | equal | recon §6.2 |
| 3 | Open paths: trigger click, Space, Ctrl+K twice, Meta+K twice; Ctrl + `л`/`KeyK`; Ctrl + `K` (Caps Lock); Ctrl+K with `repeat` | click, Space, Ctrl+K and Meta+K open and toggle; `л` and `K` do not open; a `repeat` keydown opens | the same, but `л` and `K` open and a `repeat` keydown does not | SM-B5, SM-B10 | recon §6.3 |
| 4 | Focus: after open; Tab; Shift+Tab ×2; return after Escape, an outside press (5,5) and a row press; Controlled (no trigger) Escape | the input; Tab and Shift+Tab land on rows; the trigger ×3; Controlled: the "Open Programmatically" button | the input; Tab and Shift+Tab stay on the input; the trigger ×3; Controlled: the button | equal; S2 / SM-B3 for Tab | recon §6.4 |
| 5 | Page while open; after close | 8 nodes `aria-hidden`, body `overflow:hidden` + `pointer-events:none`; nothing left | 9 nodes `inert`, `html` `overflow:hidden`; nothing left | equal; OB-M3 (R147) | recon §6.5 |
| 6 | Keys (ItemsAsLinks, DisabledItems): after a keyboard open; ArrowDown; ArrowUp ×2; End, Home; type `s`; DisabledItems ArrowDown ×2 | `[]`; `[1]`; `[7]`; `[7]`; `[0]`; `[2]`, `[0]` (the disabled row 1 skipped) | `[0]` (activedescendant Scanner); `[1]`; `[7]`; `[7]`; `[0]`; `[2]`, `[0]` | equal but the open (SM-B1) | recon §6.6 |
| 7 | Enter on the highlighted link after ArrowDown | `#nav-api-security`, closed | `#nav-api-security`, closed | equal | recon §6.6 |
| 8 | Pointer: open by a mouse press on the trigger (rows mount under the cursor); then move onto row 5 | `[5]`, then `[5]` | `[0]`, then `[5]` | SM-B2 | recon §6.7 |
| 9 | CloseOnSelectFalse: press row 1 | stays open; focus on the row button | stays open; focus in the input | S2 / SM-B3 | recon §6.7 |
| 10 | Query: type `sca`, Clear; type `sca`, Escape, reopen Basic | `''`, focus in the input; reopened `''` with 3 options | `''`, focus in the input; reopened `''` with 16 options | SM-B4 | recon §6.8 |
| 11 | Scroll: Scrollable ArrowDown, ArrowUp ×2; hover the row cut by the list's bottom edge | `[29]`, `scrollTop` 574; hover scrolls to 30 | `[29]`, 574; hover keeps 0 | SM-B13 | recon §6.9 |
| 12 | ARIA | dialog unnamed; input no role; listbox unlabelled | dialog "Search"; input `combobox`; listbox labelled by the input | SM-B7; unit `checkPattern` dialog + combobox 0 problems | recon §6.10 |
| 13 | Test ids on Basic | `search--` + trigger, content, input, body, group, group-label, item, footer on the DS slots | the same | equal | recon §6.11 |
| 14 | InDrawer (lab only): backdrops, box z, the box on top; Escape | — (DS `layering.md:45`: never) | backdrops 40 / 60, box 61, on top; Escape closes the search, the Drawer stays | SM-B12 | recon §2 SM-B12 |
| 15 | Disabled `asChild` link; Enter during composition; a prevented Ctrl+K; `details.cancel()` | — (no story) | unit only (`SearchModal.test.tsx`) | SM-B8, SM-B11, SM-B14; Review Focus 4 | recon §6.7, R157 |

## Task 12: lab Toast

Probes `$SP/step10/probes/toast.mjs` (output `toast.out`) and `toast2.mjs` (`toast2.out`) on DS
`messaging-toast--*` against the lab half of `behaviors-lab-components-toast--*` (separate page
loads, R164; lab buttons inside `[data-testid=lab]`), real time, 1280×720, the mouse parked at
(1,1). Recon `toast.md` §6 checks 1–11 and M4. DS has no Toast unit tests; the oracle column cites
`Toast.e2e.ts` / `ToastTheme.e2e.ts`, each also ported to `lab/Toast/Toast.test.tsx`. Named items
are in `lab/Toast/API.md`.

| # | Scenario | DS result | Lab result | Verdict | Oracle row |
|---|---|---|---|---|---|
| 1 | Geometry, static toasts: the 6 types extended (Basic) and a simple one | bottom 704 for all; widths 370 / 349 / 278 / 362 / 363 / 301 at x 455 / 465 / 501 / 459 / 458 / 490, h 68; simple 256 × 48 at (512, 656) | identical rects | equal; unit `lookParity` ×13 (each type simple and extended, a stack of 3) | `Toast.e2e.ts:38-74`, recon §6.1 |
| 2 | Enter and exit: `--y` / `--opacity` and the transition right after the click and 100 ms later; Close, then the node at 260 ms | `0\|1\|0.3s`, then `0\|1`; `closed 0.15s`, gone | same | equal | recon §6.2 |
| 3 | Collapsed stack of 3: translate, scale, z, height, veil; then a 4th | 0 / −12 / −24 px, scale none / .95 / .9, z 3/2/1, h 68 / 65 / 61, veils 0 / 20 % / 50 %; the 4th: 4 nodes, the oldest `display:none` (z 4/3/2/1) | the same 3; the 4th: 3 nodes (z 4/3/2), the oldest waits unrendered | equal; O6 for the 4th | recon §6.3 |
| 4 | Hover the front of 2 timed toasts: stack, pause, bar over 1 s; the pointer into the gap above; leave; bar over 500 ms | `--y` 0 / −80 px, both `data-stack` + `data-paused`; bar 8.196 % → 8.196 %; the gap keeps the stack; leave: both unset; bar 14.36 → 19.36 % | 0 / −80 px, both set; 8.44 → 8.44 %; the gap keeps it; leave: unset; 14.56 → 19.55 % | equal (the hover bridge row Task 11 left to the browser) | recon §6.4 |
| 5 | Alt+T, Tab, Escape on the focused toast (lab: the preview's empty DS region removed first, R5) | the region "Notifications, bottom (alt+T)"; the toast root, stacked + paused; dismissed, focus on `body` | the region "Notifications"; the toast, stacked + paused; dismissed, focus back on the opener button | equal but O3 (label) and O11 (focus restore) | recon §6.5 |
| 5b | Click two triggers, mouse-Close the front toast, move the pointer away | focus `body` | focus back on the "Error" trigger | O11 | recon §6.5 |
| 5c | Alt+T on a lab story page with the DS preview region present | — | the two Alt+T listeners race and focus ends on the trigger | story artefact (R5): the preview mounts the lab `Toaster` alone at the swap | recon R5 |
| 6 | Durations, real time: simple timed (count at 4.6 / 5.5 s), extended timed (9.6 / 10.5 s), timed Loading (bar), UpdateLoadingToSuccess timed (bar at 300 ms, count at 1.7 / 2.5 s) | 1 / 0; 1 / 0; no bar; bar 3.09 %, 1 / 0 | 1 / 0; 1 / 0; no bar; bar 16.4 %, 1 / 0 | equal timers; the DS bar after the update runs on a stale 10 000 ms default while the timer is 2000 ms: O8 | recon §6.6, `Toast.e2e.ts:77-85` |
| 7 | Close: hover tooltip; Escape with the Close focused and its tooltip open; non-closable buttons and Escape | tooltip "Close"; Escape closes the tooltip, the toast stays; 0 buttons, Escape **dismisses** it | "Close"; the tooltip closes, the toast stays; 0 buttons, Escape leaves it | equal but O4 | `Toast.e2e.ts:207-234`, recon §6.7 |
| 8 | A11y: region role / name / live / shortcut; toast role, atomic, tabindex; labelledby and describedby | region "Notifications, bottom (alt+T)" polite, no `aria-keyshortcuts`; status, atomic, 0; both **dangling** | region "Notifications" polite `Alt+T`; status, atomic, 0; both resolve | O1, O3 | recon §6.8 |
| 9 | WithNestedOverlays: a toast from the Drawer, then from the nested Dialog (`elementFromPoint` at its centre); then Close on the front toast (M4) | on top; on top, 2 toasts; the toast closes, Drawer and Dialog stay open | the same (lab Drawer and Dialog; the region is a persistent layer, never inert) | equal | `Toast.e2e.ts:236-262`, recon §6.9, M4a |
| 10 | CustomIconColors, light and dark (fresh load per toast): icon vs title color | light: default / loading white = title, info rgb(81,162,255), own rgb(173,70,255); dark: default / loading rgb(15,23,43) = title, info rgb(21,93,252), own rgb(173,70,255) | identical | equal (lab ids `lab-custom-icon-*`) | `ToastTheme.e2e.ts:10-49`, recon §6.10 |
| 11 | Test ids on CustomIconColors info | `custom-icon-info--icon`, `--title`, `--close` | `lab-custom-icon-info--icon`, `--title`, `--close` | equal | recon §6.11 |
| — | Hidden page (O2), touch (O14), per-reason pause (O12, O13), the progress restart (O8), `MAX_SAFE_INTEGER` / `Infinity` / loading persistence, `update` duration rules | — | unit only (`Toast.test.tsx`, kernel `ToastRegion.test.tsx`, `toastTimers.test.ts`) | named | R158 |


## Task 15: lab Tour

Probes `$SP/step10/probes/tour.mjs` (parts `basic`, `beacon`, `interaction`, `input`, `placement`,
`labonly`; outputs `tour-<part>.out`), `tall2.mjs` / `tall3.mjs` (DS and lab Basic with a 1500 px
spacer injected above the targets) on DS `overlay-tour--*` and the lab half of
`behaviors-lab-components-tour--*`, separate page loads (R164), real time, 1280×720 (600×720 for
row 13b), `reducedMotion: reduce`. Lab y values are 34 px higher on every story (the "Lab" label
and the halves); offsets to the target are compared. Oracle rows: recon `tour.md` §6 and
`Tour.e2e.ts`, each ported to `lab/Tour/Tour.test.tsx`. Named items are in `lab/Tour/API.md`.

| # | Scenario | DS result | Lab result | Verdict | Oracle row |
|---|---|---|---|---|---|
| 1 | Closed: portaled parts, highlighted targets | none, 0 | none, 0 | equal | recon §6.1 |
| 2 | Start → dialog step: content attrs, width, positioner, backdrop, focus | `alertdialog`, `aria-modal`, polite, atomic, tabindex −1, `data-state=open`, `data-type=dialog`, `data-placement=center`; 400×140 at (440, 290); positioner fixed z 50; backdrop fixed z 40, no clip; focus "Start" `:focus-visible` (named "next step") | the same (focus "Start", named "Start") | equal but O4 | `Tour.e2e.ts:39-46`, recon §6.2 |
| 3 | Backdrop enter 80 ms after Start; z; kept across steps | fixed, z 40, `enter` animation; kept steps 1–3 and 6 | the same | equal | recon §6.3 |
| 4 | Tooltip step 2: positioner z / transform / side; gap; spotlight; backdrop | z 50, absolute, bottom, content 18 px below the target (8 + 10), spotlight = target ± 8, radius 8, `pulse`; backdrop **absolute** with a clip path | z 50, absolute, bottom, 18 px, the same spotlight; backdrop **fixed** with a clip path | equal but O5 | `Tour.e2e.ts:48-56`, recon §6.4 |
| 5 | Media step 3: `placement: 'top'`, content rect relative to the target | top, 400×470, its bottom 18 px above the target | the same | equal | `Tour.e2e.ts:58-70`, recon §6.5 |
| 6 | Step 4 `backdrop: false` | no backdrop, spotlight shown | the same | equal | `Tour.e2e.ts:72-82` |
| 7 | Step 5 circle on the svg | radius 9999 px over the inline 8 px, 32×32 | the same | equal | `Tour.e2e.ts:84-95` |
| 8 | Progress "N of 6" per step; one-step tour | 1…6 of 6; none on BeaconTriggered | the same | equal | recon §6.8 |
| 9 | Buttons per step (label, accessible name) | Skip/Start, Back/Next ×4, Back/Finish; names "close tour" / "next step" / "previous step" | the same labels, named by their labels; the X "close tour" | O3 (Skip is `skip`), O4 | recon §6.9 |
| 10 | Keys: ArrowRight at the last step, ArrowLeft, ArrowRight; arrows with focus on the target; Escape on the last step | stays, back to 5, to 6; nothing; closes (status `dismissed` then `completed`, recon) | the same; one status `dismissed` (unit) | equal but O2 | `Tour.e2e.ts:207-234`, recon §6.10 |
| 11 | Tab ×5 from step 2's Next; Shift+Tab; focus after an Escape close | close, previous, next, close, previous (never the target); close; `body` | close, **target**, Back, Next, close; Next; the "Start tour" button, `:focus-visible` | OB-T1, O8 | `Tour.e2e.ts:236-248`, recon §6.11 |
| 12 | Outside press: `closeOnInteractOutside: false` on the backdrop; lab OutsidePress (true): a press in the 8 px ring, on the target, on the backdrop | stays | stays; ring stays, target press stays, backdrop closes (`outside-press dismissed`) | equal | recon §6.12 |
| 13 | Placement, 12 steps at 1280: placement and content rect; the primary hit-testable | placements as asked, rects as lab (y +34); **the content is under its backdrop** (`elementFromPoint` hits the backdrop; Playwright clicks time out) | the same placements and rects; every primary hit-testable | equal but OB-M11 | recon §6.13 |
| 13b | Placement at 600 px | flips as floating-ui: `left-start`→`right-start`, `right`→`left`, `right-end`→`left-end` | `left-start`→`right-start`, `left`→`right`, `right-end`→`left-end`; the lab grid sits 32 px further left, so the flips differ by layout, not logic | layout only | recon §6.13 |
| 14 | BeaconTriggered: beacon div, content before, click the target, beacon after, close | 1 beacon, target ± 8, spotlight classes + `absolute`; no content; content shown, 0 beacons; closed | the same beacon (z formula class); content in the page `hidden`; shown, 0 beacons; closed | equal but OB-T2 | `Tour.e2e.ts:155-169`, recon §6.14 |
| 15 | WaitForInteraction effect step: actions, close, ArrowRight | no actions, close shown, ArrowRight blocked | the same | equal | `Tour.e2e.ts:250-260`, recon §6.15 |
| 16 | Click Add, Change, Finish | `secondButton`, `done`, closed | the same | equal | `Tour.e2e.ts:171-186` |
| 17 | WaitForInput: focus at +100 / +300 ms; "J" + 2 s; "John" at 1.3 / 2.0 s; email; terms target and change | close button, then the name input `:focus-visible`; stays; stays / advances; advances; LABEL; advances | the same | equal | `Tour.e2e.ts:188-203`, recon §6.17 |
| 18 | TallPage (lab only): a target 1.5 viewports below | — | scrolled 480 px, the target at y 684 (bottom of the viewport, `nearest`), the step above it | lab only | recon §6.18 |
| 18b | Basic with a 1500 px spacer: step 2 | `scrollY` 1065, the target at the viewport bottom | first run: `scrollY` **0** (the per-step focus scrolled to the unplaced step); after `preventScroll`: the target in view | OB-T3 (fixed in Task 15) | recon §6.18 |
| 19 | MissingTarget (lab only): resolving, then 3 s | — | content `hidden`, then status `not-found`, content gone | lab only (unit too) | recon §6.19 |
| 20 | O5: Basic with a spacer, scrolled to the bottom on step 2: does the backdrop cover (10,10), (1270,710), (640,20)? | **no** at all three (absolute backdrop, first viewport only) | lab before the fix: no; after: yes at all three, on TallPage too, at both scroll positions | O5 reproduced, fixed | recon §6.20 |
| 21 | Exit after Escape at 0 / 100 / 300 ms (content, backdrop, spotlight) | content gone by 100 ms, the backdrop until ~200 ms, spotlight at once | the same after the kernel backdrop presence (first run: all at once) | equal (Task 14 ruling taken) | recon §6.21 |
| 22 | Analytics: action and `TourClose` attributes, `closest()` capture | — | unit only (`Tour.test.tsx`, DS tests ported) | equal | `Tour.test.tsx:71-170` |
| 23 | Test ids on Basic | `--overlay`, `--spotlight`, `--positioner`, `--content`, `--body`, `--title`, `--description`, `--media`, `--footer`, `--close` | the same plus `--progress` | equal (+1) | recon §6.23 |
| 24 | Look per step type | — | unit `lookParity` for each of Basic's 6 steps, `''` (z formula alias, OB-M11); equal content rects above; no pixel diff run | equal | recon §6.24 |
| 25 | Console errors / warnings; `data-tour-highlighted` after close | none; 0 | none; 0 | equal | recon §6.25 |

## Task 16: final rerun on the whole tree

Commit `8680024f` (the tree after Task 15), same Storybook, browser and viewport as Method. Every
probe of Tasks 0–15 rerun unchanged into `$SP/step10/probes/final/` (`baseline`, `baseline2`,
`baseline3`, `scrollarea`, `scrollarea-lists` at 900 and 200 px, `dialog`, `dialog-nooverlay`,
`drawer`, `drawer2`, `drawer3`, `searchmodal`, `searchmodal2`, `toast`, `toast2`, `tall2`,
`tall3`, `tour` × 6 parts), DS and lab in separate loads (Toast and Tour always), real time. New:
`pixdiff.mjs` (a pixel diff per story pair) and `labtoastfocus.mjs` (the baseline rows B1–B7 and
M4b on the lab). Screenshots in `$SP/step10/shots/`, never committed (R97).

### Rerun against the task outputs

Each final output was diffed against the output its task recorded.

| Widget | Probe | Result against its task | Verdict | Rows |
|---|---|---|---|---|
| Baseline (DS only) | `baseline`, `baseline2`, `baseline3` | identical | equal | B, M4, R148 |
| ScrollArea | `scrollarea`, `scrollarea-lists` (900, 200) | identical | equal | Task 5 rows 1–13 |
| Dialog | `dialog`, `dialog-nooverlay` | identical; NoOverlay byte-equal with the page text hidden | equal | Task 6 rows 1–15 |
| Drawer | `drawer`, `drawer3` | identical; reduced and normal exits DS 166–184 ms, lab 156–167 ms | equal | Task 7 rows 1–21 |
| Drawer | `drawer2` | the DS exit at the 120 ms sample flips between `closed` and `gone` (its exit ends at 166–203 ms; sampling jitter); lab samples identical | equal | Task 7 row 10 |
| SearchModal | `searchmodal`, `searchmodal2` | identical, except the row-1 hover background alpha in the 4th decimal (the hover transition) and unmount 180–181 ms (was 182). The probe's Controlled step threw on a Playwright-only selector in `querySelector`; fixed in the probe: DS now reads `controlledReturn: true`, as row 4 records | equal | Task 9 rows 1–15 |
| Toast | `toast`, `toast2` | identical, except the real-time bar percentages (hover freeze DS 8.146 / lab 8.29 %; after leave DS 14.48 → 19.65 / lab 14.3 → 19.26 %; after update DS 3.16 / lab 15.7 %) | equal; O8 unchanged | Task 12 rows 1–11 |
| Tour | `tour` (basic, beacon, interaction, input, placement, labonly), `tall2`, `tall3` | identical | equal | Task 15 rows 1–25 |

### Pixel diff per story pair

`pixdiff.mjs`: per DS story with a lab twin, a fresh load of each side (the Ark half removed on
the lab page), a click on the first visible button (Tour: the start button; ScrollArea: none),
900 ms, the pointer parked at (0,0), input placeholders cleared, then an element screenshot of the
open widget with `animations: 'disabled'` (Dialog / Drawer content, SearchModal content, the
front toast, the Tour content, the ScrollArea root). Changed pixels counted per RGBA value.

| Widget | Story | Changed pixels / total | Verdict |
|---|---|---|---|
| ScrollArea | Vertical, Horizontal, Virtualized | 0 / 102 400 each | equal |
| Dialog | Basic, WithFooter, WithDescription, WithFooterLeftActions, Sizes, CustomSizes, Scrollable, WithInputAtEdge, WithInputAtEdgeScrollable, WithNestedDrawer, WithNestedSelect, Controlled, NoClosableOnEsc, WithNested, WithTabs | 0 each | equal |
| Dialog | NoOverlay | 86 / 81 760 | the page text behind the transparent corners (Task 6 row 14) |
| Dialog | WithNestedCalendar | — | no lab story (deferred) |
| Drawer | the 18 stories other than NonModal | 0 each | equal |
| Drawer | NonModal | 2 / 450 560 | the page behind the top-left rounded corner (no backdrop) |
| SearchModal | Basic, EmptyRecents, SubList, ItemsAsLinks, DisabledItems, CloseOnSelectFalse, Controlled, Scrollable | 17 142–34 518 | SM-B1 / SM-B2: a mouse open highlights row 0 in the lab, the row under the cursor in DS; nothing else differs (byte-equal after ArrowDown, Task 9 row 1) |
| Toast | Basic, UpdateLoadingToSuccess, ExtendedWithActions, WithoutCloseButton, CustomIconColors | 0 each | equal |
| Toast | DescriptionKeepsExtended, SimpleWithActions, LongText, CustomIcon | 127–144 | a 2–3 px full-height column: the edge of the timed progress fill at a different moment (real time) |
| Toast | WithNestedOverlays | — | no toast after the first button (it opens the Drawer); covered by Task 12 row 9 and B1–B7 |
| Tour | WaitForInteraction | 0 / 64 000 | equal |
| Tour | Basic | 90 / 56 000 | the page behind the rounded corners (the lab story page differs under the backdrop) |
| Tour | Placement, WaitForInput | 51 997 / 52 000, 50 389 / 50 400 | OB-M11: the DS content is drawn under its own backdrop (dimmed and blurred), the lab's above it |
| Tour | BeaconTriggered | — | no content until the target is clicked (row 14) |

### Console

Every load of `pixdiff.mjs` (61 story pairs, 122 loads), `labtoastfocus.mjs` and the Tour probe
logged no warning, error or page error on either side.

### Cross-widget rows

| # | Scenario | DS result | Lab result | Verdict | Oracle row |
|---|---|---|---|---|---|
| X1 | A lab DropdownMenu item opens a controlled lab Dialog; Escape | — (no story) | focus returns to the menu trigger | unit only: `Dialog.test.tsx` "a lab DropdownMenu item opens a controlled Dialog" (passes on the final tree) | Task 6 row 12 |
| X2 | A toast over a lab Drawer + Dialog (`WithNestedOverlays`): on top; Close (M4a); a press on the body (M4b); focus rows | on top; Drawer and Dialog stay; body press closes the Drawer; focus pulled back | on top; both stay; body press closes nothing; B1–B7 above | equal but OB-M4, R150, O11 | Task 12 row 9, baseline B / M4 |
| X3 | SearchModal inside a lab Drawer (`InDrawer`): backdrops, box z, Escape | — (DS `layering.md`: never) | backdrops 40 / 60, box 61, on top; Escape closes the search only | SM-B12 (unchanged) | Task 9 row 14 |
| X4 | Lab ScrollArea in DrawerBody (`Scrollable`): edge borders before and after a 300 px wheel | top transparent, bottom `rgb(226,232,240)`; scrolled: both | the same | equal (unchanged) | Task 7 row 15 |

### Summary

- **ScrollArea:** every row as in Task 5; 3/3 stories pixel-equal; no console output.
- **Dialog:** every row as in Task 6; 15/16 stories pixel-equal, NoOverlay differs only behind the
  content; WithNestedCalendar deferred.
- **Drawer:** every row as in Task 7; 18/19 stories pixel-equal, NonModal differs by 2 px behind a
  corner.
- **SearchModal:** every row as in Task 9; the pixel diffs are the named first highlight only.
- **Toast:** every row as in Task 12; 5/9 pixel-equal, 4 differ by the progress edge (time); the
  lab B1–B7 rows recorded.
- **Tour:** every row as in Task 15; WaitForInteraction pixel-equal, Basic differs behind the
  corners, Placement and WaitForInput by OB-M11.
- **Regressions found:** none, so no source fix. One probe-script defect (the SearchModal
  Controlled step's selector) was fixed in the scratchpad. One doc change: Toast `API.md` O11
  now says the restore waits for the pointer to leave the region (row B7).

### Deferred

- `WithNestedCalendar` (Dialog): no lab story until a lab Calendar exists (R155).
- iOS scroll lock (M1, `touchOwner`): a manual check on a device; not probed in headless Chromium.
- HoverCard check 19 (inside a Drawer or Dialog) and the Tooltip `WithNestedDialog` story: now
  possible with the lab Dialog and Drawer; left to the swap.
- Firefox and Safari, touch, and a classic-scrollbar Windows run: not probed.
