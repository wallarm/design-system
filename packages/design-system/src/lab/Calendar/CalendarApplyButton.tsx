import type { FC, MouseEvent, Ref } from 'react';
import { Button, type ButtonProps } from '../../components/Button';
import { useTestId } from '../../utils/testId';
import { useCalendarContext } from './CalendarContext';

export interface CalendarApplyButtonProps extends Omit<ButtonProps, 'ref' | 'as'> {
  ref?: Ref<HTMLButtonElement>;
}

/**
 * Calls `onClick`, then closes the popover with `action-press`, focus back on the trigger
 * (OB-C14: Ark left it on the unmounted button). Inline (no `CalendarContent`) it only calls `onClick`.
 */
export const CalendarApplyButton: FC<CalendarApplyButtonProps> = ({
  children = 'Apply',
  variant = 'primary',
  color = 'brand',
  size = 'small',
  onClick,
  'data-testid': testIdProp,
  ...props
}) => {
  const { close } = useCalendarContext();
  const testId = useTestId('apply', testIdProp);
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    close('action-press');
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

CalendarApplyButton.displayName = 'CalendarApplyButton';
