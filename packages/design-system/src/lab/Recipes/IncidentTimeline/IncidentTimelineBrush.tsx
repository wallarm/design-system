import type { ComponentProps } from 'react';

import {
  SliderControl,
  SliderRange,
  SliderRoot,
  SliderTrack,
  useTestId,
} from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { brushClasses, controlClasses, rangeClasses, trackClasses } from './classes';

export type IncidentTimelineBrushProps = ComponentProps<typeof SliderRoot>;

/** A range slider over the bars: its children (the bars and the thumbs) sit on its track. */
export function IncidentTimelineBrush({
  className,
  children,
  ...props
}: IncidentTimelineBrushProps) {
  const testId = useTestId('range');
  return (
    <SliderRoot data-testid={testId} {...props} className={cn(brushClasses, className)}>
      <SliderControl className={controlClasses}>
        <SliderTrack className={trackClasses}>
          <SliderRange className={rangeClasses} />
        </SliderTrack>
        {children}
      </SliderControl>
    </SliderRoot>
  );
}
