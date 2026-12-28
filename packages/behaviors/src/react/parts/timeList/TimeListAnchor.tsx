import { type ReactElement, useState } from 'react';

import type { TimeListApi, TimeListState } from '../../../primitives/timeList/timeListPrimitive';
import { Slot } from '../../Slot';
import { useTimeListState } from './TimeList';

/** @experimental */
export interface TimeListAnchorProps {
  /** One element, like a segment, that may take focus. */
  children: ReactElement;
}

const selectAnchor = (state: TimeListState, api: TimeListApi) => api.anchorAttrs(state);

/**
 * No element of its own: while its child holds focus, puts the enclosing TimeList's
 * `aria-controls` and `aria-activedescendant` on it. Wrap each segment of the field, so the
 * focused one names the list's highlight (published as `TimeListAnchor`).
 * @experimental
 */
export function Anchor({ children }: TimeListAnchorProps) {
  const [focused, setFocused] = useState(false);
  const anchor = useTimeListState(selectAnchor);
  const handleFocus = () => setFocused(true);
  const handleBlur = () => setFocused(false);
  return (
    <Slot onFocus={handleFocus} onBlur={handleBlur} {...(focused ? anchor : undefined)}>
      {children}
    </Slot>
  );
}
Anchor.displayName = 'TimeListAnchor';
