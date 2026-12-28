import {
  type ButtonHTMLAttributes,
  type FC,
  isValidElement,
  type ReactNode,
  type Ref,
} from 'react';

import { MenuContextTrigger, Slot } from '@wallarm-org/behaviors/react';

import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';

export interface DropdownMenuContextTriggerProps
  extends
    Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'color' | 'id'>,
    TestableProps {
  children: ReactNode;
  asChild?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

/** An area whose right click (or touch long-press) opens the menu at the pointer; a `<button>`, as Ark's. */
export const DropdownMenuContextTrigger: FC<DropdownMenuContextTriggerProps> = ({
  asChild,
  children,
  className,
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('context-trigger', testIdProp);
  const own = {
    ...props,
    // The kernel sets `user-select: none` inline, as Zag, so a touch long-press opens the menu
    // instead of the text-selection callout. Selection comes back for mouse/trackpad only.
    className: cn('[@media(pointer:fine)]:select-text!', className),
    'data-testid': testId,
  };

  return (
    <MenuContextTrigger asChild>
      {asChild && isValidElement(children) ? (
        <Slot {...own}>{children}</Slot>
      ) : (
        <button type='button' {...own}>
          {children}
        </button>
      )}
    </MenuContextTrigger>
  );
};

DropdownMenuContextTrigger.displayName = 'DropdownMenuContextTrigger';
