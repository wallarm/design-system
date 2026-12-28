# Step 10 recon: SearchModal

Read-only recon on branch `ispashkov/feat-behaviors`. DS paths are relative to
`packages/design-system/src/components/SearchModal/` unless they say otherwise. Kernel paths are
relative to `packages/behaviors/src/`, UI SDK paths to the clone's root (`.../scratchpad/uisdk`).
Runtime facts marked **[probe]** were measured on Storybook :6007 (this worktree, pid 6824) with
`playwright-core` (scripts: `.../scratchpad/step10-recon/probe/probe.mjs`, `probe2.mjs`).

## TL;DR

- The DS SearchModal uses Ark **only for the modal Dialog**: open state, trigger, Escape, outside
  press, focus trap, scroll lock, aria-hidden of the rest of the page, focus restore and presence.
  The **list engine is hand-written**, with no Zag behind it: an `activeIndex` number in context,
  items found by `querySelectorAll('[data-search-item]:not([disabled])')`, and a per-item
  "am I active" check that reads `ref.current` during render (`SearchModalContext/SearchModalProvider.tsx:47-53`,
  `SearchModalItem.tsx:39-46`). React Compiler skips all three files (compiler:audit: `[Refs] Cannot
  access refs during render` on `SearchModal.tsx:15`, `SearchModalProvider.tsx:12`, `SearchModalItem.tsx:23`).
- The DS has **no unit tests and no `*.e2e.ts`** for SearchModal. Its stories (8) are the only
  in-repo oracle, plus one real consumer: core-frontend `SearchWallarm` (6 files). That consumer
  works around two DS bugs: `useSearchHotkeyLayoutFallback` and `SearchWallarmHighlightReset`.
- The lab has **no Dialog twin and no "always-open combobox list" primitive.** The kernel needs:
  (a) a modal `dialog` primitive (focus trap, scroll lock, hide or make inert the rest of the page,
  pointer blocking, a backdrop, a `dialog` layer preset), (b) a `command` primitive (focus stays in
  the input, `aria-activedescendant` highlight, Enter runs the highlighted item), slimmed from UI
  SDK `components/command`, and (c) `matchesShortcut` from UI SDK `foundation/platform/platform.ts`.
  The lab `Listbox` (roving DOM focus) and the lab `Select` search (select-only combobox inside a
  positioned popup, 1665-line primitive) are the wrong shapes to compose.
- About 12 oracle bugs, most confirmed by probe. The worst: the invisible highlight (Enter runs a row
  that isn't shown as highlighted), Enter running the highlighted row instead of the Tab-focused
  one, the pointer stealing the highlight on open, the stale filter after reopening, the hotkey
  dead on non-Latin layouts and Caps Lock, and no way to close an uncontrolled modal.

---

## 1. DS public API, stories, tests

### Parts (`index.ts:1-11`, re-exported at `src/index.ts:864-885`)

| Part | Element / props | testid slot | data-slot |
| --- | --- | --- | --- |
| `SearchModal` | `<div class="contents">` wrapper around `Dialog.Root` (`SearchModal.tsx:52`); props `children`, `open?`, `onOpenChange?(open)`, `onQueryChange?(query)`, `data-testid` (`:8-13`). **No `defaultOpen`, no rest spread.** Hard-coded `closeOnEscape`, `closeOnInteractOutside`, `lazyMount`, `unmountOnExit` (`:53-60`) | root (`{base}`) | `search-modal` |
| `SearchModalTrigger` | Ark `Dialog.Trigger` (`<button>`), `asChild`, `value?: string` (an Ark multi-trigger leftover), button attrs spread (`SearchModalTrigger.tsx:6-13,23-31`) | `--trigger` | `search-modal-trigger` |
| `SearchModalContent` | `Portal` → `Dialog.Backdrop asChild <Overlay/>` + `Dialog.Positioner` (`fixed inset-0 z-[calc(var(--drawer-overlay-z-index)+1)] flex items-start justify-center pt-[10vh]`, `SearchModalContent.tsx:61`) → `Dialog.Content` with the div props, `ref`, and the list keydown (`:63-69`) | `--content` | `search-modal-content` |
| `SearchModalInput` | wrapper div + Search icon / `Loader` (`loading`) + `<input>` (rest props, `ref` merged, `value`/`onChange` owned, `autoComplete=off`, `SearchModalInput.tsx:36-47`) + Clear `<button tabIndex=-1 aria-label="Clear search">` while query (`:48-60`) + Close `<button tabIndex=-1 aria-label="Close"><Kbd>ESC</Kbd>` (`:62-70`) | `--input` (on the wrapper) | `search-modal-input` |
| `SearchModalBody` | `<div role="listbox">`, the list ref (`SearchModalBody.tsx:23-31`) | `--body` | `search-modal-body` |
| `SearchModalGroup` | `<div role="group">`, no `aria-labelledby` (`SearchModalGroup.tsx:19-27`) | `--group` | `search-modal-group` |
| `SearchModalGroupLabel` | `<div>` | `--group-label` | `search-modal-group-label` |
| `SearchModalItem` | `<button type=button>` or `asChild` (Radix `Slot`), `role="option"`, `aria-selected={active}`, `disabled`, `data-search-item=""`; props `onSelect?()`, `disabled`, `asChild`, `closeOnSelect` (default true) (`SearchModalItem.tsx:11-21,61-80`) | `--item` (the same for every item) | `search-modal-item` |
| `SearchModalEmpty` | `<div class="px-8 py-8">` | `--empty` | `search-modal-empty` |
| `SearchModalFooter` | `<div>`; default children: ↑ ↓ "to navigate", ↵ "to select" (`SearchModalFooter.tsx:30-50`) | `--footer` | `search-modal-footer` |
| `useSearchModalContext()` | **public hook**: `{ query, setQuery, activeIndex, setActiveIndex, close, getItems, inputRef, listRef }` (`SearchModalContext/types.ts:3-12`) | — | — |

Look (`classes.ts`): content `w-[560px] max-h-[70vh] bg-bg-surface-2 rounded-12 shadow-xl border … overflow-hidden flex flex-col`, plus enter/exit animations keyed on `data-[state=open|closed]` (300 ms in, 150 ms out, fade + slide 25%) (`classes.ts:4-19`). The item highlight is a **cva variant**, not a data attribute: `active: true → bg-states-primary-hover`, `false → hover:bg-states-primary-hover`; `disabled → opacity-50 cursor-not-allowed` (`classes.ts:25-47`). Backdrop is DS `Overlay` (`components/Overlay/Overlay.tsx:10-21`): `data-[state]` fade, `z-[calc(var(--drawer-overlay-z-index)+(var(--layer-index,0)*var(--drawer-level-ratio)))]`.

**DS CSS reads:** `data-state` on the content and the backdrop (animations), and `--layer-index` on the backdrop (z). Nothing else. The item highlight comes from a React prop, not from DOM attributes.

**Testid cascade:** `TestIdProvider value={testId}` at the root (`SearchModal.tsx:50`); every part calls `useTestId('<slot>')`. The root testid sits on a `display:contents` div, so `getByTestId('search')` is not visible to Playwright's visibility checks.

**Analytics** (metrics contract): the trigger, input, item and content spread consumer props onto the real node. Gaps: the **Clear** and **Close (ESC)** buttons are internal, closed targets: no props reach them and no `ANALYTICS_GAPS.md` exists. The root takes no rest props.

### Stories (`SearchModal.stories.tsx`)

8 stories: `Basic` (:212), `EmptyRecents` (:308), `SubList` (:397, a mock with no real back navigation), `ItemsAsLinks` (:467), `DisabledItems` (:515), `CloseOnSelectFalse` (:583), `Controlled` (:647, no trigger, opened by a button and the hotkey), `Scrollable` (:697, 30 items). All are controlled (`open` + `onOpenChange` + `onQueryChange`) and all start closed. Story defects the lab must not copy:
- `placeholder='……'` in a JSX attribute string renders the literal text `…` (:224, 318, 417, 477, 536, 600, 660, 717). **[probe]** confirmed: `placeholder=Search products, features, and more…`.
- A local wrapper `SearchTriggerButton` (:193-204) and inline arrows (`onSelect={() => toggleItem(item.id)}` :613, the Controlled `onClick={() => setOpen(true)}`) break the stories rules.
- `Basic` doesn't reset its own `query` on close, so the reopened list shows the old filter (see B4).

Other in-repo uses: `AppShell/story-content/_storySearchModal.tsx:55-176` (header search, resets the query in `onOpenChange`), `SearchModal.figma.ts`, `guidelines/foundations/layering.md:45` ("Never open SearchModal from inside a Drawer or Dialog. The backdrops cover the search box"), `:112` (z 41), `packages/claude-design/src/docs/consuming.ts:4` (`CONTROLLED_OPEN` lists SearchModal), `packages/mcp/src/tools/search-component.ts:66-67`.

### Tests

None: no `SearchModal*.test.tsx`, no `*.e2e.ts`, no snapshots. The lab twin's tests, the
`checkPattern` run and the probe below are the first behavior pins this component gets.

---

## 2. Runtime behavior today (Ark 5.39.2 / Zag 1.43.3)

### Dialog layer (Zag `@zag-js/dialog` `dialog.machine.mjs`, `dialog.connect.mjs`)

- **Props Zag derives:** `modal` true → `trapFocus`, `preventScroll`, `closeOnInteractOutside`; `closeOnEscape` true; `restoreFocus` true (machine `props()`).
- **Open effects** (`states.open.effects`): `trackDismissableElement` (`type:'dialog'`, `defer:true`, `pointerBlocking: modal`, `layerStyleTargets: [backdrop, positioner]`, trigger excluded), `trapFocus`, `preventScroll`, `hideContentBelow` (`ariaHidden([content], {defer:true})`, one frame later).
- **Controlled:** with `open` given, `CLOSE`/`TOGGLE` only call `onOpenChange({open})`, and the state follows the prop through `watch → CONTROLLED.OPEN/CLOSE`. DS forwards `({open}) → onOpenChange(open)` (`SearchModal.tsx:28-30`).
- **DOM [probe]:** content `data-scope=dialog data-part=content dir=ltr role=dialog id=dialog:<id>:content tabindex=-1 data-state=open aria-modal=true`. It has **no `aria-labelledby` and no `aria-label`**: no Title part is rendered, so the dialog has no name. The positioner carries `style="--layer-index:0; --nested-layer-count:0; --z-index:auto"`. Backdrop: `data-part=backdrop data-state=open`, z 40. Positioner z 41. Both are portaled to `<body>`. While open: `body[data-scroll-lock][data-inert]`, `style="overflow:hidden; pointer-events:none"`, `html` `--scrollbar-width: Npx` (`@zag-js/remove-scroll` `applyLock`, padding compensation when the scrollbar isn't overlay). Every body child except the portal and live regions gets `aria-hidden=true data-aria-hidden=""`.
- **Initial focus:** focus-trap `initialFocus = getInitialFocus(content)`, the first tabbable element, which is the `<input>` (Clear/Close are `tabIndex=-1`). **[probe]** activeElement is the input. `SearchModalContent`'s own rAF focus (`SearchModalContent.tsx:25-29`) is dead code: the component mounts while closed (only Ark's PresenceGate is lazy), so `inputRef` is null when the effect runs.
- **Tab:** the trap cycles over the **input and every item** (items are tabbable `<button>`/`<a>`). **[probe]** Tab from the input → "Ask Wally" button; Shift+Tab wraps to the last item.
- **Escape:** Zag's dismissable layer closes it whatever the query (`onOpenChange(false)`); focus goes back to the trigger. **[probe]** `activeElement` = `search--trigger`; the content unmounts about 190 ms after Escape (150 ms exit animation + frames). Without a trigger (the Controlled story, hotkey open), focus-trap returns focus to the element focused before opening (`setReturnFocus` fallback `el`).
- **Outside press:** pointerdown outside the content box closes it (the positioner covers the viewport but sits outside the content node). **[probe]** a click at (5,5) closed it. Body `pointer-events:none` blocks page hover and clicks while open.
- **Presence:** Ark `lazyMount` + `unmountOnExit`; `DialogContent` merges `presence.getPresenceProps()`, so while exiting `data-state=closed` and `hidden` is false until `animationend`. The backdrop has its own presence (200 ms fade).
- **z / nesting:** the backdrop z uses `--layer-index` set by Zag on the backdrop and the positioner; the positioner z is **fixed at 41** (`SearchModalContent.tsx:61`). Inside a Drawer or Dialog the backdrop goes to 60+ while the box stays at 41: the documented layering bug (`layering.md:45`).

### Hotkey (`SearchModal.tsx:36-47`)

A `document` `keydown` listener (bubble phase), installed on mount for every instance, opened or not:
`e.key === 'k' && (metaKey || ctrlKey)` → `preventDefault`, `onOpenChange(!open)`. It ignores `repeat`, `defaultPrevented`, Shift and Alt. **[probe]** Ctrl+K opens and Ctrl+K again closes (it also works with focus in the input); Ctrl+Shift+K opens; `key:'л' code:'KeyK'` (Cyrillic) **does not**; `key:'K'` (Caps Lock) **does not**. Two instances on a page (AppShell plus a page) both toggle. The listener only calls `onOpenChange`, so for an **uncontrolled** SearchModal the hotkey does nothing.

### List engine (hand-written)

- **State:** `query` ('' at start) and `activeIndex` (0 at start) in `SearchModalProvider` (`:18-19`). When `open` turns true, both reset (`:29-34`) and **`onQueryChange` is not called**. Typing calls `setQuery(v)`: `activeIndex = 0`, then `onQueryChange(v)` (`:36-40`). The query is not reset on close.
- **Items:** `getItems()` = `listRef.querySelectorAll('[data-search-item]:not([disabled])')` in DOM order (`:46-54`). Each item works out its own index **during render** from the DOM of the **previous commit** (`SearchModalItem.tsx:39-46`). A newly mounted item renders with `itemRef.current === null`, so it is never active on its first render, and nothing renders it again unless context changes.
- **Keys** (on `Dialog.Content`, `SearchModalContent.tsx:38-53`): ArrowDown/Up → `preventDefault`, ±1 **wrapping** over the enabled items, nothing when there are none. Enter (when `activeIndex >= 0`) → `preventDefault` and `items[activeIndex].click()`, a real click, so an `<a href>` navigates natively and the consumer `onClick` runs. No `isComposing` check. Home/End/PageUp/PageDown are left to the input. No typeahead.
- **Scrolling:** every `activeIndex` change runs `scrollIntoView({block:'nearest'})` (`:31-36`), including changes from hovering. **[probe]** Scrollable: ArrowUp from the start wraps to item 29 and scrolls the body to 574.
- **Pointer:** `onMouseEnter` → `setActiveIndex(ownIndex)` (`SearchModalItem.tsx:55-59`). There is no mouseleave clear. Click → `onClick` (consumer), `onSelect()`, then `close()` if `closeOnSelect` (`:48-53`). `close` = `onOpenChange(false)` only.
- **Disabled:** the native `disabled` attribute takes the item out of `getItems()` (skipped by the arrows, no hover highlight) and `handleClick` returns early. On `asChild <a>`, `disabled` is not a valid attribute and the native link **still navigates** on click.
- **ARIA [probe]:** input: no `role`, `aria-controls`, `aria-activedescendant` or `aria-expanded`. Body `role=listbox` with no name. Item `role=option aria-selected=<active>` with no `id`. Group `role=group` with no name. The highlight is never announced.

### Oracle bugs (named; the lab fixes each one unless §7 says keep)

| id | Bug | Evidence |
| --- | --- | --- |
| SM-B1 | **Invisible highlight.** On a keyboard open `activeIndex=0` but no row is shown highlighted (fresh items render before their refs attach). Enter still runs row 0, and the first ArrowDown shows row **1** | [probe] keyboard open: highlighted `[]`; Enter → `#nav-scanner`; ArrowDown → `[1]`. core-frontend `SearchWallarmHighlightReset.tsx` exists for this |
| SM-B2 | **Pointer steals the highlight on open**: rows mount under a resting cursor and get `mouseenter`. A keyboard scroll under a resting cursor does the same | [probe] mouse open: highlighted `[5]` (row under the click point) |
| SM-B3 | **Enter runs the highlighted row, not the focused one**: Tab moves DOM focus onto a row, and Enter (stopped on the content) clicks `items[activeIndex]` | [probe] focused `#nav-cloud-waf`, Enter navigated to `#nav-api-security` |
| SM-B4 | **Stale filter on reopen**: the internal query resets on open without `onQueryChange('')`, so a consumer that mirrors the query keeps the old filter under an empty input | [probe] Basic: reopened input `''`, 3 options (filtered by `sca`). AppShell story and core-frontend reset it themselves in `onOpenChange` |
| SM-B5 | **Hotkey misses non-Latin layouts and Caps Lock** (`e.key === 'k'`) | [probe] `л`/`KeyK` and `K` don't open. core-frontend `useSearchHotkeyLayoutFallback.ts` |
| SM-B6 | **Uncontrolled modal can't be closed by item select or the ESC button, or opened/closed by the hotkey** (all only call `onOpenChange`). No `defaultOpen` | `SearchModal.tsx:32-34,40`. `consuming.ts:4` treats it as controlled-only |
| SM-B7 | **Nameless dialog and listbox; highlight not exposed** (no combobox wiring) | [probe] attributes above |
| SM-B8 | **Disabled `asChild` link still navigates on click** | `SearchModalItem.tsx:49` returns without `preventDefault` |
| SM-B9 | **Index from the previous commit's DOM**: after a list change, a row's active state is one render stale until something renders it again | `SearchModalItem.tsx:39-46` |
| SM-B10 | **Hotkey auto-repeat toggles open/closed**; several instances all toggle | `SearchModal.tsx:37-42` |
| SM-B11 | **Enter during IME composition runs a row** | `SearchModalContent.tsx:49` |
| SM-B12 | **Positioner z fixed at 41**: inside a Drawer or Dialog the backdrop covers the box | `SearchModalContent.tsx:61`, `layering.md:45` |
| SM-B13 | Hover scrolls the list (`scrollIntoView` on pointer highlight) | `SearchModalContent.tsx:31-36` |

---

## 3. UI SDK equivalent (220c1a0)

- **`components/command/*`** (`command.ts` 485, `command-api.ts` 473, `command-parts.ts` 273), built on `foundation/lists/listbox-engine.ts`. It matches this model: focus stays in the input, the arrows move a highlight, and Enter runs it (`command.ts:1-7`). Options: `value/defaultValue/onValueChange` (the highlight), `query/defaultQuery/onQueryChange`, `pages`, `onAction`, `items`/`emptyItems`, `filter` (default `"fuzzy"`), `autoHighlight` (default true), `loop` (default true), `status`, `onLoadMore`, `announcement`, `controller` (`command.ts:186-290`). Item props: `value`, `label`, `keywords`, `disabled`, `shortcut`, `page`, `index`, `onSelect(event)` (`:292-320`). Parts: the input is the combobox field (`aria-autocomplete=list`, `aria-controls`, warns when it has no name) (`command-parts.ts:102-126`), and the list is `role=listbox aria-labelledby=<input>` with `pressKeepsFocus` (`:128-145`). Reasons: `list-navigation | item-hover | input-change | item-press | shortcut | back | escape-key | imperative` (`command.ts:47-56`).
- **`examples/components/command/react/dialog.tsx`**: the same composition as DS: `Dialog` + `DialogTrigger shortcut="mod+k"` + `DialogBackdrop` + `DialogContent` (+ `DialogTitle`) wrapping `Command`. Tests: `packages/core/test/command.test.ts` (460), `dialog.test.ts` (441), `shortcuts.test.ts` (334).
- **`foundation/platform/platform.ts:207-268`** `matchesKey`/`matchesShortcut`: letters match `event.key` first, then fall back to `event.code` **only when the typed character isn't a Latin letter or digit**, so Cyrillic and Caps-Lock-insensitive input work and Dvorak/Colemak aren't hijacked. That is exactly the rule core-frontend hand-wrote.
- **`foundation/popups/modal.ts`** (366): `lockScroll` (shared holders, gutter-aware, iOS touch guard) and `inertOutside` (`inert` on siblings, refcounted). **`popup-behavior.ts:59-79`**: Tab `trap` for modals. **`focus/press-keeps-focus.ts`**: `holdFocus` (pointerdown on a row keeps focus in the input).

**Portable:**
1. `matchesShortcut` + `ariaKeyshortcuts` + `isApple` → kernel `behaviors/shortcut.ts` (with test cases from `shortcuts.test.ts`).
2. The command keyboard and ARIA model (no filter, pages, pending or data API: DS has none) → a slim kernel `command` primitive.
3. `lockScroll` / `inertOutside` and the Tab trap → a kernel `modal` behavior for the Dialog twin. Parity note: Zag uses `aria-hidden` + body `pointer-events:none` + `data-inert`, not `inert`. See D3.
4. `holdFocus` → `pressKeepsFocus` on items.

**Not portable or not wanted:** the `filter`/ranking, `items` data API, `pages`, `pending`, `controller` (all additive, and DS filters in the consumer); UI SDK reason spelling `escape-key` (the kernel uses `escape`, conventions §4).

---

## 4. Kernel fit

| Need | Exists | Gap / proposal |
| --- | --- | --- |
| Layer stack, Escape, outside press | `behaviors/layers.ts` (presets `popover`/`tooltip`; capture-phase Escape; rAF outside dismiss; `--layer-index` on `element` only, `:203-207`) | Add preset **`dialog`** (modal: pointer blocking, outside press dismisses, Escape) and `styleTargets?: () => HTMLElement[]` so the backdrop and positioner get `--layer-index` the way Zag does (DS `Overlay` z reads it) |
| Focus trap | Popover has `proxyTab` (non-modal, `popoverPrimitive.ts:63-85`), `tabbables`, `initialFocus` (`:33-51`), `restoresFocus` (`:96-104`) | **`trapFocus(content)`** (Tab/Shift+Tab wrap inside; reuse `tabbables`) in a new `behaviors/modal.ts` |
| Scroll lock | — | **`lockScroll(doc)`**: refcounted, `body[data-scroll-lock]`, `overflow:hidden` + padding compensation, `--scrollbar-width` on `html` (Zag parity). Port UI SDK `modal.ts` `lockScroll` |
| Hide the rest of the page | — | **`hideOutside(keep[])`**: Zag parity is `aria-hidden` + `data-aria-hidden` on siblings up the tree, one frame later, skipping `[aria-live]`, plus body `pointer-events:none` + `data-inert` for pointer blocking. Or UI SDK `inertOutside` (stronger). D3 |
| Modal dialog primitive | `primitives/overlay.ts` (`whileOpen`, `contentUpdate` presence), popover primitive as the template | **`primitives/dialog/dialogPrimitive.ts`**: slots `root`, `trigger` (`aria-haspopup=dialog aria-expanded aria-controls data-state`), `backdrop` (`data-state`, present while open or mounted), `positioner` (no autoPosition), `content` (`role=dialog aria-modal=true tabIndex=-1 data-state`, `aria-labelledby`/`aria-describedby` from mounted title/description, else consumer `aria-label`), `title`, `description`, `close`. Options `open/defaultOpen/onOpenChange(open, details)`, `closeOnEscape`, `closeOnOutsidePress`, `initialFocus?`, `finalFocus?`. Reasons `trigger-press | close-press | escape | outside-press | imperative` (+ `shortcut`). Shared with the Dialog/Drawer twins |
| Listbox with focus kept in a field | `select` primitive does `aria-activedescendant` (`selectPrimitive.ts:1435-1452`, item `focus:'active-descendant'` `:1459`); `menu` likewise; `Focus` type has `'active-descendant'` (`kernel/types.ts:43`); `scrollToItem` (`behaviors/scrollToItem.ts`) | **`primitives/command/commandPrimitive.ts`**: slots `root`, `input` (`role=combobox aria-expanded=true aria-autocomplete=list aria-controls aria-activedescendant`; keys ArrowUp/Down/Enter, skip while `isComposing`), `list` (`role=listbox aria-labelledby=input`), `item` (`role=option`, `focus:'active-descendant'`, `id`, `aria-selected`+`data-highlighted`, `aria-disabled`+`data-disabled`, pointerdown keeps focus, pointer**move** highlights), `group` (`aria-labelledby` the mounted label, as listbox's `labelled`), `groupLabel`, `empty`. State `highlighted: string \| null`, `query`. Options `query/defaultQuery/onQueryChange`, `autoHighlight` (default true, DS parity), `loop` (true). Order from the mounted items (kernel `collections/collection.ts`), not from render-time DOM queries |
| Hotkey | — (`behaviors/keyboard.ts` is the visual keyboard inset) | **`behaviors/shortcut.ts`**: `matchesShortcut(event, 'mod+k')` ported from UI SDK, plus `bindShortcut(doc, shortcut, handler)` (skip `repeat`, `defaultPrevented`, `isComposing`) |
| Presence / exit animation | `behaviors/presence.ts`, `overlay.ts` `contentUpdate` | Reuse for the backdrop too (it has its own presence in Ark) |
| Portal | `react/Portal.tsx`, lab `Popover/usePortalContainer.ts` | Reuse. Move `usePortalContainer` to a shared lab spot when a second overlay needs it |
| Kernel reasons | `item-press`, `trigger-press`, `close-press`, `escape`, `outside-press`, `input-change`, `imperative`, `pointer`, `keyboard` exist | **New:** `shortcut` (UI SDK spelling), `clear-press`. A kernel-wide vocabulary decision (conventions §4) |
| ARIA checks | `testing/checkPattern` has `dialog` (modal: trap + `aria-modal`, `patternPopups.ts:265-361`) and `combobox` (an always-expanded input case is in `checkPattern.test.ts:318`) | Run `dialog` on the content and `combobox` on the input |

Third-party: each port gets the header line and a `packages/behaviors/THIRD_PARTY_NOTICES.md` entry (`shortcut.ts` ← `foundation/platform/platform.ts`; `modal.ts` ← `foundation/popups/modal.ts`, `popup-behavior.ts`; `commandPrimitive.ts` ← `components/command/command-api.ts`, `command-parts.ts`; `pressKeepsFocus` ← `foundation/focus/press-keeps-focus.ts`).

**Lab composition:** lab `SearchModal` = kernel `dialog` parts (`DialogRoot/Trigger/Backdrop/Positioner/Content` from `@wallarm-org/behaviors/react`) + kernel `command` parts + DS look-only components that don't reach Ark (`Overlay`, `Kbd`, `Loader`, `Text`, icons, `cn`; checked with grep: none import Ark), behaviors `Slot` in place of `@radix-ui/react-slot`, and behaviors `Portal` + `usePortalContainer` in place of `lib/portal/Portal` (which wraps Ark Portal). It does **not** compose the styled lab Dialog: different positioner and look. It shares only the primitive. Neither lab `Listbox` (roving focus) nor lab `Select`/`SelectSearchInput` fits.

---

## 5. Forward-looking public API (per `lab/API_CONVENTIONS.md`)

```tsx
<SearchModal                         // renders no element; testid via TestIdProvider (see S6)
  open? defaultOpen? onOpenChange?(open, SearchModalOpenChangeDetails)
  query? defaultQuery? onQueryChange?(query, SearchModalQueryChangeDetails)
  autoHighlight?: boolean            // default true = DS (Enter runs the first row); false = core-frontend
  data-testid?>
  <SearchModalTrigger asChild? …button props />
  <SearchModalContent aria-label?='Search' …div props, ref>   // dialog
    <SearchModalInput loading? …input props, ref />            // combobox; Clear + Close stay internal
    <SearchModalBody …>                                         // listbox
      <SearchModalGroup><SearchModalGroupLabel/>…</SearchModalGroup>
      <SearchModalItem value? disabled? closeOnSelect? asChild?
                       onSelect?(SearchModalItemSelectDetails /* { event } */) …button props />
      <SearchModalEmpty/>
    </SearchModalBody>
    <SearchModalFooter/>
  </SearchModalContent>
</SearchModal>
```

Types: `SearchModalOpenChangeDetails` / `SearchModalOpenChangeReason` = `'trigger-press' | 'shortcut' | 'escape' | 'outside-press' | 'close-press' | 'item-press'`; `SearchModalQueryChangeDetails` / `…Reason` = `'input-change' | 'clear-press' | 'imperative'` (the reset on open, D2); `SearchModalItemSelectDetails` (`{ event }`, conventions §2 action handler). No `SearchModalHighlightChange…` until a highlight triad is added (additive, deferred §0.1).

### Breaks vs DS and migrations (`search-modal-api`)

| # | Before → after | Codemod | Consumer uses (`~/Projects/wallarm`, excl. worktrees, dist, storybook-static) |
| --- | --- | --- | --- |
| S1 | `useSearchModalContext` removed (§12) | report each import, with recipes: `setActiveIndex(-1)` on query change → `<SearchModal autoHighlight={false}>`; `inputRef.current?.focus()` after a row press → delete (focus never leaves the input); `query` → the root's `query`/`onQueryChange`; `close()` → `open` state | **2 files**: core-frontend `SearchWallarmHighlightReset.tsx` (delete the component and its `<… key>` in `SearchWallarm.tsx`, add `autoHighlight={false}`), `SearchWallarmTenantSwitchItem.tsx` (drop the `inputRef` focus) |
| S2 | Rows leave the Tab order (`tabIndex=-1`, focus stays in the input; SM-B3). Tab in the dialog has nothing else to reach | report text only | behavior; core-frontend test `SearchWallarm.test.tsx` uses `fireEvent.keyDown(textbox, …)`, unaffected |
| S3 | `SearchModalTrigger value` loses the Ark multi-trigger meaning (stays a native button `value?: string`, as `hover-card-api` #2) | report non-string `value` | 0 |
| S4 | Ark DOM gone: `data-scope/data-part`, `dialog:<id>:*` ids, `dir`, inline `--nested-layer-count`, `--z-index`; `data-search-item` → `data-slot=search-modal-item` only; `aria-selected` stays, `data-highlighted` added | report `[data-scope=dialog]`, `[data-search-item]`, `dialog:` ids in CSS/tests | 0 found (core-frontend selects by role and `data-slot="top-header-search"` on its own Button) |
| S5 | behavior fixes SM-B1…B13 (list in `MIGRATION.md`); the hotkey now matches the physical K on non-Latin layouts and Caps Lock | report text only, recipe: delete local layout fallbacks | core-frontend `useSearchHotkeyLayoutFallback.ts` (delete it and its call in `SearchWallarm.tsx`; with both, Cyrillic Ctrl+K would toggle **twice** = no-op, so **the migration must flag it**) |
| S6 | Root testid: DS renders `<div class="contents" data-slot="search-modal" data-testid>`; lab renders no element (as lab Popover). `getByTestId('<base>')` finds nothing | report `getByTestId` on the base id | 0 found in consumers. Alternative: keep the `contents` div (parity, zero cost). **Decide (D6)** |
| — | Not breaking: `onOpenChange(open, details)` (extra arg), `onSelect(details)` (extra arg), `defaultOpen`, `query`/`defaultQuery`, `autoHighlight`, `value` on items, `aria-label` on content, `onQueryChange(q, details)` (extra arg) | — | `<SearchModal` 1 file (core-frontend `SearchWallarm.tsx`) |

Consumer census: core-frontend `apps/host/src/features/shell/components/ShellTopBar/SearchWallarm/`: 6 files import `@wallarm-org/design-system/SearchModal` (SearchWallarm, LinkItem (`asChild <a>`, consumer `onClick` + router), OrganizationItem (`disabled`), TenantSwitchItem (`closeOnSelect={false}`, context hook), HighlightReset (context hook), plus the fallback hook). No other repo imports it. core-frontend `apps/host/CLAUDE.md:51` documents the fallback and must be updated at the swap.

core-frontend behavior that must survive: Enter → `.click()` on the `<a>` (consumer `onClick` routes and plain href navigation stays), Cmd-click opens a new tab, the content `ref` callback cleanup fires after the exit (the Ask Wally hand-off: `SearchWallarm.tsx` `handleContentRef`), and focus goes back to the trigger on close.

---

## 6. Parity checks (Storybook :6007, DS story vs lab story)

Pair each DS story with a lab story of the same name under `Lab/SearchModal`, with fixed stories: no wrapper, named handlers, a real `…`, starting closed. Probe with the mouse parked at (1,1) unless the check is about the pointer.

1. **Look:** screenshot diff (lab `testing/lookParity`) of the open Basic, Scrollable, DisabledItems and EmptyRecents stories: content box 560 px, `max-h 70vh`, `pt 10vh`, radius, shadow, borders, input 48 px, Kbd ESC, footer, group spacing (`[&:not(:first-child)]:mt-4`), and a highlighted row (`bg-states-primary-hover`) after ArrowDown.
2. **Animation/presence:** the content gets `data-state=open` → `closed` on Escape; unmount after the exit (DS about 190 ms); backdrop fade 200 ms; computed z backdrop 40 / box 41 at the top level.
3. **Open paths:** trigger click, trigger Enter/Space, Ctrl+K and Meta+K toggle (DS parity), `key:'л' code:'KeyK'` and `key:'K'` (lab opens, DS doesn't: SM-B5), a held key (`repeat`) toggles once (SM-B10).
4. **Focus:** the input is focused after open (DS: one frame later); Tab and Shift+Tab stay on the input (lab) vs cycle the rows (DS: SM-B3/S2); focus goes back to the trigger on Escape, outside press and item select; with no trigger (Controlled), focus goes back to the opener button.
5. **Modal side effects:** `body[data-scroll-lock]`, `overflow:hidden`, `--scrollbar-width` on html, body `pointer-events:none`, siblings `aria-hidden=true` (one frame later), all removed after close. Nested lock refcount: open SearchModal over a lab Popover.
6. **Keys:** after a keyboard open, row 0 highlighted (lab, `autoHighlight`) vs none shown (DS: SM-B1); ArrowDown → row 1 and wraps at the ends (both); a disabled row is skipped (DisabledItems: DS `[2]` → `[0]`); Enter runs the highlighted row (ItemsAsLinks: `location.hash`); Enter during composition does nothing (lab); typing resets the highlight to the first row; Home/End move the caret.
7. **Pointer:** hovering a row highlights it; opening under a resting cursor doesn't (SM-B2); a click runs `onClick` → `onSelect` → close; with `closeOnSelect=false` (CloseOnSelectFalse) the dialog stays open and focus stays in the input; clicking a disabled `asChild` link doesn't navigate (SM-B8); clicking the backdrop or outside the box closes.
8. **Query:** Clear button empties it and refocuses the input; reopen after typing shows an empty input **and** the unfiltered list in Basic (SM-B4); `onQueryChange` payload log.
9. **Scroll:** Scrollable ArrowUp wraps to 29 and the body scrollTop matches DS (574 at the probe viewport); hovering doesn't scroll (lab, SM-B13).
10. **ARIA:** run `checkPattern(content, 'dialog')` and `checkPattern(input, 'combobox')` in unit tests; in the probe, the input `aria-activedescendant` = the highlighted row's id, the dialog has a name.
11. **Testids:** `search--trigger/content/input/body/group/group-label/item/empty/footer` are present on the same elements as DS.

---

## 7. Risks and decisions

| id | Decision | Recommendation |
| --- | --- | --- |
| D1 | `autoHighlight` default | **true**: it matches what DS *does* (Enter runs row 0, typing resets to 0) and UI SDK's default; the lab also *shows* it (fixes SM-B1). core-frontend opts out with `false` (S1). Same default for the keyboard and the pointer open |
| D2 | Query lifecycle: DS resets internally on open, silently | Uncontrolled `query` resets to `defaultQuery ?? ''` on each open; for a mirrored or controlled query, fire `onQueryChange('', {reason:'imperative'})` on open when it isn't empty. That fixes SM-B4 without consumer code. Alternative: reset on close. Same visible result, but the callback fires while exiting |
| D3 | How the rest of the page is hidden: Zag `aria-hidden` + body `pointer-events:none` vs UI SDK `inert` | **Zag parity** (aria-hidden + pointer blocking) for this step: probes compare DOM, and `inert` changes focus behavior for portaled third-party widgets. Decide once for the Dialog/Drawer twins; SearchModal follows |
| D4 | Build order: a SearchModal twin needs the kernel `dialog` primitive | Land `modal.ts` + `dialogPrimitive` with the Dialog twin first (or in the same step), then `command` + SearchModal. Don't build a SearchModal-private dialog |
| D5 | `command` primitive scope | Keyboard, ARIA, highlight and query only. **Skip** filter/ranking, data `items`, pages, pending, controller (DS has none; each is additive later). `ponytail:` note on the primitive |
| D6 | Root wrapper div (S6) | Keep the `display:contents` div with `data-slot`/`data-testid`: zero cost, no migration row. Drop it only if lab-wide policy says roots render nothing |
| D7 | Hotkey modifiers | Keep DS's "Meta **or** Ctrl on every platform" and add the UI SDK physical-key fallback; skip `repeat`. Not `mod+k` exact-modifier matching: that would stop Ctrl+K on Mac, an unlisted behavior change. A `shortcut` prop (and a way to disable it) is additive, so defer |
| D8 | Positioner z (SM-B12) | Fix: the positioner z also follows `--layer-index` (backdrop + 1). Cheap, and it removes a documented "Never". Update `layering.md` at the swap |
| D9 | Pointer highlight trigger (SM-B2) | Highlight on `pointermove`, not `mouseenter`/`pointerenter`, and never scroll on pointer (SM-B13), the same way the kernel select doesn't scroll on a pointer highlight |
| D10 | Row element | Keep `<button type=button tabIndex=-1 role=option>` (role allowed on button) so the look classes (`text-left no-underline`) and `asChild <a>` keep working; pointerdown `preventDefault` keeps focus in the input |
| D11 | Enter activation | Keep `.click()` on the highlighted row (not a synthetic `onSelect`). core-frontend's router `onClick` and native link navigation depend on it |
| D12 | Close/Clear analytics gap | Either export `SearchModalClear` / `SearchModalClose` parts (additive) or add `SearchModal/ANALYTICS_GAPS.md`. Recommend the doc now and parts later |
| R1 | No existing tests means the oracle is the stories + this probe only | Record the probe numbers in the step 10 measurements doc before building, and write lab unit tests for every row in §6 |
| R2 | Removing `useSearchModalContext` breaks core-frontend at the swap (2 files) | S1 recipe + a report in the migrator. The context hook is the only public escape hatch today |
| R3 | A double hotkey toggle when core-frontend keeps its fallback after the swap | Migration S5 must flag `code === 'KeyK'` keydown listeners next to `SearchModal` |
| R4 | The DS stories carry the `…` literal and the stale-filter bug, so story-vs-story diffs show them | Expected diffs; list them as SM-B4 and the story defects in the measurements doc, not as lab failures |
