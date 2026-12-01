# Task 13 report: kernel tour machine, insideRect, position.onUpdate

Commit: d44681be refactor(behaviors): add the tour machine, insideRect and position onUpdate (base 710f2b67).

## Built
- `packages/behaviors/src/behaviors/position.ts`: `PositionOptions.onUpdate({ placement, reference })`, called after each compute with floating-ui `rects.reference` (captured in the `size` middleware). New exported type `ReferenceRect` (also in the root index).
- `packages/behaviors/src/behaviors/layers.ts`: `LayerOptions.insideRect?: () => {left,top,right,bottom} | null`; a pointer press inside the rect counts as inside in the outside-press walk (pointer only, like Zag `isEventInRect`).
- `packages/behaviors/src/primitives/tour/tourPrimitive.ts`: `tour` primitive (definePrimitive, `slots: {}` until Task 14). State `{ open, mounted, step, phase }`, controlled `['open','step']`. Types `TourStatus`, `TourOpenReason`, `TourStepReason`, `TourOpenChange`, `TourStepChange`, `TourStepConfig`, `TourEffectArgs`, `TourOptions`, `TourPhase`, `TourState`, `TourApi`. No `TourStepDetails`.
  - Routing: store-driven `route()` on (open, step): wait → `waiting`; no target → `active`; target resolved → mark `data-tour-highlighted`, `scrollIntoView({behavior:'instant',block:'nearest',inline:'nearest'})`, `scrolling` → 100 ms → `active`; target null → `resolving` with a document MutationObserver; 3000 ms → close `target-missing` / `not-found`, cancel ignored.
  - Effects run before the step change; the previous step stays until `show()`; cleanup on leaving; a throwing effect logs and stops; a wait step's effect gets `show()`.
  - Status/reasons per R159 table (O1, O2, O3, O7).
  - Dev validation (duplicate id; no target and no type) throws on open.
- `packages/behaviors/src/primitives/tour/tourMachine.test.ts` (31 tests), `index.ts` exports, `index.test.ts` identity case.
- No UI SDK code, so no port header / THIRD_PARTY_NOTICES entry (Zag-derived logic written fresh, R162).

## Tests / gates
- `npx rstest run` (behaviors): 89 files, 1744 passed.
- tour + layers + position + index subset: 107 passed. New: 31 tour, 1 insideRect, 1 onUpdate, 1 index export. Red first: onUpdate and insideRect failed before the implementation, the tour file failed to import.
- `pnpm --filter @wallarm-org/behaviors typecheck`: clean (includes the `@ts-expect-error` on `import type { TourStepDetails } from '../../index'`).
- `check:types`: 138 .d.ts clean. `build`: ok. `compiler:audit`: 0 bailouts.
- biome on changed files: clean.
- DS `src/lab/noArk.test.ts`: 7 passed.
- `git diff --stat 96729bcc -- packages/design-system/src/components packages/design-system/src/theme`: empty.

## Rulings
- Ruling: `open` means the tour runs (from `start` to a close); while `resolving` / `waiting` it stays true and the hidden content comes from `phase` (Task 14 slots render `hidden` / `data-state` from phase) — `open` is the controlled triad key, and reporting false while resolving would fire onOpenChange per step — cost: Task 14 must derive visibility from `phase`, not `open`.
- Ruling: `mounted` turns true on open and never false in the headless machine; Task 14's content slot drives it false with `contentUpdate` — the same split as dialog — cost: a headless user sees mounted stay true after close.
- Ruling: effect `next()` moves from the effect's own step (index + 1), not from the shown step as Zag does — with Zag, an effect calling next() before show() re-enters its own step — cost: none found; DS helpers call show() first.
- Ruling: effect args are ignored once the effect's step is left or the tour stopped (`live()` guard) — late timers (waitForStepEvent +150 ms, beacon) must not move a closed tour — cost: none.
- Ruling: `show()` commits the step with the reason of the transition that ran the effect (e.g. `next-press`); a canceled show cleans that effect — the step change belongs to the press that asked for it — cost: none.
- Ruling: `TourStepChange.index` / `total` count every step in `steps` (wait included); O7's effective count is only in `progressText()` / `effectiveTotal()` — index pairs with the `steps` array — cost: a consumer wanting "N of M" uses progressText.
- Ruling: `skip()` reports reason `action-press` — skip is reachable only from an action (default Skip or a custom action fn) — cost: a programmatic skip() also says action-press.
- Ruling: opening an uncontrolled-step tour silently resets the stored step to null, then fires one `onStepChange` for the first step (`imperative`); a controlled step fires it only when it differs — zag noise dropped, start step still reported — cost: none.
- Ruling: only an open edge (false→true) starts the tour; a controlled tour stopped by `target-missing` stays idle until the parent closes and reopens it — otherwise the idle store write would restart it — cost: none (tested).
- Ruling: a tour open at mount (`defaultOpen` / controlled) routes its stored step with no step change — defaults do not fire callbacks — cost: none.
- Ruling: `start()` while open is a no-op (Zag START only in tourInactive) — cost: restart needs close then start.
- Ruling: a wait step with a target still goes to `waiting` (Zag would route a resolved target to scrolling) — brief: wait is invisible — cost: none.
- Ruling: `scrollIntoView` is optional-called — jsdom has none, Task 14 tests would throw — cost: none.

## Concerns
- `previous-press` / `keyboard` guards at the ends (hasNext/hasPrev) are not in the machine beyond "previous on the first is a no-op"; ArrowRight on the last step would complete the tour. Task 14's keyboard handler must guard ArrowRight with "not last" (Zag `hasNextStep`).
- Escape / outside / focus-outside / trap / position are Task 14 (slots); the options `closeOnEscape`, `closeOnInteractOutside`, `keyboardNavigation` are declared but not read yet.
- `onUpdate`'s `reference` is relative to the floating element's offset parent (floating-ui), not the viewport; Task 14 must convert for `insideRect` (viewport coordinates).

## Fix round 1

1. **Lost effect cleanup on a synchronous leave (fixed).** `transition` in
   `packages/behaviors/src/primitives/tour/tourPrimitive.ts` now runs the returned
   cleanup at once when `effect !== own` after `step.effect(args)` returns (the effect
   already left its step via `next`/`goto`/`dismiss`, or its synchronous `show()` was
   canceled and `cleanEffect()` ran). Otherwise it is stored as before. This also covers
   DS `waitForStepEvent` (sync `show()` + focusin guard + focus timer) under a canceled
   step change.
   Tests (`tourMachine.test.ts`, "tour machine: effects"): a wait step whose effect calls
   `next()` into a step whose effect calls `dismiss()` (both cleanups run once, tour
   closed); a dialog step whose effect calls `show()` while `onStepChange` cancels
   (step stays `a`, cleanup runs once). Both failed before the fix.

Gates: behaviors `npx rstest run` 89 files / 1746 tests pass; `tsc --noEmit` clean;
biome clean on `src/primitives/tour`; DS `npx rstest run src/lab` 51 files / 1893 pass.
