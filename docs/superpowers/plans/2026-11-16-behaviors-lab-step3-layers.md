# Behaviors Lab step 3 (layers, Tooltip, Popover): implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** a kernel layer stack, positioning and presence, plus Tooltip and Popover primitives and lab components that behave 1:1 like the DS (Ark) Tooltip and Popover.

**Architecture:** new framework-agnostic behaviors in `packages/behaviors/src/behaviors/`:
- `layers.ts`: one stack on `globalThis`;
- `position.ts`: over `@floating-ui/dom`;
- `presence.ts`: exit animation.

The `tooltip` and `popover` primitives use them through `definePrimitive` slots (`bind`, `present`, `attrs`) and `createParts`. A small React `Portal` part renders the positioner into `document.body` or into a container. The lab components in `packages/design-system/src/lab/` style the primitives with the DS class recipes. The stories show lab and Ark side by side.

**Tech stack:** TypeScript, React 19 with React Compiler, Rstest with jsdom, `@floating-ui/dom` 1.8.0, and Storybook (`storybook:lab`, port 6007) as the parity oracle via headless Playwright.

**Spec:** `docs/superpowers/specs/2026-11-16-behaviors-lab-step3-layers-design.md`. Read it, together with the step-1 spec `docs/superpowers/specs/2026-11-15-behaviors-lab-step1-design.md` §3, §5.1, §5.4–§5.6, which carry over.

## Global Constraints

- **Branch** `ispashkov/feat-behaviors`.
  - Never push or merge.
  - Never run bare `git stash`.
  - Never run the repo's e2e suites (`e2e`, `e2e:docker`). Headless Playwright probes against the dev Storybook at http://localhost:6007 are fine.
- **Commits:**
  - type `refactor|test|docs|build|chore`, scope `(behaviors)` or `(design-system)`. Never `feat` or `fix`;
  - header ≤ 100 characters;
  - body ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`;
  - stage paths with `git add <paths>`, never `-A`.
- **`@floating-ui/dom`** is the only new runtime dependency of `@wallarm-org/behaviors`, at version `1.8.0`.
- **No Zag or Ark** imports in `packages/behaviors` or in lab component code. Stories may import the Ark DS component for comparison.
- **No Popover API** or top layer (`popover=` attribute, `showPopover`).
- **Shared stack key** is `globalThis[Symbol.for('wds.layers@1')]`.
- **z-order** is set by `--layer-index` on the content element. DS CSS `calc(50 + var(--layer-index) * 20)` reads it.
- **Behavior parity:** no differences in behavior from the DS (Ark) counterpart under keyboard, mouse, hover, focus and animation.
  - Measure Ark first, then match it.
  - Do not copy a clear Ark bug; name it in the story overview and in the task report.
  - May differ: the API, ARIA wiring that changes nothing the user does, test ids.
- **Lab API** follows step-1 §5.6:
  - the state triad is `open` / `defaultOpen` / `onOpenChange(open, details)`, and `details.cancel()` vetoes;
  - flat named exports;
  - `ref` on the interactive element;
  - no third-party types in Props;
  - test-id cascade.
- **Stories:** no local wrapper components, and named handlers before `return`. Overlay stories start closed.
- **No figma.com URLs** in any file.
- **Not built** (spec non-goals): modality (focus trap, `inert`, scroll lock), any Zag bridge, a lab story for Tooltip `WithNestedDialog`.
- **Gates** (run from the repo root). Each must exit 0:
  - `pnpm --filter @wallarm-org/behaviors exec rstest run`
  - `pnpm --filter @wallarm-org/behaviors typecheck`
  - `pnpm --filter @wallarm-org/behaviors build`
  - `pnpm --filter @wallarm-org/behaviors check:types`
  - `pnpm --filter @wallarm-org/behaviors compiler:audit`
  - `pnpm --filter @wallarm-org/design-system exec rstest run src/lab src/patternBaseline.test.tsx`
  - `pnpm --filter @wallarm-org/design-system typecheck`. Run it after the behaviors build, because DS types read behaviors `dist`.
  - `pnpm --filter @wallarm-org/design-system compiler:audit`
  - `pnpm exec biome check packages/behaviors packages/design-system/src/lab`. Read its full output; do not pipe it to `tail`.

## Review Focus

1. **A press that starts inside the content and ends outside, like a text selection drag, must not close the popover.** Pinned in Task 1 (`deferred dismiss: pointerdown inside, click outside keeps the layer`).
2. **Unmounting a component while its layer is open must remove the layer.** Otherwise the next Escape hits a dead layer and a live popover ignores it. Pinned in Task 1 (`remove() drops the layer; Escape then reaches the layer below`) and in Task 5 (`unmount while open removes the layer`).
3. **A tooltip trigger inside an open popover:** Escape closes the tooltip first, then the popover on a second Escape. Pinned in Task 6 (`tooltip in popover: Escape closes tooltip, then popover`).
4. **Reduced motion or no animation (`animation: none`):** closing must unmount right away and must not hang mounted forever. Pinned in Task 3 (`whenExitEnds calls done at once when nothing animates`).
5. **Two package copies on one page must share one stack and one tooltip warm-delay.** Pinned in Task 1 (`two module instances share one stack`).

---

### Task 1: Layer stack

**Files:**
- Create `packages/behaviors/src/behaviors/layers.ts`.
- Test in `packages/behaviors/src/behaviors/layers.test.ts`.
- Modify `packages/behaviors/src/index.ts` to export the new names.

**Interfaces:**
- Produces:
```ts
type LayerPreset = 'popover' | 'tooltip';
type DismissReason = 'escape' | 'outside-press' | 'focus-outside';
interface LayerOptions {
  preset: LayerPreset;
  element: HTMLElement;                 // the layer's content (gets --layer-index)
  parent?: Layer | null;                // logical parent; null/undefined → top-level
  inside?: () => readonly Element[];    // extra nodes that count as inside (the trigger)
  dismissOnEscape?: () => boolean;      // default true; a popover that refuses still takes the key, a tooltip passes it down
  dismissOnOutsidePress?: () => boolean;// default: preset popover → true, tooltip → false
  dismissOnFocusOutside?: () => boolean;// default: preset popover → true, tooltip → false
  onDismiss(reason: DismissReason, event: Event): void;
}
interface Layer {
  readonly preset: LayerPreset;
  index(): number;                      // depth in the stack, 0-based
  contains(node: Node | null): boolean; // own element, `inside()` nodes, and every logical descendant's
  remove(): void;                       // idempotent
}
function pushLayer(options: LayerOptions): Layer;
function topLayer(): Layer | undefined;
/** Per-protocol shared record (other behaviors keep cross-copy state here, e.g. tooltip warm delay). */
function layerShared(): { openTooltip: { close(): void } | null };
```

Read the UI SDK design first. Shallow-clone `https://github.com/vercel-labs/ui` into the session scratchpad and check out commit `220c1a0`. Read `foundation/platform/layers.ts` there and port its stack and `plan()` with no `any`. Never copy the clone into the repo.

- [ ] **Step 1: Write failing tests** in `layers.test.ts`. Use jsdom, and dispatch real `PointerEvent`/`MouseEvent`/`KeyboardEvent` on `document`.
  - `pushes in order and sets --layer-index`: two layers. `a.index() === 0`, `b.index() === 1`, and `b.element.style.getPropertyValue('--layer-index') === '1'`.
  - `Escape dismisses the top layer only`: push a, then b (parent a), then press Escape. b's `onDismiss` is called with `'escape'`, and a's `onDismiss` is not called.
  - `outside press dismisses after click`: on a pointerdown on `document.body`, `onDismiss` is not yet called. On the following click on body it is called once with `'outside-press'`. *(Task 1 measured Ark and replaced this with `mouse outside press dismisses on the next frame after pointerdown, not on click` and `touch outside press waits for the click`.)*
  - `deferred dismiss: pointerdown inside, click outside keeps the layer`.
  - `press inside a logical child does not dismiss the parent`: child b with `parent: a`, and its element appended to body, not inside a. Pointerdown and click on b's element: a's `onDismiss` is not called.
  - `press on an inside() node does not dismiss`: the trigger.
  - `tooltip preset ignores outside press by default`.
  - `dismissOnEscape false: Escape passes to the layer below`.
  - `remove() drops the layer; Escape then reaches the layer below`. Calling `remove()` twice must not throw.
  - `two module instances share one stack`: load a second instance with `await import('./layers?copy')`, or reset the module registry with `rstest.resetModules()`, then import again. A layer pushed in one is `topLayer()` in the other. `layerShared()` returns the same object in both.
- [ ] **Step 2: Run the tests.** Run `pnpm --filter @wallarm-org/behaviors exec rstest run src/behaviors/layers.test.ts`. Expected: FAIL, because the module does not exist.
- [ ] **Step 3: Implement `layers.ts`.**
  - Keep one record at `globalThis[Symbol.for('wds.layers@1')]`, holding `{ layers, shared, listening }`.
  - Add `document` capture listeners (as built: like Zag, so a window listener can handle a key first) when the first layer is pushed and remove them when the stack empties: `keydown`, `pointerdown`, `pointerup`, `pointercancel`, `click`, `focusin`.
  - **Escape** walks from the top layer down to the first layer whose `dismissOnEscape()` is true, calls its `onDismiss`, and calls `event.preventDefault()`. It does not call `stopPropagation`, per the metrics contract.
  - **Outside press (as built, measured on Ark):** a mouse `pointerdown` dismisses one frame later; a touch `pointerdown` waits for its `click`, and `pointercancel` drops it. The walk goes down from the top and dismisses every layer the press is outside of, until one `contains()` it. Only layers open at the `pointerdown` count, so the click that opens a layer never dismisses it. A tooltip that ignores the press is skipped.
  - **Outside focus (as built, measured on Ark):** a `focusin` not caused by a press dismisses one frame later with `'focus-outside'`, by the same walk.
  - `--layer-index` is set on `element` on push and rewritten for every layer when the stack changes.
- [ ] **Step 4: Run the tests.** Run the same command. Expected: PASS.
- [ ] **Step 5: Commit** `refactor(behaviors): add the layer stack`.

### Task 2: Positioning

**Files:**
- Create `packages/behaviors/src/behaviors/position.ts`.
- Test in `packages/behaviors/src/behaviors/position.test.ts`.
- Modify `packages/behaviors/package.json`: add `"dependencies": { "@floating-ui/dom": "1.8.0" }`, then run `pnpm install`.
- Modify `packages/behaviors/src/index.ts`.

**Interfaces:**
- Produces:
```ts
type Side = 'top' | 'right' | 'bottom' | 'left';
type Placement = Side | `${Side}-start` | `${Side}-end`;
interface PositionOptions {
  placement?: Placement;          // default 'bottom'
  gutter?: number;                // main-axis gap, default 8
  offset?: { mainAxis?: number; crossAxis?: number }; // overrides gutter when given
  flip?: boolean;                 // default true
  shift?: number;                 // overflow padding, default 8
  sameWidth?: boolean;            // default false
  strategy?: 'absolute' | 'fixed';// default 'absolute'
}
/** Positions `floating` (the positioner) against `reference`; follows scroll/resize until the returned stop() runs. */
function autoPosition(reference: Element, floating: HTMLElement, options?: PositionOptions): () => void;
```
  - It writes these onto `floating`:
    - `style.left`, `style.top` and `style.position`;
    - `data-side` and `data-align`;
    - the CSS variables `--available-width`, `--available-height` and `--transform-origin`, and `--reference-width` when `sameWidth`.
  - It also writes `data-side` and `data-align` on every direct child marked `data-floating-content`, which is where the DS animation classes sit.
  - Match Zag's offset rule: measure Zag's tooltip and popover in the dev Storybook to decide whether `offset.mainAxis` replaces `gutter` or adds to it. The DS defaults are Popover `{ gutter: 8, offset: { mainAxis: 12 } }` and Tooltip `{ offset: { mainAxis: 6 }, overflowPadding: 8 }`. Pin what you measure in a test.
  - Name the DS option `overflowPadding`, not `shift`, if that keeps the DS story args identical. Keep Interfaces consistent and fix Task 5 and Task 6 to match.

- [ ] **Step 1: Write failing tests.** jsdom has no layout, so stub `getBoundingClientRect` on the reference and on the floating element.
  - `writes left/top and data-side for bottom placement`;
  - `offset.mainAxis` (the measured rule) pins the gap;
  - `flips to top when there is no room below`: stub `window.innerHeight`;
  - `stop() detaches listeners`: after stop, a window resize does not change `style.top`.
- [ ] **Step 2: Run the tests** with `rstest run src/behaviors/position.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** with `computePosition`, `autoUpdate`, `offset`, `flip`, `shift`, `size` (for the `--available-*` variables), and `limitShift` from `@floating-ui/dom`.
- [ ] **Step 4: Run the tests.** Expected: PASS. `pnpm --filter @wallarm-org/behaviors build` succeeds.
- [ ] **Step 5: Commit** `build(behaviors): add floating-ui positioning`, together with `pnpm-lock.yaml`.

### Task 3: Presence, and Accordion on it

**Files:**
- Create `packages/behaviors/src/behaviors/presence.ts`.
- Test in `packages/behaviors/src/behaviors/presence.test.ts`.
- Modify `packages/behaviors/src/primitives/accordion/accordionPrimitive.ts`: replace its local `animates` and its `animationend`/`animationcancel` handling, and delete its `ponytail:` comment.
- Modify `packages/behaviors/src/index.ts`.

**Interfaces:**
- Produces:
```ts
/** A running CSS animation on `el` (jsdom and `animation: none` give none). */
function animates(el: HTMLElement): boolean;
/**
 * Calls `done` once the exit animation on `el` ends: right away when nothing animates, else on
 * `animationend`, or on `animationcancel` not followed by another animation. Returns a cancel.
 */
function whenExitEnds(el: HTMLElement, done: () => void): () => void;
```

- [ ] **Step 1: Write failing tests.**
  - `whenExitEnds calls done at once when nothing animates`;
  - `waits for animationend on el, ignores bubbling from children`;
  - `animationcancel with another animation running does not end`;
  - `cancel() stops done`.
- [ ] **Step 2: Run the tests.** Expected: FAIL.
- [ ] **Step 3: Implement**, then move the Accordion onto `animates` and `whenExitEnds`.
- [ ] **Step 4: Run the tests.** `rstest run src/behaviors/presence.test.ts src/primitives/accordion` passes. In DS, `rstest run src/lab/Accordion` passes.
- [ ] **Step 5: Commit** `refactor(behaviors): share exit presence, Accordion uses it`.

### Task 4: Portal part and the `tooltip` pattern check

**Files:**
- Create `packages/behaviors/src/react/Portal.tsx`.
- Test in `packages/behaviors/src/react/Portal.test.tsx`.
- Modify `packages/behaviors/src/react/index.ts`.
- Modify `packages/behaviors/src/testing/checkPattern.ts`: add `'tooltip'` to `Pattern`.
- Modify `packages/behaviors/src/testing/patternPopups.ts`: add the `tooltip` check.
- Test in `packages/behaviors/src/testing/checkPattern.test.ts`.

**Interfaces:**
- Produces:
  - `Portal: FC<{ children: ReactNode; container?: HTMLElement | null }>`. It renders into `container ?? document.body` with `createPortal`, and renders nothing when no `document` exists (SSR).
  - `checkPattern(root, 'tooltip')`. It checks:
    - the element with `role="tooltip"` has an id;
    - the trigger carries `aria-describedby` naming that id while it is open;
    - Escape closes it;
    - the tooltip holds no focusable element unless it is interactive.
  - If `patternPopups.ts` already models non-modal dialogs, `dialog` covers Popover. If not, add a `nonModal` flag that skips the `aria-modal` and focus-trap checks, and name it in the report.

- [ ] **Step 1: Write failing tests.**
  - `Portal renders into body`;
  - `Portal renders into container`;
  - `checkPattern tooltip: 0 problems on a correct fixture`;
  - `… reports missing aria-describedby`: break it on purpose.
- [ ] **Step 2: Run the tests.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run the tests.** Expected: PASS.
- [ ] **Step 5: Commit** `refactor(behaviors): add Portal and the tooltip pattern check`.

### Task 5: Popover primitive

**Files:**
- Create `packages/behaviors/src/primitives/popover/popoverPrimitive.ts`.
- Create `packages/behaviors/src/primitives/popover/Popover.tsx`.
- Test in `packages/behaviors/src/primitives/popover/Popover.test.tsx`.
- Modify `packages/behaviors/src/index.ts` and `packages/behaviors/src/react/primitives.ts`, which export `Popover<Part>`.

**Interfaces:**
- Consumes `pushLayer` (Task 1), `autoPosition` and `PositionOptions` (Task 2), `whenExitEnds` (Task 3) and `Portal` (Task 4).
- Produces:
  - **Options:**
    ```ts
    interface PopoverOptions {
      open?: boolean; defaultOpen?: boolean;
      onOpenChange?: (open: boolean, details: ChangeDetails<PopoverReason>) => void;
      positioning?: PositionOptions;   // default { gutter: 8, offset: { mainAxis: 12 } } is the DS lab component's, not the primitive's
      closeOnEscape?: boolean; closeOnOutsidePress?: boolean; // default true
    }
    type PopoverReason = 'trigger-press' | 'close-press' | 'escape' | 'outside-press' | 'focus-outside' | 'imperative';
    ```
  - **Parts** (`createParts`): `Root` (no element, as Ark's: `createParts` takes `root: null`), `Trigger` (button), `Positioner` (div), `Content` (div), `Close` (button). `usePopoverState` is `useRoot`.
  - **Content:**
    - `present` while open or leaving;
    - `role="dialog"`, `id`, `data-state="open|closed"`, `data-floating-content`;
    - `bind` pushes the layer, with `inside` set to the trigger and `parent` set to the nearest enclosing lab layer.
  - **Enclosing layer:** publish a `LayerParentContext` from `react/` that Content provides, so a nested Tooltip or Popover finds its parent.
  - **Trigger:** `aria-haspopup="dialog"`, `aria-expanded`, `aria-controls`, `data-state`.
  - **Focus:**
    - On open, focus moves into the content: measure on Ark DS Popover `Basic` whether it lands on the first tabbable element or on the content.
    - On Escape or outside press, focus returns to the trigger.
    - On Tab out of the content: Task 1 measured that Ark closes it and does not return focus to the trigger. The layer reports `'focus-outside'`.

- [ ] **Step 1: Measure Ark.** Open http://localhost:6007 → `Popover/Basic` with headless Playwright (helper scripts in the step-1 brief: `$SP/foc.cjs`, `$SP/run-parity.cjs`). Record:
  - focus target on open;
  - Tab and Shift+Tab out of the content;
  - focus after Escape and after an outside press;
  - whether a second click on the trigger closes it.
  Put these values in the tests below.
- [ ] **Step 2: Write failing tests.**
  - `trigger click toggles open`;
  - `controlled open + onOpenChange(open, details)`;
  - `details.cancel() keeps it closed`;
  - `Escape closes and focuses trigger`;
  - `outside press closes and focuses trigger`;
  - `focus moves into content on open` (the measured target);
  - Tab-out behaviour (measured);
  - `content stays mounted until exit animation ends`;
  - `unmount while open removes the layer`: after unmount, `topLayer()` is undefined;
  - `checkPattern(root, 'dialog')`, or the non-modal variant from Task 4, gives 0 problems.
- [ ] **Step 3: Run the tests.** Expected: FAIL.
- [ ] **Step 4: Implement.**
- [ ] **Step 5: Run the tests.** Expected: PASS.
- [ ] **Step 6: Commit** `refactor(behaviors): add the popover primitive`.

### Task 6: Tooltip primitive

**Files:**
- Create `packages/behaviors/src/primitives/tooltip/tooltipPrimitive.ts`.
- Create `packages/behaviors/src/primitives/tooltip/Tooltip.tsx`.
- Test in `packages/behaviors/src/primitives/tooltip/Tooltip.test.tsx`.
- Modify `packages/behaviors/src/index.ts` and `packages/behaviors/src/react/primitives.ts`.

**Interfaces:**
- Consumes Tasks 1–5, including `LayerParentContext` and `layerShared()`.
- Produces:
  - **Options:**
    ```ts
    interface TooltipOptions {
      open?: boolean; defaultOpen?: boolean;
      onOpenChange?: (open: boolean, details: ChangeDetails<TooltipReason>) => void;
      openDelay?: number; closeDelay?: number;           // defaults = Ark's measured defaults
      closeOnPointerDown?: boolean; closeOnEscape?: boolean; closeOnScroll?: boolean; // defaults = Ark's
      interactive?: boolean; disabled?: boolean;
      positioning?: PositionOptions;
    }
    type TooltipReason = 'pointer' | 'focus' | 'escape' | 'pointer-down' | 'trigger-press' | 'scroll' | 'imperative';
    ```
  - **Parts:** `Root`, `Trigger`, `Positioner`, `Content`.
  - **Content:** `role="tooltip"`, `id`, `data-state`, `data-floating-content`.
  - **Trigger:** `aria-describedby` set to the content id while open, and `data-state`.
  - **Warm delay and exclusivity:**
    - A tooltip opening closes the one in `layerShared().openTooltip`.
    - While `layerShared().openTooltip` holds another tooltip (open, or waiting out its `closeDelay`), the tooltip opens with no delay. Task 6 measured this as Ark's whole warm window; it has no time of its own, so the record has no `tooltipWarmUntil`.

- [ ] **Step 1: Measure Ark** on `Tooltip/Basic` and `Popover/WithTooltip`:
  - the default `openDelay` and `closeDelay`;
  - whether it opens on focus by Tab, and whether it opens on focus from a pointer;
  - Escape, pointer down on the trigger, and scroll;
  - `interactive` hover over the content;
  - moving from one trigger to another with the first still open (instant or delayed);
  - `disabled`.
  Record the numbers.
- [ ] **Step 2: Write failing tests.** Use fake timers (`rstest.useFakeTimers()`).
  - `opens after openDelay on hover`;
  - `closes after closeDelay on leave`;
  - `opens at once on keyboard focus`, or after the measured delay;
  - `does not open on pointer focus without hover`;
  - `Escape closes`;
  - `closeOnPointerDown`;
  - `closeOnScroll`;
  - `interactive: pointer over content keeps it open`;
  - `disabled never opens`;
  - `second trigger opens at once while warm`;
  - `only one tooltip open`;
  - `content holds no focus`;
  - `checkPattern(root, 'tooltip')` gives 0 problems;
  - `tooltip in popover: Escape closes tooltip, then popover`. Render the Popover primitive with a Tooltip trigger inside.
- [ ] **Step 3: Run the tests.** Expected: FAIL.
- [ ] **Step 4: Implement.**
- [ ] **Step 5: Run the tests.** Expected: PASS.
- [ ] **Step 6: Commit** `refactor(behaviors): add the tooltip primitive`.

### Task 7: Lab Popover and Tooltip, stories

**Files:**
- Create `packages/design-system/src/lab/Popover/`:
  - `Popover.tsx`, `PopoverTrigger.tsx`, `PopoverContent.tsx`, `index.ts`;
  - `Popover.test.tsx`, `Popover.stories.tsx`, `API.md`.
- Create `packages/design-system/src/lab/Tooltip/`:
  - `Tooltip.tsx`, `TooltipTrigger.tsx`, `TooltipContent.tsx`, `index.ts`;
  - `Tooltip.test.tsx`, `Tooltip.stories.tsx`, `API.md`.
- Create `packages/design-system/src/lab/primitives/Popover.stories.tsx` and `packages/design-system/src/lab/primitives/Tooltip.stories.tsx`.
- Modify `packages/design-system/src/lab/README.md` to list the two components.
- Modify `packages/design-system/src/lab/testing/lookParity.test.tsx` to add the overlay rows.

**Interfaces:**
- Consumes the `Popover<Part>` and `Tooltip<Part>` parts and `PositionOptions` from `@wallarm-org/behaviors/react` and `@wallarm-org/behaviors`.
- **Classes:** reuse the DS recipes as they are:
  - `components/Popover/classes.ts` (`popoverSurfaceClassNames`);
  - `components/Popover/constants.ts`;
  - the tooltip content `cva` from `components/Tooltip/TooltipContent.tsx`. If it is not exported, move it into `components/Tooltip/classes.ts` and export it, with no visual change.
- **Props:**
  - `PopoverContent` keeps `minHeight`, `maxHeight`, `minWidth` and `maxWidth` as `PopoverSizeDimension`;
  - `Tooltip` keeps every `TooltipProps` behaviour prop from `components/Tooltip/Tooltip.tsx` except `ids`, through the §5.6 triad;
  - defaults are copied from the DS: `TOOLTIP_POSITIONING_DEFAULT` and `POPOVER_POSITIONING_DEFAULT`.
- **Portal:** pass `useContext(PortalContainerContext)` from `src/lib/portal/PortalContainerContext.ts` as the `Portal` container.
- **Not ported:** `SuppressTooltipsContext`. Its only consumer, HoverCard, is not in this step. Note it in `API.md`.

- [ ] **Step 1: Write failing tests.**
  - Port every scenario of `components/Popover/Popover.test.tsx` and `components/Tooltip/Tooltip.test.tsx` to the lab API. Drop each Zag-internal one and list it.
  - Add a type-level Props test with `lab/testing/typeEquals.ts`.
  - Add look-parity rows: for each counterpart story's args, the class list and the `data-state`/`data-side`/`aria-*` attributes per `data-slot` element.
- [ ] **Step 2: Run the tests.** Expected: FAIL.
- [ ] **Step 3: Implement the components.**
- [ ] **Step 4: Write the stories.**
  - **Lab components:** title `Behaviors Lab/Components/Popover` and `…/Tooltip`. Lab sits in `[data-testid=lab]` and Ark in `[data-testid=ark]`, one story per DS story:
    - Popover `Basic`, `WithTooltip`, `MinMaxWidth`, `MinMaxHeight`;
    - Tooltip `Basic`, `WithDescription`, `WithKbd`.
    - No `WithNestedDialog`. The Tooltip overview says why (step 5 brings Dialog).
  - **Primitive stories:** title `Behaviors Lab/Primitives/Popover` and `…/Tooltip`, unstyled.
- [ ] **Step 5: Run the tests.** `rstest run src/lab src/patternBaseline.test.tsx` passes.
- [ ] **Step 6: Commit** `refactor(design-system): add lab Popover and Tooltip`.

### Task 8: Parity run and fixes

**Files:**
- Modify the scratchpad parity scripts only:
  - `$SP/parity.js`;
  - a new `$SP/overlay-parity.js`. `$SP` is the scratchpad path in `.superpowers/sdd/behaviors-lab-step1/parity-brief.md`.
- Fixes go in Task 5–7 files.

- [ ] **Step 1: Write `overlay-parity.js`.** For each `Behaviors Lab/Components/{Popover,Tooltip}` story, run the same script on both halves:
  - hover the trigger, then sample `[role=tooltip]` visibility every 50 ms for 1500 ms;
  - leave the trigger and sample again;
  - Tab onto the trigger;
  - click the trigger;
  - press Escape and check focus;
  - click outside and check focus;
  - Tab out of the content;
  - record `data-side`;
  - close and sample visibility to check that the exit animation plays (the frames between `data-state=closed` and unmount).
- [ ] **Step 2: Run it.** Every row must be ✓, or each ✗ must be named as story content or as a documented Ark bug in the story overview.
- [ ] **Step 3: Fix and re-run** until Step 2 holds. Pin each fix with a unit test in the owning task's test file.
- [ ] **Step 4: Run every gate** in Global Constraints. Each exits 0.
- [ ] **Step 5: Commit** the fixes, as `refactor(behaviors|design-system): match Ark … in lab Popover/Tooltip`.
