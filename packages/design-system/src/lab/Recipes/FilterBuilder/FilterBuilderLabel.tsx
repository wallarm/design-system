import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { labelClasses } from './classes';

export type FilterBuilderLabelProps = ComponentProps<'span'>;

export function FilterBuilderLabel({ className, ...props }: FilterBuilderLabelProps) {
  const testId = useTestId('label');
  return (
    <span
      data-slot='filter-builder-label'
      data-testid={testId}
      {...props}
      className={cn(labelClasses, className)}
    />
  );
}
