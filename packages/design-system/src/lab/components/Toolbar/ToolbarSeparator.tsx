import type { ComponentPropsWithRef, FC } from 'react';

import { ToolbarSeparator as SeparatorPart, useToolbarState } from '@wallarm-org/behaviors/react';

import { separatorVariants } from '../../../components/Separator/classes';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';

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
