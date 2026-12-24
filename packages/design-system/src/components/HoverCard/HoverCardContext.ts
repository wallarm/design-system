import { createContext } from 'react';

/**
 * Internal. `true` under a HoverCard root outside its content: the trigger side. AvatarName reads
 * it to drop its overflow tooltip there, because the card shows the full name anyway and that
 * tooltip would repeat the trigger (a second element with the trigger's id) and flash just before
 * the card replaces it.
 */
export const HoverCardTriggerSideContext = createContext(false);
