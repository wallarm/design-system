import type { ComponentPropsWithRef, FC, ReactNode } from 'react';

import { PopoverTrigger as TriggerPart } from '@wallarm-org/behaviors/react';

import { type TestableProps, useTestId } from '../../../utils/testId';

export interface PopoverTriggerProps
  extends
    Omit<ComponentPropsWithRef<'button'>, 'children' | 'color' | 'id' | 'value'>,
    TestableProps {
  children: ReactNode;
  asChild?: boolean;
  /** A real `<button>`'s `value` DOM attribute is always a string at runtime. */
  value?: string;
}

/** The button that toggles the popover. */
export const PopoverTrigger: FC<PopoverTriggerProps> = ({
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('trigger', testIdProp);

  return <TriggerPart {...props} data-testid={testId} />;
};

PopoverTrigger.displayName = 'PopoverTrigger';
