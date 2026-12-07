import type { ComponentProps } from 'react';
import { useTestId } from '@wallarm-org/behaviors/react';
import { cn } from '../../../recipes';
import { choiceChipsCountClasses } from './classes';
import { ChoiceChipsParts } from './parts';

export type ChoiceChipsCountProps = ComponentProps<typeof ChoiceChipsParts.Count>;

export function ChoiceChipsCount({ className, children, ...props }: ChoiceChipsCountProps) {
  const testId = useTestId('count');
  return (
    <>
      {/* jsdom joins the name with no space between flex items: "High 12", not "High12". */}{' '}
      <ChoiceChipsParts.Count
        data-testid={testId}
        {...props}
        className={cn(choiceChipsCountClasses, className)}
      >
        {children}
      </ChoiceChipsParts.Count>
    </>
  );
}

ChoiceChipsCount.displayName = 'ChoiceChipsCount';
