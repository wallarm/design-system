import { type FC, type HTMLAttributes, type ReactNode, type Ref, useContext } from 'react';
import {
  HoverCardContent as ContentPart,
  HoverCardPositioner,
  Portal,
  useMergedRef,
} from '@wallarm-org/behaviors/react';
import {
  HoverCardReopenContext,
  HoverCardTriggerSideContext,
} from '../../../components/HoverCard/HoverCardContext';
import { popoverSurfaceClassNames } from '../../../components/Popover/classes';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { usePortalContainer } from '../Popover/usePortalContainer';
import { SuppressTooltipsContext } from '../Tooltip/SuppressTooltipsContext';
import { HoverCardContentRefContext } from './HoverCardContentRefContext';

export interface HoverCardContentProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'id' | 'style'>,
    TestableProps {
  ref?: Ref<HTMLDivElement>;
  children: ReactNode;
}

/** Portal > Positioner > Content: the 320 px card surface. */
export const HoverCardContent: FC<HoverCardContentProps> = ({
  ref,
  children,
  className,
  'data-testid': testIdProp,
  ...rest
}) => {
  const testId = useTestId('content', testIdProp);
  const reopenFrom = useContext(HoverCardReopenContext);
  const contentRef = useContext(HoverCardContentRefContext);
  const mergedRef = useMergedRef<HTMLDivElement>(ref, contentRef ?? undefined);
  const container = usePortalContainer();
  if (container === undefined) return null;

  return (
    <Portal container={container}>
      <HoverCardPositioner>
        <ContentPart
          {...rest}
          ref={mergedRef}
          data-slot='hover-card-content'
          data-testid={testId}
          className={cn(
            popoverSurfaceClassNames,
            // `!`: plain animate-none loses to data-[state=closed]:animate-out, so the close still faded.
            'w-320 max-w-(--available-width) flex flex-col gap-6 motion-reduce:animate-none!',
            // Reopened mid-exit: HoverCard animates it from the exit's frame instead.
            reopenFrom && 'animate-none!',
            className,
          )}
        >
          {/* Inside the card tooltips stay live: only the trigger side is suppressed. */}
          <SuppressTooltipsContext value={false}>
            <HoverCardTriggerSideContext value={false}>{children}</HoverCardTriggerSideContext>
          </SuppressTooltipsContext>
        </ContentPart>
      </HoverCardPositioner>
    </Portal>
  );
};

HoverCardContent.displayName = 'HoverCardContent';
