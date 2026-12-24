import type { ComponentPropsWithRef, ReactElement } from 'react';

import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '../../../../utils/cn';
import { type TestableProps, useTestId } from '../../../../utils/testId';

// components/Drawer/DrawerFooterControls.tsx.
const footerControlsVariants = cva('flex items-center gap-8', {
  variants: {
    placement: {
      left: 'mr-auto',
      right: 'ml-auto',
    },
  },
});

export interface PanelFooterControlsProps
  extends
    ComponentPropsWithRef<'div'>,
    VariantProps<typeof footerControlsVariants>,
    TestableProps {}

/** A group of footer actions; `placement` `right` (default) or `left`. */
export function PanelFooterControls({
  placement = 'right',
  className,
  'data-testid': testIdProp,
  ...props
}: PanelFooterControlsProps): ReactElement {
  const testId = useTestId('footer-controls', testIdProp);
  return (
    <div
      {...props}
      data-slot='drawer-footer-controls'
      data-testid={testId}
      className={cn(footerControlsVariants({ placement }), className)}
    />
  );
}

PanelFooterControls.displayName = 'PanelFooterControls';
