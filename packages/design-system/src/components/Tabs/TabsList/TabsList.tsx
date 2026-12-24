import type { FC, ReactNode } from 'react';

import { Tabs as ArkUiTabs } from '@ark-ui/react/tabs';

import { cn } from '../../../utils/cn';
import { useTestId } from '../../../utils/testId';
import { Scroller, ScrollerPrevious, ScrollerViewport, ScrollerNext } from '../../Scroller';
import { tabsListVariants } from '../classes';
import { useTabsSharedContext } from '../TabsSharedContext';
import { TabsListIndicator } from './TabsListIndicator';
export interface TabsListProps {
  className?: string;
  children: ReactNode;
}
export const TabsList: FC<TabsListProps> = ({ className, children }) => {
  const testId = useTestId('list');
  const viewportId = useTestId('list-viewport');
  const previousId = useTestId('list-previous');
  const nextId = useTestId('list-next');
  const { size } = useTabsSharedContext();
  return (
    <div
      className='relative border-b-1 border-border-primary-light'
      data-slot='tabs-list'
      data-testid={testId}
    >
      <Scroller>
        <ScrollerPrevious data-testid={previousId} />
        {/* ScrollerViewport's -m-4 p-4 keeps the bottom-[-1px] indicator and focus rings unclipped. */}
        <ScrollerViewport tabIndex={-1} data-testid={viewportId}>
          <ArkUiTabs.List className={cn(tabsListVariants({ size }), className)}>
            {children}
            <TabsListIndicator />
          </ArkUiTabs.List>
        </ScrollerViewport>
        <ScrollerNext data-testid={nextId} />
      </Scroller>
    </div>
  );
};
TabsList.displayName = 'TabsList';
