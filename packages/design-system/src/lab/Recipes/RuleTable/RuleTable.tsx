import type { ComponentProps } from 'react';

import { cn } from '../../../recipes';
import { tableClasses } from './classes';
import { RuleTableParts } from './ruleTable.primitive';

export type RuleTableProps = ComponentProps<typeof RuleTableParts.Root>;

export function RuleTable({ className, ...props }: RuleTableProps) {
  return <RuleTableParts.Root {...props} className={cn(tableClasses, className)} />;
}
