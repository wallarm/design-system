import type { ComponentProps } from 'react';

import { TokenInputRoot } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { rootClasses } from './classes';

export type FilterBuilderProps = ComponentProps<typeof TokenInputRoot>;

/** A filter field that takes typed, pasted and picked filters (`tokenInput`). */
export function FilterBuilder({ className, ...props }: FilterBuilderProps) {
  return <TokenInputRoot {...props} className={cn(rootClasses, className)} />;
}
