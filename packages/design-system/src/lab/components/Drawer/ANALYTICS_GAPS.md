# Lab Drawer — analytics gaps

- **`DrawerClose` click does not bubble.** `DrawerClose` is the shared `internal/PanelClose` (the
  same part as `DialogClose`), and the kernel `dialog` close part calls `event.stopPropagation()` on
  its click (Zag `dialog.connect` parity, kernel Task 3 ruling), so a document-level
  **bubble-phase** click listener never hears a `DrawerClose` press (default or `asChild`). A
  capture-phase listener does. DS has the same gap. Analytics attributes still land on the real
  button (`data-analytics-id`, `data-analytics-props`; `Drawer.test.tsx` "forwards
  data-analytics-id to the default DrawerClose icon <button>" and "preserves analytics on the
  cancel button via DrawerClose asChild"); the stop itself is pinned on the shared part in
  `Dialog.test.tsx` ("the close click does not bubble"). Removing the stop is a kernel decision for
  the swap.
