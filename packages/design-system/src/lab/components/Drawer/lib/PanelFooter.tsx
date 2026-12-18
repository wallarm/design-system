import type { ComponentPropsWithRef, ReactElement } from 'react';
import { cn } from '../../../../utils/cn';
import { type TestableProps, useTestId } from '../../../../utils/testId';

export interface PanelFooterProps extends ComponentPropsWithRef<'div'>, TestableProps {}

/** components/Drawer/DrawerFooter.tsx. */
export function PanelFooter({
  className,
  'data-testid': testIdProp,
  ...props
}: PanelFooterProps): ReactElement {
  const testId = useTestId('footer', testIdProp);
  return (
    <div
      {...props}
      data-slot='drawer-footer'
      data-testid={testId}
      className={cn(
        'rounded-b-12 bg-bg-surface-2',
        'flex items-center justify-end gap-8 shrink-0 w-full px-24 py-16',
        'relative',
        className,
      )}
    />
  );
}

PanelFooter.displayName = 'PanelFooter';
