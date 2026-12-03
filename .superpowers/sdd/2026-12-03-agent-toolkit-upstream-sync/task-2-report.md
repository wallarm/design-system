# Task 2 report: inert and `visibility: hidden` regions are out of reach (A2)

Commit: ee94a189 `refactor(behaviors): keep agents out of inert and hidden regions` (upstream fc65a638)

## What was built
- `packages/behaviors/src/agent/agent.ts`:
  - `visible = { visibilityProperty: true, checkVisibilityCSS: true }`, passed to `checkVisibility` in `isShown` and `buttonsOf`.
  - `isInert(parts)`: every shown part is inside `[inert]`. `isComponentDisabled` returns true for it, so an inert component reads `disabled: true, actions: []`, and every step on it is refused before `allow` is asked.
  - `reveal` skips a disabled or inert section holder, as upstream's second fc65a638 commit does, so a step naming nothing never opens an inert accordion.
  - A native field whose root is `input[type=file]` refuses a non-`File` `setValue` with "… takes files, and a step's text isn't one. Leave choosing a file to the person." (fc65a638's file-input half).
- `packages/behaviors/src/agent/agentSecurity.test.tsx` (new, 64223f12 header): ports `agent-security.test.ts` at 64223f12. It has the 5 per-component cases × 15 of our parts (`componentCases`), plus `the secret check held a value in every component that takes text or a number` (slider, number input, otp input, text field, password field), `a component hidden with visibility: hidden isn't on the page` (a `checkVisibility` stub that reads `display` up the tree and `visibility` when asked, restored in `finally`), and `a step's text isn't a file, so setValue refuses it`.
- `packages/behaviors/THIRD_PARTY_NOTICES.md`: the agent.ts line gains `fc65a638` in its fixes list, and a new marked line `(at \`64223f12\`)` names `agentSecurity.test.tsx`.
- Ledger: Task 2 section with interfaces, port map and rulings.

## Test evidence
- Red before the fix (old agent.ts, new tests): 17 failed / 61 passed. These are the 15 `takes nothing from an agent inside an inert region` cases, the visibility case and the file case.
- Mutation: with the `reveal` guard removed, `accordion > takes nothing … inert region` fails, so the guard is pinned.
- Green: `agentSecurity.test.tsx` 78/78 passed.
- Gates:
  - behaviors `npx rstest run`: 149 files / 2766 tests passed.
  - `typecheck`: clean.
  - `build` + `check:types`: 186 .d.ts clean.
  - `compiler:audit`: 0 bailouts.
  - biome: clean on changed files.
  - DS `npx rstest run src/lab`: 68 files / 2558 passed.
  - DS `typecheck`: exit 0.
  - `git diff 92a866ff -- packages/design-system/src/components packages/design-system/src/theme`: empty.

## Rulings
- Ruling: `onPage(el)` is not added. Why: upstream adds it in 9827083a, not fc65a638, nothing here calls it, and it would be dead code. Cost if wrong: the task porting 9827083a adds a 2-line helper.
- Ruling: the file refusal keys on the root being `input[type=file]` (native-field) and `setValue` only, and drops "removeFile and clear take the files it holds." Why: our `file-upload` primitive has `agent: {}`, so the plain field is the only agent-reachable file input, and it has no removeFile or clear. Cost if wrong: an agent-facing file-upload later adds `addFiles` and the sentence.
- Ruling: `componentCases` is a local table of 15 React parts, standing in for upstream's vanilla mount fixtures. Cost if wrong: add parts, and the canary list grows.
- Ruling: upstream's `takes` `Object.hasOwn` synonym fix is not ported. Why: our steps resolve explicit adapters through `adapterOf`, and `takes no method it inherits as an action` passes on every case. Cost if wrong: none observed.

## Concerns
- The dialog, menu, tree, date input and calendar parts are not in `componentCases`. The inert logic is generic (`isComponentDisabled`), but those parts are not exercised here.
- `agent.ts` keeps its 220c1a0 header. Its NOTICES line carries `fixes from 64223f12: cede51f3, fc65a638`, per R285.
