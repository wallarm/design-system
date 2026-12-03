# Task 7 report: a canceled step, or one that changed nothing, fails (A7)

Upstream: 60c23848, 1eb139e1. Commit: f84dd762 `refactor(behaviors): fail an agent step the app cancels or that changed nothing`.

## What was built
- `src/kernel/createChange.ts`: a canceled change calls each `wds.cancels@1` listener with `(id, key, callbackDetails.source)` (60c23848; R289).
- `src/kernel/watchers.ts`: `cancels: Set<(id: string, key: string, source: ChangeSource) => void>`; the doc says how an older copy's listener or kernel behaves.
- `src/agent/registry.ts`: `canceled = new Map<string, string>()` (exported), filled by a listener that keeps only `source === 'agent'`. `install()` adds it before the `watchers.add` early return, so every copy's registry hears every copy's cancels.
- `src/agent/agent.ts`: `moves`, `openAfter`, `patience = 30`, `isEmpty`, `isPlain` and `sameValue`, as upstream. In `perform`: `before`, `goal`, `setKey`, `was`, `canceled.clear()` and the `refused` read before any wait. Then the didn't-take wait (`stays`, `off`/steps message), `now`, `turnedDown`, and the changed-nothing wait with its error. The act-level "The app refused <action> on <ref>." throw for a canceled change is removed. The act-level listener still sets the analytics `canceled` flag.
- `docs/metrics/contract.md`: R296 sentence (a step that changed nothing reports `ok: false, canceled: false`).
- `THIRD_PARTY_NOTICES.md`: the createChange line gains `; fixes from 64223f12: 60c23848`; the registry line gains `60c23848`; the agent.ts line gains `1eb139e1, 60c23848`; there is a new `(at \`64223f12\`)` line for the test file.
- New file `src/agent/agentChangedNothing.test.tsx` (64223f12 header). It has 9 of upstream's 10 tests (menubar skipped, R292) plus 2 of ours: `a canceled step reports ok false and canceled true in wds:agent-action` (brief) and `a step that changed nothing reports ok false and canceled false in wds:agent-action` (R296).

## Test evidence
- RED: 6 of 10 new tests failed before the implementation. The other 4 already passed (empty clear, private increment, already-open section, and the analytics canceled test, which phase 1's R267 already covered).
- GREEN: `npx rstest run` (behaviors) gives 152 files and 2801 tests passed. The new file passes 11/11.
- `pnpm --filter @wallarm-org/behaviors typecheck` passes. `build` and `check:types` pass (187 .d.ts clean). `compiler:audit` finds 0 bailouts.
- `pnpm biome check` on the changed files is clean.
- DS: `npx rstest run src/lab` gives 68 files and 2558 tests passed. `pnpm --filter @wallarm-org/design-system typecheck` exits 0.
- No change under `packages/design-system/src/components` or `src/theme`.

## Existing tests changed (also in the ledger)
- `act.test.tsx` `the app can refuse a step in its change callback…` now uses upstream's assertions: 2 steps, a didn't-take error at step 0, and the second step does not run.
- `act.test.tsx` `a step on a controlled component its owner never updates …` is renamed `… didn't take`. Its `ok: true` becomes the didn't-take error.
- `gates.test.tsx` `the app can refuse an agent's dismiss` now expects `setOpen on Invite (<ref>) didn't take: it is still true.`

## Rulings
- Ruling: the didn't-take wait from cede51f3 is ported here — why: 1eb139e1 rewrites it, and 4 of the upstream tests assert its message (R286) — cost if wrong: none. The "took X, not Y" check stays in Task 12. The expand/collapse `stuck` check (a later commit) is not ported.
- Ruling: phase 1's act-level "The app refused …" for a canceled own change is replaced by upstream's perform-level failure; the analytics `canceled` flag is kept — cost if wrong: a press whose own component's change is canceled now passes (as upstream).
- Ruling: the registry cancel listener is registered before install's early return — why: so a second copy's registry hears it — cost: none (idempotent).
- Ruling: our parts lack `increment`, `clear` and argless `close` (D1). The tests therefore use `setValue('')` on a refusing `useNativeField` input, `setOpen(false)` on Popover, and test-local `number-input` and `attachments` primitives. No adapter is added to a real primitive, and §17 is unchanged.

## Concerns
- `wds:agent-action` `ok` is still `!error && !canceled`. A step the app cancels and then makes itself a moment later passes in `act` but reports `ok: false, canceled: true`. This matches the contract's "a canceled step reports ok false", but it differs from the step's outcome.
- Every didn't-take and changed-nothing failure now waits ~30×2 frames (~1 s), as upstream. The affected tests take about 1 s each.
- No real primitive has an argless `open`/`close`/`clear`, so the `openAfter` branch is exercised by no test. The `clear` goal is exercised only through the test-local primitive.
