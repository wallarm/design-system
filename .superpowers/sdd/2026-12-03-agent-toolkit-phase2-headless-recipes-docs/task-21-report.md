# Task 21 report — phase exit: a component from the skill alone in a scratch consumer

Commits: e6028af0 (refactor: part test-id types), a9fee553 (docs: script, skill/guide fixes, ledger). HEAD a9fee553 (63d710ca amended to include this report).

## Built
- `packages/behaviors/scripts/scratchConsumer.ts` + script `scratch-consumer <dir>`: builds behaviors and DS, packs both (prepare-publish -> pnpm pack -> restore-package in try/finally), creates <dir> with package.json (`file:` tarballs), both tarballs unpacked into node_modules, links (PEERS, @rstest/core, @testing-library/react, @testing-library/user-event, jsdom from packages/behaviors/node_modules; cva, clsx, tailwind-merge, tailwindcss, tw-animate-css from packages/design-system/node_modules), strict tsconfig (strict, exactOptionalPropertyTypes, noUncheckedIndexedAccess, skipLibCheck false), jsdom rstest.config.ts, empty src/. Refuses an existing <dir>.
- `packages/behaviors/scripts/pack.ts`: `pack`, `run`, `PEERS`, shared with checkPacked.ts (which lost its inline copy).
- createParts.tsx: `PartProps`/`BareProps` `asChild?: boolean | undefined`, `'data-testid'?: string | undefined`. Fixture `consumer-primitive.ts` gains `starProps(testId?)` (check:packed red before, green after).
- Docs: styles.md "The stylesheet" block; testing.md jsdom section as `src/setup.ts` with `afterEach(cleanup)` via `setupFiles`; SKILL.md + build-a-component.md: repeated parts don't add their key, pass it; guide Rating no longer sets `data-slot` by hand. skill.test.ts pins the stylesheet and setup file.

## Run evidence
- Step 1: empty app `npx rstest run` -> "No test files found", exit 1.
- Step 2: `/private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad/exit-app-fresh` (re-created after the fixes): `npx tsc --noEmit` 0; `node -e "import('@wallarm-org/design-system/recipes')"` 0; rstest 1 (no tests). Script took ~2.5 min.
- Step 3/4 (proxy run, see concerns): `/private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad/exit-app`, re-verified on fresh tarballs in `/private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad/exit-app-verify`: tsc 0; rstest 2/2; formatReport PASS name, testid, analytics, conventions, pattern, server, direction; classes.ts imports buttonBaseRecipe/buttonRecipe/cn from recipes, no copied string; styles.css imports layer.css first, then tailwindcss, tw-animate-css, DS theme.
- Guess list (G1–G5) is in the ledger, each fixed.

## Gates
- behaviors `npx rstest run`: 186 files, 3488 passed, 20 skipped.
- typecheck 0; build + check:types 0; compiler:audit 0; docs:check 0; check:packed: "4 exports keys clean (bundler, node16, declaration); layer.css shipped" + no dev code.
- DS `npx rstest run src/lab`: 70 files, 2606 passed; DS typecheck 0.
- biome on changed TS/JSON: clean.

## Rulings
See ledger Task 21 (proxy run instead of dispatch; tsconfig includes rstest.config.ts; `@source` for DS dist covered by the theme; link sources; tarballs unpacked not installed).

## Concerns
- Step 3 needs a FRESH agent; I may not dispatch one. Controller: dispatch with `<dir>` = `/private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad/exit-app-fresh` and the brief's exact prompt; record its guess list and loop.
- The test-id key gap (G4) was fixed in docs only. If repeated parts should derive `{testId}--{slot}-{key}` automatically (as the docs used to claim), that's a kernel change touching lab test ids — not done.
- Root options typed from a consumer's own interface (e.g. `value?: number`) still reject `undefined` under exactOptionalPropertyTypes; that's the consumer's type, not ours.

## Fix round 1

1. Fresh-agent exit run (§8, Steps 3/4): not fixable by the implementer — controller-owned, as the finding says. The global rules forbid this agent from dispatching subagents, and a run by this agent would again be a proxy with full repo context. The empty app at scratchpad/exit-app-fresh is untouched and ready. Task 21 stays open on this until the controller dispatches the fresh agent, records its guess list in the ledger and fixes each gap it names.
2. Fixed: `skills/wallarm-ui/references/create-component.md` §4 now says repeated parts all derive the same id, so pass each its key yourself (`{testId}--star-3`), matching SKILL.md and guides/build-a-component.md. Pinned in `src/tests/skill.test.ts` ("no page claims repeated parts get their key in the test id automatically"): no skill page or the guide may contain "plus its key when repeated", and SKILL.md and create-component.md must carry the corrected sentence. Verified the test fails with the old wording restored, passes with the fix.

Gates: behaviors `npx rstest run` 186 files / 3489 passed (20 skipped); `typecheck` clean; `docs:check` clean (llms.txt 26803 bytes); biome clean on the changed test. Build/check:types/compiler:audit/lab not rerun: no source change, docs + test only.

## Fix round 2

1. Fresh-agent exit run (§8, Steps 3/4): still not fixable by the implementer, and the finding itself assigns all three actions to the controller. The global rules for this agent say "Never dispatch subagents yourself", and any run by this agent would be a proxy with full repo context, not a zero-context agent. No code, doc or test change can stand in for it. State checked this round: `scratchpad/exit-app-fresh/src` is empty and untouched, so it is ready for the dispatch; the ledger still holds only the proxy list G1–G5. Controller next steps: dispatch a fresh agent with `<dir>` = `/private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad/exit-app-fresh` and the brief's exact prompt, record its guess list in the progress.md Task 21 entry, hand each named gap back as a fix round, repeat until a run names none. If the dir gets dirty, recreate it with `scratch-consumer <dir>` (it refuses an existing dir, so delete it first).

No other findings. No gates rerun: nothing changed apart from this report.

## Fix round 3

1. Fresh-agent exit run (§8, Steps 3/4): Disputed as an implementer fix. This is not a claim that the criterion is met. It is a claim that this agent cannot meet it. Evidence:
   - The finding itself says "the controller owns it" and gives all three actions (dispatch, record the guess list, loop) to the controller.
   - This agent's global rules say "Never dispatch subagents yourself".
   - A run by this agent would be a proxy with full repo context, and the brief's exit check rules that out.
   - Checked this round: `/private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad/exit-app-fresh/src` is still empty and ready.
   - The progress.md Task 21 entry stays as it is. Recording a guess list there that no fresh agent produced would be false.

   A third implementer round adds nothing. The next step is controller work:
   1. Dispatch a fresh agent with `<dir>` set to that path and the brief's exact prompt.
   2. Record its guess list in progress.md.
   3. Hand each gap it names back as a fix round.

No code, doc or test changes this round, so no gates were rerun.
