import { useContext, type ButtonHTMLAttributes, type FC, type ReactNode, type Ref } from 'react';

import { cn } from '../../utils/cn';
import { type TestableProps, useTestId } from '../../utils/testId';
import { linkVariants } from '../Link';
import { ActionBarContext } from './ActionBarContext';

export interface ActionBarSelectAllProps
  extends
    Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'color' | 'type'>,
    TestableProps {
  children?: ReactNode;
  ref?: Ref<HTMLButtonElement>;
}

const DEFAULT_LABEL = 'Select all';

export const ActionBarSelectAll: FC<ActionBarSelectAllProps> = ({
  children,
  disabled: disabledProp,
  onClick,
  className,
  'data-testid': testIdProp,
  ref,
  ...rest
}) => {
  const testId = useTestId('select-all', testIdProp);

  const context = useContext(ActionBarContext);
  const disabled = disabledProp ?? context?.allSelected ?? false;

  return (
    <button
      {...rest}
      onClick={event => {
        onClick?.(event);
        if (!event.defaultPrevented) context?.onSelectAll?.();
      }}
      type='button'
      ref={ref}
      disabled={disabled}
      data-slot='action-bar-select-all'
      data-testid={testId}
      className={cn(
        linkVariants({ type: disabled ? 'muted' : 'alt', size: 'md', weight: 'regular', disabled }),
        'whitespace-nowrap',
        className,
      )}
    >
      {children ?? DEFAULT_LABEL}
    </button>
  );
};

ActionBarSelectAll.displayName = 'ActionBarSelectAll';
