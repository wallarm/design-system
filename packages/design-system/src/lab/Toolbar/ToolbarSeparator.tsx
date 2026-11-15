import type { ComponentPropsWithRef, FC } from 'react';
import { cva } from 'class-variance-authority';
import { ToolbarSeparator as SeparatorPart, useToolbarState } from '@wallarm-org/behaviors/react';
import { cn } from '../../utils/cn';
import { type TestableProps, useTestId } from '../../utils/testId';

// Copied from components/Separator (file-private there), without `spacing`.
const separatorVariants = cva('shrink-0 bg-border-primary', {
  variants: {
    orientation: {
      horizontal: 'h-[1px] w-full',
      vertical: 'w-[1px] self-stretch',
    },
  },
});

export interface ToolbarSeparatorProps extends ComponentPropsWithRef<'div'>, TestableProps {
  asChild?: boolean;
}

/** A `role="separator"` drawn like `Separator`, across the toolbar (vertical in a horizontal one). */
export const ToolbarSeparator: FC<ToolbarSeparatorProps> = ({
  className,
  'data-testid': ownTestId,
  ...props
}) => {
  const testId = useTestId('separator', ownTestId);
  const across =
    useToolbarState(state => (state.orientation === 'vertical' ? 'horizontal' : 'vertical')) ??
    'vertical';
  return (
    <SeparatorPart
      {...props}
      data-testid={testId}
      className={cn(separatorVariants({ orientation: across }), className)}
    />
  );
};

ToolbarSeparator.displayName = 'ToolbarSeparator';
