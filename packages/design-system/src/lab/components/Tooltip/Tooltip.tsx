import { type FC, type ReactNode, useContext, useEffect } from 'react';
import type { ChangeDetails, PositionOptions, TooltipReason } from '@wallarm-org/behaviors';
import { TooltipRoot, useTooltipState } from '@wallarm-org/behaviors/react';
import { type TestableProps, TestIdProvider, useTestId } from '../../../utils/testId';
import { SuppressTooltipsContext } from './SuppressTooltipsContext';

/** Why it opens or closes. The kernel's `imperative` is not reported: only HoldClosed sends it. */
export type TooltipOpenChangeReason = Exclude<TooltipReason, 'imperative'>;
export type TooltipOpenChangeDetails = ChangeDetails<TooltipOpenChangeReason>;

type KernelOpenChange = (open: boolean, details: ChangeDetails<TooltipReason>) => void;

export interface TooltipProps extends TestableProps {
  children: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  /** Called before the change; `details.cancel()` keeps the current state. */
  onOpenChange?: (open: boolean, details: TooltipOpenChangeDetails) => void;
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

// Closes an open uncontrolled tooltip when the context turns true. Imperative, not `open={false}`:
// that would switch it to controlled and back, and the kernel warns on the switch.
const HoldClosed: FC<{ suppressed: boolean }> = ({ suppressed }) => {
  const open = useTooltipState(state => state.open);
  const api = useTooltipState((_state, api) => api);
  useEffect(() => {
    if (suppressed && open) api?.setOpen(false, 'imperative');
  }, [suppressed, open, api]);
  return null;
};

/** Tooltip on the behaviors `tooltip` primitive, styled as `components/Tooltip`. Renders no element. */
export const Tooltip: FC<TooltipProps> = ({
  children,
  positioning,
  onOpenChange,
  'data-testid': testIdProp,
  ...options
}) => {
  const inheritedTestId = useTestId();
  const testId = testIdProp ?? inheritedTestId;
  const suppressed = useContext(SuppressTooltipsContext);

  // Suppressed, the DS reports nothing: an open request is canceled, HoldClosed's close goes
  // unreported. A controlled tooltip renders hidden, as the DS (`open={suppressed ? false : open}`),
  // and shows again once unsuppressed if its `open` is still true.
  const handleOpenChange: KernelOpenChange = (open, details) => {
    if (suppressed) return open ? details.cancel() : undefined;
    (onOpenChange as KernelOpenChange | undefined)?.(open, details);
  };

  return (
    <TestIdProvider value={testId}>
      <TooltipRoot
        {...options}
        open={suppressed && options.open !== undefined ? false : options.open}
        onOpenChange={handleOpenChange}
        data-testid={testId}
        positioning={positioning ?? TOOLTIP_POSITIONING_DEFAULT}
      >
        <HoldClosed suppressed={suppressed} />
        {children}
      </TooltipRoot>
    </TestIdProvider>
  );
};

Tooltip.displayName = 'Tooltip';
