import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { rowClasses } from './classes';
import { RuleTableParts } from './ruleTable.primitive';

export type RuleTableRowProps = ComponentProps<typeof RuleTableParts.Row>;

export function RuleTableRow({ className, ...props }: RuleTableRowProps) {
  const testId = useTestId(`row-${props.index}`);
  return (
    <RuleTableParts.Row data-testid={testId} {...props} className={cn(rowClasses, className)} />
  );
}
