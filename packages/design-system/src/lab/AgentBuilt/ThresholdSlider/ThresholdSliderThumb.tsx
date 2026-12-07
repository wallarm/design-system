import type { ComponentProps } from 'react';
import { SliderThumb, useTestId } from '@wallarm-org/behaviors/react';
import { cn } from '../../../recipes';
import { thresholdSliderThumbClasses } from './classes';

export interface ThresholdSliderThumbProps extends ComponentProps<typeof SliderThumb> {
  /** 0 is the warning thumb, 1 the critical one. */
  index: 0 | 1;
}

export function ThresholdSliderThumb({ className, ...props }: ThresholdSliderThumbProps) {
  const testId = useTestId(props.index === 0 ? 'thumb-warning' : 'thumb-critical');
  return (
    <SliderThumb
      data-testid={testId}
      {...props}
      className={cn(thresholdSliderThumbClasses, className)}
    />
  );
}
