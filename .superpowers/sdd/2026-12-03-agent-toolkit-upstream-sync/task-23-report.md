# Task 23 report: number and date parsing (B8)

Commit: 01ed710e `refactor(behaviors): parse IME digits and plural units and refuse groups after the decimal`

## Built
- `packages/behaviors/src/text/number.ts`: `symbolsOf` samples upstream's plural set `[-12345.6, 12345.6, 0, 1, 2, 3, 5, 11, 21, 22, 1.5, 0.1]` (b67d81d2), so every plural form of a long unit/currency name is stripped. Word map (Arabic/Hebrew) skipped (D10).
- `packages/behaviors/src/date/parse.ts`: `toLatinDigits` folds full-width digits with NFKC (e844918d).
- Tests: `number.test.ts` +2 active (`reads the full-width digits East Asian input methods commit`, `a long unit or currency name reads back in every plural form` incl. ru "2 дня" → 2, "5 дней" → 5), +2 `it.skip` (`rejects a group separator after the decimal one`, full-width period/comma/minus). `parse.test.ts` +1 (`reads the full-width digits East Asian input methods commit`).
- NOTICES: date and number lines gain `fixes from 64223f12: …`; headers stay 220c1a0 (R285).

## DS check (R288), Zag 1.43.3 / @internationalized/number 3.6.7 probe (node script in scratchpad, not committed)
| text | locale | Zag | decision |
|---|---|---|---|
| "1.5,3" / "1,234.98,7654" / "1,5.3" | en-US / en-US / de-DE | 1.53 / 1234.987654 / 1.53; partial "1.5," true | e7f240f2 skipped |
| "１２" | ja-JP, en-US | 12 | already 12 here (fullwide fallback); test active |
| "１２．５", "１，２３４", "－１２" | ja-JP, zh-CN | NaN | number fold skipped |
| "￥１２" JPY | ja-JP | 12 | active |
| ru/pl km long 1,2,5,21/22,50,1.5; lt EUR name 2; ru day 2,5 | | all read back | ported |

## Evidence
- Red: number plural test and date full-width test failed before the change (2 failed, 37 passed, 2 skipped).
- behaviors `npx rstest run`: 160 files, 3071 passed, 2 skipped.
- behaviors typecheck clean; build + check:types (189 .d.ts clean); compiler:audit 0 bailouts; biome clean on 4 changed files.
- DS `npx rstest run src/lab`: 68 files, 2558 passed. DS typecheck exit 0.
- `git diff --stat 9a4c203a -- packages/design-system/src/components packages/design-system/src/theme`: empty.

## Rulings
- Ruling: e7f240f2 number half not ported (it.skip) — Zag reads "1.5,3" as 1.53 and accepts "1.5," typing — cost if wrong: none; swap backlog row.
- Ruling: e844918d number fold not ported; digits case passes already, punctuation cases it.skip — Zag gives NaN for them — cost if wrong: none; swap backlog row.
- Ruling: e844918d date half only in `date/parse.ts`; segment `adopt` NFKC and `compositionend` not ported — brief's Files; lab parseDate runs only on paste, an added feature DS lacks — cost if wrong: IME full-width digits in a lab date segment are not read.
- Ruling: b67d81d2 only the plural samples; word map, formatNumber word sign, formatNumberRange negatives, number-input readFormat left out — D10; Zag reads all ru/pl/lt forms — cost if wrong: none for en/ru.
- Ruling: headers stay 220c1a0, NOTICES gain fixes lists (R285).

## Concerns
- The commit subject is the brief's verbatim text but the group-after-decimal half was skipped by R288; the body says so.
