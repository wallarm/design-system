# Step 10 recon: Tour

Read-only recon. Paths: `DS/` = `packages/design-system/src/components/Tour/`, `ZAG/` =
`node_modules/.pnpm/@zag-js+tour@1.43.3/node_modules/@zag-js/tour/dist/`, `ARK/` =
`node_modules/.pnpm/@ark-ui+react@5.39.2_…/node_modules/@ark-ui/react/dist/components/tour/`,
`POP/` = `node_modules/.pnpm/@zag-js+popper@1.43.3/node_modules/@zag-js/popper/dist/`,
`KER/` = `packages/behaviors/src/`, `LAB/` = `packages/design-system/src/lab/`,
`UISDK/` = scratchpad `uisdk/packages/core/src/`.

**Headline facts**

- **0 consumer uses.** None of the 3174 consumer files under `~/Projects/wallarm` that import the DS
  (`node_modules`, `dist`, `worktrees` and the DS repo excluded) uses `useTour`, `<Tour`,
  `TourClose`, `beaconStepEffect`, `waitForStepEvent` or a `TourStep*` type. No other tour library
  (joyride, shepherd, driver.js) either. Any break costs a report-only migrator entry and nothing else.
- **UI SDK has no tour.** No tour, spotlight or coachmark in `UISDK/components` or `foundation`. The parts
  that port are the focus trap (`foundation/popups/popup.ts:1269-1340`), `tabbables`
  (`foundation/focus/tabbable.ts`), and maybe `inertOutside` (`foundation/popups/modal.ts:255-357`,
  which Tour does **not** use today).
- **The kernel has no focus trap.** Tour is the first lab twin that needs one, and the future
  Dialog, Drawer and SearchModal twins will need it too.
- **DS Tour has a hook + root pair (`useTour()` + `<Tour tour={tour}>`).** `API_CONVENTIONS.md` §12
  bans that pair. The Stepper precedent (`MIGRATION.md` stepper-api B4) removes the hook and puts
  state on the root.

---

## 1. DS public API today

### 1.1 Exports

`DS/index.ts:1-17`: `Tour`, `TourProps`, `TourClose`, `TourCloseProps`, `useTour`, `beaconStepEffect`,
`BeaconStepEffectOptions`, `waitForStepEvent`, and the types `TourStatusChangeDetails`, `TourStepAction`,
`TourStepChangeDetails`, `TourStepChangeDetailsExtended`, `TourStepDetails`, `TourStepEffectArgs`,
`WaitForStepEventOptions`. The root barrel `packages/design-system/src/index.ts:1127-1140` re-exports
all of them **except `TourClose` / `TourCloseProps`**, which are reachable only through the `./*`
subpath (`@wallarm-org/design-system/Tour`). This is an oracle gap: the analytics override is
missing from the root barrel. `UseTourOptions` (`DS/useTour.ts:11`) is not exported.
`TourMedia`, `TourTitle` and the other parts are internal.

### 1.2 `useTour(options)` (`DS/useTour.ts:11-108`)

| Option | Default | Notes |
| --- | --- | --- |
| `steps` | — | `TourStepDetails[]` = Ark `StepDetails` (`DS/types.ts:4`) |
| `stepId` | — | the initial step; it goes to zag as a `sync: true` bindable, so it is effectively controlled (`ZAG/tour.machine.mjs:44-55`) |
| `closeOnInteractOutside` | zag `true` (`ZAG/tour.machine.mjs:25`) | every DS story passes `false` |
| `onStepChange(details)` | — | Ark `StepChangeDetails` `{stepId, stepIndex, totalSteps, complete, progress}` |
| `onStatusChange(details)` | — | `{status, stepId, stepIndex}`; the statuses are `started / completed / skipped / dismissed / not-found` |
| `autoStart` | `false` | calls `tour.start()` once (a ref guard, `:92-97`) |
| `onNext` / `onPrev` | — | `{stepIndex, stepId}`, derived from comparing the index with the previous one (`:65-76`); the previous index resets when the tour closes (`:100-102`) |
| `onFinish` / `onSkip` / `onDismiss` | — | mapped from `status` (`:55-63`) |

Hardcoded: `spotlightOffset {x:8,y:8}` and `spotlightRadius 8` (`DS/const.ts:1-2`, `useTour.ts:80-81`).
Not exposed: `closeOnEscape` (zag default true), `keyboardNavigation` (true), `preventInteraction` (false),
`translations`, `onStepsChange`, `ids`, the `onPointerDownOutside` / `onFocusOutside` /
`onInteractOutside` callbacks, and `dir`.
The hook returns the whole zag API (`ZAG/tour.connect.mjs:61-129`): `open`, `step`, `stepIndex`,
`totalSteps`, `firstStep`, `lastStep`, `hasNextStep`, `hasPrevStep`, `start(id?)`, `next()`,
`prev()`, `setStep(id)`, `addStep`, `removeStep`, `updateStep`, `setSteps`, `isValidStep`,
`isCurrentStep`, `getProgressPercent()`, `getProgressText()` and the `get*Props` functions.

### 1.3 `<Tour>` (`DS/Tour.tsx:6-37`)

`TourProps = Omit<Ark RootProps,'children'> & TestableProps & {children?}`. This means `tour` (required), `lazyMount`
(default true), `unmountOnExit` (default true), `present`, `immediate`, `skipAnimationOnMount` and
`onExitComplete`. The only child it reads is a `<TourClose>`, which replaces the default close button
(`findCustomClose`, `:19-26`). Every other child is dropped.

### 1.4 The rendered tree (`DS/TourInner.tsx:27-52`), all inside DS `Portal` (Ark portal, body)

```
[TourOverlay]   when step && step.backdrop !== false     Ark Backdrop asChild → DS <Overlay>
TourSpotlight                                            Ark Spotlight
TourPositioner                                           Ark Positioner
  TourContent                                            Ark Content
    TourMedia            when meta.mediaSrc              <div><img|video></div>
    TourBody             <div>
      TourTitle          when step.title                 Ark Title asChild Heading lg/medium lineClamp 2, inside Ark OverflowTooltip
      TourDescription    when step.description           Ark Description asChild Text sm lineClamp 4, inside OverflowTooltip
    TourFooter           Ark Control
      ProgressText       when totalSteps > 1             "N of M"
      HStack of actions  unless step.effect              Ark ActionTrigger asChild DS Button
    TourClose | custom   Ark CloseTrigger asChild TooltipTrigger asChild Button ghost small (X), tooltip "Close"
```

Look per type (cva on `step.type === 'dialog' ? 'dialog' : 'tooltip'`):
- Content (`DS/TourContent.tsx:6-25`): dialog is `w-[400px] items-center bg-bg-surface-2 border rounded-12 shadow-xl`; tooltip is `min-w-[256px] max-w-[400px] items-start bg-component-tooltip-bg text-text-primary-alt rounded-16 shadow-md`. Both have `relative z-50 flex flex-col overflow-clip`.
- Positioner (`DS/TourPositioner.tsx:8-15`): dialog is `fixed inset-0 z-50 flex items-center justify-center`; tooltip is `z-50`.
- Spotlight (`DS/TourSpotlight.tsx:7-20`): `border-2 border-border-strong-brand outline-[5px] outline-states-brand-pressed outline-offset-[3px] z-50 animate-pulse pointer-events-none`. Shape `rect` → `rounded-md`, which zag's inline `borderRadius: 8px` overrides. `circle` → `rounded-full!`; the important flag beats the inline style. The shape comes from `step.meta.shape`.
- Body (`DS/TourBody.tsx:6-13`): dialog `w-full px-24`, tooltip `pl-16 pr-48`, both `py-12 gap-2`.
- Footer (`DS/TourFooter.tsx:13-33`): it justifies `between` when progress shows, else `end`. Progress text is `text-sm` secondary or secondary-alt.
- Actions (`DS/TourFooter.tsx:62-82`): the last button is `primary/brand` and the others are `ghost` (`neutral-alt` on a tooltip, `neutral` on a dialog). Size is `large` on a dialog and `small` on a tooltip. `key={label}`.
- Close: `absolute top-14 right-16`, `neutral-alt` on a tooltip and `neutral` on a dialog (`DS/TourClose.tsx:30-41`).
- Media (`DS/TourMedia.tsx:13-53`): `/\.(mp4|webm|ogg)$/i` → `<video autoPlay loop muted playsInline rounded-12>`, else `<img alt={meta.mediaAlt ?? ''}>`.
- Default actions (`DS/lib/getDefaultActions.ts:3-30`) are used when a step has none (`prepareActions.ts:10-22`):
  - one step: `Got it` (dismiss)
  - first step: `Skip` (**dismiss**), `Start` (next)
  - last step: `Back` (prev), `Finish` (dismiss)
  - otherwise: `Back`, `Next`
- Backdrop: DS `Overlay` (`components/Overlay/Overlay.tsx:10-20`) is `fixed inset-0 backdrop-blur-xs bg-component-dialog-overlay`, with `data-[state=open]:animate-in fade-in-0`, `data-[state=closed]:animate-out fade-out-0 duration-200` and `z-[calc(var(--drawer-overlay-z-index)+var(--layer-index,0)*var(--drawer-level-ratio))]`, which is 40 (`theme/components/drawer.css:2-4`).

### 1.5 Focus and keys the DS adds on top of zag

- `TourContent` (`DS/TourContent.tsx:43-56`): on each `stepId` change, when the step has no effect, it
  focuses the **last** `[data-part=action-trigger]` (the primary button) with `focus({focusVisible:true})`, an
  experimental option (`@ts-ignore`).
- `TourContent` (`:58-65`): `onKeyDownCapture` calls `preventDefault()` on **ArrowRight** while the step has an
  effect, which blocks zag's next step. ArrowLeft still goes back.
- `TourFooter` (`:46,58`) hides the actions while `step.effect` is set. The close button stays.

### 1.6 Test ids (cascade, `DS/TourInner.tsx:30`)

Root `data-testid` → `TestIdProvider`. The slots are `--overlay`, `--spotlight`, `--positioner`,
`--content`, `--body`, `--title`, `--description`, `--media`, `--footer` and `--close` (a `TourClose`
`data-testid` wins, `DS/TourClose.tsx:22`). The progress text and the actions have **no** test id. A
consumer can put `data-testid` on an action, because action attributes spread to the `<button>`.

### 1.7 Analytics (metrics contract)

- Action buttons: `TourStepAction = Ark StepAction & Omit<ButtonHTMLAttributes,'children'|'color'|'action'>`
  (`DS/types.ts:18-19`). Everything except `label` and `action` spreads onto the DS `Button` (`DS/TourFooter.tsx:66-79`).
  A consumer `onClick` is composed with zag's handler, which Ark mergeProps chains (`Tour.test.tsx:56-77`).
- Close: a `<TourClose data-analytics-id>` child replaces the default one (`DS/Tour.tsx:19-36`, `Tour.test.tsx:25-48`).
- Content, backdrop and spotlight take no consumer attributes. The `TourInner` parts are closed.

### 1.8 Stories (`DS/Tour.stories.tsx`, title `Overlay/Tour`, ids `overlay-tour--*`)

| Story | Line | What it exercises |
| --- | --- | --- |
| `Basic` | `:39-166` | 6 steps: dialog intro, tooltip, tooltip+media (`placement:'top'`, `./tour-cat.jpg`), tooltip `backdrop:false`, circle spotlight on an `Info` svg (`backdrop:false`, `meta.shape`), and a final dialog with explicit actions and a gif. `closeOnInteractOutside:false`; start button `data-testid='tour-start'` with an inline arrow `onClick={() => tour.start()}` |
| `Placement` | `:187-252` | 12 placements in a 3×3 grid, one step each |
| `BeaconTriggered` | `:258-289` | one step, `beaconStepEffect()`, `autoStart: true` |
| `WaitForInteraction` | `:295-360` | dialog → 2 `waitForStepEvent('click')` → dialog |
| `WaitForInput` | `:366-467` | input with a predicate and `delay:1500`, an email regex, and a checkbox `change` on a remapped target → dialog with media |

Rule breaks to fix in the lab copy: inline arrows in JSX (`onClick={() => tour.start()}`), and the
`BeaconTriggered` auto-start (the overlay-closed rule; the beacon *is* the closed state, so it is
acceptable but should be named).

### 1.9 Unit tests (`DS/Tour.test.tsx`)

| Test | Line |
| --- | --- |
| `data-analytics-id` / `data-analytics-props` on action buttons (Next, Skip, Prev after advancing) | `:71-102` |
| A custom `TourClose` gets the analytics id; the default is suppressed when a custom one is given (exactly 1) | `:95-123` |
| A consumer `onClick` fires once and the dismiss still unmounts | `:126-152` |
| A `closest()` capture resolves `TOUR_NEXT` | `:154-159` |
| Analytics attributes survive next → back | `:161-170` |
| `autoStart` renders the first step | `:173-190` |
| Positioner cva contains `z-50` for both types | `:192-198` |

### 1.10 E2E (`DS/Tour.e2e.ts`)

It locates by `data-scope/data-part` (it predates the rule): content `[data-scope=tour][data-part=content]`,
backdrop `[data-part=backdrop]`, beacon `.animate-pulse`, close `[data-part=close-trigger]`, actions
`[data-part=action-trigger]` filtered by text, and progress `[data-part=progress-text]` (`:12-35`).

| Group | Scenario | Line |
| --- | --- | --- |
| Visual | dialog step, progress "1 of 6", backdrop visible, screenshot | `:39-46` |
| Visual | tooltip step "2 of 6" | `:48-56` |
| Visual | tooltip + media "3 of 6" (img masked) | `:58-70` |
| Visual | tooltip without backdrop "4 of 6", backdrop hidden | `:72-82` |
| Visual | circle spotlight "5 of 6" | `:84-95` |
| Visual | finish dialog + media "6 of 6" | `:97-112` |
| Interaction | Back returns to "Common use case" | `:116-124` |
| Interaction | Skip dismisses | `:126-132` |
| Interaction | Finish dismisses | `:134-145` |
| Interaction | close button dismisses | `:147-153` |
| Interaction | beacon: pulse visible and content hidden → click target → content → close | `:155-169` |
| Interaction | wait-for-click chain → "Great!" → Finish | `:171-186` |
| Interaction | wait-for-input: "J" plus 2 s stays; "John" advances within 5 s | `:188-203` |
| A11y | ArrowRight next | `:207-215` |
| A11y | ArrowLeft prev | `:217-226` |
| A11y | Escape dismisses on the dialog step | `:228-234` |
| A11y | 5× Tab keeps `:focus` inside the content | `:236-248` |
| A11y | ArrowRight is blocked during an effect step | `:250-260` |

There are 6 baselines in `DS/Tour.e2e.ts-snapshots/`. The tooltip-step baseline shows the content below the
target (gap = 8 spotlight + 10 gutter), centered, with the Next button focus-ringed and the rest of the page blurred.

---

## 2. What Ark/Zag do at runtime today

### 2.1 Step model (`ZAG/utils/step.mjs`, `tour.types.d.ts`)

- `StepDetails`: `id`, `type?: 'tooltip'|'dialog'|'wait'|'floating'`, `target?: () => HTMLElement|null`,
  `title: any`, `description: any`, `placement?: Placement|'center'`,
  `offset?: {mainAxis, crossAxis}`, `meta?`, `backdrop?`, `arrow?`, `actions?: StepAction[]`,
  `effect?: (args) => cleanup|void`.
- `normalizeStep` (`step.mjs:27-38`) applies defaults at read time:
  - `floating` → `{backdrop:false, arrow:false, placement:'bottom-end'}`
  - no target or `dialog` → `{type:'dialog', placement:'center', backdrop:true}`
  - target and no type, or `tooltip` → `{type:'tooltip', arrow:true, backdrop:true}`
- `validateSteps` (`machine:310-321`) **throws** on a duplicate id, or on a step with neither `target` nor `type`. It runs on
  `tourInactive` entry and on `STEPS.SET`.
- Progress (`connect:107-117`, `step.mjs:10-22`) leaves out `wait` steps: `"${idx+1} of ${effectiveTotal}"`.
  `totalSteps` (`connect:63`) **includes** them. The DS uses `totalSteps` to decide whether to show progress and which
  default actions to render, so a tour of one real step and one wait step shows "1 of 1" and the
  first/last button sets (oracle bug **O7**).

### 2.2 States (`ZAG/tour.machine.mjs:126-213`)

| State | Tag (`open`) | Entry/effects |
| --- | --- | --- |
| `tourInactive` | closed | `validateSteps`; `START` → `clearStep`, `setInitialStep`, `invokeOnStart` (status `started`) |
| `running.resolving` | closed | a `MutationObserver` on the root (childList/subtree/characterData) calls `target()`; after **3000 ms** `TARGET.NOT_FOUND` → inactive, status `not-found`, `clearStep` (`:330-358`) |
| `running.scrolling` | **open** | entry `scrollIntoView({behavior:'instant', block:'nearest', inline:'nearest'})`; after **100 ms** `SCROLL.END` → active; focus trap, placement, dismissable branch, interact-outside, Escape |
| `running.waiting` | closed | a `wait` step: nothing visible |
| `running.active` | **open** | the same five effects; every step change re-enters this state (`reenter:true`), so the trap is torn down and rebuilt |

`STEP.ROUTE` (`:98-121`): a resolved target → scrolling; a target fn that returns null → resolving; `wait` →
waiting; otherwise (dialog) → active. `open` is false during resolving: the content gets `hidden` and the
previous step disappears while the next target is awaited.

### 2.3 Transitions and effects (`machine:403-495`)

- `next` / `prev` use `@zag-js/utils` `nextIndex` / `prevIndex` with **`loop: true`** (`utils/dist/array.mjs:27-33`).
  The Next and Prev triggers are disabled at the ends and the arrow keys are guarded by `hasNext/PrevStep`
  (`connect:211-221`). The programmatic `api.next()` and an effect's `next()` on the last step are not
  guarded, so they **wrap to step 0** (oracle bug **O1**).
- `performStepTransition` (`:403-424`): when the target index is the current step, it does nothing. Otherwise it runs
  the previous effect's cleanup and the target cleanup. If the new step has an `effect`, it calls
  `effect(args)` **and leaves `stepId` alone**: the previous step stays on screen (or the tour stays
  `tourInactive` on start) until the effect calls `show()`. A throwing effect is logged with `console.error` and the
  transition stops (`:481-490`). A `wait` step gets `show()` called for it.
- Effect args (`createEffectUtilities`, `:425-470`) are `show`, `next`, `goto(id)` (warns when the id is unknown),
  `dismiss` (`DISMISS src:'step-effect'`), `update(partial)` (merges into the step in context) and `target`.
- Target marking (`syncTargetAttrsFromContext`, `:384-402`): `data-tour-highlighted=""` on the target, and
  `inert` when `preventInteraction` is set (the DS cannot set it). The cleanup runs on step change and dismiss.
- `DISMISS` (`:142-152`): on the **last step**, status `dismissed` **and then** `completed` (two calls).
  Elsewhere it is `dismissed`. Every path counts: Finish, close, Escape, outside press and an effect's `dismiss`. So
  **Escape on the last step reports `completed`**, and the DS fires `onDismiss` and `onFinish` together (oracle bug **O2**).
  `SKIP` → `skipped`. **The DS default "Skip" button uses `action:'dismiss'`**, so `onSkip` never fires
  for it (oracle bug **O3**).
- `stepId` stays set after the tour closes (the exit render keeps the step). `START` runs `clearStep`, which fires
  `onStepChange({stepId:null, stepIndex:-1})` before it fires the first step (`:56-58,251-259`).
- A controlled `stepId` change from outside → `watch` → `STEP.CHANGED` microtask → it cleans up the effect and re-enters the state (`:84-95`).

### 2.4 Positioning (`machine:375-405`, `POP/get-placement.mjs`)

- Tooltip steps only: `getPlacement(resolvedTarget, positioner, {placement: step.placement ?? 'bottom',
  strategy:'absolute', gutter:10, offset:step.offset, applyStyles:false, defer:true})`. The anchor rect is
  `getBoundingClientRect()` grown by `spotlightOffset` on each side (`utils/rect.mjs:44-53`). Popper
  defaults: flip, slide (shift + limitShift), overflowPadding 8, arrowPadding 4, and `autoUpdate` with the default
  listeners (`POP/get-placement.mjs:8-21`). `onComplete` stores `currentPlacement`, `targetRect = rects.reference`
  (offsetParent-relative, which means document coordinates for a body portal) and `floatingOffset {x,y}`.
- Positioner style (`connect:180-197`): popper `floating` styles (absolute, `isolation:isolate`, `min-width:max-content`,
  `top/left 0`, `transform: translate3d(var(--x),var(--y),0)`; until it is placed, `translate3d(0,-100vh,0)` and
  `pointer-events:none`). `--z-index: calc(var(--tour-layer) + var(--tour-z-index))`, but `--tour-z-index` is
  never defined and `applyStyles:false` skips the popper z-index sync (`POP/get-placement.mjs:248,267-271`). The DS class `z-50`
  and the `TourPositioner` comment say this was fixed, and the baseline shows the content above the backdrop.
  **Measure the computed z-index in the probe.**
- Dialog steps: `syncZIndex` copies the content's computed z-index (50) to the positioner (`tour.dom.mjs:12-29`). The DS class already does the same.
- There is **no arrow**: zag exposes `Arrow` / `ArrowTip` (`connect:198-215`) and `step.arrow` defaults to true, but the DS
  never renders them, so `arrow` is a dead step field.
- `floating` steps get no position styles and are not covered by the DS look (their content sits unpositioned in the portal).
  This is a dead type (oracle bug **O6**).
- `data-placement` / `data-side` go on the positioner, the content, the title and the description. A title has `data-placement="center"` when the step has no target.

### 2.5 Spotlight and backdrop

- Backdrop (`connect:150-163`): `hidden` when `!open`; `data-state`, `data-type`; style `--tour-layer:0`;
  `clip-path: path("…")` on tooltip steps only; `position: fixed` on a dialog step and **`absolute` on a tooltip step**; `inset:0`;
  `will-change: clip-path`. Ark also adds `hidden` when `!step.backdrop` (`ARK/tour-backdrop.js:24`).
  The inline `position:absolute` beats the Overlay `fixed` class, so on a page scrolled past the first viewport the dim
  layer covers only the initial containing block (oracle bug candidate **O5**; verify in the probe).
- Clip path (`ZAG/utils/clip-path.mjs`): the outer rectangle `0,0 → boundary` plus an inner rounded rect at
  `targetRect` with `spotlightRadius`, drawn in the opposite direction (nonzero hole). The boundary is
  `{visualViewport.width ?? innerWidth, documentElement.scrollHeight}`, updated only on visualViewport/window
  `resize` (`machine:360-371`). The clip path also clips hit-testing, so **presses in the hole reach the target**.
  That is how targets stay interactive.
- Spotlight (`connect:164-181`): `hidden` when `!open || !step.target?.()`; absolute `left/top/width/height` from
  `--spotlight-x/y/width/height` = `targetRect`; `border-radius: 8px`; `pointer-events:none`. It follows the target
  only through positioning updates (`autoUpdate`), not on its own.
- Presence: Ark `TourRoot` presence on `tour.open` (lazyMount/unmountOnExit true). The backdrop and the spotlight each have their own
  presence (`ARK/tour-backdrop.js`, `tour-spotlight.js`). Because zag puts `hidden` on the content and the backdrop as soon as
  they close, the backdrop's 200 ms fade-out probably never shows: zag presence unmounts on `display:none`. The spotlight
  has no `data-state`, and its only animation is the infinite `pulse`. **Probe the exit timings.**

### 2.6 Content ARIA and keys (`connect:217-251`)

- `role="alertdialog"`, `aria-modal="true"` (the page is not made inert), `aria-live="polite"`, `aria-atomic="true"`,
  `tabindex=-1`, `hidden` when closed, `data-state/type/placement/side/step`. `aria-labelledby` and `aria-describedby`
  always point at the title and description ids, which **dangle** when the step has no title or description.
- `onKeyDown` (bubbling, so only when focus is inside the content): ArrowRight → `STEP.NEXT` when `hasNextStep`, ArrowLeft → `STEP.PREV`
  when `hasPrevStep`; RTL swaps them; it skips when `defaultPrevented` or `!keyboardNavigation`. When focus is on the target, the arrows do nothing.
- Escape (`machine:372-383`): a document capture listener, active in scrolling and active, calls `preventDefault` +
  `stopPropagation` → `DISMISS src:'esc'`. No nested layer (the close tooltip, the OverflowTooltip) ever sees it.
- Close trigger: `type=button`, `aria-label="close tour"`, `data-type=<step type>` → DISMISS.
- Action triggers (`connect:280-325`): next → `aria-label="next step"`, disabled with `data-disabled` when there is no next step;
  prev → `"previous step"`; dismiss → `"close tour"`, `data-type=close`; skip → `"skip tour"`; a function →
  `data-type=custom`, called with `{next, prev, dismiss, skip, goto}`. The **`aria-label` overrides the visible text**
  ("Start" is announced as "next step", "Got it" as "close tour"), which fails WCAG 2.5.3 Label in Name (oracle bug **O4**).
  `...attrs` comes before `actionProps`, so a consumer `attrs.onClick` is replaced. The DS puts its attributes on the child, where they are merged.

### 2.7 Focus trap (`machine:383-394`, `@zag-js/focus-trap`)

- `trapFocus([content, resolvedTarget], {escapeDeactivates:false, allowOutsideClick:true, preventScroll:true,
  returnFocusOnDeactivate:false})`, activated one rAF after it is created (`focus-trap/dist/index.mjs:5-28`).
- Initial focus: if `activeElement` is already in a container it stays (`focus-trap.mjs:226-240`). So the DS's
  last-action focus (§1.5) holds, and otherwise the first tabbable element of the content gets focus.
- Tab cycles over the tabbables of the content **and the target**, in container order. A `focusin` outside is pulled back to the most
  recently focused node. An outside click is let through (`allowOutsideClick`).
- When it deactivates, **focus is not returned**. The content unmounts and focus falls to `<body>` (oracle bug **O8**: the Start button
  does not get focus back).
- The trap is rebuilt per step (scrolling → active re-entry). `waitForStepEvent` works around this
  (`DS/lib/waitForStepEvent.ts:4-27`): a 150 ms `FOCUS_TRAP_SETTLE_DELAY` before it focuses the target, plus a capture
  `focusin` guard that `stopImmediatePropagation`s focus moving into the target.

### 2.8 Outside interaction (`machine:385-410`)

`trackInteractOutside(content, {defer:true})`, with the target excluded through `contains()`. A pointerdown **inside the
spotlight rect** (target + 8 px) is `preventDefault`ed and does not dismiss. With `closeOnInteractOutside:false`,
both the pointer and focus outside are prevented. Otherwise `DISMISS src:'interact-outside'`. `trackDismissableBranch` makes
the content a branch of any parent dismissable layer.

### 2.9 Helpers

- `beaconStepEffect({shape})` (`DS/lib/beaconStepEffect.ts`) appends a `div` to `body` with the spotlight classes plus
  `absolute`, and runs an **endless rAF loop** that syncs its inline `top/left/width/height/borderRadius` with the target:
  - rect: target + 8 px, the target's computed radius
  - circle: a 16×16 dot 4 px below the target, centered
  A click on the target removes the beacon, marks the target in a module `WeakSet`, and calls `show()`. A revisit calls `show()`
  at once. If there is no target it does nothing, and the step never shows.
- `waitForStepEvent(event, args, {predicate, delay})` (`DS/lib/waitForStepEvent.ts:41-81`): `show()`; the focus guard;
  one rAF later Ark `waitForEvent` (or the DS debounced `waitForDebouncedEvent`, `lib/waitForDebouncedEvent.ts`); on a match it tears down and calls `next()`;
  target focus after 150 ms. A failing predicate resets the debounce.

### 2.10 Timing summary

| What | Value |
| --- | --- |
| Target resolve timeout | 3000 ms → status `not-found`, tour closed |
| Scroll settle (scrolling → active) | 100 ms |
| Trap activation | +1 rAF after state entry |
| Interact-outside / dismissable-branch listeners | deferred (`defer:true`) |
| DS primary focus | on commit (the effect) |
| `waitForStepEvent` listener / target focus | +1 rAF / +150 ms |
| Backdrop enter | 200 ms fade-in (Overlay) on mount; it stays mounted across steps that have a backdrop |

---

## 3. UI SDK equivalent

There is none. The portable parts:

| UI SDK | Use for Tour | Port? |
| --- | --- | --- |
| `foundation/popups/popup.ts:1269-1340` `keydown` "trap" mode (Tab wraps; positive tabindex; radio groups) | the Tab wrap of the focus trap | **yes**, as kernel `trapFocus` (§4 K1) with the port header |
| `foundation/focus/tabbable.ts` (`tabbables`, `isTabbable`, `positiveTabStops`, `radioGroup`) | the trap's tab order across **two** containers | partial. `KER/primitives/popover/popoverPrimitive.ts:32-47` already has a zag-compatible `tabbables` (marked ponytail: no radio rule); reuse it |
| `foundation/focus/focus-recovery.ts` | refocus when the focused node is removed (an effect step re-render) | optional |
| `foundation/popups/modal.ts:255-357` `inertOutside` | not used: zag Tour leaves the page interactive (`allowOutsideClick`) | no (it would change behavior) |
| `foundation/popups/dismissal.ts` | the kernel `layers.ts` already does this | no |

Nothing for the spotlight, the clip path, step sequencing, target resolution or the beacon: those are new
lab code (zag-equivalent behavior; written fresh, not copied).

---

## 4. Kernel fit

### Exists

- `layers.ts` (`pushLayer`): Escape, outside press and focus-outside dismissal, `inside()` nodes, `--layer-index`.
- `position.ts` (`autoPosition`): the same floating-ui middleware as zag popper (offset/gutter, flip, shift +
  limitShift, size, an arrow on a detached element), `VirtualReference` (for the anchor grown by the spotlight
  offset), `data-side/align/placement`, `--x/--y/--z-index` (`KER/behaviors/position.ts:66-129`).
- `presence.ts` (`whenExitEnds`, `animates`), `overlay.ts` (`whileOpen`, `contentUpdate`, `stopExit`).
- `announce.ts` (it is not needed: the content is `aria-live` itself).
- `kernel/createChange.ts` (`ChangeDetails` with `cancel()`), `definePrimitive`, the React `Portal`, `createParts`, `Slot`,
  `TestIdProvider`.
- Popover helpers that can be reused: `tabbables`, `initialFocus`, `isFocusable` (`popoverPrimitive.ts:32-55`).
- The lab already has the DS look dependencies Ark-free: `Button`, `Heading`, `Text`, `HStack`, `Overlay` (the DS ones have no Ark),
  the lab `Tooltip` and the lab `OverflowTooltip`. The DS `lib/portal/Portal.tsx` uses Ark's portal, so use the kernel `Portal`.

### Missing (proposed)

| # | Name / API | Why | Size |
| --- | --- | --- | --- |
| K1 | `KER/behaviors/focusTrap.ts`: `trapFocus(containers: () => readonly (HTMLElement \| null)[], options?: { initialFocus?: () => HTMLElement \| null; restoreFocus?: boolean }): () => void`. Tab/Shift+Tab wrap over the containers' tabbables in container order; a capture `focusin` outside the containers refocuses the last focused node; outside pointer presses are allowed; keeps the current focus when it is already inside. Port the Tab wrap from UI SDK `popup.ts:1269-1340` (header plus a `THIRD_PARTY_NOTICES.md` entry). | zag `trapFocus([content, target])`; reused later by Dialog, Drawer and SearchModal | ~80 lines + tests |
| K2 | `PositionOptions.onUpdate?: (info: { placement: Placement; reference: { x; y; width; height } }) => void` in `autoPosition` (additive), called after each compute with floating-ui's `rects.reference` | spotlight + clip path = zag `targetRect`, which only updates through positioning, as in zag | ~5 lines |
| K3 | `LayerOptions.insideRect?: () => DOMRectLike \| null` (additive). A press inside it counts as inside | zag `isEventInRect(targetRect)`: presses in the 8 px spotlight ring do not dismiss | ~5 lines |
| K4 | `KER/primitives/tour/tourPrimitive.ts` via `definePrimitive`: state `{open, mounted, step: string\|null, phase: 'idle'\|'pending'\|'resolving'\|'scrolling'\|'active'\|'waiting'}`; options `steps`, `open/defaultOpen/onOpenChange`, `step/defaultStep/onStepChange`, `closeOnInteractOutside`, `closeOnEscape`, `keyboardNavigation`; api `next/previous/goto/dismiss/skip`, `progress()`; slots `backdrop`, `spotlight`, `positioner`, `content`, `title`, `description`, `closeTrigger`, `actionTrigger`, `progressText`. Target resolution (MutationObserver + 3 s), `scrollIntoView` + 100 ms, `data-tour-highlighted`, the clip path, effect lifecycle | the machine | ~350 lines |
| K5 | `spotlightPath(rect, size, radius): string` inside the tour primitive (not its own behavior) | zag clip path, ~10 lines; rewrite it, do not copy it | tiny |
| — | `waitForEvent(target, event, {predicate})` in `LAB/Tour/lib/` (replaces Ark `waitForEvent`) | the `waitForStepEvent` helper | ~15 lines |

Not needed: `safeArea`, `visualViewport` (zag reads `visualViewport.width` directly; one line), `drag`, `announce`.

**Rule exception to log:** inline geometry. The lab README allows inline `style` only for virtual-list
geometry (R93). Tour needs `clip-path` on the backdrop, `--spotlight-*` vars (or `left/top/width/height`)
on the spotlight, and `--x/--y` on the positioner (`autoPosition` already sets inline style). The beacon helper
writes inline geometry on its own div. This needs a new ruling ("tour geometry").

---

## 5. Forward-looking public API (per API_CONVENTIONS.md)

### Sketch

```tsx
const steps: TourStep[] = [
  { id: 'intro', type: 'dialog', title: 'Welcome', description: '…' },
  { id: 'add', target: () => addRef.current, title: '…', description: '…', placement: 'top',
    media: { src: './cat.jpg', alt: '' }, spotlight: 'circle', backdrop: false,
    actions: [{ label: 'Back', action: 'previous' }, { label: 'Next', action: 'next', 'data-analytics-id': 'TOUR_NEXT' }],
    effect: args => waitForStepEvent('click', args) },
];

const [open, setOpen] = useState(false);
const handleStart = () => setOpen(true);

<Button onClick={handleStart}>Start tour</Button>
<Tour steps={steps} open={open} onOpenChange={setOpen} closeOnInteractOutside={false} data-testid='onboarding'>
  <TourClose data-analytics-id='TOUR_CLOSE' />   {/* optional override, as today */}
</Tour>
```

### Root `Tour` props

| Prop | Type | Default | Note |
| --- | --- | --- | --- |
| `steps` | `TourStep[]` | required | |
| `open` / `defaultOpen` / `onOpenChange` | `boolean` / `boolean` / `(open, details: TourOpenChangeDetails) => void` | uncontrolled, `false` | §1/§7 triad. Opening (re)starts at `step ?? defaultStep ?? steps[0]`, as zag `START` does |
| `step` / `defaultStep` / `onStepChange` | `string \| null` / `string` / `(step, details: TourStepChangeDetails) => void` | uncontrolled | §1 domain key, like Stepper's `step`. Not fired on mount, and not fired for the `null` reset on start (zag fires it: oracle noise) |
| `closeOnInteractOutside` | `boolean` | `true` | name kept (the lab DropdownMenu keeps it) |
| `data-testid` | | | cascade |
| `children` | `<TourClose>` only | | as today |

Details (§2/§4, keyed):
- `TourOpenChangeDetails = ChangeDetails<TourOpenChangeReason> & { status: TourStatus; step: string | null }`.
  - `TourStatus = 'started' | 'completed' | 'skipped' | 'dismissed' | 'not-found'`.
  - `TourOpenChangeReason = 'imperative' | 'close-press' | 'action-press' | 'escape' | 'outside-press' | 'focus-outside' | 'target-missing'`.
  - `'action-press'` and `'target-missing'` are **new kernel reasons**, a kernel-wide decision under §4.
    The alternative is `'close-press'` for a dismiss action and `'imperative'` for not-found.
- `TourStepChangeDetails = ChangeDetails<TourStepChangeReason> & { index: number; total: number }`.
  `TourStepChangeReason = 'next-press' | 'previous-press' | 'keyboard' | 'imperative'`. Effect calls are
  `imperative`; arrows are `keyboard`, a reason the kernel already uses in select and listbox.
- Cancel: `cancel()` vetoes, for example an Escape close or a step change. Effect-driven transitions are cancelable too.

### `TourStep` (renamed from `TourStepDetails`: "Details" means a callback payload under §4)

`id`; `type?: 'dialog' | 'tooltip' | 'wait'` (inferred: a target → tooltip, none → dialog);
`target?: () => HTMLElement | null`; `title?: ReactNode`; `description?: ReactNode`;
`placement?: Placement` (kernel type; no `'center'`); `offset?: { mainAxis?; crossAxis? }`;
`backdrop?: boolean` (default true for dialog and tooltip); `spotlight?: 'rect' | 'circle'` (was `meta.shape`);
`media?: { src: string; alt?: string }` (was `meta.mediaSrc/mediaAlt`); `actions?: TourStepAction[]`;
`effect?: (args: TourStepEffectArgs) => void | (() => void)`; `meta?: Record<string, unknown>` (consumer data only).
Dropped: `arrow` (dead: never rendered), the `floating` type (dead: unstyled, O6), `type`/`target`-less validation
moves to a dev error.

`TourStepAction = { label: string; action: 'next' | 'previous' | 'dismiss' | 'skip' | ((tour: TourActions) => void) } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'color'>`.
`'prev'` becomes `'previous'` because the lab spells it that way (`StepperPrevious`, the kernel `previous-press`). The zag
`attrs` field is dropped (top-level attrs already spread). `TourActions = { next; previous; dismiss; skip; goto(id) }`.

`TourStepEffectArgs = { show; next; goto(id); dismiss; target? }`. `update` is dropped: it mutates zag's private
copy of the steps, the DS never uses it, and it is additive later.

Helpers kept: `beaconStepEffect`, `BeaconStepEffectOptions`, `waitForStepEvent`, `WaitForStepEventOptions`.

Parts kept public: `Tour`, `TourClose` (+ `TourCloseProps`, `TourProps`). **Add `TourClose` to the root
barrel** (fixes the §1.1 gap). The internal parts (media, body, footer) stay closed, because the content is per-step
data (the §8 "data APIs for collections" exception: steps are a collection).

Test ids: the same slots as the DS, plus `--progress`, which is additive and needed for the lab e2e because data-part is gone.
Actions keep consumer test ids only. `data-state`, `data-type`, `data-step`, `data-placement` and `data-side` stay on the
content; `data-tour-highlighted` stays on the target. `data-scope` / `data-part` / zag ids go.

### Breaks vs DS (one ledger section `tour-api`; all 0 consumer uses, report-only)

| # | Before → after | Migration recipe |
| --- | --- | --- |
| T1 | `const tour = useTour({steps, autoStart, stepId, closeOnInteractOutside, …}); <Tour tour={tour}/>` → `<Tour steps defaultOpen={autoStart} defaultStep={stepId} closeOnInteractOutside …/>`; `tour.start()` → `setOpen(true)`; `tour.next()/prev()/setStep(id)` → controlled `step`; `tour.open` → your `open` state | report (rewrite by hand) |
| T2 | `onNext/onPrev({stepIndex, stepId})` → `onStepChange(step, d)` with `d.reason === 'next-press' \| 'previous-press'` (or `d.index` compare) | report |
| T3 | `onFinish/onSkip/onDismiss` and `onStatusChange({status})` → `onOpenChange(open, d)` with `d.status` | report |
| T4 | `onStepChange({stepId, stepIndex, totalSteps, complete, progress})` → `onStepChange(step, {index, total, reason, event, cancel})` | report |
| T5 | type renames: `TourStepDetails` → `TourStep`; `TourStepChangeDetailsExtended`, `TourStatusChangeDetails` removed; `TourStepChangeDetails` changes shape | rename imports (codemod-able), report shapes |
| T6 | `meta.mediaSrc/mediaAlt` → `media: {src, alt}`; `meta.shape` → `spotlight` | codemod-able on object literals; report the rest |
| T7 | action `'prev'` → `'previous'`; `attrs` removed; custom fn arg `prev` → `previous` | codemod string literal; report |
| T8 | `TourProps` Ark render-strategy props (`lazyMount`, `unmountOnExit`, `present`, `immediate`, `skipAnimationOnMount`, `onExitComplete`) and the `tour` prop removed | report |
| T9 | step `arrow`, `type:'floating'`, `placement:'center'`, effect `update` removed | report |
| T10 | Ark markup gone: `[data-scope=tour][data-part=…]`, `tour-content-…` ids, `aria-label` on actions | report; the DS e2e moves to test ids (At the swap) |
| T11 | behavior fixes O1–O4, O7, O8 (if accepted, §7) | report text only |

"At the swap": rewrite `DS/Tour.e2e.ts` locators to test ids (`--content`, `--overlay`, `--close`, `--progress`;
role+name for actions); update `Tour.figma.ts` (`useTour` → props) and the story docs description, which mentions `useTour({ steps })`.

---

## 6. Parity checks for the :6007 probe

DS: `overlay-tour--{basic,placement,beacon-triggered,wait-for-interaction,wait-for-input}`; lab:
`behaviors-lab-components-tour--…`. Run the stories **separately**, never two tours on one page: two zag/lab traps
fight. The lab story file can render the DS half too, but behind its own start button, never both open.

| # | Check | Story |
| --- | --- | --- |
| 1 | Closed: nothing portaled; no `data-tour-highlighted` | Basic |
| 2 | Start → dialog step: content attrs (`role=alertdialog`, `aria-modal`, `aria-live=polite`, `aria-atomic`, `tabindex=-1`, `data-state/type/step`), sorted classes, 400 px width, positioner `fixed inset-0` z 50, backdrop `fixed`, no clip path, focus = Start button with `:focus-visible` | Basic |
| 3 | Backdrop enter animation (200 ms fade-in) and computed z-index (40 + layer); does it stay mounted across steps? | Basic |
| 4 | Tooltip step: positioner computed `z-index` (**the zag var bug**), `transform`, `data-placement/side`, gap to target (8+10), centered; spotlight rect = target ± 8, radius 8, `animate-pulse`; backdrop `position:absolute`, clip-path string equal | Basic step 2 |
| 5 | Media step: `placement:'top'` and the flip; img alt; layout heights | Basic step 3 |
| 6 | `backdrop:false`: no overlay, spotlight present | Basic step 4 |
| 7 | Circle: `rounded-full` beats the inline radius; svg target | Basic step 5 |
| 8 | Progress text "N of 6" at each step; hidden for a 1-step tour | Basic, BeaconTriggered |
| 9 | Default vs explicit actions: labels, variants, sizes; accessible names (O4: the DS says "next step") | Basic |
| 10 | Keys: ArrowRight/Left inside the content; at the ends (no wrap); with focus on the target (nothing); Escape on step 1 and on the last step (status sequence: O2) | Basic |
| 11 | Tab ×N: cycles content + target; Shift+Tab; focus after close (body, O8) | Basic, WaitForInteraction |
| 12 | Outside press with `closeOnInteractOutside:false` (stays); a variant with true: press on the backdrop closes; a press in the 8 px spotlight ring does not; a press on the target goes through (clip-path hit-test) | Basic + a lab-only story variant |
| 13 | 12 placements: computed position/flip per button at 1280×720 and at a narrow 600 px viewport | Placement |
| 14 | Beacon: pulse div geometry and rAF sync on scroll/resize; content hidden; click target → content; close; reopen → no beacon (WeakSet) | BeaconTriggered |
| 15 | Effect step: actions hidden, close present, ArrowRight blocked, ArrowLeft works; the previous step stays visible until `show()` | WaitForInteraction |
| 16 | Click chain advances; Finish closes | WaitForInteraction |
| 17 | Input predicate + 1500 ms debounce (paused clock); target focused at +150 ms and not stolen by the trap; checkbox `change` on a remapped target | WaitForInput |
| 18 | Target scrolled out of view: `scrollIntoView` nearest; 100 ms before `active` | lab-only tall story |
| 19 | Missing target: hidden while resolving; appears via mutation; 3 s → closed, `not-found` | lab-only story (or unit test only) |
| 20 | Scrolled page with a backdrop: area covered (O5) | lab-only tall story |
| 21 | Close: exit timing of content, backdrop and spotlight (zag `hidden` ⇒ instant?) | Basic |
| 22 | Analytics: action attrs and `TourClose` attrs on the `<button>`; `closest()` capture | unit + an Analytics story |
| 23 | Test ids: DS slots equal; lab adds `--progress` | Basic |
| 24 | Look: element screenshots of the content per step type at reduced motion, 0 px diff (mask media) | all |
| 25 | Console errors/warnings; `data-tour-highlighted` removed after close | all |

---

## 7. Risks and decisions (recommendations)

Oracle bugs (each a named deviation if fixed):

| id | Bug | Recommend |
| --- | --- | --- |
| O1 | `next()` from an effect or the API on the last step wraps to step 0 (`loop:true`) | **fix**: `next()` on the last step completes (closes with status `completed`); `previous()` on the first does nothing |
| O2 | any close on the last step (Escape, X, outside) reports `dismissed` **and** `completed` | **fix**: one status per close; `completed` only for a dismiss/next *action* on the last step |
| O3 | default "Skip" button is `dismiss`, so `skipped` never fires | **fix**: default Skip uses `skip` (same look) |
| O4 | action `aria-label` ("next step", "close tour") overrides the visible label (WCAG 2.5.3) | **fix**: no `aria-label` on labeled actions; keep `aria-label="close tour"` on the icon-only X |
| O5 | tooltip-step backdrop `position:absolute` covers only the first viewport on a scrolled page | verify in the probe; if it reproduces, fix with `fixed` + a viewport-relative clip path |
| O6 | `type:'floating'` and `arrow` render nothing usable | drop (dead API) |
| O7 | progress text and default actions disagree when `wait` steps exist (`totalSteps` vs effective) | **fix**: both use the effective count |
| O8 | focus lost to `<body>` on close (`returnFocusOnDeactivate:false`) | **fix**: restore focus to the element focused at start (APG dialog) |
| O9 | `aria-labelledby` / `aria-describedby` dangle without a title or description | fix (lab-wide rule already) |
| O10 | `TourClose` missing from the root barrel | fix (export it) |

Decisions:

1. **Hook → root state (T1).** Recommend removing `useTour`, per §12 and the Stepper precedent; 0 consumers. Defer a
   `createTourController()` (additive) until someone needs to drive a tour from outside React state.
2. **Status folded into `onOpenChange` details (`d.status`)** instead of a separate `onStatusChange`. Recommend the fold:
   one triad, and it is vetoable. The alternative is to keep `onStatusChange(status, details)` as a notification callback (Avatar precedent).
   This is the user's call. It needs two new kernel reasons, `action-press` and `target-missing` (a §4 kernel-wide decision).
3. **Escape with a nested tooltip open** (the close-button tooltip, the title OverflowTooltip). In the DS, zag's capture listener
   stops it and one Escape closes the tour. Under kernel `layers`, the tooltip layer on top would take it first. Recommend
   following the HoverCard D6 precedent (one Escape closes the tooltip first) and naming it. Otherwise give the tour layer
   a capture listener that takes Escape first.
4. **The focus trap goes in the kernel (K1)**, not in the Tour primitive. Dialog and Drawer will need it, so it is worth its own tests and a UI SDK port header.
5. **Effect timing semantics (previous step visible until `show()`)**: keep them 1:1; the beacon depends on them.
   `waitForStepEvent`'s 150 ms delay and its focus guard exist only because of zag's re-activated traps. With K1 (one trap per step,
   and the target as a container) keep the public timing (+150 ms target focus) and drop the guard internally.
6. **`focus({focusVisible:true})`** is experimental and Chromium-only. Keep it with a fallback; the probe is Chromium.
7. **Beacon helper**: keep the imperative helper 1:1 (body div, rAF loop). A declarative `step.beacon` is additive later.
   `ponytail:` the rAF loop runs every frame while a beacon waits; switch to `autoUpdate` if that ever matters.
8. **Inline geometry ruling** (§4) needs to be logged in the lab README before implementation.
9. **No new runtime dependencies.** `@floating-ui/dom` is already a kernel dependency. Nothing from zag is copied verbatim
   (zag is MIT, but the lab rule is Ark/Zag-free; write the clip path and the machine fresh).
10. **Risk**: the probe's paused clock fakes rAF (HoverCard rows 5 and 7 precedent). Run the trap, beacon and exit rows in real time.
