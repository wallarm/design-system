# Behaviors Lab, step 2: pointer drag, Slider, Canvas

Parent specs:
- `docs/superpowers/specs/2026-11-15-behaviors-kernel-design.md`.
- `docs/superpowers/specs/2026-11-15-behaviors-lab-step1-design.md`. Its layout, story, gate and API rules carry over unchanged. Its roadmap row 2 is this step.
- `docs/superpowers/specs/2026-11-16-behaviors-lab-step3-layers-design.md` (done before this step, by the user's choice). Its layers, positioning and lab Tooltip are used here.

## 1. Intent

The kernel gets pointer dragging. Two consumers are built on it:
- **Slider**, which has a DS (Ark) counterpart;
- **Canvas**, which has none.

The user then checks both by hand in Storybook, as in steps 1 and 3.

**The user's rule for this step:** when the DS has no such component, we replicate UI SDK. So the oracle for Canvas is UI SDK (vercel-labs/ui at commit `220c1a0`), and the oracle for Slider stays Ark.

## 2. Goals, non-goals, anti-goals

### Goals

- **Kernel, framework-agnostic** (`packages/behaviors/src/behaviors/`). Each is ported from UI SDK `packages/core/src/foundation/`:
  - **pointer drag:** from `drag-and-drop/pointer.ts`. It follows one pointer until it lifts, with pointer capture. It reports at most once per frame, has a movement threshold so a short press stays a click, and handles cancel.
  - **viewport:** from `canvas/viewport.ts`. It does pan and zoom on one world layer through one transform, and converts between screen and canvas points.
  - **move:** from `direct-manipulation/move.ts`, plus the group move that the `move-group` example uses.
  - **resize:** from `direct-manipulation/resize.ts`.
  - **lasso:** from `selection/lasso.ts`.
  - **connect:** from `canvas/connect.ts`.
  - **Helpers:** whatever these need from UI SDK, such as spatial `nearestInDirection` and `announce`. Port each helper only when a ported behavior uses it.
- **Primitives** (`packages/behaviors/src/primitives/`), each with an unstyled example story:
  - **`slider`:** single value and range, marks, keyboard, and drag on the thumb and on the track.
  - **`canvas`:** the composition in UI SDK `examples/experiments/react/canvas.tsx`: a viewport with movable nodes, ports to connect, and lasso selection. The builder may split it into smaller primitives (for example `viewport` alone) if that matches UI SDK's examples more simply.
- **Lab components:**
  - **`Slider`** looks and behaves like the DS `Slider`, 1:1. It uses the step 1 §5.6 API rules: `onValueChange(value, details)` and `details.cancel()`.
  - **`Canvas`** has no DS look to copy. It takes its look from the UI SDK example, translated to DS tokens (`bg-bg-*`, `border-border-*`, `text-text-*`). There are no hardcoded colors.

### Non-goals

- `drag-and-drop/reorder`, `tree-reorder`, `transfer`, `auto-scroll`, `swipe-actions`, `spans`, `hold`, `repeat`. They have no consumer in this step.
  - Exception: if the Ark Slider's track press-and-hold repeats, `repeat.ts` comes in for Slider. Measure first.
- An edge-routing library. The edge path comes from UI SDK `examples/edge-path`, ported as is.
- Exports, e2e and screenshots for lab stories, and changes to shipped DS components, as in step 1.

### Anti-goals

- Any Zag or Ark import in `packages/behaviors` or in lab code. Stories may import the Ark Slider for comparison.
- Copying the UI SDK clone, or any part of it, into the repo except the ported source files.
- A Canvas that is "inspired by" UI SDK but behaves differently. Every gesture, threshold, key and announcement must match UI SDK, or the difference must be named as a UI SDK bug.

## 3. Constraints

- All the constraints in step 1 §3 and step 3 §3 apply.
- No new runtime dependency.
- **Behavior parity** works as in step 3 §3: measure the oracle with Playwright first, match it, and name each oracle bug you do not copy in the story overview and in the report.
  - The oracle for Slider is the DS Ark Slider in the dev Storybook on :6007.
  - The oracle for Canvas is UI SDK's own examples, run locally (§5.3).
- UI SDK is Apache-2.0 (Task 0 found this; the spec first said MIT). Each ported file starts with a one-line notice: `Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.` `packages/behaviors/THIRD_PARTY_NOTICES.md` carries the Apache-2.0 text and is listed in the package `files`, so it ships with `dist`.

## 4. Approaches (decided)

**How Canvas parity is checked.** The user chose to run UI SDK's examples locally and measure them with Playwright, the same way we measured Ark.

The rejected alternative was to port only UI SDK's unit tests and check the rest by hand. It is cheaper, but it misses what only shows in a browser, such as thresholds, frame batching and snapping.

**Order inside the step** was my call, and the user agreed:
1. pointer drag and Slider, checked against Ark;
2. viewport, move, resize, lasso and connect;
3. the composed Canvas story, checked against UI SDK `canvas.tsx`.

Slider comes first because it checks the shared drag code against an oracle that is already running.

## 5. Design

### 5.1 Layout

Layout is as in step 3 §5.1.

`packages/behaviors/src/behaviors/` gains `drag.ts`, `viewport.ts`, `move.ts`, `resize.ts`, `lasso.ts` and `connect.ts`, plus any helpers they need. The file names are the builder's call.

`packages/design-system/src/lab/` gains `Slider/` and `Canvas/`, plus the primitive stories.

### 5.2 Slider: behavior to match (measure each on Ark, then pin it with a test)

- **Pointer:**
  - a drag on the thumb;
  - a press on the track jumps the thumb to the press, then drags;
  - in a range, a press moves the closest thumb;
  - thumbs do not cross, and `minStepsBetweenThumbs` holds;
  - measure what Ark does when both thumbs sit at one point.
- **Keyboard:**
  - arrow keys move by `step`;
  - PageUp and PageDown move by a large step;
  - Home and End go to the ends;
  - measure the large step size and the RTL behavior on Ark.
- **Marks:** `Ticks` snaps to marks, and `TicksWithoutSnapping` does not.
- **States:** disabled, read-only from `Field`, and invalid all behave as in Ark.
- **`WithTooltip`:** the bubble opens while dragging. It uses the lab Tooltip, or the shared positioning code if the bubble is not a real tooltip in DS. That is the builder's call, after reading the DS code.
- **`WithInput` and `RangeWithInput`:** the number input and the slider stay in sync, as in DS.
- **`onValueChange` and `onValueChangeEnd`** fire at the same moments as in Ark: count the calls during one drag.
- **ARIA:** `role="slider"` and the `aria-value*` attributes on each thumb, including `aria-valuetext` taken from mark labels.

Lab stories pair with all 14 DS Slider stories: `Basic`, `Range`, `Ticks`, `TicksWithoutSnapping`, `Labeled`, `WithTooltip`, `WithInput`, `RangeWithInput`, `Disabled`, `InField`, `FieldWithError`, `FieldWithValue`, `RangeFieldWithValue`, `WithValueReadout`.

### 5.3 Canvas: the UI SDK oracle

- **Running the examples.**
  - The builder installs UI SDK's monorepo in the session scratchpad (the clone already sits at `scratchpad/vui`) and serves its React examples.
  - The examples are embedded in UI SDK's docs app, a Next site. Running that app or a small Vite page that mounts the example files directly is the builder's call.
  - Nothing from this setup enters our repo.
- **The example set** (my call: every UI SDK example built on the ported files, so "replicate UI SDK" leaves nothing out):
  - from `examples/behaviors/react/`:
    - viewport: `viewport`, `viewport-fit`, `viewport-points`, `viewport-find`, `viewport-bind`, `viewport-avoid-keyboard`;
    - move: `move`, `move-zoom`, `move-group`;
    - resize: `resize`, `resize-ratio`, `resize-windows`;
    - lasso: `lasso`, `lasso-photos`;
    - connect: `connect`, `connect-patch`;
  - plus `examples/experiments/react/canvas.tsx`.
  
  An example that needs a file outside this step's goals, such as a carousel, drops out. The report names it.
- **What counts as parity** (my call, same rule as step 3 §3). Parity covers what a user perceives:
  - positions and the viewport transform;
  - the selection and the connections;
  - thresholds and keys;
  - where focus goes;
  - the text screen readers hear.
  
  DOM structure, part names and roles that change nothing the user does may differ.
- **The canvas control row** in `canvas.tsx` (zoom in and out, fit) is in scope.
  - It is built from the lab Toolbar and Button styles.
  - Its icons come from DS `src/icons`. If an icon is missing, follow the icons rule; lucide is never used.
- **Setup spike first** (my call). The first task of the plan installs and serves UI SDK's examples, before any Slider work. A setup that cannot work then stops the step on day one, not at the end.
- **What to measure on each example:**
  - **Pan:** wheel, a drag on empty space, and keys.
  - **Zoom:** Ctrl or ⌘ with the wheel, pinch, and the zoom keys; zoom happens at the pointer, within min and max.
  - **Thresholds:** drag thresholds and click-versus-drag.
  - **Move:** with the keyboard, and in a group.
  - **Resize:** handles and the ratio lock.
  - **Lasso:** what it selects, Shift to add, Escape to cancel.
  - **Connect:** snapping to the nearest port, a keyboard connect with the arrows, Enter and Escape.
  - **Announcements:** what screen readers hear.
  - **Focus:** where focus goes.
- **If the examples cannot be run at all** (the install or the build fails in a way the builder cannot fix within an hour), stop and report. Do not fall back silently. The user then decides between fixing the setup and checking by tests only.

### 5.4 Stories

- **Slider:** one lab story per DS story, with lab and Ark side by side, as in step 1 §5.4.
- **Canvas:** one lab story per UI SDK example listed in §5.3, each named after its example. There is no Ark half. The overview links nothing external (no URLs to UI SDK). It says that the behavior follows UI SDK `220c1a0` and lists any UI SDK bugs not copied.

### 5.5 Gates

The gates are those of step 1 §5.5. This step adds:
- **`checkPattern`:** the `slider` pattern for the Slider primitive and the lab Slider. Canvas has no APG pattern, so its a11y is pinned by unit tests ported from UI SDK's own tests for each behavior.
- **Kernel unit tests:**
  - UI SDK has tests for only part of this code: `core/test/viewport.test.ts`, `slider.test.ts`, `slider-selects.test.ts` and `pointer-kind.test.ts`. Port those.
  - Move, resize, lasso and connect have none. Their tests are written from the Playwright measurements. Expect this to be most of the test work.
- **Parity:**
  - Slider: the parity script covers drag, keys and callback counts. Every story shows ✓, or each ✗ is named.
  - Canvas: a probe runs the same gestures on the UI SDK example and on the lab story, and compares positions, the viewport transform, the selection and the connections after each step.

## 6. Calls made while writing the spec (open to correction)

- **Slider's oracle is Ark, not UI SDK.** This follows the user's rule: the DS has a Slider. UI SDK `components/slider` is a source for porting code only.
- **Canvas look.** We have no DS design for a canvas. The UI SDK example layout is kept and its colors are mapped to DS tokens. The user judges the look in Storybook.
- **Canvas lab component API.** It follows step 1 §5.6:
  - state triads for the viewport, the selection and the node positions;
  - `details.cancel()` on each change.
  
  The exact props are the builder's call, after reading `canvas.tsx`.
- **Canvas look is checked by eye only.**
  - The UI SDK examples run unthemed, so there is no look oracle and no `lookParity` row for Canvas.
  - The user judges the look in Storybook.
- **`onValueChangeEnd(value, details)`** joins the lab Slider API. It is the step 1 §5.6 shape without `cancel()`, because the value is already committed when it fires.
- **Measure before designing `drag.ts`.** Before the drag API is shaped, the plan measures two things on Ark: whether a held press on the track repeats (`repeat.ts`), and whether the `WithTooltip` bubble is a tooltip. Either one can add a hook to that API.
- **Non-goal list.** Other UI SDK direct-manipulation files (spans, swipe-actions, hold) are left out until a step needs them.

## 7. Left to the builder

- File names and internal shapes in the kernel, ported from UI SDK with the `any` types removed and adapted to `definePrimitive` and its slots.
- How to serve the UI SDK examples (§5.3).
- Whether the Slider bubble is a Tooltip.
- How to split the canvas primitive.

## 8. Result

Step 2 is done. Every gate in the plan's Global Constraints exits 0. Parity is the count of oracle probe steps that match (Slider: the DS Ark Slider; Canvas: UI SDK `220c1a0`).

### Parity

| Story / example | Result | Not matched |
| --- | --- | --- |
| Slider (14 stories) | 13/14 | WithTooltip: Ark bug, see below |
| viewport | 16/16 | |
| viewport-fit | 18/18 | |
| viewport-find | 9/9 | |
| viewport-avoid-keyboard | 8/8 | |
| viewport-points | 5/8 | 3 steps: two UI SDK bugs (named below) |
| viewport-bind | 6/9 | 3 steps: `data-focused` on UI SDK's Field parts; our field is a plain label and input |
| move / move-zoom / move-group | 16/16, 19/19, 19/19 | |
| resize / resize-ratio / resize-windows | 27/27, 20/20, 19/19 | |
| lasso / lasso-photos | 15/15, 11/11 | |
| connect / connect-patch | 20/20, 21/21 | |
| NodeEditor (primitive and lab Canvas) | 53/54 | 1 step: the disconnect message (UI SDK bug) |

Correction to the task 10 hand-off: the lab Canvas first scored 49/54. After the fix round (plain buttons in the control row, matching UI SDK's three tab stops) it scores 53/54, the same as the primitive.

### Skips

Probe comparisons skip only rects and sizes that follow the font. Behavior (transforms, flags, text, focus) is still compared.

- Rect skips: controls, action buttons and pills (move-zoom, viewport-bind and -points, lasso-photos "Locked" badge, resize-ratio and resize-windows rows, connect-patch Cancel).
- Size skips: label widths (viewport-points dots, connect-patch channels).
- Aliases and anchors only rename a part the lab renders differently (for example the lab root is the resize stage).

### Oracle bugs not copied

- Ark Slider: on a quick click, the WithTooltip bubble closes before it is positioned and fades out at the page's top-left corner for about 150 ms. The lab bubble fades out above the thumb.
- UI SDK viewport-points: the "In view" readout reads "0, 0 to 0, 0" until the first change.
- UI SDK viewport zoom keys on a controlled viewport announce the zoom before the key; ours announces the zoom it asked for.
- UI SDK canvas: connecting a connected pair again disconnects it but announces "Connected"; ours says "Disconnected".
- UI SDK canvas: an edge change from a connection reports reason `imperative`; ours reports `drag` or `connect-key`.
- UI SDK canvas: `1` and `c` act with Ctrl, Cmd or Alt held; ours needs the plain key.
- Lasso, move, resize and connect: none found.

### Examples dropped

None. All 17 UI SDK examples are ported.

### API additions to ported code

- `bindDrag` gained `coalesce` (opt out of once-per-frame reports; the Slider needs per-pointermove), `capture` (default true; the Slider passes false) and `swallowClick`.
- `bindStyle` and `paintStyle` paint live drafts (viewport, move, resize, lasso) straight into `el.style`; `connect` paints its draft through `bindPort` / `bindDraft`; they stand in for UI SDK's `live` state. `paintStyle` is exported from the root.
- UI SDK's `slot` is replaced by `bind*` binders on the parts. Added `bindHandle` (cursor and touch-action for resize handles) and a `move` option on `rovingFocus`.
- `edgePath` lives in `packages/behaviors/src/primitives/canvas/edgePath.ts`, not in the lab.
- The lab Canvas takes `selection` instead of `selected` and a controllable viewport; UI SDK keeps both internal.

### Rulings made during execution

- UI SDK is Apache-2.0, not MIT. Each ported file starts with a notice; `packages/behaviors/THIRD_PARTY_NOTICES.md` ships in `files`.
- No `dir` on Slider (the DS never sets it) and no `repeat` (Ark does not repeat a held track press).
- The Slider has no drag threshold (Ark moves the value at 0.5 px). `dragThreshold` is for canvas drags only.
- The lab Slider does not read the DS Field (the user: no Ark inside the lab). Like the lab Checkbox, a wrapping `Field` neither labels nor disables it until a lab Field exists.
- The Canvas control row is plain DS-styled buttons, not the lab Toolbar. The Toolbar is one tab stop; UI SDK has three, and parity outranks the §5.3 call.
- Viewport panning starts on the first pixel of empty space (no threshold), as UI SDK does.

### Known test noise

`act(...)` warnings from earlier steps remain in `src/primitives/popover` and `src/primitives/tooltip` tests (behaviors) and in the lab Popover, Tabs and SegmentedTabs tests (design-system), plus a `@zag-js/dismissable` "node is null" log. None come from Slider or Canvas code.
