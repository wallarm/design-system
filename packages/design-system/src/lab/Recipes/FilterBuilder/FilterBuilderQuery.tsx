import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { queryClasses } from './classes';

export type FilterBuilderQueryProps = ComponentProps<'output'>;

export function FilterBuilderQuery({ className, ...props }: FilterBuilderQueryProps) {
  const testId = useTestId('query');
  return (
    <output
      data-slot='filter-builder-query'
      data-testid={testId}
      {...props}
      className={cn(queryClasses, className)}
    />
  );
}
