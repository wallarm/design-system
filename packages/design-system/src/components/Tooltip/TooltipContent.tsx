import type { ComponentPropsWithoutRef, ComponentRef, FC, Ref } from 'react';

import { Tooltip as ArkUiTooltip } from '@ark-ui/react/tooltip';

import { Portal as ArkUiPortal } from '../../lib/portal/Portal';
import { cn } from '../../utils/cn';
import { hasNonTextEnd } from '../../utils/hasNonTextEnd';
import { type TestableProps, useTestId } from '../../utils/testId';
import { tooltipContentVariants } from './classes';

export type TooltipContentProps = ComponentPropsWithoutRef<typeof ArkUiTooltip.Content> &
  TestableProps & {
    ref?: Ref<ComponentRef<typeof ArkUiTooltip.Content>>;
  };

export const TooltipContent: FC<TooltipContentProps> = ({
  children,
  className,
  ref,
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('content', testIdProp);

  return (
    <ArkUiPortal>
      <ArkUiTooltip.Positioner>
        <ArkUiTooltip.Content
          {...props}
          ref={ref}
          data-testid={testId}
          className={cn(
            tooltipContentVariants({ hasNonTextEnd: hasNonTextEnd(children) }),
            className,
          )}
        >
          {children}
        </ArkUiTooltip.Content>
      </ArkUiTooltip.Positioner>
    </ArkUiPortal>
  );
};

TooltipContent.displayName = 'TooltipContent';
