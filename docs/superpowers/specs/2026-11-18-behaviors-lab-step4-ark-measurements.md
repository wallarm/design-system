# Behaviors Lab step 4: Ark menu measurements

Measured on the DS `Components/DropdownMenu` stories (`actions-dropdownmenu--basic`, `--context`,
`--with-checkbox-items`, `--with-radio-group`) in headless Chromium 1.63 against Storybook :6007,
Ark UI 5.39.2, Zag menu 1.43.3. Source citations are in
`node_modules/.pnpm/@zag-js+menu@1.43.3/node_modules/@zag-js/menu/dist/` (`menu.machine.mjs`,
`menu.connect.mjs`). "Probe" = Playwright run; "Zag" = source line; "DS test" = jsdom render.
Probe scripts live in the session scratchpad and are not committed. Timings measured through
Playwright carry about 10-60 ms of overhead; where Zag has a constant, the constant is the number.

## Rulings that depend on these numbers

- **R3 holds.** DOM focus sits on the menu content (`div[role=menu][tabindex=0]`) for every way of
  opening. The highlighted item is `aria-activedescendant` on the content plus `data-highlighted`
  on the item. Focus never moves to items. Probe: after Enter/Space/ArrowDown on the trigger,
  `document.activeElement` is the content and `aria-activedescendant` resolves to the highlighted item.
- **The menu is NOT modal.** No `inert`, no scroll lock (`body` overflow `visible`, `pointer-events`
  unset), the trigger keeps `pointer-events: auto`. Probe. The only Tab behaviour is a trap, below.
  Spec non-goal "modality" therefore costs nothing against Ark except Tab.
- **Contradiction with spec §5.2:** Escape inside a submenu closes the **whole chain**, not the top
  menu only. See "Escape".

## Opening and closing

| Item | Ark behaviour | How |
|---|---|---|
| Click trigger | Toggles. Opens with no highlight (`aria-activedescendant` absent, nothing `data-highlighted`). Second click closes. | probe |
| Enter on trigger | Opens, first item highlighted, focus on content. | probe |
| Space on trigger | Same as Enter. | probe |
| ArrowDown on trigger | Opens, first item highlighted. | probe |
| ArrowUp on trigger | Opens, **last** item highlighted. | probe |
| Trigger ARIA | `aria-haspopup="menu"`, `aria-expanded` false/true. No `aria-controls` while closed. | probe |
| Content ARIA | `role=menu`, `tabindex=0`. Disabled item: `aria-disabled="true"` and `data-disabled`. | probe |
| Context trigger | Right-click opens the menu at the pointer, the gutter (4) below it: content top = pointer y + 4, and pointer y - height - 4 when it flips up (Task 8 probe on the lab Context story, both halves scrolled to the same viewport point; this row first said "exactly at the pointer", which did not hold). Content left = pointer x - 4 in both Ark and the lab, `data-side=bottom`, `data-placement=bottom-start`. No highlight, focus on content. The trigger element has no `aria-haspopup` and no `aria-expanded`. | probe |
| Second right-click in the trigger area while open | The open menu does **not** move and stays open. After close, a new right-click opens at the new point. Zag prevents the dismiss for a context-menu press on any context trigger (`onPointerDownOutside`, l.620-626). | probe |
| Left click in the trigger area while open | Closes (outside press). | probe |
| Touch long-press | **700 ms** (`waitForLongPress`, machine l.560-563, `LONG_PRESS.OPEN`). A mouse probe cannot press it. | Zag |
| Escape (root) | Closes, focus returns to the trigger (`BUTTON`). For a context trigger focus ends on `BODY` (the area is not focusable). | probe |
| **Escape in a submenu** | Closes the **entire chain**; focus lands on the root trigger. Same whether the submenu was opened by keyboard or hover. Cause: `onEscapeKeyDown` calls `closeRootMenu` (machine l.611-614) after `preventDefault` of the layer dismissal. **Differs from spec §5.2** ("top menu only"); controller to rule. ArrowLeft is the one that closes only the submenu. | probe + Zag |
| Outside press | Closes the chain. Focus ends on the trigger (probe: `BUTTON`). `closeOnInteractOutside` gates it. | probe |
| Tab | **Trapped, menu stays open, focus does not move.** In a menu with no tabbable content `isValidTabEvent` is false and Tab is `preventDefault`ed (connect l.331-336). Shift+Tab same. With tabbables (an input) Tab moves between them and is prevented only at the first/last edge. Not a close. | probe + Zag |
| Select by click | Closes the whole chain (`closeRootMenu`). Focus afterwards is `BODY`, **not** the trigger. | probe |
| Select by Enter | Closes the whole chain, focus returns to the trigger. | probe |
| Focus matrix after select | open click + select click: `BODY`. open key + select click: `BODY`. open click + select Enter: trigger. open key + select Enter: trigger. So focus restores only when the select was a keyboard one. Zag: `restoreFocus = !event.detail.focusable` and the pointer path leaves focus where the click put it. **Probably an Ark gap**: a keyboard user is fine, a mouse user loses focus. Name it in the overview; whether to copy it is a controller ruling. | probe |
| Checkbox item, click / Space / Enter | Toggles `aria-checked`, menu **stays open**. This is the DS default (`closeOnSelect ?? false` in `DropdownMenuCheckboxItem`, not Zag's default of true). | probe + DS source |
| Radio item, click | Sets `aria-checked`, menu stays open (`DropdownMenuRadioItem`, `closeOnSelect ?? false`). Radio group renders `role=group`. Item roles `menuitemcheckbox` / `menuitemradio`. | probe |
| Zag default `closeOnSelect` | `true` (machine l.34). The DS passes `false` only for checkbox and radio items. | Zag |

## Moving inside a level

| Item | Ark behaviour | How |
|---|---|---|
| Arrows loop? | **No.** ArrowDown on the last item stays on it; ArrowUp on the first stays. `loopFocus: false` (machine l.37, DS does not override). | probe + Zag |
| Disabled items | Arrows skip them. ArrowUp from "Log out" lands on "Support", skipping disabled "API". A pointer hover does not highlight a disabled item (probe: `hl` stays empty). Click on a disabled item does nothing and the menu stays open. | probe |
| Home / End | First / last enabled item. | probe |
| Typeahead timeout | **350 ms** (`dom-query` typeahead default `timeout = 350`). Probe bracket: `s`,wait 340,`u` extends to "su" and goes to Support; wait 360 resets (`u` alone does nothing, stays on Settings). | probe + source `@zag-js/dom-query/dist/typeahead.mjs` l.6 |
| Typeahead, repeated letter | `s` goes to Settings, a fast second `s` goes to the next `s` item (Support), a third wraps back to Settings. After a pause the cycle restarts from the current item. (Single `g` twice stays on GitHub, only one match.) | probe |
| Space while typing ahead | Space is a typeahead character while `isTypingAhead`; otherwise it activates (acts as Enter). | Zag connect l.354-358 |
| Pointer highlight | Hover highlights the item under it (`data-highlighted` + `aria-activedescendant`). When the pointer leaves the content, the highlight **clears** (`ITEM_POINTERLEAVE` -> `clearHighlightedItem`, not for trigger items). A trigger item keeps its highlight while its submenu is open. | probe + Zag l.470 |
| Keyboard after hover | Arrows continue from the hovered item (hover GitHub, ArrowDown goes to Support). | probe |
| `highlightedValue` / `onHighlightChange` | Controlled via Zag `highlightedValue`; not probed beyond the DS story props. | Zag |

## Submenus

| Item | Ark behaviour | How |
|---|---|---|
| Hover open delay | **200 ms** (`waitForOpenDelay`, machine l.548-552). Probe 203 ms. | Zag + probe |
| Close delay | **100 ms** (`waitForCloseDelay`, l.554-558). Probe saw 140-270 ms through polling overhead. After the pointer leaves everything (to empty page): about 100 ms, root stays open. | Zag + probe |
| Hover open | Submenu opens with **no highlight inside it**; the trigger item stays `data-highlighted` in the parent. Focus moves to the submenu content. | probe |
| ArrowRight / Enter / Space on a trigger item | Each opens the submenu, **first item highlighted** ("Email"), focus on the submenu content; the parent trigger item keeps its highlight. | probe |
| ArrowLeft in a submenu | Closes only that submenu; focus returns to the parent content with `aria-activedescendant` on the trigger item. | probe |
| Select in a submenu | Closes the whole chain, focus to the root trigger (Enter). | probe |
| Trigger item ARIA | `aria-haspopup="menu"`, `aria-expanded` false/true. | probe |
| Safe area, shape | Zag `setIntentPolygon` (machine l.715-725): on every pointermove over the trigger item it stores a polygon whose apex is the pointer position (x shifted 5 px toward the parent, `bleed = rightSide ? -5 : 5`) and whose other vertices are the submenu rect corners facing the apex (`getElementPolygon(rect, placement)`). It is a triangle/quad from the pointer to the submenu's near edge. | Zag |
| Safe area, rules | Leaving the trigger item starts the 100 ms close timer and locks the parent's pointer routing (parent items do not highlight; hovering a sibling does not switch). While the pointer stays inside the polygon the submenu is kept; **a pointermove outside the polygon closes it at once** (`trackPointerMove`, l.633-642); entering the submenu cancels the timer (`MENU_POINTERENTER`). **The grace is bounded by the 100 ms timer**: the pointer must reach the submenu within about 100 ms of leaving the trigger item. | Zag + probe |
| Safe area, probes | Diagonal from the item centre across the sibling "New Team" into the submenu: open when the whole path took 58-167 ms (n=10, rest 0-9 ms; n=5, rest 0), **closed** at 175 ms and above (rest 12 ms x10, rest 20 ms x5, n=30). Starting at the item's right edge (no sibling crossed): stays open. Straight down onto the sibling: closes. Resting on the sibling then switches: after the 100 ms timer (probe 270 ms with polling). | probe |
| Placement | Submenu `data-side=right`, `data-placement=right-start`. Submenu left = trigger-item right edge minus 0.23 px: Zag's `setSubmenuPlacement` (machine l.670-674) forces `right-start` with gutter 0 on every submenu, so the DS gutter 4 never applies, top = trigger-item top minus 9 px (`offset.crossAxis -9`). Root: `data-side=bottom`, `data-placement=bottom-start`. | probe |
| Viewport edge | At a 300 px high viewport the root content is capped (`max-height: 124px`, `overflow-y: auto`, from `--available-height` in DS content) and stays `bottom`. A right-click at y=444 in an 800 px viewport flips to `data-side=top` with content top at 6 px (overflow padding 4 plus border). | probe |

## Look

| Item | Ark behaviour | How |
|---|---|---|
| `data-state` | `open` while open; `closed` while exiting. | probe |
| Exit animation | Content is `data-state=closed` and fades (opacity 0.89, 0.43, 0.15, 0.03, 0 at 30 ms steps) and is **gone after about 150 ms**. Enter animation `enter`, duration 0.15 s. Unmounted only after the animation (`lazyMount` + `unmountOnExit`). | probe |
| Stacking | Root content `z-index: 50`, submenu `70`. | probe |
| `DropdownMenuInput` focus | Input is focused on open in a real browser (Table settings menu: after Enter on the trigger the active element is the input). The DS test asserts the same. | probe (Table/SettingsMenu story) + DS test `still focuses a DropdownMenuInput` |
| Typing in the input | Letters fill the input and do **not** run typeahead (`isEditableElement(target)` return, connect l.379). | probe + Zag |
| Keys swallowed in the input | Everything in the key map is intercepted and `preventDefault`ed even when the target is the input: **Space is not typed** (typed "a b" gives value "ab"), ArrowLeft/ArrowRight, Home and End do not move the caret (caret stays at 2). Enter activates the highlighted item. This is Ark's behaviour; a text field in a menu cannot type a space. Whether to copy it is a controller ruling (it reads as an Ark bug). | probe + Zag connect l.345-366 |
| Arrows in the input | ArrowDown/ArrowUp move the highlight (`aria-activedescendant` Alpha -> Beta -> Alpha) while DOM focus stays on the input (`focusMenu` is a no-op when focus is already inside the content, machine l.750-760). Enter selects the highlighted item and closes. | DS-test-style jsdom render + Zag |

## Not measured

- A pointer press outside on another interactive element (does the press pass through).
- `closeOnInteractOutside={false}` and `closeOnSelect={false}` on the root (Zag props, covered by the DS tests).
- Right-to-left, link items (`navigate`), and touch input beyond the 700 ms constant.
