import { createContext, type RefObject, useContext } from 'react';
import type { TabsSize, TabsVariant } from '../../components/Tabs/types';

export interface TabsContextValue {
  scrollRef: RefObject<HTMLDivElement | null>;
  size: TabsSize;
  variant: TabsVariant;
  disabled: boolean;
  /** The selected value, so a panel mounts its children only while selected. */
  value: string | null;
}

export const TabsContext = createContext<TabsContextValue>({
  scrollRef: { current: null },
  size: 'medium',
  variant: 'default',
  disabled: false,
  value: null,
});

export const useTabsContext = () => useContext(TabsContext);
