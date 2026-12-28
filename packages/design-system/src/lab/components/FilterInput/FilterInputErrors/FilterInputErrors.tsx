import type { FC, ReactNode } from 'react';

import { Alert } from '../../../../components/Alert/Alert';
import { AlertContent } from '../../../../components/Alert/AlertContent';
import { AlertIcon } from '../../../../components/Alert/AlertIcon';
import { Text } from '../../../../components/Text';
import { useTestId } from '../../../../utils/testId';
import {
  OverflowTooltip,
  OverflowTooltipContent,
  OverflowTooltipTrigger,
} from '../../OverflowTooltip';

// DS `AlertTitle` on the lab OverflowTooltip (DS's reaches Ark through its OverflowTooltip).
const AlertTitle: FC<{ children: ReactNode }> = ({ children }) => {
  const testId = useTestId('title');
  return (
    <OverflowTooltip>
      <OverflowTooltipTrigger>
        <Text data-testid={testId} size='sm' weight='medium' color='primary'>
          {children}
        </Text>
      </OverflowTooltipTrigger>
      <OverflowTooltipContent>{children}</OverflowTooltipContent>
    </OverflowTooltip>
  );
};

export interface FilterInputErrorsProps {
  errors: string[];
}

export const FilterInputErrors: FC<FilterInputErrorsProps> = ({ errors }) => {
  if (errors.length === 0) return null;

  const title =
    errors.length === 1 ? 'Filter contains 1 issue:' : `Filter contains ${errors.length} issues:`;

  return (
    <Alert
      color='destructive'
      className='transition-opacity duration-fade motion-reduce:transition-none starting:opacity-0'
    >
      <AlertIcon />
      <AlertContent>
        <AlertTitle>{title}</AlertTitle>
        {/* Skip AlertDescription: it wraps in <p>, and <ul> inside <p> is
            invalid HTML and triggers a hydration error. */}
        <ul className='ms-[21px] list-disc text-sm text-text-secondary'>
          {errors.map((err, idx) => (
            // errors may repeat (same message for different chips); idx disambiguates
            <li key={idx}>{err}</li>
          ))}
        </ul>
      </AlertContent>
    </Alert>
  );
};

FilterInputErrors.displayName = 'FilterInputErrors';
