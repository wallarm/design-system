# Agent toolkit upstream sync (UI SDK 64223f12) — progress ledger

## Task 0: Port-base switch in the notices-sync test (R285) — DONE

- `packages/behaviors/src/conventions.test.ts` (module-private): `type PortBase = '220c1a0' | '64223f12'`,
  `portHeader(base)`, `AT_HEAD = '(at \`64223f12\`)'`, `noticesProblems(pkgRoot)` with messages
  `missing: <rel>`, `no header: <rel>`, `wrong header: <rel> (want <base>)`, `unlisted: <rel>`,
  `conflicting base: <rel>`. A NOTICES line holding `AT_HEAD` (anywhere on the line) wants the
  `64223f12` header on every file it names; any other line wants `220c1a0`.
- `packages/behaviors/THIRD_PARTY_NOTICES.md` preamble names both bases, the `(at \`64223f12\`)`
  marker and `fixes from 64223f12: <shas>`.
- Later tasks: to re-sync a file, change its header to `portHeader('64223f12')` and add the marker to
  every NOTICES line naming it (a file named by one marked and one unmarked line fails as
  `conflicting base`).
- Ruling: `conflicting base` is reported instead of (not alongside) `no header` / `wrong header` for
  that file — one actionable message per file — cost if wrong: a later task sees one message where it
  expected two; trivial to split.
