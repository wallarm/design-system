import type { ComponentPropsWithRef, CSSProperties, FC, ReactNode } from 'react';
import {
  PopoverContent as ContentPart,
  PopoverPositioner,
  Portal,
} from '@wallarm-org/behaviors/react';
import { popoverSurfaceClassNames } from '../../../components/Popover/classes';
import {
  POPOVER_MAX_HEIGHT,
  POPOVER_MAX_WIDTH,
  POPOVER_MIN_WIDTH,
} from '../../../components/Popover/constants';
import type { PopoverSizeDimension } from '../../../components/Popover/types';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { usePortalContainer } from './usePortalContainer';

export interface PopoverContentProps
  extends Omit<ComponentPropsWithRef<'div'>, 'id' | 'style'>,
    TestableProps {
  children: ReactNode;
  minHeight?: PopoverSizeDimension;
  maxHeight?: PopoverSizeDimension;
  minWidth?: PopoverSizeDimension;
  maxWidth?: PopoverSizeDimension;
}

/** The dialog, portaled with its positioner to the body or the DS portal container. */
export const PopoverContent: FC<PopoverContentProps> = ({
  children,
  minHeight,
  maxHeight = POPOVER_MAX_HEIGHT,
  minWidth = POPOVER_MIN_WIDTH,
  maxWidth = POPOVER_MAX_WIDTH,
  className,
  'data-testid': testIdProp,
  ...rest
}) => {
  const testId = useTestId('content', testIdProp);
  const container = usePortalContainer();
  if (container === undefined) return null;
  const style: CSSProperties & Record<`--${string}`, string | undefined> = {
    '--popover-min-height': minHeight,
    '--popover-max-height': maxHeight,
    '--popover-min-width': minWidth,
    '--popover-max-width': maxWidth,
  };

  return (
    <Portal container={container}>
      <PopoverPositioner>
        <ContentPart
          {...rest}
          data-testid={testId}
          style={style}
          className={cn(
            // Layout
            'flex flex-col overflow-auto',
            'min-w-(--popover-min-width)',
            'max-w-[clamp(var(--popover-min-width),var(--available-width),var(--popover-max-width))]',
            'min-h-(--popover-min-height)',
            'max-h-[clamp(var(--popover-min-height,0px),var(--available-height),var(--popover-max-height))]',
            popoverSurfaceClassNames,
            className,
          )}
        >
          {children}
        </ContentPart>
      </PopoverPositioner>
    </Portal>
  );
};

PopoverContent.displayName = 'PopoverContent';
