import type { FC, ReactNode } from 'react';
import type {
  ChangeDetails,
  DismissOptions,
  PopoverReason,
  PositionOptions,
} from '@wallarm-org/behaviors';
import { PopoverRoot } from '@wallarm-org/behaviors/react';
import { type TestableProps, TestIdProvider, useTestId } from '../../../utils/testId';

/** Why it opens or closes. The kernel's `item-press`, `action` and `imperative` are not sent here. */
export type PopoverOpenChangeReason = Exclude<
  PopoverReason,
  'item-press' | 'action' | 'imperative'
>;
export type PopoverOpenChangeDetails = ChangeDetails<PopoverOpenChangeReason>;

type KernelOpenChange = (open: boolean, details: ChangeDetails<PopoverReason>) => void;

export interface PopoverProps extends TestableProps, DismissOptions {
  children: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  /** Called before the change; `details.cancel()` keeps the current state. */
  onOpenChange?: (open: boolean, details: PopoverOpenChangeDetails) => void;
  /** Where the content sits. When given, it replaces the default (8px gutter, 12px offset). */
  positioning?: PositionOptions;
  /** The element the content sits against instead of the trigger (the lab OverflowList's `cover`). */
  anchor?: Element | null;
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
  anchor,
  dismissible,
  onDismissAttempt,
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
        onOpenChange={onOpenChange as KernelOpenChange | undefined}
        dismissible={dismissible}
        onDismissAttempt={onDismissAttempt}
        positioning={positioning ?? POPOVER_POSITIONING_DEFAULT}
        anchor={anchor}
      >
        {children}
      </PopoverRoot>
    </TestIdProvider>
  );
};

Popover.displayName = 'Popover';
