import type { ComponentProps } from 'react';
import { SliderRange } from '@wallarm-org/behaviors/react';
import { cn } from '../../../recipes';
import { thresholdSliderRangeClasses } from './classes';

export type ThresholdSliderRangeProps = ComponentProps<typeof SliderRange>;

export function ThresholdSliderRange({ className, ...props }: ThresholdSliderRangeProps) {
  return <SliderRange {...props} className={cn(thresholdSliderRangeClasses, className)} />;
}
