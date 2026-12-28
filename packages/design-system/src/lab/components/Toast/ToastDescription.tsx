import type { ReactNode } from 'react';

import { ToastDescription as DescriptionPart } from '@wallarm-org/behaviors/react';

import { Text } from '../../../components/Text';
import { useTestId } from '../../../utils/testId';
import {
  OverflowTooltip,
  OverflowTooltipContent,
  OverflowTooltipTrigger,
} from '../OverflowTooltip';

export interface ToastDescriptionProps {
  children: ReactNode;
}

/** DS `ToastDescription` on the kernel description part: its id is the toast's `aria-describedby` (O1). */
export const ToastDescription = ({ children }: ToastDescriptionProps) => {
  const testId = useTestId('description');

  return (
    <OverflowTooltip>
      <OverflowTooltipTrigger>
        <DescriptionPart asChild>
          <Text size='sm' color='secondary-alt' lineClamp={4} data-testid={testId}>
            {children}
          </Text>
        </DescriptionPart>
      </OverflowTooltipTrigger>
      <OverflowTooltipContent>{children}</OverflowTooltipContent>
    </OverflowTooltip>
  );
};

ToastDescription.displayName = 'ToastDescription';
