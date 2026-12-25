import type { FC, ReactNode, Ref } from 'react';

import { Toast as ArkToast, useToastContext } from '@ark-ui/react/toast';

import { useTestId } from '../../utils/testId';
import {
  OverflowTooltip,
  OverflowTooltipContent,
  OverflowTooltipTrigger,
} from '../OverflowTooltip';
import { Text } from '../Text';

export interface ToastDescriptionProps {
  children: ReactNode;
  ref?: Ref<HTMLDivElement>;
}

/**
 * Description component for Toast.
 *
 * Displays secondary description text with regular weight and secondary color.
 * Supports text truncation with configurable max lines.
 * Shows a tooltip with full text when content is truncated.
 */
export const ToastDescription: FC<ToastDescriptionProps> = ({ ref, children }) => {
  const testId = useTestId('description');
  const toast = useToastContext();

  return (
    <OverflowTooltip>
      <OverflowTooltipTrigger>
        <ArkToast.Description asChild>
          <Text
            id={toast.getDescriptionProps().id}
            ref={ref}
            size='sm'
            color='secondary-alt'
            lineClamp={4}
            data-testid={testId}
          >
            {children}
          </Text>
        </ArkToast.Description>
      </OverflowTooltipTrigger>
      <OverflowTooltipContent>{children}</OverflowTooltipContent>
    </OverflowTooltip>
  );
};

ToastDescription.displayName = 'ToastDescription';
