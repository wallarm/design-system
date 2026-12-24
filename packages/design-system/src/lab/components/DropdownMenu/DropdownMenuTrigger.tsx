import {
  type ButtonHTMLAttributes,
  cloneElement,
  type FC,
  isValidElement,
  type ReactNode,
  type Ref,
} from 'react';

import { MenuTrigger, useMenuState } from '@wallarm-org/behaviors/react';

import { type TestableProps, useTestId } from '../../../utils/testId';

export interface DropdownMenuTriggerProps
  extends
    Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'color' | 'id' | 'value'>,
    TestableProps {
  children: ReactNode;
  asChild?: boolean;
  ref?: Ref<HTMLButtonElement>;
  /** A real `<button>`'s `value` DOM property is always a string at runtime. */
  value?: string;
}

/**
 * The button that toggles the menu. Without `asChild` its direct child gets
 * `data-state="open"|"closed"` too, as the DS trigger injects it.
 */
export const DropdownMenuTrigger: FC<DropdownMenuTriggerProps> = ({
  asChild,
  children,
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('trigger', testIdProp);
  const state = useMenuState(menu => (menu.open ? 'open' : 'closed'));

  return (
    <MenuTrigger {...props} asChild={asChild} data-testid={testId}>
      {!asChild && isValidElement<Record<string, unknown>>(children)
        ? cloneElement(children, { 'data-state': state })
        : children}
    </MenuTrigger>
  );
};

DropdownMenuTrigger.displayName = 'DropdownMenuTrigger';
