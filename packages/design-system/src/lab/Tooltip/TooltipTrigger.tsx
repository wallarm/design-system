import {
  type ComponentPropsWithRef,
  type FC,
  isValidElement,
  type ReactElement,
  type Ref,
} from 'react';
import { Slot, TooltipTrigger as TriggerPart } from '@wallarm-org/behaviors/react';
import { type TestableProps, useTestId } from '../../utils/testId';

export interface TooltipTriggerProps
  extends Omit<ComponentPropsWithRef<'button'>, 'value'>,
    TestableProps {
  asChild?: boolean;
  /** A real `<button>`'s `value` DOM attribute is always a string at runtime. */
  value?: string;
}

type SlotChild = ReactElement<{ 'data-slot'?: string }>;

// Takes the trigger's props and renders the child with them, under the child's own `data-slot`:
// an Ark trigger sets none, so a DS part used as the child (`file-upload-item-delete-trigger`)
// keeps its CSS and DOM hook, where the kernel's `tooltip-trigger` would replace it.
const OwnSlot = ({
  child,
  ref,
  ...props
}: { child: SlotChild; ref?: Ref<unknown> } & Record<string, unknown>) => (
  <Slot {...props} ref={ref} data-slot={child.props['data-slot']}>
    {child}
  </Slot>
);

/** What the tooltip describes: hover or keyboard focus shows it. */
export const TooltipTrigger: FC<TooltipTriggerProps> = ({
  'data-testid': testIdProp,
  asChild,
  children,
  ...props
}) => {
  const testId = useTestId('trigger', testIdProp);
  const ownSlot =
    asChild && isValidElement<{ 'data-slot'?: string }>(children)
      ? children.props['data-slot']
      : undefined;

  return (
    <TriggerPart {...props} asChild={asChild} data-testid={testId}>
      {ownSlot === undefined ? children : <OwnSlot child={children as SlotChild} />}
    </TriggerPart>
  );
};

TooltipTrigger.displayName = 'TooltipTrigger';
