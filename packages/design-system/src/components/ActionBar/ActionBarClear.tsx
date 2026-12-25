import { useContext, type ButtonHTMLAttributes, type FC, type ReactNode, type Ref } from 'react';

import { cn } from '../../utils/cn';
import { type TestableProps, useTestId } from '../../utils/testId';
import { linkVariants } from '../Link';
import { ActionBarContext } from './ActionBarContext';

export interface ActionBarClearProps
  extends
    Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'color' | 'type'>,
    TestableProps {
  children?: ReactNode;
  ref?: Ref<HTMLButtonElement>;
}

const DEFAULT_LABEL = 'Clear';

export const ActionBarClear: FC<ActionBarClearProps> = ({
  children,
  disabled: disabledProp,
  onClick,
  className,
  'data-testid': testIdProp,
  ref,
  ...rest
}) => {
  const testId = useTestId('clear', testIdProp);

  const context = useContext(ActionBarContext);
  const disabled = disabledProp ?? false;

  return (
    <button
      {...rest}
      onClick={event => {
        onClick?.(event);
        if (!event.defaultPrevented) context?.onClear?.();
      }}
      type='button'
      ref={ref}
      disabled={disabled}
      data-slot='action-bar-clear'
      data-testid={testId}
      className={cn(
        linkVariants({ type: 'alt', size: 'md', weight: 'regular', disabled }),
        'whitespace-nowrap',
        className,
      )}
    >
      {children ?? DEFAULT_LABEL}
    </button>
  );
};

ActionBarClear.displayName = 'ActionBarClear';
