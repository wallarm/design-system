# Task 11 report: Generic find, press and snapshot fixes (A14)

## What was built
Ported upstream 4e529d21, b003f2a6, 85ff8591, b8abeb63, 56a7c939, 1869178b, 855bc7fd, 38efb100, 0d77e539 and the non-shadow half of 99457028 onto the behaviors agent bridge.

- `packages/behaviors/src/kernel/order.ts` (new, 64223f12 header): `isAfter`, `documentOrder`, `inDocumentOrder` (`@internal`; `createOrder` skipped; indexed reads go through a local `at()` for `noUncheckedIndexedAccess`).
- `packages/behaviors/src/agent/agent.ts`:
  - `ownButton` takes `a[href]` roots; `pressing.match` adds the component's own button to the buttons a press text can name.
  - `find(ref, action?, text?)`: an open popup no longer beats an exact label among mixed matches; a Button and the popups it solely triggers are one button (press with no text / its own text → the Button, with a popup's button text → that popup); the ambiguity error adds the "A page tells them apart …" hint. `shows`, `reveal` and `act` pass the press text.
  - Page order: `renderedItems` uses `inDocumentOrder`, `buttonsOf` and `triggersOf` sort by `documentOrder`, `scan` records `entry.listed` and returns components in page order, `leftPage()` lists off-page components by where they were (then by ref) in `snapshot`, `query` and act values.
  - Exit (855bc7fd, ours): `isExiting`/`partShown` — an overlay's `content`, `positioner` or `backdrop` part is not shown while its store reads `open === false && mounted === true`; used in `scan`.
- `packages/behaviors/src/agent/registry.ts`: `Entry.listed`, module-local `leftFrom` set by `retire`, `headerRow` keeps a table header row out of `rowOf`.
- `packages/behaviors/THIRD_PARTY_NOTICES.md`: agent.ts line + nine shas, registry line + 1869178b, 38efb100, two new `(at \`64223f12\`)` lines (order.ts, agentPageOrder.test.tsx).

## Tests
- New `packages/behaviors/src/agent/agentPageOrder.test.tsx` (7 tests): trigger order, nested page order, press on a button inside a dialog trigger, tabs replaced in order, open menu buttons in order, nested components leave in order, controls leaving together in order.
- `packages/behaviors/src/agent/act.test.tsx`: +7 tests (own text, link button, Button+tooltip+menu, Button+dialog press text, open vs exact label, table header row, `an exiting popup's content is not shown, a closed trigger is`); 2 assertions updated for the hint (56a7c939); the test `button` primitive moved to module level.
- Red before implementation: 4 of 7 in agentPageOrder (2 passed already: nested components leaving and controls leaving together — React already unbinds them in page order), 8 failing in act.test.tsx (6 new + 2 updated messages), exiting test failed at the snapshot after close.
- Gates (all green): behaviors `npx rstest run` 156 files / 2867 tests (one run had a timing flake in `primitives/overlaySettle.test.tsx`, unrelated, passed 3/3 alone and in the next full run); behaviors typecheck clean; build + check:types (189 .d.ts clean); compiler:audit 0 bailouts; biome clean on changed files; DS `npx rstest run src/lab` 68 files / 2558 tests; DS typecheck clean. No DS component/theme files touched.

## Rulings
- Ruling: the exit covers an overlay's `content`, `positioner` and `backdrop` parts, not `content` alone — why: the positioner is present while mounted and holds the content, so with `content` alone the brief's own exiting-Popover case stays listed — cost if wrong: an overlay's positioner/backdrop stops counting a frame early; triggers and ancestor checks unchanged.
- Ruling: upstream's `data-ending-style` case (a component inside an exiting popup) is not ported — why: the brief forbids an ancestor check and we have no attribute marker — cost if wrong: an agent can see a closing menu's inner components for the exit animation's length.
- Ruling: `Entry.listed` is an optional field on the shared realm entry; `leftFrom` is module-local — why: no new realm key is allowed in this task — cost if wrong: off-page components retired by another copy's registry sort by ref.
- Ruling: stand-ins — open Popover for upstream's open collapsible (b8abeb63); `asChild` for upstream's multi-bound element; a portal makes a trigger bind after one it precedes; the vue collapsible case and the react `closed` entry assertion (Task 12) are skipped; nested-order test reads labels only.
- Ruling: `agent.ts`/`registry.ts` keep their 220c1a0 headers (fixes appended to their NOTICES lines).

## Concerns
- `subscribe`'s hidden filter and `isInert` still use plain `isShown` (no exit check); upstream's `isShown` covered them via the attribute. Low impact.
- `Entry.listed` is written on every scan to the realm-shared entry; harmless but technically extends the shared object.
