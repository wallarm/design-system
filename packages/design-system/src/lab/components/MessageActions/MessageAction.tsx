import type { ButtonHTMLAttributes, FC, ReactNode, Ref } from 'react';

import { messageActionVariants } from '../../../components/MessageActions/classes';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { buttonClick } from '../../lib/buttonClick';
import { Button, type ButtonProps } from '../Button';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';

export interface MessageActionProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'color'>, TestableProps {
  ref?: Ref<HTMLButtonElement>;
  /** Required: the accessible name and the tooltip text. */
  'aria-label': string;
  /** The icon. */
  children: ReactNode;
}

// The lab TooltipTrigger's `data-state` wins over its child's (behaviors `mergeProps`); Ark's child
// props win. So, as the DS, an outer trigger's state (a `DropdownMenuTrigger asChild` menu, open)
// is put back after the tooltip's, and the button keeps the open-menu look.
// A consumer's `data-state` (an outer trigger's), which the props' types don't name.
const dataState = (props: object) =>
  'data-state' in props && typeof props['data-state'] === 'string'
    ? props['data-state']
    : undefined;

const StatefulButton: FC<ButtonProps & { outerState?: string }> = ({ outerState, ...props }) => (
  <Button {...props} data-state={outerState ?? dataState(props)} />
);

/**
 * Icon-only ghost button with a tooltip: the DS `MessageAction` (a `ToolbarButton`) on the lab
 * Tooltip and Button; as the DS, an open outer menu leaves the button unfilled. The
 * tooltip anchors to the button node, not to an id, so an outer `DropdownMenuTrigger asChild` (which
 * sets its own id) needs no `ids` (the DS passes Ark `ids={{ trigger }}`).
 *
 * The lab Button's kernel owns the `<button>`'s `data-slot` (`button`), so the DS `message-action`
 * slot is not passed (as `EmptyStateLink`, empty-state-api #1); no DS class reads it.
 *
 * The tooltip derives its test id from the action (`<action-id>--content`). As a
 * `DropdownMenuTrigger asChild` child, pass an explicit `data-testid`: the trigger injects
 * `<base>--trigger`, which otherwise replaces the cascaded `<base>--action`.
 */
export const MessageAction: FC<MessageActionProps> = ({
  ref,
  className,
  children,
  'aria-label': ariaLabel,
  'data-testid': testIdProp,
  onClick,
  ...props
}) => {
  const testId = useTestId('action', testIdProp);
  const outerState = dataState(props);

  return (
    <Tooltip data-testid={testId}>
      <TooltipTrigger asChild>
        <StatefulButton
          type='button'
          {...props}
          onClick={buttonClick(onClick)}
          outerState={outerState}
          ref={ref}
          variant='ghost'
          color='neutral'
          size='small'
          aria-label={ariaLabel}
          data-testid={testId}
          className={cn(messageActionVariants(), 'data-[state=open]:bg-transparent', className)}
        >
          {children}
        </StatefulButton>
      </TooltipTrigger>
      <TooltipContent>{ariaLabel}</TooltipContent>
    </Tooltip>
  );
};

MessageAction.displayName = 'MessageAction';
