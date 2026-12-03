# Task 15 report: per-primitive agent fixes, popups and single controls (A16, part 2)

Status: DONE_WITH_CONCERNS. Code commit `945b4e61`. The full notes, port map and rulings are in `progress.md` under "Task 15".

## What was built
- **Command `run`** (cf6c86f4, f8a1e01c, b30d1560). `api.run(value?)` clicks the item with that key, or the highlighted one when no key is given, and returns whether such an item exists. The agent adapter is `run: (api, item) => api.run(item)`. In `perform`, `runsCommand` applies only to the `command` component:
  - With no command, the step runs the highlighted one. That command is chosen before `allow` runs, so its marks are read and the approved command is the one that runs.
  - A list or an object as the command is refused.
  - A disabled command is refused.
  - A command the page doesn't render is refused as "isn't shown". The snapshot now lists a command's rendered items.
- **File input `remove(name)`** (90a50f2d). Adds a public `api.getValue()`. An unknown name fails and lists the file names; on a secret input that message is redacted.
- **`staysClosed`** (b2711e71). A closed popup whose `trigger`, `context-trigger` or `trigger-item` parts are all disabled counts as disabled. It is checked in `isComponentDisabled(state, parts, instance)` and in the guard that opens a popup to press a button.
- **Toast** (0e80ddb8, 2087c1e4). `toastButtons` adds a toast's keyed `close` part, and a toast's own buttons are now listed and pressable. A toast region with no toasts is hidden from the agent (`shown`).
- **Tooltip** (005c6ebb). `echoesTrigger`: the snapshot leaves out a closed tooltip whose trigger is part of a listed component.
- **Labels** (6776fc26, d985a1d2). Parts without a key are tried first, then the one keyed part. A part inside the popup never names it. A single tab no longer names its tabs.
- **Row** (df2999f8). A popup shared by keyed triggers in several rows sits on the row whose trigger has `data-open`, and on no row while closed.
- **Checkbox and switch** (cdc84c2c). The checkbox agent key now reads `formValue` as `value`, and the default `'on'` is dropped from the snapshot.
- **API_CONVENTIONS §17**: `run` and `remove` join the verb list, and a file input takes only `remove(name)` (R298).

## Files
- `packages/behaviors/src/agent/agent.ts`
- `packages/behaviors/src/agent/registry.ts`
- `packages/behaviors/src/agent/agentKeys.test.tsx` (SAMPLES)
- `packages/behaviors/src/agent/agentControls.test.tsx` (new, header at 64223f12)
- `packages/behaviors/src/primitives/{command,fileInput,checkbox}/*Primitive.ts`
- `packages/behaviors/src/primitives/toast/toastRegionPrimitive.ts`
- `packages/behaviors/THIRD_PARTY_NOTICES.md`
- `packages/design-system/src/lab/API_CONVENTIONS.md`

## Test evidence
- **Red first.** `agentControls.test.tsx` started with 24 tests, 17 failing. 7 were guards that already passed:
  - "a run names one command, so a list can't reach a marked one"
  - "a component's own run action gets its arguments as written"
  - "a disabled Tooltip stays closed"
  - "a popover beside a disabled trigger still opens from its enabled one"
  - "a slider is named by its field's label, through its one thumb"
  - "a switch or checkbox lists no value when it submits the default"
  - "a field's errors reach the agent as their text"

  The popover-beside case was later dropped (see rulings). The file ends with 23 tests, all passing.
- **Behaviors:** `npx rstest run` gives 159 files and 3037 tests passing. `typecheck` is clean. `build` and `check:types` are clean (189 .d.ts files). `compiler:audit` reports 0 bailouts.
- **Biome:** clean on the changed files.
- **Design system:** `npx rstest run src/lab` gives 68 files and 2558 tests passing. `pnpm --filter @wallarm-org/design-system typecheck` is clean.
- **Unchanged areas:** no diff under `packages/design-system/src/components` or `src/theme`, and no `package.json` change.

## Rulings
All are recorded in `progress.md` under "Task 15":
- `run` uses a plain `el.click()`.
- A command lists its rendered items.
- File input name lookup happens in the adapter, which uses `getValue`.
- `staysClosed` adds `trigger-item` and drops `options().disabled`.
- Skipped open-disabled-trigger cases: context area, combobox, hover card, and popover beside a disabled trigger.
- Single-tab label rule.
- Checkbox `read` of `formValue`.
- Toast close slot mapping; the link-action case is skipped.
- Headers and NOTICES follow R285 and R287.
- Not ported:
  - 51a6a79f: field errors are already plain text, so its test runs as a guard.
  - 65315798: there is no input-group primitive.
  - c29512ef: there is no `form-input` slot.
  - The web, CSS and `sole` halves of 8250b4db and 005c6ebb.

## Concerns
- `staysClosed` sees one element per keyless `trigger` slot, because the registry keeps one. A popup with two keyless triggers, where the registered one is disabled, would read as closed for good. No lab twin renders two triggers.
- `rowElementOf` now changes the row of any component with keyed `trigger`s in more than one row, such as an accordion whose items sit in separate `li`s. That component is on no row while none of its triggers has `data-open`; before, it took the first trigger's row. Upstream behaves the same way, and every test passes, but this is a behaviour shift on our accordions and tabs.
- The fileInput `remove` error says `No file "x". Its files: …`, without upstream's `in <label> (<ref>)`.
- The checkbox `read` adds `value` to every checkbox outside the default `'on'`. Group items carry their key as `value`, so a group's checkboxes now show `value: <key>`.
