import { useState } from 'react';

import type { RovingScope } from '@wallarm-org/behaviors';
import { useToolbarScope } from '@wallarm-org/behaviors/react';

/**
 * The scope of the lab Toolbar a member (a ToggleGroup, a ToggleButton, a SegmentedControl) sits
 * in, for its `scope` prop. React context also reaches into portals, so once mounted it joins only a toolbar it sits
 * in, in the DOM. `ref` goes on the member's element; `key` remounts it when that changes, since
 * the primitive reads `scope` once, on mount.
 */
export function useToolbarMember<T extends HTMLElement>() {
  const toolbarScope = useToolbarScope();
  const [el, setEl] = useState<T | null>(null);
  const inToolbar =
    toolbarScope !== undefined &&
    (el === null || el.parentElement?.closest('[role=toolbar]') != null);
  // `null`: the React part would join the toolbar around on its own otherwise.
  const scope: RovingScope | null = inToolbar ? toolbarScope : null;
  return {
    scope,
    ref: setEl,
    key: inToolbar ? 'toolbar' : 'own',
  };
}
