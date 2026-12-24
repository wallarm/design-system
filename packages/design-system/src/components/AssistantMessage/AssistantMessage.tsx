import { type FC, type HTMLAttributes, type Ref, useState } from 'react';

import { cn } from '../../utils/cn';
import { ENTER_MOTION } from '../../utils/enterMotion';
import { type TestableProps, TestIdProvider, useTestId } from '../../utils/testId';
import { assistantMessageVariants } from './classes';

export interface AssistantMessageProps extends HTMLAttributes<HTMLElement>, TestableProps {
  ref?: Ref<HTMLElement>;
  /** Animate only a newly arriving message. Frozen at mount; leave false for restored history. */
  live?: boolean;
}

/**
 * A message from Wally: an `<article>` named "Wally" that stacks an optional
 * `ChainOfThought`, an optional `ApprovalCard`, the `AssistantMessageContent` and a
 * `MessageActions` row. Set `aria-busy` while the answer streams. Inside a cascade its
 * test id is `<base>--assistant-message`.
 */
export const AssistantMessage: FC<AssistantMessageProps> = ({
  ref,
  live = false,
  className,
  children,
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('assistant-message', testIdProp);

  const [entered] = useState(live);

  return (
    <article
      aria-label='Wally'
      {...props}
      ref={ref}
      data-entered={entered || undefined}
      data-slot='assistant-message'
      data-testid={testId}
      className={cn(
        assistantMessageVariants(),
        entered && ENTER_MOTION,
        entered && 'motion-safe:starting:translate-y-4',
        className,
      )}
    >
      <TestIdProvider value={testId}>{children}</TestIdProvider>
    </article>
  );
};

AssistantMessage.displayName = 'AssistantMessage';
