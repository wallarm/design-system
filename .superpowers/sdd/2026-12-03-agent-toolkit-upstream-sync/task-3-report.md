# Task 3 report: confirm marks on removed items, every mark shown (A3, upstream 6d7fcf1d)

Commit: 1d31e8e9 `refactor(behaviors): ask before an agent step removes a marked item`.

## Built
- `packages/behaviors/src/agent/marks.ts`: `confirmOf(elements, mark = 'data-agent-confirm')` collects every
  distinct mark text (trimmed, cut to 200, empty → `This needs a person.`) and joins them with `'; '`;
  `humanOnly` inherits it. Upstream comment kept.
- `packages/behaviors/src/agent/agent.ts`: upstream's `changed()` — for `setValue` and `clear*` a step's targets
  are `[args[0], current].flat()` minus nullish (current = `instance.store.get().value`), else `args[0]`;
  `targets = press ? [...] : targetsOf(changed())`.
- `packages/behaviors/src/agent/marks.test.tsx`: upstream's two cases (titles verbatim) on our `ToggleGroup`, plus
  ours `a human-only mark on an item the step removes refuses the step` (multiple ToggleGroup, `admin`
  item with `data-agent-human`, `setValue([])` fails with the mark text, value stays `['admin']`).
  Added RTL `cleanup()` in afterEach (registry is realm-global).
- `packages/behaviors/THIRD_PARTY_NOTICES.md`: `6d7fcf1d` appended to `fixes from 64223f12` on the marks and agent.ts lines;
  headers stay 220c1a0 (R285).
- Ledger: Task 3 section in progress.md (port map, rulings). The commit also carries the orchestrator's
  uncommitted Task 2 completion entry that was already in progress.md.

## Evidence
- TDD: the 3 new tests failed before the change (3 failed | 3 passed), pass after (6/6).
- behaviors `npx rstest run`: 149 files, 2769 tests passed.
- behaviors typecheck clean; build + check:types: 186 .d.ts files clean; compiler:audit: no bailouts.
- biome check on the 3 changed source files: clean.
- DS `npx rstest run src/lab`: 68 files, 2558 tests passed; DS typecheck clean.
- `git diff 6dae6ac2 -- packages/design-system` empty.

## Rulings
- Ruling: upstream's listbox cases run on `ToggleGroup`, and the `clear` half is `setValue(null)` — why: brief
  names ToggleGroup; no part of ours has a `clear*` agent action — cost if wrong: add `clear` to the loop when a
  part gains it; `changed()` already matches `/^clear/`.
- Ruling: value checks use `onValueChange` not called (snapshot value for the human case) instead of
  `instance.get().value` — why: React parts expose no instance — cost if wrong: none.
- Ruling: headers stay 220c1a0, NOTICES lines get `6d7fcf1d` in `fixes from 64223f12` (R285) — cost if wrong: none.

## Concerns
- None blocking. Side effect as upstream: the snapshot's `confirm` (agent.ts `humanOnly(own) ?? confirmOf(own)`)
  now joins several marks on one component's own elements instead of showing the first.
