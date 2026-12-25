import { createContext } from 'react';

import type { TabsSize, TabsVariant } from '../types';

export interface TabsSharedContextValue {
  variant?: TabsVariant;
  size?: TabsSize;
}

export const TabsSharedContext = createContext<TabsSharedContextValue>({
  size: 'medium',
  variant: 'default',
});
