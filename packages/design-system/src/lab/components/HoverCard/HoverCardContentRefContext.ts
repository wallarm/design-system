import { createContext, type RefObject } from 'react';

/** Internal: HoverCardContent fills it with its content element, for the reopen animation. */
export const HoverCardContentRefContext = createContext<RefObject<HTMLDivElement | null> | null>(
  null,
);
