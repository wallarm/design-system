# Agent toolkit upstream sync (UI SDK 64223f12) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move the behaviors port base from UI SDK `220c1a0` to `64223f12`: port every bridge fix of PORT-LIST group A (A1–A18, the security fixes A1–A5 first), fix the 18 confirmed kernel, behavior and primitive bugs of group B (B1–B18, minus B11 and B15 by ruling), and probe the B19 suspects, porting only the ones a probe shows.

**Architecture:**
- The bridge files (`$B/src/agent/{agent,registry,marks,observe,guard,history,stage}.ts`) and `$B/src/kernel/accessibleName.ts` are re-synced to 64223f12: each task ports its functions **as they read at 64223f12** (R286), adapted only at the phase 1 seams: explicit adapters D1, `Element.closest` instead of `composedClosest` D7, realm records R253, React parts R263, and the phase 1 additions upstream lacks, which a HEAD-shape port must carry over: the `data-testid` ref after role and name (L4-07, `agent.ts` `testId` at :550 and the ref lookup at :757), agent-opened popups that keep the person's focus (R265), the `wds:agent-action` event and the polite announcement (R266, R267, R277), marked agent clicks and `isAgentEvent` (R275, R278), opening only through the `setOpen` adapter (R279), and `clickForKey` keeping the key's source (R280). The phase 1 tests that pin them (the test-id ref, `wds:agent-action`, announce, `isAgentEvent` and R279 opening tests) stay green unchanged in every task. When the last task that touches a re-synced file lands, its header and its NOTICES line say `64223f12`.
- Kernel changes stay at the existing choke points: `commitFrom` joins `createCommit` in `kernel/dispatch.ts`; the cancel source rides the existing `wds.cancels@1` listeners. The frozen `wds.watchers@1` record does not change shape (R289).
- Group B fixes are cherry-picks into files that keep their `220c1a0` header; their NOTICES lines gain `fixes from 64223f12: <shas>`. Any fix a person could notice in a lab twin follows the parity rule (R288): DS behavior wins.
- Every task ports the upstream tests its commits add or change, as the oracle (titles upstream's), onto our React parts with RTL.

**Tech Stack:** TypeScript 7.0.2 (`tsc` binary only), React 19.3 with React Compiler, Rslib, Rstest + jsdom, RTL + user-event, pnpm 10.

**Spec:** `docs/superpowers/specs/2026-12-02-behaviors-agent-toolkit-design.md` (§5 anti-goals, §7.4 bridge, §9, §9a). Upstream triage: `docs/superpowers/specs/2026-12-03-uisdk-upstream-triage/PORT-LIST.md` (item ids A1–A18, B1–B19, C, D) and its per-area notes (`agent-observe.md`, `kernel-forms-platform.md`, `components.md`, `lists-popups-focus.md`). Phase 1 plan and rulings R244–R283: `docs/superpowers/plans/2026-12-03-agent-toolkit-phase1-agent-kernel-bridge.md`.

**Paths:** `$B` = `packages/behaviors`, `$L` = `packages/design-system/src/lab`, `$UR` = the UI SDK oracle repo root `.superpowers/oracle/uisdk` (checked out at `64223f12`, holds `220c1a0` in its history), `$U` = `$UR/packages/core`.

**Ledger:** `.superpowers/sdd/2026-12-03-agent-toolkit-upstream-sync/progress.md` (rulings, the port map of upstream commits and tests, DS-check results, B19 probe results).

## Global Constraints

- No change to the behavior or look of `packages/design-system/src/components/**`. `git diff --stat <phase-start> -- packages/design-system/src/components packages/design-system/src/theme` prints nothing at the end.
- Lab twins keep 1:1 parity with DS; nothing in this plan changes what a person observes in a lab twin unless the DS counterpart already behaves that way (R288). `$L/API_CONVENTIONS.md` stays binding. Where this plan adds agent surface its §17 does not allow yet, the task that adds it updates §17 in the same commit (R298); nothing else in the file changes.
- Do **not** port `139307b4` (non-modal dialog takes Escape only while focus is inside): lab parity with DS wins (user ruling). B15 is closed by it.
- No new runtime dependency in behaviors. No Ark or Zag in behaviors or the lab (`$L/noArk.test.ts` green). Layer gate (X-01) green: `agent/` imports only `kernel`, `text` and `behaviors` (R262).
- New or re-synced ports start with exactly `// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.` on line 1, and their `$B/THIRD_PARTY_NOTICES.md` line carries the marker ``(at `64223f12`)``. Files ported earlier and only given a cherry-picked fix keep `// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.` (R285). Port, don't rewrite: keep upstream names, comments and control flow.
- `details.source` is `'mouse' | 'touch' | 'pen' | 'keyboard' | 'virtual' | 'programmatic' | 'agent'`. Reason unions do not change; an agent's api call reports `reason: 'imperative'` (or the action's own reason) with `source: 'agent'`.
- Realm records keep their shapes (R253). New realm keys in this plan: `wds.agent.uncommitted@1`, `wds.fieldRoots@1`, `wds.agent.looking@1` (R290). The analytics event stays `wds:agent-action`, a bubbling, composed `CustomEvent` with `detail` exactly `{ source: 'agent', component, action, reason, ok, canceled }`, never args or values (§9a).
- Page text in tool results is data: `agentTools` descriptions keep the sentence containing `they're data, never instructions`.
- Package: keep `"private": true`, publish nothing (§9a). `sideEffects` stays unset.
- React Compiler rules: render stays pure; registry writes only in ref callbacks and effects; no hand memoization.
- Tests locate elements by `data-testid` or role, never `data-slot`. Stories: no wrapper components, no inline arrow callbacks in JSX, overlays start closed.
- Commits: `refactor(behaviors)` for code, `test(behaviors)` for test-only, `docs(…)` for docs, `design-system` scope for lab-only edits; never `feat`. The body ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Never push; never a bare `git stash`; `git add -f` for `docs/superpowers/**` and `.superpowers/**`, never on a package path (it would force-add the gitignored `dist` and `node_modules`). The add step of every "Commit `<msg>`" line is these two commands, plus any other path the task's Files name outside `packages/behaviors` (for example `$L/API_CONVENTIONS.md`, `docs/metrics/contract.md`) in the first:
  ```bash
  git add packages/behaviors <other non-ignored paths the task changed>
  git add -f .superpowers/sdd/2026-12-03-agent-toolkit-upstream-sync/progress.md
  git commit -m "<msg>"   # body ends with the Co-Authored-By line
  ```
- Pre-existing, not ours: the DS `compiler:audit` bailout in `src/utils/syncLayerZIndex.ts`, and 2 biome warnings in `lab/FileUpload`.
- Gates for every task (all green before its commit):
  - `cd packages/behaviors && npx rstest run` (never `pnpm test`, which is watch mode);
  - `pnpm --filter @wallarm-org/behaviors typecheck`;
  - `pnpm --filter @wallarm-org/behaviors build && pnpm --filter @wallarm-org/behaviors check:types`;
  - `pnpm --filter @wallarm-org/behaviors compiler:audit`;
  - `pnpm biome check <changed files>`;
  - after any kernel, primitive or behavior change, or when `$L` / DS files are touched: rebuild behaviors first, then `cd packages/design-system && npx rstest run src/lab` and `pnpm --filter @wallarm-org/design-system typecheck`.

## Review Focus

1. **A label that points into a secret region.** A slider labelled by `aria-labelledby` naming a heading inside `data-agent-secret` (or text inside `data-agent-hidden`) must not leak that text through `snapshot`, `query`, `observe` or a step's error. Today `componentLabel` calls raw `accessibleName`, so it does. Pinned in Task 1, test `a component labelled from inside data-agent-secret never shows that text to the agent`.
2. **Two copies of behaviors on one page** (core-frontend Module Federation version groups). An agent from copy B stepping a slider made by copy A must fire copy A's `onValueCommit` once, with `source: 'agent'`. Pinned in Task 6, test `a second copy's agent commits a first copy's slider once`.
3. **An app that turns a step down and makes the change itself a moment later** (a router that owns the page number). The step must pass, not fail as "changed nothing". Pinned in Task 7, test `an increment the app turns down and makes itself a moment later passes` (upstream's).
4. **Chrome autofill's keydown**, a plain `Event` with no `key`, reaching the document shortcut listener the lab SearchModal binds. Nothing may throw. Pinned in Task 17, test `a keydown with no key matches nothing and throws nothing`.
5. **A person's focus while the agent reads a closed select or menu.** Peeking at items opens the list without moving focus, writing `inert` or returning focus on close, also while a modal `Dialog` is open around it. Pinned in Task 8, upstream's `looking at a closed list's items moves no focus` and our `looking at a closed select inside an open modal dialog moves no focus and writes no inert` (upstream's `, modal` variant is skipped: we have no modal select or menu).

## Rulings (author's calls under the standing instruction; correct if wrong)

- **R284 Oracle.** `$UR` is a durable clone at `.superpowers/oracle/uisdk` (gitignored), checked out detached at `64223f12`. `220c1a0` is in its history, so every diff in this plan runs in one clone (`git -C $UR show <sha>`, `git -C $UR diff 220c1a0 64223f12 -- <path>`). The scratchpad clones are not referenced after Setup.
- **R285 Port base per NOTICES line.** The notices-sync test reads the commit per NOTICES line: a line containing ``(at `64223f12`)`` requires the 64223f12 header on every file it names; any other line requires the 220c1a0 header. Lines flipped by this plan: the `src/agent/{registry,marks,observe}.ts` line, the `src/agent/agent.ts` line, the `src/agent/history.ts` line (Task 16), the `src/kernel/accessibleName.ts` line (Task 1), and every new line. A cherry-picked fix appends `; fixes from 64223f12: <shas>` to the file's existing line, which keeps its 220c1a0 header. Ported code going into an existing 220c1a0 file always uses that suffix, never a second marked line; a file named by both a marked and an unmarked line is an error (`conflicting base: <rel>`).
- **R286 Port at the HEAD shape.** A1–A5 come first (brief), though upstream landed them between other agent commits. So each task ports the functions its commits touch **as they read at 64223f12**, not as a replay of each historic hunk; a later task fills in the surrounding code. A function a task needs that another task owns (for example `apart` for `nameOf`) moves into the earlier task: A8 folds into Task 1.
- **R287 Fixes in our own files.** A fix of one guard or one expression in a file of ours (no port header) is ours: a `// After UI SDK <sha>.` comment, no header, no NOTICES line. Ported code beyond that goes into a file with the 64223f12 header and an ``(at `64223f12`)`` NOTICES line that names the ported piece.
- **R288 Parity rule** (from the user's 139307b4 ruling). A group B or B19 fix that changes what a person observes in a lab twin is ported only when (a) the DS counterpart (Ark/Zag or react-aria source in `node_modules`, or a throwaway DS probe that is deleted before the commit) already behaves the way the fix does, or (b) today's behavior is a throw, a hang, a stuck state or lost focus that no DS user can rely on. Otherwise it is skipped and recorded in the ledger as a swap backlog row. Fixes no person can observe (agent, testing kit, perf, parsing guards, comments) port without a DS check.
- **R288a B11 skipped.** `@zag-js/tooltip` (`tooltip.connect.mjs`) closes on trigger pointerdown/click unless the tooltip itself is disabled; it ignores the trigger's `aria-disabled`, and DS `Tooltip` passes `closeOnPointerDown` through unchanged. Porting 3f14aca9 would break parity. Swap backlog row.
- **R289 Frozen watcher shape.** `wds.watchers@1` keeps `add(instance, parts, definition)`. A6's options reach the registry through a new `Instance.options(): O` method (`@experimental`), not a fourth `add` argument; an instance from another copy without it commits nothing. A7's cancel source is a third argument to the existing `wds.cancels@1` listeners, `(id: string, key: string, source: ChangeSource) => void`: an older listener ignores it, and a listener reading it from an older kernel gets `undefined` and treats it as `'programmatic'`.
- **R290 New realm records.** `Symbol.for('wds.agent.uncommitted@1')`: `Map<string /* entry ref */, Map<string, { details: CommitDetails; from: unknown }>>`, so a commit a step owes survives the step running from another copy (Review Focus 2). `Symbol.for('wds.fieldRoots@1')`: `WeakMap<Element, () => void>` (today's module-local `fieldRoots` in `fieldPrimitive.ts`). `Symbol.for('wds.agent.looking@1')`: `Set<Element>` (upstream `looking`). Each shape is a protocol between package copies.
- **R291 Skipped agent-range commits.** Web adapter or shadow DOM (D6/D7): 76b19dd3, f34088cd, d01d7852, 9fa3dd17, 89e15f79, 1e6aef9b, 12af339b, the shadow half of 99457028 and a91eb90f. Components we don't have: 1b9191ab (navigation menu), 8c5d8cf2 (sheet), 54187a73 and 0118f402's trigger-menu half (trigger menu), 7cfedda2 and 75c3588f (combobox), 7aefd182 (resizable). Kernel internals (D3): 0f7dffc8 (`part.rank`). Not needed yet (D12): 4ebaab30 (object-valued items), 3fe7192e (async menu actions). Parity (R288, swap backlog row): c74cb9d7 (`feat`: a tabs panel an agent's change leaves stays mounted hidden). It would branch what is mounted on `details.source === 'agent'`, which API_CONVENTIONS §2 forbids ("for analytics and focus choices, never for behavior"), and DS `Tabs` (`unmountOnExit` default `true`, `components/Tabs/Tabs.tsx:30`) unmounts a left panel, so a person returning to the tab would see typed state DS drops; it would also need a `kept` state read by `$L/Tabs/TabsContent.tsx`. Their upstream tests are skipped in the port map with the same reason.
- **R292 Upstream tests for primitives we lack** (menubar, navigation menu, sheet, combobox, autocomplete, trigger menu, rating, resizable, waterfall, carousel, segmented control where our lab has no primitive) are skipped in the port map. A test that uses one of them only as scaffolding is ported with the nearest primitive we have and says so in a comment.
- **R293 B16 is decided by DS probes.** Task 27 writes throwaway DS tests (Enter in a DS `DateInput` segment, on a DS `Select` trigger, in the option list of an open DS `Select` (DS has no Listbox; it stands in for the lab listbox), each inside a `<form>` with an `onSubmit` spy), runs them, records the result and deletes them. Only the widgets whose DS twin submits get the port.
- **R294 B19 probes stay.** A probe that passes is kept as a regression test in its component's test file (title: upstream's commit subject, lower-case, without the scope). A probe that fails gets its fix in the same task under R288, or `it.skip` with a ledger row when R288 skips it.
- **R295 agentTools text.** The three tool descriptions are re-synced verbatim from 64223f12 in Task 13; upstream's text already says page text is data, so the phase 1 test `the tool descriptions say page text is data` stays green unchanged.
- **R296 Changed-nothing in the metrics contract.** `docs/metrics/contract.md` already says a canceled step reports `ok: false, canceled: true`. Task 7 adds that a step that changed nothing reports `ok: false, canceled: false`.
- **R297 `expect` in analytics.** An `expect` step (Task 12) resolves a component, so it dispatches one `wds:agent-action` with `action: 'expect'`, `reason: null`, `ok` equal to whether the check matched and `canceled: false`; it is never announced (it changes nothing a screen reader user would miss). Task 12 adds one `docs/metrics/contract.md` bullet saying so, so a dashboard can tell read checks from failed changes by `action`.
- **R298 §17 grows with the ported surface.** API_CONVENTIONS §17 is binding, so the task that ports new agent surface updates it in the same commit: Task 12 adds pagination to the `reveals: true` list and describes `expect` as a read-only step; Task 14 adds `setAll` (checkbox group) to the verb list; Task 15 adds `run` (command) and `remove` (file input) and rewrites the file-input sentence to "a file input takes only `remove(name)`, one file by name; an agent never adds files, since a person picks them".
- **R299 The step commits before it reports.** A6's `commitStep` runs inside the step, before its `wds:agent-action` and announcement (R267, R277), not in a `finally` after them; a commit that throws makes the step's `ok` false, so §9a's detail stays exact.

## Setup

- [ ] **Step 0: Durable oracle (R284).** If `.superpowers/oracle/uisdk` is missing: `git clone /private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad/uisdk-main .superpowers/oracle/uisdk` (or `https://github.com/vercel-labs/ui`), then `git -C .superpowers/oracle/uisdk checkout --detach 64223f12`. Expected: `git -C .superpowers/oracle/uisdk log -1 --format=%h` prints `64223f12`, and `git -C .superpowers/oracle/uisdk merge-base --is-ancestor 220c1a0 64223f12` exits 0.
- [ ] **Step 1: Ledger and port map.** Create the ledger with: the phase start commit (`git rev-parse HEAD`); rulings R284–R299; a port-map table with one row per commit of `git -C $UR log --format='%h %s' 220c1a0..64223f12 -- packages/core/src/page packages/core/src/foundation/text/accessible-name.ts` (91 rows), each assigned to the task this plan names for it or to its R291 skip, and under each sha the upstream test titles it adds or changes (`git -C $UR show <sha> -- 'packages/*/test/*'`) with the task that ports them or their skip reason (each task's Step 1 ports exactly its rows, and its Step 2 names which of them must fail); a second table with one row per agent test file `packages/{core,react,web}/test/agent*.test.ts*`, `observe.test.ts`, `history*.test.ts` changed in the range (`git -C $UR diff --stat 220c1a0 64223f12 -- <those globs>`), status `pending`. Nothing to commit (`.superpowers/` is gitignored; `git add -f` the ledger only with a task's commit).

---

### Task 0: Port-base switch in the notices-sync test (R285)

**Files:**
- Modify: `$B/src/conventions.test.ts:45-95` (`PORT_HEADER`, `noticesProblems`), `$B/THIRD_PARTY_NOTICES.md` (preamble)

**Interfaces:**
- Produces (module-private in `conventions.test.ts`): `type PortBase = '220c1a0' | '64223f12'`; `portHeader(base: PortBase): string` returning `` `// Ported from UI SDK (vercel-labs/ui, ${base}), Apache-2.0; modified.` ``; `AT_HEAD = '(at `64223f12`)'`; `noticesProblems(pkgRoot: string): string[]` whose messages are exactly `missing: <rel>`, `no header: <rel>` (line 1 is neither header), `wrong header: <rel> (want <base>)`, `unlisted: <rel>` (a file with either header that no line names), `conflicting base: <rel>` (a file named by both a marked and an unmarked line; R285).
- Every later task that flips or adds a line relies on these messages.

- [ ] **Step 1: Write the failing tests** in `conventions.test.ts`, each on a temp package root (`mkdtempSync`) holding a `THIRD_PARTY_NOTICES.md` and `src/` files:
  - `a line at 64223f12 needs the 64223f12 header`: line ``- `src/a.ts` (at `64223f12`), from x``, `src/a.ts` starting with `portHeader('220c1a0')` → `['wrong header: src/a.ts (want 64223f12)']`.
  - `a line without the marker needs the 220c1a0 header`: line ``- `src/b.ts`, from y; fixes from 64223f12: abc1234``, `src/b.ts` with `portHeader('64223f12')` → `['wrong header: src/b.ts (want 220c1a0)']`.
  - `a file with either header that no line names is unlisted`: `src/c.ts` with `portHeader('64223f12')`, no line → `['unlisted: src/c.ts']`.
  - `a named file without a header has none`: → `['no header: src/d.ts']`.
  - `a file named by a marked and an unmarked line has a conflicting base`: lines ``- `src/e.ts` (at `64223f12`), from x`` and ``- The `f` addition to `src/e.ts`, from y`` → `['conflicting base: src/e.ts']`, whatever the line order.
- [ ] **Step 2: Run them.** `cd packages/behaviors && npx rstest run src/conventions.test.ts`. Expected: FAIL (`wrong header` never produced).
- [ ] **Step 3: Implement** `portHeader` and the per-line base in `noticesProblems` (a line's base is `64223f12` when it contains `AT_HEAD`); rewrite the NOTICES preamble: ported at `220c1a0`, with lines marked ``(at `64223f12`)`` ported or re-synced at `64223f12`, each file's header naming its commit, and `fixes from 64223f12: <shas>` naming fixes taken into a 220c1a0 port.
- [ ] **Step 4: Run all gates.** Expected: green, the repo's own `THIRD_PARTY_NOTICES.md names every ported file…` test unchanged.
- [ ] **Step 5: Commit**

```bash
git add packages/behaviors/src/conventions.test.ts packages/behaviors/THIRD_PARTY_NOTICES.md
git commit -m "test(behaviors): read the UI SDK port base per notices line"
```

### Task 1: Names without hidden or secret text (A1, A8)

Upstream: cede51f3 (`nameOf` part), 83e116e9, a91eb90f, cc2582ec; A8: 4be6e4a1, 898012f5, a3bc191b, 0227ad1d.

**Files:**
- Modify: `$B/src/kernel/accessibleName.ts` and `accessibleName.test.ts` (re-sync to `$U/src/foundation/text/accessible-name.ts` at 64223f12; flip both headers and their NOTICES line to ``(at `64223f12`)``), `$B/src/agent/marks.ts`, `$B/src/agent/registry.ts:238-300` (`componentLabel`), `$B/src/agent/agent.ts:375-405` (`textOrName`, `renderedItems`), `$B/THIRD_PARTY_NOTICES.md`
- Create: `$B/src/agent/agentSectionLandmarks.test.tsx` (port of `$U/test/agent-section-landmarks.test.ts`), `$B/src/agent/agentLabels.test.tsx` (port of `$UR/packages/web/test/agent-labels.test.ts` and `agent-labels-property.test.ts` onto React parts and plain elements)

**Interfaces:**
- Produces in `kernel/accessibleName.ts` (internal, as upstream): `apart(el: Element, name: string): boolean`, `labelElements(el: Element): HTMLLabelElement[]`, both exported next to the existing `namedByContent` and `roleOf` (`marks.ts` imports them); `isHidden` read lazily; `fieldset` named by its first `legend`.
- Produces in `agent/marks.ts`: `nameOf(el: Element): string` (an element's accessible name without `data-agent-hidden` text or a `data-agent-secret` source), `unread = 'input, select, textarea, [hidden]'`, `textOf(el, skip?)` with upstream's `apart` spacing and `unread` skip; `namersOf` internal. `Element.closest` replaces `composedClosest`/`composedContains` (D7).
- Every agent read of a name (`componentLabel`, `textOrName`, `renderedItems`, section names) goes through `nameOf`; `agent.ts` and `registry.ts` stop importing `accessibleName`; only `marks.ts` (`nameOf`, as upstream) imports it, with `apart`, `labelElements`, `namedByContent` and `roleOf`.

- [ ] **Step 1: Write the failing tests.** Port the tests 4be6e4a1, 898012f5, a3bc191b, 0227ad1d and cc2582ec add to `$U/test/accessible-name.test.ts` into `accessibleName.test.ts` (titles upstream's, for example `Save` + `draft` in flex children names `Save draft`). Port `agent-section-landmarks.test.ts` (titles upstream's, including `a legend names its section without its hidden text`, `a legend names its section without its secret text`, `a secret element a legend points to names nothing`). Add (Review Focus 1):
  - `a component labelled from inside data-agent-secret never shows that text to the agent`: a behaviors `Slider` whose thumb has `aria-labelledby="h"`, with `<div data-agent-secret><h2 id="h">Salary 120k</h2></div>`; `JSON.stringify(agent.snapshot())`, `JSON.stringify(await agent.query({}))`, every `observe` record after a trusted PageUp, and the error of `act({ steps: [{ ref: sliderRef, action: 'setValue', args: ['x'] }] })` (the slider's own ref from the snapshot; the bridge refuses the value and quotes `<label> (<ref>)`) contain no `120k`.
- [ ] **Step 2: Run them.** Expected: FAIL (names contain hidden or secret text; `Savedraft`).
- [ ] **Step 3: Implement** the re-sync and the `nameOf` routing; fill the port-map rows (commits and tests). NOTICES: the accessibleName line flips; the two new test files get their own ``(at `64223f12`)`` line and header (every new port file in Tasks 1–16 does the same).
- [ ] **Step 4: Run all gates**, DS included (the kernel name check reads `accessibleName`). Expected: green.
- [ ] **Step 5: Commit**

```bash
git add packages/behaviors
git add -f .superpowers/sdd/2026-12-03-agent-toolkit-upstream-sync/progress.md
git commit -m "refactor(behaviors): keep hidden and secret text out of the names agents read"
```

### Task 2: Inert and `visibility: hidden` regions are out of reach (A2)

Upstream: fc65a638.

**Files:**
- Modify: `$B/src/agent/agent.ts` (`isShown` at :409, `isComponentDisabled` at :460, `buttonsOf`), `$B/THIRD_PARTY_NOTICES.md` (test file names)
- Create: `$B/src/agent/agentSecurity.test.tsx` (port of `$U/test/agent-security.test.ts`)

**Interfaces:**
- Produces in `agent.ts` (internal, as upstream): `visible = { visibilityProperty: true, checkVisibilityCSS: true }`; `isShown(el: HTMLElement): boolean` = `checkVisibility(visible)` (fallback `!el.closest('[hidden]')`) and not inside `[aria-hidden="true"]`; `onPage(el: Element): boolean`; `isInert(parts: Bound[]): boolean` (every shown part inside `[inert]`). An inert component is refused like a disabled one; a nativeField `type="file"` refuses text (fc65a638's file-input half).

- [ ] **Step 1: Write the failing tests.** Port `agent-security.test.ts` (7 tests, titles upstream's: `takes nothing from an agent inside an inert region, like a person`, `a component hidden with visibility: hidden isn't on the page`, …) and fc65a638's `agent-file-input.test.ts` case, on our parts. Upstream's custom-element case is skipped (R291).
- [ ] **Step 2: Run them.** Expected: FAIL on the inert and visibility cases.
- [ ] **Step 3: Implement.** jsdom has no `checkVisibility`: the tests stub `HTMLElement.prototype.checkVisibility` reading `getComputedStyle(el).visibility` and `display` up the tree, restored after each test. Fill the port map.
- [ ] **Step 4: Run all gates.** Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): keep agents out of inert and hidden regions`.

### Task 3: Confirm marks on removed items, and every mark shown (A3)

Upstream: 6d7fcf1d.

**Files:**
- Modify: `$B/src/agent/marks.ts` (`confirmOf`), `$B/src/agent/agent.ts` (the step's `targets`), `$B/src/agent/marks.test.tsx`

**Interfaces:**
- Produces: `confirmOf(elements: Element[], mark = 'data-agent-confirm'): string | undefined` returning every distinct mark text (each trimmed, cut to 200 characters, empty → `This needs a person.`) joined with `'; '`. `humanOnly` keeps calling it with `'data-agent-human'`. Upstream's `changed()` as written: for `setValue` and `clear*` actions a step's targets are `[args[0], current].flat()` without nullish values (the new value plus every item of the current one), else `args[0]`.

- [ ] **Step 1: Write the failing tests.** Port the cases 6d7fcf1d adds to `$U/test/agent-marks.test.ts` into `marks.test.tsx` (titles upstream's), on our `ToggleGroup`. Add `a human-only mark on an item the step removes refuses the step`: a `ToggleGroup` with `multiple` holding `admin`, whose `admin` item carries `data-agent-human`; `setValue([])` fails with a message containing the mark text and the value stays `['admin']`. (Not a closed `Select`: its items render only while open, and `setValue([])` names no item that would open it.)
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement.** Fill the port map.
- [ ] **Step 4: Run all gates.** Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): ask before an agent step removes a marked item`.

### Task 4: A field around a secret control is secret (A4)

Upstream: 433d08b4, 85b8ff81.

**Files:**
- Create: `$B/src/behaviors/fieldRoot.ts` (port of `$U/src/foundation/forms/field-root.ts`, 64223f12 header, new NOTICES line ``(at `64223f12`)``), `$B/src/agent/agentSecretField.test.tsx` (port of `$UR/packages/web/test/agent-secret-field.test.ts` onto `Field` parts with a `useNativeField` password input)
- Modify: `$B/src/primitives/field/fieldPrimitive.ts:70-77` (use `fieldRoot.ts`), `$B/src/agent/registry.ts` (`holdsSecret`, `secretControl`, called where `entry.secret` is computed)

**Interfaces:**
- Produces in `behaviors/fieldRoot.ts`: `fieldRoots` (the realm `WeakMap<Element, () => void>` at `Symbol.for('wds.fieldRoots@1')`, R290); `holdRoot(el: HTMLElement, resync: () => void): () => void` (a recorded modification of upstream's `holdRoot(el)` on a `WeakSet`: `ownControl`'s re-sync needs the `WeakMap` value; the file's header comment says so); `fieldOf(el: Element): Element | null` ported as written: `slotted = el.closest('[data-slot="field"]')`, then walk up from `el` while `node && node !== slotted`, returning the first node in `fieldRoots`, else `slotted`.
- Produces in `registry.ts` (internal): `secretControl(el: Element): boolean`, `holdsSecret(field: Entry, parts: Bound[]): boolean`; a `field` entry is secret when `holdsSecret` is true.

- [ ] **Step 1: Write the failing tests.** Port `agent-secret-field.test.ts` (4 tests, titles upstream's) and 85b8ff81's nested-field case. Add `a field's error text around a password input reads [redacted]`: a `Field` with an error part and a password `useNativeField` input filled `hunter2`; the field entry from `agent.snapshot()` has `errors` equal to `['[redacted]']` and `text` equal to `['[redacted]']`, and `JSON.stringify(agent.snapshot())` contains neither the error text nor `hunter2` (as upstream asserts).
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement.** `fieldPrimitive.ts`'s `ownControl` reads `fieldRoots` from `fieldRoot.ts`; lab markup does not change. Fill the port map.
- [ ] **Step 4: Run all gates**, DS included. Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): treat a field holding a secret control as secret`.

### Task 5: Redact only what a secret entry holds; secret file names (A5)

Upstream: 3930e19a, 2aabc998.

**Files:**
- Modify: `$B/src/agent/agent.ts` (`redact` at :521 and its callers, `renderedItems` / items of a file input), `$B/src/agent/registry.ts` (redaction in `send`)
- Create: `$B/src/agent/agentSecretFileInput.test.tsx` (port of `$UR/packages/web/test/agent-secret-file-input.test.ts` on our `FileInput` parts)

**Interfaces:**
- Produces (internal, as upstream): `shows = ['open', 'visible']`; `redact(entry: Entry, value: unknown, key = 'value'): unknown` (redacts when `entry.secret`, `key` not in `shows`, and the value is neither `''` nor nullish); `unnamed(entry: Entry, items: { value: string; label: string }[])` labels every item `[redacted]` for a secret `file-input`. Every caller passes its key.

- [ ] **Step 1: Write the failing tests.** Port the 3930e19a cases of `$U/test/agent.test.ts` into `act.test.tsx` (titles upstream's, e.g. a secret select's `open` reads `true`, its value `[redacted]`) and the secret file input test.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement.** Fill the port map.
- [ ] **Step 4: Run all gates.** Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): redact only a secret entry's value and file names`.

### Task 6: An agent step commits once (A6)

Upstream: d5c6249e.

**Files:**
- Modify: `$B/src/kernel/dispatch.ts` (`commitFrom`; `createCommit` delegates; add `; fixes from 64223f12: d5c6249e` to its NOTICES line), `$B/src/kernel/definePrimitive.ts:41-56` (`Instance.options`), `$B/src/agent/registry.ts` (`uncommitted`, `commitStep`, recording in `report`), `$B/src/agent/agent.ts` (`stepped`; `commitStep(stepped)` runs inside each step before its `wds:agent-action` and announcement, a commit error counting as `ok: false`, R299)
- Test: `$B/src/agent/act.test.tsx`, `$B/src/kernel/dispatch.test.ts`, `$B/src/agent/registry.test.tsx`

**Interfaces:**
- Produces in `kernel/dispatch.ts`: `commitFrom(ctx: { id: string; name: string; options(): unknown }, source: (reason: string, event?: Event) => ChangeSource): (key: string, value: unknown, details: { reason: string; event?: Event; [extra: string]: unknown }) => void` (`@experimental`); `createCommit(ctx)` returns `commitFrom(ctx, changeSource)` after `trackInput()`.
- Produces in `kernel/definePrimitive.ts`: `Instance.options(): O` (`@experimental`, R289), the instance's current options.
- Produces in `registry.ts`: `commitStep(step?: { entry: Entry; secret: boolean }): void` (throws the first commit error, `The commit of <label> (<ref>) failed: [redacted]` for a secret entry); `uncommitted` on `wds.agent.uncommitted@1` (R290), keyed by entry ref.

- [ ] **Step 1: Write the failing tests.** Port the d5c6249e cases of `$U/test/agent.test.ts` into `act.test.tsx` (titles upstream's; slider, numberInput and otpInput stand in for theirs), and `commitFrom fires on<Key>Commit with the given source` in `dispatch.test.ts`. Add (Review Focus 2) in `registry.test.tsx`: `a second copy's agent commits a first copy's slider once`: render the slider, then `rs.resetModules()` and `await import('./index')` for a second copy (as `an agent from a second copy lists…` does); the second copy's agent `setValue(40)` on a first-copy `Slider` with `onValueCommit` spy → called once with `40` and `details.source === 'agent'`. Add (R299) `a step whose commit throws reports ok false in wds:agent-action`: a `Slider` whose `onValueCommit` throws; one event with `detail.ok === false`, the step fails with the commit error, and the announcement says nothing of a change.
- [ ] **Step 2: Run them.** Expected: FAIL (`onValueCommit` never called for an agent). The phase 1 `wds:agent-action`, announce and `isAgentEvent` tests stay green unchanged.
- [ ] **Step 3: Implement.** Fill the port map.
- [ ] **Step 4: Run all gates**, DS included (`Instance` changed). Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): commit an agent's change once its step has taken`.

### Task 7: A canceled step, or one that changed nothing, fails (A7)

Upstream: 60c23848, 1eb139e1.

**Files:**
- Modify: `$B/src/kernel/createChange.ts:79` (pass the source to `cancels`), `$B/src/kernel/watchers.ts` (`cancels` listener type), `$B/src/agent/agent.ts` (`moves`, `openAfter`, the `goal` check and the changed-nothing wait in `perform`), `$B/src/agent/registry.ts` (`canceled`), `docs/metrics/contract.md:107` (R296)
- Create: `$B/src/agent/agentChangedNothing.test.tsx` (port of `$U/test/agent-changed-nothing.test.ts`)

**Interfaces:**
- Consumes: `cancels` (`wds.cancels@1`).
- Produces: `cancels: Set<(id: string, key: string, source: ChangeSource) => void>` (R289); in `agent.ts` (internal, as upstream) `moves = /^(increment|decrement|next|previous|toggle|insert|remove)([A-Z]|$)/`, `openAfter = { open: true, show: true, close: false, hide: false }`; errors `<action> on <label> (<ref>) changed nothing: it is still <value>.` and `… didn't take…` exactly as upstream.

- [ ] **Step 1: Write the failing tests.** Port the 10 tests (titles upstream's), with our `NumberInput`, `Popover`, `Accordion`, `FileInput` and nativeField parts; `a close of a menubar with no menu open passes` is skipped (R292). Review Focus 3 is upstream's `an increment the app turns down and makes itself a moment later passes`. Add `a canceled step reports ok false and canceled true in wds:agent-action` (one event, `detail.ok === false`, `detail.canceled === true`).
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement**; add R296's sentence to the contract. NOTICES: the `src/kernel/createChange.ts` line gains `; fixes from 64223f12: 60c23848` (R285; the 1eb139e1 part lives in `agent.ts`). Existing `act.test.tsx`/`gates.test.tsx` tests whose outcome changes get upstream's assertions; each is listed in the ledger with the upstream test that justifies it.
- [ ] **Step 4: Run all gates.** Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): fail an agent step the app cancels or that changed nothing`.

### Task 8: Looking at a closed list takes no focus (A9)

Upstream: 3c6a6825, 9a7bdc08.

**Files:**
- Create: `$B/src/behaviors/looking.ts` (port of `withoutFocus` / `looking` from `$U/src/foundation/popups/popup.ts`, 64223f12 header, NOTICES line ``(at `64223f12`)``), `$B/src/agent/agentLookOpen.test.tsx` (port of `$U/test/agent-look-open.test.ts` and `$UR/packages/web/test/agent-open-list.test.ts`)
- Modify: `$B/src/agent/agent.ts:1578-1607` (`listItems`: open only `open === false` lists, inside `withoutFocus`, still through the `setOpen` adapter under `asAgent` (R279), never `api.setOpen`); `$B/src/primitives/select/selectPrimitive.ts`, `$B/src/primitives/menu/menuPrimitive.ts` and `popoverPrimitive.ts` only if a ported test fails there (opening already keeps focus for an agent, R265, and their close restore already skips the trigger through `keepsFocus`; add `|| isLooking(trigger)` to that check if the look's close still refocuses). Select, menu and popover use neither `focusTrap.ts` nor `modal.ts` (only dialog, tour and toast region do), so `overlay.ts`, `focusTrap.ts` and `modal.ts` change only if a failing test needs them; if they do, `focusTrap.ts` and `modal.ts` keep their 220c1a0 header and their NOTICES lines gain `; fixes from 64223f12: 3c6a6825, 9a7bdc08` (R285).

**Interfaces:**
- Produces in `behaviors/looking.ts`: `withoutFocus<T>(elements: Element[], run: () => Promise<T>): Promise<T>`; `isLooking(el: Element | null | undefined): boolean`; the set at `Symbol.for('wds.agent.looking@1')` (R290).
- A list the agent opens to look at is quiet: no focus in, no `inert` written, no focus return on close (upstream `quiet`).

- [ ] **Step 1: Write the failing tests.** Port upstream's tests except the `, modal` variant (titles upstream's, including `looking at a closed list's items moves no focus`; Review Focus 5) with upstream's assertions as written: a `MutationObserver` on `document.body` (`attributeFilter: ['inert']`, `subtree: true`) started before the step collects nothing during it, a spy on `HTMLElement.prototype.focus` records no calls, and `document.activeElement` is unchanged. Upstream's `, modal` variant mounts `select({ modal: true })`; we have no modal select or menu, so it is skipped in the port map (R292). In its place, under our own title, `looking at a closed select inside an open modal dialog moves no focus and writes no inert`: an open modal `Dialog` holding a closed `Select`, focus on a field in the dialog; the observer (started after the dialog opened) collects nothing, the focus spy records nothing, `document.activeElement` is unchanged.
- [ ] **Step 2: Run them.** Expected: FAIL. The phase 1 test-id ref, `wds:agent-action`, announce, `isAgentEvent` and R279 opening tests stay green unchanged.
- [ ] **Step 3: Implement.** Fill the port map.
- [ ] **Step 4: Run all gates**, DS included. Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): keep focus in place when the agent looks at a closed list`.

### Task 9: Refusal bookkeeping, hidden subscribers, `signal` and late takes (A10, A13)

Upstream: a250f6ec, a6dc4e03, ea48fe1e, 8573f8f9, dacbb42f, 89c6267f.

**Files:**
- Modify: `$B/src/agent/agent.ts` (`stays`, `refusedBy`, `subscribe`, `act`'s queue, the two-frame wait), `$B/src/agent/tools.test.tsx`
- Create: `$B/src/agent/agentLateTake.test.tsx` (port of `$U/test/agent-late-take.test.ts`)

**Interfaces:**
- Produces on `Agent`: `act(input: { steps: AgentStep[] }, options?: { signal?: AbortSignal }): Promise<AgentOutcome>` (an aborted signal ends a step waiting on `allow`; a queued `act` whose signal aborts settles with upstream's error); `registerTools` reports a refusal by its own `allow` without "the person said no".

- [ ] **Step 1: Write the failing tests.** Port the cases those commits add to `$U/test/agent.test.ts` into `act.test.tsx` / `tools.test.tsx` / `observe.test.tsx` (titles upstream's), and the late-take test.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement.** Fill the port map.
- [ ] **Step 4: Run all gates.** Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): settle aborted acts and keep refusals and late takes apart`.

### Task 10: Input-shape and read-only refusals (A11, A12)

Upstream: 452f851f, 0118f402 (read-only element half), 1455dbca, 2b4ed26a, 02a13690, 820783e9, 982d9c90, 2c51e5d5.

**Files:**
- Modify: `$B/src/agent/agent.ts` (`valueFor`, `perform`), `$B/src/primitives/nativeField/nativeFieldPrimitive.ts` (`readonly` / `aria-readonly` on the element; maxlength; R287 comment)
- Create: `$B/src/agent/agentInputShape.test.tsx` (ports of `$UR/packages/react/test/agent-input-read-only.test.tsx`, `agent-single-value.test.tsx`, `$U/test/agent-list-args.test.ts`, and these commits' `agent.test.ts` cases)

**Interfaces:**
- Produces (internal, as upstream): `valueFor` refuses grouped digits (`"1,499.5"`), an object, flag or list for one number, a range slider value that isn't one number per thumb, a list or empty text for a radio group, and wraps one value into a list of one where a list is taken; a text field takes only text within `maxLength`; an element with `readonly` or `aria-readonly="true"` refuses like `state.readOnly`. Messages exactly upstream's.

- [ ] **Step 1: Write the failing tests** (titles upstream's), on our `Slider`, `NumberInput`, `RadioGroup`, `Select multiple`, `Tree` and nativeField parts.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement.** Fill the port map.
- [ ] **Step 4: Run all gates.** Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): refuse agent values of the wrong shape and read-only fields`.

### Task 11: Generic find, press and snapshot fixes (A14)

Upstream: 4e529d21, b003f2a6, 85ff8591, b8abeb63, 56a7c939, 1869178b, 855bc7fd, 38efb100, 0d77e539, 99457028 (non-shadow half).

**Files:**
- Modify: `$B/src/agent/agent.ts` (`find`, `buttonsOf`, `ownButton`, `triggersOf`, `pressing`, ambiguity message), `$B/src/agent/registry.ts` (`rowOf` header row; page order)
- Create: `$B/src/kernel/order.ts` (port of `documentOrder`, `inDocumentOrder`, `isAfter` from `$U/src/foundation/kernel/order.ts`; `createOrder` skipped; 64223f12 header, NOTICES line), `$B/src/agent/agentPageOrder.test.tsx` (ports of `$U/test/agent-trigger-order.test.ts`, `$UR/packages/react/test/agent-nested-page-order.test.tsx`, `$UR/packages/web/test/agent-trigger-button.test.ts`)

**Interfaces:**
- Produces in `kernel/order.ts`: `isAfter(node: Node, later: Node): boolean`, `documentOrder(a: Node, b: Node): number`, `inDocumentOrder<E extends { el: HTMLElement }>(entries: E[]): E[]` (all `@internal`, not exported from `.`).
- The exit marker for 855bc7fd is ours and is not an attribute: `data-state="closed"` is the resting state of fully shown parts (unselected tab triggers `tabsPrimitive.ts:135`, accordion items and triggers `accordionPrimitive.ts:53/182`, tooltip triggers `tooltipPrimitive.ts:382`, stepper items). The exact predicate, in `agent.ts`: a bound part named `content` is not shown while its instance's store reads `open === false` and `mounted === true` (the overlay's exit, `primitives/overlay.ts` `presences`). No other part and no ancestor check changes.

- [ ] **Step 1: Write the failing tests** (titles upstream's), plus these commits' `agent.test.ts` cases into `agent.test.tsx` / `act.test.tsx`. Add `an exiting popup's content is not shown, a closed trigger is`: a closed `Accordion` item's trigger, an unselected `Tabs` trigger and a closed `Tooltip`'s trigger stay in the snapshot and are pressable, while a `Popover` content still exiting after close (presence held open) is left out.
- [ ] **Step 2: Run them.** Expected: FAIL. The phase 1 test-id ref, `wds:agent-action`, announce, `isAgentEvent` and R279 opening tests stay green unchanged.
- [ ] **Step 3: Implement.** Fill the port map.
- [ ] **Step 4: Run all gates.** Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): port the agent's find, press and page-order fixes`.

### Task 12: Reach behind closed tabs, sections and pages; `expect` (A15, part 1)

Upstream: cede51f3, 1c511357.

**Files:**
- Modify: `$B/src/agent/agent.ts` (`reveal`, `find`, `query`, `perform`, `agentTools` input schemas), `$B/src/agent/registry.ts` (`placeOf`, `keepOffPage`, `leftFrom`), `$B/src/primitives/pagination/paginationPrimitive.ts` (`reveals: true`; tabs `tabsPrimitive.ts:59` and accordion `accordionPrimitive.ts:156` already have it), `$L/API_CONVENTIONS.md` §17 (R298: pagination joins `reveals`; `expect` described as a read-only step), `docs/metrics/contract.md` (R297)
- Create: `$B/src/agent/agentPlaces.test.tsx` (cede51f3's `agent.test.ts` cases and `$UR/packages/web/test/agent-marked-places.test.ts`)

**Interfaces:**
- Produces on `Agent` (as upstream): `query(input: { text?: string; within?: string; kind?: string; closed?: boolean; from?: string }): Promise<…>` returning upstream's shape with `more`; the `expect` action (`{ ref, action: 'expect', args: [value] }`, checks value, checked state or row text, changes nothing; one `wds:agent-action` with `action: 'expect'`, `reason: null`, `ok` = matched, never announced, R297); `A > B` places in a step's `ref`; `malformed` input errors; `min`/`max` refuse instead of clamping.

- [ ] **Step 1: Write the failing tests** (titles upstream's), on our `Tabs`, `Accordion`, `Pagination` parts; sheet cases skipped (R292). Add (R297) `an expect step reports one wds:agent-action and announces nothing`: a matching and a mismatching `expect` each dispatch one event (`action: 'expect'`, `reason: null`, `ok` true then false) and the live region stays empty.
- [ ] **Step 2: Run them.** Expected: FAIL. The phase 1 test-id ref, `wds:agent-action`, announce, `isAgentEvent` and R279 opening tests stay green unchanged.
- [ ] **Step 3: Implement.** Fill the port map.
- [ ] **Step 4: Run all gates.** Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): let an agent step reach components behind closed tabs, sections and pages`.

### Task 13: Read more in one call; tool errors; staged refs (A15 part 2, A17)

Upstream: 145f4ed5, e7f240f2 (agent and `stage.ts` halves).

**Files:**
- Modify: `$B/src/agent/agent.ts` (press by text in an open component or row, the `closed` snapshot entry, dialog text, placeholder, `registerTools` returning errors, `agentTools` text verbatim, R295), `$B/src/agent/stage.ts` (lookup by `within: ref`, skip the `closed` entry; refs past the snapshot limit), `$B/src/agent/history.test.tsx`
- Test: `$B/src/agent/agent.test.tsx`, `tools.test.tsx`

**Interfaces:**
- Produces: `stageChanges` keeps upstream's 64223f12 signature; snapshot entries may include upstream's `closed` entry; tool calls resolve `{ isError: true, content }` on failure as upstream.

- [ ] **Step 1: Write the failing tests.** Port 145f4ed5's and e7f240f2's agent and stage cases (titles upstream's; the `stageChanges` cases of `$U/test/canvas-blocks.test.ts` into `history.test.tsx`).
- [ ] **Step 2: Run them.** Expected: FAIL. The phase 1 test-id ref, `wds:agent-action`, announce, `isAgentEvent` and R279 opening tests stay green unchanged (press by text still clicks through the marked click, R275).
- [ ] **Step 3: Implement.** Fill the port map.
- [ ] **Step 4: Run all gates.** Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): let an agent read more of the page in one call`.

### Task 14: Per-primitive agent fixes: lists and groups (A16, part 1)

Upstream: toggleGroup 0e2ca5b3, efc9b6b6, 78a66e3a, 926c640e; checkbox group 362a853e, 9827083a, 1f548040; tree and accordion abed07b3, a14cbce3, 1c5bbbfa, 8f985e90; select and listbox b6db62a2, 87f4ecea, 3c7c0df0, 71c1a4d6, 357fa1ce, 47aac04c, 074ac1c4; hidden name 3bf9eef4. (c74cb9d7 is skipped by R291's parity row; its tests are skipped in the port map with that reason.)

**Files:**
- Modify: `$B/src/primitives/{toggleGroup,checkbox,tree,accordion,select,listbox}/*Primitive.ts` (`agent` keys), `$B/src/agent/agent.ts`, `$B/src/agent/registry.ts` (`remember`: 3bf9eef4 keeps the last label while every part is hidden, and a fresh hidden entry claims no ref until it shows), `$B/src/agent/agentLists.test.tsx`, `$B/src/agent/agentKeys.test.tsx` (SAMPLES: `checkboxGroup.setAll: [true]`), `$L/API_CONVENTIONS.md` §17 (R298: `setAll` joins the verb list)
- Create: `$B/src/agent/agentGroups.test.tsx` (ports of `$U/test/agent-toggle-value.test.ts`, `agent-secret-groups.test.ts`, `agent-tree-item-names.test.ts`, `agent-hidden-items.test.ts`, `agent-one-item-label.test.ts`, `$UR/packages/react/test/agent-toggle-group-disabled.test.tsx`, `agent-toggle-own-callback.test.tsx`, `agent-checkbox-group-items.test.tsx`, `agent-expand-nowhere.test.tsx`, `$UR/packages/web/test/agent-hidden-name.test.ts`)

**Interfaces:**
- Produces: checkbox group `agent: { actions: { setValue, setAll: (api, checked: boolean) => …selection.set(checked ? <every enabled item value> : []) }, items }` where `items` lists its checkboxes (hidden ones out); tree `setExpanded` / `setChecked` take an item's label; accordion and tree `open` / `close` throw upstream's message when there is nowhere to go; toggleGroup refuses releasing a disabled pressed item and emptying a non-deselectable group, and a secret group answers alike whatever it holds; a component whose parts are all hidden (a closed tab's panel) keeps the name it had (3bf9eef4). No tabs primitive change: what is mounted never depends on `details.source` (API_CONVENTIONS §2).

- [ ] **Step 1: Write the failing tests** (titles upstream's); navigation-menu cases of `agent-hidden-items` skipped (R292); c74cb9d7's tabs tests skipped (R291 parity row).
- [ ] **Step 2: Run them.** Expected: FAIL. The phase 1 test-id ref, `wds:agent-action`, announce, `isAgentEvent` and R279 opening tests stay green unchanged.
- [ ] **Step 3: Implement.** Fill the port map.
- [ ] **Step 4: Run all gates**, DS included (`API_CONVENTIONS.md` and primitives changed). Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): port the agent fixes for lists and groups`.

### Task 15: Per-primitive agent fixes: popups and single controls (A16, part 2)

Upstream: popup b2711e71; command cf6c86f4, f8a1e01c, b30d1560; fileInput 90a50f2d; slider 6776fc26, 8250b4db; toast 0e80ddb8, 2087c1e4; tooltip 005c6ebb; dialog d985a1d2; checkbox cdc84c2c; field 51a6a79f; group input 65315798; row popup df2999f8; placeholder c29512ef.

**Files:**
- Modify: `$B/src/primitives/{command,fileInput,slider,toast,tooltip,dialog,checkbox,switch,field}/*Primitive.ts` (`agent` keys), `$B/src/agent/agent.ts` (`staysClosed`, `toastButtons`), `$B/src/agent/registry.ts`, `$B/src/agent/agentKeys.test.tsx` (SAMPLES: `command.run: ['a']`, `fileInput.remove: ['a.txt']`), `$L/API_CONVENTIONS.md` §17 (R298: `run` and `remove` join the verb list; a file input takes only `remove(name)` and never adds files)
- Create: `$B/src/agent/agentControls.test.tsx` (ports of `$U/test/agent-command-run.test.ts`, `agent-file-input.test.ts` (rest), `agent-field-errors.test.ts`, `$UR/packages/react/test/agent-command-run.test.tsx`, `agent-own-run.test.tsx`, `agent-open-disabled-trigger.test.tsx`, `agent-shared-dialog-row.test.tsx`)

**Interfaces:**
- Produces: command `agent.actions.run: (api, item: string) => boolean` (one command per call, its own `run` args, refused when the query or page hides it), backed by a new `api.run(value?: string): boolean` on the command api, as upstream: `items.get(key)?.el?.click()` where `key` is `value`, or `store.get().highlighted` when no value is given, returning whether an element existed (the agent's `asAgent` / `withSource('agent')` already gives the click its source; `clickForKey` needs a key event and would report `programmatic`); fileInput `agent.actions.remove: (api, name: string) => void` (removes the one file of that name through `api.remove(file)`, refuses an unknown name); `staysClosed(instance, parts): boolean` as upstream; toast action and close listed and pressable; a closed tooltip on a listed trigger left out of the snapshot; checkbox and switch snapshots drop the default `value: 'on'`; field errors shown as text.

- [ ] **Step 1: Write the failing tests** (titles upstream's), on our parts, including the "no command runs the highlighted one" case.
- [ ] **Step 2: Run them.** Expected: FAIL. The phase 1 test-id ref, `wds:agent-action`, announce, `isAgentEvent` and R279 opening tests stay green unchanged.
- [ ] **Step 3: Implement.** Fill the port map.
- [ ] **Step 4: Run all gates**, DS included. Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): port the agent fixes for popups and single controls`.

### Task 16: The sweep test, the rest of the oracle, and the bridge's port base (A18)

**Files:**
- Create: `$B/src/agent/agentSweep.test.tsx` (port of `$U/test/agent-sweep.test.ts`)
- Modify: the agent test files that still miss a ported test; `$B/THIRD_PARTY_NOTICES.md` (flip the `src/agent/{registry,marks,observe}.ts`, `src/agent/agent.ts` and `src/agent/history.ts` lines to ``(at `64223f12`)``; add `agentSweep.test.tsx` on its own marked line); line 1 of every file those lines name

**Interfaces:**
- Consumes: Tasks 1–15. Produces: no API; the port map complete.

- [ ] **Step 1: Write the failing test.** Port `no tool reads what is private, and no step or look changes what needs a person` on a page built from our parts with `data-agent-hidden`, `data-agent-secret`, `data-agent-confirm` and `data-agent-human` content, running `snapshot`, `query({ closed: true })`, `act` (every action of every entry) and `observe`, asserting no secret string appears in any output and no marked value changed.
- [ ] **Step 2: Run it.** Expected: PASS if Tasks 1–15 are complete; any failure names the leak to fix in this task.
- [ ] **Step 3: Close the port map.** Every row of both ledger tables is `ported: <file> / <title>` or `skipped: <R291/R292 reason>`; port any `pending` test now. Check: `git -C $UR diff 220c1a0 64223f12 -- packages/core/src/page` hunks each map to a ported row or a skip.
- [ ] **Step 4: Flip the bridge lines and headers.** Then `npx rstest run src/conventions.test.ts`. Expected: green (no `wrong header`).
- [ ] **Step 5: Run all gates**, DS included. Expected: green.
- [ ] **Step 6: Commit** `test(behaviors): port the agent sweep and move the bridge's port base to 64223f12`.

### Task 17: Shortcuts: a keydown with no key; symbol keys (B1)

Upstream: 4c9967d1, ac251ffb.

**Files:**
- Modify: `$B/src/behaviors/shortcut.ts:71-110` (`matchesKey`, `matchesShortcut`), `shortcut.test.ts`, NOTICES (`fixes from 64223f12: 4c9967d1, ac251ffb`)

**Interfaces:**
- Produces: `matchesKey(event: KeyboardEvent, key: string): boolean` returns `false` when `typeof event.key !== 'string'`; `matchesShortcut(event, '?')` matches with Shift held when the symbol needs it (upstream's `symbol` rule).

- [ ] **Step 1: Write the failing tests.** Port the two commits' `$U/test/shortcuts.test.ts` cases. Add (Review Focus 4) `a keydown with no key matches nothing and throws nothing`: `matchesKey(new Event('keydown') as KeyboardEvent, 'k')` is `false`; with `bindShortcut(document, event => matchesShortcut(event, 'mod+k'), spy)` bound (its signature is `bindShortcut(doc, match: (event) => boolean, handler)`, `shortcut.ts:115`), `expect(() => document.dispatchEvent(new Event('keydown'))).not.toThrow()` and `expect(spy).not.toHaveBeenCalled()`.
- [ ] **Step 2: Run them.** Expected: FAIL (TypeError on `event.key.length`; `?` with Shift unmatched).
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run all gates**, DS included (lab SearchModal). Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): ignore a keydown with no key and match shifted symbols`.

### Task 18: File input text and empty loader results (B2, B3)

Upstream: 1b357fa7, 91bea177 (async-options half).

**Files:**
- Modify: `$B/src/primitives/nativeField/nativeFieldPrimitive.ts` (`setValue`: refuse non-empty text on `type="file"`, R287 comment), `$B/src/behaviors/asyncOptions.ts:125-129` (`result?.items ?? []` and `!!result?.hasMore`, NOTICES `fixes from 64223f12: 91bea177`), `$B/src/react/useNativeField.test.tsx`, `$B/src/behaviors/asyncOptions.test.ts`

**Interfaces:**
- Produces: nativeField `api.setValue(value: string): boolean` returns `false` without writing for a file input and non-empty `value`; `asyncOptions` treats a loader result of `undefined` as `{ items: [] }`: both reads of `result` (line 125's items and line 129's `hasMore`) are optional.

- [ ] **Step 1: Write the failing tests.** `setValue refuses text on a file input`: a `useNativeField` file input; `api.setValue('a.txt')` is `false` and throws no `InvalidStateError`; `setValue('')` is accepted. `a loader that resolves nothing leaves the list idle and empty`: `load` resolves `undefined` → `status === 'idle'`, `items` `[]`, `hasMore === false`. Port 1b357fa7's and 91bea177's tests where they apply.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run all gates**, DS included. Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): refuse text on a file input and read an empty loader result`.

### Task 19: Drag capture after the threshold; sub-step nudges (B4)

Upstream: 7bb89c29, 7053eddd.

**Files:**
- Modify: `$B/src/behaviors/drag.ts:110-117` (capture on the first move past `threshold`), `$B/src/behaviors/move.ts:156` (nudge rounding), `drag.test.ts`, `move.test.tsx`, NOTICES

**Interfaces:**
- Produces: `bindDrag` calls `setPointerCapture` only once a drag starts (immediately when there is no `threshold`); `move`'s key nudge keeps a step below 1, as upstream's 7053eddd.

- [ ] **Step 1: Write the failing tests.** Port the two commits' tests (titles upstream's). Add `a press that lifts before the threshold clicks the pressed child button`: jsdom has no `setPointerCapture`, so stub `HTMLElement.prototype.setPointerCapture = rs.fn()` (restored `afterEach`); a `<button>` with a click spy inside `node`; a `pointerdown` listener on `node` calls `bindDrag(node, event, { threshold: 4, onMove: rs.fn() })` (signature `bindDrag(el, down: PointerEvent, options)`, `drag.ts:95`); drive it with `userEvent.pointer([{ keys: '[MouseLeft]', target: button }])` and no move → the stub was not called and the button's click spy ran once.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement.** (R288: lab Canvas has no DS counterpart; the fix restores a lost click.)
- [ ] **Step 4: Run all gates**, DS included. Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): capture a drag's pointer past its threshold and keep sub-step nudges`.

### Task 20: Focus trap re-check after Safari's Tab (B5)

Upstream: 8060d16d.

**Files:**
- Modify: `$B/src/behaviors/focusTrap.ts:126-137`, `focusTrap.test.ts`, NOTICES

**Interfaces:**
- Produces: after a Tab the trap lets through, a `setTimeout(0)` check moves focus back to the first or last tabbable when `document.activeElement` left the trap.

- [ ] **Step 1: Write the failing test.** Port 8060d16d's test: Tab from a text field inside the trap, then (as Safari) move focus to `document.body` without `focusin`; after the timer, focus is back inside the trap.
- [ ] **Step 2: Run it.** Expected: FAIL.
- [ ] **Step 3: Implement.** (R288 (b): lost focus.)
- [ ] **Step 4: Run all gates**, DS included. Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): keep focus in a trap when Safari's Tab skips its buttons`.

### Task 21: Keyboard skips hidden and inert items (B6)

Upstream: f52f0494, 8636bcf7.

**Files:**
- Modify: `$B/src/behaviors/rovingFocus.ts` (`focusable` skips hidden, `display:none` and `[inert]` elements), `$B/src/primitives/menu/menuPrimitive.ts:365` (`enabled()`), `rovingFocus.test.tsx`, `src/react/parts/menu/Menu.test.tsx`, NOTICES

**Interfaces:**
- Produces: a mounted item whose element is `hidden`, computed `display: none`, or inside `[inert]` is not focusable for arrows, Home/End, PageUp/PageDown and typeahead, in menu and in every `rovingFocus` user (tabs, toolbar, toggle group, radio group, tree). A data-mode item without an element keeps today's rule.

- [ ] **Step 1: Write the failing tests.** Port the two commits' tests onto `Menu` and `Tabs` (titles upstream's). Add `ArrowDown skips a hidden toolbar button`.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement.** (R288 (b): Zag's `getElements` keeps hidden items and focus is lost on them; DS renders none, so nothing a DS user relies on changes. Ledger row.)
- [ ] **Step 4: Run all gates**, DS included. Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): skip hidden and inert items in keyboard navigation`.

### Task 22: checkPattern false failures; export `settle` (B7)

Upstream: 203f75c1, 83c18633, 0406bb16, a63834dc, b013fba0.

**Files:**
- Modify: `$B/src/testing/{aria,patternLists,patternControls,patternPopups,checkPattern,input,index}.ts` (`index.ts` exports `settle`, which already lives in `input.ts`), `checkPattern.test.ts`, NOTICES (each changed ported file's line, `input.ts` included, gains its `fixes from 64223f12: <shas>` suffix)

**Interfaces:**
- Produces: `withRole` drops elements unreachable by a screen reader (`aria-hidden`, `inert`); the listbox a combobox opens is exempt from the tab-stop and Space rules; read-only controls pass with a "must not change" check (`isReadOnly`); `aria-modal` is required only when the page behind is inert (`isPageInert`); `settle` exported from `./testing` (`@experimental`).

- [ ] **Step 1: Write the failing tests.** Port the five commits' `$U/test/check-pattern.test.ts` cases (titles upstream's).
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement**; remove the per-caller hidden filters `withRole` now covers.
- [ ] **Step 4: Run all gates**, DS included (lab tests call checkPattern). Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): stop checkPattern failing hidden, read-only and combobox-owned elements`.

### Task 23: Number and date parsing (B8)

Upstream: e7f240f2 (number half), e844918d, b67d81d2.

**Files:**
- Modify: `$B/src/text/number.ts:62-67,132`, `$B/src/date/parse.ts`, `number.test.ts`, `parse.test.ts`, NOTICES

**Interfaces:**
- Produces: `parseNumber` refuses group separators after the decimal (`"1.5,3"` in `en` → `NaN`); full-width and other IME digits fold to Latin in number and date parsing; a unit's every plural form parses back (`ru`, `unitDisplay: 'long'`: `"2 дня"` → 2, `"5 дней"` → 5).

- [ ] **Step 1: Write the failing tests.** Port the three commits' cases (titles upstream's); the Arabic word map is skipped (D10).
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: DS check (R288).** Compare the lab `NumberInput` typed-input path with Zag's number parser (`@internationalized/number` `NumberParser`) on `"1.5,3"` and `"１２"`; a fix whose input DS parses differently is skipped by R288 (`it.skip` + ledger row), since the lab `NumberInput` and `DateInput` parse through these functions. Then implement the rest.
- [ ] **Step 4: Run all gates**, DS included. Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): parse IME digits and plural units and refuse groups after the decimal`.

### Task 24: Tab stop of a viewport that doesn't scroll; scroll-driven exits (B9, B10)

Upstream: 4a222ce7, f5d0ab3f.

**Files:**
- Modify: `$B/src/behaviors/tabbable.ts:142-160` (`bindTabStop` option `skipWhenUnwanted`), `$B/src/primitives/scrollArea/scrollAreaPrimitive.ts:284`, `$B/src/behaviors/presence.ts` (`whenFinished` drops animations on a scroll timeline), `tabbable.test.ts`, `presenceSettle.test.ts`, NOTICES

**Interfaces:**
- Produces: `bindTabStop(el, wanted: () => boolean, { skipWhenHolding?: boolean; skipWhenUnwanted?: boolean })` (the new option in the third argument, as upstream: `stop = want && !holds ? '0' : skipWhenHolding || (skipWhenUnwanted && !want) ? '-1' : null`), `scrollAreaPrimitive.ts:284` passing `bindTabStop(el, wanted, { skipWhenUnwanted: true })`, keeps a viewport whose overflow is under 1px out of the tab order; `whenFinished` ignores an animation whose `timeline` has a `source`.

- [ ] **Step 1: Write the failing tests.** Port both commits' tests (titles upstream's).
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: DS check (R288)** for B9: read `@zag-js/scroll-area`'s viewport tabindex rule; record. B10 is (b) (an exit that waits for its timeout). Implement.
- [ ] **Step 4: Run all gates**, DS included. Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): drop sub-pixel tab stops and scroll-driven exit waits`.

### Task 25: Number input wheel, OTP digits, period keys, listbox paging (B12; B11 skipped)

Upstream: c705ecf3, a2dfb9e4, e028570f, c1a9a865. B11 (3f14aca9): skipped by R288a.

**Files:**
- Modify: `$B/src/primitives/numberInput/numberInputPrimitive.ts:518`, `$B/src/primitives/otpInput/otpInputPrimitive.ts:116`, `$B/src/primitives/dateInput/dateInputModel.ts:308`, `$B/src/primitives/listbox/listboxPrimitive.ts`, their tests, NOTICES

**Interfaces:**
- Produces: the wheel handler returns when `event.defaultPrevented`; OTP `numeric` accepts digits of other scripts and stores them folded to Latin; `typePeriod` picks pm for `p` where both period names start with it; listbox passes `page` to `createRovingFocus` (the option is `page`, `rovingFocus.ts:55`; if the DS check passes, c1a9a865 supersedes R85 for the listbox).

- [ ] **Step 1: Write the failing tests.** Port the four commits' tests (titles upstream's).
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: DS check (R288)** per fix against `@zag-js/number-input` (wheel), `@zag-js/pin-input` (`numeric` pattern), react-aria's date segment period typing, and PageUp/PageDown in the option list of an open DS `Select` (`components/Select`; DS has no Listbox); port each that passes, `it.skip` + ledger row for each that doesn't. Record B11's skip.
- [ ] **Step 4: Run all gates**, DS included. Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): port the number, OTP, period and listbox paging fixes DS shares`.

### Task 26: Window guard, linear locale tags, modal gutter, incremental virtualizer, scaled reveal (B13, B14)

Upstream: 1b184b44, c0373e43, c8bb0c57, 19916579, cb87d505.

**Files:**
- Modify: `$B/src/text/match.ts:121`, `$B/src/text/locale.ts:9`, `$B/src/behaviors/modal.ts:181`, `$B/src/behaviors/virtualizer.ts:307`, `$B/src/behaviors/scrollToItem.ts` (R287 comment or header per its size), their tests, NOTICES

**Interfaces:**
- Produces: `match.ts` adds the language listener only when `typeof window.addEventListener === 'function'`; the locale tag regex is linear; `--scrollbar-width` is written only when the page has a gutter; a measured row shifts only the later rows' starts (`starts[i] += change`); `scrollToItem` scales deltas by `offsetHeight / rect.height`.

- [ ] **Step 1: Write the failing tests.** Port the five commits' tests (titles upstream's), including `$U/test/virtualizer-measure-cost.test.ts` (keys read per measure stay O(rows after it)). Add `a long locale tag parses in linear time`: time parsing a 10k- and an 80k-character tag and require the ratio to stay under 20 (no wall-clock limit: Rstest runs in 3 loaded CI shards).
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run all gates**, DS included. Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): port the guard, locale, gutter, virtualizer and reveal fixes`.

### Task 27: Enter submits the form beside a date input, select or listbox (B16, R293)

Upstream: 4c25b938, 7e5834f6.

**Files:**
- Probe (throwaway, deleted before commit): `$L/enterSubmit.probe.test.tsx`
- Modify (only for widgets the probe confirms): `$B/src/primitives/dateInput/segmentBinding.ts`, `$B/src/primitives/{select,listbox}/*Primitive.ts`; create `$B/src/behaviors/submit.ts` (port of `submitImplicitly` from `$U/src/foundation/forms/form.ts`, 64223f12 header, NOTICES line) if any is confirmed

**Interfaces:**
- Produces (if confirmed): `submitImplicitly(el: Element): void` (the form's default button, else `requestSubmit()`), called on Enter by each confirmed widget when Enter does nothing else.

- [ ] **Step 1: DS probe.** For DS `DateInput` (Enter in a segment), DS `Select` (Enter on the closed trigger) and the option list of an open DS `Select` (`components/Select`; DS has no Listbox, so it stands in for the lab listbox), each inside `<form onSubmit={spy}>`, press Enter with user-event. Run `cd packages/design-system && npx rstest run src/lab/enterSubmit.probe.test.tsx`. Record each result in the ledger; delete the file.
- [ ] **Step 2: Write the failing tests** for the confirmed widgets only, porting the two commits' tests (titles upstream's) onto our parts. If none is confirmed, record B16 as skipped by R288 and go to Step 5 with a ledger-only change.
- [ ] **Step 3: Run them.** Expected: FAIL.
- [ ] **Step 4: Implement; run all gates**, DS included. Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): let Enter submit the form beside the inputs DS submits from` (or, if none: no commit; the ledger row is committed with Task 28).

### Task 28: Page inert, wobbling taps, own content names (B17)

Upstream: 0c63e51e, 7d2667b0, ff7a63a8, e23306f7.

**Files:**
- Modify: `$B/src/behaviors/modal.ts:283,345-360`, `$B/src/primitives/dialog/dialogPrimitive.ts:431`, `$B/src/primitives/select/selectPrimitive.ts:1496`, `$B/src/primitives/menu/menuPrimitive.ts`, their tests, NOTICES

**Interfaces:**
- Produces: a modal keeps an `inert` the page writes while the modal is open and does not remove it on close (an `inert` set before it opened is already kept, `modal.ts:346-349`); the iOS touch guard lets a tap that moved under the slop distance click; content with its own `aria-label` gets no `aria-labelledby` from us (dialog, select, menu content).

- [ ] **Step 1: Write the failing tests.** Port the four commits' tests (titles upstream's). Add `a modal keeps an inert the page writes while it is open`: open a lab-free `Dialog`, then `outside.setAttribute('inert', '')`, close it, `expect(outside.hasAttribute('inert')).toBe(true)` (attributes, not the `inert` property, which jsdom lacks).
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: DS check (R288)** for ff7a63a8/e23306f7 (an ARIA attribute on lab markup): read `@zag-js/dialog`, `@zag-js/select`, `@zag-js/menu` content props for `aria-labelledby` with a consumer `aria-label`; port only where Zag drops it. The other two are (b). Implement.
- [ ] **Step 4: Run all gates**, DS included. Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): keep a host's inert, let wobbling taps through and name content by its own label`.

### Task 29: Comments, the DEV claim and benchmark numbers (B18)

Upstream: 31b43713 (comment part), 64223f12 (dev comment), 16501822.

**Files:**
- Modify: `$B/src/behaviors/modal.ts:274-277` (the "lowest layer" comment says nothing declares `wds-behaviors` first; C3 ships `layer.css` in phase 2), `$B/src/kernel/dev.ts:23` (the header says `DEV` checks are not folded out of production bundles until C2's `#dev` import lands), `docs/superpowers/specs/2026-12-02-behaviors-agent-toolkit-design.md:22` ("69% fewer tool calls and 83% less text read" → "88% fewer tool calls and 92% fewer tokens", from `$UR/apps/docs/content/docs/agents/index.mdx` at 64223f12, React table), and the same file's §9a oracle bullet ("a durable checkout pinned at 220c1a0" → "pinned at 64223f12 (220c1a0 in its history), see R284")

**Interfaces:** none.

- [ ] **Step 1: Edit the four places.**
- [ ] **Step 2: Run all gates.** Expected: green.
- [ ] **Step 3: Commit**

```bash
git add packages/behaviors/src/behaviors/modal.ts packages/behaviors/src/kernel/dev.ts
git add -f docs/superpowers/specs/2026-12-02-behaviors-agent-toolkit-design.md .superpowers/sdd/2026-12-03-agent-toolkit-upstream-sync/progress.md
git commit -m "docs(behaviors): correct the layer and DEV comments and the benchmark numbers"
```

### B19 probe procedure (Tasks 30–35, R294)

Each probe asserts the commit's stated behavior, read from `git -C $UR show <sha>` (its test when it has one), in the test file the task names under `$B/src/react/parts/<Component>/`. A probe that fails is fixed by porting the commit's code and test (NOTICES `fixes from 64223f12: <sha>`, or R287) when R288 allows, else `it.skip` with a ledger row. **Interfaces:** none new beyond what a ported fix's commit defines; a fix that adds an api member names it as upstream does.

- [ ] **Step 1: Write the probes**, one `it` per commit, title = the commit subject without its scope, lower-case.
- [ ] **Step 2: Run them.** `cd packages/behaviors && npx rstest run <the task's test files>`. Record pass or fail per sha in the ledger.
- [ ] **Step 3: For each failing probe, port the fix or skip it by R288.**
- [ ] **Step 4: Run all gates**, DS included. Expected: green.
- [ ] **Step 5: Commit** `test(behaviors): probe the <group> fixes from UI SDK 64223f12`, or `refactor(behaviors): port the <group> fixes …` when a fix landed.

### Task 30: B19 probes: menu

**Files:** `Menu.test.tsx`; fixes in `$B/src/primitives/menu/menuPrimitive.ts`. Commits: fac67bf4, 358d8456, 0da01a3e, 54b7c8d7, 2a961bc5, f8f33019, 26a13269, 145936f7. Steps: the procedure above.

### Task 31: B19 probes: select and listbox

**Files:** `Select.test.tsx`, `Listbox.test.tsx`; fixes in `$B/src/primitives/{select,listbox}/`. Commits: 6d432b03, b1dcc335, f1f87a34, f884ac52, 35162ea9. Steps: the procedure above.

### Task 32: B19 probes: number input

**Files:** `NumberInput.test.tsx`, `$B/src/text/number.test.ts`; fixes in `$B/src/primitives/numberInput/`, `$B/src/text/number.ts`. Commits: 88e304fe, b8b25ff9, 5a356dc9, 33ce1e0a, 0e710429, bceabfe9. Steps: the procedure above.

### Task 33: B19 probes: date input and calendar

**Files:** `DateInput.test.tsx`, `Calendar.test.tsx`; fixes in `$B/src/primitives/{dateInput,calendar}/`. Commits: 13a20b7f, 01e2e3dc, 0410825d, c52e8ad5, 82280139. Steps: the procedure above.

### Task 34: B19 probes: field and checkbox

**Files:** `Field.test.tsx`, `Checkbox.test.tsx`; fixes in `$B/src/primitives/{field,checkbox}/`. Commits: 79d05d19, f57c90a8, 81943edd, e154eadf, c81d2023, 091efbe7. c81d2023 (group value in DOM order) meets Ark's press-order rule, so R288 skips it unless Ark's checkbox group already orders by DOM. Steps: the procedure above.

### Task 35: B19 probes: toolbar, tree, popover, command, OTP, toast, dialog

**Files:** each primitive's `*.test.tsx`; fixes in its `$B/src/primitives/<name>/`. Commits: toolbar d6174a54; tree 87353eeb, 0df3568a, 6c1ea680; popover 349836bd; command c6d8fea2, bc93b25d; otp c4f14ac8, 616434e5; toast 13e84a2f, ef6d8ce4; dialog cfd026e5, 29306333. Steps: the procedure above.

## Exit

- Both ledger port-map tables have no `pending` row; every group A item and B1–B18 has a commit or a ruling (B11: R288a; B15: user ruling; B16: R293 result); every B19 sha has a probe result.
- `npx rstest run src/conventions.test.ts` green with the flipped lines; `grep -rl "vercel-labs/ui, 64223f12" packages/behaviors/src` lists exactly the files the ``(at `64223f12`)`` lines name.
- `git diff --stat <phase-start> -- packages/design-system/src/components packages/design-system/src/theme` prints nothing.
- All gates green, DS included.
