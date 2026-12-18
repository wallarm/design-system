import type { ComponentPropsWithRef, ReactElement } from 'react';
import { cn } from '../../../../utils/cn';
import { type TestableProps, useTestId } from '../../../../utils/testId';
import { ScrollAreaContent } from '../../ScrollArea/ScrollAreaContent';
import { ScrollAreaRoot } from '../../ScrollArea/ScrollAreaRoot';
import { ScrollAreaScrollbar } from '../../ScrollArea/ScrollAreaScrollbar';
import { ScrollAreaViewport } from '../../ScrollArea/ScrollAreaViewport';

/** `ref` is the scroll viewport's, as DS. `className` and the rest land on the area's root. */
export interface PanelBodyProps extends ComponentPropsWithRef<'div'>, TestableProps {}

/**
 * components/Drawer/DrawerBody.tsx on the lab ScrollArea: the root's `drawer-body` slot, the
 * content's `drawer-scroll-area-content`. Its children keep the outer test-id cascade, so a
 * cascading part inside derives `{id}--x`, not DS `{id}--body--x` (`scroll-area-api` #4).
 */
export function PanelBody({
  children,
  ref,
  className,
  'data-testid': testIdProp,
  ...props
}: PanelBodyProps): ReactElement {
  const testId = useTestId('body', testIdProp);
  return (
    <ScrollAreaRoot
      {...props}
      slot='drawer-body'
      data-testid={testId}
      className={cn('flex-1 min-h-0', className)}
    >
      <ScrollAreaViewport ref={ref}>
        {/* Zag's `min-width: fit-content` stays off: a long line truncates, as DS's `min-w-0!`. */}
        <ScrollAreaContent className='flex flex-col px-24 min-h-full h-auto min-w-0!'>
          {children}
        </ScrollAreaContent>
      </ScrollAreaViewport>
      <ScrollAreaScrollbar />
    </ScrollAreaRoot>
  );
}

PanelBody.displayName = 'PanelBody';
