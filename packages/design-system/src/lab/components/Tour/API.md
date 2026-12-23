# Lab Tour — API

DS `Tour` on the kernel `tour` primitive (R159): the machine (target resolution, `scrollIntoView` +
100 ms, effects that keep the previous step until `show()`), one page-level layer per shown tour,
a focus trap over the content and the target, the spotlight and the backdrop hole. The look is
DS's: the cva recipes of `TourContent`, `TourPositioner`, `TourSpotlight`, `TourBody`,
`TourFooter`, `TourMedia` (copied into `classes.ts`; those DS files reach Ark), DS `Overlay`,
`Button`, `Heading`, `Text`, `HStack`, `const.ts` and `lib/waitForDebouncedEvent.ts` (by path),
the lab `Tooltip` and `OverflowTooltip`. No Ark/Zag type or import.

## Sketch

```tsx
const steps: TourStep[] = [
  { id: 'intro', type: 'dialog', title: 'Welcome', description: '…' },
  { id: 'add', target: () => addRef.current, title: 'Add', positioning: { placement: 'top' },
    media: { src: './cat.jpg', alt: '' }, spotlight: 'circle', backdrop: false,
    actions: [{ label: 'Back', action: 'previous' }, { label: 'Next', action: 'next', 'data-analytics-id': 'TOUR_NEXT' }] },
  { id: 'click', target: () => saveRef.current, title: 'Click Save', effect: args => waitForStepEvent('click', args) },
];

const [open, setOpen] = useState(false);
function handleOpenChange(next: boolean, details: TourOpenChangeDetails) {
  setOpen(next);
  if (details.status === 'completed') markSeen();
}

<Button onClick={handleStart}>Start tour</Button>
<Tour steps={steps} open={open} onOpenChange={handleOpenChange} data-testid='onboarding'>
  <TourClose data-analytics-id='TOUR_CLOSE' />   {/* optional: replaces the default X */}
</Tour>
```

## Exports

```ts
type TourStatus = 'started' | 'completed' | 'skipped' | 'dismissed' | 'not-found';   // 'started': only an agent's start reports it
type TourOpenChangeReason = 'imperative' | 'close-press' | 'action' | 'escape-key' | 'outside-press' | 'focus-out' | 'anchor-hidden';
type TourOpenChangeDetails = ChangeDetails<TourOpenChangeReason> & { status: TourStatus; step: string | null };
type TourStepChangeReason = 'next-press' | 'previous-press' | 'list-navigation' | 'action' | 'imperative';
type TourStepChangeDetails = ChangeDetails<TourStepChangeReason> & { index: number; total: number };
interface TourProps extends TestableProps {
  steps: TourStep[];
  open?: boolean; defaultOpen?: boolean; onOpenChange?: (open: boolean, details: TourOpenChangeDetails) => void;
  step?: string | null; defaultStep?: string; onStepChange?: (step: string | null, details: TourStepChangeDetails) => void;
  closeOnInteractOutside?: boolean;   // default true
  children?: ReactNode;               // a <TourClose> only; other children are ignored (DS)
}
interface TourStep {
  id: string; type?: 'dialog' | 'tooltip' | 'wait'; target?: () => HTMLElement | null;
  title?: ReactNode; description?: ReactNode;
  positioning?: Pick<PositionOptions, 'placement' | 'offset' | 'gutter' | 'flip'>;
  backdrop?: boolean; spotlight?: 'rect' | 'circle'; media?: { src: string; alt?: string };
  actions?: TourStepAction[]; effect?: (args: TourStepEffectArgs) => void | (() => void); meta?: Record<string, unknown>;
}
type TourActions = { next(): void; previous(): void; dismiss(): void; skip(): void; goto(id: string): void };
type TourStepAction = { label: string; action: 'next' | 'previous' | 'dismiss' | 'skip' | ((tour: TourActions) => void) }
  & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'color'>
  & { [attribute: `data-${string}`]: string | number | boolean | undefined };
type TourStepEffectArgs = { show(): void; next(): void; goto(id: string): void; dismiss(): void; target?: () => HTMLElement | null };
interface TourCloseProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'color'>, TestableProps { ref?: Ref<HTMLButtonElement> }
interface WaitForStepEventOptions<T extends HTMLElement = HTMLElement> { predicate?: (el: T) => boolean; delay?: number }
interface BeaconStepEffectOptions { shape?: 'rect' | 'circle' }
const Tour: FC<TourProps>;
const TourClose: FC<TourCloseProps>;
const beaconStepEffect: (options?: BeaconStepEffectOptions) => (args: TourStepEffectArgs) => () => void;
const waitForStepEvent: <T extends HTMLElement>(event, args, options?: WaitForStepEventOptions<T>) => () => void;
```

`TourStepAction` takes `data-*` keys in an object literal (`data-analytics-id`, `data-testid`):
the Omit of the native attributes alone does not, and DS's Ark type did (Ruling, Task 15).

The parts (backdrop, spotlight, positioner, content, media, body, title, description, footer,
progress, actions, close) stay closed: the content is per-step data (spec §3.2).

## Reasons and status (R159, spec §3.2)

| What | Callback | Reason | Status |
| --- | --- | --- | --- |
| default Next / Start, Back | `onStepChange` | `next-press` / `previous-press` | — |
| ArrowRight / ArrowLeft in the content (swapped in RTL) | `onStepChange` | `list-navigation` | — |
| a function action's `next` / `previous` / `goto` | `onStepChange` | `action` | — |
| an effect's `show` / `next` / `goto` | `onStepChange` | `imperative` | — |
| Skip (default first-step button, or `action: 'skip'`) | `onOpenChange` | `action` | `skipped` |
| Finish / Got it / `action: 'dismiss'` on the last step | `onOpenChange` | `action` | `completed` |
| `action: 'dismiss'` on another step | `onOpenChange` | `action` | `dismissed` |
| a function action's `next()` on the last step | `onOpenChange` | `action` | `completed` |
| an effect's `next()` on the last step | `onOpenChange` | `imperative` | `completed` |
| an effect's `dismiss()` | `onOpenChange` | `imperative` | `dismissed` |
| the X | `onOpenChange` | `close-press` | `dismissed` (also on the last step) |
| Escape | `onOpenChange` | `escape-key` | `dismissed` (also on the last step) |
| a press outside the step and its spotlight ring (`closeOnInteractOutside`) | `onOpenChange` | `outside-press` / `focus-out` | `dismissed` |
| a target not found in 3 s | `onOpenChange` | `anchor-hidden` | `not-found` |

Every details object is the kernel's, passed as is: `details.cancel()` keeps the step or the open
state (an uncontrolled tour does not move). `anchor-hidden` is a notification in practice: a
`cancel()` is ignored and the tour closes anyway (tested). A user's start never calls back (T3); only an agent's start
reports `started`. `index` / `total` count all `steps`, wait steps included; the progress text and
the default buttons count the steps that show something (O7).

## Behavior

- Steps: no `type` and a `target` is a tooltip step, no target a dialog step; `backdrop` defaults
  to true. A `wait` step shows nothing. A target is looked up for 3 s (MutationObserver), then
  `scrollIntoView({ block: 'nearest' })` and 100 ms; meanwhile the content is in the page, hidden.
- Effects: entering a step with an `effect` keeps the previous step on screen until the effect
  calls `show()`; the actions are hidden and ArrowRight is blocked while the step has an effect
  (DS). A tour open at mount (`defaultOpen`) runs its first step's effect, as DS's `autoStart`
  did through `start()` (BeaconTriggered).
- Focus: per step without an effect the last action (the primary) gets
  `focus({ focusVisible: true, preventScroll: true })` (a browser without `focusVisible` still
  focuses it); Tab and Shift+Tab cycle the content **and the target** (R159, OB-T1); a focus
  outside is pulled back; on close focus returns to the element focused at start (O8).
- `waitForStepEvent(event, args, options)`: `show()`, one frame later the listener (the lab
  `waitForEvent`, or DS `waitForDebouncedEvent` with `delay`), on a match `next()`; the target gets
  focus 150 ms after `show()`. The DS focus guard is gone: the target is inside the trap.
- `beaconStepEffect({ shape })`: a pulsing body div with the spotlight classes follows the target
  in a rAF loop (`ponytail:` note); a click on the target removes it and shows the step; a
  revisited target (module `WeakSet`) shows at once.
- Escape with a lab tooltip open inside the step (the X's "Close", a truncated title) closes the
  tooltip first; the next Escape closes the tour (HoverCard precedent; DS: one Escape closes the
  tour, Zag's capture listener).
- The layer has no logical parent (page-level): no `parent-close` ever reaches it.

## Test ids

As DS from the root `data-testid`: `--overlay` (the backdrop), `--spotlight`, `--positioner`,
`--content`, `--body`, `--title`, `--description`, `--media`, `--footer`, `--close` (a
`<TourClose data-testid>` wins), plus `--progress` (new; DS's progress text had none). Actions take
the consumer's `data-testid`. `data-tour-highlighted` stays on the target. The lab tooltips inside
the step (the X's, the OverflowTooltips) get no cascaded test id: their content would take
`--content`, the step's id.

## Named items

| id | DS (oracle) | Lab |
| --- | --- | --- |
| O1 | `next()` from an effect or the API on the last step wraps to step 0 | it completes the tour (`completed`) |
| O2 | any close on the last step reports `dismissed` and then `completed` | one status per close; `completed` only from a next/dismiss action (or an effect's `next()`) on the last step |
| O3 | the default Skip is `dismiss`, so `skipped` never fires | Skip is `skip`: status `skipped`, same look |
| O4 | actions carry `aria-label` "next step" / "previous step" / "close tour" over their visible labels | no `aria-label` on labelled actions; the icon-only X keeps "close tour" |
| O5 | a tooltip step's backdrop is `position: absolute` in document coordinates: on a scrolled page it covers only the first viewport (probe row 20 reproduced it) | the backdrop is `fixed` on every step; its hole is the grown target in viewport coordinates, repainted on any scroll |
| O6 | `type: 'floating'` and `arrow` render nothing usable | dropped (T9) |
| O7 | progress text and default buttons disagree when wait steps exist | both use the steps that show something |
| O8 | focus falls to `body` on close | focus returns to the element focused at start (visibly after the keyboard) |
| O9 | `aria-labelledby` / `aria-describedby` point at a missing title / description | only while the title / description is rendered |
| O10 | `TourClose` missing from the root barrel | the lab has no root barrel: a swap row ("At the swap") |
| OB-M11 | backdrop z 40, spotlight / positioner / content `z-50` whatever is open below | the backdrop is DS `Overlay` (40 + `--layer-index` × 20); the spotlight, positioner and content use `z-[calc(var(--drawer-positioner-z-index)+(var(--layer-index,0)*var(--drawer-level-ratio)))]`: 40 / 50 / 50 at the top level, above a lab Drawer or Dialog it opens over. The content carries the formula because a tooltip step's positioner copies the content's z-index. In the DS Placement story the content sits under its backdrop and cannot be clicked (probe row 13); the lab's can |
| OB-T1 | the probe's Tab cycle never reaches the target (Zag builds the trap before the target resolves) | Tab cycles the content and the target, as R159 specifies (the target of a wait step must be reachable) |
| OB-T2 | while a beacon waits, the content is not in the page | it is in the page, `hidden` (no visual or a11y difference) |
| OB-T3 | the primary's per-step focus may scroll | it does not scroll (`preventScroll`): on a tall page the unplaced step would otherwise scroll the page to its top (probe TallPage) |
| OB-T4 | a dialog step's content and positioner: `data-placement="center"`, no side | the same (kernel fixed in Task 15) |

## Stories

`Behaviors/Components/Tour`: Basic, Placement, BeaconTriggered, WaitForInteraction,
WaitForInput (the DS half renders only after "Show the Ark story": two tours never share a page,
R164), plus lab-only TallPage (scroll, O5), MissingTarget (3 s `not-found`) and OutsidePress
(`closeOnInteractOutside` true). BeaconTriggered starts on mount (`defaultOpen`): the beacon is
the tour's closed state, the one overlay story not closed at first. WaitForInput uses the lab
`Field`, `Input` and `Checkbox` (the lab checkbox's `ref` is its input; the spotlight rings its
label, as DS's). The stories' Start buttons are `lab-tour-start` (DS's are `tour-start`).
