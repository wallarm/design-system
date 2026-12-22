# Step 10 recon: Toast (+ NotificationCenter interplay)

Read-only recon, 2026-12-01, branch `ispashkov/feat-behaviors`. Paths: `DS/` = `packages/design-system/src/components/Toast/`,
`ZAG/` = `node_modules/.pnpm/@zag-js+toast@1.43.3/node_modules/@zag-js/toast/dist/`,
`ARK/` = `node_modules/.pnpm/@ark-ui+react@5.39.2_.../node_modules/@ark-ui/react/dist/components/toast/`,
`SDK/` = the UI SDK clone `packages/core/src/components/toast/`, `K/` = `packages/behaviors/src/`.

TL;DR: Toast is a store-plus-region widget, not a layer. The kernel has none of the pieces: no
toast queue, timers, region primitive, layer "branch" (persistent layer) or hotkey. UI SDK has all
of them in about 2.2k lines (`toaster.ts`, `toast-timers.ts`, `toast-api.ts`, `toast-dom.ts`). Its
queue and timers port almost as they are. Its region does not, because the look is zag's
CSS-variable stacking math, which DS CSS reads directly (`--x/--y/--scale/--z-index/--height/--opacity`,
`data-first`, `data-stack`, `data-state`, `nth-child`). Swipe-to-dismiss, `promise()`, assertive
announcements and pending actions are **not** in the oracle, so they are skipped (additive later).
The API break worth making is a smaller imperative surface (`toaster` = create/update/dismiss/isVisible,
`useToast()` returns that same object), with drops that zero or one consumers use. Consumers lean on
`[data-scope="toast"]` (4 code sites + 3 e2e locators) to stop outside-press dismissal. The kernel
should do that itself with a persistent-layer branch.

---

## 1. DS public API today

### Exports
- Subpath `@wallarm-org/design-system/Toast` (`DS/index.ts:1-10`): `Toast`, `ToastActions`, `Toaster`, `toaster`,
  `useToast`, types `CreateToastOptions`, `UpdateToastOptions`, `DismissToastOptions`, `UseToastReturn`.
- Root index (`src/index.ts:1107`): only `Toast, ToastActions, Toaster, toaster`. `useToast` is **not** exported
  from the root, only from the subpath (all 77 consumer imports use the subpath).
- `ToastCreateOptions` / `TypedToaster` / `ToastOptions` / `ToastData` are declared but not re-exported by `index.ts`
  (`DS/Toaster.tsx:18-36`, `DS/Toast.tsx:59-78`).

### Store: `toaster` (`DS/Toaster.tsx:56-112`)
- One module singleton, `createToaster({ overlap: true, gap: 12 })` (`DS/Toaster.tsx:61-64`). Zag defaults fill the
  rest (`ZAG/toast.store.mjs:26-35`): `placement: 'bottom'`, `max: 24`, `offsets: '1rem'`, `hotkey: ['altKey','KeyT']`,
  `removeDelay: 200`, `pauseOnPageIdle: true`.
- `TypedToaster` = all of Ark's `CreateToasterReturn` (`attrs, subscribe, create, update, remove, dismiss, error,
  success, info, warning, loading, getVisibleToasts, getCount, promise, pause, resume, isVisible, isDismissed, expand,
  collapse`) + `__arkToaster` (`DS/Toaster.tsx:29-36`, spread at `:67-68`).
- `create(options)` (`:72-89`) injects `duration` = `options.duration ?? (resolveToastVariant(...) === 'extended' ? 10000 : 5000)`
  and, for `type: 'default'` only, a `priority` (6/8) to dodge zag's `priorities['default']` crash (`:38-59`).
- `update(id, options)` (`:94-111`) = zag `create({ id, ...data })` (`ZAG/toast.store.mjs:175-177`), with the same
  `'default'` priority patch. It does **not** inject a duration (comment `:89-93`): an update that adds a description
  reflows to extended but keeps the 5 s timer.
- `useToast()` (`DS/useToast.ts:21-29`): `{ create, update({ id, ...opts }), dismiss({ id }?) }`, a second spelling
  of the same store with a different `update`/`dismiss` shape.

### Options (`DS/Toast.tsx:59-67`, `DS/Toaster.tsx:18-27`)
`title?: string`, `description?: string`, `type?: 'success'|'error'|'warning'|'info'|'loading'|'default'`,
`actions?: ReactNode`, `icon?: ReactNode`, `variant?: 'extended'|'simple'`, `closable?: boolean` (default true),
`duration?: number`, `id?: string` (upsert), `priority?: 1..8` (zag internal).

### Render (`DS/Toast.tsx:91-200`, `DS/Toaster.tsx:114-152`)
- `Toaster` = `ArkUiPortal` > `ArkToaster` region with a long class string (`DS/Toaster.tsx:129-147`). Region:
  `fixed bottom-0 right-0 !z-(--toast-z-index) flex flex-col gap-12 p-24 max-w-[560px] mx-auto` (`:131`).
  `--toast-z-index: 900` (`src/theme/components/toast.css:7`), above drawers/dialogs and below tooltips (1000).
- The per-toast look is driven by zag CSS vars on `[data-scope=toast][data-part=root]` (`:133`): `translate: var(--x) var(--y)`,
  `scale: var(--scale)`, `z-index: var(--z-index)`, `height: var(--height)`, `opacity: var(--opacity)`.
- Transitions: open 300 ms ease on translate/scale/opacity/height/box-shadow (`:135`); `[data-state=closed]` 150 ms on
  translate/scale/opacity (`:136`).
- **Max visible = 3 is CSS only**: `:nth-child(n+4)` gets `display:none` (`:138`). Hidden toasts keep counting down.
- Veil `::after` (`:140-145`): collapsed (`:not([data-stack])`) non-first toasts get a white 50% veil, the 2nd one 20%.
- `Toast` root (`DS/Toast.tsx:151-155`): `ArkToast.Root`, `data-testid={toast.id}`, cva `toastVariants`
  (`:15-27`: `min-w-[256px] max-w-[560px] rounded-16 bg-component-toast-bg p-12 pl-16 shadow-lg`, simple = row, extended = col).
- Icon (`:97-140`): the type map gives success CircleCheck, error OctagonAlert, warning TriangleAlert, info Info (`:30-49`).
  `loading` is a `Loader type='sonner'` and `default` has none. A custom `icon` is cloned with `size='lg'` and gets the type's color
  class unless its className already contains `'text-'` (`:114`, a substring test, so `text-sm` counts as a color).
- Title (`DS/ToastTitle.tsx`): `Text sm medium`, clamp 1 line (simple) or 2 lines (extended), inside an OverflowTooltip.
  Description (`DS/ToastDescription.tsx`): `Text sm secondary-alt`, clamp 4, OverflowTooltip. Description renders only if extended (`DS/Toast.tsx:171`).
- Close (`DS/ToastClose.tsx`): `ArkToast.CloseTrigger asChild` > ghost small `neutral-alt` `Button aria-label='Close'`, wrapped in
  a DS `Tooltip` "Close". Ark's own label "Dismiss notification" is overridden by the DS prop.
- Progress (`DS/ToastProgress.tsx`): rAF loop, width 0→100 % over `duration`. It pauses while the root has `data-paused`
  (`:16-19`). Not rendered for `loading` (`DS/Toast.tsx:184-193`).
- `resolveToastVariant` (`DS/Toast.tsx:212-216`): a description forces `extended`.

### testid cascade and analytics
- Root `data-testid = toast.id` and a `TestIdProvider` with the id (`DS/Toast.tsx:153,156`). Slots: `{id}--icon`, `--title`,
  `--description`, `--actions`, `--close`. The default id is `toast:<uuid>` (`ZAG/toast.store.mjs:70`), so the testids
  only make sense with a caller-given `id`.
- Analytics: actions are consumer ReactNodes, so their attributes land on the real buttons. The close button is
  auto-rendered with no forwarding seam, which is a closed-target gap. `docs/metrics/` has no mention of Toast and there is
  no `ANALYTICS_GAPS.md`. This needs documenting at the swap.

### Stories (`DS/Toast.stories.tsx`, title `Messaging/Toast`)
Basic, WithNestedOverlays, UpdateLoadingToSuccess, DescriptionKeepsExtended, SimpleWithActions,
ExtendedWithActions, LongText, WithoutCloseButton, CustomIcon, CustomIconColors. Each has a "timed" row and a
"static — no timer" row (`STATIC_DURATION = Number.MAX_SAFE_INTEGER`, `:55`). The region is mounted once by
`.storybook/preview.tsx:10-26,132` (`SingletonToaster`). Note that `Copyable/stories/ClickToCopy.stories.tsx:68-75` mounts
a **second** `<Toaster />` on the same store, so every toast in those stories renders twice and two regions
share id `toast-group:bottom` (oracle story bug **O9**).

Other in-repo users: `guidelines/patterns/{feedback-toasts,create-edit-forms,settings-page}.stories.tsx`
(`useToast`), `Copyable` stories (`toaster.create`), `Toast.figma.ts` (example `duration: Infinity`).

### Unit tests
None. `DS/` has no `*.test.tsx`.

### E2E (`DS/Toast.e2e.ts`, `DS/ToastTheme.e2e.ts`)
Locator `[data-scope="toast"][data-part="root"]` (`Toast.e2e.ts:17`). It uses `data-scope` rather than `data-testid`, so it
must change for the lab twin. Scenarios:
1. View × 6 types: static toast, screenshot, then close via the "Close" button and expect it hidden.
2. Update loading→success: screenshot.
3. Description keeps extended: `getByTestId(/description$/)` visible / count 0, then screenshot.
4. Simple with 1 or 2 actions: buttons enabled, then screenshot. 5. Extended with 1 or 2 actions: same.
6. Long text simple / extended: screenshot. 7. Custom icon own color / without color: screenshot.
8. Close button keyboard: focus Close, Enter, toast hidden.
9. Non-closable: 0 buttons in toast, screenshot.
10. Nested overlays: open Drawer, fire toast, `elementFromPoint` at the toast center is inside the toast. Then open a nested
    Dialog, fire again, expect 2 toasts and the front one on top.
11. Theme (`ToastTheme.e2e.ts`): light/dark × default/loading, the custom icon color equals the title color. Info icon
    `rgb(21,93,252)` dark / `rgb(81,162,255)` light. Own color `rgb(173,70,255)`.

## 2. Runtime behavior Ark/Zag gives today (the oracle)

### Store (`ZAG/toast.store.mjs`)
- `create` (`:69-93`): id `toast:${uuid()}`. An existing id is a shallow-merge update (publish `{...toast, ...data}`). A new one
  gets `type: 'info'` by default (`:83`), so **an omitted `type` renders the Info icon**, while an explicit `type: undefined`
  overrides it and renders no icon (`DS/Toast.tsx:98`) (**O5**). New toasts are `unshift`ed (newest first). Past
  `max` (24) they queue, sorted by priority (`:50-68`).
- `remove(id?)` (`:94-108`): synchronous removal with no animation. With no id it clears everything and the queue.
- `dismiss(id?)` (`:200-209`): publishes `message: 'DISMISS'` → the toast machine runs dismissing → after `removeDelay` (200 ms)
  `REMOVE` → `store.remove`.
- `update(id, data)` = `create({ id, ...data })` (`:175-177`). On an id that is **no longer present** it creates a fresh
  toast (late updates resurrect: **O7**). During the 200 ms dismissing window it merges into a toast that is already
  leaving, so the update is lost.
- `isVisible(id)`: not dismissed and present. `pause/resume(id?)` publish `PAUSE`/`RESUME` messages.
  `expand/collapse` flip `stacked` on every toast.
- `promise()` exists (`:134-174`). DS never documents it and consumers make 0 calls.

### Group (region) machine (`ZAG/toast-group.machine.mjs`, `ZAG/toast-group.connect.mjs`)
- Initial state `overlap` (DS `overlap: true`) (`:18-20`). `overlap`→`stack` on `REGION.POINTER_ENTER` or `REGION.FOCUS`, with pause
  and expand (`:79-93`). `stack`→`overlap` on pointer leave, with resume and collapse (`:65-75`). `REGION.BLUR`: if the pointer is out,
  collapse, resume and restore focus (`:39-52`). `collapsedIfEmpty` (`:213-216`) re-collapses at ≤1 toast.
- Hotkey (`:148-156`): document **capture** `keydown`; `altKey` + `code === 'KeyT'` → `focusRegionEl` (microtask, `:184-188`).
  The region has `tabIndex -1`.
- **Page idle** (`:157-165`) sends `PAUSE_ALL` / `RESUME_ALL`, and **no state handles them** (grep shows the only hit is `:163`), so
  `pauseOnPageIdle` is a no-op in 1.43.3 (**O2**). Timers run while the tab is hidden.
- Dismissable branch (`:166-180`): while toasts exist, the region is a zag `trackDismissableBranch`, so pointer or focus
  inside a toast does not dismiss open Ark popovers, dialogs or drawers (`@zag-js/dismissable/dist/dismissable-layer.mjs:32,43`).
  Escape is **not** branch-aware: the topmost layer's capture listener takes it first (`dismissable-layer.mjs:52-58`,
  `escape-keydown.mjs:9`).
- Focus restore (`:223-255`): on region focus it remembers `relatedTarget`. Focus is restored there when focus leaves
  with the pointer out, or when the pointer leaves after focus already left. Example: click a toast's Close with the mouse,
  move the pointer away, and focus jumps back to the element focused before. (Oracle behavior to keep.)
- `TOAST.REMOVE` → `ignoreMouseEventsTemporarily` (one `AnimationFrame`, `:203-205,256-258`), so the layout shift on
  removal doesn't fire leave/enter.
- Region props (`toast-group.connect.mjs:17-59`): `data-scope="toast" data-part="group"`, `role="region"`,
  `tabIndex -1`, `aria-label="Notifications, bottom (altKey+T)"` (the hotkey label is computed raw, `:20`, **O3**),
  `aria-live="polite"`, `aria-relevant="additions text"`, `aria-atomic="false"`, `id="toast-group:bottom"`,
  `data-placement/side/align`, mouse enter/move/leave plus focus/blur handlers.
- Region style (`ZAG/toast.utils.mjs:13-56`, bottom placement): `position: fixed`, `display:flex; flex-direction:column;
  align-items:center`, `pointer-events: none` when empty, `--gap: 12px`, `--first-height`,
  `--viewport-offset-*: 1rem`, `bottom: max(env(safe-area-inset-bottom,0px), 1rem)`,
  `inset-inline-start/end: calc(env(safe-area-inset-left|right,0px) + 1rem)`, `z-index: MAX_Z_INDEX` (DS beats it with `!z`).
  **Inline wins over DS `bottom-0 right-0`**. The net geometry: bottom 16 px; left and right 16 px with `max-w-560 mx-auto`
  give a centred 560 px column. Toasts are `position:absolute; bottom:0` against the region's padding box, so the `p-24`
  only grows the hover/pause box (48 px tall) and does **not** offset the toasts. They centre horizontally through the flex static
  position, with shrink-to-fit width clamped 256–560.

### Toast machine (`ZAG/toast.machine.mjs`)
- Duration (`ZAG/toast.utils.mjs:3-12`): `duration ?? {success:2000, loading:Infinity, else 5000}`. DS always passes
  5000/10000, so success's 2 s never applies. Persistence = `type === 'loading' || duration === Infinity` → state
  `visible:persist` (tag `paused`, so the root gets `data-paused` and the progress bar stops) (`:18-21,66,101-112`).
- `waitForDuration` uses `setRafTimeout(remainingTime)` (`:141-146`). It is rAF/Date based, so **`Number.MAX_SAFE_INTEGER` works**
  (a plain `setTimeout` above 2^31−1 fires at once; see Risk R1).
- `PAUSE` (`:121-124`) → `visible:persist` + `syncRemainingTime` (elapsed since `closeTimerStartTime`). `RESUME` (`:102-107`)
  is guarded `not isLoadingType` → `visible` + `setCloseTimer`. **Paused time is kept, not reset.**
- Watch (`:69-77`): a `type` or `duration` change → `UPDATE` → `resetCloseTimer` (full duration again) and goes through
  `visible:updating` for one tick. A content-only update (title, description) does **not** restart the timer, and neither
  does `create` with an existing id and the same type and duration. A repeated "Copied" toast does not extend.
- Dismissing (`:126-131`): entry `invokeOnDismiss`, `waitForRemoveDelay` 200 ms (`:135-140`) → `REMOVE` → parent `TOAST.REMOVE`.
  The DS close transition is 150 ms, inside the 200 ms window. Exit is a **CSS transition**, not an animation.
- Heights: `measureHeight` on entry (microtask, `height:auto` then `offsetHeight`) and a `MutationObserver` (childList,
  subtree, characterData) after one rAF (`:152-171,190-198`). `heights` are kept in the parent, newest first.
- `setMounted` after one rAF (`:180-184`) gives `data-mounted` and flips `--y`/`--opacity` (the enter slide).

### Toast DOM (`ZAG/toast.connect.mjs:46-79`, `ARK/toast-root.js`)
- Root attributes: `data-scope="toast" data-part="root"`, `id="toast:<toastId>"`, `data-state="open"|"closed"`,
  `data-type`, `data-placement`, `data-side`, `data-align`, `data-mounted`, `data-paused`, `data-first` (index 0),
  `data-sibling`, `data-stack` (expanded), `data-overlap` (collapsed), `role="status"`, `aria-atomic="true"`,
  `tabIndex=0`. **`aria-labelledby` / `aria-describedby` point to `toast:<id>:title` / `:description` ids that DS never renders**,
  because it uses `Text`, not `ArkToast.Title`/`Description`. The references dangle (**O1**).
- Escape on the focused root (bubbling `onKeyDown`, `:72-77`) dismisses unless `defaultPrevented`, **even when
  `closable: false`** (**O4**).
- Ark wraps children in two ghost divs (`ARK/toast-root.js`). `ghost-before` is absolute, `inset:0; scale:1 2`, with pointer-events
  only while closing and height `calc(--initial-height + 80%)` for a closing front toast. `ghost-after` is absolute
  `bottom:100%; height: calc(var(--gap) + 2px)`, the hover bridge across the gap (`ZAG/toast.utils.mjs:149-172`).
- Inline style per toast (`ZAG/toast.utils.mjs:57-148`): `position:absolute; pointer-events:auto; bottom:0`,
  `--opacity`, `--remove-delay`, `--duration` (MAX_SAFE for loading), `--initial-height`, `--offset`
  (`heightIndex*gap + heightBefore`), `--index`, `--z-index` (`count - index`), `--lift-amount`, `--sign:1`, `--lift:-1`,
  `--y`, `--x:0`. Mounted → `--y:0; --opacity:1`. Stacked → `--y: calc(--lift * --offset)`, `--height: --initial-height`.
  Collapsed sibling → `--base-scale: var(--index) * 0.05 + 1` and `--scale: calc(-1 * var(--base-scale))`. Token
  substitution makes this `1 - 0.05*index`, not a negative scale. `--y: calc(--lift-amount * --index)`, which lifts by
  12 px per index, and `--height: --first-height`. Closing: `--opacity:0`, `pointer-events:none`, front `--y: calc(--lift * -100%)`,
  collapsed sibling `--y: calc(--sign * 40%)`, stacked sibling `--y: offset - 100%`.
- Close trigger (`:112-121`): `type=button`, `aria-label` (overridden to "Close"), click → `DISMISS {src:'user'}`.

### What the oracle does NOT do
No swipe (no pointer handlers on the root). No per-type assertive announcement (all polite via the region live attrs). No
window-blur pause. No queue-aware max-visible (CSS hides the 4th+ while its timer runs: **O6**). No action auto-dismiss
(DS actions are free ReactNode; `ArkToast.ActionTrigger` is unused). No `onDismiss`/status callback exposed.

### Oracle bugs (named; each fix is a logged deviation)
| id | Bug | Recommendation |
| --- | --- | --- |
| O1 | root `aria-labelledby/-describedby` → ids never rendered (`ZAG/toast.connect.mjs:70-71` vs `DS/ToastTitle.tsx`) | fix: give title/description real ids |
| O2 | page hidden never pauses (`PAUSE_ALL` unhandled, `ZAG/toast-group.machine.mjs:163`) | fix: pause on `visibilitychange` hidden (intended default) |
| O3 | region label "Notifications, bottom (altKey+T)" | fix: "Notifications" + `aria-keyshortcuts="Alt+T"` |
| O4 | Escape dismisses a `closable:false` toast | fix: Escape respects `closable` |
| O5 | omitted `type` → Info icon; explicit `undefined` → no icon | keep `info` as the default (parity), normalize `undefined` to it |
| O6 | 4th+ toasts hidden by CSS still expire unseen | decide (D3): queue them with timers stopped (UI SDK) or keep |
| O7 | `update` after close resurrects the toast | keep (upsert is the documented DS contract) and document it |
| O8 | `ToastProgress` keeps `elapsedRef` across a `duration` change while zag restarts the timer (`DS/ToastProgress.tsx:10,21-40`) | fix: restart the bar on every timer restart |
| O9 | ClickToCopy stories mount a 2nd `Toaster` → every toast doubled | lab: one region per toaster (second mount renders nothing); DS story stays |
| O10 | custom-icon color check `className.includes('text-')` (`DS/Toast.tsx:114`) | keep (look parity); note |

## 3. UI SDK equivalent

Files (`SDK/`): `toaster.ts` (436, queue), `toast-timers.ts` (161), `toast-api.ts` (815, region behavior),
`toast-dom.ts` (226), `toast-parts.ts` (177), `swipe.ts` (171), `toast.ts` (212 primitive);
React `packages/react/src/toast-parts.tsx` (266). Examples `examples/components/toast/react/*`, specs `tests/specs/toast.*.spec.ts`.

| Piece | UI SDK | Portable? |
| --- | --- | --- |
| Queue `createToaster` / `toast` singleton on `Symbol.for('ui-sdk.toast@1')` (`SDK/toaster.ts:202-436`) | newest first, immutable array, `subscribe`, `update` returns false when gone, `dismiss(id?)`, `promise`, typed shortcuts, `version`/`order`, `onDismiss(details)` cancelable | **Yes**, modified: DS upsert semantics (update recreates, O7), `toast:` ids, default type `info`, duration from variant in the DS layer, no `promise`/shortcuts/`onDismiss` (defer), `overlays.mount` host dropped |
| Timers `createToastTimers` (`SDK/toast-timers.ts`) | per-toast countdown keyed by `version`, pause **reasons** set, remaining kept | **Yes**, with a fix: `setTimeout(remaining)` overflows above 2^31−1 (R1). Restart only on type/duration change (zag), not on every `version` |
| Attention `watchAttention` (`SDK/toast-dom.ts:150-218`) | pointerenter/leave (no touch), focusin/out, window blur, visibility | **Yes**, minus window-blur (not in oracle) |
| Stack math `stackLayout` (`SDK/toast-dom.ts:69-90`) | `--toast-index/--toast-offset/--toast-height` | **No**: DS CSS reads zag vars; re-derive zag's `getPlacementStyle` instead |
| `naturalHeight` + ResizeObserver measure (`SDK/toast-api.ts:470-551`) | waits for height transitions | Yes (better than zag's MutationObserver) |
| Persistent layer `bindPersistentLayer` (`core/src/foundation/platform/layers.ts:80-101`) | toast region counted inside every layer | **Yes**: concept into `K/behaviors/layers.ts` |
| Shortcut `registerShortcut` (F6 default) | registry | No: oracle is Alt+T capture listener; inline it |
| Announce via `announce()` + batching (`SDK/toast-api.ts:191-224`) | assertive for errors | No (oracle uses region live attrs); defer |
| Swipe (`SDK/swipe.ts`) | down/left/right with resist and flick | No (not in oracle); also needs `startOnMove`, which `K/behaviors/drag.ts:249-307` lacks |
| `focusAfterClose`, Tab-out return after shortcut | focus never drops to body | Partially: zag restores to `lastFocusedEl`; keep zag rules |
| Top layer `popover="manual"` | above modal `<dialog>` | No: DS uses z-index 900; no native dialogs in DS |

## 4. Kernel fit

Exists: `K/behaviors/layers.ts` (stack, escape/outside, `inside()` per layer, but no global branch),
`K/behaviors/presence.ts` (**animation**-based exit only, so a toast's exit **transition** can't use `whenExitEnds`),
`K/behaviors/announce.ts` (UI SDK port, unused here), `K/behaviors/drag.ts` (`createDragSession`, unused),
`K/react/Portal.tsx`, `K/react/testId.tsx`, `definePrimitive`, `createChange`.

Missing (proposed):
1. `K/primitives/toast/toaster.ts`: `createToaster(options?: { max?: number }) → Toaster`, the framework-free queue
   (UI SDK port, modified as in §3). Shared default on `Symbol.for('wds.toaster@1')`, so two package copies share one
   queue, like `layers` (`K/behaviors/layers.ts:50-55`).
2. `K/primitives/toast/toastTimers.ts`: UI SDK `createToastTimers` port. Reasons `'hover' | 'focus' | 'page-hidden'`.
   A non-finite or `> 2**31-1` remaining is treated as persistent (or re-armed in chunks).
3. `K/primitives/toast/toastRegionPrimitive.ts` via `definePrimitive`: state `{ items, expanded, hovered, focused, paused }`.
   Slots `region`, `root` (keyed by toast id), `title`, `description`, `close`. It computes the zag CSS vars and `data-*` above
   (re-derived, not copied: zag is MIT and the noArk rule bars the dependency, so a verbatim copy would need an MIT notice),
   `removeDelay` 200 ms fixed (oracle constant, matches the 150 ms transition), Alt+T capture hotkey, focus-restore rules,
   one-rAF mouse ignore after removal, `max` visible as a queue (if D3 = fix).
4. `K/behaviors/layers.ts`: `bindPersistentLayer(el): () => void` (UI SDK name). `owns()` treats nodes inside any persistent
   element as inside every layer for `outside-press`/`focus-outside`, **not** Escape (zag parity). The realm record changes
   shape (`layers.ts:49`, "change its shape only with a new key"), so either add `branches` with `??=` and accept that
   older copies ignore it, or bump to `wds.layers@2`.
5. React: `K/react` gets nothing new. The lab `Toaster` uses `usePrimitive` + `Portal`.

`THIRD_PARTY_NOTICES.md` entries: `toaster.ts` (from `SDK/toaster.ts`), `toastTimers.ts` (from `SDK/toast-timers.ts`),
attention/measure helpers (from `SDK/toast-dom.ts`, `SDK/toast-api.ts`), `bindPersistentLayer` (from
`core/src/foundation/platform/layers.ts`).

## 5. Forward-looking public API (per `lab/API_CONVENTIONS.md`)

```ts
// lab/Toast/index.ts
export { Toaster, type ToasterProps } from './Toaster';     // region; props: data-testid? (none today)
export { toaster, useToast, type Toaster as ToasterApi } from './toaster';
export { ToastActions, type ToastActionsProps } from './ToastActions';
export type { ToastOptions, ToastUpdateOptions, ToastType, ToastVariant } from './types';

interface ToasterApi {
  create(options: ToastOptions): string;                         // upsert by id
  update(id: string, options: ToastUpdateOptions): string;       // = create({ ...options, id }); id not in options
  dismiss(id?: string): void;                                    // animated; no id = all
  isVisible(id: string): boolean;
}
const useToast = (): ToasterApi => toaster;                      // same object, kept for 101 call sites
type ToastType = 'success' | 'error' | 'warning' | 'info' | 'loading' | 'default';
type ToastVariant = 'simple' | 'extended';
interface ToastOptions { id?; title?: string; description?: string; type?: ToastType; variant?: ToastVariant;
  icon?: ReactNode; actions?: ReactNode; closable?: boolean; duration?: number /* Infinity = sticky */ }
```

Rationale: §0.1 says break now or never, so the Ark store surface goes away now. §12 makes `useToast` an integration seam, not a
context hook, and returning the same object removes the second spelling. §9 keeps `variant`/`type` (look switches;
143 `variant:` uses). §11 keeps the testid cascade. §13 gives `ToastType`/`ToastVariant` names. §14 defers `dismissible`,
`onDismiss`, `promise` and action objects (additive).

Consumer usage (`~/Projects/wallarm`, `.claude/`, `dist`, `-wt`, `agl-155` excluded; 77 subpath
imports): core-frontend 14 files (19 `toaster.create`, 3 `dismiss`, 1 `update`, 4 `<Toaster`, 6 `ToastActions`,
`isVisible` 1, `remove` 1 + `getCount` 1 in `AppUpdateNotice.test.tsx:33,86`). wallarm-cloud-console 53 files (38
`useToast()`, 2 `toast.dismiss(`, 1 `<Toaster`). discovery-frontend 13 (`useToast`). agentic-layer 7. flow-management
6 (14 `create`, 3 `ToastActions`). Option keys near create calls: `type` 180, `title` 173, `variant` 143,
`description` 78, `actions` 3, `id` 3, `duration` 2. 16 `vi.mock(... design-system/Toast)` with `useToast:` factories.

### Breaks → MIGRATION.md id `toast-api`
| # | Before → after | Codemod | Uses |
| --- | --- | --- | --- |
| 1 | `useToast().update({ id, ...o })` → `update(id, o)` | yes (object literal with `id`) | 0 |
| 2 | `useToast().dismiss({ id })` / `dismiss()` → `dismiss(id)` / `dismiss()` | yes | 2 (cloud-console) |
| 3 | `toaster.remove()`, `getCount()`, `pause/resume`, `expand/collapse`, `promise`, `success/error/info/warning/loading`, `getVisibleToasts`, `isDismissed`, `subscribe`, `attrs`, `__arkToaster` removed | report; `remove()` → `dismiss()` + timers in tests | 2 (one test file) |
| 4 | `priority` option removed (zag internal) | delete the key | 0 |
| 5 | `Toast` renderer no longer exported (root + subpath) | report | 0 |
| 6 | Ark DOM gone: `[data-scope="toast"][data-part="root"\|"group"]`, `toast:<id>` element ids, `data-placement/side/align/mounted/sibling/overlap`. New: `data-slot="toast"` / `"toast-region"`, `data-state`, `data-type`, `data-first`, `data-stack`, `data-paused` kept | report: grep CSS, `closest()`, test locators | 4 code (`core-frontend useDetailDrawerClose.ts:30`, `sessions-api use-preview-drawer-close.ts:20`, `agentic-console isIgnoredOutside.ts:3` + test) + 3 e2e locators (`wallarm-cloud-console e2e/ui/attacks-new/toast-helpers.ts:10`, `bulk-mark.spec.ts:235,267`) |
| 7 | behavior fixes O1–O4, O6, O8 (report text) | report-only | — |
| 8 | `UseToastReturn`, `CreateToastOptions`, `UpdateToastOptions`, `DismissToastOptions` types → `ToasterApi`, `ToastOptions`, `ToastUpdateOptions` | rename type imports | 16 mocks may name them; grep |

Break 6 matters: those selectors exist to stop outside-press dismissal from a toast. With `bindPersistentLayer` the
kernel does it for every lab overlay, so the consumer selectors become dead code (report and suggest deleting them).

## 6. Parity probe (Storybook :6007, DS `messaging-toast--*` vs lab `Behaviors Lab/Components/Toast`)

Run DS and lab in **separate story loads**. Both regions are fixed bottom-centre and would overlap, and the preview
`SingletonToaster` also mounts the DS region in lab stories (its Alt+T listener competes; see R5). Viewport 1280×720.
1. Geometry: front toast rect (bottom = 704, centred, width per variant/text) for each of the 6 types, simple and extended.
2. Enter: `--y`/`--opacity` before and after one rAF; transition 300 ms. Exit: `data-state=closed` 150 ms, node gone at about 200 ms.
3. Stack of 3 collapsed: per toast `translate` (0, −12 px, −24 px), `scale` (1, .95, .90), `height` = front height, veils
   (20 % / 50 %), `z-index` (3,2,1). The 4th toast: `display:none` (or queued if D3).
4. Hover the region: expands to `--offset` (heights + 12 px gaps), all `data-paused`, progress frozen, remaining time kept.
   Leave: collapses and resumes from the remaining time. Moving across a gap does not collapse (ghost-after).
5. Focus: Tab into the toast root (tabIndex 0) pauses and expands. Alt+T focuses the region (`tabIndex -1`). Escape on the root dismisses.
   After a mouse close and pointer leave, focus returns to the previously focused element.
6. Durations: simple 5000, extended 10000, loading persists with no progress bar, `STATIC_DURATION` never expires,
   `Infinity` persists; update loading→success restarts the timer and mounts the progress bar; repeating `create` with the same id
   does not restart the timer.
7. Close button: label "Close", Tooltip "Close"; Enter dismisses. Probe the order of Escape while the Close tooltip is shown
   (tooltip first, or toast?). Non-closable: 0 buttons.
8. A11y tree: region role/label/live attributes, root `role=status aria-atomic`, labelledby resolution (O1 differs by design).
9. Nested overlays: toast above Drawer + Dialog (`elementFromPoint`). Clicking the toast's Close while a **lab Popover** is open
   keeps the popover open (branch).
10. Theme: custom icon colors light/dark as in `ToastTheme.e2e.ts`.
11. Testids: `{id}--title/--description/--icon/--actions/--close` with `CustomIconColors` ids.

## 7. Risks and decisions

| id | Risk / decision | Recommendation |
| --- | --- | --- |
| R1 | `setTimeout` > 2^31−1 fires at once. Stories use `Number.MAX_SAFE_INTEGER`, and a straight UI SDK timer port would kill every "static" toast and break all screenshot e2e | treat `!isFinite \|\| > 2**31-1` as persistent; unit-test it |
| R2 | Ark DS overlays (Drawer/Dialog) do not see a kernel branch. In the lab story, clicking a lab toast while a DS Drawer is open **dismisses the drawer** (zag sees an outside press). Only resolved once Dialog/Drawer twins exist | lab nested-overlay story: test z-order only (as the DS e2e does) and use lab Popover for the branch check; note the swap dependency on Dialog/Drawer twins |
| R3 | Exit is a CSS transition; kernel presence is animation-only | fixed `removeDelay` 200 ms (oracle) |
| R4 | Look depends on zag's exact CSS-var math (token-substitution `--scale`) | re-derive vars 1:1 and keep the DS class string unchanged except the selector `[data-scope=toast][data-part=root]` → `[data-slot=toast]` |
| R5 | Preview `SingletonToaster` (DS) plus a lab `Toaster` on one page means two Alt+T capture listeners | probe each separately; lab story could render its own toaster instance via `createToaster()` |
| R6 | Layers realm shape change (`layers.ts:49`) | bump the key or `??=` with a documented limitation |
| R7 | Escape through kernel layers: a document-capture listener on the top layer `preventDefault`s first, so the toast root must honor `defaultPrevented` (zag does) | port the check; probe item 7 |
| D1 | `useToast` keep as alias of `toaster` vs drop | keep (101 sites, zero cost) |
| D2 | Pause on page hidden (O2) | fix (intended default) |
| D3 | Max visible 3: CSS hide (timers run) vs queue (timers stopped) | queue with timers stopped (UI SDK); log as O6 |
| D4 | Escape on non-closable (O4) | respect `closable` |
| D5 | Swipe, `promise`, `onDismiss`, assertive errors, action objects | defer (additive, not in oracle) |
| D6 | Analytics: auto-rendered Close has no seam | write `lab/Toast/ANALYTICS_GAPS.md` (wrapper-level, like Table) |
| D7 | NotificationCenter interplay: NC is a DS `Popover` (`NotificationCenter/NotificationCenter.tsx:38-47`) with no toast coupling. It needs only (a) toast z 900 above the popover and (b) the branch, so pressing a toast doesn't close the open NC | covered by `bindPersistentLayer`; NC moves with the Popover twin, no Toast work |
