# Task 16 report: final parity probes, measurements and lab README

Head: `0c16c3e5` (one commit on top of `8680024f`).

## What was built

- **Probe rerun (Step 1).** Every probe from Tasks 0–15 was rerun unchanged against :6007, with
  output in `$SP/step10/probes/final/`. That covers baseline ×3, scrollarea, scrollarea-lists at
  900 and 200, dialog, dialog-nooverlay, drawer, drawer2, drawer3, searchmodal, searchmodal2,
  toast, toast2, tall2, tall3 and the 6 tour parts. Each output was diffed against its task's
  recorded output:
  - Identical: baseline, scrollarea, dialog, drawer, tour and toast2.
  - Drawer2 differs only on the DS side, where the 120 ms exit sample jitters.
  - SearchModal differs only in a hover-transition alpha in the 4th decimal and unmount at
    180–181 ms instead of 182 ms.
  - Toast differs only in the real-time bar percentages.
- **Pixel diff.** New probe `pixdiff.mjs`: 61 story pairs and 122 loads, shots in
  `$SP/step10/shots/`.
  - Pixel-equal: ScrollArea 3/3, Dialog 15/16, Drawer 18/19, Toast 5/9 shot, Tour 1/4 shot.
  - Every non-zero diff was looked at and has a cause:
    - The page behind rounded or transparent corners: Dialog NoOverlay 86 px, Drawer NonModal
      2 px, Tour Basic 90 px.
    - The timed progress-fill edge, from real time: Toast, 127–144 px.
    - SM-B1/B2, the first highlight row: SearchModal, about 34k px.
    - OB-M11, where the DS content is drawn under its own backdrop: Tour Placement and
      WaitForInput.
- **Console.** No warning or error on either side in any load.
- **Lab baseline rows.** New probe `labtoastfocus.mjs` filled the lab columns of B1–B7 on the lab
  `WithNestedOverlays`.
- **Cross-widget rows X1–X4.**
  - Menu → Dialog is unit-only because no story exists. Its test `Dialog.test.tsx` "a lab
    DropdownMenu item opens a controlled Dialog" passes.
  - Toast over Drawer + Dialog, SearchModal InDrawer and ScrollArea in DrawerBody are unchanged
    on rerun.
- **Regressions (Step 2).** None, so there are no source changes.
- **Measurements doc (Step 3).**
  - Baseline rows B1–B7 are filled.
  - New "Task 16" section with:
    - the rerun table per widget;
    - the pixel-diff table;
    - console;
    - the cross-widget table;
    - a summary line per widget;
    - the deferred list (WithNestedCalendar, iOS M1, HoverCard check 19 / Tooltip
      WithNestedDialog at the swap, Firefox/Safari/touch).
- **README (Step 4).**
  - Tour widget row; Toast row reworded to "`toast` store + `toastRegion`".
  - The checkPattern paragraph now covers the step 10 twins.
  - R160 list completed with every inline-style user found by grep:
    - `--scroll-area-overflow-*`;
    - drag `user-select`;
    - `--nested-same-kind-count`;
    - toast height and progress width;
    - `--layer-index`;
    - the scroll lock on `html`.
  - The Popover "does not nest with Ark overlays" note grows to the modal case (R155). The
    Dialog bullet now points to it instead of repeating it.
  - Tour "Differs" bullet.
  - New "Modality (step 10)" section covering:
    - `tabbable`, `focusTrap`, `modal` (lock and inert, ref-counted);
    - the `dialog` preset and the wall;
    - persistent layers and `parent-close`;
    - OB-M3 inert;
    - the OB-M2 gutter choice (no padding fallback, per the Task 6 probe);
    - `--layer-index` counting tooltips;
    - iOS M1.
- **Toast `API.md` O11.** Added that the focus restore waits for the pointer to leave the region.
  Over a lab modal, focus therefore sits on `body` until then (row B7).

## Files

- `docs/superpowers/specs/2026-12-01-behaviors-lab-step10-measurements.md`
- `packages/design-system/src/lab/README.md`
- `packages/design-system/src/lab/Toast/API.md`
- Scratchpad only:
  - `$SP/step10/probes/{pixdiff,labtoastfocus}.mjs`
  - `$SP/step10/probes/final/*`
  - `$SP/step10/shots/*`
  - the fixed `searchmodal.mjs`

## Gates (final tree)

| Gate | Result |
| --- | --- |
| behaviors `npx rstest run` | 91 files, 1774 tests passed |
| behaviors `typecheck` | 0 errors |
| behaviors `check:types` | 140 .d.ts clean |
| behaviors `compiler:audit` | 0 bailouts |
| behaviors `build` | 140 files |
| DS `npx rstest run src/lab src/patternBaseline.test.tsx` | 53 files, 1955 tests passed |
| DS `noArk.test.ts` | 7 passed |
| DS `typecheck` | exit 0 |
| DS `compiler:audit` | 91 bailouts in 50 files, 0 under `src/lab` (same as before) |
| biome | the changed files are `.md`, which biome ignores (no files processed) |
| untouched-files diff | `git diff --stat 96729bcc -- components theme` printed nothing |

## Rulings

- **Ruling: the `data-scope|data-part` grep has hits, and all of them pass the gate.** Every hit
  is a comment or a CSS selector that reads markup (`PanelContent` `[data-scope=tabs]` copied
  from DS, `DropdownMenuContent` `VIEWPORT_TOKEN` filtered out, and comments); no runtime code
  writes either attribute.
  - Why: the step's intent is no Zag markup *emitted*.
  - Cost if wrong: the grep stays noisy for later reviewers.
- **Ruling: B7 (focus on `body` until the pointer leaves the region after a mouse Close over a
  modal) is named under O11 rather than fixed.**
  - Why: it is Zag's `lastFocusedEl` rule, ported in Task 11. Focus returns to the dialog when
    the pointer leaves, and the toast, Drawer and Dialog all behave as DS.
  - Cost if wrong: for the moment the pointer rests on the collapsed region, keyboard focus is
    outside the modal. Fixing it would mean restoring at once when a modal trap is active.
- **Ruling: the pixel diff screenshots the open widget's element, opened by the first button in
  each half (Tour by its start button), instead of the whole viewport.**
  - Why: the lab page has a "Lab" caption and different page content under the overlay.
  - Cost if wrong: diffs outside the widget, such as the backdrop dim, are not counted. Those are
    covered by the earlier rows.
- **Ruling: the SearchModal probe's Controlled step was fixed in the scratchpad** (a
  Playwright-only selector passed to `querySelector`).
  - Why: it crashed the rerun. The task output predates the bad edit.
  - Cost if wrong: none; the DS value now matches the doc's row 4.

## Concerns

- B7: see the ruling above. If the controller wants DS-equal focus there, the fix belongs in the
  region's `blur()`: restore at once when `insideActiveTrap(lastFocused)`.
- A cross-widget lab story for DropdownMenu → Dialog does not exist. The task forbids new source
  files, so X1 remains unit-only.
- The probes ran with real-time timers on a loaded machine. The toast bar percentages and the DS
  drawer exit sample jitter between runs, and no verdict changed.

## Fix round 1

Finding 1 (B7 was filed under O11 but is a parity regression): **fixed**. This replaces the B7 ruling and the B7 concern above.

- `packages/behaviors/src/primitives/toast/toastRegionPrimitive.ts` `blur()`: when `lastFocused`
  is inside an active trap (`insideActiveTrap`), the region restores focus at once, even with
  the pointer inside. The collapse still waits for `pointerleave`. Otherwise the Zag
  `lastFocusedEl` wait is unchanged, so with no modal open, rows 5/5b and O11 are unchanged.
  Because `checkFocus` (both the removal path and the focusout path) goes through `blur()`, this
  one guard covers both.
- Test: `ToastRegion.test.tsx` "a focused toast removed under the pointer over a modal: focus back
  in the modal at once (B7)". A kernel modal Dialog is open, focus goes from the dialog to a toast
  Close with the pointer over the region, and the toast is removed with no `focusout` (Chrome).
  Afterwards activeElement is the dialog button. The test fails without the guard and passes with it.
- Live probe `scratchpad/step10/probes/labtoastfocus.mjs` (Storybook 6007): B7 focus is
  `DIALOG:[Level 2] … "Show toast from nested dialog"` with the pointer still over the region,
  and it stays there after the pointer leaves. Drawer and Dialog stay open, there are 0 toasts and
  the console is clean. B1–B6 are unchanged.
- Docs: in the measurements doc, B7 is re-recorded as **equal**. In `lab/Toast/API.md`, the O11
  row now names the modal exception. No API change, so nothing is added to MIGRATION.
- Gates: behaviors `npx rstest run` 91 files / 1775 tests pass, `tsc --noEmit` is clean, and biome
  is clean on `primitives/toast`. DS components are untouched.
