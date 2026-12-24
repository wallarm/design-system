import { type RefObject, useContext, useEffect, useState } from 'react';

import { PortalContainerContext } from '../../../lib/portal/PortalContainerContext';

/**
 * Where DS overlays portal to: the `PortalContainerContext` element, as `lib/portal/Portal.tsx`
 * reads it, or `null` for the body. `undefined` until a given container is read, after the first
 * commit (a ref can't be read in render); render nothing until then, so no content mounts in the
 * body and moves. Read in a passive effect, as Ark's Portal does: a layout effect runs before the
 * ref of a later sibling or an ancestor is attached in the same commit.
 */
export function usePortalContainer(): HTMLElement | null | undefined {
  const ref = useContext(PortalContainerContext);
  const [read, setRead] = useState<{
    ref: RefObject<HTMLElement | null>;
    element: HTMLElement | null;
  } | null>(null);
  useEffect(() => {
    if (ref) setRead({ ref, element: ref.current });
  }, [ref]);
  if (!ref) return null;
  return read?.ref === ref ? read.element : undefined;
}
