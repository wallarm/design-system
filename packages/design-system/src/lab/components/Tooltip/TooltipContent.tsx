import type { ComponentPropsWithRef, FC } from 'react';
import {
  TooltipContent as ContentPart,
  Portal,
  TooltipPositioner,
} from '@wallarm-org/behaviors/react';
import { tooltipContentVariants } from '../../../components/Tooltip/classes';
import { cn } from '../../../utils/cn';
import { hasNonTextEnd } from '../../../utils/hasNonTextEnd';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { usePortalContainer } from '../Popover/usePortalContainer';

export interface TooltipContentProps
  extends Omit<ComponentPropsWithRef<'div'>, 'id'>,
    TestableProps {
  asChild?: boolean;
}

/** The tooltip, portaled with its positioner to the body or the DS portal container. */
export const TooltipContent: FC<TooltipContentProps> = ({
  children,
  className,
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('content', testIdProp);
  const container = usePortalContainer();
  if (container === undefined) return null;

  return (
    <Portal container={container}>
      <TooltipPositioner>
        <ContentPart
          {...props}
          data-testid={testId}
          className={cn(
            tooltipContentVariants({ hasNonTextEnd: hasNonTextEnd(children) }),
            className,
          )}
        >
          {children}
        </ContentPart>
      </TooltipPositioner>
    </Portal>
  );
};

TooltipContent.displayName = 'TooltipContent';
