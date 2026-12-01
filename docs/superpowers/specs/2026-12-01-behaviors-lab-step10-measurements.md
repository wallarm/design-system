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
| B1 | No modal open (drawer closed with Escape after firing), Alt+T | Focus lands on the toast region (`aria-label="Notifications, bottom (alt+T)"`) and stays; Tab goes to the toast | | control | probe only |
| B2 | Drawer open, toast fired, Alt+T | Region focused, then pulled back into the drawer at once (`TOAST:region → DLG:"Show toast from drawer"`) | kernel: kept (`focusTrap.test.ts`); lab probe pending | **named fix (R150)** | probe only |
| B3 | Drawer + nested Dialog open, Alt+T | Region focused, then pulled back into the dialog | kernel: kept; lab probe pending | **named fix (R150)** | probe only |
| B4 | Modal open, toast Close `.focus()` | Close focused, then pulled back into the modal | kernel: kept; lab probe pending | **named fix (R150)** | probe only |
| B5 | Modal open, pointerdown (held) on the toast Close | Close focused, then pulled back into the modal | kernel: kept; lab probe pending | **named fix (R150)** | probe only |
| B6 | Modal open, Tab after Alt+T | Tab moves inside the modal (focus never stayed in the toast) | | **named fix (R150)** | probe only |
| B7 | Modal open, click the toast Close | The toast closes (the click still lands); focus stays in the modal; every modal stays open | | equal expected | probe only |

DS pulls focus out of a toast back into the modal in every case, so the lab default (a persistent
layer counts as inside every trap; `focusTrap.test.ts` "keeps focus moved into a persistent
layer") is a named fix under R150, not parity.

### M4: a press on a toast over a Drawer

Same story; Drawer open, toast fired from the drawer.

| # | Scenario | DS result | Lab result | Verdict | Oracle row |
|---|---|---|---|---|---|
| M4a | Click the toast Close (`aria-label="Close"`) | The toast closes; the **Drawer stays open** | | equal expected | probe only |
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
| S1 | Placeholder written with a `\u` escape in a JSX attribute string | The escape renders literally, not as an ellipsis (the recon text lost the escape spelling; see its line 64) | | | recon :64 |
| S2 | Content DOM | `role=dialog`, `tabindex=-1`, `aria-modal=true`, **no `aria-labelledby` / `aria-label`** (no Title part); positioner `--layer-index:0; --nested-layer-count:0; --z-index:auto` | | SM-B7 | recon :84 |
| S3 | Initial focus | The input (Clear and Close are `tabIndex=-1`) | | | recon :85 |
| S4 | Tab | Trap cycles over the input and every item: Tab from the input → "Ask Wally"; Shift+Tab wraps to the last item | | | recon :86 |
| S5 | Escape | Closes whatever the query; focus returns to `search--trigger`; content unmounts ≈190 ms later | | | recon :87 |
| S6 | Outside press | A click at (5,5) closes it | | | recon :88 |
| S7 | Hotkey | Ctrl+K opens, Ctrl+K again closes (also from the input); Ctrl+Shift+K opens; `key:'л' code:'KeyK'` and `key:'K'` do not open | | SM-B5 | recon :95 |
| S8 | Scrollable, ArrowUp from the start | Wraps to item 29 and scrolls the body to 574 | | | recon :102 |
| S9 | ARIA | Input: no `role`, `aria-controls`, `aria-activedescendant`, `aria-expanded`; listbox and group unnamed; items `role=option aria-selected` with no `id` | | SM-B7 | recon :105 |
| S10 | Keyboard open | Highlighted `[]`; Enter → `#nav-scanner`; ArrowDown → `[1]` | | SM-B1 | recon :111 |
| S11 | Mouse open | Highlighted `[5]` (the row under the click point) | | SM-B2 | recon :112 |
| S12 | Tab onto a row, Enter | Focused `#nav-cloud-waf`, Enter navigated to `#nav-api-security` | | SM-B3 | recon :113 |
| S13 | Reopen Basic after filtering `sca` | Input `''`, 3 options (still filtered) | | SM-B4 | recon :114 |
