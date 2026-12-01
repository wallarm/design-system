# Behaviors Lab step 11 (date core, DateInput, TimeInput, Calendar, DateRangeInput, date consumers): implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** a dependency-free date stack in the kernel (UI SDK `foundation/date` ported, plus ISO time, wall-clock zones and range presets), a segmented date/time field primitive, a calendar grid primitive and a date-range field primitive, and Ark/Zag/react-aria/date-fns-free lab twins of DateInput, TimeInput, Calendar and DateRangeInput, plus the FormatDateTime twin and the FilterInput date menu. Each twin behaves and looks 1:1 like its DS oracle, except named oracle bugs. Its public API follows `packages/design-system/src/lab/API_CONVENTIONS.md`, and every break against DS is a row in `packages/design-system/src/lab/MIGRATION.md`. The DS components are not touched.

**Architecture:**
- **Kernel** (`packages/behaviors/src`): `date/` (`plainDate`, `week`, `format`, `parse` ported from UI SDK; `time` lifted from UI SDK `date-input-model.ts`; `zone`, `presets` new), the `text/locale.ts` page-locale additions, a pending-focus change in `behaviors/rovingFocus.ts`, and the primitives `dateInput` / `timeInput` and `dateRangeInput` (`primitives/dateInput/`) and `calendar` (`primitives/calendar/`). Each primitive ships React parts in `react/primitives.ts`, root exports in `src/index.ts`, and a primitive story in `packages/design-system/src/lab/primitives/`.
- **Lab** (`packages/design-system/src/lab/<DS folder>`): `lib/formatDateTime.ts`, `DateInput` (with the shared segment renderer, DS layout and `TimeDropdown` in `lab/DateInput/internal/`), `TimeInput`, `Calendar`, `DateRangeInput`, `FormatDateTime`, and the lab-internal `FilterInput/FilterInputMenu/FilterInputDateValueMenu/`. Each public twin has `index.ts`, `API.md`, `<Name>.test.tsx`, `<Name>.stories.tsx` and its `MIGRATION.md` section.
- **Order (R165):** Task 0 oracle baseline; Tasks 1–3 date core and the lab formatter; Tasks 4–5 the segmented field primitive; Task 6 DateInput and the shared segment renderer; Task 7 TimeInput; Task 8 TimeDropdown; Task 9 the roving change; Tasks 10–11 the calendar primitive; Tasks 12–14 Calendar (12 root, grids and keys; 13 footer, inline mode, stories and docs; 14 presets and header); Tasks 15–16 DateRangeInput; Task 17 FormatDateTime and the FilterInput date menu; Task 18 final probes and README. Task 3 needs only Task 1; Task 9 needs nothing from Tasks 1–8 and may run beside them; Task 15 needs Task 5 (and Task 8 for its twin in Task 16); everything else runs in order. Each task ends with green gates; each lab task is probed before the next starts.

**Tech stack:** TypeScript, React 19 with React Compiler, Rstest with jsdom, `Intl` (Node 24 full ICU), Storybook on `:6007`, `playwright-core` for the probes.

**Spec (binding):** `docs/superpowers/specs/2026-12-02-behaviors-lab-step11-dates-design.md`. §3 holds the final APIs, §4 the break tables, §7 rulings R165–R182. Earlier rulings (R93, R97, R99, R132–R164) come from the step 1–10 specs in the same folder. `packages/design-system/src/lab/API_CONVENTIONS.md` is binding (R133).

**Recon:** `$RECON/{date-core,kernel-fit,date-input,date-range-input,calendar,consumers}.md`, where `$RECON` is `docs/superpowers/specs/2026-12-02-behaviors-lab-step11-recon` (in the repo, committed with the spec; the originals are in `$SP/step11-recon/`). Every "recon `<file>.md`" below means `$RECON/<file>.md`. `$SP` is `/private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad`. Only the UI SDK clone, the probe scripts (R97: never committed; the DateRangeInput recon probes `$SP/step11-recon/probe/p1-p3.mjs` included), the react-aria / react-stately sources extracted from source maps (`$SP/step11-recon/src/*.ts`, behavior references for Tasks 4, 5 and 15) and probe outputs live there. Each recon file's parity section is the probe checklist and its risks section the open decisions; spec §7 settles them. Where recon files disagree (range shape, Home/End, hover focus, read-only ARIA, week rows, key capture), spec §7 wins. Oracle-bug ids are the spec's: `OB-D<n>` (date-core D<n>), `OB-DI<n>` (date-input D<n>), `OB-R<n>` (date-range-input O<n>), `OB-C<n>` (calendar, plus OB-C15), `OB-F<n>` (consumers O-F<n>). Line numbers are against commit `1a8a32fb`; if a line moved, find it by its code.

**UI SDK clone:** `$SP/uisdk` at `220c1a0` (`packages/core/src/{components,foundation}`, `packages/core/test`, `packages/react`, `examples/components`). Date files: `packages/core/src/foundation/date/{plain-date,week,format,parse,date,index}.ts`, `foundation/text/locale.ts`, `components/date-input/{date-input-model,date-input-api,date-input-parts,date-input,time-input}.ts`, `components/calendar/{calendar-model,calendar-api,calendar}.ts`, `components/date-picker/{date-picker-api,date-picker-parts,date-picker}.ts`; tests `packages/core/test/{date,locale,date-input,calendar,date-picker}.test.ts`. If a file a task names is missing (the clone was pruned once), re-clone: `git clone https://github.com/vercel-labs/ui "$SP/uisdk-220c1a0" && git -C "$SP/uisdk-220c1a0" checkout 220c1a0` and read from there (R180). Signatures this plan writes as "UI SDK signature" are read from the clone; if the clone differs, the clone wins and later tasks follow it.

**Engines (read, never import in non-test code, never copy):** Zag `node_modules/.pnpm/@zag-js+date-picker@1.43.3*/node_modules/@zag-js/date-picker/dist/` and `@zag-js+date-utils@1.43.3*`; react-aria `node_modules/.pnpm/react-aria@3.50.0*/node_modules/react-aria/dist/private/datepicker/`, react-stately `node_modules/.pnpm/react-stately@3.48.0*/`; date-fns `node_modules/.pnpm/date-fns@4.4.0/node_modules/date-fns`.

**Oracle libraries in tests:** `noArk` skips `*.test.*`, so DS lab tests may import oracles. `date-fns` resolves from `packages/design-system`. `@zag-js/date-utils` resolves only through Ark: `createRequire(require.resolve('@ark-ui/react/package.json'))('@zag-js/date-utils')`; if that fails on ESM-only exports, `await import()` the resolved `dist/index.mjs` path found the same way. Kernel tests (`packages/behaviors`) cannot reach either, so every differential test lives under `packages/design-system/src/lab/`.

**Ledger:** `.superpowers/sdd/2026-12-02-behaviors-lab-step11-dates/progress.md`.

## Global Constraints

- **Commits.**
  - Types: refactor, test or docs only. The header is at most 100 characters; the body ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
  - Never push. Never run a bare `git stash`. Use `git add -f` for files under `docs/superpowers`.
- **Untouched files.** No diff under `packages/design-system/src/components/**` or `packages/design-system/src/theme/**`: `git diff --stat 96729bcc -- packages/design-system/src/components packages/design-system/src/theme` must print nothing. Also untouched (swap-time, R181): `packages/migrator`, `packages/claude-design`, `packages/gen-ui`, `packages/mcp`, `src/guidelines/**`, `*.figma.ts`, `packages/design-system/src/index.ts` (the `date-values` barrel change is a swap row), `packages/design-system/package.json`, `src/patternBaseline.test.tsx` and its snapshot.
- **No date library, no Ark, no Zag source, no new dependencies (R167, R180).**
  - `lab/noArk.test.ts` stays green: no Ark, Zag or `@tanstack/*` reachable from `packages/behaviors/src` or `src/lab` sources, and (from Task 2) no `@internationalized/*`, `@react-aria/*`, `react-aria`, `@react-stately/*`, `react-stately`, `@react-types/*`, `date-fns*` / `@date-fns/*`, `dayjs`, `moment*`, `luxon`, `js-joda` / `@js-joda/*`, `@js-temporal/*`, `temporal-polyfill`, **type-only imports included** for these.
  - No new runtime dependency in either package.
  - DS files are imported by file path, never through a DS `index.ts`, and only if Ark- and date-library-free (the gate checks it). Known clean: `components/InputGroup/{InputGroup,InputGroupAddon}.tsx`, `components/TemporalCore/{TemporalClear,TemporalPlaceholder}.tsx`, `components/DateFormatProvider/*` (shared by DS and lab, never twinned), `components/FilterInput/FilterInputMenu/FilterInputDateValueMenu/constants.ts`, `Button`, `Kbd`, `Text`, the icons. Known dirty (copy the look, never import): the `TemporalCore` barrel, `TemporalSegment`, `TemporalSegmentGroup`, `TimeDropdown`, `TemporalCore/utils.ts` (imports Calendar `const.ts` through Ark types), every `components/Calendar/*`, `components/DateRangeInput/*`, `utils/formatDateTime.ts` (date-fns), `SimpleCharts/lib/*`, `FilterInput/.../utils.ts` (Ark `parseDate`), DS `Tooltip`, DS `ScrollArea`. If a "known clean" file turns out dirty on the gate, copy it into the lab and name the copy in `API.md`.
  - Zag-derived logic (presets formulas, Home/End and alignment, day attributes and labels) and react-aria-derived logic (contenteditable binding, page-step rounding, placeholders, `focusLast`) are written fresh from the recon tables, cited in comments as behavior sources (`// Behavior: react-aria useDateSegment (recon date-input.md §2.3)`), and carry no header.
- **Ported code (R180).** Every file with UI SDK code starts with `// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.` and gets a line in `packages/behaviors/THIRD_PARTY_NOTICES.md` (format: "`src/<file>` and `<test>`, from `packages/core/src/<file>` and `packages/core/test/<file>`"). UI SDK names are kept (`ISODate`, `todayDate`, `dateInput`, `timeInput`, `calendar`, `typeDigit`, `moveDate`, …).
- **Dates.**
  - Public calendar values are ISO strings: `ISODate` `'YYYY-MM-DD'`, `ISOTime` `'HH:mm' | 'HH:mm:ss'`, `ISODateTime` `'YYYY-MM-DDTHH:mm[:ss]'` (local wall clock, no zone; hour granularity `THH:00`), `ISOMonth` `'YYYY-MM'`; empty is `null`; a Calendar range is `[start, end | null]`, a DateRangeInput value `[start, end]`, no range is `null` (R172).
  - No `new Date(y, m, d)` / local midnight inside kernel date arithmetic (a grep test pins it, Task 1). Formatting through `Intl` only.
  - No `new Date()`, `Date.now()` or `todayDate()` in render, `state()` or `attrs`: today and the page locale are read on connect (a root `bind`), SSR-stable (`null` / `'en-US'` before connect).
  - The lab validates consumer values at its boundary (`isISODate` / `timeParts` / `isISOMonth`); invalid → treated as `null` with one dev warning through `packages/behaviors/src/kernel/dev.ts` (kernel arithmetic throws on garbage, R166).
  - Locale: the lab passes `'en-US'` for every calendar label and English text. Segment placeholders, literals and the default hour cycle come from the date-input kernel's `userLocale` state (written by the root `bind`, `null` → `'en-US'` before connect); the lab computes no locale-derived value in render and passes no `locale` to the date-input kernel. `DateFormatProvider` (`order`, `hourCycle`) wins where set. No `locale`, `weekStartsOn`, `timeZone`, `hourCycle` or `positioning` prop on any public lab twin (spec §5; the lab-internal FilterInput date menu takes kernel `PositionOptions`, Task 17).
  - Tests that read local time set `process.env.TZ` in a `beforeAll` and restore it in `afterAll` (Node honours a runtime change), or assert local fields only. No config pins a zone. This holds only because no module caches an `Intl` formatter built with a default (`undefined`) zone: an `Intl` formatter fixes its zone when built, so a cached one ignores a later `TZ` change. Cache formatters only for an explicit `timeZone` (kernel `format.ts` / `zone.ts`, `lab/lib/formatDateTime.ts`).
- **Conventions (`lab/API_CONVENTIONS.md`).**
  - Every callback is `on<Key>Change(value, details)`, in property syntax. No commit callbacks in this step (values are emitted whole, so `onValueChange` is the commit).
  - **Cancelable details are the kernel `ChangeDetails` object passed through as is** (never spread or copied). The lab narrows the kernel reason union with one typed cast per callback where it hands the prop to the kernel root (R134, R135).
  - **`MIGRATION.md` placement.** "Insert `## <id>`" means: add the section before `## Existing lab overlays without a section`. "In 'At the swap'" means: add bullets to the existing global `## At the swap (DS-internal edits)` section at the end, each prefixed with the id (`date-input-api: …`). No per-section "At the swap" headings.
  - Details and reason types are keyed (`<C><Key>ChangeDetails`, `<C><Key>ChangeReason`); a public reason union lists exactly what the public API sends. Reason spellings (R177): `input-change`, `step-key`, `paste`, `clear-press`, `item-press`, `action-press`, `preset-press` (new), `shortcut`, `reset`, `keyboard`, `previous-press`, `next-press`, `trigger-press`, `escape`, `outside-press`, `focus-outside`, `parent-close`, `imperative` (kernel only). No synonyms.
- **Behavior and look 1:1 with DS.** Any deviation is a named item (an `OB-*` id or a ruling number) in the twin's `API.md` and the measurements doc.
- **Markup.**
  - No `data-scope`, `data-part`, `dir`, Zag or react-aria ids. `data-slot` on every part; a part that keeps a DS slot (`date-input`, `time-input`, `input`, `date-range-input`, `date-range-group`, `date-range-separator`) uses the `createParts` slot override (`{ as, slot }`, step 10 Task 3). `data-segment`, `data-placeholder`, `data-field-type`, `data-readonly` are kept as CSS/compat hooks; Calendar day triggers carry the Ark `data-*` names the DS class strings read (`data-selected`, `data-in-range`, `data-outside-range`, `data-disabled`, …), that is the DS look contract, not Zag markup.
  - Inline `style` / CSS variables only for runtime geometry (R160). `caret-color: transparent` is the Tailwind class `caret-transparent`.
  - No hand memoization (`useMemo`, `useCallback`, `React.memo`), no ref reads or writes in render, no new React Compiler bailouts. Module-level formatter caches in non-component modules are fine (UI SDK design, R166).
- **Tests.**
  - Rstest only. Locate by `data-testid`; `getByRole` is fine for a11y assertions. Never `data-slot`, `data-scope`, `data-part`, and in new tests never `data-segment` or `data-field-type` (assert that those attributes exist as hooks, do not locate by them).
  - jsdom segment typing goes through `userEvent.keyboard` (it fires `beforeinput`; `fireEvent.keyDown` does not). Set the fake clock with `rs.useFakeTimers({ toFake: ['Date'] })` + `rs.setSystemTime(...)` where today matters, so `userEvent` timers keep running.
  - Every DS unit test and every DS e2e scenario of the twin is ported as an Rstest test on the twin by test id. A DS test that pins Ark or react-aria internals is replaced by a lab test, and the replacement is named in a comment. Each recon behavior table row the task owns is a jsdom test.
  - Type tests per lab component (R132): `Equals` from `lab/testing/typeEquals.ts` pins each changed prop and callback (`Equals<Parameters<NonNullable<P['onValueChange']>>, [V, D]>`), each public reason union, each removed prop (`// @ts-expect-error` on a JSX use or `Equals<Extract<keyof P, 'x'>, never>`), and `Equals` against DS for each unchanged key.
  - Exports test per lab component: a runtime `Object.keys` test of the lab `index.ts` against the exact value-name list, and a compile-time `import type { …every exported type… } from './index'`.
  - `lookParity` (`lab/testing/lookParity.tsx`) per open story fixture, `''` expected. It pairs only slotted elements (a `data-slot`, or an Ark scope/part) and compares class tokens and `LOOK_ATTRS`, never text. Slot renames go through `aliases`; `labOnlyAttrs` and `ignoreAttrs` are per slot (`Record<slot, string[]>`): lab-only a11y attributes (`aria-readonly`, `aria-activedescendant`, `aria-expanded`, `aria-controls`, test ids) and react-aria/Ark markup no look reads. react-aria segments and literals carry no `data-slot`, so they are never paired: name the lab segment and literal slots in `ignoreSlots` and compare segments with the explicit segment-class test (Task 6).
  - `checkPattern` (from `@wallarm-org/behaviors/testing`): `spinbutton` on a segment, `grid` on a calendar grid; 0 problems.
- **Stories (R182).**
  - Title `Behaviors Lab/Components/<Name>` (ids `behaviors-lab-components-<name>--<story>`); one lab story per DS story, same names, the lab half above the DS half, which is embedded unchanged through `import * as DsStories from '../../components/<X>/<X>.stories'`.
  - Overlays start closed, including the three Calendar read-only stories DS opens with `defaultOpen` (the probe opens them by click). No wrapper components. No inline arrow callbacks in JSX: named handlers at module scope or before `return`. The DS `dropdownRoom` inline-style decorator becomes a named Tailwind decorator constant. Story values are ISO literals; demo dates use plain `Date` arithmetic or kernel helpers, never date-fns. Screenshot-sensitive stories pass a fixed `defaultMonth` / value. Placeholders use a real `…`.
  - Primitive stories: `lab/primitives/<Name>.stories.tsx`, titled `Behaviors Lab/Primitives/<Name>`, unstyled.
- **Probes.**
  - Headless `playwright-core` against `http://localhost:6007`, DS story vs lab story. Scripts in `$SP/step11/probes/`, never in the repo. Do not start or stop Storybook; if a new story is missing (indexer break), report it to the controller.
  - Clock `page.clock.setFixedTime('2026-07-08T12:00:00')` (the e2e value) unless a row says otherwise; today-sensitive rows also at `00:30` local with `timezoneId` `Asia/Tokyo` and `America/Los_Angeles`, and across a midnight without reload (`page.clock.runFor`, which fires no `visibilitychange`; after it the probe opens the calendar or focuses a segment, the user's next action, before reading today). Locale rows run in contexts with `locale: 'en-US'` and `locale: 'ru-RU'`.
  - Never run the repo e2e or e2e:docker suites; commit no screenshots (R97).
  - Record results in `docs/superpowers/specs/2026-12-02-behaviors-lab-step11-measurements.md` (Task 0 creates it): per row the scenario, the DS result, the lab result, "equal" or the named item, and the oracle row (DS test or e2e `file:line`, or recon row).
- **K-gates (kernel).** From the repo root unless shown; `pnpm test` is watch mode, do not use it:
  - `cd packages/behaviors && npx rstest run`
  - `pnpm --filter @wallarm-org/behaviors typecheck`
  - `pnpm --filter @wallarm-org/behaviors check:types`
  - `pnpm --filter @wallarm-org/behaviors compiler:audit`, 0 bailouts
  - `pnpm exec biome check <changed files>`
  - `pnpm --filter @wallarm-org/behaviors build` (DS resolves `@wallarm-org/behaviors` types through `dist`)
  - `cd packages/design-system && npx rstest run src/lab/noArk.test.ts` (it also scans `packages/behaviors/src`)
  - a task that adds a `lab/primitives/*.stories.tsx` also runs `pnpm --filter @wallarm-org/design-system typecheck` and `pnpm exec biome check` on that story
- **L-gates (lab).**
  - `cd packages/design-system && npx rstest run src/lab src/patternBaseline.test.tsx`
  - `pnpm --filter @wallarm-org/design-system typecheck`
  - `pnpm --filter @wallarm-org/design-system compiler:audit`, no new bailouts under `src/lab`
  - `pnpm exec biome check <changed files>`
  - `git diff --stat 96729bcc -- packages/design-system/src/components packages/design-system/src/theme`, prints nothing

## Review Focus

1. **No date library anywhere (R167).** `noArk` checks the date families on every specifier, type-only included; no lab public type mentions `DateValue`, `CalendarDate`, `TimeValue` or `RangeValue`; no lab file imports DS `utils/formatDateTime.ts`, the `TemporalCore` barrel, `SimpleCharts/lib` or FilterInput `utils.ts`. Pinned in Task 2 and on every L-gate.
2. **Today and time zones (R166, R174, OB-D1, OB-C6).** One local `todayDate()` read on connect, never in render, `state()` or `attrs`; presets resolve at press time (OB-D2, OB-C8); no local-midnight `Date` in kernel arithmetic; zone and DST tests set `TZ`. Pinned in Tasks 1, 2, 11 and 14.
3. **Segment emission (R169, R171).** A segment buffers until finished (one change for a typed year); a committed value that becomes partial emits `null`; blur constrains an impossible day and emits; out of range is `aria-invalid` on the group; a reversed range is invalid and not emitted; a controlled `null` clears a partial while the user is not editing. Pinned in Tasks 4, 5, 6, 7, 15 and 16.
4. **contenteditable never diverges (R168).** Every native `beforeinput` is prevented; composition is reverted on `input`; selection collapses; focus moves to a neighbour when the focused segment unmounts; React alone writes the text. Pinned in Tasks 5 and 15, probed in Tasks 6, 7 and 16 (IME / Safari rows recorded as manual if headless cannot drive them).
5. **Calendar keys and paging (R173, R174).** Home/End to the visible-range ends; leaving the visible range forward aligns the target month first, backward last; Prev/Next by page; Space selects (OB-C2); hover moves the preview and tab stop, never DOM focus (OB-C7); the roving pending-focus change leaves Listbox, Tree, Menu and Select suites green. Pinned in Tasks 9, 10, 11 and 12.
6. **Formatter parity (R178).** The lab formatter equals date-fns over the sweep for every formatter, except OB-D4 and OB-D5. Pinned in Task 3, rechecked in Task 17.
7. **A copied details object and vetoes.** Every cancelable callback (DateInput / TimeInput / DateRangeInput value, Calendar value, month and open) gets a test where the consumer calls `details.cancel()` in uncontrolled mode and nothing moves; `allowUnavailable={false}` refuses uncontrolled (OB-C5). Pinned in Tasks 6, 7, 12, 13, 14 and 16.
8. **Test ids and analytics placement.** DateInput / TimeInput / DateRangeInput keep consumer `data-*` and events on the wrapper and route `id` / `aria-*` to the group (OB-DI9); the Calendar root re-provides the test-id cascade only when it receives a `data-testid`, so a DateInput nested under InlineEdit keeps its ambient `--input`. Pinned in Tasks 6, 7, 12 and 16.

---

### Task 0: Recon into the repo and the oracle baseline (R179, run first)

**Context:** read the plan's Global Constraints, spec §2, R165, R172, R179, and the parity sections of every recon file (`date-core.md` §8, `date-input.md` §6, `date-range-input.md` §6, `calendar.md` §6, `consumers.md` §1.6, `kernel-fit.md` §9). DS stories: `components/{DateInput,TimeInput,DateRangeInput,Calendar,FormatDateTime}/*.stories.tsx`, `components/FilterInput/stories/FilterInputComposition.stories.tsx` (`inputs-filterinput-composition--default`). `$SP` as above.

**Files:**
- `docs/superpowers/specs/2026-12-02-behaviors-lab-step11-recon/` already holds the six recon `.md` files (committed with the spec). The `probe/` and `src/` folders stay in the scratchpad.
- Create `docs/superpowers/specs/2026-12-02-behaviors-lab-step11-measurements.md` (header, method, an "Oracle baseline" section).
- Create `.superpowers/sdd/2026-12-02-behaviors-lab-step11-dates/progress.md` (task list, one line per task, status).
- No source files.

**Interfaces:** none produced. The measurements doc is the input of every later probe step.

- [ ] **Step 0. Stop gate (R172): range shape.** Before any code, the controller confirms with the user that public ranges are tuples (`[start, end | null]` for Calendar, `[start, end]` for DateRangeInput) and not `{ start, end }` objects (the computed brief says `{start,end}`; conventions §6 and UI SDK say tuples). Record the answer in the ledger. If objects win, amend Task 2 Steps 4–5 (§6 text and `date-values` rows), the Task 10 model types and tests (`CalendarRangeValue`, `pressRange`, `CalendarValue`), the Task 11 options and tests, and Tasks 12–17 before starting Task 1. Check `$RECON/` holds the six recon files; if `$SP` is gone, the probe scripts are rewritten from the recon text.
- [ ] **Step 1. Run the two decisive probes first** (`$SP/step11/probes/baseline.mjs`, clock fixed at `2026-07-08T12:00:00`):
  - **P14 / OB-C10 / OB-F1:** open DS `inputs-filterinput-composition--default`, pick the date field (`Last seen`) with `=`, type `Mar 6, 2026` in the value text so the calendar receives a controlled `focusedValue`; press the calendar Next button and ArrowRight on a focused day. Record whether the heading and the focused `data-value` move. A freeze confirms OB-C10 / OB-F1 (the lab `month` triad fixes it, named); no freeze drops the item from Task 13 / 17 `API.md`.
  - **OB-R8:** DS `inputs-date-daterangeinput--basic` with args `granularity:minute;showTimeDropdown:!true`: focus the end hour, click an option with the mouse; record `document.activeElement` (body = confirmed). Repeat on DS `inputs-date-timeinput--time-dropdown-steps` and `inputs-date-dateinput--basic` with the same args. The lab "mouse pick keeps focus" fix is kept only where it reproduces.
- [ ] **Step 2. Baseline rows** (same script, DS only):
  - Copy the recon **[probe]** numbers of `date-range-input.md` §2.4–§2.7 and the outputs of `$SP/step11-recon/probe/p1-p3.mjs` (rerun them if their output files are absent) as the DateRangeInput baseline.
  - Calendar presets: open DS `inputs-date-calendar--range-with-presets` and `--single-with-presets`, click every preset, record the emitted value (read from the trigger text or the grid's `data-selected` / `data-in-range` set) at `2026-12-02T10:00` local, then at `00:30` local in `Asia/Tokyo` and `America/Los_Angeles`, then after `page.clock.runFor` past midnight without reload (OB-D1, OB-D2 rows).
  - Calendar rows: Feb 2026 / Mar 2026 / Aug 2026 week-row counts, weekday header text, a day trigger's `aria-label` and the `td` `aria-current` at `2026-07-08T00:30` in Tokyo (UTC day vs local day).
  - DateInput rows in `en-US` and `ru-RU`: empty placeholders (`dd mm, yyyy` / `дд мм, гггг`), month text with a value (`Feb` in both), Filled 12 h text, the dayPeriod literal (U+0020 vs U+202F).
  - FormatDateTime: `value='2026-01-05'` with `timezoneId: 'America/Los_Angeles'` (OB-D4), and `now = 2026-03-29T12:00`, value `2026-03-01T12:00` in `Europe/Berlin` (OB-D5) on `data-display-formatdatetime--relative` (story id from its file; patch the value through args if the story allows, else record the DS unit-level oracle from date-fns in Node).
- [ ] **Step 3. Write the measurements doc:** header (date, commit, Storybook `:6007`, Chromium version, viewport 1280×720, clock), the method (Global Constraints "Probes"), the "Oracle baseline" section with every row above, and empty per-widget sections (Date core, Formatter, DateInput, TimeInput, TimeDropdown, Calendar, DateRangeInput, FormatDateTime, FilterInput date menu).
- [ ] **Step 4. Commit:** `docs(behaviors): record the step 11 oracle baseline` (`git add -f` for the measurements doc).

### Task 1: Kernel date core I: plain dates, week, format, parse, page locale (R166, R180)

**Context:** read the plan's Global Constraints and Review Focus 2, spec §3.1 `date/` and `text/locale.ts`, R166, R180, recon `date-core.md` §1 and §5, `kernel-fit.md` §3 and §7. UI SDK: `$SP/uisdk/packages/core/src/foundation/date/{plain-date,week,format,parse,date}.ts` (all), `foundation/text/locale.ts:25-64`; tests `packages/core/test/date.test.ts` (411 lines) and `locale.test.ts`. Kernel: `packages/behaviors/src/text/locale.ts` (26 lines, `toLocale`, `userLocale`), `text/locale.test.ts`, `src/index.ts` (where `text/number` is exported), `THIRD_PARTY_NOTICES.md`.

**Files:**
- Create in `packages/behaviors/src/date/`: `plainDate.ts`, `plainDate.test.ts`, `week.ts`, `week.test.ts`, `format.ts`, `format.test.ts`, `parse.ts`, `parse.test.ts`, `index.ts`, `noLocalMidnight.test.ts`.
- Modify `packages/behaviors/src/text/locale.ts`, `text/locale.test.ts`, `src/index.ts`, `THIRD_PARTY_NOTICES.md`.

**Interfaces (produces; UI SDK names and signatures, the `date.ts` public list):**
```ts
// date/plainDate.ts
export type ISODate = string;
export type DateParts = { year: number; month: number; day: number };
export function isISODate(value: unknown): value is ISODate;            // regex + real-date check
export function dateParts(date: ISODate | null | undefined): DateParts | undefined;
export function isoDate(year: number, month: number, day: number): ISODate | undefined;
export function toISODate(value: ISODate | Date | DateParts | null | undefined): ISODate | undefined; // Date → its local y/m/d
export function daysInMonth(year: number, month: number): number;      // 0 for an invalid month
export function addDays(date: ISODate, days: number): ISODate;         // throws RangeError on a bad ISO
export function addMonths(date: ISODate, months: number): ISODate;     // day clamped to month end
export function addYears(date: ISODate, years: number): ISODate;       // Feb 29 → Feb 28
export function daysBetween(from: ISODate, to: ISODate): number;       // to − from
export function weekday(date: ISODate): number;                        // 0 = Sunday
export function startOfWeek(date: ISODate, weekStartsOn?: number): ISODate;   // default 0
export function endOfWeek(date: ISODate, weekStartsOn?: number): ISODate;
export function startOfMonth(date: ISODate): ISODate;
export function endOfMonth(date: ISODate): ISODate;
export function isSameMonth(a: ISODate, b: ISODate): boolean;
export function clampDate(date: ISODate, min?: ISODate | null, max?: ISODate | null): ISODate;
export function monthGrid(/* UI SDK signature: month, { weekStartsOn = 0, fixedWeeks = true } */): ISODate[][];
// date/week.ts
export function firstDayOfWeek(locale?: string): number;               // -u-fw → getWeekInfo/weekInfo → CLDR table → 1
// date/format.ts (UTC-pinned Intl, cached per locale/options)
export function dateFormatter(locale: string | undefined, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat;
export function formatDate(date: ISODate, locale?: string, options?: Intl.DateTimeFormatOptions): string;
export function formatDateRange(start: ISODate, end: ISODate, locale?: string, options?: Intl.DateTimeFormatOptions): string;
export function formatDateToParts(date: ISODate, locale?: string, options?: Intl.DateTimeFormatOptions): Intl.DateTimeFormatPart[];
export function monthNames(locale?: string, width?: 'long' | 'short' | 'narrow'): string[];
export function weekdayNames(locale?: string, width?: 'long' | 'short' | 'narrow', weekStartsOn?: number): string[];
export function todayDate(timeZone?: string): ISODate;                 // Date.now() through Intl (page.clock drives it)
// modified: the today formatter is cached only for an explicit timeZone; undefined builds a new one per call
// (a cached default-zone Intl formatter keeps the zone it was built in and ignores a later process.env.TZ)
// date/parse.ts
export type DateField = 'year' | 'month' | 'day';
export type DatePattern = { fields: DateField[]; separator: string; placeholder: string; example: string };
export function datePattern(locale?: string): DatePattern;
export function parseDate(text: string, locale?: string, options?: { referenceDate?: ISODate }): ISODate | undefined;
export function fieldPlaceholder(field: DateField, locale?: string): string;  // modified: the private fieldNames letter repeated
                                                                     // ('DD'/'MM'/'YYYY', de 'TT'/'MM'/'JJJJ', ru 'ДД'/'ММ'/'ГГГГ')
// text/locale.ts (+)
export function pageLocale(el?: Element): string | undefined;          // nearest [lang] Intl accepts, else userLocale(); undefined on the server
export function bindPageLocale(el: Element, set: (locale: string | null) => void): void; // reads once; a microtask later if not connected
export function localeOf(state: { locale?: string | null; pageLocale?: string | null }): string; // UI SDK shape; 'en-US' default
```
- `date/index.ts` re-exports the list above; `src/index.ts` exports `date/index.ts` and the three locale additions from the root barrel (no subpath).
- `parse.ts` reads `new Date().getFullYear()` lazily for the two-digit-year pivot (never at import).
- `locale.ts` is ported as UI SDK has it (no `<html lang>` observer, no release function; DS never follows `lang` either). `format.ts` and `parse.ts` get the "modified" header for the today-cache and `fieldPlaceholder` changes.

- [ ] **Step 1. Write the failing tests.**
  - Port `test/date.test.ts` per file (`vi` → `rs`, `vi.useFakeTimers` → `rs.useFakeTimers`): validity, parts, `Date` in any zone, month lengths, arithmetic across DST and the year 1 / 9999 bounds, weekday, week start, month end, clamp, throws on a bad ISO (`:32-136`) → `plainDate.test.ts`; month grids (`:138-168`) → `plainDate.test.ts`; first day of week incl. an engine without week info (delete `Intl.Locale.prototype.getWeekInfo` / `weekInfo` and restore) (`:184-201`) → `week.test.ts`; labels in any TZ, Persian → Gregorian, range spaces, month/weekday names, `todayDate` in UTC / Tokyo / LA with fake timers (`:208-287`) → `format.test.ts`; parsing per locale, ISO, digits, two-digit years, month names, pasted weekday labels, Korean / Spanish words, Thai Buddhist years, Arabic-Indic digits, invalid text (`:289-411`) → `parse.test.ts`.
  - Add edge cases: leap years (`2024-02-29` + 1 year → `2025-02-28`; `1900-02-29` invalid; `2000-02-29` valid), `addMonths('2026-01-31', 1)` → `2026-02-28`, `addMonths('2024-01-31', 1)` → `2024-02-29`, `daysBetween` across the March and October DST weekends in `Europe/Berlin` and `America/New_York` (TZ set) is the calendar difference; `monthGrid` with `fixedWeeks: false` gives 4 rows for Feb 2026, 5 for Mar 2026, 6 for Aug 2026 (the Zag oracle counts, Sunday start) and 6 with `fixedWeeks: true`; `weekdayNames('en-US', 'short', 0)` → `Sun…Sat`; `weekStartsOn` 1 shifts it; `firstDayOfWeek('en-US')` 0, `('ru-RU')` 1, `('en-GB-u-fw-sun')` 0; `todayDate()` at `2026-07-08T23:30:00Z` is `2026-07-09` with `TZ=Asia/Tokyo` and `2026-07-08` with `TZ=America/Los_Angeles`, **both in one test in the same file** (the default-zone formatter must not be cached), and `todayDate('UTC')` is `2026-07-08` in both; `monthNames('en-US', 'short')` equals `['Jan', …, 'Dec']`; `fieldPlaceholder(field, locale)` lower-cased equals `dd`/`mm`/`yyyy` (en), `дд`/`мм`/`гггг` (ru), `tt`/`mm`/`jjjj` (de) (react-stately's table, recon `date-core.md` §3.2), and `DD`/`MM`/`YYYY` for `ja-JP` (caseless script → English letters, UI SDK; react-stately writes `年`/`月`/`日`, named in Task 6).
  - `noLocalMidnight.test.ts`: read every non-test file under `src/date/`, `src/primitives/dateInput/` and `src/primitives/calendar/` (scanning folders that do not exist yet is a no-op, so the later tasks are covered) and assert no `new Date(` with two or more arguments and no `setHours(` / `setFullYear(` (local midnight is banned in kernel arithmetic); `zone.ts` is exempt by name (Task 2).
  - `locale.test.ts` (new cases; UI SDK `locale.test.ts` tests only locale tags): `pageLocale` reads the nearest `lang`, falls back to `userLocale()` (stub `navigator.languages`); `bindPageLocale` on a connected element calls `set` synchronously, on a detached one after a microtask; `localeOf` prefers the explicit `locale`, then `pageLocale`, then `'en-US'`.
- [ ] **Step 2. Run them and see them fail. Port. Run them and see them pass.**
- [ ] **Step 3. `THIRD_PARTY_NOTICES.md`:** "`src/date/{plainDate,week,format,parse}.ts` and their tests, from `packages/core/src/foundation/date/{plain-date,week,format,parse}.ts` and `packages/core/test/date.test.ts`"; "the `pageLocale`, `bindPageLocale` and `localeOf` additions to `src/text/locale.ts`, from `packages/core/src/foundation/text/locale.ts`" (header line added to `locale.ts`; the new `locale.test.ts` cases are not a port).
- [ ] **Step 4. Run the K-gates. Commit:** `refactor(behaviors): port the UI SDK plain-date core and page locale`.

### Task 2: Kernel date core II: time, zone, presets; the date-library gate; conventions §6 (R166, R167, R172)

**Context:** read the plan's Global Constraints and Review Focus 1–2, spec §3.1 `time.ts` / `zone.ts` / `presets.ts`, §4 `date-values`, R166, R167, R172, recon `date-core.md` §1.6, §3.3, §4, §6, §7 and §9, `kernel-fit.md` §2 G4 and G7. UI SDK `components/date-input/date-input-model.ts:30,105,416-551` (`HourCycle`, `hourCycleOf`, `partsOf`, `valueOf`, `normalizeValue`, `sortKey`, `compareTo`, `dateOf`). DS `components/TemporalCore/TimeDropdown.tsx:47-60` (option list), `components/Calendar/Calendar.tsx:85-105` (DS preset labels). Zag `@zag-js/date-utils` `preset.mjs:12-47` (read only; the formulas are recon `date-core.md` §3.3). Lab gate: `packages/design-system/src/lab/testing/arkReach.ts:40-45`, `lab/noArk.test.ts` (cases at `:23-77`). Consumes Task 1 (`ISODate`, `isISODate`, `isoDate`, `addDays`, `addMonths`, `startOfWeek`, `endOfWeek`, `startOfMonth`, `endOfMonth`, `todayDate`).

**Files:**
- Create in `packages/behaviors/src/date/`: `time.ts`, `time.test.ts`, `zone.ts`, `zone.test.ts`, `presets.ts`, `presets.test.ts`; modify `date/index.ts`, `src/index.ts`, `THIRD_PARTY_NOTICES.md`.
- Create `packages/design-system/src/lab/lib/datePresets.oracle.test.ts` (the Zag differential test).
- Modify `packages/design-system/src/lab/testing/arkReach.ts`, `lab/noArk.test.ts`.
- Modify `packages/design-system/src/lab/API_CONVENTIONS.md` §6 (and the §15 ledger table), `lab/MIGRATION.md` (new `## date-values (DS barrel, package)` section).

**Interfaces (produces):**
```ts
// date/time.ts (lifted from UI SDK date-input-model.ts, ported)
export type ISOTime = string;                 // 'HH:mm' | 'HH:mm:ss'
export type ISODateTime = string;             // 'YYYY-MM-DDTHH:mm[:ss]', local wall clock, no zone
export type HourCycle = 12 | 24;
export type TimeParts = { hour: number; minute: number; second?: number };
export function isISOTime(value: unknown): value is ISOTime;
export function timeParts(value: string): TimeParts | undefined;     // accepts ISOTime or the time of an ISODateTime
export function isoTime(hour: number, minute: number, second?: number): ISOTime | undefined;  // 'HH:mm' unless second given
export function withTime(date: ISODate, time: ISOTime | TimeParts): ISODateTime;
export function dateOf(value: ISODate | ISODateTime): ISODate;
export function compareTemporal(value: string, bound: string): number; // UI SDK compareTo: a date-only bound covers the whole day
export function hourCycleOf(locale?: string): HourCycle;              // resolvedOptions().hourCycle h11/h12 → 12; cached
export function timeOptions(stepMinutes: number): ISOTime[];          // 00:00 … every step over 24 h (step 30 → 48, 15 → 96);
                                                                       // RangeError for a non-positive or non-integer step (the DS loop never ends on 0 / NaN)
// date/zone.ts (new, Intl only)
export function toLocalDateTime(instant: Date | number | string, timeZone?: string): ISODateTime; // 'YYYY-MM-DDTHH:mm:ss'
export function fromLocalDateTime(value: ISODate | ISODateTime): Date; // runtime zone; a DST gap moves forward
// date/presets.ts (new; Zag formulas re-derived, recon date-core.md §3.3)
export type DateRangePreset =
  | 'thisWeek' | 'lastWeek' | 'thisMonth' | 'lastMonth' | 'thisQuarter' | 'lastQuarter' | 'thisYear' | 'lastYear'
  | 'last3Days' | 'last7Days' | 'last14Days' | 'last30Days' | 'last90Days';
export function dateRangePreset(preset: DateRangePreset, options?: { today?: ISODate; weekStartsOn?: number }): [ISODate, ISODate];
```
- `toLocalDateTime` uses `formatToParts` with locale `en-US-u-ca-gregory-nu-latn`, `hourCycle: 'h23'`, numeric fields, cached per **explicit** zone only (no `timeZone` → a new formatter per call; Global Constraints "Dates").
- `fromLocalDateTime` builds `const d = new Date(2000, 0, 1); d.setFullYear(y, m - 1, day); d.setHours(h, mi, s, 0); return d;` (the `Date(y, …)` constructor maps years 0–99 to 1900–1999; `setHours` still moves a DST gap forward) and carries `// ponytail: runtime zone only; a zone parameter (offset iteration) when a zoned caller appears.` This is the one sanctioned local `Date` constructor in `src/date/`: exempt `zone.ts` by name in `noLocalMidnight.test.ts`, with a comment.
- `arkReach(entries, forbidden?, forbiddenAll?)`: a second pattern `DATE_LIBS = /^(@internationalized\/|@react-aria\/|react-aria(\/|$)|@react-stately\/|react-stately(\/|$)|@react-types\/|date-fns|@date-fns\/|dayjs|moment|luxon|@js-joda\/|js-joda|@js-temporal\/|temporal-polyfill)/` (prefixes, so `date-fns-tz` and `moment-timezone` match) checked on **every** specifier including type-only ones; the Ark pattern keeps skipping type-only imports. Export `DATE_LIBS`.

- [ ] **Step 1. Write the failing tests.**
  - `time.test.ts`: port the `partsOf` / `valueOf` / `compareTo` / `hourCycleOf` cases of UI SDK `test/date-input.test.ts`; add: `isISOTime` accepts `00:00`, `23:59:59`, rejects `24:00`, `9:30`, `12:60`; `timeParts('2026-01-01T22:00')` → `{ hour: 22, minute: 0 }`; `withTime('2026-01-01', '09:05')` → `'2026-01-01T09:05'`; `compareTemporal('2026-12-31T23:59', '2026-12-31')` is 0 (date bound covers the day); `hourCycleOf('en-US')` 12, `('en-GB')` 24, `('ru-RU')` 24; `timeOptions(30)` length 48, first `00:00`, last `23:30`; `timeOptions(15)` 96; `timeOptions(60)` 24; `timeOptions(0)`, `(-15)`, `(NaN)`, `(7.5)` throw `RangeError`.
  - `zone.test.ts`: `toLocalDateTime('2026-03-29T00:30:00Z', 'Europe/Berlin')` → `'2026-03-29T01:30:00'`, `'2026-03-29T01:30:00Z'` → `'2026-03-29T03:30:00'` (spring gap), `'2026-10-25T00:30:00Z'` and `'2026-10-25T01:30:00Z'` both → `…T02:30:00` (autumn overlap); the same pair for `America/New_York` (`2026-03-08`, `2026-11-01`); `Asia/Kolkata` half-hour offset; `fromLocalDateTime('2026-03-29T02:30')` with `TZ=Europe/Berlin` lands at `03:30` local (gap moves forward), `fromLocalDateTime('2026-01-05')` is local midnight; `fromLocalDateTime('0020-01-05T10:00').getFullYear()` is `20` (not 1920); autumn overlap `fromLocalDateTime('2026-10-25T02:30')` with `TZ=Europe/Berlin` is `2026-10-25T00:30:00.000Z` (the first occurrence, pinned); a round trip `toLocalDateTime(fromLocalDateTime(x))` equals `x` outside gaps.
  - `presets.test.ts`: all 13 presets at `today: '2026-12-02'` (a Wednesday) with `weekStartsOn: 0`, written as literal expected tuples from the recon §3.3 formulas; `lastWeek` and `thisWeek` at a Sunday (`2026-11-29`) and a Saturday (`2026-12-05`); `thisQuarter` / `lastQuarter` in January (year boundary) and `lastMonth` on `2026-03-31`; `today` defaults to `todayDate()` (fake clock).
  - `lab/lib/datePresets.oracle.test.ts`: for every preset and a sweep of 400 consecutive days from `2025-12-01`, kernel `dateRangePreset(p, { today })` equals Zag `getDateRangePreset(p, 'en-US', 'UTC')` with the system time set to `today` at 12:00 UTC (converted to ISO via `.toString()`); load Zag per "Oracle libraries in tests".
  - `noArk.test.ts`: one `arkReach` fixture case per date family (`@internationalized/date`, `@react-aria/datepicker`, `react-aria`, `@react-stately/datepicker`, `react-stately`, `@react-types/shared`, `date-fns`, `@date-fns/tz`, `date-fns-tz`, `dayjs`, `moment`, `moment-timezone`, `luxon`, `@js-joda/core`, `@js-temporal/polyfill`, `temporal-polyfill`) flagged; a type-only `import type { DateValue } from '@internationalized/date'` flagged; a type-only Ark import still skipped; rename the sweep test to "no lab or behaviors module reaches Ark, Zag, @tanstack/react-virtual or a date library".
- [ ] **Step 2. Run them and see them fail. Implement. Run them and see them pass.** The lab sweep must stay green (no lab file reaches a date library today).
- [ ] **Step 3. `THIRD_PARTY_NOTICES.md`:** "`src/date/time.ts` and the ported cases of `time.test.ts`, from `packages/core/src/components/date-input/date-input-model.ts` and `packages/core/test/date-input.test.ts`". `zone.ts` and `presets.ts` carry no header.
- [ ] **Step 4. Conventions §6 amendment (R172):** replace the dates bullet with: calendar date `YYYY-MM-DD`; time `HH:mm` / `HH:mm:ss` by granularity; local date-time `YYYY-MM-DDTHH:mm[:ss]` (the `datetime-local` value; hour granularity `THH:00`), no zone; month `YYYY-MM`; a calendar range is `[start, end | null]` (`null` end while the end is being picked), a range field's value is `[start, end]`, no range is `null`; instant display props (`FormatDateTime`, charts) take `string | Date | number` and are not calendar values; helpers ship from the kernel `date/` module. Update the §6 violations table row for the date twins (now "step 11"); add DateInput, TimeInput and DateRangeInput to the component list of the existing `error-to-invalid` row of the §15 ledger (spec §4 rows date-input-api #3 and date-range-input-api #3 join it; without this the swap-time migrator rule skips them); and add the ids `date-values`, `date-input-api`, `time-input-api`, `calendar-api`, `date-range-input-api`, `format-date-time-api`, `inline-edit-date-api` to the §15 ledger table.
- [ ] **Step 5. `MIGRATION.md`:** insert `## date-values (DS barrel, package)` with rows V1–V4 of spec §4 (before → after, codemod, uses), and in "At the swap": the DS barrel switches to the kernel `date/` re-exports; `@internationalized/date` leaves `peerDependencies`.
- [ ] **Step 6. Run the K-gates and the L-gates. Commit:** `refactor(behaviors): add ISO time, wall-clock zones and range presets; ban date libraries in the lab`.

### Task 3: Lab display formatter (R178)

**Context:** read the plan's Global Constraints and Review Focus 6, spec §3.2 "Consumer twins" (formatter bullet), §4 `format-date-time-api`, R178, recon `date-core.md` §3.4 and §4 (D4–D9), `consumers.md` §4–§5. DS `utils/formatDateTime.ts` (all), `components/SimpleCharts/lib/timeFormatters.tsx` (all), `components/SimpleCharts/hooks/useChartTimeFormatters.ts`, `components/NotificationCenter/NotificationCenter.test.tsx:455-480` (the compact cases), date-fns 4.4.0 `differenceInDays.js`, `differenceInMonths.js`, `differenceInYears.js` (semantics, read only). Consumes Task 1 nothing directly (instants, not ISO dates).

**Files:**
- Create `packages/design-system/src/lab/lib/formatDateTime.ts`, `lab/lib/formatDateTime.test.ts`, `lab/lib/formatDateTime.parity.test.ts`.

**Interfaces (produces; names and signatures equal to the DS modules so twins swap by import path):**
```ts
export type DateInputLike = Date | number | string;
// the DS option types, same names and shapes, so the twins swap by import path
export interface DateTimeFormatOptions { /* = utils/formatDateTime.ts:22 */ }
export type ChartTimeOrder = DateOrder;           // = SimpleCharts/lib/timeFormatters.tsx:6
export type ChartHourCycle = 12 | 24;
export interface ChartTimeFormatterOptions { /* = timeFormatters.tsx:10 */ }
export function toInstant(value: DateInputLike): Date;   // date-only 'YYYY-MM-DD' → local midnight (OB-D4 fix); other strings / numbers → new Date
// utils/formatDateTime.ts twins (same option objects as DS: { order, hourCycle, showSeconds? })
export function formatRelativeTime(date: Date, options: DateTimeFormatOptions /* DS signature */): string;
export function formatCompactRelativeTime(date: Date, now?: Date): string;
export function formatAbsoluteTime(date: Date, options: DateTimeFormatOptions): string;
export function formatAbsoluteDate(date: Date, options: DateTimeFormatOptions): string;
export function formatTimeOnly(date: Date, options: DateTimeFormatOptions): string;
export function formatTimezone(date: Date): string;      // 'UTC' | 'GMT+2' | 'GMT+5:30'
// SimpleCharts/lib/timeFormatters.tsx twins (pure ones only; withTimezoneChip stays with the SimpleCharts twin)
export function formatChartHour(value: unknown, options: ChartTimeFormatterOptions): string;
export function formatChartDate(value: unknown, options: ChartTimeFormatterOptions): string;
export function formatChartDateTime(value: unknown, options: ChartTimeFormatterOptions): string;
export function formatChartTimezone(value: unknown): string;
// lab-only helpers (ponytail: lab-only until a second user appears)
export function elapsedDays(later: Date, earlier: Date): number;    // date-fns differenceInDays semantics
export function elapsedMonths(later: Date, earlier: Date): number;  // differenceInMonths, then the OB-D5 floor in the ladder
export function elapsedYears(later: Date, earlier: Date): number;
```
- Copy each DS function body's ladder and token output 1:1; replace each date-fns call with: `differenceInSeconds/Minutes/Hours` = `Math.trunc(Δms / unit)`; `elapsedDays` = local calendar-day difference minus 1 when the last day is not full; `differenceInWeeks` = `Math.trunc(days / 7)`; `elapsedMonths` / `elapsedYears` per recon `date-core.md` §3.4; `MMM` from a fixed English array `['Jan', …, 'Dec']` (Intl `en-GB` writes `Sept`); `hh` 2-digit, `h` unpadded, `a` `AM`/`PM`; `isValid` = `!Number.isNaN(+d)`.
- No module-level `Intl` formatter with a default zone (Global Constraints "Dates"); the DS signatures win where this sketch differs (read both DS files).
- OB-D5: in the relative ladder, 28–149 days with `elapsedMonths === 0` reads `1 month ago` (comment names OB-D5).

- [ ] **Step 1. Write the failing tests.**
  - `formatDateTime.test.ts`: the 10 compact cases + invalid of `NotificationCenter.test.tsx:462-473`; every ladder rung of `formatRelativeTime` at a fixed `now` (`Just now`, future, `N min ago`, `1 hour ago`, `N hours ago`, `Yesterday, HH:mm` at 24 h and 47 h, `N days ago`, `1 week ago`, `N weeks ago`, `1 month ago`, `N months ago`, `d MMM` across a new year (OB-D9 copied), `d MMM, yyyy`); `formatAbsoluteTime` `d MMM, yyyy HH:mm:ss GMT+2` (TZ `Europe/Berlin`), 12 h padded `02:32 PM`; `formatChartHour` 12 h unpadded `2:32 PM`; `formatTimezone` `UTC`, `GMT+2`, `GMT+5:30` (TZ `Asia/Kolkata`); `toInstant('2026-01-05')` is local midnight in `America/Los_Angeles` (OB-D4); OB-D5 fixture `now 2026-03-29T12:00`, value `2026-03-01T12:00` → `1 month ago`.
  - `formatDateTime.parity.test.ts` (date-fns oracle = DS `utils/formatDateTime.ts` and `SimpleCharts/lib/timeFormatters.tsx`, imported in the test only): for `TZ` in `Europe/Berlin` and `Asia/Kolkata`, `now` at four fixed instants (a DST-change week, a month end, a new year, a mid-month day), and `value` sampled every **7 h 13 min** (co-prime with 24 h, so every hour of day is hit) over two years back from `now`, plus fixed boundary rows: ±1 min around each ladder threshold (1 min, 1 h, 24 h, 48 h, 7 d, 28 d, 150 d, 1 y), the DST switch hours of both zones, month ends and the new year. Option combinations (`order` day-first / month-first × `hourCycle` 12 / 24 × `showSeconds`) only for the formatters that read them. Every formatter returns an identical string, except the OB-D5 rows (asserted as `0 months ago` → `1 month ago`) and date-only string inputs (OB-D4, asserted separately). Assert the run stays under 20 s.
- [ ] **Step 2. Run them and see them fail. Implement. Run them and see them pass.**
- [ ] **Step 3. `MIGRATION.md`:** insert `## format-date-time-api (FormatDateTime, and the formatters at the swap)` (report-only) with rows F1–F2 of spec §4, and in "At the swap": `utils/formatDateTime.ts`, `FormatDateTime`, `NotificationCenterItemTime`, `SimpleCharts/lib/timeFormatters.tsx`, `WallyAssistant/views/ChatMessageView.tsx` move to the lab formatter; `date-fns` leaves `package.json`.
- [ ] **Step 4. Run the L-gates. Commit:** `refactor(design-system): add the date-fns-free lab date formatter`.

### Task 4: Kernel segment model `dateInputModel` with react-aria parity knobs (R168, R169)

**Context:** read the plan's Global Constraints and Review Focus 3, spec §3.1 `primitives/dateInput/` (model bullet), R168, R169, recon `date-input.md` §2.1–§2.3 and §3 (all), `date-range-input.md` §2.4 and §2.6, `kernel-fit.md` §4.3. UI SDK `components/date-input/date-input-model.ts` (all, 580 lines; its private regex is also called `datePattern`: rename it `valuePattern` to avoid the clash with `date/parse.ts`), test `packages/core/test/date-input.test.ts` (model cases). react-stately behavior references `$SP/step11-recon/src/stately-{IncompleteDate,placeholders,useDateFieldState,utils}.ts` (cite, do not copy). Consumes Task 1 (`ISODate`, `isISODate`, `dateParts`, `isoDate`, `daysInMonth`, `todayDate`, `datePattern`) and Task 2 (`ISOTime`, `ISODateTime`, `HourCycle`, `hourCycleOf`, `timeParts`, `isoTime`, `withTime`, `dateOf`, `compareTemporal`).

**Files:**
- Create `packages/behaviors/src/primitives/dateInput/dateInputModel.ts`, `dateInputModel.test.ts`.
- Modify `THIRD_PARTY_NOTICES.md`.

**Interfaces (produces; UI SDK names, the `date-input-model.ts` export list, with these changes):**
- Import `HourCycle`, `hourCycleOf`, `dateOf`, `compareTemporal` from `../../date/time` and do not re-declare or re-export them (UI SDK's `compareTo` is `compareTemporal`; `isOutOfRange` uses it). UI SDK `clampDay` becomes `constrainFields` (say so in the "modified" header comment). Keep `emptyFields(): Fields`.
- `Kind`, `Fields`, `Buffer`, `Format` keep their UI SDK names inside the module; they leave it only under the `DateInput`-prefixed aliases of the Task 5 root-export list.
```ts
export type DateInputSegmentType = 'era' | 'year' | 'month' | 'day' | 'hour' | 'minute' | 'second' | 'dayPeriod' | 'literal';
export type EditableType = Exclude<DateInputSegmentType, 'literal' | 'era'>;
export type DateInputGranularity = 'day' | 'hour' | 'minute' | 'second';
export type Kind = 'date' | 'time';
export type Fields = Record<EditableType, number | null>;
export type LayoutItem = { type: DateInputSegmentType; text: string };
export type Buffer = { type: EditableType; text: string } | null;
export type Format = { kind: Kind; granularity: DateInputGranularity; hourCycle: HourCycle; locale: string };
export type DateInputSegmentData = { type: DateInputSegmentType; text: string; placeholder: boolean; value: number | null; min: number; max: number; editable: boolean };
export function typesOf(format: Omit<Format, 'locale'>): EditableType[];
export function layoutOf(format: Format): LayoutItem[];               // Intl formatToParts layout (default)
export function dayPeriodsOf(locale: string): [am: string, pm: string];
export function labelOf(type: EditableType, locale: string): string;  // Intl.DisplayNames dateTimeField ('day', 'AM/PM' for dayPeriod)
export function boundsOf(type: EditableType, fields: Fields, format: Omit<Format, 'locale'>): { min: number; max: number };
export function segmentsOf(format: Format, fields: Fields, buffer: Buffer, layout?: LayoutItem[]): DateInputSegmentData[];
export function typeDigit(fields: Fields, buffer: Buffer, type: EditableType, digit: string, format: Omit<Format, 'locale'>):
  { fields: Fields; buffer: Buffer; done: boolean };                  // done → advance focus
export function typePeriod(fields: Fields, letter: string, locale: string): Fields | undefined;
export function stepField(fields: Fields, type: EditableType, delta: number, format: Omit<Format, 'locale'>, start: Fields, round?: boolean): Fields;
export function stepToEnd(fields: Fields, type: EditableType, end: 'min' | 'max', format: Omit<Format, 'locale'>): Fields;
export function pageStepOf(type: EditableType): number;
export function removeDigit(fields: Fields, buffer: Buffer, type: EditableType, format: Omit<Format, 'locale'>):
  { fields: Fields; buffer: Buffer; empty: boolean };                 // Backspace = Delete; empty → focus previous
export function constrainFields(fields: Fields): Fields;              // blur: day clamped to the month (UI SDK clampDay, renamed)
export function emptyFields(): Fields;
export function startFields(today: ISODate, format: Omit<Format, 'locale'>): Fields; // empty-segment arrow start: today, 00:00
export function valueOf(fields: Fields, format: Omit<Format, 'locale'>): string | null;  // complete → ISO; else null
export function fieldsOf(value: string | null, format: Omit<Format, 'locale'>): Fields;
export function normalizeValue(value: unknown, format: Omit<Format, 'locale'>): string | null;
export function isOutOfRange(value: string, min?: string, max?: string): boolean;
```
- **Parity knobs (react-aria oracle; each a named test row; where UI SDK differs, the comment cites the react-aria row):** day bound 31 while typing (not the month's); auto-advance when `Number(text + '0') > max` or length reaches the digits of max; month `1` waits, `13` → `3` + advance; day `3` waits, `35` → `5` + advance; day `0` waits; year advances after 4 digits; hour h12 `1` waits, `2` advances; h23 `3` advances. Page steps year 5, month 2, day 7, hour 2, minute 15, second 15, with minute / second **rounded** to the step (`07` PageUp → `15`, PageDown → `00`). Arrow on an empty segment starts from `startFields(today)` (today for y/m/d, `0` for time) in **both** directions. h12 Home → 12, End → 11; day End → 31 even in February (the display holds it until blur). Backspace and Delete are the same (react-aria `useDateSegment.mjs:111-121`): drop the last character of the **shown padded** text; if the remainder is empty or parses to 0, clear the segment in that press; else set the segment to the remainder and continue the buffer from it. Rows: day `05` → empty in one press, `15` → `1` → empty, month `01` → empty, hour `01` → empty, minute `05` → empty, year `2026` → `202`; dayPeriod → empty; on an already empty segment `empty: true` (focus previous). Separators and letters in numeric segments are ignored. `typePeriod`: locale `startsWith` of AM/PM, base sensitivity.
- **Emission (R169):** `valueOf` returns ISO only when every segment of the granularity is set and the date is real; a typed digit that leaves the buffer open emits nothing (the API in Task 5 emits on `done` or on a value that differs once the buffer closes). Hour granularity → `THH:00` / `HH:00`.

- [ ] **Step 1. Write the failing tests** (`dateInputModel.test.ts`): port the model cases of UI SDK `test/date-input.test.ts`; then one test per parity knob above, written as a table (input state, key, expected fields / buffer / done), plus: `typesOf` for every kind × granularity × hour cycle (`hour` granularity on h12 includes `dayPeriod`); `layoutOf` en-US date `month/day/year` with `/` literals and ru-RU `day.month.year` (the default layout, Task 6 overrides it); `segmentsOf` placeholders (`placeholder: true`, text from `fieldPlaceholder(field, locale)` (Task 1) lower-cased for y/m/d, `––` for time, the AM label for an empty dayPeriod); `valueOf` for `day`, `minute`, `second`, `hour`, time kinds, an impossible `30 Feb` (null), h12 → 24 h conversion (`12 AM` → `00`, `12 PM` → `12`); `constrainFields` `30 Feb 2026` → `28`, `31 Apr` → `30`, leap `29 Feb 2024` kept; `isOutOfRange` with date-only and date-time bounds; `normalizeValue` drops seconds for `minute` granularity and adds `:00` for `second`.
- [ ] **Step 2. Run them and see them fail. Port and add the knobs. Run them and see them pass.**
- [ ] **Step 3. `THIRD_PARTY_NOTICES.md`:** "`src/primitives/dateInput/dateInputModel.ts` and the ported cases of `dateInputModel.test.ts`, from `packages/core/src/components/date-input/date-input-model.ts` and `packages/core/test/date-input.test.ts`".
- [ ] **Step 4. Run the K-gates. Commit:** `refactor(behaviors): port the date-input segment model with react-aria parity knobs`.

### Task 5: Kernel `dateInput` / `timeInput` primitive and the contenteditable segment binding (R168, R169)

**Context:** read the plan's Global Constraints and Review Focus 3, 4 and 7, spec §3.1 `primitives/dateInput/` (primitive, binding and announcement bullets), R168, R169, R177, recon `date-input.md` §2.3–§2.5 and §4, `kernel-fit.md` §4.3 and §7 ("contenteditable + React"). UI SDK `components/date-input/{date-input-api,date-input-parts,date-input,time-input}.ts`, `packages/react/src/{date-input,time-input}.tsx`, test `packages/core/test/date-input.test.ts` (api cases). react-aria behavior references `$SP/step11-recon/src/aria-{useDateSegment,useDateField,useDatePickerGroup}.ts` (the `beforeinput` map, composition revert, `selectionchange`, `focusLast`; cite, do not copy). Kernel templates: `kernel/definePrimitive.ts`, `kernel/createChange.ts`, `react/createParts.tsx` (the `{ as, slot }` override), `primitives/otpInput/otpInputPrimitive.ts` (`bindHidden`, form reset, `beforeinput`), `behaviors/formControl.ts` (`VISUALLY_HIDDEN`), `behaviors/announce.ts`, `kernel/roles.ts` (`spinbutton`), `text/locale.ts` (`bindPageLocale`, `userLocale`). Consumes Tasks 1, 2 and 4 (the model API above, `todayDate`, `parseDate`, `fieldPlaceholder`, `hourCycleOf`).

**Files:**
- Create in `packages/behaviors/src/primitives/dateInput/`: `segmentBinding.ts` (shared with Task 15), `segmentBinding.test.ts`, `dateInputPrimitive.ts`, `DateInput.tsx`, `DateInput.test.tsx`.
- Create `packages/design-system/src/lab/primitives/DateInput.stories.tsx`.
- Modify `react/primitives.ts`, `src/index.ts`, `THIRD_PARTY_NOTICES.md`.

**Interfaces (produces):**
```ts
// segmentBinding.ts: written fresh from react-aria behavior, no header
export interface SegmentHandlers {
  digit(type: EditableType, digit: string, event: Event): void;
  letter(type: EditableType, letter: string, event: Event): void;  // dayPeriod a/p
  remove(type: EditableType, event: Event): void;                  // Backspace / Delete / deleteContent*
  paste(text: string, event: Event): void;
}
/** Binds one contenteditable segment span. Returns the release. */
export function bindSegment(el: HTMLElement, type: () => EditableType, handlers: SegmentHandlers): () => void;
/** Focus the segment before the pressed point, else the last, then back over placeholders (react-aria focusLast). */
export function focusLast(root: HTMLElement, target: EventTarget | null): void;
/** The editable segment attributes (spinbutton, aria-value*, inputmode, data-segment, read-only rules…). Shared with dateRangeInput. */
export function segmentAttrs(segment: DateInputSegmentData, ctx: SegmentContext): Record<string, unknown>;
/** The segment key table (←/→ over an ordered list, ↑/↓, Page, Home/End, Ctrl/Cmd+A). Returns early on event.defaultPrevented. */
export function segmentKeydown(event: KeyboardEvent, ctx: SegmentContext): void;
// SegmentContext: { format, fields, locale, readOnly, disabled, invalid, required, describedBy, first, order: SegmentRef[], focus(ref), step(type, delta, round?), toEnd(type, end) }
// dateInputPrimitive.ts
export type DateInputReason = 'input-change' | 'step-key' | 'paste' | 'clear-press' | 'item-press' | 'reset' | 'imperative';
export interface DateInputOptions {
  kind?: Kind;                                     // set by the dateInput / timeInput factories
  value?: string | null; defaultValue?: string | null;
  onValueChange?: (value: string | null, details: ChangeDetails<DateInputReason>) => void;
  granularity?: DateInputGranularity;              // date 'day', time 'minute'
  hourCycle?: HourCycle;                            // default hourCycleOf(locale)
  locale?: string;                                 // default state.userLocale ?? 'en-US' (no locale-derived value in render)
  layout?: LayoutItem[] | ((types: EditableType[], format: Format) => LayoutItem[]);  // new; default layoutOf
  segmentText?: (segment: DateInputSegmentData) => string;  // new; display override
  min?: string; max?: string; unavailable?: (date: ISODate) => boolean;
  today?: ISODate;                                 // default todayDate() on connect
  name?: string; form?: string; required?: boolean; readOnly?: boolean; disabled?: boolean; invalid?: boolean; autoFocus?: boolean;
}
export type DateInputState = { value: string | null; fields: Fields; buffer: Buffer; focused: EditableType | null;
  today: ISODate | null; userLocale: string | null; outOfRange: boolean };   // userLocale written by the root bind (userLocale() on the client)
export const dateInput;   // name 'date-input', kind 'date'
export const timeInput;   // name 'time-input', kind 'time'; same api
// slots: root, segment ({ type: EditableType | 'literal'; index: number }), literal, description, hidden-input
// api: { value, segments: DateInputSegmentData[], setValue(v, reason?), clear(), focus(type?) }
//   clear(): empties the fields even when value is already null (a partial), emits null only if the value was non-null
```
- `root`: `role=group`, `data-disabled|readonly|required|invalid|empty`, `aria-disabled`, `aria-invalid` = `invalid || outOfRange`, `aria-describedby` → `description` when a value exists. `bind`: writes `userLocale` (`userLocale() ?? null`, client only), `today` (client only), `autoFocus` (first editable segment after mount), pointer press on a literal or gap → `focusLast`.
- `segment` (editable): contenteditable `span`, `role=spinbutton`, `tabindex=0` (none when disabled or read-only), `aria-label` = `labelOf`, `aria-valuenow|min|max`, `aria-valuetext` (`Empty`; month `01 – January` with `en-US`-long name from `monthNames(locale, 'long')`; hour `10 PM`; else the text), `aria-readonly`, `aria-required`, `aria-invalid` when the root is invalid, `aria-describedby` on the first editable segment only (all when invalid), `inputmode` (`numeric`, `text` for dayPeriod), `enterkeyhint=next`, `autocorrect=off`, `spellcheck=false`, `data-segment=<type>`, `data-placeholder`. Read-only: `role=spinbutton aria-readonly`, no tabindex, not contenteditable (OB-DI15 fix). Text = `segmentText?.(segment) ?? segment.text`, rendered by React.
- `literal`: `aria-hidden`, text from the layout. `description`: visually hidden, `Selected Date: <formatDate long>` / `Selected Time: …`. `hidden-input`: `name`, `form`, ISO value, `disabled`; form `reset` → `defaultValue` with reason `reset` (otp `bindHidden` precedent).
- Keys on a segment (keydown): ←/→ previous / next editable segment within the root's ordered list (no wrap; RTL by computed direction); ↑/↓ `stepField` (reason `step-key`); PageUp/PageDown `pageStepOf` with rounding; Home/End `stepToEnd`; Ctrl/Cmd+A prevented; other modifiers bail; **every segment keydown returns early when `event.defaultPrevented`** (the TimeDropdown captures keys on the group, Task 8). The attribute rules and key table live in `segmentBinding.ts` (`segmentAttrs`, `segmentKeydown`) so Task 15 reuses them. Text input goes through `bindSegment` only.
- `bindSegment`: native `beforeinput` listener, `preventDefault` on **every** input type; `insertText` → `digit` / `letter`; `deleteContentBackward|Forward|…` → `remove`; `insertFromPaste` / `insertReplacementText` with `dataTransfer` → `paste`; `insertCompositionText` is not cancelable: on the following `input` event restore the segment's text from the store (React re-renders the same string; force it by writing `el.textContent` from the last rendered text). `selectionchange` on the document collapses any selection inside the segment; `focus` collapses the selection to the end and calls `scrollIntoView({ block: 'nearest' })`; `pointerdown` / `mousedown` stop propagation. When the focused segment unmounts, focus moves to the previous editable segment, else the next.
- Emission: one change per finished segment (the buffer is closed by `done`, a move, blur or a non-digit), `null` when a committed value becomes partial; an empty-segment arrow start reads `todayDate()` in the handler (not state `today`, which may be stale past midnight), blur (`focusout` leaving the root) runs `constrainFields` and emits; paste parses ISO then `parseDate(text, locale)` (date kinds) or `timeParts` (time) and emits with `paste`. A controlled value the parent does not update snaps the fields back after the change (react-stately "reset in case prop isn't updated").
- Announcements: on each value-text change of the focused segment, `announce(valueText, 'assertive')` (useSpinButton parity), only while focused.
- React: `DateInputRoot`, `DateInputSegment`, `DateInputLiteral`, `DateInputDescription`, `DateInputHiddenInput`, `TimeInputRoot`, …, `useDateInputState`, `useTimeInputState`; the api is the selector's second argument (`useDateInputState((state, api) => …)`, as `useFileInputState`); there is no `use<Name>Api` convention. The segment part passes `suppressContentEditableWarning` (react-aria does the same); the kernel attrs stay framework-agnostic `contentEditable`.
- Root exports (`src/index.ts`, explicit names; add each to `src/index.test.ts`): `dateInput`, `timeInput`, `DateInputOptions`, `DateInputState`, `DateInputReason`, and from the model `EditableType`, `DateInputSegmentType`, `DateInputSegmentData`, `DateInputGranularity`, `LayoutItem`, `layoutOf`, `labelOf`, and the aliases `DateInputFormat` (= `Format`), `DateInputFields` (= `Fields`), `DateInputKind` (= `Kind`). Not exported from the root: `normalizeValue`, `valueOf`, `fieldsOf`, `Buffer` (it would shadow Node's global `Buffer`) and the other model functions.

- [ ] **Step 1. Write the failing tests.**
  - `segmentBinding.test.ts`: each `beforeinput` input type is prevented and routed (`insertText` digit / letter, `deleteContentBackward`, `deleteContentForward`, `deleteByCut`, paste with `dataTransfer`); a composition sequence (`compositionstart`, `beforeinput insertCompositionText`, `input`) leaves the text unchanged; a selection made inside a segment collapses on `selectionchange`; unmounting the focused segment focuses the previous one (next when it was first); `focusLast` on a literal focuses the segment before it, on the right edge the last, with all placeholders the first.
  - `DateInput.test.tsx` (kernel parts, unstyled, driven with `userEvent.keyboard`): port the api cases of UI SDK `test/date-input.test.ts`; then: typing `01012026` into an empty `en-US` date emits once (`2026-01-01`, `input-change`); retyping the year in a full date emits once (OB-DI11 fix); emptying the day of a full value emits `null` (OB-DI10 fix); `30 Feb` then Tab out emits the constrained `…-02-28` (OB-DI1 fix); a value outside `max` sets `aria-invalid` on the root (OB-DI3 fix); `name` renders a hidden input with the ISO value and form reset restores `defaultValue` with reason `reset` (OB-DI2 fix); `clear()` emits `null` with `clear-press` and focuses the first segment (OB-DI8); paste of `2026-03-15` and of `Mar 15, 2026` (`en-US`) emits with `paste`; read-only segments are `role=spinbutton aria-readonly` with no tabindex (OB-DI15); disabled segments have no tabindex and `aria-disabled` on the root; every editable segment is a Tab stop in order; ←/→ walk and stop at the ends; `aria-valuetext` `Empty`, `01 – January`, `10 PM`; `aria-describedby` on the first segment only, on all when invalid; `layout` and `segmentText` options replace the order and the shown text; `today` option drives an empty-segment ArrowUp; announce is called assertively only while focused; `details.cancel()` in uncontrolled mode leaves the fields and value unchanged (Review Focus 7); a controlled parent that ignores `onValueChange` snaps back; StrictMode mount leaves one set of listeners (a keystroke emits once); `checkPattern(segment, 'spinbutton')` = 0 problems; a parent capture handler that calls `preventDefault` on ArrowUp leaves the value unchanged; mounting a date input logs no `console.error` (spy; the contentEditable warning is suppressed); before connect (render to string) placeholders and the hour cycle are `en-US`, after connect under a stubbed `ru-RU` `navigator.languages` they follow it; `clear()` on a half-typed field (value already `null`) empties the fields and emits nothing; an empty-segment ArrowUp after the fake clock crosses midnight starts from the new day.
- [ ] **Step 2. Run them and see them fail. Implement. Run them and see them pass.**
- [ ] **Step 3. Notices:** "`src/primitives/dateInput/dateInputPrimitive.ts` (the api and slots) and the api cases of `DateInput.test.tsx`, from `packages/core/src/components/date-input/{date-input-api,date-input-parts,date-input,time-input}.ts` and `packages/core/test/date-input.test.ts`". `segmentBinding.ts` carries no header.
- [ ] **Step 4. Primitive story** `lab/primitives/DateInput.stories.tsx`: date, date-time and time, an `en-US` and a `ru-RU` `lang` wrapper attribute on a story-level element (a story decorator constant, not a wrapper component), unstyled, named handlers.
- [ ] **Step 5. Run the K-gates. Commit:** `refactor(behaviors): add the dateInput and timeInput primitives with a contenteditable segment binding`.

### Task 6: Lab DateInput and the shared segment renderer (`date-input-api`)

**Context:** read the plan's Global Constraints and Review Focus 3, 7 and 8, spec §2 "DateInput / TimeInput", §3.2 "Shared lab pieces", DateInput (API and placement), §4 `date-input-api`, R166, R168, R169, recon `date-input.md` (all; §1.3 DOM, §1.5 stories, §1.6–§1.7 tests, §6 probe). DS `components/DateInput/{DateInput.tsx,internal/DateInputInternal.tsx,DateInput.stories.tsx,DateInput.test.tsx,DateInput.e2e.ts}`, `components/TemporalCore/{TemporalSegment,TemporalSegmentGroup,TemporalClear,TemporalPlaceholder,props,utils}.tsx|ts`, `components/InputGroup/*`, `components/DateFormatProvider/*`, `components/InlineEdit/InlineEditControl.tsx:194-199`. Lab: `lab/Input/Input.tsx` (the `useFieldControl` join and InputGroup use), `lab/Field/*`, `lab/NumberInput/*` (story and test layout), `lab/InputOTP/ANALYTICS_GAPS.md` (format). Consumes Task 5 (`dateInput`, the React parts, `useDateInputState`, `DateInputReason`, the root-export names) and Tasks 1–2 (`monthNames`, `fieldPlaceholder`, `hourCycleOf`, `isISODate`, `timeParts`).

**Files:**
- Create in `packages/design-system/src/lab/DateInput/`: `DateInput.tsx`, `index.ts`, `API.md`, `ANALYTICS_GAPS.md`, `DateInput.test.tsx`, `DateInput.stories.tsx`, and `internal/{DateInputBody.tsx,DateSegments.tsx,dsLayout.ts,dsLayout.test.ts,classes.ts}`.
- Modify `lab/MIGRATION.md`.

**Interfaces:**
- Consumes the Task 5 kernel API. Produces exactly spec §3.2:
```ts
export type DateInputGranularity = 'day' | 'hour' | 'minute' | 'second';
export type DateInputValueChangeReason = 'input-change' | 'step-key' | 'paste' | 'clear-press' | 'item-press' | 'reset';
export type DateInputValueChangeDetails = ChangeDetails<DateInputValueChangeReason>;
export interface DateInputProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'>, TestableProps {
  value?: string | null; defaultValue?: string | null;
  onValueChange?: (value: string | null, details: DateInputValueChangeDetails) => void;
  granularity?: DateInputGranularity;      // 'day'
  min?: string; max?: string;
  name?: string; form?: string; required?: boolean; readOnly?: boolean; disabled?: boolean;
  invalid?: boolean; autoFocus?: boolean; showIcon?: boolean; placeholder?: string;
  size?: 'default' | 'medium' | 'small' | 'inline-edit';
  showTimeDropdown?: boolean; timeStep?: number;   // wired in Task 8; accepted and ignored here
  ref?: Ref<HTMLDivElement>;                        // the segment group
}
```
- Exports: `DateInput`, `DateInputProps`, `DateInputGranularity`, `DateInputValueChangeReason`, `DateInputValueChangeDetails`.
- Locale: the lab passes no `locale` to the kernel root (the kernel's `userLocale` state drives placeholders, literals, `labelOf` aria-labels, `dayPeriodsOf` typing and `aria-valuetext`; `en-US` before connect). It passes `layout={(types, format) => dsLayout(order, types, format)}`, `segmentText={dsSegmentText}` and `hourCycle={resolveHourCycle(provider.hourCycle, state.userLocale)}` (read through `useDateInputState`, never `userLocale()` in render). Expected ru-RU results (aria-labels `день` / `месяц` / `год`, no dayPeriod in h23, `a`/`p` typing in an en-US h12 field) are taken from the Task 0 baseline rows and written into the tests.
- `internal/dsLayout.ts` (lab-internal, used by Tasks 6, 7, 8, 14, 16): `dsLayout(order: DateOrder, types: EditableType[], format: DateInputFormat): (LayoutItem & { origin: 'ds' | 'locale' })[]` = `day ' ' month ', ' year` (`day-first`) or `month ' ' day ', ' year` (`month-first`), with those literals `origin: 'ds'`; then `' '` (`ds`) and the locale time items of `layoutOf` from the first item whose type is `hour` **or `dayPeriod`** (`origin: 'locale'`; OB-DI17 fix: DS slices from `hour`, `TemporalSegmentGroup.tsx:79`, and drops a leading AM/PM in ko-KR / ja-JP / zh-TW h12), bidi marks (U+2066–U+2069, U+200E/F) dropped; time-only kinds use `layoutOf` with bidi marks dropped, all `locale` (OB-R10 for both). `dsSegmentText(segment)`: month → `monthNames('en-US', 'short')[value − 1]`, day → unpadded, dayPeriod → upper-case; placeholders come from the kernel segment (`fieldPlaceholder(field, userLocale)` lower-cased, `––` for time; OB-D7 / OB-DI16 copied). `resolveHourCycle(provider: 12 | 24 | undefined, locale: string | null): HourCycle` (provider, else `hourCycleOf(locale ?? 'en-US')`).
- `internal/DateSegments.tsx`: renders the kernel `DateInputSegment` / `DateInputLiteral` parts with the DS `TemporalSegment` / `TemporalSegmentGroup` class strings copied verbatim, plus `caret-transparent` and `outline-none`:
  - editable: `px-1 focus:bg-bg-fill-brand focus:text-text-primary-alt hover:bg-states-primary-default-alt cursor-text`, placeholder `text-text-secondary`, disabled `cursor-not-allowed`;
  - read-only: `role=spinbutton aria-readonly` (OB-DI15) but the DS **literal-variant** class string (`TemporalSegment.tsx:72-92`: `text-text-primary select-none hover:bg-transparent focus:bg-transparent rounded-2` + `cursor-not-allowed`, placeholder colour kept, no `px-1`, no hover tint);
  - literals by `origin`: `ds` → the `Literal` class (`TemporalSegmentGroup.tsx:19-37`, `cursor-not-allowed opacity-50` when disabled); `locale` (`:`, the space before AM, every TimeInput literal) → the `TemporalSegment` literal variant (`… rounded-2`, `cursor-not-allowed` when disabled, **no opacity**).
- `internal/DateInputBody.tsx` (DS `DateInputInternal` twin, shared by DateInput and TimeInput): wrapper `div[data-slot=date-input|time-input]` (consumer `className`, `style`, `data-testid`, `data-*`, event handlers; `min-w-256 flex-1` / `min-w-156`) › DS `InputGroup` (`--input-group`, `data-size`) › icon addon (`--input-group--addon`, `showIcon`) › an **un-slotted** `div.relative.flex-1.h-full` (`pl-12` without icon) › DS `TemporalPlaceholder` overlay (only when `!hasValue` and not focused; defaults "Select a date" / "Select date and time" / "Select time") › kernel root as `div[data-slot=input][role=group]` (`aria-invalid`, `aria-disabled`, `data-readonly`, consumer `id` / `aria-label` / `aria-labelledby` / `aria-describedby`, `ref`; `opacity-0` while the overlay shows; `cursor-not-allowed` when read-only) › segments › hidden input › DS `TemporalClear` addon (only when `hasValue` and not read-only; `--clear`; disabled when disabled). `hasValue` = some editable segment is not a placeholder (DS `DateInputInternal.tsx:76`), **not** `value !== null`: with null-on-partial (R169), a half-typed field after blur keeps its segments visible and its Clear. Clear calls kernel `clear()` (empties the fields even from a partial). Joins a lab `Field` through `useFieldControl` (own `invalid` wins).
- Test ids: as DS plus `--segment-<type>` (`day|month|year|hour|minute|second|day-period`), `--clear`; Task 8 adds `--time-dropdown`, `--time-option`.
- Value boundary: an invalid `value` / `defaultValue` / `min` / `max` → `null` / unset with one dev warning; a non-positive or non-integer `timeStep` → 30 with one dev warning (the kernel `timeOptions` throws).

- [ ] **Step 1. Write the failing tests.**
  - `dsLayout.test.ts`: day-first and month-first layouts for every granularity × hour cycle, with `origin` per item; time-only `en-US` (`hh:mm AM` with its literal) and `en-GB`; `ko-KR` h12 date-time keeps the `dayPeriod` item before the hour (OB-DI17); bidi marks gone; `dsSegmentText` month `Feb` under `ru-RU`, unpadded day, upper-case `PM`; placeholders `дд`/`мм`/`гггг` under `ru-RU`, `dd`/`mm`/`yyyy` under `en-US`, and `dd`/`mm`/`yyyy` under `ja-JP` (caseless script; react-stately writes `年`/`月`/`日`, named in `API.md`) (stub `navigator.languages`).
  - `DateInput.test.tsx`: port the 10 DS unit tests (analytics id and props on the wrapper; none on inner spans or Clear; Clear and wrapper clicks resolve to the wrapper id via `captureAnalyticsClicks`; the attribute survives a rerender; InputGroup heights `h-36/h-32/h-24/h-28` via `--input-group`). Port the DS e2e scenarios by test id: focus on the first segment highlights (`focus:bg-bg-fill-brand` class present and the segment focused); typing `15` into day shows `15`; dayPeriod text `/^(AM|PM)$/` on Filled 12 h; Read Only has no button; Read Only day segment has no tabindex, is not focusable and is `aria-readonly` (the `aria-hidden` assertion becomes `aria-readonly`, OB-DI15, named in a comment); Tab from the page focuses the first segment; ArrowRight day → month.
  - The recon `date-input.md` §6 tables as jsdom tests: P3 typing table, P4 emission counts (one emit; then a retyped year one emit), P5 arrows (empty day ↑ → today's day with a fake clock; empty hour ↑ → `12 AM` h12 / `00` h24; minute `07` PageUp → `15`, PageDown → `00`; month PageUp +2; h12 Home `12`, End `11`; day End in Feb shows `31` until blur), P6 Backspace / Delete per the Task 4 rows (day `05` → empty in one press, `15` → `1` → empty, month `01` → empty, year `2026` → `202`), P7 `30 Feb` + Tab → `28 Feb` and one emit (OB-DI1), P8 controlled snap-back, P9 Clear emits `null` and focuses the first segment (OB-DI8), P10 a click on a literal focuses per `focusLast`, P11 Tab order segments → Clear, P13 providers (`1 Jan, 2026 10:00 PM` vs `Jan 1, 2026 …`), P14 disabled / read-only attributes, P17 `autoFocus`.
  - Plus: type the day only, blur → overlay hidden, segments visible, Clear visible; Clear → fields empty, no emit (value was already `null`); read-only segment classes equal the DS literal-variant string (no `px-1`, `cursor-not-allowed`); disabled date-time: DS literals (`' '`, `', '`) carry `opacity-50`, the `:` literal does not; consumer `id` / `aria-label` land on the group, not the wrapper (OB-DI9); a lab `Field` label names the group; out of range → group `aria-invalid` (OB-DI3); `name` submits the ISO value in a `<form>` (OB-DI2); `details.cancel()` uncontrolled (Review Focus 7); the un-slotted wrapper div exists (`[data-slot=input-group] > div:not([data-slot])` matches exactly one element, asserted through `container.querySelector` on a structure check, not as a locator); `timeStep={0}` warns once and renders; type tests (`value: string | null`, `onValueChange` params, the reason union, removed `onChange` / `error` / `isRequired` / `minValue` / `maxValue` / `placeholderValue` with `// @ts-expect-error`, `Equals` against DS for `showIcon`, `size`, `placeholder`, `disabled`, `readOnly`, `autoFocus`, `timeStep`); exports test.
  - Look: `lookParity` on States, Sizes, Filled and ReadOnly against the DS stories with `aliases` none (slots are DS's), `ignoreSlots` naming the lab segment and literal slots (DS segments have no `data-slot`), `labOnlyAttrs` per slot (`input`: `aria-required`, test ids), `ignoreAttrs` per slot (react-aria ids, `data-react-aria-pressable`, `style`). A separate segment-class test renders DS and lab for each of placeholder, filled, read-only and disabled, takes `getAllByRole('spinbutton')` on both (DS read-only: the `[data-segment]` spans, read for the comparison only), and compares the sorted class tokens per segment (lab-only `caret-transparent` and `outline-none` subtracted).
- [ ] **Step 2. Run them and see them fail. Implement. Run them and see them pass.**
- [ ] **Step 3. Stories** (Basic, WithIcon, States, Sizes, Filled, Granularity, WithFieldComponents (lab `Field`, `FieldAction` "Set now" with a named handler using `todayDate()`), DateOrderComparison, HourCycleByContext, ReadOnly with test ids `date-input-read-only` / `date-input-read-only-datetime`). ISO literals; the DS `dropdownRoom` decorator as a named Tailwind decorator constant.
- [ ] **Step 4. `API.md`** (final API, the placement rule, named items: OB-DI1, OB-DI2, OB-DI3, OB-DI8, OB-DI9, OB-DI10, OB-DI11, OB-DI14, OB-DI15, OB-DI17 fixed; OB-DI16 / OB-D7, OB-D6 copied; the caseless-script placeholders (UI SDK English letters vs react-stately's ja/zh/ko/ar/he/fa/th words) named as an oracle item; paste added; OB-R10 dropped literal) and **`ANALYTICS_GAPS.md`** (segments, Clear and options are wrapper-level; derive from `onValueChange` details). **`MIGRATION.md`:** insert `## date-input-api (DateInput)` with rows 1–9 of spec §4, and a note that row 3 joins the `error-to-invalid` ledger rule; in "At the swap": `TemporalCore/*` and `DateInput` sources, the DS e2e read-only `aria-hidden` assertions become `aria-readonly`, the `DateFormatProvider` doc fix (OB-DI12).
- [ ] **Step 5. Run the L-gates.**
- [ ] **Step 6. Probe** recon `date-input.md` §6 P1–P17 for DateInput (P12 waits for Task 8) and `date-core.md` §8 row 9 with `$SP/step11/probes/dateinput.mjs`, DS `inputs-date-dateinput--*` against the lab stories, `en-US` and `ru-RU` contexts; add a contenteditable row (Chromium IME via `page.keyboard.insertText` and a CDP `Input.imeSetComposition` sequence; Safari / Android recorded as manual). Record results.
- [ ] **Step 7. Commit:** `refactor(design-system): add the lab DateInput on the dateInput primitive`.

### Task 7: Lab TimeInput on the shared body (`time-input-api`)

**Context:** read the plan's Global Constraints and Review Focus 3, 7 and 8, spec §3.2 TimeInput, §4 `time-input-api`, recon `date-input.md` (TimeInput rows). DS `components/TimeInput/{TimeInput.tsx,TimeInput.stories.tsx,TimeInput.test.tsx,TimeInput.e2e.ts}`. Consumes Task 5 (`timeInput`, `useTimeInputState`) and Task 6 (`internal/DateInputBody.tsx`, `DateSegments.tsx`, `dsLayout`, `resolveHourCycle`, the test layout).

**Files:**
- Create in `packages/design-system/src/lab/TimeInput/`: `TimeInput.tsx`, `index.ts`, `API.md`, `ANALYTICS_GAPS.md`, `TimeInput.test.tsx`, `TimeInput.stories.tsx`.
- Modify `lab/MIGRATION.md`.

**Interfaces:**
```ts
export type TimeInputValueChangeReason = DateInputValueChangeReason;
export type TimeInputValueChangeDetails = ChangeDetails<TimeInputValueChangeReason>;
export interface TimeInputProps extends Omit<DateInputProps, 'granularity' | 'onValueChange'> {
  granularity?: 'hour' | 'minute' | 'second';      // 'minute'
  onValueChange?: (value: string | null, details: TimeInputValueChangeDetails) => void;
}
```
- Exports: `TimeInput`, `TimeInputProps`, `TimeInputValueChangeReason`, `TimeInputValueChangeDetails`.
- `TimeInput` is `DateInputBody` with the kernel `timeInput` root, `data-slot=time-input`, `min-w-156`, placeholder default "Select time"; every literal is a `locale` literal (no `opacity-50` when disabled).

- [ ] **Step 1. Write the failing tests** (`TimeInput.test.tsx`): port the 10 DS unit tests as in Task 6; the DS e2e scenarios by test id (focus highlight, ArrowRight hour → minute, type `09` → hour `09`, Read Only has no button and its hour is `aria-readonly` with no tabindex, OB-DI15 named); the TimeInput rows of `date-input.md` §6 (P3, P5 hour/minute steps, P6 hour `01` → empty and minute `05` → empty in one press, P9, P11, P13 12 / 24 h, P14, P17); disabled TimeInput: no literal carries `opacity-50` (all are react-aria literals in DS); type tests (`granularity` union, removed `onChange` / `error` / `isRequired` / `placeholderValue`, `Equals` against DS for the kept keys); exports test; `lookParity` on States, Sizes, Filled and ReadOnly plus the segment-class test, as in Task 6.
- [ ] **Step 2. Run them and see them fail. Implement. Run them and see them pass.**
- [ ] **Step 3. Stories** (Basic, States, Icon, Sizes, Filled, Granularity, TimeDropdownSteps (renders without the dropdown until Task 8; note it in the story description), ReadOnly with `time-input-read-only`, `-12h`, `-24h`). ISO literals, named handlers.
- [ ] **Step 4. `API.md`** (named items as Task 6, TimeInput-relevant ones) and **`ANALYTICS_GAPS.md`**. **`MIGRATION.md`:** insert `## time-input-api (TimeInput)` with rows 1–9 of spec §4 and the `error-to-invalid` note; in "At the swap": `TimeInput` sources, its read-only e2e assertion, InlineEdit `Time` (`inline-edit-date-api`).
- [ ] **Step 5. Run the L-gates.**
- [ ] **Step 6. Probe** the TimeInput rows of `date-input.md` §6 with `$SP/step11/probes/dateinput.mjs` (DS `inputs-date-timeinput--*` against the lab stories, `en-US` and `ru-RU`). Record results.
- [ ] **Step 7. Commit:** `refactor(design-system): add the lab TimeInput on the timeInput primitive`.

### Task 8: Lab TimeDropdown for DateInput and TimeInput (R170)

**Context:** read the plan's Global Constraints, spec §2 TimeDropdown bullet, R170, recon `date-input.md` §2.6 and §2.8 D4–D7, D13, `date-range-input.md` §2.7, Task 0 OB-R8 results in the measurements doc. DS `components/TemporalCore/{TimeDropdown.tsx,useTimeDropdownKeyCapture.ts}`, `DateInput/internal/DateInputInternal.tsx:89-139`, `components/DropdownMenu/classes.ts` (`dropdownMenuClassNames`). Lab `lab/ScrollArea/*` (`ScrollAreaRoot` with `tabStop={false}`), `lab/DateInput/internal/*` (Task 6). Consumes Task 2 (`timeOptions`, `hourCycleOf`, `timeParts`, `isoTime`, `withTime`, `todayDate`), Task 5 api (`setValue(v, 'item-press')`, `focus`) and Task 6 `resolveHourCycle`.

**Files:**
- Create `packages/design-system/src/lab/DateInput/internal/TimeDropdown.tsx`, `internal/useTimeDropdown.ts`, `internal/TimeDropdown.test.tsx`.
- Modify `lab/DateInput/internal/DateInputBody.tsx`, `lab/DateInput/DateInput.test.tsx`, `lab/TimeInput/TimeInput.test.tsx`, both `API.md`, both stories (TimeDropdownSteps, a DateInput dropdown fixture), `lab/MIGRATION.md` (if a row changes).

**Interfaces:**
```ts
// internal/useTimeDropdown.ts (lab-internal; Task 16 reuses it per field)
export function useTimeDropdown(options: {
  enabled: boolean;                 // showTimeDropdown && the input has time segments
  value: string | null;             // ISOTime or ISODateTime
  step: number;                     // timeStep, default 30
  hourCycle: HourCycle;             // the input's resolved cycle (OB-DI4 fix)
  onPick(value: string): void;      // date-time keeps the date and zeroes seconds (OB-DI13 copied); empty → today at that time
}): {
  open: boolean;
  highlighted: number | null;
  listId: string;
  groupProps: { onFocus; onBlur; onKeyDownCapture };            // open on focus of any segment, close on blur leaving it
  segmentAria(type: EditableType): { 'aria-expanded'?: boolean; 'aria-controls'?: string; 'aria-activedescendant'?: string };
  options: { value: ISOTime; label: string; id: string; selected: boolean }[];
};
// internal/TimeDropdown.tsx
export function TimeDropdown(props: { state: ReturnType<typeof useTimeDropdown> } & TestableProps): ReactElement | null;
```
- Look: inline `absolute left-1/2 -translate-x-1/2 top-full mt-4 z-50 h-240 min-w-full p-0` + `dropdownMenuClassNames`, lab `ScrollAreaRoot` (`tabStop={false}`), list `p-8 gap-1`, option classes and the `Check` icon copied from DS, highlight `bg-states-primary-hover`, selected `bg-states-primary-active`; `div[role=listbox][aria-label="Time selection"]`, options `div[role=option][aria-selected][id]` with no tabindex (OB-DI7), `mousedown` prevented on list and options.
- Keys (capture on the group, R170 / OB-DI5 copied): open → ↑/↓ move the highlight (wrap; from none ↓ → 0), Enter picks and closes, Escape closes, ←/→ swallowed; closed → Enter opens, ↑/↓ and digits on time segments swallowed. Every swallowed or handled key calls `preventDefault()` in the capture handler; the kernel segment keydown bails on `defaultPrevented` (Task 5), so the hour never steps behind the dropdown. Initial highlight = closest option to the value; `scrollIntoView({ block: 'nearest' })` on open and highlight change; a mouse move clears keyboard mode.
- ARIA fix (OB-DI6): the focused segment gets `aria-activedescendant` (the highlighted option id), `aria-expanded`, `aria-controls` (the list id) while the dropdown exists.
- Mouse pick keeps focus on the segment (OB-R8) only if Task 0 confirmed the drop; otherwise DS behavior already keeps it and no item is named.

- [ ] **Step 1. Write the failing tests.** `TimeDropdown.test.tsx`: option count / first / last labels (48 at 30, 96 at 15; `00:00`/`23:30`, `12:00 AM`/`11:30 PM`), closest highlight for `10:44` at 30 → `10:30`, labels follow the input hour cycle with no provider (`en-US` → 12 h, OB-DI4 fix), key table above, Enter pick on a date-time `2026-01-01T22:15:30` (`second` granularity) → `2026-01-01T…:00` seconds zeroed and reason `item-press`, empty value → today at that time (fake clock), Escape then digits swallowed (copied), ↑ while open moves the highlight and leaves the hour segment unchanged, mouse pick keeps focus, the segment ARIA attributes, options are not Tab stops, the list unmounts on blur. Port the DS TimeInput e2e "click hour in Time Dropdown Steps → listbox Time selection visible" by test id. `lookParity` on the open TimeDropdownSteps fixture against DS (`labOnlyAttrs` `aria-activedescendant`, `aria-expanded`, `aria-controls`; `ignoreAttrs` `type`, `tabindex` on options; `aliases` none).
- [ ] **Step 2. Run them and see them fail. Implement. Run them and see them pass.**
- [ ] **Step 3. Stories:** TimeInput TimeDropdownSteps (15 / 30 / 60 × 12 h / 24 h) and a DateInput `granularity='minute' showTimeDropdown` fixture in DateInput Basic args.
- [ ] **Step 4. `API.md`** of both: OB-DI4, OB-DI6, OB-DI7 fixed; OB-DI5, OB-DI13 copied; OB-R8 per Task 0.
- [ ] **Step 5. Run the L-gates.**
- [ ] **Step 6. Probe** recon `date-input.md` P12 and `date-core.md` §8 row 10 with `$SP/step11/probes/timedropdown.mjs`. Record results.
- [ ] **Step 7. Commit:** `refactor(design-system): add the lab TimeDropdown to DateInput and TimeInput`.

### Task 9: Kernel roving focus to an unmounted key (R173)

**Context:** read the plan's Global Constraints and Review Focus 5, spec §3.1 `behaviors/rovingFocus.ts`, R173, recon `kernel-fit.md` §2 G1 and §7 (StrictMode). Kernel `packages/behaviors/src/behaviors/rovingFocus.ts` (all; the custom `move` branch at `:412-432`, `focusWhenMounted` at `:341-364`, `register` at `:370-380`), `rovingFocus.test.tsx`. UI SDK `foundation/focus/roving-focus.ts:71-80, 208-253` (`moveTo` with a late target, the "untouched" rule).

**Files:**
- Modify `packages/behaviors/src/behaviors/rovingFocus.ts`, `rovingFocus.test.tsx`, `THIRD_PARTY_NOTICES.md`.

**Interfaces:**
- Unchanged signature: `createRovingFocus(ctx, { move?: (event, { from, items, rtl }) => Key | undefined, … })`.
- New semantics, gated on "target not mounted **and** not data mode": the stop moves to `to` (the store key updates, `event.preventDefault()`), `pending = to`, and the move returns `to`; `register(key, el)` focuses `el` when `key === pending` and `document.activeElement` is still the old item, `null` or `<body>` (UI SDK "untouched"), then clears `pending`. A StrictMode unregister / register pair of the same key keeps `pending`. A new move or a focus elsewhere replaces / drops `pending`. While `pending` is set: the unmount `recoverFocus` microtask (scheduled when the focused item unregisters) does nothing, and `recompute()` (run on every register / unregister in non-data mode, resetting the stop to `remembered`, then `preferred`, then the first item) keeps the stop on `pending` and does not clear `remembered`. Data mode and mounted targets take the existing paths unchanged.

- [ ] **Step 1. Write the failing tests:** the calendar transition: 31 mounted items with the last focused, and a `move` returning a key that mounts in the **same React commit** that unmounts all the old items; after the microtasks the target received exactly one `focus` event, `document.activeElement` is the target, and the stop is the target (not a recomputed first item); a `move` that returns an unmounted key sets the stop and focuses the element when it registers; the focus does not happen when focus moved elsewhere before the register; StrictMode double register focuses once; a second move before mount replaces the pending key; data mode with an unmounted key is unchanged (existing `focusWhenMounted` path); a mounted target is unchanged.
- [ ] **Step 2. Run them and see them fail. Implement. Run them and see them pass.** The Listbox, Tree, Menu, Select, Tabs, Toolbar, ToggleGroup and RadioGroup kernel and lab suites stay green unchanged.
- [ ] **Step 3. Notices:** "the pending-focus rule in `src/behaviors/rovingFocus.ts`, from `packages/core/src/foundation/focus/roving-focus.ts`" (header line added to `rovingFocus.ts` if absent).
- [ ] **Step 4. Run the K-gates and the L-gates. Commit:** `refactor(behaviors): let roving focus move to a key that mounts later`.

### Task 10: Kernel calendar model with Zag overrides (R172, R174)

**Context:** read the plan's Global Constraints and Review Focus 5, spec §3.1 `primitives/calendar/` (model bullet and "Values with a time"), R172, R174, recon `calendar.md` §2.3–§2.4 and §3, `kernel-fit.md` §4.2 (keyboard and paging table). UI SDK `components/calendar/calendar-model.ts` (all, 324 lines; the header comment notes `normalizeValue` → `normalizeCalendarValue` and the `ISODateTime` acceptance as modifications), test `packages/core/test/calendar.test.ts` (model cases). Zag `date-picker.machine.mjs:546-627,868-947`, `date-utils/pagination.mjs:9-29,129-176` (behavior sources, read only). Consumes Task 1 (`ISODate`, `addDays`, `addMonths`, `startOfMonth`, `endOfMonth`, `startOfWeek`, `endOfWeek`, `monthGrid`, `clampDate`, `daysBetween`, `weekday`) and Task 2 (`ISODateTime`, `dateOf`, `withTime`, `timeParts`).

**Files:**
- Create `packages/behaviors/src/primitives/calendar/calendarModel.ts`, `calendarModel.test.ts`.
- Modify `THIRD_PARTY_NOTICES.md`.

**Interfaces (produces; UI SDK export list, with these changes):**
```ts
export type ISOMonth = string;                                   // 'YYYY-MM'
export type CalendarMode = 'single' | 'multiple' | 'range';      // 'multiple' kept in the model, not surfaced
export type CalendarRangeValue = [start: ISODate | ISODateTime, end: ISODate | ISODateTime | null];  // a showTime value keeps its time
export type CalendarValue<M extends CalendarMode = CalendarMode> =
  M extends 'multiple' ? ISODate[] : M extends 'range' ? CalendarRangeValue | null : ISODate | null;  // changed: null end = anchor
export type DateMatcher = ISODate | { from: ISODate; to: ISODate } | { weekday: readonly number[] } | { before: ISODate } | { after: ISODate } | ((date: ISODate) => boolean);
export type DateMatchers = DateMatcher | readonly DateMatcher[];
export type RangeRules = { min?: ISODate | null; max?: ISODate | null; unavailable?: DateMatchers | null; allowUnavailable: boolean; minDays?: number; maxDays?: number };
export function matchesDate(date: ISODate, matchers: DateMatchers | null | undefined): boolean;
export function monthOf(date: ISODate): ISOMonth;
export function addMonthsTo(month: ISOMonth, months: number): ISOMonth;
export function isISOMonth(value: unknown): value is ISOMonth;
export function selectedDates(value: unknown): (ISODate | ISODateTime)[];   // modified: accepts ISODateTime, compares by dateOf
export function normalizeCalendarValue(mode: CalendarMode, value: unknown): CalendarValue | null;
  // UI SDK normalizeValue, renamed (the date-input model exports a normalizeValue too); keeps a range's null end:
  // ('range', ['2026-07-10', null]) → ['2026-07-10', null] (UI SDK required dates.length === 2)
export function isAllowedRange(start: ISODate, end: ISODate, rules: RangeRules): boolean;
export function rangeTo(anchor: ISODate, date: ISODate, rules: RangeRules): CalendarRangeValue | null;  // sorted; null = refused
export function pressRange(value: CalendarRangeValue | null, date: ISODate, rules: RangeRules): CalendarRangeValue;
  // changed: no value or a complete range → [date, null]; [a, null] → rangeTo(a, date) or, refused, [a, null] kept (OB-C5)
export function moveDate(event: { key: string; shiftKey?: boolean }, from: ISODate, options: {
  rtl: boolean; weekStartsOn: number; first: ISOMonth; months: number; min?: ISODate | null; max?: ISODate | null }): ISODate | undefined;
export function monthToShow(date: ISODate, first: ISOMonth, count: number): ISOMonth;   // Zag alignment (below)
export function gridWeeks(month: ISOMonth, options: { weekStartsOn: number; fixedWeeks: boolean; offset: number; months: number }): CalendarCell[][];
export type CalendarCell = { date: ISODate; outside: boolean; hidden: boolean };
export function visibleRange(first: ISOMonth, count: number): [ISODate, ISODate];
export function pageMonth(first: ISOMonth, months: number, direction: 1 | -1): ISOMonth;   // Prev/Next by page
```
- **Zag overrides (each a named test row, comment cites the Zag row):** Home → first day of the visible range, End → last day of the visible range (range: 1st of the left month / last of the right month; OB-C1 copied); PageUp/PageDown ±1 month, Shift ±1 year, day clamped; arrows ±1 day / ±7 days with RTL swap; every move clamped to min/max; `monthToShow`: a date inside the visible range keeps `first`, forward past the end → the target month becomes `first`, backward before the start → `first = target − (count − 1)`; Prev/Next step `count` months; `gridWeeks` with `fixedWeeks: false` gives variable rows and, with `months: 2`, `hidden` on the left grid's trailing and the right grid's leading outside days; outside days are `outside: true` (display-only, the lab renders no trigger).

- [ ] **Step 1. Write the failing tests** (`calendarModel.test.ts`): port the model cases of UI SDK `test/calendar.test.ts` (matchers, `rangeTo` sorting, `pressRange`, `gridWeeks`, `visibleRange`), updated for the `[start, null]` anchor value; then `normalizeCalendarValue('range', ['2026-07-10', null])` → `['2026-07-10', null]`, `normalizeCalendarValue('single', '2026-06-15T14:30')` → `'2026-06-15T14:30'`, `selectedDates` of a date-time compares by day; then the override rows: Home/End in single (Jul 2026 → `2026-07-01` / `2026-07-31`) and range (Jul–Aug → `2026-07-01` / `2026-08-31`); PageUp from `2026-03-31` → `2026-02-28`, Shift+PageUp → `2025-03-31`; ArrowRight from `2026-07-31` with `first: '2026-07', months: 1` → `2026-08-01` and `monthToShow` `2026-08`; range forward from the right grid (`first: '2026-07'`, date `2026-09-01`) → `first: '2026-09'`; backward from `2026-07-01` to `2026-06-30` → `first: '2026-05'`; clamp to min/max; Prev/Next ±1 (single) / ±2 (range); week rows Feb 2026 = 4, Mar 2026 = 5, Aug 2026 = 6 (`fixedWeeks: false`, Sunday); `allowUnavailable: false` refuses a span containing an unavailable day and keeps the anchor; `allowUnavailable: true` accepts it; `{ weekday: [0, 6] }` matches weekends.
- [ ] **Step 2. Run them and see them fail. Port and override. Run them and see them pass.**
- Root exports (added in Task 11 with the primitive): `ISOMonth`, `isISOMonth`, `monthOf`, `CalendarRangeValue`, `CalendarCell`, `DateMatchers`, `normalizeCalendarValue` is **not** exported from the root.
- [ ] **Step 3. Notices:** "`src/primitives/calendar/calendarModel.ts` and the ported cases of `calendarModel.test.ts`, from `packages/core/src/components/calendar/calendar-model.ts` and `packages/core/test/calendar.test.ts`".
- [ ] **Step 4. Run the K-gates. Commit:** `refactor(behaviors): port the calendar model with Zag paging and Home/End`.

### Task 11: Kernel `calendar` primitive and the reason additions (R172–R175, R177)

**Context:** read the plan's Global Constraints and Review Focus 2, 5 and 7, spec §3.1 `primitives/calendar/` (primitive bullet) and "Kernel reasons", R172–R175, R177, recon `calendar.md` §2.1–§2.6, `kernel-fit.md` §4.2 (slots, roving, picked hook) and §7. UI SDK `components/calendar/{calendar-api,calendar}.ts` (controller dropped; `gridState` cache `calendar-api.ts:331-363`; root bind `:531-539`; `picked` `:398-411`), `packages/react/src/calendar.tsx`, test `packages/core/test/calendar.test.ts` (api cases). Zag `date-picker.connect.mjs:397-596` (grid and day attributes, the day `aria-label` wording via its translations), `machine.mjs:458-471,1038-1049` (hover) (read only). Kernel: `behaviors/rovingFocus.ts` (Task 9), `primitives/popover/popoverPrimitive.ts` (`PopoverReason`), `lab/Popover/Popover.tsx` (public `PopoverChangeDetails`), `behaviors/announce.ts`, `text/locale.ts`. Consumes Task 10 (model), Task 9 (pending roving), Tasks 1–2 (`todayDate`, `formatDate`, `monthNames`, `weekdayNames`, `dateFormatter`, `withTime`, `dateOf`, `timeParts`).

**Files:**
- Create in `packages/behaviors/src/primitives/calendar/`: `calendarPrimitive.ts`, `Calendar.tsx`, `Calendar.test.tsx`.
- Create `packages/design-system/src/lab/primitives/Calendar.stories.tsx`.
- Modify `react/primitives.ts`, `src/index.ts`, `THIRD_PARTY_NOTICES.md`.
- Modify `primitives/popover/popoverPrimitive.ts` (`PopoverReason` += `'item-press' | 'action-press'`), its tests; `lab/Popover/Popover.tsx` and `lab/Popover/index.ts` (keyed names now, since the file is touched (conventions §4): `PopoverOpenChangeReason = Exclude<PopoverReason, 'item-press' | 'action-press' | 'imperative'>` (no public Popover API sends `imperative`), `PopoverOpenChangeDetails = ChangeDetails<PopoverOpenChangeReason>`, one typed cast at the kernel boundary; `PopoverChangeDetails` stays as a `/** @deprecated */` alias of `PopoverOpenChangeDetails` for this step, because other lab overlays still import it), `lab/Popover/Popover.test.tsx` (type tests: the public union equals the step 10 union minus `imperative`; the alias equals the new name), `lab/MIGRATION.md` ("Existing lab overlays without a section": the rename and the alias), `lab/API_CONVENTIONS.md` §4 (vocabulary gains `preset-press`; the Popover row leaves the §4 rename backlog).

**Interfaces (produces):**
```ts
export type CalendarValueReason = 'item-press' | 'preset-press' | 'shortcut' | 'input-change' | 'step-key' | 'paste' | 'clear-press' | 'imperative';
export type CalendarMonthReason = 'previous-press' | 'next-press' | 'keyboard' | 'action-press' | 'preset-press' | 'input-change' | 'imperative';
// no 'item-press' month reason: a day press never changes the month (outside days have no trigger)
export interface CalendarOptions {
  mode?: 'single' | 'range';                       // 'multiple' not surfaced
  value?: CalendarValue | null; defaultValue?: CalendarValue | null;
  onValueChange?: (value: CalendarValue | null, details: ChangeDetails<CalendarValueReason>) => void;
  month?: ISOMonth; defaultMonth?: ISOMonth;
  onMonthChange?: (month: ISOMonth, details: ChangeDetails<CalendarMonthReason>) => void;
  min?: ISODate; max?: ISODate; unavailable?: DateMatchers; allowUnavailable?: boolean;   // true
  months?: number;                                  // 1; the lab passes 2 in range
  pageBy?: 'page';                                  // Zag parity, the only value surfaced
  weekStartsOn?: number;                            // 0
  locale?: string;                                  // labels; the lab passes 'en-US'
  timeZone?: string; today?: ISODate;               // today default todayDate(timeZone) on connect
  fixedWeeks?: boolean;                             // false (Zag variable rows)
  showOutsideDays?: boolean; readOnly?: boolean; disabled?: boolean;
  picked?: (value: CalendarValue) => void;          // a single pick or a range end completed
}
export type CalendarState = { value: CalendarValue | null; month: ISOMonth | null; focused: ISODate | null;
  hover: ISODate | null; today: ISODate | null; pageLocale: string | null; /* + resolved settings */ };
// month stays null unless controlled or set; selectors resolve visibleMonth(state) = state.month ?? monthOf(valueStart) ?? (today && monthOf(today))
export const calendar;   // name 'calendar'; controlled: ['value', 'month']
// slots: root, heading (state { monthLabel, yearLabel } for offset 0), previous, next, grid ({ offset }),
//   weekday ({ index }), week, day ({ value, offset }), day-trigger ({ value, offset })
// api: { value, month (resolved), focused, today, setValue(v, reason?), setMonth(m, reason?), focusDate(d, reason?), goToToday(),
//        clear(), onOpen(), gridState(offset): { month: ISOMonth; weeks: CalendarCell[][]; label: string } }
```
- **Month.** `month` is never written on connect: it stays `null` in the store, and the visible month is resolved in selectors as `state.month ?? monthOf(valueStart) ?? (today && monthOf(today))` (SSR-stable: an empty grid until connect when neither is given; the lab stories always pass a month or value for screenshots). Navigation starts from the resolved month. Connect fires no `onMonthChange`.
- **One write path (Zag `VALUE.SET` + `setFocusedValue`).** `setValue(v, reason)` (day press, preset, shortcut, header) clamps each end to min/max, sets `focused` = start and month = `monthToShow(start, visibleMonth, months)` (the view is kept when the start is visible; a month change emits with the same reason when it is in `CalendarMonthReason`, else `keyboard`). Values with a time keep it: a day press on a single `ISODateTime` value writes `withTime(date, timeParts(value))`.
- **`onOpen()`** (the lab calls it on every open: trigger, controlled or default): with a value, `focused` = start and month = `monthToShow(start, visibleMonth, months)` (emitted as `keyboard` only when it changes); with none, the previous `focused` stays (Zag `resetView, focusFirstSelectedDate, focusActiveCell`, `machine.mjs:317-338`). It also refreshes `today`.
- **Today.** `root` `bind`: `bindPageLocale`, write `today` on connect, on `visibilitychange` → visible, on `onOpen()` and on `focusin` in a grid (so a tab left open past midnight; OB-C6 / OB-D1 fix), never in render. Handlers acting on today (`goToToday`, `clear`, the lab preset press and shortcut) call `todayDate(timeZone)` directly instead of reading state.
- **`sync(options, stored)`**: a controlled range tuple whose contents equal the stored one returns the stored tuple (an inline `value={[a, b]}` is a new array each render), so the `createChange` `Object.is` no-op and the grid cache hold.
- `grid`: `table[role=grid]`, `aria-roledescription="calendar month"`, `aria-label` = month + year, `aria-multiselectable` (range), `aria-readonly`, `aria-disabled`, `tabindex=-1`, **keydown here** (Zag): arrows / Page / Home / End via `moveDate` through roving `move` (Task 9 pending focus for an unmounted day; `setMonth(monthToShow(…), 'keyboard')`), Enter **and Space** select (OB-C2 fix), Escape not consumed. While picking a range end, keyboard moves set `hover` to the focused date. In range mode an Enter / Space that sets a start (fresh, or a restart on a complete range) moves the roving stop **and DOM focus** to start + 1 day (clamped to max, month aligned through `monthToShow`) and sets `hover` to it, so the preview covers 2 days (Zag `focusNextDay`, `machine.mjs:493-521`); a pointer press does not.
- `weekday`: `th` text `weekdayNames(locale, 'short', weekStartsOn)[index]`; the head row container is `aria-hidden` (OB-C4 copied).
- `day`: `td[role=gridcell]`, `aria-selected` (selected or in range), `aria-disabled` (not selectable), `aria-current="date"` (local today), `data-value`; `focus: { none: … }` (its trigger takes focus).
- `day-trigger`: `div[role=button]`, `focus: 'roving'` (tabindex 0 only on the focused date; disabled days stay focusable), `aria-label` worded as Zag (`Choose …`, `Selected date. …`, `Starting range from …`, `In range. …`, `Not available. …` + the long date in `locale`), the full attribute set `data-disabled` (out of min/max or unavailable), `data-selectable`, `data-selected` (endpoints / the single value only), `data-value`, `data-view="day"`, `data-today`, `data-focus`, `data-unavailable`, `data-range-start`, `data-range-end`, `data-in-range` (selected range ∪ hover preview), `data-outside-range`, `data-weekend`, `data-in-hover-range`, `data-hover-range-start`, `data-hover-range-end`. Press → `setValue(single date | pressRange(...), 'item-press')`, `picked` on completion; `showTime`-style values: a pick on a value with a time keeps the time (`withTime(date, timeParts(value))`). `pointermove` (not touch) while picking an end sets `hover` and the roving stop, **never DOM focus** (OB-C7 fix), skipped when unchanged; grid `pointerleave` clears `hover`. With `allowUnavailable: false`, a refused end keeps `[anchor, null]` and the preview stops at the refused end (OB-C5 fix).
- `previous` / `next`: `button`, `aria-label` `Previous month` / `Next month`, native `disabled` + `data-disabled` past min/max (Zag `connect.mjs:705-738`; not `aria-disabled`: the DS `Button` disabled look and the Tab order follow native disabled); press `setMonth(pageMonth(...), 'previous-press' | 'next-press')`, the focused date moves by the same page.
- `goToToday()`: `setMonth(monthOf(todayDate()), 'action-press')`, stop on today, and DOM focus to the today trigger after it mounts (Task 9 pending path). Named OB-C17 fix: DS calls `setFocusedValue` without `focus`, so focus stays on the jump button, which unmounts because today's month is now visible, and drops to `<body>`.
- `clear()`: value `null` (`clear-press`), `focused` = today, month = `monthToShow(today, …)` (`action-press`), DOM focus to the today trigger. Named OB-C16 fix: Zag `VALUE.CLEAR` (`machine.mjs:243-250`) focuses the trigger one frame later while the popover stays open.
- Value announcements: assertive `announce` of the selected value text on each change (Zag `formatSelectedDate`: `start – end` with an en dash; a partial range announces the start).
- Per-grid derived state cached by `(month, offset, value content (`start|end`), hover, today, settings)` (UI SDK `gridState`), so 84 day parts re-read a cache and an equal value never misses.
- React: `CalendarRoot`, `CalendarHeading`, `CalendarPrevious`, `CalendarNext`, `CalendarGrid`, `CalendarWeekday`, `CalendarWeek`, `CalendarDay`, `CalendarDayTrigger`, `useCalendarState` (the api is the selector's second argument, as `useFileInputState`; no `use<Name>Api`).
- Root exports (`src/index.ts`, explicit names; add to `src/index.test.ts`): `calendar`, `CalendarOptions`, `CalendarState`, `CalendarValueReason`, `CalendarMonthReason`, `CalendarValue`, `CalendarRangeValue`, `CalendarCell`, `DateMatchers`, `ISOMonth`, `isISOMonth`, `monthOf`. Not `normalizeCalendarValue` or the other model functions.

- [ ] **Step 1. Write the failing tests** (`Calendar.test.tsx`, kernel parts, unstyled, fake `Date` at `2026-07-08T12:00` local):
  - port the api cases of UI SDK `test/calendar.test.ts` (value / month triads, controlled, min / max, unavailable, `picked`, roving), updated to the `[start, null]` range and Zag overrides;
  - initial focus stop: the selected date if visible, else today, else the first pickable; exactly one `tabindex=0` trigger across two grids;
  - connect fires no `onMonthChange` (no `month` / `defaultMonth` / value given);
  - write path: a `setValue` whose start is in the right grid keeps the view; a `setValue` past `max` is clamped; `focused` becomes the start;
  - open: select `2025-01-15`, page to March, `onOpen()` → January visible and the 15th is the stop; with no value the previous stop stays;
  - range Enter: Enter on `2026-07-10` with no value emits `['2026-07-10', null]`, focuses `2026-07-11` (DOM) and sets `hover` to it (`data-in-range` on both); Enter on a complete range restarts and does the same; a pointer press does not move focus;
  - previous at `min`: `disabled` and `data-disabled`, skipped by Tab;
  - `goToToday()` from March: July visible, the today trigger is `document.activeElement` (OB-C17); `clear()`: value `null`, today's month visible, the today trigger focused (OB-C16);
  - a controlled inline tuple re-render with equal contents re-renders no day part (render counter) and emits nothing;
  - single `showTime`-style value `2026-06-15T14:30`: a press on the 20th emits `2026-06-20T14:30`;
  - ArrowRight off `2026-07-31` shows August and focuses `2026-08-01` after the month mounts (Task 9 path); range forward alignment; Home / End / PageUp / PageDown / Shift; Space selects (OB-C2);
  - range: first press emits `['2026-07-10', null]`, a hover sets `data-in-range` on the span and moves the stop but `document.activeElement` stays where it was (OB-C7), the second press before the start sorts, a third press restarts; `aria-selected` on in-range cells; `picked` runs once per completed range;
  - `allowUnavailable: false` refuses uncontrolled (value stays `[a, null]`, OB-C5) and the preview stops; `true` accepts;
  - `onMonthChange` reasons: one row per member of the public union: `previous-press`, `next-press`, `keyboard`, `action-press` (go to today), `preset-press` and `input-change` (a `setValue` with those reasons whose start is outside the view);
  - `details.cancel()` uncontrolled on value and month: nothing moves (Review Focus 7);
  - today: `aria-current` / `data-today` follow the **local** day at `2026-07-08T00:30` with `TZ=Asia/Tokyo` (OB-C6), no `Date` read in render (spy on `Date.now` during a re-render without connect changes: zero calls); after the fake clock crosses midnight with **no** `visibilitychange`, `onOpen()`, a `focusin` in the grid and `goToToday()` each act on the new day;
  - `fixedWeeks: false` row counts; two grids hide the far-side outside days; weekday header `Sun…Sat`; heading state `{ monthLabel: 'July', yearLabel: '2026' }`;
  - announce called assertively with `July 10, 2026 – July 14, 2026`-style text (Zag wording recorded in the measurements doc wins);
  - `checkPattern(grid, 'grid')` = 0 problems (or each problem named as OB-C4 in a comment if the gridcell-with-button structure is flagged).
  - Popover: a kernel popover closed with `item-press` / `action-press` restores focus to the trigger; lab `Popover` type tests: `Equals<PopoverOpenChangeReason, …the step 10 union without 'imperative'…>`, `Equals<PopoverChangeDetails, PopoverOpenChangeDetails>`.
- [ ] **Step 2. Run them and see them fail. Implement. Run them and see them pass.**
- [ ] **Step 3. Notices:** "`src/primitives/calendar/calendarPrimitive.ts` (api and slots, controller dropped) and the api cases of `Calendar.test.tsx`, from `packages/core/src/components/calendar/{calendar-api,calendar}.ts` and `packages/core/test/calendar.test.ts`". Zag-derived attributes and labels carry no header.
- [ ] **Step 4. Primitive story** `lab/primitives/Calendar.stories.tsx`: single and range, unstyled, a fixed `defaultMonth`, named handlers.
- [ ] **Step 5. Run the K-gates and the L-gates. Commit:** `refactor(behaviors): add the calendar primitive and the preset and picker close reasons`.

### Task 12: Lab Calendar I: root (popover and inline), trigger, content, grids and keys (`calendar-api`)

**Context:** read the plan's Global Constraints and Review Focus 2, 5, 7 and 8, spec §2 Calendar (incl. "Writes" and the root / control correction at the top), §3.1 calendar rules, §3.2 Calendar (API, parts, inline mode, test ids), §4 `calendar-api`, R172, R174, R175, R177, R182, recon `calendar.md` (all; §1 parts, stories and tests, §2 behavior, §6 probe). DS `components/Calendar/{Calendar,CalendarTrigger,CalendarContent,CalendarBody,CalendarGrids,CalendarGrid,CalendarHeader}.tsx`, `Calendar.stories.tsx`, `Calendar.test.tsx`, `Calendar.e2e.ts`; Ark `date-picker-root.js:60-72` (the root `div`). Lab: `lab/Popover/*` (trigger, content, `usePortalContainer`, the `--layer-index` classes), `lab/Tooltip/*` (header button tooltips), `lab/FileUpload/*` (the `use<Name>State((state, api) => …)` pattern). Consumes Task 11 (`calendar`, its parts, `CalendarOptions`, reasons, `onOpen`, `PopoverReason` with `item-press` / `action-press`, the root exports) and Task 10 types (`ISOMonth`, `CalendarRangeValue`, `isISOMonth`, `monthOf`).

**Files:**
- Create in `packages/design-system/src/lab/Calendar/`: `Calendar.tsx` (root), `CalendarContext.ts` (lab-internal, not exported), `CalendarTrigger.tsx`, `CalendarContent.tsx`, `CalendarBody.tsx`, `CalendarGrids.tsx`, `internal/{CalendarGrid.tsx,CalendarHeader.tsx,classes.ts}`, `index.ts`, `Calendar.test.tsx`, `Calendar.stories.tsx` (Single and Range only; Task 13 adds the rest).

**Interfaces:**
- Produces exactly spec §3.2 Calendar (root props):
```ts
export type CalendarMode = 'single' | 'range';
export type CalendarRangeValue = [start: string, end: string | null];
export type CalendarValueChangeReason = 'item-press' | 'preset-press' | 'shortcut' | 'input-change' | 'step-key' | 'paste' | 'clear-press';
export type CalendarOpenChangeReason = 'trigger-press' | 'item-press' | 'action-press' | 'escape' | 'outside-press' | 'focus-outside' | 'parent-close';
export type CalendarMonthChangeReason = 'previous-press' | 'next-press' | 'keyboard' | 'action-press' | 'preset-press' | 'input-change';
export type CalendarValueChangeDetails = ChangeDetails<CalendarValueChangeReason>;   // likewise Open / Month
interface CalendarBaseProps extends TestableProps {
  children: ReactNode;
  month?: string; defaultMonth?: string; onMonthChange?: (month: string, details: CalendarMonthChangeDetails) => void;
  open?: boolean; defaultOpen?: boolean; onOpenChange?: (open: boolean, details: CalendarOpenChangeDetails) => void;
  min?: string; max?: string; isDateUnavailable?: (date: string) => boolean;
  closeOnSelect?: boolean;   // true
  readOnly?: boolean;
}
export interface CalendarSingleProps extends CalendarBaseProps { mode?: 'single'; showTime?: boolean; value?: string | null; defaultValue?: string | null;
  onValueChange?: (value: string | null, details: CalendarValueChangeDetails) => void; }
export interface CalendarRangeProps extends CalendarBaseProps { mode: 'range'; value?: CalendarRangeValue | null; defaultValue?: CalendarRangeValue | null;
  onValueChange?: (value: CalendarRangeValue | null, details: CalendarValueChangeDetails) => void; allowUnavailable?: boolean; }
export type CalendarProps = CalendarSingleProps | CalendarRangeProps;
```
- **Tree and context** (`CalendarContext.ts`):
```ts
interface CalendarContextValue {   // lab-internal; not the removed DS CalendarContextValue
  api: CalendarApi;                                  // from useCalendarState((state, api) => api)
  mode: CalendarMode; readOnly: boolean; showTime: boolean;
  today: string | null;                              // display only; handlers call todayDate()
  containerRef: RefObject<HTMLElement | null>;       // popover content when present, else the root div; Task 14 binds shortcuts here
  close(reason: CalendarOpenChangeReason): void;     // no-op inline
}
```
  `Calendar` renders kernel `PopoverRoot` (open triad, `onOpenChange` narrowed to `CalendarOpenChangeReason` with one typed cast) › an inner component that reads `usePopoverState((state, api) => api)` › `CalendarRoot` (kernel calendar, `picked` → `popoverApi.setOpen(false, 'item-press')` when `closeOnSelect`) rendered as `div[data-slot=calendar]` with `data-state` (`open` / `closed`), `data-readonly`, `data-empty` (Ark's root div: block wrapper in popover and inline mode) › the context provider › children. On every open (trigger, controlled or default) the inner component calls `calendarApi.onOpen()` and the tab-stop day focuses one frame later (`requestAnimationFrame`, cancelled on early close).
- Kernel options from the root: `mode`, `months = mode === 'range' ? 2 : 1`, `weekStartsOn: 0`, `locale: 'en-US'`, `fixedWeeks: false`, `allowUnavailable` (range only, default true), `unavailable: isDateUnavailable`, `readOnly`. Value boundary: single `string | null` (with `showTime` the value is `YYYY-MM-DDTHH:mm`; the kernel keeps the time on a pick, Task 11, so the lab adds no time-keeping of its own); range tuple; invalid ISO → `null` with a dev warning.
- `CalendarTrigger` (`asChild` default true; rest props to the child; the kernel popover trigger; no `aria-label` override) inside `div[data-slot=calendar-control]` (Ark `DatePicker.Control`, a block `div`), which is the popover **anchor** (the positioner measures it, as Zag `dom.getControlEl`). `CalendarContent` (lab Popover content: portal, positioner, DS z and `data-[state]` animation classes, `className`, `ref`, `children`), `CalendarBody`, `CalendarGrids` (single: one grid with arrows and jump-to-today; range: left grid no arrows / no jump, right grid both).
- Grid look (`internal/CalendarGrid.tsx`, `CalendarHeader.tsx`): DS class strings copied verbatim (table `w-280 border-collapse focus:outline-none`, the day-trigger classes keyed on `[data-selected]`, `[data-in-range]`, `[data-outside-range]`, `[data-disabled]`, `:focus-visible`, the `[[data-selected]_&]` inner-span rules, the today dot from `data-today`, the empty `td.w-40.h-40` for hidden cells, display-only outside / read-only cells without a trigger); header month (medium) and year (secondary) from the heading state; prev / next / jump-to-today DS `Button`s with lab `Tooltip` (prev / next take the kernel native `disabled`); jump-to-today shown only when today's month is not visible, icon by past / future, press → `api.goToToday()`; read-only hides arrows and jump.
- Test ids: the root re-provides the cascade only when it receives a `data-testid`; then `--trigger`, `--content`, `--grid`, `--previous`, `--next`, `--today`, `--day` (each day trigger) (Task 13 adds `--apply`, `--reset`; Task 14 `--presets`, `--preset-item`, `--start-input`, `--end-input`).
- Exports (this task): `Calendar`, `CalendarTrigger`, `CalendarContent`, `CalendarBody`, `CalendarGrids` and their Props, `CalendarMode` and the root types above. Not exported (removed, C11): `CalendarProvider`, `useCalendarContext`, `CalendarGrid`, `CalendarHeader`, `CalendarDayName`, `DAY_NAMES`, `MONTH_NAMES`, `DateValue`, `CalendarType` (→ `CalendarMode`), `CalendarContextValue`.

- [ ] **Step 1. Write the failing tests** (`Calendar.test.tsx`, fake `Date` at `2026-07-08T12:00`):
  - port DS `Calendar.test.tsx` by test id: attribute pass-through on Trigger (`:69-106`, the Trigger rows), the day-cell gap test rewritten to `--day` test ids (`:160-175`), showTime promotion: controlled `2026-06-15T14:30`, click the 20th → `2026-06-20T14:30` (`:177-232`);
  - port `Calendar.e2e.ts`: opens on trigger click (`--trigger` → `--content` visible); a11y: the read-only content holds "January" and "2025"; the "read-only segments not tabbable" test moves to Task 14 (it needs the header, OB-C12);
  - structure: the root renders one `div[data-slot=calendar]` with `data-state`; the trigger's parent is the `calendar-control` div (asserted through `parentElement` on the `--trigger` node, not as a locator), and the content is positioned against it;
  - recon `calendar.md` §6 as jsdom rows: P2 (focus on today after open, one frame later; one `tabindex=0`), P3 keys and month edges, P4 Enter / Space and `closeOnSelect` (Enter closes with `item-press`, focus to the trigger), P5 range (first click `[start, null]`, hover preview, auto-sort, restart; `aria-selected`; a keyboard Enter on the start focuses start + 1 day with a 2-day preview), P6 Next by 2 in range, far-side hidden days, jump-to-today visibility, jump-to-today focuses the today day (OB-C17), P7 weekends unavailable (`isDateUnavailable` with `weekday`): line-through class, focusable, Enter / click ignored, P8 `allowUnavailable={false}` refuses uncontrolled (OB-C5) and keeps the popover with `closeOnSelect={false}`, P11 Escape closes and focuses the trigger, P13 read-only: no day trigger is focusable, arrows hidden;
  - previous at `min`: native `disabled`, skipped by Tab;
  - reopen: select `2025-01-15`, page to March, close, reopen → January visible and the 15th focused (Zag `focusFirstSelectedDate`); with no value the last focused date persists across close / open;
  - the cascade rule: a root with no `data-testid` inside a `TestIdProvider` base `x` leaves a nested lab `DateInput` at `x--input`-style ambient ids (step 10 `scroll-area-api` #4 rule);
  - `details.cancel()` uncontrolled for value, month and open (Review Focus 7);
  - no `Date` read in render (spy), today local at `00:30` Tokyo (OB-C6); the fake clock crosses midnight with no `visibilitychange`, then open → the today dot and `aria-current` sit on the new day;
  - type tests: the discriminated union (`mode='range'` requires a tuple value; `allowUnavailable` only on range; `// @ts-expect-error` on `mode='range' showTime`), every renamed or removed prop with `// @ts-expect-error` (`type`, `minDate`, `maxDate`, `readonly`, `focusedValue`, `disallowDisabledDatesInRange`, `showKeyboardHints`, `onChange`), the three reason unions (`CalendarMonthChangeReason` has no `item-press`), `Equals<CalendarMode, 'single' | 'range'>`, `Equals` against DS for `closeOnSelect`, `showTime` (single), `open`, `defaultOpen`; exports test.
- [ ] **Step 2. Run them and see them fail. Implement. Run them and see them pass.**
- [ ] **Step 3. Stories** (this task): Single, Range (fixed `defaultMonth` / values `2025-01-15` … `2025-02-10` as DS).
- [ ] **Step 4. Run the L-gates.**
- [ ] **Step 5. Probe** recon `calendar.md` §6 P1–P8, P11, P13 with `$SP/step11/probes/calendar.mjs` on Single and Range (DS opened by click, lab by click). Record results.
- [ ] **Step 6. Commit:** `refactor(design-system): add the lab Calendar root, trigger and grids on the calendar primitive`.

### Task 13: Lab Calendar II: footer, reset and apply, inline mode, stories and docs (`calendar-api`)

**Context:** read the plan's Global Constraints and Review Focus 5, 7 and 8, spec §3.2 Calendar (footer parts, inline mode), §3.1 (`clear()`), §4 `calendar-api`, R174, R175, R182, recon `calendar.md` §1 and §6. DS `components/Calendar/{CalendarFooter,CalendarFooterControls,CalendarKeyboardHints,CalendarResetButton,CalendarApplyButton}.tsx`, the remaining `Calendar.stories.tsx` stories, `Calendar.test.tsx:69-158`. Consumes Task 12 (root, context, `close`, grids) and Task 11 (`clear()`).

**Files:**
- Create in `packages/design-system/src/lab/Calendar/`: `CalendarFooter.tsx`, `CalendarFooterControls.tsx`, `CalendarKeyboardHints.tsx`, `CalendarResetButton.tsx`, `CalendarApplyButton.tsx`, `API.md`, `ANALYTICS_GAPS.md`.
- Modify `lab/Calendar/{index.ts,Calendar.test.tsx,Calendar.stories.tsx}`, `lab/MIGRATION.md`.

**Interfaces:**
- `CalendarFooter`, `CalendarFooterControls`, `CalendarKeyboardHints` (DS `Kbd` row), `CalendarResetButton` (`api.clear()`: value `null` with `clear-press`, today's month shown, DOM focus to the today day (OB-C16; Zag focuses the trigger behind the open popover); then the consumer `onClick`), `CalendarApplyButton` (consumer `onClick`, then `close('action-press')`, focus back to the trigger, OB-C14). Each exports `<Part>Props`, `data-slot` `calendar-…`; test ids `--apply`, `--reset`.
- Inline mode: a Calendar with no `CalendarContent` renders every part where it is placed inside its root div; state lives on the root, independent of the popover; `close` is a no-op.
- Exports added: the five parts and their Props.

- [ ] **Step 1. Write the failing tests** (`Calendar.test.tsx` additions):
  - port DS `Calendar.test.tsx`: attribute pass-through on Apply / Reset (`:69-106`), click resolution via `captureAnalyticsClicks` (`:108-122`), Apply handler composition (`:124-158`);
  - P10: Reset clears with `clear-press`, today's month is visible and the today day is `document.activeElement` while the popover stays open (OB-C16); Apply closes with `action-press` and focuses the trigger (OB-C14);
  - inline mode: a Calendar without `CalendarContent` renders the root div and grids inline, keeps value across `open` toggles, never portals;
  - exports test (this task's list);
  - `lookParity` on the open Single, Range and RangeWithFooter fixtures (opened in the test) against the DS stories, with `aliases` `{ root: 'calendar', control: 'calendar-control' }` plus the other Ark parts to `calendar-*` slots, `ignoreAttrs` per slot for `data-scope`, `data-part`, Zag ids, `dir`, `hidden`, `aria-roledescription="datepicker"` on content, `role=application`, the trigger `aria-label="Open calendar"`, and `labOnlyAttrs` per slot for the test ids.
- [ ] **Step 2. Run them and see them fail. Implement. Run them and see them pass.**
- [ ] **Step 3. Stories:** RangeWithFooter (named `handleReset`), RangeWithDisabledDates (module-scope `isWeekend = (d: string) => [0, 6].includes(weekday(d))`), RangeDisallowDisabled (`allowUnavailable={false}`), RangeControlled (open and value controlled; label from the ISO strings), SingleReadonly and RangeReadonly (closed by default, R182), plus lab-only Inline (no `CalendarContent`). Fixed `defaultMonth` / values as DS.
- [ ] **Step 4. `API.md`** (final API, inline mode, named items: OB-C1, OB-C4 copied; OB-C2, OB-C5, OB-C6, OB-C7, OB-C10 (per Task 0), OB-C13, OB-C14, OB-C15, OB-C16, OB-C17 fixed; R174 conventions kept; the readonly stories start closed) and **`ANALYTICS_GAPS.md`** (day cells: derive from `onValueChange` details). **`MIGRATION.md`:** insert `## calendar-api (Calendar)` with rows C1–C13 of spec §4; in "At the swap": `components/Calendar/*` sources, `Calendar.e2e.ts` Ark locators → test ids and an open click for the three read-only stories, the vacuous read-only test moved to a story with a header (OB-C12), `Calendar.figma.ts`, `TemporalCore/utils.ts` `MONTH_NAMES` import, the lab Dialog `WithNestedCalendar` story (README note dropped), InlineEdit `Date` / `DateTime` and `dateValueCast.ts` (`inline-edit-date-api`: `toCalendarDateValue`, `toReactAriaDateValue`, `withMinuteGranularity` removed, 0 consumers) and their e2e Ark locators.
- [ ] **Step 5. Run the L-gates.**
- [ ] **Step 6. Probe** recon `calendar.md` §6 P10, P15 and the read-only stories, and `date-core.md` §8 rows 6 and 8 with `$SP/step11/probes/calendar.mjs` (DS read-only stories are already open, lab by click). Record results.
- [ ] **Step 7. Commit:** `refactor(design-system): add the lab Calendar footer, inline mode and docs`.

### Task 14: Lab Calendar III: presets, shortcuts and the input header

**Context:** read the plan's Global Constraints and Review Focus 2 and 7, spec §2 Calendar (`CalendarPresetItem` / `CalendarPresets` props, the header mapping), §3.2 Calendar (`CalendarPresets`, `CalendarPresetItem`, `CalendarInputHeader` and its mapping, `PresetConfig`, default presets, test ids), R174, R175, recon `calendar.md` §2.6–§2.7, `date-core.md` §3.3 (DS preset labels). DS `components/Calendar/{CalendarPresets,CalendarPresetItem,CalendarInputHeader,useCalendarTime,const}.tsx|ts`, `Calendar.tsx:85-105`, stories RangeWithPresets, RangeWithInput, RangeFullFeatured, SingleWithInput, SingleWithDateTime, SingleWithPresets, SingleCustomPresets, RangeReadonlyWithPresets. Kernel `behaviors/shortcut.ts` (`matchesKey`). Consumes Task 12 (the lab-internal `CalendarContextValue`: `api` (`setValue(v, reason)` = the kernel write path: clamp, focused = start, `monthToShow`), `mode`, `readOnly`, `showTime`, `today`, `containerRef`, `close`), Tasks 6 and 8 (lab `DateInput` with `showTimeDropdown`), Task 2 `dateRangePreset`, `DateRangePreset`, Task 1 `addDays`, `startOfMonth`, `addMonths`, `todayDate`.

**Files:**
- Create in `packages/design-system/src/lab/Calendar/`: `CalendarPresets.tsx`, `CalendarPresetItem.tsx`, `CalendarInputHeader.tsx`, `presets.ts`, `presets.test.ts`.
- Modify `lab/Calendar/{index.ts,API.md,Calendar.test.tsx,Calendar.stories.tsx}`, `lab/MIGRATION.md` (only if a row changes).

**Interfaces:**
```ts
// presets.ts
export interface PresetConfig {
  label: string; shortcut?: string;
  value: string | [string, string] | DateRangePreset | ((today: string) => string | [string, string]);
}
export const DEFAULT_SINGLE_PRESETS: PresetConfig[];   // DS labels / shortcuts; values are functions of today (OB-D2 / OB-C8 fix)
export const DEFAULT_RANGE_PRESETS: PresetConfig[];    // DS labels; 'Today' → 'last3Days', 'Last 3 months' → 'lastQuarter' (OB-D3 copied)
export function resolvePreset(value: PresetConfig['value'], today: string): string | [string, string];  // lab-internal
// parts
export interface CalendarPresetsProps extends HTMLAttributes<HTMLDivElement>, TestableProps {
  presets?: PresetConfig[]; showShortcuts?: boolean;   // true, as DS
  children?: ReactNode;
}
export interface CalendarPresetItemProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'color' | 'type' | 'value'>, TestableProps {
  label: string; value: PresetConfig['value']; shortcut?: string; showShortcut?: boolean;   // DS props (CalendarPresetItem.tsx:8-19); only value's type changes (C10)
}
export type { DateRangePreset } from '@wallarm-org/behaviors';   // DS barrel parity (C11)
export interface CalendarInputHeaderProps extends HTMLAttributes<HTMLDivElement>, TestableProps {}
```
- `CalendarPresetItem` click → `api.setValue(resolvePreset(value, todayDate()), 'preset-press')` (the kernel write path clamps to min/max, focuses the start and keeps a view that already shows it; no separate `setMonth`), no close; then the consumer `onClick`; disabled when read-only; the Kbd chip only when `showShortcut && shortcut`; `--preset-item`.
- `CalendarPresets`: DS `w-182` look on a lab `ScrollArea`; defaults by mode (`presets ?? (children ? undefined : defaults)`, as DS); `showShortcuts` passed to each generated item as `showShortcut`; shortcuts registered **only** from the `presets` list (prop or defaults), never from children items (DS); `keydown` bound on `containerRef` (the popover content, or inline the root div) through `matchesKey`, skipping modifiers, `repeat`, `defaultPrevented`, and editable targets (`input`, `textarea`, `[contenteditable]`, i.e. header segments) (OB-C9 fix); a match sets the value with `api.setValue(resolvePreset(value, todayDate()), 'shortcut')`; the content unmounts while closed (OB-C15), so a closed calendar answers no keys. `--presets`.
- `CalendarInputHeader`: single → one lab `DateInput` (with `showTime`: `granularity='minute' showTimeDropdown`, as DS `CalendarInputHeader.tsx:71-79`; else `'day'`; `showIcon={false}`, DS sizes and classes), range → two lab `DateInput`s with `→` between, test ids `{calendar}--start-input` / `{calendar}--end-input` (each in its own `TestIdProvider`, so segments are `{calendar}--start-input--segment-day`); keydown kept inside (`stopPropagation` on the header, as DS). Value in: the calendar value (or its ends). Edit out, through `api.setValue(next, details.reason)` (the DateInput reason forwarded: `input-change`, `step-key`, `paste`, `item-press` for a TimeDropdown pick, `clear-press`; the kernel write path aligns the view to the **start**, so an end edit keeps the start's month):
  - a partial-induced `null` (DateInput `null` with reason `input-change` while one of its segments is focused) writes nothing: the calendar value and grid stay;
  - single: a value → `v`; Clear (`clear-press`) or a full clear → `null`;
  - range: start set with an end → `[start, end]`; start set without an end → `[start, null]`; start cleared (Clear) with an end → `[end, null]`; end set with a start → `[start, end]`; end typed with no start → `[end, null]` (DS: the end becomes the start); end cleared with a start → `[start, null]`; both cleared → `null` (DS `CalendarInputHeader.tsx:97-133`);
  - a range edit that would make end < start is refused (the DS guard, `Calendar.tsx:186-198`);
  - with `showTime`, a time-only edit or a dropdown pick commits through the same path (reason `input-change` / `item-press`).
  Read-only → read-only DateInputs.
- Exports added: `CalendarPresets`, `CalendarPresetItem`, `CalendarInputHeader` (+ Props), `PresetConfig`, `DEFAULT_SINGLE_PRESETS`, `DEFAULT_RANGE_PRESETS`, `type DateRangePreset`.

- [ ] **Step 1. Write the failing tests.**
  - `presets.test.ts`: every default preset resolved at `2026-12-02` (Wednesday) and `2026-07-08`, against literal expected values (single: today, yesterday, `n` days ago, 1st of this / last month per DS `Calendar.tsx:85-94`; range per `date-core.md` §3.3 with DS labels); a preset object read twice across a midnight (fake clock) gives two different todays (OB-D2 fix).
  - `Calendar.test.tsx` additions: port DS PresetItem pass-through and handler composition (`Calendar.test.tsx:69-158`); P9: a preset click sets the value with `preset-press` and keeps the popover open; a shortcut letter with focus on a day sets it with `shortcut`; the same letter with Ctrl / Meta, in the header segment, in a page `<input>` outside the calendar, and with the calendar closed does nothing (OB-C9 / OB-C15); two mounted calendars: only the focused one answers; a preset past `max` is clamped; a preset whose start is in the right grid keeps the view; shortcuts on `CalendarPresets` with children items only (no `presets`) are not registered; `showShortcuts={false}` hides the Kbd chips; the fake clock crosses midnight with no `visibilitychange`, then open the calendar and press a preset: the value and the today dot are the new day; P12: SingleWithDateTime grid pick keeps `14:30`, a time-only header edit commits `2026-06-15T09:00` with `input-change`, focusing a header segment opens the TimeDropdown and a pick commits with `item-press`; a header ArrowUp commits with `step-key` and a header Clear with `clear-press`; header typing in range updates the grid month, an end edit keeps the view on the start's month; backspacing one digit of the start day of `[a, b]` leaves the value `[a, b]` and the grid selection unchanged (partial-induced `null`); a header Clear of the start of `[a, b]` → `[b, null]`; an end typed with no start → `[end, null]`; a reversed header edit is refused; the range header test ids are `--start-input--segment-day` / `--end-input--segment-day` (no duplicates); the e2e "read-only segments not tabbable" scenario on RangeReadonlyWithPresets / a read-only header (OB-C12 fixed: it now has a header); read-only presets disabled; type tests for `PresetConfig['value']`, `Equals` against DS for `CalendarPresetItemProps['label' | 'shortcut' | 'showShortcut']` and `CalendarPresetsProps['showShortcuts']`, and `Equals<DateRangePreset, DsDateRangePreset>`; exports test (full list, `DateRangePreset` in the type import); `lookParity` on open RangeWithPresets, RangeWithInput, RangeFullFeatured, SingleWithInput, SingleWithDateTime, SingleWithPresets.
- [ ] **Step 2. Run them and see them fail. Implement. Run them and see them pass.**
- [ ] **Step 3. Stories:** RangeWithPresets, RangeWithInput, RangeFullFeatured, SingleWithInput, SingleWithDateTime, SingleWithPresets, SingleCustomPresets (values as `(today) => …` functions, no `new Date()` at module load), RangeReadonlyWithPresets (closed by default).
- [ ] **Step 4. `API.md`:** OB-C8 / OB-D2 fixed (labels copied, OB-D3 named with the one-line follow-up), OB-C9, OB-C11, OB-C12, OB-C15; the header uses lab DateInputs (their named items apply), forwards their reasons, and maps a partial-induced `null` to no write (named: the lab DateInput emits `null` on partial, DS never did).
- [ ] **Step 5. Run the L-gates.**
- [ ] **Step 6. Probe** recon `calendar.md` §6 P9, P12, P14 (re-checked on the lab FilterInput fixture later in Task 17) and `date-core.md` §8 row 7 (presets at `2026-12-02T10:00`, `00:30` in Tokyo and LA, across a midnight) with `$SP/step11/probes/calendar.mjs`. Record results.
- [ ] **Step 7. Commit:** `refactor(design-system): add lab Calendar presets, shortcuts and the input header`.

### Task 15: Kernel `dateRangeInput` primitive (R171)

**Context:** read the plan's Global Constraints and Review Focus 3 and 4, spec §3.1 `dateRangeInput`, R171, recon `date-range-input.md` §0, §2.4–§2.6, §3 and §4. UI SDK `components/date-picker/date-picker-api.ts` (the range rules: both ends, reversed → invalid, `:262-264`), `components/date-input/date-input-api.ts:93-110` (`fieldsFor` keying for the controlled `null`). react-aria references `$SP/step11-recon/src/aria-{useDateRangePicker,useDatePickerGroup}.ts`, `stately-useDateRangePickerState.ts` (behavior only). Consumes Task 4 (the whole model API) and Task 5 (`segmentBinding.ts`: `bindSegment`, `focusLast`, `segmentAttrs`, `segmentKeydown`; `DateInputReason`).

**Files:**
- Create in `packages/behaviors/src/primitives/dateInput/`: `dateRangeInputPrimitive.ts`, `DateRangeInput.tsx`, `DateRangeInput.test.tsx`.
- Create `packages/design-system/src/lab/primitives/DateRangeInput.stories.tsx`.
- Modify `react/primitives.ts`, `src/index.ts`, `THIRD_PARTY_NOTICES.md`.

**Interfaces (produces):**
```ts
export type DateRangeInputReason = 'input-change' | 'step-key' | 'paste' | 'item-press' | 'clear-press' | 'reset' | 'imperative';
export type DateRangeInputValue = [start: string, end: string];
export interface DateRangeInputOptions extends Omit<DateInputOptions, 'kind' | 'value' | 'defaultValue' | 'onValueChange' | 'name' | 'min' | 'max' | 'unavailable'> {
  value?: DateRangeInputValue | null; defaultValue?: DateRangeInputValue | null;
  onValueChange?: (value: DateRangeInputValue | null, details: DateRangeInputChangeDetails) => void;
  name?: string; startName?: string; endName?: string;
}
export type DateRangeInputChangeDetails = ChangeDetails<DateRangeInputReason> & { field: 'start' | 'end' | null };
  // field: the end whose segment changed; null for clear / reset / imperative (a named extra key, conventions §2)
export type DateRangeInputState = { value: DateRangeInputValue | null; start: Fields; end: Fields; buffer: Buffer & { end?: boolean } | null;
  focused: { type: EditableType; end: boolean } | null; reversed: boolean; editing: boolean; today: ISODate | null; pageLocale: string | null };
export const dateRangeInput;   // name 'date-range-input'
// slots: root (role=group), field ({ end?: boolean }, role=presentation, data-field-type=start|end), segment ({ type, end? }),
//   literal ({ index, end? }), separator, clear, description, hidden-input ({ end? })
// api: { value, setValue(v, reason?), clear(), focus(end?: boolean, type?: EditableType), setEnd(end: boolean, value: string | null, reason) }
```
- **One ordered segment list** `[...start editable segments, ...end editable segments]` for ←/→, auto-advance and Backspace-back across the fields; no wrap at either end.
- Commit only when both ends are complete; a complete range becoming partial emits `null`; a reversed complete range sets `reversed`, `aria-invalid` on the root and is **not** emitted (OB-R1); a parent `null` while not `editing` (no focus within the root) clears both fields (OB-R5); one emit per finished segment (OB-R2); blur constrains. `clear()` empties both fields (also from a partial), emits `null` only from a complete range, focuses the first start segment (OB-R11 fix: DS remounts the fields through `clearKey`, so focus drops to `<body>`). `setEnd` serves the TimeDropdown pick per field (`item-press`). Every emit sets `details.field`.
- Read-only segments `role=spinbutton aria-readonly`, no tabindex (OB-R4). Hidden inputs (UI SDK `date-picker.ts:243-248`): start input name = `startName ?? name`, end input name = `endName ?? name`, so `name` alone submits two entries under one name (`FormData.getAll(name)` → `[start, end]`); `form`, `required`.
- React: `DateRangeInputRoot`, `DateRangeInputField`, `DateRangeInputSegment`, …, `useDateRangeInputState` (api as the selector's second argument). Root exports (explicit, added to `src/index.test.ts`): `dateRangeInput`, `DateRangeInputOptions`, `DateRangeInputState`, `DateRangeInputReason`, `DateRangeInputValue`, `DateRangeInputChangeDetails`.
- Segment `aria-label` = `labelOf(type)` + `, Start date` / `, End date`.

- [ ] **Step 1. Write the failing tests** (kernel parts, `userEvent.keyboard`, fake `Date` at `2026-12-02T10:00`): the golden key scripts of recon `date-range-input.md` §6 item 4 as jsdom tests (start `15` → month, `3` → `Mar`, `2026` crosses to the end day; end `10`, `3`, `2026` → reversed: no emit, root `aria-invalid`; Backspace ×2 on a year; ArrowUp; ArrowLeft; Home `Jan`; End `Dec`; PageUp; empty day ↑ → `2`; `4` auto-advances; `3` waits, `5` → `5`; Backspace on an empty end day → start year; ArrowLeft on the start day stays; ArrowRight on the end year stays; minute granularity `0101202609`, `30`, `p` → `09:30 PM`, focus to the end day); emission table §2.6 (empty → partial: none; partial → complete: one; complete → cleared segment: `null`; retyped year: one emit); controlled `null` clears a partial when not focused (OB-R5) and not while typing; `clear()` focus and emission; `focusLast` on the separator and the right edge → start day; Tab order `start d/m/y, end d/m/y, clear` (clear only with a value); read-only / disabled attributes; hidden inputs: a `<form>` with `name='period'` gives `FormData.getAll('period')` → `[start, end]`, with `startName` / `endName` two names, and reset restores `defaultValue`; `details.field` is `'start'` for a start-segment edit, `'end'` for an end one, `null` for `clear()`; `clear()` from a partial empties both fields without an emit and focuses the start day (OB-R11); `details.cancel()` uncontrolled; StrictMode single emit.
- [ ] **Step 2. Run them and see them fail. Implement. Run them and see them pass.**
- [ ] **Step 3. Notices:** "the range rules of `src/primitives/dateInput/dateRangeInputPrimitive.ts`, from `packages/core/src/components/date-picker/date-picker-api.ts`" (header line).
- [ ] **Step 4. Primitive story** (date and minute ranges, unstyled).
- [ ] **Step 5. Run the K-gates. Commit:** `refactor(behaviors): add the dateRangeInput primitive with one segment order across both ends`.

### Task 16: Lab DateRangeInput (`date-range-input-api`)

**Context:** read the plan's Global Constraints and Review Focus 3, 7 and 8, spec §2 DateRangeInput, §3.2 DateRangeInput, §4 `date-range-input-api`, R171, recon `date-range-input.md` (all; §1.6–§1.8 stories and tests, §2.1–§2.3 DOM, CSS hooks and states, §6 probe), Task 0 baseline rows. DS `components/DateRangeInput/*` (all), `components/InputGroup/*`. Consumes Task 15 (`dateRangeInput`, its parts and options), Task 6 (`internal/DateSegments.tsx`, `dsLayout`, `dsSegmentText`, `resolveHourCycle`, the DS class strings) and Task 8 (`useTimeDropdown`, `TimeDropdown`, one per field).

**Files:**
- Create in `packages/design-system/src/lab/DateRangeInput/`: `DateRangeInput.tsx`, `index.ts`, `API.md`, `ANALYTICS_GAPS.md`, `DateRangeInput.test.tsx`, `DateRangeInput.stories.tsx`.
- Modify `lab/MIGRATION.md`.

**Interfaces:** exactly spec §3.2:
```ts
export type DateRangeInputValue = [start: string, end: string];
export type DateRangeInputValueChangeReason = 'input-change' | 'step-key' | 'paste' | 'item-press' | 'clear-press' | 'reset';
export type DateRangeInputValueChangeDetails = ChangeDetails<DateRangeInputValueChangeReason> & { field: 'start' | 'end' | null };
export interface DateRangeInputProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'>, TestableProps {
  value?: DateRangeInputValue | null; defaultValue?: DateRangeInputValue | null;
  onValueChange?: (value: DateRangeInputValue | null, details: DateRangeInputValueChangeDetails) => void;
  granularity?: 'day' | 'hour' | 'minute' | 'second'; showTimeDropdown?: boolean; timeStep?: number;
  invalid?: boolean; disabled?: boolean; readOnly?: boolean; required?: boolean;
  name?: string; startName?: string; endName?: string; form?: string;
  placeholder?: string; showIcon?: boolean; size?: 'default' | 'medium' | 'small' | 'inline-edit';
  ref?: Ref<HTMLDivElement>;   // the role=group element
}
```
- Exports: `DateRangeInput`, `DateRangeInputProps`, `DateRangeInputValue`, `DateRangeInputValueChangeReason`, `DateRangeInputValueChangeDetails`. Removed (row 4): `DateRangeProvider`, `useDateRangeContext`, `DateRangeStartValue`, `DateRangeEndValue`, `DateRangeSeparator` and their Props.
- DOM and look from DS (`DateRangeInputInternal.tsx`, `DateRangeGroup.tsx`, `DateRangeSegmentGroup.tsx`, `DateRangeSeparator.tsx`): wrapper `data-slot=date-range-input` (consumer attrs, `min-w-284`), InputGroup, icon addon, `data-slot=date-range-group` (`role=group`, `ref`, `data-disabled:opacity-50`), two `data-slot=input` fields with `data-field-type`, the `→` separator `data-slot=date-range-separator`, one Clear, a TimeDropdown per field, placeholder overlay (only when no segment of either field is filled, `hasAnyValue`, and not focused); double disabled opacity copied; duplicate `--input-group--addon` test id copied (OB-R6).
- Clear (`DateRangeInputInternal.tsx:94-103`): when not read-only the Clear addon is **always rendered**: an `invisible` wrapper around a `disabled` `TemporalClear` while no segment is filled, visible and enabled otherwise, so the InputGroup width never shifts. It calls kernel `clear()` (focus to the start day, OB-R11).
- Test ids: as DS plus `--start`, `--end`, `--clear`. Each field is wrapped in a `TestIdProvider` with base `{base}--start` / `{base}--end`, so the shared `DateSegments` and the per-field TimeDropdown produce `{base}--start--segment-day`, `{base}--end--time-dropdown`, `{base}--end--time-option` (no id appears twice).
- `onValueChange` details pass the kernel object through, `field` included.

- [ ] **Step 1. Write the failing tests:** port the 10 DS unit tests (wrapper analytics id and props, not stranded on inner divs, rerender, `captureAnalyticsClicks` resolution); the three DS per-field analytics cases (`DateRangeInput.test.tsx:93-147`: `RANGE_START` on the start field, `RANGE_END` on the end, no leak) are replaced by `details.field` tests (a start edit reports `'start'`, an end edit `'end'`), each with a comment naming the removed `DateRangeStartValue` / `DateRangeEndValue` targets (row 4); empty States: the Clear addon exists, is `invisible` and its button `disabled`; type the start day only, blur → overlay hidden, Clear visible and enabled; Clear → fields empty, no emit, focus on the start day (OB-R11); no test id appears twice in a minute-granularity range with `showTimeDropdown` open on each field; port `DateRangeInput.e2e.ts` by test id (focus highlight on the start day, separator `→` via `--input-group--separator`, typing `10` into the start day, Read Only no button, Read Only start day not focusable and `aria-readonly` (the `aria-hidden` line changes, OB-R4, named), ArrowRight from the start year focuses the end day); recon §6 items 2–10 as jsdom rows (text content per field with no U+2069, Tab order, placeholder visibility, Clear, read-only / disabled, the time dropdown per field: open on a day click, Enter / ↓↓ / Enter → `12:30 AM` anchored to today with focus kept, Esc, swallowed digits; `aria-label` "day, Start date"); reversed range → group `aria-invalid` and the InputGroup error class hook present, no emit (OB-R1); `invalid` prop; a lab `Field` label names the group; `details.cancel()` uncontrolled; type tests (tuple value, `onValueChange`, removed `onChange` / `error` and the compound names, `Equals` against DS for `showIcon`, `size`, `placeholder`, `disabled`, `readOnly`, `granularity` widening noted); exports test; `lookParity` on States, Sizes, Filled, ReadOnly (`ignoreSlots` the lab segment and literal slots; per-slot `ignoreAttrs` for react-aria ids, pressable attrs, `style`; per-slot `labOnlyAttrs` for test ids) plus the segment-class test of Task 6 on the range fields.
- [ ] **Step 2. Run them and see them fail. Implement. Run them and see them pass.**
- [ ] **Step 3. Stories:** Basic (named Tailwind decorator), WithIcon (`['2024-03-15', '2024-03-22']`), States (`['2026-01-01', '2026-01-16']`), Sizes, Filled (`data-testid='date-range-input-filled'`, the minute range in a day-first 24 h provider, no icon), Granularity, DateOrderComparison, HourCycleByContext, ReadOnly (`date-range-input-read-only`, `-read-only-datetime`).
- [ ] **Step 4. `API.md`** (OB-R1, OB-R2, OB-R4, OB-R5, OB-R8 (per Task 0), OB-R10, OB-R11 fixed; OB-R3 added; OB-R6 and double opacity copied; OB-R7 moot; OB-R9 with DateInput) and **`ANALYTICS_GAPS.md`** (per-field consumer `data-*` / `aria-*` targets removed with the compound API, wrapper-level only; derive per field from `details.field`; start / end parts are the additive follow-up). **`MIGRATION.md`:** insert `## date-range-input-api (DateRangeInput)` with rows 1–6 of spec §4 and the `error-to-invalid` note for row 3; in "At the swap": `components/DateRangeInput/*` sources, the e2e read-only `aria-hidden` line, the Basic story's false "end cannot precede the start" text (now true).
- [ ] **Step 5. Run the L-gates.**
- [ ] **Step 6. Probe** recon `date-range-input.md` §6 items 1–11 with `$SP/step11/probes/daterangeinput.mjs` (rerun `p1-p3` against the lab story ids; item 11 runs the DS e2e scenarios as probe steps against the lab stories, never the repo e2e suite). Record results.
- [ ] **Step 7. Commit:** `refactor(design-system): add the lab DateRangeInput on the dateRangeInput primitive`.

### Task 17: Consumer twins: FormatDateTime and the FilterInput date menu (R176)

**Context:** read the plan's Global Constraints and Review Focus 6 and 7, spec §3.2 "Consumer twins", R176, recon `consumers.md` §1 (all) and §4, Task 0 P14 / OB-F1 result. DS `components/FormatDateTime/{FormatDateTime.tsx,FormatDateTime.test.tsx,FormatDateTime.stories.tsx,FormatDateTime.e2e.ts}`, `components/FilterInput/FilterInputMenu/FilterInputDateValueMenu/{FilterInputDateValueMenu.tsx,ApplyButton.tsx,utils.ts,constants.ts,hooks.ts}`, `components/FilterInput/__tests__/{dateValueMenuUtils,dateConstants}.test.ts`, `components/FilterInput/FilterInput.test.tsx:300-317,555-640`, `components/FilterInput/lib/dom.ts:23` (`keepOpenOnMenuHandoff`). Lab: `lab/Tooltip/*`, `lab/DropdownMenu/*` (its `onOpenChange` details), `lab/lib/formatDateTime.ts` (Task 3). Consumes Task 3 (all formatters, `toInstant`), Tasks 12–14 (inline `Calendar`, `CalendarPresets`, `CalendarBody`, `CalendarInputHeader`, `CalendarGrids`, `CalendarFooter`, `CalendarFooterControls`, `CalendarResetButton`, `CalendarRangeValue`), Task 1 (`isISODate`, `toISODate`), Task 10 (`monthOf`).

**Files:**
- Create in `packages/design-system/src/lab/FormatDateTime/`: `FormatDateTime.tsx`, `index.ts`, `API.md`, `FormatDateTime.test.tsx`, `FormatDateTime.stories.tsx`.
- Create in `packages/design-system/src/lab/FilterInput/FilterInputMenu/FilterInputDateValueMenu/`: `FilterInputDateValueMenu.tsx`, `utils.ts`, `hooks.ts`, `index.ts`, `FilterInputDateValueMenu.test.tsx`, `FilterInputDateValueMenu.stories.tsx`, `API.md`. (`constants.ts` is imported from DS by file path if the gate passes; else copied.)
- Modify `lab/MIGRATION.md`.

**Interfaces:**
- `FormatDateTime`: props, defaults and DOM equal to DS (`value: string | Date | number | null | undefined`, `format`, `layout`, `showSeconds`, `ref` on `<time>`, the rest spread on `<time>`); reads `useDateFormat()`; lab `Tooltip` for the relative tooltip and the null "No data" tooltip; formatter from `lab/lib/formatDateTime.ts`. Exports `FormatDateTime`, `FormatDateTimeProps` (+ DS-exported types, same names).
- `FilterInputDateValueMenu`: props equal to DS (`open`, `onSelect(iso)`, `onRangeSelect(from, to)`, `onOpenChange`, `onEscape`, `range`, `initialValue?: string`, `initialRangeValue?: [string, string]`, `filterText`, `menuRef`, `className`) except `positioning?: PositionOptions` (the kernel shape lab `DropdownMenu` takes; the menu is lab-internal, not a public twin, so the Global Constraints no-`positioning` rule does not apply; DS Ark-shaped values are mapped at the FilterInput twin). Lab `DropdownMenu` (`open`, `closeOnSelect={false}`, `positioning`) › `DropdownMenuContent` (`ref=menuRef`, `w-fit`, `data-filter-input-menu='true'`, Escape → `preventDefault` + `stopPropagation` + `onEscape`) › inline lab `Calendar` as **two JSX branches** (`range ? <Calendar mode='range' value={pendingRange} onValueChange={handleRangeChange} …/> : <Calendar value={pendingDate} onValueChange={handleDateChange} …/>`, typed pending state per branch: `CalendarProps` is discriminated by `mode`, so a computed `mode` does not type-check) (controlled `value` + `onValueChange` owned by the menu as `pending`, `defaultMonth` from the parsed text, `closeOnSelect={false}`, `key` as DS) › presets, body, header, grids, footer with `CalendarResetButton` and an Apply `Button` disabled until `pending` is complete (single: a date; range: both ends), emitting ISO through `onSelect` / `onRangeSelect`. DS `onRequestDismiss={keepOpenOnMenuHandoff}` becomes an `onOpenChange` veto (`details.cancel()` when the dismiss is a menu handoff; the step 10 recipe; if lab DropdownMenu cannot express the handoff, keep `open` controlled and record the gap for the FilterInput twin).
- `utils.ts`: `tryParseDateValue(text: string): string | undefined` = length < 6 (`MIN_DATE_STRING_LENGTH`) → `undefined`; `isISODate(text) ? text : toISODate(new Date(text))` (1:1 with Ark parse + native fallback; `ponytail:` note that `parseDate(text, 'en-US')` is the backlog upgrade); `hooks.ts` `useDateRange` ported as is (pure string state).

- [ ] **Step 1. Write the failing tests.**
  - `FormatDateTime.test.tsx`: port DS `FormatDateTime.test.tsx:8-85` (tooltip only for relative, asserted through the lab Tooltip trigger's test id / `aria-describedby` instead of Ark `data-part='trigger'`, named; layout classes; order day-first / month-first; hour cycle 24 default, 12) and the five `FormatDateTime.e2e.ts` story fixtures as text and class assertions (Date Format, Datetime Format, Datetime Layout, With Description, Null Value); null → `—` with "No data" tooltip, invalid → `—` without (OB-D8 copied); date-only `2026-01-05` in `America/Los_Angeles` shows `5 Jan` (OB-D4); type test `Equals<FormatDateTimeProps, DsFormatDateTimeProps>`; exports test; `lookParity` on each story.
  - `FilterInputDateValueMenu.test.tsx`: port `dateValueMenuUtils.test.ts` against the lab `utils.ts` (ISO round trip, `'7d'` → undefined, `'Mar 15, 2026'` → `2026-03-15`, garbage → undefined, plus `'2026-02-30'` → `2026-03-01` in V8 under `TZ=America/New_York`); recon `consumers.md` §1.6 items 1–7 as jsdom rows (grid and presets render, `data-filter-input-menu` on the content, range shows 2 months; Apply disabled until complete, emits `YYYY-MM-DD`; an existing chip opens on its month and Prev / Next move it (OB-F1 per Task 0); typed `Mar 6, 2026` moves the view to 2026-03; focus on a cell + `Y` sets yesterday, `Y` in the filter input does nothing; Escape calls `onEscape`; Reset clears; a click on the calendar arrows or Apply keeps focus in the menu (`FilterInput.test.tsx:300-317` analogue)).
- [ ] **Step 2. Run them and see them fail. Implement. Run them and see them pass.**
- [ ] **Step 3. Stories:** FormatDateTime one lab story per DS story (Date Format, Datetime Format, Datetime Layout, With Description, Null Value, Relative, Future Date, Date Order And Hour Cycle) with plain `Date` arithmetic (`new Date(Date.now() - 5 * 60_000)` in named module-scope constants), DS half embedded; `Behaviors Lab/Components/FilterInputDateValueMenu` with single and range stories driven by named handlers (lab-internal component, story only).
- [ ] **Step 4. `API.md`** of both (FormatDateTime: 0 API change, OB-D4 / OB-D5 fixed, OB-D6, OB-D8, OB-D9 copied; the menu: lab-internal, OB-F1 (per Task 0), OB-F2, OB-F3 fixed, the `parseDate` backlog row, the `onRequestDismiss` gap for the FilterInput twin). **`MIGRATION.md`:** FormatDateTime rows already under `format-date-time-api` (Task 3); add in "At the swap": FilterInput `FilterInputDateValueMenu` + `ApplyButton` move to the lab menu; `NotificationCenterItemTime`, SimpleCharts and InlineEdit wait for their twins (`inline-edit-date-api` rows already logged).
- [ ] **Step 5. Run the L-gates.**
- [ ] **Step 6. Probe** recon `consumers.md` §1.6 items 1–7 (DS `inputs-filterinput-composition--default` vs the lab menu story) and `date-core.md` §8 rows 1–5 and 11 (FormatDateTime DS `data-display-formatdatetime--*` vs lab, three zones) with `$SP/step11/probes/consumers.mjs`. Record results.
- [ ] **Step 7. Commit:** `refactor(design-system): add the lab FormatDateTime and the FilterInput date menu`.

### Task 18: Final parity probes, measurements and lab README

**Context:** read the plan's Global Constraints and Review Focus, spec §3.2 (README requirements), §3.3, R179, the measurements doc written by Tasks 0–17, every step 11 `src/lab/<Name>/API.md`, and `packages/design-system/src/lab/README.md` (Widgets table at `:55`, "Differs from Ark" at `:106`, the R160 rule at `:112`, "Modality (step 10)" at `:518`, the Dialog `WithNestedCalendar` note, the backlog). `$SP` as above.

**Files:**
- Modify `docs/superpowers/specs/2026-12-02-behaviors-lab-step11-measurements.md`, `packages/design-system/src/lab/README.md`, and any step 11 `API.md` whose named items the rerun changes.
- Optionally create `packages/design-system/src/lab/Dialog/Dialog.stories.tsx` `WithNestedCalendar` story (lab Calendar inside lab Dialog) and drop the README "omitted" note; its focus / layer rows go into the probe.
- No new source files otherwise.

- [ ] **Step 1. Rerun every probe on the final tree:** `baseline.mjs`, `dateinput.mjs`, `timedropdown.mjs`, `calendar.mjs`, `daterangeinput.mjs`, `consumers.mjs` from `$SP/step11/probes/` against `:6007`, lab story against DS story, clock `2026-07-08T12:00`, plus the today rows at `00:30` in Tokyo and LA and across a midnight, and `en-US` / `ru-RU` contexts.
  - Add a pixel diff per story pair with animations disabled, the calendars opened by click on both sides (screenshots in `$SP/step11/shots/`, never committed); report the changed pixel count per story.
  - Check the browser console in both halves: no lab warnings or errors beyond DS-equivalent ones (the dev warning for invalid ISO input only where a story feeds one).
  - Cross-widget rows: lab Calendar inside lab Dialog (focus on open, Escape closes the calendar only, the dialog stays), a lab DateInput with TimeDropdown inside a lab Drawer (the inline dropdown is not clipped and not inert), a Calendar header DateInput keeping keys inside the header (grid arrows do not fire), two calendars on a page (shortcuts answer in the focused one only).
- [ ] **Step 2. Fix regressions.** A check that passed in its own task and fails now is a regression from a later task: fix it in the owning code with a test, rerun its gates, then record it.
- [ ] **Step 3. Finish the measurements doc:** per widget a table (scenario, DS, lab, equal or named item, oracle row), a summary line, and the deferred list (IME / Android / Safari contenteditable rows as manual device checks, the APG Home/End and UI SDK Escape-drops-anchor backlog rows (R174), `parseDate` in the FilterInput menu (R176), the OB-D3 label follow-up, the InlineEdit / NotificationCenter / SimpleCharts twins).
- [ ] **Step 4. Update the lab README.**
  - Widget rows: DateInput (`dateInput`, `spinbutton`, `components/DateInput` (react-aria)); TimeInput (`timeInput`, `spinbutton`, `components/TimeInput` (react-aria)); Calendar (`calendar` + `popover`, `grid`, `components/Calendar` (Ark)); DateRangeInput (`dateRangeInput`, `spinbutton`, `components/DateRangeInput` (react-aria)); FormatDateTime (none, none, `components/FormatDateTime` (date-fns, Ark Tooltip)).
  - "Differs" bullets per widget from each `API.md`.
  - A Dates section: the kernel `date/` module and its value types (ISO strings, conventions §6), no date library (the `noArk` gate), English labels / Sunday weeks / variable rows / browser-locale placeholders and hour cycle as DS facts, today read on connect in the local zone, presets resolved at press time, the segmented field on contenteditable spans, the formatter parity sweep, the FilterInput date menu as the first FilterInput piece.
  - Drop the Dialog `WithNestedCalendar` "omitted" note if the optional `WithNestedCalendar` story (Files above) was added; else update it to "possible now".
- [ ] **Step 5. Run the K-gates and the L-gates once more on the whole tree**, the untouched-files diff (prints nothing), `grep -rn "data-scope\|data-part" packages/design-system/src/lab packages/behaviors/src --include=*.ts --include=*.tsx | grep -v "test\|stories\|lookParity\|API.md"` (no runtime hit), and `grep -rnE "from '(@internationalized|@react-aria|react-aria|@react-stately|react-stately|date-fns)" packages/design-system/src/lab packages/behaviors/src | grep -v "\.test\."` (no hit).
- [ ] **Step 6. Commit:** `docs(behaviors): record step 11 parity probes and update the lab README` (use `git add -f` for the measurements doc).
