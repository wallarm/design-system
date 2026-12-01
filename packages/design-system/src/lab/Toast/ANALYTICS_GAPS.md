# Lab Toast — analytics gaps

- **The Close button is internal, a closed target.** Every toast renders its own Close (`aria-label="Close"`,
  `{id}--close`, while `closable` is not `false`); no consumer prop reaches it, so it cannot carry
  `data-analytics-id` / `data-analytics-props`. DS has the same gap (recon `toast.md` D6). Its press
  still bubbles to a document listener, and a consumer can watch `toaster.isVisible(id)`. Seam
  deferred: an `onDismiss` option or a `closeProps` slot (additive, spec §5) when a consumer needs
  to tag it.
- Everything else is the consumer's: `actions` are consumer nodes (`ToastActions` is a plain `div`),
  so their attributes land on the real buttons; a custom `icon` is the consumer's element (cloned
  with `size` and a color class only).
