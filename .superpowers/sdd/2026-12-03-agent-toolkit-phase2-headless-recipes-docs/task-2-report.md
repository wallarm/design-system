# Task 2 report — Shortcut registry (L1-09, C1)

Commit: 3fa04c05 `refactor(behaviors): port the layer-scoped shortcut registry` (base 8a996c24).

## What was built
- `packages/behaviors/src/behaviors/shortcuts.ts` (new, header 64223f12): port of UI SDK `foundation/shortcuts/{create-shortcuts,shortcut-order,shortcuts}.ts` plus `bindPartShortcut` from `shortcut-slot.ts`. R303 seams: a layer's order is `index() + 1` via `layerOf` (page 0); `topBlocking`/`escapesLayerAbove` read `layerFlags`; persistent via `persistentLayers()`; no `inPopup` (ponytail comment naming keepMounted R257a). `owner` option reported by `list()`. Duplicate warns `WDS-B060` through `devWarn` (never throws). Shared instance at `Symbol.for('wds.shortcuts@1')`.
- `packages/behaviors/src/behaviors/shortcut.ts`: re-synced platform half at 64223f12 (header flipped): `setPlatform`, override-aware `isApple`, `initialApple`, `adoptPlatform`, public `ariaKeyshortcuts`/`formatShortcut` (Apple modifier order, LTR isolate, first of several), multi-key `matchedShortcut`/`matchesShortcut`, `hasCommandModifier`. Kept local: `matchesKey` public with the B1 guard and `name` normalization; `bindShortcut` unchanged (lab SearchModal parity). Fixes an old bug: `ariaKeyshortcuts('')` used to yield `"undefined"`.
- `layers.ts`: internal `layerFlags(layer)` (not exported from the index).
- `kernel/dev.ts`: `WDS-B060`. `index.ts`: new public exports. `testing/index.ts`: `setPlatform`.
- `THIRD_PARTY_NOTICES.md`: `shortcut.ts` line flipped to `(at \`64223f12\`)` (its test keeps the 220c1a0 line with its fixes), new line for `shortcuts.ts`/`shortcuts.test.ts`.

## Tests
- `shortcuts.test.ts`: 28 pass + 1 skip — ports of upstream shortcuts (format + manager), shortcut-keys, shortcut-repeat, shortcut-escape-layer (via our `pushLayer`); `it.skip` for "a shortcut that belongs to a closed popup still in the page doesn't run" (R303 reason); ours: two copies share one registry / page shortcut pauses under the other copy's modal (Review Focus 1), letter quiet in a field while mod+k runs, duplicate warns WDS-B060 and newest wins, list reports owner, formatShortcut Apple order.
- `layers.test.ts`: + "layerFlags reads modal and escape from a layer's options".
- Mutation check: making `topBlocking` ignore modals fails the two-copies test (only it, after moving cleanup to afterEach).

## Gates
- behaviors `npx rstest run`: 165 files, 3210 passed, 19 skipped.
- behaviors typecheck clean; build + check:types (193 .d.ts clean); compiler:audit 0 bailouts.
- biome on changed files: clean (0 warnings).
- DS: `npx rstest run src/lab` 68 files, 2559 passed; DS typecheck clean. No `src/components` touched.

## Rulings
- Ruling: `bindPartShortcut`, `shortcutOrder`, `isShortcutAllowed` and `isTypingIn` live in `$B/src/behaviors/shortcuts.ts` (internal, not in any index); `adoptPlatform`, `initialApple`, `matchedShortcut`, `hasCommandModifier` and `setPlatform` in `shortcut.ts` — the brief names shortcut.ts for the platform helpers and puts the registry in one file — cost if wrong: move exports.
- Ruling: the public `isApple` now honours `setPlatform` (as upstream), and `matchesShortcut` accepts several space-separated shortcuts — re-sync at 64223f12; existing matchesShortcut tests stay green — cost if wrong: a caller passing a key containing whitespace gets multi-key matching.
- Ruling: `escapesLayerAbove` reads `topLayer()` with `layerFlags(top).takesEscape`, no same-document filter — our layers keydown listener runs in capture and already prevents an Escape a layer takes, so the check only matters for a layer that does not prevent it — cost if wrong: an iframe layer stack could swallow a page Escape shortcut.
- Ruling: `exposeShortcuts` (`__WDS__.shortcuts()`) is not ported — not in the brief; `shortcuts.list()` covers it — cost if wrong: add one line to dev.ts.
- Ruling: setPlatform is per package copy (module state, as upstream); the shared registry uses the isApple of the copy that created it — cost if wrong: a test calling copy B setPlatform does not change matching; move the override into the realm record under a new key.

## Concerns
- The public `isApple`/`matchesShortcut` behaviour widened slightly (override, multi-key); no existing test changed.
- `setPlatform` is per copy (see ruling); Task 3 tests that use `setPlatform` in one copy are fine.
- Interfaces chosen as `type` aliases per the brief (coding standard prefers interface for props; `Shortcuts` is an interface).
