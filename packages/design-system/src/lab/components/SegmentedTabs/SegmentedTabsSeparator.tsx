import type { FC } from 'react';

import {
  SegmentedControlSeparator,
  type SegmentedControlSeparatorProps,
} from '../../../components/SegmentedControl/SegmentedControlSeparator';

export type SegmentedTabsSeparatorProps = SegmentedControlSeparatorProps;

/** A vertical rule between groups of pills. */
export const SegmentedTabsSeparator: FC<SegmentedTabsSeparatorProps> = props => (
  <SegmentedControlSeparator {...props} />
);

SegmentedTabsSeparator.displayName = 'SegmentedTabsSeparator';
