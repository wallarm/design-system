# Task 14 report: lab Calendar III (presets, shortcuts, input header)

Status: DONE_WITH_CONCERNS. Commits a1452e16..947f36b8:

- b9e2eb61 `refactor(design-system): add lab Calendar presets, shortcuts and the input header`
- 75f81b5d `docs(design-system): record the lab Calendar presets and header probes`
- 947f36b8 `refactor(design-system): keep the cascade base off the lab Calendar input header`

## What was built

All files are in `packages/design-system/src/lab/Calendar/`.

- `presets.ts` (new) contains:
  - `PresetConfig`, whose `value` is an ISO string, a tuple, a `DateRangePreset` name, or `(today) => …`.
  - `DEFAULT_SINGLE_PRESETS`: the DS labels and keys. Every value is a function of today.
  - `DEFAULT_RANGE_PRESETS`: the DS labels and keys. 'Today' is `last3Days` and 'Last 3 months' is `lastQuarter` (OB-D3, copied). 'This month' is a function that returns the 1st to the end of the month, as DS.
  - `resolvePreset(value, today)` (lab-internal). It treats a value that starts with a digit as ISO; any other string goes to the kernel `dateRangePreset`.
  - `applyPreset(api, mode, value, today, reason)` (lab-internal). In range mode it turns a lone date into `[d, null]`, as DS `[d]` did.
  - A re-export of `type DateRangePreset` from the kernel.
- `CalendarPresetItem.tsx` (new) uses the DS classes and key chip, `data-slot=calendar-preset-item` and `--preset-item`.
  - On click it calls `applyPreset(…, todayDate(), 'preset-press')`, then the consumer `onClick`. It does not close the popover.
  - It is disabled when the calendar is read-only.
- `CalendarPresets.tsx` (new) is the DS `w-182` panel on the lab ScrollArea, with `--presets`.
  - The list is `presets ?? (children ? undefined : defaults by mode)`.
  - `showShortcuts` is passed to each generated item as `showShortcut`.
  - It binds `keydown` on `containerRef` (the content, or the root when inline) only for the list. The listener uses `matchesKey` and skips:
    - Ctrl, Meta, Alt and Shift;
    - `repeat` and `defaultPrevented`;
    - targets inside `input`, `textarea`, `select` or `[contenteditable]`;
    - read-only calendars.
  - A match writes with `'shortcut'`.
- `CalendarInputHeader.tsx` (new) uses `data-slot=calendar-input-header` and the DS classes.
  - Single mode renders one lab `DateInput` with `--input`. With `showTime` it is `granularity='minute' showTimeDropdown`; otherwise `'day'`.
  - Range mode renders two DateInputs, `--start-input` and `--end-input`, with `→` between them. Segment ids are `{cal}--start-input--segment-day`.
  - Keydown is stopped inside the header. Read-only calendars get read-only inputs.
  - Edits call `api.setValue(next, details.reason)`. The range mapping follows DS `CalendarInputHeader.tsx:97-133` (`rangeAfter`), and an end before the start is refused.
  - A partial-induced `null` writes nothing. This is a `null` with `input-change` while focus is in the header. The field then shows its half-typed segments; the `held` state passes `value={null}` to that input until it blurs, after which it shows the calendar value again.
- `index.ts` adds:
  - `CalendarPresets`, `CalendarPresetItem`, `CalendarInputHeader` and their Props;
  - `PresetConfig`, `DEFAULT_SINGLE_PRESETS`, `DEFAULT_RANGE_PRESETS`;
  - `type DateRangePreset`.
- `Calendar.stories.tsx` now has a lab story for every DS story:
  - New: RangeWithPresets, RangeWithInput, RangeFullFeatured, SingleWithInput, SingleWithDateTime, SingleWithPresets, SingleCustomPresets (values are module-level functions of today) and RangeReadonlyWithPresets (starts closed).
  - The RangeControlled twin now has the presets and the header, which closes the Task 13 carry-over.
- `API.md` covers:
  - Presets and Input header sections, the parts tree and test ids.
  - Fixed items: OB-C8/OB-D2, OB-C9, OB-C11, OB-C12 and OB-C15 (keys).
  - OB-D3, copied, with a one-line follow-up.
  - Named items:
    - the header uses lab DateInputs and forwards their reasons;
    - the partial-induced `null` writes nothing;
    - the single header has an `--input` base;
    - a typed start before the view aligns last (R169);
    - a reversed end is refused even when uncontrolled.
- `lab/MIGRATION.md`: the Not breaking note now lists the Presets and Header div attributes and test ids, and the behavior-notes list is refreshed. No row changed.
- `docs/superpowers/specs/2026-12-02-behaviors-lab-step11-measurements.md`: added the Task 14 table, and §8.8 and the RangeControlled look are closed.

## Test evidence

- `npx rstest run src/lab/Calendar`: 2 files, 97 tests passed. This includes `presets.test.ts` (6 tests) and the Calendar tests:
  - Presets: DS pass-through, analytics click and onClick order (3).
  - P9 (14):
    - a click with `preset-press` keeps the popover open;
    - single "1st of last month";
    - a key with focus on a day gives `shortcut`;
    - Ctrl, Meta, Shift, a held key and a header segment do nothing;
    - a page `<input>` and a closed calendar do nothing;
    - two calendars: only the focused one answers;
    - a value past `max` is clamped;
    - a start in the right grid keeps the view;
    - an out-of-view start aligns last;
    - children-only items register no keys;
    - `showShortcuts={false}`;
    - custom ISO, tuple and function values, with a lone date becoming `[d, null]`;
    - a canceled preset changes nothing (uncontrolled);
    - read-only presets are disabled and keys are inert;
    - after midnight with no visibilitychange, the preset and the today dot use the new day.
  - P12 / header (11):
    - a time-only edit gives `T09:00` with `input-change`, then a grid pick keeps it;
    - focusing a segment opens the time list, and a pick gives `item-press`;
    - ArrowUp gives `step-key` and Clear gives `clear-press`;
    - range typing: the grid follows the start, and an end edit keeps the view;
    - a half-typed start keeps `[a, b]` and the grid;
    - Clear on the start gives `[b, null]`, then `null`;
    - Clear on the end gives `[a, null]`;
    - an end with no start gives `[end, null]`;
    - a reversed end is refused;
    - test ids are unique, and the header div does not take the base id;
    - e2e read-only segments are not tabbable, on a read-only header with presets.
  - DS classes test for the presets panel, items, chips and range header against DS RangeFullFeatured.
  - lookParity `''` on 10 open stories: the previous 3, plus RangeWithPresets, RangeWithInput, RangeFullFeatured, RangeControlled, SingleWithInput, SingleWithDateTime and SingleWithPresets.
  - Type pins (15 Equals, including `PresetConfig['value']`, the DS label/shortcut/showShortcut/showShortcuts, and `DateRangePreset` equal to DS).
  - The exports list.
  - A story-names test checking that the lab stories equal the DS stories plus Inline.
- L-gate `npx rstest run src/lab src/patternBaseline.test.tsx`: 62 files, 2295 tests passed, `noArk` included. This ran before the last small fix commit; after that commit, the Calendar suite was re-run (97 passed).
- `pnpm --filter @wallarm-org/design-system typecheck`: clean, re-run after the last commit.
- `compiler:audit`: no bailout under `src/lab` (91 bailouts in total, all pre-existing in components/utils).
- `biome check packages/design-system/src/lab/Calendar`: clean.
- `git diff --stat 96729bcc -- packages/design-system/src/components packages/design-system/src/theme`: empty.
- The kernel is unchanged, so the K-gates do not apply. `noArk` covered `packages/behaviors/src` inside the L-gate.
- Probes are in `$SP/step11/probes/calendar14{,b,c}.mjs` with `.out` files, recorded in the measurements doc:
  - P9 click and key with focus on a day: equal.
  - Ctrl/Meta and a closed calendar: DS sets the value, the lab does nothing (OB-C9/OB-C15 fixes).
  - Key in a header segment: equal.
  - `Last 3 months` view: equal (March/April).
  - P12 datetime header flow and time list: equal.
  - Range typed start: DS Jan/Feb, lab Dec/Jan. Named (R169: DS emits on every year keystroke).
  - Backspace partial: equal.
  - Reversed end: DS sorts it when uncontrolled and refuses it when controlled; the lab refuses both. Named.
  - §8.7 presets in UTC, Tokyo and LA at 00:30 and across a midnight: the lab always uses the local day and the new day.
  - §8.8 lastWeek on Sunday and on Saturday: equal.
  - P14 is deferred to Task 17 (the FilterInput fixture).

## Rulings

- Ruling: a partial-induced `null` makes the header hold `value={null}` on that DateInput until it blurs. Why: if nothing is written while the controlled value stays `a`, the kernel shows `a` again (`fieldsFor` ≠ current), so a user could never clear a segment to retype it. Cost if wrong: about 6 lines of `held` state.
- Ruling: the "partial-induced" check is `null` + `input-change` + `document.activeElement` inside the header. A keyboard full clear (backspacing every segment) is therefore also "held" and does not clear the calendar; Clear does. Why: `onValueChange` runs before the change, so the emptied segments cannot be told apart from a partial at that moment. Cost if wrong: emptying every segment by keyboard leaves the calendar value; a check on the fields would be needed.
- Ruling: the single header DateInput gets the test-id base `{cal}--input`. The brief names only the range ids. Cost: none.
- Ruling: the header div takes only a consumer `data-testid`, never the cascade base. Cost: none.
- Ruling: shortcuts also skip Shift and Alt, not only Ctrl/Meta. Why: Shift+2 matches `Digit2` through `matchesKey`'s `event.code` fallback. Cost if wrong: a Shift+letter preset needs one condition.
- Ruling: a lone ISO date preset in range mode is written as `[d, null]` (DS `[d]`). Without this, the kernel refuses a string in range mode and the preset does nothing. Cost: one line.
- Ruling: `resolvePreset` treats a string that starts with a digit as an ISO value; any other string goes to `dateRangePreset`, which throws a `RangeError` on an unknown name. This follows R166: the kernel throws on garbage, and the type admits only names. Cost if wrong: one guard plus a dev warning.
- Ruling: a typed range start before the view aligns as the last month. This is kept from the kernel `setValue` (Zag `VALUE.SET` / `getAdjustedDateFn`, the same as DS presets) rather than DS's typed-header outcome, which is a react-aria per-keystroke artifact. It is named in API.md. Cost if wrong: header-specific alignment, a kernel option.
- Ruling: the reversed-end guard applies when uncontrolled too (the brief says "refused"). DS's guard lived in `onChange`, so uncontrolled Ark sorted the ends. Named. Cost: none.
- Ruling: the lab `RangeControlled` story now carries the presets and the header, and has its own lookParity row (Task 13 carry-over). A story-names test pins lab stories = DS stories + Inline. Cost: none.

## Concerns

- TDD order: `presets.ts` and the parts were written just before their tests in the same sitting, not test-first. Every row now has a test; the header-test-id regression assertion was checked to fail on the old code.
- The header DateInputs have no accessible name, as in DS (react-aria warns on the DS side in jsdom). A lab a11y addition such as `aria-label` 'Start date' / 'End date' would be a small follow-up if wanted.
- P14 (the FilterInput `focusedValue` freeze) is not re-probed here. It belongs to the Task 17 FilterInput fixture.

## Fix round 1

1. Full keyboard clear of a header field (spec gap). `CalendarInputHeader.tsx`: `handleBlur` is now
   per field; when the held field is left (focus outside that DateInput) and every `[data-segment]`
   in it carries `data-placeholder`, it writes `null` (single) or `rangeAfter(value, which, null)`
   (range) with `input-change`; a half-typed field still just drops the hold. DS (react-aria) wrote
   at the emptying keystroke; the lab writes on leaving, named in API.md. API.md "Clear → null" now
   reads "Clear or a full clear → null", and the hold bullet documents the full clear.
   Tests: single (empty all segments, Tab → `[null, 'input-change']`), range start of [a, b] →
   `[b, null]`, range end of [a, b] → `[a, null]` then start → `null`.
2. Preset shortcuts from header controls (parity break). `CalendarPresets.tsx`: the native listener
   now skips any target inside `[data-slot="calendar-input-header"]` (not only editable ones), so the
   header Clear buttons answer no shortcut, as DS. Header and API.md comments corrected (the
   synthetic stopPropagation runs after the native listener). Test: focus on the start and on the
   end Clear, press `w`, no write; verified failing with the old `EDITABLE`-only check. The time
   dropdown takes no focus (its viewport is `tabIndex=-1`, mousedown kept; focus stays on the
   segment), so it has no separate test.

Gates: `npx rstest run src/lab` 61 files / 2295 tests pass; biome clean on src/lab (the 2
pre-existing FileUpload warnings); tsc --noEmit clean; compiler:audit shows no lab entries (only
pre-existing ones).
