// A copy button's state in React.
// Ours: `createCopy` for React.
import { useEffect, useLayoutEffect, useState } from 'react';

import { type Copy, type CopyOptions, createCopy } from '../behaviors/selection/copy';
import { box } from './usePrimitive';

/**
 * What `useCopy` returns.
 * @experimental
 */
export interface UseCopyResult {
  /** Whether a copy happened within the last `resetDelay`: show a check, say "Copied". */
  copied: boolean;
  /** Copies the text, or what the function returns at the press. */
  copy: Copy['copy'];
  /** Turns `copied` back to false now. */
  reset: Copy['reset'];
}

/**
 * A copy button's state (`createCopy` for React): call `copy` from the click, show `copied`.
 * The options read the latest committed ones.
 *
 * ```tsx
 * const { copied, copy } = useCopy({ onCopied: () => toast('Token copied') });
 * <button type='button' onClick={() => copy(token)}>{copied ? 'Copied' : 'Copy'}</button>
 * ```
 * @experimental
 */
export function useCopy(options: CopyOptions = {}): UseCopyResult {
  const [copied, setCopied] = useState(false);
  const [{ clipboard, latest }] = useState(() => {
    const latest = box(options);
    const clipboard = createCopy(() => ({
      ...latest.get(),
      onCopiedChange: next => {
        setCopied(next);
        latest.get().onCopiedChange?.(next);
      },
    }));
    return { clipboard, latest };
  });
  useLayoutEffect(() => {
    latest.set(options);
  });
  useEffect(() => clipboard.destroy, [clipboard]);
  return { copied, copy: clipboard.copy, reset: clipboard.reset };
}
