import type { FC } from 'react';

import {
  SegmentedControlButton as DsSegmentedControlButton,
  type SegmentedControlButtonProps as DsSegmentedControlButtonProps,
} from '../../../components/SegmentedControl/SegmentedControlButton';

/** DS SegmentedControlButton's props without DS ButtonBase's `as`; `asChild` stays (§8, R223). */
export type SegmentedControlButtonProps = Omit<DsSegmentedControlButtonProps, 'as'>;

/** DS SegmentedControlButton, typed without `as`. */
export const SegmentedControlButton: FC<SegmentedControlButtonProps> = DsSegmentedControlButton;
