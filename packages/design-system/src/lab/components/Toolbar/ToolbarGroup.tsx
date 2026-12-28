import type { ComponentPropsWithRef, FC } from 'react';

import { ToolbarGroup as GroupPart, useToolbarState } from '@wallarm-org/behaviors/react';

import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';

export interface ToolbarGroupProps extends ComponentPropsWithRef<'div'>, TestableProps {
  /** Disables every item in it, a ToggleGroup's or ToggleButton's too. */
  disabled?: boolean;
  asChild?: boolean;
}

/** A `role="group"` of related toolbar items (give it an `aria-label`), laid out like the toolbar. */
export const ToolbarGroup: FC<ToolbarGroupProps> = ({
  className,
  'data-testid': ownTestId,
  ...props
}) => {
  const testId = useTestId('group', ownTestId);
  const vertical = useToolbarState(state => state.orientation === 'vertical') ?? false;
  return (
    <GroupPart
      {...props}
      data-testid={testId}
      className={cn('flex gap-4', vertical ? 'flex-col items-start' : 'items-center', className)}
    />
  );
};

ToolbarGroup.displayName = 'ToolbarGroup';
