import type { FC } from 'react';

import { Tabs as ArkUiTabs } from '@ark-ui/react/tabs';

import { cn } from '../../../utils/cn';
import { useTestId } from '../../../utils/testId';
import { tabsListIndicatorVariants } from '../classes';
import { useTabsSharedContext } from '../TabsSharedContext';

export const TabsListIndicator: FC = () => {
  const testId = useTestId('list-indicator');
  const { variant } = useTabsSharedContext();

  return (
    <ArkUiTabs.Indicator
      data-testid={testId}
      className={cn(tabsListIndicatorVariants({ variant }))}
    />
  );
};

TabsListIndicator.displayName = 'TabsListIndicator';
