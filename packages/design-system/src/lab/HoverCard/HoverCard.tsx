import {
  createContext,
  type FC,
  type ReactNode,
  type RefObject,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { ChangeDetails, HoverCardReason, PositionOptions } from '@wallarm-org/behaviors';
import { HoverCardRoot, useHoverCardState } from '@wallarm-org/behaviors/react';
import {
  HoverCardReopenContext,
  HoverCardTriggerSideContext,
} from '../../components/HoverCard/HoverCardContext';
import { type TestableProps, TestIdProvider, useTestId } from '../../utils/testId';
import { SuppressTooltipsContext } from '../Tooltip/SuppressTooltipsContext';

/**
 * Root. Renders no DOM. Pinned, as `components/HoverCard`: openDelay 600 (0 while the exit
 * animation still plays, so coming back reopens the fading card), closeDelay 300,
 * positioning { placement: 'bottom-start', offset: { mainAxis: 12 } }. While the card is up, every
 * lab Tooltip under the root outside HoverCardContent is held closed. AvatarName on the trigger
 * side drops its overflow tooltip: the card shows the full name.
 */
export interface HoverCardProps extends TestableProps {
  children: ReactNode;
  /** Controlled. Pass `open` only together with `onOpenChange` feeding it back. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/** Internal: HoverCardContent fills it with its content element, for the reopen animation. */
export const HoverCardContentRefContext = createContext<RefObject<HTMLDivElement | null> | null>(
  null,
);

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
  onOpenChange,
  'data-testid': testIdProp,
}) => {
  const inheritedTestId = useTestId();
  const testId = testIdProp ?? inheritedTestId;
  const contentRef = useRef<HTMLDivElement | null>(null);
  const [reopenFrom, setReopenFrom] = useState<Keyframe | null>(null);

  // Runs before the store flips data-state, so the content still shows the exit's frame.
  const handleOpenChange = (
    next: boolean,
    details: ChangeDetails<HoverCardReason> & { reopen: boolean },
  ) => {
    const content = contentRef.current;
    if (next && details.reopen && content) {
      const { opacity, transform } = getComputedStyle(content);
      setReopenFrom({ opacity, transform });
    } else {
      setReopenFrom(null);
    }
    onOpenChange?.(next);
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
        onOpenChange={handleOpenChange}
        openDelay={600}
        closeDelay={300}
        positioning={HOVER_CARD_POSITIONING}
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
