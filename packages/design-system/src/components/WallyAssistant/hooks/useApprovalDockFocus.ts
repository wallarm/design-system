import { type FocusEventHandler, type RefObject, useEffect, useRef } from 'react';

/**
 * Keeps focus in the approval dock: spread on `ChatFooter`. Focus inside a docked approval card is
 * tracked; React ignores the blur a removed node fires, so this stays true when the focused card
 * leaves the dock and remounts inline (a new instance that can't run ApprovalCard's own handoff).
 * Checked after every commit; a no-op unless focus fell to <body> from the dock.
 */
export const useApprovalDockFocus = (): {
  ref: RefObject<HTMLDivElement | null>;
  onFocus: FocusEventHandler<HTMLDivElement>;
  onBlur: FocusEventHandler<HTMLDivElement>;
} => {
  const ref = useRef<HTMLDivElement>(null);
  const dockFocus = useRef(false);

  useEffect(() => {
    if (!dockFocus.current) return;
    const active = document.activeElement;
    if (active && active !== document.body) return;
    dockFocus.current = false;
    ref.current
      ?.querySelector<HTMLElement>('[data-slot="approval-card"] button:not(:disabled)')
      ?.focus({ preventScroll: true });
  });

  return {
    ref,
    onFocus: e => {
      dockFocus.current =
        e.target instanceof Element && !!e.target.closest('[data-slot="approval-card"]');
    },
    onBlur: e => {
      if (!e.currentTarget.contains(e.relatedTarget)) dockFocus.current = false;
    },
  };
};
