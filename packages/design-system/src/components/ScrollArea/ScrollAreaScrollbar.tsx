import { type CSSProperties, type FC, type Ref, useMemo } from 'react';

import { ScrollArea as ArkUiScrollArea } from '@ark-ui/react/scroll-area';

import { cn } from '../../utils/cn';
import { type TestableProps, useTestId } from '../../utils/testId';
import { scrollAreaScrollbarThumbVariants, scrollAreaScrollbarVariants } from './classes';

export type ScrollAreaScrollbarProps = Omit<ArkUiScrollArea.ScrollbarProps, 'className' | 'style'> &
  TestableProps & {
    ref?: Ref<HTMLDivElement>;
  };

export const ScrollAreaScrollbar: FC<ScrollAreaScrollbarProps> = ({
  orientation = 'vertical',
  ref,
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('scrollbar', testIdProp);
  const scrollbarStyle = useMemo<CSSProperties>(() => {
    if (orientation === 'horizontal') {
      // Pinned columns move the ends of the track inside themselves.
      return {
        left: 'calc(var(--scroll-area-inset-left, 0px) + 4px)',
        bottom: 4,
        right: 'calc(var(--scroll-area-inset-right, 0px) + 4px)',
      };
    }

    // A sticky header moves the top of the track below itself.
    return { top: 'calc(var(--scroll-area-inset-top, 0px) + 4px)', bottom: 4 };
  }, [orientation]);

  return (
    <ArkUiScrollArea.Scrollbar
      {...props}
      ref={ref}
      style={scrollbarStyle}
      data-testid={testId}
      orientation={orientation}
      className={cn(scrollAreaScrollbarVariants({ orientation }))}
    >
      <ArkUiScrollArea.Thumb className={cn(scrollAreaScrollbarThumbVariants({ orientation }))} />
    </ArkUiScrollArea.Scrollbar>
  );
};

ScrollAreaScrollbar.displayName = 'ScrollAreaScrollbar';
