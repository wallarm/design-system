# Task 14 report: token input model (L2-04 port)

## Built
- `packages/behaviors/src/primitives/tokenInput/tokenInputModel.ts`: port of UI SDK `components/token-input/token-input-model.ts` at 64223f12. Upstream names, comments and control flow kept; header line 1 is the 64223f12 port header. Exports upstream's list: `checkValue`, `defaultCodec`, `fromText`, `isToken`, `lineBoundary`, `normalizeValue`, `offsetOfToken`, `offsetText`, `removedTokens`, `replaceRange`, `sameValue`, `sliceValue`, `tokenAt`, `tokensOf`, `toLabel`, `toText`, `valueLength`, `wordBoundary`, `type TokenCodec`, `type TokenInputValue`. A token reads as U+FFFC in offsets. Internal: not exported from `src/index.ts` (Task 15 exports the public part).
- `Token`, `TextRange` come from `src/text/textEditor.ts` (Task 13).
- Deviations, each marked `Ours:`: `unescape` -> `unescapeText` (biome forbids shadowing the global); `?? ''` on indexed string/regex-group reads (noUncheckedIndexedAccess), same behavior. `@stable` -> `@experimental` (R344).
- `packages/behaviors/src/primitives/tokenInput/tokenInputModel.test.ts`: port of `test/token-input-model.test.ts`, all 24 titles upstream's (16 model/codec cases + 8 `createUndoStack` cases, run against `kernel/undoStack.ts`). Only adaptations: rstest imports, `toBeTypeOf('function')` -> `typeof ... toBe('function')`, typed list picks in the random round-trip.
- `packages/behaviors/THIRD_PARTY_NOTICES.md`: one line for both files, `(at \`64223f12\`)`.

## Test evidence
- RED: `npx rstest run src/primitives/tokenInput/tokenInputModel.test.ts` -> "Cannot find module './tokenInputModel'".
- GREEN: same file 24 passed.
- Behaviors full: 200 files, 3743 passed, 21 skipped.
- `typecheck` clean; `build` + `check:types` (234 .d.ts clean); `compiler:audit` 0 bailouts; `docs:check` llms.txt 29 665 bytes, 166 pages (unchanged, nothing exported yet).
- biome on changed files clean.
- DS: `npx rstest run src/lab` 70 files, 2606 passed; DS typecheck clean. No DS components/theme change.

## Rulings
- Ruling: export `offsetOfToken` too, though the brief's list omits it — the brief says "upstream's list unchanged" and the ported test imports it — cost if wrong: one export to drop.
- Ruling: upstream's `createUndoStack` cases from this test file are ported here, against `kernel/undoStack.ts` — port the file with its titles — cost if wrong: move 8 tests.
- Ruling: `unescapeText` rename and `?? ''` reads — gate-driven, behavior identical — cost if wrong: none.

## Concerns
- `llms.txt` is at 29 665 / 30 000 bytes; Task 15's exports will likely need a trim (already flagged in Task 13 review).
- `normalizeValue`'s id counter is module state (upstream's), shared across all token inputs on a page; fine for unique ids, noted for SSR id stability (same as upstream).
