import {
  type ComponentProps,
  type FC,
  type ReactNode,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

import type { ChangeDetails, PositionOptions } from '@wallarm-org/behaviors';
import { HoverCardRoot, useHoverCardState } from '@wallarm-org/behaviors/react';

import {
  HoverCardReopenContext,
  HoverCardTriggerSideContext,
} from '../../../components/HoverCard/HoverCardContext';
import { type TestableProps, TestIdProvider, useTestId } from '../../../utils/testId';
import { SuppressTooltipsContext } from '../Tooltip/SuppressTooltipsContext';
import { HoverCardContentRefContext } from './HoverCardContentRefContext';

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
  const contentRef = useRef<HTMLDivElement | null>(null);
  const [reopenFrom, setReopenFrom] = useState<Keyframe | null>(null);

  // Runs before the store flips data-state, so the content still shows the exit's frame. The
  // consumer goes first with the kernel object itself (cancel()/canceled stay live); a veto
  // leaves reopenFrom alone, so it neither starts a reopen nor kills one in flight.
  const handleOpenChange: KernelOpenChange = (next, details) => {
    // The kernel union also has 'disabled', which no lab path sends (no `disabled` prop).
    if (details.reason !== 'disabled') onOpenChange?.(next, details);
    if (details.canceled) return;
    const content = contentRef.current;
    if (next && details.reopen && content) {
      const { opacity, transform } = getComputedStyle(content);
      setReopenFrom({ opacity, transform });
    } else {
      setReopenFrom(null);
    }
  };

  // Reopened mid-exit: go up from the exit's frame before the first paint, so the fading card
  // turns back instead of blinking to 0. HoverCardContent has its CSS enter off meanwhile.
  useLayoutEffect(() => {
    if (!reopenFrom) return;
    contentRef.current?.animate?.([reopenFrom, { opacity: 1, transform: 'none' }], {
      duration: 150,
      easing: 'ease',
    });
  }, [reopenFrom]);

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
          <HoverCardContentRefContext value={contentRef}>
            <HoverCardReopenContext value={reopenFrom}>
              <HoverCardTriggerSideContext value>{children}</HoverCardTriggerSideContext>
            </HoverCardReopenContext>
          </HoverCardContentRefContext>
        </SuppressTriggerSideTooltips>
      </HoverCardRoot>
    </TestIdProvider>
  );
};

HoverCard.displayName = 'HoverCard';
