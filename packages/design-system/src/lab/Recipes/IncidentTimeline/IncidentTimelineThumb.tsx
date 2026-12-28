import type { ComponentProps } from 'react';

import { SliderThumb, useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { thumbClasses } from './classes';

export type IncidentTimelineThumbProps = ComponentProps<typeof SliderThumb>;

export function IncidentTimelineThumb({ className, ...props }: IncidentTimelineThumbProps) {
  const testId = useTestId(`thumb-${props.index}`);
  return <SliderThumb data-testid={testId} {...props} className={cn(thumbClasses, className)} />;
}
