import { type FC, type PropsWithChildren } from 'react';

import type { TabsSize, TabsVariant } from '../types';
import { TabsSharedContext } from './TabsSharedContext';

interface TabsSharedContextProviderProps extends PropsWithChildren {
  size?: TabsSize;
  variant?: TabsVariant;
}

export const TabsSharedContextProvider: FC<TabsSharedContextProviderProps> = ({
  children,
  size = 'medium',
  variant = 'default',
}) => <TabsSharedContext.Provider value={{ size, variant }}>{children}</TabsSharedContext.Provider>;
