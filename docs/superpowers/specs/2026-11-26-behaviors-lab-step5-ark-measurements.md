# Behaviors Lab step 5: Ark Select and FilterCascade measurements

Measured in headless Chromium (Playwright 1.63, macOS) against Storybook :6007 on the DS stories
`inputs-select--basic`, `--multiple`, `--grouped`, `--disabled`, `--with-search`,
`--with-select-input`, `--with-footer` and `inputs-filtercascade--default`, `--scope-filter`,
`--picked`, `--disabled`. Ark UI 5.39.2, Zag `select` 1.43.3, Zag `cascade-select` 1.43.3.

Source abbreviations (all under `node_modules/.pnpm/`):

- **M / C**: `@zag-js+select@1.43.3/.../select/dist/select.machine.mjs` / `select.connect.mjs`
- **CM / CC**: `@zag-js+cascade-select@1.43.3/.../cascade-select/dist/cascade-select.machine.mjs` / `cascade-select.connect.mjs`
- **DQ**: `@zag-js+dom-query@1.43.3/.../dom-query/dist/`
- **DS**: `packages/design-system/src/components/`

"Probe" means a Playwright run. The probe script lives in the session scratchpad and is not committed.
Timings measured through Playwright include about 10-60 ms of overhead. Where Zag has a constant,
use the constant.

## Rulings that depend on these numbers

- **DS Select never scrolls the highlight into view** (oracle bug). Zag scrolls with
  `rootEl = content` (M:487). DQ `scroll.mjs:12` returns early when that root cannot scroll, and in
  DS only the ScrollArea viewport inside the content scrolls. Probe, viewport 330 px high, list 121 px
  of 329 px: open with MongoDB selected, then 9× ArrowDown, then End: the viewport `scrollTop` stays
  0 every time while the highlight sits below the fold. The lab should do what Zag intends
  (`block: nearest` on open and on keyboard highlight, not on pointer). Parity rows for scroll
  are ✗ "oracle bug".
- **FilterCascade drops Zag's trigger keymap** (DS deviation). `FilterCascadeTrigger` passes its own
  `onKeyDown` after `{...api.getTriggerProps()}` (DS/FilterCascade/FilterCascadeTrigger.tsx:80-88),
  so ArrowDown, ArrowUp, ArrowLeft, ArrowRight and Alt+ArrowDown do nothing on the trigger (probe).
  Enter and Space still open it, through the native button click (`TRIGGER.CLICK`). Zag's own map
  would be CC:162-187 + CM:217-277. Rule on whether nested follows FilterCascade or Zag.
- **Space does nothing inside a cascade** (Zag bug). The content keymap key is `" "` (CC:266), but
  `getEventKey` maps `" "` to `"Space"` (DQ `event.mjs:69`), so the handler never runs. Probe: Space on
  a branch and on a leaf changes nothing.
- **Zag's cascade grace area never holds a highlight.** CM has `createGraceArea` (CM:837-853, 300 ms
  timeout, 5 px padding in `cascade-select.utils.mjs:10`). But `ITEM.POINTER_ENTER` (CM:339) is
  guarded only by `isHoverHighlight` and switches the highlight on any sibling. Probe: a diagonal
  from Europe over United States into Europe's panel switches to United States on the first
  frame over it, both at 16 ms and at 120 ms per step. FilterCascade therefore has **no effective safe
  area**, and per spec §5.1 the lab adds none.
- **Enter on a FilterCascade search result stores a broken value** (oracle bug). Probe on ScopeFilter
  after searching "check" and picking `checkout`: Enter gives
  `["production-us\u0000production-us-checkout"]`, a single un-split path key, and the trigger reads
  only "Scope". A click on the same row gives `["production-us","production-us-checkout"]`.
  The lab should match the click.

## Flat (DS Select)

### Trigger

| Item | Value | Source |
|---|---|---|
| ARIA | `<button role=combobox aria-haspopup=listbox aria-expanded aria-controls=…content aria-labelledby=…label aria-invalid aria-required data-state data-placement data-side data-placeholder-shown>` | probe |
| Enter / Space / ArrowDown, empty | Opens; first enabled item (React) highlighted; focus to the List | probe |
| ArrowUp, empty | Opens; **last** item (MongoDB) highlighted | probe |
| Alt+ArrowDown | Opens with no highlight | probe; C:189 |
| Click, empty | Opens with no highlight. A second click closes; focus stays on the trigger | probe |
| Enter / ArrowUp / ArrowDown / click with a value | Opens on the selected item (MongoDB for all four) | probe; M:578 |
| ArrowRight / ArrowLeft, closed single | Value goes to the next / previous enabled item; with no value, ArrowRight goes to the first. Skips disabled (Vue → Node.js past Angular). Stops at the ends, no loop | probe; M:270-289 |
| Home / End, closed single | Value goes to the first / last item | probe; M:290-297 |
| Typeahead, closed single | Changes the **value**. `j` → Java, `j` again → JavaScript, `j` again → Java (a repeated letter cycles). `ty` → TypeScript | probe; M:298, M:637 |
| Typeahead timeout | **350 ms.** `j`, a wait, then `a`: waits of 250 and 330 ms give JavaScript (buffer "ja" continues from Java); 370, 450, 700 and 1000 ms give Java (buffer reset, "a" is a fresh search) | probe; DQ `typeahead.mjs:6` |
| Typeahead validity | `key.length === 1`, no Ctrl or Meta | DQ `typeahead.mjs:33-35` |
| Space during typeahead | Counts as a typeahead character and does not open | probe; C:207-212 |
| Closed keys, multiple | ArrowRight, Home and letters do nothing | probe; M:270-298 (single guard) |
| Disabled | `<button disabled data-disabled>`; a click does nothing | probe |

### Content

| Item | Value | Source |
|---|---|---|
| ARIA | Content: `role=listbox tabindex=0 aria-labelledby=…label aria-activedescendant data-state data-placement data-side`, plus `aria-multiselectable=true` when multiple. Option: `role=option id=select:<id>:option:<value> aria-selected data-state=checked/unchecked data-highlighted`; a disabled option gets `aria-disabled=true data-disabled`. Group: `role=group aria-labelledby` → a group label with `role=presentation` | probe |
| DOM focus on open | The **List** (`data-part=list`, the ScrollArea root, `role=presentation tabindex=0`), not the content. `aria-activedescendant` is on the content | probe; M:541 |
| Loop | None: ArrowUp at the first and ArrowDown at the last stay put | probe; M:23 |
| ArrowDown | Skips disabled (Vue → Node.js) | probe |
| Home / End | First / last item | probe |
| PageUp / PageDown | Nothing | probe |
| ArrowLeft / ArrowRight | Nothing | probe |
| Typeahead, open | Moves the highlight only (`j` → Java → JavaScript) | probe |
| Enter | Picks the highlight and closes (single); focus goes to the trigger | probe |
| Enter with no highlight, or with a highlight the filter has hidden | **Closes without picking**; focus goes to the trigger. `ITEM.CLICK` is guarded only by `closeOnSelect` (M:345-358), and `selectHighlightedItem` returns early (M:556-558). **Recon said "Enter does nothing". It closes.** | probe |
| Space | Same as Enter, but only when no typeahead buffer is pending. **Stale-buffer bug:** `isTypingAhead` is read at render time (M:100, C:409). After a typeahead with no re-render since, Space is still treated as typeahead even 600 ms later and does nothing. A highlight change re-renders and clears this | probe |
| Tab / Shift+Tab, no tabbables in the popup (Basic) | Trapped: focus stays on the List and the popup stays open | probe; C:385-390 |
| Tab with a footer (WithFooter) | List → ScrollArea viewport (`tabindex=0`) → See all → Cancel → Apply → Apply (trapped at the last). Shift+Tab goes back. The popup stays open throughout. A click on Apply or Cancel does nothing (no handler) | probe |
| Escape | Closes; focus goes to the trigger | probe |
| Outside press on a button | Closes; focus stays on that button | probe; M:449 |
| Outside press on non-focusable body | Closes; focus goes to the trigger | probe |
| Programmatic focus outside | Closes; focus stays where it went | probe |
| Pointer hover | Highlights (mouse only, pointer modality) | probe; C:255 |
| Pointer leaves the content | The highlight stays (DS `persistFocus`); ArrowDown continues from it | probe; C:268, DS/Select/SelectOption.tsx:32 |
| Click on a disabled option | Nothing: stays open, highlight and value unchanged | probe |
| Click on an option, single | Picks, closes, focus goes to the trigger | probe |
| `closeOnSelect` | Single: closes. Multiple: stays open (click and Enter both toggle) | probe; M:24 |
| `deselectable` | Off in every story. Clicking the selected Python again keeps Python | probe; M:560 |
| Touch | Not probed. Hover highlight is `pointerType === 'mouse'` only | C:255 |

### Scroll

| Item | Value | Source |
|---|---|---|
| On open | Zag intends `scrollIntoView({block:'nearest'})` in a rAF (M:469-497). **DS: no scroll** (see Rulings) | probe; M:487, DQ `scroll.mjs:12` |
| On keyboard highlight | Zag intends: through a MutationObserver on `data-activedescendant`, not under pointer modality. **DS: no scroll** | probe; M:493-499 |
| On pointer highlight | No scroll (wheel to 200, hover: stays 200) | probe |
| On exit | Zag scrolls the **content** to 0 (M:645-654), but the content is not the scroller, so the viewport keeps its offset during the exit animation (200 stayed 200). The content then unmounts (`unmountOnExit`), so a reopen starts at 0 | probe |
| Exit animation | Content stays in the DOM with `data-state=closed` and unmounts about **143 ms** after Escape (probe, overhead included; `animate-out fade-out-0 zoom-out-95`) | probe |

### Positioning

| Item | Value | Source |
|---|---|---|
| Placement | `bottom-start` on the trigger and content `data-placement`; `data-side=bottom` | probe |
| Gap trigger → content | **4 px** (`offset.mainAxis 4`); flipped: 4 px above, `data-placement=top-start` | probe; DS/Select/Select.tsx:34-39 |
| `sameWidth` | **Off.** Positioner has `min-width: max-content`; the content is `min-w-240 max-w-320`. A trigger of 120, 300 or 600 px gives content 240 px | probe |
| Max height | `max-h-(--available-height)`; `--available-height` = viewport − 4 (`overflowPadding`) − the content's top | probe |
| Gutter / overflowPadding | 4 / 4 | DS/Select/Select.tsx:34-39 |

### Search (WithSearch)

| Item | Value | Source |
|---|---|---|
| Focus on open | The search `<input>` (first tabbable), for click and Enter alike. Click: no highlight. Enter: first item highlighted | probe |
| Printable keys | Type into the field and filter. No typeahead (it is skipped on editable targets) | probe; C:423 |
| Space | Types a space. The keydown is not `defaultPrevented` and never reaches the content (`stopPropagation`) | probe; DS/Select/SelectSearchInput.tsx:24 |
| Home / End | Not prevented: the native caret moves and the highlight does not. On macOS Chromium Home and End do not move the caret, so the caret position is not measurable here | probe |
| ArrowLeft / ArrowRight | Not prevented: the caret moves, the highlight does not | probe |
| ArrowDown / ArrowUp | `defaultPrevented`; move the highlight over the filtered items (focus stays in the field) | probe |
| Enter | Picks the highlight and closes. With no highlight, or a highlight the filter hid: closes without picking | probe |
| Highlight the filter hides | Stays in `highlightedValue` (activedescendant points at a missing node). ArrowDown then does nothing | probe; recon |
| Tab from the field | Focus moves to the List; stays open | probe |
| Shift+Tab from the field | Trapped on the field | probe |
| Query on reopen | Kept (`a` stays): it lives in the consumer hook | probe |

### SelectInput chips (Multiple, WithSelectInput)

| Item | Value | Source |
|---|---|---|
| Trigger | `<div role=combobox tabindex=0>` (Trigger asChild) | probe |
| Backspace / Delete on the focused trigger | Nothing | probe |
| Tag close (`Remove tag`, `<button tabindex=0>`) | Removes that value, **and the click also opens the popup** (it bubbles to the trigger). Focus goes into the List | probe; DS/Select/SelectInput/SelectInputItemRenderer.tsx |
| Tab from the trigger | Goes into the tags: their close buttons are tabbable | probe |
| Clear (`<svg data-part=clear-trigger aria-label="Clear value">`, `tabindex=-1`) | Clears all; the popup stays closed (`stopPropagation`); focus goes to the trigger | probe; DS/Select/SelectInput/SelectInputClear.tsx |
| Clear in single mode | Not rendered | probe |

### Forms

| Item | Value | Source |
|---|---|---|
| Hidden select | `<select aria-hidden tabindex=-1>`, 11 options for 10 items (plus an empty one when nothing is selected) | probe; recon |

## Nested (DS FilterCascade)

FilterCascade has **no `multiple`**: no story or prop to measure. Multiple nested has no oracle;
Zag's semantics are in CM `selectItem` (path replace on a branch, toggle on a leaf).

| Item | Value | Source |
|---|---|---|
| Zag props used | `highlightTrigger: 'hover'`, `closeOnSelect: true`, `loopFocus: false`, `allowParentSelection: !parentLabel`, `positioning {bottom-start, gutter 4}` | DS/FilterCascade/FilterCascade.tsx:189-192; CM:20-36 |
| Trigger keys | Arrow keys do nothing (DS override, see Rulings). Enter / Space → native click → opens with the **last selected path** highlighted, or nothing. Backspace / Delete with a value clear it, and **focus falls to `<body>`** | probe; CM:155, CM:828 |
| Focus on open | The content `role=listbox` (CM:804), or the search field one frame later when it renders (DS/FilterCascade/FilterCascadeSearch.tsx:32-37) | probe |
| What opens a level | Hover on a branch: immediate, **no delay** (level 2 rendered about 90 ms after hover, overhead included). Click on a branch: picks it when `allowParentSelection`, else only opens it. ArrowRight on a highlighted branch: opens it and highlights its first child | probe; CM:339, CM:393 |
| Hovering a leaf | Sets the highlight to the leaf's **parent path** (Frankfurt hover → highlight stays Europe). The leaf only gets a CSS `:hover` background. A leaf at level 1 (Singapore) clears the highlight and closes level 2 | probe; CM:857-868 |
| Pointer leaves the content | The highlight stays | probe |
| ArrowLeft | Inside a level: back to the parent (Frankfurt → Europe). At the root: **closes** and focus goes to the trigger | probe; CM:399-418 |
| ArrowDown / Up / Home / End | Within the current level; no loop. With no highlight, ArrowDown, Home and End highlight the first / last | probe; CM:369-392 |
| Typeahead | **None**, at any level | probe; no handler in CC:234-275 |
| Enter on a branch, no `parentLabel` | Picks the branch; stays open | probe |
| Enter on the `parentLabel` option | Picks the parent, closes, focus goes to the trigger | probe |
| Enter on a leaf | Picks, closes, focus goes to the trigger | probe; CM:419-435 |
| Enter after hovering a leaf | Picks the leaf's **parent** (the highlight is the parent) | probe |
| Space | Nothing (Zag bug, see Rulings) | probe; CC:266 |
| Double-click an item | Closes | probe; CC:330 |
| Close on select | Leaf: closes (`shouldCloseOnSelect` = closeOnSelect && leaf). Branch: never closes | CM:466-476 |
| Escape (any level) | Closes everything; focus goes to the trigger | probe |
| Outside press | On a button: closes, focus stays there. On the body: closes, focus goes to the trigger | probe |
| Tab | Content with no tabbables: trapped, stays open. From the search field: to the next tabbable in the popup (the Section's `menuitemcheckbox`), stays open | probe |
| Reopen | Highlights the picked path (Europe › Amsterdam), with its levels open | probe |
| Diagonal pointer path | No safe area: a sibling under the pointer takes over at once | probe; see Rulings |
| Lazy level | ArrowRight or hover on a branch with no children yet loads them. The panel shows a skeleton (no text) for 400 ms. ArrowRight with `parentLabel` highlights "Deployment level" right away | probe |
| Disabled | `<button disabled data-disabled>` | probe |

### Panel layout

| Item | Value | Source |
|---|---|---|
| Panel width | 320 px each | probe |
| Horizontal | Next panel `margin-left: -4px`: it overlaps the previous one by 4 px | probe |
| Vertical (`PANEL_INSET` 9) | Next panel top = opener top − 9 px, so its first row lines up with the opener (row 1: `margin-top 0`, opener 64, panel 55, first child 64; row 2: `margin-top 33px`, opener 97, panel 88, first child 97). Panel padding-top is 8 px plus a 1 px border. The offset accumulates over depths and is clamped at ≥ 0 | probe; DS/FilterCascade/FilterCascadeContent.tsx:33, 62-82 |
| Popup vs trigger | Gap 4 px, left edges aligned, `data-placement=bottom-start`; not same-width | probe |

### Search (ScopeFilter)

| Item | Value | Source |
|---|---|---|
| Threshold | Renders when the top level has ≥ 8 items (`searchThreshold`) | DS/FilterCascade/FilterCascade.tsx:75, 231 |
| What it matches | Case-insensitive substring of the **label** at every **loaded** level (`searchIn='all'`). Before Production US was loaded, "prod" found only the two deployments. After it loaded, "check" found `checkout`. It does not match descriptions ("polic" → 0) or the parent option ("Deployment" → 0) | probe; DS/FilterCascade/lib.ts `searchTree` |
| Result row | Flat list at depth 1, each a leaf. Label = the match's own label, **no `<mark>`**. Second line = the ancestors' labels joined with ` › ` ("Production US") | probe; DS/FilterCascade/FilterCascadeItem.tsx `FilterCascadeItemDescription` |
| Empty | "No results" | probe |
| Keys in the field | Space types (SelectSearchInput). Enter with no highlight does nothing. ArrowDown highlights the first row and moves focus to the content (DS handler); from there the content keymap applies | probe; DS/FilterCascade/FilterCascadeSearch.tsx:42-51 |
| Enter on a result | Broken value (see Rulings); a click picks the full path | probe |
| Query on close | Cleared (`onOpenChange` → `setQuery('')`); also cleared on pick | probe; DS/FilterCascade/FilterCascade.tsx |

### ARIA as rendered

| Part | Attributes | Source |
|---|---|---|
| Trigger | `<button role=combobox aria-haspopup=listbox aria-expanded aria-controls=…content aria-label="Region[, path]" data-state data-placement data-side>`. `aria-labelledby` dropped | probe |
| Content | `role=listbox tabindex=0 aria-labelledby=…label aria-activedescendant=…item:<path> aria-multiselectable=false data-state` | probe |
| Level list | `role=group aria-level=<depth from 0> data-depth`, id `…list:<parent path>` | probe; CC:294 |
| Branch item | `role=treeitem aria-haspopup=menu aria-expanded=<highlighted> aria-controls=aria-owns=…list:<path> data-type=branch data-depth=<from 1> data-state` | probe; CC:316-321 |
| Leaf item | `role=treeitem aria-expanded=false data-type=leaf` | probe |
| Hidden input | Not rendered by FilterCascade | probe |

## Not measurable here

- Touch and pen: every hover path is `pointerType === 'mouse'` (C:255, CC:340-357); not probed.
- Caret moves for Home / End in the search field: macOS Chromium does not move the caret on those
  keys. Only "not prevented, not stopped from the native default" was measured.
- Form reset, `fieldset[disabled]`, `name` / `form` / `required` on the hidden select: no story sets
  them. Rely on recon (M:427-436, C:329-356).
