# Lab SearchModal — analytics gaps

- **Clear and Close (ESC) are internal, closed targets.** `SearchModalInput` renders the Clear
  button (`aria-label="Clear search"`, while there is a query) and the Close button
  (`aria-label="Close"`, the `ESC` key cap) itself; no consumer prop reaches either, so neither can
  carry `data-analytics-id` / `data-analytics-props`. DS has the same gap (recon D12). Their presses
  still bubble to a document listener, and they show up as `onQueryChange('', { reason:
  'clear-press' })` and `onOpenChange(false, { reason: 'close-press' })`. Seam deferred: exported
  `SearchModalClear` / `SearchModalClose` parts (additive) when a consumer needs to tag them.
- Every other target takes the full attribute surface on its real node: the trigger (`<button>` or
  its `asChild` element), the `<input>` (not the wrapper), each row (`<button>` or its `asChild`
  link) and the content (`role="dialog"`). Pinned in `SearchModal.test.tsx` ("analytics attributes
  land on the trigger, input, item and content").
