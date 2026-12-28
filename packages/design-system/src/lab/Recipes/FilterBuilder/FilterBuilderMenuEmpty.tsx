import type { ComponentProps } from 'react';

import { TriggerMenuEmpty } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { menuEmptyClasses } from './classes';

export type FilterBuilderMenuEmptyProps = ComponentProps<typeof TriggerMenuEmpty>;

/** Its children show only while nothing matches. */
export function FilterBuilderMenuEmpty({ className, ...props }: FilterBuilderMenuEmptyProps) {
  return <TriggerMenuEmpty {...props} className={cn(menuEmptyClasses, className)} />;
}
