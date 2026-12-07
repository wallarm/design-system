import type { ComponentProps } from 'react';
import { useTestId } from '@wallarm-org/behaviors/react';
import { cn } from '../../../recipes';
import { splitterSeparatorClasses } from './classes';
import { SplitterParts } from './parts';

export type SplitterSeparatorProps = ComponentProps<typeof SplitterParts.Separator>;

export function SplitterSeparator({ className, ...props }: SplitterSeparatorProps) {
  const testId = useTestId('separator');
  const orientation = SplitterParts.useRoot(state => state.orientation) ?? 'horizontal';
  return (
    <SplitterParts.Separator
      data-testid={testId}
      {...props}
      className={cn(splitterSeparatorClasses[orientation], className)}
    />
  );
}
