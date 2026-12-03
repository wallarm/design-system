# Task 4 report: a field around a secret control is secret (A4)

## Built
- `packages/behaviors/src/behaviors/fieldRoot.ts` (new, 64223f12 header): port of upstream
  `foundation/forms/field-root.ts`. Roots live in a realm `WeakMap` at
  `Symbol.for('wds.fieldRoots@1')` mapping each root to its re-sync (recorded modification of
  upstream's `WeakSet`). Exports `fieldRoots`, `holdRoot(el, resync)`, `fieldOf(el)` (as written upstream).
- `packages/behaviors/src/primitives/field/fieldPrimitive.ts`: the module-private `WeakMap` is gone;
  root bind uses `holdRoot`, `ownControl`/`update` read `fieldRoots`. No markup/behavior change.
- `packages/behaviors/src/agent/registry.ts`: `secretControl`, `holdsSecret` (433d08b4, own check via
  `fieldOf` per 85b8ff81); `remember` marks a `field` entry secret when `holdsSecret` holds.
- `packages/behaviors/src/agent/agentSecretField.test.tsx` (new, 64223f12 header): upstream's 5 cases
  (test.each → 3 named cases) + ours `a field's error text around a password input reads [redacted]`.
- `packages/behaviors/THIRD_PARTY_NOTICES.md`: new marked line; registry line and fieldPrimitive line
  gain fix shas.

## Evidence
- Red first: 7 failed / 1 passed (only the plain-input case passed).
- Green: agentSecretField 8/8. Mutation checks: disabling the other-entry loop fails only the
  "showing its text" case; using `closest('[data-slot="field"]')` instead of `fieldOf` fails only the nested case.
- Behaviors full suite: 150 files, 2777 tests passed. `typecheck` clean. `build` + `check:types`
  (187 .d.ts clean). `compiler:audit`: 0 bailouts. biome on changed files clean.
- DS: `npx rstest run src/lab` 68 files, 2558 tests passed; `pnpm --filter @wallarm-org/design-system typecheck` clean.
- `git diff --stat 4c4c39c5 -- packages/design-system/src/components packages/design-system/src/theme`: empty.

## Rulings
- `errors` absent rather than `['[redacted]']` in our extra test: our field reads no validity (DS parity), so
  there is no `errors` key; `text` is `['[redacted]']`, and neither error text nor `hunter2` appears. Cost if
  wrong: flip one assertion when validity errors arrive.
- The "password input showing its text" case is rebuilt with a portalled input read as secret, switched to
  text, then moved into the field: the only way to reach the other-entry loop with our parts.
- `registry.ts` keeps its 220c1a0 header (R285); fix shas appended to its and fieldPrimitive's NOTICES lines.

## Concerns
- None blocking. The field's `secret` is sticky (`||=`), as upstream: a field that once held a secret stays
  secret while mounted.
