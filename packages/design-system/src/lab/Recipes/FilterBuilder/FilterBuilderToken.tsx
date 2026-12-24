import type { ComponentProps } from 'react';

import { TestIdProvider, TokenInputToken, useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { tokenClasses } from './classes';

export interface FilterBuilderTokenProps extends ComponentProps<typeof TokenInputToken> {
  /** The token's id: keys its test id, the base of the parts inside. */
  value: string;
}

/** One filter, rendered by the root's `renderToken`. */
export function FilterBuilderToken({ value, className, ...props }: FilterBuilderTokenProps) {
  const testId = useTestId(`token-${value}`, props['data-testid']);
  return (
    <TestIdProvider value={testId}>
      <TokenInputToken data-testid={testId} {...props} className={cn(tokenClasses, className)} />
    </TestIdProvider>
  );
}
