import type { FC } from 'react';

import {
  SegmentedControlSeparator,
  type SegmentedControlSeparatorProps,
} from '../../../components/SegmentedControl/SegmentedControlSeparator';

export type TabsSeparatorProps = SegmentedControlSeparatorProps;

/** A vertical rule between groups of triggers (the SegmentedControl separator, as components/Tabs). */
export const TabsSeparator: FC<TabsSeparatorProps> = props => (
  <SegmentedControlSeparator {...props} />
);

TabsSeparator.displayName = 'TabsSeparator';
