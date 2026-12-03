# Task 25 report: number wheel, OTP digits, period keys, listbox paging

Commit: d846a170 `refactor(behaviors): port the number, OTP, period and listbox paging fixes DS shares`

## Outcome
DS check (R288) per upstream fix:

| Upstream | DS oracle | Result |
| --- | --- | --- |
| c705ecf3 wheel skips a canceled event | Zag 1.43.3 `number-input.machine.mjs` `attachWheelListener`: `onWheel` calls `preventDefault()` and sends INCREMENT/DECREMENT with no `defaultPrevented` check | Not ported; upstream case `it.skip` |
| a2dfb9e4 OTP folds other-script digits | Zag 1.43.3 `pin-input.utils.mjs` `numeric: /^[0-9]+$/`; DS OTPInput probe (rstest, jsdom): paste "٤٨٢" refused, typed "٤" stored raw | Not ported; upstream digit cases `it.skip` (spaced case omitted: our paste keeps Zag's whole-or-nothing rule) |
| e028570f `p` picks pm where both names start with p | react-aria `useDateSegment`: `startsWith(am,key)` before pm; DS TimeInput probe in ms-MY / lt-LT / lv-LV: `p` on AM stays AM (PG / PRIEŠPIET / PRIEKŠP.), `a` on PM stays PM | Not ported; upstream case `it.skip`; new active parity case pins react-aria's rule |
| c1a9a865 listbox PageUp/PageDown ±10 | Already in place: `listboxPrimitive.ts` passes `page: 10` to `createRovingFocus` since R85 (90940072). Lab Listbox has no DS oracle; Zag select/listbox handle no page keys | No source change; upstream non-virtual case ported active; scroll-picker case N/A |
| 3f14aca9 (B11) | — | Skipped by R288a |

No production source changed; nothing under `packages/design-system` changed (`git diff --stat 753d08b -- packages/design-system/src/components packages/design-system/src/theme` empty). The DS probe file was throwaway and deleted.

## Files
- packages/behaviors/src/react/parts/numberInput/NumberInput.test.tsx (skipped wheel case + `cancel` helper)
- packages/behaviors/src/react/parts/otpInput/OTPInput.test.tsx (skipped digits case)
- packages/behaviors/src/primitives/dateInput/dateInputModel.test.ts (active react-aria parity case, skipped upstream case)
- packages/behaviors/src/react/parts/listbox/Listbox.test.tsx (active page-keys case)
- packages/behaviors/THIRD_PARTY_NOTICES.md (dateInput / numberInput lines extended; two case lines added, `(at 64223f12)`)
- .superpowers/sdd/2026-12-03-agent-toolkit-upstream-sync/progress.md (Task 25 rulings; also carried the orchestrator's uncommitted Task 24 completion line)

## Test evidence
- Step 2 (all three ports unskipped temporarily): 3 failed as expected (wheel: '7' vs '6'; OTP: '' vs '482913'; period: 0 vs 1); listbox case passed (already implemented).
- behaviors `npx rstest run`: 160 files, 3076 passed, 5 skipped (3081).
- behaviors typecheck: clean; build + check:types: 189 .d.ts clean; compiler:audit: 0 bailouts.
- biome on the 4 changed test files: clean.
- DS `npx rstest run src/lab`: 68 files, 2558 passed; DS typecheck: exit 0.

## Rulings
See progress.md "Ruling (Task 25 …)" rows: three R288 skips (c705ecf3, a2dfb9e4, e028570f) as swap-backlog rows; c1a9a865 already satisfied by R85 (R85 unchanged); B11 skipped by R288a; NOTICES name case-only ports in plain words because the three part-test files have no port header.

## Concerns
- The commit subject (given verbatim by the brief) says "port the … fixes DS shares", while only the listbox one is shared and it needed no code; the body says so.
- The wheel DS check rests on reading Zag's source: the jsdom probe of DS NumberInput never attached Zag's wheel listener (it attaches on the focused state's effect), and Storybook on :6007 was not running, so no browser probe.
