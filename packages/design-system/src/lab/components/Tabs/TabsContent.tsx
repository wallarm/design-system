import type { ComponentPropsWithRef, FC } from 'react';

import { TabsContent as ContentPart } from '@wallarm-org/behaviors/react';

import { cn } from '../../../utils/cn';
import type { TestableProps } from '../../../utils/testId';

export interface TabsContentProps
  extends Omit<ComponentPropsWithRef<'div'>, 'value'>, TestableProps {
  value: string;
  /** Children mount on the panel's first selection and then stay mounted while hidden (DS `unmountOnExit={false}`). */
  keepMounted?: boolean;
  asChild?: boolean;
}

/**
 * The tabpanel, in the page only while selected, as components/Tabs (Ark's lazy mount and unmount
 * on exit); `keepMounted` keeps it, hidden, from its first selection on (the primitive's
 * `keepMounted: 'visited'`). With `asChild` the child is the panel itself.
 */
export const TabsContent: FC<TabsContentProps> = ({
  value,
  keepMounted = false,
  className,
  ...props
}) => (
  // Ark's panel is always a tab stop; the primitive's (UI SDK) only while it holds no focusable.
  <ContentPart
    tabIndex={0}
    {...props}
    value={value}
    keepMounted={keepMounted ? 'visited' : false}
    className={cn(
      'transition-opacity duration-fade outline-none motion-reduce:transition-none starting:opacity-0',
      className,
    )}
  />
);

TabsContent.displayName = 'TabsContent';
