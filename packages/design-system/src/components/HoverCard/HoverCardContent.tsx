import { type FC, type HTMLAttributes, type ReactNode, type Ref } from 'react';

import { HoverCard as ArkUiHoverCard, useHoverCardContext } from '@ark-ui/react/hover-card';

import { Portal as ArkUiPortal } from '../../lib/portal/Portal';
import { cn } from '../../utils/cn';
import { useLayerZIndexRef } from '../../utils/syncLayerZIndex';
import { type TestableProps, useTestId } from '../../utils/testId';
import { popoverSurfaceClassNames } from '../Popover/classes';
import { SuppressTooltipsContext } from '../Tooltip/Tooltip';
import { HoverCardTriggerSideContext } from './HoverCardContext';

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
  const { getContentProps } = useHoverCardContext();
  const { id } = getContentProps();
  const contentRef = useLayerZIndexRef<HTMLDivElement>(ref);

  return (
    <ArkUiPortal>
      <ArkUiHoverCard.Positioner>
        <ArkUiHoverCard.Content
          {...rest}
          ref={contentRef}
          id={id}
          data-slot='hover-card-content'
          data-testid={testId}
          className={cn(
            popoverSurfaceClassNames,
            'flex w-320 max-w-(--available-width) flex-col gap-6',
            className,
          )}
        >
          {/* Inside the card tooltips stay live: only the trigger side is suppressed. */}
          <SuppressTooltipsContext.Provider value={false}>
            <HoverCardTriggerSideContext.Provider value={false}>
              {children}
            </HoverCardTriggerSideContext.Provider>
          </SuppressTooltipsContext.Provider>
        </ArkUiHoverCard.Content>
      </ArkUiHoverCard.Positioner>
    </ArkUiPortal>
  );
};

HoverCardContent.displayName = 'HoverCardContent';
