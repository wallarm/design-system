import type { ComponentProps } from 'react';
import { SliderControl } from '@wallarm-org/behaviors/react';
import { cn } from '../../../recipes';
import { thresholdSliderControlClasses } from './classes';

export type ThresholdSliderControlProps = ComponentProps<typeof SliderControl>;

export function ThresholdSliderControl({ className, ...props }: ThresholdSliderControlProps) {
  return <SliderControl {...props} className={cn(thresholdSliderControlClasses, className)} />;
}
