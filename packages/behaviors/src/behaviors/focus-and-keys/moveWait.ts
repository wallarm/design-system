// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// A move to an item that isn't rendered yet, like a virtualized row, waits only
// while the person stays put. An item removed with focus, like a row scrolled
// out, drops focus to the body without leaving, so a key, press or focus does.

/**
 * Calls `leave` once the person presses a key or the page, or focus goes elsewhere, with what
 * took focus and the event. Returns its cleanup.
 * @experimental
 */
export function watchMoveWait(
  from: Element | null,
  leave: (target: EventTarget | null, event?: Event) => void,
): () => void {
  if (typeof document === 'undefined') return () => undefined;
  const doc = from?.ownerDocument ?? document;
  let watching = true;
  // The render a move starts can blur the element focus left and keep it in the page, like a day
  // shown again outside the next month, so a blur only counts once that render is done.
  let rendered = false;
  const timer = setTimeout(() => {
    rendered = true;
  });
  const stop = () => {
    watching = false;
    clearTimeout(timer);
    doc.removeEventListener('focusin', focusIn, true);
    doc.removeEventListener('focusout', focusOut, true);
    doc.removeEventListener('pointerdown', pressed, true);
    doc.removeEventListener('keydown', pressed, true);
  };
  const left = (target: EventTarget | null, event?: Event) => {
    if (!watching) return;
    stop();
    leave(target, event);
  };
  const focusIn = (event: FocusEvent) => left(event.target, event);
  const pressed = (event: Event) => left(null, event);
  const focusOut = (event: FocusEvent) => {
    if (rendered && from && event.target === from && !event.relatedTarget) {
      queueMicrotask(() => {
        if (from.isConnected && doc.activeElement !== from) left(null);
      });
    }
  };
  doc.addEventListener('focusin', focusIn, true);
  doc.addEventListener('focusout', focusOut, true);
  doc.addEventListener('pointerdown', pressed, true);
  doc.addEventListener('keydown', pressed, true);
  return stop;
}
