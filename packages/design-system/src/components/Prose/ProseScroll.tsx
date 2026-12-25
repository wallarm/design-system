import type { FC, HTMLAttributes, PropsWithChildren, Ref } from 'react';

import { cn } from '../../utils/cn';
import { type TestableProps, useTestId } from '../../utils/testId';

interface ProseScrollBaseProps {
  ref?: Ref<HTMLDivElement>;
}

export type ProseScrollProps = HTMLAttributes<HTMLDivElement> &
  ProseScrollBaseProps &
  PropsWithChildren &
  TestableProps;

/**
 * A wide table that scrolls sideways inside `Prose`. Name the region with `aria-label` or
 * `aria-labelledby`.
 */
export const ProseScroll: FC<ProseScrollProps> = ({
  ref,
  className,
  children,
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('scroll', testIdProp);

  return (
    <div
      role='region'
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Native overflow regions need a keyboard focus stop to scroll in Safari.
      tabIndex={0}
      {...props}
      ref={ref}
      data-slot='prose-scroll'
      data-testid={testId}
      className={cn('scroll-fade-x typeset-scroll', className)}
    >
      {children}
    </div>
  );
};

ProseScroll.displayName = 'ProseScroll';
