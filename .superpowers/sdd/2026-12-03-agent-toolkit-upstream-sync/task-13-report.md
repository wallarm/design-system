# Task 13 report: Read more in one call; tool errors; staged refs (A15 part 2, A17)

Commit: becbfd1f `refactor(behaviors): let an agent read more of the page in one call` (base e01337e6).

## Built
Port of UI SDK 145f4ed5 (agent.ts, registry.ts, stage.ts) and the stage half of e7f240f2:
- `agent.ts`: snapshot's trailing `closed` entry (`closedOf`; tabs/sections, not pages); empty field `placeholder` (skips `segment` parts); an open popup's own text (≤1500 chars, without buttons, `data-agent-secret`, secret components inside — `secretsIn`); row text 200 chars on the first component of a row, `brief` (80) after, in `described` and `gone`; `gone` capped at ten + `and N more`; `holding` (press names a button, not a component → innermost open holder); press with row name + button text; exact label beats row neighbours; `splits`/`routes` (place in front without `>`); `paged` places and outline's "N more pages hold more of the same."; closed query samples 3 rows per place (`sampled`, `rowAt`) and counts the rest in `more`; `query({closed})` returns `{error: '… What is closed wasn't read.'}` on an unanswered/cancelled look; unanswered step message `… in N ms|seconds, so it didn't run. …` and no resend hint (`unanswered`); appeared skips inert components; `registerTools` execute returns an error shape when a call throws; `agentTools` descriptions verbatim from 64223f12 (R295).
- `registry.ts`: `rowElementOf` exported; `rowOf` slices to 200.
- `stage.ts`: lookup by ref → `query({within: ref})` → `query({text: ref})`; skips the `closed` entry. Signature unchanged.
- NOTICES: agent.ts and registry/marks/observe lines gain 145f4ed5; history/stage line gains `; fixes from 64223f12: e7f240f2, 145f4ed5`. Headers stay 220c1a0 (R285).

## Files
packages/behaviors/src/agent/{agent.ts, registry.ts, stage.ts, agent.test.tsx, agentPlaces.test.tsx, history.test.tsx, gates.test.tsx, act.test.tsx, agentPageOrder.test.tsx}, packages/behaviors/THIRD_PARTY_NOTICES.md, .superpowers/sdd/2026-12-03-agent-toolkit-upstream-sync/progress.md.

## Tests (TDD)
- Red first: 12 new agentPlaces cases, 1 agent.test (placeholder), 1 history (stage past limit) and the gates regex failed before the implementation ("a listing of one kind…", "no closed entry", date-segment pass by construction).
- After: behaviors `npx rstest run` 157 files / 2943 tests passed; `typecheck` clean; build + `check:types` (189 .d.ts clean); `compiler:audit` 0 bailouts; biome clean on src/agent; DS `npx rstest run src/lab` 68 files / 2558 passed; DS `typecheck` exit 0; `conventions.test.ts` (notices sync) 15 passed. No diff under packages/design-system/src/components or theme.

## Rulings
- Ruling: 145f4ed5 cases go to `agentPlaces.test.tsx` (where `mountSettings`/`mountOrders`/`RowActions` live), not agent.test/tools.test — why: fixtures — cost if wrong: move cases.
- Ruling: popup text reads `parts` (no `shownParts` in ours) and uses `!settable(entry, api)` for upstream's `typeof api.setValue !== 'function'` — why: open===true already gates it; D1 adapters — cost if wrong: an api-only setValue popup lists its text.
- Ruling: stand-ins — asChild input date segment, Field+password native input for passwordInput, RowActions for bound popover, local button primitive — cost if wrong: none.
- Ruling: `perform` uses a `named` local instead of reassigning `ref`; `splits` uses `routes.get(path) ?? []` instead of `!` — why: biome rules — cost if wrong: none.
- Ruling: `act.test.tsx` exiting-popup and `agentPageOrder.test.tsx` expectations gain the trailing `'closed'` — why: upstream's react nested-page-order test has it — cost if wrong: none.
- Ruling: headers stay 220c1a0 with fixes suffixes (R285); §17 unchanged; upstream `reference.mdx` half left to the docs task.

## Concerns
- Every snapshot of a page with a closed tab/section now ends with a `closed` entry; consumers filtering by `component` should skip it (stage.ts does). Lab/DS untouched.
- c29512ef (placeholder from the field's own input) is Task 14; this task ports 145f4ed5's first-input lookup.
