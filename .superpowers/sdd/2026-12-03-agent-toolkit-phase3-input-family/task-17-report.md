# Task 17 report: typed filter tokens (L2-04, ours)

## Built
- `packages/behaviors/src/primitives/tokenInput/filterTokens.ts` (ours, not a port; no UI SDK header or NOTICES line): `FieldType`, `FilterField`, `FilterTokenParts`, `filterToken`, `filterTokenParts`, `filterTokenProblems`, `filterCodec`, all `@experimental`, exported from the root entry (`src/index.ts`).
- `filterCodec(fields)`: R341 grammar (`field:value`, `!=`, `>=`, `<=`, `>`, `<`; quoted `"…"` with `\"`/`\\`). A word tokenizes only at the text start or after whitespace, only for a listed field and an operator that field takes; anything else stays text. Text runs and non-filter tokens go through `defaultCodec` (`parse`, `format`, `escape`). One forward scan per word, no regex backtracking; a quoted value that runs off the end is remembered (`scan.unclosed`), so later quotes can't rescan (linear, c0373e43; pinned by `many unclosed quotes parse in linear time`).
- `filterTokenProblems`: the brief's exact messages; `filterToken` sets `status: 'unresolved'` when there are any.
- Story `Filters` in `packages/design-system/src/lab/primitives/TokenInput.stories.tsx` (filter codec, an unresolved `Code > abc` token ringed via `data-unresolved`, the codec text shown in an `<output>`).

## Tests
- `packages/behaviors/src/primitives/tokenInput/filterTokens.test.ts`: 11 (Review Focus 3 test verbatim; operator not taken stays text; quote round-trip; per-type operators and `=`-prefixed value quoting; unclosed quote / bare operator / mid-word stays text; default-codec tokens; each problem message; strictValues false; labels; non-filter parts null; linear time). Failed first (module missing), then green.
- `packages/design-system/src/lab/FilterInput/filterTokensFit.test.ts`: 1 (`DS FilterInput conditions map onto filter tokens and back`; DS `FieldMetadata[]` assigned to `readonly FilterField[]`).
- Gates: behaviors 203 files, 3789 passed / 21 skipped; typecheck green; build + check:types 239 clean; compiler:audit 0 bailouts; docs:check green (llms.txt 29 929 / 30 000); biome clean on changed files; DS `src/lab` 71 files, 2607 passed; DS typecheck green; no diff under DS components/theme.

## Rulings
- Ruling: `validate` returns `true` for an invalid value and replaces the type and options checks — why: that is DS `FieldMetadata.validate`'s contract (`lib/validation.ts` `getInvalidValueIndices`), and a DS field must be assignable with the same meaning — cost if wrong: one negation.
- Ruling: options compare case-insensitively and the type checks trim, as DS `isValidFieldValue`/`isValueOfType`; `date` uses `isISODate` (stricter than DS's `Date` parse and presets) as the brief says — cost if wrong: one check per type.
- Ruling: an operator problem and a value problem are both reported (unknown field alone short-circuits) — cost if wrong: none.
- Ruling: a value is quoted when empty, when it has whitespace or `"`, or when it starts with `=` (so `code>"=1"` doesn't read back as `>=`) — cost if wrong: one regex.
- Ruling: a word tokenizes only at the start or after whitespace (`xstatus:active` stays text), and a closing quote must be followed by whitespace or the end — cost if wrong: none.
- Ruling: plain text that looks like a filter (`status:active` typed as text) is not escaped by `toText`; it reads back as a token — no escape syntax in R341 — cost if wrong: an escape rule in the codec.

## Concerns
- llms.txt at 29 929 / 30 000 bytes: the next task adding a module will need a trim.
- Storybook :6007 was down, so the `Filters` story was checked by typecheck only.
