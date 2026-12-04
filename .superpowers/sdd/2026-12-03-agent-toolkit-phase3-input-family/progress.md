# Phase 3 (input family) progress ledger

## Task 0: Fuzzy ranking (L1-20, C15) — done

- Interfaces: `fuzzyScore(text, query): number`, `fuzzyFilter({ label, keywords? }, query): number` (root entry, `@experimental`, `src/text/fuzzy.ts`); internal `matchVersion(): number`, `startsWord(text, index): boolean` exported from `src/text/match.ts` (not from the root entry).
- Ruling: `match.ts` keeps its plain `220c1a0` header; `; fixes from 64223f12: … f409cea6` goes on its NOTICES line only — the brief said header too, but `noticesProblems` requires line 1 to equal the plain header exactly (and the behaviors CLAUDE.md says a cherry-pick "keeps its header") — cost if wrong: a one-line header edit plus a conventions-test change.
- Ruling: the upstream window test is ported whole into `fuzzy.test.ts`; the existing `matchRanges`-only copy in `match.test.ts` stays — cost if wrong: one duplicate assertion.
