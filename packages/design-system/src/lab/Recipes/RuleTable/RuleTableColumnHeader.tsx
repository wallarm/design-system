import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { columnHeaderClasses } from './classes';
import { RuleTableParts } from './ruleTable.primitive';

export type RuleTableColumnHeaderProps = ComponentProps<typeof RuleTableParts.ColumnHeader>;

export function RuleTableColumnHeader({ className, ...props }: RuleTableColumnHeaderProps) {
  const testId = useTestId(`column-header-${props.col}`);
  return (
    <RuleTableParts.ColumnHeader
      data-testid={testId}
      scope='col'
      {...props}
      className={cn(columnHeaderClasses, className)}
    />
  );
}
