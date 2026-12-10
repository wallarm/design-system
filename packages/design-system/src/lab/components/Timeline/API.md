# Lab Timeline — API sketch

DS `Timeline` on the behaviors `timeline` primitive (ported from UI SDK at `c0159a7b`), styled with
the DS `timeline*Variants` (`components/Timeline/classes.ts`, imported). No Ark/Zag type or import
(the DS one had none either).

## Sketch

```tsx
<Timeline data-testid='history'>
  <TimelineItem>
    <TimelineConnector>
      <TimelineIndicator>1</TimelineIndicator>
      <TimelineSeparator />
    </TimelineConnector>
    <TimelineContent>
      <TimelineTitle>Order placed</TimelineTitle>
      <TimelineDescription>The order was placed by the customer.</TimelineDescription>
    </TimelineContent>
  </TimelineItem>
</Timeline>
```

## Parts

| Part | Element | `data-slot` | Test id | Kernel part |
| --- | --- | --- | --- | --- |
| `Timeline` | `ol` (`role="list"`) | `timeline` | the root's | `timeline` root, `asChild`, `interactive={false}` |
| `TimelineItem` | `li` | `timeline-item` | `{id}--item` | `item`, `asChild` (value generated) |
| `TimelineConnector` | `div` | `timeline-connector` | `{item}--connector` | none (the DS one; the primitive's connector is always hidden) |
| `TimelineIndicator` | outline `NumericBadge` | `timeline-indicator` | `{item}--indicator` | `marker` with `decorative={false}` (`usePart`, its DS `data-slot`) |
| `TimelineSeparator` | the lab `Separator`, vertical | `timeline-separator` | `{item}--separator` | `separator` (through the lab Separator) |
| `TimelineContent`, `TimelineTitle`, `TimelineDescription` | `div`, DS `Text` | DS | DS | none (the DS ones) |

## Props

The DS props, unchanged (`Equals` pinned in the test).

- **`interactive={false}` (twin opt-out).** The primitive's UI SDK default makes every event one
  tab stop with arrow keys between them; DS events take no focus.
- **The indicator is read (twin opt-out).** A marker is `aria-hidden` by default; the DS number is
  read by screen readers, so the twin passes `decorative={false}`.
- **Unnamed events.** The primitive's title, time and description parts are not used, so events
  keep no `aria-labelledby` (DS has none). Before the root binds (server markup), an item points
  `aria-labelledby` at a title id that never renders; browsers ignore a dangling id.
- **Additive markup.** Items carry `data-first`/`data-last`, `data-orientation="vertical"` and
  `--timeline-index`; the root `data-orientation` and `--timeline-count`. No DS CSS reads them; the
  last item keeps its `:last-child` styling.

## Migration from `components/Timeline`

None: same API, classes and roles (look parity on every DS story).
