# Task 15 report: lab Tour (`tour-api`)

Status: DONE_WITH_CONCERNS. Commits `81809d51` (kernel fixes) and `4f653760` (lab Tour), on top of `ff3f343b`.

## What was built

- `packages/design-system/src/lab/Tour/`: `Tour.tsx` (root on `TourRoot`, the portal tree: DS `Overlay` backdrop as the kernel backdrop part `asChild`, spotlight, positioner + content), `TourContent.tsx` (positioner, content, per-step primary focus, ArrowRight block during an effect, media, body with title / description in lab OverflowTooltips, footer, close), `TourFooter.tsx` (progress + actions on the kernel action part `asChild` DS Button, default actions on the effective count), `TourMedia.tsx`, `TourClose.tsx` (exported; lab Tooltip "Close"), `classes.ts` (DS cva copied; `TOUR_Z` formula), `types.ts` (spec §3.2 types), `lib/defaultActions.ts`, `lib/beaconStepEffect.ts`, `lib/waitForStepEvent.ts`, `lib/waitForEvent.ts`, `lib/useTourStep.ts` (shown step + DS look type), `index.ts`, `API.md`, `Tour.test.tsx` (57 tests), `Tour.stories.tsx` (5 DS mirrors + TallPage, MissingTarget, OutsidePress).
- `lab/MIGRATION.md`: `## tour-api (Tour)` T1–T11 + T6b (report-only, 0 uses) and four "At the swap" bullets (e2e locators, figma + story docs, root barrel incl. O10 `TourClose`).
- Kernel `primitives/tour/tourPrimitive.ts` (probe-driven fixes, tests in `tourMachine.test.ts` and `Tour.test.tsx`): fixed backdrop with a viewport-relative hole repainted on scroll (O5 reproduced → fixed), backdrop own presence `backdropMounted` (DS fade-out), first-step effect runs for a tour open at mount, `refresh()` at connect (a tour open at mount had no layer/trap: Escape did nothing), dialog steps `data-placement="center"`.
- Measurements: `docs/superpowers/specs/2026-12-01-behaviors-lab-step10-measurements.md` § Task 15 (rows 1–25 + 13b, 18b).
- No UI SDK code ported in this task: no header, no THIRD_PARTY_NOTICES line.

## Test evidence

- `cd packages/design-system && npx rstest run src/lab src/patternBaseline.test.tsx`: 53 files, 1954 tests passed (Tour: 57).
- `cd packages/behaviors && npx rstest run`: 1773 passed (tour: 60, +5 new: 2 mount, 1 exit, 1 placement attrs, clip-path test updated).
- Red first: kernel mount-effect test failed before the fix (1 failed / 34), mount Escape test failed (`topLayer` undefined), exit test failed, clip-path `fixed` test failed, lab `preventScroll` test failed; then green.
- `pnpm --filter @wallarm-org/behaviors typecheck` clean; `check:types` 140 files clean; behaviors `compiler:audit` 0 bailouts; `build` ok.
- `pnpm --filter @wallarm-org/design-system typecheck` clean; DS `compiler:audit` 91 bailouts, none under `src/lab` (unchanged count).
- `pnpm exec biome check` on both changed folders: clean. `git diff --stat 96729bcc -- …/components …/theme`: empty. `noArk.test.ts` green (in the lab run).
- Probes (`$SP/step10/probes/tour.mjs`, `tall2.mjs`, `tall3.mjs`; outputs `tour-*.out`), real time, separate loads: all rows equal or named.

## Rulings

- Ruling: `TourStepAction` adds `& { [attribute: \`data-${string}\`]: string | number | boolean | undefined }` to the spec type — without it an object literal with `data-analytics-id` / `data-testid` fails excess-property checks, which DS's Ark type allowed and the metrics contract needs — cost if wrong: one extra intersection in a public type.
- Ruling: the lab tooltips inside the step (X, OverflowTooltips) get `TestIdProvider value={undefined}` — the lab Tooltip inherits the cascade and its content would take `tour--content`, duplicating the step's test id — cost: those tooltip contents carry no test id.
- Ruling: the per-step primary focus uses `preventScroll: true` — probe 18b: the focus ran before `autoPosition` placed the step and scrolled a tall page to the top (DS kept the target in view) — cost: the step itself is not scrolled into view by focus (the target scroll is, as DS).
- Ruling: content and spotlight and positioner all carry `TOUR_Z` (positioner formula) — a tooltip step's positioner copies the content's computed z (`autoPosition`), so a z-50 content would leave the step under a backdrop at layer ≥ 1 — cost: the content class differs from DS's `z-50` (aliased in lookParity, OB-M11).
- Ruling: O5 reproduced (probe row 20: DS and the first lab run left the scrolled viewport uncovered), so the kernel backdrop is `fixed` on all steps with a viewport hole repainted on capture `scroll` — brief Step 6 — cost: a scroll listener per shown step.
- Ruling: the Task 14 deferred backdrop exit is taken (`presenceUpdate('backdropMounted')`) — probe row 21 showed DS's backdrop fading ~200 ms — cost: one more public state key on `TourState`.
- Ruling: a tour open at mount with an effect on its first step (uncontrolled step) clears the step silently and runs `transition` (one imperative `onStepChange` on `show()`) — without it `defaultOpen` (T1 `autoStart`) skipped the effect and BeaconTriggered showed the tooltip with no beacon — cost: a mount-time callback for effect steps only; a controlled `step` still shows without the effect.
- Ruling: Tab reaching the target is kept (R159 "trap over content + target") although the DS probe never reaches it — named OB-T1 — cost: the DS e2e "5× Tab stays in content" would fail on a tooltip step (it runs on the dialog step, where it holds).
- Ruling: O10 is a swap row (no lab root barrel) — brief — cost: none.
- Ruling: the DS half of each story mounts only after "Show the Ark story" (BeaconTriggered's DS half auto-starts) and lab start buttons are `lab-tour-start` — R164, the DS stories own `tour-start` — cost: one extra click in the probe.
- Ruling: `TourCloseProps.value` is kept (DS type) and placed on the inner Button — the kernel close part treats `value` as its key — cost: none.
- Ruling: lookParity pairs the DS body / media / footer (plain divs) by setting the lab slots on them in `prepare`, aliases `tooltip-trigger` / `tour-title` / `tour-description` → `tour-text`, `action-trigger` → `action`, `progress-text` → `progress`, `control` → `footer`, ignores the Ark spotlight `data-state`, and reads DS `z-50` as `TOUR_Z` — cost: none for the look.

## Concerns

- Kernel (Task 13/14 code) changed in this task: four behavior fixes found by the probe (see above). They are tested and K-gates are green, but the reviewer should look at `tourPrimitive.ts` `onConnect` (mount-time effect) and the backdrop presence.
- DS Placement story: the DS content sits under its backdrop (Playwright clicks time out; `elementFromPoint` hits the backdrop). Recorded as part of OB-M11 (lab fixed); not investigated in DS beyond the probe.
- Probe row 24: no pixel diff was run; the look is pinned by unit `lookParity` (6 steps, `''`) and equal rects.
- At 600 px the Placement flips differ because the lab grid sits 32 px left of DS's (story layout), so row 13b compares layout, not logic.
- Default actions decide first/last on the effective count (O7), but the kernel's `dismiss` status uses the full step list: a Finish on the last non-wait step followed by a wait step reports `dismissed`, not `completed`. Edge case, untested.

## Fix round 1

Commit: 1f20319a `refactor(behaviors): re-derive a deferred first tour step on a StrictMode reconnect`.

1. **StrictMode stuck tour (tourPrimitive.ts onConnect).** Fixed at the root: on connect, when the
   tour is open, the step is uncontrolled and the stored step is null (the state a first connect
   leaves while its first-step effect waits for `show()`), the first step is re-derived as
   `defaultStep ?? steps[0]`, so the reconnect re-runs the effect and defers again. Tests:
   kernel `Tour.test.tsx` "StrictMode: a tour open at mount with a first-step effect shows that
   step on show()" (effect runs twice, cleanup once, content hidden until `show()`, then open;
   Escape closes) — verified failing without the fix; lab `Tour.test.tsx` beacon test now runs
   with and without `<StrictMode>` (one beacon, click shows the step, close).
2. **Missing `Equals` pins against DS (R132).** Added to "pins the props, details, reasons and
   removed DS keys": `id`, `target`, `backdrop` equal DS; `title` / `description` (DS `any`
   required → `ReactNode` optional), `type` (DS = lab | `'floating'`, T9), `effect` (same return;
   args = DS args minus `update`, T9), `meta` (`Record<string, any>` → `Record<string, unknown>`),
   `actions` (lab `TourStepAction[]`, T7), `TourCloseProps` = `Omit<DS, 'asChild' | 'key'>`.
   The pins surfaced three undocumented breaks (title/description type, meta value type, Ark
   `asChild` on `TourCloseProps`): logged as MIGRATION `tour-api` T12, and the "Not breaking"
   line now notes the `asChild` exception.

Gates: behaviors `npx rstest run` 91 files / 1774 tests pass, `tsc --noEmit` clean; DS
`npx rstest run src/lab` 52 files / 1951 tests pass, `tsc -p tsconfig.lab.json` clean; biome
clean on the touched files. No DS component changed.
