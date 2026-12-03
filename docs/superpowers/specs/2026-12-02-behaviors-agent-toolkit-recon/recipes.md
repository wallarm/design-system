# Recon: DS visual recipes for agents

Repo `feat-behaviors` (branch `ispashkov/feat-behaviors`). Paths are relative to
`packages/design-system/` unless they say otherwise. Read-only recon: no repo files were changed.

## 1. Inventory

### 1a. `classes.ts` files (68 files, every one Ark-free)

None of the 68 `src/components/**/classes.ts` files imports `@ark-ui` or `@zag-js`. Their only
imports are `class-variance-authority`, `../../utils/cn`, local `constants`/`types`, and two
type-only component imports: `Select/classes.ts:2` (`type TagProps`) and `Progress/classes.ts:2`.
`Selection/classes.ts:3` imports `BulkBar/classes`. Badge builds its variants from a static map
(`Badge/generateBadgeVariants.ts:31-35`, "so Tailwind can detect all classes"), so every class is
a literal that Tailwind can scan.

Recipes by visual role. Lab users come from `grep components/<X>/classes' src/lab`:

| Role | Recipe (file) | Lab twins that import it |
| --- | --- | --- |
| **Popover / overlay surface** | `popoverSurfaceClassNames` (`Popover/classes.ts:4`, marked "Internal, not exported") | Popover/PopoverContent, HoverCard/HoverCardContent |
| **Menu / listbox panel** | `dropdownMenuClassNames` (`DropdownMenu/classes.ts:4`) | DropdownMenu/Content, DateInput/TimeDropdown |
| **Menu row** (default/brand/destructive, inset) | `dropdownMenuItemVariants` (`DropdownMenu/classes.ts:35`) | DropdownMenu Item/CheckboxItem/RadioItem/TriggerItem, Listbox/ListboxItem, Select/SelectOption, SelectLevelParts |
| Menu row check indicator | `dropdownMenuItemIndicatorClassName` (`:85`) | DropdownMenuItemIndicator |
| Group label (sticky option) | `dropdownMenuLabelVariants` (`:94`) | Listbox/GroupLabel, Select/GroupLabel, Select/Section |
| Search-modal row / input / group label / footer | `searchModal*Variants` (`SearchModal/classes.ts`) | SearchModal (5 files) |
| Tree row | `treeViewRowVariants` (`TreeView/classes.ts:3`) | TreeView |
| **Button base** (size, iconOnly, loading, fullWidth, focus ring) | `buttonBaseVariants` (`ButtonBase/classes.ts:4`) | ToggleGroup/Item, Toolbar/Item, Canvas |
| Split button, segmented control item/indicator | `splitButtonVariants`, `segmentedControl*` | SegmentedControl, SegmentedTabs |
| Tab trigger | `tabsTriggerVariants` (`Tabs/classes.ts:4`) | Tabs/TabsTrigger, TabsButton |
| Page tab | `pageTabVariants` (`Page/classes.ts`) | none |
| **Field control** (input box, error, 24/28/32/36 sizes) | `inputVariants` (`Input/classes.ts:4`) | Input, DropdownMenuInput, Textarea |
| Textarea padding/height | `textarea*Variants` | Textarea |
| Number input root/field/control/trigger | `numberInput*Variants` | NumberInput (shared as is, README:731) |
| Select input + chips | `selectInputVariants`, `TAG_SIZE_BY_SELECT_SIZE` | Select/SelectInput, SelectInputTags |
| OTP cells | `otpInput*ClassName` | InputOTP |
| Slider track/range/thumb/marker | `slider*` (`Slider/classes.ts`) | Slider (5 files) |
| Progress track/range | `progress*Variants` | Progress |
| File upload dropzone/item | `fileUpload*` | FileUpload (5 files) |
| **Tooltip bubble** | `tooltipContentVariants` (`Tooltip/classes.ts:4`) | Tooltip/TooltipContent |
| **Drawer / dialog panel** | `drawerContentVariants`, `drawerPositionerVariants` (`Drawer/classes.ts`) | Drawer/DrawerContent, Dialog/DialogContent |
| Accordion root/item/trigger/content | `accordion*Variants` (8) | Accordion (4 files) |
| Stepper (9 recipes) | `stepper*` | Stepper (9 files) |
| Pagination item/ellipsis | `pagination*Variants` | Pagination |
| Avatar plate/fallback/agent item | `avatar*` | Avatar (5 files) |
| Link | `linkVariants` | 2 lab files |
| Card | `cardVariants` (`Card/classes.ts:3`) | none |
| Badge | `badgeVariants` (`Badge/classes.ts:10`) | none (lab uses the `Badge` component) |
| Numeric badge, indicator dot, logo, Wally icon | `numericBadgeVariants`, `indicatorVariants`, … | none |
| Banner, EmptyState, BulkBar surface, Selection | `banner*`, `emptyState*`, `bulkBarSurfaceClasses`, `selection*` | none |
| Table cells/rows/header button, editable cell | `table*`, `editableCell*` | none |
| Nav rail/panel items | `navRail*`, `navPanel*` | none |
| Resizable handle | `resizableHandleVariants` | none |
| Timeline, List, OverflowList "+N", ParameterPath, PasswordComplexity | various | none |
| Charts (8 files), Code editor/snippet, Splash | various | none |
| AI chat (Chat, ChatInput, AssistantMessage, UserMessage, ChainOfThought, Conversation, MessageActions, ApprovalCard, ChatPermissions, FeedbackPulse) | various | none |
| FilterInput chips/field/gap | `chipVariants`, `filterInput*` | none (lab FilterInput keeps the DS parts) |
| FilterDropdown control/trigger/content | `filterDropdown*` | none |

### 1b. `cva()` written inside component files (46 files)

Ark-free (these can be moved into `classes.ts` as they are): `Button/Button.tsx:7` (`buttonVariants`,
the variant/color layer over ButtonBase), `Separator/Separator.tsx:6`, `Kbd/Kbd.tsx:6`,
`Skeleton/Skeleton.tsx:6`, `Tag/Tag.tsx:8`, `Text/Text.tsx:7`, `Heading`, `Code`,
`InputGroup/InputGroup.tsx:6` (already exported), `InputGroup/InputGroupAddon.tsx:6`,
`ToggleButton`, `Loader`, `Alert` (3), `Stack`, `Flex`, `Breadcrumbs`, `Country` (2),
`InlineCodeSnippet`, `HoverCardTitle`, `TemporalSegment`/`TemporalSegmentGroup`,
`DateRangeGroup`, `Drawer` resize handle and footer controls, `NavPanelResizeHandle`,
`TableResizeHandler`, `SegmentedControlSeparator`, `TabsListScrollButton`.

Inside files that import Ark (the recipe has to be moved out before it can be shared):
`Field/Field.tsx:9` (`fieldVariants`), `ScrollArea/ScrollAreaScrollbar.tsx:7,19` (scrollbar and
thumb), `Tabs/TabsList/TabsList.tsx` and `TabsListIndicator.tsx`, `Toast/Toast.tsx`,
`Radio/RadioGroup.tsx`, `Checkbox/CheckboxGroup.tsx`, `SegmentedTabs/SegmentedTabs.tsx`,
`Table/TableActionBar/TableActionBarAnchor.tsx`, Tour (6 files), plus the Dialog positioner and
content classes (written with `cn`, `Dialog/DialogContent.tsx`, `DialogPositioner.tsx`).
`Checkmark/Checkmark.tsx:2` (the checkbox box) has only a type-only Ark import. The lab imports
that file directly (lab Checkbox/Listbox/TreeView indicators), which works because the noArk gate
allows type-only imports.

### 1c. Recipes the lab copies instead of importing (`src/lab/README.md:694-731`)

| Copy | Lab file | Source |
| --- | --- | --- |
| `fieldVariants`, plus redrawn label/description/error/indicator/legend/action classes | `lab/Field/Field.tsx:16`, `FieldAction.tsx:29` | `components/Field/Field.tsx:9` (Ark) — README:719-720 |
| Scrollbar and thumb | `lab/ScrollArea/ScrollAreaScrollbar.tsx:9,21` | `components/ScrollArea/ScrollAreaScrollbar.tsx` (Ark) |
| Tabs list, indicator, scroll buttons and gradient | `lab/Tabs/TabsList.tsx:10`, `TabsIndicator.tsx:13`, `TabsListScrollButton.tsx:10,43` | components/Tabs (list and indicator are Ark; the scroll button is Ark-free but copied anyway) — README:705 |
| Toast | `lab/Toast/Toast.tsx:22`, `Toaster.tsx:48` | `components/Toast/Toast.tsx` (Ark) |
| Dialog positioner and content | `lab/Dialog/DialogContent.tsx:9,17` | components/Dialog (Ark) |
| FilterCascade panel (`LEVEL_PANEL`), row (`LEVEL_ITEM`), empty state, skeleton, error row, section, positioner overrides | `lab/Select/SelectLevelParts.tsx:70,79` | FilterCascade parts, which reach Ark through `DropdownMenu/index.ts` — README:712-717 |
| Loader markup | lab ToggleGroupItem | ButtonBase — README:711 |
| SearchModal content z-index | `lab/SearchModal/SearchModalContent.tsx:20` | lab-only (`--layer-index`) |

## 2. How the DS ships styles today

- **No compiled CSS.** `package.json:73` `files: ["dist"]`. `rslib.config.ts:15` copies `src/theme`
  to `dist/theme` as is. The rslib build is bundleless (`bundle: false`), so `dist/components/**`
  keeps each class string literally inside `.js` files. `src/lab/**` is excluded (`rslib.config.ts:37`),
  and `check:no-lab` proves that.
- **The theme is Tailwind v4 source.** `./theme` → `dist/theme/index.css` (`package.json:42`).
  Its first lines are `@source "../components"; @source "../icons";` (`src/theme/index.css:1-2`),
  so the consumer's Tailwind scans the DS dist through the theme import. Tokens are `@theme`
  blocks (`semantic.css:1`, `spacing.css`, `radius.css`, `focus.css:1-5`, `typography.css`, …), plus
  `@utility icon-*` (`icon.css:10`) and `@custom-variant branded` (`index.css:38`).
- **Consumer setup** (`README.md:44-47`, `docs/installation.md:33,57-58`): `@import 'tailwindcss';
  @import 'tw-animate-css'; @import '@wallarm-org/design-system/theme';`. `tailwindcss ^4` and
  `tw-animate-css ^1` are peer dependencies (`package.json:215-216`). Recipes rely on tw-animate
  (`animate-in fade-in-0 zoom-in-95`, `Popover/classes.ts:19-21`).
- **Real consumers** match this: `flow-management-frontend/src/styles.css`, `ip-acl-frontend`,
  `rules-frontend/apps/rules-app/src/styles.css`, `core-frontend/apps/host/src/styles.css` (all under
  `~/Projects/wallarm`). Library packages ship their own `styles.css` with `@source "./"`, because
  "Tailwind skips node_modules during detection" (`core-frontend/packages/rules-drawers/src/styles.css:1-10`).
- **Module Federation gap.** In core-frontend a remote's classes come from the *host's* stylesheet,
  which is built from the host's own copy of the DS. Classes a newer DS (or the remote itself) adds
  are missing, so they are hand-listed with `@source inline(...)` and tokens are only
  `@reference`d (`core-frontend/apps/rules/src/hostStyles.css:1-19`).
- **Subpath exports today:** `./`, `./icons(/*)`, `./theme`, `./metadata`, `./guidelines`,
  `./utils/*` (`:58`, so `cn` is already public), and `./*` → `dist/components/*/index.js` (`:65`).
  `classes.ts` files are **not** reachable: `@wallarm-org/design-system/Popover/classes` would
  resolve to `dist/components/Popover/classes/index.js`, which does not exist.
- **Agent guidance already ships:** `src/guidelines/foundations/{color,focus,layering,radius-elevation,spacing,typography}.md`
  plus `rules.md` go into `dist/metadata/guidelines.json` (`./guidelines`) and the MCP
  `get_guideline`. The build enforces word budgets of 700 for a foundation and 1000 for a pattern
  (`scripts/metadata/parse-guidelines.ts:179-180,331`). `focus.md` already gives the ring as literal
  classes (`outline-none focus-visible:ring-3 focus-visible:ring-focus-primary`).

## 3. Key question: will Tailwind generate recipe classes in a consumer repo?

| Case | Generated? | Why |
| --- | --- | --- |
| An agent writes literal DS-token classes (`bg-bg-surface-2 rounded-12 …`) in the consumer app's own `src` | **Yes** | Tailwind v4 scans the project automatically. The theme `@theme` defines the tokens. |
| An agent calls a recipe from `@wallarm-org/design-system/recipes` and the recipe's strings live in `dist/components/**` | **Yes** | Already covered by `@source "../components"` (`theme/index.css:1`). |
| Recipe strings live in a new `dist/recipes/**` | **No**, until `@source "../recipes"` is added to `theme/index.css` | node_modules is not auto-scanned. |
| A dynamically built class (`` `bg-${color}` ``) | **No** | Never scannable; recipes must stay literal (Badge's rule). |
| An agent writes classes in a library package that is consumed from node_modules | **No**, unless the package ships `styles.css` with `@source "./"` and the app imports it | rules-drawers precedent. |
| An MF remote renders recipe classes the host's DS version lacks, or its own new classes | **No** | Host stylesheet only. Needs `@source inline` or a remote stylesheet (`hostStyles.css:1-7`). |
| Recipe animation classes without `tw-animate-css` | **No** (no styles) | Peer dependency. |

So: keep recipe strings where the theme already scans (`dist/components`) and make the barrel a
re-export. That needs no CSS change for apps. Packages and MF remotes still need the documented
`@source` step.

## 4. Proposal: `@wallarm-org/design-system/recipes`

### Layout (smallest version that works)

- `src/recipes/index.ts`: a **re-export barrel only**. Its strings stay in
  `src/components/*/classes.ts`, so `@source "../components"` covers them and nothing is copied.
  About 60-90 lines.
- `package.json` exports: add `"./recipes": { development: ./src/recipes/index.ts, types, import,
  default: ./dist/recipes/index.js }`. Exact keys win over the `./*` pattern, but put it before
  `./*` for readability.
- `src/recipes/recipes.test.ts`: about 30 lines with three checks.
  1. `arkReach([src/recipes/index.ts])` is `[]`. Reuse `src/lab/testing/arkReach.ts`; it would have
     to move out of `lab/testing`, or the test imports it from there.
  2. A snapshot of the export names, which is the stability gate.
  3. Every exported function or string returns literal classes only. This one is optional.
- Any recipe later defined in `src/recipes/` itself (not re-exported) requires
  `@source "../recipes"` in `theme/index.css`. Skip that until it is needed.

### Naming

Public names describe the visual role. Internal names stay as they are, behind aliases in the barrel:
`export { dropdownMenuItemVariants as menuItemRecipe } from '../components/DropdownMenu/classes'`.
- `…Recipe` is a cva function (it takes variants). `…Classes` is a static string.
- Variant keys stay as the DS uses them (`size: small|medium|large|inline-edit|default`,
  `variant: default|brand|destructive`, `error`, `inset`, `sticky`), so lab and DS share one vocabulary.
- Also re-export `cn` (already public through `./utils/cn`) and `type VariantProps` for convenience.

### Promote first: what a new component most needs (about 20 exports)

1. `surfaceClasses` ← `popoverSurfaceClassNames` (`Popover/classes.ts:4`). Popover, hover card,
   any floating panel.
2. `menuPanelClasses` ← `dropdownMenuClassNames`; `menuItemRecipe` ← `dropdownMenuItemVariants`;
   `menuItemIndicatorClasses`; `menuGroupLabelRecipe` ← `dropdownMenuLabelVariants`. Listbox,
   combobox, command list, picker. This is the most reused group (14 lab files).
3. `buttonBaseRecipe` ← `buttonBaseVariants`, plus `buttonRecipe` ← move `buttonVariants`
   (`Button/Button.tsx:7`) into a new `Button/classes.ts`. The color and variant layer is needed
   for any custom trigger.
4. `inputRecipe` ← `inputVariants`; `inputGroupRecipe`, `inputGroupAddonRecipe` (move the addon
   recipe out of `InputGroupAddon.tsx:6`); `textareaRecipe`.
5. `fieldRecipe` ← move `fieldVariants` out of Ark `Field/Field.tsx:9` into `Field/classes.ts`,
   together with the label/description/error classes the lab redrew. This closes README:719-720.
6. `tooltipRecipe` ← `tooltipContentVariants`.
7. `dialogPanelRecipe` / `drawerPanelRecipe` ← `drawerContentVariants`, `drawerPositionerVariants`;
   `backdropClasses` ← move from the Dialog/Drawer positioner (Ark files). Needs the
   `--drawer-*-z-index` tokens from `theme/components/drawer.css`.
8. `scrollbarRecipe`, `scrollbarThumbRecipe` ← move out of Ark `ScrollAreaScrollbar.tsx:7,19`.
9. `separatorRecipe` (move out of `Separator.tsx:6`), `kbdRecipe`, `skeletonRecipe`, `tagRecipe`,
   `badgeRecipe`, `cardRecipe`.
10. `tabsTriggerRecipe`, `segmentedControlRecipe`, `treeRowRecipe` ← `treeViewRowVariants`.
11. `focusRingClasses`: the one string from `focus.md` (`outline-none focus-visible:ring-3
    focus-visible:ring-focus-primary`). It is new but one line, and stops agents from hand-rolling rings.

Defer: charts, AI chat, Table, FilterInput, NavRail/NavPanel, Stepper, Avatar. These belong to
DS-owned components, and an agent should use the component, not rebuild it.

### How DS components and the lab switch (no change in behavior or look)

- DS components keep importing `./classes`; the barrel only re-exports.
- For each "move out of an Ark file" step (Button, InputGroupAddon, Separator, Field, ScrollArea,
  Dialog/Drawer backdrop, Tabs list/indicator, Toast): cut the `cva` into `classes.ts`, then import
  it back. It is a pure move, proven by the unchanged e2e screenshots (no `[update-screenshots]`)
  and by the lab `lookParity` tests.
- Lab: replace the copies in §1c with imports from `components/*/classes` (not from the public
  barrel, to stay consistent with the 22 existing lab imports), and delete the README:705-720
  rows they resolve. The FilterCascade recipes need a new Ark-free `FilterCascade/classes.ts`
  (README:712).
- After the DS swap to the lab twins, nothing changes: twins and recipes are already one source.

### Versioning and stability rules

- Recipe **export names and variant keys** are public API under DS semver. Removing or renaming
  either is `feat!` and ships a `@wallarm-org/migrator` migration (a rename codemod is trivial).
- Changing a **class string** is a look change, like changing a component's look:
  `fix`/`feat`, screenshots updated, not breaking.
- Adding a variant value or a new recipe is `feat`.
- Optional: mark the barrel `@experimental` in JSDoc for the first minor version, then freeze.
- Recipes stay selector-agnostic where they can. Where they target Ark/Zag internals, say so in
  the JSDoc: `[data-part=viewport]` (`DropdownMenu/classes.ts:23`, which is dead on the lab
  ScrollArea since it sets no `data-part`), `[data-scope=tabs]` (`Drawer/classes.ts:34,38`),
  `[data-part=context-trigger]` (`Table/classes.ts:74-80`, not promoted).

### Do the recipes fit behaviors primitives?

Yes. The kernel emits the same state attributes and variables the recipes select on. Counts of
literal attribute names in `packages/behaviors/src`: `data-state` 181, `data-disabled` 106,
`data-invalid` 49, `data-orientation` 43, `data-highlighted` 30, `data-side` 21, `data-selected` 18,
`data-focus-visible` 11, `data-placeholder` 13. It also writes `--transform-origin` and
`--layer-index` (`behaviors/layers.ts:325`). The lab already proves this with the 14 DropdownMenu-recipe users.

## 5. Styles reference outline

Put it in `src/guidelines/foundations/recipes.md` (one foundation, under the 700-word budget), so
it ships in `guidelines.json`, MCP `get_guideline` and Claude Design with no new channel. Link to
the existing foundations instead of repeating them. The published behaviors README points here.
The outline is adapted from UI SDK `references/styles.md` (66 lines). UI SDK ships a layered
`web.css` with `--ui-*` tokens; we ship Tailwind source plus recipes.

1. **Setup** (about 80 words): the 3-import entry; `tw-animate-css`; a library package ships
   `styles.css` with `@source "./"`; an MF remote's new classes need the host stylesheet or
   `@source inline`. Never build class names dynamically.
2. **Recipes by role** (a table, about 150 words): the need, the recipe, and what not to do.
   For example: "floating panel → `surfaceClasses`, not `bg-white shadow-lg rounded-lg`";
   "list row → `menuItemRecipe({ variant })`".
3. **Tokens**: a pointer table to `color.md`, `spacing.md` (px scale, `rules.md:1`),
   `radius-elevation.md` (8 for controls, 12 for panels), `typography.md`, `layering.md` (z-index
   comes from `--layer-index`, never a hand-picked `z-*`), `focus.md`.
4. **Sizes it sets**, mirroring UI SDK's "Sizes it sets": control heights 24/28/32/36 (`small`/
   `inline-edit`/`medium`/`default`, `Input/classes.ts:40-47`, `ButtonBase/classes.ts:16-21`); menu
   panel `p-8 gap-1 min-w-128`, rows `px-8 py-6 rounded-6`; surface `p-12 rounded-12`; icons `icon-md`.
5. **State attributes contract**: the attributes the kernel and Ark both emit, and which recipe
   reads each one. `data-state=open|closed` (animation), `data-side` (slide direction),
   `data-highlighted` (row fill), `data-disabled` (opacity 50, not-allowed), `data-invalid` /
   `aria-invalid`, `data-selected`, `data-placeholder`, `data-orientation`, `data-focus-visible`.
   `data-slot` is a CSS hook only, and tests use `data-testid`.
6. **Contrast**, adapted from UI SDK "State"/"Color": text 4.5:1 (3:1 when large); control edges,
   focus rings and state fills 3:1; a state must read on its own (a fill, outline or weight change,
   not a faint tint or an edge stripe); jsdom cannot measure contrast, so check in a browser.
7. **Don'ts**: no `dark:` (semantic tokens switch the theme); no inline styles except runtime
   geometry; no Figma URLs; no copying a recipe into the consumer repo (import it, so DS look
   updates reach it).

## 6. Sizes and risks

| Item | Size |
| --- | --- |
| `src/recipes/index.ts` barrel | about 60-90 lines |
| `recipes.test.ts` (arkReach, export snapshot) | about 30 lines |
| `package.json` export entry | 7 lines |
| Moves into `classes.ts`: Button, InputGroupAddon, Separator, Field (plus parts), ScrollArea, Dialog/Drawer backdrop, Tabs list/indicator, Toast, FilterCascade | about 9 files, about 250 lines moved, net about 0 |
| Lab de-duplication | about 12 lab files, about -200 lines; README rows 705, 711-720 removed |
| `foundations/recipes.md` | ≤700 words |

Risks:
1. **Freezing names slows restyling.** Mitigation: promote only the role recipes above, alias
   internal names, and keep the export-name snapshot test.
2. **Tailwind coverage outside the app `src`** (library packages, MF remotes, consumers that
   `@reference` the theme instead of importing it, as `hostStyles.css` does). Classes silently go
   missing. It has to be documented in setup; the code cannot fix it.
3. **Version skew in MF hosts.** A remote on DS N+1 uses recipe classes that the host's DS N
   stylesheet lacks. This is the same failure as today (`hostStyles.css:1-7`), and recipes make it
   more likely.
4. **Zag-specific selectors in promoted recipes** (`[data-part=viewport]`, `[data-scope=tabs]`)
   do nothing on behaviors primitives. Document them, or replace them with `data-slot` at the swap.
5. **`cn` is plain `twMerge` with no config** (`utils/cn.ts:4-6`). A consumer `className` merged
   over a recipe may not dedupe custom utilities (`icon-md`, token colors versus `text-sm`).
   Unverified; test before promising "override with className".
6. **Pure-move PRs** must show zero screenshot diffs. A regenerated baseline would hide a look change.
7. **`arkReach` lives in `src/lab/testing`.** Reusing it from `src/recipes` means either moving it
   to `src/testUtils` or crossing the lab boundary in a test (tests are fine, dist is not).
