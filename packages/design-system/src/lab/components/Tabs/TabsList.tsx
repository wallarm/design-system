import type { ComponentPropsWithRef, FC } from 'react';

import { TabsList as ListPart, TabsIndicator } from '@wallarm-org/behaviors/react';

import {
  Scroller,
  ScrollerNext,
  ScrollerPrevious,
  ScrollerViewport,
} from '../../../components/Scroller';
import { tabsListIndicatorVariants, tabsListVariants } from '../../../components/Tabs/classes';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { useTabsContext } from './TabsContext';

export type TabsListProps = ComponentPropsWithRef<'div'> & TestableProps & { asChild?: boolean };

/**
 * The tab bar: a layout wrapper (`data-slot='tabs-list'`, which DS CSS such as Drawer's selects on)
 * holding DS's `Scroller` (scroll buttons, fading viewport that reveals the selected tab), and
 * inside it the `tablist` that gets `ref` and the consumer's props (`aria-label`, `className`, …),
 * as components/Tabs puts them.
 */
export const TabsList: FC<TabsListProps> = ({
  className,
  children,
  'data-testid': ownTestId,
  ...props
}) => {
  const testId = useTestId('list');
  const viewportId = useTestId('list-viewport');
  const previousId = useTestId('list-previous');
  const nextId = useTestId('list-next');
  const indicatorId = useTestId('list-indicator');
  // A consumer's data-testid goes on the tablist with the rest of its props.
  const tablistTestId = useTestId('tablist', ownTestId);
  const { size, variant } = useTabsContext();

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
          <ListPart
            {...props}
            data-testid={tablistTestId}
            className={cn(tabsListVariants({ size }), className)}
          >
            {children}
            {/* The primitive's indicator writes Ark's inline position and move-only transition. */}
            <TabsIndicator
              data-testid={indicatorId}
              className={tabsListIndicatorVariants({ variant })}
            />
          </ListPart>
        </ScrollerViewport>
        <ScrollerNext data-testid={nextId} />
      </Scroller>
    </div>
  );
};

TabsList.displayName = 'TabsList';
