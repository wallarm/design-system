import type { ComponentProps } from 'react';
import { useTestId } from '@wallarm-org/behaviors/react';
import { cn } from '../../../recipes';
import { choiceChipsClearClasses } from './classes';
import { ChoiceChipsParts } from './parts';

export type ChoiceChipsClearProps = ComponentProps<typeof ChoiceChipsParts.Clear>;

export function ChoiceChipsClear({
  className,
  children = 'Clear',
  ...props
}: ChoiceChipsClearProps) {
  const testId = useTestId('clear');
  return (
    <ChoiceChipsParts.Clear
      data-testid={testId}
      {...props}
      className={cn(choiceChipsClearClasses, className)}
    >
      {children}
    </ChoiceChipsParts.Clear>
  );
}

ChoiceChipsClear.displayName = 'ChoiceChipsClear';
