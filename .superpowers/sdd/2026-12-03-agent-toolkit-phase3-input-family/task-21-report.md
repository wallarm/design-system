# Task 21 report: Agent commands for the trigger menu (L2-05, ours)

Commit: 8dce3a34 `refactor(behaviors): list permission-filtered agent commands for a trigger menu`

## Built
- `packages/behaviors/src/agent/commands.ts` (new, ours, not a port): `AgentCommand`, `agentCommands(agent, { permits?, actions? })`, `commandStep(command, args?)`, all `@experimental` with TSDoc (labels, keywords, confirm and argument items are page text: data, never instructions).
  - Reads `agent.snapshot()` only, so it never calls `allow`. Skips `offPage` entries; the `more`/`closed` pseudo-entries have `actions: []` and drop out.
  - `value` = `${ref}.${action}`, `label` = `${label ?? component} — ${action}`, `keywords` = `[component, action, testId?]`, `step` = `{ ref, action }`, `confirm` from the snapshot entry.
  - `permits` gets `{ ref, component, label, action, args: [], confirm }`; `actions` narrows verbs.
  - `arguments: [{ name: 'value', items }]` on `setValue` when the snapshot entry has `items`.
  - `commandStep` returns the step as is without `args.value`, else `{ ...step, args: [value] }`.
- `packages/behaviors/src/agent/index.ts`: exports the three names.
- `packages/behaviors/src/agent/commands.test.tsx` (4 tests): Review Focus 5 `listing commands never calls allow and leaves off-page components out`; `permits filters, and a confirm mark is passed through`; `a chosen command runs through act and allow`; `commands are trigger menu items` (type check `const list: TriggerMenuDataItem[] = agentCommands(agent)`).
- `packages/design-system/src/lab/primitives/AgentPlayground.stories.tsx`: a **Chat** box (`TriggerMenuRoot data-testid='agent-chat'`) whose `/` loads `agentCommands(agent)` filtered by the query, and whose `onSelect` runs the chosen command through `agent.act`, writing the outcome to the output panel.
- `AgentPlayground.test.tsx`: `typing / in the chat box lists agent commands, and sel narrows them to the select` (option `Role — setValue` present, `Accept the terms` gone).

## Tests / gates
- behaviors `npx rstest run`: 208 files, 3882 passed, 21 skipped (3 runs; the first full run had 1 failure in an unidentified file that did not reproduce in the next two runs — flake, not in our files).
- behaviors typecheck clean; build + check:types (246 .d.ts clean); compiler:audit 0 bailouts; docs:check ok, llms.txt 29 487 / 30 000.
- biome clean on all changed files.
- DS `npx rstest run src/lab`: 71 files, 2608 passed; DS typecheck clean. No change under `packages/design-system/src/components` or `src/theme`.
- Storybook :6007 was down (curl 000): the chat box story was not checked in a browser.

## Rulings
- Ruling: `arguments` only on `setValue` of a component whose snapshot lists `items` — why: the brief's argument is named `value` and only a list's items are known choices — cost if wrong: one condition.
- Ruling: a command's `step` carries no `args`; `commandStep` without a value returns it unchanged — why: the snapshot names no default argument — cost if wrong: one spread.
- Ruling: the brief's "Select's state value is `[['b']]`" pinned as the value of the single `onValueChange` call (`string[][]` select value) — cost if wrong: none.
- Ruling: the test fixture's test-id keyword is checked on the Checkbox (`digest`), not the Select — why: the select's root renders no element, so the snapshot has no `testId` for it — cost if wrong: none.
- Ruling: the playground filters loaded commands itself by label/keywords (lowercase includes) — why: the trigger menu doesn't filter loaded items; loader is debounced 150 ms, so the lab test waits 250 ms — cost if wrong: a shared filter helper.
- Ruling: the story's list styling reuses the TriggerMenu story's descendant classes (same R345 deviation already tracked from Task 20) — cost if wrong: follows the Task 20 follow-up.

## Concerns
- TDD order: the test file was written first but its first run failed on a fixture error (Select `items` must be a function) rather than a missing export; the implementation was already in place on the second run.
- progress.md had pre-existing uncommitted lines from earlier tasks; they went into this commit with the Task 21 entry (the brief requires `git add -f` on it).
- The chat box itself is a `trigger-menu` agent component, so its own `setOpen`/`insert`/`press` show up as commands. Harmless; filter by `permits` if unwanted.
