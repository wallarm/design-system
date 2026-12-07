import type { ComponentProps } from 'react';
import { TestIdProvider, useTestId } from '@wallarm-org/behaviors/react';
import { Check } from '../../../icons';
import { cn } from '../../../recipes';
import { choiceChipsCheckClasses, choiceChipsChipClasses } from './classes';
import { ChoiceChipsParts } from './parts';

export type ChoiceChipsChipProps = ComponentProps<typeof ChoiceChipsParts.Chip>;

export function ChoiceChipsChip({ className, children, ...props }: ChoiceChipsChipProps) {
  const testId = useTestId(`chip-${props.value}`);
  const on = ChoiceChipsParts.useRoot(state => state.value.includes(props.value));
  return (
    <ChoiceChipsParts.Chip
      data-testid={testId}
      {...props}
      className={cn(choiceChipsChipClasses, className)}
    >
      {on && <Check aria-hidden className={choiceChipsCheckClasses} />}
      <TestIdProvider value={testId}>{children}</TestIdProvider>
    </ChoiceChipsParts.Chip>
  );
}

ChoiceChipsChip.displayName = 'ChoiceChipsChip';
