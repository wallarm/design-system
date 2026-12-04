# Task 13 report: caret, text-editor adapter and undo stack (L1-21)

## Built
- `packages/behaviors/src/text/caret.ts` (port of `foundation/text/caret.ts` at 64223f12): `createCaretRects`, `textDiff`, `insertText`, `textFieldAdapter`. Deviations (`Ours:`): upstream's `platform/platform.ts` `activeElement` inlined (no platform module here); `readInput` checks composition through `isComposing` from `kernel/events.ts`. `@stable` -> `@experimental` (R344); `createCaretRects`, `textDiff`, `insertText` comments became TSDoc headers (docs:check). Empty `catch {}` got a comment (biome).
- `packages/behaviors/src/text/textEditor.ts` (types only, verbatim): `TextEditorAdapter`, `Token`, `TokenInsert`, `TextRange`, `TextRect`, `EditorChange`, `EditorReplaceOptions`.
- `packages/behaviors/src/kernel/undoStack.ts` (verbatim): `createUndoStack`, `UndoStackOptions` (record/seal/undo/redo/canUndo/canRedo/map/reset).
- Exported from the root entry (`src/index.ts`); two lines in `THIRD_PARTY_NOTICES.md` (at `64223f12`). The bridge does not use them yet (R346).

## Tests (TDD: red first — 2 files failed, modules missing; then green)
- `src/text/caret.test.ts` (5): upstream `a committed composition reports the whole commit, as Chrome fires no input after it`, `an edit whose input event a listener stops is read later, still as a program's`; ours `replace puts the caret after the insertion`, `a program's edit reports user false`, `textDiff finds the one edit`. Shadow-root test skipped (D12).
- `src/kernel/undoStack.test.ts` (3): upstream `undo and redo walk the recorded states, and mod+z matches per platform`; ours `records of one group within groupDelay join one entry` (explicit `time`), `limit caps the stack`.

## Gates
- behaviors rstest: 199 files, 3719 passed / 21 skipped.
- behaviors typecheck clean; build + check:types (233 .d.ts clean); compiler:audit 0 bailouts; docs:check (llms.txt 29665 bytes, 166 pages); biome clean on changed files.
- DS `src/lab`: 70 files, 2606 passed; DS typecheck green. No diff under DS components/theme.

## Rulings
- Ruling: `textDiff` keeps upstream's non-null return — why: upstream never returns null and the narrower type is assignable to the brief's `| null` — cost if wrong: a caller adds a null check it doesn't need.
- Ruling: `createUndoStack` also returns upstream's `canUndo`/`canRedo` — why: "returning upstream's" and the ported test calls `canRedo` — cost if wrong: two methods to drop.
- Ruling: the stopped-input test restores the plain trust check at its end (`trustSent(new WeakSet())`, `Ours:`) — why: the swap is module state and would leak into later tests in the file — cost if wrong: none.

## Concerns
- `docs/llms.txt` is at 29 665 of 30 000 bytes; the next tasks' exports will push it over. Someone has to trim or compress llms.txt entries soon.
