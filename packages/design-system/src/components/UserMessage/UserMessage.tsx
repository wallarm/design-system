import { type FC, type HTMLAttributes, type Ref, useState } from 'react';

import { cn } from '../../utils/cn';
import { ENTER_MOTION } from '../../utils/enterMotion';
import { type TestableProps, TestIdProvider, useTestId } from '../../utils/testId';
import { userMessageVariants } from './classes';

export interface UserMessageProps extends HTMLAttributes<HTMLElement>, TestableProps {
  ref?: Ref<HTMLElement>;
  /** Animate only a newly arriving message. Frozen at mount; leave false for restored history. */
  live?: boolean;
}

/**
 * A message the user sent: an `<article>` named "You" that right-aligns its bubble and an
 * optional `MessageActions` row. Inside a cascade its test id is `<base>--user-message`.
 */
export const UserMessage: FC<UserMessageProps> = ({
  ref,
  live = false,
  className,
  children,
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('user-message', testIdProp);

  const [entered] = useState(live);

  return (
    <article
      aria-label='You'
      {...props}
      ref={ref}
      data-entered={entered || undefined}
      data-slot='user-message'
      data-testid={testId}
      className={cn(
        userMessageVariants(),
        entered && ENTER_MOTION,
        entered && 'motion-safe:starting:translate-y-4',
        className,
      )}
    >
      <TestIdProvider value={testId}>{children}</TestIdProvider>
    </article>
  );
};

UserMessage.displayName = 'UserMessage';
