# Behaviors Lab, step 5: Select (flat and nested)

Parent specs:
- `docs/superpowers/specs/2026-11-15-behaviors-kernel-design.md`, §6.5 Nested Select. This step **amends §6.5** (see §4).
- `docs/superpowers/specs/2026-11-15-behaviors-lab-step1-design.md`, `…-step3-layers-design.md`, `…-step2-drag-canvas-design.md`, `2026-11-17-behaviors-lab-step4-menu-design.md`. Their layout, story, gate, API, license, oracle-probe and no-Ark rules carry over unchanged.

Recon reports (session scratchpad, not in the repo): `step5-recon/{ds-select-api,ds-select-usage,kernel-pieces,uisdk-sources,zag-select-behavior,synthesis}.md`. The plan copies what it needs from them.

## 1. Intent

The kernel gets a `select` primitive, and a lab `Select` is built on it. It is **one component with modes** (decided by the user):
- **flat** — looks and behaves 1:1 like today's DS `Select` (Ark/Zag `select`), every part and every story;
- **nested** — an option with children opens the next level beside it, as DS `FilterCascade` (Zag `cascade-select`) does today. It is new to `Select`, so FilterCascade is its oracle for behavior and for the look of the level panels.

Both modes share: single or multiple selection, search, and two commit modes — immediate, and a draft committed by an Apply button (decided by the user: "оба варианта").

The point of the step is the **behavior engine** (decided by the user): the kernel must own selection, highlight, levels, search and commit, so later components (FilterCascade, FilterDropdown, a period picker) are thin shells over it.

## 2. Goals, non-goals, anti-goals

### Goals

- **Primitive** `select` (`packages/behaviors/src/primitives/select/`), with an unstyled example story:
  - trigger (`role=combobox`), value text, clear trigger, positioner, content, list levels, option, group, group label, separator, option indicator, search field, hidden native `<select>`;
  - selection single (`string | null`, `deselectable`) or multiple (`string[]`), through `createSelection`;
  - nested levels from a tree of items: value as a path, `valueMode: 'leaf' | 'path'`, `allowParentSelection`;
  - highlight on the popup with `aria-activedescendant`, typeahead (also on a closed single-select trigger, as Zag);
  - commit `'immediate'` or `'apply'` with a draft value, Apply and Cancel.
- **Kernel helpers** (framework-agnostic), each with unit tests:
  - path search: a query over a tree returns the matching nodes as a flat list, each with its ancestor path and match ranges (`text/match.ts` + `treeCollection.ancestors`);
  - a draft/commit store for a value;
  - navigation that steps over items the consumer filtered out (unmounted) — the menu's `enabled()` model already does this; reuse it.
- **Lab component** `Select` (`packages/design-system/src/lab/Select/`) with every part `components/Select/index.ts` exports (22, incl. `SelectInput`, `SelectButtonTag`, `useSelectSearch`, `selectFooterVariants`), plus:
  - `SelectLevels` — renders the nested levels from `items`, with a render prop for the option content (the FilterCascade `FilterCascadeLevels` shape);
  - `SelectApply`, `SelectCancel` — footer buttons; rendering `SelectApply` switches the root to apply mode.
  - Styled with the DS recipes (`components/Select/classes.ts`, `FilterCascade` level classes for panels). API per step 1 §5.6: `open/defaultOpen/onOpenChange(open, details)`, `value/defaultValue/onValueChange(value, details)` with `details.cancel()`.
- **Kernel fixes found in recon:**
  - `menu` `item-group` points `aria-labelledby` at an unmounted label (`menuPrimitive.ts` ~:835) — label only mounted labels, as Listbox does.
  - License headers: `collections/*`, `text/*`, `primitives/menu/menuPrimitive.ts`, `behaviors/safeArea.ts` were ported from UI SDK without the header, and are missing from `THIRD_PARTY_NOTICES.md`. Add both.

### Non-goals

- **Content levels** (a level holding a Calendar or inputs, spec §6.5 "content level", custom opaque values). Later step.
- **Lazy loaded levels** (`loadChildren`, loading and error rows), `search: 'top'`, a parent option row, `FilterCascadeSection`. These are FilterCascade API; FilterCascade moves onto the engine in a later step (decided by the user: option A).
- **A lab `Field`.** Today's `Select` reads Ark's Field context; the lab Select takes `id`, `invalid`, `disabled`, `required` as props and the story wires them by hand. Named gap until the Field breadth step.
- **Virtualization**, moving DS consumers, exports, e2e and screenshots for lab stories (as step 1).

### Anti-goals

- Any Ark or Zag code reachable from a lab or `behaviors` module (the no-Ark gate, step 4 §3). Stories and tests may import the DS `Select` and `FilterCascade` for the side-by-side view.
- Two components in disguise. Flat and nested are one root, one value model, one keymap that a level adds to; adding `children` to an item must not change the trigger, the search or the commit.

## 3. Constraints

- All the constraints of steps 1–4 apply. No new runtime dependency. No figma URLs.
- **License:** each file ported from UI SDK starts with `// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.` UI SDK has no nested select; port its search and value pieces where they fit (`foundation/lists/listbox.ts` filter/rank, `listbox-search.ts`, `listbox-value.ts` "+N" labels, `listbox-select-all.ts`, the search parts of `select-api.ts`/`select-keyboard.ts`). Clone in the session scratchpad (`uisdk/`, re-clone at `220c1a0` if gone); never copied into the repo.
- **Behavior parity:** measure the Ark `Select` and the DS `FilterCascade` with Playwright against the dev Storybook on :6007 (`storybook:lab`) first, commit the measurements (`docs/superpowers/specs/2026-11-26-behaviors-lab-step5-ark-measurements.md`), then match them. Do not copy a clear bug; name each in the story overview, `API.md` and the report.
- **Known Zag `select` bugs to fix, not copy** (recon): when the highlighted item is filtered out, Enter and the arrows do nothing; a selected value the search hides drops out of the hidden `<select>`, so a form loses it.

## 4. Approaches (decided)

- **Zag's model for both modes, not the menu model** (decided by the user, amends kernel spec §6.5). §6.5 said the nested Select is a "menu button with selection" (`menuitemradio` + submenus). DS already ships nested selection on Zag `cascade-select` (FilterCascade), which is a `combobox` trigger and one `listbox` popup with a `group` per level and `treeitem` options (`aria-haspopup`, `aria-expanded`, `aria-activedescendant` on the list). Taking it gives one ARIA model for both modes and an oracle for the nested one; the menu model would switch roles and keys the moment an item gets children, and has no oracle.
- **One component with modes** (decided by the user). Rejected: a separate nested component (moving from flat to nested is an API change), and menu everywhere (breaks flat parity: no `combobox`, no closed-trigger value keys).
- **Select only; FilterCascade later on the same engine** (decided by the user: "мы же в первую очередь строим behavior движок").
- **Search results keep the full path** (decided by the user). Separator `' › '`, as FilterCascade and FilterInput already do (builder's call; the user wrote "/" informally).
- **Commit:** apply mode is on when a `SelectApply` part is rendered — no prop (builder's call). Apply commits the draft and closes; Escape, outside press and `SelectCancel` drop the draft and close; reopening starts from the committed value.
- **Nested + multiple:** leaves are checked independently; a branch shows checked / indeterminate from its leaves (`treeCheckedStates`, `leaf` strategy). With `allowParentSelection` a branch is a value of its own (builder's call; FilterCascade precedent).

## 5. Design

### 5.1 Behavior to match (measure each, then pin it with a test)

**Flat (oracle: DS `Select`, Zag `select` 1.43.3)** — the recon (`zag-select-behavior.md`) lists the source; measure what it leaves open:
- Trigger `role=combobox aria-haspopup=listbox`. Enter, Space, ArrowDown open on the selected item, else the first; ArrowUp on the selected, else the last; Alt+ArrowDown opens with no highlight; click highlights the selected item only.
- Closed single select: ArrowLeft/Right, Home/End and typeahead change the value.
- Content `role=listbox`, `aria-activedescendant`, DOM focus on the search input or the list. No loop. Enter and Space pick. Tab trapped (measure). Escape returns focus to the trigger; an outside press on a focusable leaves focus there.
- Mouse move highlights; the highlight persists after leave. Selection on click. `closeOnSelect = !multiple`; `deselectable` single only.
- Open scrolls the highlight into view (`block: nearest`), then only keyboard highlight changes scroll; scroll resets on exit.
- Positioning: DS defaults (`offset.mainAxis 4`, `gutter 4`, `overflowPadding 4`, `sameWidth`?) — measure.
- Forms: hidden `<select>` with `name`, `form`, `required`, `autoComplete`, `disabled`, form reset to the default value, fieldset-disabled.
- Search: `SelectSearchInput` + `useSelectSearch` as today; measure focus on open and what each key does in the field.

**Nested (oracle: DS `FilterCascade`, Zag `cascade-select` 1.43.3)** — measure on its stories:
- Levels as panels side by side in one popup; each next panel lines up with the option that opened it (FilterCascade `PANEL_INSET`).
- Which opens a level: highlight on hover (`highlightTrigger`), click, ArrowRight; ArrowLeft back one level. Delays, if any. Whether a pointer moving diagonally to the next panel keeps it (no safe area in Zag — measure; add the step-4 safe area only if FilterCascade has one).
- Home/End, typeahead, Enter/Space on a branch vs a leaf; what closes the popup.
- Search: matches every level, shows a flat list with each match's path; what Enter picks; how matches are highlighted in the label.
- ARIA as Zag: `listbox` > `group` per level > `treeitem` (`aria-level`, `aria-haspopup`, `aria-expanded`, `aria-controls`/`aria-owns`).

**Commit** (new; no oracle): §4. Pinned by tests only.

### 5.2 Stories

One lab story per DS `Select` story (16: Basic, Sizes, DifferentButtons, Multiple, MultipleWithIcons, Grouped, Disabled, Loading, WithSelectInput, WithSeparator, WithIcons, WithAgents, WithFooter, WithSearch, WithFormField, WithTags), lab above DS, same state.

Lab-only stories, each beside the closest FilterCascade story for look and feel: `Nested`, `NestedMultiple`, `NestedSearch`, `NestedParentSelection`, `ApplyFlat`, `ApplyNested`. Overlay stories start closed.

### 5.3 Gates

As steps 1–4, plus:
- **Every scenario of DS `Select.test.tsx`** (incl. analytics forwarding to button, option, clear trigger, search `<input>`, and the testId slots) ported to the lab Select. Drop none.
- **`checkPattern`:** `combobox` + `listbox` on flat; nested gets an additive rule set for the cascade shape (level opens on ArrowRight, ArrowLeft returns, `aria-expanded` follows, active descendant names a `treeitem`). Existing checker tests and the DS baseline stay green unchanged.
- **Kernel unit tests:** path search; draft/commit; selection modes; typeahead on a closed trigger; navigation over filtered items; hidden select and form reset.
- **The no-Ark gate.**
- **Parity:** the Playwright probe compares lab and Ark on keys, pointer, focus, `data-state`, scroll and the exit animation for every flat story, and lab against FilterCascade for the nested stories. Every row ✓, or each ✗ named as an oracle bug or story content.

## 6. Left to the builder

- Primitive file split (one `selectPrimitive.ts` or a separate `selectLevels.ts`), as long as flat is the zero-level case of nested, not a branch beside it.
- Whether the lab gets flat options as JSX (as today) and nested from `items` + `SelectLevels`, or both from either — as long as today's flat JSX usage migrates by changing the import and the documented prop renames.
- Whether the search query lives in the root or stays in the consumer's `useSelectSearch` for flat (parity says keep the hook's API).
- Highlight rendering of search matches, matched to FilterCascade.
