# Task 0 report — port-base switch in the notices-sync test (R285)

## Built
- `noticesProblems` now reads a port base per NOTICES line: a line containing ``(at `64223f12`)``
  wants `// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.`, any other line the
  `220c1a0` header. Messages: `missing`, `no header` (line 1 is neither header), `wrong header: <rel>
  (want <base>)`, `unlisted` (either header, no line names it), `conflicting base` (named by a marked
  and an unmarked line).
- `PORT_HEADER` replaced by `type PortBase`, `portHeader(base)`, `AT_HEAD` (module-private).
- NOTICES preamble rewritten: ported at `220c1a0`; marked lines ported/re-synced at `64223f12`; each
  header names its commit; `fixes from 64223f12: <shas>` names fixes taken into a 220c1a0 port.

## Files
- /Users/ilyapashkov/orca/workspaces/wallarm-design-system/feat-behaviors/packages/behaviors/src/conventions.test.ts
- /Users/ilyapashkov/orca/workspaces/wallarm-design-system/feat-behaviors/packages/behaviors/THIRD_PARTY_NOTICES.md
- ledger: .superpowers/sdd/2026-12-03-agent-toolkit-upstream-sync/progress.md (created; did not exist)

## TDD evidence
- Red: 5 new tests in `describe('noticesProblems')` failed (5 failed | 10 passed of 15).
- Green: `npx rstest run src/conventions.test.ts` 15/15; the real-repo test
  `THIRD_PARTY_NOTICES.md names every ported file…` unchanged and green.

## Gates
- `cd packages/behaviors && npx rstest run`: 146 files, 2670 tests passed.
- `pnpm --filter @wallarm-org/behaviors typecheck`: clean.
- build + `check:types`: 186 .d.ts files clean.
- `compiler:audit`: 187 files, 0 bailouts.
- `pnpm biome check` on changed files: clean (after `--write` format fix).
- DS lab tests/typecheck not run: no kernel, primitive, behavior, lab or DS file touched.

## Rulings
- Ruling: `conflicting base` replaces the header checks for that file (one message per file) — the
  brief's expected output for that case is exactly `['conflicting base: src/e.ts']` — cost if wrong:
  trivial split later.
- Ruling: `AT_HEAD` is matched anywhere on the line (the brief: "a line's base is 64223f12 when it
  contains AT_HEAD") — cost if wrong: a line that quotes the marker after ' from ' would flip base;
  none does.
- Ruling: created progress.md (absent at start) with the Task 0 interfaces for later tasks.

## Concerns
- None.
