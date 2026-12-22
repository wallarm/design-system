import type { FC } from 'react';

import { Tabs as ArkUiTabs } from '@ark-ui/react/tabs';

import { cn } from '../../../utils/cn';
import { tabsListIndicatorVariants } from '../classes';
import { useTabsSharedContext } from '../TabsSharedContext';

export const TabsListIndicator: FC = () => {
  const { variant } = useTabsSharedContext();

  return <ArkUiTabs.Indicator className={cn(tabsListIndicatorVariants({ variant }))} />;
};
