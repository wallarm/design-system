# Task 18 report: file input text and empty loader results (B2, B3)

## Built
- `packages/behaviors/src/primitives/nativeField/nativeFieldPrimitive.ts`: `setValue` returns `false` without touching store or element for `type="file"` and non-empty text (1b357fa7, R287 comment). `setValue('')` still accepted.
- `packages/behaviors/src/behaviors/asyncOptions.ts`: `result?.items ?? []` and `!!result?.hasMore` (91bea177, upstream comment kept). NOTICES line gains `fixes from 64223f12: 91bea177`; header stays 220c1a0 (R285).
- Tests: `src/react/useNativeField.test.tsx` — `setValue refuses text on a file input` (ours), `a file input takes no text, so a set fails and its value stays as it was` (port of 1b357fa7's core agent case). `src/behaviors/asyncOptions.test.ts` — `a loader that resolves to nothing leaves no items and stops loading` (port of 91bea177), `a loader that resolves nothing leaves the list idle and empty` (brief).

## TDD evidence
- Before implementation: 4 failed (TypeError reading `items` of null/undefined; InvalidStateError from jsdom on file input; agent message mismatch).
- After: 26/26 in the two files.

## Gates
- behaviors rstest: 160 files, 3046 tests passed.
- behaviors typecheck clean; build + check:types (189 .d.ts clean); compiler:audit 0 bailouts.
- biome on 4 changed files: clean.
- DS lab rstest: 68 files, 2558 passed; DS typecheck clean.
- No DS components/theme change (only packages/behaviors touched).

## Rulings
- Ruling: the ported 1b357fa7 agent case asserts our bridge's message ("takes files, and a step's text isn't one") instead of upstream's `didn't take: it is still ""` — why: our agent.ts already refuses a text step on a file input before reaching the primitive — cost if wrong: none; ok/values/snapshot/no-change assertions match upstream.
- Ruling: nativeFieldPrimitive.ts stays header-less (our own file); the 1b357fa7 guard is credited in a comment — cost if wrong: add a NOTICES line.

## Concerns
None.

## Fix round 1

Commit 92491ec0 `test(behaviors): move the ported file-input text case into the agent input-shape tests`.

1. Fixed. The UI SDK 1b357fa7 case 'a file input takes no text, so a set fails and its value stays as it was'
   moved from `packages/behaviors/src/react/useNativeField.test.tsx` into
   `packages/behaviors/src/agent/agentInputShape.test.tsx` (`text fields` describe), which already carries the
   64223f12 port header and whose THIRD_PARTY_NOTICES.md line names `packages/core/test/agent.test.ts` with a
   `useNativeField` input standing in. Added a `Photo` file input (data-testid `photo`) and a `watchers.change`
   restore in that file's `afterEach`. useNativeField.test.tsx keeps its own (non-ported) primitive-level file
   input test. No NOTICES change needed. A grep of `src` for `// UI SDK <sha>` markers finds no file without a
   port header.

Gates: behaviors `npx rstest run` 160 files / 3046 tests pass; `tsc --noEmit` clean; biome clean on `packages/behaviors/src`.
