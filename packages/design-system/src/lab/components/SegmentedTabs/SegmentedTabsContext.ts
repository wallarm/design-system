import { createContext, useContext } from 'react';

/** `fullWidth` of the root, for the list and the triggers. */
export const SegmentedTabsContext = createContext(false);

export const useSegmentedTabsFullWidth = () => useContext(SegmentedTabsContext);
