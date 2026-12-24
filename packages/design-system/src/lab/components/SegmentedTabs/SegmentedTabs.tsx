import type { FC } from 'react';

import {
  Tabs,
  type TabsProps,
  type TabsValueChangeDetails,
  type TabsValueChangeReason,
} from '../Tabs';
import { SegmentedTabsContext } from './SegmentedTabsContext';

export type SegmentedTabsValueChangeReason = TabsValueChangeReason;
export type SegmentedTabsValueChangeDetails = TabsValueChangeDetails;

export interface SegmentedTabsProps extends Omit<TabsProps, 'size' | 'variant'> {
  /** Stretches the list and every trigger to the container. */
  fullWidth?: boolean;
}

/**
 * The lab `Tabs` root (value, `details.cancel()`, panels mounted only while selected) dressed as
 * SegmentedControl: the look lives on `SegmentedTabsList` and `SegmentedTabsTrigger`.
 */
export const SegmentedTabs: FC<SegmentedTabsProps> = ({
  fullWidth = false,
  children,
  ...props
}) => (
  <Tabs {...props}>
    <SegmentedTabsContext value={fullWidth}>{children}</SegmentedTabsContext>
  </Tabs>
);

SegmentedTabs.displayName = 'SegmentedTabs';
