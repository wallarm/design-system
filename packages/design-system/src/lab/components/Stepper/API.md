# Lab Stepper — API sketch

DS `Stepper` on the behaviors `stepper` primitive (Zag `steps` semantics as the DS uses them; no
UI SDK code, R116), styled with the DS classes (`components/Stepper/classes.ts`, imported; Ark-free),
the DS `NumericBadge` and `Check` icon, and the lab `OverflowTooltip`. The markup is DS's: a `div`
root, an `ol` of `li`s, a native `button` per step, `role="group"` bodies, and Previous/Next
buttons (or an `asChild` child). No Ark/Zag type or import.

## Sketch

```tsx
<Stepper count={4} step={step} onStepChange={setStep} data-testid='policy'>
  <StepperList aria-label='Create policy steps'>
    {titles.map((title, i) => (
      <StepperItem key={title} index={i} status={statuses[i]}>
        <StepperTrigger>
          <StepperIndicator />
          <StepperTitle>{title}</StepperTitle>
        </StepperTrigger>
        <StepperSeparator />
      </StepperItem>
    ))}
  </StepperList>
  {titles.map((title, i) => <StepperContent key={title} index={i}>…</StepperContent>)}
  <StepperPrevious asChild><Button>Back</Button></StepperPrevious>
  <StepperNext asChild><Button>Next</Button></StepperNext>
</Stepper>
```

## Parts

| Part | Element | `data-slot` | Test id (cascade) | Kernel part |
| --- | --- | --- | --- | --- |
| `Stepper` | `div` | `stepper` | the consumer's; the DS `TestIdProvider` base | `StepperRoot` |
| `StepperList` | `ol` (`asChild`); its `id` is the author's only | `stepper-list` | `{id}--list` | `StepperList` |
| `StepperItem` | `li` (`asChild`), `data-status` | `stepper-item` | `{id}--item-{index}`, the base for its parts | `StepperItem` |
| `StepperTrigger` | `button`; native `disabled` passes through | `stepper-trigger` | `{item}--trigger` | `StepperTrigger` |
| `StepperIndicator` | `span` in `NumericBadge asChild` | `stepper-indicator` | `{item}--indicator` | `StepperIndicator` |
| `StepperTitle` / `StepperDescription` | `span` in the lab `OverflowTooltip` | `stepper-title` / `-description` | `{item}--title` / `--description` | none |
| `StepperSeparator` | `span > span`, none on the last step | `stepper-separator` | `{item}--separator` | `StepperSeparator` |
| `StepperContent` | `div role=group`, `hidden` unless current, `aria-labelledby` its trigger's derived id | `stepper-content` | `{id}--content-{index}` | `StepperContent` |
| `StepperPrevious` / `StepperNext` | `button`, or the `asChild` child; natively `disabled` + `data-disabled` at the bound | `stepper-previous` / `stepper-next` | `{id}--previous` / `--next` | `StepperPrevious` / `StepperNext` |

Exported types: every `…Props` above, `StepperStepChangeDetails`, `StepperStepChangeReason`, and
the DS `StepperItemStatus`, `StepperVisualStatus`, `StepperStatusLabels`. Not exported (API
conventions §12): hooks, a root provider, the contexts, and the kernel `StepperReason` (which `StepperStepChangeReason` aliases).

## Props (`stepper-api`, spec §3.2, R138)

```ts
type StepperStepChangeReason = StepperReason;   // 'item-press' | 'previous-press' | 'next-press' | 'imperative'
type StepperStepChangeDetails = ChangeDetails<StepperStepChangeReason>; // no extra keys

interface StepperProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'>, TestableProps {
  count: number;              // 1–6, required
  step?: number;              // controlled, 0-based
  defaultStep?: number;       // 0
  onStepChange?: (step: number, details: StepperStepChangeDetails) => void;
  statusLabels?: StepperStatusLabels; // { completed: 'Completed', danger: 'Has errors' }
  fullWidth?: boolean;        // false; lab only: the bar spans its container
  id?: string;                // useId(); lands on the root and seeds the part ids
  children: ReactNode;
  ref?: Ref<HTMLDivElement>;
}
```

- **`fullWidth` (lab only).** The list takes `w-full`, every item but the last `flex-1`, and every
  separator `flex-1` with a 32px minimum, so the lines share the free space. Off, the bar keeps
  the DS's 32px lines.
- **Guards (the DS's, verbatim).** `step` / `defaultStep` clamp to `[0, count - 1]` with an
  `out of range` warn; `count > 6` and `count < 1` warn.
- **`onStepChange`.** Never on mount, for a press on the current step, or past the last step (the
  kernel bound). A consumer `onClick` that calls `preventDefault()` on a trigger or on
  Previous/Next cancels the move. `details` is the kernel object as is: `reason`, `event` (the click), `cancel()`, `canceled`. `cancel()` vetoes an
  uncontrolled move; with a controlled `step` it changes nothing, the parent decides.
  `onStepChange={setStep}` works as is. An agent's `setStep` sends `imperative`.
- **Ids.** The trigger and content ids are `${id}:trigger:${i}` / `${id}:content:${i}`, from the
  root `id`, else `useId()` (documented, not a typed contract). A consumer `id` on
  `StepperTrigger` still lands, with a dev warning ("set the root `id`; the trigger ids derive
  from it"), because the content's `aria-labelledby` keeps the derived id (DS parity).

## Migration from `components/Stepper`

One migrator entry, `stepper-api`; rows in `../MIGRATION.md`.

| # | DS | Lab |
| --- | --- | --- |
| B1 | `onStepChange(({ step }) => …)` / `(d) => … d.step` | `onStepChange((step, details) => …)` |
| B1t | lab `StepperStepChangeDetails` was `{ step, reason }` (none in DS) | `ChangeDetails<StepperStepChangeReason>` |
| B2 | `StepperPrevTrigger` / `StepperNextTrigger` (+ `…Props`; `data-slot` `stepper-prev-trigger` / `-next-trigger`; test ids `--prev-trigger` / `--next-trigger`) | `StepperPrevious` / `StepperNext` (+ `…Props`; `stepper-previous` / `stepper-next`; `--previous` / `--next`) |
| B3 | `ids={{ root, list, triggerId, contentId }}` | gone: the root `id` seeds the part ids; `StepperList id` |
| B4 | `useStepper`, `StepperRootProvider`, `UseStepperProps`, `UseStepperReturn`, `StepperRootProviderProps` | gone: a controlled `step` |
| B5 | `useStepperContext`, `useStepperItemContext`, `UseStepperContextReturn`, `StepperItemContextValue` | gone: `StepperPrevious` / `StepperNext asChild`, a controlled `step`, `data-status` styling |

Not a DS break: the kernel reason `prev-press` became `previous-press` (DS had no `reason`). A
misused part now throws "must be used inside a Stepper." (no `StepperRootProvider` to name).

## Oracle bugs and quirks

- **Q1 raw step (copied, R121).** The step is stored raw and clamped on every read, as Zag. After an
  uncontrolled `count` shrink (step 3, `count` 4 → 2) the last step shows as current with the DS
  warn, no trigger has `data-state="open"` (it reads the raw step), Prev steps back from the shown
  step, and a click on the shown step fires `onStepChange(1, …)`.
- **Q2 a child `type="submit"` on Prev/Next (not copied, R121).** Ark's `asChild` lets the child's
  props win, so a `<button type="submit">` child of Next would move the step and submit the form. The
  kernel's `type="button"` wins over the child's.
- **Q3 native `disabled` (copied, R119).** Prev/Next are natively disabled at the clamped ends, so
  one that disables itself under the keyboard (Enter on Next into the last step) drops focus to
  `<body>`; the story footer recipe moves focus itself. Follow-up: UI SDK `aria-disabled` triggers
  that stay focusable. A consumer or child `disabled` stands off the ends and cannot re-enable
  them at the ends.
- **D5 `aria-disabled` on a non-disableable `asChild` host (named, R121).** A Prev/Next `asChild`
  child with no `disabled` attribute (a `<div>`) gets `aria-disabled="true"` at the end; the DS sets
  nothing on it. Its press is a no-op at the end on both. A DS `Button` child resolves to a
  `button` host (R127) and gets native `disabled` only.
- **Dropped Zag markup (D1, D2).** `data-scope` / `data-part`, `dir`, the `steps:…` ids, the root
  `style="--percent: N%"`, and `data-complete` / `data-current` / `data-incomplete` on triggers,
  indicators and separators (they contradict `data-status`; no DS CSS reads them). Kept:
  `data-orientation="horizontal"` (root, list, item, trigger, content, separator) and the trigger's
  raw `data-state`.
- **`data-disabled` on Prev/Next (added).** The kernel marks a disabled Prev/Next with
  `data-disabled`; Zag does not. No DS CSS reads it (the DS `Button` styles on `:disabled`).
- **Kernel-owned attributes (named).** The kernel's `aria-current` on a trigger and `role="group"`
  on a body win over a consumer's; the DS lets a consumer override both. No DS test, story or
  consumer sets them (a consumer `role` / `aria-controls` on a trigger still lands, as the DS).
- **U7 OverflowTooltip opens on the first hover (fixed, lab OverflowTooltip).** The DS title and
  description tooltips need a pointer nudge after entering; the lab's open on the first hover, with
  the same delay, position and text.
