import type { FC, MouseEvent, Ref } from 'react';

import { Button, type ButtonProps } from '../../../components/Button';
import { useTestId } from '../../../utils/testId';
import { useCalendarContext } from './CalendarContext';

export interface CalendarResetButtonProps extends Omit<ButtonProps, 'ref' | 'as'> {
  ref?: Ref<HTMLButtonElement>;
}

/**
 * Clears the value (`clear-press`), shows today's month and focuses today's day (OB-C16: Ark
 * focused the trigger behind the open popover), then calls `onClick`.
 */
export const CalendarResetButton: FC<CalendarResetButtonProps> = ({
  children = 'Reset',
  variant = 'ghost',
  color = 'neutral',
  size = 'small',
  onClick,
  'data-testid': testIdProp,
  ...props
}) => {
  const { api } = useCalendarContext();
  const testId = useTestId('reset', testIdProp);
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    api.clear();
    onClick?.(event);
  };

  return (
    <Button
      variant={variant}
      color={color}
      size={size}
      {...props}
      data-testid={testId}
      onClick={handleClick}
    >
      {children}
    </Button>
  );
};

CalendarResetButton.displayName = 'CalendarResetButton';
