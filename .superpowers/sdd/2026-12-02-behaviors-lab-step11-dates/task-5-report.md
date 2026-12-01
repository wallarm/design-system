# Task 5 report: kernel `dateInput` / `timeInput` primitive and the contenteditable segment binding

Commit: 76b9da15 `refactor(behaviors): add the dateInput and timeInput primitives with a contenteditable segment model` (one commit on top of 462cfea2).

## What was built

- `packages/behaviors/src/primitives/dateInput/segmentBinding.ts` (no header; react-aria behavior cited inside function bodies):
  - `bindSegment(el, type, handlers)`: a native `beforeinput` listener that prevents every input type and routes it. `insertText` goes per character to `digit` / `letter`, `delete*` to `remove`, and `insertFromPaste` / `insertFromDrop` / `insertReplacementText` (`data` or `dataTransfer`) to `paste`. `insertCompositionText` records the text, and the next `input` puts it back; a letter in a composition still reaches AM/PM. Other parts of the binding:
    - A native Backspace / Delete keydown calls `remove`, because WebKit sends no `beforeinput` when nothing is left to delete. It skips a key something earlier prevented.
    - The document `selectionchange` collapses a selection inside the segment.
    - `focus` collapses the selection to the end and calls `scrollIntoView({ block: 'nearest' })`.
    - When the focused segment unmounts, the release moves focus to the previous segment, else the next.
  - `focusLast(root, target)`: react-aria's `focusLast`, done over a list instead of a tree walker.
  - `segmentAttrs(segment, ctx)`: a spin button with `aria-label` / `aria-value*` / `aria-valuetext`. A read-only segment gets `aria-readonly`, no tabindex and no contenteditable. `aria-describedby` goes on the first segment, or on every segment when the input is invalid. The function also sets `inputMode`, `enterKeyHint`, `autoCorrect`, `spellCheck`, `data-segment` and `data-placeholder`.
  - `segmentValueText`: `Empty`, `01 – January`, `10 PM`, else the padded number.
  - `segmentKeydown(event, ctx)`: ←/→ over `ctx.order` (no wrap; RTL by computed direction), ↑/↓, Page keys, Home/End, and Ctrl/Cmd+A prevented. It returns early when `event.defaultPrevented`.
- `dateInputPrimitive.ts` (UI SDK header): `dateInput` (`date-input`) and `timeInput` (`time-input`) are built from one config.
  - Each takes the brief's options.
  - Slots: `root` (group, `data-*`, `aria-invalid` = `invalid || outOfRange`, `aria-describedby`), `segment` (`{ type }`), `literal` (`{ index? }`, `aria-hidden`), `description` (visually hidden; present only while there is a value) and `hidden-input`.
  - The api has `value`, `segments`, `setValue`, `clear` and `focus`.
  - The model of state and emission:
    - UI SDK `fieldsFor` keying: fields typed over a value are shown only while that value stands, so a refused or canceled change snaps back.
    - A segment buffers until it is done, a move or a blur closes it, and a non-digit closes it too. A value that becomes partial emits `null`.
    - Blur constrains the fields and emits.
    - Paste tries ISO, then `parseDate`.
    - Form `reset` restores `defaultValue` with reason `reset`.
  - The root `bind` writes `userLocale` and `today`, and runs `autoFocus` (a microtask later).
  - A mousedown on a literal or a gap calls `focusLast`.
  - The focused segment's value text is announced assertively when it changes.
- `DateInput.tsx`: the React parts. `DateSegment` / `TimeSegment` pass `suppressContentEditableWarning`. `useDateInputState` and `useTimeInputState` take the api as the selector's second argument.
- Exports:
  - `react/primitives.ts` and `react/index.ts`: `DateInput{Root,Segment,Literal,Description,HiddenInput}`, `TimeInput…`, `useDateInputState` and `useTimeInputState`.
  - `src/index.ts`: `dateInput`, `timeInput`, `DateInputApi`, `DateInputOptions`, `DateInputReason`, `DateInputState`, `EditableType`, `DateInputSegmentType`, `DateInputSegmentData`, `DateInputGranularity`, `LayoutItem`, `layoutOf`, `dateInputLabelOf` (see the rulings), and the aliases `DateInputFormat`, `DateInputFields` and `DateInputKind`.
  - `index.test.ts`: a runtime test, a check that the model internals are off the root (`normalizeValue`, `valueOf`, `fieldsOf`, `typeDigit`, `Buffer`), and a compile-time type import.
- `THIRD_PARTY_NOTICES.md`: added the line the brief gives.
- `packages/design-system/src/lab/primitives/DateInput.stories.tsx`: stories `DateOnly`, `DateTime`, `Time` and `Russian`. Each uses a `lang` decorator constant (`en-US` / `ru-RU`). They are unstyled apart from readability classes and use a named `logChange` handler.

## Test evidence

- `segmentBinding.test.ts`: 9 tests, all pass:
  - every input type is prevented and routed;
  - the Backspace/Delete keydown works, and is skipped when prevented;
  - a composition is reverted;
  - a selection collapses on `selectionchange` and on focus;
  - unmount refocuses the previous segment, else the next;
  - three `focusLast` cases.
- `DateInput.test.tsx`: 40 tests, all pass.
  - Ported UI SDK api cases (14 date, 5 time). Where we follow the oracle instead, the test carries a "Modified:" comment: the day max is 31, PageDown wraps to 27, a separator does not advance, an empty segment starts at 00 both ways, and Feb 29 of a common year waits for blur. The page-`lang` case is replaced by the `userLocale` test.
  - Brief rows: one emit for `01012026`; OB-DI11; OB-DI10; OB-DI1; OB-DI3; OB-DI2 reset; OB-DI8 clear; clear of a partial (no emit); OB-DI15 read-only; disabled; Tab order; value texts; describedby; `layout` and `segmentText` (also a layout function); the `today` option; the fake-clock midnight crossing; announce; parent capture `preventDefault`; `focusLast` on a literal, on the edge, and on an empty field; `autoFocus`; `checkPattern` spinbutton on the day and month (0 problems); no `console.error`; StrictMode single emit; a controlled parent; time h12 Home/End; ru-RU after connect (`дд/мм/гггг`, no dayPeriod, `aria-label` `день`) against `en-US` in `renderToString`; paste of ISO / `12/25/2026` / `Mar 16, 2026` / en-GB.
  - Extra: typing `0`, `5` over a filled day emits once (the Task 4 minor), and a buffered digit commits on ArrowLeft.
- `index.test.ts`: 14 tests, all pass.
- K-gates:
  - `npx rstest run` (behaviors): 102 files, 2024 tests, all pass.
  - `typecheck`: clean.
  - `check:types`: 152 `.d.ts` files clean.
  - `compiler:audit`: 0 bailouts.
  - `biome check` on `packages/behaviors` and the story: clean.
  - `build`: OK.
  - DS `noArk.test.ts`: 27 tests pass.
  - DS `typecheck` (the story): clean.
  - `git diff --stat 96729bcc -- components theme`: empty.
- Not run: probes against the Storybook. The kernel primitive story was not checked in the browser, and no row needs it in this task. The DS-vs-lab rows (including the `0`,`5` row) belong to Task 6.

## Rulings

- Ruling: the segment slot takes `{ type: EditableType }`, and `literal` takes `{ index? }` — why: one editable segment per type, and literals are positional — cost if wrong: Task 6 would need a prop rename.
- Ruling: `segments` and `description` are derived in `sync` (they are in the selector's state) and are also api getters — why: the consumer renders the segment text and the description itself, and `sync` sees this render's options, the controlled value included. Results are cached per stored state × options object — cost if wrong: none; another derived field would follow the same path.
- Ruling: `state.segments[].text` has `segmentText` already applied, and `aria-valuetext` is built from the numeric value, not from the text shown — why: DS shows `Jan` or an unpadded day while react-aria reads `01 – January` / `05` — cost: none.
- Ruling: the DateInputState type adds `fieldsFor`, `kind`, `format` and the flags to the brief's list — why: this is UI SDK's `fieldsFor` snap-back mechanism, and attrs need the format — cost: none.
- Ruling: `SegmentContext` is split into `SegmentContext` (attrs, pure) and `SegmentKeyContext` (keys: `el`, `order`, `step`, `toEnd`, `pageStep`). `SegmentHandlers` gains `order()` — why: render-time attrs must not carry DOM lists, and the unmount refocus in `bindSegment` needs the neighbours. The key context names `el` because `event.currentTarget` of a React-delegated native event is the root container — cost: Task 15 builds these two contexts.
- Ruling: segment `pointerdown` / `mousedown` are not stopped. Instead, the root's mousedown ignores presses inside a segment — why: a native `stopPropagation` would also block document bubbling listeners (outside press, analytics). It has the same effect as react-aria's synthetic stop — cost: a consumer's group handler sees segment presses.
- Ruling: Backspace / Delete are handled on the native keydown inside `bindSegment` (and also on `deleteContent*`) — why: react-aria handles them on keydown because WebKit sends no beforeinput — cost: none.
- Ruling: a non-digit typed into a numeric segment closes the buffer (commit) without moving on, and only the dayPeriod segment takes letters — why: the brief says "closed by … a non-digit", and react-aria ignores separators — cost: none.
- Ruling: the root export is `dateInputLabelOf` instead of `labelOf` — why: the root already exports typeahead's `labelOf` (a duplicate export breaks the build) — cost: Task 6 imports the renamed name, or does not need it (the kernel sets `aria-label` itself).
- Ruling: `DateInputApi` and `DateInputInternals` are exported (the `OtpInputApi` precedent) — why: the React parts' `d.ts` must name the api type (TS4023 otherwise) — cost: none.
- Ruling: the `clear(reason = 'clear-press')` and `setValue(v, reason = 'imperative')` defaults — why: the brief makes `clear()` report `clear-press`, and Task 8 passes `item-press` — cost: none.
- Ruling: the story is named `DateOnly` instead of `Date` (it would shadow the global), and it uses a `DateSegments` render component — why: rendering parts from the root's state needs a hook below the root. It is a renderer, not a wrapper around the subject — cost: none.
- Ruling: the commit header says "segment model" instead of "segment binding" — why: the brief's header is 102 characters and commitlint caps it at 100 — cost: wording only.

## Concerns

- The ru-RU primitive story passes `locale='ru-RU'`, because the kernel follows the user's language (`navigator.languages`), not the page `lang`. The `lang` decorators are informative only. A Storybook viewer in an `en-US` browser sees the `DateOnly` stories in English whatever the `lang`.
- RTL arrow mirroring (`getComputedStyle(el).direction`) has no jsdom test, because jsdom computes no inherited `direction`. The Task 6/16 probes should check it.
- On a whole-root unmount while a segment is focused, the release focuses a sibling that is also unmounting (react-aria does the same). Focus then ends on `<body>`, as it would anyway.

## Fix round 1

1. Impossible complete date emitted `null` (dateInputPrimitive.ts `edit`) — fixed.
   `edit` now holds the fields (no `change`) when every field of `typesOf(format)` is filled but
   `valueOfFields` is `null`, keyed to the current value so the shown fields survive; the blur
   `finish(…, constrain)` path then constrains and emits once.
   Tests (DateInput.test.tsx, oracle rows block): "typing month 02 over 31 Jan holds 02/31 until
   blur, then emits 28 Feb once" and "ArrowUp on the month of 31 Jan holds …" — each asserts no
   emit while 02/31 is shown, then exactly `[['2026-02-28','input-change']]` after focus leaves the
   group (Tab only moves to the day segment, so the tests blur via a button click).

Gates: behaviors `npx rstest run src` 102 files / 2026 tests pass; `tsc --noEmit` clean; biome
clean on dateInput; DS `npx rstest run src/lab` 55 files / 2015 tests pass.
