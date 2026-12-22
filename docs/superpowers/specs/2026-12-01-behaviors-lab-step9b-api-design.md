# Behaviors Lab, step 9b: lab-wide API conventions and the step 9 twins' final APIs

Parent specs: steps 1–9 in this folder. Step 9: `2026-12-01-behaviors-lab-step9-small-components-design.md` (rulings R115–R131). This step supersedes R115 and keeps everything else.

Design inputs (session scratchpad, not in the repo): `step9b-api/{conventions,summary,Pagination,Stepper,Avatar,Progress,HoverCard,InputOTP}.md`. The conventions doc moves into the repo as [`packages/design-system/src/lab/API_CONVENTIONS.md`](../../../packages/design-system/src/lab/API_CONVENTIONS.md) (plan Task 0). Each component section below condenses its design file and keeps every decision.

## 1. Intent

Step 9 kept the DS public API on the six twins (R115) only to postpone the decision to swap time. The user settled it:

> "если что мы сделаем breaking change это не страшно, делай так что бы было максимально хорошо и продуманно на перед"

So:
- every lab twin gets the best forward-looking public API, breaking where that pays;
- behavior and look stay 1:1 with DS (the DS component is still the oracle for both);
- DS components (`packages/design-system/src/components`) stay untouched until the later one-shot swap;
- every break gets an entry in a swap-time migration ledger, `packages/design-system/src/lab/MIGRATION.md`, which the `@wallarm-org/migrator` migrations are written from at the swap.

This step applies the conventions to the six step 9 twins (Pagination, Stepper, Avatar, Progress, HoverCard, OTPInput). The older twins' violations are a backlog (§6), not this step.

## 2. Conventions (summary; the lab copy is binding)

Full text, with the violations table per rule: `packages/design-system/src/lab/API_CONVENTIONS.md`.

- **§0 How decisions are made.** (1) Break now or never: the swap is the one free breaking window; anything additive is deferred. (2) Rename only to remove an in-lab inconsistency or a real defect; UI SDK alignment is a tiebreaker. (3) UI SDK wins ties (the kernel is ported from it). (4) Consumer counts decide hard cases (`asChild` 312 uses, `positioning=` 82, `TooltipTrigger` 103 stay).
- **§1 Triad.** `x` / `defaultX` / `onXChange` per state key (`value`, `checked`, `open`; else a domain key: `expanded`, `page`, `pageSize`, `step`, `status`). Never fire on mount. `undefined` = uncontrolled, `null` = nothing selected.
- **§2 `(value, details)`, always.** `details` is the kernel `ChangeDetails<Reason>` (`reason`, `event?`, `cancel()`, `canceled`) plus named extras. Notification callbacks (read-only state, commits, rejected input) get `{ reason, event?, …extra }` with no `cancel` / `canceled`, built fresh by the lab. Cancelable details are the kernel object passed through **unchanged** (a copy freezes `canceled`). Property syntax only (`onX?: (…) => void`).
- **§3 Commit.** `onValueCommit(value, details)`; no `…End` / `…Complete`.
- **§4 Named types.** `<C><Key>ChangeDetails` + `<C><Key>ChangeReason`, keyed even with one callback. Reasons in kernel spelling (`item-press`, `previous-press`, `next-press`, `escape`, `pointer`, `focus`, `input-change`, `paste`, `imperative`, …). A union lists exactly what the public API sends today; widening later is minor. The kernel keeps its wider union; the lab narrows with one typed cast per callback.
- **§5** `onChange` is only the native event.
- **§6 Values.** Plain JSON: `string` / `string[]` / `null`; numbers `number | null`; a code is the joined `string`; files `File[]`; dates ISO strings.
- **§7 Overlays.** `open` triad, one `positioning` object, `openDelay` / `closeDelay`, no dead props.
- **§8 Parts.** Flat `<Component><Part>`; `Trigger` only for parts that open something; a feature with its own element is a part; `asChild` is the only polymorphism (no `as`).
- **§9** `size` / `variant` / `color` on the root, DS vocabularies.
- **§10 Form.** `invalid`, never `error`; the full set `name`, `form`, `required`, `readOnly`, `disabled`, `invalid`.
- **§11** Consumer `data-*` / `aria-*` / `id` / `ref` / handlers land on the real element; `className` / `style` / `data-testid` on the wrapper; no `ids` (root `id` seeds part ids); no `dir`.
- **§12** No public context hooks or `RootProvider` pairs; only integration hooks (`useField*`) and data hooks (`useSelectSearch`, `useAsyncOptions`, `useVirtualizer`, `useFilePreviewUrl`, `useClientPagination`).
- **§13** `<Component><Part>Props`, `<Component>Variant|Size|Color`; no `Ark*` / `Ds*` public names.
- **§14 Not adopted from UI SDK:** `render` prop, flat `side` / `align`, `data-open`, `TabsTab` / `Panel`, `delay`, and the additive set (controllers, generics, `source`, `dismissible`, `pending`).

## 3. Final APIs per component

Paths are relative to `packages/design-system/src/`. "Uses" counts external consumer call sites first, then in-repo ones.

### 3.1 Pagination (`pagination-api`)

Base: minimal-break. Quirks O2–O5 stay copied; O1, O6, O7 stay fixed.

```ts
export type PaginationPageChangeReason = 'item-press' | 'previous-press' | 'next-press' | 'page-size-reset';
export type PaginationPageSizeChangeReason = 'item-press';
export type PaginationPageChangeDetails = ChangeDetails<PaginationPageChangeReason> & { pageSize: number };
export type PaginationPageSizeChangeDetails = ChangeDetails<PaginationPageSizeChangeReason>;
export type PaginationSize = 'medium' | 'small';
export type PaginationAlign = 'left' | 'center' | 'right';
export type PaginationPage = { type: 'page'; value: number } | { type: 'ellipsis' };

interface PaginationProps
  extends Omit<ComponentProps<'nav'>, 'aria-label' | 'children' | 'className' | 'ref'>, TestableProps {
  total?: number;            // items, default 1; 0 gives no pages (O4). Was `count`.
  page?: number;             // controlled, 1-based, never clamped for display (O5)
  defaultPage?: number;      // 1
  pageSize?: number;
  defaultPageSize?: number;  // 10
  siblingCount?: number;     // 1 → kernel `siblings`
  boundaryCount?: number;    // 1 → kernel `boundaries`
  onPageChange?: (page: number, details: PaginationPageChangeDetails) => void;
  onPageSizeChange?: (pageSize: number, details: PaginationPageSizeChangeDetails) => void;
  size?: PaginationSize;     // 'medium'
  align?: PaginationAlign;   // 'left'
  'aria-label'?: string;     // 'Pagination'
  className?: string; children?: ReactNode; ref?: Ref<HTMLElement>;
}
```

- **Parts.** `PaginationList` (`ul`): render prop `children?: (page, index) => ReactNode`, plus `Omit<HTMLAttributes<HTMLUListElement>, 'children'>` and `ref` (new, additive; rest lands on the `ul`). `PaginationItem` (`button`, `value: number`) unchanged. `PaginationEllipsis`: `HTMLAttributes<HTMLDivElement> & { ref? }`, **`index` removed**. `PaginationPrevious` / `PaginationNext` unchanged (DS `Button` asChild; fixed aria-label unless the consumer passes one, O2). `PaginationPageSize`: `options`, `label?` (`'Rows per page'`), `className?`, `data-testid?`, plus `Omit<ButtonHTMLAttributes, 'children' | 'className' | 'value' | 'defaultValue' | 'onChange'>` and `ref` (new; rest and `ref` land on the `SelectButton`, the real combobox; `className` stays on the wrapper; `data-testid` on the Select). Test ids unchanged; a part's own `data-testid` wins.
- **Callbacks.** Never on mount. `onPageChange` runs before the change; `cancel()` vetoes an uncontrolled change. Reasons: item click `item-press`, steps `previous-press` / `next-press`, a page-size commit that left the page out of range `page-size-reset` (one render stale, O5). `cancel()` on a reset leaves the out-of-range page (documented, no special case). `onPageSizeChange` reports `item-press` plus the Select's `event` (the Select's own reasons are not leaked). `imperative` is not public.
- **Hooks.** `useClientPagination<T>(data, initialPageSize = 10)` becomes lab-owned (`lab/Pagination/useClientPagination.ts`) and returns `{ total, page, pageSize, pageData, onPageChange(page, details), onPageSizeChange(pageSize, details) }`; clamp `min(requested, max(1, ceil(total / pageSize)))`, size change resets to page 1; `<Pagination {...pagination} />` keeps working. `usePaginationSizeContext` is no longer exported (internal only).
- The kernel `PaginationReason` / `PaginationEntry` stay internal; the `DsPagination…` aliases go.

| # | Before (DS) | After (lab) | Codemod | Uses |
| --- | --- | --- | --- | --- |
| 1 | `count={n}` | `total={n}` | yes (rename attr; report a spread with `count`) | 3 (×2 worktree copies) |
| 2 | `onPageChange={d => f(d.page)}` | `onPageChange={nextPage => f(nextPage)}` | yes for inline arrows reading `.page` / `.pageSize` or destructuring; non-shadowing name (`nextPage` when an outer `page` exists); report named handlers / whole-param pass-on | 3 (×2), all inline |
| 3 | `onPageSizeChange={({ pageSize }) => …}` | `(pageSize) => …` | yes, as #2 | 0 |
| 4 | details carry `page` / `pageSize` | neither carries the value; `reason`, `event`, `cancel`, `canceled`; new `…Reason` types | report | 0 (lab stories) |
| 5 | `type`, `getPageUrl` | removed (O1, never worked) | yes: delete `type='button'`; report `type='link'` / `getPageUrl` | 0 |
| 6 | `<PaginationEllipsis index={i} />` | no `index` | yes: drop attr | 0 |
| 7 | `usePaginationSizeContext` | removed | report | 0 |
| 8 | `useClientPagination` returns `count`, `(details) =>` | `total`, `(value, details)` | spread: none; destructured `count` → `total`; report direct handler calls | 0 (DS: `Table.stories.tsx:357`, `attack-events.stories.tsx`, both spread) |
| 9 | root `id` was the Zag scope | `id` lands on the `nav` verbatim | report | 0 |

Not breaking: all `nav` props on the root; own `data-testid` wins (O6); List / PageSize forward rest and `ref`.

**Kernel:** `setPageSize(size, reason?, event?)` passes `{ reason, event }` to `change('pageSize', …)` (`paginationPrimitive.ts` interface `:56`, impl `:129`). The kernel union is not split.

**Rejected:** `siblings` / `boundaries` rename (no defect); `PaginationRangeItem` replacing `PaginationPage` (no defect, kernel churn); `total` required (blocks an additive `pageCount`); default children (additive, with `hideOnSinglePage`); passing the Select's reason through (foreign union); codemod eta-reduction `p => f(p.page)` → `f` (`f` would get `details` as a second arg); `index` optional + `@deprecated` (dead prop forever); re-exporting the DS hook (shape no longer fits); UI SDK `aria-disabled` + `keepFocus`, unnamed steps, end clamping, `pageCount` min 1, `data-current`, `render` (behavior/look); `getHref`, controller, First/Last, `pageCount` prop, options object for the hook (additive, deferred).

### 3.2 Stepper (`stepper-api`)

Base: minimal-break, plus the Prev/Next rename (§8 reserves `Trigger`; Pagination already says `Previous` / `Next`).

Exports: `Stepper`, `StepperList`, `StepperItem`, `StepperTrigger`, `StepperIndicator`, `StepperTitle`, `StepperDescription`, `StepperSeparator`, `StepperContent`, `StepperPrevious`, `StepperNext`; their `…Props`; `StepperStepChangeDetails`, `StepperStepChangeReason`; `StepperItemStatus`, `StepperVisualStatus`, `StepperStatusLabels` (DS types). Not exported: hooks, `StepperRootProvider`, context, `StepperIds`, `StepperItemState`, `UseStepper*`, `StepperItemContextValue`, kernel `StepperReason`.

```ts
export type StepperStepChangeReason = 'item-press' | 'previous-press' | 'next-press';
export type StepperStepChangeDetails = ChangeDetails<StepperStepChangeReason>; // no extra keys
```

| Root prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `count` | `number` | required | 1–6, DS dev warnings. Name kept (kernel name; Pagination's moved to `total`). |
| `step` / `defaultStep` | `number` | — / `0` | Clamped to `[0, count-1]` with the DS warning. |
| `onStepChange` | `(step, details: StepperStepChangeDetails) => void` | — | |
| `statusLabels` | `StepperStatusLabels` | `{ completed: 'Completed', danger: 'Has errors' }` | |
| `id` | `string` | `useId()` | Lands on the root; seeds `${id}:trigger:${i}` / `${id}:content:${i}` (documented, not a typed contract). |
| `data-testid`, `ref`, `children`, rest `Omit<ComponentPropsWithoutRef<'div'>, 'children'>` | | | rest lands on the root |

- **Semantics.** Unchanged: never on mount, on the current step or past the last; a consumer `onClick` `preventDefault()` cancels; Q1 kept (raw stored step after an uncontrolled `count` shrink). New: `cancel()` vetoes an uncontrolled move (no effect when controlled; documented); `details.event` passed; `onStepChange={setStep}` works.
- **Parts** (look, markup, `data-status` / `data-state` / `data-orientation` 1:1). `StepperList` `ol` (its `id` is the author's only). `StepperItem` `li` (`index` required, `status?` default `upcoming`, `statusLabel?`). `StepperTrigger` `button type=button`, native `disabled` passes through, `Omit<ButtonHTMLAttributes,'type'>`. `StepperIndicator`, `StepperTitle` / `StepperDescription` (lab `OverflowTooltip`), `StepperSeparator` (nothing on the last item), `StepperContent` (`role=group`, `hidden` unless current, `aria-labelledby` = its trigger's derived id). `StepperPrevious` / `StepperNext`: `button type=button`, native `disabled` + `data-disabled` at the bound, `asChild?`, `data-slot` `stepper-previous` / `stepper-next`, test ids `{base}--previous` / `--next`.
- **Trigger `id`.** A consumer `id` still lands with a dev warning (DS parity); the text becomes "set the root `id`; the trigger ids derive from it".

| # | Before (DS) | After (lab) | Codemod | Uses |
| --- | --- | --- | --- | --- |
| B1 | `onStepChange(({ step }) => …)` / `(d) => … d.step` | `(step, details) => …` | yes for inline arrows destructuring only `{ step[: x] }` or reading only `p.step`; report named handlers, whole-param pass-on, `{ step, ...rest }` | 2 distinct (7 files), both automatic |
| B1t | lab `StepperStepChangeDetails` `{ step, reason }` (not in DS) | `ChangeDetails<StepperStepChangeReason>` | report | 0 |
| B2 | `StepperPrevTrigger` / `StepperNextTrigger` (+ Props, `data-slot` `stepper-prev-trigger` / `-next-trigger`, test ids `--prev-trigger` / `--next-trigger`) | `StepperPrevious` / `StepperNext` (+ Props, `stepper-previous` / `stepper-next`, `--previous` / `--next`) | yes for imports, JSX, types; report string literals (e2e, CSS) | 0 (DS-internal: guidelines stories, `create-edit-forms.md`, `create-edit-forms.e2e.ts:103`) |
| B3 | `ids={{ root, list, triggerId, contentId }}` | removed; root `id`, `StepperList id` | report (`ids.root` → `id`, `ids.list` → `StepperList id`; custom trigger/content ids cannot port) | 0 |
| B4 | `useStepper`, `StepperRootProvider`, `UseStepperProps`, `UseStepperReturn`, `StepperRootProviderProps` | removed; controlled `step` | report | 0 |
| B5 | `useStepperContext`, `useStepperItemContext`, `UseStepperContextReturn`, `StepperItemContextValue` | removed; `StepperPrevious` / `StepperNext asChild`, controlled `step`, `data-status` styling | report | 0 |

`prev-press` → `previous-press` is not a DS break (DS had no `reason`). Under `strictFunctionTypes` a named `({ step }) => …` handler fails to compile; only JS / `any` / `@ts-ignore` slip through, and the codemod reports them.

**Kernel** (private, free renames): `StepperReason` `'prev-press'` → `'previous-press'` (`imperative` stays in the kernel union); `StepperApi.prev()` → `previous()`; slots `'prev-trigger'` → `'previous'`, `'next-trigger'` → `'next'` (`data-slot` `stepper-previous` / `stepper-next`); `Stepper.tsx:12-13`; `react/primitives.ts:179-180` and `react/index.ts:133-134` export `StepperPrevious` / `StepperNext`.

**Rejected:** keeping the `…Trigger` names; `imperative` in the public union (no sender); `asChild` on List / Item (additive); `data-current` (breaks look parity, `data-status="active"` is the Figma/CSS/e2e key); `render` / `Panel`; inferring `count` or `index` (registry, second render; additive later); item-level `disabled` (additive); content following an author trigger `id` (needs a kernel id registry; additive); `createStepperController`, `orientation`, `focusableWhenDisabled` (additive; Q3 stays); overriding kernel `aria-current` / `role=group` (behavior note only); child `type="submit"` winning (Q2 not copied).

### 3.3 Avatar (`avatar-api`)

Base: consumer-first. `cancel()` veto and `src: null` rejected.

```ts
export type AvatarSize = 'sm' | 'md' | 'lg' | 'xl';                 // new
export type AvatarStatus = 'loading' | 'loaded' | 'error';           // new; the callback reports only loaded | error
export type AvatarStatusChangeReason = 'image-load' | 'image-error'; // new
export interface AvatarStatusChangeDetails {                         // same name, new shape
  reason: AvatarStatusChangeReason;
  event?: Event;               // img load/error event; undefined when known at bind (cached, no src)
}                              // no cancel / canceled (read-only state, §2)
export interface AvatarProps extends HTMLAttributes<HTMLElement>, TestableProps {
  ref?: Ref<HTMLElement>;      // the span, or the asChild child
  size?: AvatarSize;           // 'lg'
  asChild?: boolean;           // false; the only polymorphism
  onStatusChange?: (status: Exclude<AvatarStatus, 'loading'>, details: AvatarStatusChangeDetails) => void;
}                              // removed: `as`, the typed button-attribute union
export interface AvatarImageProps extends ImgHTMLAttributes<HTMLImageElement> { ref?: Ref<HTMLImageElement> } // `id` now allowed
```

`AvatarFallback`, `AvatarContent`, `AvatarName`, `AvatarDescription`, `AvatarOverlay`, `AgentItem` (+ Props, `AgentItemSize`) unchanged. No hooks, context, `ids`, `dir`; `AvatarSizeProvider` / `useAvatarSize` internal.

- **Runtime (1:1).** Status follows Zag (once per change into `loaded` / `error`; never for `loading`, a repeat or an unmount; no `src` → `error` at bind; `src` / `srcset` change → `loading` and an immediate re-check). The lab builds `{ reason: d.reason, event: d.event }` and never forwards the kernel object. Role: `props.role ?? (aria-label && !asChild && !hasContent ? 'img' : undefined)`. A span root still drops untyped `disabled` / `name` / `value` / `form` (as `FileUploadTrigger asChild` delivers them); under `asChild` they reach the child; `type` only when given. `data-slot='avatar'` before the spread (an incoming one wins). Test-id cascade, ref and analytics unchanged.

| # | Before | After | Codemod | Uses |
| --- | --- | --- | --- | --- |
| B1 | `onStatusChange={({ status }) => f(status)}` / `(d) => f(d.status)` | `status => f(status)` | yes: inline arrow or same-file function (incl. `useCallback`): `{ status }` → `status`, `p.status` → first param, `p.reason` / `p.event` → `details.*` (add a second param), annotation `AvatarStatusChangeDetails` → `AvatarStatus`; report imported handlers, pass-on, spreads | 1 (`AvatarRow.tsx`) |
| B2 | `<Avatar as="button" …>{kids}</Avatar>` | `<Avatar asChild …><button type="button">{kids}</button></Avatar>` | yes for literals: wrap in `<button type={avatarType ?? "button"}>`, move `disabled` / `name` / `value` / `form` / `type` onto it, delete `as="span"`, delete `as` beside `asChild`; report dynamic `as` and spreads | 1 (`AvatarRow.tsx`) |
| B3 | typed button attrs on the root | on the child | yes (part of B2); report a non-JSX child | 0 |
| B4 | `AvatarStatusChangeDetails = { status }` | `{ reason, event? }` | yes through B1; report leftovers | 1 (`AvatarRow.tsx`) |

Not breaking: the new types, `AvatarImage id`, `details.event`, dropped Zag markup (`dir`, `data-scope` / `data-part`, `avatar:` ids).

**Kernel:** none. Optional, only if the kernel Avatar gets direct users: `settle` writes the store then calls the callback without `createChange`, so the kernel type carries no `cancel`.

**Rejected:** `cancel()` as a veto (keeps a loaded photo hidden); keeping `as`; the typed button union under `asChild`; `AvatarLoadStatus`; `src: string | null` (additive, deferred); UI SDK `onLoadingStatusChange` with `idle` / `loading` (churn; emitting `loading` breaks `AvatarRow`'s settled logic silently); `AvatarFallback delay`; `render`; renaming `AvatarContent`; UI SDK 1px image (look change; D6 stays); a `<Avatar src name />` shortcut; `AgentItem` sizes (token question).

### 3.4 Progress (`progress-api`)

Base: minimal-break (§11 as written; DOM and AX tree 1:1). Display-only: no callbacks, hooks or controlled state.

```ts
export { Progress, type ProgressProps } from './Progress';
export type { ProgressColor, ProgressSize } from '../../components/Progress/types'; // ProgressSize new
export { progressRangeVariants, progressTrackVariants } from '../../components/Progress/classes';
// ProgressColorEnum: no longer exported

export interface ProgressProps
  extends Omit<ComponentProps<'div'>, 'children' | 'role' | 'aria-valuemin' | 'aria-valuemax' | 'aria-valuenow'>,
    TestableProps {
  value: number | null;      // required in the type; runtime undefined still shows the midpoint (OB-5)
  min?: number;              // 0
  max?: number;              // 100
  size?: ProgressSize;       // 'xs'
  color?: ProgressColor;     // 'brand'
  showValue?: boolean;       // false. Was `showLabel`.
  className?: string; style?: CSSProperties; ref?: Ref<HTMLDivElement>; 'data-testid'?: string; // root
}
```

- **Placement.** `ref`, `className`, `style`, `data-testid` → root `div[data-slot=progress]` (documented wrapper-level decision, no `ANALYTICS_GAPS.md`: nothing interactive is hidden). Every other prop (`id`, `aria-*`, `data-*` incl. analytics, handlers, `title`, `tabIndex`) → the track `div[data-slot=progress-track][role=progressbar]`. Order on the track: `{...rest}`, then `role` / `aria-value{min,max,now}`, then the computed name and valuetext, each falling back to the author's.
- **Name and valuetext.**
  ```ts
  const named = rest['aria-label'] != null || rest['aria-labelledby'] != null;
  'aria-label': rest['aria-label'] ?? (rest['aria-labelledby'] ? undefined : text || 'loading...'),
  'aria-valuetext': rest['aria-valuetext'] ?? (named && text ? text : undefined),
  ```
- The value span's `data-slot` becomes `progress-value` (still outside the progressbar, `aria-live="polite"`). Value model, width (`--progress-value`), keyframes unchanged. `data-testid` on the root only (leaf, no cascade).

| # | Change | Before → after | Codemod | Uses |
| --- | --- | --- | --- | --- |
| 1 | `showLabel` → `showValue` | attr rename | yes | 1 (gen-ui) + DS stories; 0 external |
| 2 | `value` required (type only) | `<Progress />` → `value={null}` or a number | report (`tsc` flags) | 0 |
| 3 | `ProgressColorEnum` unexported | `ProgressColorEnum.WOrange` → `'w-orange'` | yes (static map from `constants.ts`, drop the specifier); report dynamic uses | 0 |
| 4 | `data-slot` `progress-label` → `progress-value` | selector rename | report | 0 |
| 5 | Ark markup gone (root auto `id`, `dir`, `data-max`, `data-scope` / `data-part`, `--percent`, range inline `width`) | `[data-scope=progress][data-part=range]` → `[data-slot=progress-range]` | report | 0 |

Additive: rest → progressbar, `style` → root, author name works with `aria-valuetext` (fixes OB-2), author `aria-valuetext` wins, `ProgressSize`, OB-1 and OB-7 stay fixed.

**Kernel:** none (R123).

**Rejected:** compound parts (additive); `role` on the root (AX parity; the live span would become presentational); `progress-indicator` renames (tiebreaker only); a `ProgressValue` part (additive; `showValue` maps to it later); keeping `showLabel` (clashes with §8 `Label`); keeping `ProgressColorEnum` (only `*Enum` export, §13); routing only some `aria-*` to the track (allowlist, forbidden); `ref` on the progressbar (silent change, no gain); no-`value` = indeterminate (behavior, OB-5); clamping / `clamp` prop; `locale` / `format` / `getValueLabel` (additive); reduced motion in the sweep (OB-6, post-swap a11y pass); a kernel primitive (R123).

### 3.5 HoverCard (`hover-card-api`)

Base: minimal-break, plus the `TooltipTrigger` prop shape and the veto-safe reopen fix.

```ts
export type HoverCardOpenChangeReason = 'pointer' | 'focus' | 'escape' | 'outside-press';
export type HoverCardOpenChangeDetails = ChangeDetails<HoverCardOpenChangeReason>; // kernel `reopen` key hidden by type only
export interface HoverCardProps extends TestableProps {
  children: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;     // new, default false
  onOpenChange?: (open: boolean, details: HoverCardOpenChangeDetails) => void; // before the change; never on mount, never for a card that never opened (H1)
}
// pinned, not props: openDelay 600 (0 mid-exit), closeDelay 300, positioning { placement: 'bottom-start', offset: { mainAxis: 12 } }
export interface HoverCardTriggerProps
  extends Omit<ComponentPropsWithRef<'button'>, 'children' | 'value'>, TestableProps {
  children: ReactElement;    // always asChild
  value?: string;
}
export interface HoverCardContentProps extends Omit<HTMLAttributes<HTMLDivElement>, 'id' | 'style'>, TestableProps {
  ref?: Ref<HTMLDivElement>; children: ReactNode;
}
// Header / Title (variant 'person' | 'agent') / Description / Action: DS types.
```

Exports: the DS component set plus `HoverCardOpenChangeDetails` / `HoverCardOpenChangeReason`. Internal: `HoverCardContentRefContext`, `HoverCardReopenContext`, `HoverCardTriggerSideContext`, `SuppressTooltipsContext`. Parts, DOM, test ids and analytics unchanged.

- **Veto-safe reopen.** The lab `handleOpenChange` calls the consumer first with the kernel object itself, then `if (details.canceled) return;`, then the existing `reopenFrom` logic. (Today `setReopenFrom` runs before the consumer: a vetoed mid-exit reopen leaves `animate-none!` and animates a closing card back to opacity 1; a vetoed close kills an in-flight reopen.) Never copy `details` to hide `reopen`.

| # | Before (DS) | After (lab) | Codemod | Uses |
| --- | --- | --- | --- | --- |
| 1 | `ids` (only real use: sharing `ids.trigger` with a nested Tooltip) | removed; nest `HoverCardTrigger` / `TooltipTrigger asChild` in either order | yes for a trigger-only object literal (drop it and the nested Tooltip `ids`; leave an orphaned `useId()` to lint); report other shapes | 0 apps; 1 in-repo story |
| 2 | Ark trigger props, `value: string \| number \| readonly string[]` | button props, `value?: string` | report a numeric `value` | 0 |
| 3 | Ark DOM (`id`, `dir`, `data-scope` / `data-part`, `data-ownedby`, inline `--nested-layer-count`, `pointer-events:auto`, positioner `id`) | gone; content `data-floating-content`, `data-align`; positioner `data-placement`, `data-side`, `data-align` | report selectors and `hover-card:` ids | 0 |
| 4 | `onOpenChange(false)` for a never-opened card (H1); one Escape closes tooltip and card; title/description tooltips need a second hover; DS Tooltip held closed | fixed; the lab card holds lab Tooltips only | report text | agentic-console 2 files, unaffected (`setOpen` idempotent) |

Not breaking: the extra `details` argument (`onOpenChange={setOpen}` still type-checks), `defaultOpen`, the new types. Consumers: 2 agentic-console files (`AgentHoverCard.tsx`, `.test.tsx`), unaffected.

**Kernel:** none (`defaultOpen`, cancelable details, `reopen`, H1 drop exist; `HoverCardRoot` passes `defaultOpen` through).

**Rejected:** unkeyed `HoverCardChangeDetails`; trigger `HTMLAttributes<HTMLElement>`; content `id` / `style` (additive; `style` competes with position vars); `HoverCardTitleVariant` export (additive); UI SDK reasons (`escape-key`, …; kernel-wide or not at all); copying `details` without `reopen`; `openDelay` / `closeDelay` / `positioning` / `disabled` / controller / payload / multi-trigger / `HoverCardArrow` / `keepMounted` / `onOpenChangeComplete` (additive); a `UserHoverCard` preset (YAGNI); `render` / `data-open`; report-only for `ids`.

### 3.6 OTPInput (`otp-input-api`)

Base: consumer-first. Folder `lab/InputOTP`, export `OTPInput`. One component, DOM and `data-slot`s unchanged (root `pin-input`, control `pin-input-control`, cells `pin-input-input`, hidden input `pin-input-hidden-input`); no exported sub-parts (`OTPInputControl` is the deferred additive seam).

```ts
export type OTPInputValueChangeReason = 'input-change' | 'paste';
export type OTPInputValueChangeDetails = ChangeDetails<OTPInputValueChangeReason>;
export type OTPInputValueCommitReason = 'input-change' | 'paste' | 'imperative'; // imperative: a controlled value filled the code
export interface OTPInputValueCommitDetails { reason: OTPInputValueCommitReason; event?: Event } // no cancel
export interface OTPInputValueInvalidDetails { index: number; event?: Event }
export interface OTPInputTranslations { inputLabel?: (index: number, count: number) => string } // `pin code ${index + 1} of ${count}`

type OwnKeys = 'value' | 'defaultValue' | 'onValueChange' | 'onValueCommit' | 'onValueInvalid'
  | 'count' | 'groupSize' | 'separator' | 'placeholder' | 'type' | 'pattern' | 'sanitizeValue'
  | 'mask' | 'otp' | 'selectOnFocus' | 'blurOnComplete' | 'autoSubmit' | 'autoFocus'
  | 'disabled' | 'readOnly' | 'required' | 'invalid' | 'name' | 'form' | 'id' | 'translations';

export interface OTPInputProps extends Omit<ComponentProps<'div'>, OwnKeys | 'dir' | 'ref'>, TestableProps {
  value?: string;            // joined code, '' empty; cells = value.split(''), padded / cut to count
  defaultValue?: string;     // ''
  onValueChange?: (value: string, details: OTPInputValueChangeDetails) => void; // before; cancel() keeps the code; never on mount
  onValueCommit?: (value: string, details: OTPInputValueCommitDetails) => void; // only into complete
  onValueInvalid?: (value: string, details: OTPInputValueInvalidDetails) => void; // the rejected string
  count?: number; groupSize?: number; separator?: ReactNode; placeholder?: string; // 6, 2, '—', ''
  type?: 'numeric' | 'alphanumeric' | 'alphabetic'; pattern?: string; sanitizeValue?: (value: string) => string;
  mask?: boolean; otp?: boolean; selectOnFocus?: boolean; blurOnComplete?: boolean; autoSubmit?: boolean; autoFocus?: boolean;
  disabled?: boolean; readOnly?: boolean; required?: boolean; invalid?: boolean; name?: string; form?: string;
  id?: string;               // verbatim on the root
  translations?: OTPInputTranslations;
  ref?: Ref<HTMLDivElement>;
}
```

- Native root `onChange` (the hidden input's bubbling `input`) and `onInvalid` stay. No hooks; clear by setting `value=''` (a controller is deferred). Analytics wrapper-level (R71); `ANALYTICS_GAPS.md` "Workaround" line becomes `details.reason` + `details.event` (Backspace vs Delete) + `onValueCommit`.
- **Adapter.** `value?.split('')` in (never `Array.from`: a split surrogate pair would not round-trip); kernel `onValueChange(cells, d)` → consumer `(d.valueAsString, d)` with the kernel object passed through (one typed cast); commit maps `cells` → `valueAsString` and passes `{ reason, event }`; `invalid ?? field?.invalid`; `error` gone.

| # | DS (before) | Lab (after) | Codemod | Uses |
| --- | --- | --- | --- | --- |
| B1 | `value` / `defaultValue: string[]` | `string` | partial: array literals of string literals → joined; report variables / state | 1 (`verify-form`) + 1 mock; DS stories 1 |
| B2 | `onValueChange({ value, valueAsString })` | `(value, details)` | partial: inline arrow reading only `p.valueAsString` / `{ valueAsString }` → `(value) => …`; report `.value` reads and named handlers | 2 (reported) + 1 mock; auth-page named handler 1 |
| B3 | `onValueComplete({ value, valueAsString })` | `onValueCommit(value, { reason, event })` | yes (rename + B2 rule) | 0; DS stories 1 |
| B4 | `onValueInvalid({ value, index })` | `(value, { index, event })` | yes for inline arrows; report otherwise | 0 |
| B5 | `error?: boolean` | `invalid?: boolean` | yes: literal `error={false}` **deleted** (no-op in DS; `invalid={false}` would block the Field, O1); bare / `{true}` → `invalid`; `{expr}` → `invalid={expr}` | 2 (both `{false}`); DS stories 2, `auth-page.md:59` |
| B6 | Ark `asChild`, `ids`, `dir` | removed | report | 0 |
| B7 | `id` as `pin-input:${id}`, cell ids, `data-scope` / `data-part` | `id` verbatim, kernel ids, `data-slot` | report `pin-input:` strings and selectors | 0 |
| B8 | `vi.mock` of the subpath with the old shape | — | report every mock | 1 (`verify-form.test.tsx`) |

Behavior fixes (notes only): O1 invalid Field reaches the cells, O2 label click focuses a cell, O4 `readOnly` blocks edits. Manual recipes for the 2 core-auth sites and the mock are in the design file and go into the migration's report text.

**Kernel** (`otpInputPrimitive.ts`; keeps `string[]` cells, R128):
- K1: `OtpInputReason = 'input-change' | 'paste' | 'imperative'`; `'input'`, `'backspace'`, `'delete'` all become `'input-change'` (the event tells them apart).
- K2: `onValueComplete` → `onValueCommit(value: string[], { valueAsString, reason, event? })`; `commit()` records `last = { reason, event }`; the subscriber hands `last` to the commit and clears it, or sends `{ reason: 'imperative' }` when the parent's `value` filled the code. A refused-then-programmatic fill can report a stale user reason: `ponytail:` comment, no more code.
- K3: `onValueInvalid(value: string, { index, event? })`; `invalid(text, event)` gets the `beforeinput` / `paste` event.

**Rejected:** `pattern` union / `RegExp` replacing `type` (churn; mobile keypad deviation); `inputMode` + `autoComplete` replacing `otp`; `count` → `maxLength`; `error={false}` → `invalid={false}`; `'input' | 'backspace' | 'delete'` reasons; one shared change/commit union; reserving `OTPInputGroup` / `OTPInputSlot`; omitting native `onChange` / `onInvalid`; commit firing while a full code changes (timing parity); a runtime shim for array values (YAGNI); a string kernel (28 tests, no gain); `Array.from`; a `transform` / uppercase prop; renaming the `InputOTP` subpath; "0 consumers".

## 4. Cross-check fixes (applied to all six)

X1 keyed type names everywhere (HoverCard included). X2 reason unions list exactly what each callback sends; `imperative` only on the OTP commit. X3 property syntax. X4 notification details rule. X5 one `<component>-api` migration id per component. X6 consumer counts corrected (Pagination 3 ×2, OTP 2 + 1 mock, Avatar `as=` 1, HoverCard 2 unaffected). X7 kernel spells `escape`, not `escape-key`.

## 5. Migration ledger

Swap-time only. Each lab task appends its rows to `packages/design-system/src/lab/MIGRATION.md` (id, before → after, codemod-able, consumer count); the migrator entries and fixtures are written from it at the swap.

| id | Component | Change | Codemod |
| --- | --- | --- | --- |
| `pagination-api` | Pagination | §3.1 #1–#9 | rewrite + rename (3 call sites ×2); report the rest |
| `stepper-api` | Stepper | §3.2 B1–B5 | rewrite (2 call sites ×7 files) + rename; report `ids`, removed exports, `--prev-trigger` strings |
| `avatar-api` | Avatar | §3.3 B1–B4 | rewrite both (1 file, `AvatarRow`) |
| `progress-api` | Progress | §3.4 #1–#5 | rename; report the rest |
| `hover-card-api` | HoverCard | §3.5 #1–#4 | remove trigger-only `ids` (+ nested Tooltip `ids`); report the rest |
| `otp-input-api` | OTPInput | §3.6 B1–B8 | partial rewrite; report state, named handlers, `vi.mock`s |
| `lab-callback-value-first` | Accordion, Checkbox, CheckboxGroup, RadioGroup, Switch, SegmentedControl, Tabs, SegmentedTabs, Select, Slider, ToggleGroup, Tree | Ark details → `(value, details)` | rewrite inline arrows reading `.value` / `.checked`; report named handlers |
| `number-input-value` | NumberInput | `value` string → `number \| null` | report (3 consumers) |
| `slider-commit` | Slider | `onValueChangeEnd` → `onValueCommit` | rename |
| `error-to-invalid` | Input, Textarea, PasswordInput, NumberInput, Slider, FileUpload | `error` → `invalid` | rename attribute |
| `select-search-input-onvaluechange` | SelectSearchInput, `useSelectSearch` | `onChange(string)` → `onValueChange` | rename attribute / key |
| `dropdown-menu-modal-removed` | DropdownMenu | `modal` removed | report-only |
| `details-type-names` | every lab component with a callback | unkeyed → keyed details types | rename DS-exported type imports |

The first six are this step; the rest belong to the backlog (§6) and are listed so the ledger is complete. Swap-time DS-internal edits (not this step): `Pagination.figma.ts:25` (`total`), `guidelines/patterns/create-edit-forms.*`, `guidelines/templates/rule-editor.stories.tsx`, `auth-page.{stories.tsx,md}`, `Table.stories.tsx:357`, `attack-events.stories.tsx`, gen-ui `Progress.tsx` (`showValue`), `packages/claude-design/src/docs/consuming.ts:4` (HoverCard → `DEFAULT_OPEN`), DS e2e locators `--next-trigger` → `--next`, DS `AvatarOverlay` JSDoc.

## 6. Follow-up backlog: convention violations in older lab components (steps 1–8)

Ordered by consumer impact. "Migration" names the conventions §15 entry. "Free" means the name or prop never existed in DS, so the change needs no consumer migration.

| # | Component(s) | Violation (rule) | Fix | Breaking? / migration |
| --- | --- | --- | --- | --- |
| F1 | Accordion, Checkbox, CheckboxGroup, RadioGroup, Switch, SegmentedControl, Tabs, SegmentedTabs, Select, Slider, ToggleGroup, Tree | Already `(value, details)` in the lab, but DS consumers use Ark `details.value` (§2) | none in the lab: this is the swap-time codemod | yes. `lab-callback-value-first`: rewrite inline arrows reading `.value` / `.checked`; report named handlers (116 `details.value` + 91 `({ value })` reads) |
| F2 | Input, Textarea, PasswordInput, NumberInput, Slider, FileUpload | `error` prop (§10) | `error` → `invalid` | yes. `error-to-invalid`: attribute rename (`<Input error` 28, `<Textarea error` 9, `<NumberInput error` 2) |
| F3 | Accordion, Tabs, Popover, Tooltip, DropdownMenu (+ RadioGroup), Checkbox, CheckboxGroup, Switch, RadioGroup, ToggleGroup, Listbox, SegmentedControl, Slider, Tree, Select | Unkeyed `<C>ChangeDetails`; Select shares one type across two callbacks; no `…Reason` exports (§4) | Keyed names: `AccordionValueChangeDetails`, `TabsValueChangeDetails`, `PopoverOpenChangeDetails`, `TooltipOpenChangeDetails`, `DropdownMenuOpenChangeDetails`, `DropdownMenuRadioGroupValueChangeDetails`, `CheckboxCheckedChangeDetails`, `SwitchCheckedChangeDetails`, `…ValueChangeDetails` for the value roots, `SliderValueCommitDetails`, `TreeValueChangeDetails` / `TreeCheckedChangeDetails` / `TreeExpandedChangeDetails`; Select split into `SelectValueChangeDetails` + `SelectOpenChangeDetails`. Plus one `…Reason` per callback, listing only reasons the public API sends | `details-type-names`. Renaming to the DS-exported name (`AccordionValueChangeDetails`) **removes** an existing break. The other names are lab-only, so they are free. A report-only codemod covers any DS type import |
| F4 | SelectSearchInput, `useSelectSearch` | `onChange(string)` is not the native event (§5) | `onValueChange(value, details)`; rename the hook key `onSearchChange` → `onValueChange` | yes. `select-search-input-onvaluechange`: attribute rename (30 mentions) |
| F5 | Slider | `onValueChangeEnd` (§3) | `onValueCommit` | yes. `slider-commit`: rename (0 uses) |
| F6 | NumberInput | `value: string` (§6) | `value: number \| null`. The kernel keeps the text internal | yes. `number-input-value`: report (3 consumers). Needs kernel work in `numberInputPrimitive.ts`; schedule it with the twin |
| F7 | DropdownMenu | `modal` is a dead prop (§7) | remove | yes. `dropdown-menu-modal-removed`: report-only (0 uses) |
| F8 | FileUpload, DropdownMenuCheckboxItem, DropdownMenu items | Callback missing `details` (§2) | `onValueChange(files, details)`, `onFileReject(rejections, details)`, `onCheckedChange(checked, details)`, `onSelect(details)` | no (extra argument) |
| F9 | DropdownMenuRadioGroup, DropdownMenuCheckboxItem | Missing `defaultX`; `value` is not nullable (§1) | add `defaultValue` / `string \| null`, `defaultChecked` | no (additive) |
| F10 | RadioGroup, CheckboxGroup, SegmentedControl | Incomplete form prop set (§10) | add `readOnly`, `form`, `required`, `invalid` where missing | no (additive) |
| F11 | OTPInput, NumberInput, FileUpload | Editable cells render internally (§8, R71) | `…Control` parts as the composition seam | no (additive, deferred) |
| F12 | Lab-wide | Reason unions that claim `'imperative'` with no public sender (§4, new) | Audit each lab callback type while doing F3. The kernel keeps the wider unions, and the lab narrows them | free (lab-only types) |
| F13 | Canvas (kernel) | Kernel spells `escape-key` (`CanvasSelectionReason`) while the overlay family spells `escape` (§4) | Pick one kernel-wide. Recommendation: keep `escape` (5 primitives) and rename Canvas. Canvas has no DS twin | free (Canvas is lab-only) |

DS-side twins still to come (DateInput, DateRangeInput, TimeInput, FilterInput) inherit §6 (ISO strings + `onValueChange`) and §10 (`invalid`) from the start. Their migrations are written with those twins.

## 7. Decisions (numbered as rulings)

| Ruling | Decision | Cost if wrong |
|---|---|---|
| R132 | R115 is superseded. Lab twins get the forward-looking public API of §3 (breaks allowed); behavior and look stay 1:1 with DS; DS components and theme stay untouched until the one-shot swap. Type tests pin the new API and the removed names, not DS equality. | Medium. Consumers migrate at the swap through the ledger. |
| R133 | `lab/API_CONVENTIONS.md` (the step 9b conventions, copied without scratchpad paths, private consumer paths or Figma URLs) is binding for every lab twin, current and future. | Low. |
| R134 | Callbacks are `(value, details)`. Cancelable details are the kernel object passed through unchanged; notification callbacks (Avatar status, OTP commit and invalid) get a fresh `{ reason, event?, …extra }` with no `cancel`. Property syntax only. | High if a copy slips in: `cancel()` silently stops vetoing. |
| R135 | Details and reason types are keyed per callback. A public reason union lists exactly what the public API sends; the kernel keeps its wider union and the lab narrows with one typed cast per callback. `imperative` is public only on `OTPInputValueCommitReason`. | Low: widening later is minor. |
| R136 | One migration id per component (`<component>-api`); rule-wide entries keep rule names. Each lab task appends its rows to `lab/MIGRATION.md`; migrator entries, fixtures and DS-internal call-site edits are swap-time only. | Low. |
| R137 | Pagination: §3.1 (`total`, `(page, details)` / `(pageSize, details)`, lab-owned `useClientPagination`, rest/`ref` on `ul` and combobox, `index` and `usePaginationSizeContext` gone). Kernel `setPageSize(size, reason?, event?)`. | Low. |
| R138 | Stepper: §3.2 (`StepperPrevious` / `StepperNext`, `previous-press`, no `ids` / hooks / `RootProvider` / context exports). Kernel renames `prev` → `previous` and the two slots. | Low: 0 consumer uses of the removed surface. |
| R139 | Avatar: §3.3 (no `as`; `onStatusChange(status, { reason, event? })` without `cancel`; `AvatarSize` / `AvatarStatus` / `AvatarStatusChangeReason`; `AvatarImage id`). No kernel change. | Low. |
| R140 | Progress: §3.4 (`showValue`, required `value`, rest → progressbar, `ref` / `className` / `style` / `data-testid` → root, author name and valuetext win, `progress-value` slot, `ProgressColorEnum` unexported, `ProgressSize` exported). | Low. |
| R141 | HoverCard: §3.5 (`defaultOpen`, `onOpenChange(open, details)` consumer-first with `if (details.canceled) return`, keyed types, trigger button props with `value?: string`, `HoverCardContentRefContext` in its own file). No kernel change. | Medium: the veto order is the regression. |
| R142 | OTPInput: §3.6 (joined `string` value via `split('')` / `join('')`, `onValueCommit`, `onValueInvalid(value, { index, event })`, `invalid`). Kernel K1–K3; cells stay `string[]`. | Medium: core-auth state retyping is manual. |
| R143 | Only these kernel changes: pagination `setPageSize` event, stepper renames, OTP K1–K3. Nothing else in `packages/behaviors` changes. | Low. |
| R144 | The F1–F13 backlog is out of scope for this step; F3 and F12 travel together. | Low. |
| R145 | Order: Task 0 (conventions + ledger skeleton) first; kernel tasks 1–3 independent; lab tasks 4–6 independent; 7, 8, 9 each depend only on their kernel task (1, 2, 3); Task 10 (README) last. | Low. |

## 8. Constraints

Everything in steps 1–9 applies (lab layout, `noArk.test.ts`, React Compiler with 0 bailouts, no new dependencies, test ids via `data-testid`, stories without wrappers and with named handlers, commit types refactor / test / docs, never push). Look parity tests and step 9 probes stay valid; a renamed `data-slot` is paired through `lookParity`'s `aliases`.
