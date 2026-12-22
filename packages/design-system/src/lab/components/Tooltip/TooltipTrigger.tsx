import { type ComponentPropsWithRef, type FC, isValidElement } from 'react';
import { TooltipTrigger as TriggerPart } from '@wallarm-org/behaviors/react';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { OwnSlot, type SlotChild } from './OwnSlot';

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
  asChild,
  children,
  ...props
}) => {
  const testId = useTestId('trigger', testIdProp);

  return (
    <TriggerPart {...props} asChild={asChild} data-testid={testId}>
      {/* The child's `type` shown to the trigger, which then keeps it (a submit button stays one). */}
      {asChild && isValidElement(children) ? (
        <OwnSlot child={children as SlotChild} type={(children as SlotChild).props.type} />
      ) : (
        children
      )}
    </TriggerPart>
  );
};

TooltipTrigger.displayName = 'TooltipTrigger';
