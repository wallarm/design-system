import type { ComponentProps } from 'react';

import { TokenInputTokenRemove } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { tokenRemoveClasses } from './classes';

export type FilterBuilderTokenRemoveProps = ComponentProps<typeof TokenInputTokenRemove>;

export function FilterBuilderTokenRemove({ className, ...props }: FilterBuilderTokenRemoveProps) {
  return <TokenInputTokenRemove {...props} className={cn(tokenRemoveClasses, className)} />;
}
