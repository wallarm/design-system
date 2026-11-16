import type { FC, ReactNode } from 'react';
import type { ChangeDetails, PopoverReason, PositionOptions } from '@wallarm-org/behaviors';
import { PopoverRoot } from '@wallarm-org/behaviors/react';
import { type TestableProps, TestIdProvider, useTestId } from '../../utils/testId';

export type PopoverChangeDetails = ChangeDetails<PopoverReason>;

export interface PopoverProps extends TestableProps {
  children: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  /** Called before the change; `details.cancel()` keeps the current state. */
  onOpenChange?: (open: boolean, details: PopoverChangeDetails) => void;
  /** Where the content sits. When given, it replaces the default (8px gutter, 12px offset). */
  positioning?: PositionOptions;
}

// components/Popover's default.
const POPOVER_POSITIONING_DEFAULT: PositionOptions = {
  gutter: 8,
  offset: {
    mainAxis: 12,
  },
};

/** Popover on the behaviors `popover` primitive, styled as `components/Popover`. Renders no element. */
export const Popover: FC<PopoverProps> = ({
  children,
  open,
  defaultOpen,
  onOpenChange,
  positioning,
  'data-testid': testIdProp,
}) => {
  const inheritedTestId = useTestId();
  const testId = testIdProp ?? inheritedTestId;

  return (
    <TestIdProvider value={testId}>
      <PopoverRoot
        data-testid={testId}
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={onOpenChange}
        positioning={positioning ?? POPOVER_POSITIONING_DEFAULT}
      >
        {children}
      </PopoverRoot>
    </TestIdProvider>
  );
};

Popover.displayName = 'Popover';
