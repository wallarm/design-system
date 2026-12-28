// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// A button's async action as a hook, for any button: it is pending while the action runs, and
// presses do nothing until it settles.
// Porting note: the action half of `components/button/button.ts`, for a button the page renders
// itself; `ButtonRoot` (the `button` primitive) is the whole part.
import { type MouseEvent, useEffect, useLayoutEffect, useState } from 'react';

import {
  type ActionDetails,
  actionErrors,
  announcePending,
  runAction,
} from '../behaviors/core/action';
import { changeSource } from '../kernel/source';
import { box } from './usePrimitive';

/**
 * Options for `useAction`.
 * @experimental
 */
export interface UseActionOptions {
  /** Called with what the handler threw or its Promise rejected with, also once the button is gone. */
  onActionError?: (error: unknown) => void;
  /** Said once it has been pending for a second. Default "Loading". */
  pendingAnnouncement?: string;
}

/**
 * What `useAction` returns: spread `props` on the button.
 * @experimental
 */
export interface UseActionResult {
  /** Whether the Promise the last press returned is still running. Presses do nothing meanwhile. */
  pending: boolean;
  /** Why the last press failed, until the next one. */
  error: unknown;
  props: {
    onClick: (event: MouseEvent<HTMLElement>) => void;
    'aria-busy'?: true;
    'aria-disabled'?: true;
    'data-pending'?: '';
  };
}

/**
 * Runs a button's async `handler`: while the Promise it returns is running, the button is pending
 * and presses do nothing until it settles. Spread the returned `props` on the button.
 * @experimental
 */
export function useAction(
  handler: (event: MouseEvent<HTMLElement>, details: ActionDetails) => unknown,
  options: UseActionOptions = {},
): UseActionResult {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>();
  // Read by presses that come before React renders the pending state.
  const [running] = useState(() => box(false));
  const [latest] = useState(() => box(options));
  useLayoutEffect(() => latest.set(options));
  const { pendingAnnouncement } = options;
  useEffect(
    () => (pending ? announcePending(pendingAnnouncement) : undefined),
    [pending, pendingAnnouncement],
  );

  const onClick = (event: MouseEvent<HTMLElement>) => {
    // Preventing the click stops a second submit.
    if (running.get()) return event.preventDefault();
    const button = event.currentTarget;
    actionErrors.delete(button);
    setError(undefined);
    runAction(details => handler(event, details), changeSource('press', event.nativeEvent), {
      pending: next => {
        running.set(next);
        setPending(next);
      },
      done: () => undefined,
      failed: reason => {
        actionErrors.set(button, reason);
        // An updater, so a thrown function is stored, not called.
        setError(() => reason);
        latest.get().onActionError?.(reason);
      },
    });
  };
  return {
    pending,
    error,
    props: {
      onClick,
      ...(pending && { 'aria-busy': true, 'aria-disabled': true, 'data-pending': '' }),
    },
  };
}
