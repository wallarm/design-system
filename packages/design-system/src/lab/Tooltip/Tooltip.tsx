import type { FC, ReactNode } from 'react';
import type { ChangeDetails, PositionOptions, TooltipReason } from '@wallarm-org/behaviors';
import { TooltipRoot } from '@wallarm-org/behaviors/react';
import { type TestableProps, TestIdProvider, useTestId } from '../../utils/testId';

export type TooltipChangeDetails = ChangeDetails<TooltipReason>;

export interface TooltipProps extends TestableProps {
  children: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  /** Called before the change; `details.cancel()` keeps the current state. */
  onOpenChange?: (open: boolean, details: TooltipChangeDetails) => void;
  /** Hover time before it opens, in ms. Default 400. */
  openDelay?: number;
  /** Time before it closes once the pointer leaves, in ms. Default 150. */
  closeDelay?: number;
  /** Default true. */
  closeOnPointerDown?: boolean;
  /** Default true. */
  closeOnEscape?: boolean;
  /** Default true. */
  closeOnScroll?: boolean;
  /** Keeps it open while the pointer is over the content. */
  interactive?: boolean;
  disabled?: boolean;
  /** Where the content sits. When given, it replaces the default (6px offset, 8px overflow padding). */
  positioning?: PositionOptions;
}

// components/Tooltip's default.
const TOOLTIP_POSITIONING_DEFAULT: PositionOptions = {
  offset: {
    mainAxis: 6,
  },
  overflowPadding: 8,
};

/** Tooltip on the behaviors `tooltip` primitive, styled as `components/Tooltip`. Renders no element. */
export const Tooltip: FC<TooltipProps> = ({
  children,
  positioning,
  'data-testid': testIdProp,
  ...options
}) => {
  const inheritedTestId = useTestId();
  const testId = testIdProp ?? inheritedTestId;

  return (
    <TestIdProvider value={testId}>
      <TooltipRoot
        {...options}
        data-testid={testId}
        positioning={positioning ?? TOOLTIP_POSITIONING_DEFAULT}
      >
        {children}
      </TooltipRoot>
    </TestIdProvider>
  );
};

Tooltip.displayName = 'Tooltip';
