# Behaviors Lab step 6a: FilterCascade lazy, parent row, search and section measurements

Measured in headless Chromium (Playwright 1.63, macOS, viewport 1400×900) against Storybook :6007 on
`inputs-filtercascade--scope-filter`, `--picked`, `--parent-picked`, `--load-error` and `--disabled`.
Zag `cascade-select` 1.43.3, as in step 5. Every story starts closed.

Sources:

- **FC**: `packages/design-system/src/components/FilterCascade/`
- **TC**: `node_modules/.pnpm/@zag-js+collection@1.43.3/node_modules/@zag-js/collection/dist/tree-collection.mjs`
- **CM**: Zag `cascade-select.machine.mjs` 1.43.3 (step-5 abbreviation)

"Probe" means a Playwright run of a scratchpad script (`cascade-probe-6a.cjs`, not committed).
The probe counts loader calls without touching the stories:

- ScopeFilter's `loadApplications` schedules a 400 ms timer. An init script counts `setTimeout(…, 400)`
  calls whose stack names `loadApplications`.
- LoadError's loader counts `Promise.reject(new Error('Unavailable'))` calls.
- The `loaded` map is read from the `FilterCascade` fiber's hook state. Keys are shown as `a/b`.

## Rulings checked against these numbers

| Ruling | Measured | Result |
|---|---|---|
| R40 dedupe | A highlight while in flight does not call again. A failed branch is not reloaded by a new highlight; only Retry reloads it (L4, L5) | holds. **New oracle bug**: a click onto a fresh branch calls twice (L1c) |
| R41 abort | Close during a load: it finishes and is cached; reopen shows it with no second call (L6) | holds |
| R42 lazy marker | A branch loaded `[]` is a leaf without `parentLabel`; with it, a branch holding only the parent row (L7, source) | holds |
| R43 keyboard | ArrowRight on a loading branch: without `parentLabel` the highlight stays on the branch; with it, it goes to the parent row at once. When the children arrive the highlight does not move (L3) | holds, no `stepInto` |
| R44 parent row mounted | FC hides the parent row under the skeleton and under the error row; `aria-activedescendant` names an unmounted id (P4, E4). Enter then picks the hidden row | holds; the oracle bug is worse than R44 says |
| R45 `aria-busy` | On the inner `filter-cascade-level-loading` div, not on the `role=group` level (L2) | holds (named difference) |
| R48 parent key | Picking it stores the branch path and closes. On reopen the parent row is `data-state=checked` and the branch row is not; both are on the highlighted path (P1-P3) | holds, the default stands |
| R49 threshold | ScopeFilter (9 top items) shows the search; Picked (1) does not (S1) | holds |
| R51 section ARIA | `button[role=menuitemcheckbox]` with `aria-checked` and `data-state` (X1) | holds |

No measured value overrides a planning default.

## Lazy (ScopeFilter)

| Row | Value | Source |
|---|---|---|
| L1 first call | Never on mount and never on open: 0 calls after mount and after the trigger click. The first call comes on the **highlight** of an unloaded branch, for any reason: hover (Production US: 1 call, map `production-us: loading`), ArrowDown onto it (from the search ArrowDown highlights «Organization only», a second ArrowDown highlights Production US: 1 call), or ArrowRight from its parent | probe; FC/FilterCascade.tsx:204-207 |
| L1 args | `loadChildren(item, path)`: the consumer item and its root-first value path, its own value included (`['production-us']`). No signal | FC/FilterCascade.tsx:147-154 |
| L1c click onto a fresh branch | **2 calls**, 1-4 ms apart (Canary, QA, and the P1b click), when the pointer arrives and clicks in the same tick. Hover first, then click 100 ms later: 1 call. The dedupe reads the `loaded` map of the last render, and the click's highlight runs before React renders `'loading'`. Oracle bug: the kernel should dedupe by key at once | probe; FC/FilterCascade.tsx:149 |
| L2 skeleton | The whole level body is replaced: the parent row and the «Applications» label are gone. One `<div aria-busy="true" data-slot="filter-cascade-level-loading" data-testid="{id}--level-loading">`, `flex flex-col gap-1` (row gap 1 px), the level's only child. 3 rows, each 302×32, `padding 8px`, `gap 8px`: a 16×16 bone with radius 9999 px, then a bone 12 px high with radius 4 px at 64 / 48 / 56 % (183 / 137.3 / 160.2 px of 286 px). The bones are `Skeleton` with the default `transparent` and `animate-skeleton`. No text, no `aria-live`. The `role=group` level has no `aria-busy`. Level box 320×116, `padding 8px` | probe; FC/FilterCascadeLevel.tsx:107-124 |
| L3 ArrowRight, `parentLabel` set | On a loading Production US: Zag highlights the parent row at once (`aria-activedescendant` = `…:item:production-us,__filter-cascade-parent__`), but the row is not in the page, so the visible highlight is only Production US. After the load: highlight path Production US › «Deployment level», now mounted. A second ArrowRight does nothing; ArrowDown goes to `api`. The same with ArrowRight pressed right after ArrowDown onto Production EU | probe |
| L3 ArrowRight, no `parentLabel` | The highlight stays on the branch: the first child of an empty node is nothing. No story has this; step 5 measured it | CM:489-495, 786-796; step-5 "Lazy level" row |
| L3 after resolve | The highlight never moves into the new level by itself | probe |
| L4 second hover | Production US loaded, hover Production EU (1 new call, for EU), back to Production US: no call. Map: `production-us: [3]`, `production-eu: loading` | probe |
| L5 failed branch | LoadError: hover Production US (1 call, error), hover Production EU (1 call, error), back to Production US: no call. Map: both `error`. A new highlight never reloads a failed branch | probe; FC/FilterCascade.tsx:149 (`loaded.has(key)`) |
| L6 close during a load | Hover Sandbox (1 call), Escape 60 ms later, wait 600 ms: map `sandbox: [3]`. Reopen: no highlight, 1 level. Hover Sandbox: its level shows the loaded rows at once, no second call. Reopened while still in flight (QA): the hover shows the level, still 1 call | probe |
| L7 loaded `[]` | `isBranch = items?.length \|\| hasChildren(item)` stays true, but `childrenCount` is set only while not loaded. Without `parentLabel`, `children = []` → Zag `isBranchNode` false → a leaf: no ›, a click picks it. With `parentLabel`, the level holds only the parent row. No "empty level" row | FC/lib.ts:107, 118-128; TC:277-279 |

## Picked

| Row | Value | Source |
|---|---|---|
| K1 mount | The path's lazy level is loaded before any open: map `eu1: [1]` right after mount. The effect walks the value and loads the first unloaded node, then runs again after it resolves | probe; FC/FilterCascade.tsx:159-170 |
| K2 trigger | Names every segment once that load resolves: `aria-label` "Scope, production-eu-central-1-cluster › checkout-api", segments `production-eu-central-1-cluster`, `checkout-api` | probe |
| K3 reopen | Click or Enter on the trigger: 2 levels open, highlight path production-eu-central-1-cluster › checkout-api, `aria-activedescendant` = checkout-api, checkout-api `data-state=checked`, focus on the content, no new call. ScopeFilter after picking Staging EU › checkout (`["staging-eu","staging-eu-checkout"]`): reopen highlights Staging EU › checkout with its level open, focus on the search | probe |

## Parent row (ScopeFilter, ParentPicked)

| Row | Value | Source |
|---|---|---|
| P1 Enter | On «Deployment level» of Canary (End, ArrowRight, Enter): value `["canary"]`, closes, focus to the trigger ("Scope, Canary") | probe |
| P1 click | The same: `["canary"]`, closes, focus to the trigger | probe |
| P1b branch row click | With `parentLabel` a click on the Canary row only opens its level (value stays `[]`; it also starts the load, twice, see L1c) | probe; FC/FilterCascade.tsx:190 |
| P2 reopen | ParentPicked (`['staging-us']`): Staging US is loaded on mount (map `staging-us: [3]`, 1 call). Click or Enter on the trigger: levels 0 and 1 open, highlight path Staging US › «Deployment level», `aria-activedescendant` = «Deployment level». Focus on the search | probe |
| P3 state | Staging US row: `role=treeitem`, `data-state=unchecked`, `aria-haspopup=menu`, `aria-expanded=true`, highlighted. «Deployment level» row: `role=treeitem`, `data-state=checked`, `aria-expanded=false`, highlighted. Neither has `aria-selected` or `aria-checked`. Both show the highlight background (`states-primary-hover`) | probe |
| P4 while loading | The parent row is not in the page (the skeleton replaced it); `aria-activedescendant` = `cascade-select:…:item:production-us,__filter-cascade-parent__`, which names no element | probe; FC/FilterCascadeLevel.tsx:59 |
| P5 attributes | `data-parent="true"`, `data-type=leaf`, value `production-us,__filter-cascade-parent__`, the parent's icon (the deployment dot), **no description**. Label "Deployment level" | probe; FC/FilterCascadeItem.tsx:51-62 |

## LoadError

| Row | Value | Source |
|---|---|---|
| E1 error row | It replaces the level body (no parent row, no label). One row, 302×28: `flex items-center justify-between gap-8 py-2 pl-8 text-sm text-text-secondary`, so padding `2px 0 2px 8px`, 14/20 px, color rgb(69,85,108). Text "Couldn’t load" with no label name. Retry: `Button variant=ghost color=neutral size=small`, 53×24, padding `2px 8px`, radius 8 px, `type=submit`, no test id. No `aria-live`, no `aria-busy` | probe; FC/FilterCascadeLevel.tsx:60-68 |
| E2 Tab | From the search, Tab goes to Retry, then out of the popup to the body (the popup stays open). From the focused content, Tab goes to the search, not to Retry. Zag's keymap ignores Retry | probe |
| E2 Enter / Space / click on Retry | Each calls the loader again (1 → 2). Focus goes to the **body**: the Retry button unmounts while the level shows the skeleton. Oracle bug; the lab should keep focus in the popup | probe |
| E3 highlight after Retry | Unchanged: the branch (Production US), `aria-activedescendant` = Production US. The level fails again and shows the error row | probe |
| E4 ArrowRight on a failed branch | Zag highlights the hidden parent row (`aria-activedescendant` names an unmounted id). ArrowDown does nothing. **Enter picks it**: value Production US, closes ("Scope, Production US"). Oracle bug (R44) | probe |

## Search

| Row | Value | Source |
|---|---|---|
| S1 threshold | ScopeFilter has 9 top items: the search renders. Picked has 1: no search field. The count is the unfiltered top level against `searchThreshold`, default 8 | probe; FC/FilterCascade.tsx:75, 231; FC/FilterCascadeSearch.tsx:38 |
| S1b field geometry | `FilterCascadeSearch` wraps the field in `pb-4` inside the panel's `p-8`. ScopeFilter at 1400×900, offsets from the top panel: the `search-input` group at 9,9, 302×36 (inner `<input>` 46,9, 228×36); rows at y=50, 110, 159. The lab's `SelectLevels` header box matched after the fix wave (before it, a DS `SelectHeader` around the field put it at 17,17, 286×36 and the rows at 54, 114, 163) | probe; FC/FilterCascadeSearch.tsx:54 |
| S2 `'top'` | source. Filters the top level by label substring (case-insensitive); nodes kept whole, so their levels still open; group labels and the custom layout still render. "cha" leaves Charlie only and the «Deployments» label stays; "zzz" shows "No results". ArrowDown in the field highlights the first match. No story sets it | FC/FilterCascade.tsx:124-129; FC/FilterCascade.test.tsx:273-295 |

## Group labels

| Row | Value | Source |
|---|---|---|
| G1 «Deployments» / «Applications» | `<div data-slot="filter-cascade-group-label" data-testid="{id}--group-label">`, `dropdownMenuLabelVariants({ inset: false })` = `flex justify-between gap-8 px-8 pt-8 pb-2 text-xs font-medium text-text-secondary`. Box 302×26, padding `8px 8px 2px`, 12/16 px, weight 450, color rgb(69,85,108). **No role, no id**, nothing points at it with `aria-labelledby`, not `aria-hidden`. Both test ids are the same (`{id}--group-label`). Siblings are items on both sides | probe; FC/FilterCascadeLevel.tsx:195-211; DS/DropdownMenu/classes.ts:89-90 |

## Section

| Row | Value | Source |
|---|---|---|
| X1 divider | The section is `<div role="group" data-slot="filter-cascade-section" data-testid="{id}--section">`, the last child of the top panel, 302×42, `flex flex-col gap-1`. Divider `::before`: 1 px high, margin `4px 8px`, color rgb(202,213,226) (`bg-border-primary`) | probe; FC/FilterCascadeSection.tsx:24-45 |
| X1 row | `<button type="button" role="menuitemcheckbox" aria-checked="true" data-state="checked" data-testid="{id}--checkbox-item">`, tabIndex 0, 302×32, padding `6px 8px`, gap 8 px, radius 6 px, 14/20 px. Classes `dropdownMenuItemVariants({variant:'default'})` + `w-full text-left focus-visible:bg-states-primary-hover data-[state=checked]:bg-states-primary-active`. Dot icon in a `h-20 w-16` slot, label, ✓ at the end when on | probe; FC/FilterCascadeSection.tsx:58-109 |
| X2 Tab | From the search, Tab goes to the row; the popup stays open. From the row, Tab leaves the popup for the body; the popup stays open | probe |
| X2 Enter / Space / click | Each toggles `aria-checked` and `data-state` (true → false → true → false). The menu stays open, focus stays on the row, the value does not change. Enter while an option was hovered: toggles, no pick | probe |
| X2 other keys | ArrowDown on the row does nothing. Hovering the row highlights nothing (it is not a cascade item) | probe |

## Disabled

| Row | Value | Source |
|---|---|---|
| D1 trigger | `<button disabled data-disabled aria-expanded="false">`, "Region, Europe › Frankfurt", cursor `not-allowed`, opacity 1. The clear button is `disabled` too. A forced click, Tab from the body and focus + Enter + ArrowDown all leave it closed and unfocused (a native disabled button takes no focus) | probe |
