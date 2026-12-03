# Task 33 report: B19 probes, date input and calendar

## Built
- `packages/behaviors/src/react/parts/dateInput/DateInput.test.tsx`: describe 'UI SDK 64223f12 date input fixes' (2 cases, both 13a20b7f: user changes fire `input` + `change` on the form for date and time; a form reset fires none).
- `packages/behaviors/src/react/parts/calendar/Calendar.test.tsx`: describe 'UI SDK 64223f12 calendar fixes' (4 cases: 0410825d it.skip + its passing 'an unavailable day still takes focus from a press'; c52e8ad5; 82280139).
- `packages/behaviors/src/primitives/dateInput/dateInputPrimitive.ts`: 13a20b7f ported (upstream names `formElement`, `changed`, `same`): `edit` dispatches after an accepted change, `setValue` after a real accepted change except `reset`; `bindHidden` records the hidden input. Header stays 220c1a0.
- `packages/behaviors/THIRD_PARTY_NOTICES.md`: dateInputPrimitive line gains `fixes from 64223f12: 13a20b7f (...)`.

## Probe results
| sha | result |
|---|---|
| 13a20b7f | fail → ported; reset case pass |
| 01e2e3dc | n/a (web-only native label), no probe |
| 0410825d | fail → it.skip (R288); unavailable-day case pass |
| c52e8ad5 | pass (adapted: grid yearLabel) |
| 82280139 | pass (adapted: single + range via api.setValue) |

## Gates
- behaviors `npx rstest run`: 161 files, 3121 passed, 13 skipped.
- behaviors typecheck: clean. build + check:types: 189 .d.ts clean. compiler:audit: 0 bailouts.
- biome on changed files: clean.
- DS `npx rstest run src/lab`: 68 files, 2558 passed. DS typecheck: exit 0.
- `git diff -- packages/design-system/src/components packages/design-system/src/theme`: empty.

## Rulings
See ledger Task 33 rows (0410825d skip by R288; 13a20b7f ported as unobservable to a person; 01e2e3dc no probe; date range input not covered).

## Concerns
- Lab DateInput now fires form `input`/`change`; DS DateInput renders no hidden input, so no DS form hears anything. App-observable divergence only.
- dateRangeInputPrimitive still fires no form events.
