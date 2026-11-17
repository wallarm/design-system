# Behaviors Lab step 2 (pointer drag, Slider, Canvas): implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** kernel pointer drag, viewport, move, resize, lasso and connect, ported from UI SDK. On top of them:
- a Slider primitive and a lab Slider that behave 1:1 like the DS (Ark) Slider;
- a Canvas primitive and lab stories that behave 1:1 like UI SDK's examples.

**Architecture:**
- **Kernel.** New framework-agnostic behaviors go in `packages/behaviors/src/behaviors/`, ported from UI SDK `packages/core/src/foundation/` and adapted to our `PrimitiveContext` (`kernel/types.ts`).
- **Primitives.** The `slider` and `canvas` primitives use the behaviors through `definePrimitive` slots and `createParts`.
- **Fast state.** High-frequency state (the viewport, drag drafts) never goes through a React render (UI SDK's `live` keys). §"Live state" below says how.
- **Lab and stories.**
  - The lab components in `packages/design-system/src/lab/` style the primitives.
  - Slider stories show lab and Ark side by side.
  - Canvas stories mirror UI SDK examples one to one.

**Tech stack:**
- TypeScript, React 19 with React Compiler, Rstest with jsdom.
- Storybook `storybook:lab` on port 6007 is the Slider oracle.
- UI SDK examples, served from the scratchpad clone, are the Canvas oracle.
- Both oracles are measured with headless Playwright.

**Spec:** `docs/superpowers/specs/2026-11-17-behaviors-lab-step2-drag-canvas-design.md`. Read it together with:
- the step-1 spec, `docs/superpowers/specs/2026-11-15-behaviors-lab-step1-design.md`, §3 and §5.4–§5.6;
- the step-3 spec, `docs/superpowers/specs/2026-11-16-behaviors-lab-step3-layers-design.md`, §3.

**Paths:**
- `$SP` = `/private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad`.
- `$VUI` = `$SP/vui`, the UI SDK clone at `220c1a0`.
- The step-1 parity helpers are `$SP/parity.js`, `$SP/run-parity.cjs`, `$SP/foc.cjs` and `$SP/overlay-parity.js`. Their usage is in `.superpowers/sdd/behaviors-lab-step1/parity-brief.md`.

## Global Constraints

- **Branch** `ispashkov/feat-behaviors`.
  - Never push or merge.
  - Never run bare `git stash`.
  - Never run the repo's e2e suites (`e2e`, `e2e:docker`). Headless Playwright probes against :6007 and against the UI SDK oracle are fine.
- **Commits:**
  - type `refactor|test|docs|build|chore`, scope `(behaviors)` or `(design-system)`. Never `feat` or `fix`;
  - header ≤ 100 characters;
  - body ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`;
  - stage with `git add <paths>`, never `-A`.
- **No new runtime dependency** in `@wallarm-org/behaviors`.
- **No Zag or Ark** imports in `packages/behaviors` or in lab component code. Slider stories may import the Ark DS Slider.
- **Nothing from `$VUI`** enters the repo except the ported source. UI SDK is Apache-2.0: each ported file starts with `// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.`, and Task 2 adds `packages/behaviors/THIRD_PARTY_NOTICES.md` (the Apache-2.0 text, listed in package.json `files`).
- **Oracles:**
  - Slider is checked against the DS Ark Slider;
  - Canvas is checked against UI SDK `220c1a0` examples.
  
  Measure the oracle first, then match it. Do not copy a clear oracle bug; name it in the story overview and in the task report.
- **Parity covers** what a user perceives:
  - positions and the viewport transform;
  - the selection and the connections;
  - thresholds and keys;
  - focus target;
  - announcement text;
  - value and callback timing.
  
  DOM structure, part names and roles that change nothing the user does may differ.
- **Lab API** follows step-1 §5.6:
  - `value` / `defaultValue` / `onValueChange(value, details)`, where `details.cancel()` vetoes;
  - `onValueChangeEnd(value, details)` has no `cancel()`;
  - flat named exports;
  - `ref` on the interactive element;
  - no third-party types in Props;
  - test-id cascade.
- **Styling:**
  - DS tokens only (`bg-bg-*`, `border-border-*`, `text-text-*`), no hardcoded colors;
  - icons come from DS `src/icons`, never lucide. A missing icon follows `.claude/rules/icons.md`.
- **Stories:**
  - no local wrapper components, and named handlers before `return`;
  - overviews contain no external URLs;
  - no figma.com URLs in any file.
- **Not built** (spec non-goals): reorder, tree-reorder, transfer, auto-scroll, swipe-actions, spans, hold. `repeat` is out unless Task 1 measures that Ark repeats a held track press.
- **Gates** (run from the repo root). Each must exit 0:
  - `pnpm --filter @wallarm-org/behaviors exec rstest run`
  - `pnpm --filter @wallarm-org/behaviors typecheck`
  - `pnpm --filter @wallarm-org/behaviors build`
  - `pnpm --filter @wallarm-org/behaviors check:types`
  - `pnpm --filter @wallarm-org/behaviors compiler:audit`
  - `pnpm --filter @wallarm-org/design-system exec rstest run src/lab src/patternBaseline.test.tsx`
  - `pnpm --filter @wallarm-org/design-system typecheck`, after the behaviors build
  - `pnpm --filter @wallarm-org/design-system compiler:audit`
  - `pnpm --filter @wallarm-org/design-system check:no-lab` after a DS build
  - `pnpm exec biome check packages/behaviors packages/design-system/src/lab`. Read the full output.

### Live state (decided for every task)

UI SDK keeps the viewport and drag drafts in `live` state keys, so panning renders nothing. Our `Store` has no such concept. The rule:
- **High-frequency values** (the viewport, `MoveDraft`, `ResizeDraft`, `LassoDraft`, `ConnectDraft`, the slider value while dragging) are written to the store as usual.
- **Parts that only paint them** (the world layer transform, the lasso rectangle, the loose edge) subscribe in their slot `bind` and write `style` or attributes directly. They do not depend on the value in their `attrs`.
- **Each such part** gets a test: `N pointermoves cause 0 React renders of the part` (count with a render counter).
- **Values a user reads as content** do render, at most once per frame: the slider `aria-valuenow`, the zoom % readout and committed positions.

## Review Focus

1. **A press that barely moves (under `dragThreshold`) must stay a click.** It must not move a node, start a lasso or pan the canvas. A drag that does pass the threshold must not fire a click on what it ends over. Pinned in Task 2: `short press stays a click`, `drag swallows the release click`.
2. **The pointer leaving the window mid-drag, or `pointercancel` (a touch scroll takes over), must end the gesture cleanly.** Nothing may be left stuck in a drag state, and the slider thumb must not keep following. Pinned in Task 2: `pointercancel ends as canceled` and `capture lost ends the drag`.
3. **A zoomed canvas:** moving, resizing, lassoing and connecting at zoom ≠ 1 must track the pointer exactly, with screen deltas divided by zoom. Pinned in Tasks 6–9, each with an `at zoom 2 …` test.
4. **Unmounting mid-drag** must remove document listeners and pointer capture. Pinned in Task 2: `cleanup mid-drag removes listeners`. Task 3 adds `unmount while dragging`.
5. **Range slider with both thumbs at one value:** a press there must pick the thumb Ark picks, and the thumbs must never cross. Pinned in Task 3: `stacked thumbs pick like Ark` and `thumbs never cross`.

---

### Task 0: UI SDK oracle setup

No repo changes. This task decides whether the step can run (spec §5.3).

**Files:**
- Create `$SP/vui-oracle/`: the harness, the Vite config or the notes on how the docs app is served.
- Create `$SP/vui-oracle/README.md`. It records the start command, the port, and the URL of every example in spec §5.3.
- Create `$SP/vui-probe.cjs`: a Playwright helper.

**Interfaces:**
- Produces `node $SP/vui-probe.cjs <example> <script.js>`. It opens the example and runs `script.js`, the same step format as `$SP/parity.js`. It prints JSON with a state snapshot after each step: the viewport transform, item boxes, the selection, the connections, `document.activeElement` and live-region text.

- [ ] **Step 1: Install** the clone's deps (`pnpm install` in `$VUI`), then build `@ui-sdk/core` and `@ui-sdk/react`.
- [ ] **Step 2: Serve the React examples.** Either run `apps/docs`, or mount the example files from a small Vite page in `$SP/vui-oracle`. Pick whichever starts first.
- [ ] **Step 3: Check every example loads.** For each of the 17 examples in spec §5.3, `vui-probe.cjs` loads it and prints a non-empty snapshot.
- [ ] **Step 4: Stop rule.** If Steps 1–3 cannot work within an hour of effort, stop and report BLOCKED with the errors. Do not fall back.

### Task 1: Measure the Ark Slider

No repo changes. Its numbers feed Tasks 2–4.

**Files:** create `$SP/slider-ark.md` (the measurements) and `$SP/slider-probe.js`.

- [ ] **Step 1: Measure** on http://localhost:6007, at the DS `Slider` stories (not the lab):
  - **Pointer:**
    - press and hold on the track for 1 s: does the value repeat?
    - a track press: does the thumb jump, then follow the drag?
    - a range press: which thumb moves, and which one moves when both thumbs are at one value?
    - `minStepsBetweenThumbs`;
    - the movement threshold before a drag starts, if there is one.
  - **Keyboard:**
    - arrows, PageUp/PageDown (the large-step size), Home and End;
    - Shift+arrow;
    - RTL.
  - **Callbacks:** `onValueChange` and `onValueChangeEnd` counts and values during a 10-move drag, a track click and one key press.
  - **`WithTooltip`:**
    - is the bubble a `role=tooltip` positioned layer or plain inline markup?
    - when does it show: on drag only, on hover, on focus?
  - **Marks:** the snap in `Ticks` versus `TicksWithoutSnapping`, and `aria-valuetext`.
  - **States:** disabled, read-only from `Field`, invalid.
- [ ] **Step 2: Decide** and write each decision at the top of `slider-ark.md`:
  - whether `repeat` is ported, and so whether `bindRepeatPresses` joins Task 2;
  - whether the lab bubble uses the lab Tooltip (Task 4).

### Task 2: Pointer drag

**Files:**
- Create `packages/behaviors/src/behaviors/drag.ts`, ported from `$VUI/packages/core/src/foundation/drag-and-drop/pointer.ts`, plus `repeat.ts` if Task 1 says so.
- Test in `packages/behaviors/src/behaviors/drag.test.ts`. Port `$VUI/packages/core/test/pointer-kind.test.ts` into it.
- Modify `packages/behaviors/src/index.ts`.

**Interfaces:**
- Produces these, with the same names and semantics as UI SDK, `@stable` doc comments kept:
  ```ts
  type PointerSample = { x: number; y: number; movementX: number; movementY: number; locked: boolean; event: PointerEvent };
  interface BindDragOptions { onMove(s: PointerSample): void; onEnd(e: PointerEvent, canceled: boolean): void;
    threshold?: number; onStart?(e: PointerEvent): boolean | void; lock?: boolean; cancelOnEscape?: boolean }
  function bindDrag(el: HTMLElement, down: PointerEvent, options: BindDragOptions): () => void;
  function createDragSession(onDestroy?: (cleanup: () => void) => void): DragSession;
  const dragThreshold: number;  // UI SDK's value
  function isDrag(dx: number, dy: number): boolean;
  ```
- Any helper `pointer.ts` imports from `kernel/events` is ported into `drag.ts`, or into a file it imports.

- [ ] **Step 1: Write failing tests:**
  - `reports at most once per frame`;
  - `short press stays a click`;
  - `drag swallows the release click`;
  - `pointercancel ends as canceled`;
  - `capture lost ends the drag`;
  - `cancelOnEscape ends as canceled and stops the key`;
  - `onStart returning false stops following`;
  - `cleanup mid-drag removes listeners`;
  - the ported `pointer-kind` cases.
- [ ] **Step 2: Run** `pnpm --filter @wallarm-org/behaviors exec rstest run src/behaviors/drag.test.ts`. Expected: FAIL.
- [ ] **Step 3: Port the code.**
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `refactor(behaviors): add pointer drag from UI SDK`.

### Task 3: Slider primitive

**Files:**
- Create `packages/behaviors/src/primitives/slider/sliderPrimitive.ts` and `Slider.tsx`.
- Test in `packages/behaviors/src/primitives/slider/Slider.test.tsx`. Port `$VUI/packages/core/test/slider.test.ts` and `slider-selects.test.ts`, keeping the cases that match Ark (Task 1) and listing the dropped ones.
- Modify `packages/behaviors/src/index.ts` and `src/react/primitives.ts`.

**Interfaces:**
- Consumes `bindDrag` and `dragThreshold` (Task 2), and `$SP/slider-ark.md`.
- Produces:
  ```ts
  interface SliderOptions {
    value?: number[]; defaultValue?: number[];
    onValueChange?: (value: number[], details: ChangeDetails<SliderReason>) => void;
    onValueChangeEnd?: (value: number[], details: { reason: SliderReason; event?: Event }) => void;
    min?: number; max?: number; step?: number; largeStep?: number; // defaults = Ark's measured
    minStepsBetweenThumbs?: number; marks?: number[]; snapToMarks?: boolean;
    orientation?: 'horizontal' | 'vertical'; dir?: 'ltr' | 'rtl';
    disabled?: boolean; readOnly?: boolean; invalid?: boolean;
    getAriaValueText?: (value: number, index: number) => string;
  }
  type SliderReason = 'drag' | 'track-press' | 'key' | 'imperative';
  ```
  - **Parts:** `Root`, `Control`, `Track`, `Range`, `Thumb` (keyed by index), `Marker`, `HiddenInput`.
  - `useSliderState` is `useRoot`. It exposes `dragging: boolean` and `focusedIndex: number | null` for the Task 4 bubble.
  - **Thumb:** `role="slider"`, `aria-valuenow`, `-min`, `-max`, `-valuetext`, `aria-orientation`, `aria-disabled`, `data-state`, `data-dragging`.

- [ ] **Step 1: Write failing tests.** Each uses Task 1 values:
  - `drag on thumb`;
  - `track press jumps then drags`;
  - `range press moves closest thumb`;
  - `stacked thumbs pick like Ark`;
  - `thumbs never cross` and `minStepsBetweenThumbs holds`;
  - `keys: arrows/Page/Home/End` and `rtl flips arrows`;
  - `snaps to marks`;
  - `onValueChange count during drag = Ark's` and `onValueChangeEnd once on release`;
  - `details.cancel() keeps the value`;
  - `disabled and readOnly ignore input`;
  - `unmount while dragging`;
  - `checkPattern(root, 'slider')` gives 0 problems.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `refactor(behaviors): add the slider primitive`.

### Task 4: Lab Slider, stories, parity

**Files:**
- Create `packages/design-system/src/lab/Slider/`. It mirrors the DS file set:
  - `Slider`, `SliderControl`, `SliderThumb`, `SliderMarks`, `SliderValue`, `SliderInput`, `index.ts`;
  - `Slider.test.tsx`, `Slider.stories.tsx`, `API.md`.
- Create `packages/design-system/src/lab/primitives/Slider.stories.tsx`.
- Modify `lab/README.md` and `lab/testing/lookParity.test.tsx`.
- Create `$SP/slider-parity.js`.

**Interfaces:**
- Consumes the `Slider<Part>` parts and `SliderOptions` (Task 3), and the DS recipes in `components/Slider/classes.ts` as they are.
- Props mirror `components/Slider/types.ts` and `Slider.tsx` through the triad above:
  - `error` maps to `invalid`;
  - `Field` `readOnly`, `disabled` and `invalid` are read from the DS Field context, the way the DS Slider reads them.

- [ ] **Step 1: Write failing tests.**
  - Port every scenario in `components/Slider/Slider.test.tsx` to the lab API, and list the Zag-internal ones dropped.
  - Add a type-level Props test.
  - Add look-parity rows for all 14 stories.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Write the stories.**
  - `Behaviors Lab/Components/Slider` has one story per DS story, all 14 named in spec §5.2. Lab sits in `[data-testid=lab]` and Ark in `[data-testid=ark]`.
  - `Behaviors Lab/Primitives/Slider` is unstyled.
- [ ] **Step 5: Run parity.** `slider-parity.js` drives both halves with a thumb drag, a track press, keys and `WithTooltip` hover/drag, recording values and callback counts. Every story must be ✓, or each ✗ must be named. Fix in Tasks 3–4 files, and pin each fix with a test.
- [ ] **Step 6: Run** `rstest run src/lab src/patternBaseline.test.tsx`. Expected: PASS.
- [ ] **Step 7: Commit** `refactor(design-system): add lab Slider`.

### Tasks 5–9: Canvas behaviors

Each task follows the same shape:
- **Port the behavior** into `packages/behaviors/src/behaviors/<name>.ts`, with its test file next to it, and export it from `src/index.ts`.
  - Port helpers on first use into `src/behaviors/`, e.g. `announce.ts` (live region) or `spatial.ts` (`nearestInDirection`).
  - A helper that already exists in `packages/behaviors` is reused, not duplicated.
- **Build an unstyled example story** for each of its UI SDK examples, in `packages/design-system/src/lab/Canvas/examples/<Example>.stories.tsx`, titled `Behaviors Lab/Canvas/<Example>`.
  - Each one mirrors the example file's markup and data, with DS tokens for colors.
  - It uses a small per-example primitive defined in the story's sibling `<example>.primitive.ts`. These primitives live in lab, not in `packages/behaviors`, because only stories use them.
- **Measure** each example on the oracle with `vui-probe.cjs`, before writing the tests. Then run the same probe script on the lab story with `$SP/canvas-parity.cjs`, which wraps both. Every step must be ✓, or each ✗ must be named in the story overview.
- **Commit** `refactor(behaviors): add <name> from UI SDK`.

**Interfaces:** the exported names and types keep UI SDK's spelling.
- **Options** are adapted to our `PrimitiveContext<O, S>`:
  - UI SDK's `key: keyof State` stays;
  - `surface` and `set` stay;
  - `PrimitiveContext` comes from `kernel/types.ts`.
- **"Live" keys** follow §Live state.

| Task | Behavior file(s) | Produces | Examples | Tests to write first (beyond what Review Focus pins) |
|---|---|---|---|---|
| 5 | `viewport.ts` | `createViewport`, `Viewport`, `CanvasRect`, `ViewportReason`, `ViewportOptions` | viewport, viewport-fit, viewport-points, viewport-find, viewport-bind, viewport-avoid-keyboard | port `$VUI/packages/core/test/viewport.test.ts`; `zoom at pointer keeps point fixed`; `zoom clamps to min/max`; `drag on empty space pans`; `zoom keys announce "Zoom N%"`; `find-in-page scrolls to the match`; `focus-in brings a node into view`; `0 renders while panning` |
| 6 | `move.ts` | `createMove`, `MovePoint`, `MoveDraft`, `MoveReason` | move, move-zoom, move-group | `drag moves by delta`; `at zoom 2 moves by delta/2`; `arrow keys move by the measured step`; `group moves together`; `Escape mid-drag puts back`; announcement text |
| 7 | `resize.ts` | `createResize`, `resizeBox`, `ResizeBox`, `ResizeHandle`, `ResizeDraft`, `ResizeReason`, `ResizeLimits` | resize, resize-ratio, resize-windows | `each of 8 handles`; `min/max limits`; `ratio lock`; `at zoom 2`; `resize keys`; announcement text |
| 8 | `lasso.ts` | `createLasso`, `LassoDraft`, `LassoOptions` | lasso, lasso-photos | `selects touched items on lift only`; `Shift adds`; `Escape cancels without selecting`; `under threshold is a click that clears`; `at zoom 2` |
| 9 | `connect.ts`, plus `examples/edge-path` ported to `packages/behaviors/src/primitives/canvas/edgePath.ts` (moved there in Task 10) | `createConnect`, `ConnectDraft`, `ConnectReason` | connect, connect-patch | `snaps to nearest accepting port`; `drop on nothing connects nothing`; `keyboard: arrows pick port in direction, Enter connects, Escape lets go`; `at zoom 2`; announcement text |

Each task's steps are:
- [ ] Measure the oracle.
- [ ] Write the failing tests.
- [ ] Run them: FAIL.
- [ ] Port the behavior.
- [ ] Run: PASS.
- [ ] Write the example stories.
- [ ] Run the parity probe.
- [ ] Commit.

### Task 10: Canvas primitive and lab Canvas

**Files:**
- Create `packages/behaviors/src/primitives/canvas/canvasPrimitive.ts` and `Canvas.tsx`. They compose Tasks 5–9 as `$VUI/examples/experiments/react/canvas.tsx` does. Splitting out a separate `viewport` primitive is allowed if `canvas.tsx` reads that way.
- Test in `packages/behaviors/src/primitives/canvas/Canvas.test.tsx`.
- Create `packages/design-system/src/lab/Canvas/Canvas.tsx`, `index.ts`, `Canvas.test.tsx`, `Canvas.stories.tsx` and `API.md`. Create the control row from the lab Toolbar.
- Create `packages/design-system/src/lab/primitives/Canvas.stories.tsx`.
- Modify `lab/README.md`.

**Interfaces:**
- Consumes Tasks 5–9.
- Lab `Canvas` Props, under the §5.6 rules:
  - `viewport` / `defaultViewport` / `onViewportChange(viewport, details)`;
  - `selection` / `defaultSelection` / `onSelectionChange(keys, details)`;
  - `positions` / `defaultPositions` / `onPositionsChange(positions, details)`;
  - `edges` / `defaultEdges` / `onEdgesChange(edges, details)`;
  - each `details` has `cancel()`.
  
  Node and port rendering follows `canvas.tsx`; the exact part names are the implementer's call.

- [ ] **Step 1: Measure** `experiments/react/canvas.tsx` on the oracle: the full gesture script from Tasks 5–9, plus the control row (zoom in, zoom out, fit) and focus order across nodes and ports.
- [ ] **Step 2: Write failing tests:**
  - `controlled viewport/selection/positions/edges`;
  - `cancel() vetoes each`;
  - `control row zooms and fits`;
  - `Tab order matches oracle`;
  - `lasso then move moves the group`.
- [ ] **Step 3: Run.** Expected: FAIL.
- [ ] **Step 4: Implement.**
- [ ] **Step 5: Run.** Expected: PASS.
- [ ] **Step 6: Write the stories.**
  - `Behaviors Lab/Components/Canvas` has a `NodeEditor` story mirroring `canvas.tsx`.
  - The overview says the behavior follows UI SDK `220c1a0`, with no URL, and lists the oracle bugs not copied.
- [ ] **Step 7: Run parity** with `canvas-parity.cjs` on `canvas.tsx` against `NodeEditor`. Every step must be ✓, or each ✗ must be named.
- [ ] **Step 8: Commit** `refactor(design-system): add lab Canvas`.

### Task 11: Final gates and docs

- [ ] **Step 1:** Run every gate in Global Constraints. Each exits 0.
- [ ] **Step 2:** Update the "Steps" table in `lab/README.md`. Write a `docs/superpowers/specs/…step2…` §8 "Result" section listing:
  - the parity outcome per story;
  - the oracle bugs not copied;
  - the examples dropped and why.
- [ ] **Step 3: Commit** `docs(behaviors): record lab step 2 results`.
