# Task 26 report: window guard, linear locale tags, modal gutter, incremental virtualizer, scaled reveal (B13, B14)

Commit: d51d91b8 `refactor(behaviors): port the guard, locale, gutter, virtualizer and reveal fixes`

## What was built
- `packages/behaviors/src/text/match.ts` (1b184b44): `userFolder` adds the `languagechange` listener only when `typeof window.addEventListener === 'function'`.
- `packages/behaviors/src/text/locale.ts` (c0373e43): `toLocale` uses `tag.split(/[.@]/)[0]` instead of `/[.@].*$/` (quadratic on dots before a line break).
- `packages/behaviors/src/behaviors/modal.ts` (c8bb0c57): `freezeScroller` writes `--scrollbar-width` only when `gutter > 0`.
- `packages/behaviors/src/behaviors/virtualizer.ts` (19916579): `record` no longer sets `dirty`; it adds `change` to `starts[i]` for i > index and to `total`. The ponytail comment now says the full rebuild happens on a count change or reset.
- `packages/behaviors/src/behaviors/scrollToItem.ts` (cb87d505, R287): deltas are scaled by `offsetHeight / rect.height` (only past 0.5px of rounding), `// After UI SDK cb87d505` comment.
- `packages/behaviors/THIRD_PARTY_NOTICES.md`: `fixes from 64223f12:` on the match, locale, modal and virtualizer lines.

## Tests (TDD: each new case failed first)
- `match.test.ts` `text matching works with a global window that has no events` (red: TypeError window.addEventListener).
- `locale.test.ts` `a long locale tag parses in linear time` (red: ratio 64.07, run took 48s; green: under 20).
- `modal.test.ts` upstream's `a page without a scrollbar gutter never gets --scrollbar-width` and `a classic scrollbar's width is written for fixed elements, and removed on release`; our `overlay scrollbars` case now expects `''` instead of `'0px'`.
- `virtualizer.test.ts` `measure cost` describe: upstream's `measuring a row doesn't read every row's key again` (red: 100072 keys per measure) and `rows after a measured one move by its new size`.
- New `scrollToItem.test.ts`: an unscaled reveal (218) and `reveals an option inside a scaled ancestor, like a popup that scales in` (red: 208.05).

## Gates
- behaviors `npx rstest run`: 161 files, 3084 passed, 5 skipped.
- behaviors typecheck clean; build + check:types: 189 .d.ts clean; compiler:audit: 0 bailouts.
- biome check on the changed .ts files: clean.
- DS (after rebuild): `npx rstest run src/lab` 68 files, 2558 passed; DS typecheck clean.
- `git diff --stat 2bbfe227 -- packages/design-system/src/components packages/design-system/src/theme`: empty.

## Rulings
- Ruling: c8bb0c57 ported though Zag remove-scroll 1.43.3 always writes `--scrollbar-width` (0px with no gutter) — why: nothing in DS or the lab reads it, so nothing a person sees changes; `var(--scrollbar-width, 0px)` still works — cost if wrong: a consumer reading the var with no fallback under a lab modal on an overlay-scrollbar page gets the initial value.
- Ruling: scrollToItem.ts takes cb87d505 as an R287 comment (our file, no NOTICES); its test adapts upstream's list-reveal case to our bottom-edge reveal (option heights scaled too) — why: one expression in our file — cost if wrong: none.
- Ruling: c0373e43's token-input half and its backslash test are not ported — behaviors has no token input — cost if wrong: none.
- Ruling: match/locale/modal/virtualizer keep the 220c1a0 header with `fixes from 64223f12` NOTICES (R285); the match window case calls `rs.resetModules()` before its import since the file's static import already watched the real window — cost if wrong: none.

## Concerns
- The locale ratio test is quadratic-slow only on regression (about 48s on red); green it takes milliseconds.
- The progress.md commit also carries the orchestrator's uncommitted Task 25 completion lines, which were in the working tree at start.
