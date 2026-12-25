import type { ComponentPropsWithRef, ReactElement } from 'react';

import { cn } from '../../../../utils/cn';
import { type TestableProps, useTestId } from '../../../../utils/testId';
import { usePanel } from './PanelContext';

/** `id` is the kernel's: the content's `aria-labelledby` names it while the title is mounted. */
export interface PanelTitleProps extends Omit<ComponentPropsWithRef<'h2'>, 'id'>, TestableProps {}

/** components/Drawer/DrawerTitle.tsx: the `h2` that names the panel. */
export function PanelTitle({
  className,
  'data-testid': testIdProp,
  ...props
}: PanelTitleProps): ReactElement {
  const { parts } = usePanel();
  const testId = useTestId('title', testIdProp);
  return (
    <parts.Title
      {...props}
      data-testid={testId}
      className={cn(
        'col-start-1 row-start-1 min-w-0 flex-1',
        'font-sans-display text-lg leading-28 font-medium text-balance',
        'text-text-primary',
        className,
      )}
    />
  );
}

PanelTitle.displayName = 'PanelTitle';
