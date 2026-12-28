import type { FC } from 'react';

import { cn } from '../../../utils/cn';
import { TabsContent, type TabsContentProps } from '../Tabs/TabsContent';

export type SegmentedTabsContentProps = TabsContentProps;

/**
 * The tabpanel, as the lab `TabsContent`: in the page only while selected, or from the first
 * selection on with `keepMounted`.
 */
export const SegmentedTabsContent: FC<SegmentedTabsContentProps> = ({ className, ...props }) => (
  <TabsContent
    {...props}
    className={cn(
      'transition-opacity duration-fade outline-none motion-reduce:transition-none starting:opacity-0',
      className,
    )}
  />
);

SegmentedTabsContent.displayName = 'SegmentedTabsContent';
