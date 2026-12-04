# Task 18 report: Trigger match (L2-05 port)

## Built
- `packages/behaviors/src/primitives/triggerMenu/triggerMatch.ts`: a port of UI SDK `components/trigger-menu/trigger-match.ts` at 64223f12. It exports `TriggerBoundary`, `TriggerRule`, `TriggerMatch`, `DismissedMatch`, `findTriggerMatch`, `isAtBoundary`, `isValidQuery`, `lookBehind`, `mapDismissed` and `normalizeTriggerText`, with upstream's signatures and the default boundary `word`. The file is internal: no entry exports it yet, and Task 20 makes the rule types public.
- `packages/behaviors/src/primitives/triggerMenu/triggerMatch.test.ts`: a port of `test/trigger-match.test.ts` with upstream's titles. It has 41 tests, `each` rows included.
- `packages/behaviors/THIRD_PARTY_NOTICES.md`: one new line, marked (at `64223f12`).

## Deviations (each has an `Ours:` comment at the spot)
- `?? char`, `?? ''` and a guarded `rules[rule]` read, all for noUncheckedIndexedAccess. None of them ever applies, so behaviour is unchanged.
- `TextRange` is imported from `text/textEditor` (Task 13).
- Upstream's `@stable` tags became `@experimental` (R344).

## Evidence
- TDD: the test failed first (module missing), then 41 passed.
- Behaviors: 3830 tests passed, 21 skipped, 204 files. typecheck passed. build plus check:types passed (240 .d.ts clean). compiler:audit: 0 bailouts. docs:check: llms.txt 29 929 bytes, unchanged. Biome is clean on the changed files.
- DS: `src/lab` 2607 tests passed (71 files). DS typecheck passed. The DS components and theme show no diff.

## Rulings
- Ruling: isAtBoundary and normalizeTriggerText are exported as well, though the brief lists only four functions. Why: they are upstream's exports, and the ported test imports them. Cost if wrong: two exports to drop.

## Concerns
- llms.txt is at 29 929 of 30 000 bytes. Task 20 makes the trigger types public, so it needs a trim first.
