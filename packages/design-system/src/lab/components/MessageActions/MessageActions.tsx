import type { FC, HTMLAttributes, Ref } from 'react';

import { messageActionsVariants } from '../../../components/MessageActions/classes';
// The file, not the Toolbar barrel: the barrel's ToolbarButton reaches Ark's Tooltip.
import { Toolbar } from '../../../components/Toolbar/Toolbar';
import { cn } from '../../../utils/cn';
import { type TestableProps, TestIdProvider, useTestId } from '../../../utils/testId';

export interface MessageActionsProps extends HTMLAttributes<HTMLDivElement>, TestableProps {
  ref?: Ref<HTMLDivElement>;
  /**
   * Force-show the row (e.g. the latest answer). By default the row is revealed on
   * hover / focus-within of the nearest `group/message` parent, and always shown on
   * `hover: none` devices. Hidden rows keep their 30px height and stay tabbable.
   */
  visible?: boolean;
}

/** The DS `MessageActions`: a `Toolbar` (one tab stop, arrow keys) named "Message actions". */
export const MessageActions: FC<MessageActionsProps> = ({
  ref,
  visible = false,
  className,
  children,
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('actions', testIdProp);

  return (
    <Toolbar
      aria-label='Message actions'
      {...props}
      ref={ref}
      data-slot='message-actions'
      data-testid={testId}
      className={cn(messageActionsVariants({ visible }), className)}
    >
      <TestIdProvider value={testId}>{children}</TestIdProvider>
    </Toolbar>
  );
};

MessageActions.displayName = 'MessageActions';
