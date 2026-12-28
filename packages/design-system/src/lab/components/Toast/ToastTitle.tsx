import type { ReactNode } from 'react';

import { ToastTitle as TitlePart } from '@wallarm-org/behaviors/react';

import { Text } from '../../../components/Text';
import { useTestId } from '../../../utils/testId';
import {
  OverflowTooltip,
  OverflowTooltipContent,
  OverflowTooltipTrigger,
} from '../OverflowTooltip';
import type { ToastVariant } from './types';

export interface ToastTitleProps {
  children: ReactNode;
  variant?: ToastVariant;
}

/** DS `ToastTitle` on the kernel title part: its id is the toast's `aria-labelledby` (O1). */
export const ToastTitle = ({ children, variant = 'extended' }: ToastTitleProps) => {
  const testId = useTestId('title');

  return (
    <OverflowTooltip>
      <OverflowTooltipTrigger>
        <TitlePart asChild>
          <Text
            size='sm'
            weight='medium'
            color='primary-alt'
            lineClamp={variant === 'simple' ? 1 : 2}
            data-testid={testId}
          >
            {children}
          </Text>
        </TitlePart>
      </OverflowTooltipTrigger>
      <OverflowTooltipContent>{children}</OverflowTooltipContent>
    </OverflowTooltip>
  );
};

ToastTitle.displayName = 'ToastTitle';
