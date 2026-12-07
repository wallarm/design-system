import type { ComponentProps } from 'react';
import { cn } from '../../../recipes';
import { choiceChipsClasses } from './classes';
import { ChoiceChipsParts } from './parts';

export type ChoiceChipsProps = ComponentProps<typeof ChoiceChipsParts.Root>;

export function ChoiceChips({ className, ...props }: ChoiceChipsProps) {
  return <ChoiceChipsParts.Root {...props} className={cn(choiceChipsClasses, className)} />;
}

ChoiceChips.displayName = 'ChoiceChips';
