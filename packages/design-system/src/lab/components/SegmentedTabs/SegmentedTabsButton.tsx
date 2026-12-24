import type { FC } from 'react';

import {
  SegmentedControlButton,
  type SegmentedControlButtonProps,
} from '../SegmentedControl/SegmentedControlButton';

/** No `as`; `asChild` stays (§8, R223). */
export type SegmentedTabsButtonProps = SegmentedControlButtonProps;

/** A button in the row styled like a pill (e.g. a "More" menu); not a tab. */
export const SegmentedTabsButton: FC<SegmentedTabsButtonProps> = props => (
  <SegmentedControlButton {...props} />
);

SegmentedTabsButton.displayName = 'SegmentedTabsButton';
