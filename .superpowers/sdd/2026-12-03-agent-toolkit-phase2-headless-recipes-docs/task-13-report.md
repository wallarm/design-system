# Task 13 report: custom-components styles guideline

Commit: cca7a711 `docs(design-system): add the custom-components styles guideline`

## Built
- `packages/design-system/src/guidelines/foundations/custom-components.md` (kind foundation, slug `foundations/custom-components`, order 70, `components: []`): Setup (theme imports, `tw-animate-css`, `layer.css` first, theme `@source` of DS dist, library `styles.css` with `@source "./"`, MF remote needs `@source inline(...)` in host, no dynamic class names), recipes-by-role table (all 36 runtime recipe names + `cn`), Rules (Sizes, State attributes, Contrast, Don'ts), one tsx example importing from `@wallarm-org/design-system/recipes`, Reference linking the six foundations.
- `packages/design-system/scripts/metadata/__tests__/parse-guidelines.test.ts`: `custom-components is a foundation under budget whose recipe names all exist` and `custom-components has the four foundation sections`.

## Evidence
- RED: both new tests failed (ENOENT) before the guideline existed.
- GREEN: parse-guidelines.test.ts 24/24 (incl. "validates the real guidelines directory").
- `generate-metadata`: exit 0, Guidelines 27, Recipes 37 (word budget enforced; ~515 prose words).
- DS `npx rstest run src/lab`: 70 files, 2606 passed. DS typecheck exit 0.
- Behaviors (untouched): rstest 176 files, 3407 passed / 20 skipped; typecheck 0; build + check:types "204 .d.ts files clean"; compiler:audit clean.
- biome on changed TS file clean. No fixture counts changed.

## Rulings
- Ruling: Sizes line says 24/28/32/36 = small/inline-edit/medium/default and adds "(buttons call 36 `large`)" — buttonBaseRecipe's size key for 36px is `large`, inputs use `default`; stating only `default` would make an agent pass an invalid variant to buttons — cost if wrong: drop the parenthesis.
- Ruling: the guideline tells readers to import `@wallarm-org/behaviors/layer.css` though the file ships in Task 20 — the brief requires it and the guideline describes the end state of this phase — cost if wrong: Task 20 slips and the line points at a missing export until it lands.
- Ruling: `order: 70`, after focus (60) — the newest foundation and it builds on the others — cost if wrong: renumber.
- Ruling: the example is a set of class-string constants, not a full behaviors component — avoids pinning behaviors part APIs in a DS guideline that the doc tests can't typecheck — cost if wrong: replace with a rendered component later.

## Concerns
- None blocking. The recipe-name test reads names via regex on backticked `…Recipe`/`…Classes` spans; a recipe named in prose without backticks is unchecked.
