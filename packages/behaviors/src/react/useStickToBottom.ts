import { useLayoutEffect, useState, useSyncExternalStore } from 'react';

import {
  createStickToBottom,
  type StickToBottomOptions,
  type StickToBottomState,
} from '../behaviors/lists/stickToBottom';
import { box } from './usePrimitive';

/**
 * Keeps a growing log scrolled to its end while the reader is there (`createStickToBottom`
 * for React). Put `ref` on the scroller; show a "Jump to latest" button that calls
 * `scrollToBottom` while `!state.following`. One log for the component's lifetime; its options
 * read the latest committed ones.
 * @experimental
 */
export function useStickToBottom(options: StickToBottomOptions = {}): {
  ref: (el: HTMLElement | null) => (() => void) | undefined;
  state: StickToBottomState;
  scrollToBottom: (options?: { behavior?: ScrollBehavior }) => void;
} {
  const [{ log, latest, ref }] = useState(() => {
    const latest = box(options);
    const log = createStickToBottom(() => latest.get());
    // Made once, so React never sees a new ref and reconnects the scroller.
    const ref = (el: HTMLElement | null) => (el ? log.connect(el) : undefined);
    return { latest, log, ref };
  });
  useLayoutEffect(() => {
    latest.set(options);
  });
  const state = useSyncExternalStore(log.subscribe, log.get, log.get);
  return { ref, state, scrollToBottom: log.scrollToBottom };
}
