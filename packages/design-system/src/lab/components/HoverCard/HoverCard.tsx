import type { ComponentProps, FC, ReactNode } from 'react';

import type { ChangeDetails, PositionOptions } from '@wallarm-org/behaviors';
import { HoverCardRoot, useHoverCardState } from '@wallarm-org/behaviors/react';

import { HoverCardTriggerSideContext } from '../../../components/HoverCard/HoverCardContext';
import { type TestableProps, TestIdProvider, useTestId } from '../../../utils/testId';
import { SuppressTooltipsContext } from '../Tooltip/SuppressTooltipsContext';

/**
 * What the public API can send, plus `imperative` for an agent's `setOpen`. The kernel's 'disabled'
 * has no sender here (no `disabled` prop), so it is not listed.
 */
export type HoverCardOpenChangeReason =
  | 'trigger-hover'
  | 'trigger-focus'
  | 'focus-out'
  | 'escape-key'
  | 'outside-press'
  | 'parent-close'
  /** An agent's `setOpen`. */
  | 'imperative'
  /** The window lost focus, like a click into an iframe. */
  | 'window-blur'
  /** The trigger stopped rendering while the card was open. */
  | 'anchor-hidden';

/** reason, event?, cancel(), canceled. The kernel's runtime `reopen` key is not part of it. */
export type HoverCardOpenChangeDetails = ChangeDetails<HoverCardOpenChangeReason>;

type KernelOpenChange = NonNullable<ComponentProps<typeof HoverCardRoot>['onOpenChange']>;

/**
 * Root. Renders no DOM. Pinned, as `components/HoverCard`: openDelay 600 (0 while the exit
 * animation still plays, so coming back reopens the fading card), closeDelay 300,
 * positioning { placement: 'bottom-start', offset: { mainAxis: 12 } }. While the card is up, every
 * lab Tooltip under the root outside HoverCardContent is held closed. AvatarName on the trigger
 * side drops its overflow tooltip: the card shows the full name.
 */
export interface HoverCardProps extends TestableProps {
  children: ReactNode;
  /** Controlled; undefined = uncontrolled. Pass it with an `onOpenChange` that feeds it back. */
  open?: boolean;
  /** Uncontrolled start state. Default false. */
  defaultOpen?: boolean;
  /**
   * Runs before the change; `details.cancel()` keeps the current state. Never on mount, never for
   * a card that never opened (H1).
   */
  onOpenChange?: (open: boolean, details: HoverCardOpenChangeDetails) => void;
}

const HOVER_CARD_POSITIONING: PositionOptions = {
  placement: 'bottom-start',
  offset: { mainAxis: 12 },
};

// Up from the open until the exit animation ends: the DS `api.open || exiting`.
const SuppressTriggerSideTooltips: FC<{ children: ReactNode }> = ({ children }) => {
  const up = useHoverCardState(state => state.open || state.mounted) ?? false;
  return <SuppressTooltipsContext value={up}>{children}</SuppressTooltipsContext>;
};

export const HoverCard: FC<HoverCardProps> = ({
  children,
  open,
  defaultOpen,
  onOpenChange,
  'data-testid': testIdProp,
}) => {
  const inheritedTestId = useTestId();
  const testId = testIdProp ?? inheritedTestId;

  // The consumer gets the kernel object itself (cancel()/canceled stay live). A reopen mid-exit
  // turns back on its own: the DS `motion-popup` transitions are interruptible.
  const handleOpenChange: KernelOpenChange = (next, details) => {
    // The kernel union also has 'disabled', which no lab path sends (no `disabled` prop).
    if (details.reason !== 'disabled') onOpenChange?.(next, details);
  };

  return (
    <TestIdProvider value={testId}>
      <HoverCardRoot
        data-testid={testId}
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={handleOpenChange}
        openDelay={600}
        closeDelay={300}
        positioning={HOVER_CARD_POSITIONING}
        // DS: focus never goes into the card (HoverCard.e2e), so no Tab `flow`.
        tab='native'
      >
        <SuppressTriggerSideTooltips>
          <HoverCardTriggerSideContext value>{children}</HoverCardTriggerSideContext>
        </SuppressTriggerSideTooltips>
      </HoverCardRoot>
    </TestIdProvider>
  );
};

HoverCard.displayName = 'HoverCard';
