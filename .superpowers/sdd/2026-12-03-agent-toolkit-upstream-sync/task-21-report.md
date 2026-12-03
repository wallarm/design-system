# Task 21 report: keyboard skips hidden and inert items (B6)

Upstream: f52f0494 (menu), 8636bcf7 (tabs). Commit: 02ff4982 `refactor(behaviors): skip hidden and inert items in keyboard navigation` (base 3cceb88f).

## Built
- `packages/behaviors/src/behaviors/rovingFocus.ts`: `keydown` builds its list with a local `reachable` (focusable, and the current row, a data-mode row with no element, or a `rendered` element). It covers arrows, Home/End, PageUp/PageDown, typeahead and a custom `move` (the `mounted` list comes from it), and also the "disabled item still focused" step-from count. Upstream's `rendered` one-liner was added at the bottom of the file.
- `packages/behaviors/src/primitives/menu/menuPrimitive.ts`: `enabled()` (used by the menu keys and by the open-time first/last highlight) leaves out items that aren't rendered while the content is rendered. This is upstream's `shownEntries`: a popup that isn't showing keeps everything. The file has its own `rendered` copy, as upstream has one in menu-api.ts.
- Tests: `Menu.test.tsx` has `ArrowDown and ArrowUp skip items the page hides` (upstream's title) and `End and Home skip items inside [inert]`. `Tabs.test.tsx` has `ArrowRight and ArrowLeft skip tabs the page hides` (upstream's title). `rovingFocus.test.tsx` has `ArrowDown skips a hidden toolbar button` (from the brief) and `End, Home and typeahead skip a button inside [inert]`.
- `packages/behaviors/THIRD_PARTY_NOTICES.md`: the menuPrimitive line gains `fixes from 64223f12: f52f0494`, and the rovingFocus `move` line gains `fixes from 64223f12: 8636bcf7`. New lines for Menu.test.tsx and Tabs.test.tsx are marked (at `64223f12`), and those files gained the 64223f12 header.
- Ledger: 4 rulings were added to progress.md.

## Test evidence
- Red: 5 new tests failed before the implementation (rovingFocus 2, Menu 2, Tabs 1).
- Green: `npx rstest run` in behaviors: 160 files, 3055 tests passed.
- `pnpm --filter @wallarm-org/behaviors typecheck`: clean. `build` + `check:types`: 189 .d.ts clean. `compiler:audit`: 0 bailouts.
- `pnpm biome check` on the 6 changed files: clean (it auto-formatted one JSX block).
- DS: `npx rstest run src/lab`: 68 files, 2558 tests passed. `pnpm --filter @wallarm-org/design-system typecheck`: exit 0.
- `git diff --stat 3cceb88f -- packages/design-system/src/components packages/design-system/src/theme`: empty.

## Rulings
- The hidden-item rule lives in `keydown`'s list (`reachable`), not in `focusable`. Why: the interface names only the keys, and `focusable` also decides the tab stop, `focus(key)` and `keys()`. Upstream likewise filters only the keys' list, and the focused item stays in that list (`tab === from`). Cost if wrong: a hidden item can still hold the tab stop, which upstream also allows.
- `rendered` is upstream's one-liner, copied into both files the way upstream does it. Without `checkVisibility` (jsdom has none) it only reads `[hidden]`. So the computed `display: none` case works in browsers but has no unit test. Cost if wrong: none, since every engine we ship to has `checkVisibility`.
- `rovingFocus.ts` and `menuPrimitive.ts` keep their 220c1a0 header and gain `fixes from 64223f12` (R285). Menu.test.tsx and Tabs.test.tsx (our own files) get the 64223f12 header and NOTICES lines for the one Playwright case each that was ported as a unit case (Task 19/20 precedent).
- R288 (b): DS (Zag `getElements`) keeps hidden items in reach and loses focus on them. DS renders no hidden menu item, tab, toolbar button, toggle or radio (the lab's only `hidden` is TabsIndicator, which is not a trigger), so nothing a DS user relies on changes.

## Concerns
- The display:none path is not unit-tested, because jsdom has no layout or checkVisibility. It could be pinned with a checkVisibility stub like the one in agentSecurity.test.tsx if wanted.
