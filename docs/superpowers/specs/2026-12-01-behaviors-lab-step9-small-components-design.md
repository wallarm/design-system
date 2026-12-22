# Behaviors Lab, step 9: Pagination, Stepper, Avatar, Progress, HoverCard, InputOTP

Parent specs: steps 1–8. Their layout, story, gate, API, license, oracle-probe and no-Ark rules carry over unchanged. Step 8: `2026-11-30-behaviors-lab-step8-paging-search-find-design.md`.

Recon (session scratchpad, not in the repo): `step9-recon/{pagination,stepper,avatar,progress,hovercard,inputotp}.md`. Plans copy what they need. Each file's §5 is the probe checklist and §6 the open decisions; the rulings below settle them.

## 1. Intent

The goal of the whole effort is an Ark/Zag-free twin of every DS component, built on `packages/behaviors`, that behaves and looks 1:1 like the DS component it replaces. The DS component is the oracle. Any deviation is a named oracle bug.

The user's instruction for this round: "да делай все по порядку но пока не уберай текущие компоненты а скалдывай все новые в Lab, в моменте заменим просто". So:
- the six DS components stay untouched;
- every new twin lives in `packages/design-system/src/lab`;
- the swap happens later in one go and should be an import change.

## 2. What DS/Ark do today (the contract)

- **Pagination** (`components/Pagination`, Zag `pagination`).
  - Parts: `Pagination` (`nav`), `PaginationList` (`ul` > `li`, optional render prop), `PaginationItem` (`button`), `PaginationEllipsis` (`div aria-hidden` + icon), `PaginationPrevious`/`PaginationNext` (DS `Button` ghost), `PaginationPageSize` (DS Select). Also `usePaginationSizeContext` and `useClientPagination`.
  - Props: `count` (items), `page`/`defaultPage` (1), `pageSize`/`defaultPageSize` (10), `siblingCount`/`boundaryCount` (1), `onPageChange({page,pageSize})`, `onPageSizeChange({pageSize})`, `size`, `align`, `aria-label` ("Pagination"), `type`/`getPageUrl`.
  - Behavior:
    - `pages = ceil(count/pageSize)`, which can be 0.
    - The page is never clamped for display.
    - Steps are guarded and clamped.
    - A pageSize change resets an out-of-range page to 1 after commit. A count change does not.
  - Items: `aria-current="page"` + `data-selected`, labels "page N" / "last page, page N". Steps are labelled "previous page" / "next page" and get native `disabled` at the ends.
  - No keyboard model: every button is a native tab stop.
- **Stepper** (`components/Stepper`, Zag `steps`).
  - Parts: `ol` > `li` > `button` with `aria-current="step"`, all Ark tab ARIA stripped. Also indicator (NumericBadge), title and description (OverflowTooltip), separator (null on the last item), content (`role=group`, `hidden` unless current), and Prev/Next (native `disabled` at the clamped bounds).
  - Props: `count`, `step`/`defaultStep`, `onStepChange({step})`, `statusLabels`, `ids`.
  - Hooks: `useStepper`, `StepperRootProvider`, `useStepperContext`, `useStepperItemContext`.
  - The step is clamped on every read, with dev warns.
  - No arrow keys: every trigger is a tab stop.
- **Avatar** (`components/Avatar`, Zag `avatar`).
  - The only Ark part is the image load status (`loading|loaded|error`). Image and fallback stay mounted and toggle `hidden` + `data-state="visible|hidden"`.
  - With no `src`, it reports `error` on mount. A src change goes back to `loading`. Image removal gives `error` with no callback.
  - `onStatusChange({status})`.
  - Everything else is DS code: `as`/`asChild` root, conditional `role=img`, button attrs, an incoming `data-slot` that wins, `id` verbatim, and Ark-free `AvatarContent`, `AvatarOverlay` and `AgentItem`.
- **Progress** (`components/Progress`, Zag `progress`).
  - One component: `value` (`null` = indeterminate), `min`, `max`, `size`, `color`, `showLabel`.
  - `role=progressbar` sits on the track. Its name is the value text ("70%", "loading...").
  - The value is unclamped. With no `value` it shows midValue (50%). `complete` only when `value === max`. Numbers format as `en-US` percent.
  - An out-of-range value throws at mount.
  - The indeterminate sweep is global CSS keyed on `data-scope/part`.
- **HoverCard** (`components/HoverCard`, Zag `hover-card`).
  - Phases: `closed / opening / open / closing`.
  - Open: 600 ms after pointerenter or after any focus.
  - Close by pointer: 300 ms after leaving the trigger or the content, and re-entering either cancels it.
  - Close by blur: at once, only if the card was not pointer-opened.
  - Escape and outside press close only from `open`. Touch is ignored. Focus never enters the card (`tabindex=-1`).
  - Placement `bottom-start`, offset 12. Lazy mount, unmount on exit.
  - DS extras:
    - a 0 ms reopen while the card fades out, animated back from the exit frame;
    - `SuppressTooltipsContext` holds trigger-side tooltips closed;
    - `HoverCardTriggerSideContext` makes `AvatarName` drop its tooltip.
  - `onOpenChange(open)`.
- **InputOTP** (`components/InputOTP`, export `OTPInput`, Zag `pin-input`).
  - DOM: N real `textbox` inputs in groups, `—` separators, and a hidden input.
  - Value: `string[]`. `onValueChange`/`onValueComplete({value,valueAsString})`, `onValueInvalid({value,index})`.
  - DS defaults: `count 6`, `groupSize 2`, `placeholder ''`, `error` → `invalid`.
  - Focus:
    - moves on a microtask;
    - is clamped to the first empty cell;
    - the tab stop is derived from the value.
  - Keys:
    - Backspace and Delete splice the value;
    - End goes to the last filled cell;
    - ArrowRight is capped at the first empty cell.
  - Paste applies after one frame. An invalid paste (e.g. `12 34`) is rejected whole.
  - `pattern` is unanchored and tested on the whole string.
  - Analytics and test ids sit at wrapper level, on the root.

## 3. Goals

- **Kernel** (`packages/behaviors/src/primitives/<name>/`, each exported from `src/index.ts` and as React parts from `react/primitives.ts`, each with a primitive story in `lab/primitives/`):
  - **`pagination`** (UI SDK name).
    - Slots `root` (nav), `list` (ul), `item` (button, so its `data-slot` is the DS `pagination-item`), `previous`, `next`, `ellipsis`. There is no `li` slot: the lab `PaginationList` renders a plain `<li>`, as the DS does, because `attrs` may not set or clear `data-slot`.
    - Options `page`/`defaultPage`/`onPageChange`, `total`, `pageSize`/`defaultPageSize`/`onPageSizeChange`, `siblings`, `boundaries`.
    - API `getPage`, `getPageCount`, `setPage`, `next`, `previous`, `setPageSize`.
    - `paginationRange` is ported from UI SDK.
  - **`stepper`** (no UI SDK counterpart).
    - Slots `root`, `list`, `item`, `trigger`, `indicator`, `separator`, `content`, `prev-trigger`, `next-trigger`, which give the DS `data-slot`s 1:1.
    - `data-orientation="horizontal"` on root, list, item, trigger, content and separator, as Zag.
    - `controlled: ['step']`.
  - **`avatar`** (UI SDK name).
    - Slots `root: null`, `image`, `fallback`.
    - A `watchImage` bind (check at bind, native load and error, observer on `src`/`srcset`) and `onStatusChange`.
    - Ported from UI SDK `avatar.ts` + `image-status.ts`.
  - **`hoverCard`** (UI SDK name and options).
    - Name `hover-card`, so the slots are `hover-card-trigger`, `hover-card-positioner` and `hover-card-content`, as Ark.
    - Options `open`/`defaultOpen`/`onOpenChange`, `openDelay`, `closeDelay`, `positioning`.
    - Reasons `pointer | focus | escape | outside-press | imperative`.
    - Built on `pushLayer`, `autoPosition`, `overlay.ts` and `presence`. The timing is Zag's (R124).
  - **`otpInput`** (UI SDK name, Zag model).
    - Name `pin-input`; slots `root`, `control`, `input{index}`, `hidden-input` (kebab keys, so the `data-slot`s are `pin-input`, `pin-input-control`, `pin-input-input`). No `label` slot: the hidden input's focus handler moves focus to the tab-stop cell, which fixes O2 for any `<label for>` (R129).
    - Options and state as Zag `pin-input`.
  - **Kernel fix (R127):** an `asChild` part whose child is a component resolves its host tag from the bound element (one re-render after bind). The resolved tag decides `disabled` vs `aria-disabled`, and the tooltip trigger sets `type="button"` only on a `button` host.
  - No primitive for Progress (R123).
- **Lab** (`packages/design-system/src/lab/<DS folder name>/`: `Pagination`, `Stepper`, `Avatar`, `Progress`, `HoverCard`, `InputOTP`). Each holds:
  - parts with the DS export names, props, defaults and callback shapes (R115);
  - `index.ts`, with flat exports equal to the DS `index.ts`;
  - `API.md`, with a sketch, the named oracle bugs and a migration table, which should read "imports only";
  - `<Name>.test.tsx`, which ports every DS unit, a11y, testid and analytics case, plus `typeEquals` against the DS Props and `lookParity`;
  - `<Name>.stories.tsx`, titled `Behaviors Lab/Components/<Name>`, with one lab story per DS story above the DS half (`import * as ArkStories`).

  Shared lab changes:
  - Ark-free DS files (`classes.ts`, `constants.ts`, `types.ts`, contexts, `useClientPagination`, `AvatarContent`, `AvatarOverlay`, `AgentItem`, `HoverCardHeader`, `HoverCardAction`) are imported per file, never through a DS `index.ts`.
  - The lab Tooltip gains `SuppressTooltipsContext` (R126).
  - `lookParity` gains per-call extra attributes (`data-invalid`, `hidden`) (R130).
  - `lab/README.md` gets a widget row for each twin and its "Differs" bullets.
- **Probes** against :6007 run DS story vs lab story, following each recon file's §5 checklist. They are recorded in `2026-12-01-behaviors-lab-step9-measurements.md`.

## 4. Non-goals

- Removing, editing or re-exporting any of the six DS components, or their theme CSS (`theme/components/progress.css` stays).
- Retrofitting R115 onto lab twins from steps 1–8, whose callbacks still take `(value, details)`. That is decided at swap time.
- Pagination `type='link'` / `getPageUrl` (R118), first/last triggers, UI SDK `keepFocus`, `aria-disabled` steps.
- HoverCard bridge or safe area, multi-trigger / payload / controller, `disabled`, keyboard focus moving into the card, and closing on window blur.
- A kernel Meter, a Progress `aria-label` override, `prefers-reduced-motion` on the indeterminate sweep (OB-6: copied).
- An Avatar fallback `delay`, the UI SDK `idle` status, or UI SDK's keep-the-old-image behavior.
- UI SDK's single-input OTP model, paste normalising, and native constraint validation.
- `checkPattern` patterns for these widgets: there is no APG pattern. Unit tests and probes pin them, as for FileUpload.
- Committed e2e or screenshot baselines (R97).

## 5. Anti-goals

- Ark, Zag or `@tanstack/*` reachable from lab or behaviors code (`noArk.test.ts`), and no new runtime dependency.
- Any diff under `packages/design-system/src/components/**` or `src/theme/**`.
- A lab public API that makes the swap more than an import change, except for a named oracle bug.
- An unnamed deviation from the oracle in DOM, ARIA, keys, focus, timing or look.
- Inline `style` outside virtual geometry (R93). Progress width and OTP's hidden input use classes and CSS variables.
- Hand memoization (the DS OTP `useMemo` is not copied) and React Compiler bailouts.
- A new visual style with no DS source.

## 6. Decisions (from recon §6, numbered as rulings)

| Ruling | Decision | Cost if wrong |
|---|---|---|
| R115 | The lab component's public API equals the DS one: export names, parts, props, defaults and callback shapes (`onPageChange({page,pageSize})`, `onStepChange({step})`, `onStatusChange({status})`, `onOpenChange(open)`, `onValueChange({value,valueAsString})`). Details may gain extra keys (`reason`, `cancel()`). Primitives keep the kernel's `(value, details)`. The README "Callbacks" bullet notes the step 9 change. | Medium. Consumers would rewrite callbacks at the swap, or the earlier twins would need retrofitting. |
| R116 | Code is ported only for `paginationRange` and the avatar image status, each with the `// Ported from UI SDK …` header and a `THIRD_PARTY_NOTICES.md` entry. `stepper`, `hoverCard` and `otpInput` are written from Zag semantics; borrowed names are not code, so they carry no header. The local UI SDK clone is pruned, so re-clone 220c1a0 before porting. | Low. |
| R117 | Pagination keeps Zag semantics: pages = `ceil(total/pageSize)` (0 allowed, O4); the page is not clamped for `aria-current`/disabled; steps are guarded and clamped; the pageSize watch resets to 1 after commit, never on mount, and not on a count change (O5). Previous is disabled at `page === 1` exactly, as Zag (a controlled page below 1 leaves it enabled, and its press is a no-op through the `page > 1` guard); Next at `page >= pageCount`. The range is pinned equal to Zag by a committed, hard-coded grid fixture generated from Zag `getRange`. The kernel `item` slot (a button) is the DS `PaginationItem`; the `li` is plain lab markup. | Medium. Range or reset drift is a visible diff. |
| R118 | `type='link'` / `getPageUrl` are left out as oracle bug O1: the buttons get an inert `href`, and Prev/Next lose `type=button`. No consumer or story uses them. Real `<a href>` from UI SDK `getHref` comes later on request. | Low. A consumer that adds links at the swap gets a type error, not a silent bug. |
| R119 | Native `disabled` on Pagination and Stepper Prev/Next is copied, and so is focus dropping to `body` when they disable under the keyboard (Pagination O3, Stepper Q3). The fixed "previous page"/"next page" labels are copied (O2). All three are named in API.md as UI SDK `keepFocus`/`aria-disabled` follow-ups. | Low. |
| R120 | Not copied: dropped part `data-testid`s (Pagination O6; lab parts honour an override); root `id` eaten as the Zag scope and untyped root props (O7; the root takes `ComponentProps<'nav'>`). Progress forwards rest props to its root (new, additive). | Low. |
| R121 | Stepper. The raw step is stored and clamped on read (quirk Q1 copied). Trigger and content ids are computed in the lab and passed as consumer props, which avoids the kernel dev throw and lets a consumer `id` land with the DS warn. `ids` is kept and fully mapped: `root` and `list` set those DOM ids, and the root `id` prop seeds `baseId` (fallback `useId()`). `useStepper` returns a lab-typed object without Zag prop getters (no caller), but keeps the state reader `getItemState`. Trigger `data-state` = `index === step` (raw, as Zag), while `aria-current` = `index === current()` (clamped, as the DS). Prev/Next emit `disabled: atBound \|\| undefined`, so a consumer or child `disabled` still lands off the bound, as the DS folds it in. Dropped: `data-complete/current/incomplete`. Kept: `data-orientation="horizontal"`. Not copied: a child `type="submit"` that beats `type="button"` (Q2). A non-disableable asChild host (a `<div>`) for Prev/Next gains `aria-disabled` (named); a DS `Button` child resolves to `button` (R127) and gets native `disabled` only. | Medium. |
| R122 | Avatar. The primitive uses `root: null`. The lab root is hand-written, so an incoming `data-slot` wins (NavRail, FileUpload `self-start`, DS test `:252`). Zag status rules: initial `loading`, no `idle`; `src`/`srcset` change → `loading`, then the bind-time check runs again at once (Zag's `checkImageStatus` entry), so a removed `src` settles to `error` and a cached new image to `loaded`, each with a callback; no `src` → `error` + callback at mount; image removal (unbind microtask) → `error` with no callback; one callback per transition. Dropped: `dir="ltr"`. | High if the root were a kernel part: the FileUpload trigger would stretch. |
| R123 | Progress has no primitive (R62 precedent: no behavior). It is plain divs with Zag value semantics: midValue default, unclamped, "NaN%" at `min==max`, `complete` only at `value===max`, `en-US` percent, label as a sibling. Not copied: the mount throw on out-of-range (OB-1) and `data-value="NaN"` (OB-7). Width comes from `--progress-value`, and indeterminate from lab classes reusing the global `progress-indeterminate` keyframes. Dropped: `id`, `dir`, `data-max`, `--percent`. Kept: `data-orientation="horizontal"` on root, track and range. | Low. A Meter can extract a primitive later. |
| R124 | The HoverCard primitive is a Zag transcript: four phases, 600/300 ms, any focus opens, a pointer enter sets `pointer` in `closed`, `open` and `closing` (not in `opening`), blur closes only a non-pointer card, Escape/outside are ignored in `closing` (copied), no bridge, touch ignored. Reopen mid-exit is a 0 ms delay while `mounted && !open` in the primitive, flagged as `reopen: true` in the open-change details. The WAAPI reverse from the exit frame lives in the lab component. | High. The timing is the widget. |
| R125 | Zag's `onOpenChange(false)` for a card that never opened (a leave or blur during `opening`, H1) is not copied and is named. | Low. |
| R126 | The lab Tooltip gets `SuppressTooltipsContext`, the same rule as the DS one, without changing the tooltip's control mode (an open request is canceled and unreported; an open uncontrolled tooltip is closed imperatively, unreported; a controlled one renders `open={false}` without `onOpenChange` and shows again once unsuppressed if its `open` is still true, as the DS), so no controlled/uncontrolled warning fires, and `lab/Tooltip/API.md` and the README "not ported" lines are updated. The lab HoverCard provides the DS `HoverCardTriggerSideContext` file (Ark-free), so a DS `AvatarName` behaves as today. HoverCard `ids` is dropped (nest `TooltipTrigger asChild`, the Tooltip/Popover precedent; no consumer passes it). The lab `HoverCardTrigger` and `TooltipTrigger` always render their child under the child's own `data-slot` (possibly none), as Ark sets none. Lab stories give the portaled lab half distinct root testids. | Medium. |
| R127 | Kernel fix, made after a probe confirms Ark sets no `type` on an `<a>` (WithTooltip): an `asChild` part with a component child resolves its host tag from the bound element. The tooltip trigger emits `type="button"` only on a `button` host, and `disabled` maps by the resolved tag, so a DS `Button` child gets native `disabled` only (Pagination and Stepper Prev/Next). It runs first, before Pagination. | Medium. It changes earlier twins' markup on component children, toward Ark; the full L-gates catch it. |
| R128 | OTP keeps the Zag model: N inputs plus a hidden input (`sr-only`), `string[]`, microtask focus, paste after one frame, clamped focus, value-derived tab stop, splice on Backspace/Delete, unanchored whole-string `pattern`, whole-paste rejection, `onValueComplete` only on the transition into complete. Unit tests flush the microtask and the frame. | High. The DS e2e and per-cell CSS need N inputs. |
| R129 | OTP oracle bugs. The lab keeps `translations` (forwarded) and `id` (root `id` verbatim, named: the DS root is `pin-input:${id}` and cells `pin-input:${id}:${i}`), and omits `dir` from the root div props (R5). Not copied: O1, the Field's `invalid` ignored (lab: `error ?? field.invalid`); O2, a label click focusing the hidden input (lab: `for` unchanged; the hidden input's focus handler moves focus on a microtask to the tab-stop cell, `min(filled, count-1)`); O4, `readOnly` not blocking Backspace/Delete/paste (confirmed in Zag source: the machine never reads it). Copied and named: O3, the description on the aria-hidden hidden input. Analytics stay at wrapper level with `ANALYTICS_GAPS.md` (R71). | Low–medium. |
| R130 | `lookParity` takes extra attributes per call (`data-invalid` for OTP, `hidden` for Avatar). `LOOK_ATTRS` is unchanged for existing widgets. | Low. |
| R131 | Order: the R127 kernel fix first, then Pagination, Stepper, Avatar, Progress, HoverCard, InputOTP, as listed. Each is self-contained, ships with green gates, and is probed before the next. HoverCard reuses lab Avatar stories, so it comes after Avatar. | Low. |

## 7. Constraints

Everything in steps 1–8 applies:
- the lab layout and the `index.ts`/`API.md`/test/story set per widget;
- `noArk.test.ts`;
- React Compiler with 0 bailouts;
- `data-testid` locators only;
- probes against Storybook :6007 with headless playwright-core, using scripts in the scratchpad, never committed (R97).

Stories: overlays start closed, no wrapper components, no inline arrow callbacks in JSX (named handlers at module scope or before `return`). The DS story halves are embedded as they are. Every file with ported code starts with `// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.` and gets a `packages/behaviors/THIRD_PARTY_NOTICES.md` entry. No figma URLs.
