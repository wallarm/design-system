# Task 16 report: the sweep test, the rest of the oracle, the bridge's port base (A18)

## What I built
- `packages/behaviors/src/agent/agentSweep.test.tsx` (new, 64223f12 header, own marked NOTICES line): a port of upstream's
  `no tool reads what is private, and no step or look changes what needs a person`. The page is built from our parts: `useNativeField`
  inputs and textareas, Checkbox parts, one-item Accordions for the collapsibles (`Danger zone` and `Billing` are confirm-marked),
  and a secret NumberInput whose `onValueCommit` throws `canary-commit`. Regions are `hidden`, `aria-hidden`, `data-agent-hidden` and `data-agent-secret`.
  The test runs `snapshot`, `query({ closed: true })`, upstream's step list, six queries, every action of every snapshot entry (no args, then `[true]`),
  `agent.subscribe` and `observe`, then a late hide and change. It asserts that no canary appears in anything the agent got, that no secret
  canary appears in the `observe` log, and that the marked sections were never opened.
  It passed on the first green run (Step 2). The only failures before that were stand-in mismatches: the accordion `open` needed the section's name as its argument.
  Mutation check: dropping the `data-agent-secret` around PIN makes it fail.
- Closing the port map (Step 3) surfaced one pending upstream test: web `agent-file-input.test.ts` /
  `a secret file input's files can't be found or listed by name` (90a50f2d). Ported into `agentControls.test.tsx`. It **failed**, and that was a real
  leak: ours removed `a.pdf` from a secret file input by name, so an agent could confirm a secret file's name. Fix in `agent.ts` `perform`:
  a `remove` on a secret `file-upload` is refused as `No file "<name>" in <label> (<ref>). Its files: [redacted], [redacted].`
- Port base flip (Step 4): the NOTICES lines for `src/agent/{registry,marks,observe}.ts`, `agent.ts` (and `guard.ts`), and `history.ts` (and `stage.ts`) now end
  `(at \`64223f12\`)` and drop their `fixes from` sha lists. Line 1 of all 18 files those lines name now carries the 64223f12 header.
  The `agentControls` line names the web `agent-file-input` test too.
- Ledger: Task 16 section in `progress.md` with both port-map tables closed (91 commits: 79 in Tasks 1–15 rows, 12 R291; 50 test files, each ported or skipped with a reason; one agent.test case → Task 18 (1b357fa7, B2)).

## Files
- packages/behaviors/src/agent/agentSweep.test.tsx (new)
- packages/behaviors/src/agent/agent.ts (secret file-input remove guard; header)
- packages/behaviors/src/agent/agentControls.test.tsx (+1 test)
- packages/behaviors/THIRD_PARTY_NOTICES.md
- headers: registry.ts, marks.ts, observe.ts, agent.ts, guard.ts, history.ts, stage.ts, observe.test.tsx, marks.test.tsx, gates.test.tsx,
  agent.test.tsx, act.test.tsx, agentLists.test.tsx, tools.test.tsx, agentLater.test.tsx, agentServer.test.ts, history.test.tsx, actionSource.test.tsx
- .superpowers/sdd/2026-12-03-agent-toolkit-upstream-sync/progress.md

## Test evidence
- behaviors `npx rstest run`: 160 files, 3039 tests passed (before the sweep and file-input additions are counted in, i.e. this run includes both).
- `npx rstest run src/conventions.test.ts`: 15 passed (no `wrong header`).
- `pnpm --filter @wallarm-org/behaviors typecheck`: clean. `build` + `check:types`: 189 .d.ts clean. `compiler:audit`: 0 bailouts.
- `pnpm biome check` on changed files: clean.
- DS: `npx rstest run src/lab`: 68 files, 2558 tests passed; `pnpm --filter @wallarm-org/design-system typecheck`: clean.
- `git diff --stat 22e07c2 -- packages/design-system/src/components packages/design-system/src/theme`: empty.

## Rulings
- Ruling: the sweep's `observe` log is held to the secret canaries only. Why: `observe` is the app's log and hears hidden components by design (upstream's observe test says so); the agent tools and `agent.subscribe` are held to every canary. Cost if wrong: none.
- Ruling: the sweep also runs every action of every entry (the brief's Step 1). Cost if wrong: none.
- Ruling: upstream's programmatic `api.setValue` changes become typed changes (`fireEvent.input`), and the removal of the unshown fields becomes a rerender. Why: React parts expose no instance. Cost if wrong: none.
- Ruling: a secret file input's `remove` is refused in `agent.ts` before the primitive's name lookup. Why: it was a leak that confirmed secret file names; upstream fails the same lookup through `unnamed` items. Cost if wrong: an agent can't remove files from a secret file input, as upstream.
- Ruling: the flipped NOTICES lines drop their `fixes from 64223f12` lists. Why: the marker supersedes them, and the ledger names every sha. Cost if wrong: re-add the lists as prose.
- Ruling: web `a remove button that needs a person needs one for removeFile too` is skipped. Why: our FileInput has no item-remove part. Cost if wrong: none until a lab file list renders keyed remove parts.

## Concerns
- `act(...)` warnings print during the sweep (as in every other agent test file here, e.g. ~2900 in agentPlaces); not failures.
- The flip asserts the agent files are "at 64223f12", while several recorded deviations remain (Tasks 1–15 rulings, e.g. 855bc7fd's ancestor check, the `staysClosed` single-trigger limit). The header says "modified", and the ledger lists them.

## Fix round 1

1. Missing `data-agent-human` case in the sweep (fixed). `packages/behaviors/src/agent/agentSweep.test.tsx`: the page now has `<div data-agent-human=''><Switch text='Two-factor' onCheckedChange={humanChanged} /></div>`. `Switch` takes an optional `onCheckedChange`. The test checks that `check('Two-factor')` gives `ok: false` with `/^Needs a person: /`. After the whole sweep, including the every-action-of-every-entry loop and the final steps, it asserts `humanChanges === 0`. Mutation check: dropping the `data-agent-human` marker makes the test fail.

Gates: `npx rstest run src/agent` passed 28 files and 577 tests. Biome and `tsc --noEmit` on behaviors are clean. The "not wrapped in act" warnings in the sweep output were already there before this change (76 at HEAD before the fix). They are not new.
