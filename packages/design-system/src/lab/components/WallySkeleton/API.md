# Lab WallySkeleton — API sketch

The DS `WallySkeleton` (`components/WallySkeleton`), copied with one change: the Chat parts are
imported by file (`components/Chat/Chat`, `ChatBody`, …) instead of the Chat index, which also
exports `ChatTrigger` and so reaches the Ark Tooltip. Same markup, classes and look, so 1:1.

## Parts

| Part | Element | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `WallySkeleton` | `div` (`ref` lands here) | `status`, `aria-busy` | `wally-skeleton` | the consumer's |
| chat surface | DS `Chat` (`aria-hidden`) | none | `chat` | `{testId}--chat` |
| Wally placeholder | DS `Skeleton` 120 × 113 | none | `skeleton` | `{testId}--wally` |

## Props

The DS `WallySkeletonProps`, unchanged: every `div` attribute but `children`, `ref`, `data-testid`.
`aria-label` overrides "Loading Wally".

## Migration from `components/WallySkeleton`

None: the same API and markup.
