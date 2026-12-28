import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { cellClasses } from './classes';
import { RuleTableParts } from './ruleTable.primitive';

export type RuleTableCellProps = ComponentProps<typeof RuleTableParts.Cell>;

export function RuleTableCell({ className, ...props }: RuleTableCellProps) {
  const testId = useTestId(`cell-${props.row}-${props.col}`);
  return (
    <RuleTableParts.Cell data-testid={testId} {...props} className={cn(cellClasses, className)} />
  );
}
