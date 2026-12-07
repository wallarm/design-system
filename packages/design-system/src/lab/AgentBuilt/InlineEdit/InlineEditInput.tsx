import type { ComponentProps } from 'react';
import { useTestId } from '@wallarm-org/behaviors/react';
import { cn } from '../../../recipes';
import { inlineEditInputClasses } from './classes';
import { InlineEditParts } from './parts';

export type InlineEditInputProps = ComponentProps<typeof InlineEditParts.Input>;

export function InlineEditInput({ className, ...props }: InlineEditInputProps) {
  const testId = useTestId('input');
  return (
    <InlineEditParts.Input
      data-testid={testId}
      {...props}
      className={cn(inlineEditInputClasses, className)}
    />
  );
}
