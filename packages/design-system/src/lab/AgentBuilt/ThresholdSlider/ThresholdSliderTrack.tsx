import type { ComponentProps } from 'react';
import { SliderTrack } from '@wallarm-org/behaviors/react';
import { cn } from '../../../recipes';
import { thresholdSliderTrackClasses } from './classes';

export type ThresholdSliderTrackProps = ComponentProps<typeof SliderTrack>;

export function ThresholdSliderTrack({ className, ...props }: ThresholdSliderTrackProps) {
  return <SliderTrack {...props} className={cn(thresholdSliderTrackClasses, className)} />;
}
