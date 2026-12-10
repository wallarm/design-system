import { createContext } from 'react';

/**
 * Internal, not exported from index.ts, as in components/Tooltip. `true` holds every lab Tooltip
 * below it closed: an open request is canceled and an open one closes. HoverCard provides it on its
 * trigger side while the card is up; its content resets it to `false`.
 */
export const SuppressTooltipsContext = createContext(false);
