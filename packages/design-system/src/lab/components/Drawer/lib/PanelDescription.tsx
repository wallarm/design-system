import type { ComponentPropsWithRef, ReactElement } from 'react';

import { cn } from '../../../../utils/cn';
import { type TestableProps, useTestId } from '../../../../utils/testId';
import { usePanel } from './PanelContext';

/** `id` is the kernel's: the content's `aria-describedby` names it while it is mounted. */
export interface PanelDescriptionProps
  extends Omit<ComponentPropsWithRef<'div'>, 'id'>, TestableProps {}

/** components/Drawer/DrawerDescription.tsx. */
export function PanelDescription({
  className,
  'data-testid': testIdProp,
  ...props
}: PanelDescriptionProps): ReactElement {
  const { parts } = usePanel();
  const testId = useTestId('description', testIdProp);
  return (
    <parts.Description
      {...props}
      data-testid={testId}
      className={cn(
        'col-start-1 row-start-2 text-sm font-normal text-pretty text-text-secondary',
        className,
      )}
    />
  );
}

PanelDescription.displayName = 'PanelDescription';
