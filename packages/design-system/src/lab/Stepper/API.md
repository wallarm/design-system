# Lab Stepper — API sketch

DS `Stepper` on the behaviors `stepper` primitive (Zag `steps` semantics as the DS uses them; no
UI SDK code, R116), styled with the DS classes (`components/Stepper/classes.ts`, imported; Ark-free),
the DS `NumericBadge` and `Check` icon, and the lab `OverflowTooltip`. The markup is DS's: a `div`
root, an `ol` of `li`s, a native `button` per step, `role="group"` bodies, and Prev/Next buttons
(or an `asChild` child). No Ark/Zag type or import.

## Sketch

```tsx
<Stepper count={4} step={step} onStepChange={({ step }) => setStep(step)} data-testid='policy'>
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
  <StepperPrevTrigger asChild><Button>Back</Button></StepperPrevTrigger>
  <StepperNextTrigger asChild><Button>Next</Button></StepperNextTrigger>
</Stepper>
```

## Parts

| Part | Element | `data-slot` | Test id (cascade) | Kernel part |
| --- | --- | --- | --- | --- |
| `Stepper` / `StepperRootProvider` | `div` | `stepper` | the consumer's; the DS `TestIdProvider` base | `StepperRoot` |
| `StepperList` | `ol` (`asChild`) | `stepper-list` | `{id}--list` | `StepperList` |
| `StepperItem` | `li` (`asChild`), `data-status` | `stepper-item` | `{id}--item-{index}`, the base for its parts | `StepperItem` |
| `StepperTrigger` | `button` | `stepper-trigger` | `{item}--trigger` | `StepperTrigger` |
| `StepperIndicator` | `span` in `NumericBadge asChild` | `stepper-indicator` | `{item}--indicator` | `StepperIndicator` |
| `StepperTitle` / `StepperDescription` | `span` in the lab `OverflowTooltip` | `stepper-title` / `-description` | `{item}--title` / `--description` | none |
| `StepperSeparator` | `span > span`, none on the last step | `stepper-separator` | `{item}--separator` | `StepperSeparator` |
| `StepperContent` | `div role=group`, `hidden` unless current | `stepper-content` | `{id}--content-{index}` | `StepperContent` |
| `StepperPrevTrigger` / `StepperNextTrigger` | `button`, or the `asChild` child | `stepper-prev-trigger` / `-next-trigger` | `{id}--prev-trigger` / `--next-trigger` | `StepperPrevTrigger` / `StepperNextTrigger` |

Also exported: `useStepper`, `useStepperContext`, `useStepperItemContext` and the DS types
(`StepperItemStatus`, `StepperVisualStatus`, `StepperStatusLabels`, `StepperItemContextValue`,
`UseStepperContextReturn`, `UseStepperProps`, `UseStepperReturn`, every `*Props`), plus the lab
types `StepperStepChangeDetails`, `StepperIds` and `StepperItemState`.

## Props (R115)

The DS props and defaults: `count` (required), `step` / `defaultStep` (0), `statusLabels`, `ids`,
the root `id` and the `div`'s own props. The DS guards and warnings are the DS's, verbatim: `step` /
`defaultStep` clamp to `[0, count - 1]` with an `out of range` warn, `count > 6` and `count < 1`
warn, and no `onStepChange` past the last step.

```ts
onStepChange?(details: { step: number; reason: StepperReason }): void;
// StepperReason: 'item-press' | 'prev-press' | 'next-press' | 'imperative'
ids?: { root?: string; list?: string; triggerId?(index: number): string; contentId?(index: number): string };
```

A handler typed with the DS details (`{ step }`) still fits. `ids` is fully mapped (R121): `root`
and `list` are those elements' ids; trigger and content ids are `ids.triggerId(i)` /
`ids.contentId(i)`, else `${id}:trigger:${i}` / `${id}:content:${i}` from the root `id` (else
`useId()`). The root `id` lands on the root as given unless `ids.root` is set.

## Migration from `components/Stepper`

| DS | Lab |
| --- | --- |
| `import { … } from '…/components/Stepper'` | the same names from the lab `Stepper` |
| `onStepChange({ step })` | unchanged; the details gain `reason` |
| `useStepper()` returns Ark's `UseStepsReturn` | the state and actions only (D4): `value`, `count`, `percent`, `hasNextStep`, `hasPrevStep`, `isCompleted` (always `false`), `goToNextStep`, `goToPrevStep`, `resetStep`, `setStep`, `getItemState({ index })` (`{ index, first, last, current, completed, incomplete, triggerId, contentId }`), and `provider` (what `StepperRootProvider` reads). No `get*Props` getters, `isStepValid` or `isStepSkippable`. No caller uses them |

Everything else is an import change.

## Oracle bugs and quirks

- **Q1 raw step (copied, R121).** The step is stored raw and clamped on every read, as Zag. After an
  uncontrolled `count` shrink (step 3, `count` 4 → 2) the last step shows as current with the DS
  warn, no trigger has `data-state="open"` (it reads the raw step), Prev steps back from the shown
  step, and a click on the shown step fires `onStepChange({ step: 1 })`. `StepperRootProvider`
  hands the raw step from `useStepper()` to the root, so the same holds there.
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
