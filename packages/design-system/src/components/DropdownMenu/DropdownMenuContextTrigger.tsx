import type { ButtonHTMLAttributes, FC, ReactNode, Ref } from 'react';

import { ark } from '@ark-ui/react/factory';
import { Menu } from '@ark-ui/react/menu';

import { cn } from '../../utils/cn';
import { type TestableProps, useTestId } from '../../utils/testId';

export interface DropdownMenuContextTriggerProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'color'>, TestableProps {
  children: ReactNode;
  asChild?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

export const DropdownMenuContextTrigger: FC<DropdownMenuContextTriggerProps> = ({
  children,
  className,
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('context-trigger', testIdProp);

  return (
    // Ark consumes `value` as a trigger ID. Keep native attributes on the button
    // so form values still reach the DOM, including when the caller uses asChild.
    <Menu.ContextTrigger asChild>
      <ark.button
        {...props}
        // Restore selection for mouse/trackpad while preserving Zag's touch long-press.
        className={cn('[@media(pointer:fine)]:select-text!', className)}
        data-testid={testId}
      >
        {children}
      </ark.button>
    </Menu.ContextTrigger>
  );
};

DropdownMenuContextTrigger.displayName = 'DropdownMenuContextTrigger';
