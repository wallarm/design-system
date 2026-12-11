---
examples: [Sizes, WithLabel, Colors, Indeterminate]
---

## About

Progress is a horizontal bar that fills as an operation advances: an upload, an export, a batch job. Use it when you can measure the work, or when the wait is long and seeing it move is the reassurance. For a short wait in place, `Loader` is lighter.

With a number it shows how far the job has got. With `value={null}` it runs without a value, for a long wait you cannot measure.

| Option | What it gives |
| --- | --- |
| `value`, `min`, `max` | The fill. The range is 0 to 100 unless you change it |
| `value={null}` | A bar that moves without a value |
| `size` | `xs` (default, 2px), `sm`, `md`, `lg` (12px) |
| `color` | `brand` by default, and the full palette |
| `showLabel` | The percentage as text beside the bar |

## Best practices

- Do: Use for an operation you can measure, or one that runs longer than about five seconds.
- Do: Switch from `value={null}` to a real number as soon as you have one.
- Do: Keep `brand` unless the color says something true about the job, such as red for one that is failing.
- Do: Use a thin bar inside a row and a heavier one for a job the screen is about.
- Don't: Use for a short wait inside a panel or a chart. Use `Loader` instead.
- Don't: Use for a page loading its layout. Use `Skeleton` instead.
- Don't: Fake a percentage. A bar that crawls and then jumps teaches people not to trust it.
- Don't: Build a circular progress ring. The system has only the linear bar.

### Say what is running

A bar alone shows that something moves, not what. Put a short text label beside it.

```dodont
do: LabeledProgress | The label names the job and the number says how far it is.
dont: BareProgress | A bar with no words: the reader cannot tell what is running.
```

## Content

- Name the job in a few words beside the bar: "Exporting attacks".
- When a count says more than a percentage, write it in that text: "3 of 5 files".
- Turn on `showLabel` for a long or standalone job. Leave it off on a thin bar inside a row.

## Accessibility

Progress is announced as a progress bar with its current value, with nothing to wire.

### Screen readers

- The track has the `progressbar` role with the minimum, the maximum and the current value.
- Its accessible name is the value itself: "70%", or "loading..." when there is no value. The component has no prop for naming the operation.
- With `showLabel` the percentage text is a polite live region, so changes are read out.

### Your part

- Do: Put a visible text label next to the bar that names the operation.
- Do: Announce the end of a long job in text: a `Toast` or a status line.
- Don't: Use color alone to say a job is failing. Say it in words too.

## Related

- `Loader`: a short wait you cannot measure.
- `Skeleton`: a page, list or table loading a known layout.
- `Stepper`: progress through named steps of a flow.
