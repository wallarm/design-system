import type { FC } from 'react';
import { TabsContent, type TabsContentProps } from '../Tabs/TabsContent';

export type SegmentedTabsContentProps = TabsContentProps;

/**
 * The tabpanel, as the lab `TabsContent`: kept in the DOM (hidden), children mounted only while
 * selected, or from the first selection on with `keepMounted`.
 */
export const SegmentedTabsContent: FC<SegmentedTabsContentProps> = props => (
  <TabsContent {...props} />
);

SegmentedTabsContent.displayName = 'SegmentedTabsContent';
