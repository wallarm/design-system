import type { ComponentProps } from 'react';
import { useTestId } from '@wallarm-org/behaviors/react';
import { cn } from '../../../recipes';
import { splitterPanelClasses } from './classes';
import { SplitterParts } from './parts';

export type SplitterPanelProps = ComponentProps<typeof SplitterParts.Panel>;

export function SplitterPanel({ className, ...props }: SplitterPanelProps) {
  const testId = useTestId(`panel-${props.value}`);
  return (
    <SplitterParts.Panel
      data-testid={testId}
      {...props}
      className={cn(splitterPanelClasses, className)}
    />
  );
}
