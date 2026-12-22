# Lab Dialog — analytics gaps

- **`DialogClose` click does not bubble.** The kernel `dialog` close part calls
  `event.stopPropagation()` on its click (Zag `dialog.connect` parity, kernel Task 3 ruling), so a
  document-level **bubble-phase** click listener never hears a `DialogClose` press (default or
  `asChild`). A capture-phase listener does. DS has the same gap. Analytics attributes still land
  on the real button (`data-analytics-id`, `data-analytics-props`); pinned in `Dialog.test.tsx`
  ("the close click does not bubble"). Removing the stop is a kernel decision for the swap.
