# Task 17 report: consumer twins (FormatDateTime, FilterInput date menu)

Commits: 1c8dea59 (code), f2818140 (probe records + story fixture fix). HEAD f2818140.

## Built
- `lab/FormatDateTime/{FormatDateTime.tsx,index.ts,API.md,FormatDateTime.test.tsx,FormatDateTime.stories.tsx}`:
  the DS component on the lab Tooltip and `lab/lib/formatDateTime.ts` (`toInstant`); props `Equals` DS; 8 stories (lab half over DS half).
- `lab/FilterInput/FilterInputMenu/FilterInputDateValueMenu/{FilterInputDateValueMenu.tsx,utils.ts,hooks.ts,index.ts,API.md,FilterInputDateValueMenu.test.tsx,FilterInputDateValueMenu.stories.tsx}`:
  lab DropdownMenu + inline lab Calendar in two JSX branches with menu-owned pending state; Apply = lab `CalendarApplyButton` with `disabled`; escape and hand-off are `onOpenChange` vetoes; `index.ts` re-exports DS `constants.ts` by file path (mirrors DS index).
- `lab/MIGRATION.md`: three "At the swap" bullets (FormatDateTime file, the menu + ApplyButton move, NotificationCenter/SimpleCharts/InlineEdit wait).
- Measurements doc: P14 F1–F6 lab column, FD1–FD3 lab column, new FormatDateTime (FT1–FT5) and FilterInput menu (FM1–FM10) sections.
- No UI SDK code ported, so no THIRD_PARTY_NOTICES line.

## Test evidence
- `npx rstest run src/lab/FormatDateTime src/lab/FilterInput`: 63 tests passed (39 + 24). Mutation check: removing the escape/hand-off veto fails 3 menu tests.
- L-gate `npx rstest run src/lab src/patternBaseline.test.tsx`: 65 files, 2419 tests passed (before the story fixture fix; after it, the FormatDateTime, FilterInput and noArk suites passed again: 90 tests).
- DS typecheck: 0 errors. compiler:audit: no bailouts under src/lab (91 pre-existing elsewhere). Biome clean on the changed files. `git diff --stat 96729bcc -- components theme`: empty.
- Probes (`$SP/step11/probes/consumers-fdt.mjs`, `consumers-fim.mjs`, with `.out` files): FormatDateTime 8 stories × 3 zones all equal, with tooltips. Menu rows 1–7 recorded.

## Rulings
- Ruling: FormatDateTime keeps the `new Date()` read in render for relative text, as DS. Why: it shows an instant, and R174's today-on-connect rule is about the calendar. Cost if wrong: a now read on mount and a different SSR first paint.
- Ruling: Apply is the lab `CalendarApplyButton` (inline, so it only calls `onClick`) with `disabled`. Why: same DS Button, and it gives the `--apply` test id. Cost: one Button import.
- Ruling: the pending state lives in an inner component keyed by the initial value (DS `key`). The Calendar itself is keyed by the view month, so typed text moves a `defaultMonth` view without freezing it. Cost if wrong: a controlled `month` with a derived reset.
- Ruling: the menu's own `escape` close is vetoed, and the content onKeyDown then calls `onEscape` (else `onOpenChange(false)`). Why: the lab layer handles Escape at document capture, before the content handler, whereas DS stopped it before Ark. Without the veto it would close twice. Cost: none.
- Ruling: `isMenuRelated` is inlined. Why: `FilterInput/lib/dom.ts` imports Ark types, which the gate rejects even as type-only imports. Cost: one line duplicated.
- Ruling: `useDateRange` is ported without the render-time ref write and without `useCallback`, to follow the React Compiler rules. The ref is still updated in the handlers, and a test pins two picks in one tick. Cost: none.
- Ruling: lookParity runs on the real lab story, with the DS half hidden through `prepare`, instead of on copies of it (addresses the Task 16 fixture-drift minor).
- Ruling: the lab Relative story now steps calendar days with `setDate`. Why: the first probe found a 1 h `dateTime` difference in LA for `subDays(200)` across DST. This was a story fixture issue, not a component issue. Cost: none.
- Named: T17-R1 (fix): DOM focus follows the tab stop. DS left focus on the first day, and PageDown sent it to body.
- Named: T17-R2: typed text sets only the month, so the tab stop is the selected day, not the typed day.
- Named: FM9: on open, the menu focuses its first preset, whereas DS FilterInput keeps focus in its input. This belongs to the FilterInput twin.

## Concerns
- The DS Composition story has no `between` operator for Last Seen. So the DS range rows (FM1 range, FM6c) come from source and jsdom, not from a probe.
- With no trigger and no anchorPoint, the menu is not positioned (the kernel `positioning` has no `getAnchorRect`). The FilterInput twin has to supply an anchor. This is recorded as a gap in API.md.
- Tests were written alongside the implementation rather than strictly before it. The mutation check stands in as the red step for the vetoes.

## Fix round 1

1. **Escape outside the content was vetoed** (FilterInputDateValueMenu.tsx `handleOpenChange`). Fixed:
   the `escape` dismiss is cancelled only when `details.event.target` is inside this menu's content
   (a local `contentRef`, merged with `menuRef` via `utils/mergeRefs`). Escape with focus elsewhere
   (the FilterInput text input) now passes through to `onOpenChange(false)` without `onEscape`, as
   Ark's dismissable layer in DS. Escape inside the content is unchanged (rows 6).
   - New jsdom row: "6. Escape with focus outside the content closes through the menu:
     onOpenChange(false), no onEscape" — focuses an outside input, flushes the `focus-outside`
     request it triggers (one frame), clears the mock, presses Escape, expects `[[false]]`.
   - API.md Escape bullet updated.
   - Gates: `npx rstest run src/lab` 64 files / 2416 tests, 3 runs, no retries; biome clean on
     lab/FilterInput.
