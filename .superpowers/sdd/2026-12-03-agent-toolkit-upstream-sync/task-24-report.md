# Task 24 report: sub-pixel tab stops and scroll-driven exits (B9, B10)

Commit: b7a1c643 `refactor(behaviors): drop sub-pixel tab stops and scroll-driven exit waits`

## Built
- B9 (4a222ce7): `bindTabStop(el, wanted, { skipWhenHolding?, skipWhenUnwanted? })` in
  `packages/behaviors/src/behaviors/tabbable.ts`, upstream's formula
  `want && !holds ? '0' : skipWhenHolding || (skipWhenUnwanted && !want) ? '-1' : null`.
  `skipWhenUnwanted` also takes a function read at each check (deviation, commented).
  `scrollAreaPrimitive.ts` passes `{ skipWhenUnwanted: tabStop }`.
- B10 (f5d0ab3f): `whenFinished` in `packages/behaviors/src/behaviors/presence.ts` filters out
  animations whose `timeline` has a `source` (`onClock`, upstream's name and comment).
- NOTICES: tabbable, scroll area and presence lines gain `fixes from 64223f12: …`. Headers stay `220c1a0` (R285).

## Tests (TDD: 4 failed before the change, all pass after)
- `tabbable.test.ts`: upstream's "a viewport that doesn't scroll leaves the tab order, so a browser can't make it a stop" (as a bindTabStop unit case), plus "skipWhenUnwanted read as a function follows it at each check".
- `presenceSettle.test.ts`: upstream's "a scroll-driven animation inside doesn't hold the exit" (through `whenExitEnds`).
- `react/parts/scrollArea/ScrollArea.test.tsx`: "not when nothing overflows" now expects `tabindex="-1"`.

## Gates
- behaviors rstest: 160 files, 3074 passed, 2 skipped.
- behaviors typecheck, build, check:types (189 .d.ts clean), compiler:audit (0 bailouts): green.
- biome on packages/behaviors/src + NOTICES: clean.
- DS `rstest run src/lab`: 68 files, 2558 passed. DS typecheck: green.
- `git diff --stat -- packages/design-system`: empty.

## Rulings
- Ruling: B9 ported despite DS (Zag 1.43.3 sets no tabindex on a non-scrolling viewport; `scrollbarXHidden = viewportWidth >= scrollableContentWidth`) — why: the brief says implement; the only visible change is Chromium can't make a non-scrolling viewport a stop — cost if wrong: drop the option in scrollAreaPrimitive.ts.
- Ruling: `skipWhenUnwanted` accepts a function and the scroll area passes its `tabStop` getter — why: upstream's plain `true` would write `-1` on `tabStop={false}` viewports (lab Select/DropdownMenu), breaking DS parity tests; `tabStop` changes only re-check — cost if wrong: one `typeof` per check.
- Ruling: headers keep `220c1a0`, NOTICES get the fix shas (R285).

## Concerns
None.
