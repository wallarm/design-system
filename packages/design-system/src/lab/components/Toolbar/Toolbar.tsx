import type { ComponentPropsWithRef, FC } from 'react';

import { ToolbarRoot } from '@wallarm-org/behaviors/react';
import { cva } from 'class-variance-authority';

import { cn } from '../../../utils/cn';
import { type TestableProps, TestIdProvider } from '../../../utils/testId';

export type ToolbarProps = ComponentPropsWithRef<'div'> &
  TestableProps & {
    /** Which arrows move focus, and the layout. Defaults to horizontal. */
    orientation?: 'horizontal' | 'vertical';
    /** Whether the arrows wrap at the ends. Defaults to `true`. */
    loop?: boolean;
    /** Disables every item, a nested ToggleGroup's too. */
    disabled?: boolean;
    asChild?: boolean;
  };

const toolbarVariants = cva('flex gap-4', {
  variants: {
    orientation: {
      horizontal: 'items-center',
      vertical: 'flex-col items-start',
    },
  },
});

/**
 * A row (or column) of controls with one tab stop (APG toolbar): arrows move focus, Home/End jump,
 * Tab back returns to the control focused last. A lab `ToggleGroup` inside joins its roving.
 */
export const Toolbar: FC<ToolbarProps> = ({
  orientation = 'horizontal',
  className,
  'data-testid': testId,
  ...props
}) => (
  <TestIdProvider value={testId}>
    <ToolbarRoot
      {...props}
      // Ark's natively disabled items, skipped by the arrows (the primitive's default is UI SDK's).
      focusableWhenDisabled={false}
      orientation={orientation}
      data-testid={testId}
      className={cn(toolbarVariants({ orientation }), className)}
    />
  </TestIdProvider>
);

Toolbar.displayName = 'Toolbar';
