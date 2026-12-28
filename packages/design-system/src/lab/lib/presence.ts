import { useLayoutEffect, useRef, useState } from 'react';

import { whenExitEnds } from '@wallarm-org/behaviors';

/**
 * Ark `Presence` on the behaviors exit helper: mounted while `present`, and after it turns false
 * until the element's exit animation (`data-state="closed"`) ends. Put `attach` (a callback ref) and
 * `data-state` on the element.
 */
export function usePresence(present: boolean) {
  const [mounted, setMounted] = useState(present);
  const node = useRef<HTMLElement | null>(null);
  const attach = (el: HTMLElement | null) => {
    node.current = el;
  };
  if (present && !mounted) setMounted(true);
  useLayoutEffect(() => {
    const el = node.current;
    if (present || !mounted) return;
    if (!el) {
      setMounted(false);
      return;
    }
    return whenExitEnds(el, () => setMounted(false));
  }, [present, mounted]);
  return { mounted, attach, state: present ? ('open' as const) : ('closed' as const) };
}
