import type { FC, HTMLAttributes, ReactNode, Ref } from 'react';

import {
  HoverCardContent as ContentPart,
  HoverCardPositioner,
  Portal,
} from '@wallarm-org/behaviors/react';

import { HoverCardTriggerSideContext } from '../../../components/HoverCard/HoverCardContext';
import { popoverSurfaceClassNames } from '../../../components/Popover/classes';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { usePortalContainer } from '../Popover/usePortalContainer';
import { SuppressTooltipsContext } from '../Tooltip/SuppressTooltipsContext';

export interface HoverCardContentProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'id' | 'style'>, TestableProps {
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
  const container = usePortalContainer();
  if (container === undefined) return null;

  return (
    <Portal container={container}>
      <HoverCardPositioner>
        <ContentPart
          {...rest}
          ref={ref}
          data-slot='hover-card-content'
          data-testid={testId}
          className={cn(
            popoverSurfaceClassNames,
            'flex w-320 max-w-(--available-width) flex-col gap-6',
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
