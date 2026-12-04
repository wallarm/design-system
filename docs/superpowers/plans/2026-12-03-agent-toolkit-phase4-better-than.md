# Agent toolkit phase 4 (better than UI SDK) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Finish the design's §7.6 list (what makes the toolkit better than UI SDK for Wallarm) and the phase 4 rows of the upstream port list, with gates that keep the lead and that anyone can rerun: size budgets, leak checks, DS scenarios on lab twins, and real-browser accessibility parity (`lab:a11y`).

**Architecture:**
- Guardrails land first (Tasks 0–1), so every later task runs under them. Then §7.6: the behaviors (2–9), the real browser and the DS scenarios (10–14), the compositions (15) and agent discovery (16–17). What R353 adds beyond §7.6 comes after all of it (18–25), so the approved list never waits on it. The exit is Task 26.
- Ports come from UI SDK at `64223f12`, adapted at the seams phases 1–3 fixed: our `definePrimitive` slots, explicit agent adapters (D1), positional writes `(value, reason = 'imperative', event?)`, our layers and presence.
- Behavior that a lab twin would show differently from DS is opt-in and off by default. The one exception is return focus, where DS today drops focus to the page (R357).

**Tech Stack:** TypeScript 7.0.2, React 19.3 with React Compiler, Rslib, Rsbuild 2.2, Rstest 0.12 + jsdom, Testing Library, Storybook 10 on :6007 (`storybook:lab`), Playwright 1.63 (headless scripts only), zod 4 (MCP and gen-ui), pnpm 10.

**Spec:** docs/superpowers/specs/2026-12-02-behaviors-agent-toolkit-design.md (§7.6, §8 phase 4, §9, §9a). Row ids: `docs/superpowers/specs/2026-12-02-behaviors-agent-toolkit-recon/gaps/MATRIX.md`. C ids: `docs/superpowers/specs/2026-12-03-uisdk-upstream-triage/PORT-LIST.md`. Rulings R244–R352 stay in force.

**Paths:** `$B` = `packages/behaviors`, `$DS` = `packages/design-system`, `$L` = `$DS/src/lab`, `$M` = `packages/mcp`, `$G` = `packages/gen-ui`, `$UR` = `.superpowers/oracle/uisdk` (detached at `64223f12`), `$U` = `$UR/packages/core/src`, `$UT` = `$UR/packages/core/test`, `$SCRATCH` = the session scratchpad. `LEDGER` = `.superpowers/sdd/2026-12-03-agent-toolkit-phase4-better-than/progress.md`.

## Global Constraints

- DS components do not change in behavior or look: `git diff --stat <phase-start> -- packages/design-system/src/components packages/design-system/src/theme` prints nothing at the end.
- Lab twins keep 1:1 parity with DS; every existing twin assertion passes unedited and `lookParity` stays green. The one edit allowed: an exhaustive `keyof` prop pin may gain the names of the options a task adds, and nothing else. R288 decides ports: a fix that would make a lab twin differ from DS in what a person sees is an `it.skip` with a ledger row. `$L/API_CONVENTIONS.md` is binding; each task that adds a public option or agent verb to a twin edits its section there.
- No new runtime dependency in behaviors. No Ark or Zag in behaviors or the lab. Layer gate: `kernel` 0; `behaviors`, `collections`, `text`, `date`, `image` 1; `primitives`, `agent`, `testing` 2; `react` 3.
- New or re-synced ports start with exactly `// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.` and get a `$B/THIRD_PARTY_NOTICES.md` line carrying ``(at `64223f12`)``. A fix cherry-picked into a `220c1a0` file keeps that file's header and appends `; fixes from 64223f12: <shas>` to its NOTICES line. Port, don't rewrite: keep upstream names, comments and control flow, port its tests with their titles; a deviation is an `Ours:` comment at the spot.
- `details.source` is `mouse | touch | pen | keyboard | virtual | programmatic | agent`. Reason unions never gain `agent`. New reasons join `REASON_EVENTS` (`$B/src/kernel/reasons.ts`) in the task that adds them.
- Analytics: each agent `act` step dispatches one bubbling, composed `CustomEvent('wds:agent-action')` with `detail` exactly `{ source: 'agent', component, action, reason, ok, canceled }`; a human's action never fires it.
- Page text in tool results is data. A bridge change goes through the component's own API, never through clicks or synthetic events.
- Package: keep `"private": true`, publish nothing. Behaviors stays a DS devDependency.
- A new primitive option is declared in the primitive's `options` schema (`'boolean'`, `'callback'`, `'action'`, …), or it reaches the DOM and the prop docs miss it.
- Every new export is `@experimental` with header TSDoc. `docs/llms.txt` ≤ 30 000 bytes; each generated page ≤ 15 000 bytes. A new primitive needs a `FIXTURES` row, a `checkPattern` test, an agent key and a metrics test (or a `coverageExemptions.ts` entry with a reason).
- React Compiler rules: pure render, no hand memoization. Tests locate by `data-testid` or role, never `data-slot`. Stories: no wrapper components, no inline arrow callbacks in JSX, overlays start closed.
- Commits: `refactor|test|docs|build|chore`, never `feat`, never `!`; body ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Never push; never a bare `git stash`. Each commit is `git add <the task's paths>`, then `git add -f` for `LEDGER` and any `docs/superpowers/**` file.
- Never run the repo e2e suites locally (headless probes against Storybook on :6007 are fine), and never start or stop Storybook.
- When `size` fails because of code the task ships on purpose, run `size --update`, commit `$B/size-budget.json` with the task and write the old and new bytes of each row in `LEDGER`. When a `react/<folder>` row the task didn't touch grew, fix that instead.
- Pre-existing, not ours: the DS `compiler:audit` bailout in `src/utils/syncLayerZIndex.ts`, 2 biome warnings in `lab/FileUpload`.
- Gates for every task ("Run all gates"):
  - `cd packages/behaviors && npx rstest run` (never `pnpm test`, watch mode);
  - `pnpm --filter @wallarm-org/behaviors typecheck`;
  - `pnpm --filter @wallarm-org/behaviors build && pnpm --filter @wallarm-org/behaviors check:types`;
  - `pnpm --filter @wallarm-org/behaviors compiler:audit` and `docs:check`; from Task 0 on also `size`;
  - `pnpm biome check <changed files>`;
  - when behaviors `src`, the lab or DS changed: `cd packages/design-system && npx rstest run src/lab` and `pnpm --filter @wallarm-org/design-system typecheck` (after the behaviors build).

## Review Focus

1. **A confirm dialog deletes the row whose menu opened it.** The trigger is gone when the dialog closes; focus must land on the next row, not the page body. Pinned in Task 6, test `a dialog removed along with the row whose menu opened it moves focus to the next row`.
2. **An agent opens a popover while a person is typing in another field, and the person presses Escape.** The popover closes and the person's focus stays in their field. Pinned in Task 6, test `Escape on a popover an agent opened leaves the person's focus where it was`.
3. **A person presses an async Save twice, then the panel unmounts before the promise settles.** One call runs, nothing is announced or written after the unmount, no React warning. Pinned in Task 5, test `a second press waits, and an unmount before it settles changes nothing`.
4. **An agent works in a form with unsaved changes.** Its own "close" on the drawer is refused and reported to the app; pressing the form's Save, whose handler closes the drawer, still works. Pinned in Task 4, test `an agent can't dismiss a dialog that holds unsaved work, but its Save still closes it`.
5. **An agent leaves a preview on a control, and the person submits the form without touching it.** The form sends the committed value, never the previewed one, and the preview ends when focus leaves the group. Pinned in Task 7, test `a preview nobody kept never reaches the form`.

## Rulings (author's calls under the standing instruction; correct if wrong)

- **R353 Scope.** Design §8 says phase 4 is the §7.6 list not done earlier, and §7.6 leaves the other rows in the MATRIX backlog. This ruling widens that: PORT-LIST's C rows tagged P4, and the rows R331 deferred to phase 4, come in too, since they were promised here and have no other phase. They run last (Tasks 18–25). In: C9, C10, C15–C17, C18, C19, C21, C23, C24; C20 is Task 9, because L3-04's rule table needs cell ranges. Already done: L1-34 (R347); L1-10's codes, history and did-you-mean. Dropped: C25 (no design asked for it). Backlog, with a ledger row each:
  - all of C22 (PORT-LIST: "take them when each row starts", and none starts now): resizable (L2-12, R363), navigation menu, carousel, rating, waterfall;
  - C9's `anchor-hidden` close (R306);
  - L1-23 popup presets, L1-22 storage, L2-09 button;
  - `CodeEditor TextEditorAdapter lands with its twin` (the L1-21 remainder R331 sent here);
  - `real-browser rerun of the DS specs and screenshots per twin` (R364).
- **R354 Oracle.** R300's clone at `$UR`; Setup recreates it, since it isn't there now.
- **R355 Size budgets fail the build.** Upstream only reports growth. Ours fails past 3 % over budget; `size --update` is the deliberate way out. The twin-against-DS table only reports.
- **R356 An agent's own close is a dismissal.** `dismissible: false` refuses Escape, an outside press, focus leaving and an agent's `setOpen(false)`. A trigger, a Close part, a parent's close, the app's own code (inside an agent's press too) and the bridge closing what it opened to look always close it. The agent adapter calls `api.dismiss()`, so the rule is at one spot and needs no source check. Upstream lets the controller through; this is where we differ.
- **R357 Return focus differs from DS only where DS loses focus.** The order stays Zag's (`finalFocus`, trigger, what had focus before); the rest of upstream's chain runs only when none of those can take focus. Design §7.6 names this; each affected twin gets a "not breaking" line in `$L/MIGRATION.md`.
- **R358 Modal overlays an agent opens still take focus** (R265): the page behind is inert, so the person's focus can't stay. Closing one returns focus to what the person had.
- **R359 `useAction`, not a button primitive.** L2-09 is not in §7.6. A hook that returns props works on a DS Button, a lab button and a plain one.
- **R360 An agent's preview needs no new history code.** The preview is its own state key, which `createHistory` ignores; the person's commit is an ordinary `value` change, so there is exactly one entry. R282's caller-declared source is Task 8: without it a person's "undo what the agent did" counts as an agent action in analytics.
- **R361 No sleep kernel, no on-demand features (C21).** Our closed overlays render no content parts, and nothing has measured the cost. Task 21 takes the measured half, list updates; the rest waits for a size or count budget that fails (backlog row).
- **R362 Overlay twins get no enter/exit attributes (C18).** `data-starting-style` on lab content is a markup change (R257a). `bindPanel` and the `animate*` helpers ship as behaviors for new components; Accordion and Tabs gain only `findable`.
- **R363 Resizable waits for its twin.** DS Resizable wraps `react-resizable-panels`; the primitive, its parts and the twin are one lab step with its own measurements, as R342 ruled for FilterInput.
- **R364 DS e2e scenarios are rstest tests with the same titles.** "Never run the repo e2e suites locally" forbids rerunning the DS specs themselves on the lab stories, and an unpushed branch has no CI to run them in. So L3-06 ends phase 4 as partial, with a backlog row for the real rerun (a lab id map in `createStoryHelper` and a lab Playwright config) and the screenshots. The gate compares titles: a scenario added to DS fails the lab suite until it is ported or excused, but changed steps under the same title go unseen until that rerun. A scenario that needs layout, real scrolling or hit testing is excused with `browser` and is code in `lab:a11y`, which the gate checks.
- **R365 The live-model benchmark is the user's to run.** It needs a signed-in CLI and spends money. Task 25 measures the part that needs no model: steps and characters for one fixed task through the bridge and through browser tools. The README says how to run upstream's harness.
- **R366 Compositions ship in `components.json`, offered only with behaviors.** The MCP server lists them only when it found `behaviors.json` (c062d983), so a released MCP never points at a package nobody can install.
- **R367 gen-ui takes behaviors as a devDependency only**, for a type test. Its runtime gate is structural, since behaviors is unpublished.
- **R368 `axe-core` is a root devDependency** (exact version `4.14.1`; MPL-2.0, never bundled). Without it the axe step of `check:component` could not exist.

## Setup

- [ ] **Step 0: Oracle and ledger.** `git clone /private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad/uisdk-main .superpowers/oracle/uisdk` (or `https://github.com/vercel-labs/ui`), then `git -C .superpowers/oracle/uisdk checkout --detach 64223f12`. Expected: `git -C .superpowers/oracle/uisdk log -1 --format=%h` prints `64223f12`. Create `LEDGER` with the phase start commit (`git rev-parse HEAD`), rulings R353–R368 and R353's backlog rows. Nothing to commit.

---

### Task 0: Size budgets per entry, and room in llms.txt (X-10)

**Files:**
- Create: `$B/scripts/{size,bundle}.ts`, `$B/size-budget.json`, `$B/src/tests/sizeBudget.ts`, `$B/src/tests/sizeBudget.test.ts`, `$DS/scripts/{size-twins,dsFolder}.ts`
- Modify: `$B/src/tests/docs/{render,render.test}.ts`, `$B/docs/llms.txt` (generated), `$B/package.json` (`"size": "tsx scripts/size.ts"`), `$B/scripts/checkPacked.ts` (its Rsbuild call moves to `bundle.ts`), `$B/README.md`, `$B/CLAUDE.md` (gates), `$DS/package.json` (`"size:twins"`), `.github/workflows/main.yml` (the "Behaviors build, public types and compiler audit" step appends `size`, then `size:twins`)

**Interfaces:**
- Produces: `bundle(cwd: string, page: string, options?: { plugins?: RsbuildPlugin[]; externals?: RegExp[] }): Promise<string>` in `$B/scripts/bundle.ts` (the page's production code; peers are external by default); `sizeProblems(rows: { name: string; size: number }[], budgets: Record<string, number>, tolerance = 0.03): string[]`; `dsFolder(twin: string): string | null` in `$DS/scripts/dsFolder.ts` (the DS component folder of a lab twin: `RadioGroup` → `Radio`, else the same name when it exists, else `null`).

- [ ] **Step 1: Write the failing tests** in `sizeBudget.test.ts`:

```ts
expect(sizeProblems([{ name: '.', size: 103 }], { '.': 100 })).toEqual([]);
expect(sizeProblems([{ name: '.', size: 104 }], { '.': 100 })).toEqual(['.: 104 B is over its budget of 100 B']);
expect(sizeProblems([{ name: 'new', size: 1 }], {})).toEqual(['new: no budget; run size --update']);
expect(sizeProblems([], { gone: 1 })).toEqual(['gone: budget for no entry; run size --update']);
```

  In `render.test.ts`: `a summary in llms.txt is at most 110 characters` (each `- [name](path): ` line). The file is 29 782 bytes now, its limit is 30 000, and this phase adds about 15 pages.

- [ ] **Step 2: Run** `npx rstest run src/tests/sizeBudget.test.ts src/tests/docs/render.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** `renderLlms` cuts a summary at a word boundary to 110 characters, with `…`. `size.ts` gzips one production bundle per row: every JavaScript key of `package.json`'s `exports` (a namespace import from `dist`; today `.`, `./react`, `./testing`, `./agent`) and `react/<folder>` for every folder of `src/react/parts`. It prints a table, `--update` writes the JSON, and any `sizeProblems` line exits 1. `size-twins.ts` bundles `src/lab/<Twin>/index.ts` and `src/components/<dsFolder>/index.ts` through the same `bundle` with the React plugin, prints `| Twin | DS | Lab | Change |` and appends it to `$GITHUB_STEP_SUMMARY` when set; it exits 0 whatever the sizes.
- [ ] **Step 4: Run** `pnpm --filter @wallarm-org/behaviors size --update`, then `size` (exit 0, every row printed), `build` (`docs/llms.txt` under 26 000 bytes), `check:packed` (still green on the shared `bundle`), and `pnpm --filter @wallarm-org/design-system size:twins` (a row per twin with a DS folder). Run all gates.
- [ ] **Step 5: Commit** `build(behaviors): budget the size of every entry and compare twins with DS`.

### Task 1: Leak checks (X-11)

**Files:**
- Create: `$B/src/testing/leaks.ts`, `$B/src/testing/leaks.test.ts`, `$L/leaks.test.tsx`, `$B/src/react/parts/popover/popoverMemory.test.tsx` (port of `$UT/popover-memory.test.ts`, upstream 181acce8)
- Modify: `$B/src/testing/index.ts`, whatever leaks, `$B/THIRD_PARTY_NOTICES.md`

**Interfaces:**
- Produces (`./testing`): `interface LeakCounts { listeners: Record<string, number>; frames: number; observers: number; layers: number }`; `trackLeaks(): { read(): LeakCounts; restore(): void }` (listeners on `window` and `document` by `<target> <type>`, frames not yet run or canceled, connected Mutation/Resize/Intersection observers, `activeLayers().length`: `layerCount()` only grows); `leaked(before: LeakCounts, after: LeakCounts): string[]`.

- [ ] **Step 1: Write the failing tests.** `leaks.test.ts`: a listener added and not removed gives `['window keydown: +1']`; one removed through its `AbortSignal`, or added with `once` and fired, gives `[]`; the same listener added twice counts once; a layer pushed and removed gives `[]`, and one left open gives `['layers: +1']`. `leaks.test.tsx`, over a driver table `{ name, render(open: boolean) }` for Dialog, Drawer, Popover, Tooltip, HoverCard, DropdownMenu, Select, SearchModal, Toast and Tour (`it.each`): each opens through its controlled `open`, Toast through `toaster.create` and `dismiss`. Under `rs.useFakeTimers()` with `requestAnimationFrame` faked too, each flip is followed by `rs.runAllTimers()` inside `act`, since real delays can't fit 4000 cycles; `trackLeaks()` starts after the fake timers. After three warm-up cycles: `opening and closing 200 times leaves nothing behind`, `mounting and unmounting 200 times leaves nothing behind`, `unmounting while open leaves nothing behind`, each `expect(leaked(before, after)).toEqual([])`.
- [ ] **Step 2: Run** both files. Expected: FAIL, module missing.
- [ ] **Step 3: Implement** `trackLeaks` by wrapping `addEventListener` and `removeEventListener` on the two targets, the frame functions and the observer constructors; `restore()` puts them back. Fix each leak found at its root, in the shared behavior when several twins show it.
- [ ] **Step 4: Run all gates.** Expected: green; `leaks.test.tsx` under 30 s.
- [ ] **Step 5: Commit** `test(behaviors): check every overlay for leaks over 200 opens`.

### Task 2: The remaining DEV checks (L1-10)

**Files:**
- Modify: `$B/src/kernel/{dev,devStub,devCodes,createChange}.ts`, `$B/src/behaviors/shortcuts.ts`, `$B/src/react/createParts.tsx`, `$B/src/testing/nameWarnings.ts`, `$B/THIRD_PARTY_NOTICES.md`
- Test: `$B/src/kernel/devChecks.test.tsx`, `$B/src/testing/nameWarnings.test.ts`

**Interfaces:**
- Produces (`#dev`, same names in the stub): `checkPrevented(name: string, prevented: boolean, details: { event?: Event; canceled: boolean }, from: string): void`, `checkFocus(focus: unknown, slot: string, el: HTMLElement, from: string): void`, `exposeShortcuts(list: () => unknown[]): void`. `__WDS__` gains `layers()` (`{ owner, index }[]`, read from the `wds.layers@1` record) and `shortcuts()`.
- `DEV_CODES`: `'WDS-B008': "preventDefault() in a change callback stopped the browser's default, not the change."`, `'WDS-B029': "A part can't take focus the way its slot says."`

- [ ] **Step 1: Write the failing tests:** `preventDefault in a change callback warns once and names cancel()` (`onOpenChange={(open, details) => details.event?.preventDefault()}` pressed twice → one warning with `Call \`details.cancel()\`` and `(WDS-B008)`, and the popover opens); `a roving part without a tabindex warns` (`WDS-B029`); `an option of a disabled list does not`; `__WDS__ lists open layers and shortcuts` (an open dialog → `[{ owner: 'dialog', index: 0 }]`). `checkFocus` warns from a `setTimeout`, so those tests wait a task. In `nameWarnings.test.ts`: `collects both new warnings`.
- [ ] **Step 2: Run** the file. Expected: FAIL.
- [ ] **Step 3: Implement** by porting the two checks and `exposeShortcuts` from `$U/foundation/kernel/dev.ts`. `createChange` reads `event.defaultPrevented` before it calls the callback; `createParts` runs `checkFocus` beside its `checkName` ref. `NAME_WARNING` also matches the two messages, so the suites that drain it fail on them.
- [ ] **Step 4: Run all gates**, plus `check:packed` (no dev code in production bundles). Expected: green; a warning the existing suites now print is a bug to fix in this task.
- [ ] **Step 5: Commit** `refactor(behaviors): warn about prevented changes and parts that can't take focus`.

### Task 3: Input kinds for Wallarm fields (L1-33)

**Files:**
- Create: `$B/src/text/inputHints.ts` (port of `$U/foundation/forms/input-hints.ts`), `$B/src/text/inputHints.test.ts` (port of `$UT/input-hints.test.ts`)
- Modify: `$B/src/index.ts`, `$B/guides/forms.md`, `$B/THIRD_PARTY_NOTICES.md`

**Interfaces:**
- Produces (`.`): `inputHints(kind: InputHintKind, options?: { enter?: EnterKeyHint }): InputHints`. `InputHintKind` is upstream's plus `'ip' | 'cidr' | 'domain' | 'regex' | 'header' | 'api-token'`; `InputHints` gains `'data-agent-secret'?: ''`.

- [ ] **Step 1: Write the failing tests:** upstream's, plus

```ts
const exact = { autoComplete: 'off', autoCapitalize: 'none', autoCorrect: 'off', spellCheck: 'false' };
for (const kind of ['ip', 'cidr', 'regex', 'header'] as const) expect(inputHints(kind)).toEqual(exact);
expect(inputHints('domain')).toEqual({ inputMode: 'url', ...exact });
expect(inputHints('api-token')).toEqual({ ...exact, 'data-agent-secret': '' });
```

  and, in `$B/src/agent/agentSecurity.test.tsx`, `an api-token field reads "[redacted]" to the agent` (a `useNativeField` input spread with the hints).
- [ ] **Step 2: Run.** Expected: FAIL, module missing.
- [ ] **Step 3: Implement.** `ip` and `cidr` set no `inputMode`: a phone's decimal keypad has no colon, so it can't type IPv6.
- [ ] **Step 4: Run all gates.** Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): add input hints with Wallarm's field kinds`.

### Task 4: Dismiss attempts (L1-13)

**Files:**
- Create: `$B/src/behaviors/dismissal.ts` (port of `$U/foundation/popups/dismissal.ts`, without `sheet`), `$B/src/behaviors/dismissal.test.ts` (port of `$UT/dismissal.test.ts`)
- Modify: `$B/src/primitives/dialog/dialogPrimitive.ts`, `$B/src/primitives/popover/popoverPrimitive.ts`, `$B/src/agent/agent.ts` (put-backs), `$B/src/index.ts`, `$L/{Dialog,Drawer,Popover}/` (forward the two options), `$L/API_CONVENTIONS.md` §7 and §17 (and §14: drop `dismissible` / `onDismissAttempt` from the "additive; defer until asked" row), `$B/THIRD_PARTY_NOTICES.md`
- Test: `$B/src/agent/gates.test.tsx`, `$L/Dialog/Dialog.test.tsx` and `$L/Drawer/Drawer.test.tsx` (only their `keyof` prop pins gain `'dismissible' | 'onDismissAttempt'`)

**Interfaces:**
- Produces (`.`): `type DismissAttemptReason = 'escape' | 'outside-press' | 'imperative'`; `interface DismissAttemptDetails { reason: DismissAttemptReason; source: ChangeSource; event?: Event }`; `interface DismissOptions { dismissible?: boolean; onDismissAttempt?: (details: DismissAttemptDetails) => void }`; `createDismissal(options: () => DismissOptions, rules?: DismissRules): { allows(reason: string, event?: Event): boolean }`, with `DismissRules = { refusal?: (reason: string) => 'attempt' | 'silent' | undefined }`.
- A dismissal is `escape`, `outside-press`, `focus-outside` or `imperative`, defined in this file (our kernel has no `isDismissal`). `imperative` reaches `allows` only from `dismiss()`; `setOpen` never asks `allows`.
- `DialogOptions` and `PopoverOptions` extend `DismissOptions`, and both schemas declare `dismissible: 'boolean'`, `onDismissAttempt: 'callback'`. `DialogApi` and `PopoverApi` gain `dismiss(event?: Event): boolean`, which closes as a person's dismissal would (R356).

- [ ] **Step 1: Write the failing tests.** The ported ones, with these deviations, each an `Ours:` comment:
  - `escape-key` is `escape`, `focus-out` is `focus-outside`; `back`, `swipe`, `window-blur` and the sheet test are left out.
  - `never refuses triggers, Close parts or the controller` drops `imperative` from its list (R356).
  - The `describe.each` covers popover and dialog only, through `mount`: a real Escape and a real outside press replace the reason-carrying `setOpen` calls, and `api.setOpen(false)` still closes.

  Ours: `focus leaving is refused without a word`, `a parent's close is never refused`, `closeOnEscape: false keeps the key and reports no attempt`. In `gates.test.tsx`, `a refused press closes the non-dismissible dialog it opened, and reports no attempt` (`allow` refuses `press 'Delete'` on the closed dialog), and the Review Focus test:

```tsx
it("an agent can't dismiss a dialog that holds unsaved work, but its Save still closes it", async () => {
  // Root dismissible={false} onDismissAttempt={attempt}; the Save button's onClick calls setOpen(false)
  const closed = await agent.act({ steps: [{ ref: 'Edit rule', action: 'setOpen', args: [false] }] });
  expect(closed.ok).toBe(false);
  expect(attempt).toHaveBeenCalledWith(expect.objectContaining({ reason: 'imperative', source: 'agent' }));
  const saved = await agent.act({ steps: [{ ref: 'Save', action: 'press' }] });
  expect(saved.ok).toBe(true);
  expect(screen.queryByTestId('dialog--content')).toBeNull();
});
```

- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** Both layers' `onDismiss` asks `dismissal.allows(reason, event)` first; `dismiss` asks `allows('imperative')`, then `setOpen(false, 'imperative', event)`. The agent adapter becomes `(api, open) => (open ? api.setOpen(true) : api.dismiss())`. The bridge's own put-backs (`pressing`'s `close()` and its `finally`, `listItems`, the way back of `enter`) go through one helper that calls `api.setOpen(false)` when the api has `dismiss`, and the adapter otherwise: what the bridge opened to look, it may always close.
- [ ] **Step 4: Run all gates.** Expected: green; the Dialog, Drawer and Popover suites unedited but for the two prop pins.
- [ ] **Step 5: Commit** `refactor(behaviors): tell the app about refused dismissals, an agent's included`.

### Task 5: Async actions (L1-11)

**Files:**
- Create: `$B/src/behaviors/action.ts` (port of `$U/foundation/kernel/action.ts`; layer 1, since it announces), `$B/src/behaviors/action.test.ts` (the `actions` block of `$UT/toggle.test.ts` and `$UT/action-source.test.ts` where our parts exist), `$B/src/react/useAction.ts`, `$B/src/react/useAction.test.tsx`
- Modify: `$B/src/primitives/dialog/dialogPrimitive.ts` (Close part, trigger), `$B/src/primitives/overlay.ts` (`open()` promises go through `popupResult`), `$B/src/agent/agent.ts` (`settle`), `$B/src/kernel/devCodes.ts`, `$B/src/index.ts`, `$B/src/react/index.ts`, `$L/primitives/Dialog.stories.tsx` (story `AsyncAction`), `$L/API_CONVENTIONS.md` (§7 gains the Close part's `action`, `onActionError` and `data-pending`; §14 drops "`pending` actions"), `$B/THIRD_PARTY_NOTICES.md`
- Test: `$B/src/react/parts/dialog/Dialog.test.tsx`, `$B/src/agent/gates.test.tsx`

**Interfaces:**
- Consumes: `createDismissal` rules (Task 4).
- Produces (`.`): `interface ActionDetails { source: ChangeSource }`; `runAction(action: (details: ActionDetails) => unknown, source: ChangeSource, handlers: { pending(pending: boolean): void; done(): void; failed(error: unknown): void }): void`. Internal, for the bridge: `actionErrors: WeakMap<Element, unknown>`, the last error of the button that ran an action, deleted when it runs again.
- Produces (`./react`): `useAction(handler: (event: MouseEvent<HTMLElement>, details: ActionDetails) => unknown, options?: { onActionError?: (error: unknown) => void; pendingAnnouncement?: string }): { pending: boolean; error: unknown; props: { onClick; 'aria-busy'?: true; 'aria-disabled'?: true; 'data-pending'?: '' } }`.
- The dialog `close` slot gains `action?: (event: Event, details: ActionDetails) => unknown` and, while it runs, `aria-busy` and `data-pending`; `DialogOptions` gains `onActionError?: (error: unknown) => void` (schema `'callback'`).
- `DEV_CODES`: `'WDS-B031': "An action failed; its error is in the part's state."`; upstream's `note()` becomes `devWarn('WDS-B031', …)`.

- [ ] **Step 1: Write the failing tests.**
  - `useAction.test.tsx`: `a promise sets aria-busy until it settles`; `"Loading" is announced only after a second` (fake timers: silent at 999 ms, said at 1000 ms); `a rejection reaches onActionError and error, not the console as unhandled`; `a handler that opens a dialog isn't a wait`; `an agent's press passes source 'agent'`; the Review Focus test `a second press waits, and an unmount before it settles changes nothing` (two clicks, one call; unmount, resolve, advance 2 s: no announcement, no `console.error`).
  - `Dialog.test.tsx` (the behaviors one): `a Close part with an action closes once it resolves, with the press's source`; `a rejected one keeps the dialog open`; `Escape does nothing while it runs, and reports no attempt`; `the other Close part and the trigger do nothing meanwhile`; `a parent's close still closes it while an action runs`; `the app's setOpen(false) still closes it while an action runs`.
  - `gates.test.tsx`: `an agent's press waits for the action and fails when it rejects`, for a `useAction` button and for a Close part.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
  - Dialog, after upstream `dialog-api.ts:87-115` (refusal) and `290-340` (`closePress`, session count included): the rule is `refusal: reason => (pending && reason !== 'parent-close' ? 'silent' : undefined)`. Ours: silent where upstream reports an attempt, since "Discard changes?" is wrong mid-save; and an agent's `dismiss()` is refused like Escape (R356).
  - The close slot's click, the trigger's press and its shortcut return early while an action runs: they call `setOpen`, which no rule gates. A part without `action` renders the same attributes as today.
  - The bridge's `settle` after a press also waits while the pressed button has `data-pending`, with the same 15 s cap and `Its action is still running` past it, then fails the step with `actionErrors.get(button)`.
- [ ] **Step 4: Run all gates.** Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): run async actions with pending, errors and one announcement`.

### Task 6: Return focus that never falls to the page (L1-14, C19 focus half)

**Files:**
- Create: `$B/src/behaviors/returnFocus.ts` (port of `openedFrom`, `neighbour`, `returnChain`, `returnTarget` and `returnFocus` from `$U/foundation/popups/popup.ts`, which holds 211b82a3, 42e4ddee, f6bb2a7c, 114d8c99, 468f37e6, 08b86f23 and 79d482c0), `$B/src/behaviors/returnFocus.test.tsx`
- Modify: `$B/src/primitives/overlay.ts` (`keepsFocus`), `$B/src/primitives/{dialog/dialogPrimitive,popover/popoverPrimitive,menu/menuPrimitive,select/selectPrimitive,tour/tourPrimitive}.ts`, `$L/API_CONVENTIONS.md` §7, `$L/MIGRATION.md` (R357 lines), `$B/THIRD_PARTY_NOTICES.md`

**Interfaces:**
- Produces: `createReturnFocus(options: { trigger(): HTMLElement | null | undefined; content(): HTMLElement | null | undefined; finalFocus?(): HTMLElement | null | undefined }): ReturnFocus`, with `interface ReturnFocus { opened(): void; bind(layer: Layer): () => void; closed(): void; target(): HTMLElement | undefined; restore(options?: { focusVisible?: boolean }): boolean }`.
- `lastClosed()` keeps returning the closed layer's content (its test pins that), so it can't carry the target. `closed()` stores `target()` in a realm record of its own, `wds.returnTarget@1`, until the task ends; `opened()` reads that when what has focus is in no layer. `bind(layer)` maps a layer to its `ReturnFocus`, so a popup opened from inside one inherits its target through `layerOf`.
- `PopoverOptions`, `MenuOptions` and `SelectOptions` gain `finalFocus?: () => HTMLElement | null` (schema `'action'`), as Dialog has.

- [ ] **Step 1: Write the failing tests** on our parts: the titles of `$UT/{focus-return-everywhere,focus-return-disabled-trigger,mounted-open-focus,initial-focus-fallback}.test.ts` and the return-focus titles of `$UT/create-popup.test.ts` (lines 537–838). `openedWithoutTrigger` is **not** ported: our order is R357's. So these are `it.skip` with a ledger row:
  - R357 (they put what had focus before the trigger): `opened from code, closing gives focus back to what had it`; `open from the start, closing gives focus back to what had it`; `opened %s, it hands what had focus to the next dialog`; `a dialog opened %s hands what had focus on through two dialogs that outlive it`; `Dialog opened by its trigger's shortcut in a field returns focus to the field`.
  - R288 (a popover with several triggers, which ours doesn't have): the `create-popup` titles about another trigger or several triggers.

  Any other title that fails only because of those two rules joins the list; one that fails for another reason is a bug. Plus the Review Focus test, which waits for the popover's focus frame, or it proves nothing:

```tsx
it("Escape on a popover an agent opened leaves the person's focus where it was", async () => {
  screen.getByTestId('note').focus();
  await agent.act({ steps: [{ ref: 'Filters', action: 'setOpen', args: [true] }] });
  expect(document.activeElement).toBe(screen.getByTestId('note'));
  await user.keyboard('{Escape}');
  await act(settle); // a task and two frames
  expect(screen.queryByTestId('filters--content')).toBeNull();
  expect(document.activeElement).toBe(screen.getByTestId('note'));
});
```

- [ ] **Step 2: Run.** Expected: FAIL; today a vanished trigger leaves focus on `document.body`.
- [ ] **Step 3: Implement.** Each overlay calls `opened()` when it opens, `closed()` when it closes and `restore()` where it focuses its trigger now; when it restores, how long it waits and `restoresFocus` stay as they are. `keepsFocus` also takes the opener's source and answers true when an agent opened the overlay and the person's focus is outside its content. Popover, menu and select pass `opener()` in `setOpen`, before `change('open', false, …)`, where they compute `restore`: by the close callback `openedBy` has forgotten it. The non-modal dialog keeps `returnNonModal` and gets the chain after its trigger.
- [ ] **Step 4: Run all gates.** Expected: green, every twin focus test unedited.
- [ ] **Step 5: Commit** `refactor(behaviors): return focus onward when what opened an overlay is gone`.

### Task 7: Preview session, for people and agents (L1-31, L4-08)

**Files:**
- Create: `$B/src/behaviors/preview.ts` (port of `$U/foundation/direct-manipulation/preview.ts`), `$B/src/behaviors/preview.test.tsx` (the `createPreview` block of `$UT/canvas-blocks.test.ts`), `$B/src/agent/preview.test.tsx`, `$L/primitives/preview.primitive.ts`, `$L/primitives/Preview.stories.tsx` (a table-density picker)
- Modify: `$B/src/index.ts`, `$B/guides/agents.md` ("An agent proposes, a person decides"), `$B/src/kernel/reasons.ts` (`'item-hover': ['PointerEvent']`), `$L/API_CONVENTIONS.md` §17 (`preview`), `$B/THIRD_PARTY_NOTICES.md`

**Interfaces:**
- Produces (`.`): `createPreview<S extends object>(ctx, options: PreviewOptions<S>)` with upstream's api `{ show(key, details?), clear(details?), choose(key?, details?), dragging(), pointerdown(event, key, surface), keydown(event, key) }` and `PreviewReason = 'item-hover' | 'list-navigation' | 'escape' | 'focus-outside' | 'item-press' | 'imperative'`.
- The agent surface a preview primitive declares: `agent.actions.preview: (api, value: string | null) => boolean`.

- [ ] **Step 1: Write the failing tests** (a `radioGroup`-like test primitive with a hidden form input). Upstream's, plus in `agent/preview.test.tsx`:

```tsx
it('an agent previews, the person keeps it, and the history has one entry, theirs', async () => {
  await agent.act({ steps: [{ ref: 'Density', action: 'preview', args: ['compact'] }] });
  expect(onValueChange).not.toHaveBeenCalled();
  expect(history.entries()).toEqual([]);
  await keys(within(group).getByRole('radio', { name: 'Compact' }), 'Enter');
  expect(history.entries()).toMatchObject([{ key: 'value', value: 'compact', source: 'keyboard' }]);
});
```

  and the Review Focus test `a preview nobody kept never reaches the form`: after the agent's preview, `new FormData(form).get('density') === 'default'`; focus leaving the group sets `preview` back to `null`. Also `letting go off the options clears the preview and warns about nothing`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** the port and the story. The primitive lists `preview` in `controlled` and passes `createChange` as `set`, so the bridge hears the agent's preview as a change. Ours: a slide released off the options, or canceled, clears with `item-hover`, not upstream's `focus-out`, whose event is never a pointer's (`WDS-B004`). The story's option part shows the preview with a DS recipe and never an inline style.
- [ ] **Step 4: Run all gates.** Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): preview an option before choosing it, for people and agents`.

### Task 8: A person's undo is theirs (R282)

**Files:**
- Modify: `$B/src/agent/{history,guard,agent}.ts`, `$B/guides/agents.md`
- Test: `$B/src/agent/history.test.tsx`, `$B/src/agent/provenance.test.tsx`

**Interfaces:**
- Produces: `seek(to: number, options?: { by?: 'agent' | 'person' })` and `undoSource(source: string, options?: { by?: 'agent' | 'person' })`, default `'agent'`. `guardedActions` values become `(steps, guard, by?: 'agent' | 'person') => …`.

- [ ] **Step 1: Write the failing tests:** `undoing as a person reports programmatic and fires no wds:agent-action` (an agent sets Volume to 80; `undoSource('agent', { by: 'person' })` → `onValueChange` last called with `source: 'programmatic'`, zero `wds:agent-action` events, nothing announced); `the default still reports agent`; `a person's undo still can't put back a human-only or secret field` (listed in the returned failures); `a person's edit during their undo wins`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** `by: 'person'` runs the step's calls in `withSource('programmatic', …)` instead of `asAgent`'s `'agent'` and skips the event and the announcement. Every gate (`allow`, marks, redaction) stays. `history.ts` compares its own writes with that source in `heard` and in the restore guard.
- [ ] **Step 4: Run all gates.** Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): report a person's undo as theirs, not the agent's`.

### Task 9: Grid focus and cell ranges (C20)

**Files:**
- Create: `$B/src/behaviors/gridFocus.ts` (port of `$U/foundation/focus/grid-focus.ts`), `$B/src/behaviors/cellRange.ts` (port of `$U/foundation/selection/cell-range.ts`), `$B/src/behaviors/autoScroll.ts` (port of `$U/foundation/drag-and-drop/auto-scroll.ts`), their `*.test.ts` (ports: `createGridFocus` of `$UT/rebuilt-blocks.test.ts`, `$UT/grid-focus-ctrl-ends.test.ts`, `$UT/grid-cell-moved.test.ts`, `createCellRange` of `$UT/editor-blocks.test.ts`)
- Modify: `$B/src/index.ts`, `$B/guides/compose-behaviors.md` (two table rows and a grid example), `$B/THIRD_PARTY_NOTICES.md`

**Interfaces:**
- Produces (`.`): `interface GridCell { row: number; col: number }`; `createGridFocus(ctx, options: GridFocusOptions)`; `createCellRange(ctx, options: CellRangeOptions)`; `cellRangeMessage`, `cellsToText(rows: string[][]): string`, `textToCells(text: string): string[][]`. Not ported: `byCell` and `byCellRange`, which feed upstream's `selects` (Task 21 is our answer).

- [ ] **Step 1: Write the failing tests:** the ports, plus `cells copied from Excel come back as they were`: `textToCells('10.0.0.1\t"say ""hi"""\r\n\tblock\r\n')` equals `[['10.0.0.1', 'say "hi"'], ['', 'block']]`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** the ports.
- [ ] **Step 4: Run all gates.** Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): move through a grid of cells and select a range`.

### Task 10: The axe step of check:component (X-06, part 1)

**Files:**
- Create: `scripts/check-axe.mjs`, `scripts/check-axe.test.mjs`
- Modify: `package.json` (devDependency `axe-core: 4.14.1`; `test:harness` adds the new test), `pnpm-lock.yaml`, `scripts/check-component.mjs` and its test (`axe is always skipped until phase 4` goes)

**Interfaces:**
- Produces: `node scripts/check-axe.mjs <path>` runs axe on each Storybook story whose `importPath` is under `<path>` (base URL `STORYBOOK_URL`, default `http://localhost:6007`); exit 1 on a violation; exit 3 with one line on stderr when Storybook or Chromium isn't there. It exports `storiesUnder(index, path)`, `openStorybook(): Promise<{ browser; url: string; index }>` (throws that one line) and `axeViolations(page): Promise<{ id: string; target: string }[]>`.
- `check-component.mjs` exports `resultFor(step, run: { status: number | null; error?: Error; stderr?: string }): { name; status: 'pass' | 'fail' | 'skip'; detail: string }`. The last step of `planFor` is `{ name: 'axe', cmd: ['node', 'scripts/check-axe.mjs', <path>] }`; it alone is spawned with `stdio: ['inherit', 'inherit', 'pipe']`, and exit 3 is `skip` with the trimmed stderr as its detail.

- [ ] **Step 1: Write the failing tests** (`node --test`): `storiesUnder(index, 'packages/design-system/src/lab/Popover')` picks by `importPath` and leaves out docs entries; `formatSummary([resultFor(axeStep, { status: 3, stderr: 'no Storybook at http://localhost:6007\n' })])` has the line `SKIP axe - no Storybook at http://localhost:6007`; status 1 gives `FAIL axe`.
- [ ] **Step 2: Run** `pnpm test:harness`. Expected: FAIL.
- [ ] **Step 3: Implement** with `chromium` from `@playwright/test`, headless, and `axe-core`'s source added to the page.
- [ ] **Step 4: Run all gates** and `pnpm test:harness`, then `pnpm check:component packages/design-system/src/lab/Popover` (the axe line is PASS or FAIL, or SKIP when nothing listens). Expected: green.
- [ ] **Step 5: Commit** `test(design-system): run axe in check:component`.

### Task 11: Real-browser accessibility parity (X-06, part 2)

**Files:**
- Create: `$DS/scripts/lab-a11y.ts`, `$DS/scripts/lab-a11y/{accepted,scenarios}.ts`, `$DS/scripts/lab-a11y/pairs.test.ts`, `docs/superpowers/specs/2026-12-03-agent-toolkit-phase4/a11y-parity.md` (the report the run writes)
- Modify: `$DS/package.json` (`"lab:a11y": "tsx scripts/lab-a11y.ts"`), `$DS/.storybook/preview.tsx` (R308's `dir` toolbar), `$L/README.md` (how to run it), the twins and stories the run proves wrong

**Interfaces:**
- Consumes: `openStorybook` and `axeViolations` (Task 10), `dsFolder` and `bundle` (Task 0).
- Produces: `pnpm --filter @wallarm-org/design-system lab:a11y [Twin…]`, with Task 10's `STORYBOOK_URL` and exit 3. It exits 1 when a check fails.
- `storyPairs(index): { twin; story; lab: string; ds: string }[]` in `lab-a11y.ts`: the stories of the same name under `src/lab/<Twin>/` and `src/components/<dsFolder(twin)>/`.
- `ACCEPTED: Record<string, string>` in `accepted.ts`, from `'<Twin>/<Story>/<rest|open>'` to the reason its ARIA snapshot may differ. Shrink-only: an entry whose snapshots are equal fails the run.
- `BROWSER_SCENARIOS: Record<string, Record<string, (args: { page: Page; expect: Expect; goto(story: string): Promise<void> }) => Promise<void>>>` in `scenarios.ts`, by twin, then DS title. Empty now; Tasks 12–14 fill it. It imports Playwright types only, so a unit test can read its keys.
- `preview.tsx`: `globalTypes.dir` (ltr, rtl) and a decorator that sets `dir` on the document, both only when `process.env.STORYBOOK_LAB === '1'`.

- [ ] **Step 1: Write the failing test** (`pairs.test.ts`): `storyPairs` pairs `behaviors-lab-components-popover--basic` with `overlay-popover--basic`, leaves out docs entries and a lab story DS lacks.
- [ ] **Step 2: Run** `npx rstest run scripts/lab-a11y`. Expected: FAIL.
- [ ] **Step 3: Implement.** For each pair, at rest and again opened (a press on the first control with `aria-haspopup` or `aria-expanded="false"`; focus for Tooltip and HoverCard): axe violations the twin has and DS lacks; `locator('body').ariaSnapshot()`, equal or in `ACCEPTED`; and `checkPattern`, bundled into the page with `bundle`, for twins in the runner's `PATTERNS` table. Then every `BROWSER_SCENARIOS` entry on the lab story. These are headless probes, not the repo e2e suites.
- [ ] **Step 4: Run it.** When nothing listens on :6007, or that server's working directory isn't this worktree, stop and report BLOCKED: agents never start or stop Storybook. Fix a difference that makes the twin worse at its root, with an rstest case; put one that makes it better, or that `MIGRATION.md` records, in `ACCEPTED`. A fix that needs more than one primitive's change gets a backlog row and an `ACCEPTED` entry naming it, so the task stays bounded. The report lists per twin the stories compared, axe (twin/DS), snapshots and scenarios run; no row may say "not run".
- [ ] **Step 5: Run all gates** and `lab:a11y` again. Expected: green, exit 0.
- [ ] **Step 6: Commit** `test(design-system): compare lab twins with DS in a real browser`.

### Task 12: DS scenarios on overlay twins (L3-06, part 1)

**Files:**
- Create: `$DS/scripts/e2eScenarios.ts`, `$DS/scripts/e2eScenarios.test.ts`, `$L/<Twin>/<Twin>.scenarios.test.tsx` for Dialog, Drawer, Popover, HoverCard, Tooltip, OverflowTooltip, DropdownMenu, Select, Toast and Tour; `$L/OverflowTooltip/OverflowTooltip.stories.tsx` (it has none)
- Modify: `$L/<Twin>/<Twin>.stories.tsx` where the lab lacks the DS story, `$L/coverage.test.ts` and `$L/coverageExemptions.ts` (the `e2e` check becomes `scenarios`; `SCENARIO_EXEMPTIONS`; OverflowTooltip's `story` exemption goes), `$DS/scripts/lab-a11y/scenarios.ts`

**Interfaces:**
- Consumes: `dsFolder` (Task 0), `BROWSER_SCENARIOS` (Task 11).
- Produces: `e2eScenarios(folder: string): string[]` — the `test(` titles of the DS folder's `*.e2e.ts`, read with the TypeScript parser, without the visual ones: a test inside `describe('Visual')`, or whose body, or a function of the same file it calls, has `toHaveScreenshot`. A template title gives its source text with each `${…}` as `*`. `dsScenarios(twin) = e2eScenarios(dsFolder(twin))`, `[]` when there is no DS folder.
- `SCENARIO_EXEMPTIONS: Record<string, { title: string; why: 'browser' | string }[]>`.

- [ ] **Step 1: Write the failing tests.** `e2eScenarios.test.ts`: `dsScenarios('Popover')` contains `'Should close popover via Escape key'`; a `test` in `describe('Visual')` is left out; `dsScenarios('Toast')` has no `'Success toast'` (its helper takes a screenshot); `dsScenarios('HoverCard')` contains `'Should be announced via the trigger name with no popup role in * card'`; a title split over two lines is read whole. The coverage check: every title of `dsScenarios(twin)` matches an `it('<title>'` or `it.each(…)('<title>'` in the twin's `*.scenarios.test.tsx` (`*` matches any text, and so does a `%s`), or is an exemption; a `why: 'browser'` one must be a key of `BROWSER_SCENARIOS[twin]`; an exemption whose title is gone or ported fails (shrink-only).
- [ ] **Step 2: Run** `npx rstest run src/lab/coverage.test.ts scripts/e2eScenarios.test.ts`. Expected: FAIL, listing each missing title.
- [ ] **Step 3: Port the scenarios.** Each `it` keeps the DS title, renders the lab story of the same name (import the story module; add the story when the lab lacks it) and does the same steps with `user-event` and the same test ids or roles. A scenario with `elementFromPoint`, computed geometry or real scrolling gets `why: 'browser'` and its steps in `BROWSER_SCENARIOS` (R364). Other tasks' twins keep a temporary `why: 'fields'` or `why: 'rest'`.
- [ ] **Step 4: Run all gates** and `lab:a11y` for the ten twins. Expected: green. A scenario that fails on the twin and passes on DS is a twin bug: fix it here.
- [ ] **Step 5: Commit** `test(design-system): run the DS overlay scenarios on the lab twins`.

### Task 13: DS scenarios on the field twins (L3-06, part 2)

**Files:**
- Create: `$L/<Twin>/<Twin>.scenarios.test.tsx` for Calendar, Checkbox, DateInput, DateRangeInput, Field, Input, InputOTP, NumberInput, RadioGroup, Slider, Switch, Textarea and TimeInput
- Modify: `$L/<Twin>/<Twin>.stories.tsx` where the lab lacks the DS story, `$L/coverageExemptions.ts` (the `why: 'fields'` exemptions go), `$DS/scripts/lab-a11y/scenarios.ts`

**Interfaces:** Consumes Task 12's.

- [ ] **Step 1: Delete every `why: 'fields'` exemption and run** the coverage test. Expected: FAIL, listing the titles.
- [ ] **Step 2: Port them** as in Task 12.
- [ ] **Step 3: Run all gates** and `lab:a11y` for these twins. Expected: green.
- [ ] **Step 4: Commit** `test(design-system): run the DS field scenarios on the lab twins`.

### Task 14: DS scenarios on the remaining twins (L3-06, part 3)

**Files:**
- Create: `$L/<Twin>/<Twin>.scenarios.test.tsx` for Accordion, Avatar, FileUpload, FormatDateTime, ImageCropper, Pagination, ScrollArea, SegmentedControl, SegmentedTabs, Stepper, Tabs and TreeView
- Modify: `$L/<Twin>/<Twin>.stories.tsx` where the lab lacks the DS story, `$L/coverageExemptions.ts` (the `why: 'rest'` exemptions go), `$DS/scripts/lab-a11y/scenarios.ts`

**Interfaces:** Consumes Task 12's.

- [ ] **Step 1: Delete every `why: 'rest'` exemption and run** the coverage test. Expected: FAIL, listing the titles.
- [ ] **Step 2: Port them** as in Task 12.
- [ ] **Step 3: Run all gates** and the whole `lab:a11y`. Expected: green; every exemption left is `browser` or has its own reason.
- [ ] **Step 4: Commit** `test(design-system): run the remaining DS scenarios on the lab twins`.

### Task 15: Wallarm compositions (L3-04)

**Files:**
- Create: `$L/Recipes/{AttackLog,RuleTable,IncidentTimeline,FilterBuilder}/<Name>.stories.tsx`, `$L/Recipes/RuleTable/ruleTable.primitive.ts`, `$L/Recipes/compositions.test.tsx`

**Interfaces:**
- Consumes: `useStickToBottom`, `useVirtualizer`, `createGridFocus`, `createCellRange` (Task 9), `slider`, `tokenInput`, `triggerMenu`, `filterCodec`, `inputHints` (Task 3).
- Produces: one default-export meta per file titled `Behaviors Lab/Recipes/<Name>` with a JSDoc line on the story export saying when to use it; imports only from `@wallarm-org/behaviors*`, `../../../recipes`, `../../../icons`, React, its own folder (`./…`) and, as a type, `storybook-react-rsbuild` (the metadata drops it).

- [ ] **Step 1: Write the failing tests** (each renders the story):
  - AttackLog, 10 000 events: `new events follow the bottom until the person scrolls up, then a button returns there`.
  - RuleTable: `Shift with arrows selects cells and copy gives tab-separated text` (a `copy` event's `text/plain` is `'10.0.0.1\tblock\n10.0.0.2\tallow'`).
  - IncidentTimeline: `moving the range thumbs filters the events, and the count is announced`.
  - FilterBuilder: `pasting status:active method!=GET makes two tokens, and / opens the field menu`.
  - All: `imports only behaviors, recipes, icons, React, its own files and Storybook types` and no class string that isn't a recipe or a token utility (`checkComponent`'s `conventions` passes).
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** the four stories in DS look from recipes, with `data-testid`s and analytics-ready controls. IncidentTimeline uses the range `slider` as its brush; `createSpans` (L1-41) stays backlog.
- [ ] **Step 4: Run all gates**, then look at each story on :6007 in light and dark with a headless screenshot into `$SCRATCH`. Expected: green, no clipped text.
- [ ] **Step 5: Commit** `refactor(design-system): add four Wallarm compositions to the lab`.

### Task 16: Agent discovery through MCP (L4-04, L3-04)

**Files:**
- Create: `$DS/scripts/metadata/{parse-compositions,parse-guarantees}.ts` and `__tests__` for both, `$M/src/tools/{get-guarantees,check-contrast,get-behavior}.ts`
- Modify: `packages/mcp-core/src/schema.ts`, `$DS/scripts/metadata/{generate,story-source}.ts` (map `recipes` to `@wallarm-org/design-system/recipes`), `$B/src/tests/docs/model.ts` (`guarantees`), `$M/src/{server,behaviors}.ts`, `$M/src/tools/{get-example,search-primitive}.ts`, `$M/src/__tests__/{tools,behaviors,budget}.test.ts`, `$M/README.md`

**Interfaces:**
- Schema, all optional: `DesignSystemMetadata.compositions: { name; description; code; files: { path: string; code: string }[] }[]`; `ComponentMetadata.guarantees: string[]` and `PrimitiveDoc.guarantees: string[]`. A DS component's are Task 12's `e2eScenarios` titles of its folder; a primitive's are the `it(` and `test(` titles of `$B/src/react/parts/<folder>/*.test.tsx`.
- Tools: `get_component_guarantees({ name, page? })` (DS component or primitive); `check_contrast({ foreground, background, theme? })` → `4.57:1 (light) passes AA for text (4.5)` for tokens, utilities (`text-text-warning`, `bg-bg-surface-2`) or hex, rendered by `contrastText(metadata: DesignSystemMetadata, foreground: string, background: string, theme?: 'light' | 'dark'): string`; `get_behavior({ name })` (a behavior's exports with signatures); `search_primitive` also finds behaviors. `get_example({ component: 'compositions', example: 'AttackLog' })` returns the story and its files. The last three need `behaviors.json` (R366).

- [ ] **Step 1: Write the failing tests:**

```ts
expect(contrastText(metadata, 'text-text-primary', 'bg-bg-surface-2')).toMatch(/^1\d\.\d+:1 \(light\)/);
expect(contrastText(metadata, '#777777', '#ffffff')).toContain('4.48:1');
expect(contrastText(metadata, '#777777', '#ffffff')).toContain('fails AA for text (4.5)');
expect(contrastText(metadata, 'nope', '#fff')).toMatch(/^Token "nope" not found\. Closest: /);
```

  A half-transparent background is composited over `--color-bg-surface-2` first; `get_component_guarantees({ name: 'Popover' })` lists `Should close popover via Escape key`; `get_component_guarantees({ name: 'tokenInput' })` lists `Enter calls onSubmit with the value`; `get_behavior({ name: 'layers' })` names `LayerPreset`; without behaviors, `get_example` for `compositions` says the component is not found; every response stays under `RESPONSE_LIMIT`.
- [ ] **Step 2: Run** `pnpm --filter @wallarm-org/mcp test:run`. Expected: FAIL.
- [ ] **Step 3: Implement.** `check_contrast` follows `var(--…)` and `--alpha(var(--…) / N%)` in `semantic` and `semantic-dark`, then uses the WCAG formula. Page shortcuts are runtime data MCP can't see: the agents guide says to pass `shortcuts.list()` to the model.
- [ ] **Step 4: Run** the MCP suite and typecheck, `pnpm --filter @wallarm-org/design-system build` (metadata valid, `check:no-lab` green) and all gates. Expected: green.
- [ ] **Step 5: Commit** `refactor(mcp): serve guarantees, contrast, behaviors and compositions`.

### Task 17: gen-ui guards agent-built components (L4-05)

**Files:**
- Create: `$G/src/core/entry.ts`, `$G/src/core/gate.ts`, `$G/src/render/guarded.tsx`, `$G/src/tests/{Entry,Gate}.test.tsx`
- Modify: `$G/src/index.ts`, `$G/package.json` (devDependency `@wallarm-org/behaviors: workspace:*`), `$G/README.md`, `apps/website/docs/ai/generative-ui.mdx`, `$B/skills/wallarm-ui/references/agent-ready.md`

**Interfaces:**
- Produces:
  - `checkEntry(entry: GenUiComponent, samples: readonly Record<string, unknown>[]): GenUiIssue[]` — the catalog's own rules (no prop named `id`, `component`, `children` or `child`; a description) and each sample through `checkNodes`.
  - `guarded(entry: GenUiComponent): FC<{ props: unknown; emit?: (event: string) => void; children?: ReactNode }>` — the entry behind `SurfaceBoundary` and `GuardedView`.
  - `interface GateStep { ref: string; component: string; label?: string; action: string; args: unknown[]; confirm?: string }`; `gateActions(options: { actions: readonly GenUiAction[]; onAction: GenUiActionHandler; allow: (step: GateStep, context: { signal: AbortSignal }) => boolean | Promise<boolean> }): GenUiActionHandler`.

- [ ] **Step 1: Write the failing tests.** `Entry.test.tsx`, with the Rating from `$B/guides/build-a-component.md` (on `$B/scripts/fixtures/consumer-primitive.ts`) as an entry: a valid sample gives `[]`; `{ value: 'five' }` gives an issue on `value`; `guarded(Rating)` renders the placeholder for it and never throws; its rendered output passes `checkComponent`'s `conventions`; `an entry that renders bg-red-500 passes checkEntry and fails the gate on conventions`. `Gate.test.tsx`: `an action nobody allows never reaches the app`; `one allowed after a wait reaches it once`; `an unknown action is dropped before allow is asked`; `a throwing allow refuses`; and the type test that the bridge's `Allow` is assignable to `allow`.
- [ ] **Step 2: Run** `pnpm --filter @wallarm-org/gen-ui test:run`. Expected: FAIL.
- [ ] **Step 3: Implement.** `gateActions` builds `{ ref: 'gen-ui', component: 'gen-ui', label: action.description, action: name, args: [params] }`, so one app policy covers bridge steps and generated UI. The gate an agent-built entry passes before it joins a catalog, in `agent-ready.md` and the gen-ui README: `checkEntry(entry, samples)` returns `[]`, and `checkComponent` on `guarded(entry)` reports no `conventions` problem (tokens and recipes only, no raw color).
- [ ] **Step 4: Run** the gen-ui suite, typecheck and build, `pnpm biome check` on the changed files. Expected: green; `dist` has no import of behaviors.
- [ ] **Step 5: Commit** `refactor(gen-ui): guard agent-built components and gate generated actions`.

### Task 18: Popup checklist and logical sides (C19 rest, C9)

**Files:**
- Modify: `$B/src/react/parts/{dialog,popover,menu,hoverCard,select}/*.test.tsx` and the primitives a probe proves wrong, `$B/src/behaviors/position.ts`, `$B/src/behaviors/position.test.ts`, `$B/THIRD_PARTY_NOTICES.md`

**Interfaces:**
- Produces: `PositionOptions['placement']` also takes `'inline-start' | 'inline-end'`, each with `-start` and `-end`; `resolvePlacement(placement, rtl: boolean): Placement`. `data-side` and `data-placement` keep naming the physical side.

- [ ] **Step 1: Write the probes**, one `it` per commit (title = its subject without the scope), asserting what `git -C .superpowers/oracle/uisdk show <sha>` states: dialog 9dca5e21, 57240688, 708ac1d5, 08e15380, af0d8464 with 07fc806f; popover f29cbc41, 359cbf39, a07c1cc8; menu 553401b2; hover card ddee2a45, 28f70b21; presence e1ccd556. Plus `an inline side follows the direction`: `resolvePlacement('inline-start-end', false) === 'left-end'`, `resolvePlacement('inline-start', true) === 'right'`, `resolvePlacement('bottom-start', true) === 'bottom-start'`.
- [ ] **Step 2: Run them.** Record pass or fail per sha in `LEDGER`. fcb43829 (inline content) is not probed: the triage already skips it.
- [ ] **Step 3: For each failing probe,** port the fix or make it an `it.skip` with a ledger row (R288). Implement `resolvePlacement`.
- [ ] **Step 4: Run all gates.** Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): port the popup fixes DS parity allows and add inline sides`.

### Task 19: Panels that animate and find in page (C18, L1-15)

**Files:**
- Create: `$B/src/behaviors/panel.ts` (port of `$U/foundation/motion/panel.ts`, without `stateAndRenders`), `$B/src/behaviors/panel.test.ts` (`bindPanel` and `animateOut` of `$UT/building-blocks.test.ts`, `$UT/animate-in.test.ts`)
- Modify: `$B/src/behaviors/presence.ts` (adds `animateIn`, `animateOut`, `animateOutTogether` from `$U/foundation/motion/presence.ts`; `whenFinished` takes options), `$B/src/primitives/{accordion/accordionPrimitive,tabs/tabsPrimitive}.ts`, `$B/src/behaviors/disclosure.ts`, `$B/src/kernel/reasons.ts` (`'find-in-page': ['Event']`), `$B/src/index.ts`, `$B/THIRD_PARTY_NOTICES.md`

**Interfaces:**
- Produces (`.`): `bindPanel(el: HTMLElement, panel: PanelBinding): () => void`, `bindFindable(el, { shown, findable, reveal })`, `hiddenAttrs(shown: boolean, findable: boolean)`, `animateIn(el, done)`, `animateOut(el, done)`, `animateOutTogether(els, done)`, each returning its cancel. `whenFinished(el, done, options?: { transitions?: boolean; subtree?: boolean })`, both default `false`: today's callers keep ignoring transitions, as Zag does.
- `AccordionOptions.findable?: boolean` and `TabsOptions.findable?: boolean`, default `false`, in both schemas as `'boolean'`; `DisclosureReason` and the type of tabs' `onValueChange` gain `'find-in-page'`.

- [ ] **Step 1: Write the failing tests:** the ported ones, plus `a findable closed panel is hidden="until-found", and a match opens it` (dispatch `beforematch` on panel `b` → `onValueChange(['b'], { reason: 'find-in-page' })`), `without findable the markup is as before` (`hidden=""`), `a canceled find keeps it closed and findable`, and `animateOut waits for a data-ending-style transition` (a stubbed `getAnimations` with a running transition).
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** The panel slots write `hidden` through `hiddenAttrs`; their `bind` adds `bindFindable`. Tabs writes the found tab through a `createChange` of its own, since `createSelection.set` always reports `item-press`. Only the `animate*` helpers pass `{ transitions: true, subtree: true }`.
- [ ] **Step 4: Run all gates.** Expected: green, Accordion, SegmentedTabs and Tabs twins unedited.
- [ ] **Step 5: Commit** `refactor(behaviors): add animated panels and let find in page open closed ones`.

### Task 20: Canvas pan, snap and draw (C23)

**Files:**
- Modify: `$B/src/behaviors/{viewport,move,resize}.ts` (re-sync to `64223f12`; headers and NOTICES lines flip), `$B/src/index.ts`, `$L/Canvas/examples/{Move,Resize,Viewport}.stories.tsx` (one story each: `Snap`, `Draw`, `PanAnywhere`), `$B/THIRD_PARTY_NOTICES.md`
- Test: create `$B/src/behaviors/{viewportPan,moveSnap,resizeDraw,moveKeyStep}.test.ts` (ports of `$UT/{viewport-pan,move-snap,resize-draw,move-key-step}.test.ts`)

**Interfaces:**
- Produces: upstream's additions under upstream's names: `Viewport.bindPan(surface)`, `ViewportPadding`, `MoveOptions.snap`, `SnapGuide`, `onDraftChange`, `Resize.surfacePointerdown`.

- [ ] **Step 1: Write the failing tests** (the four ports). `a press that pans doesn't click the surface` and the zero-size ratio case are today's bugs.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** by diffing each file between the two upstream commits (`git -C .superpowers/oracle/uisdk diff 220c1a0 64223f12 -- <path>`) and taking the change; keep every `Ours:` deviation.
- [ ] **Step 4: Run all gates.** Expected: green, Canvas twin and existing example tests unedited.
- [ ] **Step 5: Commit** `refactor(behaviors): pan from anywhere, snap moves and draw boxes on a canvas`.

### Task 21: List updates that cost what changed (C21, X-13)

**Files:**
- Modify: `$B/src/kernel/types.ts` (`SlotDefinition`), `$B/src/react/createParts.tsx`, the item slots of `$B/src/primitives/{listbox,menu,select,command,combobox,autocomplete,tree}/`
- Test: `$B/src/react/updateBudget.test.tsx`, `$B/src/tests/reads.test.ts`

**Interfaces:**
- Produces: `SlotDefinition.reads?(state: S, view): string` — everything `attrs` and `present` read besides the part's own props and ids, as one string: state, and what they read through `view.api` (`isDisabled`, `size()`, `tabIndex`, matches, positions). A part keeps its last attributes while that string, its key, its `rest` props object and the render's `options` object are the same.

- [ ] **Step 1: Write the failing tests.**
  - `updateBudget.test.tsx`: render 1000 options of each primitive above, count `attrs` calls of the item slot (wrap `config.slots.item.attrs`), press ArrowDown: `expect(calls).toBeLessThanOrEqual(4)`, with a comment saying why (the item left and the one reached, each read once more by React). Then, against the React adapter: `changed ids reach an item whose state didn't change`, `an option disabled through the root's items shows it`, `an option added later updates the others' positions`.
  - `reads.test.ts`, the contract itself (`mount` computes attributes without the shortcut, so comparing what it renders proves nothing): for each `FIXTURES` entry wrap `attrs` of every slot with `reads`, and record `[slot, key, props, reads(state, view)]` against the attributes and `present` it gives. Drive its keys, then `rerender` with `disabled: true`, with `multiple: true`, with other `items` and, for an async select, another status. `one reads string never stands for two results`.
- [ ] **Step 2: Run.** Expected: FAIL, about 1000 calls.
- [ ] **Step 3: Implement.** `getSnapshot` compares those four with the last ones and returns the stored string. The store belongs to the part's `useState` box, created once; nothing is written during render outside `getSnapshot`. Only a slot that passes `reads.test.ts` ships `reads`; another keeps today's path, with a backlog row.
- [ ] **Step 4: Run all gates** and `compiler:audit` (no new bailout). Expected: green. Backlog row: R361.
- [ ] **Step 5: Commit** `refactor(behaviors): recompute only the list items a change touches`.

### Task 22: Form reset and fieldsets (C10)

**Files:**
- Create: `$B/src/behaviors/form.ts` (port of `afterReset` from `$U/foundation/forms/value.ts` and `watchFieldsets` from `$U/foundation/forms/form.ts`), `$B/src/behaviors/form.test.tsx` (the cases of `$UT/{fieldset-live,controlled-reset,reset-disabled}.test.ts` for primitives we have)
- Modify: `$B/src/primitives/{autocomplete,combobox,tokenInput}/` (both helpers replace the copies), the other primitives with their own fieldset observer (`watchFieldsets` only), `$B/src/contract/adapterContract.ts`, `$B/src/index.ts`, `$B/guides/forms.md`, `$B/THIRD_PARTY_NOTICES.md`

**Interfaces:**
- Produces: `afterReset(event: Event, run: () => void): void` (upstream's: runs a task later, unless the reset was canceled); `watchFieldsets(el: HTMLElement, listener: (disabled: boolean) => void): () => void`.

- [ ] **Step 1: Write the failing tests:** the ports, and in the contract `every value primitive takes a form reset` (one table over checkbox, switch, radio group, number, date, date range, select, combobox, autocomplete, token input, slider, OTP: a task after `form.reset()` the value is the default and the reason is `'reset'`), with `a twin primitive reports reset inside the event`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** Only autocomplete, combobox and token input, which already wait a task, take `afterReset`. Checkbox, radio group, number, select, date and date range keep reporting inside the form's `reset` event, as Zag's `trackFormControl` does: a person's code can see the difference. A controlled reset keeps Zag's rule (R288). Where DS Slider or OTP input ignores a reset, the twin keeps ignoring it and its table row is an `it.skip` with a ledger row.
- [ ] **Step 4: Run all gates.** Expected: green, twin form tests unedited.
- [ ] **Step 5: Commit** `refactor(behaviors): share form reset and fieldset handling`.

### Task 23: Field validity and text fields (C10, C16)

**Files:**
- Modify: `$B/src/behaviors/form.ts` (validity helpers from `$U/foundation/forms/form.ts`, `hideOnLeave`), `$B/src/behaviors/form.test.tsx` (`$UT/component-validity.test.ts` for primitives we have), `$B/src/primitives/{field,nativeField}/`, `$B/src/index.ts`, `$B/guides/forms.md`, `$B/THIRD_PARTY_NOTICES.md`
- Test: `$B/src/react/useNativeField.test.tsx`

**Interfaces:**
- Produces: `FieldState.validity: { valid: boolean; message: string } | null`; `NativeFieldApi.clear(): boolean`; `hideOnLeave(el: HTMLElement, hide: () => void): () => void` (a shown password hides on submit, reset and `pagehide`; upstream password-input).

- [ ] **Step 1: Write the failing tests:** the ports; `a field shows the browser's message when its control is invalid`; `a shown password hides when its form submits`; and with `document.execCommand` stubbed (jsdom has none): `setValue on the focused field goes through execCommand, so Cmd+Z undoes it`, `setValue on another field leaves activeElement alone`, `setValue on a focused email field takes the value`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** `setValue` keeps `writeValue` (R346); it writes through `textFieldAdapter.replace` only when the field already has focus, `selectionStart` isn't `null` and `document.execCommand` exists. `insertText` focuses its field, which would take the person's focus (R265), and `setSelectionRange` throws on `email`, `number` and `date`. The lab PasswordInput doesn't take `hideOnLeave` (parity; swap backlog row).
- [ ] **Step 4: Run all gates.** Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): add field validity, clearing and undoable text`.

### Task 24: Input history, file helpers, indicator (C15, C17)

**Files:**
- Create: `$B/src/text/inputHistory.ts`, `$B/src/behaviors/{indicator,layout}.ts` (ports of `$U/foundation/text/input-history.ts`, `$U/foundation/selection/indicator.ts`, `$U/foundation/platform/layout.ts`), their tests (ports of `$UT/{input-history,indicator-template-list}.test.ts`)
- Modify: `$B/src/behaviors/files.ts` (`dragStatus`, `formatFileSize`, `relativePath`, `FileRules.validate(file, { accepted })`), `$B/src/behaviors/files.test.ts` (the matching cases of `$UT/files.test.ts`), `$B/src/index.ts`, `$B/skills/wallarm-ui/references/patterns.md`, `$B/THIRD_PARTY_NOTICES.md`

**Interfaces:**
- Produces (`.`): `createInputHistory(options: InputHistoryOptions)`, `bindIndicator`, `formatFileSize(bytes: number, locale?: string): string`, `dragStatus`, `relativePath`, all with upstream's signatures.

- [ ] **Step 1: Write the failing tests** (the ports; `a validate that knows the accepted files refuses a duplicate`).
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** No twin takes the indicator or the new file rules; DS look is unchanged.
- [ ] **Step 4: Run all gates.** Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): add input history, file helpers and a sliding indicator`.

### Task 25: The agent's view of every story, and what a task costs (C24, X-12)

**Files:**
- Create: `$L/agentView.test.tsx` (port of the rules in `$UR/tests/specs/agent.rules.spec.ts`), `$L/agentViewExemptions.ts`, `$SCRATCH/agent-cost.mjs` (not committed), `docs/superpowers/specs/2026-12-03-agent-toolkit-phase4/agent-cost.md`
- Modify: `$B/README.md` (how to run upstream's benchmark harness against a DS screen, R365)

**Interfaces:** Consumes `createAgent` (`./agent`); the stories through `import.meta.webpackContext('.', { recursive: true, regExp: /\.stories\.tsx$/ })`.

- [ ] **Step 1: Write the failing test.** For every named story export of every lab stories file (`it.each`), rendered with its meta and story `args`: `an agent reaches what it lists by name` (`unreached(agent)` is `[]`), `and its listed items are taken` (`untaken(agent)` is `[]`), and no `console.error`. `unreached` and `untaken` are upstream's. Exemptions are per story with a reason, shrink-only.
- [ ] **Step 2: Run.** Expected: FAIL with the real list.
- [ ] **Step 3: Fix what is wrong** (a missing label in a story, an adapter that refuses its own label); exempt only what is right as it is.
- [ ] **Step 4: Measure.** `agent-cost.mjs` drives the Agent playground story on :6007 with Task 10's `openStorybook`, and does one task twice: through `snapshot`/`act`, and through accessibility snapshots, clicks and typing. The doc records calls and characters read for both, and the script's commands.
- [ ] **Step 5: Run all gates.** Expected: green.
- [ ] **Step 6: Commit** `test(design-system): check the agent's view of every lab story`.

### Task 26: Docs, skill and the phase exit

**Files:**
- Modify: `$B/guides/{agents,build-a-component,compose-behaviors,customize-a-behavior,testing}.md`, `$B/skills/wallarm-ui/SKILL.md` and `references/{patterns,agent-ready,testing}.md`, `$B/src/tests/skill.test.ts`, `$B/README.md`, `$L/README.md`, `CLAUDE.md` (root: the `check:component` axe step, if it names the tiers), `docs/superpowers/specs/2026-12-02-behaviors-agent-toolkit-recon/gaps/MATRIX.md`, `LEDGER`

**Interfaces:** Consumes every export of Tasks 0–25.

- [ ] **Step 1: Write the failing test** in `skill.test.ts`: `the skill names the phase 4 behaviors and its links resolve` — `patterns.md` mentions `createGridFocus`, `createCellRange`, `createPreview`, `bindPanel`, `useAction`, `dismissible`, `inputHints`; `agent-ready.md` mentions `preview`, `gateActions`; `testing.md` mentions `trackLeaks` and the axe step.
- [ ] **Step 2: Run** `npx rstest run src/tests/skill.test.ts`. Expected: FAIL.
- [ ] **Step 3: Write.** One compiled snippet per new guide section. MATRIX: mark L1-10, L1-11, L1-13, L1-14, L1-15, L1-26, L1-31, L1-33, L3-04, L4-05, L4-08, X-06, X-10, X-11 "done in phase 4"; L3-06 "partial (phase 4)": real-browser rerun of the DS specs and screenshots per twin; L4-04 "partial (phase 4)": popup presets wait for L1-23; L1-12, L1-17, L1-40, L1-41, L2-08, L2-10, L2-14, X-12, X-13 "partial (phase 4)" with what is left. Copy R353's and the tasks' backlog rows to the ledger's exit section.
- [ ] **Step 4: Run all gates** for every package touched (`behaviors`, `design-system`, `mcp`, `gen-ui`), `check:packed`, `pnpm test:harness`, `lab:a11y` (exit 0), and `git diff --stat <phase-start> -- packages/design-system/src/components packages/design-system/src/theme`. Expected: green, empty diff.
- [ ] **Step 5: Commit** `docs(behaviors): document phase 4 in the guides and the skill`.
