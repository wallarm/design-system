import type { ComponentPropsWithoutRef, FC, ReactElement, Ref } from 'react';
import { HoverCardTrigger as TriggerPart } from '@wallarm-org/behaviors/react';
import { type TestableProps, useTestId } from '../../utils/testId';
import { OwnSlot, type SlotChild } from '../Tooltip/TooltipTrigger';

/**
 * Always asChild. The child is the item's real interactive element: a DS Link, a router link,
 * <a href> or <button>. Analytics attributes, aria-*, id, ref and handlers go on the child; the
 * kernel composes its focus, blur and pointer handlers with the child's own. The child keeps its
 * own `data-slot` (possibly none), as with Ark. data-testid: useTestId('trigger', override). Pass
 * it explicitly when the trigger sits inside Avatar or AgentItem, because they re-provide the
 * cascade. On an element that already has a Tooltip, nest the two asChild triggers in either
 * order (the `<Tooltip>` root inside `<HoverCard>`).
 */
export interface HoverCardTriggerProps
  extends Omit<ComponentPropsWithoutRef<'button'>, 'children'>,
    TestableProps {
  ref?: Ref<HTMLButtonElement>;
  children: ReactElement;
}

export const HoverCardTrigger: FC<HoverCardTriggerProps> = ({
  ref,
  children,
  'data-testid': testIdProp,
  ...rest
}) => {
  const testId = useTestId('trigger', testIdProp);

  return (
    // The kernel types a part `value` as a string; a button's DOM value is one at runtime.
    <TriggerPart
      {...rest}
      value={rest.value as string | undefined}
      ref={ref}
      asChild
      data-testid={testId}
    >
      <OwnSlot child={children as SlotChild} />
    </TriggerPart>
  );
};

HoverCardTrigger.displayName = 'HoverCardTrigger';
