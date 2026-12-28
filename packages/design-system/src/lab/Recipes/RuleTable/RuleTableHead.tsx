import type { ComponentProps } from 'react';

import { cn } from '../../../recipes';
import { headClasses } from './classes';
import { RuleTableParts } from './ruleTable.primitive';

export type RuleTableHeadProps = ComponentProps<typeof RuleTableParts.Head>;

export function RuleTableHead({ className, ...props }: RuleTableHeadProps) {
  return <RuleTableParts.Head {...props} className={cn(headClasses, className)} />;
}
