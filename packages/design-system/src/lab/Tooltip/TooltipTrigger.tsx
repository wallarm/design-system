import type { ComponentPropsWithRef, FC } from 'react';
import { TooltipTrigger as TriggerPart } from '@wallarm-org/behaviors/react';
import { type TestableProps, useTestId } from '../../utils/testId';

export interface TooltipTriggerProps
  extends Omit<ComponentPropsWithRef<'button'>, 'value'>,
    TestableProps {
  asChild?: boolean;
  /** A real `<button>`'s `value` DOM attribute is always a string at runtime. */
  value?: string;
}

/** What the tooltip describes: hover or keyboard focus shows it. */
export const TooltipTrigger: FC<TooltipTriggerProps> = ({
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('trigger', testIdProp);

  return <TriggerPart {...props} data-testid={testId} />;
};

TooltipTrigger.displayName = 'TooltipTrigger';
