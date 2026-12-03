# Task 0 report — public `usePart` and `useNearest` (L2-01, R301)

Commit: `e6836ade` `refactor(behaviors): make usePart and useNearest public for hand-written parts` (base `1b7cc2e3`).

## Built
- `$B/src/react/createParts.tsx`
  - internal `usePart` renamed `useSlot` (no behavior change).
  - `scopeOf(primitive)`: module `WeakMap<Primitive, { Handle, Options, Scope }>`, contexts made on first use.
  - every generated `Root` also provides its handle and options into `scopeOf(primitive)` and resets `Scope` to empty.
  - generated parts and `useRoot` resolve their own set's Root first, else the nearest Root of the primitive (`useOwner`).
  - generated parts' inherited-prop scope is the per-primitive `Scope` (was per `createParts` call).
  - public `useNearest(primitive)` and `usePart(target, slot, slotProps = {}, props = {}, tag = 'div')`: target = primitive → nearest handle, else throws `WDS-B026`; target = handle → used directly and provided (Handle/Options, reset Scope; `TestIdProvider` for `root`) to the parts inside. Unknown slot throws `WDS-B020`. Inherits `slotProps` from the scope; scope slots provide their props as a generated Part does. DEV: a consumer `role` other than the slot's static `role` warns `WDS-B028` once per part and role.
- `$B/src/react/index.ts`: exports `usePart`, `useNearest`.
- `$B/src/kernel/dev.ts`: `'WDS-B028': "A hand-written part sets a role other than its slot's."`
- `$B/src/primitives/listbox/listboxPrimitive.ts`: item text/description/indicator take `value` from the enclosing item (`from: 'item'`); `look` takes `{ disabled?: boolean }`.
- `$B/src/react/usePart.test.tsx` (64223f12 port header): ports of `compose-popover.test.tsx` (2), `slot-events.test.tsx` (1), the `usePart` cases of `concurrent.test.tsx` (2), plus the 5 R301 cases from the brief.
- `$B/THIRD_PARTY_NOTICES.md`: line for the test file `(at \`64223f12\`)`.

## Test evidence
- `npx rstest run src/react/usePart.test.tsx`: 10 passed.
- `cd packages/behaviors && npx rstest run`: 162 files, 3153 passed, 18 skipped (all existing createParts / inheritance / Listbox tests unchanged).
- `pnpm --filter @wallarm-org/behaviors typecheck`: clean.
- `build` + `check:types`: 190 .d.ts files clean.
- `compiler:audit`: 191 files, 66 compiled, 0 bailouts.
- `pnpm biome check` on changed files: clean.
- DS: `npx rstest run src/lab` 68 files, 2558 passed; `pnpm --filter @wallarm-org/design-system typecheck` clean.
- TDD note: Step 2's expected failure (`usePart` not exported) was by construction; the implementation was written before the test file was run. The two R301 cases that failed on first run (indicator inheritance, `useNearest` keys) drove the listbox `from` change and the test re-render.

## Rulings
- Ruling: generated parts share the per-primitive `Scope` context and each Root resets it — the brief's inherited-indicator case can't work with a per-set scope; the reset also fixes Phase 1 Task 2's minor (a nested Root inheriting the outer item) — cost if wrong: set A's part inside set B's item inherits B's item props (only undefined props).
- Ruling: generated parts and `useRoot` fall back to the nearest Root of the primitive when their own set has none — upstream's compose-popover recipe (generated item under a `usePart` root) works; own-set isolation pinned by test — cost if wrong: drop the fallback in `useOwner`.
- Ruling: listbox item text/description/indicator declare `value: { kind: 'string', from: 'item' }` — no shipped primitive used `from`; fills only an undefined `value` — cost if wrong: revert three lines.
- Ruling: indicator inheritance asserted via `data-state="checked"`, not `data-selected` — listbox item parts never emit `data-selected` (Ark parity) — cost if wrong: none.
- Ruling: `useNearest` test re-renders once before reading `roving.keys()` — options register in ref callbacks after the first render — cost if wrong: none.
- Ruling: WDS-B028 warns once per `Part:role` (module Set), only for slots with a static `role` — cost if wrong: dynamic `attrs().role` slots unchecked.
- Ruling: ledger at `.superpowers/sdd/2026-12-03-agent-toolkit-phase2-headless-recipes-docs/progress.md` (created; the brief's `…-phase2/progress.md` folder doesn't exist) — cost if wrong: move a file.
- Upstream's `render` prop on `usePart` is not ported (we have `asChild`); the compose-popover port renders the picker root as a `div` around our `PopoverRoot`.

## Concerns
- `usePart`'s `slot` is `string` and `slotProps` is `Record<string, unknown>` (the brief's signature), so a typo'd slot is caught only at runtime (`WDS-B020`). Typed slot names/props would need `Slots` on the target type; left for a later task if wanted.
- `scopeOf` lazily writes a module WeakMap during render (idempotent cache, as upstream); compiler audit is clean.
- The pre-existing unrelated modification in `.superpowers/sdd/2026-12-03-agent-toolkit-upstream-sync/progress.md` was left untouched and uncommitted.
