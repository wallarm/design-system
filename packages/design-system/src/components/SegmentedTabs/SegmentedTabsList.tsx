import type { FC, PropsWithChildren } from 'react';

import { Tabs as ArkUiTabs } from '@ark-ui/react/tabs';

import { cn } from '../../utils/cn';
import { useTestId } from '../../utils/testId';
import { segmentedControlIndicatorClassNames, segmentedControlVariants } from '../SegmentedControl';

export interface SegmentedTabsListProps extends PropsWithChildren {
  className?: string;
}

export const SegmentedTabsList: FC<SegmentedTabsListProps> = ({ children, className }) => {
  const testId = useTestId('list');

  return (
    <ArkUiTabs.List
      className={cn(
        segmentedControlVariants(),
        // No trigger of the open tab in the row (it sits in an overflow menu): no indicator.
        '[&:not(:has([data-part=trigger][data-selected]))>[data-part=indicator]]:opacity-0',
        className,
      )}
      data-testid={testId}
    >
      {children}
      <ArkUiTabs.Indicator className={cn(segmentedControlIndicatorClassNames)} />
    </ArkUiTabs.List>
  );
};
