import { createContext, useContext } from 'react';

import type { TabsSize, TabsVariant } from '../../../components/Tabs/types';

export interface TabsContextValue {
  size: TabsSize;
  variant: TabsVariant;
  disabled: boolean;
}

export const TabsContext = createContext<TabsContextValue>({
  size: 'medium',
  variant: 'default',
  disabled: false,
});

export const useTabsContext = () => useContext(TabsContext);
