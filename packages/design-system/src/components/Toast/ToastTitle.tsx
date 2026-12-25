import type { FC, ReactNode, Ref } from 'react';

import { Toast as ArkToast, useToastContext } from '@ark-ui/react/toast';

import { useTestId } from '../../utils/testId';
import {
  OverflowTooltip,
  OverflowTooltipContent,
  OverflowTooltipTrigger,
} from '../OverflowTooltip';
import { Text } from '../Text';

export interface ToastTitleProps {
  children: ReactNode;
  variant?: 'extended' | 'simple';
  ref?: Ref<HTMLDivElement>;
}

/**
 * Title component for Toast.
 *
 * Displays the main title text with medium weight.
 * For simple variant, limits to 1 line with tooltip on overflow.
 */
export const ToastTitle: FC<ToastTitleProps> = ({ ref, children, variant = 'extended' }) => {
  const isSimple = variant === 'simple';
  const testId = useTestId('title');
  const toast = useToastContext();

  return (
    <OverflowTooltip>
      <OverflowTooltipTrigger>
        <ArkToast.Title asChild>
          <Text
            id={toast.getTitleProps().id}
            ref={ref}
            size='sm'
            weight='medium'
            color='primary-alt'
            lineClamp={isSimple ? 1 : 2}
            data-testid={testId}
          >
            {children}
          </Text>
        </ArkToast.Title>
      </OverflowTooltipTrigger>
      <OverflowTooltipContent>{children}</OverflowTooltipContent>
    </OverflowTooltip>
  );
};

ToastTitle.displayName = 'ToastTitle';
