import type { FC, ReactNode } from 'react';

import { Tabs as ArkUiTabs } from '@ark-ui/react/tabs';

import { cn } from '../../utils/cn';
import { useTestId } from '../../utils/testId';

export interface SegmentedTabsContentProps {
  value: string;
  children: ReactNode;
  asChild?: boolean;
}

export const SegmentedTabsContent: FC<SegmentedTabsContentProps> = ({
  value,
  children,
  asChild = false,
}) => {
  const testId = useTestId('content');

  return (
    <ArkUiTabs.Content
      className={cn(
        'transition-opacity duration-fade outline-none motion-reduce:transition-none starting:opacity-0',
      )}
      data-testid={testId}
      value={value}
      asChild={asChild}
    >
      {children}
    </ArkUiTabs.Content>
  );
};
